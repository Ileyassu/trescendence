import { API_URL } from "@/config";
import { logger } from "@/utils/logger";

export interface Notification {
  id: number;
  user_id: number;
  type:
    | "follow"
    | "game_invite"
    | "game_result"
    | "message"
    | "system"
    | "tournament_match"
    | "tournament_match_accepted";
  sender_id: number | null;
  content: string;
  metadata: any;
  is_read: boolean;
  created_at: string;
  sender_username?: string;
  sender_image?: string;
}

export interface NotificationServiceCallbacks {
  onNotification?: (notification: Notification) => void;
  onUnreadCountUpdate?: (count: number) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Error) => void;
}

// Global listeners for specific notification types (for immediate popup handling)
type NotificationListener = (notification: Notification) => void;
const globalListeners: Map<string, NotificationListener[]> = new Map();

export function addGlobalNotificationListener(
  type: string,
  listener: NotificationListener
) {
  if (!globalListeners.has(type)) {
    globalListeners.set(type, []);
  }
  globalListeners.get(type)!.push(listener);
}

export function removeGlobalNotificationListener(
  type: string,
  listener: NotificationListener
) {
  const listeners = globalListeners.get(type);
  if (listeners) {
    const index = listeners.indexOf(listener);
    if (index > -1) {
      listeners.splice(index, 1);
    }
  }
}

class NotificationService {
  private ws: WebSocket | null = null;
  private callbacks: NotificationServiceCallbacks = {};
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 2000;
  private isIntentionallyClosed = false;

  connect(callbacks: NotificationServiceCallbacks = {}) {
    this.callbacks = callbacks;
    this.isIntentionallyClosed = false;
    this.createWebSocket();
  }

  private createWebSocket() {
    const token = localStorage.getItem("token");
    if (!token) {
      logger.error("No token found, cannot connect to notifications");
      return;
    }

    // Convert https to wss
    const wsUrl = API_URL.replace("https://", "wss://").replace(
      "http://",
      "ws://"
    );
    const url = `${wsUrl}/ws/notifications?token=${token}`;

    try {
      this.ws = new WebSocket(url);

      this.ws.onopen = () => {
        logger.log("✅ Connected to notification WebSocket");
        this.reconnectAttempts = 0;
        this.callbacks.onConnect?.();
      };

      this.ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);

          if (message.type === "notification") {
            const notification = message.data as Notification;

            // First, trigger global listeners for this notification type (for immediate popups)
            const listeners = globalListeners.get(notification.type);
            if (listeners && listeners.length > 0) {
              logger.log(
                `🔔 Triggering ${listeners.length} global listener(s) for ${notification.type}`
              );
              listeners.forEach((listener) => listener(notification));
            }

            // Then trigger the regular callback
            this.callbacks.onNotification?.(notification);
          } else if (message.type === "unread_count") {
            // Unread count update
            this.callbacks.onUnreadCountUpdate?.(message.count);
          }
        } catch (error) {
          logger.error("Failed to parse notification message:", error);
        }
      };

      this.ws.onerror = (error) => {
        logger.error("WebSocket error:", error);
        this.callbacks.onError?.(new Error("WebSocket connection error"));
      };

      this.ws.onclose = () => {
        logger.log("❌ Disconnected from notification WebSocket");
        this.callbacks.onDisconnect?.();

        // Attempt to reconnect if not intentionally closed
        if (!this.isIntentionallyClosed) {
          this.attemptReconnect();
        }
      };
    } catch (error) {
      logger.error("Failed to create WebSocket:", error);
      this.callbacks.onError?.(error as Error);
    }
  }

  private attemptReconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      logger.log(
        `Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`
      );

      setTimeout(() => {
        this.createWebSocket();
      }, this.reconnectDelay * this.reconnectAttempts);
    } else {
      logger.error("Max reconnection attempts reached");
      this.callbacks.onError?.(
        new Error("Failed to reconnect to notification service")
      );
    }
  }

  disconnect() {
    this.isIntentionallyClosed = true;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }

  markAsRead(notificationId: number) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          action: "mark_read",
          notificationId,
        })
      );
    }
  }

  markAllAsRead() {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(
        JSON.stringify({
          action: "mark_all_read",
        })
      );
    }
  }

  isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }
}

// Export singleton instance
export const notificationService = new NotificationService();
