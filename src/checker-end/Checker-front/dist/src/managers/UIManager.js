export class UIManager {
    redScoreEl;
    blueScoreEl;
    messageEl;
    redTimerEl;
    blueTimerEl;
    redBoxEl;
    blueBoxEl;
    redScoreSplitEl;
    blueScoreSplitEl;
    redTimerSplitEl;
    blueTimerSplitEl;
    redPanelHeaderEl;
    bluePanelHeaderEl;
    splitIndicatorLeft = null;
    splitIndicatorRight = null;
    wrongSideTimeout = null;
    isSplitScreen = false;
    constructor() {
        this.redScoreEl = document.getElementById("red-score");
        this.blueScoreEl = document.getElementById("blue-score");
        this.messageEl = document.getElementById("message");
        this.redTimerEl = document.getElementById("red-timer");
        this.blueTimerEl = document.getElementById("blue-timer");
        this.redBoxEl = document.getElementById("red-box");
        this.blueBoxEl = document.getElementById("blue-box");
        this.redScoreSplitEl = document.getElementById("red-score-split");
        this.blueScoreSplitEl = document.getElementById("blue-score-split");
        this.redTimerSplitEl = document.getElementById("red-timer-split");
        this.blueTimerSplitEl = document.getElementById("blue-timer-split");
        this.redPanelHeaderEl = document.querySelector("#split-ui-left .split-panel-header");
        this.bluePanelHeaderEl = document.querySelector("#split-ui-right .split-panel-header");
        this.splitIndicatorLeft = document.getElementById("split-indicator-left");
        this.splitIndicatorRight = document.getElementById("split-indicator-right");
        this.isSplitScreen = document.body.classList.contains('split-screen');
    }
    updateScore(score) {
        console.log('🎨 UIManager.updateScore called:', { red: score.red, blue: score.blue });
        console.log('🔴 Red element current value:', this.redScoreEl?.textContent, '→ new:', score.red);
        console.log('🔵 Blue element current value:', this.blueScoreEl?.textContent, '→ new:', score.blue);
        if (this.redScoreEl) {
            this.redScoreEl.textContent = score.red.toString();
            console.log('✅ Updated red score element to:', score.red);
        }
        else {
            console.error('❌ Red score element not found!');
        }
        if (this.blueScoreEl) {
            this.blueScoreEl.textContent = score.blue.toString();
            console.log('✅ Updated blue score element to:', score.blue);
        }
        else {
            console.error('❌ Blue score element not found!');
        }
        if (this.redScoreSplitEl)
            this.redScoreSplitEl.textContent = score.red.toString();
        if (this.blueScoreSplitEl)
            this.blueScoreSplitEl.textContent = score.blue.toString();
    }
    updateTimers(redTime, blueTime, currentPlayer) {
        const formattedRed = this.formatTime(redTime);
        const formattedBlue = this.formatTime(blueTime);
        if (this.redTimerEl)
            this.redTimerEl.textContent = formattedRed;
        if (this.blueTimerEl)
            this.blueTimerEl.textContent = formattedBlue;
        if (this.redTimerSplitEl)
            this.redTimerSplitEl.textContent = formattedRed;
        if (this.blueTimerSplitEl)
            this.blueTimerSplitEl.textContent = formattedBlue;
        if (!this.isSplitScreen) {
            if (this.redBoxEl) {
                if (currentPlayer === "red") {
                    this.redBoxEl.classList.add('active');
                }
                else {
                    this.redBoxEl.classList.remove('active');
                }
            }
            if (this.blueBoxEl) {
                if (currentPlayer === "blue") {
                    this.blueBoxEl.classList.add('active');
                }
                else {
                    this.blueBoxEl.classList.remove('active');
                }
            }
        }
        else {
            if (this.redPanelHeaderEl) {
                if (currentPlayer === "red") {
                    this.redPanelHeaderEl.classList.add('active');
                }
                else {
                    this.redPanelHeaderEl.classList.remove('active');
                }
            }
            if (this.bluePanelHeaderEl) {
                if (currentPlayer === "blue") {
                    this.bluePanelHeaderEl.classList.add('active');
                }
                else {
                    this.bluePanelHeaderEl.classList.remove('active');
                }
            }
        }
        this.applyTimerWarning(this.redTimerEl, redTime, currentPlayer === "red");
        this.applyTimerWarning(this.blueTimerEl, blueTime, currentPlayer === "blue");
        this.applyTimerWarning(this.redTimerSplitEl, redTime, currentPlayer === "red");
        this.applyTimerWarning(this.blueTimerSplitEl, blueTime, currentPlayer === "blue");
    }
    applyTimerWarning(timerEl, time, isActive) {
        if (!timerEl)
            return;
        if (time < 30 && isActive) {
            timerEl.style.color = "#ff3333";
            timerEl.style.fontWeight = "bold";
        }
        else if (time < 60 && isActive) {
            timerEl.style.color = "#ffaa33";
            timerEl.style.fontWeight = "600";
        }
        else {
            timerEl.style.color = "#fff";
            timerEl.style.fontWeight = "normal";
        }
    }
    formatTime(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `⏱️ ${mins}:${secs.toString().padStart(2, '0')}`;
    }
    updateMessage(message) {
        if (this.messageEl && !this.isSplitScreen) {
            this.messageEl.textContent = message;
            this.messageEl.classList.remove('error');
        }
    }
    showTurn(player, isAI, aiThinking) {
        if (aiThinking) {
            this.updateMessage("🤖 AI is thinking...");
            return;
        }
        const emoji = player === "red" ? "🔴" : "🔵";
        const playerName = isAI && player === "blue" ? "AI" : (player === "red" ? "Red" : "Blue");
        if (!this.isSplitScreen) {
            this.updateMessage(`${emoji} ${playerName}'s Turn`);
        }
    }
    showContinueCapture(player) {
        const emoji = player === "red" ? "🔴" : "🔵";
        const playerName = player === "red" ? "Red" : "Blue";
        if (!this.isSplitScreen) {
            this.updateMessage(`${emoji} ${playerName} - Continue Capture! 🎯`);
        }
    }
    showWinner(winner) {
        const emoji = winner === "red" ? "🔴" : "🔵";
        const winnerName = winner === "red" ? "Red" : "Blue";
        setTimeout(() => {
            alert(`🎉 ${emoji} ${winnerName} WINS! 🎉`);
        }, 500);
    }
    showTimeout(winner) {
        const emoji = winner === "red" ? "🔴" : "🔵";
        const loserName = winner === "red" ? "Blue" : "Red";
        const winnerName = winner === "red" ? "Red" : "Blue";
        setTimeout(() => {
            alert(`⏰ Time's Up!\n\n${loserName} ran out of time.\n${emoji} ${winnerName} WINS! 🎉`);
        }, 500);
    }
    showWrongSideMessage(currentPlayer) {
        if (this.wrongSideTimeout) {
            clearTimeout(this.wrongSideTimeout);
        }
        const side = currentPlayer === "red" ? "LEFT" : "RIGHT";
        const emoji = currentPlayer === "red" ? "🔴" : "🔵";
        if (this.messageEl && !this.isSplitScreen) {
            this.messageEl.textContent = `⚠️ ${emoji} Click on ${side} side! It's ${currentPlayer}'s turn`;
            this.messageEl.classList.add('error');
            this.wrongSideTimeout = window.setTimeout(() => {
                this.showTurn(currentPlayer, false, false);
            }, 2000);
        }
    }
    updateSplitScreenIndicator(currentPlayer) {
        if (!this.splitIndicatorLeft || !this.splitIndicatorRight)
            return;
        if (currentPlayer === "red") {
            this.splitIndicatorLeft.classList.add("active");
            this.splitIndicatorLeft.innerHTML = "🔴 <span>YOUR TURN!</span>";
            this.splitIndicatorRight.classList.remove("active");
            this.splitIndicatorRight.innerHTML = "🔵 <span>Wait...</span>";
        }
        else {
            this.splitIndicatorLeft.classList.remove("active");
            this.splitIndicatorLeft.innerHTML = "🔴 <span>Wait...</span>";
            this.splitIndicatorRight.classList.add("active");
            this.splitIndicatorRight.innerHTML = "🔵 <span>YOUR TURN!</span>";
        }
    }
    showMessage(text, type = 'info', duration = 2000) {
        if (this.messageEl && !this.isSplitScreen) {
            this.messageEl.textContent = text;
            this.messageEl.classList.remove('error', 'success', 'info');
            this.messageEl.classList.add(type);
            if (duration > 0) {
                setTimeout(() => {
                    this.messageEl.textContent = '';
                    this.messageEl.classList.remove('error', 'success', 'info');
                }, duration);
            }
        }
    }
}
//# sourceMappingURL=UIManager.js.map