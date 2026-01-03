import { logger } from "@/utils/logger";

interface WaitingQueueOptions {
  matchId: number;
  tournamentId: number;
  tournamentName: string;
  opponentName: string;
  isPlayer1: boolean;
  onCancel?: () => void;
}

let currentWaitingModal: HTMLElement | null = null;
let waitingInterval: number | null = null;

export function showWaitingQueue(options: WaitingQueueOptions) {
  // Remove any existing modal
  hideWaitingQueue();

  const modal = document.createElement("div");
  modal.id = "waiting-queue-modal";
  modal.className = "fixed inset-0 flex items-center justify-center z-[9999]";
  modal.style.background = "rgba(0, 0, 0, 0.95)";
  modal.style.backdropFilter = "blur(12px)";

  modal.innerHTML = `
    <div class="max-w-lg w-full mx-4 text-center">
      <!-- Animated rings -->
      <div class="relative w-40 h-40 mx-auto mb-8">
        <div class="absolute inset-0 rounded-full border-4 border-primary/20 animate-ping"></div>
        <div class="absolute inset-2 rounded-full border-4 border-primary/30 animate-ping" style="animation-delay: 0.2s;"></div>
        <div class="absolute inset-4 rounded-full border-4 border-primary/40 animate-ping" style="animation-delay: 0.4s;"></div>
        <div class="absolute inset-0 flex items-center justify-center">
          <div class="w-24 h-24 rounded-full bg-gradient-to-r from-primary/30 to-purple-600/30 flex items-center justify-center border-2 border-primary">
            <span class="text-5xl">⏳</span>
          </div>
        </div>
      </div>
      
      <!-- Title -->
      <h2 class="text-3xl font-bold text-white mb-2">Waiting for Opponent</h2>
      <p class="text-primary font-semibold text-lg mb-4">${options.tournamentName}</p>
      
      <!-- Opponent info -->
      <div class="bg-white/5 rounded-xl p-6 mb-6 border border-white/10">
        <p class="text-secondary-text text-sm mb-2">Invitation sent to</p>
        <p class="text-white font-bold text-2xl">${options.opponentName}</p>
        <div class="flex items-center justify-center gap-2 mt-4">
          <div class="w-2 h-2 bg-primary rounded-full animate-bounce"></div>
          <div class="w-2 h-2 bg-primary rounded-full animate-bounce" style="animation-delay: 0.1s;"></div>
          <div class="w-2 h-2 bg-primary rounded-full animate-bounce" style="animation-delay: 0.2s;"></div>
        </div>
      </div>
      
      <!-- Status -->
      <p id="waiting-status" class="text-secondary-text mb-6">
        Waiting for <span class="text-white font-semibold">${options.opponentName}</span> to accept...
      </p>
      
      <!-- Timer -->
      <p class="text-secondary-text text-sm mb-6">
        Time waiting: <span id="waiting-timer" class="text-primary font-bold">0:00</span>
      </p>
      
      <!-- Cancel button -->
      <button 
        id="cancel-waiting"
        class="px-8 py-3 bg-white/10 hover:bg-white/20 text-white font-semibold rounded-xl transition-all border border-white/20"
      >
        Cancel & Go Back
      </button>
      
      <!-- Tip -->
      <p class="text-secondary-text/60 text-xs mt-6">
        💡 The game will start automatically when your opponent accepts
      </p>
    </div>
  `;

  document.body.appendChild(modal);
  currentWaitingModal = modal;

  // Store match info for when opponent accepts
  sessionStorage.setItem(
    "tournamentMatch",
    JSON.stringify({
      matchId: options.matchId,
      tournamentId: options.tournamentId,
      isPlayer1: options.isPlayer1,
      waiting: true,
    })
  );

  // Timer
  let seconds = 0;
  const timerElement = modal.querySelector("#waiting-timer");
  waitingInterval = window.setInterval(() => {
    seconds++;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (timerElement) {
      timerElement.textContent = `${mins}:${secs.toString().padStart(2, "0")}`;
    }
  }, 1000);

  // Cancel button
  const cancelBtn = modal.querySelector("#cancel-waiting");
  cancelBtn?.addEventListener("click", () => {
    hideWaitingQueue();
    sessionStorage.removeItem("tournamentMatch");
    options.onCancel?.();
  });

  logger.log("Showing waiting queue for match:", options.matchId);
}

export function hideWaitingQueue() {
  if (waitingInterval) {
    clearInterval(waitingInterval);
    waitingInterval = null;
  }
  if (currentWaitingModal) {
    currentWaitingModal.remove();
    currentWaitingModal = null;
  }
  // Also try by ID
  const existing = document.getElementById("waiting-queue-modal");
  if (existing) existing.remove();
}

export function updateWaitingStatus(message: string) {
  const statusElement = document.querySelector("#waiting-status");
  if (statusElement) {
    statusElement.innerHTML = message;
  }
}

export function isWaitingForMatch(): boolean {
  return currentWaitingModal !== null;
}
