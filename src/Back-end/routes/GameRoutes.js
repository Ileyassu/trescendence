const GameController = require("../controllers/GameController");

async function gameRoutes(fastify) {
	// create new match
	fastify.post("/matches/create", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 20, timeWindow: '1 minute' }}
	}, GameController.createMatch);

	// get match by id
	fastify.get("/matches/:id", { preHandler: [fastify.authenticate] }, GameController.getMatchById);

	// update match score (and update counter of win times for winner and played matches for both players)
	fastify.post("/matches/:id/update-score", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 30, timeWindow: '1 minute' }}
	}, GameController.updateMatchScore);

	// delete match
	fastify.delete("/matches/:id", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 10, timeWindow: '1 minute' }}
	}, GameController.deleteMatch);

	// get all matches for a user
	fastify.get("/users/:userId/matches", { preHandler: [fastify.authenticate] }, GameController.getAllMatchesByUserId);
}

module.exports = gameRoutes;
