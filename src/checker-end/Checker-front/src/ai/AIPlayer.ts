import type { GamePiece } from "../types.js";
import { Variant } from "../types.js";
import type { AIMove, AIDifficulty } from "../types/AITypes.js";
import type { AIStrategy } from "./AIStrategy.js";
import { RandomStrategy } from "./strategies/RandomStrategy.js";
import { StrategicStrategy } from "./strategies/StrategicStrategy.js";
import { MinimaxStrategy } from "./strategies/MinimaxStrategy.js";
import { AI_THINKING_TIME } from "../config/GameConfig.js";
export class AIPlayer {
  private strategy: AIStrategy;
  private startTime: number = 0;
  constructor(
    private difficulty: AIDifficulty,
    private color: "red" | "blue",
    private variant: Variant,
    private boardSize: number
  ) {
    this.strategy = this.createStrategy(difficulty);
  }
  private createStrategy(difficulty: AIDifficulty): AIStrategy {
    switch (difficulty) {
      case "easy":
        return new RandomStrategy(this.color, this.variant, this.boardSize);
      case "medium":
        return new StrategicStrategy(this.color, this.variant, this.boardSize);
      case "hard":
        return new MinimaxStrategy(this.color, this.variant, this.boardSize);
      default:
        return new RandomStrategy(this.color, this.variant, this.boardSize);
    }
  }
  public setDifficulty(difficulty: AIDifficulty): void {
    this.difficulty = difficulty;
    this.strategy = this.createStrategy(difficulty);
  }
  public getBestMove(pieces: GamePiece[], boardSize: number): AIMove | null {
    this.startTime = Date.now();
    try {
      const move = this.strategy.getBestMove(pieces, boardSize);
      if (!move) {
        const fallback = new RandomStrategy(this.color, this.variant, boardSize);
        return fallback.getBestMove(pieces, boardSize);
      }
      return move;
    } catch (error) {
      const fallback = new RandomStrategy(this.color, this.variant, boardSize);
      return fallback.getBestMove(pieces, boardSize);
    }
  }
  public getThinkingTime(): number {
    return AI_THINKING_TIME[this.difficulty];
  }
}