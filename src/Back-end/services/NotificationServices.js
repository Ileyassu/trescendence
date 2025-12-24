const db = require("../db/db_config");

function createNotification(
  user_id,
  type,
  sender_id,
  content,
  metadata = null
) {
  const metadataString = metadata ? JSON.stringify(metadata) : null;
  const stmt = db.prepare(`
        INSERT INTO notifications (user_id, type, sender_id, content, metadata)
        VALUES (?, ?, ?, ?, ?)
    `);
  const info = stmt.run(user_id, type, sender_id, content, metadataString);
  return {
    id: info.lastInsertRowid,
    user_id,
    type,
    sender_id,
    content,
    metadata,
    is_read: 0,
    created_at: new Date().toISOString(),
  };
}

function getUserNotifications(user_id, limit = 50, unreadOnly = false) {
  const query = unreadOnly
    ? `SELECT n.id, n.user_id, n.type, n.sender_id, n.content, n.metadata, 
                  n.is_read, n.created_at,
                  u.username as sender_username, u.image_url as sender_image 
           FROM notifications n 
           LEFT JOIN users u ON n.sender_id = u.id 
           WHERE n.user_id = ? AND n.is_read = 0 
           ORDER BY n.created_at DESC 
           LIMIT ?`
    : `SELECT n.id, n.user_id, n.type, n.sender_id, n.content, n.metadata, 
                  n.is_read, n.created_at,
                  u.username as sender_username, u.image_url as sender_image 
           FROM notifications n 
           LEFT JOIN users u ON n.sender_id = u.id 
           WHERE n.user_id = ? 
           ORDER BY n.created_at DESC 
           LIMIT ?`;

  const stmt = db.prepare(query);
  const rows = stmt.all(user_id, limit);

  return rows.map((row) => ({
    id: row.id,
    user_id: row.user_id,
    type: row.type,
    sender_id: row.sender_id,
    content: row.content,
    metadata: row.metadata ? JSON.parse(row.metadata) : null,
    is_read: row.is_read,
    created_at: row.created_at,
    sender_username: row.sender_username,
    sender_image: row.sender_image,
  }));
}

function markAsRead(notification_id, user_id) {
  const stmt = db.prepare(`
        UPDATE notifications SET is_read = 1 
        WHERE id = ? AND user_id = ?
    `);
  const info = stmt.run(notification_id, user_id);
  return info.changes > 0;
}

function markAllAsRead(user_id) {
  const stmt = db.prepare(`
        UPDATE notifications SET is_read = 1 
        WHERE user_id = ? AND is_read = 0
    `);
  const info = stmt.run(user_id);
  return info.changes;
}

function deleteNotification(notification_id, user_id) {
  const stmt = db.prepare(`
        DELETE FROM notifications 
        WHERE id = ? AND user_id = ?
    `);
  const info = stmt.run(notification_id, user_id);
  return info.changes > 0;
}

function getUnreadCount(user_id) {
  const stmt = db.prepare(`
        SELECT COUNT(*) as count 
        FROM notifications 
        WHERE user_id = ? AND is_read = 0
    `);
  const row = stmt.get(user_id);
  return row.count;
}

module.exports = {
  createNotification,
  getUserNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getUnreadCount,
};
