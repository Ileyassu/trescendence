import type { GameScore } from "../types.js";
export class UIManager {
  private redScoreEl: HTMLSpanElement;
  private blueScoreEl: HTMLSpanElement;
  private messageEl: HTMLDivElement;
  private redTimerEl: HTMLSpanElement | null;
  private blueTimerEl: HTMLSpanElement | null;
  private redBoxEl: HTMLElement | null;
  private blueBoxEl: HTMLElement | null;
  private redScoreSplitEl: HTMLSpanElement | null;
  private blueScoreSplitEl: HTMLSpanElement | null;
  private redTimerSplitEl: HTMLSpanElement | null;
  private blueTimerSplitEl: HTMLSpanElement | null;
  private redPanelHeaderEl: HTMLElement | null;
  private bluePanelHeaderEl: HTMLElement | null;
  private splitIndicatorLeft: HTMLElement | null = null;
  private splitIndicatorRight: HTMLElement | null = null;
  private wrongSideTimeout: number | null = null;
  private isSplitScreen: boolean = false;
  constructor() {
    this.redScoreEl = document.getElementById("red-score") as HTMLSpanElement;
    this.blueScoreEl = document.getElementById("blue-score") as HTMLSpanElement;
    this.messageEl = document.getElementById("message") as HTMLDivElement;
    this.redTimerEl = document.getElementById("red-timer") as HTMLSpanElement | null;
    this.blueTimerEl = document.getElementById("blue-timer") as HTMLSpanElement | null;
    this.redBoxEl = document.getElementById("red-box") as HTMLElement | null;
    this.blueBoxEl = document.getElementById("blue-box") as HTMLElement | null;
    this.redScoreSplitEl = document.getElementById("red-score-split") as HTMLSpanElement | null;
    this.blueScoreSplitEl = document.getElementById("blue-score-split") as HTMLSpanElement | null;
    this.redTimerSplitEl = document.getElementById("red-timer-split") as HTMLSpanElement | null;
    this.blueTimerSplitEl = document.getElementById("blue-timer-split") as HTMLSpanElement | null;
    this.redPanelHeaderEl = document.querySelector("#split-ui-left .split-panel-header") as HTMLElement | null;
    this.bluePanelHeaderEl = document.querySelector("#split-ui-right .split-panel-header") as HTMLElement | null;
    this.splitIndicatorLeft = document.getElementById("split-indicator-left");
    this.splitIndicatorRight = document.getElementById("split-indicator-right");
    this.isSplitScreen = document.body.classList.contains('split-screen');
  }
  public updateScore(score: GameScore): void {
    console.log('🎨 UIManager.updateScore called:', {red: score.red, blue: score.blue});
    console.log('🔴 Red element current value:', this.redScoreEl?.textContent, '→ new:', score.red);
    console.log('🔵 Blue element current value:', this.blueScoreEl?.textContent, '→ new:', score.blue);
    if (this.redScoreEl) {
      this.redScoreEl.textContent = score.red.toString();
      console.log('✅ Updated red score element to:', score.red);
    } else {
      console.error('❌ Red score element not found!');
    }
    if (this.blueScoreEl) {
      this.blueScoreEl.textContent = score.blue.toString();
      console.log('✅ Updated blue score element to:', score.blue);
    } else {
      console.error('❌ Blue score element not found!');
    }
    if (this.redScoreSplitEl) this.redScoreSplitEl.textContent = score.red.toString();
    if (this.blueScoreSplitEl) this.blueScoreSplitEl.textContent = score.blue.toString();
  }
  public updateTimers(redTime: number, blueTime: number, currentPlayer: "red" | "blue"): void {
    const formattedRed = this.formatTime(redTime);
    const formattedBlue = this.formatTime(blueTime);
    if (this.redTimerEl) this.redTimerEl.textContent = formattedRed;
    if (this.blueTimerEl) this.blueTimerEl.textContent = formattedBlue;
    if (this.redTimerSplitEl) this.redTimerSplitEl.textContent = formattedRed;
    if (this.blueTimerSplitEl) this.blueTimerSplitEl.textContent = formattedBlue;
    if (!this.isSplitScreen) {
      if (this.redBoxEl) {
        if (currentPlayer === "red") {
          this.redBoxEl.classList.add('active');
        } else {
          this.redBoxEl.classList.remove('active');
        }
      }
      if (this.blueBoxEl) {
        if (currentPlayer === "blue") {
          this.blueBoxEl.classList.add('active');
        } else {
          this.blueBoxEl.classList.remove('active');
        }
      }
    } else {
      if (this.redPanelHeaderEl) {
        if (currentPlayer === "red") {
          this.redPanelHeaderEl.classList.add('active');
        } else {
          this.redPanelHeaderEl.classList.remove('active');
        }
      }
      if (this.bluePanelHeaderEl) {
        if (currentPlayer === "blue") {
          this.bluePanelHeaderEl.classList.add('active');
        } else {
          this.bluePanelHeaderEl.classList.remove('active');
        }
      }
    }
    this.applyTimerWarning(this.redTimerEl, redTime, currentPlayer === "red");
    this.applyTimerWarning(this.blueTimerEl, blueTime, currentPlayer === "blue");
    this.applyTimerWarning(this.redTimerSplitEl, redTime, currentPlayer === "red");
    this.applyTimerWarning(this.blueTimerSplitEl, blueTime, currentPlayer === "blue");
  }
  private applyTimerWarning(timerEl: HTMLElement | null, time: number, isActive: boolean): void {
    if (!timerEl) return;
    if (time < 30 && isActive) {
      timerEl.style.color = "#ff3333";
      timerEl.style.fontWeight = "bold";
    } else if (time < 60 && isActive) {
      timerEl.style.color = "#ffaa33";
      timerEl.style.fontWeight = "600";
    } else {
      timerEl.style.color = "#fff";
      timerEl.style.fontWeight = "normal";
    }
  }
  private formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `⏱️ ${mins}:${secs.toString().padStart(2, '0')}`;
  }
  public updateMessage(message: string): void {
    if (this.messageEl && !this.isSplitScreen) {
      this.messageEl.textContent = message;
      this.messageEl.classList.remove('error');
    }
  }
  public showTurn(player: "red" | "blue", isAI: boolean, aiThinking: boolean): void {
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
  public showContinueCapture(player: "red" | "blue"): void {
    const emoji = player === "red" ? "🔴" : "🔵";
    const playerName = player === "red" ? "Red" : "Blue";
    if (!this.isSplitScreen) {
      this.updateMessage(`${emoji} ${playerName} - Continue Capture! 🎯`);
    }
  }
  public showWinner(winner: "red" | "blue"): void {
    const emoji = winner === "red" ? "🔴" : "🔵";
    const winnerName = winner === "red" ? "Red" : "Blue";
    setTimeout(() => {
      alert(`🎉 ${emoji} ${winnerName} WINS! 🎉`);
    }, 500);
  }
  public showTimeout(winner: "red" | "blue"): void {
    const emoji = winner === "red" ? "🔴" : "🔵";
    const loserName = winner === "red" ? "Blue" : "Red";
    const winnerName = winner === "red" ? "Red" : "Blue";
    setTimeout(() => {
      alert(`⏰ Time's Up!\n\n${loserName} ran out of time.\n${emoji} ${winnerName} WINS! 🎉`);
    }, 500);
  }
  public showWrongSideMessage(currentPlayer: "red" | "blue"): void {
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
  public updateSplitScreenIndicator(currentPlayer: "red" | "blue"): void {
    if (!this.splitIndicatorLeft || !this.splitIndicatorRight) return;
    if (currentPlayer === "red") {
      this.splitIndicatorLeft.classList.add("active");
      this.splitIndicatorLeft.innerHTML = "🔴 <span>YOUR TURN!</span>";
      this.splitIndicatorRight.classList.remove("active");
      this.splitIndicatorRight.innerHTML = "🔵 <span>Wait...</span>";
    } else {
      this.splitIndicatorLeft.classList.remove("active");
      this.splitIndicatorLeft.innerHTML = "🔴 <span>Wait...</span>";
      this.splitIndicatorRight.classList.add("active");
      this.splitIndicatorRight.innerHTML = "🔵 <span>YOUR TURN!</span>";
    }
  }
  public showMessage(text: string, type: 'info' | 'success' | 'error' = 'info', duration: number = 2000): void {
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