import { v4 as uuidv4 } from 'uuid';
import { Socket } from 'socket.io';
interface GameSettings {
  variant: 'american' | 'international' | 'turkish';
  timerMinutes?: number;
}
interface PieceData {
  gridPos: { x: number; z: number };
  color: 'red' | 'blue';
  isKing: boolean;
}
interface GameState {
  pieces: PieceData[];
  currentPlayer: 'red' | 'blue';
  mustCaptureAgain: boolean;
  score: { red: number; blue: number };
  capturedPieces: { red: PieceData[]; blue: PieceData[] };
  timers?: { red: number; blue: number };
  lastMoveAt: number;
  moveCount: number;
}
interface Player {
  userId: string;
  socketId: string;
  socket: Socket;
  color: 'red' | 'blue';
  connected: boolean;
  disconnectedAt?: number;
  disconnectTimer?: NodeJS.Timeout;
}
interface Room {
  roomId: string;
  players: { red: Player; blue: Player };
  settings: GameSettings;
  gameState: GameState;
  createdAt: number;
  gameStarted: boolean;
  gameEnded: boolean;
  timerInterval?: NodeJS.Timeout;
  lock: boolean;
  lockQueue: Array<() => void>;
}
interface MoveData {
  from: { x: number; z: number };
  to: { x: number; z: number };
}
interface MoveResult {
  success: boolean;
  isCapture: boolean;
  capturedPiece?: PieceData;
  reason?: string;
}
export class GameService {
  private rooms: Map<string, Room> = new Map();
  private readonly VARIANT_CONFIG = {
    american: {
      boardSize: 8,
      initialPieces: { red: 12, blue: 12 }
    },
    international: {
      boardSize: 10,
      initialPieces: { red: 20, blue: 20 }
    },
    turkish: {
      boardSize: 8,
      initialPieces: { red: 16, blue: 16 }
    }
  };
  public createRoom(
    player1: { userId: string; socketId: string; socket: Socket },
    player2: { userId: string; socketId: string; socket: Socket },
    settings: GameSettings
  ): Room {
    const roomId = uuidv4();
    const player1IsRed = Math.random() < 0.5;
    const redPlayer: Player = {
      userId: player1IsRed ? player1.userId : player2.userId,
      socketId: player1IsRed ? player1.socketId : player2.socketId,
      socket: player1IsRed ? player1.socket : player2.socket,
      color: 'red',
      connected: true
    };
    const bluePlayer: Player = {
      userId: player1IsRed ? player2.userId : player1.userId,
      socketId: player1IsRed ? player2.socketId : player1.socketId,
      socket: player1IsRed ? player2.socket : player1.socket,
      color: 'blue',
      connected: true
    };
    redPlayer.socket.join(roomId);
    bluePlayer.socket.join(roomId);
    const gameState = this.initializeGameState(settings);
    const room: Room = {
      roomId,
      players: { red: redPlayer, blue: bluePlayer },
      settings,
      gameState,
      createdAt: Date.now(),
      gameStarted: false,
      gameEnded: false,
      lock: false,
      lockQueue: []
    };
    this.rooms.set(roomId, room);
    console.log(` Room created: ${roomId}`);
    console.log(`   Red: ${redPlayer.userId}, Blue: ${bluePlayer.userId}`);
    return room;
  }
  private initializeGameState(settings: GameSettings): GameState {
    const config = this.VARIANT_CONFIG[settings.variant];
    return {
      pieces: this.createInitialPieces(settings.variant),
      currentPlayer: 'red',
      mustCaptureAgain: false,
      score: { ...config.initialPieces },
      capturedPieces: { red: [], blue: [] },
      lastMoveAt: Date.now(),
      moveCount: 0,
      ...(settings.timerMinutes && {
        timers: {
          red: settings.timerMinutes * 60,
          blue: settings.timerMinutes * 60
        }
      })
    };
  }
  private createInitialPieces(variant: string): PieceData[] {
    const pieces: PieceData[] = [];
    if (variant === 'american') {
      for (let x = 0; x < 8; x++) {
        for (let z = 0; z < 8; z++) {
          if ((x + z) % 2 !== 0) {
            if (z < 3) pieces.push({ gridPos: { x, z }, color: 'red', isKing: false });
            if (z > 4) pieces.push({ gridPos: { x, z }, color: 'blue', isKing: false });
          }
        }
      }
    } else if (variant === 'international') {
      for (let x = 0; x < 10; x++) {
        for (let z = 0; z < 10; z++) {
          if ((x + z) % 2 !== 0) {
            if (z < 4) pieces.push({ gridPos: { x, z }, color: 'red', isKing: false });
            if (z > 5) pieces.push({ gridPos: { x, z }, color: 'blue', isKing: false });
          }
        }
      }
    } else if (variant === 'turkish') {
      for (let x = 0; x < 8; x++) {
        pieces.push({ gridPos: { x, z: 1 }, color: 'red', isKing: false });
        pieces.push({ gridPos: { x, z: 2 }, color: 'red', isKing: false });
        pieces.push({ gridPos: { x, z: 5 }, color: 'blue', isKing: false });
        pieces.push({ gridPos: { x, z: 6 }, color: 'blue', isKing: false });
      }
    }
    return pieces;
  }
  public getRoom(roomId: string): Room | null {
    return this.rooms.get(roomId) || null;
  }
  public roomExists(roomId: string): boolean {
    return this.rooms.has(roomId);
  }
  public applyMove(
    room: Room,
    move: MoveData,
    playerColor: 'red' | 'blue'
  ): MoveResult {
    const piece = room.gameState.pieces.find(
      p => p.gridPos.x === move.from.x && p.gridPos.z === move.from.z
    );
    if (!piece) {
      return { success: false, isCapture: false, reason: 'No piece at source' };
    }
    if (piece.color !== playerColor) {
      return { success: false, isCapture: false, reason: 'Not your piece' };
    }
    const isTargetOccupied = room.gameState.pieces.some(
      p => p.gridPos.x === move.to.x && p.gridPos.z === move.to.z
    );
    if (isTargetOccupied) {
      return { success: false, isCapture: false, reason: 'Target occupied' };
    }
    const deltaX = Math.abs(move.to.x - move.from.x);
    const deltaZ = Math.abs(move.to.z - move.from.z);
    const boardSize = this.VARIANT_CONFIG[room.settings.variant].boardSize;
    const isCapture = deltaX === 2 || deltaZ === 2;
    let capturedPiece: PieceData | undefined;
    if (isCapture) {
      if (room.settings.variant === 'international' || room.settings.variant === 'turkish') {
        const hasLongerCapture = this.hasLongerCaptureAvailable(room, piece, move);
        if (hasLongerCapture) {
          return {
            success: false,
            isCapture: false,
            reason: 'Must capture maximum pieces (longer capture available)'
          };
        }
      }
      const capturedX = (move.from.x + move.to.x) / 2;
      const capturedZ = (move.from.z + move.to.z) / 2;
      const capturedIndex = room.gameState.pieces.findIndex(
        p =>
          p.gridPos.x === capturedX &&
          p.gridPos.z === capturedZ &&
          p.color !== playerColor
      );
      if (capturedIndex === -1) {
        return { success: false, isCapture: false, reason: 'No piece to capture' };
      }
      capturedPiece = room.gameState.pieces[capturedIndex]!;
      const enemyColor = playerColor === 'red' ? 'blue' : 'red';
      room.gameState.capturedPieces[enemyColor].push({
        gridPos: capturedPiece.gridPos,
        color: capturedPiece.color,
        isKing: capturedPiece.isKing
      });
      room.gameState.pieces.splice(capturedIndex, 1);
      room.gameState.score[enemyColor]--;
    }
    piece.gridPos = { x: move.to.x, z: move.to.z };
    if (
      (playerColor === 'red' && move.to.z === boardSize - 1) ||
      (playerColor === 'blue' && move.to.z === 0)
    ) {
      piece.isKing = true;
    }
    if (isCapture && !piece.isKing) {
      const canCaptureAgain = this.canPieceCaptureFrom(room, piece, move.to);
      room.gameState.mustCaptureAgain = canCaptureAgain;
      if (!canCaptureAgain) {
        room.gameState.currentPlayer = playerColor === 'red' ? 'blue' : 'red';
      }
    } else {
      room.gameState.currentPlayer = playerColor === 'red' ? 'blue' : 'red';
      room.gameState.mustCaptureAgain = false;
    }
    room.gameState.moveCount++;
    room.gameState.lastMoveAt = Date.now();
    return { success: true, isCapture, capturedPiece };
  }
  private hasLongerCaptureAvailable(
    room: Room,
    currentPiece: PieceData,
    currentMove: MoveData
  ): boolean {
    const currentSequences = this.getAllCaptureSequences(room, currentPiece);
    if (currentSequences.length === 0) return false;
    const currentMoveLength = this.calculateMoveSequenceLength(currentMove);
    const maxLength = Math.max(...currentSequences.map(seq => seq.length));
    return currentMoveLength < maxLength;
  }
  private calculateMoveSequenceLength(move: MoveData): number {
    const deltaX = Math.abs(move.to.x - move.from.x);
    const deltaZ = Math.abs(move.to.z - move.from.z);
    return (deltaX === 2 || deltaZ === 2) ? 1 : 0;
  }
  private getAllCaptureSequences(room: Room, piece: PieceData): number[][] {
    const sequences: number[][] = [];
    const directions = [
      { dx: 1, dz: 1 }, { dx: 1, dz: -1 },
      { dx: -1, dz: 1 }, { dx: -1, dz: -1 }
    ];
    const boardSize = this.VARIANT_CONFIG[room.settings.variant].boardSize;
    for (const dir of directions) {
      const targetX = piece.gridPos.x + dir.dx * 2;
      const targetZ = piece.gridPos.z + dir.dz * 2;
      const middleX = piece.gridPos.x + dir.dx;
      const middleZ = piece.gridPos.z + dir.dz;
      if (targetX < 0 || targetX >= boardSize || targetZ < 0 || targetZ >= boardSize) continue;
      const targetOccupied = room.gameState.pieces.some(
        p => p.gridPos.x === targetX && p.gridPos.z === targetZ
      );
      if (targetOccupied) continue;
      const middlePiece = room.gameState.pieces.find(
        p => p.gridPos.x === middleX && p.gridPos.z === middleZ
      );
      if (middlePiece && middlePiece.color !== piece.color) {
        sequences.push([1]);
      }
    }
    return sequences;
  }
  private canPieceCaptureFrom(
    room: Room,
    piece: PieceData,
    fromPos: { x: number; z: number }
  ): boolean {
    const directions = [
      { dx: 1, dz: 1 }, { dx: 1, dz: -1 },
      { dx: -1, dz: 1 }, { dx: -1, dz: -1 }
    ];
    const boardSize = this.VARIANT_CONFIG[room.settings.variant].boardSize;
    for (const dir of directions) {
      const targetX = fromPos.x + dir.dx * 2;
      const targetZ = fromPos.z + dir.dz * 2;
      const middleX = fromPos.x + dir.dx;
      const middleZ = fromPos.z + dir.dz;
      if (targetX < 0 || targetX >= boardSize || targetZ < 0 || targetZ >= boardSize) continue;
      const targetOccupied = room.gameState.pieces.some(
        p => p.gridPos.x === targetX && p.gridPos.z === targetZ
      );
      if (targetOccupied) continue;
      const middlePiece = room.gameState.pieces.find(
        p => p.gridPos.x === middleX && p.gridPos.z === middleZ
      );
      if (middlePiece && middlePiece.color !== piece.color) {
        return true;
      }
    }
    return false;
  }
  public hasAvailableCaptures(room: Room, playerColor: 'red' | 'blue'): boolean {
    const playerPieces = room.gameState.pieces.filter(p => p.color === playerColor);
    const boardSize = this.VARIANT_CONFIG[room.settings.variant].boardSize;
    for (const piece of playerPieces) {
      const directions = room.settings.variant === 'turkish'
        ? [{ dx: 0, dz: 1 }, { dx: 0, dz: -1 }, { dx: 1, dz: 0 }, { dx: -1, dz: 0 }]
        : [{ dx: 1, dz: 1 }, { dx: 1, dz: -1 }, { dx: -1, dz: 1 }, { dx: -1, dz: -1 }];
      for (const dir of directions) {
        const targetX = piece.gridPos.x + dir.dx * 2;
        const targetZ = piece.gridPos.z + dir.dz * 2;
        const middleX = piece.gridPos.x + dir.dx;
        const middleZ = piece.gridPos.z + dir.dz;
        if (targetX < 0 || targetX >= boardSize || targetZ < 0 || targetZ >= boardSize) continue;
        const targetOccupied = room.gameState.pieces.some(
          p => p.gridPos.x === targetX && p.gridPos.z === targetZ
        );
        if (targetOccupied) continue;
        const middlePiece = room.gameState.pieces.find(
          p => p.gridPos.x === middleX && p.gridPos.z === middleZ
        );
        if (middlePiece && middlePiece.color !== playerColor) {
          return true;
        }
      }
    }
    return false;
  }
  public checkWinner(room: Room): 'red' | 'blue' | null {
    if (room.gameState.score.red === 0) return 'blue';
    if (room.gameState.score.blue === 0) return 'red';
    return null;
  }
  public endGame(
    room: Room,
    winner: 'red' | 'blue',
    reason: string
  ): void {
    room.gameEnded = true;
    if (room.timerInterval) {
      clearInterval(room.timerInterval);
    }
    console.log(`🏁 Game ended: ${room.roomId}`);
    console.log(`   Winner: ${winner}, Reason: ${reason}`);
  }
  public deleteRoom(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (room) {
      if (room.timerInterval) {
        clearInterval(room.timerInterval);
      }
      if (room.players.red.disconnectTimer) {
        clearTimeout(room.players.red.disconnectTimer);
      }
      if (room.players.blue.disconnectTimer) {
        clearTimeout(room.players.blue.disconnectTimer);
      }
      this.rooms.delete(roomId);
      console.log(`🗑️ Room deleted: ${roomId}`);
    }
  }
  public getStats(): {
    activeRooms: number;
    totalMoves: number;
    averageGameLength: number;
  } {
    const activeRooms = this.rooms.size;
    const totalMoves = Array.from(this.rooms.values()).reduce(
      (sum, room) => sum + room.gameState.moveCount,
      0
    );
    const averageGameLength =
      activeRooms > 0 ? totalMoves / activeRooms : 0;
    return { activeRooms, totalMoves, averageGameLength };
  }
  public getAllRooms(): Room[] {
    return Array.from(this.rooms.values());
  }
}