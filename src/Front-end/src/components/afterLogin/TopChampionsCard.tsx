import { createElement, Trophy } from "lucide";
import { getAllUsers, loadUserAvatar } from "@/utils/api";
import { logger } from "@/utils/logger";

interface User {
  id: number;
  username: string;
  email: string;
  matches_played: number;
  matches_won: number;
  scores_count: number;
  image_url?: string;
}

interface Player {
  rank: number;
  name: string;
  score: string;
  avatar: string;
  wins: number;
  losses: number;
  user: User;
}

export function TopChampionsCard() {
  const card = (
    <div class="bg-gray-900/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl p-6 shadow-2xl">
      <h2 class="text-white text-2xl font-bold mb-6 flex items-center gap-2">
        <span>Top Champions</span>
      </h2>
      <div class="space-y-4" id="top-champions-container">
        <div class="text-center text-secondary-text py-4">
          Loading top players...
        </div>
      </div>
    </div>
  ) as HTMLElement;

  const container = card.querySelector("#top-champions-container");

  // Fetch users and populate top champions
  getAllUsers()
    .then((users: User[]) => {
      // Filter users with at least 1 match played
      const playersWithMatches = users.filter(
        (user) => user.matches_played > 0
      );

      // Sort by matches_won (descending)
      const sortedPlayers = playersWithMatches.sort(
        (a, b) => b.matches_won - a.matches_won
      );

      // Take top 3 players
      const top3 = sortedPlayers.slice(0, 3);

      // Clear loading message
      if (container) container.innerHTML = "";

      if (top3.length === 0) {
        if (container) {
          container.innerHTML =
            '<div class="text-center text-secondary-text py-4">No players yet</div>';
        }
        return;
      }

      // Create player data
      const topPlayers: Player[] = top3.map((user, index) => ({
        rank: index + 1,
        name: user.username,
        score: user.scores_count.toLocaleString(),
        avatar: user.username.charAt(0).toUpperCase(),
        wins: user.matches_won,
        losses: user.matches_played - user.matches_won,
        user: user,
      }));

      topPlayers.forEach((player) => {
        const playerCard = document.createElement("div");
        playerCard.className =
          "flex items-center gap-4 p-4 rounded-xl bg-gray-800/40 border border-gray-700/30 hover:bg-gray-800/60 hover:border-primary/30 transition-all";

        // Rank with medal
        const rankWrapper = document.createElement("div");
        rankWrapper.className = "flex flex-col items-center gap-1";

        const trophyColor =
          player.rank === 1
            ? "#FFD700"
            : player.rank === 2
            ? "#C0C0C0"
            : "#CD7F32";
        const trophy = createElement(Trophy, {
          size: 28,
          strokeWidth: 2,
          color: trophyColor,
          fill: trophyColor,
        });
        rankWrapper.appendChild(trophy);

        const rankBadge = document.createElement("div");
        rankBadge.className = "text-xs font-bold";
        rankBadge.style.color = trophyColor;
        rankBadge.textContent = `#${player.rank}`;
        rankWrapper.appendChild(rankBadge);

        // Avatar with colored border
        const avatarBorder = document.createElement("div");
        avatarBorder.className = "w-14 h-14 rounded-full p-[2px] shadow-lg";
        avatarBorder.style.background = `linear-gradient(135deg, ${trophyColor}, ${trophyColor})`;

        const avatar = document.createElement("div");
        avatar.className =
          "w-full h-full rounded-full bg-linear-to-br from-primary to-primary/30 flex items-center justify-center text-xl font-bold text-white";
        avatar.textContent = player.avatar;

        avatarBorder.appendChild(avatar);

        // Load user avatar asynchronously
        loadUserAvatar(player.user).then((avatarUrl) => {
          if (avatarUrl) {
            const img = document.createElement("img");
            img.src = avatarUrl;
            img.alt = player.name;
            img.className = "w-full h-full object-cover rounded-full";
            img.onerror = () => {
              // Keep fallback character if image fails
              avatar.innerHTML = "";
              avatar.className =
                "w-full h-full rounded-full bg-linear-to-br from-primary to-primary/30 flex items-center justify-center text-xl font-bold text-white";
              avatar.textContent = player.avatar;
            };
            avatar.innerHTML = "";
            avatar.className = "w-full h-full rounded-full overflow-hidden";
            avatar.appendChild(img);
          }
        }).catch((error) => {
          // Keep fallback character on error
          logger.warn("Failed to load avatar for", player.name, error);
        });

        // Player info
        const infoWrapper = document.createElement("div");
        infoWrapper.className = "flex-1 min-w-0";

        const name = document.createElement("div");
        name.className = "text-white text-lg font-bold mb-1 truncate";
        name.textContent = player.name;

        const winRate = (player.wins / (player.wins + player.losses)) * 100;
        const stats = document.createElement("div");
        stats.className = "text-secondary-text text-sm";
        stats.textContent = `${player.wins}W - ${
          player.losses
        }L (${winRate.toFixed(1)}%)`;

        infoWrapper.appendChild(name);
        infoWrapper.appendChild(stats);

        // Score
        const scoreWrapper = document.createElement("div");
        scoreWrapper.className = "text-right flex-shrink-0";

        const scoreLabel = document.createElement("div");
        scoreLabel.className = "text-secondary-text text-xs mb-1";
        scoreLabel.textContent = "Score";

        const score = document.createElement("div");
        score.className = "text-primary text-xl font-bold";
        score.textContent = player.score;

        scoreWrapper.appendChild(scoreLabel);
        scoreWrapper.appendChild(score);

        playerCard.appendChild(rankWrapper);
        playerCard.appendChild(avatarBorder);
        playerCard.appendChild(infoWrapper);
        playerCard.appendChild(scoreWrapper);

        container?.appendChild(playerCard);
      });
    })
    .catch((error) => {
      logger.error("Failed to load top champions:", error);
      if (container) {
        container.innerHTML =
          '<div class="text-center text-red-400 py-4">Failed to load top players</div>';
      }
    });

  return card;
}
