const controller = require ("../controllers/userController");

async function userRoutes(fastify) {
	// main route (test)
	fastify.get ("/", controller.getMain);

	// get all users
	fastify.get ("/users", { preHandler: [fastify.authenticate] }, controller.getAllUsers);

	// get user by id
	fastify.get ("/users/:id", { preHandler: [fastify.authenticate] }, controller.getUserById);

	// delete user by id
	fastify.delete ("/users/:id", { preHandler: [fastify.authenticate] }, controller.deleteUser);

	// register new user
	fastify.post ("/auth/register", controller.postUser);

	// login user
	fastify.post ("/auth/login", controller.loginUser);

	// update user image
	fastify.put ("/users/:id/update-image", { preHandler: [fastify.authenticate] }, controller.updateUserImage);

	// get user image
	fastify.get ("/users/:id/image", { preHandler: [fastify.authenticate] }, controller.getUserImage);

	// remove user image
	fastify.delete ("/users/:id/image", { preHandler: [fastify.authenticate] }, controller.deleteUserImage);

}

module.exports = userRoutes;
