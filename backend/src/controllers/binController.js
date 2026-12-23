const { pool } = require('../config/db');
const { getStatusCategory, checkAndTriggerBinAlert } = require('../services/alertService');
const { simulateBin, simulateAllBins } = require('../services/simulationService');

/**
 * Get all waste bins with dynamic search, filter, and sort
 * GET /api/bins
 */
const getAllBins = async (req, res, next) => {
  try {
    const { status, type, operational_status, search, sort_by = 'current_fill_level', order = 'DESC' } = req.query;

    let query = `
      SELECT b.*,
             ct.id as active_task_id, ct.task_code as active_task_code, ct.status as active_task_status,
             d.name as assigned_driver_name
      FROM waste_bins b
      LEFT JOIN collection_tasks ct ON ct.bin_id = b.id AND ct.status IN ('Pending', 'In Progress')
      LEFT JOIN drivers d ON d.id = ct.assigned_driver_id
      WHERE 1=1
    `;
    const params = [];

    if (status) {
      query += ` AND b.status_category = ?`;
      params.push(status);
    }

    if (type) {
      query += ` AND b.bin_type = ?`;
      params.push(type);
    }

    if (operational_status) {
      query += ` AND b.operational_status = ?`;
      params.push(operational_status);
    }

    if (search) {
      query += ` AND (b.bin_code LIKE ? OR b.bin_name LIKE ? OR b.area_address LIKE ?)`;
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern);
    }

    // Allowed sort columns
    const allowedSortColumns = ['current_fill_level', 'bin_code', 'bin_name', 'last_sensor_update', 'capacity_liters', 'status_category'];
    const safeSort = allowedSortColumns.includes(sort_by) ? `b.${sort_by}` : 'b.current_fill_level';
    const safeOrder = order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY ${safeSort} ${safeOrder}`;

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      count: rows.length,
      bins: rows
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single bin details with sensor readings history
 * GET /api/bins/:id
 */
const getBinById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [bins] = await pool.query(
      `SELECT b.*,
              ct.id as active_task_id, ct.task_code as active_task_code, ct.status as active_task_status,
              d.name as assigned_driver_name, d.phone as driver_phone
       FROM waste_bins b
       LEFT JOIN collection_tasks ct ON ct.bin_id = b.id AND ct.status IN ('Pending', 'In Progress')
       LEFT JOIN drivers d ON d.id = ct.assigned_driver_id
       WHERE b.id = ?`,
      [id]
    );

    if (bins.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Waste bin with ID ${id} was not found.`
      });
    }

    const bin = bins[0];

    // Get latest 30 sensor readings
    const [readings] = await pool.query(
      `SELECT id, fill_level, battery_level, signal_strength, reading_timestamp, is_simulated, raw_data_json
       FROM sensor_readings
       WHERE bin_id = ?
       ORDER BY reading_timestamp DESC
       LIMIT 30`,
      [id]
    );

    // Get collection tasks history for this bin
    const [tasks] = await pool.query(
      `SELECT ct.*, d.name as driver_name, v.registration_number
       FROM collection_tasks ct
       LEFT JOIN drivers d ON d.id = ct.assigned_driver_id
       LEFT JOIN vehicles v ON v.id = ct.assigned_vehicle_id
       WHERE ct.bin_id = ?
       ORDER BY ct.created_at DESC
       LIMIT 10`,
      [id]
    );

    return res.status(200).json({
      success: true,
      bin,
      readings: readings.reverse(), // chronologically ordered for charts
      task_history: tasks
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create new waste bin (Admin only)
 * POST /api/bins
 */
const createBin = async (req, res, next) => {
  try {
    const {
      bin_code,
      bin_name,
      bin_type = 'General Waste',
      capacity_liters = 1000,
      current_fill_level = 0,
      latitude,
      longitude,
      area_address,
      installation_date,
      operational_status = 'active',
      collection_schedule = 'Daily'
    } = req.body;

    if (!bin_code || !bin_name || latitude === undefined || longitude === undefined || !area_address) {
      return res.status(400).json({
        success: false,
        message: 'Bin code, name, latitude, longitude, and area address are required.'
      });
    }

    // Check duplicate code
    const [existing] = await pool.query('SELECT id FROM waste_bins WHERE bin_code = ?', [bin_code.trim()]);
    if (existing.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Bin code '${bin_code}' is already registered.`
      });
    }

    const fillLevel = Math.max(0, Math.min(100, parseInt(current_fill_level, 10) || 0));
    const statusCategory = getStatusCategory(fillLevel);

    const [result] = await pool.query(
      `INSERT INTO waste_bins 
       (bin_code, bin_name, bin_type, capacity_liters, current_fill_level, latitude, longitude, area_address, installation_date, operational_status, collection_schedule, status_category, last_sensor_update)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        bin_code.trim(),
        bin_name.trim(),
        bin_type,
        capacity_liters,
        fillLevel,
        latitude,
        longitude,
        area_address.trim(),
        installation_date || new Date().toISOString().split('T')[0],
        operational_status,
        collection_schedule,
        statusCategory
      ]
    );

    const binId = result.insertId;

    // Initial sensor reading
    await pool.query(
      `INSERT INTO sensor_readings (bin_id, fill_level, battery_level, signal_strength, is_simulated)
       VALUES (?, ?, 100, 95, TRUE)`,
      [binId, fillLevel]
    );

    // Log activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address)
       VALUES (?, ?, 'BIN_CREATED', ?, ?)`,
      [req.user.id, req.user.full_name, `Added bin ${bin_code} at ${area_address}`, req.ip || '127.0.0.1']
    );

    const createdBin = {
      id: binId,
      bin_code: bin_code.trim(),
      bin_name: bin_name.trim(),
      bin_type,
      capacity_liters,
      current_fill_level: fillLevel,
      latitude,
      longitude,
      area_address: area_address.trim(),
      status_category: statusCategory,
      operational_status
    };

    // Check alert if created high
    await checkAndTriggerBinAlert(createdBin);

    return res.status(201).json({
      success: true,
      message: 'Waste bin successfully created.',
      bin: createdBin
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update waste bin details (Admin only)
 * PUT /api/bins/:id
 */
const updateBin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      bin_name,
      bin_type,
      capacity_liters,
      current_fill_level,
      latitude,
      longitude,
      area_address,
      operational_status,
      collection_schedule
    } = req.body;

    const [bins] = await pool.query('SELECT * FROM waste_bins WHERE id = ?', [id]);
    if (bins.length === 0) {
      return res.status(404).json({ success: false, message: 'Bin not found' });
    }

    const current = bins[0];
    const fillLevel = current_fill_level !== undefined 
      ? Math.max(0, Math.min(100, parseInt(current_fill_level, 10)))
      : current.current_fill_level;
    const statusCategory = getStatusCategory(fillLevel);

    await pool.query(
      `UPDATE waste_bins 
       SET bin_name = ?,
           bin_type = ?,
           capacity_liters = ?,
           current_fill_level = ?,
           latitude = ?,
           longitude = ?,
           area_address = ?,
           operational_status = ?,
           collection_schedule = ?,
           status_category = ?,
           last_sensor_update = NOW()
       WHERE id = ?`,
      [
        bin_name || current.bin_name,
        bin_type || current.bin_type,
        capacity_liters !== undefined ? capacity_liters : current.capacity_liters,
        fillLevel,
        latitude !== undefined ? latitude : current.latitude,
        longitude !== undefined ? longitude : current.longitude,
        area_address || current.area_address,
        operational_status || current.operational_status,
        collection_schedule || current.collection_schedule,
        statusCategory,
        id
      ]
    );

    // If fill level was altered, log sensor reading and alert check
    if (fillLevel !== current.current_fill_level) {
      await pool.query(
        `INSERT INTO sensor_readings (bin_id, fill_level, battery_level, signal_strength, is_simulated)
         VALUES (?, ?, 95, 90, TRUE)`,
        [id, fillLevel]
      );
      await checkAndTriggerBinAlert({ ...current, id, current_fill_level: fillLevel });
    }

    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address)
       VALUES (?, ?, 'BIN_UPDATED', ?, ?)`,
      [req.user.id, req.user.full_name, `Updated bin ${current.bin_code}`, req.ip || '127.0.0.1']
    );

    return res.status(200).json({
      success: true,
      message: 'Waste bin updated successfully.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete waste bin (Admin only)
 * DELETE /api/bins/:id
 */
const deleteBin = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [bins] = await pool.query('SELECT bin_code FROM waste_bins WHERE id = ?', [id]);
    if (bins.length === 0) {
      return res.status(404).json({ success: false, message: 'Bin not found' });
    }

    await pool.query('DELETE FROM waste_bins WHERE id = ?', [id]);

    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address)
       VALUES (?, ?, 'BIN_DELETED', ?, ?)`,
      [req.user.id, req.user.full_name, `Deleted bin ${bins[0].bin_code}`, req.ip || '127.0.0.1']
    );

    return res.status(200).json({
      success: true,
      message: `Bin ${bins[0].bin_code} has been deleted successfully.`
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get sensor readings history for a bin
 * GET /api/bins/:id/readings
 */
const getBinReadings = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { limit = 50 } = req.query;

    const [readings] = await pool.query(
      `SELECT * FROM sensor_readings 
       WHERE bin_id = ? 
       ORDER BY reading_timestamp DESC 
       LIMIT ?`,
      [id, parseInt(limit, 10)]
    );

    return res.status(200).json({
      success: true,
      readings: readings.reverse()
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Trigger manual sensor simulation for a single bin
 * POST /api/bins/:id/simulate
 */
const simulateSingleBin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { fill_level } = req.body;

    const updated = await simulateBin(id, fill_level);

    return res.status(200).json({
      success: true,
      message: `Sensor telemetry simulated successfully for Bin ID ${id}.`,
      bin: updated
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Trigger simulation across all active bins
 * POST /api/bins/simulate-all
 */
const simulateAll = async (req, res, next) => {
  try {
    const result = await simulateAllBins();
    return res.status(200).json({
      success: true,
      message: result.message
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllBins,
  getBinById,
  createBin,
  updateBin,
  deleteBin,
  getBinReadings,
  simulateSingleBin,
  simulateAll
};
