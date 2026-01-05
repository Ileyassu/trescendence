import { logout } from "./Logout";
import { createElement } from "lucide";
import {
  Home,
  Gamepad2,
  MessageSquare,
  Trophy,
  BarChart3,
  Settings,
  LogOut,
  User,
} from "lucide";

export function Sidebar() {
  const container = (
    <aside class="sticky top-0 h-screen w-64 bg-primary-dark/50 backdrop-blur-sm flex flex-col overflow-y-auto">
      {}
      <div class="p-6 pb-8">
        <a href="/dashboard">
          <img
            src="/media/logo/logo.png"
            alt="VSPACE Logo"
            class="h-10 w-auto"
          />
        </a>
      </div>

      {}
      <div class="px-6 pb-4">
        {}
      </div>

      {}
      <nav class="flex-1 px-3"></nav>

      {}
      <div class="p-6 pt-4 border-t border-primary/10">
        <p class="text-secondary-text text-xs">© 2026 VOID SPACE</p>
        <p class="text-secondary-text text-xs mt-1">Made By 26TOXIC26 & Nero</p>
      </div>
    </aside>
  ) as HTMLElement;

  
  const currentPath = window.location.pathname;

  
  const menuItems = [
    { icon: Home, label: "Home", href: "/dashboard" },
    { icon: User, label: "Profile", href: "/profile" },
    { icon: Gamepad2, label: "Game", href: "/game" },
    { icon: MessageSquare, label: "Chat", href: "/chat" },
    { icon: Trophy, label: "Tournaments", href: "/tournaments" },
    { icon: BarChart3, label: "Leaderboard", href: "/leaderboard" },
    { icon: Settings, label: "Settings", href: "/settings" },
    { icon: LogOut, label: "Logout", href: "#", isLogout: true },
  ];

  
  const nav = container.querySelector("nav");

  
  menuItems.forEach((item) => {
    
    const isActive = currentPath === item.href;

    const link = document.createElement("a");
    link.href = item.href;
    link.className = `flex items-center gap-3 px-4 py-3 rounded-lg mb-1 transition-all group ${
      isActive
        ? "bg-primary/10 text-primary"
        : "text-secondary-text hover:bg-primary/5 hover:text-white"
    }`;

    
    if (isActive) {
      link.style.borderLeft = "3px solid #00D9FF";
      link.style.paddingLeft = "13px"; 
    }
    if (item.isLogout) {
      link.addEventListener("click", (e) => {
        e.preventDefault();
        logout();
      });
    }
    
    const iconElement = createElement(item.icon, {
      size: 20,
      strokeWidth: 2,
      color: isActive ? "#00D9FF" : "#878787",
    });

    
    iconElement.setAttribute("class", "transition-colors");
    link.appendChild(iconElement);

    
    const label = document.createElement("span");
    label.className = "font-medium text-sm";
    label.textContent = item.label;
    link.appendChild(label);

    nav?.appendChild(link);
  });

  return container;
}
