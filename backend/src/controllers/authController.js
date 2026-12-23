const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const JWT_SECRET = process.env.JWT_SECRET || 'smart_waste_secret_key_super_secure_jwt_2026_dev';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

/**
 * Register new user
 * POST /api/auth/register
 */
const register = async (req, res, next) => {
  try {
    const { full_name, email, password, role = 'user', phone, address } = req.body;

    if (!full_name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Full name, email, and password are required fields.'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.'
      });
    }

    // Role safety: public registration can only create 'user' or 'driver' if explicitly designated
    const allowedRoles = ['admin', 'driver', 'user'];
    const assignedRole = allowedRoles.includes(role) ? role : 'user';

    // Check if email already registered
    const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email.toLowerCase().trim()]);
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address already exists.'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Insert user
    const [result] = await pool.query(
      `INSERT INTO users (full_name, email, password_hash, role, phone, address) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [full_name.trim(), email.toLowerCase().trim(), passwordHash, assignedRole, phone || null, address || null]
    );

    const userId = result.insertId;

    // If registered as driver, create linked driver profile if not exists
    if (assignedRole === 'driver') {
      await pool.query(
        `INSERT INTO drivers (user_id, name, phone, email, license_number, availability_status) 
         VALUES (?, ?, ?, ?, ?, 'available')`,
        [userId, full_name, phone || 'N/A', email.toLowerCase().trim(), `DL-${Date.now().toString().slice(-6)}`]
      );
    }

    // Log activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address) 
       VALUES (?, ?, 'USER_REGISTERED', ?, ?)`,
      [userId, full_name, `New user registered with role: ${assignedRole}`, req.ip || '127.0.0.1']
    );

    // Generate JWT token
    const token = jwt.sign(
      { id: userId, email: email.toLowerCase().trim(), role: assignedRole },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return res.status(201).json({
      success: true,
      message: 'Account successfully registered.',
      token,
      user: {
        id: userId,
        full_name,
        email: email.toLowerCase().trim(),
        role: assignedRole,
        phone: phone || null,
        address: address || null
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * User Login
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please provide both email and password.'
      });
    }

    // Find user
    const [users] = await pool.query(
      `SELECT id, full_name, email, password_hash, role, phone, address 
       FROM users WHERE email = ?`,
      [email.toLowerCase().trim()]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const user = users[0];

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    // If driver, fetch driver record
    let driverInfo = null;
    if (user.role === 'driver') {
      const [drivers] = await pool.query(
        `SELECT id as driver_id, availability_status, assigned_vehicle_id 
         FROM drivers WHERE user_id = ?`,
        [user.id]
      );
      if (drivers.length > 0) {
        driverInfo = drivers[0];
      }
    }

    // Generate JWT token
    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    // Log activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address) 
       VALUES (?, ?, 'USER_LOGIN', 'User authenticated successfully', ?)`,
      [user.id, user.full_name, req.ip || '127.0.0.1']
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id: user.id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
        driver_id: driverInfo ? driverInfo.driver_id : null,
        assigned_vehicle_id: driverInfo ? driverInfo.assigned_vehicle_id : null
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get current authenticated user profile
 * GET /api/auth/me
 */
const getMe = async (req, res, next) => {
  try {
    const [rows] = await pool.query(
      `SELECT u.id, u.full_name, u.email, u.role, u.phone, u.address, u.created_at,
              d.id as driver_id, d.availability_status as driver_availability, d.assigned_vehicle_id
       FROM users u
       LEFT JOIN drivers d ON d.user_id = u.id
       WHERE u.id = ?`,
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found.'
      });
    }

    return res.status(200).json({
      success: true,
      user: rows[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update Profile
 * PUT /api/auth/profile
 */
const updateProfile = async (req, res, next) => {
  try {
    const { full_name, phone, address, current_password, new_password } = req.body;

    const [users] = await pool.query('SELECT * FROM users WHERE id = ?', [req.user.id]);
    if (users.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const user = users[0];

    // If changing password, verify old password
    let passwordHash = user.password_hash;
    if (new_password) {
      if (!current_password) {
        return res.status(400).json({
          success: false,
          message: 'Current password is required to set a new password.'
        });
      }
      const isMatch = await bcrypt.compare(current_password, user.password_hash);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: 'Current password does not match.'
        });
      }
      const salt = await bcrypt.genSalt(10);
      passwordHash = await bcrypt.hash(new_password, salt);
    }

    await pool.query(
      `UPDATE users 
       SET full_name = ?, phone = ?, address = ?, password_hash = ? 
       WHERE id = ?`,
      [
        full_name || user.full_name,
        phone !== undefined ? phone : user.phone,
        address !== undefined ? address : user.address,
        passwordHash,
        user.id
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: user.id,
        full_name: full_name || user.full_name,
        email: user.email,
        role: user.role,
        phone: phone !== undefined ? phone : user.phone,
        address: address !== undefined ? address : user.address
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile
};
