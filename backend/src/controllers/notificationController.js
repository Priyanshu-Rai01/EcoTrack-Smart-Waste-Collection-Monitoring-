const { pool } = require('../config/db');

/**
 * Get in-app notifications for authenticated user
 * GET /api/notifications
 */
const getNotifications = async (req, res, next) => {
  try {
    const { is_read, limit = 50 } = req.query;

    let query = `
      SELECT * FROM notifications 
      WHERE (user_id = ? OR (user_id IS NULL AND ? = 'admin'))
    `;
    const params = [req.user.id, req.user.role];

    if (is_read !== undefined) {
      query += ` AND is_read = ?`;
      params.push(is_read === 'true' || is_read === '1');
    }

    query += ` ORDER BY created_at DESC LIMIT ?`;
    params.push(parseInt(limit, 10));

    const [notifications] = await pool.query(query, params);

    // Unread count
    const [unreadCountRows] = await pool.query(
      `SELECT COUNT(*) as unread_count 
       FROM notifications 
       WHERE (user_id = ? OR (user_id IS NULL AND ? = 'admin')) AND is_read = FALSE`,
      [req.user.id, req.user.role]
    );

    return res.status(200).json({
      success: true,
      unread_count: unreadCountRows[0].unread_count || 0,
      notifications
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark notification as read
 * PATCH /api/notifications/:id/read
 */
const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    await pool.query(
      `UPDATE notifications 
       SET is_read = TRUE 
       WHERE id = ? AND (user_id = ? OR user_id IS NULL)`,
      [id, req.user.id]
    );

    return res.status(200).json({
      success: true,
      message: 'Notification marked as read.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark all notifications as read for current user
 * PATCH /api/notifications/read-all
 */
const markAllAsRead = async (req, res, next) => {
  try {
    await pool.query(
      `UPDATE notifications 
       SET is_read = TRUE 
       WHERE (user_id = ? OR (user_id IS NULL AND ? = 'admin')) AND is_read = FALSE`,
      [req.user.id, req.user.role]
    );

    return res.status(200).json({
      success: true,
      message: 'All notifications marked as read.'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  markAsRead,
  markAllAsRead
};
