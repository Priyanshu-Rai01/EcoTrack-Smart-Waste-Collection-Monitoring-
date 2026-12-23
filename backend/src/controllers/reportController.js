const { pool } = require('../config/db');

/**
 * Get comprehensive analytics summary report with date range filters
 * GET /api/reports/summary
 */
const getSummaryReport = async (req, res, next) => {
  try {
    const { start_date, end_date } = req.query;

    let dateFilter = '';
    const params = [];

    if (start_date && end_date) {
      dateFilter = ` AND DATE(collected_at) BETWEEN ? AND ?`;
      params.push(start_date, end_date);
    } else if (start_date) {
      dateFilter = ` AND DATE(collected_at) >= ?`;
      params.push(start_date);
    } else if (end_date) {
      dateFilter = ` AND DATE(collected_at) <= ?`;
      params.push(end_date);
    }

    // Collection aggregates
    const [collectionTotals] = await pool.query(
      `SELECT 
        COUNT(*) as total_collections,
        COALESCE(SUM(waste_volume_liters), 0) as total_volume_collected_liters,
        COALESCE(AVG(fill_level_before), 0) as avg_fill_before_collection,
        COALESCE(AVG(duration_minutes), 0) as avg_collection_duration_min
       FROM collection_history
       WHERE 1=1 ${dateFilter}`,
      params
    );

    // Tasks breakdown in this period
    let taskDateFilter = '';
    const taskParams = [];
    if (start_date && end_date) {
      taskDateFilter = ` AND DATE(scheduled_date) BETWEEN ? AND ?`;
      taskParams.push(start_date, end_date);
    }

    const [taskBreakdown] = await pool.query(
      `SELECT 
        COUNT(*) as total_tasks,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) as completed_tasks,
        SUM(CASE WHEN status = 'Missed' THEN 1 ELSE 0 END) as missed_tasks,
        SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending_tasks,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) as in_progress_tasks
       FROM collection_tasks
       WHERE 1=1 ${taskDateFilter}`,
      taskParams
    );

    // Complaint metrics in period
    let complaintDateFilter = '';
    const complaintParams = [];
    if (start_date && end_date) {
      complaintDateFilter = ` AND DATE(created_at) BETWEEN ? AND ?`;
      complaintParams.push(start_date, end_date);
    }

    const [complaintMetrics] = await pool.query(
      `SELECT 
        COUNT(*) as total_complaints,
        SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END) as resolved_complaints,
        SUM(CASE WHEN status IN ('Submitted', 'Under Review', 'Assigned') THEN 1 ELSE 0 END) as open_complaints,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected_complaints
       FROM complaints
       WHERE 1=1 ${complaintDateFilter}`,
      complaintParams
    );

    // Calculate efficiency
    const completed = parseInt(taskBreakdown[0].completed_tasks || 0, 10);
    const missed = parseInt(taskBreakdown[0].missed_tasks || 0, 10);
    const totalFinished = completed + missed;
    const efficiencyRate = totalFinished > 0 ? Math.round((completed / totalFinished) * 100) : 100;

    return res.status(200).json({
      success: true,
      report: {
        filter: {
          start_date: start_date || 'All Time',
          end_date: end_date || 'Present'
        },
        collections: {
          total_collections: parseInt(collectionTotals[0].total_collections || 0, 10),
          total_volume_liters: parseInt(collectionTotals[0].total_volume_collected_liters || 0, 10),
          avg_fill_before: Math.round(collectionTotals[0].avg_fill_before_collection || 0),
          avg_duration_minutes: Math.round(collectionTotals[0].avg_collection_duration_min || 0)
        },
        tasks: {
          total: parseInt(taskBreakdown[0].total_tasks || 0, 10),
          completed: completed,
          missed: missed,
          pending: parseInt(taskBreakdown[0].pending_tasks || 0, 10),
          in_progress: parseInt(taskBreakdown[0].in_progress_tasks || 0, 10),
          efficiency_rate_pct: efficiencyRate
        },
        complaints: {
          total: parseInt(complaintMetrics[0].total_complaints || 0, 10),
          resolved: parseInt(complaintMetrics[0].resolved_complaints || 0, 10),
          open: parseInt(complaintMetrics[0].open_complaints || 0, 10),
          rejected: parseInt(complaintMetrics[0].rejected_complaints || 0, 10),
          resolution_rate_pct: complaintMetrics[0].total_complaints > 0
            ? Math.round((complaintMetrics[0].resolved_complaints / complaintMetrics[0].total_complaints) * 100)
            : 100
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get detailed bin inventory & status report
 * GET /api/reports/bins
 */
const getBinsReport = async (req, res, next) => {
  try {
    const [bins] = await pool.query(`
      SELECT b.id, b.bin_code, b.bin_name, b.bin_type, b.capacity_liters,
             b.current_fill_level, b.status_category, b.area_address,
             b.operational_status, b.collection_schedule, b.last_sensor_update,
             COUNT(ch.id) as lifetime_collections_count,
             COALESCE(SUM(ch.waste_volume_liters), 0) as lifetime_waste_volume_liters
      FROM waste_bins b
      LEFT JOIN collection_history ch ON ch.bin_id = b.id
      GROUP BY b.id
      ORDER BY b.current_fill_level DESC
    `);

    return res.status(200).json({
      success: true,
      count: bins.length,
      bins
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get driver & vehicle performance report
 * GET /api/reports/fleet
 */
const getFleetReport = async (req, res, next) => {
  try {
    const [drivers] = await pool.query(`
      SELECT d.id, d.name, d.phone, d.email, d.availability_status,
             v.registration_number, v.vehicle_type,
             COUNT(ct.id) as assigned_tasks,
             SUM(CASE WHEN ct.status = 'Completed' THEN 1 ELSE 0 END) as completed_tasks,
             SUM(CASE WHEN ct.status = 'Missed' THEN 1 ELSE 0 END) as missed_tasks,
             COALESCE(SUM(ch.waste_volume_liters), 0) as total_volume_hauled_liters
      FROM drivers d
      LEFT JOIN vehicles v ON v.id = d.assigned_vehicle_id
      LEFT JOIN collection_tasks ct ON ct.assigned_driver_id = d.id
      LEFT JOIN collection_history ch ON ch.driver_id = d.id
      GROUP BY d.id, d.name, d.phone, d.email, d.availability_status, v.registration_number, v.vehicle_type
    `);

    return res.status(200).json({
      success: true,
      drivers
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Export data to CSV
 * GET /api/reports/export?type=collections|bins|complaints|tasks
 */
const exportCsv = async (req, res, next) => {
  try {
    const { type = 'collections' } = req.query;

    let csvContent = '';
    let filename = `report-${type}-${Date.now()}.csv`;

    if (type === 'collections') {
      const [rows] = await pool.query(`
        SELECT ch.id, ch.collected_at, b.bin_code, b.bin_name, b.area_address,
               d.name as driver_name, v.registration_number,
               ch.fill_level_before, ch.waste_volume_liters, ch.duration_minutes, ch.notes
        FROM collection_history ch
        JOIN waste_bins b ON b.id = ch.bin_id
        LEFT JOIN drivers d ON d.id = ch.driver_id
        LEFT JOIN vehicles v ON v.id = ch.vehicle_id
        ORDER BY ch.collected_at DESC
      `);

      csvContent = 'History ID,Collected At,Bin Code,Bin Name,Area Address,Driver,Vehicle,Fill Level Before (%),Waste Volume (Liters),Duration (Min),Notes\n';
      rows.forEach(r => {
        csvContent += `"${r.id}","${new Date(r.collected_at).toISOString()}","${r.bin_code}","${r.bin_name}","${r.area_address}","${r.driver_name || 'N/A'}","${r.registration_number || 'N/A'}","${r.fill_level_before}","${r.waste_volume_liters}","${r.duration_minutes}","${(r.notes || '').replace(/"/g, '""')}"\n`;
      });
    } else if (type === 'bins') {
      const [rows] = await pool.query(`
        SELECT bin_code, bin_name, bin_type, capacity_liters, current_fill_level,
               status_category, operational_status, collection_schedule, latitude, longitude, area_address, last_sensor_update
        FROM waste_bins
        ORDER BY bin_code ASC
      `);

      csvContent = 'Bin Code,Bin Name,Type,Capacity (L),Fill Level (%),Status,Operational Status,Schedule,Latitude,Longitude,Area Address,Last Telemetry\n';
      rows.forEach(r => {
        csvContent += `"${r.bin_code}","${r.bin_name}","${r.bin_type}","${r.capacity_liters}","${r.current_fill_level}","${r.status_category}","${r.operational_status}","${r.collection_schedule}","${r.latitude}","${r.longitude}","${r.area_address}","${new Date(r.last_sensor_update).toISOString()}"\n`;
      });
    } else if (type === 'complaints') {
      const [rows] = await pool.query(`
        SELECT c.complaint_code, u.full_name as submitted_by, c.category, c.priority, c.status,
               c.location, b.bin_code, c.description, c.resolution_notes, c.created_at, c.resolved_at
        FROM complaints c
        JOIN users u ON u.id = c.submitted_by
        LEFT JOIN waste_bins b ON b.id = c.bin_id
        ORDER BY c.created_at DESC
      `);

      csvContent = 'Complaint Code,Submitted By,Category,Priority,Status,Location,Bin Code,Description,Resolution Notes,Created At,Resolved At\n';
      rows.forEach(r => {
        csvContent += `"${r.complaint_code}","${r.submitted_by}","${r.category}","${r.priority}","${r.status}","${r.location}","${r.bin_code || 'N/A'}","${(r.description || '').replace(/"/g, '""')}","${(r.resolution_notes || '').replace(/"/g, '""')}","${new Date(r.created_at).toISOString()}","${r.resolved_at ? new Date(r.resolved_at).toISOString() : 'N/A'}"\n`;
      });
    } else {
      return res.status(400).json({ success: false, message: 'Invalid export type. Use collections, bins, or complaints.' });
    }

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSummaryReport,
  getBinsReport,
  getFleetReport,
  exportCsv
};
