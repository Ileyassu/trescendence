const controller = require ("../controllers/userController");

async function userRoutes(fastify) {
	// main route (test)
	fastify.get ("/", controller.getMain);

	// create a new user
	fastify.post ("/users", controller.postUser);

	// get all users
	fastify.get ("/users", controller.getAllUsers);

	// get user by id
	fastify.get ("/users/:id", controller.getUserById);
}

module.exports = userRoutes;
