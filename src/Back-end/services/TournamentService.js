const db = require("../db/db_config");

function calculateRounds(participants) {
  return Math.ceil(Math.log2(participants));
}

function createTournament(
  creatorId,
  name,
  maxParticipants,
  startDate,
  prize = null,
  description = null
) {
  
  const validSizes = [4, 8, 16, 32];
  if (!validSizes.includes(maxParticipants)) {
    throw {
      code: "BAD_REQUEST",
      message: "Max participants must be 4, 8, 16, or 32",
    };
  }

  const totalRounds = calculateRounds(maxParticipants);

  const stmt = db.prepare(`
    INSERT INTO tournaments (name, creator_id, max_participants, total_rounds, prize, description, start_date)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const result = stmt.run(
    name,
    creatorId,
    maxParticipants,
    totalRounds,
    prize,
    description,
    startDate
  );

  
  joinTournament(result.lastInsertRowid, creatorId);

  return getTournamentById(result.lastInsertRowid);
}

function getTournamentById(tournamentId) {
  const tournament = db
    .prepare(
      `
    SELECT t.*, u.username as creator_username
    FROM tournaments t
    LEFT JOIN users u ON t.creator_id = u.id
    WHERE t.id = ?
  `
    )
    .get(tournamentId);

  if (!tournament) {
    throw { code: "NOT_FOUND", message: "Tournament not found" };
  }

  return tournament;
}

function getAllTournaments(status = null) {
  let query = `
    SELECT t.*, u.username as creator_username,
           w.username as winner_username
    FROM tournaments t
    LEFT JOIN users u ON t.creator_id = u.id
    LEFT JOIN users w ON t.winner_id = w.id
  `;

  if (status) {
    query += " WHERE t.status = ?";
    return db.prepare(query).all(status);
  }

  query += " ORDER BY t.created_at DESC";
  return db.prepare(query).all();
}

function getActiveTournaments() {
  return db
    .prepare(
      `
    SELECT t.*, u.username as creator_username
    FROM tournaments t
    LEFT JOIN users u ON t.creator_id = u.id
    WHERE t.status IN ('registration', 'in_progress')
    ORDER BY t.start_date ASC
  `
    )
    .all();
}

function getUpcomingTournaments() {
  return db
    .prepare(
      `
    SELECT t.*, u.username as creator_username
    FROM tournaments t
    LEFT JOIN users u ON t.creator_id = u.id
    WHERE t.status = 'registration'
    ORDER BY t.start_date ASC
  `
    )
    .all();
}

function getCompletedTournaments() {
  return db
    .prepare(
      `
    SELECT t.*, u.username as creator_username,
           w.username as winner_username
    FROM tournaments t
    LEFT JOIN users u ON t.creator_id = u.id
    LEFT JOIN users w ON t.winner_id = w.id
    WHERE t.status = 'completed'
    ORDER BY t.completed_at DESC
  `
    )
    .all();
}

function joinTournament(tournamentId, userId) {
  const tournament = getTournamentById(tournamentId);

  if (tournament.status !== "registration") {
    throw {
      code: "BAD_REQUEST",
      message: "Tournament is not open for registration",
    };
  }

  if (tournament.current_participants >= tournament.max_participants) {
    throw { code: "BAD_REQUEST", message: "Tournament is full" };
  }

  
  const existing = db
    .prepare(
      `
    SELECT 1 FROM tournament_participants WHERE tournament_id = ? AND user_id = ?
  `
    )
    .get(tournamentId, userId);

  if (existing) {
    throw { code: "BAD_REQUEST", message: "Already joined this tournament" };
  }

  
  db.prepare(
    `
    INSERT INTO tournament_participants (tournament_id, user_id)
    VALUES (?, ?)
  `
  ).run(tournamentId, userId);

  
  db.prepare(
    `
    UPDATE tournaments SET current_participants = current_participants + 1 WHERE id = ?
  `
  ).run(tournamentId);

  return { message: "Successfully joined tournament" };
}

function leaveTournament(tournamentId, userId) {
  const tournament = getTournamentById(tournamentId);

  if (tournament.status !== "registration") {
    throw {
      code: "BAD_REQUEST",
      message: "Cannot leave tournament after it has started",
    };
  }

  if (tournament.creator_id === userId) {
    throw {
      code: "BAD_REQUEST",
      message: "Creator cannot leave the tournament. Cancel it instead.",
    };
  }

  const result = db
    .prepare(
      `
    DELETE FROM tournament_participants WHERE tournament_id = ? AND user_id = ?
  `
    )
    .run(tournamentId, userId);

  if (result.changes === 0) {
    throw {
      code: "NOT_FOUND",
      message: "Not a participant in this tournament",
    };
  }

  
  db.prepare(
    `
    UPDATE tournaments SET current_participants = current_participants - 1 WHERE id = ?
  `
  ).run(tournamentId);

  return { message: "Successfully left tournament" };
}

function getTournamentParticipants(tournamentId) {
  return db
    .prepare(
      `
    SELECT tp.*, u.username, u.image_url
    FROM tournament_participants tp
    JOIN users u ON tp.user_id = u.id
    WHERE tp.tournament_id = ?
    ORDER BY tp.seed ASC NULLS LAST, tp.joined_at ASC
  `
    )
    .all(tournamentId);
}

function isParticipant(tournamentId, userId) {
  const result = db
    .prepare(
      `
    SELECT 1 FROM tournament_participants WHERE tournament_id = ? AND user_id = ?
  `
    )
    .get(tournamentId, userId);
  return !!result;
}

function generateBracket(tournamentId) {
  const tournament = getTournamentById(tournamentId);
  const participants = getTournamentParticipants(tournamentId);

  if (participants.length < 2) {
    throw {
      code: "BAD_REQUEST",
      message: "Need at least 2 participants to start",
    };
  }

  
  const shuffled = [...participants].sort(() => Math.random() - 0.5);

  
  shuffled.forEach((p, index) => {
    db.prepare(
      `
      UPDATE tournament_participants SET seed = ? WHERE id = ?
    `
    ).run(index + 1, p.id);
  });

  const numParticipants = shuffled.length;
  const totalRounds = calculateRounds(numParticipants);

  
  const bracketSize = Math.pow(2, totalRounds);
  const byes = bracketSize - numParticipants;

  
  const matchesByRound = {};

  
  for (let round = totalRounds; round >= 1; round--) {
    const matchesInRound = Math.pow(2, totalRounds - round);
    matchesByRound[round] = [];

    for (let pos = 1; pos <= matchesInRound; pos++) {
      const stmt = db.prepare(`
        INSERT INTO tournament_matches (tournament_id, round, match_position, status)
        VALUES (?, ?, ?, 'pending')
      `);
      const result = stmt.run(tournamentId, round, pos);
      matchesByRound[round].push(result.lastInsertRowid);
    }
  }

  
  for (let round = 1; round < totalRounds; round++) {
    const currentMatches = matchesByRound[round];
    const nextMatches = matchesByRound[round + 1];

    currentMatches.forEach((matchId, index) => {
      const nextMatchId = nextMatches[Math.floor(index / 2)];
      db.prepare(
        `
        UPDATE tournament_matches SET next_match_id = ? WHERE id = ?
      `
      ).run(nextMatchId, matchId);
    });
  }

  
  const firstRoundMatches = matchesByRound[1];
  let playerIndex = 0;

  for (let i = 0; i < firstRoundMatches.length; i++) {
    const matchId = firstRoundMatches[i];

    
    if (playerIndex < shuffled.length) {
      db.prepare(
        `
        UPDATE tournament_matches SET player1_id = ? WHERE id = ?
      `
      ).run(shuffled[playerIndex].user_id, matchId);
      playerIndex++;
    }

    
    if (playerIndex < shuffled.length) {
      db.prepare(
        `
        UPDATE tournament_matches SET player2_id = ? WHERE id = ?
      `
      ).run(shuffled[playerIndex].user_id, matchId);
      playerIndex++;
    }
  }

  
  for (const matchId of firstRoundMatches) {
    const match = db
      .prepare(`SELECT * FROM tournament_matches WHERE id = ?`)
      .get(matchId);

    if (match.player1_id && !match.player2_id) {
      
      advanceWinner(matchId, match.player1_id);
    } else if (match.player2_id && !match.player1_id) {
      
      advanceWinner(matchId, match.player2_id);
    }
  }

  
  db.prepare(
    `
    UPDATE tournaments SET status = 'in_progress', current_round = 1, total_rounds = ? WHERE id = ?
  `
  ).run(totalRounds, tournamentId);

  return getBracket(tournamentId);
}

function startTournament(tournamentId, userId) {
  const tournament = getTournamentById(tournamentId);

  if (tournament.creator_id !== userId) {
    throw {
      code: "FORBIDDEN",
      message: "Only the creator can start the tournament",
    };
  }

  if (tournament.status !== "registration") {
    throw {
      code: "BAD_REQUEST",
      message: "Tournament has already started or is completed",
    };
  }

  if (tournament.current_participants < 2) {
    throw {
      code: "BAD_REQUEST",
      message: "Need at least 2 participants to start",
    };
  }

  return generateBracket(tournamentId);
}

function getBracket(tournamentId) {
  const tournament = getTournamentById(tournamentId);

  const matches = db
    .prepare(
      `
    SELECT tm.*,
           p1.username as player1_username, p1.image_url as player1_image,
           p2.username as player2_username, p2.image_url as player2_image,
           w.username as winner_username
    FROM tournament_matches tm
    LEFT JOIN users p1 ON tm.player1_id = p1.id
    LEFT JOIN users p2 ON tm.player2_id = p2.id
    LEFT JOIN users w ON tm.winner_id = w.id
    WHERE tm.tournament_id = ?
    ORDER BY tm.round ASC, tm.match_position ASC
  `
    )
    .all(tournamentId);

  
  const bracket = {};
  matches.forEach((match) => {
    if (!bracket[match.round]) {
      bracket[match.round] = [];
    }
    bracket[match.round].push(match);
  });

  return {
    tournament,
    bracket,
    totalRounds: tournament.total_rounds,
  };
}

function getMatch(matchId) {
  return db
    .prepare(
      `
    SELECT tm.*,
           p1.username as player1_username,
           p2.username as player2_username,
           t.name as tournament_name
    FROM tournament_matches tm
    LEFT JOIN users p1 ON tm.player1_id = p1.id
    LEFT JOIN users p2 ON tm.player2_id = p2.id
    JOIN tournaments t ON tm.tournament_id = t.id
    WHERE tm.id = ?
  `
    )
    .get(matchId);
}

function updateMatchResult(matchId, player1Score, player2Score) {
  const match = getMatch(matchId);

  if (!match) {
    throw { code: "NOT_FOUND", message: "Match not found" };
  }

  if (match.status === "completed") {
    throw { code: "BAD_REQUEST", message: "Match is already completed" };
  }

  if (!match.player1_id || !match.player2_id) {
    throw {
      code: "BAD_REQUEST",
      message: "Match does not have both players assigned",
    };
  }

  
  let winnerId = null;
  let loserId = null;

  if (player1Score > player2Score) {
    winnerId = match.player1_id;
    loserId = match.player2_id;
  } else if (player2Score > player1Score) {
    winnerId = match.player2_id;
    loserId = match.player1_id;
  } else {
    throw { code: "BAD_REQUEST", message: "Match cannot end in a tie" };
  }

  
  db.prepare(
    `
    UPDATE tournament_matches 
    SET player1_score = ?, player2_score = ?, winner_id = ?, status = 'completed', completed_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `
  ).run(player1Score, player2Score, winnerId, matchId);

  
  const tournament = getTournamentById(match.tournament_id);
  db.prepare(
    `
    UPDATE tournament_participants 
    SET eliminated = 1, eliminated_round = ? 
    WHERE tournament_id = ? AND user_id = ?
  `
  ).run(match.round, match.tournament_id, loserId);

  
  advanceWinner(matchId, winnerId);

  
  checkTournamentComplete(match.tournament_id);

  return getMatch(matchId);
}

function advanceWinner(matchId, winnerId) {
  const match = db
    .prepare(`SELECT * FROM tournament_matches WHERE id = ?`)
    .get(matchId);

  if (!match.next_match_id) {
    
    return;
  }

  const nextMatch = db
    .prepare(`SELECT * FROM tournament_matches WHERE id = ?`)
    .get(match.next_match_id);

  
  
  if (match.match_position % 2 === 1) {
    db.prepare(`UPDATE tournament_matches SET player1_id = ? WHERE id = ?`).run(
      winnerId,
      match.next_match_id
    );
  } else {
    db.prepare(`UPDATE tournament_matches SET player2_id = ? WHERE id = ?`).run(
      winnerId,
      match.next_match_id
    );
  }
}

function checkTournamentComplete(tournamentId) {
  const tournament = getTournamentById(tournamentId);

  
  const finalMatch = db
    .prepare(
      `
    SELECT * FROM tournament_matches 
    WHERE tournament_id = ? AND round = ? AND match_position = 1
  `
    )
    .get(tournamentId, tournament.total_rounds);

  if (finalMatch && finalMatch.status === "completed" && finalMatch.winner_id) {
    
    db.prepare(
      `
      UPDATE tournaments 
      SET status = 'completed', winner_id = ?, completed_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `
    ).run(finalMatch.winner_id, tournamentId);

    
    db.prepare(
      `UPDATE users SET tournament_wins = tournament_wins + 1 WHERE id = ?`
    ).run(finalMatch.winner_id);

    return true;
  }

  
  const lowestIncompleteRound = db
    .prepare(
      `
    SELECT MIN(round) as min_round FROM tournament_matches 
    WHERE tournament_id = ? AND status != 'completed'
  `
    )
    .get(tournamentId);

  if (lowestIncompleteRound && lowestIncompleteRound.min_round) {
    db.prepare(`UPDATE tournaments SET current_round = ? WHERE id = ?`).run(
      lowestIncompleteRound.min_round,
      tournamentId
    );
  }

  return false;
}

function cancelTournament(tournamentId, userId) {
  const tournament = getTournamentById(tournamentId);

  if (tournament.creator_id !== userId) {
    throw {
      code: "FORBIDDEN",
      message: "Only the creator can cancel the tournament",
    };
  }

  if (tournament.status !== "registration") {
    throw {
      code: "BAD_REQUEST",
      message: "Cannot cancel a tournament that has already started",
    };
  }

  db.prepare(`UPDATE tournaments SET status = 'cancelled' WHERE id = ?`).run(
    tournamentId
  );

  return { message: "Tournament cancelled" };
}

function getUserTournaments(userId) {
  return db
    .prepare(
      `
    SELECT t.*, tp.eliminated, tp.eliminated_round,
           u.username as creator_username,
           w.username as winner_username
    FROM tournament_participants tp
    JOIN tournaments t ON tp.tournament_id = t.id
    LEFT JOIN users u ON t.creator_id = u.id
    LEFT JOIN users w ON t.winner_id = w.id
    WHERE tp.user_id = ?
    ORDER BY t.created_at DESC
  `
    )
    .all(userId);
}

function getUserPendingMatches(userId) {
  return db
    .prepare(
      `
    SELECT tm.*, t.name as tournament_name,
           p1.username as player1_username,
           p2.username as player2_username
    FROM tournament_matches tm
    JOIN tournaments t ON tm.tournament_id = t.id
    LEFT JOIN users p1 ON tm.player1_id = p1.id
    LEFT JOIN users p2 ON tm.player2_id = p2.id
    WHERE (tm.player1_id = ? OR tm.player2_id = ?)
      AND tm.status = 'pending'
      AND tm.player1_id IS NOT NULL
      AND tm.player2_id IS NOT NULL
    ORDER BY t.start_date ASC
  `
    )
    .all(userId, userId);
}

module.exports = {
  createTournament,
  getTournamentById,
  getAllTournaments,
  getActiveTournaments,
  getUpcomingTournaments,
  getCompletedTournaments,
  joinTournament,
  leaveTournament,
  getTournamentParticipants,
  isParticipant,
  startTournament,
  getBracket,
  getMatch,
  updateMatchResult,
  cancelTournament,
  getUserTournaments,
  getUserPendingMatches,
};
