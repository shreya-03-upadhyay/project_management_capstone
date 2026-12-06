const express = require('express');
const {
  getMyWorkspaces,
  createWorkspace,
  joinWorkspace,
  updateMemberRole,
  removeMember,
} = require('../controllers/workspaceController');
const { protect, authorizeWorkspaceRole } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getMyWorkspaces);
router.post('/', createWorkspace);
router.post('/join', joinWorkspace);
router.patch(
  '/:workspaceId/members/:userId',
  authorizeWorkspaceRole('admin'),
  updateMemberRole
);
router.delete(
  '/:workspaceId/members/:userId',
  authorizeWorkspaceRole('admin'),
  removeMember
);

module.exports = router;