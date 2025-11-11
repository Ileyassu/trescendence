const controller = require("../controllers/ChatController");

async function chatRoutes(fastify) {
	fastify.post("/chats/create", { preHandler: [fastify.authenticate] }, controller.createChat);
	fastify.get("/chats/:id", { preHandler: [fastify.authenticate] }, controller.getChatById);
	fastify.get("/chats/:id/messages", { preHandler: [fastify.authenticate] }, controller.getAllMessagesByChatId);
	fastify.get("/chats/:id/messages/:messageId", { preHandler: [fastify.authenticate] }, controller.getMessage);
}

async function chatWebSocketRoutes(fastify) {
	fastify.get("/ws/chat", { websocket: true, preHandler: [fastify.authenticate] }, controller.chatWebSocketHandler);
}

module.exports = { chatRoutes, chatWebSocketRoutes };
