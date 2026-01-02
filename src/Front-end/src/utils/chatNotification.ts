import { getUserById, loadUserAvatar } from "@/utils/api";
import { logger } from "@/utils/logger";

export interface ChatNotificationData {
  chatId: number;
  senderId: number;
  senderName?: string;
  senderAvatar?: string;
  content: string;
}

// Track active notifications to prevent duplicates
const activeNotifications = new Map<string, HTMLElement>();

/**
 * Show a clickable chat notification
 */
export async function showChatNotification(
  data: ChatNotificationData
): Promise<void> {
  try {
    // Skip if we're already on the chat page with this chat open
    const urlParams = new URLSearchParams(window.location.search);
    const currentChatId = urlParams.get("chatId");
    if (
      window.location.pathname === "/chat" &&
      currentChatId === String(data.chatId)
    ) {
      return;
    }

    // Get sender info if not provided
    let senderName = data.senderName;
    let senderAvatar = data.senderAvatar;

    if (!senderName) {
      try {
        const sender = await getUserById(data.senderId);
        senderName = sender?.username || `User ${data.senderId}`;
        if (sender) {
          senderAvatar = await loadUserAvatar(sender);
        }
      } catch (error) {
        senderName = `User ${data.senderId}`;
      }
    }

    // Create unique notification key
    const notificationKey = `chat-${data.chatId}-${Date.now()}`;

    // Remove old notification from same chat if exists
    const existingNotification = Array.from(activeNotifications.entries()).find(
      ([key]) => key.startsWith(`chat-${data.chatId}-`)
    );
    if (existingNotification) {
      existingNotification[1].remove();
      activeNotifications.delete(existingNotification[0]);
    }

    // Create notification element
    const notification = document.createElement("div");
    notification.className = `
      fixed top-6 right-6 z-[9999] 
      bg-primary-dark/95 backdrop-blur-xl 
      border border-primary/30 
      rounded-2xl shadow-2xl shadow-primary/20
      p-4 max-w-sm w-full
      transform translate-x-full opacity-0
      transition-all duration-300 ease-out
      cursor-pointer hover:border-primary/50 hover:scale-[1.02]
      group
    `;

    // Truncate message if too long
    const truncatedContent =
      data.content.length > 50
        ? data.content.substring(0, 50) + "..."
        : data.content;

    // Avatar HTML
    const avatarHtml = senderAvatar
      ? `<img src="${senderAvatar}" alt="${senderName}" class="w-12 h-12 rounded-full object-cover ring-2 ring-primary/30" />`
      : `<div class="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg ring-2 ring-primary/30">
          ${(senderName || "?")[0].toUpperCase()}
        </div>`;

    notification.innerHTML = `
      <div class="flex items-start gap-4">
        <div class="flex-shrink-0">
          ${avatarHtml}
        </div>
        <div class="flex-1 min-w-0">
          <div class="flex items-center justify-between gap-2 mb-1">
            <p class="text-white font-semibold truncate">${senderName}</p>
            <span class="text-xs text-secondary-text flex-shrink-0">now</span>
          </div>
          <p class="text-secondary-text text-sm truncate">${truncatedContent}</p>
          <p class="text-primary text-xs mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
            Click to open chat →
          </p>
        </div>
        <button 
          class="flex-shrink-0 text-secondary-text hover:text-white transition-colors p-1 -mr-1 -mt-1"
          data-close-notification
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6L6 18M6 6l12 12"/>
          </svg>
        </button>
      </div>
      <div class="absolute bottom-0 left-0 right-0 h-1 bg-primary/20 rounded-b-2xl overflow-hidden">
        <div class="h-full bg-primary animate-shrink-width"></div>
      </div>
    `;

    // Add animation styles if not already present
    if (!document.getElementById("chat-notification-styles")) {
      const style = document.createElement("style");
      style.id = "chat-notification-styles";
      style.textContent = `
        @keyframes shrink-width {
          from { width: 100%; }
          to { width: 0%; }
        }
        .animate-shrink-width {
          animation: shrink-width 5s linear forwards;
        }
      `;
      document.head.appendChild(style);
    }

    document.body.appendChild(notification);
    activeNotifications.set(notificationKey, notification);

    // Animate in
    requestAnimationFrame(() => {
      notification.classList.remove("translate-x-full", "opacity-0");
    });

    // Click handler to navigate to chat
    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // Don't navigate if clicking close button
      if (target.closest("[data-close-notification]")) {
        return;
      }

      // Store the chat ID and navigate
      localStorage.setItem("selectedChatId", String(data.chatId));
      window.location.href = `/chat?chatId=${data.chatId}`;
    };

    // Close button handler
    const closeBtn = notification.querySelector("[data-close-notification]");
    closeBtn?.addEventListener("click", (e) => {
      e.stopPropagation();
      removeNotification(notificationKey, notification);
    });

    notification.addEventListener("click", handleClick);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      removeNotification(notificationKey, notification);
    }, 5000);

    // Play notification sound (optional)
    playNotificationSound();

    logger.log(
      `Chat notification shown for chat ${data.chatId} from ${senderName}`
    );
  } catch (error) {
    logger.error("Failed to show chat notification:", error);
  }
}

function removeNotification(key: string, element: HTMLElement): void {
  if (!activeNotifications.has(key)) return;

  element.classList.add("translate-x-full", "opacity-0");
  setTimeout(() => {
    element.remove();
    activeNotifications.delete(key);
  }, 300);
}

function playNotificationSound(): void {
  try {
    // Create a subtle notification sound using Web Audio API
    const audioContext = new (window.AudioContext ||
      (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(600, audioContext.currentTime + 0.1);

    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.01,
      audioContext.currentTime + 0.2
    );

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.2);
  } catch (error) {
    // Sound not critical, ignore errors
  }
}

/**
 * Request browser notification permission
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) {
    return false;
  }

  if (Notification.permission === "granted") {
    return true;
  }

  if (Notification.permission !== "denied") {
    const permission = await Notification.requestPermission();
    return permission === "granted";
  }

  return false;
}

/**
 * Show browser notification (for when tab is not focused)
 */
export async function showBrowserNotification(
  data: ChatNotificationData
): Promise<void> {
  if (!("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  // Only show if page is not visible
  if (document.visibilityState === "visible") {
    return;
  }

  let senderName = data.senderName;
  if (!senderName) {
    try {
      const sender = await getUserById(data.senderId);
      senderName = sender?.username || `User ${data.senderId}`;
    } catch {
      senderName = `User ${data.senderId}`;
    }
  }

  const notification = new Notification(`New message from ${senderName}`, {
    body:
      data.content.length > 100
        ? data.content.substring(0, 100) + "..."
        : data.content,
    icon: "/media/logo/logo.png",
    tag: `chat-${data.chatId}`,
  });

  notification.onclick = () => {
    window.focus();
    window.location.href = `/chat?chatId=${data.chatId}`;
    notification.close();
  };

  // Auto-close after 5 seconds
  setTimeout(() => notification.close(), 5000);
}
