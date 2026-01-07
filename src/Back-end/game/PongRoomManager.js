const { PongGameRoom } = require("./PongGameRoom");

class PongRoomManager {
  constructor() {
    this.waitingPlayer = null;
    this.usenames = new Map();
    this.activeRooms = new Map();

    this.tournamentRooms = new Map();

    this.challengeRooms = new Map();
  }
  setUsenames(data) {
    if (!data || !data.socket || !data.username)
    {
      console.error("Invalid data for setting username");
      return;
    }
    this.usenames.set(data.socket, data.username);
  }
  handleJoin(socket) {
    if (this.waitingPlayer) {
      if (this.waitingPlayer === socket) return;

      console.log("⚡ Pong match found! Pairing players...");
      const username1 = this.usenames.get(this.waitingPlayer) || "Player1";
      const username2 = this.usenames.get(socket) || "Player2";
      const room = new PongGameRoom(this.waitingPlayer, socket, username1, username2);

      this.activeRooms.set(this.waitingPlayer, room);
      this.activeRooms.set(socket, room);

      this.waitingPlayer = null;
    } else {
      this.waitingPlayer = socket;
      console.log("👤 Player waiting for opponent...");
    }
  }

  handleTournamentJoin(socket, matchId, isPlayer1) {
    let matchRoom = this.tournamentRooms.get(matchId);

    if (!matchRoom) {
      matchRoom = {
        matchId,
        player1Socket: null,
        player2Socket: null,
        room: null,
      };
      this.tournamentRooms.set(matchId, matchRoom);
    }

    if (isPlayer1) {
      matchRoom.player1Socket = socket;
      console.log(`👤 Tournament match ${matchId}: Player 1 joined`);
    } else {
      matchRoom.player2Socket = socket;
      console.log(`👤 Tournament match ${matchId}: Player 2 joined`);
    }

    if (matchRoom.player1Socket && matchRoom.player2Socket) {
      console.log(`⚡ Tournament match ${matchId} ready! Starting game...`);

      const username1 = this.usenames.get(matchRoom.player1Socket) || "Player1";
      const username2 = this.usenames.get(matchRoom.player2Socket) || "Player2";
      const room = new PongGameRoom(matchRoom.player1Socket, matchRoom.player2Socket, username1, username2);

      room.matchId = matchId;
      room.isTournament = true;
      matchRoom.room = room;

      this.activeRooms.set(matchRoom.player1Socket, room);
      this.activeRooms.set(matchRoom.player2Socket, room);
    } else {
      socket.send(
        JSON.stringify({
          type: "waiting",
          message: "Waiting for opponent to join tournament match...",
        })
      );
    }
  }

  handleChallengeJoin(socket, challengeId, challengerId, challengedId) {
    const playerId = socket.userId;
    let challengeRoom = this.challengeRooms.get(challengeId);

    if (!challengeRoom) {
      challengeRoom = {
        challengeId,
        player1Socket: null,
        player2Socket: null,
        room: null,
        player1Id: challengerId,
        player2Id: challengedId,
      };
      this.challengeRooms.set(challengeId, challengeRoom);
    }

    if (playerId === challengerId) {
      challengeRoom.player1Socket = socket;
      console.log(
        `👤 Challenge ${challengeId}: Challenger (${playerId}) joined`
      );
    } else if (playerId === challengedId) {
      challengeRoom.player2Socket = socket;
      console.log(
        `👤 Challenge ${challengeId}: Challenged player (${playerId}) joined`
      );
    } else {
      socket.send(
        JSON.stringify({
          type: "error",
          code: "UNAUTHORIZED",
          message: "You are not part of this challenge",
        })
      );
      return;
    }

    if (challengeRoom.player1Socket && challengeRoom.player2Socket) {
      console.log(`⚡ Challenge ${challengeId} ready! Starting game...`);

      const username1 = this.usenames.get(challengeRoom.player1Socket) || "Player1";
      const username2 = this.usenames.get(challengeRoom.player2Socket) || "Player2";
      const room = new PongGameRoom(challengeRoom.player1Socket, challengeRoom.player2Socket, username1, username2);

      room.challengeId = challengeId;
      room.isChallenge = true;
      challengeRoom.room = room;

      this.activeRooms.set(challengeRoom.player1Socket, room);
      this.activeRooms.set(challengeRoom.player2Socket, room);
    } else {
      socket.send(
        JSON.stringify({
          type: "waiting",
          message: "Waiting for opponent to join the challenge...",
        })
      );
    }
  }

  getRoom(socket) {
    return this.activeRooms.get(socket);
  }

  handleDisconnect(socket) {
    const room = this.activeRooms.get(socket);
    if (room) {
      console.log("❌ Player disconnected from active game");

      // End the game with the disconnected player as loser
      room.handlePlayerDisconnect(socket);

      this.activeRooms.delete(room.left);
      this.activeRooms.delete(room.right);

      if (room.isTournament && room.matchId) {
        this.tournamentRooms.delete(room.matchId);
      }

      if (room.isChallenge && room.challengeId) {
        this.challengeRooms.delete(room.challengeId);
      }
    }

    if (this.waitingPlayer === socket) {
      console.log("❌ Waiting player disconnected");
      this.waitingPlayer = null;
    }

    for (const [matchId, matchRoom] of this.tournamentRooms.entries()) {
      if (matchRoom.player1Socket === socket) {
        matchRoom.player1Socket = null;
        if (!matchRoom.room) this.tournamentRooms.delete(matchId);
      }
      if (matchRoom.player2Socket === socket) {
        matchRoom.player2Socket = null;
        if (!matchRoom.room) this.tournamentRooms.delete(matchId);
      }
    }

    for (const [challengeId, challengeRoom] of this.challengeRooms.entries()) {
      if (challengeRoom.player1Socket === socket) {
        challengeRoom.player1Socket = null;
        if (!challengeRoom.room) this.challengeRooms.delete(challengeId);
      }
      if (challengeRoom.player2Socket === socket) {
        challengeRoom.player2Socket = null;
        if (!challengeRoom.room) this.challengeRooms.delete(challengeId);
      }
    }
  }
}

const roomManager = new PongRoomManager();
module.exports = { roomManager, PongRoomManager };
