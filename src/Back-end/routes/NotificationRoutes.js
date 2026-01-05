const controller = require("../controllers/NotificationController");

async function notificationRoutes(fastify) {
  
  fastify.get(
    "/notifications",
    { preHandler: [fastify.authenticate] },
    controller.getNotifications
  );
  fastify.get(
    "/notifications/unread-count",
    { preHandler: [fastify.authenticate] },
    controller.getUnreadCount
  );
  fastify.put(
    "/notifications/:id/read",
    { preHandler: [fastify.authenticate] },
    controller.markAsRead
  );
  fastify.put(
    "/notifications/read-all",
    { preHandler: [fastify.authenticate] },
    controller.markAllAsRead
  );
  fastify.delete(
    "/notifications/:id",
    { preHandler: [fastify.authenticate] },
    controller.deleteNotification
  );
}

async function notificationWebSocketRoutes(fastify) {
  
  fastify.get(
    "/ws/notifications",
    {
      websocket: true,
    },
    (connection, req) =>
      controller.notificationWebSocketHandler(connection, req, fastify)
  );
}

module.exports = { notificationRoutes, notificationWebSocketRoutes };
