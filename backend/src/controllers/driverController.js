const { pool } = require('../config/db');

/**
 * Get all drivers
 * GET /api/drivers
 */
const getAllDrivers = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT d.*, v.registration_number as vehicle_reg, v.vehicle_type,
             COUNT(CASE WHEN ct.status IN ('Pending', 'In Progress') THEN 1 END) as active_tasks_count,
             COUNT(CASE WHEN ct.status = 'Completed' THEN 1 END) as completed_tasks_count
      FROM drivers d
      LEFT JOIN vehicles v ON v.id = d.assigned_vehicle_id
      LEFT JOIN collection_tasks ct ON ct.assigned_driver_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ` AND d.availability_status = ?`;
      params.push(status);
    }

    query += ` GROUP BY d.id ORDER BY d.id ASC`;

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      count: rows.length,
      drivers: rows
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create new driver (Admin only)
 * POST /api/drivers
 */
const createDriver = async (req, res, next) => {
  try {
    const { name, phone, email, license_number, availability_status = 'available', assigned_vehicle_id } = req.body;

    if (!name || !phone || !email || !license_number) {
      return res.status(400).json({
        success: false,
        message: 'Name, phone, email, and license number are required.'
      });
    }

    // Check duplicate email / license
    const [existing] = await pool.query(
      'SELECT id FROM drivers WHERE email = ? OR license_number = ?',
      [email.trim(), license_number.trim()]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Driver with this email or license number already exists.'
      });
    }

    const [result] = await pool.query(
      `INSERT INTO drivers (name, phone, email, license_number, availability_status, assigned_vehicle_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), phone.trim(), email.trim(), license_number.trim(), availability_status, assigned_vehicle_id || null]
    );

    const driverId = result.insertId;

    if (assigned_vehicle_id) {
      await pool.query('UPDATE vehicles SET assigned_driver_id = ? WHERE id = ?', [driverId, assigned_vehicle_id]);
    }

    return res.status(201).json({
      success: true,
      message: 'Driver registered successfully.',
      driver_id: driverId
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update driver
 * PUT /api/drivers/:id
 */
const updateDriver = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, email, license_number, availability_status, assigned_vehicle_id } = req.body;

    const [drivers] = await pool.query('SELECT * FROM drivers WHERE id = ?', [id]);
    if (drivers.length === 0) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    const current = drivers[0];

    await pool.query(
      `UPDATE drivers 
       SET name = ?, phone = ?, email = ?, license_number = ?, availability_status = ?, assigned_vehicle_id = ?
       WHERE id = ?`,
      [
        name || current.name,
        phone || current.phone,
        email || current.email,
        license_number || current.license_number,
        availability_status || current.availability_status,
        assigned_vehicle_id !== undefined ? assigned_vehicle_id : current.assigned_vehicle_id,
        id
      ]
    );

    if (assigned_vehicle_id !== undefined && assigned_vehicle_id !== current.assigned_vehicle_id) {
      if (current.assigned_vehicle_id) {
        await pool.query('UPDATE vehicles SET assigned_driver_id = NULL WHERE id = ?', [current.assigned_vehicle_id]);
      }
      if (assigned_vehicle_id) {
        await pool.query('UPDATE vehicles SET assigned_driver_id = ? WHERE id = ?', [id, assigned_vehicle_id]);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Driver profile updated.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete driver (Admin only)
 * DELETE /api/drivers/:id
 */
const deleteDriver = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [drivers] = await pool.query('SELECT name FROM drivers WHERE id = ?', [id]);
    if (drivers.length === 0) {
      return res.status(404).json({ success: false, message: 'Driver not found' });
    }

    await pool.query('UPDATE vehicles SET assigned_driver_id = NULL WHERE assigned_driver_id = ?', [id]);
    await pool.query('DELETE FROM drivers WHERE id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: `Driver ${drivers[0].name} deleted successfully.`
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllDrivers,
  createDriver,
  updateDriver,
  deleteDriver
};
