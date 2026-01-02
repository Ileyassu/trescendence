import type { GridPosition } from '../types.js';
import { MatchmakingAPI } from '../matchmaking/MatchmakingAPI.js';
import { GameStateManager } from './GameStateManager.js';
import { BoardManager } from './BoardManager.js';
interface ServerGameState {
    pieces: any[];
    currentPlayer: 'red' | 'blue';
    score: {
        red: number;
        blue: number;
    };
    mustCaptureAgain: boolean;
    timers?: {
        red: number;
        blue: number;
    };
    lastMoveAt: number;
    moveCount: number;
}
interface SyncOptions {
    fullResyncOnConflict?: boolean;
    autoReconcile?: boolean;
}
export declare class GameNetworkSync {
    private matchmakingAPI;
    private gameStateManager;
    private boardManager;
    private animationManager;
    private audioManager;
    private roomId;
    private myColor;
    private lastAppliedMove;
    private sentMoveIds;
    private isReconciling;
    private onMoveCompleted?;
    private onStateUpdated?;
    private onSyncConflict?;
    private onNetworkError?;
    constructor(matchmakingAPI: MatchmakingAPI, gameStateManager: GameStateManager, boardManager: BoardManager, roomId: string, myColor: 'red' | 'blue');
    sendMove(from: GridPosition, to: GridPosition): boolean;
    handleMoveRejected(reason: string): void;
    handleMoveMade(moveData: any, movedBy: 'red' | 'blue', gameState: ServerGameState, options?: SyncOptions): void;
    private reconcileWithServerAnimated;
    fullResyncBoard(gameState: ServerGameState): void;
    private verifyBoardSync;
    onMoveCompletedCallback(callback: () => void): void;
    onStateUpdatedCallback(callback: () => void): void;
    private generateMoveId;
    isConnected(): boolean;
    disconnect(): void;
}
export {};
//# sourceMappingURL=GameNetworkSync.d.ts.map