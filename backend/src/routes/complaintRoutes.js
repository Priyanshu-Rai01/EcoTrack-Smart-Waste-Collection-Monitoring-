const express = require('express');
const router = express.Router();
const complaintController = require('../controllers/complaintController');
const { verifyToken, requireRole } = require('../middleware/authMiddleware');

router.get('/', verifyToken, complaintController.getAllComplaints);
router.get('/:id', verifyToken, complaintController.getComplaintById);
router.post('/', verifyToken, complaintController.createComplaint);
router.patch('/:id/status', verifyToken, requireRole('admin'), complaintController.updateComplaintStatus);

module.exports = router;
