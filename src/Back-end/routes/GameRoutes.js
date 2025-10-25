const GameController = require("../controllers/GameController");

async function gameRoutes(fastify) {
	// create new match
	fastify.post("/matches/create", { preHandler: [fastify.authenticate] }, GameController.createMatch);

	// get match by id
	fastify.get("/matches/:id", { preHandler: [fastify.authenticate] }, GameController.getMatchById);

	// update match score (and update counter of win times for winner and played matches for both players)
	fastify.post("/matches/:id/update-score", { preHandler: [fastify.authenticate] }, GameController.updateMatchScore);

	// delete match
	fastify.delete("/matches/:id", { preHandler: [fastify.authenticate] }, GameController.deleteMatch);

	// get all matches for a user
	fastify.get("/users/:userId/matches", { preHandler: [fastify.authenticate] }, GameController.getAllMatchesByUserId);
}

module.exports = gameRoutes;
