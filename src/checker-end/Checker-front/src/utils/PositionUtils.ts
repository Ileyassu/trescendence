import type { GridPosition, GamePiece } from "../types.js";
export class PositionUtils {
  public static equals(pos1: GridPosition, pos2: GridPosition): boolean {
    return pos1.x === pos2.x && pos1.z === pos2.z;
  }
  public static toKey(pos: GridPosition): string {
    return `${pos.x},${pos.z}`;
  }
  public static fromKey(key: string): GridPosition {
    const [xStr, zStr] = key.split(",");
    return { x: Number(xStr), z: Number(zStr) };
  }
  public static isOnEdge(pos: GridPosition, boardSize: number): boolean {
    return pos.x === 0 || pos.x === boardSize - 1 ||
           pos.z === 0 || pos.z === boardSize - 1;
  }
  public static getCenterDistance(pos: GridPosition, boardSize: number): number {
    const center = (boardSize - 1) / 2;
    return Math.abs(pos.x - center) + Math.abs(pos.z - center);
  }
  public static isPromotion(piece: GamePiece, target: GridPosition, boardSize: number): boolean {
    if (piece.isKing) return false;
    return (piece.color === "red" && target.z === boardSize - 1) ||
           (piece.color === "blue" && target.z === 0);
  }
  public static buildOccupiedMap(pieces: GamePiece[], ignorePiece?: GamePiece): Map<string, GamePiece> {
    const map = new Map<string, GamePiece>();
    pieces.forEach(piece => {
      if (piece !== ignorePiece) {
        map.set(this.toKey(piece.gridPos), piece);
      }
    });
    return map;
  }
}