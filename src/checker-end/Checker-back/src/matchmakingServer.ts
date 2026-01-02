import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifySocketIO from 'fastify-socket.io';
import { Server as SocketServer, Socket } from 'socket.io';
import { MatchmakingService } from './services/MatchmakingService.js';
import { GameService } from './services/GameService.js';
interface GameSettings {
  variant: 'american' | 'international' | 'turkish';
  timerMinutes?: number;
}
interface MoveData {
  from: { x: number; z: number };
  to: { x: number; z: number };
}
const fastify = Fastify({ logger: false });
const PORT = process.env.PORT || 3003;
declare module 'fastify' {
  interface FastifyInstance {
    io: SocketServer;
  }
}
const matchmakingService = new MatchmakingService();
const gameService = new GameService();
const userIdToSocketId = new Map<string, string>();
const socketIdToUserId = new Map<string, string>();
const userIdToRoomId = new Map<string, string>();
fastify.get('/health', async () => ({
  status: 'ok',
  uptime: process.uptime(),
  activeRooms: gameService.getAllRooms().length,
  queueStats: matchmakingService.getQueueStats()
}));
fastify.get('/stats', async () => {
  const gameStats = gameService.getStats();
  const queueStatus = matchmakingService.getQueuesStatus();
  const allRooms = gameService.getAllRooms();
  return {
    ...gameStats,
    queues: queueStatus,
    rooms: allRooms.map(room => ({
      roomId: room.roomId,
      redUserId: room.players.red.userId,
      blueUserId: room.players.blue.userId,
      redConnected: room.players.red.connected,
      blueConnected: room.players.blue.connected,
      gameStarted: room.gameStarted,
      gameEnded: room.gameEnded,
      moveCount: room.gameState.moveCount
    }))
  };
});
function setupSocketHandlers() {
  const io = fastify.io;
  if (!io) {
    console.error('❌ Socket.IO not initialized!');
    process.exit(1);
  }
  io.use((socket: Socket, next: (err?: Error) => void) => {
    const userId = socket.handshake.auth?.userId;
    if (!userId) {
      return next(new Error('Missing userId in auth'));
    }
    userIdToSocketId.set(userId, socket.id);
    socketIdToUserId.set(socket.id, userId);
    console.log(`Guest connected: ${userId} (${socket.id})`);
    next();
  });
  io.on('connection', (socket: Socket) => {
    const userId = socket.handshake.auth?.userId;
    if (!userId) {
      socket.disconnect();
      return;
    }
    socket.on('search_match', (settings: GameSettings) => {
      console.log(`🔍 ${userId} searching for match:`, settings);
      const { position, hash } = matchmakingService.addToQueue(socket, userId, settings);
      socket.emit('queue_joined', { position, settings, timestamp: Date.now() });
      setImmediate(() => {
        if (matchmakingService.hasEnoughPlayersForMatch(hash)) {
          const pair = matchmakingService.findMatchPair(hash);
          if (pair) {
            handleMatchFound(io, pair.player1, pair.player2, settings);
          }
        }
      });
    });
    socket.on('cancel_search', () => {
      const removed = matchmakingService.removeFromQueue(userId);
      if (removed) {
        socket.emit('search_cancelled');
        console.log(`❌ ${userId} cancelled search`);
      }
    });
    socket.on('player_move', async (data: { roomId: string; move: MoveData }) => {
      handlePlayerMove(io, socket, userId, data);
    });
    socket.on('resign', (data: { roomId: string }) => {
      handleResign(io, userId, data.roomId);
    });
    socket.on('rejoin_room', async (data: { roomId: string }) => {
      handleRejoin(io, socket, userId, data.roomId);
    });
    socket.on('disconnect', () => {
      handleDisconnect(io, userId);
    });
    socket.on('ping', () => {
      socket.emit('pong');
    });
  });
}
function handleMatchFound(
  io: SocketServer,
  player1: any,
  player2: any,
  settings: GameSettings
) {
  console.log(`🎮 Match found: ${player1.userId} vs ${player2.userId}`);
  const room = gameService.createRoom(
    { userId: player1.userId, socketId: player1.socketId, socket: player1.socket },
    { userId: player2.userId, socketId: player2.socketId, socket: player2.socket },
    settings
  );
  userIdToRoomId.set(room.players.red.userId, room.roomId);
  userIdToRoomId.set(room.players.blue.userId, room.roomId);
  player1.socket.emit('match_found', {
    roomId: room.roomId,
    color: room.players.red.userId === player1.userId ? 'red' : 'blue',
    settings: room.settings,
    gameState: room.gameState,
    opponent: {
      socketId: player2.socketId,
      userId: player2.userId
    },
    timestamp: Date.now()
  });
  player2.socket.emit('match_found', {
    roomId: room.roomId,
    color: room.players.blue.userId === player2.userId ? 'blue' : 'red',
    settings: room.settings,
    gameState: room.gameState,
    opponent: {
      socketId: player1.socketId,
      userId: player1.userId
    },
    timestamp: Date.now()
  });
  setTimeout(() => {
    if (gameService.roomExists(room.roomId)) {
      const updatedRoom = gameService.getRoom(room.roomId)!;
      updatedRoom.gameStarted = true;
      updatedRoom.gameState.lastMoveAt = Date.now();
      io.to(room.roomId).emit('game_start', {
        roomId: room.roomId,
        gameState: updatedRoom.gameState,
        timestamp: Date.now()
      });
      console.log(`🚀 Game started: ${room.roomId}`);
      if (settings.timerMinutes && settings.timerMinutes > 0) {
        startGameTimer(io, updatedRoom);
      }
    }
  }, 2000);
}
function startGameTimer(io: SocketServer, room: any) {
  if (!room.gameState.timers) {
    console.warn('⚠️ No timers in game state');
    return;
  }
  console.log(`⏱️ Starting timer for room ${room.roomId}`);
  let lastUpdate = Date.now();
  room.timerInterval = setInterval(() => {
    if (room.gameEnded) {
      clearInterval(room.timerInterval);
      return;
    }
    const now = Date.now();
    const elapsed = (now - lastUpdate) / 1000;
    lastUpdate = now;
    const currentPlayer = room.gameState.currentPlayer;
    if (currentPlayer === 'red') {
      room.gameState.timers.red = Math.max(0, room.gameState.timers.red - elapsed);
      if (room.gameState.timers.red <= 0) {
        handleTimeout(io, room, 'red');
        clearInterval(room.timerInterval);
        return;
      }
    } else {
      room.gameState.timers.blue = Math.max(0, room.gameState.timers.blue - elapsed);
      if (room.gameState.timers.blue <= 0) {
        handleTimeout(io, room, 'blue');
        clearInterval(room.timerInterval);
        return;
      }
    }
    io.to(room.roomId).emit('timer_update', {
      timers: {
        red: room.gameState.timers.red,
        blue: room.gameState.timers.blue
      },
      currentPlayer: room.gameState.currentPlayer
    });
  }, 1000);
}
function handleTimeout(io: SocketServer, room: any, timedOutPlayer: 'red' | 'blue') {
  const winner = timedOutPlayer === 'red' ? 'blue' : 'red';
  gameService.endGame(room, winner, 'timeout');
  io.to(room.roomId).emit('game_end', {
    winner,
    reason: 'timeout',
    finalScore: room.gameState.score,
    capturedPieces: room.gameState.capturedPieces
  });
  console.log(`⏰ ${timedOutPlayer} ran out of time in room ${room.roomId}`);
}
function handlePlayerMove(
  io: SocketServer,
  socket: Socket,
  userId: string,
  data: { roomId: string; move: MoveData }
) {
  const room = gameService.getRoom(data.roomId);
  if (!room || room.gameEnded) {
    socket.emit('move_rejected', { reason: 'Room not found or game ended' });
    return;
  }
  let playerColor: 'red' | 'blue' | null = null;
  if (room.players.red.userId === userId) playerColor = 'red';
  if (room.players.blue.userId === userId) playerColor = 'blue';
  if (!playerColor) {
    socket.emit('move_rejected', { reason: 'Not in this room' });
    return;
  }
  if (room.gameState.currentPlayer !== playerColor) {
    socket.emit('move_rejected', { reason: 'Not your turn' });
    return;
  }
  const mustCapture = gameService.hasAvailableCaptures(room, playerColor);
  const isCapture = Math.abs(data.move.to.x - data.move.from.x) === 2 ||
                    Math.abs(data.move.to.z - data.move.from.z) === 2;
  if (mustCapture && !isCapture) {
    socket.emit('move_rejected', { reason: 'Must capture when captures are available' });
    return;
  }
  const moveResult = gameService.applyMove(room, data.move, playerColor);
  if (!moveResult.success) {
    socket.emit('move_rejected', { reason: moveResult.reason || 'Invalid move' });
    return;
  }
  io.to(data.roomId).emit('move_made', {
    moveId: `${data.roomId}-${room.gameState.moveCount}`,
    move: data.move,
    movedBy: playerColor,
    gameState: room.gameState,
    timestamp: Date.now()
  });
  console.log(`♟️ Move: ${playerColor} (${userId}) - ${JSON.stringify(data.move)}`);
  const winner = gameService.checkWinner(room);
  if (winner) {
    gameService.endGame(room, winner, 'checkmate');
    if (room.timerInterval) {
      clearInterval(room.timerInterval);
    }
    io.to(data.roomId).emit('game_end', {
      winner,
      reason: 'checkmate',
      finalScore: room.gameState.score,
      capturedPieces: room.gameState.capturedPieces
    });
  }
}
function handleResign(io: SocketServer, userId: string, roomId: string) {
  const room = gameService.getRoom(roomId);
  if (!room || room.gameEnded) return;
  let playerColor: 'red' | 'blue' | null = null;
  if (room.players.red.userId === userId) playerColor = 'red';
  if (room.players.blue.userId === userId) playerColor = 'blue';
  if (!playerColor) return;
  const winner = playerColor === 'red' ? 'blue' : 'red';
  gameService.endGame(room, winner, 'resignation');
  if (room.timerInterval) {
    clearInterval(room.timerInterval);
  }
  io.to(roomId).emit('game_end', {
    winner,
    reason: 'resignation',
    finalScore: room.gameState.score,
    capturedPieces: room.gameState.capturedPieces
  });
  console.log(`🏳️ ${userId} resigned`);
}
function handleRejoin(
  io: SocketServer,
  socket: Socket,
  userId: string,
  roomId: string
) {
  const room = gameService.getRoom(roomId);
  if (!room || room.gameEnded) {
    socket.emit('rejoin_failed', { reason: 'Room not found' });
    return;
  }
  let playerColor: 'red' | 'blue' | null = null;
  if (room.players.red.userId === userId) playerColor = 'red';
  if (room.players.blue.userId === userId) playerColor = 'blue';
  if (!playerColor) {
    socket.emit('rejoin_failed', { reason: 'Not in this room' });
    return;
  }
  const player = room.players[playerColor];
  if (player.disconnectTimer) {
    clearTimeout(player.disconnectTimer);
  }
  player.socket = socket;
  player.socketId = socket.id;
  player.connected = true;
  userIdToSocketId.set(userId, socket.id);
  socketIdToUserId.set(socket.id, userId);
  socket.join(roomId);
  socket.emit('game_start', {
    roomId,
    color: playerColor,
    gameState: room.gameState,
    settings: room.settings
  });
  const opponent = room.players[playerColor === 'red' ? 'blue' : 'red'];
  if (opponent.connected) {
    opponent.socket.emit('opponent_reconnected', { color: playerColor });
  }
  console.log(`${userId} rejoined room ${roomId}`);
}
function handleDisconnect(io: SocketServer, userId: string) {
  console.log(`❌ ${userId} disconnected`);
  const roomId = userIdToRoomId.get(userId);
  matchmakingService.removeFromQueue(userId);
  if (roomId) {
    const room = gameService.getRoom(roomId);
    if (!room || room.gameEnded) return;
    let playerColor: 'red' | 'blue' | null = null;
    if (room.players.red.userId === userId) playerColor = 'red';
    if (room.players.blue.userId === userId) playerColor = 'blue';
    if (!playerColor) return;
    const player = room.players[playerColor];
    player.connected = false;
    player.disconnectedAt = Date.now();
    const opponent = room.players[playerColor === 'red' ? 'blue' : 'red'];
    if (opponent.connected) {
      opponent.socket.emit('opponent_disconnected', { waitTime: 30 });
    }
    player.disconnectTimer = setTimeout(() => {
      if (!player.connected) {
        const winner = playerColor === 'red' ? 'blue' : 'red';
        gameService.endGame(room, winner, 'disconnect');
        if (room.timerInterval) {
          clearInterval(room.timerInterval);
        }
        io.to(roomId).emit('game_end', {
          winner,
          reason: 'disconnect',
          finalScore: room.gameState.score,
          capturedPieces: room.gameState.capturedPieces
        });
      }
    }, 30000);
  }
  userIdToSocketId.delete(userId);
  socketIdToUserId.delete(userId);
}
async function start() {
  try {
    await fastify.register(cors, {
      origin: process.env.CLIENT_URL || 'http://localhost:3004',
      credentials: true
    });
    await fastify.register(fastifySocketIO as any, {
      cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:3004',
        methods: ['GET', 'POST'],
        credentials: true
      },
      pingInterval: 20000,
      pingTimeout: 10000
    });
    setupSocketHandlers();
    await fastify.listen({ port: Number(PORT), host: '0.0.0.0' });
    console.log(`\n🚀 ============================================`);
    console.log(`   MATCHMAKING SERVER STARTED`);
    console.log(`🚀 ============================================\n`);
    console.log(`   Port: ${PORT}`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`   Health: http://localhost:${PORT}/health`);
    console.log(`   Stats: http://localhost:${PORT}/stats`);
    console.log(`\n🚀 ============================================\n`);
  }
  catch (err)
  {
    console.error('❌ Server startup failed:', err);
    process.exit(1);
  }
}
start();