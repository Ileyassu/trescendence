import { Scene, StandardMaterial } from "@babylonjs/core";
import type { GamePiece, GameSquare } from "../types.js";
import { Variant } from "../types.js";
export declare class BoardManager {
    private scene;
    private materials;
    private boardSize;
    private variant;
    private squares;
    private pieces;
    constructor(scene: Scene, materials: {
        [key: string]: StandardMaterial;
    }, boardSize: number, variant: Variant);
    updateBoardSize(size: number): void;
    updateVariant(variant: Variant): void;
    createBoard(): void;
    createPiece(x: number, z: number, color: "red" | "blue", isKing?: boolean): GamePiece;
    private addKingCrown;
    createAllPieces(): void;
    promoteToKing(piece: GamePiece): void;
    private getPieceMaterial;
    clearSquares(): void;
    clearPieces(): void;
    getSquares(): GameSquare[];
    getPieces(): GamePiece[];
    removePiece(piece: GamePiece): void;
}
//# sourceMappingURL=BoardManager.d.ts.map