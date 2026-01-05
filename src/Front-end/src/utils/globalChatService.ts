import ChatService from "@/utils/chatService";
import { logger } from "@/utils/logger";
import { requestNotificationPermission } from "@/utils/chatNotification";

let globalChatService: ChatService | null = null;

export function initGlobalChatService(): void {
  
  const token = localStorage.getItem("token");
  if (!token) {
    logger.log("No token found, skipping global chat service initialization");
    return;
  }

  
  if (globalChatService?.isConnected()) {
    logger.log("Global chat service already connected");
    return;
  }

  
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
      
      logger.log("🌐 Global chat received message:", message);
    },
  });

  globalChatService.connect();
  
  
  (window as any).__globalChatService = globalChatService;
}

export function disconnectGlobalChatService(): void {
  if (globalChatService) {
    globalChatService.disconnect();
    globalChatService = null;
  }
}

export function getGlobalChatService(): ChatService | null {
  return globalChatService;
}

export function checkAndInitChatService(): void {
  const token = localStorage.getItem("token");
  if (token) {
    initGlobalChatService();
  }
}
