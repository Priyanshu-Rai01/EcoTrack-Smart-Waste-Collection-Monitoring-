const express = require('express');
const router = express.Router();
const driverController = require('../controllers/driverController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/', verifyToken, driverController.getAllDrivers);
router.post('/', verifyToken, requireRole('admin'), driverController.createDriver);
router.put('/:id', verifyToken, requireRole('admin', 'driver'), driverController.updateDriver);
router.delete('/:id', verifyToken, requireRole('admin'), driverController.deleteDriver);

module.exports = router;
