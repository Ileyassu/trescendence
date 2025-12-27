const NotificationService = require("../services/NotificationServices");
const { ValidationError } = require("../utils/errorHandler");
const time = require("../utils/time");

const green = "\x1b[32m";
const reset = "\x1b[0m";
const bold = "\x1b[1m";

// WebSocket clients map: userId -> connection
let notificationClients = new Map();

// Broadcast notification to a specific user
function broadcastNotification(user_id, notification) {
  if (notificationClients.has(user_id)) {
    const connection = notificationClients.get(user_id);
    try {
      connection.send(
        JSON.stringify({
          type: "notification",
          data: notification,
        })
      );
      console.log(
        `${time()} ${green}${bold}[INFO]${reset} Notification sent to user ${user_id}`
      );
    } catch (error) {
      console.error(`${time()} [ERROR] Failed to send notification:`, error);
    }
  }
}

function getNotifications(request, reply) {
  const user_id = request.user.id;
  const unreadOnly = request.query.unreadOnly === "true";

  try {
    const notifications = NotificationService.getUserNotifications(
      user_id,
      50,
      unreadOnly
    );
    return reply.code(200).send({ notifications });
  } catch (error) {
    console.error(`${time()} [ERROR] Failed to get notifications:`, error);
    throw error;
  }
}

function getUnreadCount(request, reply) {
  const user_id = request.user.id;

  try {
    const count = NotificationService.getUnreadCount(user_id);
    return reply.code(200).send({ count });
  } catch (error) {
    console.error(`${time()} [ERROR] Failed to get unread count:`, error);
    throw error;
  }
}

function markAsRead(request, reply) {
  const user_id = request.user.id;
  const { id } = request.params;
  const notificationId = parseInt(id, 10);

  // Validate notification ID
  if (isNaN(notificationId) || notificationId <= 0) {
    throw ValidationError("Invalid notification ID");
  }

  try {
    const success = NotificationService.markAsRead(notificationId, user_id);
    if (!success) {
      throw ValidationError("Notification not found or unauthorized");
    }
    return reply.code(200).send({ success: true });
  } catch (error) {
    console.error(`${time()} [ERROR] Failed to mark as read:`, error);
    throw error;
  }
}

function markAllAsRead(request, reply) {
  const user_id = request.user.id;

  try {
    const count = NotificationService.markAllAsRead(user_id);
    return reply.code(200).send({ success: true, count });
  } catch (error) {
    console.error(`${time()} [ERROR] Failed to mark all as read:`, error);
    throw error;
  }
}

function deleteNotification(request, reply) {
  const user_id = request.user.id;
  const { id } = request.params;
  const notificationId = parseInt(id, 10);

  // Validate notification ID
  if (isNaN(notificationId) || notificationId <= 0) {
    throw ValidationError("Invalid notification ID");
  }

  try {
    const success = NotificationService.deleteNotification(notificationId, user_id);
    if (!success) {
      throw ValidationError("Notification not found or unauthorized");
    }
    return reply.code(200).send({ success: true });
  } catch (error) {
    console.error(`${time()} [ERROR] Failed to delete notification:`, error);
    throw error;
  }
}

// WebSocket handler
function notificationWebSocketHandler(connection, req, fastify) {
  // Manually verify JWT from query parameter
  const token = req.query.token;

  if (!token) {
    connection.close(4001, "No token provided");
    console.error(
      `${time()} [ERROR] WebSocket connection attempt without token`
    );
    return;
  }

  let user;
  try {
    user = fastify.jwt.verify(token);
  } catch (error) {
    connection.close(4002, "Invalid token");
    console.error(`${time()} [ERROR] Invalid WebSocket token:`, error.message);
    return;
  }

  const user_id = user.id;

  notificationClients.set(user_id, connection);
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} User ${user_id} connected to notifications WebSocket`
  );

  // Send initial unread count
  try {
    const count = NotificationService.getUnreadCount(user_id);
    connection.send(
      JSON.stringify({
        type: "unread_count",
        count,
      })
    );
  } catch (error) {
    console.error(`${time()} [ERROR] Failed to send initial count:`, error);
  }

  // Handle messages from client
  connection.on("message", (message) => {
    try {
      const parsed = JSON.parse(message.toString("utf8"));

      if (parsed.action === "mark_read" && parsed.notificationId) {
        NotificationService.markAsRead(parsed.notificationId, user_id);
        const count = NotificationService.getUnreadCount(user_id);
        connection.send(
          JSON.stringify({
            type: "unread_count",
            count,
          })
        );
      } else if (parsed.action === "mark_all_read") {
        NotificationService.markAllAsRead(user_id);
        connection.send(
          JSON.stringify({
            type: "unread_count",
            count: 0,
          })
        );
      }
    } catch (error) {
      console.error(
        `${time()} [ERROR] Error handling notification WebSocket message:`,
        error
      );
      connection.send(JSON.stringify({ error: "Failed to process request" }));
    }
  });

  connection.on("close", () => {
    notificationClients.delete(user_id);
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} User ${user_id} disconnected from notifications WebSocket`
    );
  });
}

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  notificationWebSocketHandler,
  broadcastNotification,
  notificationClients,
};
