const express = require('express');
const {
  getProjectsByWorkspace,
  createProject,
  updateProject,
  deleteProject,
} = require('../controllers/projectController');
const { protect, authorizeWorkspaceRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get(
  '/workspace/:workspaceId',
  authorizeWorkspaceRole('admin', 'manager', 'member'),
  getProjectsByWorkspace
);
router.post(
  '/workspace/:workspaceId',
  authorizeWorkspaceRole('admin', 'manager'),
  createProject
);
router.patch('/:projectId', updateProject);
router.delete('/:projectId', deleteProject);

module.exports = router;
