const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const User = require('../models/User');
const Workspace = require('../models/Workspace');
const Project = require('../models/Project');
const Task = require('../models/Task');
const Comment = require('../models/Comment');

dotenv.config();

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    await Promise.all([
      Comment.deleteMany({}),
      Task.deleteMany({}),
      Project.deleteMany({}),
      Workspace.deleteMany({}),
      User.deleteMany({}),
    ]);

    const hash = await bcrypt.hash('DemoPass@123', 10);

    const [admin, manager, member] = await User.create([
      { name: 'Aarav Admin', email: 'admin@demo.dev', passwordHash: hash },
      { name: 'Meera Manager', email: 'manager@demo.dev', passwordHash: hash },
      { name: 'Rohan Member', email: 'member@demo.dev', passwordHash: hash },
    ]);

    const workspace = await Workspace.create({
      name: 'SprintFlow Studio',
      description: 'Core engineering and product execution workspace',
      ownerId: admin._id,
      inviteCode: 'SPRINT01',
      members: [
        { userId: admin._id, role: 'admin' },
        { userId: manager._id, role: 'manager' },
        { userId: member._id, role: 'member' },
      ],
    });

    const project = await Project.create({
      workspaceId: workspace._id,
      name: 'V1 Release Board',
      description: 'Track sprint tasks across planning, implementation, review, and release',
      createdBy: manager._id,
    });

    const [, task2] = await Task.create([
      {
        projectId: project._id,
        workspaceId: workspace._id,
        title: 'Set up JWT auth & role middleware',
        description: 'Verify Bearer tokens and enforce workspace role checks.',
        status: 'done',
        priority: 'high',
        assignees: [admin._id],
        createdBy: manager._id,
      },
      {
        projectId: project._id,
        workspaceId: workspace._id,
        title: 'Build Kanban board columns & task filters',
        description: 'Support To Do, In Progress, Review, and Done columns.',
        status: 'in-progress',
        priority: 'high',
        assignees: [member._id],
        createdBy: manager._id,
      },
      {
        projectId: project._id,
        workspaceId: workspace._id,
        title: 'Write API documentation & seed script',
        description: 'Document endpoints, schemas, and demo credentials.',
        status: 'todo',
        priority: 'medium',
        assignees: [member._id],
        createdBy: admin._id,
      },
    ]);

    await Comment.create({
      taskId: task2._id,
      authorId: member._id,
      body: 'Moved task into In Progress and wired status filters.',
    });

    console.log('Seed completed. Password for all demo accounts: DemoPass@123');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

seed();