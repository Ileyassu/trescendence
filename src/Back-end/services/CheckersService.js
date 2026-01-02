const db = require("../db/db_config");

function createMatch(player1Id, player2Id, variant = 'american', gameTimer = 0) {
	const stmt = db.prepare("INSERT INTO checkers_matches (player1_id, player2_id, variant, game_timer) VALUES (?, ?, ?, ?)");
	const info = stmt.run(player1Id, player2Id, variant, gameTimer);
	return getMatchById(info.lastInsertRowid);
}

function getMatchById(id) {
	return db.prepare("SELECT * FROM checkers_matches WHERE id = ?").get(id);
}

function updateMatchWinner(matchId, winnerId) {
	// Check if match exists first
	const match = getMatchById(matchId);
	if (!match) {
		throw { code: 'MATCH_NOT_FOUND', message: 'Match not found' };
	}

	// Validate winner is one of the players
	if (winnerId !== match.player1_id && winnerId !== match.player2_id) {
		throw { code: 'INVALID_WINNER', message: 'Winner must be one of the players' };
	}

	const stmt = db.prepare("UPDATE checkers_matches SET winner_id = ? WHERE id = ?");
	stmt.run(winnerId, matchId);

	// Update player stats
	let checkers_matches_played_stmt = db.prepare("UPDATE users SET checkers_matches_played = checkers_matches_played + 1 WHERE id = ?");
	checkers_matches_played_stmt.run(match.player1_id);
	checkers_matches_played_stmt.run(match.player2_id);

	let checkers_matches_won_stmt = db.prepare("UPDATE users SET checkers_matches_won = checkers_matches_won + 1 WHERE id = ?");
	checkers_matches_won_stmt.run(winnerId);

	return getMatchById(matchId);
}

function deleteMatch(id) {
	db.prepare("DELETE FROM checkers_matches WHERE id = ?").run(id);
	return { code: 'NO_CONTENT', message: 'Match deleted successfully' };
}

function getAllMatchesByUserId(userId) {
	return db.prepare("SELECT * FROM checkers_matches WHERE player1_id = ? OR player2_id = ?").all(userId, userId);
}

module.exports = { createMatch, getMatchById, updateMatchWinner, deleteMatch, getAllMatchesByUserId };
