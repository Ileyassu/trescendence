import { Header } from "@/components/afterLogin/Header";
import { Sidebar } from "@/components/afterLogin/Sidebar";
import { logger } from "@/utils/logger";
import {
  createElement,
  Play,
  Pause,
  RotateCcw,
  Trophy,
  Target,
  Clock,
} from "lucide";

export function PongGame() {
  // Auth check will happen async in setupGame
  const container = (
    <div class="flex min-h-screen relative bg-black">
      {/* Animated Grid Background */}
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 0;"
      >
        <div
          class="absolute inset-0 animate-grid"
          style="background-image: linear-gradient(to right, rgba(139, 92, 246, 0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(139, 92, 246, 0.5) 1px, transparent 1px); background-size: 80px 80px; opacity: 0.4; height: 200%;"
        ></div>
      </div>

      {/* Multi-colored Background Effects */}
      <div
        class="fixed inset-0 overflow-hidden pointer-events-none"
        style="z-index: 1;"
      >
        <div class="absolute top-0 left-1/4 w-96 h-96 bg-primary/6 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/4 right-1/3 w-80 h-80 bg-cyan-500/5 rounded-full blur-[140px]"></div>
        <div class="absolute top-1/3 right-1/4 w-72 h-72 bg-pink-500/5 rounded-full blur-[140px]"></div>
        <div class="absolute bottom-1/2 left-1/3 w-64 h-64 bg-purple-500/4 rounded-full blur-[120px]"></div>
      </div>

      {/* Sidebar */}
      <div style="position: relative; z-index: 10;">
        <Sidebar />
      </div>

      {/* Main content */}
      <div
        class="flex-1 flex flex-col"
        style="position: relative; z-index: 10;"
      >
        <Header />

        <main class="flex-1 p-8">
          <div class="max-w-7xl mx-auto">
            {/* Page Title */}
            <div class="mb-6">
              <h1 class="text-white text-4xl font-bold mb-2">Pong Game</h1>
              <p class="text-secondary-text text-lg">
                Classic arcade game - Challenge your opponent!
              </p>
            </div>

            {/* Game Stats Row */}
            <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              {/* Player 1 Stats */}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                <div class="flex items-center gap-3 mb-3">
                  <div class="w-12 h-12 rounded-full bg-cyan-500/20 flex items-center justify-center">
                    <span class="text-cyan-400 text-xl font-bold">P1</span>
                  </div>
                  <div>
                    <h3 class="text-white font-bold text-lg">Player 1</h3>
                    <p class="text-secondary-text text-sm">Left Paddle</p>
                  </div>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-secondary-text text-sm">Score</span>
                  <span
                    id="player1-score"
                    class="text-cyan-400 text-3xl font-bold"
                  >
                    0
                  </span>
                </div>
              </div>

              {/* Match Info */}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                <div class="text-center">
                  <div
                    class="flex items-center justify-center gap-2 mb-2"
                    id="match-status"
                  ></div>
                  <p class="text-secondary-text text-sm mb-4">
                    Match Status:{" "}
                    <span id="status-text" class="text-white">
                      Waiting to Start
                    </span>
                  </p>
                  <div class="flex items-center justify-center gap-2">
                    <span class="text-secondary-text text-sm">Time:</span>
                    <span id="game-timer" class="text-white text-xl font-bold">
                      00:00
                    </span>
                  </div>
                </div>
              </div>

              {/* Player 2 Stats */}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                <div class="flex items-center gap-3 mb-3">
                  <div class="w-12 h-12 rounded-full bg-pink-500/20 flex items-center justify-center">
                    <span class="text-pink-400 text-xl font-bold">P2</span>
                  </div>
                  <div>
                    <h3 class="text-white font-bold text-lg">Player 2</h3>
                    <p class="text-secondary-text text-sm">Right Paddle</p>
                  </div>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-secondary-text text-sm">Score</span>
                  <span
                    id="player2-score"
                    class="text-pink-400 text-3xl font-bold"
                  >
                    0
                  </span>
                </div>
              </div>
            </div>

            {/* Game Canvas Area */}
            <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-8">
              <div class="flex flex-col items-center justify-center">
                {/* Canvas Placeholder */}
                <div
                  id="game-canvas-container"
                  class="w-full max-w-4xl aspect-video bg-black/60 rounded-lg border-2 border-primary/30 flex items-center justify-center mb-6 relative overflow-hidden"
                >
                  {/* Placeholder Content */}
                  <div class="text-center z-10">
                    <div class="mb-4" id="placeholder-icon"></div>
                    <h3 class="text-white text-2xl font-bold mb-2">
                      Game Canvas
                    </h3>
                    <p class="text-secondary-text text-sm">
                      The Pong game will be rendered here once development is
                      complete
                    </p>
                  </div>

                  {/* Decorative Center Line */}
                  <div class="absolute top-0 bottom-0 left-1/2 w-1 border-l-2 border-dashed border-primary/20"></div>
                </div>

                {/* Game Controls */}
                <div class="flex gap-4">
                  <button
                    id="start-btn"
                    class="px-6 py-3 bg-primary hover:bg-primary/90 text-black font-bold rounded-lg transition-all duration-300 hover:scale-105 shadow-lg hover:shadow-primary/40 flex items-center gap-2"
                  >
                    <span id="start-icon"></span>
                    <span>Start Game</span>
                  </button>

                  <button
                    id="pause-btn"
                    class="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-medium rounded-lg transition-all duration-300 flex items-center gap-2"
                    disabled
                  >
                    <span id="pause-icon"></span>
                    <span>Pause</span>
                  </button>

                  <button
                    id="reset-btn"
                    class="px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-medium rounded-lg transition-all duration-300 flex items-center gap-2"
                  >
                    <span id="reset-icon"></span>
                    <span>Reset</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Game Instructions */}
            <div class="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Controls */}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                <h3 class="text-white font-bold text-lg mb-4 flex items-center gap-2">
                  <span id="target-icon"></span>
                  <span>Controls</span>
                </h3>
                <div class="space-y-3">
                  <div class="flex items-center justify-between">
                    <span class="text-secondary-text text-sm">
                      Player 1 (Left)
                    </span>
                    <span class="text-white text-sm font-medium">
                      W / S or Arrow Up / Down
                    </span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-secondary-text text-sm">
                      Player 2 (Right)
                    </span>
                    <span class="text-white text-sm font-medium">
                      Arrow Up / Down
                    </span>
                  </div>
                  <div class="flex items-center justify-between">
                    <span class="text-secondary-text text-sm">Pause</span>
                    <span class="text-white text-sm font-medium">
                      Space or P
                    </span>
                  </div>
                </div>
              </div>

              {/* Game Rules */}
              <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-5">
                <h3 class="text-white font-bold text-lg mb-4 flex items-center gap-2">
                  <span id="trophy-icon"></span>
                  <span>Game Rules</span>
                </h3>
                <ul class="space-y-2 text-secondary-text text-sm">
                  <li class="flex items-start gap-2">
                    <span class="text-primary">•</span>
                    <span>First player to reach 11 points wins the match</span>
                  </li>
                  <li class="flex items-start gap-2">
                    <span class="text-primary">•</span>
                    <span>Use your paddle to deflect the ball</span>
                  </li>
                  <li class="flex items-start gap-2">
                    <span class="text-primary">•</span>
                    <span>If the ball passes your paddle, opponent scores</span>
                  </li>
                  <li class="flex items-start gap-2">
                    <span class="text-primary">•</span>
                    <span>Ball speed increases as the rally continues</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  ) as HTMLElement;

  // Add icons
  const placeholderIcon = container.querySelector("#placeholder-icon");
  if (placeholderIcon) {
    placeholderIcon.appendChild(
      createElement(Target, {
        size: 64,
        strokeWidth: 1.5,
        color: "#8b5cf6",
      })
    );
  }

  const startIcon = container.querySelector("#start-icon");
  if (startIcon) {
    startIcon.appendChild(createElement(Play, { size: 20, strokeWidth: 2 }));
  }

  const pauseIcon = container.querySelector("#pause-icon");
  if (pauseIcon) {
    pauseIcon.appendChild(createElement(Pause, { size: 20, strokeWidth: 2 }));
  }

  const resetIcon = container.querySelector("#reset-icon");
  if (resetIcon) {
    resetIcon.appendChild(
      createElement(RotateCcw, { size: 20, strokeWidth: 2 })
    );
  }

  const targetIcon = container.querySelector("#target-icon");
  if (targetIcon) {
    targetIcon.appendChild(
      createElement(Target, { size: 20, strokeWidth: 2, color: "#8b5cf6" })
    );
  }

  const trophyIcon = container.querySelector("#trophy-icon");
  if (trophyIcon) {
    trophyIcon.appendChild(
      createElement(Trophy, { size: 20, strokeWidth: 2, color: "#8b5cf6" })
    );
  }

  const matchStatusIcon = container.querySelector("#match-status");
  if (matchStatusIcon) {
    matchStatusIcon.appendChild(
      createElement(Clock, { size: 20, strokeWidth: 2, color: "#8b5cf6" })
    );
  }

  // Game state
  let isGameRunning = false;
  let isPaused = false;
  let gameTime = 0;
  let timerInterval: number | null = null;

  // Check authentication
  (async () => {
    const { requireAuth } = await import("@/requiredAuth");
    await requireAuth();
  })();

  // Button elements
  const startBtn = container.querySelector("#start-btn") as HTMLButtonElement;
  const pauseBtn = container.querySelector("#pause-btn") as HTMLButtonElement;
  const resetBtn = container.querySelector("#reset-btn") as HTMLButtonElement;
  const statusText = container.querySelector("#status-text") as HTMLElement;
  const timerElement = container.querySelector("#game-timer") as HTMLElement;

  // Start button handler
  startBtn.addEventListener("click", () => {
    if (!isGameRunning) {
      isGameRunning = true;
      isPaused = false;
      statusText.textContent = "Game Running";
      pauseBtn.disabled = false;

      // Start timer
      timerInterval = window.setInterval(() => {
        if (!isPaused) {
          gameTime++;
          const minutes = Math.floor(gameTime / 60);
          const seconds = gameTime % 60;
          timerElement.textContent = `${String(minutes).padStart(
            2,
            "0"
          )}:${String(seconds).padStart(2, "0")}`;
        }
      }, 1000);

      // TODO: Start actual game when integrated
      logger.log("Game started - waiting for game developer to integrate");
    }
  });

  // Pause button handler
  pauseBtn.addEventListener("click", () => {
    if (isGameRunning) {
      isPaused = !isPaused;
      statusText.textContent = isPaused ? "Paused" : "Game Running";

      const pauseIconEl = pauseBtn.querySelector("#pause-icon");
      if (pauseIconEl) {
        pauseIconEl.innerHTML = "";
        pauseIconEl.appendChild(
          createElement(isPaused ? Play : Pause, { size: 20, strokeWidth: 2 })
        );
      }

      const pauseText = pauseBtn.querySelector("span:last-child");
      if (pauseText) {
        pauseText.textContent = isPaused ? "Resume" : "Pause";
      }

      // TODO: Pause actual game when integrated
      logger.log(isPaused ? "Game paused" : "Game resumed");
    }
  });

  // Reset button handler
  resetBtn.addEventListener("click", () => {
    isGameRunning = false;
    isPaused = false;
    gameTime = 0;

    statusText.textContent = "Waiting to Start";
    timerElement.textContent = "00:00";
    pauseBtn.disabled = true;

    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }

    // Reset scores
    const player1Score = container.querySelector("#player1-score");
    const player2Score = container.querySelector("#player2-score");
    if (player1Score) player1Score.textContent = "0";
    if (player2Score) player2Score.textContent = "0";

    // Reset pause button
    const pauseIconEl = pauseBtn.querySelector("#pause-icon");
    if (pauseIconEl) {
      pauseIconEl.innerHTML = "";
      pauseIconEl.appendChild(
        createElement(Pause, { size: 20, strokeWidth: 2 })
      );
    }

    const pauseText = pauseBtn.querySelector("span:last-child");
    if (pauseText) {
      pauseText.textContent = "Pause";
    }

    // TODO: Reset actual game when integrated
    logger.log("Game reset");
  });

  // Keyboard controls (placeholder)
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space" || e.key === "p" || e.key === "P") {
      e.preventDefault();
      if (isGameRunning) {
        pauseBtn.click();
      }
    }
    // TODO: Add actual game controls when integrated
  });

  return container;
}
