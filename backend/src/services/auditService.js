const { query } = require('../config/db');

async function recordAudit({ user, action, entityType, entityId = null, details, req = null }) {
  try {
    const ipAddress = req
      ? req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown'
      : 'system';

    await query(
      `INSERT INTO audit_logs (user_id, user_name, user_role, action, entity_type, entity_id, details, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user ? user.id : null,
        user ? user.name : 'System',
        user ? user.role : 'system',
        action,
        entityType,
        entityId,
        details,
        String(ipAddress).slice(0, 60),
      ]
    );
  } catch (err) {
    console.error('Failed to record audit log:', err.message);
  }
}

module.exports = { recordAudit };
