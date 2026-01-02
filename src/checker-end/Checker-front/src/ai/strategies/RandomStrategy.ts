import { AIStrategy } from "../AIStrategy.js";
import type { GamePiece } from "../../types.js";
import type { AIMove } from "../../types/AITypes.js";
import { GameLogic } from "../../logic/GameLogic.js";
import { Variant } from "../../types.js";
export class RandomStrategy extends AIStrategy {
  private gameLogic: GameLogic;
  constructor(color: "red" | "blue", variant: Variant, boardSize: number) {
    super(color, 300);
    this.gameLogic = new GameLogic(boardSize, variant);
  }
  public getBestMove(pieces: GamePiece[], boardSize: number): AIMove | null {
    this.startTimer();
    const myPieces = pieces.filter(p => p.color === this.color);
    if (myPieces.length === 0) return null;
    const capturesMoves: AIMove[] = [];
    for (const piece of myPieces) {
      const sequences = this.gameLogic.computeCaptureSequences(piece, pieces);
      if (sequences.length > 0) {
        for (const seq of sequences) {
          if (seq[0]) {
            capturesMoves.push({
              piece,
              target: seq[0].landing,
              score: Math.random()
            });
          }
        }
      }
    }
    if (capturesMoves.length > 0) {
      return capturesMoves[Math.floor(Math.random() * capturesMoves.length)] || null;
    }
    const allMoves: AIMove[] = [];
    for (const piece of myPieces) {
      if (this.isTimeUp()) break;
      const targets = this.gameLogic.getValidMoveTargets(piece, pieces, this.color, false);
      for (const target of targets) {
        allMoves.push({
          piece,
          target,
          score: Math.random()
        });
      }
    }
    if (allMoves.length === 0) return null;
    return allMoves[Math.floor(Math.random() * allMoves.length)] || null;
  }
}