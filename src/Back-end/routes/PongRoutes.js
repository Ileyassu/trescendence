const PongController = require("../controllers/PongController");

async function pongRoutes(fastify) {
	// create new match
	fastify.post("/pong_matches/create", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 20, timeWindow: '1 minute' }}
	}, PongController.createMatch);

	// get match by id
	fastify.get("/pong_matches/:id", { preHandler: [fastify.authenticate] }, PongController.getMatchById);

	// update match score (and update counter of win times for winner and played pong_matches for both players)
	fastify.post("/pong_matches/:id/update-score", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 30, timeWindow: '1 minute' }}
	}, PongController.updateMatchScore);

	// delete match
	fastify.delete("/pong_matches/:id", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 10, timeWindow: '1 minute' }}
	}, PongController.deleteMatch);

	// get all pong_matches for a user
	fastify.get("/users/:userId/pong_matches", { preHandler: [fastify.authenticate] }, PongController.getAllpong_matchesByUserId);
}

module.exports = pongRoutes;
