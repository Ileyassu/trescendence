import type { GamePiece } from "../types.js";
import type { AIMove } from "../types/AITypes.js";
export declare abstract class AIStrategy {
    protected color: "red" | "blue";
    protected startTime: number;
    protected isTimedOut: boolean;
    protected maxThinkingTime: number;
    constructor(color: "red" | "blue", thinkingTime: number);
    protected startTimer(): void;
    protected isTimeUp(): boolean;
    abstract getBestMove(pieces: GamePiece[], boardSize: number): AIMove | null;
}
//# sourceMappingURL=AIStrategy.d.ts.map