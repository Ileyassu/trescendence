import {
  addGlobalNotificationListener,
  type Notification,
} from "./notificationService";
import { showTournamentMatchModal } from "@/components/TournamentMatchModal";
import { hideWaitingQueue } from "@/components/WaitingQueue";
import { logger } from "./logger";

let initialized = false;

export function initTournamentNotificationHandler() {
  if (initialized) {
    logger.log("Tournament notification handler already initialized");
    return;
  }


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


  addGlobalNotificationListener(
    "tournament_match_accepted",
    (notification: Notification) => {
      logger.log("✅ Tournament match accepted!", notification);

      if (notification.metadata?.startGame) {

        hideWaitingQueue();


        const bracketModal = document.getElementById(
          "tournament-bracket-modal"
        );
        if (bracketModal) {
          bracketModal.remove();
          logger.log("🗑️ Closed tournament bracket modal");
        }


        const detailsModal = document.getElementById(
          "tournament-details-modal"
        );
        if (detailsModal) {
          detailsModal.remove();
          logger.log("🗑️ Closed tournament details modal");
        }


        sessionStorage.setItem(
          "tournamentMatch",
          JSON.stringify({
            matchId: notification.metadata.matchId,
            tournamentId: notification.metadata.tournamentId,
            isPlayer1: notification.metadata.isPlayer1,
          })
        );


        logger.log("🎮 Navigating to game...");
        (window as any).__router?.navigate("/game");
      }
    }
  );

  initialized = true;
  logger.log("✅ Tournament notification handler initialized");
}
