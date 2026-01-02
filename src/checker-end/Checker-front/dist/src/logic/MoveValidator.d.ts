import type { GamePiece, GridPosition, MoveResult } from "../types.js";
import { Variant } from "../types.js";
import { CaptureCalculator } from "./CaptureCalculator.js";
export declare class MoveValidator {
    private boardSize;
    private variant;
    private captureCalc;
    constructor(boardSize: number, variant: Variant, captureCalc: CaptureCalculator);
    updateConfig(boardSize: number, variant: Variant): void;
    tryMove(piece: GamePiece, target: GridPosition, pieces: GamePiece[], currentPlayer: "red" | "blue", mustCaptureAgain: boolean): MoveResult;
    private tryMoveTurkish;
    private validateMaximumCapture;
    private tryMoveDiagonal;
    private isDirectionAllowed;
    private hasAvailableCapturesGlobal;
}
//# sourceMappingURL=MoveValidator.d.ts.map