const { query } = require('../config/db');

async function createNotification(connOrNull, { userId, title, message, type, entityType = null, entityId = null, linkUrl = null }) {
  const sql = `
    INSERT INTO notifications (user_id, title, message, type, entity_type, entity_id, link_url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `;
  const params = [userId, title, message, type, entityType, entityId, linkUrl];
  if (connOrNull) {
    await connOrNull.execute(sql, params);
  } else {
    await query(sql, params);
  }
}

async function notifyAdmins(connOrNull, { title, message, type, entityType = null, entityId = null, linkUrl = '/admin/problems' }) {
  const sql = "SELECT id FROM users WHERE role = 'admin' AND status = 'active'";
  const admins = connOrNull ? (await connOrNull.execute(sql))[0] : await query(sql);
  for (const admin of admins) {
    await createNotification(connOrNull, {
      userId: admin.id,
      title,
      message,
      type,
      entityType,
      entityId,
      linkUrl,
    });
  }
}

async function notifyExperts(connOrNull, { title, message, type, entityType = null, entityId = null, linkUrl = '/expert/problems', specificExpertId = null }) {
  if (specificExpertId) {
    await createNotification(connOrNull, {
      userId: specificExpertId,
      title,
      message,
      type,
      entityType,
      entityId,
      linkUrl,
    });
    return;
  }

  const sql = "SELECT id FROM users WHERE role = 'expert' AND status = 'active'";
  const experts = connOrNull ? (await connOrNull.execute(sql))[0] : await query(sql);
  for (const expert of experts) {
    await createNotification(connOrNull, {
      userId: expert.id,
      title,
      message,
      type,
      entityType,
      entityId,
      linkUrl,
    });
  }
}

module.exports = {
  createNotification,
  notifyAdmins,
  notifyExperts,
};
