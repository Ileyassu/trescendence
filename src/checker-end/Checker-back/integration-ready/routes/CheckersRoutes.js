const CheckersController = require("../controllers/CheckersController");

async function checkersRoutes(fastify) {
	// create new match
	fastify.post("/checkers_matches/create", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 20, timeWindow: '1 minute' }}
	}, CheckersController.createMatch);

	// get match by id
	fastify.get("/checkers_matches/:id", { preHandler: [fastify.authenticate] }, CheckersController.getMatchById);

	// update match winner (and update counter of win times for winner and played matches for both players)
	fastify.post("/checkers_matches/:id/update-winner", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 30, timeWindow: '1 minute' }}
	}, CheckersController.updateMatchWinner);

	// delete match
	fastify.delete("/checkers_matches/:id", {
		preHandler: [fastify.authenticate],
		config: {rateLimit: { max: 10, timeWindow: '1 minute' }}
	}, CheckersController.deleteMatch);

	// get all checkers_matches for a user
	fastify.get("/users/:userId/checkers_matches", { preHandler: [fastify.authenticate] }, CheckersController.getAllMatchesByUserId);
}

module.exports = checkersRoutes;
