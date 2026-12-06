const Project = require('../models/Project');

const getProjectsByWorkspace = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;
    const { status } = req.query;

    const filter = { workspaceId };
    if (status && ['active', 'archived'].includes(status)) {
      filter.status = status;
    }

    const projects = await Project.find(filter)
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ projects, role: req.workspaceRole });
  } catch (error) {
    next(error);
  }
};

const createProject = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;
    const { name, description, startDate, endDate } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Project name is required' });
    }

    const project = await Project.create({
      workspaceId,
      name: name.trim(),
      description: (description || '').trim(),
      startDate: startDate || Date.now(),
      endDate: endDate || null,
      createdBy: req.user._id,
    });

    return res.status(201).json({ project });
  } catch (error) {
    next(error);
  }
};

const updateProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { name, description, endDate, status } = req.body;

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    if (name !== undefined) project.name = name.trim();
    if (description !== undefined) project.description = description.trim();
    if (endDate !== undefined) project.endDate = endDate;
    if (status !== undefined && ['active', 'archived'].includes(status)) {
      project.status = status;
    }

    await project.save();
    return res.status(200).json({ project });
  } catch (error) {
    next(error);
  }
};

const deleteProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const deleted = await Project.findByIdAndDelete(projectId);

    if (!deleted) {
      return res.status(404).json({ message: 'Project not found' });
    }

    return res.status(200).json({ message: 'Project deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjectsByWorkspace,
  createProject,
  updateProject,
  deleteProject,
};