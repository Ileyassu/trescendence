import { createElement, Gamepad2, Users, Bot, ArrowLeft } from "lucide";
import { logger } from "@/utils/logger";
import { GameScene } from "@/pong/shared/GameScene";
import { LocalGame } from "@/pong/modes/LocalGame";
import { AIGame } from "@/pong/modes/AIGame";
import { RemoteClient } from "@/pong/RemoteClient";
import { GameMode } from "@/pong/shared/types";
import { showGameResultModal } from "@/components/GameResultModal";

export function TrendingAreas() {
  let currentMode: GameMode = "menu";
  let gameScene: GameScene | null = null;
  let currentGame: LocalGame | AIGame | RemoteClient | null = null;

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
            id="btn-local"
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
            id="btn-ai"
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
            id="btn-remote"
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

      {}
      <div
        id="player-names-modal"
        class="hidden fixed inset-0 flex items-center justify-center"
        style="z-index: 100; background: rgba(0, 0, 0, 0.8); backdrop-filter: blur(8px);"
      >
        <div class="bg-primary-dark/90 backdrop-blur-xl border border-primary/30 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
          <h2 class="text-white text-2xl font-bold mb-6 text-center">
            Enter Player Names
          </h2>

          <div class="space-y-4 mb-6">
            <div>
              <label class="text-cyan-400 text-sm font-medium mb-2 block">
                Player 1 (Left - WASD)
              </label>
              <input
                id="player1-input"
                type="text"
                placeholder="Enter name..."
                value="Player 1"
                class="w-full px-4 py-3 bg-black/40 border border-cyan-500/30 rounded-lg text-white placeholder-secondary-text focus:outline-none focus:border-cyan-500 transition-all duration-300"
              />
            </div>

            <div>
              <label class="text-pink-400 text-sm font-medium mb-2 block">
                Player 2 (Right - Arrows)
              </label>
              <input
                id="player2-input"
                type="text"
                placeholder="Enter name..."
                value="Player 2"
                class="w-full px-4 py-3 bg-black/40 border border-pink-500/30 rounded-lg text-white placeholder-secondary-text focus:outline-none focus:border-pink-500 transition-all duration-300"
              />
            </div>
          </div>

          <div class="flex gap-3">
            <button
              id="btn-cancel-names"
              class="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all duration-300 font-medium"
            >
              Cancel
            </button>
            <button
              id="btn-start-local"
              class="flex-1 px-6 py-3 bg-gradient-to-r from-cyan-500 to-primary hover:from-cyan-600 hover:to-primary-dark text-white rounded-lg transition-all duration-300 font-medium shadow-lg shadow-primary/30"
            >
              Start Game
            </button>
          </div>
        </div>
      </div>

      {}
      <div
        id="game-container"
        class="hidden fixed inset-0 bg-black"
        style="z-index: 1000;"
      >
        {}
        <div
          class="fixed inset-0 overflow-hidden pointer-events-none"
          style="z-index: 0;"
        >
          <div
            class="absolute inset-0 animate-grid"
            style="background-image: linear-gradient(to right, rgba(139, 92, 246, 0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(139, 92, 246, 0.5) 1px, transparent 1px); background-size: 80px 80px; opacity: 0.4; height: 200%;"
          ></div>
        </div>

        <div
          class="fixed inset-0 overflow-hidden pointer-events-none"
          style="z-index: 1;"
        >
          <div class="absolute top-0 left-1/4 w-96 h-96 bg-primary/6 rounded-full blur-[140px]"></div>
          <div class="absolute bottom-1/4 right-1/3 w-80 h-80 bg-cyan-500/5 rounded-full blur-[140px]"></div>
        </div>

        {}
        <div class="relative flex-1 p-8 overflow-auto" style="z-index: 10;">
          <div class="max-w-7xl mx-auto">
            <div class="mb-4 flex items-center gap-4">
              <button
                id="btn-back"
                class="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all duration-300 flex items-center gap-2"
              >
                <span id="icon-back"></span>
                <span>Back to Menu</span>
              </button>
              <h2 id="game-title" class="text-white text-2xl font-bold"></h2>
            </div>

            <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-4">
              <canvas
                id="renderCanvas"
                style="width: 100%; height: 600px; border-radius: 8px;"
              ></canvas>
            </div>

            <div class="mt-4 bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-4">
              <p id="game-status" class="text-white text-center"></p>
            </div>
          </div>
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

  const iconBack = section.querySelector("#icon-back");
  if (iconBack) iconBack.appendChild(createElement(ArrowLeft, { size: 20 }));

  
  const modeMenu = section.querySelector("#mode-menu") as HTMLElement;
  const gameContainer = section.querySelector("#game-container") as HTMLElement;
  const gameTitle = section.querySelector("#game-title") as HTMLElement;
  const gameStatus = section.querySelector("#game-status") as HTMLElement;
  const canvas = section.querySelector("#renderCanvas") as HTMLCanvasElement;
  const playerNamesModal = section.querySelector(
    "#player-names-modal"
  ) as HTMLElement;
  const player1Input = section.querySelector(
    "#player1-input"
  ) as HTMLInputElement;
  const player2Input = section.querySelector(
    "#player2-input"
  ) as HTMLInputElement;

  
  const btnLocal = section.querySelector("#btn-local") as HTMLButtonElement;
  const btnAI = section.querySelector("#btn-ai") as HTMLButtonElement;
  const btnRemote = section.querySelector("#btn-remote") as HTMLButtonElement;
  const btnBack = section.querySelector("#btn-back") as HTMLButtonElement;
  const btnStartLocal = section.querySelector(
    "#btn-start-local"
  ) as HTMLButtonElement;
  const btnCancelNames = section.querySelector(
    "#btn-cancel-names"
  ) as HTMLButtonElement;

  function showPlayerNamesModal() {
    playerNamesModal.classList.remove("hidden");
    player1Input.focus();
  }

  function hidePlayerNamesModal() {
    playerNamesModal.classList.add("hidden");
  }

  async function startGame(
    mode: GameMode,
    player1Name?: string,
    player2Name?: string
  ) {
    currentMode = mode;
    modeMenu.classList.add("hidden");
    gameContainer.classList.remove("hidden");

    
    gameScene = new GameScene(canvas);

    if (mode === "local") {
      gameTitle.textContent = "Local Multiplayer";
      gameStatus.textContent =
        "Player 1 (Left): WASD | Player 2 (Right): Arrow Keys";

      const player1 = player1Name || "Player 1";
      const player2 = player2Name || "Player 2";

      currentGame = new LocalGame(
        gameScene.scene,
        player1,
        player2,
        async (leftScore, rightScore) => {
          const winner = leftScore > rightScore ? player1 : player2;
          gameStatus.textContent = `Game Over! ${player1}: ${leftScore} - ${player2}: ${rightScore}`;
          logger.log(`Local game ended: ${leftScore}-${rightScore}`);
          
          // Show result modal
          showGameResultModal({
            player1Name: player1,
            player2Name: player2,
            player1Score: leftScore,
            player2Score: rightScore,
            isWinner: leftScore > rightScore,
            gameMode: "Local Multiplayer",
          });
        }
      );
      (currentGame as LocalGame).start();
    } else if (mode === "ai") {
      gameTitle.textContent = "vs AI";
      gameStatus.textContent = "Use WASD or Arrow Keys to play";

      const { requireAuth } = await import("@/requiredAuth");
      const user = await requireAuth();

      currentGame = new AIGame(
        gameScene.scene,
        user?.username || "Player",
        async (playerScore, aiScore) => {
          gameStatus.textContent = `Game Over! You: ${playerScore} - AI: ${aiScore}`;
          logger.log(`AI game ended: Player ${playerScore} - AI ${aiScore}`);
        }
      );
      (currentGame as AIGame).start();
    } else if (mode === "remote") {
      gameTitle.textContent = "Online Multiplayer";
      gameStatus.textContent = "Waiting for opponent...";

      const { requireAuth } = await import("@/requiredAuth");
      const user = await requireAuth();

      currentGame = new RemoteClient(
        gameScene.scene,
        user?.username || "Player"
      );
      (currentGame as RemoteClient).connect((gameData) => {
        const winnerText = gameData.winner === "left" ? "Left" : "Right";
        gameStatus.textContent = `Game Over! ${winnerText} Player Wins!`;
        logger.log(`Remote game ended. Winner: ${gameData.winner}, Score: ${gameData.leftScore}-${gameData.rightScore}`);
        
        // Determine if current user won
        const myPaddle = gameData.myPaddle;
        if (!myPaddle) {
          logger.error("myPaddle is null - cannot determine winner!");
          return;
        }
        
        const myScore = myPaddle === "left" ? gameData.leftScore : gameData.rightScore;
        const opponentScore = myPaddle === "left" ? gameData.rightScore : gameData.leftScore;
        const userWon = myScore > opponentScore;
        
        // Show result modal
        showGameResultModal({
          player1Name: "You",
          player2Name: "Opponent",
          player1Score: myScore,
          player2Score: opponentScore,
          isWinner: userWon,
          gameMode: "Online Multiplayer",
          reason: gameData.reason,
        });
      });

      gameStatus.textContent = "Connected! Waiting for opponent...";
    }
  }

  function backToMenu() {
    if (currentGame) {
      if ("stop" in currentGame) {
        (currentGame as LocalGame | AIGame).stop();
      } else {
        (currentGame as RemoteClient).disconnect();
      }
      currentGame = null;
    }

    if (gameScene) {
      gameScene.dispose();
      gameScene = null;
    }

    gameContainer.classList.add("hidden");
    modeMenu.classList.remove("hidden");
    currentMode = "menu";
  }

  btnLocal.addEventListener("click", () => showPlayerNamesModal());
  btnAI.addEventListener("click", () => startGame("ai"));
  btnRemote.addEventListener("click", () => startGame("remote"));
  btnBack.addEventListener("click", backToMenu);

  btnStartLocal.addEventListener("click", () => {
    const p1 = player1Input.value.trim() || "Player 1";
    const p2 = player2Input.value.trim() || "Player 2";
    hidePlayerNamesModal();
    startGame("local", p1, p2);
  });

  btnCancelNames.addEventListener("click", () => {
    hidePlayerNamesModal();
  });

  
  player2Input.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      btnStartLocal.click();
    }
  });

  return section;
}
