const ChatService = require("../services/ChatService");
const NotificationService = require("../services/NotificationServices");
const {
  validateMessage,
  validateChatId,
  validateUserId,
} = require("../utils/validation");
const { ValidationError, NotFoundError } = require("../utils/errorHandler");
const time = require("../utils/time");

const green = "\x1b[32m";
const reset = "\x1b[0m";
const bold = "\x1b[1m";

// Map of userId -> Set of connections (supports multiple connections per user)
let clients = new Map();

// Helper function to add a connection for a user
function addConnection(userId, connection) {
  if (!clients.has(userId)) {
    clients.set(userId, new Set());
  }
  clients.get(userId).add(connection);
}

// Helper function to remove a connection for a user
function removeConnection(userId, connection) {
  if (clients.has(userId)) {
    clients.get(userId).delete(connection);
    if (clients.get(userId).size === 0) {
      clients.delete(userId);
    }
  }
}

// Helper function to send message to all connections of a user
function sendToUser(userId, message) {
  if (clients.has(userId)) {
    const connections = clients.get(userId);
    const messageStr =
      typeof message === "string" ? message : JSON.stringify(message);
    connections.forEach((conn) => {
      try {
        conn.send(messageStr);
      } catch (err) {
        console.error(
          `${time()} [ERROR] Failed to send message to connection:`,
          err.message
        );
      }
    });
    return connections.size;
  }
  return 0;
}

