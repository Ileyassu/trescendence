import ChatService from "@/utils/chatService";
import { logger } from "@/utils/logger";
import { requestNotificationPermission } from "@/utils/chatNotification";

let globalChatService: ChatService | null = null;

/**
 * Initialize global chat service for receiving notifications across all pages
 * This should be called once when the user is authenticated
 */
export function initGlobalChatService(): void {
  // Only initialize if user is authenticated
  const token = localStorage.getItem("token");
  if (!token) {
    logger.log("No token found, skipping global chat service initialization");
    return;
  }

  // Don't reinitialize if already connected
  if (globalChatService?.isConnected()) {
    logger.log("Global chat service already connected");
    return;
  }

  // Request browser notification permission
  requestNotificationPermission();

  globalChatService = new ChatService({
    onConnect: () => {
      logger.log("🌐 Global chat service connected");
    },
    onDisconnect: () => {
      logger.log("🌐 Global chat service disconnected");
    },
    onError: (error) => {
      logger.error("🌐 Global chat service error:", error);
    },
    onMessage: (message) => {
      // Notifications are handled automatically by ChatService
      logger.log("🌐 Global chat received message:", message);
    },
  });

  globalChatService.connect();
  
  // Store reference globally for debugging
  (window as any).__globalChatService = globalChatService;
}

/**
 * Disconnect global chat service
 */
export function disconnectGlobalChatService(): void {
  if (globalChatService) {
    globalChatService.disconnect();
    globalChatService = null;
  }
}

/**
 * Get the global chat service instance
 */
export function getGlobalChatService(): ChatService | null {
  return globalChatService;
}

/**
 * Check if user is authenticated and initialize chat if so
 */
export function checkAndInitChatService(): void {
  const token = localStorage.getItem("token");
  if (token) {
    initGlobalChatService();
  }
}
