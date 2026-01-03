import {
  addGlobalNotificationListener,
  type Notification,
} from "./notificationService";
import { showTournamentMatchModal } from "@/components/TournamentMatchModal";
import { hideWaitingQueue } from "@/components/WaitingQueue";
import { logger } from "./logger";

let initialized = false;

/**
 * Initialize global tournament notification handlers
 * These handlers show popups immediately when tournament notifications arrive,
 * regardless of which page the user is on or whether the notification dropdown is open
 */
export function initTournamentNotificationHandler() {
  if (initialized) {
    logger.log("Tournament notification handler already initialized");
    return;
  }

  // Handle tournament match invitations - show full-screen popup
  addGlobalNotificationListener(
    "tournament_match",
    (notification: Notification) => {
      logger.log("🏆 Tournament match invitation received!", notification);

      if (notification.metadata?.matchId) {
        showTournamentMatchModal({
          matchId: notification.metadata.matchId,
          tournamentId: notification.metadata.tournamentId,
          tournamentName: notification.metadata.tournamentName || "Tournament",
          inviterName: notification.sender_username || "Opponent",
          inviterId: notification.sender_id || undefined,
          isPlayer1: notification.metadata.isPlayer1,
          round: notification.metadata.round || 1,
        });
      }
    }
  );

  // Handle tournament match accepted - navigate both players to game
  addGlobalNotificationListener(
    "tournament_match_accepted",
    (notification: Notification) => {
      logger.log("✅ Tournament match accepted!", notification);

      if (notification.metadata?.startGame) {
        // Hide the waiting queue if showing
        hideWaitingQueue();

        // Close the tournament bracket modal if open
        const bracketModal = document.getElementById(
          "tournament-bracket-modal"
        );
        if (bracketModal) {
          bracketModal.remove();
          logger.log("🗑️ Closed tournament bracket modal");
        }

        // Store match info and navigate to game
        sessionStorage.setItem(
          "tournamentMatch",
          JSON.stringify({
            matchId: notification.metadata.matchId,
            tournamentId: notification.metadata.tournamentId,
            isPlayer1: notification.metadata.isPlayer1,
          })
        );

        // Navigate to game immediately
        logger.log("🎮 Navigating to game...");
        (window as any).__router?.navigate("/game");
      }
    }
  );

  initialized = true;
  logger.log("✅ Tournament notification handler initialized");
}
