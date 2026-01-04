import { getTopPlayers, loadUserAvatar, type TopPlayer } from "@/utils/api";
import { logger } from "@/utils/logger";
import { createChat } from "@/utils/chatApi";

export function TopPlayers() {
  const widget = (
    <div class="bg-gray-900/40 backdrop-blur-xl border border-gray-700/50 rounded-xl p-6 shadow-lg">
      <h3 class="text-white text-lg font-semibold mb-4">Top Players</h3>
      <div id="top-players-container" class="space-y-3">
        <div class="text-secondary-text text-sm text-center py-4">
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

      for (let index = 0; index < players.length; index++) {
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
    const playerItem = document.createElement("div");
    playerItem.className =
      "flex items-center gap-3 hover:bg-white/5 p-2 rounded-lg transition-colors";

    // Rank with medal emoji for top 3
    const rankEl = document.createElement("span");
    rankEl.className = "text-secondary-text text-sm font-medium w-6";
    if (rank === 1) rankEl.textContent = "🥇";
    else if (rank === 2) rankEl.textContent = "🥈";
    else if (rank === 3) rankEl.textContent = "🥉";
    else rankEl.textContent = `${rank}.`;

    // Avatar with gradient border
    const avatarWrapper = document.createElement("div");
    avatarWrapper.className = "relative cursor-pointer";
    avatarWrapper.onclick = () => {
      window.location.href = `/profile?id=${player.id}`;
    };

    const avatarBorder = document.createElement("div");
    avatarBorder.className =
      "w-10 h-10 rounded-full bg-linear-to-br from-primary to-primary/30 p-[2px]";

    const avatarImg = document.createElement("img");
    avatarImg.className = "w-full h-full rounded-full object-cover";
    avatarImg.alt = player.username;

    // Load user avatar
    try {
      const avatarUrl = await loadUserAvatar(player);
      avatarImg.src = avatarUrl || "/media/avatar/avatar.png";
    } catch {
      avatarImg.src = "/media/avatar/avatar.png";
    }

    avatarBorder.appendChild(avatarImg);
    avatarWrapper.appendChild(avatarBorder);

    // Player info
    const info = document.createElement("div");
    info.className = "flex-1 min-w-0 cursor-pointer";
    info.onclick = () => {
      window.location.href = `/profile?id=${player.id}`;
    };

    const name = document.createElement("p");
    name.className = "text-white text-sm font-medium truncate";
    name.textContent = player.username;

    const stats = document.createElement("p");
    stats.className = "text-secondary-text text-xs";
    const trophies = player.tournament_wins || 0;
    const wins = player.matches_won || 0;
    stats.textContent = `🏆 ${trophies} | ✓ ${wins}`;

    info.appendChild(name);
    info.appendChild(stats);

    // Message button
    const button = document.createElement("button");
    button.className =
      "bg-primary hover:bg-primary/80 text-white text-xs font-medium px-3 py-1.5 rounded-md transition-colors shrink-0";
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

    playerItem.appendChild(rankEl);
    playerItem.appendChild(avatarWrapper);
    playerItem.appendChild(info);
    playerItem.appendChild(button);

    return playerItem;
  }

  // Load players on mount
  loadTopPlayers();

  return widget;
}
