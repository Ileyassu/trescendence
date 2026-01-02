import { Variant } from "../types.js";
import { RandomStrategy } from "./strategies/RandomStrategy.js";
import { StrategicStrategy } from "./strategies/StrategicStrategy.js";
import { MinimaxStrategy } from "./strategies/MinimaxStrategy.js";
import { AI_THINKING_TIME } from "../config/GameConfig.js";
export class AIPlayer {
    difficulty;
    color;
    variant;
    boardSize;
    strategy;
    startTime = 0;
    constructor(difficulty, color, variant, boardSize) {
        this.difficulty = difficulty;
        this.color = color;
        this.variant = variant;
        this.boardSize = boardSize;
        this.strategy = this.createStrategy(difficulty);
    }
    createStrategy(difficulty) {
        switch (difficulty) {
            case "easy":
                return new RandomStrategy(this.color, this.variant, this.boardSize);
            case "medium":
                return new StrategicStrategy(this.color, this.variant, this.boardSize);
            case "hard":
                return new MinimaxStrategy(this.color, this.variant, this.boardSize);
            default:
                return new RandomStrategy(this.color, this.variant, this.boardSize);
        }
    }
    setDifficulty(difficulty) {
        this.difficulty = difficulty;
        this.strategy = this.createStrategy(difficulty);
    }
    getBestMove(pieces, boardSize) {
        this.startTime = Date.now();
        try {
            const move = this.strategy.getBestMove(pieces, boardSize);
            if (!move) {
                const fallback = new RandomStrategy(this.color, this.variant, boardSize);
                return fallback.getBestMove(pieces, boardSize);
            }
            return move;
        }
        catch (error) {
            const fallback = new RandomStrategy(this.color, this.variant, boardSize);
            return fallback.getBestMove(pieces, boardSize);
        }
    }
    getThinkingTime() {
        return AI_THINKING_TIME[this.difficulty];
    }
}
//# sourceMappingURL=AIPlayer.js.map