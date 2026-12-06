const Task = require('../models/Task');
const Project = require('../models/Project');
const Comment = require('../models/Comment');
const Notification = require('../models/Notification');
const Workspace = require('../models/Workspace');

const getTasksByProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { status, priority, assignee } = req.query;

    const filter = { projectId };
    if (status && ['todo', 'in-progress', 'review', 'done'].includes(status)) {
      filter.status = status;
    }
    if (priority && ['low', 'medium', 'high'].includes(priority)) {
      filter.priority = priority;
    }
    if (assignee) {
      filter.assignees = assignee;
    }

    const tasks = await Task.find(filter)
      .populate('assignees', 'name email')
      .populate('createdBy', 'name email')
      .sort({ updatedAt: -1 });

    return res.status(200).json({ tasks });
  } catch (error) {
    next(error);
  }
};

const createTask = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { title, description, status, priority, dueDate, labels, assignees } =
      req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Task title is required' });
    }

    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const workspace = await Workspace.findById(project.workspaceId);
    const member = workspace?.members.find(
      (m) => m.userId.toString() === req.user._id.toString()
    );
    if (!member) {
      return res.status(403).json({ message: 'Not authorized in this workspace' });
    }

    const task = await Task.create({
      projectId: project._id,
      workspaceId: project.workspaceId,
      title: title.trim(),
      description: (description || '').trim(),
      status: status || 'todo',
      priority: priority || 'medium',
      dueDate: dueDate || null,
      labels: Array.isArray(labels) ? labels : [],
      assignees: Array.isArray(assignees) ? assignees : [],
      createdBy: req.user._id,
    });

    if (Array.isArray(assignees) && assignees.length > 0) {
      const notifs = assignees
        .filter((uid) => uid.toString() !== req.user._id.toString())
        .map((recipientId) => ({
          recipientId,
          message: `${req.user.name} assigned you task "${task.title}"`,
          link: `/projects/${project._id}`,
        }));
      if (notifs.length > 0) {
        await Notification.insertMany(notifs);
      }
    }

    const populated = await task.populate('assignees', 'name email');
    return res.status(201).json({ task: populated });
  } catch (error) {
    next(error);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const allowedFields = [
      'title',
      'description',
      'status',
      'priority',
      'dueDate',
      'labels',
      'assignees',
    ];
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        task[field] = req.body[field];
      }
    }

    await task.save();
    const populated = await task.populate('assignees', 'name email');
    return res.status(200).json({ task: populated });
  } catch (error) {
    next(error);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const { taskId } = req.params;
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const workspace = await Workspace.findById(task.workspaceId);
    const member = workspace?.members.find(
      (m) => m.userId.toString() === req.user._id.toString()
    );
    const isCreator = task.createdBy.toString() === req.user._id.toString();
    const canDelete =
      isCreator || (member && ['admin', 'manager'].includes(member.role));

    if (!canDelete) {
      return res
        .status(403)
        .json({ message: 'Only task creator, manager, or admin can delete tasks' });
    }

    await Comment.deleteMany({ taskId: task._id });
    await task.deleteOne();

    return res.status(200).json({ message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const getComments = async (req, res, next) => {
  try {
    const comments = await Comment.find({ taskId: req.params.taskId })
      .populate('authorId', 'name email')
      .sort({ createdAt: 1 });
    return res.status(200).json({ comments });
  } catch (error) {
    next(error);
  }
};

const addComment = async (req, res, next) => {
  try {
    const { body } = req.body;
    if (!body || !body.trim()) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    const task = await Task.findById(req.params.taskId);
    if (!task) {
      return res.status(404).json({ message: 'Task not found' });
    }

    const comment = await Comment.create({
      taskId: task._id,
      authorId: req.user._id,
      body: body.trim(),
    });

    const populated = await comment.populate('authorId', 'name email');
    return res.status(201).json({ comment: populated });
  } catch (error) {
    next(error);
  }
};

const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ recipientId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30);
    return res.status(200).json({ notifications });
  } catch (error) {
    next(error);
  }
};

const markNotificationRead = async (req, res, next) => {
  try {
    const notif = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipientId: req.user._id },
      { read: true },
      { new: true }
    );
    if (!notif) {
      return res.status(404).json({ message: 'Notification not found' });
    }
    return res.status(200).json({ notification: notif });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasksByProject,
  createTask,
  updateTask,
  deleteTask,
  getComments,
  addComment,
  getNotifications,
  markNotificationRead,
};