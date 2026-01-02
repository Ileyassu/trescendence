import type { GridPosition, GamePiece } from "../types.js";
export declare class PositionUtils {
    static equals(pos1: GridPosition, pos2: GridPosition): boolean;
    static toKey(pos: GridPosition): string;
    static fromKey(key: string): GridPosition;
    static isOnEdge(pos: GridPosition, boardSize: number): boolean;
    static getCenterDistance(pos: GridPosition, boardSize: number): number;
    static isPromotion(piece: GamePiece, target: GridPosition, boardSize: number): boolean;
    static buildOccupiedMap(pieces: GamePiece[], ignorePiece?: GamePiece): Map<string, GamePiece>;
}
//# sourceMappingURL=PositionUtils.d.ts.map