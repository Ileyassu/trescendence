import type { GamePiece, GridPosition } from "../types.js";
export enum AIDifficulty {
  EASY = "easy",
  MEDIUM = "medium",
  HARD = "hard"
}
export interface AIMove {
  piece: GamePiece;
  target: GridPosition;
  score: number;
}
export interface EvaluationWeights {
  material: number;
  kingValue: number;
  position: number;
  advancement: number;
  edge: number;
  mobility: number;
  captures: number;
  threat: number;
  support: number;
}