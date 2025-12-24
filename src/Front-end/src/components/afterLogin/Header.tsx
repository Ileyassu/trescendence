import { ProfileIcon } from "./ProfileIcon";
import { NotificationDropdown } from "./NotificationDropdown";
import { createElement, Search, Bell } from "lucide";
import { logger } from "@/utils/logger";
import {
  searchUsers,
  followUser,
  getFollowers,
  getCachedUser,
  type Follower,
} from "@/utils/api";

export function Header() {
  // Track users we've followed in this session to prevent duplicates
  const followedUsersInSession = new Set<number>();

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
            users.forEach((user: Follower) => {
              // Don't show current user in results
              if (currentUser && user.id === currentUser.id) {
                return;
              }

              // Check if we've followed this user in this session
              const isAlreadyFollowing = followedUsersInSession.has(user.id);

              const userItem = document.createElement("div");
              userItem.className =
                "flex items-center gap-3 p-3 hover:bg-primary/10 transition-colors cursor-pointer border-b border-white/5 last:border-0";

              // Avatar
              const avatar = document.createElement("div");
              avatar.className =
                "w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold";
              avatar.textContent = user.username.charAt(0).toUpperCase();

              // User info
              const info = document.createElement("div");
              info.className = "flex-1";

              const name = document.createElement("p");
              name.className = "text-white text-sm font-medium";
              name.textContent = user.username;

              const id = document.createElement("p");
              id.className = "text-secondary-text text-xs";
              id.textContent = `ID: ${user.id}`;

              info.appendChild(name);
              info.appendChild(id);

              // Follow button - show different state if already following
              const followBtn = document.createElement("button");

              if (isAlreadyFollowing) {
                followBtn.className =
                  "px-4 py-1.5 bg-gray-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed";
                followBtn.textContent = "Friends ✓";
                followBtn.disabled = true;
              } else {
                followBtn.className =
                  "px-4 py-1.5 bg-primary hover:bg-primary/90 text-black text-xs font-bold rounded-lg transition-all";
                followBtn.textContent = "Add Friend";

                followBtn.addEventListener("click", async (e) => {
                  e.stopPropagation();
                  if (!currentUser) return;

                  try {
                    await followUser(currentUser.id, user.id);
                    // Track that we've followed this user
                    followedUsersInSession.add(user.id);
                    followBtn.textContent = "Added ✓";
                    followBtn.disabled = true;
                    followBtn.className =
                      "px-4 py-1.5 bg-green-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed";

                    // Update the Recently Added Friends widget without page reload
                    window.dispatchEvent(new CustomEvent("friendAdded"));
                  } catch (error: any) {
                    logger.error("Failed to follow user:", error);

                    // Check if it's a duplicate friend error
                    if (
                      error.message &&
                      error.message.includes("UNIQUE constraint")
                    ) {
                      followBtn.textContent = "Already Friends";
                      followBtn.disabled = true;
                      followBtn.className =
                        "px-4 py-1.5 bg-gray-500 text-white text-xs font-bold rounded-lg opacity-50 cursor-not-allowed";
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
  }

  return header;
}
