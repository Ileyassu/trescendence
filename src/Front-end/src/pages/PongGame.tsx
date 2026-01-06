import { Header } from "@/components/afterLogin/Header";
import { Sidebar } from "@/components/afterLogin/Sidebar";
import { logger } from "@/utils/logger";
import { createElement, Gamepad2, Users, Bot, ArrowLeft, Trophy } from "lucide";
import { getCachedUser } from "@/utils/api";
import { GameScene } from "@/pong/shared/GameScene";
import { LocalGame } from "@/pong/modes/LocalGame";
import { AIGame } from "@/pong/modes/AIGame";
import { RemoteClient } from "@/pong/RemoteClient";
import { GameMode } from "@/pong/shared/types";
import { updateMatchResult } from "@/utils/tournamentApi";
import { showGameResultModal } from "@/components/GameResultModal";
import { showConfirmExitModal } from "@/components/ConfirmExitModal";

export function PongGame() {
  let currentMode: GameMode = "menu";
  let gameScene: GameScene | null = null;
  let currentGame: LocalGame | AIGame | RemoteClient | null = null;

  const container = (
    <div class="flex min-h-screen relative bg-black">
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

      <div style="position: relative; z-index: 10;">
        <Sidebar />
      </div>

      <div
        class="flex-1 flex flex-col"
        style="position: relative; z-index: 10;"
      >
        <Header />

        <main class="flex-1 p-8" id="game-main">
          {}
          <div id="mode-menu" class="max-w-4xl mx-auto">
            <h1 class="text-white text-4xl font-bold mb-2">Pong Game</h1>
            <p class="text-secondary-text text-lg mb-8">
              Choose your game mode
            </p>

            {}
            <div
              id="tournament-match-banner"
              class="hidden mb-6 bg-gradient-to-r from-primary/30 to-purple-600/30 backdrop-blur-xl border border-primary/50 rounded-xl p-6"
            >
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-4">
                  <div
                    id="icon-tournament"
                    class="w-12 h-12 rounded-full bg-primary/30 flex items-center justify-center"
                  ></div>
                  <div>
                    <h3 class="text-white font-bold text-lg">
                      Tournament Match Ready!
                    </h3>
                    <p class="text-secondary-text text-sm">
                      You have a pending match vs{" "}
                      <span
                        id="tournament-opponent-name"
                        class="text-primary font-semibold"
                      ></span>
                    </p>
                  </div>
                </div>
                <div class="flex gap-3">
                  <button
                    id="btn-start-tournament"
                    class="px-6 py-3 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white font-bold rounded-xl transition-all shadow-lg shadow-primary/30 flex items-center gap-2"
                  >
                    🎮 Play Match
                  </button>
                  <button
                    id="btn-cancel-tournament"
                    class="px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all"
                  >
                    Later
                  </button>
                </div>
              </div>
            </div>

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
                  <h3 class="text-white text-xl font-bold">
                    Local Multiplayer
                  </h3>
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
                  <h3 class="text-white text-xl font-bold">vs AI</h3>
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
                  <h3 class="text-white text-xl font-bold">
                    Online Multiplayer
                  </h3>
                  <p class="text-secondary-text text-sm text-center">
                    Play against online opponent
                  </p>
                  <span class="text-purple-400 text-xs">Matchmaking</span>
                </div>
              </button>
            </div>

            <div class="mt-8 bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-6">
              <h3 class="text-white text-lg font-bold mb-3">How to Play</h3>
              <ul class="text-secondary-text text-sm space-y-2">
                <li>
                  • <span class="text-primary">Local:</span> Player 1 uses WASD,
                  Player 2 uses Arrow Keys
                </li>
                <li>
                  • <span class="text-primary">AI:</span> Use WASD or Arrow Keys
                  to play against computer
                </li>
                <li>
                  • <span class="text-primary">Online:</span> Use mouse or
                  keyboard to control your paddle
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
          <div id="game-container" class="hidden max-w-7xl mx-auto">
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
        </main>
      </div>
    </div>
  ) as HTMLElement;

  const iconLocal = container.querySelector("#icon-local");
  if (iconLocal)
    iconLocal.appendChild(createElement(Users, { size: 32, color: "#06b6d4" }));

  const iconAI = container.querySelector("#icon-ai");
  if (iconAI)
    iconAI.appendChild(createElement(Bot, { size: 32, color: "#ec4899" }));

  const iconRemote = container.querySelector("#icon-remote");
  if (iconRemote)
    iconRemote.appendChild(
      createElement(Gamepad2, { size: 32, color: "#8b5cf6" })
    );

  const iconTournament = container.querySelector("#icon-tournament");
  if (iconTournament)
    iconTournament.appendChild(
      createElement(Trophy, { size: 24, color: "#8b5cf6" })
    );

  const iconBack = container.querySelector("#icon-back");
  if (iconBack) iconBack.appendChild(createElement(ArrowLeft, { size: 20 }));

  const modeMenu = container.querySelector("#mode-menu") as HTMLElement;
  const gameContainer = container.querySelector(
    "#game-container"
  ) as HTMLElement;
  const gameTitle = container.querySelector("#game-title") as HTMLElement;
  const gameStatus = container.querySelector("#game-status") as HTMLElement;
  const canvas = container.querySelector("#renderCanvas") as HTMLCanvasElement;
  const tournamentBanner = container.querySelector(
    "#tournament-match-banner"
  ) as HTMLElement;
  const tournamentOpponentName = container.querySelector(
    "#tournament-opponent-name"
  ) as HTMLElement;
  const playerNamesModal = container.querySelector(
    "#player-names-modal"
  ) as HTMLElement;
  const player1Input = container.querySelector(
    "#player1-input"
  ) as HTMLInputElement;
  const player2Input = container.querySelector(
    "#player2-input"
  ) as HTMLInputElement;

  const btnLocal = container.querySelector("#btn-local") as HTMLButtonElement;
  const btnAI = container.querySelector("#btn-ai") as HTMLButtonElement;
  const btnRemote = container.querySelector("#btn-remote") as HTMLButtonElement;
  const btnBack = container.querySelector("#btn-back") as HTMLButtonElement;
  const btnStartLocal = container.querySelector(
    "#btn-start-local"
  ) as HTMLButtonElement;
  const btnCancelNames = container.querySelector(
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

      const user = getCachedUser();

      const { createPongMatch, updatePongMatchScore } = await import(
        "@/utils/api"
      );
      let matchId: number | null = null;

      if (user) {
        try {
          const match = await createPongMatch(user.id, user.id);
          matchId = match.id;
          logger.log(`Created local match with ID: ${matchId}`);
        } catch (error) {
          logger.error("Failed to create match:", error);
        }
      }

      currentGame = new LocalGame(
        gameScene.scene,
        player1,
        player2,
        async (leftScore, rightScore) => {
          gameStatus.textContent = `Game Over! ${player1}: ${leftScore} - ${player2}: ${rightScore}`;
          logger.log(`Local game ended: ${leftScore}-${rightScore}`);

          if (matchId) {
            try {
              await updatePongMatchScore(matchId, leftScore, rightScore);
              logger.log(`Match ${matchId} score updated successfully`);
              gameStatus.textContent += " | Stats updated!";
            } catch (error) {
              logger.error("Failed to update match score:", error);
              gameStatus.textContent += " | Failed to save stats";
            }
          }

          // Show result modal
          const userIsPlayer1 = true; // In local mode, we consider the logged-in user as player1
          const userWon = leftScore > rightScore;
          showGameResultModal({
            player1Name: player1,
            player2Name: player2,
            player1Score: leftScore,
            player2Score: rightScore,
            isWinner: userWon,
            gameMode: "Local Multiplayer",
          });
        }
      );
      (currentGame as LocalGame).start();
    } else if (mode === "ai") {
      gameTitle.textContent = "vs AI";
      gameStatus.textContent = "Use WASD or Arrow Keys to play";

      const user = getCachedUser();

      if (!user) {
        gameStatus.textContent = "Error: Not authenticated";
        return;
      }

      const { createPongMatch, updatePongMatchScore } = await import(
        "@/utils/api"
      );
      let matchId: number | null = null;

      try {
        const match = await createPongMatch(user.id, user.id);
        matchId = match.id;
        logger.log(`Created AI match with ID: ${matchId}`);
      } catch (error) {
        logger.error("Failed to create match:", error);
      }

      currentGame = new AIGame(
        gameScene.scene,
        user?.username || "Player",
        async (playerScore, aiScore) => {
          gameStatus.textContent = `Game Over! You: ${playerScore} - AI: ${aiScore}`;
          logger.log(`AI game ended: Player ${playerScore} - AI ${aiScore}`);

          if (matchId) {
            try {
              await updatePongMatchScore(matchId, playerScore, aiScore);
              logger.log(`Match ${matchId} score updated successfully`);
              gameStatus.textContent += " | Stats updated!";
            } catch (error) {
              logger.error("Failed to update match score:", error);
              gameStatus.textContent += " | Failed to save stats";
            }
          }

          // Show result modal
          showGameResultModal({
            player1Name: user?.username || "Player",
            player2Name: "AI",
            player1Score: playerScore,
            player2Score: aiScore,
            isWinner: playerScore > aiScore,
            gameMode: "vs AI",
          });
        }
      );
      (currentGame as AIGame).start();
    } else if (mode === "remote") {
      gameTitle.textContent = "Online Multiplayer";
      gameStatus.textContent = "Waiting for opponent...";

      const user = getCachedUser();

      currentGame = new RemoteClient(
        gameScene.scene,
        user?.username || "Player"
      );
      (currentGame as RemoteClient).connect((gameData) => {
        console.log("🎯 PongGame received gameData:", JSON.stringify(gameData));
        console.log("🎯 gameData.winner:", gameData.winner);
        console.log("🎯 gameData.winner type:", typeof gameData.winner);

        logger.log(
          `Remote game ended. Winner: ${gameData.winner}, Score: ${gameData.leftScore}-${gameData.rightScore}, My paddle: ${gameData.myPaddle}, Reason: ${gameData.reason}`
        );
        logger.log("Full gameData object:", JSON.stringify(gameData, null, 2));

        // Determine user's result based on their paddle assignment
        const myPaddle = gameData.myPaddle;

        if (!myPaddle) {
          logger.error("myPaddle is null - cannot determine winner!");
          return;
        }

        // Calculate scores from user's perspective
        const myScore =
          myPaddle === "left" ? gameData.leftScore : gameData.rightScore;
        const opponentScore =
          myPaddle === "left" ? gameData.rightScore : gameData.leftScore;

        // User won if their score is higher (7 points to win)
        const userWon = myScore > opponentScore;

        const winnerText = userWon ? "You Win!" : "You Lose!";
        const disconnectMsg =
          gameData.reason === "opponent_disconnected"
            ? userWon
              ? " (Opponent disconnected)"
              : " (You disconnected)"
            : "";
        gameStatus.textContent = `Game Over! ${winnerText} (${myScore} - ${opponentScore})${disconnectMsg}`;

        logger.log(
          `Showing game result modal: winner=${userWon}, scores=${myScore}-${opponentScore}`
        );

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
    } else if (mode === "tournament") {
      const tournamentData = sessionStorage.getItem("tournamentMatch");
      if (!tournamentData) {
        gameStatus.textContent = "Error: No tournament match data found";
        return;
      }

      const matchInfo = JSON.parse(tournamentData);
      const user = getCachedUser();

      gameTitle.textContent = `🏆 Tournament Match`;
      gameStatus.textContent = `Connecting to tournament match...`;

      currentGame = new RemoteClient(
        gameScene.scene,
        user?.username || "Player"
      );

      (currentGame as RemoteClient).connectTournament(
        matchInfo.matchId,
        matchInfo.isPlayer1,
        async (gameData) => {
          // Calculate scores from user's perspective
          const myPaddle = gameData.myPaddle;
          const myScore =
            myPaddle === "left" ? gameData.leftScore : gameData.rightScore;
          const opponentScore =
            myPaddle === "left" ? gameData.rightScore : gameData.leftScore;

          // User won if their score is higher
          const userWon = myScore > opponentScore;

          const disconnectMsg =
            gameData.reason === "opponent_disconnected"
              ? userWon
                ? " (Opponent disconnected)"
                : " (You disconnected)"
              : "";
          gameStatus.textContent = `🏆 Tournament Match Complete! ${
            userWon ? "You won!" : "You lost!"
          }${disconnectMsg}`;
          logger.log(
            `Tournament match ended. Winner: ${gameData.winner}, My paddle: ${myPaddle}, User won: ${userWon}, Score: ${myScore}-${opponentScore}, Reason: ${gameData.reason}`
          );

          if (userWon) {
            try {
              await updateMatchResult(
                matchInfo.matchId,
                gameData.leftScore,
                gameData.rightScore
              );
              gameStatus.textContent += " | Result recorded!";
              logger.log(
                `Tournament match ${matchInfo.matchId} result submitted`
              );
            } catch (error: any) {
              logger.error("Failed to submit tournament result:", error);
              gameStatus.textContent += ` | Failed to record result: ${error.message}`;
            }
          }

          sessionStorage.removeItem("tournamentMatch");

          // Show result modal
          showGameResultModal({
            player1Name: user?.username || "You",
            player2Name: matchInfo.opponentName || "Opponent",
            player1Score: myScore,
            player2Score: opponentScore,
            isWinner: userWon,
            gameMode: "🏆 Tournament Match",
            reason: gameData.reason,
          });
        },

        () => {
          gameStatus.textContent = "Connected! Waiting for opponent to join...";
        },

        () => {
          gameStatus.textContent = `🏆 Tournament Match Started! Use mouse or W/S keys to move your paddle`;
        }
      );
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

    if (currentMode === "tournament") {
      sessionStorage.removeItem("tournamentMatch");
    }

    gameContainer.classList.add("hidden");
    modeMenu.classList.remove("hidden");
    currentMode = "menu";
  }

  btnLocal.addEventListener("click", () => {
    window.history.pushState({}, '', '/game?mode=local');
    showPlayerNamesModal();
  });
  btnAI.addEventListener("click", () => {
    window.history.pushState({}, '', '/game?mode=ai');
    startGame("ai");
  });
  btnRemote.addEventListener("click", () => {
    window.history.pushState({}, '', '/game?mode=remote');
    startGame("remote");
  });
  btnBack.addEventListener("click", () => {
    showConfirmExitModal(() => {
      window.history.pushState({}, '', '/game');
      backToMenu();
    });
  });

  // Check for mode parameter in URL and auto-start game
  const urlParams = new URLSearchParams(window.location.search);
  const mode = urlParams.get("mode");
  if (mode === "local") {
    showPlayerNamesModal();
  } else if (mode === "ai") {
    startGame("ai");
  } else if (mode === "remote") {
    startGame("remote");
  }

  const btnStartTournament = container.querySelector(
    "#btn-start-tournament"
  ) as HTMLButtonElement;
  const btnCancelTournament = container.querySelector(
    "#btn-cancel-tournament"
  ) as HTMLButtonElement;

  if (btnStartTournament) {
    btnStartTournament.addEventListener("click", () => {
      tournamentBanner.classList.add("hidden");
      startGame("tournament");
    });
  }

  if (btnCancelTournament) {
    btnCancelTournament.addEventListener("click", () => {
      sessionStorage.removeItem("tournamentMatch");
      tournamentBanner.classList.add("hidden");
    });
  }

  const tournamentMatch = sessionStorage.getItem("tournamentMatch");
  if (tournamentMatch) {
    try {
      const matchData = JSON.parse(tournamentMatch);
      logger.log("Auto-starting tournament match:", matchData);

      setTimeout(() => {
        startGame("tournament");
      }, 300);
    } catch (error) {
      logger.error("Failed to parse tournament match data:", error);
      sessionStorage.removeItem("tournamentMatch");
    }
  }

  const pendingChallenge = sessionStorage.getItem("pendingGameChallenge");
  if (pendingChallenge) {
    try {
      const gameData = JSON.parse(pendingChallenge);
      sessionStorage.removeItem("pendingGameChallenge");

      logger.log("Pending challenge data:", gameData);

      if (
        gameData.challengeId &&
        gameData.challengerId &&
        gameData.challengedId
      ) {
        logger.log("Starting challenge game with:", {
          challengeId: gameData.challengeId,
          challengerId: gameData.challengerId,
          challengedId: gameData.challengedId,
        });

        setTimeout(() => {
          startChallengeGame(
            gameData.challengeId,
            gameData.challengerId,
            gameData.challengedId
          );
        }, 500);
      } else if (gameData.startImmediately && gameData.mode) {
        setTimeout(() => {
          startGame("remote");
        }, 500);
      }
    } catch (error) {
      logger.error("Failed to parse pending challenge:", error);
    }
  }

  async function startChallengeGame(
    challengeId: string,
    challengerId: number,
    challengedId: number
  ) {
    currentMode = "challenge";
    modeMenu.classList.add("hidden");
    gameContainer.classList.remove("hidden");

    gameScene = new GameScene(canvas);

    const user = getCachedUser();

    gameTitle.textContent = "Challenge Match";
    gameStatus.textContent = "Connecting to challenge match...";

    currentGame = new RemoteClient(gameScene.scene, user?.username || "Player");

    (currentGame as RemoteClient).connectChallenge(
      challengeId,
      challengerId,
      challengedId,
      async (gameData) => {
        // Calculate scores from user's perspective
        const myPaddle = gameData.myPaddle;
        const myScore =
          myPaddle === "left" ? gameData.leftScore : gameData.rightScore;
        const opponentScore =
          myPaddle === "left" ? gameData.rightScore : gameData.leftScore;

        // User won if their score is higher
        const userWon = myScore > opponentScore;

        const disconnectMsg =
          gameData.reason === "opponent_disconnected"
            ? userWon
              ? " (Opponent disconnected)"
              : " (You disconnected)"
            : "";
        const winnerText = userWon ? "You Win!" : "You Lose!";
        gameStatus.textContent = `Game Over! ${winnerText} (${myScore} - ${opponentScore})${disconnectMsg}`;
        logger.log(
          `Challenge game ended. Winner: ${gameData.winner}, My paddle: ${myPaddle}, User won: ${userWon}, Score: ${myScore}-${opponentScore}, Reason: ${gameData.reason}`
        );

        // Show result modal
        const user = getCachedUser();
        showGameResultModal({
          player1Name: user?.username || "You",
          player2Name: "Opponent",
          player1Score: myScore,
          player2Score: opponentScore,
          isWinner: userWon,
          gameMode: "Challenge Match",
          reason: gameData.reason,
        });
      },
      () => {
        gameStatus.textContent = "Waiting for opponent to join...";
      },
      () => {
        gameStatus.textContent = "Game started!";
      }
    );
  }

  btnStartLocal.addEventListener("click", () => {
    const p1 = player1Input.value.trim() || "Player 1";
    const p2 = player2Input.value.trim() || "Player 2";
    hidePlayerNamesModal();
    window.history.pushState({}, '', '/game?mode=local');
    startGame("local", p1, p2);
  });

  btnCancelNames.addEventListener("click", () => {
    hidePlayerNamesModal();
    window.history.pushState({}, '', '/game');
  });

  player2Input.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      btnStartLocal.click();
    }
  });

  (async () => {
    const { requireAuth } = await import("@/requiredAuth");
    await requireAuth();
  })();

  return container;
}
