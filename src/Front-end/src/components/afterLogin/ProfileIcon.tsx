import { createElement, User, Settings, LogOut, Mail, Loader2 } from "lucide";
import { logout } from "./Logout";
import { getCachedUser, loadUserAvatar } from "@/utils/api";
import { logger } from "@/utils/logger";

export function ProfileIcon() {
  const user = getCachedUser();


  if (!user) {
    const loadingContainer = (
      <div class="flex items-center justify-center p-2">
        <span class="animate-spin text-primary" id="spinner-icon"></span>
      </div>
    ) as HTMLElement;

    const spinnerIcon = loadingContainer.querySelector("#spinner-icon");
    if (spinnerIcon) {
      const icon = createElement(Loader2, { size: 20, strokeWidth: 2 });
      spinnerIcon.appendChild(icon);
    }
    return loadingContainer;
  }

  const username = user.username;
  const email = user.email;
  const defaultImg = "/media/avatar/avatar.png";

  const container = (
    <div class="relative group">
      <div class="flex flex-row justify-center items-center cursor-pointer">
        <a class="mr-4" href="/profile">
          <img
            id="profile-avatar"
            src={defaultImg}
            class="rounded-full w-10 h-10 object-cover border-2 border-primary/30 group-hover:border-primary transition-all duration-300"
            alt={`${username}'s avatar`}
          />
        </a>
        <p class="text-secondary text-[15px] pr-2">{username}</p>
        <svg
          class="w-4 h-4 text-secondary-text transition-transform duration-300 group-hover:rotate-180"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </div>

      {}
      <div class="absolute right-0 top-full mt-2 w-64 bg-black/95 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 overflow-hidden z-50">
        {}
        <div class="px-4 py-4 border-b border-primary/10 bg-linear-to-br from-primary/5 to-transparent">
          <div class="flex items-center gap-3">
            <img
              id="dropdown-avatar"
              src={defaultImg}
              class="w-12 h-12 rounded-full border-2 border-primary/40"
              alt={`${username}'s avatar`}
            />
            <div>
              <p class="text-white font-semibold text-sm">{username}</p>
              <p class="text-secondary-text text-xs">{email}</p>
            </div>
          </div>
        </div>

        {}
        <div class="py-2" id="menu-items"></div>

        {}
        <div class="border-t border-primary/20">
          <button
            class="w-full px-4 py-3 flex items-center gap-3 text-red-400 hover:bg-red-500/10 transition-colors duration-200 group/logout"
            id="logout-btn"
          >
            <span class="logout-icon"></span>
            <span class="text-sm font-medium cursor-pointer">Logout</span>
          </button>
        </div>
      </div>
    </div>
  ) as HTMLElement;


  const menuItems = [
    { icon: User, label: "My Profile", href: "/profile" },
    { icon: Mail, label: "Messages", href: "/chat" },
    { icon: Settings, label: "Settings", href: "/settings" },
  ];

  const menuContainer = container.querySelector("#menu-items");
  if (menuContainer) {
    menuItems.forEach((item) => {
      const menuItem = document.createElement("a");
      menuItem.href = item.href;
      menuItem.className =
        "px-4 py-3 flex items-center gap-3 text-secondary-text hover:text-primary hover:bg-primary/10 transition-all duration-200 group/item";

      const iconSpan = document.createElement("span");
      iconSpan.className =
        "text-secondary-text group-hover/item:text-primary transition-colors duration-200";
      const icon = createElement(item.icon, {
        size: 18,
        strokeWidth: 2,
      });
      iconSpan.appendChild(icon);

      const label = document.createElement("span");
      label.className = "text-sm font-medium";
      label.textContent = item.label;

      menuItem.appendChild(iconSpan);
      menuItem.appendChild(label);
      menuContainer.appendChild(menuItem);
    });
  }


  const logoutBtn = container.querySelector("#logout-btn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", (e) => {
      e.preventDefault();
      logout();
    });
    const logoutIconSpan = logoutBtn.querySelector(
      ".logout-icon"
    ) as HTMLElement;
    if (logoutIconSpan) {
      const logoutIcon = createElement(LogOut, {
        size: 18,
        strokeWidth: 2,
      });
      logoutIconSpan.appendChild(logoutIcon);
    }
  }


  loadUserAvatar(user)
    .then((avatarUrl) => {
      const profileAvatar = container.querySelector(
        "#profile-avatar"
      ) as HTMLImageElement;
      const dropdownAvatar = container.querySelector(
        "#dropdown-avatar"
      ) as HTMLImageElement;

      // Add onerror handlers to both avatars
      if (profileAvatar) {
        profileAvatar.onerror = () => {
          const parent = profileAvatar.parentElement;
          if (parent) {
            const avatarDiv = document.createElement("div");
            avatarDiv.className = "rounded-full w-10 h-10 border-2 border-primary/30 group-hover:border-primary transition-all duration-300 bg-primary/20 flex items-center justify-center text-primary font-bold";
            avatarDiv.textContent = username.charAt(0).toUpperCase();
            parent.replaceChild(avatarDiv, profileAvatar);
          }
        };
      }

      if (dropdownAvatar) {
        dropdownAvatar.onerror = () => {
          const parent = dropdownAvatar.parentElement;
          if (parent) {
            const avatarDiv = document.createElement("div");
            avatarDiv.className = "w-12 h-12 rounded-full border-2 border-primary/40 bg-primary/20 flex items-center justify-center text-primary font-bold text-lg";
            avatarDiv.textContent = username.charAt(0).toUpperCase();
            parent.replaceChild(avatarDiv, dropdownAvatar);
          }
        };
      }

      if (avatarUrl) {
        if (profileAvatar) {
          profileAvatar.src = avatarUrl;
        }
        if (dropdownAvatar) {
          dropdownAvatar.src = avatarUrl;
        }
      } else {

        if (profileAvatar) {
          const parent = profileAvatar.parentElement;
          if (parent) {
            const avatarDiv = document.createElement("div");
            avatarDiv.className = "rounded-full w-10 h-10 border-2 border-primary/30 group-hover:border-primary transition-all duration-300 bg-primary/20 flex items-center justify-center text-primary font-bold";
            avatarDiv.textContent = username.charAt(0).toUpperCase();
            parent.replaceChild(avatarDiv, profileAvatar);
          }
        }
        if (dropdownAvatar) {
          const parent = dropdownAvatar.parentElement;
          if (parent) {
            const avatarDiv = document.createElement("div");
            avatarDiv.className = "w-12 h-12 rounded-full border-2 border-primary/40 bg-primary/20 flex items-center justify-center text-primary font-bold text-lg";
            avatarDiv.textContent = username.charAt(0).toUpperCase();
            parent.replaceChild(avatarDiv, dropdownAvatar);
          }
        }
      }
    })
    .catch((err) => {
      logger.error("Failed to load avatar:", err);
      // Handle error case - show fallback for both avatars
      const profileAvatar = container.querySelector("#profile-avatar");
      const dropdownAvatar = container.querySelector("#dropdown-avatar");

      if (profileAvatar && profileAvatar.tagName === 'IMG') {
        const parent = profileAvatar.parentElement;
        if (parent) {
          const avatarDiv = document.createElement("div");
          avatarDiv.className = "rounded-full w-10 h-10 border-2 border-primary/30 group-hover:border-primary transition-all duration-300 bg-primary/20 flex items-center justify-center text-primary font-bold";
          avatarDiv.textContent = username.charAt(0).toUpperCase();
          parent.replaceChild(avatarDiv, profileAvatar);
        }
      }

      if (dropdownAvatar && dropdownAvatar.tagName === 'IMG') {
        const parent = dropdownAvatar.parentElement;
        if (parent) {
          const avatarDiv = document.createElement("div");
          avatarDiv.className = "w-12 h-12 rounded-full border-2 border-primary/40 bg-primary/20 flex items-center justify-center text-primary font-bold text-lg";
          avatarDiv.textContent = username.charAt(0).toUpperCase();
          parent.replaceChild(avatarDiv, dropdownAvatar);
        }
      }
    });

  return container;
}
