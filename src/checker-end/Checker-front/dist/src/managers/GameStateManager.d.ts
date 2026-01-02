import type { GamePiece, GridPosition, GameScore } from '../types.js';
import { Variant } from '../types.js';
interface GameStateSnapshot {
    pieces: Array<{
        gridPos: GridPosition;
        color: 'red' | 'blue';
        isKing: boolean;
    }>;
    currentPlayer: 'red' | 'blue';
    score: GameScore;
    mustCaptureAgain: boolean;
    moveCount: number;
    timers?: {
        red: number;
        blue: number;
    };
}
export declare class GameStateManager {
    private boardSize;
    private variant;
    private currentPlayer;
    private score;
    private mustCaptureAgain;
    private moveCount;
    private selectedPiece;
    private validMoveSquares;
    private timers;
    private gameOver;
    private pendingMoveApproval;
    private moveApplicationInProgress;
    constructor(boardSize: number, variant: Variant);
    private getInitialScore;
    reset(): void;
    updateFromServer(snapshot: GameStateSnapshot): void;
    getSnapshot(): GameStateSnapshot;
    selectPiece(piece: GamePiece): void;
    clearSelection(): void;
    setValidMoves(moves: GridPosition[]): void;
    clearValidMoves(): void;
    getSelectedPiece(): GamePiece | null;
    getValidMoves(): GridPosition[];
    setPendingMoveApproval(pending: boolean): void;
    isPendingMoveApproval(): boolean;
    setMoveApplicationInProgress(inProgress: boolean): void;
    isMoveApplicationInProgress(): boolean;
    canMakeMove(): boolean;
    getCurrentPlayer(): 'red' | 'blue';
    setCurrentPlayer(player: 'red' | 'blue'): void;
    getScore(): GameScore;
    updateScore(score: GameScore): void;
    getMustCaptureAgain(): boolean;
    setMustCaptureAgain(value: boolean): void;
    getMoveCount(): number;
    setTimers(red: number, blue: number): void;
    getTimers(): {
        red: number;
        blue: number;
    } | null;
    updateTimer(color: 'red' | 'blue', remaining: number): void;
    hasTimers(): boolean;
    checkWinner(): 'red' | 'blue' | null;
    getBoardSize(): number;
    getVariant(): Variant;
    isValidMove(target: GridPosition): boolean;
    canSelectPiece(piece: GamePiece): boolean;
}
export {};
//# sourceMappingURL=GameStateManager.d.ts.map