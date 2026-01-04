import { getTopPlayers, loadUserAvatar, type TopPlayer } from "@/utils/api";
import { logger } from "@/utils/logger";
import { createChat } from "@/utils/chatApi";
import { createElement, Trophy } from "lucide";

export function TopPlayers() {
  const widget = (
    <div class="bg-gray-900/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-5 shadow-2xl">
      <h2 class="text-white text-xl font-bold mb-4">
        Top Champions
      </h2>
      <div id="top-players-container" class="space-y-3">
        <div class="text-center text-secondary-text py-4">
          Loading top players...
        </div>
      </div>
    </div>
  ) as HTMLElement;

  const container = widget.querySelector(
    "#top-players-container"
  ) as HTMLElement;

  // Load top players from API
  async function loadTopPlayers() {
    try {
      const players = await getTopPlayers(5);

      if (!players || players.length === 0) {
        container.innerHTML = `
          <div class="text-secondary-text text-sm text-center py-4">
            No players found
          </div>
        `;
        return;
      }

      container.innerHTML = "";

      for (let index = 0; index < players.length && index < 3; index++) {
        const player = players[index];
        const playerItem = await createPlayerItem(player, index + 1);
        container.appendChild(playerItem);
      }
    } catch (error) {
      logger.error("Failed to load top players:", error);
      container.innerHTML = `
        <div class="text-red-500 text-sm text-center py-4">
          Failed to load top players
        </div>
      `;
    }
  }

  async function createPlayerItem(
    player: TopPlayer,
    rank: number
  ): Promise<HTMLElement> {
    const playerCard = document.createElement("div");
    playerCard.className =
      "flex items-center gap-3 p-3 rounded-xl bg-gray-800/40 border border-gray-700/30 hover:bg-gray-800/60 hover:border-primary/30 transition-all cursor-pointer";

    // Rank with medal
    const rankWrapper = document.createElement("div");
    rankWrapper.className = "flex flex-col items-center gap-0.5";

    const trophyColor =
      rank === 1
        ? "#FFD700"
        : rank === 2
        ? "#C0C0C0"
        : "#CD7F32";
    const trophy = createElement(Trophy, {
      size: 24,
      strokeWidth: 2,
      color: trophyColor,
      fill: trophyColor,
    });
    rankWrapper.appendChild(trophy);

    const rankBadge = document.createElement("div");
    rankBadge.className = "text-xs font-bold";
    rankBadge.style.color = trophyColor;
    rankBadge.textContent = `#${rank}`;
    rankWrapper.appendChild(rankBadge);

    // Avatar
    const avatarBorder = document.createElement("div");
    avatarBorder.className = "w-12 h-12 rounded-full p-[2px] shadow-lg";
    avatarBorder.style.background = `linear-gradient(135deg, ${trophyColor}, ${trophyColor})`;

    const avatar = document.createElement("div");
    avatar.className =
      "w-full h-full rounded-full bg-linear-to-br from-primary to-primary/30 flex items-center justify-center text-lg font-bold text-white";
    avatar.textContent = player.username.charAt(0).toUpperCase();

    avatarBorder.appendChild(avatar);

    // Load user avatar asynchronously
    loadUserAvatar(player).then((avatarUrl) => {
      if (avatarUrl) {
        const img = document.createElement("img");
        img.src = avatarUrl;
        img.alt = player.username;
        img.className = "w-full h-full object-cover rounded-full";
        img.onerror = () => {
          // Keep fallback character if image fails
          avatar.innerHTML = "";
          avatar.className =
            "w-full h-full rounded-full bg-linear-to-br from-primary to-primary/30 flex items-center justify-center text-lg font-bold text-white";
          avatar.textContent = player.username.charAt(0).toUpperCase();
        };
        avatar.innerHTML = "";
        avatar.className = "w-full h-full rounded-full overflow-hidden";
        avatar.appendChild(img);
      }
    }).catch((error) => {
      logger.warn("Failed to load avatar for", player.username, error);
    });

    // Player info
    const infoWrapper = document.createElement("div");
    infoWrapper.className = "flex-1 min-w-0";

    const name = document.createElement("div");
    name.className = "text-white text-base font-bold truncate";
    name.textContent = player.username;

    infoWrapper.appendChild(name);

    // Chat button
    const button = document.createElement("button");
    button.className =
      "bg-primary hover:bg-primary/90 text-black text-xs font-bold px-3 py-1.5 rounded-lg transition-all flex-shrink-0";
    button.textContent = "Chat";
    button.onclick = async (e) => {
      e.preventDefault();
      e.stopPropagation();

      // Disable button during request
      button.disabled = true;
      button.classList.add("opacity-50", "cursor-not-allowed");

      try {
        const { getCachedUser } = await import("@/utils/api");
        const currentUser = getCachedUser();
        if (!currentUser) {
          window.location.href = "/login";
          return;
        }

        // Don't allow chatting with yourself
        if (currentUser.id === player.id) {
          logger.warn("Cannot chat with yourself");
          button.disabled = false;
          button.classList.remove("opacity-50", "cursor-not-allowed");
          return;
        }

        logger.log(
          `Creating chat between user ${currentUser.id} and player ${player.id}`
        );

        // Create or get chat with this player
        const chatId = await createChat(currentUser.id, player.id);

        logger.log(`Chat created/found with ID: ${chatId}`);

        // Navigate to chat page with the chat ID
        localStorage.setItem("selectedChatId", chatId.toString());
        window.location.href = "/chat";
      } catch (error) {
        logger.error("Failed to create chat:", error);
        // Re-enable button on error
        button.disabled = false;
        button.classList.remove("opacity-50", "cursor-not-allowed");
      }
    };

    // Click on card to view profile (except button)
    playerCard.onclick = (e) => {
      if (e.target !== button && !button.contains(e.target as Node)) {
        window.location.href = `/profile?id=${player.id}`;
      }
    };

    playerCard.appendChild(rankWrapper);
    playerCard.appendChild(avatarBorder);
    playerCard.appendChild(infoWrapper);
    playerCard.appendChild(button);

    return playerCard;
  }

  // Load players on mount
  loadTopPlayers();

  return widget;
}
