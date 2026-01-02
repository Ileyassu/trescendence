import { AIStrategy } from "../AIStrategy.js";
import type { GamePiece } from "../../types.js";
import type { AIMove } from "../../types/AITypes.js";
import { Variant } from "../../types.js";
export declare class MinimaxStrategy extends AIStrategy {
    private gameLogic;
    private evaluator;
    private transpositionTable;
    private readonly MAX_TABLE_SIZE;
    private nodeCount;
    private lastNodeCount;
    private lastMaxDepth;
    private lastSearchTime;
    constructor(color: "red" | "blue", variant: Variant, boardSize: number);
    private validateEvaluator;
    getBestMove(pieces: GamePiece[], boardSize: number): AIMove | null;
    private calculateMaxDepth;
    private searchAtDepth;
    private minimax;
    private quiescence;
    private orderMoves;
    private calculateBranchLimit;
    private hashState;
    private storeTransposition;
    private simulateMove;
}
//# sourceMappingURL=MinimaxStrategy.d.ts.map