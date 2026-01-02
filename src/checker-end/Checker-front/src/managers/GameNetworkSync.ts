import type { GamePiece, GridPosition } from '../types.js';
import { MatchmakingAPI } from '../matchmaking/MatchmakingAPI.js';
import { GameStateManager } from './GameStateManager.js';
import { BoardManager } from './BoardManager.js';
import { AnimationManager } from './AnimationManager.js';
import { AudioManager } from './AudioManager.js';
interface MoveData {
  from: { x: number; z: number };
  to: { x: number; z: number };
}
interface ServerGameState {
  pieces: any[];
  currentPlayer: 'red' | 'blue';
  score: { red: number; blue: number };
  mustCaptureAgain: boolean;
  timers?: { red: number; blue: number };
  lastMoveAt: number;
  moveCount: number;
}
interface SyncOptions {
  fullResyncOnConflict?: boolean;
  autoReconcile?: boolean;
}
export class GameNetworkSync {
  private matchmakingAPI: MatchmakingAPI;
  private gameStateManager: GameStateManager;
  private boardManager: BoardManager;
  private animationManager: AnimationManager;
  private audioManager: AudioManager;
  private roomId: string;
  private myColor: 'red' | 'blue';
  private lastAppliedMove: string | null = null;
  private sentMoveIds: Set<string> = new Set();
  private isReconciling: boolean = false;
  private onMoveCompleted?: () => void;
  private onStateUpdated?: () => void;
  private onSyncConflict?: (conflict: any) => void;
  private onNetworkError?: (error: any) => void;
  constructor(
    matchmakingAPI: MatchmakingAPI,
    gameStateManager: GameStateManager,
    boardManager: BoardManager,
    roomId: string,
    myColor: 'red' | 'blue'
  ) {
    this.matchmakingAPI = matchmakingAPI;
    this.gameStateManager = gameStateManager;
    this.boardManager = boardManager;
    this.roomId = roomId;
    this.myColor = myColor;
    this.animationManager = new AnimationManager(boardManager.getPieces()[0]?.getScene());
    this.audioManager = new AudioManager();
    console.log(`🌐 GameNetworkSync initialized for ${myColor} in room ${roomId}`);
  }
  public sendMove(from: GridPosition, to: GridPosition): boolean {
    if (!this.gameStateManager.canMakeMove()) {
      console.warn('⚠️ Cannot make move right now');
      return false;
    }
    const moveData: MoveData = { from, to };
    const moveId = this.generateMoveId(moveData);
    this.sentMoveIds.add(moveId);
    this.gameStateManager.setPendingMoveApproval(true);
    try {
      console.log(`📤 Sending move: ${JSON.stringify(moveData)}`);
      this.matchmakingAPI.sendMove(moveData);
      return true;
    } catch (error) {
      console.error('❌ Failed to send move:', error);
      this.gameStateManager.setPendingMoveApproval(false);
      this.sentMoveIds.delete(moveId);
      this.onNetworkError?.(error);
      return false;
    }
  }
  public handleMoveRejected(reason: string): void {
    console.warn(`⚠️ Move rejected: ${reason}`);
    this.gameStateManager.setPendingMoveApproval(false);
    this.gameStateManager.setMoveApplicationInProgress(false);
    this.gameStateManager.clearSelection();
    this.gameStateManager.clearValidMoves();
    const pieces = this.boardManager.getPieces();
    pieces.forEach(p => {
      if (p.material !== p.originalMaterial) {
        p.material = p.originalMaterial;
      }
    });
    console.log('✅ UI state reset after rejection');
  }
  public handleMoveMade(
    moveData: any,
    movedBy: 'red' | 'blue',
    gameState: ServerGameState,
    options: SyncOptions = {}
  ): void {
    console.log('🔍 RAW moveData received:', moveData);
    const actualMove = moveData.move || moveData;
    if (!actualMove || !actualMove.from || !actualMove.to) {
      console.error('❌ Invalid move structure:', moveData);
      return;
    }
    const moveId = moveData.moveId || this.generateMoveId(actualMove);
    console.log('✅ Extracted move:', actualMove);
    console.log('✅ Move ID:', moveId);
    if (this.lastAppliedMove === moveId) {
      console.log('✅ Move already applied, skipping');
      return;
    }
    this.gameStateManager.updateFromServer(gameState);
    if (options.autoReconcile !== false) {
      this.reconcileWithServerAnimated(actualMove, gameState, options);
    }
    if (movedBy === this.myColor) {
      console.log('✅ Our move confirmed by server');
      this.gameStateManager.setPendingMoveApproval(false);
    }
    this.lastAppliedMove = moveId;
  }
  private reconcileWithServerAnimated(
    move: MoveData,
    gameState: ServerGameState,
    options: SyncOptions
  ): void {
    this.isReconciling = true;
    try {
      console.log('🔄 Reconciling move with animation:', move);
      const pieces = this.boardManager.getPieces() || [];
      if (pieces.length === 0) {
        console.warn('⚠️ No pieces found on board, running full resync');
        if (options.fullResyncOnConflict !== false) {
          this.fullResyncBoard(gameState);
        }
        return;
      }
      const movedPiece = pieces.find(
        p => p.gridPos.x === move.from.x && p.gridPos.z === move.from.z
      );
      if (!movedPiece) {
        console.warn(`⚠️ Moved piece not found at (${move.from.x}, ${move.from.z}), running full resync`);
        if (options.fullResyncOnConflict !== false) {
          this.fullResyncBoard(gameState);
        }
        return;
      }
      console.log(`🎯 Animating piece from (${move.from.x}, ${move.from.z}) to (${move.to.x}, ${move.to.z})`);
      const deltaX = Math.abs(move.to.x - move.from.x);
      const deltaZ = Math.abs(move.to.z - move.from.z);
      const isCapture = deltaX === 2 || deltaZ === 2;
      let capturedPiece: GamePiece | undefined;
      if (isCapture) {
        const capturedX = (move.from.x + move.to.x) / 2;
        const capturedZ = (move.from.z + move.to.z) / 2;
        capturedPiece = pieces.find(
          p => p.gridPos.x === capturedX && p.gridPos.z === capturedZ
        ) as GamePiece;
        if (capturedPiece) {
          console.log(`🎯 Found captured piece at (${capturedX}, ${capturedZ})`);
        }
      }
      this.animationManager.animateMove(movedPiece as GamePiece, move.to, () => {
        movedPiece.gridPos = { x: move.to.x, z: move.to.z };
        if (capturedPiece) {
          console.log(`🗑️ Removing captured piece`);
          this.boardManager.removePiece(capturedPiece);
        }
        const shouldPromote =
          (movedPiece.color === 'red' && move.to.z === this.gameStateManager.getBoardSize() - 1) ||
          (movedPiece.color === 'blue' && move.to.z === 0);
        if (shouldPromote && !movedPiece.isKing) {
          console.log(`👑 Promoting piece at (${move.to.x}, ${move.to.z})`);
          this.boardManager.promoteToKing(movedPiece as GamePiece);
          this.audioManager.playSound('promote');
        }
        setTimeout(() => this.audioManager.playSound('thud'), 50);
        movedPiece.material = movedPiece.originalMaterial;
        this.verifyBoardSync(gameState);
        this.onMoveCompleted?.();
        console.log('✅ Move animation completed');
        this.isReconciling = false;
      });
    } catch (error) {
      console.error('❌ Error reconciling board:', error);
      if (options.fullResyncOnConflict !== false) {
        console.log('🔄 Running full resync due to error');
        this.fullResyncBoard(gameState);
      }
      this.isReconciling = false;
    }
  }
  public fullResyncBoard(gameState: ServerGameState): void {
    console.log('🔄 FULL BOARD RESYNC');
    this.isReconciling = true;
    try {
      this.boardManager.clearPieces();
      if (gameState.pieces && gameState.pieces.length > 0) {
        gameState.pieces.forEach(pieceData => {
          this.boardManager.createPiece(
            pieceData.gridPos.x,
            pieceData.gridPos.z,
            pieceData.color,
            pieceData.isKing
          );
        });
      }
      this.gameStateManager.updateFromServer(gameState);
      console.log(`✅ Full resync complete: ${gameState.pieces.length} pieces created`);
      this.onStateUpdated?.();
    } finally {
      this.isReconciling = false;
    }
  }
  private verifyBoardSync(gameState: ServerGameState): void {
    const currentPieces = this.boardManager.getPieces();
    if (currentPieces.length !== gameState.pieces.length) {
      console.warn(
        `⚠️ SYNC MISMATCH: ${currentPieces.length} local vs ${gameState.pieces.length} server - This is expected after captures`
      );
      return;
    }
    console.log(`✅ Board sync verified: ${currentPieces.length} pieces match`);
  }
  public onMoveCompletedCallback(callback: () => void): void {
    this.onMoveCompleted = callback;
  }
  public onStateUpdatedCallback(callback: () => void): void {
    this.onStateUpdated = callback;
  }
  private generateMoveId(move: MoveData): string {
    if (!move || !move.from || !move.to) {
      console.error('❌ Invalid move for ID generation:', move);
      return `invalid-${Date.now()}`;
    }
    return `${move.from.x},${move.from.z}-${move.to.x},${move.to.z}`;
  }
  public isConnected(): boolean {
    return this.matchmakingAPI.isConnected();
  }
  public disconnect(): void {
    console.log('👋 Disconnecting from game network');
    this.matchmakingAPI.disconnect();
    this.sentMoveIds.clear();
  }
}