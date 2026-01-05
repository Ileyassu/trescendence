import { logger } from "@/utils/logger";
import { acceptMatchInvite } from "@/utils/tournamentApi";

interface TournamentMatchInvite {
  matchId: number;
  tournamentId: number;
  tournamentName: string;
  inviterName: string;
  inviterId?: number;
  inviterImage?: string;
  isPlayer1?: boolean;
  notificationId?: number;
  round?: number;
}

let currentModal: HTMLElement | null = null;

export function showTournamentMatchModal(invite: TournamentMatchInvite) {

  hideTournamentMatchModal();

  const modal = document.createElement("div");
  modal.id = "tournament-match-modal";
  modal.className = "fixed inset-0 flex items-center justify-center z-[9999]";
  modal.style.background = "rgba(0, 0, 0, 0.9)";
  modal.style.backdropFilter = "blur(8px)";

  modal.innerHTML = `
    <div class="relative max-w-md w-full mx-4 animate-bounce-in">
      <!-- Glowing background -->
      <div class="absolute inset-0 bg-gradient-to-r from-primary/30 to-purple-600/30 rounded-2xl blur-xl"></div>

      <div class="relative bg-black/95 border-2 border-primary/50 rounded-2xl p-8 shadow-2xl">
        <!-- Trophy icon -->
        <div class="flex justify-center mb-6">
          <div class="w-20 h-20 rounded-full bg-gradient-to-r from-yellow-500/20 to-orange-500/20 flex items-center justify-center border-2 border-yellow-500/50 animate-pulse">
            <span class="text-4xl">🏆</span>
          </div>
        </div>

        <!-- Title -->
        <h2 class="text-2xl font-bold text-white text-center mb-2">Tournament Match!</h2>
        <p class="text-primary text-center font-semibold mb-1">${
          invite.tournamentName
        }</p>
        ${
          invite.round
            ? `<p class="text-secondary-text text-center text-sm mb-6">Round ${invite.round}</p>`
            : '<div class="mb-6"></div>'
        }

        <!-- Inviter info -->
        <div class="flex items-center justify-center gap-4 mb-6 p-4 bg-white/5 rounded-xl">
          ${
            invite.inviterImage
              ? `<img
                  src="${invite.inviterImage}"
                  alt="${invite.inviterName}"
                  class="w-14 h-14 rounded-full border-2 border-primary/50 object-cover"
                  onerror="this.outerHTML='<div class=\\"w-14 h-14 rounded-full border-2 border-primary/50 bg-primary/20 flex items-center justify-center text-primary font-bold text-xl\\">${invite.inviterName.charAt(0).toUpperCase()}</div>'"
                />`
              : `<div class="w-14 h-14 rounded-full border-2 border-primary/50 bg-primary/20 flex items-center justify-center text-primary font-bold text-xl">${invite.inviterName.charAt(0).toUpperCase()}</div>`
          }
          <div>
            <p class="text-secondary-text text-sm">Challenge from</p>
            <p class="text-white font-bold text-lg">${invite.inviterName}</p>
          </div>
        </div>

        <p class="text-secondary-text text-center text-sm mb-6">
          Your opponent is waiting! Accept to start the match.
        </p>

        <!-- Buttons -->
        <div class="flex gap-3">
          <button
            id="accept-tournament-match"
            class="flex-1 px-6 py-3 bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-green-500/30 flex items-center justify-center gap-2"
          >
            <span>🎮</span> Accept & Play
          </button>
          <button
            id="decline-tournament-match"
            class="flex-1 px-6 py-3 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-all border border-white/20"
          >
            Decline
          </button>
        </div>

        <!-- Timer -->
        <div class="mt-4 text-center">
          <p class="text-secondary-text text-xs">Auto-decline in <span id="countdown-timer" class="text-primary font-bold">30</span>s</p>
        </div>
      </div>
    </div>

    <style>
      @keyframes bounce-in {
        0% { transform: scale(0.5); opacity: 0; }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); opacity: 1; }
      }
      .animate-bounce-in {
        animation: bounce-in 0.4s ease-out;
      }
    </style>
  `;

  document.body.appendChild(modal);
  currentModal = modal;


  try {
    const audio = new Audio("/media/assets/notification.mp3");
    audio.volume = 0.5;
    audio.play().catch(() => {});
  } catch (e) {}


  let countdown = 30;
  const timerElement = modal.querySelector("#countdown-timer");
  const countdownInterval = setInterval(() => {
    countdown--;
    if (timerElement) timerElement.textContent = countdown.toString();
    if (countdown <= 0) {
      clearInterval(countdownInterval);
      hideTournamentMatchModal();
    }
  }, 1000);


  const acceptBtn = modal.querySelector("#accept-tournament-match");
  acceptBtn?.addEventListener("click", async () => {
    clearInterval(countdownInterval);


    if (acceptBtn) {
      acceptBtn.innerHTML = `<span class="animate-pulse">Joining game...</span>`;
      (acceptBtn as HTMLButtonElement).disabled = true;
    }

    try {
      await acceptMatchInvite(invite.matchId);


      sessionStorage.setItem(
        "tournamentMatch",
        JSON.stringify({
          matchId: invite.matchId,
          tournamentId: invite.tournamentId,
          isPlayer1: invite.isPlayer1,
        })
      );

      // Close this modal
      hideTournamentMatchModal();

      // Close tournament bracket modal if open
      const bracketModal = document.getElementById("tournament-bracket-modal");
      if (bracketModal) {
        bracketModal.remove();
        logger.log("🗑️ Closed tournament bracket modal");
      }

      // Close tournament details modal if open
      const detailsModal = document.getElementById("tournament-details-modal");
      if (detailsModal) {
        detailsModal.remove();
        logger.log("🗑️ Closed tournament details modal");
      }

      // Navigate to game
      logger.log("🎮 Navigating to game page...");
      (window as any).__router?.navigate("/game");
    } catch (error: any) {
      logger.error("Failed to accept match:", error);
      alert(error.message || "Failed to accept match");
      if (acceptBtn) {
        acceptBtn.innerHTML = `<span>🎮</span> Accept & Play`;
        (acceptBtn as HTMLButtonElement).disabled = false;
      }
    }
  });


  const declineBtn = modal.querySelector("#decline-tournament-match");
  declineBtn?.addEventListener("click", () => {
    clearInterval(countdownInterval);
    hideTournamentMatchModal();
  });
}

export function hideTournamentMatchModal() {
  if (currentModal) {
    currentModal.remove();
    currentModal = null;
  }

  const existing = document.getElementById("tournament-match-modal");
  if (existing) existing.remove();
}
