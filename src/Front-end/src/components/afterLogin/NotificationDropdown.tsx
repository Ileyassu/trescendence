import {
  getFollowers,
  getCachedUser,
  followUser,
  type Follower,
} from "@/utils/api";

interface Notification {
  id: number;
  type: "follow";
  user: Follower;
  timestamp: number;
  read: boolean;
}

export function NotificationDropdown() {
  const dropdown = (
    <div
      id="notification-dropdown"
      class="hidden absolute top-full right-0 mt-2 w-80 bg-black/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50"
    >
      <div class="p-4 border-b border-white/10">
        <h3 class="text-white font-semibold">Notifications</h3>
      </div>
      <div id="notification-list" class="max-h-96 overflow-y-auto">
        <div class="text-center text-secondary-text text-sm py-6">
          Loading notifications...
        </div>
      </div>
    </div>
  ) as HTMLElement;

  const notificationList = dropdown.querySelector(
    "#notification-list"
  ) as HTMLElement;

  // Load notifications
  const loadNotifications = async () => {
    const user = getCachedUser();
    if (!user || !notificationList) return;

    try {
      // Get followers
      const followers = await getFollowers();

      // Get stored notifications from localStorage
      const storedNotifications = localStorage.getItem("notifications");
      let notifications: Notification[] = storedNotifications
        ? JSON.parse(storedNotifications)
        : [];

      // Check for new followers
      const existingFollowerIds = new Set(
        notifications.filter((n) => n.type === "follow").map((n) => n.user.id)
      );

      let hasNewFollowers = false;
      followers.forEach((follower) => {
        if (!existingFollowerIds.has(follower.id)) {
          notifications.unshift({
            id: Date.now() + follower.id,
            type: "follow",
            user: follower,
            timestamp: Date.now(),
            read: false,
          });
          hasNewFollowers = true;
        }
      });

      // Keep only last 50 notifications
      notifications = notifications.slice(0, 50);

      // Save to localStorage
      localStorage.setItem("notifications", JSON.stringify(notifications));

      // Update UI
      renderNotifications(notifications);

      // Update badge count
      updateBadgeCount(notifications.filter((n) => !n.read).length);

      return hasNewFollowers;
    } catch (error) {
      console.error("Failed to load notifications:", error);
      notificationList.innerHTML = `
        <div class="text-center text-red-400 text-sm py-6">
          Failed to load notifications
        </div>
      `;
    }
  };

  const renderNotifications = async (notifications: Notification[]) => {
    if (notifications.length === 0) {
      notificationList.innerHTML = `
        <div class="text-center text-secondary-text text-sm py-6">
          No notifications yet
        </div>
      `;
      return;
    }

    const user = getCachedUser();
    if (!user) return;

    // Get list of users that are following each notification user (to check if we're following them back)
    const followingBackChecks = await Promise.all(
      notifications.map(async (notification) => {
        try {
          // Note: Backend only returns current user's followers, cannot get other user's followers
          const theirFollowers = await getFollowers();
          const isFollowingBack = theirFollowers.some((f) => f.id === user.id);
          return { userId: notification.user.id, isFollowingBack };
        } catch (error) {
          return { userId: notification.user.id, isFollowingBack: false };
        }
      })
    );

    const followingBackMap = new Map(
      followingBackChecks.map((check) => [check.userId, check.isFollowingBack])
    );

    notificationList.innerHTML = "";

    notifications.forEach((notification) => {
      const isFollowingBack =
        followingBackMap.get(notification.user.id) || false;

      const item = document.createElement("div");
      item.className = `p-4 border-b border-white/5 ${
        !notification.read ? "bg-primary/5" : ""
      }`;

      // Main content container
      const content = document.createElement("div");
      content.className = "flex items-center gap-3";

      const avatar = document.createElement("div");
      avatar.className =
        "w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold flex-shrink-0";
      avatar.textContent = notification.user.username.charAt(0).toUpperCase();

      // Content
      const textContent = document.createElement("div");
      textContent.className = "flex-1 min-w-0";

      const message = document.createElement("p");
      message.className = "text-white text-sm";
      message.innerHTML = `<span class="font-semibold">${notification.user.username}</span> started following you`;

      const time = document.createElement("p");
      time.className = "text-secondary-text text-xs mt-1";
      time.textContent = getTimeAgo(notification.timestamp);

      textContent.appendChild(message);
      textContent.appendChild(time);

      content.appendChild(avatar);
      content.appendChild(textContent);

      // Unread indicator or Follow Back button
      if (!isFollowingBack) {
        const followBackBtn = document.createElement("button");
        followBackBtn.className =
          "px-3 py-1 bg-primary hover:bg-primary/90 text-black text-xs font-bold rounded-lg transition-all flex-shrink-0";
        followBackBtn.textContent = "Follow Back";

        followBackBtn.addEventListener("click", async (e) => {
          e.stopPropagation();
          if (!user) return;

          try {
            await followUser(user.id, notification.user.id);
            followBackBtn.textContent = "Following";
            followBackBtn.disabled = true;
            followBackBtn.className =
              "px-3 py-1 bg-green-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed flex-shrink-0";

            // Trigger friendAdded event to update Recently Added widget
            window.dispatchEvent(new CustomEvent("friendAdded"));
          } catch (error: any) {
            console.error("Failed to follow back:", error);
            if (error.message && error.message.includes("UNIQUE constraint")) {
              followBackBtn.textContent = "Following";
              followBackBtn.disabled = true;
              followBackBtn.className =
                "px-3 py-1 bg-gray-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed flex-shrink-0";
            }
          }
        });

        content.appendChild(followBackBtn);
      } else if (!notification.read) {
        const unreadDot = document.createElement("div");
        unreadDot.className = "w-2 h-2 rounded-full bg-primary flex-shrink-0";
        content.appendChild(unreadDot);
      }

      item.appendChild(content);

      // Mark as read on click (except on button)
      item.addEventListener("click", (e) => {
        if ((e.target as HTMLElement).tagName === "BUTTON") return;

        if (!notification.read) {
          markAsRead(notification.id);
        }
        // Navigate to user's profile
        window.location.href = `/profile?id=${notification.user.id}`;
      });

      notificationList.appendChild(item);
    });
  };

  const markAsRead = (notificationId: number) => {
    const storedNotifications = localStorage.getItem("notifications");
    if (!storedNotifications) return;

    const notifications: Notification[] = JSON.parse(storedNotifications);
    const notification = notifications.find((n) => n.id === notificationId);
    if (notification) {
      notification.read = true;
      localStorage.setItem("notifications", JSON.stringify(notifications));
      updateBadgeCount(notifications.filter((n) => !n.read).length);
    }
  };

  const updateBadgeCount = (count: number) => {
    const badge = document.querySelector("#notification-badge") as HTMLElement;
    if (badge) {
      if (count > 0) {
        badge.textContent = count > 9 ? "9+" : count.toString();
        badge.classList.remove("hidden");
        badge.style.display = "flex";
      } else {
        badge.classList.add("hidden");
        badge.style.display = "none";
      }
    }
  };

  const getTimeAgo = (timestamp: number): string => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  // Initial load
  loadNotifications();

  // Listen for new follower events
  window.addEventListener("newFollower", () => {
    loadNotifications();
  });

  // Refresh notifications every 30 seconds
  setInterval(() => {
    loadNotifications();
  }, 30000);

  return dropdown;
}
