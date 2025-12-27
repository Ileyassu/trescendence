const db = require("../db/db_config");
const path = require("path");
const fs = require("fs");

function createMatch(player1Id, player2Id) {
	const stmt = db.prepare("INSERT INTO pong_matches (player1_id, player2_id) VALUES (?, ?)");
	const info = stmt.run(player1Id, player2Id);
	return getMatchById(info.lastInsertRowid);
}

function getMatchById(id) {
	return db.prepare("SELECT * FROM pong_matches WHERE id = ?").get(id);
}

function updateMatchScore(matchId, player1Score, player2Score) {
	// Check if match exists first
	const match = getMatchById(matchId);
	if (!match) {
		throw { code: 'MATCH_NOT_FOUND', message: 'Match not found' };
	}

	const stmt = db.prepare("UPDATE pong_matches SET player1_score = ?, player2_score = ?, winner_id = ? WHERE id = ?");
	let winner_id = null;

	if (player1Score > player2Score) {
		winner_id = match.player1_id;
		stmt.run(player1Score, player2Score, winner_id, matchId);
	} else {
		winner_id = match.player2_id;
		stmt.run(player1Score, player2Score, winner_id, matchId);
	}

	let pong_matches_played_stmt = db.prepare("UPDATE users SET pong_matches_played = pong_matches_played + 1 WHERE id = ?");
	pong_matches_played_stmt.run(match.player1_id);
	pong_matches_played_stmt.run(match.player2_id);

	let scores_count_stmt = db.prepare(`UPDATE users SET scores_count = scores_count + ? WHERE id = ?`);
	scores_count_stmt.run(player1Score, match.player1_id);
	scores_count_stmt.run(player2Score, match.player2_id);

	let pong_matches_won_stmt = db.prepare("UPDATE users SET pong_matches_won = pong_matches_won + 1 WHERE id = ?");
	pong_matches_won_stmt.run(winner_id);

	return getMatchById(matchId);
}

function deleteMatch(id) {
	db.prepare("DELETE FROM pong_matches WHERE id = ?").run(id);
	return { code: 'NO_CONTENT', message: 'Match deleted successfully' };
}

function getAllpong_matchesByUserId(userId) {
	return db.prepare("SELECT * FROM pong_matches WHERE player1_id = ? OR player2_id = ?").all(userId, userId);
}

module.exports = { createMatch, getMatchById, updateMatchScore, deleteMatch, getAllpong_matchesByUserId };
