const TournamentController = require("../controllers/TournamentController");

async function TournamentRoutes(fastify, options) {
  // Get all tournaments
  fastify.get(
    "/",
    { preValidation: [fastify.authenticate] },
    TournamentController.getAllTournaments
  );

  // Get active tournaments (registration or in_progress)
  fastify.get(
    "/active",
    { preValidation: [fastify.authenticate] },
    TournamentController.getActiveTournaments
  );

  // Get upcoming tournaments (registration open)
  fastify.get(
    "/upcoming",
    { preValidation: [fastify.authenticate] },
    TournamentController.getUpcomingTournaments
  );

  // Get completed tournaments
  fastify.get(
    "/completed",
    { preValidation: [fastify.authenticate] },
    TournamentController.getCompletedTournaments
  );

  // Create a new tournament
  fastify.post(
    "/",
    { preValidation: [fastify.authenticate] },
    TournamentController.createTournament
  );

  // Get tournament by ID
  fastify.get(
    "/:id",
    { preValidation: [fastify.authenticate] },
    TournamentController.getTournamentById
  );

  // Get tournament bracket
  fastify.get(
    "/:id/bracket",
    { preValidation: [fastify.authenticate] },
    TournamentController.getTournamentBracket
  );

  // Get tournament participants
  fastify.get(
    "/:id/participants",
    { preValidation: [fastify.authenticate] },
    TournamentController.getTournamentParticipants
  );

  // Check if user is participant
  fastify.get(
    "/:id/is-participant",
    { preValidation: [fastify.authenticate] },
    TournamentController.checkParticipation
  );

  // Join a tournament
  fastify.post(
    "/:id/join",
    { preValidation: [fastify.authenticate] },
    TournamentController.joinTournament
  );

  // Leave a tournament
  fastify.post(
    "/:id/leave",
    { preValidation: [fastify.authenticate] },
    TournamentController.leaveTournament
  );

  // Start a tournament (creator only)
  fastify.post(
    "/:id/start",
    { preValidation: [fastify.authenticate] },
    TournamentController.startTournament
  );

  // Cancel a tournament (creator only)
  fastify.post(
    "/:id/cancel",
    { preValidation: [fastify.authenticate] },
    TournamentController.cancelTournament
  );

  // Get user's tournaments
  fastify.get(
    "/user/:userId",
    { preValidation: [fastify.authenticate] },
    TournamentController.getUserTournaments
  );

  // Get user's pending matches
  fastify.get(
    "/user/:userId/pending-matches",
    { preValidation: [fastify.authenticate] },
    TournamentController.getUserPendingMatches
  );

  // Match routes
  // Get a specific match
  fastify.get(
    "/matches/:matchId",
    { preValidation: [fastify.authenticate] },
    TournamentController.getMatch
  );

  // Update match result
  fastify.post(
    "/matches/:matchId/result",
    { preValidation: [fastify.authenticate] },
    TournamentController.updateMatchResult
  );

  // Send match invitation
  fastify.post(
    "/matches/:matchId/invite",
    { preValidation: [fastify.authenticate] },
    TournamentController.sendMatchInvite
  );

  // Accept match invitation
  fastify.post(
    "/matches/:matchId/accept",
    { preValidation: [fastify.authenticate] },
    TournamentController.acceptMatchInvite
  );
}

module.exports = TournamentRoutes;
