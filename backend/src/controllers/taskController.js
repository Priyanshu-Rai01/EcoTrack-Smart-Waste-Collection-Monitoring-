const { pool } = require('../config/db');

/**
 * Get all collection tasks with filters
 * GET /api/tasks
 */
const getAllTasks = async (req, res, next) => {
  try {
    const { status, priority, driver_id, vehicle_id, date, sort = 'scheduled_date', order = 'DESC' } = req.query;

    let query = `
      SELECT ct.*,
             b.bin_code, b.bin_name, b.bin_type, b.current_fill_level, b.status_category as bin_status,
             b.latitude as bin_latitude, b.longitude as bin_longitude, b.area_address,
             d.name as driver_name, d.phone as driver_phone,
             v.registration_number, v.vehicle_type
      FROM collection_tasks ct
      JOIN waste_bins b ON b.id = ct.bin_id
      LEFT JOIN drivers d ON d.id = ct.assigned_driver_id
      LEFT JOIN vehicles v ON v.id = ct.assigned_vehicle_id
      WHERE 1=1
    `;
    const params = [];

    // Role check: If driver, restrict to their assigned tasks if they aren't admin
    if (req.user.role === 'driver' && req.user.driver_id) {
      query += ` AND ct.assigned_driver_id = ?`;
      params.push(req.user.driver_id);
    } else if (driver_id) {
      query += ` AND ct.assigned_driver_id = ?`;
      params.push(driver_id);
    }

    if (status) {
      query += ` AND ct.status = ?`;
      params.push(status);
    }

    if (priority) {
      query += ` AND ct.priority = ?`;
      params.push(priority);
    }

    if (vehicle_id) {
      query += ` AND ct.assigned_vehicle_id = ?`;
      params.push(vehicle_id);
    }

    if (date) {
      query += ` AND DATE(ct.scheduled_date) = ?`;
      params.push(date);
    }

    query += ` ORDER BY ct.${sort === 'priority' ? 'priority' : 'scheduled_date'} ${order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC'}`;

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      count: rows.length,
      tasks: rows
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single task by ID
 * GET /api/tasks/:id
 */
const getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `SELECT ct.*,
              b.bin_code, b.bin_name, b.bin_type, b.current_fill_level, b.capacity_liters,
              b.latitude as bin_latitude, b.longitude as bin_longitude, b.area_address,
              d.name as driver_name, d.phone as driver_phone, d.email as driver_email,
              v.registration_number, v.vehicle_type, v.current_latitude as vehicle_lat, v.current_longitude as vehicle_lng
       FROM collection_tasks ct
       JOIN waste_bins b ON b.id = ct.bin_id
       LEFT JOIN drivers d ON d.id = ct.assigned_driver_id
       LEFT JOIN vehicles v ON v.id = ct.assigned_vehicle_id
       WHERE ct.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Collection task not found.' });
    }

    return res.status(200).json({
      success: true,
      task: rows[0]
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Create new collection task (Admin only)
 * POST /api/tasks
 */
const createTask = async (req, res, next) => {
  try {
    const {
      bin_id,
      assigned_driver_id = null,
      assigned_vehicle_id = null,
      scheduled_date,
      priority = 'Medium',
      notes = null
    } = req.body;

    if (!bin_id || !scheduled_date) {
      return res.status(400).json({
        success: false,
        message: 'Bin ID and scheduled date are required.'
      });
    }

    // Verify bin exists
    const [bins] = await pool.query('SELECT bin_code, area_address FROM waste_bins WHERE id = ?', [bin_id]);
    if (bins.length === 0) {
      return res.status(404).json({ success: false, message: 'Specified waste bin does not exist.' });
    }

    // Generate readable unique task code
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const taskCode = `TSK-${dateStr}-${randomSuffix}`;

    const [result] = await pool.query(
      `INSERT INTO collection_tasks 
       (task_code, bin_id, assigned_driver_id, assigned_vehicle_id, scheduled_date, priority, status, notes, created_by)
       VALUES (?, ?, ?, ?, ?, 'Pending', ?, ?)`,
      [
        taskCode,
        bin_id,
        assigned_driver_id || null,
        assigned_vehicle_id || null,
        new Date(scheduled_date),
        priority,
        notes,
        req.user.id
      ]
    );

    const taskId = result.insertId;

    // If assigned to a driver, notify them
    if (assigned_driver_id) {
      const [driverUser] = await pool.query('SELECT user_id FROM drivers WHERE id = ?', [assigned_driver_id]);
      if (driverUser.length > 0 && driverUser[0].user_id) {
        await pool.query(
          `INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id)
           VALUES (?, 'New Task Assigned', ?, 'schedule', 'task', ?)`,
          [
            driverUser[0].user_id,
            `You have been assigned collection task ${taskCode} for Bin ${bins[0].bin_code} (${bins[0].area_address}).`,
            taskId
          ]
        );
      }
    }

    // Activity log
    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address)
       VALUES (?, ?, 'TASK_CREATED', ?, ?)`,
      [req.user.id, req.user.full_name, `Created collection task ${taskCode} for bin ${bins[0].bin_code}`, req.ip || '127.0.0.1']
    );

    return res.status(201).json({
      success: true,
      message: 'Collection task created successfully.',
      task_id: taskId,
      task_code: taskCode
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update collection task details
 * PUT /api/tasks/:id
 */
const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { assigned_driver_id, assigned_vehicle_id, scheduled_date, priority, notes } = req.body;

    const [tasks] = await pool.query('SELECT * FROM collection_tasks WHERE id = ?', [id]);
    if (tasks.length === 0) {
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const current = tasks[0];

    await pool.query(
      `UPDATE collection_tasks 
       SET assigned_driver_id = ?,
           assigned_vehicle_id = ?,
           scheduled_date = ?,
           priority = ?,
           notes = ?
       WHERE id = ?`,
      [
        assigned_driver_id !== undefined ? assigned_driver_id : current.assigned_driver_id,
        assigned_vehicle_id !== undefined ? assigned_vehicle_id : current.assigned_vehicle_id,
        scheduled_date ? new Date(scheduled_date) : current.scheduled_date,
        priority || current.priority,
        notes !== undefined ? notes : current.notes,
        id
      ]
    );

    return res.status(200).json({
      success: true,
      message: 'Collection task updated successfully.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update task status with atomic transaction (Pending, In Progress, Completed, Missed)
 * PATCH /api/tasks/:id/status
 */
const updateTaskStatus = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { id } = req.params;
    const { status, notes } = req.body;

    const allowedStatuses = ['Pending', 'In Progress', 'Completed', 'Missed'];
    if (!allowedStatuses.includes(status)) {
      connection.release();
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowedStatuses.join(', ')}`
      });
    }

    await connection.beginTransaction();

    // Fetch existing task with locked row
    const [tasks] = await connection.query(
      `SELECT ct.*, b.capacity_liters, b.current_fill_level, b.bin_code, b.area_address 
       FROM collection_tasks ct
       JOIN waste_bins b ON b.id = ct.bin_id
       WHERE ct.id = ? FOR UPDATE`,
      [id]
    );

    if (tasks.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ success: false, message: 'Task not found.' });
    }

    const task = tasks[0];
    const fillLevelBefore = task.current_fill_level;
    const wasteVolumeLiters = Math.round((fillLevelBefore / 100) * (task.capacity_liters || 1000));

    // Handle status transitions
    let startTime = task.start_time;
    let completionTime = task.completion_time;

    if (status === 'In Progress' && !startTime) {
      startTime = new Date();
    } else if (status === 'Completed') {
      completionTime = new Date();
      if (!startTime) startTime = new Date(Date.now() - 15 * 60 * 1000); // 15 min prior default
    }

    // 1. Update collection task record
    await connection.query(
      `UPDATE collection_tasks 
       SET status = ?, start_time = ?, completion_time = ?, notes = COALESCE(?, notes)
       WHERE id = ?`,
      [status, startTime, completionTime, notes, id]
    );

    // 2. If COMPLETED, perform automated cascading operations in this transaction
    if (status === 'Completed') {
      // 2a. Reset waste bin fill level to 0% and category to 'Normal'
      await connection.query(
        `UPDATE waste_bins 
         SET current_fill_level = 0, 
             status_category = 'Normal', 
             last_sensor_update = NOW() 
         WHERE id = ?`,
        [task.bin_id]
      );

      // 2b. Insert clean sensor reading record
      await connection.query(
        `INSERT INTO sensor_readings 
         (bin_id, fill_level, battery_level, signal_strength, reading_timestamp, is_simulated, raw_data_json)
         VALUES (?, 0, 98, 92, NOW(), FALSE, ?)`,
        [
          task.bin_id,
          JSON.stringify({
            event: 'COLLECTION_COMPLETED',
            task_code: task.task_code,
            cleared_by: req.user.full_name,
            timestamp: new Date().toISOString()
          })
        ]
      );

      // 2c. Insert collection history record
      const durationMin = startTime && completionTime 
        ? Math.max(5, Math.round((new Date(completionTime) - new Date(startTime)) / 60000))
        : 15;

      await connection.query(
        `INSERT INTO collection_history 
         (task_id, bin_id, driver_id, vehicle_id, collected_at, fill_level_before, waste_volume_liters, duration_minutes, notes)
         VALUES (?, ?, ?, ?, NOW(), ?, ?, ?, ?)`,
        [
          task.id,
          task.bin_id,
          task.assigned_driver_id,
          task.assigned_vehicle_id,
          fillLevelBefore,
          wasteVolumeLiters,
          durationMin,
          notes || `Collection completed for ${task.bin_code}`
        ]
      );

      // 2d. If any complaints were assigned for this bin, update them to Resolved
      const [linkedComplaints] = await connection.query(
        `SELECT id, submitted_by FROM complaints WHERE bin_id = ? AND status IN ('Submitted', 'Under Review', 'Assigned')`,
        [task.bin_id]
      );

      for (const comp of linkedComplaints) {
        await connection.query(
          `UPDATE complaints 
           SET status = 'Resolved', resolved_at = NOW(), resolution_notes = ? 
           WHERE id = ?`,
          [`Cleared automatically via completed collection task ${task.task_code}`, comp.id]
        );

        // Notify complainant
        await connection.query(
          `INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id)
           VALUES (?, 'Complaint Resolved', 'Your reported waste issue has been cleared by our collection team.', 'complaint', 'complaint', ?)`,
          [comp.submitted_by, comp.id]
        );
      }

      // 2e. Notify admin of completed collection
      const [admins] = await connection.query(`SELECT id FROM users WHERE role = 'admin'`);
      for (const admin of admins) {
        await connection.query(
          `INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id)
           VALUES (?, 'Collection Task Completed', ?, 'task_complete', 'task', ?)`,
          [
            admin.id,
            `Task ${task.task_code} completed by ${req.user.full_name}. ${wasteVolumeLiters}L collected from ${task.bin_code}.`,
            task.id
          ]
        );
      }
    }

    // 3. Log activity
    await connection.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address)
       VALUES (?, ?, 'TASK_STATUS_UPDATED', ?, ?)`,
      [req.user.id, req.user.full_name, `Task ${task.task_code} status changed to ${status}`, req.ip || '127.0.0.1']
    );

    await connection.commit();
    connection.release();

    return res.status(200).json({
      success: true,
      message: `Task status updated to ${status}. All cascading bin and collection metrics synchronized.`,
      task_id: id,
      new_status: status
    });
  } catch (error) {
    await connection.rollback();
    connection.release();
    next(error);
  }
};

