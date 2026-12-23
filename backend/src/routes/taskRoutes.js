const express = require('express');
const router = express.Router();
const taskController = require('../controllers/taskController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/', verifyToken, taskController.getAllTasks);
router.get('/optimized-route', verifyToken, taskController.getOptimizedRoute);
router.get('/:id', verifyToken, taskController.getTaskById);

// Admin-only creation/update
router.post('/', verifyToken, requireRole('admin'), taskController.createTask);
router.put('/:id', verifyToken, requireRole('admin'), taskController.updateTask);

// Status update (Admin and Driver can update task status)
router.patch('/:id/status', verifyToken, requireRole('admin', 'driver'), taskController.updateTaskStatus);

module.exports = router;
