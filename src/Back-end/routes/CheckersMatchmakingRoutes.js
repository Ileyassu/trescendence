// Checkers Matchmaking WebSocket Routes
// This handles real-time matchmaking for checkers games

const matchmakingQueue = new Map(); // userId -> { socket, settings, timestamp }
const activeRooms = new Map(); // roomId -> { players, gameState, settings }

async function checkersMatchmakingRoutes(fastify) {
  fastify.register(async function (fastifyInstance) {
    fastifyInstance.get(
      "/checkers/matchmaking",
      { websocket: true },
      (connection, req) => {
        const { socket } = connection;
        let userId = null;

        socket.on("message", (rawMessage) => {
          try {
            const message = JSON.parse(rawMessage.toString());
            const { type, ...data } = message;

            switch (type) {
              case "auth":
                userId = data.userId;
                console.log(`🎮 Checkers player authenticated: ${userId}`);
                socket.send(JSON.stringify({ type: "authenticated", userId }));
                break;

              case "search_match":
                if (!userId) {
                  socket.send(
                    JSON.stringify({
                      type: "error",
                      message: "Not authenticated",
                    })
                  );
                  return;
                }
                handleSearchMatch(socket, userId, data.settings);
                break;

              case "cancel_search":
                if (!userId) return;
                handleCancelSearch(userId);
                socket.send(JSON.stringify({ type: "search_cancelled" }));
                break;

              case "player_move":
                if (!userId) return;
                handlePlayerMove(userId, data);
                break;

              case "resign":
                if (!userId) return;
                handleResign(userId, data.roomId);
                break;

              default:
                console.log(`Unknown message type: ${type}`);
            }
          } catch (error) {
            console.error(
              "Error processing checkers matchmaking message:",
              error
            );
            socket.send(
              JSON.stringify({ type: "error", message: error.message })
            );
          }
        });

        socket.on("close", () => {
          if (userId) {
            console.log(`🎮 Checkers player disconnected: ${userId}`);
            matchmakingQueue.delete(userId);
            handleDisconnect(userId);
          }
        });
      }
    );
  });
}

function handleSearchMatch(socket, userId, settings) {
  // Add to queue
  matchmakingQueue.set(userId, { socket, settings, timestamp: Date.now() });

  const position = matchmakingQueue.size;
  socket.send(
    JSON.stringify({
      type: "queue_joined",
      position,
      settings,
      timestamp: Date.now(),
    })
  );

  console.log(`🔍 ${userId} searching for checkers match (Queue: ${position})`);

  // Try to find a match
  tryMatchmaking(settings);
}

function tryMatchmaking(settings) {
  const queueArray = Array.from(matchmakingQueue.entries());

  // Need at least 2 players
  if (queueArray.length < 2) return;

  // Find matching players with same settings
  const settingsKey = JSON.stringify(settings);
  const matchingPlayers = queueArray.filter(
    ([_, data]) => JSON.stringify(data.settings) === settingsKey
  );

  if (matchingPlayers.length >= 2) {
    const [player1Entry, player2Entry] = matchingPlayers.slice(0, 2);
    const [userId1, data1] = player1Entry;
    const [userId2, data2] = player2Entry;

    // Remove from queue
    matchmakingQueue.delete(userId1);
    matchmakingQueue.delete(userId2);

    // Create match
    createMatch(userId1, data1.socket, userId2, data2.socket, settings);
  }
}

function createMatch(userId1, socket1, userId2, socket2, settings) {
  const roomId = `room_${Date.now()}_${Math.random()
    .toString(36)
    .substr(2, 9)}`;
  const player1IsRed = Math.random() < 0.5;

  const matchData = {
    roomId,
    player1: {
      userId: userId1,
      socket: socket1,
      color: player1IsRed ? "red" : "blue",
    },
    player2: {
      userId: userId2,
      socket: socket2,
      color: player1IsRed ? "blue" : "red",
    },
    settings,
    createdAt: Date.now(),
  };

  activeRooms.set(roomId, matchData);

  // Notify both players
  const match1Data = {
    type: "match_found",
    roomId,
    color: matchData.player1.color,
    opponent: { userId: userId2 },
    settings,
  };

  const match2Data = {
    type: "match_found",
    roomId,
    color: matchData.player2.color,
    opponent: { userId: userId1 },
    settings,
  };

  socket1.send(JSON.stringify(match1Data));
  socket2.send(JSON.stringify(match2Data));

  console.log(
    `✅ Checkers match created: ${roomId} (${userId1} vs ${userId2})`
  );
}

function handleCancelSearch(userId) {
  matchmakingQueue.delete(userId);
  console.log(`❌ ${userId} cancelled checkers search`);
}

function handlePlayerMove(userId, data) {
  const { roomId, move } = data;
  const room = activeRooms.get(roomId);

  if (!room) {
    console.error(`Room ${roomId} not found`);
    return;
  }

  // Broadcast move to both players
  const moveData = {
    type: "player_move",
    move,
    by:
      room.player1.userId === userId ? room.player1.color : room.player2.color,
    timestamp: Date.now(),
  };

  room.player1.socket.send(JSON.stringify(moveData));
  room.player2.socket.send(JSON.stringify(moveData));
}

function handleResign(userId, roomId) {
  const room = activeRooms.get(roomId);

  if (!room) return;

  const winnerId =
    room.player1.userId === userId ? room.player2.userId : room.player1.userId;
  const winnerColor =
    room.player1.userId === userId ? room.player2.color : room.player1.color;

  const gameEndData = {
    type: "game_end",
    winner: winnerColor,
    reason: "resignation",
    timestamp: Date.now(),
  };

  room.player1.socket.send(JSON.stringify(gameEndData));
  room.player2.socket.send(JSON.stringify(gameEndData));

  activeRooms.delete(roomId);
  console.log(`🏳️ ${userId} resigned from ${roomId}`);
}

function handleDisconnect(userId) {
  // Find room with this player
  for (const [roomId, room] of activeRooms.entries()) {
    if (room.player1.userId === userId || room.player2.userId === userId) {
      const opponent =
        room.player1.userId === userId ? room.player2 : room.player1;

      opponent.socket.send(
        JSON.stringify({
          type: "opponent_disconnected",
          timestamp: Date.now(),
        })
      );

      activeRooms.delete(roomId);
      console.log(`🔌 Player ${userId} disconnected from ${roomId}`);
      break;
    }
  }
}

module.exports = checkersMatchmakingRoutes;
