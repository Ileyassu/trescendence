const controller = require("../controllers/ChatController");

async function chatRoutes(fastify) {
	fastify.post("/chats/create", { preHandler: [fastify.authenticate] }, controller.createChat);
	fastify.get("/chats/:id", { preHandler: [fastify.authenticate] }, controller.getChatById);
	fastify.post("/chats/:id/message", { preHandler: [fastify.authenticate] }, controller.postMessage);
	fastify.get("/chats/:id/messages/:messageId", { preHandler: [fastify.authenticate] }, controller.getMessages);
}

async function chatWebSocketRoutes(fastify) {
	fastify.get("/ws", { websocket: true, preHandler: [fastify.authenticate] }, (connection, req) => {
		connection.socket.on("message", message => {
			connection.socket.send(`Server received: ${message}`);
		});
	});
}

module.exports = { chatRoutes, chatWebSocketRoutes };
