import type { GamePiece } from "../types.js";
import { Variant } from "../types.js";
import type { AIMove, AIDifficulty } from "../types/AITypes.js";
export declare class AIPlayer {
    private difficulty;
    private color;
    private variant;
    private boardSize;
    private strategy;
    private startTime;
    constructor(difficulty: AIDifficulty, color: "red" | "blue", variant: Variant, boardSize: number);
    private createStrategy;
    setDifficulty(difficulty: AIDifficulty): void;
    getBestMove(pieces: GamePiece[], boardSize: number): AIMove | null;
    getThinkingTime(): number;
}
//# sourceMappingURL=AIPlayer.d.ts.map