const PongController = require("../controllers/PongController");

async function pongRoutes(fastify) {
	
	fastify.post("/pong_matches/create", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 20, timeWindow: '1 minute' }}
	}, PongController.createMatch);

	
	fastify.get("/pong_matches/:id", { preHandler: [fastify.authenticate] }, PongController.getMatchById);

	
	fastify.post("/pong_matches/:id/update-score", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 30, timeWindow: '1 minute' }}
	}, PongController.updateMatchScore);

	
	fastify.delete("/pong_matches/:id", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 10, timeWindow: '1 minute' }}
	}, PongController.deleteMatch);

	
	fastify.get("/users/:userId/pong_matches", { preHandler: [fastify.authenticate] }, PongController.getAllpong_matchesByUserId);
}

module.exports = pongRoutes;
