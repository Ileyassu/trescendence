const fs = require('fs');
const fastify = require('fastify')({
  logger: false,
  https: {
    key: fs.readFileSync('./certs/key.pem'),
    cert: fs.readFileSync('./certs/cert.pem')
  }
});
const jwt = require('@fastify/jwt');
const multipart = require('@fastify/multipart');
const cors = require('@fastify/cors');
const oauth2 = require('@fastify/oauth2');
const websocket = require('@fastify/websocket');
const dotenv = require('dotenv');

dotenv.config({ path: '../../.env', quiet: true });

const UserRoutes = require('./routes/userRoutes');
const ChatRoutes = require('./routes/ChatRoutes');
const GameRoutes = require('./routes/GameRoutes');
const os = require('os');

// Multipart configuration
fastify.register(multipart, {
  attachFieldsToBody: false,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5 MB limit
  }
});

// CORS configuration
fastify.register(cors, {
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
});

// JWT configuration
fastify.register(jwt, {
  secret: process.env.JWT_SECRET
});

// Authentication decorator
fastify.decorate('authenticate', async (req, reply) => {
  try {
    await req.jwtVerify();

  } catch (err) {
    if (err.message === 'Authorization token expired') {
      return reply.code(401).send({ error: 'Token expired, please login again' });
    }
    reply.code(401).send({ error: 'Unauthorized' });
  }
});

// Google OAuth2
fastify.register(oauth2, {
  name: 'googleOAuth2',
  credentials: {
    client: {
      id: process.env.GOOGLE_CLIENT_ID,
      secret: process.env.GOOGLE_CLIENT_SECRET
    },
    auth: oauth2.GOOGLE_CONFIGURATION
  },
  scope: ['profile', 'email'],
  startRedirectPath: '/login/auth/google',
  callbackUri: 'https://localhost:3000/login/auth/google/callback'
});

// 42 Intra OAuth2
fastify.register(oauth2, {
  name: '42IntraOAuth2',
  credentials: {
    client: {
      id: process.env.INTRA_CLIENT_ID,
      secret: process.env.INTRA_CLIENT_SECRET
    },
    auth: {
      authorizeHost: 'https://api.intra.42.fr',
      authorizePath: '/oauth/authorize',
      tokenHost: 'https://api.intra.42.fr',
      tokenPath: '/oauth/token'
    }
  },
  scope: ['public'],
  startRedirectPath: '/login/auth/42',
  callbackUri: 'https://localhost:3000/login/auth/42/callback'
});

// GitHub OAuth2
fastify.register(oauth2, {
  name: 'githubOAuth2',
  credentials: {
    client: {
      id: process.env.GITHUB_CLIENT_ID,
      secret: process.env.GITHUB_CLIENT_SECRET
    },
    auth: oauth2.GITHUB_CONFIGURATION
  },
  scope: ['user'],
  startRedirectPath: '/login/auth/github',
  callbackUri: 'https://localhost:3000/login/auth/github/callback'
});

// WebSocket support
fastify.register(websocket);

// Routes
fastify.register(UserRoutes);
fastify.register(ChatRoutes.chatRoutes);
fastify.register(ChatRoutes.chatWebSocketRoutes);
fastify.register(GameRoutes);

// Start server
fastify.listen({ port: 3000, host: '0.0.0.0' }, (err, address) => {
  if (err) throw err;
  const networkInterfaces = os.networkInterfaces();
  const addresses = Object.values(networkInterfaces)
    .flat()
    .filter(iface => iface.family === 'IPv4' && !iface.internal)
    .map(iface => iface.address);

  console.log(`Server running on\nLocal: ${address}\nNetwork: ${address.split(':')[0]}://${addresses}:${address.split(':').pop()}`);
});
