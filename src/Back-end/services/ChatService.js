const db = require("../db/db_config");
const { NotFoundError } = require("../utils/errorHandler");

function createChat(user1Id, user2Id) {
  
  const existingChat = db
    .prepare(
      `SELECT id FROM chats 
       WHERE (user1_id = ? AND user2_id = ?) 
       OR (user1_id = ? AND user2_id = ?)`
    )
    .get(user1Id, user2Id, user2Id, user1Id);

  if (existingChat) {
    return existingChat.id;
  }

  
  const result = db
    .prepare("INSERT INTO chats (user1_id, user2_id) VALUES (?, ?)")
    .run(user1Id, user2Id);

  return result.lastInsertRowid;
}

function getChatById(chatId) {
  return db.prepare("SELECT * FROM chats WHERE id = ?").get(chatId);
}

function getChatsByUserId(userId) {
  return db
    .prepare(
      `SELECT * FROM chats 
       WHERE user1_id = ? OR user2_id = ?`
    )
    .all(userId, userId);
}

function getMessage(messageId) {
  return db.prepare("SELECT * FROM messages WHERE id = ?").get(messageId);
}

function getAllMessagesByChatId(chatId) {
  return db
    .prepare(
      `SELECT * FROM messages 
       WHERE chat_id = ? 
       ORDER BY time ASC`
    )
    .all(chatId);
}

function createMessage(chatId, senderId, receiverId, messageContent) {
  const result = db
    .prepare(
      `INSERT INTO messages (chat_id, sender_id, receiver_id, message_content) 
       VALUES (?, ?, ?, ?)`
    )
    .run(chatId, senderId, receiverId, messageContent);

  return result.lastInsertRowid;
}

function postMessage(chatId, senderId, receiverId, messageContent) {
  return createMessage(chatId, senderId, receiverId, messageContent);
}

function getOtherUserId(chatId, userId) {
  const chat = getChatById(chatId);
  if (!chat) {
    throw NotFoundError("Chat not found");
  }

  return chat.user1_id === userId ? chat.user2_id : chat.user1_id;
}

function deleteChat(chatId) {
  
  db.prepare("DELETE FROM messages WHERE chat_id = ?").run(chatId);

  
  const result = db.prepare("DELETE FROM chats WHERE id = ?").run(chatId);

  return result.changes > 0;
}

module.exports = {
  createChat,
  getChatById,
  getChatsByUserId,
  getMessage,
  getAllMessagesByChatId,
  createMessage,
  postMessage,
  getOtherUserId,
  deleteChat,
};
