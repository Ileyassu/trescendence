import { Trophy, X, Frown, ArrowRight } from "lucide";
import { createElement } from "lucide";

interface GameResultData {
  player1Name: string;
  player2Name: string;
  player1Score: number;
  player2Score: number;
  isWinner: boolean;
  gameMode: string;
  reason?: "opponent_disconnected" | "normal";
}

let currentModal: HTMLElement | null = null;

export function showGameResultModal(data: GameResultData): void {
  console.log("🎮 showGameResultModal called with data:", data);

  // Remove any existing modal
  hideGameResultModal();

  const modal = (
    <div
      id="game-result-modal"
      class="fixed inset-0 flex items-center justify-center animate-fade-in"
      style="z-index: 1000; background: rgba(0, 0, 0, 0.85); backdrop-filter: blur(12px);"
    >
      <div class="bg-gradient-to-br from-primary-dark/95 to-primary-dark/80 backdrop-blur-xl border border-primary/30 rounded-2xl p-8 max-w-lg w-full mx-4 shadow-2xl animate-bounce-in">
        {/* Close button */}
        <button
          id="btn-close-result"
          class="absolute top-4 right-4 p-2 text-secondary-text hover:text-white transition-colors rounded-lg hover:bg-white/10"
        >
          <span id="icon-close"></span>
        </button>

        {/* Result Header */}
        <div class="text-center mb-6">
          <div
            id="result-icon-container"
            class={`w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-4 ${
              data.isWinner
                ? "bg-gradient-to-br from-yellow-500/30 to-amber-500/30 border-2 border-yellow-500/50"
                : "bg-gradient-to-br from-gray-500/30 to-slate-500/30 border-2 border-gray-500/50"
            }`}
          >
            <span id="icon-result"></span>
          </div>
          <h2
            class={`text-3xl font-bold mb-2 ${
              data.isWinner
                ? "text-transparent bg-clip-text bg-gradient-to-r from-yellow-400 to-amber-500"
                : "text-gray-400"
            }`}
          >
            {data.gameMode === "Local Multiplayer"
              ? `${data.isWinner ? data.player1Name : data.player2Name} Wins!`
              : data.isWinner ? "Victory!" : "Defeat"}
          </h2>
          <p class="text-secondary-text">
            {data.gameMode === "Local Multiplayer"
              ? "Great game!"
              : data.reason === "opponent_disconnected"
              ? data.isWinner
                ? "Your opponent disconnected. You win!"
                : "You disconnected from the match."
              : data.isWinner
              ? "Congratulations on your win!"
              : "Better luck next time!"}
          </p>
        </div>

        {/* Score Display */}
        <div class="bg-black/30 rounded-xl p-6 mb-6">
          <div class="flex items-center justify-center gap-6">
            {/* Player 1 */}
            <div class="text-center flex-1">
              <p
                class={`text-sm font-medium mb-2 ${
                  data.player1Score > data.player2Score
                    ? "text-yellow-400"
                    : "text-secondary-text"
                }`}
              >
                {data.player1Name}
              </p>
              <p
                class={`text-5xl font-bold ${
                  data.player1Score > data.player2Score
                    ? "text-yellow-400"
                    : "text-white"
                }`}
              >
                {data.player1Score}
              </p>
            </div>

            {/* VS Separator */}
            <div class="text-secondary-text text-2xl font-bold">-</div>

            {/* Player 2 */}
            <div class="text-center flex-1">
              <p
                class={`text-sm font-medium mb-2 ${
                  data.player2Score > data.player1Score
                    ? "text-yellow-400"
                    : "text-secondary-text"
                }`}
              >
                {data.player2Name}
              </p>
              <p
                class={`text-5xl font-bold ${
                  data.player2Score > data.player1Score
                    ? "text-yellow-400"
                    : "text-white"
                }`}
              >
                {data.player2Score}
              </p>
            </div>
          </div>
        </div>

        {/* Game Mode Badge */}
        <div class="text-center mb-6">
          <span class="inline-block px-4 py-1 bg-primary/20 text-primary rounded-full text-sm">
            {data.gameMode}
          </span>
        </div>

        {/* Action Button */}
        <button
          id="btn-back-to-game"
          class="w-full py-4 bg-gradient-to-r from-primary to-purple-600 hover:from-primary/90 hover:to-purple-600/90 text-white font-bold rounded-xl transition-all duration-300 shadow-lg shadow-primary/30 flex items-center justify-center gap-2"
        >
          <span>Back to Game Menu</span>
          <span id="icon-arrow"></span>
        </button>
      </div>

      <style>
        {`
          @keyframes fade-in {
            0% { opacity: 0; }
            100% { opacity: 1; }
          }
          @keyframes bounce-in {
            0% { transform: scale(0.8) translateY(20px); opacity: 0; }
            50% { transform: scale(1.02); }
            100% { transform: scale(1) translateY(0); opacity: 1; }
          }
          .animate-fade-in {
            animation: fade-in 0.3s ease-out;
          }
          .animate-bounce-in {
            animation: bounce-in 0.4s ease-out;
          }
        `}
      </style>
    </div>
  ) as HTMLElement;

  document.body.appendChild(modal);
  currentModal = modal;

  // Add icons
  const iconClose = modal.querySelector("#icon-close");
  if (iconClose) {
    iconClose.appendChild(createElement(X, { size: 20 }));
  }

  const iconResult = modal.querySelector("#icon-result");
  if (iconResult) {
    // Always show trophy for local multiplayer, otherwise show trophy/frown based on win/loss
    if (data.gameMode === "Local Multiplayer" || data.isWinner) {
      iconResult.appendChild(
        createElement(Trophy, { size: 40, color: "#eab308" })
      );
    } else {
      iconResult.appendChild(
        createElement(Trophy, { size: 40, color: "#9ca3af" })
      );
    }
  }

  const iconArrow = modal.querySelector("#icon-arrow");
  if (iconArrow) {
    iconArrow.appendChild(createElement(ArrowRight, { size: 20 }));
  }

  // Play sound effect
  try {
    const audio = new Audio(
      data.isWinner ? "/media/assets/victory.mp3" : "/media/assets/defeat.mp3"
    );
    audio.volume = 0.4;
    audio.play().catch(() => {});
  } catch (e) {
    // Ignore audio errors
  }

  // Add event listeners
  const closeBtn = modal.querySelector("#btn-close-result");
  const backBtn = modal.querySelector("#btn-back-to-game");

  const handleClose = () => {
    hideGameResultModal();
    // Navigate to game page
    window.history.pushState({}, "", "/game");
    window.dispatchEvent(new PopStateEvent("popstate"));
  };

  closeBtn?.addEventListener("click", handleClose);
  backBtn?.addEventListener("click", handleClose);

  // Close on backdrop click
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      handleClose();
    }
  });

  // Close on Escape key
  const handleEscape = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      handleClose();
      document.removeEventListener("keydown", handleEscape);
    }
  };
  document.addEventListener("keydown", handleEscape);
}

export function hideGameResultModal(): void {
  if (currentModal) {
    currentModal.remove();
    currentModal = null;
  }
}
