import { AlertTriangle, X } from "lucide";
import { createElement } from "lucide";

let currentModal: HTMLElement | null = null;

export function showConfirmExitModal(onConfirm: () => void): Promise<boolean> {
  return new Promise((resolve) => {
    // Remove any existing modal
    hideConfirmExitModal();

    const modal = (
      <div
        id="confirm-exit-modal"
        class="fixed inset-0 flex items-center justify-center animate-fade-in"
        style="z-index: 1000; background: rgba(0, 0, 0, 0.85); backdrop-filter: blur(12px);"
      >
        <div class="bg-gradient-to-br from-primary-dark/95 to-primary-dark/80 backdrop-blur-xl border border-primary/30 rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl animate-bounce-in">
          {/* Close button */}
          <button
            id="btn-close-confirm"
            class="absolute top-4 right-4 p-2 text-secondary-text hover:text-white transition-colors rounded-lg hover:bg-white/10"
          >
            <span id="icon-close"></span>
          </button>

          {/* Warning Icon */}
          <div class="text-center mb-6">
            <div
              class="w-20 h-20 mx-auto rounded-full flex items-center justify-center mb-4 bg-gradient-to-br from-yellow-500/30 to-amber-500/30 border-2 border-yellow-500/50"
            >
              <span id="icon-warning"></span>
            </div>
            <h2 class="text-3xl font-bold mb-2 text-white">
              Leave Game?
            </h2>
            <p class="text-secondary-text">
              Are you sure you want to return to the menu? Your current game progress will be lost.
            </p>
          </div>

          {/* Action Buttons */}
          <div class="flex gap-3">
            <button
              id="btn-cancel-exit"
              class="flex-1 py-4 bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl transition-all duration-300 border border-white/20"
            >
              Stay in Game
            </button>
            <button
              id="btn-confirm-exit"
              class="flex-1 py-4 bg-gradient-to-r from-primary to-primary/90 hover:from-primary/90 hover:to-primary text-black font-bold rounded-xl transition-all duration-300 shadow-lg shadow-primary/30"
            >
              Exit to Menu
            </button>
          </div>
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

    const iconWarning = modal.querySelector("#icon-warning");
    if (iconWarning) {
      iconWarning.appendChild(
        createElement(AlertTriangle, { size: 40, color: "#eab308" })
      );
    }

    // Add event listeners
    const cancelBtn = modal.querySelector("#btn-cancel-exit");
    const confirmBtn = modal.querySelector("#btn-confirm-exit");
    const closeBtn = modal.querySelector("#btn-close-confirm");

    const handleCancel = () => {
      hideConfirmExitModal();
      resolve(false);
    };

    const handleConfirm = () => {
      hideConfirmExitModal();
      onConfirm();
      resolve(true);
    };

    cancelBtn?.addEventListener("click", handleCancel);
    confirmBtn?.addEventListener("click", handleConfirm);
    closeBtn?.addEventListener("click", handleCancel);

    // Close on Escape key
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleCancel();
        document.removeEventListener("keydown", handleEscape);
      }
    };
    document.addEventListener("keydown", handleEscape);
  });
}

export function hideConfirmExitModal(): void {
  if (currentModal) {
    currentModal.remove();
    currentModal = null;
  }
}
