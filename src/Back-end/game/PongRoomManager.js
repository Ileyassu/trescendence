// PongRoomManager.js - Converted from ES modules to CommonJS
const { PongGameRoom } = require("./PongGameRoom");

class PongRoomManager {
  constructor() {
    this.waitingPlayer = null;
    // Map to track socket -> room
    this.activeRooms = new Map();
    // Map for tournament match rooms: matchId -> { player1Socket, player2Socket, room }
    this.tournamentRooms = new Map();
  }

  handleJoin(socket) {
    if (this.waitingPlayer) {
      if (this.waitingPlayer === socket) return;

      console.log("⚡ Pong match found! Pairing players...");
      const room = new PongGameRoom(this.waitingPlayer, socket);

      // Save the room for both players so we can find it later
      this.activeRooms.set(this.waitingPlayer, room);
      this.activeRooms.set(socket, room);

      this.waitingPlayer = null;
    } else {
      this.waitingPlayer = socket;
      console.log("👤 Player waiting for opponent...");
    }
  }

  // Join a specific tournament match room
  handleTournamentJoin(socket, matchId, isPlayer1) {
    let matchRoom = this.tournamentRooms.get(matchId);

    if (!matchRoom) {
      // Create the tournament room entry
      matchRoom = {
        matchId,
        player1Socket: null,
        player2Socket: null,
        room: null,
      };
      this.tournamentRooms.set(matchId, matchRoom);
    }

    // Assign socket to correct position
    if (isPlayer1) {
      matchRoom.player1Socket = socket;
      console.log(`👤 Tournament match ${matchId}: Player 1 joined`);
    } else {
      matchRoom.player2Socket = socket;
      console.log(`👤 Tournament match ${matchId}: Player 2 joined`);
    }

    // Check if both players are ready
    if (matchRoom.player1Socket && matchRoom.player2Socket) {
      console.log(`⚡ Tournament match ${matchId} ready! Starting game...`);

      // Create the game room with player 1 on left, player 2 on right
      const room = new PongGameRoom(
        matchRoom.player1Socket,
        matchRoom.player2Socket
      );
      room.matchId = matchId;
      room.isTournament = true;
      matchRoom.room = room;

      // Track active rooms
      this.activeRooms.set(matchRoom.player1Socket, room);
      this.activeRooms.set(matchRoom.player2Socket, room);
    } else {
      // Notify the joined player they're waiting
      socket.send(
        JSON.stringify({
          type: "waiting",
          message: "Waiting for opponent to join tournament match...",
        })
      );
    }
  }

  // Helper to find the room
  getRoom(socket) {
    return this.activeRooms.get(socket);
  }

  handleDisconnect(socket) {
    // Check if player was in a game
    const room = this.activeRooms.get(socket);
    if (room) {
      console.log("❌ Player disconnected from active game");
      room.cleanup(); // Stop the game loop
      // Remove both players from the map
      this.activeRooms.delete(room.left);
      this.activeRooms.delete(room.right);

      // If it was a tournament match, clean up the tournament room entry
      if (room.isTournament && room.matchId) {
        this.tournamentRooms.delete(room.matchId);
      }
    }

    if (this.waitingPlayer === socket) {
      console.log("❌ Waiting player disconnected");
      this.waitingPlayer = null;
    }

    // Also check tournament rooms waiting state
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
  }
}

// Export singleton instance
const roomManager = new PongRoomManager();
module.exports = { roomManager, PongRoomManager };
