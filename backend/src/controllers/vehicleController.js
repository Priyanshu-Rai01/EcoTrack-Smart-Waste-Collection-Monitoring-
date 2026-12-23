const { pool } = require('../config/db');

/**
 * Get all vehicles
 * GET /api/vehicles
 */
const getAllVehicles = async (req, res, next) => {
  try {
    const { status } = req.query;
    let query = `
      SELECT v.*, d.name as driver_name, d.phone as driver_phone, d.email as driver_email,
             COUNT(ct.id) as pending_task_count
      FROM vehicles v
      LEFT JOIN drivers d ON d.id = v.assigned_driver_id
      LEFT JOIN collection_tasks ct ON ct.assigned_vehicle_id = v.id AND ct.status IN ('Pending', 'In Progress')
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ` AND v.current_status = ?`;
      params.push(status);
    }

    query += ` GROUP BY v.id ORDER BY v.id ASC`;

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      count: rows.length,
      vehicles: rows
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single vehicle by ID
 * GET /api/vehicles/:id
 */
const getVehicleById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `SELECT v.*, d.name as driver_name, d.phone as driver_phone, d.email as driver_email
       FROM vehicles v
       LEFT JOIN drivers d ON d.id = v.assigned_driver_id
       WHERE v.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    // Recent tasks
    const [tasks] = await pool.query(
      `SELECT ct.*, b.bin_code, b.area_address, d.name as driver_name
       FROM collection_tasks ct
       JOIN waste_bins b ON b.id = ct.bin_id
       LEFT JOIN drivers d ON d.id = ct.assigned_driver_id
       WHERE ct.assigned_vehicle_id = ?
       ORDER BY ct.scheduled_date DESC
       LIMIT 10`,
      [id]
    );

    return res.status(200).json({
      success: true,
      vehicle: rows[0],
      tasks
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create new vehicle (Admin only)
 * POST /api/vehicles
 */
const createVehicle = async (req, res, next) => {
  try {
    const {
      registration_number,
      vehicle_type = 'Compactor Truck',
      capacity_kg = 5000,
      current_status = 'active',
      assigned_driver_id = null,
      current_latitude = 12.9716,
      current_longitude = 77.5946
    } = req.body;

    if (!registration_number) {
      return res.status(400).json({
        success: false,
        message: 'Registration number is required.'
      });
    }

    const [existing] = await pool.query(
      'SELECT id FROM vehicles WHERE registration_number = ?',
      [registration_number.trim().toUpperCase()]
    );

    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Registration number ${registration_number} already exists.`
      });
    }

    const [result] = await pool.query(
      `INSERT INTO vehicles 
       (registration_number, vehicle_type, capacity_kg, current_status, assigned_driver_id, current_latitude, current_longitude, last_location_update)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        registration_number.trim().toUpperCase(),
        vehicle_type,
        capacity_kg,
        current_status,
        assigned_driver_id || null,
        current_latitude,
        current_longitude
      ]
    );

    const vehicleId = result.insertId;

    // If driver assigned, update driver's vehicle reference
    if (assigned_driver_id) {
      await pool.query(
        'UPDATE drivers SET assigned_vehicle_id = ? WHERE id = ?',
        [vehicleId, assigned_driver_id]
      );
    }

    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address)
       VALUES (?, ?, 'VEHICLE_ADDED', ?, ?)`,
      [req.user.id, req.user.full_name, `Added vehicle ${registration_number}`, req.ip || '127.0.0.1']
    );

    return res.status(201).json({
      success: true,
      message: 'Vehicle registered successfully.',
      vehicle_id: vehicleId
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update vehicle (Admin only)
 * PUT /api/vehicles/:id
 */
const updateVehicle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      registration_number,
      vehicle_type,
      capacity_kg,
      current_status,
      assigned_driver_id,
      current_latitude,
      current_longitude
    } = req.body;

    const [currentRows] = await pool.query('SELECT * FROM vehicles WHERE id = ?', [id]);
    if (currentRows.length === 0) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }
    const current = currentRows[0];

    await pool.query(
      `UPDATE vehicles 
       SET registration_number = ?,
           vehicle_type = ?,
           capacity_kg = ?,
           current_status = ?,
           assigned_driver_id = ?,
           current_latitude = ?,
           current_longitude = ?,
           last_location_update = NOW()
       WHERE id = ?`,
      [
        registration_number ? registration_number.trim().toUpperCase() : current.registration_number,
        vehicle_type || current.vehicle_type,
        capacity_kg !== undefined ? capacity_kg : current.capacity_kg,
        current_status || current.current_status,
        assigned_driver_id !== undefined ? assigned_driver_id : current.assigned_driver_id,
        current_latitude !== undefined ? current_latitude : current.current_latitude,
        current_longitude !== undefined ? current_longitude : current.current_longitude,
        id
      ]
    );

    // Sync driver table
    if (assigned_driver_id !== undefined && assigned_driver_id !== current.assigned_driver_id) {
      // Clear previous driver's assignment
      if (current.assigned_driver_id) {
        await pool.query('UPDATE drivers SET assigned_vehicle_id = NULL WHERE id = ?', [current.assigned_driver_id]);
      }
      // Assign to new driver
      if (assigned_driver_id) {
        await pool.query('UPDATE drivers SET assigned_vehicle_id = ? WHERE id = ?', [id, assigned_driver_id]);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Vehicle updated successfully.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete vehicle (Admin only)
 * DELETE /api/vehicles/:id
 */
const deleteVehicle = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [vehicles] = await pool.query('SELECT registration_number FROM vehicles WHERE id = ?', [id]);
    if (vehicles.length === 0) {
      return res.status(404).json({ success: false, message: 'Vehicle not found' });
    }

    // Nullify references in drivers
    await pool.query('UPDATE drivers SET assigned_vehicle_id = NULL WHERE assigned_vehicle_id = ?', [id]);
    await pool.query('DELETE FROM vehicles WHERE id = ?', [id]);

    return res.status(200).json({
      success: true,
      message: `Vehicle ${vehicles[0].registration_number} deleted.`
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllVehicles,
  getVehicleById,
  createVehicle,
  updateVehicle,
  deleteVehicle
};
