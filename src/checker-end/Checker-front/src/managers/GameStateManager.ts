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
  timers?: { red: number; blue: number };
}
export class GameStateManager {
  private boardSize: number;
  private variant: Variant;
  private currentPlayer: 'red' | 'blue' = 'red';
  private score: GameScore = { red: 0, blue: 0 };
  private mustCaptureAgain: boolean = false;
  private moveCount: number = 0;
  private selectedPiece: GamePiece | null = null;
  private validMoveSquares: GridPosition[] = [];
  private timers: { red: number; blue: number } | null = null;
  private gameOver: boolean = false;
  private pendingMoveApproval: boolean = false;
  private moveApplicationInProgress: boolean = false;
  constructor(boardSize: number, variant: Variant) {
    this.boardSize = boardSize;
    this.variant = variant;
    const config = this.getInitialScore();
    this.score = config;
  }
  private getInitialScore(): GameScore {
    switch (this.variant) {
      case Variant.INTERNATIONAL:
        return { red: 20, blue: 20 };
      case Variant.TURKISH:
        return { red: 16, blue: 16 };
      default:
        return { red: 12, blue: 12 };
    }
  }
  public reset(): void {
    this.currentPlayer = 'red';
    this.score = this.getInitialScore();
    this.mustCaptureAgain = false;
    this.moveCount = 0;
    this.selectedPiece = null;
    this.validMoveSquares = [];
    this.gameOver = false;
    this.pendingMoveApproval = false;
    this.moveApplicationInProgress = false;
    if (this.timers) {
      const minutes = Math.floor(this.timers.red / 60);
      this.timers = { red: minutes * 60, blue: minutes * 60 };
    }
    console.log('🔄 Game state reset');
  }
  public updateFromServer(snapshot: GameStateSnapshot): void {
    this.currentPlayer = snapshot.currentPlayer;
    this.score = snapshot.score;
    this.mustCaptureAgain = snapshot.mustCaptureAgain;
    this.moveCount = snapshot.moveCount;
    if (snapshot.timers) {
      this.timers = snapshot.timers;
    }
    console.log('📥 State updated from server:', {
      player: this.currentPlayer,
      score: this.score,
      moveCount: this.moveCount
    });
  }
  public getSnapshot(): GameStateSnapshot {
    return {
      pieces: [],
      currentPlayer: this.currentPlayer,
      score: this.score,
      mustCaptureAgain: this.mustCaptureAgain,
      moveCount: this.moveCount,
      timers: this.timers || undefined
    };
  }
  public selectPiece(piece: GamePiece): void {
    if (this.selectedPiece === piece) {
      this.clearSelection();
      return;
    }
    if (piece.color !== this.currentPlayer) {
      console.warn('⚠️ Cannot select opponent piece');
      return;
    }
    if (this.mustCaptureAgain && this.selectedPiece && piece !== this.selectedPiece) {
      console.warn('⚠️ Must continue capture with same piece');
      return;
    }
    this.selectedPiece = piece;
    console.log(`Selected: ${piece.color} piece at (${piece.gridPos.x}, ${piece.gridPos.z})`);
  }
  public clearSelection(): void {
    this.selectedPiece = null;
    this.validMoveSquares = [];
    console.log('🗑️ Selection cleared');
  }
  public setValidMoves(moves: GridPosition[]): void {
    this.validMoveSquares = moves;
    console.log(`Valid moves: ${moves.length}`);
  }
  public clearValidMoves(): void {
    this.validMoveSquares = [];
  }
  public getSelectedPiece(): GamePiece | null {
    return this.selectedPiece;
  }
  public getValidMoves(): GridPosition[] {
    return this.validMoveSquares;
  }
  public setPendingMoveApproval(pending: boolean): void {
    this.pendingMoveApproval = pending;
    console.log(`${pending ? '⏳' : '✅'} Move approval: ${pending}`);
  }
  public isPendingMoveApproval(): boolean {
    return this.pendingMoveApproval;
  }
  public setMoveApplicationInProgress(inProgress: boolean): void {
    this.moveApplicationInProgress = inProgress;
    console.log(`${inProgress ? '⏳' : '✅'} Move application: ${inProgress}`);
  }
  public isMoveApplicationInProgress(): boolean {
    return this.moveApplicationInProgress;
  }
  public canMakeMove(): boolean {
    return !this.pendingMoveApproval && !this.moveApplicationInProgress && !this.gameOver;
  }
  public getCurrentPlayer(): 'red' | 'blue' {
    return this.currentPlayer;
  }
  public setCurrentPlayer(player: 'red' | 'blue'): void {
    this.currentPlayer = player;
  }
  public getScore(): GameScore {
    return { ...this.score };
  }
  public updateScore(score: GameScore): void {
    this.score = { ...score };
    console.log(`📊 Score updated: Red ${score.red} - Blue ${score.blue}`);
  }
  public getMustCaptureAgain(): boolean {
    return this.mustCaptureAgain;
  }
  public setMustCaptureAgain(value: boolean): void {
    this.mustCaptureAgain = value;
  }
  public getMoveCount(): number {
    return this.moveCount;
  }
  public setTimers(red: number, blue: number): void {
    this.timers = { red, blue };
    console.log(`⏱️ Timers set: Red ${red}s, Blue ${blue}s`);
  }
  public getTimers(): { red: number; blue: number } | null {
    return this.timers ? { ...this.timers } : null;
  }
  public updateTimer(color: 'red' | 'blue', remaining: number): void {
    if (this.timers) {
      this.timers[color] = Math.max(0, remaining);
    }
  }
  public hasTimers(): boolean {
    return this.timers !== null;
  }
  public checkWinner(): 'red' | 'blue' | null {
    if (this.score.red === 0) return 'blue';
    if (this.score.blue === 0) return 'red';
    return null;
  }
  public getBoardSize(): number {
    return this.boardSize;
  }
  public getVariant(): Variant {
    return this.variant;
  }
  public isValidMove(target: GridPosition): boolean {
    return this.validMoveSquares.some(move =>
      move.x === target.x && move.z === target.z
    );
  }
  public canSelectPiece(piece: GamePiece): boolean {
    if (piece.color !== this.currentPlayer) return false;
    if (this.mustCaptureAgain && this.selectedPiece && piece !== this.selectedPiece) {
      return false;
    }
    return true;
  }
}