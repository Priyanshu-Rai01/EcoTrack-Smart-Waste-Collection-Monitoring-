const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { verifyToken } = require('../middleware/authMiddleware');

// Dashboard routes protected by verifyToken
router.get('/stats', verifyToken, dashboardController.getStats);
router.get('/analytics', verifyToken, dashboardController.getAnalytics);
router.get('/recent-activity', verifyToken, dashboardController.getRecentActivity);

module.exports = router;
