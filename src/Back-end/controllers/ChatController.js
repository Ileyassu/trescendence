const ChatService = require("../services/ChatService");
let clients = new Map();

async function createChat(request, reply) {
	const user_1 = request.body.user_1;
	const user_2 = request.body.user_2;
	try {
		const chat = await ChatService.createChat(user_1, user_2);
		return reply.code(201).send({ chat: chat });
	} catch (error) {
		return reply.code(500).send({ error: "Failed to create chat", details: error });
	}
}

async function getChatById(request, reply) {
	const { id } = request.params;

	try {
		const res = await ChatService.getChatById(id);
		return reply.code(200).send({ chat: res });
	} catch (err) {
		return reply.code(500).send({ error: "Failed to get chat by id", details: err });
	}
}

async function getMessage(request, reply) {
	const { messageId } = request.params;

	try {
		const message = await ChatService.getMessage(messageId);
		return reply.code(200).send({ message: message });
	} catch (err) {
		return reply.code(500).send({ error: "Failed to get message", details: err });
	}
}

async function getAllMessagesByChatId(request, reply) {
	const { id } = request.params;

	try {
		const messages = await ChatService.getAllMessagesByChatId(id);
		return reply.code(200).send({ messages: messages });
	} catch (err) {
		return reply.code(500).send({ error: "Failed to get all messages for chat", details: err });
	}
}

async function chatWebSocketHandler(connection, req) {
	const userId = req.user.id;
	clients.set(userId, connection);

	connection.on('message', async (message) => {
		const { chatId, messageText } = JSON.parse(message.toString('utf8'));
		try {
			const chat = await ChatService.getChatById(chatId);
			let receiverId;
			if (chat.user1_id === userId)
				receiverId = chat.user2_id;
			else if (chat.user2_id === userId)
				receiverId = chat.user1_id;
			else {
				connection.send("You are not a participant of this chat");
				return;
			}
			await ChatService.postMessage(chatId, userId, receiverId, messageText);
			if (clients.has(receiverId)) {
				const response = { chatId: chatId, senderId: userId, content: messageText };
				clients.get(receiverId).send(JSON.stringify(response));
			}
			// connection.send(JSON.stringify(savedMessage));
		} catch (err) {
			console.error("Error handling WebSocket message:", err);
			connection.send(JSON.stringify({ error: "Failed to send message", details: err.message }));
		}
	});

	connection.on('close', () => {
		clients.delete(userId);
	});
}

module.exports = {
	createChat,
	getChatById,
	getMessage,
	getAllMessagesByChatId,
	chatWebSocketHandler
};
