const express = require('express');
const router = express.Router();
const binController = require('../controllers/binController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

// Public/authenticated view routes
router.get('/', verifyToken, binController.getAllBins);
router.get('/:id', verifyToken, binController.getBinById);
router.get('/:id/readings', verifyToken, binController.getBinReadings);

// Admin-only management routes
router.post('/', verifyToken, requireRole('admin'), binController.createBin);
router.put('/:id', verifyToken, requireRole('admin'), binController.updateBin);
router.delete('/:id', verifyToken, requireRole('admin'), binController.deleteBin);

// Sensor simulation routes (admin or driver for testing)
router.post('/:id/simulate', verifyToken, requireRole('admin', 'driver'), binController.simulateSingleBin);
router.post('/simulate-all', verifyToken, requireRole('admin'), binController.simulateAll);

module.exports = router;
