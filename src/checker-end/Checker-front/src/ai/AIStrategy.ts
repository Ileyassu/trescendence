import type { GamePiece } from "../types.js";
import type { AIMove } from "../types/AITypes.js";
export abstract class AIStrategy {
  protected startTime: number = 0;
  protected isTimedOut: boolean = false;
  protected maxThinkingTime: number = 1000;
  constructor(
    protected color: "red" | "blue",
    thinkingTime: number
  ) {
    this.maxThinkingTime = thinkingTime;
  }
  protected startTimer(): void {
    this.startTime = Date.now();
    this.isTimedOut = false;
  }
  protected isTimeUp(): boolean {
    if (this.isTimedOut) return true;
    const elapsed = Date.now() - this.startTime;
    if (elapsed > this.maxThinkingTime) {
      this.isTimedOut = true;
      return true;
    }
    return false;
  }
  public abstract getBestMove(pieces: GamePiece[], boardSize: number): AIMove | null;
}