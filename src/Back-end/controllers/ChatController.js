const ChatService = require("../services/ChatService");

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

async function postMessage(request, reply) {
	const { id } = request.params;
	const sender = request.body.sender;
	const recever = request.body.recever;
	const content = request.body.content;

	try {
		const message = await ChatService.postMessage(id, sender, recever, content);
		return reply.code(201).send({ message: message });
	} catch (err) {
		return reply.code(500).send({ error: "Failed to post message", details: err });
	}
}

async function getMessages(request, reply) {
	const { messageId } = request.params;

	try {
		const messages = await ChatService.getMessages(messageId);
		return reply.code(200).send({ messages: messages });
	} catch (err) {
		return reply.code(500).send({ error: "Failed to get messages", details: err });
	}
}

module.exports = {
	createChat,
	getChatById,
	postMessage,
	getMessages
};
