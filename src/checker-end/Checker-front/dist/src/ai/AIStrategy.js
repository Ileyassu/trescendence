export class AIStrategy {
    color;
    startTime = 0;
    isTimedOut = false;
    maxThinkingTime = 1000;
    constructor(color, thinkingTime) {
        this.color = color;
        this.maxThinkingTime = thinkingTime;
    }
    startTimer() {
        this.startTime = Date.now();
        this.isTimedOut = false;
    }
    isTimeUp() {
        if (this.isTimedOut)
            return true;
        const elapsed = Date.now() - this.startTime;
        if (elapsed > this.maxThinkingTime) {
            this.isTimedOut = true;
            return true;
        }
        return false;
    }
}
//# sourceMappingURL=AIStrategy.js.map