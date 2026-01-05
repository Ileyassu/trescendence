const TournamentController = require("../controllers/TournamentController");

async function TournamentRoutes(fastify, options) {
  
  fastify.get(
    "/",
    { preValidation: [fastify.authenticate] },
    TournamentController.getAllTournaments
  );

  
  fastify.get(
    "/active",
    { preValidation: [fastify.authenticate] },
    TournamentController.getActiveTournaments
  );

  
  fastify.get(
    "/upcoming",
    { preValidation: [fastify.authenticate] },
    TournamentController.getUpcomingTournaments
  );

  
  fastify.get(
    "/completed",
    { preValidation: [fastify.authenticate] },
    TournamentController.getCompletedTournaments
  );

  
  fastify.post(
    "/",
    { preValidation: [fastify.authenticate] },
    TournamentController.createTournament
  );

  
  fastify.get(
    "/:id",
    { preValidation: [fastify.authenticate] },
    TournamentController.getTournamentById
  );

  
  fastify.get(
    "/:id/bracket",
    { preValidation: [fastify.authenticate] },
    TournamentController.getTournamentBracket
  );

  
  fastify.get(
    "/:id/participants",
    { preValidation: [fastify.authenticate] },
    TournamentController.getTournamentParticipants
  );

  
  fastify.get(
    "/:id/is-participant",
    { preValidation: [fastify.authenticate] },
    TournamentController.checkParticipation
  );

  
  fastify.post(
    "/:id/join",
    { preValidation: [fastify.authenticate] },
    TournamentController.joinTournament
  );

  
  fastify.post(
    "/:id/leave",
    { preValidation: [fastify.authenticate] },
    TournamentController.leaveTournament
  );

  
  fastify.post(
    "/:id/start",
    { preValidation: [fastify.authenticate] },
    TournamentController.startTournament
  );

  
  fastify.post(
    "/:id/cancel",
    { preValidation: [fastify.authenticate] },
    TournamentController.cancelTournament
  );

  
  fastify.get(
    "/user/:userId",
    { preValidation: [fastify.authenticate] },
    TournamentController.getUserTournaments
  );

  
  fastify.get(
    "/user/:userId/pending-matches",
    { preValidation: [fastify.authenticate] },
    TournamentController.getUserPendingMatches
  );

  
  
  fastify.get(
    "/matches/:matchId",
    { preValidation: [fastify.authenticate] },
    TournamentController.getMatch
  );

  
  fastify.post(
    "/matches/:matchId/result",
    { preValidation: [fastify.authenticate] },
    TournamentController.updateMatchResult
  );

  
  fastify.post(
    "/matches/:matchId/invite",
    { preValidation: [fastify.authenticate] },
    TournamentController.sendMatchInvite
  );

  
  fastify.post(
    "/matches/:matchId/accept",
    { preValidation: [fastify.authenticate] },
    TournamentController.acceptMatchInvite
  );
}

module.exports = TournamentRoutes;
