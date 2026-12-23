const { pool } = require('../config/db');

/**
 * Get complaints list with role-aware filtering
 * GET /api/complaints
 */
const getAllComplaints = async (req, res, next) => {
  try {
    const { status, category, priority, bin_id } = req.query;

    let query = `
      SELECT c.*,
             u.full_name as submitter_name, u.email as submitter_email, u.phone as submitter_phone,
             b.bin_code, b.bin_name, b.area_address as bin_address
      FROM complaints c
      JOIN users u ON u.id = c.submitted_by
      LEFT JOIN waste_bins b ON b.id = c.bin_id
      WHERE 1=1
    `;
    const params = [];

    // Role-based visibility: citizens can only see their own complaints
    if (req.user.role === 'user') {
      query += ` AND c.submitted_by = ?`;
      params.push(req.user.id);
    }

    if (status) {
      query += ` AND c.status = ?`;
      params.push(status);
    }

    if (category) {
      query += ` AND c.category = ?`;
      params.push(category);
    }

    if (priority) {
      query += ` AND c.priority = ?`;
      params.push(priority);
    }

    if (bin_id) {
      query += ` AND c.bin_id = ?`;
      params.push(bin_id);
    }

    query += ` ORDER BY c.created_at DESC`;

    const [rows] = await pool.query(query, params);

    return res.status(200).json({
      success: true,
      count: rows.length,
      complaints: rows
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get single complaint by ID
 * GET /api/complaints/:id
 */
const getComplaintById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const [rows] = await pool.query(
      `SELECT c.*,
              u.full_name as submitter_name, u.email as submitter_email, u.phone as submitter_phone,
              b.bin_code, b.bin_name, b.area_address as bin_address, b.latitude as bin_lat, b.longitude as bin_lng
       FROM complaints c
       JOIN users u ON u.id = c.submitted_by
       LEFT JOIN waste_bins b ON b.id = c.bin_id
       WHERE c.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const complaint = rows[0];

    // Citizen can only access their own complaint
    if (req.user.role === 'user' && complaint.submitted_by !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized to view this complaint.' });
    }

    return res.status(200).json({
      success: true,
      complaint
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Submit new complaint
 * POST /api/complaints
 */
const createComplaint = async (req, res, next) => {
  try {
    const {
      category,
      description,
      location,
      bin_id = null,
      priority = 'Medium',
      photo_url = null
    } = req.body;

    if (!category || !description || !location) {
      return res.status(400).json({
        success: false,
        message: 'Category, description, and location are required.'
      });
    }

    // Generate unique code
    const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const randSuffix = Math.floor(100 + Math.random() * 900);
    const complaintCode = `CMP-${dateStr}-${randSuffix}`;

    const [result] = await pool.query(
      `INSERT INTO complaints 
       (complaint_code, submitted_by, category, description, location, bin_id, photo_url, priority, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Submitted')`,
      [
        complaintCode,
        req.user.id,
        category,
        description.trim(),
        location.trim(),
        bin_id || null,
        photo_url || null,
        priority
      ]
    );

    const complaintId = result.insertId;

    // In-app notification for admin
    const [admins] = await pool.query('SELECT id FROM users WHERE role = "admin"');
    for (const admin of admins) {
      await pool.query(
        `INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id)
         VALUES (?, ?, ?, 'complaint', 'complaint', ?)`,
        [
          admin.id,
          `New Complaint: ${category}`,
          `${req.user.full_name} submitted complaint ${complaintCode} at ${location}.`,
          complaintId
        ]
      );
    }

    // Log activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address)
       VALUES (?, ?, 'COMPLAINT_SUBMITTED', ?, ?)`,
      [req.user.id, req.user.full_name, `Submitted complaint ${complaintCode}`, req.ip || '127.0.0.1']
    );

    return res.status(201).json({
      success: true,
      message: 'Complaint submitted successfully.',
      complaint_id: complaintId,
      complaint_code: complaintCode
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update complaint status & resolution notes (Admin only)
 * PATCH /api/complaints/:id/status
 */
const updateComplaintStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, resolution_notes, priority } = req.body;

    const allowed = ['Submitted', 'Under Review', 'Assigned', 'Resolved', 'Rejected'];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${allowed.join(', ')}`
      });
    }

    const [complaints] = await pool.query('SELECT * FROM complaints WHERE id = ?', [id]);
    if (complaints.length === 0) {
      return res.status(404).json({ success: false, message: 'Complaint not found.' });
    }

    const current = complaints[0];
    const isResolved = status === 'Resolved';
    const resolvedAt = isResolved ? new Date() : (status === 'Submitted' ? null : current.resolved_at);

    await pool.query(
      `UPDATE complaints 
       SET status = ?, 
           resolution_notes = COALESCE(?, resolution_notes), 
           priority = COALESCE(?, priority),
           resolved_at = ?
       WHERE id = ?`,
      [status, resolution_notes, priority, resolvedAt, id]
    );

    // Notify complainant of status change
    await pool.query(
      `INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id)
       VALUES (?, ?, ?, 'complaint', 'complaint', ?)`,
      [
        current.submitted_by,
        `Complaint Update: ${current.complaint_code}`,
        `Your complaint status has been updated to "${status}". ${resolution_notes ? 'Note: ' + resolution_notes : ''}`,
        id
      ]
    );

    // Log activity
    await pool.query(
      `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address)
       VALUES (?, ?, 'COMPLAINT_STATUS_UPDATED', ?, ?)`,
      [req.user.id, req.user.full_name, `Updated complaint ${current.complaint_code} to ${status}`, req.ip || '127.0.0.1']
    );

    return res.status(200).json({
      success: true,
      message: `Complaint status updated to ${status}.`
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllComplaints,
  getComplaintById,
  createComplaint,
  updateComplaintStatus
};
