const express = require('express');
const {
  getTasksByProject,
  createTask,
  updateTask,
  deleteTask,
  getComments,
  addComment,
} = require('../controllers/taskController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/project/:projectId', getTasksByProject);
router.post('/project/:projectId', createTask);
router.patch('/:taskId', updateTask);
router.delete('/:taskId', deleteTask);
router.get('/:taskId/comments', getComments);
router.post('/:taskId/comments', addComment);

module.exports = router;