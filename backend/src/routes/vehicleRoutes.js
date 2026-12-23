const express = require('express');
const router = express.Router();
const vehicleController = require('../controllers/vehicleController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/', verifyToken, vehicleController.getAllVehicles);
router.get('/:id', verifyToken, vehicleController.getVehicleById);
router.post('/', verifyToken, requireRole('admin'), vehicleController.createVehicle);
router.put('/:id', verifyToken, requireRole('admin'), vehicleController.updateVehicle);
router.delete('/:id', verifyToken, requireRole('admin'), vehicleController.deleteVehicle);

module.exports = router;
