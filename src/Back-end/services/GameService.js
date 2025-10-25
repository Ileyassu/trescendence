const db = require("../db/db_config");
const path = require("path");
const fs = require("fs");

function createMatch(player1Id, player2Id) {
	const stmt = db.prepare("INSERT INTO matches (player1_id, player2_id) VALUES (?, ?)");
	const info = stmt.run(player1Id, player2Id);
	return getMatchById(info.lastInsertRowid);
}

function getMatchById(id) {
	return db.prepare("SELECT * FROM matches WHERE id = ?").get(id);
}

function updateMatchScore(matchId, player1Score, player2Score) {
	const stmt = db.prepare("UPDATE matches SET player1_score = ?, player2_score = ?, winner_id = ? WHERE id = ?");
	let winner_id = null;

	if (player1Score > player2Score) {
		winner_id = db.prepare("SELECT player1_id FROM matches WHERE id = ?").get(matchId).player1_id;
		stmt.run(player1Score, player2Score, winner_id, matchId);
	} else {
		winner_id = db.prepare("SELECT player2_id FROM matches WHERE id = ?").get(matchId).player2_id;
		stmt.run(player1Score, player2Score, winner_id, matchId);
	}

	let matches_played_stmt = db.prepare("UPDATE users SET matches_played = matches_played + 1 WHERE id = ?");
	matches_played_stmt.run(db.prepare("SELECT player1_id FROM matches WHERE id = ?").get(matchId).player1_id);
	matches_played_stmt.run(db.prepare("SELECT player2_id FROM matches WHERE id = ?").get(matchId).player2_id);

	let scores_count_stmt = db.prepare(`UPDATE users SET scores_count = scores_count + ? WHERE id = ?`);
	scores_count_stmt.run(player1Score, db.prepare("SELECT player1_id FROM matches WHERE id = ?").get(matchId).player1_id);
	scores_count_stmt.run(player2Score, db.prepare("SELECT player2_id FROM matches WHERE id = ?").get(matchId).player2_id);

	let matches_won_stmt = db.prepare("UPDATE users SET matches_won = matches_won + 1 WHERE id = ?");
	matches_won_stmt.run(winner_id);

	return getMatchById(matchId);
}

function deleteMatch(id) {
	db.prepare("DELETE FROM matches WHERE id = ?").run(id);
	return { code: 'NO_CONTENT', message: 'Match deleted successfully' };
}

function getAllMatchesByUserId(userId) {
	return db.prepare("SELECT * FROM matches WHERE player1_id = ? OR player2_id = ?").all(userId, userId);
}

module.exports = { createMatch, getMatchById, updateMatchScore, deleteMatch, getAllMatchesByUserId };
