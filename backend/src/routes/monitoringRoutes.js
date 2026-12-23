const express = require('express');
const router = express.Router();
const monitoringController = require('../controllers/monitoringController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/live-telemetry', verifyToken, monitoringController.getLiveTelemetry);
router.post('/fault-injection', verifyToken, requireRole('admin'), monitoringController.injectFaultOrEvent);
router.post('/simulation-config', verifyToken, requireRole('admin'), monitoringController.updateSimulationConfig);

module.exports = router;
