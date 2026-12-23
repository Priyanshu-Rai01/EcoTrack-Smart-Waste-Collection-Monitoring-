const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/summary', verifyToken, reportController.getSummaryReport);
router.get('/bins', verifyToken, reportController.getBinsReport);
router.get('/fleet', verifyToken, reportController.getFleetReport);
router.get('/export', verifyToken, reportController.exportCsv);

module.exports = router;
