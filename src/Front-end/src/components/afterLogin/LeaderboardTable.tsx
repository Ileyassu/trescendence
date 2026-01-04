import { createElement, Zap } from "lucide";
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

interface PlayerData {
  rank: number;
  name: string;
  score: number;
  wins: number;
  losses: number;
  winRate: number;
  user: User;
}

export function LeaderboardTable() {
  const card = (
    <div class="bg-gray-900/40 backdrop-blur-xl border border-gray-700/50 rounded-2xl overflow-hidden shadow-2xl">
      <div class="p-6">
        <h2 class="text-white text-2xl font-bold mb-6">Full Rankings</h2>
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead>
              <tr class="border-b border-gray-700/50">
                <th class="text-left text-secondary-text text-sm font-semibold pb-4 px-4">
                  Rank
                </th>
                <th class="text-left text-secondary-text text-sm font-semibold pb-4 px-4">
                  Player
                </th>
                <th class="text-left text-secondary-text text-sm font-semibold pb-4 px-4">
                  Score
                </th>
                <th class="text-left text-secondary-text text-sm font-semibold pb-4 px-4">
                  Wins
                </th>
                <th class="text-left text-secondary-text text-sm font-semibold pb-4 px-4">
                  Losses
                </th>
                <th class="text-left text-secondary-text text-sm font-semibold pb-4 px-4">
                  Win Rate
                </th>
              </tr>
            </thead>
            <tbody id="leaderboard-body">
              <tr>
                <td colspan="6" class="py-8 text-center text-secondary-text">
                  Loading players...
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  ) as HTMLElement;

  const tbody = card.querySelector("#leaderboard-body");

  // Fetch users and populate leaderboard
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

      // Take top 15 players
      const topPlayers = sortedPlayers.slice(0, 15);

      // Clear loading message
      if (tbody) tbody.innerHTML = "";

      if (topPlayers.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 6;
        td.className = "py-8 text-center text-secondary-text";
        td.textContent = "No players with match history yet";
        tr.appendChild(td);
        tbody?.appendChild(tr);
        return;
      }

      // Create leaderboard data
      const leaderboardData: PlayerData[] = topPlayers.map((user, index) => ({
        rank: index + 1,
        name: user.username,
        score: user.scores_count,
        wins: user.matches_won,
        losses: user.matches_played - user.matches_won,
        winRate:
          user.matches_played > 0
            ? (user.matches_won / user.matches_played) * 100
            : 0,
        user: user,
      }));

      leaderboardData.forEach((player) => {
        const tr = document.createElement("tr");
        tr.className =
          "border-b border-gray-700/30 hover:bg-gray-800/30 transition-colors";

        // Rank
        const rankCell = document.createElement("td");
        rankCell.className = "py-4 px-4";
        const rankBadge = document.createElement("span");
        rankBadge.className =
          "inline-flex items-center justify-center w-8 h-8 rounded-full bg-gray-700/50 text-white text-sm font-semibold";
        rankBadge.textContent = `${player.rank}`;
        rankCell.appendChild(rankBadge);

        // Player
        const playerCell = document.createElement("td");
        playerCell.className = "py-4 px-4";
        const playerDiv = document.createElement("div");
        playerDiv.className = "flex items-center gap-3";

        const avatar = document.createElement("div");
        avatar.className =
          "w-10 h-10 rounded-full bg-linear-to-br from-primary to-primary/30 flex items-center justify-center text-sm font-bold text-white";
        avatar.textContent = player.name.charAt(0).toUpperCase();

        // Load user avatar asynchronously
        loadUserAvatar(player.user).then((avatarUrl) => {
          if (avatarUrl) {
            const img = document.createElement("img");
            img.src = avatarUrl;
            img.alt = player.name;
            img.className = "w-full h-full object-cover";
            img.onerror = () => {
              // Keep fallback character if image fails
              avatar.innerHTML = "";
              avatar.className =
                "w-10 h-10 rounded-full bg-linear-to-br from-primary to-primary/30 flex items-center justify-center text-sm font-bold text-white";
              avatar.textContent = player.name.charAt(0).toUpperCase();
            };
            avatar.innerHTML = "";
            avatar.className =
              "w-10 h-10 rounded-full flex items-center justify-center overflow-hidden";
            avatar.appendChild(img);
          }
        }).catch((error) => {
          // Keep fallback character on error
          logger.warn("Failed to load avatar for", player.name, error);
        });

        const nameSpan = document.createElement("span");
        nameSpan.className = "text-white font-medium truncate";
        nameSpan.textContent = player.name;

        playerDiv.appendChild(avatar);
        playerDiv.appendChild(nameSpan);
        playerCell.appendChild(playerDiv);

        // Score
        const scoreCell = document.createElement("td");
        scoreCell.className = "py-4 px-4 text-primary font-semibold";
        scoreCell.textContent = player.score.toLocaleString();

        // Wins
        const winsCell = document.createElement("td");
        winsCell.className = "py-4 px-4 text-green-400 font-medium";
        winsCell.textContent = player.wins.toString();

        // Losses
        const lossesCell = document.createElement("td");
        lossesCell.className = "py-4 px-4 text-red-400 font-medium";
        lossesCell.textContent = player.losses.toString();

        // Win Rate
        const winRateCell = document.createElement("td");
        winRateCell.className = "py-4 px-4 text-white font-medium";
        winRateCell.textContent = `${player.winRate.toFixed(1)}%`;

        tr.appendChild(rankCell);
        tr.appendChild(playerCell);
        tr.appendChild(scoreCell);
        tr.appendChild(winsCell);
        tr.appendChild(lossesCell);
        tr.appendChild(winRateCell);

        tbody?.appendChild(tr);
      });
    })
    .catch((error) => {
      logger.error("Failed to load leaderboard:", error);
      if (tbody) {
        tbody.innerHTML = "";
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 6;
        td.className = "py-8 text-center text-red-400";
        td.textContent = "Failed to load leaderboard data";
        tr.appendChild(td);
        tbody.appendChild(tr);
      }
    });

  return card;
}