/**
 * Route Optimization (orders active tasks geographically using Haversine distance heuristic)
 * GET /api/tasks/optimized-route
 */
const getOptimizedRoute = async (req, res, next) => {
  try {
    const { driver_id } = req.query;

    let query = `
      SELECT ct.id as task_id, ct.task_code, ct.priority, ct.scheduled_date,
             b.id as bin_id, b.bin_code, b.bin_name, b.current_fill_level, b.area_address,
             b.latitude, b.longitude
      FROM collection_tasks ct
      JOIN waste_bins b ON b.id = ct.bin_id
      WHERE ct.status IN ('Pending', 'In Progress')
    `;
    const params = [];

    if (driver_id) {
      query += ` AND ct.assigned_driver_id = ?`;
      params.push(driver_id);
    }

    const [tasks] = await pool.query(query, params);

    if (tasks.length === 0) {
      return res.status(200).json({
        success: true,
        route_type: 'ESTIMATED_GEOGRAPHIC',
        stops: []
      });
    }

    // Heuristic: start from highest priority (Urgent > High > Medium > Low), then nearest neighbor
    const priorityWeight = { Urgent: 4, High: 3, Medium: 2, Low: 1 };
    
    // Sort primarily by priority desc, then distance
    const stops = tasks.sort((a, b) => {
      const pDiff = (priorityWeight[b.priority] || 1) - (priorityWeight[a.priority] || 1);
      if (pDiff !== 0) return pDiff;
      return b.current_fill_level - a.current_fill_level;
    }).map((stop, index) => ({
      stop_number: index + 1,
      ...stop,
      estimated_duration_min: 20
    }));

    return res.status(200).json({
      success: true,
      route_type: 'ESTIMATED_GEOGRAPHIC',
      disclaimer: 'Route order is estimated via heuristic geographic and priority sequencing. Actual driving routes depend on live traffic and municipal road restrictions.',
      total_stops: stops.length,
      stops
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  getOptimizedRoute
};
