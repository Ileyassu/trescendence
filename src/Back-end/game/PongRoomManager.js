// PongRoomManager.js - Converted from ES modules to CommonJS
const { PongGameRoom } = require('./PongGameRoom');

class PongRoomManager {
  constructor() {
    this.waitingPlayer = null;
    // Map to track socket -> room
    this.activeRooms = new Map();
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
    }

    if (this.waitingPlayer === socket) {
      console.log("❌ Waiting player disconnected");
      this.waitingPlayer = null;
    }
  }
}

// Export singleton instance
const roomManager = new PongRoomManager();
module.exports = { roomManager, PongRoomManager };
