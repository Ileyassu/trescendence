const TournamentService = require("../services/TournamentService");
const { ValidationError, NotFoundError } = require("../utils/errorHandler");

async function createTournament(request, reply) {
  const { name, maxParticipants, startDate, prize, description } = request.body;
  const userId = request.user.id;

  if (!name || !startDate) {
    throw ValidationError("Name and start date are required");
  }

  if (!maxParticipants || ![4, 8, 16, 32].includes(maxParticipants)) {
    throw ValidationError("Max participants must be 4, 8, 16, or 32");
  }

  const tournament = TournamentService.createTournament(
    userId,
    name,
    maxParticipants,
    startDate,
    prize || null,
    description || null
  );

  return reply.code(201).send({ tournament });
}

async function getAllTournaments(request, reply) {
  const { status } = request.query;
  const tournaments = TournamentService.getAllTournaments(status || null);
  return reply.send({ tournaments });
}

async function getActiveTournaments(request, reply) {
  const tournaments = TournamentService.getActiveTournaments();
  return reply.send({ tournaments });
}

async function getUpcomingTournaments(request, reply) {
  const tournaments = TournamentService.getUpcomingTournaments();
  return reply.send({ tournaments });
}

async function getCompletedTournaments(request, reply) {
  const tournaments = TournamentService.getCompletedTournaments();
  return reply.send({ tournaments });
}

async function getTournamentById(request, reply) {
  const { id } = request.params;

  try {
    const tournament = TournamentService.getTournamentById(parseInt(id));
    return reply.send({ tournament });
  } catch (error) {
    if (error.code === "NOT_FOUND") {
      throw NotFoundError(error.message);
    }
    throw error;
  }
}

async function getTournamentBracket(request, reply) {
  const { id } = request.params;

  try {
    const bracket = TournamentService.getBracket(parseInt(id));
    return reply.send(bracket);
  } catch (error) {
    if (error.code === "NOT_FOUND") {
      throw NotFoundError(error.message);
    }
    throw error;
  }
}

async function getTournamentParticipants(request, reply) {
  const { id } = request.params;
  const participants = TournamentService.getTournamentParticipants(
    parseInt(id)
  );
  return reply.send({ participants });
}

async function joinTournament(request, reply) {
  const { id } = request.params;
  const userId = request.user.id;

  try {
    const result = TournamentService.joinTournament(parseInt(id), userId);
    return reply.send(result);
  } catch (error) {
    if (error.code === "NOT_FOUND") {
      throw NotFoundError(error.message);
    }
    if (error.code === "BAD_REQUEST") {
      throw ValidationError(error.message);
    }
    throw error;
  }
}

async function leaveTournament(request, reply) {
  const { id } = request.params;
  const userId = request.user.id;

  try {
    const result = TournamentService.leaveTournament(parseInt(id), userId);
    return reply.send(result);
  } catch (error) {
    if (error.code === "NOT_FOUND") {
      throw NotFoundError(error.message);
    }
    if (error.code === "BAD_REQUEST") {
      throw ValidationError(error.message);
    }
    throw error;
  }
}

async function startTournament(request, reply) {
  const { id } = request.params;
  const userId = request.user.id;

  try {
    const bracket = TournamentService.startTournament(parseInt(id), userId);
    return reply.send(bracket);
  } catch (error) {
    if (error.code === "NOT_FOUND") {
      throw NotFoundError(error.message);
    }
    if (error.code === "FORBIDDEN") {
      return reply.code(403).send({ error: error.message });
    }
    if (error.code === "BAD_REQUEST") {
      throw ValidationError(error.message);
    }
    throw error;
  }
}

async function cancelTournament(request, reply) {
  const { id } = request.params;
  const userId = request.user.id;

  try {
    const result = TournamentService.cancelTournament(parseInt(id), userId);
    return reply.send(result);
  } catch (error) {
    if (error.code === "NOT_FOUND") {
      throw NotFoundError(error.message);
    }
    if (error.code === "FORBIDDEN") {
      return reply.code(403).send({ error: error.message });
    }
    if (error.code === "BAD_REQUEST") {
      throw ValidationError(error.message);
    }
    throw error;
  }
}

async function getMatch(request, reply) {
  const { matchId } = request.params;

  const match = TournamentService.getMatch(parseInt(matchId));
  if (!match) {
    throw NotFoundError("Match not found");
  }

  return reply.send({ match });
}

async function updateMatchResult(request, reply) {
  const { matchId } = request.params;
  const { player1Score, player2Score } = request.body;

  if (player1Score === undefined || player2Score === undefined) {
    throw ValidationError("Both player scores are required");
  }

  if (player1Score < 0 || player2Score < 0) {
    throw ValidationError("Scores cannot be negative");
  }

  if (player1Score === player2Score) {
    throw ValidationError("Match cannot end in a tie");
  }

  try {
    const match = TournamentService.updateMatchResult(
      parseInt(matchId),
      parseInt(player1Score),
      parseInt(player2Score)
    );
    return reply.send({ match });
  } catch (error) {
    if (error.code === "NOT_FOUND") {
      throw NotFoundError(error.message);
    }
    if (error.code === "BAD_REQUEST") {
      throw ValidationError(error.message);
    }
    throw error;
  }
}

async function getUserTournaments(request, reply) {
  const { userId } = request.params;
  const tournaments = TournamentService.getUserTournaments(parseInt(userId));
  return reply.send({ tournaments });
}

