import { API_URL } from "@/config";
import { logger } from "@/utils/logger";
import { showChatNotification, showBrowserNotification } from "@/utils/chatNotification";

export interface ChatMessage {
  chatId: number;
  senderId: number;
  content: string;
  timestamp?: string;
}

export interface ChatServiceCallbacks {
  onMessage?: (message: ChatMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Error) => void;
}

class ChatService {
  private ws: WebSocket | null = null;
  private callbacks: ChatServiceCallbacks = {};
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000;
  private isIntentionallyClosed = false;
  private currentUserId: number | null = null;
  private notificationsEnabled = true;

  constructor(callbacks: ChatServiceCallbacks = {}) {
    this.callbacks = callbacks;
    // Get current user ID from localStorage
    const userId = localStorage.getItem("userId");
    this.currentUserId = userId ? parseInt(userId) : null;
  }

  /**
   * Enable or disable notifications
   */
  setNotificationsEnabled(enabled: boolean) {
    this.notificationsEnabled = enabled;
  }

  /**
   * Connect to chat WebSocket
   */
  connect() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      logger.log("Chat WebSocket already connected");
      return;
    }

    this.isIntentionallyClosed = false;
    this.createWebSocket();
  }

  private createWebSocket() {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        logger.error("No authentication token found");
        this.callbacks.onError?.(new Error("Not authenticated"));
        return;
      }

      // Convert https to wss, http to ws
      const wsProtocol = API_URL.startsWith("https") ? "wss://" : "ws://";
      const wsUrl = API_URL.replace(/^https?:\/\//, "");
      const url = `${wsProtocol}${wsUrl}/ws/chat?token=${token}`;

      logger.log("Connecting to chat WebSocket:", url.replace(token, "***"));
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        logger.log("✅ Connected to chat WebSocket");
        this.reconnectAttempts = 0;
        this.callbacks.onConnect?.();
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.error) {
            logger.error("Chat WebSocket error:", data.error);
            this.callbacks.onError?.(new Error(data.error));
            return;
          }

          // Received message format: {chatId, senderId, content}
          const message: ChatMessage = {
            chatId: data.chatId,
            senderId: data.senderId,
            content: data.content,
            timestamp: new Date().toISOString(),
          };

          // Show notification if message is from another user
          if (this.notificationsEnabled && message.senderId !== this.currentUserId) {
            // Show in-app notification
            showChatNotification({
              chatId: message.chatId,
              senderId: message.senderId,
              content: message.content,
            });
            
            // Also show browser notification if tab is not focused
            showBrowserNotification({
              chatId: message.chatId,
              senderId: message.senderId,
              content: message.content,
            });
          }

          this.callbacks.onMessage?.(message);
        } catch (error) {
          logger.error("Failed to parse chat message:", error);
        }
      };

      this.ws.onerror = (error) => {
        logger.error("Chat WebSocket error:", error);
        this.callbacks.onError?.(new Error("WebSocket connection error"));
      };

      this.ws.onclose = () => {
        logger.log("❌ Disconnected from chat WebSocket");
        this.callbacks.onDisconnect?.();

        // Attempt to reconnect if not intentionally closed
        if (!this.isIntentionallyClosed && this.reconnectAttempts < this.maxReconnectAttempts) {
          this.reconnectAttempts++;
          logger.log(
            `Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`
          );
          setTimeout(() => {
            this.createWebSocket();
          }, this.reconnectDelay * this.reconnectAttempts);
        }
      };
    } catch (error) {
      logger.error("Failed to create chat WebSocket:", error);
      this.callbacks.onError?.(error as Error);
    }
  }

  /**
   * Send a message to a chat
   */
  sendMessage(chatId: number, messageText: string): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      logger.error("Cannot send message: WebSocket not connected");
      this.callbacks.onError?.(new Error("Not connected to chat server"));
      return false;
    }

    if (!messageText || messageText.trim().length === 0) {
      logger.error("Cannot send empty message");
      return false;
    }

    if (messageText.length > 500) {
      logger.error("Message too long (max 500 characters)");
      this.callbacks.onError?.(new Error("Message too long (max 500 characters)"));
      return false;
    }

    try {
      const payload = JSON.stringify({
        chatId,
        messageText: messageText.trim(),
      });
      this.ws.send(payload);
      return true;
    } catch (error) {
      logger.error("Failed to send message:", error);
      this.callbacks.onError?.(error as Error);
      return false;
    }
  }

  /**
   * Disconnect from WebSocket
   */
  disconnect() {
    this.isIntentionallyClosed = true;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

export default ChatService;
