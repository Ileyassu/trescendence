const controller = require("../controllers/UserController");

async function userRoutes(fastify) {
	// main route (test)
	fastify.get("/", controller.getMain);

	// get all users
	fastify.get("/users", { preHandler: [fastify.authenticate] }, controller.getAllUsers);

	// get users by username query
	fastify.get("/users/search", { preHandler: [fastify.authenticate] }, controller.searchUsersByUsername);

	// get user by id
	fastify.get("/users/:id", { preHandler: [fastify.authenticate] }, controller.getUserById);

	// delete user by id
	fastify.delete("/users/:id", { preHandler: [fastify.authenticate] }, controller.deleteUser);

	// register new user
	fastify.post("/auth/register", controller.postUser);

	// login user
	fastify.post("/auth/login", controller.loginUser);

	// google oauth2 login
	fastify.get("/login/auth/google/callback", controller.googleLogin);

	// 42 Intra oauth2 login
	fastify.get("/login/auth/42/callback", controller.intraLogin);

	// github oauth2 login
	fastify.get("/login/auth/github/callback", controller.githubLogin);

	// update user image
	fastify.put("/users/:id/update-image", { preHandler: [fastify.authenticate] }, controller.updateUserImage);

	// get user image
	fastify.get("/users/:id/image", { preHandler: [fastify.authenticate] }, controller.getUserImage);

	// remove user image
	fastify.delete("/users/:id/image", { preHandler: [fastify.authenticate] }, controller.deleteUserImage);

	// follow user
	fastify.post("/users/:id/follow", { preHandler: [fastify.authenticate] }, controller.followUser);

	// unfollow user
	fastify.post("/users/:id/unfollow", { preHandler: [fastify.authenticate] }, controller.unfollowUser);

	// get followers
	fastify.get("/users/:id/followers", { preHandler: [fastify.authenticate] }, controller.getFollowers);

	// enable 2FA
	fastify.post("/users/:id/2fa/enable", { preHandler: [fastify.authenticate] }, controller.enableTwoFactorAuth);

	// disable 2FA
	fastify.post("/users/:id/2fa/disable", { preHandler: [fastify.authenticate] }, controller.disableTwoFactorAuth);

	// verify 2FA (no auth needed - this is part of login)
	fastify.post("/users/:id/2fa/verify", controller.verifyTwoFactorAuth);
}

module.exports = userRoutes;
