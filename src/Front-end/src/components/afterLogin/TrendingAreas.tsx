import { createElement, Gamepad2, Users, Bot } from "lucide";

export function TrendingAreas() {

  const section = (
    <div class="mb-8">
      {}
      <div id="mode-menu">
        {}
        <div class="mb-6">
          <h2 class="text-white text-2xl font-bold mb-2">Trending Areas</h2>
          <p class="text-secondary-text text-sm">Choose your game mode</p>
        </div>

        {}
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          {}
          <button
            id="btn-local-dashboard"
            class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-8 hover:border-primary/50 transition-all duration-300 hover:scale-105 cursor-pointer"
          >
            <div class="flex flex-col items-center gap-4">
              <div
                id="icon-local"
                class="w-16 h-16 rounded-full bg-cyan-500/20 flex items-center justify-center"
              ></div>
              <h3 class="text-white text-xl font-bold">Local Pong</h3>
              <p class="text-secondary-text text-sm text-center">
                Two players on same computer
              </p>
              <span class="text-cyan-400 text-xs">WASD + Arrow Keys</span>
            </div>
          </button>

          {}
          <button
            id="btn-ai-dashboard"
            class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-8 hover:border-primary/50 transition-all duration-300 hover:scale-105 cursor-pointer"
          >
            <div class="flex flex-col items-center gap-4">
              <div
                id="icon-ai"
                class="w-16 h-16 rounded-full bg-pink-500/20 flex items-center justify-center"
              ></div>
              <h3 class="text-white text-xl font-bold">Pong vs AI</h3>
              <p class="text-secondary-text text-sm text-center">
                Play against computer opponent
              </p>
              <span class="text-pink-400 text-xs">Single Player</span>
            </div>
          </button>

          {}
          <button
            id="btn-remote-dashboard"
            class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-8 hover:border-primary/50 transition-all duration-300 hover:scale-105 cursor-pointer"
          >
            <div class="flex flex-col items-center gap-4">
              <div
                id="icon-remote"
                class="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center"
              ></div>
              <h3 class="text-white text-xl font-bold">Online Pong</h3>
              <p class="text-secondary-text text-sm text-center">
                Play against online opponent
              </p>
              <span class="text-purple-400 text-xs">Matchmaking</span>
            </div>
          </button>
        </div>

        {}
        <div class="mt-8 bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
          <h3 class="text-white text-lg font-bold mb-3">How to Play</h3>
          <ul class="text-secondary-text text-sm space-y-2">
            <li>
              • <span class="text-primary">Local:</span> Player 1 uses WASD,
              Player 2 uses Arrow Keys
            </li>
            <li>
              • <span class="text-primary">AI:</span> Use WASD or Arrow Keys to
              play against computer
            </li>
            <li>
              • <span class="text-primary">Online:</span> Use mouse or keyboard
              to control your paddle
            </li>
            <li>• First to 7 points wins!</li>
          </ul>
        </div>
      </div>
    </div>
  ) as HTMLElement;


  const iconLocal = section.querySelector("#icon-local");
  if (iconLocal)
    iconLocal.appendChild(createElement(Users, { size: 32, color: "#06b6d4" }));

  const iconAI = section.querySelector("#icon-ai");
  if (iconAI)
    iconAI.appendChild(createElement(Bot, { size: 32, color: "#ec4899" }));

  const iconRemote = section.querySelector("#icon-remote");
  if (iconRemote)
    iconRemote.appendChild(
      createElement(Gamepad2, { size: 32, color: "#8b5cf6" })
    );

  // Add event listeners for navigation
  const btnLocalDashboard = section.querySelector("#btn-local-dashboard");
  if (btnLocalDashboard) {
    btnLocalDashboard.addEventListener("click", () => {
      window.location.href = "/game?mode=local";
    });
  }

  const btnAIDashboard = section.querySelector("#btn-ai-dashboard");
  if (btnAIDashboard) {
    btnAIDashboard.addEventListener("click", () => {
      window.location.href = "/game?mode=ai";
    });
  }

  const btnRemoteDashboard = section.querySelector("#btn-remote-dashboard");
  if (btnRemoteDashboard) {
    btnRemoteDashboard.addEventListener("click", () => {
      window.location.href = "/game?mode=remote";
    });
  }

  return section;
}