async function getUserPendingMatches(request, reply) {
  const { userId } = request.params;
  const matches = TournamentService.getUserPendingMatches(parseInt(userId));
  return reply.send({ matches });
}

async function checkParticipation(request, reply) {
  const { id } = request.params;
  const userId = request.user.id;

  const isParticipant = TournamentService.isParticipant(parseInt(id), userId);
  return reply.send({ isParticipant });
}

async function sendMatchInvite(request, reply) {
  const { matchId } = request.params;
  const userId = request.user.id;
  const NotificationService = require("../services/NotificationServices");

  try {
    const match = TournamentService.getMatch(parseInt(matchId));

    if (!match) {
      throw NotFoundError("Match not found");
    }

    
    if (match.player1_id !== userId && match.player2_id !== userId) {
      return reply.code(403).send({ error: "You are not part of this match" });
    }

    
    if (match.status !== "pending") {
      throw ValidationError("Match is not pending");
    }

    
    const opponentId =
      match.player1_id === userId ? match.player2_id : match.player1_id;
    const isPlayer1 = match.player1_id === userId;

    
    const tournament = TournamentService.getTournamentById(match.tournament_id);

    
    const notification = NotificationService.createNotification(
      opponentId,
      "tournament_match",
      userId,
      `wants to play your tournament match in "${tournament.name}"`,
      {
        matchId: match.id,
        tournamentId: match.tournament_id,
        tournamentName: tournament.name,
        inviterId: userId,
        isPlayer1: !isPlayer1, 
        round: match.round,
      }
    );

    
    const { notificationClients } = require("./NotificationController");
    if (notificationClients && notificationClients.has(opponentId)) {
      const db = require("../db/db_config");
      const sender = db
        .prepare("SELECT username, image_url FROM users WHERE id = ?")
        .get(userId);

      const wsMessage = JSON.stringify({
        type: "notification",
        data: {
          ...notification,
          sender_username: sender?.username,
          sender_image: sender?.image_url,
        },
      });

      const ws = notificationClients.get(opponentId);
      if (ws && ws.readyState === 1) {
        ws.send(wsMessage);
        console.log(`[TOURNAMENT] Sent match invitation to user ${opponentId}`);
      }
    } else {
      console.log(`[TOURNAMENT] User ${opponentId} not connected to WebSocket`);
    }

    return reply.send({ success: true, message: "Match invitation sent" });
  } catch (error) {
    if (error.code === "NOT_FOUND") {
      throw NotFoundError(error.message);
    }
    if (error.code === "BAD_REQUEST") {
      throw ValidationError(error.message);
    }
    throw error;
  }
}

async function acceptMatchInvite(request, reply) {
  const { matchId } = request.params;
  const userId = request.user.id;
  const NotificationService = require("../services/NotificationServices");

  try {
    const match = TournamentService.getMatch(parseInt(matchId));

    if (!match) {
      throw NotFoundError("Match not found");
    }

    
    if (match.player1_id !== userId && match.player2_id !== userId) {
      return reply.code(403).send({ error: "You are not part of this match" });
    }

    
    if (match.status !== "pending") {
      throw ValidationError("Match is not pending");
    }

    
    const opponentId =
      match.player1_id === userId ? match.player2_id : match.player1_id;
    const isPlayer1 = match.player1_id === userId;

    
    const tournament = TournamentService.getTournamentById(match.tournament_id);

    
    const notification = NotificationService.createNotification(
      opponentId,
      "tournament_match_accepted",
      userId,
      `accepted your match invitation for "${tournament.name}"! Starting game...`,
      {
        matchId: match.id,
        tournamentId: match.tournament_id,
        tournamentName: tournament.name,
        accepterId: userId,
        isPlayer1: !isPlayer1, 
        startGame: true,
      }
    );

    
    const { notificationClients } = require("./NotificationController");
    if (notificationClients && notificationClients.has(opponentId)) {
      const db = require("../db/db_config");
      const sender = db
        .prepare("SELECT username, image_url FROM users WHERE id = ?")
        .get(userId);

      const wsMessage = JSON.stringify({
        type: "notification",
        data: {
          ...notification,
          sender_username: sender?.username,
          sender_image: sender?.image_url,
        },
      });

      const ws = notificationClients.get(opponentId);
      if (ws && ws.readyState === 1) {
        ws.send(wsMessage);
        console.log(
          `[TOURNAMENT] Sent match accepted notification to user ${opponentId}`
        );
      }
    } else {
      console.log(`[TOURNAMENT] User ${opponentId} not connected to WebSocket`);
    }

    return reply.send({
      success: true,
      message: "Match invitation accepted",
      matchId: match.id,
      tournamentId: match.tournament_id,
      isPlayer1,
    });
  } catch (error) {
    if (error.code === "NOT_FOUND") {
      throw NotFoundError(error.message);
    }
    if (error.code === "BAD_REQUEST") {
      throw ValidationError(error.message);
    }
    throw error;
  }
}

module.exports = {
  createTournament,
  getAllTournaments,
  getActiveTournaments,
  getUpcomingTournaments,
  getCompletedTournaments,
  getTournamentById,
  getTournamentBracket,
  getTournamentParticipants,
  joinTournament,
  leaveTournament,
  startTournament,
  cancelTournament,
  getMatch,
  updateMatchResult,
  getUserTournaments,
  getUserPendingMatches,
  checkParticipation,
  sendMatchInvite,
  acceptMatchInvite,
};
