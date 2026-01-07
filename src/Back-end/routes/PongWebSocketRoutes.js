const { roomManager } = require("../game/PongRoomManager");
const time = require("../utils/time");

const green = "\x1b[32m";
const reset = "\x1b[0m";
const bold = "\x1b[1m";

async function pongWebSocketRoutes(fastify) {
  fastify.get("/ws/pong", { websocket: true }, (connection, req) => {

    const token = req.query.token;
    if (!token) {
      connection.close(4001, "Authentication required");
      console.error(
        `${time()} [ERROR] Pong WebSocket connection without token`
      );
      return;
    }

    let user;
    try {
      user = fastify.jwt.verify(token);
    } catch (error) {
      connection.close(4002, "Invalid token");
      console.error(
        `${time()} [ERROR] Invalid Pong WebSocket token:`,
        error.message
      );
      return;
    }

    const userId = user.id;
    const socket = connection;


    socket.userId = userId;

    console.log(
      `${time()} ${green}${bold}[PONG]${reset} ${bold}User ${userId} (${
        user.username
      }) connected to Pong game${reset}`
    );

    socket.on("message", (msg) => {
      try {
        const data = JSON.parse(msg.toString());

        if (data.type === "join") {
          // Regular matchmaking
          roomManager.setUsenames( {socket : socket, username: data.username}) ;
          roomManager.handleJoin(socket);
        } else if (data.type === "join_tournament") {
          // Tournament match
          roomManager.setUsenames( {socket : socket, username: data.username}) ;
          const { matchId, isPlayer1 } = data;
          if (matchId !== undefined) {
            roomManager.handleTournamentJoin(socket, matchId, isPlayer1);
          }
        } else if (data.type === "join_challenge") {
          // Challenge match
          roomManager.setUsenames( {socket : socket, username: data.username}) ;
          const { challengeId, challengerId, challengedId } = data;
          console.log(
            `${time()} [PONG] Player ${userId} joining challenge: ${challengeId}, challenger: ${challengerId}, challenged: ${challengedId}`
          );
          if (challengeId && challengerId && challengedId) {
            roomManager.handleChallengeJoin(
              socket,
              challengeId,
              challengerId,
              challengedId
            );
          } else {
            console.error(`${time()} [PONG] Invalid challenge data:`, data);
          }
        } else if (data.type === "move") {

          const room = roomManager.getRoom(socket);
          if (room) {
            room.updatePaddle(socket, data.y);
          }
        }
      } catch (e) {
        console.error(`${time()} [ERROR] Pong WebSocket message error:`, e);
      }
    });

    socket.on("close", () => {
      console.log(
        `${time()} ${green}${bold}[PONG]${reset} ${bold}User ${userId} disconnected from Pong game${reset}`
      );
      roomManager.handleDisconnect(socket);
    });

    socket.on("error", (error) => {
      console.error(
        `${time()} [ERROR] Pong WebSocket error for user ${userId}:`,
        error
      );
    });
  });
}

module.exports = pongWebSocketRoutes;
