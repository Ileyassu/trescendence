const controller = require("../controllers/UserController");

async function userRoutes(fastify) {
  
  fastify.get("/", controller.getMain);

  
  fastify.get(
    "/users",
    { preHandler: [fastify.authenticate] },
    controller.getAllUsers
  );

  
  fastify.get(
    "/users/top-players",
    { preHandler: [fastify.authenticate] },
    controller.getTopPlayers
  );

  
  fastify.get(
    "/users/search",
    { preHandler: [fastify.authenticate] },
    controller.searchUsersByUsername
  );

  
  fastify.get(
    "/users/:id",
    { preHandler: [fastify.authenticate] },
    controller.getUserById
  );

  
  fastify.delete(
    "/users/:id",
    { preHandler: [fastify.authenticate] },
    controller.deleteUser
  );

  
  fastify.post(
    "/auth/register",
    { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } },
    controller.createUser
  );

  
  fastify.post(
    "/auth/login",
    { config: { rateLimit: { max: 20, timeWindow: "1 minute" } } },
    controller.loginUser
  );

  
  fastify.get(
    "/login/auth/google/callback",
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    controller.googleLogin
  );

  
  fastify.get(
    "/login/auth/42/callback",
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    controller.intraLogin
  );

  
  fastify.get(
    "/login/auth/github/callback",
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    controller.githubLogin
  );

  
  fastify.put(
    "/users/:id/update-password",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserPassword
  );

  
  fastify.put(
    "/users/:id/update-username",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserUsername
  );

  
  fastify.put(
    "/users/:id/update-email",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserEmail
  );

  
  fastify.put(
    "/users/:id/update-image",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserImage
  );

  
  fastify.get(
    "/users/:id/image",
    { preHandler: [fastify.authenticate] },
    controller.getUserImage
  );

  
  fastify.delete(
    "/users/:id/image",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.deleteUserImage
  );

  
  fastify.put(
    "/users/:id/update-bio",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserBio
  );

  
  fastify.put(
    "/users/:id/update-social-links",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserSocialLinks
  );

  
  fastify.post(
    "/users/:id/follow",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 50, timeWindow: "1 minute" } },
    },
    controller.followUser
  );

  
  fastify.post(
    "/users/:id/unfollow",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 50, timeWindow: "1 minute" } },
    },
    controller.unfollowUser
  );

  
  fastify.get(
    "/users/:id/followers",
    { preHandler: [fastify.authenticate] },
    controller.getFollowers
  );

  
  fastify.get(
    "/users/:id/following",
    { preHandler: [fastify.authenticate] },
    controller.getFollowing
  );

  
  fastify.get(
    "/users/:id/is-following",
    { preHandler: [fastify.authenticate] },
    controller.isFollowing
  );

  
  fastify.post(
    "/users/:id/block",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 30, timeWindow: "1 minute" } },
    },
    controller.blockUser
  );

  
  fastify.post(
    "/users/:id/unblock",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 30, timeWindow: "1 minute" } },
    },
    controller.unblockUser
  );

  
  fastify.get(
    "/users/:id/isblocked",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 100, timeWindow: "1 minute" } },
    },
    controller.isBlocked
  );

  
  fastify.get(
    "/users/:id/blockstatus",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 100, timeWindow: "1 minute" } },
    },
    controller.getBlockStatus
  );

  
  fastify.get(
    "/users/:id/2fa/setup",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 20, timeWindow: "5 minutes" } },
    },
    controller.setupTwoFactorAuth
  );

  
  fastify.post(
    "/users/:id/2fa/enable",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 20, timeWindow: "5 minutes" } },
    },
    controller.enableTwoFactorAuth
  );

  
  fastify.post(
    "/users/:id/2fa/disable",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 10, timeWindow: "5 minutes" } },
    },
    controller.disableTwoFactorAuth
  );

  
  fastify.post(
    "/users/:id/2fa/verify",
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    controller.verifyTwoFactorAuth
  );
}

module.exports = userRoutes;
