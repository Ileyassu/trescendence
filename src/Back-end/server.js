const fs = require("fs");
const fastify = require("fastify")({
  logger: false,
  https: {
    key: fs.readFileSync("./certs/void-space.test-key.pem"),
    cert: fs.readFileSync("./certs/void-space.test.pem"),
  },
});
const jwt = require("@fastify/jwt");
const multipart = require("@fastify/multipart");
const cors = require("@fastify/cors");
const oauth2 = require("@fastify/oauth2");
const websocket = require("@fastify/websocket");
const rateLimit = require("@fastify/rate-limit");
const dotenv = require("dotenv");

dotenv.config({ quiet: true });

const UserRoutes = require("./routes/UserRoutes");
const ChatRoutes = require("./routes/ChatRoutes");
const PongRoutes = require("./routes/PongRoutes");
const PongWebSocketRoutes = require("./routes/PongWebSocketRoutes");
const CheckersRoutes = require("./routes/CheckersRoutes");
const CheckersMatchmakingRoutes = require("./routes/CheckersMatchmakingRoutes");
const NotificationRoutes = require("./routes/NotificationRoutes");
const TournamentRoutes = require("./routes/TournamentRoutes");
const { globalErrorHandler } = require("./utils/errorHandler");
const os = require("os");

// headers
fastify.addHook("onSend", async (_request, reply) => {
  reply.header(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      `connect-src 'self' ${process.env.WS_URL || "wss://localhost:3000"}`,
      "frame-ancestors 'none'",
      "base-uri 'self'",
    ].join("; ")
  );
  reply.header(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains"
  );
});

// Multipart configuration
fastify.register(multipart, {
  attachFieldsToBody: false,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB limit
  },
});

fastify.register(rateLimit, {
  max: 500,
  timeWindow: "1 minute",
  skipOnError: true,
  allowList: (req) => {
    // Exempt image and follower endpoints from strict rate limiting
    return (
      req.url.includes("/image") ||
      req.url.includes("/followers") ||
      req.url.includes("/following") ||
      req.url.includes("/is-following")
    );
  },
});

// CORS configuration
fastify.register(cors, {
  origin: ["http://localhost:5173", "https://localhost:5173"],
  methods: ["GET", "POST", "PUT", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
});

// JWT configuration
if (!process.env.JWT_SECRET) {
  console.error(
    "FATAL ERROR: JWT_SECRET is not defined in environment variables!"
  );
  process.exit(1);
}

fastify.register(jwt, {
  secret: process.env.JWT_SECRET,
});

// Authentication decorator
fastify.decorate("authenticate", async (req, reply) => {
  await req.jwtVerify();
});

// Google OAuth2
fastify.register(oauth2, {
  name: "googleOAuth2",
  credentials: {
    client: {
      id: process.env.GOOGLE_CLIENT_ID,
      secret: process.env.GOOGLE_CLIENT_SECRET,
    },
    auth: oauth2.GOOGLE_CONFIGURATION,
  },
  scope: ["profile", "email"],
  startRedirectPath: "/login/auth/google",
  callbackUri: "https://localhost:3000/login/auth/google/callback",
});

// 42 Intra OAuth2
fastify.register(oauth2, {
  name: "42IntraOAuth2",
  credentials: {
    client: {
      id: process.env.INTRA_CLIENT_ID,
      secret: process.env.INTRA_CLIENT_SECRET,
    },
    auth: {
      authorizeHost: "https://api.intra.42.fr",
      authorizePath: "/oauth/authorize",
      tokenHost: "https://api.intra.42.fr",
      tokenPath: "/oauth/token",
    },
  },
  scope: ["public"],
  startRedirectPath: "/login/auth/42",
  callbackUri: "https://localhost:3000/login/auth/42/callback",
});

// GitHub OAuth2
fastify.register(oauth2, {
  name: "githubOAuth2",
  credentials: {
    client: {
      id: process.env.GITHUB_CLIENT_ID,
      secret: process.env.GITHUB_CLIENT_SECRET,
    },
    auth: oauth2.GITHUB_CONFIGURATION,
  },
  scope: ["user"],
  startRedirectPath: "/login/auth/github",
  callbackUri: "https://localhost:3000/login/auth/github/callback",
});

// WebSocket support
fastify.register(websocket);

// Global error handler
fastify.setErrorHandler(globalErrorHandler);

// Routes
fastify.register(UserRoutes);
fastify.register(ChatRoutes.chatRoutes);
fastify.register(ChatRoutes.chatWebSocketRoutes);
fastify.register(NotificationRoutes.notificationRoutes);
fastify.register(NotificationRoutes.notificationWebSocketRoutes);
fastify.register(PongRoutes);
fastify.register(PongWebSocketRoutes);
fastify.register(CheckersRoutes);
fastify.register(CheckersMatchmakingRoutes);
fastify.register(TournamentRoutes, { prefix: "/tournaments" });

// Start server
fastify.listen({ port: 3000, host: "0.0.0.0" }, (err, address) => {
  if (err) throw err;
  const networkInterfaces = os.networkInterfaces();
  const addresses = Object.values(networkInterfaces)
    .flat()
    .filter((iface) => iface.family === "IPv4" && !iface.internal)
    .map((iface) => iface.address);

  console.log(
    `🚀 Server running on\n✨ \x1b[1m\x1b[34mLocal:\x1b[0m ${address}\n🌐 \x1b[1m\x1b[32mNetwork:\x1b[0m ${
      address.split(":")[0]
    }://${addresses}:${address.split(":").pop()}`
  );
});
