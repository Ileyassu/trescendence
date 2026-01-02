import type { GamePiece, CaptureSequence } from "../types.js";
import { Variant } from "../types.js";
export declare class CaptureCalculator {
    private boardSize;
    private variant;
    constructor(boardSize: number, variant: Variant);
    updateConfig(boardSize: number, variant: Variant): void;
    computeCaptureSequences(piece: GamePiece, pieces: GamePiece[]): CaptureSequence[];
    private computeAmericanCaptures;
    private computeTurkishCaptures;
    private computeInternationalCaptures;
}
//# sourceMappingURL=CaptureCalculator.d.ts.map