import type { GameScore } from "../types.js";
export declare class UIManager {
    private redScoreEl;
    private blueScoreEl;
    private messageEl;
    private redTimerEl;
    private blueTimerEl;
    private redBoxEl;
    private blueBoxEl;
    private redScoreSplitEl;
    private blueScoreSplitEl;
    private redTimerSplitEl;
    private blueTimerSplitEl;
    private redPanelHeaderEl;
    private bluePanelHeaderEl;
    private splitIndicatorLeft;
    private splitIndicatorRight;
    private wrongSideTimeout;
    private isSplitScreen;
    constructor();
    updateScore(score: GameScore): void;
    updateTimers(redTime: number, blueTime: number, currentPlayer: "red" | "blue"): void;
    private applyTimerWarning;
    private formatTime;
    updateMessage(message: string): void;
    showTurn(player: "red" | "blue", isAI: boolean, aiThinking: boolean): void;
    showContinueCapture(player: "red" | "blue"): void;
    showWinner(winner: "red" | "blue"): void;
    showTimeout(winner: "red" | "blue"): void;
    showWrongSideMessage(currentPlayer: "red" | "blue"): void;
    updateSplitScreenIndicator(currentPlayer: "red" | "blue"): void;
    showMessage(text: string, type?: 'info' | 'success' | 'error', duration?: number): void;
}
//# sourceMappingURL=UIManager.d.ts.map