async function createChat(request, reply) {
  const user_1 = request.body.user_1;
  const user_2 = request.body.user_2;

  if (!user_1 || !user_2)
    throw ValidationError("user_1 and user_2 are required");

  // Validate both user IDs
  const user1Validation = validateUserId(user_1, "user_1");
  if (!user1Validation.valid) throw ValidationError(user1Validation.error);

  const user2Validation = validateUserId(user_2, "user_2");
  if (!user2Validation.valid) throw ValidationError(user2Validation.error);

  // Prevent creating chat with yourself
  if (user1Validation.value === user2Validation.value) {
    throw ValidationError("Cannot create chat with yourself");
  }

  const chat = await ChatService.createChat(
    user1Validation.value,
    user2Validation.value
  );
  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}Chat created - Chat ID: ${chat}, User1: ${
      user1Validation.value
    }, User2: ${user2Validation.value}${reset}`
  );
  return reply.code(201).send({ chat: chat });
}

async function getChatById(request, reply) {
  const { id } = request.params;

  // Validate chat ID
  const validation = validateChatId(id);
  if (!validation.valid) throw ValidationError(validation.error);

  const res = await ChatService.getChatById(validation.value);
  if (!res) throw NotFoundError("Chat not found");
  return reply.code(200).send({ chat: res });
}

async function getChatsByUserId(request, reply) {
  const userId = parseInt(request.params.userId);
  const requestingUserId = request.user.id;

  // Users can only get their own chats
  if (userId !== requestingUserId) {
    return reply
      .status(403)
      .send({ error: "Forbidden: Can only access your own chats" });
  }

  const chats = ChatService.getChatsByUserId(userId);
  return reply.send({ code: "OK", chats: chats });
}

async function getMessage(request, reply) {
  const { messageId } = request.params;
  const message = await ChatService.getMessage(messageId);
  return reply.code(200).send({ message: message });
}

async function getAllMessagesByChatId(request, reply) {
  const { id } = request.params;
  const messages = await ChatService.getAllMessagesByChatId(id);
  return reply.code(200).send({ messages: messages });
}

async function chatWebSocketHandler(connection, req, fastify) {
  // Verify token from query parameter
  const token = req.query.token;
  if (!token) {
    connection.close(4001, "Authentication required");
    console.error(`${time()} [ERROR] WebSocket connection without token`);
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

  const userId = user.id;
  addConnection(userId, connection);

  console.log(
    `${time()} ${green}${bold}[INFO]${reset} ${bold}User ${userId} connected to chat WebSocket (${
      clients.get(userId)?.size || 0
    } active connections)${reset}`
  );

  connection.on("message", async (message) => {
    try {
      console.log(
        `${time()} ${green}${bold}[INFO]${reset} ${bold}Received WebSocket message from user ${userId}${reset}`
      );
      const parsed = JSON.parse(message.toString("utf8"));
      const { chatId, messageText } = parsed;

      console.log(
        `${time()} ${green}${bold}[INFO]${reset} ${bold}Message data - Chat: ${chatId}, Length: ${
          messageText?.length
        }${reset}`
      );

      // Validate chatId (number only)
      const chatIdValidation = validateChatId(chatId);
      if (!chatIdValidation.valid) {
        connection.send(JSON.stringify({ error: chatIdValidation.error }));
        return;
      }

      // Validate message (max 500 chars, no HTML)
      const messageValidation = validateMessage(messageText);
      if (!messageValidation.valid) {
        connection.send(JSON.stringify({ error: messageValidation.error }));
        return;
      }

      const sanitizedMessage = messageValidation.value;

      const chat = await ChatService.getChatById(chatIdValidation.value);
      if (!chat) {
        connection.send(JSON.stringify({ error: "Chat not found" }));
        return;
      }

      let receiverId;
      if (chat.user1_id === userId) receiverId = chat.user2_id;
      else if (chat.user2_id === userId) receiverId = chat.user1_id;
      else {
        connection.send(
          JSON.stringify({ error: "You are not a participant of this chat" })
        );
        return;
      }

      await ChatService.postMessage(
        chatIdValidation.value,
        userId,
        receiverId,
        sanitizedMessage
      );
      console.log(
        `${time()} ${green}${bold}[INFO]${reset} ${bold}Message sent - Chat ID: ${
          chatIdValidation.value
        }, From: ${userId}, To: ${receiverId}${reset}`
      );

      // Prepare message response
      const response = {
        chatId: chatIdValidation.value,
        senderId: userId,
        content: sanitizedMessage,
        timestamp: new Date().toISOString(),
      };

      // Send to receiver's all connections if online
      const deliveredCount = sendToUser(receiverId, response);
      if (deliveredCount > 0) {
        console.log(
          `${time()} ${green}${bold}[INFO]${reset} ${bold}Message delivered to user ${receiverId} (${deliveredCount} connections)${reset}`
        );
      } else {
        console.log(
          `${time()} ${green}${bold}[INFO]${reset} ${bold}User ${receiverId} is offline - message saved to database${reset}`
        );

        // Create notification for offline user
        try {
          const truncatedMessage =
            sanitizedMessage.length > 50
              ? sanitizedMessage.substring(0, 50) + "..."
              : sanitizedMessage;
          NotificationService.createNotification(
            receiverId,
            "message",
            userId,
            truncatedMessage,
            { chatId: chatIdValidation.value }
          );
          console.log(
            `${time()} ${green}${bold}[INFO]${reset} ${bold}Notification created for user ${receiverId}${reset}`
          );
        } catch (err) {
          console.error(
            `${time()} [ERROR] Failed to create notification:`,
            err
          );
        }
      }

      // Send confirmation back to sender (all their connections)
      sendToUser(userId, { ...response, delivered: true });
    } catch (err) {
      console.error(`${time()} [ERROR] Error handling WebSocket message:`, err);
      connection.send(JSON.stringify({ error: "Failed to send message" }));
    }
  });

  connection.on("close", () => {
    removeConnection(userId, connection);
    console.log(
      `${time()} ${green}${bold}[INFO]${reset} ${bold}User ${userId} disconnected from chat WebSocket (${
        clients.get(userId)?.size || 0
      } remaining connections)${reset}`
    );
  });
}

module.exports = {
  createChat,
  getChatById,
  getChatsByUserId,
  getMessage,
  getAllMessagesByChatId,
  chatWebSocketHandler,
};
