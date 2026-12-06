const crypto = require('crypto');
const Workspace = require('../models/Workspace');

const generateInviteCode = () =>
  crypto.randomBytes(3).toString('hex').toUpperCase();

const getMyWorkspaces = async (req, res, next) => {
  try {
    const workspaces = await Workspace.find({
      'members.userId': req.user._id,
    }).populate('members.userId', 'name email');

    return res.status(200).json({ workspaces });
  } catch (error) {
    next(error);
  }
};

const createWorkspace = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Workspace name is required' });
    }

    const workspace = await Workspace.create({
      name: name.trim(),
      description: (description || '').trim(),
      ownerId: req.user._id,
      inviteCode: generateInviteCode(),
      members: [{ userId: req.user._id, role: 'admin' }],
    });

    const populated = await workspace.populate('members.userId', 'name email');
    return res.status(201).json({ workspace: populated });
  } catch (error) {
    next(error);
  }
};

const joinWorkspace = async (req, res, next) => {
  try {
    const { inviteCode } = req.body;
    if (!inviteCode || !inviteCode.trim()) {
      return res.status(400).json({ message: 'Invite code is required' });
    }

    const workspace = await Workspace.findOne({
      inviteCode: inviteCode.trim().toUpperCase(),
    });

    if (!workspace) {
      return res.status(404).json({ message: 'Invalid invite code' });
    }

    const alreadyMember = workspace.members.some(
      (m) => m.userId.toString() === req.user._id.toString()
    );
    if (alreadyMember) {
      return res.status(409).json({ message: 'You are already in this workspace' });
    }

    workspace.members.push({ userId: req.user._id, role: 'member' });
    await workspace.save();

    const populated = await workspace.populate('members.userId', 'name email');
    return res.status(200).json({ workspace: populated });
  } catch (error) {
    next(error);
  }
};

const updateMemberRole = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { role } = req.body;

    if (!['admin', 'manager', 'member'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role value' });
    }

    const workspace = req.workspace;
    if (workspace.ownerId.toString() === userId && role !== 'admin') {
      return res.status(400).json({ message: 'Workspace owner must remain admin' });
    }

    const targetMember = workspace.members.find(
      (m) => m.userId.toString() === userId
    );
    if (!targetMember) {
      return res.status(404).json({ message: 'Member not found in workspace' });
    }

    targetMember.role = role;
    await workspace.save();

    const populated = await workspace.populate('members.userId', 'name email');
    return res.status(200).json({ workspace: populated });
  } catch (error) {
    next(error);
  }
};

const removeMember = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const workspace = req.workspace;

    if (workspace.ownerId.toString() === userId) {
      return res.status(400).json({ message: 'Cannot remove workspace owner' });
    }

    workspace.members = workspace.members.filter(
      (m) => m.userId.toString() !== userId
    );
    await workspace.save();

    const populated = await workspace.populate('members.userId', 'name email');
    return res.status(200).json({ workspace: populated });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyWorkspaces,
  createWorkspace,
  joinWorkspace,
  updateMemberRole,
  removeMember,
};