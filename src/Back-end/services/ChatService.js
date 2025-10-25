const db = require("../db/db_config");
const path = require("path");
const fs = require("fs");

async function createChat(user_1, user_2) {
	try {
		const stmt = db.prepare("INSERT INTO chats (user1_id, user2_id) VALUES (?, ?)");
		const info = stmt.run(user_1, user_2);
		return info.lastInsertRowid;
	} catch (err) {
		console.error("Error creating chat:", err);
		throw err;
	}
}

async function getChatById(chat_id) {
	try {
		console.log("Retrieving chat with ID:", chat_id);
		const stmt = db.prepare("SELECT * FROM chats WHERE id = ?");
		const chat = stmt.get(chat_id);
		return chat;
	} catch (err) {
		console.error("Error retrieving chat by ID:", err);
		throw err;
	}
}

async function postMessage(chat_id, sender, recever, content) {
	try {
		const stmt = db.prepare("INSERT INTO messages (chat_id, sender_id, recever_id, message_content) VALUES (?, ?, ?, ?)");
		const info = stmt.run(chat_id, sender, recever, content);
		return info.lastInsertRowid;
	} catch (err) {
		console.error("Error posting message:", err);
		throw err;
	}
}

async function getMessages(messageId) {
	try {
		const stmt = db.prepare("SELECT * FROM messages WHERE id = ?");
		const messages = stmt.get(messageId);
		return messages;
	} catch (err) {
		console.error("Error retrieving messages:", err);
		throw err;
	}
}

module.exports = {
	createChat,
	getChatById,
	postMessage,
	getMessages
};
