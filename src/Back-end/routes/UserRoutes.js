const controller = require("../controllers/UserController");

async function userRoutes(fastify) {
  // main route (test)
  fastify.get("/", controller.getMain);

  // get all users
  fastify.get(
    "/users",
    { preHandler: [fastify.authenticate] },
    controller.getAllUsers
  );

  // get users by username query
  fastify.get(
    "/users/search",
    { preHandler: [fastify.authenticate] },
    controller.searchUsersByUsername
  );

  // get user by id
  fastify.get(
    "/users/:id",
    { preHandler: [fastify.authenticate] },
    controller.getUserById
  );

  // delete user by id
  fastify.delete(
    "/users/:id",
    { preHandler: [fastify.authenticate] },
    controller.deleteUser
  );

  // register new user
  fastify.post(
    "/auth/register",
    { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } },
    controller.createUser
  );

  // login user
  fastify.post(
    "/auth/login",
    { config: { rateLimit: { max: 5, timeWindow: "1 minute" } } },
    controller.loginUser
  );

  // google oauth2 login
  fastify.get(
    "/login/auth/google/callback",
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    controller.googleLogin
  );

  // 42 Intra oauth2 login
  fastify.get(
    "/login/auth/42/callback",
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    controller.intraLogin
  );

  // github oauth2 login
  fastify.get(
    "/login/auth/github/callback",
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    controller.githubLogin
  );

  // update user password
  fastify.put(
    "/users/:id/update-password",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserPassword
  );

  // update user username
  fastify.put(
    "/users/:id/update-username",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserUsername
  );

  // update user email
  fastify.put(
    "/users/:id/update-email",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserEmail
  );

  // update user image
  fastify.put(
    "/users/:id/update-image",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserImage
  );

  // get user image
  fastify.get(
    "/users/:id/image",
    { preHandler: [fastify.authenticate] },
    controller.getUserImage
  );

  // remove user image
  fastify.delete(
    "/users/:id/image",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.deleteUserImage
  );

  // update user bio
  fastify.put(
    "/users/:id/update-bio",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserBio
  );

  // update user social links
  fastify.put(
    "/users/:id/update-social-links",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 5, timeWindow: "1 minute" } },
    },
    controller.updateUserSocialLinks
  );

  // follow user
  fastify.post(
    "/users/:id/follow",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
    },
    controller.followUser
  );

  // unfollow user
  fastify.post(
    "/users/:id/unfollow",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
    },
    controller.unfollowUser
  );

  // get followers
  fastify.get(
    "/users/:id/followers",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 20, timeWindow: "1 minute" } },
    },
    controller.getFollowers
  );

  // get following
  fastify.get(
    "/users/:id/following",
    { preHandler: [fastify.authenticate] },
    controller.getFollowing
  );

  // check if following user
  fastify.get(
    "/users/:id/is-following",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 20, timeWindow: "1 minute" } },
    },
    controller.isFollowing
  );

  // block user
  fastify.post(
    "/users/:id/block",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
    },
    controller.blockUser
  );

  // unblock user
  fastify.post(
    "/users/:id/unblock",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
    },
    controller.unblockUser
  );

  // setup 2FA (generate QR code without enabling)
  fastify.get(
    "/users/:id/2fa/setup",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 20, timeWindow: "5 minutes" } },
    },
    controller.setupTwoFactorAuth
  );

  // enable 2FA
  fastify.post(
    "/users/:id/2fa/enable",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 20, timeWindow: "5 minutes" } },
    },
    controller.enableTwoFactorAuth
  );

  // disable 2FA
  fastify.post(
    "/users/:id/2fa/disable",
    {
      preHandler: [fastify.authenticate],
      config: { rateLimit: { max: 10, timeWindow: "5 minutes" } },
    },
    controller.disableTwoFactorAuth
  );

  // verify 2FA (no auth needed - this is part of login)
  fastify.post(
    "/users/:id/2fa/verify",
    { config: { rateLimit: { max: 10, timeWindow: "1 minute" } } },
    controller.verifyTwoFactorAuth
  );
}

module.exports = userRoutes;
