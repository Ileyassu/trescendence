import { ProfileIcon } from "./ProfileIcon";
import { NotificationDropdown } from "./NotificationDropdown";
import { createElement, Search, Bell } from "lucide";
import { logger } from "@/utils/logger";
import {
  searchUsers,
  followUser,
  getFollowers,
  getFollowing,
  isFollowing as checkIsFollowingAPI,
  getCachedUser,
  loadUserAvatar,
  type Follower,
} from "@/utils/api";

export function Header() {
  // Cache for following status to prevent duplicate API calls
  const followingCache = new Map<number, boolean>();
  let followingListLoaded = false;

  // Check if currently following a user
  async function checkIsFollowing(userId: number): Promise<boolean> {
    if (followingCache.has(userId)) {
      return followingCache.get(userId)!;
    }

    try {
      const result = await checkIsFollowingAPI(userId);
      followingCache.set(userId, result);
      return result;
    } catch (error) {
      logger.error("Failed to check following status:", error);
      return false;
    }
  }

  // Load following list on first search
  async function loadFollowingList() {
    if (followingListLoaded) return;

    try {
      const following = await getFollowing();
      following.forEach((user) => {
        followingCache.set(user.id, true);
      });
      followingListLoaded = true;
    } catch (error) {
      logger.error("Failed to load following list:", error);
    }
  }

  const header = (
    <header class="sticky top-0 z-40 bg-primary-dark/30 backdrop-blur-sm h-20 flex items-center pt-6 px-8">
      <div class="flex items-center justify-between w-full max-w-full">
        {/* Center - Search Bar */}
        <div class="flex-1 flex justify-center">
          <div class="relative w-full max-w-xl">
            <input
              type="text"
              id="user-search"
              class="w-full h-11 pl-11 pr-4 rounded-xl bg-primary-dark/40 border border-secondary-text/20 text-white placeholder:text-secondary-text/50 focus:border-primary focus:bg-primary-dark/60 focus:outline-none focus:ring-2 focus:ring-primary/30 transition-all duration-200"
              placeholder="Search users to add as friends..."
            />
            {/* Search Results Dropdown */}
            <div
              id="search-results"
              class="absolute top-full mt-2 w-full bg-black/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50 hidden max-h-96 overflow-y-auto"
            ></div>
          </div>
        </div>

        {/* Right side - Notification + Profile */}
        <div class="flex items-center gap-3">
          {/* Notification Bell */}
          <div class="relative">
            <button
              id="notification-button"
              class="relative p-2.5 rounded-lg hover:bg-primary/10 transition-all duration-200 group"
            ></button>
            {/* Notification Badge */}
            <span
              id="notification-badge"
              class="hidden absolute -top-1 -right-1 min-w-5 h-5 px-1 bg-red-500 text-white text-xs font-bold rounded-full items-center justify-center text-center leading-5"
            ></span>
          </div>

          <div class="ml-2">
            <ProfileIcon />
          </div>
        </div>
      </div>
    </header>
  ) as HTMLElement;

  // Add search icon
  const searchIcon = createElement(Search, {
    size: 20,
    strokeWidth: 2,
    color: "#878787",
  }) as Element;
  searchIcon.setAttribute(
    "class",
    "absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none transition-colors"
  );

  const inputWrapper = header.querySelector("div.relative");
  if (inputWrapper) {
    inputWrapper.appendChild(searchIcon);
  }

  // Add notification bell icon
  const bellButton = header.querySelector("#notification-button");
  if (bellButton) {
    const bellIcon = createElement(Bell, {
      size: 22,
      strokeWidth: 2,
      color: "#878787",
    });
    bellIcon.setAttribute(
      "class",
      "group-hover:text-primary transition-colors"
    );
    bellButton.appendChild(bellIcon);

    // Add notification dropdown
    const notificationContainer = bellButton.parentElement;
    if (notificationContainer) {
      const notificationDropdown = NotificationDropdown();
      notificationContainer.appendChild(notificationDropdown);

      // Toggle dropdown on click
      bellButton.addEventListener("click", (e) => {
        e.stopPropagation();
        notificationDropdown.classList.toggle("hidden");
      });

      // Hide dropdown when clicking outside
      document.addEventListener("click", (e) => {
        if (!notificationContainer.contains(e.target as Node)) {
          notificationDropdown.classList.add("hidden");
        }
      });
    }
  }

  // Handle user search
  const searchInput = header.querySelector("#user-search") as HTMLInputElement;
  const searchResults = header.querySelector("#search-results") as HTMLElement;
  const currentUser = getCachedUser();

  let searchTimeout: number;

  if (searchInput && searchResults) {
    searchInput.addEventListener("input", async () => {
      const query = searchInput.value.trim();

      // Clear previous timeout
      clearTimeout(searchTimeout);

      if (query.length < 2) {
        searchResults.classList.add("hidden");
        return;
      }

      // Debounce search
      searchTimeout = window.setTimeout(async () => {
        try {
          const users = await searchUsers(query);

          searchResults.innerHTML = "";

          if (users.length === 0) {
            const noResults = document.createElement("div");
            noResults.className = "p-4 text-center text-secondary-text text-sm";
            noResults.textContent = "No users found";
            searchResults.appendChild(noResults);
          } else {
            // Load following list on first search
            await loadFollowingList();

            users.forEach(async (user: Follower) => {
              // Don't show current user in results
              if (currentUser && user.id === currentUser.id) {
                return;
              }

              // Check if we're following this user
              const isFollowingUser = await checkIsFollowing(user.id);

              const userItem = document.createElement("div");
              userItem.className =
                "flex items-center gap-3 p-3 hover:bg-primary/10 transition-colors cursor-pointer border-b border-white/5 last:border-0";
              userItem.setAttribute("data-user-id", user.id.toString());

              // Avatar
              const avatar = document.createElement("div");
              avatar.className =
                "w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold";
              avatar.textContent = user.username.charAt(0).toUpperCase();

              // Load actual avatar
              loadUserAvatar(user).then((avatarUrl) => {
                if (avatarUrl) {
                  const img = document.createElement("img");
                  img.src = avatarUrl;
                  img.alt = user.username;
                  img.className = "w-full h-full object-cover";
                  img.onerror = () => {
                    // Keep fallback character if image fails
                    avatar.innerHTML = "";
                    avatar.className =
                      "w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold";
                    avatar.textContent = user.username.charAt(0).toUpperCase();
                  };
                  avatar.innerHTML = "";
                  avatar.className =
                    "w-10 h-10 rounded-full overflow-hidden";
                  avatar.appendChild(img);
                }
              }).catch((error) => {
                logger.warn("Failed to load avatar for", user.username, error);
              });

              // User info
              const info = document.createElement("div");
              info.className = "flex-1 min-w-0";

              const name = document.createElement("p");
              name.className = "text-white text-sm font-medium truncate";
              name.textContent = user.username;

              const bio = document.createElement("p");
              bio.className = "text-secondary-text text-xs truncate";
              bio.textContent = user.bio || "No bio available";

              info.appendChild(name);
              info.appendChild(bio);

              // Follow button - show different state if already following
              const followBtn = document.createElement("button");

              if (isFollowingUser) {
                followBtn.className =
                  "px-4 py-1.5 bg-gray-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed";
                followBtn.textContent = "Following ✓";
                followBtn.disabled = true;
              } else {
                followBtn.className =
                  "px-4 py-1.5 bg-primary hover:bg-primary/90 text-black text-xs font-bold rounded-lg transition-all";
                followBtn.textContent = "Follow";

                followBtn.addEventListener("click", async (e) => {
                  e.stopPropagation();
                  if (!currentUser) return;

                  try {
                    const result = await followUser(currentUser.id, user.id);

                    // Check if already following
                    if (result.message?.includes("Already following")) {
                      followBtn.textContent = "Following ✓";
                      followBtn.disabled = true;
                      followBtn.className =
                        "px-4 py-1.5 bg-gray-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed";
                      followingCache.set(user.id, true);
                      return;
                    }

                    followBtn.textContent = "Followed ✓";
                    followBtn.disabled = true;
                    followBtn.className =
                      "px-4 py-1.5 bg-green-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed";

                    // Update cache
                    followingCache.set(user.id, true);

                    // Update the Recently Added Friends widget without page reload
                    window.dispatchEvent(new CustomEvent("friendAdded"));
                  } catch (error: any) {
                    logger.error("Failed to follow user:", error);

                    // Check if it's a duplicate friend error
                    if (
                      error.message &&
                      (error.message.includes("UNIQUE constraint") ||
                        error.message.includes("Already following"))
                    ) {
                      followBtn.textContent = "Following ✓";
                      followBtn.disabled = true;
                      followBtn.className =
                        "px-4 py-1.5 bg-gray-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed";
                      followingCache.set(user.id, true);
                    } else {
                      followBtn.textContent = "Failed";
                      followBtn.className =
                        "px-4 py-1.5 bg-red-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed";
                    }
                  }
                });
              }

              userItem.appendChild(avatar);
              userItem.appendChild(info);
              userItem.appendChild(followBtn);

              // Click on user item to view profile
              userItem.addEventListener("click", () => {
                window.location.href = `/profile?id=${user.id}`;
              });

              searchResults.appendChild(userItem);
            });
          }

          searchResults.classList.remove("hidden");
        } catch (error) {
          logger.error("Search failed:", error);
          searchResults.innerHTML = "";
          const errorDiv = document.createElement("div");
          errorDiv.className = "p-4 text-center text-red-400 text-sm";
          errorDiv.textContent = "Failed to search users";
          searchResults.appendChild(errorDiv);
          searchResults.classList.remove("hidden");
        }
      }, 300); // 300ms debounce
    });

    // Hide results when clicking outside
    document.addEventListener("click", (e) => {
      if (!header.contains(e.target as Node)) {
        searchResults.classList.add("hidden");
      }
    });

    // Listen for follow state changes
    window.addEventListener("followStateChanged", ((event: CustomEvent) => {
      const { userId, isFollowing } = event.detail;
      followingCache.set(userId, isFollowing);

      // If search results are visible, update the follow button for this user
      if (!searchResults.classList.contains("hidden")) {
        const userItems = searchResults.querySelectorAll("[data-user-id]");
        userItems.forEach((item) => {
          if (parseInt(item.getAttribute("data-user-id") || "0") === userId) {
            const followBtn = item.querySelector("button") as HTMLButtonElement;
            if (followBtn && !followBtn.disabled) {
              if (isFollowing) {
                followBtn.textContent = "Following ✓";
                followBtn.disabled = true;
                followBtn.className =
                  "px-4 py-1.5 bg-gray-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed";
              }
            }
          }
        });
      }
    }) as EventListener);
  }

  return header;
}
