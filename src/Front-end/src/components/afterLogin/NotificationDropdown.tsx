import {
  notificationService,
  type Notification,
} from "@/utils/notificationService";
import { getNotifications, deleteNotification } from "@/utils/notificationApi";
import { API_URL } from "@/config";
import {
  getFollowers,
  getFollowing,
  followUser,
  getCachedUser,
  invalidateFollowCache,
} from "@/utils/api";
import { logger } from "@/utils/logger";

export function NotificationDropdown() {
  let notifications: Notification[] = [];
  let unreadCount = 0;
  let myFollowerIds: number[] = []; // IDs of people following me
  let myFollowing: number[] = []; // List of people I'm following

  const dropdown = (
    <div
      id="notification-dropdown"
      class="hidden absolute top-full right-0 mt-2 w-[420px] bg-black/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 transition-all duration-300"
    >
      {/* Header */}
      <div class="p-4 border-b border-primary/10 bg-linear-to-br from-primary/5 to-transparent">
        <div class="flex justify-between items-center">
          <div>
            <h3 class="text-white text-xl font-bold">Notifications</h3>
            <p class="text-secondary-text text-xs mt-0.5">
              Stay updated with your activity
            </p>
          </div>
          <button
            id="mark-all-read-btn"
            class="text-xs text-primary hover:text-primary/80 font-semibold px-3 py-1.5 rounded-lg hover:bg-primary/10 transition-all duration-200"
            style="display: none;"
          >
            Mark all read
          </button>
        </div>
      </div>

      {/* Notification List */}
      <div
        id="notification-list"
        class="max-h-[500px] overflow-y-auto scrollbar-thin scrollbar-thumb-gray-700 scrollbar-track-transparent"
      >
        <div class="text-center text-secondary-text text-sm py-12">
          <div class="animate-pulse">
            <div class="w-12 h-12 bg-gray-700/50 rounded-full mx-auto mb-3"></div>
            <div class="h-3 bg-gray-700/50 rounded w-32 mx-auto"></div>
          </div>
        </div>
      </div>

      {/* Footer - Connection Status */}
      <div
        id="connection-status"
        class="p-2.5 border-t border-primary/20 text-xs text-center bg-black/50"
      >
        <span class="text-secondary-text">Connecting...</span>
      </div>
    </div>
  ) as HTMLElement;

  const notificationList = dropdown.querySelector(
    "#notification-list"
  ) as HTMLElement;
  const markAllReadBtn = dropdown.querySelector(
    "#mark-all-read-btn"
  ) as HTMLButtonElement;
  const connectionStatus = dropdown.querySelector(
    "#connection-status"
  ) as HTMLElement;

  // Load initial notifications from backend
  const loadNotifications = async () => {
    try {
      notifications = await getNotifications(false);

      // Load followers to check mutual follow status
      try {
        const followersList = await getFollowers();
        myFollowerIds = followersList.map((f) => f.id);
      } catch (error) {
        logger.error("Failed to load followers:", error);
        myFollowerIds = [];
      }

      // Load who I'm following to check if I need to show "Follow Back" or "Following"
      try {
        const followingList = await getFollowing();
        myFollowing = followingList.map((f) => f.id);
        logger.log("Loaded my following list:", myFollowing);
      } catch (error) {
        logger.error("Failed to load following:", error);
        myFollowing = [];
      }

      renderNotifications();
    } catch (error) {
      logger.error("Failed to load notifications:", error);
      notificationList.innerHTML = `
        <div class="text-center text-red-400 text-sm py-6">
          Failed to load notifications
        </div>
      `;
    }
  };

  // Setup WebSocket connection
  const setupWebSocket = () => {
    notificationService.connect({
      onNotification: async (notification) => {
        logger.log("📬 New notification received:", notification);

        // If it's a follow notification, refresh the following list to check mutual follows
        if (notification.type === "follow") {
          try {
            const followingList = await getFollowing();
            myFollowing = followingList.map((f) => f.id);
            logger.log(
              "Refreshed following list after follow notification:",
              myFollowing
            );
          } catch (error) {
            logger.error("Failed to refresh following list:", error);
          }
        }

        // Tournament notifications are handled by the global handler (tournamentNotificationHandler.ts)
        // Skip them here to avoid duplicate handling
        if (
          notification.type === "tournament_match" ||
          notification.type === "tournament_match_accepted"
        ) {
          return;
        }

        // Add to top of list
        notifications.unshift(notification);

        // Update unread count and badge
        const newUnreadCount = notifications.filter((n) => !n.is_read).length;
        unreadCount = newUnreadCount;
        updateBadge(newUnreadCount);

        // Show toast notification
        showToast(notification);

        // Re-render
        renderNotifications();
      },

      onUnreadCountUpdate: (count) => {
        logger.log("🔔 Unread count updated:", count);
        unreadCount = count;
        updateBadge(count);
        updateMarkAllButton();
      },

      onConnect: () => {
        logger.log("✅ WebSocket connected");
        connectionStatus.innerHTML = `
          <span class="flex items-center justify-center gap-2">
            <span class="relative flex h-2 w-2">
              <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
              <span class="relative inline-flex rounded-full h-2 w-2 bg-primary shadow-lg shadow-primary/50"></span>
            </span>
            <span class="text-primary font-semibold text-[11px]">Live Connected</span>
          </span>
        `;
      },

      onDisconnect: () => {
        logger.log("❌ WebSocket disconnected");
        connectionStatus.innerHTML = `
          <span class="flex items-center justify-center gap-2">
            <span class="w-2 h-2 bg-yellow-500 rounded-full animate-pulse shadow-sm shadow-yellow-500/50"></span>
            <span class="text-yellow-400 font-semibold text-[11px]">Reconnecting...</span>
          </span>
        `;
      },

      onError: (error) => {
        logger.error("WebSocket error:", error);
        connectionStatus.innerHTML = `
          <span class="flex items-center justify-center gap-2">
            <span class="w-2 h-2 bg-red-500 rounded-full"></span>
            <span class="text-red-400 font-semibold text-[11px]">Connection Error</span>
          </span>
        `;
      },
    });
  };

  const renderNotifications = () => {
    if (notifications.length === 0) {
      notificationList.innerHTML = `
        <div class="text-center py-16 px-6">
          <div class="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-gray-700/30 to-gray-800/30 rounded-full flex items-center justify-center">
            <svg class="w-10 h-10 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path>
            </svg>
          </div>
          <h4 class="text-white font-semibold mb-1">All caught up!</h4>
          <p class="text-secondary-text text-sm">No new notifications at the moment</p>
        </div>
      `;
      updateMarkAllButton();
      return;
    }

    notificationList.innerHTML = notifications
      .map(
        (notif) => `
      <div 
        class="notification-item group relative p-4 border-b border-gray-700/20 hover:bg-gray-800/60 transition-all duration-200 cursor-pointer ${
          !notif.is_read ? "bg-primary/5 border-l-4 border-l-primary" : ""
        }"
        data-notification-id="${notif.id}"
      >
        <div class="flex items-start gap-3">
          <!-- Avatar -->
          <div class="flex-shrink-0 relative">
            <img 
              src="/media/avatar/avatar.png" 
              alt="${notif.sender_username || "User"}" 
              class="w-11 h-11 rounded-full object-cover notification-avatar border-2 ${
                !notif.is_read
                  ? "border-primary/50 ring-2 ring-primary/20"
                  : "border-gray-600/50"
              } transition-all duration-200" 
              data-sender-id="${notif.sender_id || ""}"
            />
            ${getNotificationIcon(notif.type)}
          </div>

          <!-- Content -->
          <div class="flex-1 min-w-0 pr-6">
            <p class="text-white text-sm leading-relaxed ${
              !notif.is_read ? "font-semibold" : "font-medium"
            }">
              ${notif.content}
            </p>
            <div class="flex items-center gap-2 mt-1.5">
              <span class="text-secondary-text text-xs">
                ${formatTimestamp(notif.created_at)}
              </span>
              ${getNotificationTypeBadge(notif.type)}
            </div>
            
            ${renderNotificationAction(notif)}
          </div>

          <!-- Unread indicator & Actions -->
          <div class="flex-shrink-0 flex flex-col items-end gap-2">
            ${
              !notif.is_read
                ? `<div class="w-2.5 h-2.5 bg-primary rounded-full shadow-lg shadow-primary/50 animate-pulse"></div>`
                : `<div class="w-2.5 h-2.5"></div>`
            }
            <div class="opacity-0 group-hover:opacity-100 transition-opacity duration-200">
              <button class="delete-btn p-1.5 hover:bg-red-500/20 rounded-lg transition-colors" data-id="${
                notif.id
              }" title="Delete">
                <svg class="w-4 h-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path>
                </svg>
              </button>
            </div>
          </div>
        </div>

        ${
          !notif.is_read
            ? `
        <button class="mark-read-btn absolute bottom-2 right-2 text-xs text-primary/80 hover:text-primary font-medium px-2 py-1 hover:bg-primary/10 rounded transition-all opacity-0 group-hover:opacity-100" data-id="${notif.id}">
          Mark read
        </button>`
            : ""
        }
      </div>
    `
      )
      .join("");

    attachEventListeners();
    loadNotificationAvatars();
    updateMarkAllButton();
  };

  const loadNotificationAvatars = () => {
    const avatars = notificationList.querySelectorAll(".notification-avatar");
    const token = localStorage.getItem("token");

    avatars.forEach((img) => {
      const senderId = (img as HTMLElement).dataset.senderId;
      if (!senderId || senderId === "") return;

      fetch(`${API_URL}/users/${senderId}/image`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((response) => (response.ok ? response.blob() : null))
        .then((blob) => {
          if (blob) {
            const reader = new FileReader();
            reader.onloadend = () => {
              (img as HTMLImageElement).src = reader.result as string;
            };
            reader.readAsDataURL(blob);
          }
        })
        .catch(() => {
          // Keep placeholder on error
        });
    });
  };

  const renderNotificationAction = (notif: Notification): string => {
    switch (notif.type) {
      case "follow":
        if (notif.sender_id) {
          // Check if we're already following them back
          const isFollowingBack = myFollowing.includes(notif.sender_id);

          if (isFollowingBack) {
            return `
              <div class="mt-2.5">
                <span class="inline-flex items-center gap-1.5 text-xs text-green-400 font-semibold px-3 py-1.5 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path>
                  </svg>
                  Following
                </span>
              </div>
            `;
          } else {
            return `
              <div class="mt-2.5">
                <button 
                  class="follow-back-btn inline-flex items-center gap-1.5 px-4 py-1.5 bg-gradient-to-r from-primary/20 to-primary/10 hover:from-primary/30 hover:to-primary/20 text-primary border border-primary/40 hover:border-primary/60 text-xs font-semibold rounded-lg transition-all duration-200 shadow-lg shadow-primary/10"
                  data-sender-id="${notif.sender_id}"
                >
                  <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z"></path>
                  </svg>
                  Follow Back
                </button>
              </div>
            `;
          }
        }
        return "";
      case "game_invite":
        return `
          <div class="flex gap-2 mt-2.5">
            <button class="flex-1 px-4 py-1.5 bg-gradient-to-r from-green-500/20 to-green-600/10 hover:from-green-500/30 hover:to-green-600/20 text-green-400 border border-green-500/40 hover:border-green-500/60 text-xs font-semibold rounded-lg transition-all duration-200">
              Accept
            </button>
            <button class="flex-1 px-4 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 hover:border-red-500/50 text-xs font-semibold rounded-lg transition-all duration-200">
              Decline
            </button>
          </div>
        `;
      case "game_result":
        if (notif.metadata?.matchId) {
          return `
            <button class="mt-2.5 inline-flex items-center gap-1.5 text-xs text-primary hover:text-primary/80 font-semibold transition-colors group">
              View Match Details
              <svg class="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path>
              </svg>
            </button>
          `;
        }
        return "";
      case "tournament_match":
        if (notif.metadata?.matchId) {
          return `
            <div class="flex gap-2 mt-2.5">
              <button class="accept-match-btn flex-1 px-4 py-1.5 bg-gradient-to-r from-green-500/20 to-green-600/10 hover:from-green-500/30 hover:to-green-600/20 text-green-400 border border-green-500/40 hover:border-green-500/60 text-xs font-semibold rounded-lg transition-all duration-200" data-match-id="${notif.metadata.matchId}" data-tournament-id="${notif.metadata.tournamentId}" data-is-player1="${notif.metadata.isPlayer1}" data-notification-id="${notif.id}">
                Accept & Play
              </button>
              <button class="decline-match-btn flex-1 px-4 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 hover:border-red-500/50 text-xs font-semibold rounded-lg transition-all duration-200" data-notification-id="${notif.id}">
                Decline
              </button>
            </div>
          `;
        }
        return "";
      case "tournament_match_accepted":
        if (notif.metadata?.startGame && notif.metadata?.matchId) {
          return `
            <div class="mt-2.5">
              <button class="start-tournament-game-btn w-full px-4 py-2 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white text-xs font-semibold rounded-lg transition-all duration-200 shadow-lg shadow-primary/20" data-match-id="${notif.metadata.matchId}" data-tournament-id="${notif.metadata.tournamentId}" data-is-player1="${notif.metadata.isPlayer1}">
                🎮 Start Game Now!
              </button>
            </div>
          `;
        }
        return "";
      default:
        return "";
    }
  };

  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();

    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;

    return date.toLocaleDateString();
  };

  const getNotificationIcon = (type: string): string => {
    const iconMap: Record<string, string> = {
      follow: `
        <div class="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-blue-500 rounded-full flex items-center justify-center border-2 border-gray-900">
          <svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path d="M8 9a3 3 0 100-6 3 3 0 000 6zM8 11a6 6 0 016 6H2a6 6 0 016-6zM16 7a1 1 0 10-2 0v1h-1a1 1 0 100 2h1v1a1 1 0 102 0v-1h1a1 1 0 100-2h-1V7z"></path>
          </svg>
        </div>
      `,
      message: `
        <div class="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-cyan-500 rounded-full flex items-center justify-center border-2 border-gray-900">
          <svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z"></path>
            <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z"></path>
          </svg>
        </div>
      `,
      game_invite: `
        <div class="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-purple-500 rounded-full flex items-center justify-center border-2 border-gray-900">
          <svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"></path>
          </svg>
        </div>
      `,
      game_result: `
        <div class="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center border-2 border-gray-900">
          <svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
          </svg>
        </div>
      `,
      tournament_match: `
        <div class="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center border-2 border-gray-900">
          <svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clip-rule="evenodd"></path>
          </svg>
        </div>
      `,
      tournament_match_accepted: `
        <div class="absolute -bottom-0.5 -right-0.5 w-5 h-5 bg-green-500 rounded-full flex items-center justify-center border-2 border-gray-900">
          <svg class="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"></path>
          </svg>
        </div>
      `,
    };
    return iconMap[type] || "";
  };

  const getNotificationTypeBadge = (type: string): string => {
    const badgeMap: Record<string, string> = {
      follow: `<span class="px-2 py-0.5 bg-blue-500/20 text-blue-400 text-[10px] font-semibold rounded-full">Follow</span>`,
      message: `<span class="px-2 py-0.5 bg-cyan-500/20 text-cyan-400 text-[10px] font-semibold rounded-full">Message</span>`,
      game_invite: `<span class="px-2 py-0.5 bg-purple-500/20 text-purple-400 text-[10px] font-semibold rounded-full">Game Invite</span>`,
      game_result: `<span class="px-2 py-0.5 bg-green-500/20 text-green-400 text-[10px] font-semibold rounded-full">Match Result</span>`,
      tournament_match: `<span class="px-2 py-0.5 bg-yellow-500/20 text-yellow-400 text-[10px] font-semibold rounded-full">Tournament Match</span>`,
      tournament_match_accepted: `<span class="px-2 py-0.5 bg-green-500/20 text-green-400 text-[10px] font-semibold rounded-full">Match Ready</span>`,
    };
    return badgeMap[type] || "";
  };

  const attachEventListeners = () => {
    // Follow Back button
    notificationList.querySelectorAll(".follow-back-btn").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const senderId = parseInt((btn as HTMLElement).dataset.senderId!);
        const currentUser = getCachedUser();

        if (!currentUser) {
          logger.error("No current user found");
          return;
        }

        try {
          await followUser(currentUser.id, senderId);

          // Update my following list in memory
          if (!myFollowing.includes(senderId)) {
            myFollowing.push(senderId);
          }

          // Invalidate follow cache so fresh data is fetched next time
          invalidateFollowCache();

          // Re-render to show "Following" instead of "Follow Back"
          renderNotifications();

          // Show success feedback
          (btn as HTMLButtonElement).textContent = "Following";
          (btn as HTMLButtonElement).disabled = true;
          (btn as HTMLButtonElement).className =
            "inline-flex items-center gap-1.5 text-xs text-green-400 font-semibold px-3 py-1.5 bg-green-500/10 border border-green-500/30 rounded-lg cursor-not-allowed";

          // Dispatch event to refresh Recent Followers widget
          window.dispatchEvent(new CustomEvent("friendAdded"));
        } catch (error) {
          logger.error("Failed to follow back:", error);
        }
      });
    });

    // Mark individual notification as read
    notificationList.querySelectorAll(".mark-read-btn").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const id = parseInt((btn as HTMLElement).dataset.id!);

        // Use WebSocket for instant feedback
        notificationService.markAsRead(id);

        // Update local state
        const notif = notifications.find((n) => n.id === id);
        if (notif) notif.is_read = true;

        renderNotifications();
      });
    });

    // Delete notification
    notificationList.querySelectorAll(".delete-btn").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        e.preventDefault();
        const id = parseInt((btn as HTMLElement).dataset.id!);

        try {
          await deleteNotification(id);
          notifications = notifications.filter((n) => n.id !== id);
          renderNotifications();

          // Update badge
          const newUnreadCount = notifications.filter((n) => !n.is_read).length;
          updateBadge(newUnreadCount);
        } catch (error) {
          logger.error("Failed to delete notification:", error);
        }
      });
    });

    // Click on notification item
    notificationList.querySelectorAll(".notification-item").forEach((item) => {
      item.addEventListener("click", async (e) => {
        const target = e.target as HTMLElement;

        // Check if click is on delete or mark-read button or their children
        if (
          target.closest(".mark-read-btn") ||
          target.closest(".delete-btn") ||
          target.closest(".follow-back-btn") ||
          target.closest(".accept-match-btn") ||
          target.closest(".decline-match-btn") ||
          target.closest(".start-tournament-game-btn")
        ) {
          return;
        }

        const id = parseInt((item as HTMLElement).dataset.notificationId!);
        const notif = notifications.find((n) => n.id === id);

        if (notif && !notif.is_read) {
          notificationService.markAsRead(id);
          notif.is_read = true;
          renderNotifications();
        }

        // Handle navigation based on type
        if (notif) handleNotificationClick(notif);
      });
    });

    // Accept tournament match button
    notificationList.querySelectorAll(".accept-match-btn").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const matchId = parseInt((btn as HTMLElement).dataset.matchId!);
        const tournamentId = parseInt(
          (btn as HTMLElement).dataset.tournamentId!
        );
        const isPlayer1 = (btn as HTMLElement).dataset.isPlayer1 === "true";
        const notificationId = parseInt(
          (btn as HTMLElement).dataset.notificationId!
        );

        // Update button to show loading
        const originalHTML = btn.innerHTML;
        btn.innerHTML = `<span class="animate-pulse">Accepting...</span>`;
        (btn as HTMLButtonElement).disabled = true;

        try {
          const { acceptMatchInvite } = await import("@/utils/tournamentApi");
          await acceptMatchInvite(matchId);

          // Mark notification as read
          notificationService.markAsRead(notificationId);
          const notif = notifications.find((n) => n.id === notificationId);
          if (notif) notif.is_read = true;

          // Store match info and navigate to game
          sessionStorage.setItem(
            "tournamentMatch",
            JSON.stringify({
              matchId,
              tournamentId,
              isPlayer1,
            })
          );

          // Navigate to game
          (window as any).__router?.navigate("/game");
        } catch (error: any) {
          btn.innerHTML = originalHTML;
          (btn as HTMLButtonElement).disabled = false;
          logger.error("Failed to accept match:", error);
          alert(error.message || "Failed to accept match invitation");
        }
      });
    });

    // Decline tournament match button
    notificationList.querySelectorAll(".decline-match-btn").forEach((btn) => {
      btn.addEventListener("click", async (e) => {
        e.stopPropagation();
        const notificationId = parseInt(
          (btn as HTMLElement).dataset.notificationId!
        );

        try {
          await deleteNotification(notificationId);
          notifications = notifications.filter((n) => n.id !== notificationId);
          renderNotifications();

          // Update badge
          const newUnreadCount = notifications.filter((n) => !n.is_read).length;
          updateBadge(newUnreadCount);
        } catch (error) {
          logger.error("Failed to decline match:", error);
        }
      });
    });

    // Start tournament game button (from tournament_match_accepted notification)
    notificationList
      .querySelectorAll(".start-tournament-game-btn")
      .forEach((btn) => {
        btn.addEventListener("click", async (e) => {
          e.stopPropagation();
          const matchId = parseInt((btn as HTMLElement).dataset.matchId!);
          const tournamentId = parseInt(
            (btn as HTMLElement).dataset.tournamentId!
          );
          const isPlayer1 = (btn as HTMLElement).dataset.isPlayer1 === "true";

          // Store match info and navigate to game
          sessionStorage.setItem(
            "tournamentMatch",
            JSON.stringify({
              matchId,
              tournamentId,
              isPlayer1,
            })
          );

          // Navigate to game
          (window as any).__router?.navigate("/game");
        });
      });
  };

  const handleNotificationClick = (notif: Notification) => {
    switch (notif.type) {
      case "follow":
        if (notif.sender_id) {
          window.location.href = `/profile?id=${notif.sender_id}`;
        }
        break;
      case "message":
        if (notif.metadata?.chatId) {
          window.location.href = `/chat?chatId=${notif.metadata.chatId}`;
        } else if (notif.sender_id) {
          // If no chatId, open chat with the sender
          window.location.href = `/chat?userId=${notif.sender_id}`;
        }
        break;
      case "game_invite":
        if (notif.metadata?.gameId) {
          window.location.href = `/game/${notif.metadata.gameId}`;
        }
        break;
      case "game_result":
        if (notif.metadata?.matchId) {
          window.location.href = `/match/${notif.metadata.matchId}`;
        }
        break;
    }
  };

  const updateMarkAllButton = () => {
    const hasUnread = notifications.some((n) => !n.is_read);
    markAllReadBtn.style.display = hasUnread ? "block" : "none";
  };

  const updateBadge = (count: number) => {
    const badge = document.querySelector("#notification-badge") as HTMLElement;
    if (badge) {
      if (count > 0) {
        badge.textContent = count > 99 ? "99+" : count.toString();
        badge.style.display = "flex";
      } else {
        badge.style.display = "none";
      }
    }
  };

  const showToast = (notification: Notification) => {
    const toast = document.createElement("div");
    toast.className =
      "fixed top-4 right-4 bg-black/90 border border-white/20 rounded-lg p-4 max-w-sm shadow-2xl z-[9999] notification-toast";
    toast.innerHTML = `
      <div class="flex items-start gap-3">
        <div class="flex-shrink-0">
          ${
            notification.sender_image
              ? `<img src="${notification.sender_image}" alt="${notification.sender_username}" class="w-10 h-10 rounded-full object-cover" />`
              : `<div class="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white font-bold">
                ${
                  notification.sender_username
                    ? notification.sender_username[0].toUpperCase()
                    : "S"
                }
              </div>`
          }
        </div>
        <div class="flex-1">
          <p class="text-white text-sm font-semibold">New Notification</p>
          <p class="text-secondary-text text-xs mt-1">${
            notification.content
          }</p>
        </div>
        <button class="close-toast text-white/50 hover:text-white">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
          </svg>
        </button>
      </div>
    `;

    document.body.appendChild(toast);

    // Close button
    const closeBtn = toast.querySelector(".close-toast");
    closeBtn?.addEventListener("click", () => {
      toast.remove();
    });

    // Auto-remove after 5 seconds
    setTimeout(() => {
      toast.style.animation = "slideOut 0.3s ease-in-out";
      setTimeout(() => toast.remove(), 300);
    }, 5000);

    // Add slide-in animation
    toast.style.animation = "slideIn 0.3s ease-in-out";
  };

  // Mark all as read button handler
  markAllReadBtn.addEventListener("click", async () => {
    try {
      notificationService.markAllAsRead();
      notifications.forEach((n) => (n.is_read = true));
      renderNotifications();
    } catch (error) {
      logger.error("Failed to mark all as read:", error);
    }
  });

  // Initial load and WebSocket setup
  loadNotifications();
  setupWebSocket();

  // Cleanup on page unload
  window.addEventListener("beforeunload", () => {
    notificationService.disconnect();
  });

  // Add CSS animation styles
  if (!document.querySelector("#notification-animations")) {
    const style = document.createElement("style");
    style.id = "notification-animations";
    style.textContent = `
      @keyframes slideIn {
        from {
          transform: translateX(100%);
          opacity: 0;
        }
        to {
          transform: translateX(0);
          opacity: 1;
        }
      }
      @keyframes slideOut {
        from {
          transform: translateX(0);
          opacity: 1;
        }
        to {
          transform: translateX(100%);
          opacity: 0;
        }
      }
    `;
    document.head.appendChild(style);
  }

  return dropdown;
}
