const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

/**
 * Verify JWT token from Authorization Bearer header
 */
const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No authentication token provided.'
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Invalid token format.'
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'smart_waste_secret_key_super_secure_jwt_2026_dev');
    
    // Verify user still exists in database
    const [rows] = await pool.query(
      'SELECT id, full_name, email, role, phone, address FROM users WHERE id = ?',
      [decoded.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'User session is no longer valid. User does not exist.'
      });
    }

    req.user = rows[0];

    // If user is driver, attach driver_id if exists
    if (req.user.role === 'driver') {
      const [driverRows] = await pool.query(
        'SELECT id as driver_id, availability_status, assigned_vehicle_id FROM drivers WHERE user_id = ?',
        [req.user.id]
      );
      if (driverRows.length > 0) {
        req.user.driver_id = driverRows[0].driver_id;
        req.user.driver_availability = driverRows[0].availability_status;
        req.user.assigned_vehicle_id = driverRows[0].assigned_vehicle_id;
      }
    }

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Authentication token has expired. Please log in again.'
      });
    }
    return res.status(401).json({
      success: false,
      message: 'Invalid or corrupted authentication token.'
    });
  }
};

/**
 * Role-based authorization middleware
 * @param  {...string} roles Allowed roles (e.g. 'admin', 'driver', 'user')
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required.'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: Access restricted to [${roles.join(', ')}] role(s). Your role is '${req.user.role}'.`
      });
    }

    next();
  };
};

module.exports = {
  verifyToken,
  requireRole
};
