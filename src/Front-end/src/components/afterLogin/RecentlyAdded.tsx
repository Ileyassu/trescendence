import { getFollowers, Follower, getUserById } from "@/utils/api";
import { getCachedUser } from "@/utils/api";
import { logger } from "@/utils/logger";
import { API_URL } from "@/config";

export function RecentlyAdded() {
  const widget = (
    <div class="bg-gray-900/40 backdrop-blur-xl border border-gray-700/50 rounded-xl p-6 shadow-lg">
      <h3 class="text-white text-lg font-semibold mb-4">People You Follow</h3>
      <div class="space-y-4" id="friends-container">
        <div class="text-center text-secondary-text text-sm py-4">
          Loading...
        </div>
      </div>
    </div>
  ) as HTMLElement;

  const container = widget.querySelector("#friends-container");

  // Store widget reference globally for refreshing
  (window as any).__recentFollowersWidget = widget;

  // Fetch followers (friends)
  const loadFriends = async () => {
    logger.log("RecentlyAdded: Starting loadFriends");

    // Wait for user to be cached
    let user = getCachedUser();
    let attempts = 0;
    logger.log("RecentlyAdded: Initial getCachedUser result:", user);

    while (!user && attempts < 30) {
      // Increased to 30 attempts (3 seconds)
      await new Promise((resolve) => setTimeout(resolve, 100));
      user = getCachedUser();
      attempts++;
      if (attempts % 5 === 0) {
        logger.log(
          `RecentlyAdded: Still waiting for user... attempt ${attempts}/30`
        );
      }
    }

    if (!user || !container) {
      logger.error("RecentlyAdded: Missing user or container after waiting", {
        user,
        container,
        attempts,
      });
      if (container) {
        container.innerHTML = "";
        const errorMessage = document.createElement("div");
        errorMessage.className = "text-center text-red-400 text-sm py-4";
        errorMessage.textContent = "Failed to load user data";
        container.appendChild(errorMessage);
      }
      return;
    }

    logger.log("RecentlyAdded: Loading friends for user", user.id);

    try {
      // Load the list of people I'm following from localStorage
      const followingData = localStorage.getItem(`following_${user.id}`);
      const followingIds: number[] = followingData ? JSON.parse(followingData) : [];

      logger.log("RecentlyAdded: Following IDs", followingIds);

      // If no one is being followed, show empty state
      if (followingIds.length === 0) {
        container.innerHTML = "";
        const emptyMessage = document.createElement("div");
        emptyMessage.className = "text-center text-secondary-text text-sm py-4";
        emptyMessage.textContent = "You're not following anyone yet";
        container.appendChild(emptyMessage);
        return;
      }

      // Fetch user details for each person I'm following
      const followingUsers: Follower[] = [];
      const token = localStorage.getItem("token");
      
      for (const userId of followingIds.slice(0, 4)) { // Show max 4
        try {
          const response = await fetch(`${API_URL}/users/${userId}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (response.ok) {
            const userData = await response.json();
            followingUsers.push({
              id: userData.id,
              username: userData.username
            });
          }
        } catch (error) {
          logger.error(`Failed to fetch user ${userId}:`, error);
        }
      }

      logger.log("RecentlyAdded: Following users", followingUsers);

      // Clear loading message
      container.innerHTML = "";

      if (followingUsers.length === 0) {
        const emptyMessage = document.createElement("div");
        emptyMessage.className = "text-center text-secondary-text text-sm py-4";
        emptyMessage.textContent = "You're not following anyone yet";
        container.appendChild(emptyMessage);
        return;
      }

      // Function to create a follower item
      const createFollowerItem = (follower: Follower) => {
        const userItem = document.createElement("div");
        userItem.className =
          "flex items-center gap-3 hover:bg-white/5 p-2 rounded-lg transition-colors cursor-pointer";
        userItem.addEventListener("click", () => {
          window.location.href = `/profile?id=${follower.id}`;
        });

        // Avatar container
        const avatarWrapper = document.createElement("div");
        avatarWrapper.className = "relative";

        // Avatar image (will be loaded via API)
        const avatarImg = document.createElement("img");
        avatarImg.className =
          "w-12 h-12 rounded-full border-2 border-primary/30 object-cover";
        avatarImg.alt = follower.username;

        // Fetch user's profile image
        const token = localStorage.getItem("token");
        fetch(`${API_URL}/users/${follower.id}/image`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((response) => (response.ok ? response.blob() : null))
          .then((blob) => {
            if (blob) {
              const reader = new FileReader();
              reader.onloadend = () => {
                avatarImg.src = reader.result as string;
              };
              reader.readAsDataURL(blob);
            } else {
              // Fallback to placeholder
              avatarImg.src = "/media/avatar/avatar.png";
            }
          })
          .catch(() => {
            avatarImg.src = "/media/avatar/avatar.png";
          });

        avatarWrapper.appendChild(avatarImg);

        // User info
        const info = document.createElement("div");
        info.className = "flex-1";

        const name = document.createElement("p");
        name.className = "text-white text-sm font-medium";
        name.textContent = follower.username;

        const role = document.createElement("p");
        role.className = "text-secondary-text text-xs";
        role.textContent = "@player";

        info.appendChild(name);
        info.appendChild(role);

        // Online status indicator
        const status = document.createElement("div");
        status.className = "w-2 h-2 rounded-full bg-green-500";
        status.title = "Online";

        userItem.appendChild(avatarWrapper);
        userItem.appendChild(info);
        userItem.appendChild(status);

        return userItem;
      };

      // Display the people I'm following
      followingUsers.forEach((follower: Follower) => {
        container.appendChild(createFollowerItem(follower));
      });

      // Show "Show More" button if there are more than 4 people I'm following
      if (followingIds.length > 4) {
        const showMoreBtn = document.createElement("button");
        showMoreBtn.className =
          "w-full mt-2 py-2 px-4 bg-primary/20 hover:bg-primary/30 text-primary border border-primary/50 rounded-lg text-sm font-medium transition-colors";
        showMoreBtn.textContent = `Show More (${followingIds.length - 4} more)`;

        showMoreBtn.addEventListener("click", () => {
          // Create modal backdrop
          const modal = document.createElement("div");
          modal.className =
            "fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4";
          modal.addEventListener("click", (e) => {
            if (e.target === modal) modal.remove();
          });

          // Modal content
          const modalContent = document.createElement("div");
          modalContent.className =
            "bg-gray-900 border border-gray-700 rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto shadow-2xl";

          // Modal header
          const header = document.createElement("div");
          header.className = "flex items-center justify-between mb-6";

          const title = document.createElement("h3");
          title.className = "text-white text-xl font-semibold";
          title.textContent = `People You Follow (${followingIds.length})`;

          const closeBtn = document.createElement("button");
          closeBtn.className =
            "text-gray-400 hover:text-white transition-colors";
          closeBtn.innerHTML = `<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>`;
          closeBtn.addEventListener("click", () => modal.remove());

          header.appendChild(title);
          header.appendChild(closeBtn);

          // Following list - Load all users
          const followersList = document.createElement("div");
          followersList.className = "space-y-2";

          // Load all following users for modal
          (async () => {
            for (const userId of followingIds) {
              try {
                const response = await fetch(`${API_URL}/users/${userId}`, {
                  headers: { Authorization: `Bearer ${token}` }
                });
                if (response.ok) {
                  const userData = await response.json();
                  followersList.appendChild(createFollowerItem({
                    id: userData.id,
                    username: userData.username
                  }));
                }
              } catch (error) {
                logger.error(`Failed to fetch user ${userId}:`, error);
              }
            }
          })();

          modalContent.appendChild(header);
          modalContent.appendChild(followersList);
          modal.appendChild(modalContent);

          document.body.appendChild(modal);
        });

        container.appendChild(showMoreBtn);
      }
    } catch (error) {
      logger.error("Failed to load following list:", error);
      container.innerHTML = "";
      const errorMessage = document.createElement("div");
      errorMessage.className = "text-center text-red-400 text-sm py-4";
      errorMessage.textContent = "Failed to load following list";
      container.appendChild(errorMessage);
    }
  };

  loadFriends();

  // Listen for friendAdded event to reload followers list
  const handleFriendAdded = () => {
    loadFriends();
  };

  window.addEventListener("friendAdded", handleFriendAdded);

  return widget;
}
