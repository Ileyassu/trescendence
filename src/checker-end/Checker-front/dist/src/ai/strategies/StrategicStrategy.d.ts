import { AIStrategy } from "../AIStrategy.js";
import type { GamePiece } from "../../types.js";
import type { AIMove } from "../../types/AITypes.js";
import { Variant } from "../../types.js";
export declare class StrategicStrategy extends AIStrategy {
    private gameLogic;
    constructor(color: "red" | "blue", variant: Variant, boardSize: number);
    getBestMove(pieces: GamePiece[], boardSize: number): AIMove | null;
    private findBestCaptures;
    private evaluateStrategicMoves;
    private evaluatePosition;
    private advancementScore;
    private isPositionThreatened;
    private hasAllySupport;
    private threatensPiece;
}
//# sourceMappingURL=StrategicStrategy.d.ts.map