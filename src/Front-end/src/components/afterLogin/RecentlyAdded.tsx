import { getFollowers, Follower } from "@/utils/api";
import { getCachedUser } from "@/utils/api";

export function RecentlyAdded() {
  const widget = (
    <div class="bg-gray-900/40 backdrop-blur-xl border border-gray-700/50 rounded-xl p-6 shadow-lg">
      <h3 class="text-white text-lg font-semibold mb-4">Recent Followers</h3>
      <div class="space-y-4" id="friends-container">
        <div class="text-center text-secondary-text text-sm py-4">
          Loading followers...
        </div>
      </div>
    </div>
  ) as HTMLElement;

  const container = widget.querySelector("#friends-container");

  // Fetch followers (friends)
  const loadFriends = async () => {
    console.log("RecentlyAdded: Starting loadFriends");

    // Wait for user to be cached
    let user = getCachedUser();
    let attempts = 0;
    console.log("RecentlyAdded: Initial getCachedUser result:", user);

    while (!user && attempts < 30) {
      // Increased to 30 attempts (3 seconds)
      await new Promise((resolve) => setTimeout(resolve, 100));
      user = getCachedUser();
      attempts++;
      if (attempts % 5 === 0) {
        console.log(
          `RecentlyAdded: Still waiting for user... attempt ${attempts}/30`
        );
      }
    }

    if (!user || !container) {
      console.error("RecentlyAdded: Missing user or container after waiting", {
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

    console.log("RecentlyAdded: Loading friends for user", user.id);

    try {
      const followers = await getFollowers(user.id);

      console.log("RecentlyAdded: Received followers", followers);
      console.log("RecentlyAdded: Followers count:", followers.length);
      console.log(
        "RecentlyAdded: Followers data:",
        JSON.stringify(followers, null, 2)
      );

      // Clear loading message
      container.innerHTML = "";

      if (followers.length === 0) {
        const emptyMessage = document.createElement("div");
        emptyMessage.className = "text-center text-secondary-text text-sm py-4";
        emptyMessage.textContent = "No followers yet";
        container.appendChild(emptyMessage);
        return;
      }

      // Show only the 5 most recent followers
      const recentFriends = followers.slice(0, 5);

      recentFriends.forEach((follower: Follower) => {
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
        fetch(`https://localhost:3000/users/${follower.id}/image`, {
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

        container.appendChild(userItem);
      });
    } catch (error) {
      console.error("Failed to load followers:", error);
      container.innerHTML = "";
      const errorMessage = document.createElement("div");
      errorMessage.className = "text-center text-red-400 text-sm py-4";
      errorMessage.textContent = "Failed to load followers";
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
