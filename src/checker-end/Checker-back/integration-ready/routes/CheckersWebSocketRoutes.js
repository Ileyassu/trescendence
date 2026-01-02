const time = require('../utils/time');

const green = '\x1b[32m';
const reset = '\x1b[0m';
const bold = '\x1b[1m';

// Note: This will need to connect to your existing matchmaking server
// Or integrate the matchmaking logic directly into the Backend
async function checkersWebSocketRoutes(fastify) {
	fastify.get('/ws/checkers', { websocket: true }, (connection, req) => {
		// Verify JWT token from query parameter
		const token = req.query.token;
		if (!token) {
			connection.close(4001, 'Authentication required');
			console.error(`${time()} [ERROR] Checkers WebSocket connection without token`);
			return;
		}

		let user;
		try {
			user = fastify.jwt.verify(token);
		} catch (error) {
			connection.close(4002, 'Invalid token');
			console.error(`${time()} [ERROR] Invalid Checkers WebSocket token:`, error.message);
			return;
		}

		const userId = user.id;
		const socket = connection;

		// Attach userId to socket
		socket.userId = userId;

		console.log(`${time()} ${green}${bold}[CHECKERS]${reset} ${bold}User ${userId} (${user.username}) connected to Checkers game${reset}`);

		socket.on('message', (msg) => {
			try {
				const data = JSON.parse(msg.toString());

				// TODO: Integrate with your matchmaking server logic
				// You can either:
				// 1. Proxy messages to your matchmaking server (port 3003)
				// 2. Import the matchmaking logic directly here

				if (data.type === 'search_match') {
					// Forward to matchmaking server or handle locally
					console.log(`${time()} ${green}[CHECKERS]${reset} User ${userId} searching for match`, data.settings);
				} else if (data.type === 'move') {
					// Handle game move
					console.log(`${time()} ${green}[CHECKERS]${reset} User ${userId} made move`, data);
				} else if (data.type === 'cancel_search') {
					console.log(`${time()} ${green}[CHECKERS]${reset} User ${userId} cancelled search`);
				}

			} catch (e) {
				console.error(`${time()} [ERROR] Checkers WebSocket message error:`, e);
			}
		});

		socket.on('close', () => {
			console.log(`${time()} ${green}${bold}[CHECKERS]${reset} ${bold}User ${userId} disconnected from Checkers game${reset}`);
			// TODO: Handle disconnect - remove from queue/game
		});

		socket.on('error', (error) => {
			console.error(`${time()} [ERROR] Checkers WebSocket error for user ${userId}:`, error);
		});
	});
}

module.exports = checkersWebSocketRoutes;
