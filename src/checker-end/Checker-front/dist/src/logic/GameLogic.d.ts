import type { GamePiece, GridPosition, MoveResult, CaptureSequence } from "../types.js";
import { Variant } from "../types.js";
export declare class GameLogic {
    private boardSize;
    private variant;
    private captureCalc;
    private moveValidator;
    constructor(boardSize: number, variant: Variant);
    updateBoardSize(size: number): void;
    updateVariant(variant: Variant): void;
    computeCaptureSequences(piece: GamePiece, pieces: GamePiece[]): CaptureSequence[];
    hasAvailableCapturesGlobal(color: "red" | "blue", pieces: GamePiece[]): boolean;
    getLongestCaptureLength(color: "red" | "blue", pieces: GamePiece[]): number;
    isMoveMaximumCapture(piece: GamePiece, target: GridPosition, pieces: GamePiece[], color: "red" | "blue"): boolean;
    tryMove(piece: GamePiece, target: GridPosition, pieces: GamePiece[], currentPlayer: "red" | "blue", mustCaptureAgain: boolean): MoveResult;
    getValidMoveTargets(piece: GamePiece, pieces: GamePiece[], currentPlayer: "red" | "blue", mustCaptureAgain: boolean): GridPosition[];
    private isDirectionAllowed;
}
//# sourceMappingURL=GameLogic.d.ts.map