import { API_URL } from "@/config";
import { logger } from "@/utils/logger";

export interface Chat {
  id: number;
  user1_id: number;
  user2_id: number;
}

export interface Message {
  id: number;
  chat_id: number;
  sender_id: number;
  receiver_id: number;
  message_content: string;
  time: string;
}

export interface CreateChatResponse {
  chat: number;
}

/**
 * Create a new chat between two users
 */
export async function createChat(
  user1: number,
  user2: number
): Promise<number> {
  try {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Not authenticated");

    const response = await fetch(`${API_URL}/chats/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ user_1: user1, user_2: user2 }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.message || `Failed to create chat (${response.status})`
      );
    }

    const data: CreateChatResponse = await response.json();
    return data.chat;
  } catch (error) {
    logger.error("Failed to create chat:", error);
    throw error;
  }
}

/**
 * Get chat by ID
 */
export async function getChatById(chatId: number): Promise<Chat> {
  try {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Not authenticated");

    const response = await fetch(`${API_URL}/chats/${chatId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.message || `Failed to get chat (${response.status})`
      );
    }

    const data = await response.json();
    return data.chat;
  } catch (error) {
    logger.error("Failed to get chat:", error);
    throw error;
  }
}

/**
 * Get all chats for a user
 */
export async function getUserChats(userId: number): Promise<Chat[]> {
  try {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Not authenticated");

    const response = await fetch(`${API_URL}/chats/user/${userId}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.message || `Failed to get user chats (${response.status})`
      );
    }

    const data = await response.json();
    return data.chats || [];
  } catch (error) {
    logger.error("Failed to get user chats:", error);
    throw error;
  }
}

/**
 * Get all messages in a chat
 */
export async function getChatMessages(chatId: number): Promise<Message[]> {
  try {
    const token = localStorage.getItem("token");
    if (!token) throw new Error("Not authenticated");

    const response = await fetch(`${API_URL}/chats/${chatId}/messages`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(
        error.message || `Failed to get messages (${response.status})`
      );
    }

    const data = await response.json();
    return data.messages || [];
  } catch (error) {
    logger.error("Failed to get chat messages:", error);
    throw error;
  }
}
