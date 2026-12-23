const { pool } = require('../config/db');

/**
 * Categorize bin fill level according to system specifications
 * - 0–59%: Normal
 * - 60–79%: Nearly Full
 * - 80–99%: Collection Required
 * - 100%: Overflowing
 */
const getStatusCategory = (fillLevel) => {
  const level = Math.max(0, Math.min(100, parseInt(fillLevel, 10) || 0));
  if (level >= 100) return 'Overflowing';
  if (level >= 80) return 'Collection Required';
  if (level >= 60) return 'Nearly Full';
  return 'Normal';
};

/**
 * Evaluate bin fill level and trigger notifications with duplicate prevention
 * @param {Object} bin - { id, bin_code, bin_name, current_fill_level, area_address }
 * @param {Object} [connection] - Optional existing transaction connection
 */
const checkAndTriggerBinAlert = async (bin, connection = null) => {
  const conn = connection || pool;
  const fillLevel = parseInt(bin.current_fill_level, 10);

  if (fillLevel < 80) {
    return; // No alert threshold reached
  }

  const isOverflow = fillLevel >= 100;
  const alertType = isOverflow ? 'overflow_alert' : 'fill_alert';
  const alertTitle = isOverflow
    ? `CRITICAL: Bin Overflow Alert (${bin.bin_code})`
    : `WARNING: Collection Threshold Exceeded (${bin.bin_code})`;
  const alertMessage = isOverflow
    ? `Bin ${bin.bin_code} (${bin.bin_name}) at ${bin.area_address || 'designated location'} is 100% full and overflowing! Immediate dispatch needed.`
    : `Bin ${bin.bin_code} (${bin.bin_name}) has reached ${fillLevel}% capacity. Collection required.`;

  // Prevent duplicate unread alert for this bin within the past 12 hours
  const [existing] = await conn.query(
    `SELECT id FROM notifications 
     WHERE related_entity_type = 'bin' 
       AND related_entity_id = ? 
       AND type = ? 
       AND is_read = FALSE 
       AND created_at >= DATE_SUB(NOW(), INTERVAL 12 HOUR)
     LIMIT 1`,
    [bin.id, alertType]
  );

  if (existing.length > 0) {
    // Duplicate suppressed
    return;
  }

  // Find admin users to notify
  const [adminUsers] = await conn.query(
    `SELECT id FROM users WHERE role = 'admin'`
  );

  for (const admin of adminUsers) {
    await conn.query(
      `INSERT INTO notifications (user_id, title, message, type, related_entity_type, related_entity_id, is_read, created_at)
       VALUES (?, ?, ?, ?, 'bin', ?, FALSE, NOW())`,
      [admin.id, alertTitle, alertMessage, alertType, bin.id]
    );
  }

  // Also log activity
  await conn.query(
    `INSERT INTO activity_logs (user_id, user_name, action, details, ip_address, created_at)
     VALUES (NULL, 'System Monitor', 'THRESHOLD_ALERT_TRIGGERED', ?, '127.0.0.1', NOW())`,
    [`Alert generated for ${bin.bin_code} at ${fillLevel}% (${isOverflow ? 'Overflowing' : 'Collection Required'})`]
  );
};

module.exports = {
  getStatusCategory,
  checkAndTriggerBinAlert
};
