const GameService = require("../services/GameService");

async function createMatch(request, reply) {
	const player1Id = request.body.player1Id;
	const player2Id = request.body.player2Id;
	if (!player1Id || !player2Id) {
		return reply.code(400).send({ error: "player1Id and player2Id are required" });
	}
	try {
		const match = await GameService.createMatch(player1Id, player2Id);
		return reply.code(201).send({ match: match });
	} catch (error) {
		return reply.code(500).send({ error: "Failed to create match", details: error });
	}
}

async function getMatchById(request, reply) {
	const { id } = request.params;
	if (!id) {
		return reply.code(400).send({ error: "Match ID is required" });
	}
	try {
		const res = await GameService.getMatchById(id);
		return reply.code(200).send({ match: res });
	} catch (error) {
		return reply.code(404).send({ error: "Match not found", details: error });
	}
}

async function updateMatchScore(request, reply) {
	const { id } = request.params;
	const player1Score = request.body.player1Score;
	const player2Score = request.body.player2Score;

	if (!id || player1Score === undefined || player2Score === undefined) {
		return reply.code(400).send({ error: "Match ID, player1Score and player2Score are required" });
	}
	try {
		const updatedMatch = await GameService.updateMatchScore(id, player1Score, player2Score);
		return reply.code(200).send({ match: updatedMatch });
	} catch (error) {
		return reply.code(500).send({ error: "Failed to update match score", details: error });
	}
}

async function deleteMatch(request, reply) {
	const { id } = request.params;
	if (!id) {
		return reply.code(400).send({ error: "Match ID is required" });
	}
	try {
		const result = await GameService.deleteMatch(id);
		return reply.code(204).send();
	} catch (error) {
		return reply.code(500).send({ error: "Failed to delete match", details: error });
	}
}

async function getAllMatchesByUserId(request, reply) {
	const { userId } = request.params;
	if (!userId) {
		return reply.code(400).send({ error: "User ID is required" });
	}
	try {
		const matches = await GameService.getAllMatchesByUserId(userId);
		return reply.code(200).send({ matches: matches });
	} catch (error) {
		return reply.code(500).send({ error: "Failed to get matches for user", details: error });
	}
}

module.exports = { createMatch, getMatchById, updateMatchScore, deleteMatch, getAllMatchesByUserId };
