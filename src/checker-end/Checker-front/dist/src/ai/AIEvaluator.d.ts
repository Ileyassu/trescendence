import type { GamePiece } from "../types.js";
import { GameLogic } from "../logic/GameLogic.js";
export declare class AIEvaluator {
    private gameLogic;
    private color;
    private weights;
    constructor(gameLogic: GameLogic, color: "red" | "blue");
    evaluateBoard(pieces: GamePiece[], boardSize: number): number;
    private checkTerminalState;
    private safeDivide;
    private clampScore;
    private evaluateMaterial;
    private evaluateMobility;
    private evaluatePosition;
    private advancementScore;
    private isThreatened;
    private hasSupport;
    private countCaptures;
}
//# sourceMappingURL=AIEvaluator.d.ts.map