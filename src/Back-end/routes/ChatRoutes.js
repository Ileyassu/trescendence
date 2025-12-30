const controller = require("../controllers/ChatController");

async function chatRoutes(fastify) {
	fastify.post("/chats/create", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 10, timeWindow: '1 minute' }}
	}, controller.createChat);
	fastify.get("/chats/:id", { preHandler: [fastify.authenticate] }, controller.getChatById);
	fastify.get("/chats/:id/messages", { preHandler: [fastify.authenticate] }, controller.getAllMessagesByChatId);
	fastify.get("/chats/:id/messages/:messageId", { preHandler: [fastify.authenticate] }, controller.getMessage);
}

async function chatWebSocketRoutes(fastify) {
	fastify.get(
		"/ws/chat",
		{ websocket: true },
		(connection, req) => controller.chatWebSocketHandler(connection, req, fastify)
	);
}

module.exports = { chatRoutes, chatWebSocketRoutes };
