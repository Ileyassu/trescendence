import type { GamePiece, GridPosition } from "../types.js";
import type { EvaluationWeights } from "../types/AITypes.js";
import { GameLogic } from "../logic/GameLogic.js";
import { PositionUtils } from "../utils/PositionUtils.js";
const WIN_SCORE = 10000;
const LOSS_SCORE = -10000;
const MAX_EVAL_SCORE = 5000;
export class AIEvaluator {
  private weights: EvaluationWeights = {
    material: 100,
    kingValue: 150,
    position: 5,
    advancement: 3,
    edge: 8,
    mobility: 4,
    captures: 60,
    threat: -30,
    support: 10
  };
  constructor(
    private gameLogic: GameLogic,
    private color: "red" | "blue"
  ) {}
  public evaluateBoard(pieces: GamePiece[], boardSize: number): number {
    const myPieces = pieces.filter(p => p.color === this.color);
    const enemyPieces = pieces.filter(p => p.color !== this.color);
    const terminalCheck = this.checkTerminalState(myPieces, enemyPieces);
    if (terminalCheck !== null) {
      return terminalCheck;
    }
    let score = 0;
    score += this.evaluateMaterial(myPieces, enemyPieces, pieces, boardSize);
    score -= this.evaluateMaterial(enemyPieces, myPieces, pieces, boardSize);
    const myMobility = this.evaluateMobility(myPieces, pieces, this.color);
    const enemyColor = this.color === "red" ? "blue" : "red";
    const enemyMobility = this.evaluateMobility(enemyPieces, pieces, enemyColor);
    score += (myMobility - enemyMobility) * this.weights.mobility;
    const myCaptureCount = this.countCaptures(myPieces, pieces);
    const enemyCaptureCount = this.countCaptures(enemyPieces, pieces);
    score += (myCaptureCount - enemyCaptureCount) * this.weights.captures;
    const pieceRatio = this.safeDivide(myPieces.length, enemyPieces.length, 1.0);
    score += (pieceRatio - 1.0) * 50;
    const myKings = myPieces.filter(p => p.isKing).length;
    const enemyKings = enemyPieces.filter(p => p.isKing).length;
    const kingRatio = this.safeDivide(myKings, enemyKings, 0.0);
    score += kingRatio * 30;
    return this.clampScore(score, -MAX_EVAL_SCORE, MAX_EVAL_SCORE);
  }
  private checkTerminalState(
    myPieces: GamePiece[],
    enemyPieces: GamePiece[]
  ): number | null {
    if (myPieces.length === 0) {
      return LOSS_SCORE;
    }
    if (enemyPieces.length === 0) {
      return WIN_SCORE;
    }
    return null;
  }
  private safeDivide(numerator: number, denominator: number, defaultValue: number): number {
    if (denominator === 0) {
      return defaultValue;
    }
    const result = numerator / denominator;
    return isFinite(result) ? result : defaultValue;
  }
  private clampScore(score: number, min: number, max: number): number {
    if (!isFinite(score)) {
      console.error("⚠️ Non-finite score detected:", score);
      return 0;
    }
    return Math.max(min, Math.min(max, score));
  }
  private evaluateMaterial(
    pieces: GamePiece[],
    enemyPieces: GamePiece[],
    allPieces: GamePiece[],
    boardSize: number
  ): number {
    let material = 0;
    for (const piece of pieces) {
      let value = piece.isKing ? this.weights.kingValue : this.weights.material;
      value += this.evaluatePosition(piece.gridPos, boardSize) * this.weights.position;
      if (!piece.isKing) {
        const advancementBonus = this.advancementScore(piece, piece.gridPos, boardSize);
        value += advancementBonus * this.weights.advancement;
        const distanceToPromotion = piece.color === "red" ?
          (boardSize - 1 - piece.gridPos.z) : piece.gridPos.z;
        if (distanceToPromotion === 1) value += 50;
        else if (distanceToPromotion === 2) value += 25;
      }
      if (PositionUtils.isOnEdge(piece.gridPos, boardSize)) {
        value += this.weights.edge;
      }
      const isBackRow = (piece.color === this.color && piece.gridPos.z === 0) ||
                        (piece.color !== this.color && piece.gridPos.z === boardSize - 1);
      if (isBackRow && !piece.isKing) {
        value += 10;
      }
      const threatened = this.isThreatened(piece, enemyPieces, allPieces);
      if (threatened) {
        const threatPenalty = piece.isKing ? this.weights.threat * 2 : this.weights.threat;
        value += threatPenalty;
      }
      const isProtected = this.hasSupport(piece, pieces);
      if (isProtected) {
        value += this.weights.support;
      }
      material += value;
    }
    return material;
  }
  private evaluateMobility(
    pieces: GamePiece[],
    allPieces: GamePiece[],
    color: "red" | "blue"
  ): number {
    let mobility = 0;
    for (const piece of pieces) {
      const moves = this.gameLogic.getValidMoveTargets(piece, allPieces, color, false);
      mobility += moves.length;
      if (moves.length > 3) mobility += 2;
    }
    return Math.min(mobility, 100);
  }
  private evaluatePosition(pos: GridPosition, boardSize: number): number {
    const centerDistance = PositionUtils.getCenterDistance(pos, boardSize);
    return Math.max(0, Math.min(8, 8 - centerDistance));
  }
  private advancementScore(piece: GamePiece, target: GridPosition, boardSize: number): number {
    if (piece.isKing) return 0;
    const advancement = piece.color === "red" ? target.z : (boardSize - 1 - target.z);
    const score = Math.pow(Math.min(advancement, 7), 1.5) * 3;
    return Math.min(score, 60);
  }
  private isThreatened(
    piece: GamePiece,
    enemyPieces: GamePiece[],
    allPieces: GamePiece[]
  ): boolean {
    return enemyPieces.some(enemy => {
      const captures = this.gameLogic.computeCaptureSequences(enemy, allPieces);
      return captures.some(seq =>
        seq.some(step => PositionUtils.equals(step.capturedPos, piece.gridPos))
      );
    });
  }
  private hasSupport(piece: GamePiece, allyPieces: GamePiece[]): boolean {
    return allyPieces.some(ally => {
      if (PositionUtils.equals(ally.gridPos, piece.gridPos)) return false;
      const dx = Math.abs(ally.gridPos.x - piece.gridPos.x);
      const dz = Math.abs(ally.gridPos.z - piece.gridPos.z);
      return dx === 1 && dz === 1;
    });
  }
  private countCaptures(pieces: GamePiece[], allPieces: GamePiece[]): number {
    let totalCaptures = 0;
    for (const p of pieces) {
      const sequences = this.gameLogic.computeCaptureSequences(p, allPieces);
      for (const seq of sequences) {
        totalCaptures += seq.length;
      }
    }
    return Math.min(totalCaptures, 50);
  }
}