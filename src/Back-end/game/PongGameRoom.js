const PongService = require("../services/PongService");
const time = require("../utils/time");

const green = "\x1b[32m";
const reset = "\x1b[0m";
const bold = "\x1b[1m";

class PongGameRoom {
  constructor(playerLeft, playerRight, _leftusername, _rightusername) {
    this.left = playerLeft;
    this.right = playerRight;
    this.leftusername = _leftusername ||"player1";
    this.rightusername = _rightusername ||"player2";
    this.speedX = 0.04;
    this.speedY = 0.04;
    this.scoreLeft = 0;
    this.scoreRight = 0;

    this.leftUserId = playerLeft.userId;
    this.rightUserId = playerRight.userId;
    this.matchId = null;

    // Flag to prevent duplicate game end processing
    this.gameEnded = false;

    this.state = {
      ballX: 0,
      ballY: 0,
      leftY: 0,
      rightY: 0,
    };

    this.createMatchRecord();

    this.send(this.left, { type: "assignPaddle", paddle: "left", usernames: [this.leftusername,this.rightusername] });
    this.send(this.right, { type: "assignPaddle", paddle: "right", usernames: [this.rightusername,this.leftusername] });

    this.startGameLoop();
  }

  async createMatchRecord() {
    try {
      const match = await PongService.createMatch(
        this.leftUserId,
        this.rightUserId
      );
      this.matchId = match.id;
      console.log(
        `${time()} ${green}${bold}[PONG]${reset} ${bold}Match created in DB: ${
          this.matchId
        }, Players: ${this.leftUserId} vs ${this.rightUserId}${reset}`
      );
    } catch (error) {
      console.error(`${time()} [ERROR] Failed to create match record:`, error);
    }
  }

  send(socket, message) {
    if (socket.readyState === 1) {
      socket.send(JSON.stringify(message));
    }
  }

  broadcast(message) {
    this.send(this.left, message);
    this.send(this.right, message);
  }

  updatePaddle(socket, newY) {
    if (socket === this.left) {
      this.state.leftY = newY;
    } else if (socket === this.right) {
      this.state.rightY = newY;
    }
  }

  resetBall() {
    this.state.ballX = 0;
    this.state.ballY = 0;
  }

  checkPaddleCollision(paddlex, paddley) {
    const ballRadius = 0.1;
    const paddleThickness = 0.01;
    const halfofz = 0.6;

    const zCollision =
      this.state.ballY >= paddley - halfofz &&
      this.state.ballY <= paddley + halfofz;
    if (!zCollision) return;

    const ballX = this.state.ballX;

    if (this.speedX < 0) {
      const ballLeftEdge = ballX - ballRadius;
      const paddleRightEdge = paddlex + paddleThickness;

      if (ballLeftEdge <= paddleRightEdge && ballX > paddlex) {
        this.speedX = -this.speedX;
        this.state.ballX = paddleRightEdge + ballRadius;
        this.addSeepd();
      }
    } else {
      const ballRightEdge = ballX + ballRadius;
      const paddleLeftEdge = paddlex - paddleThickness;

      if (ballRightEdge >= paddleLeftEdge && ballX < paddlex) {
        this.speedX = -this.speedX;
        this.state.ballX = paddleLeftEdge - ballRadius;
        this.addSeepd();
      }
    }
  }
  addSeepd () {
    if (Math.abs(this.speedX) < 0.5  && this.speedX > 0)
      this.speedX +=  0.001;
  if (Math.abs(this.speedX) < 0.5  && this.speedX < 0)
      this.speedX -=  0.001;
  if (Math.abs(this.speedY) < 0.5 && this.speedY > 0)
      this.speedY +=  0.001;
  if (Math.abs(this.speedY) < 0.5 && this.speedY < 0)
      this.speedY -=  0.001;
  }
  updateBall() {
    this.state.ballX += this.speedX;
    this.state.ballY += this.speedY;
    const wallExtent = 0.1;
    if (this.state.ballY > 3 - wallExtent) {
      this.state.ballY = 3 - wallExtent;
      this.speedY = -this.speedY;
    }
    if (this.state.ballY < -3 + wallExtent) {
      this.state.ballY = -3 + wallExtent;
      this.speedY = -this.speedY;
    }

    if (this.state.ballX < -6 || this.state.ballX > 6) {
      this.speedX = -this.speedX;

      if (this.state.ballX < -6) {
        this.scoreRight++;
        console.log(
          `${time()} ${green}${bold}[PONG]${reset} GOAL RIGHT: ${
            this.scoreRight
          }`
        );
        this.broadcast({
          type: "pointScored",
          player: "right",
          newScore: this.scoreRight,
        });
      } else {
        this.scoreLeft++;
        console.log(
          `${time()} ${green}${bold}[PONG]${reset} GOAL LEFT: ${this.scoreLeft}`
        );
        this.broadcast({
          type: "pointScored",
          player: "left",
          newScore: this.scoreLeft,
        });
      }

      if (this.scoreLeft >= 7) {
        this.end_game("left");
      } else if (this.scoreRight >= 7) {
        this.end_game("right");
      }

      this.resetBall();
    }
  }

  startGameLoop() {
    this.interval = setInterval(() => {
      this.checkPaddleCollision(-5.5, this.state.leftY);
      this.checkPaddleCollision(5.5, this.state.rightY);
      this.updateBall();

      this.broadcast({
        type: "gameState",
        state: this.state,
      });
    }, 1000 / 60);
  }

  cleanup() {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.broadcast({ type: "error", code: 501 });
  }
  // Handle player disconnect - the disconnected player loses
  async handlePlayerDisconnect(disconnectedSocket) {
    // Prevent duplicate processing
    if (this.gameEnded) {
      console.log(
        `${time()} ${green}${bold}[PONG]${reset} ${bold}Game already ended, skipping duplicate disconnect handling${reset}`
      );
      return;
    }
    this.gameEnded = true;

    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }

    // Determine winner (the one who didn't disconnect)
    const winner = disconnectedSocket === this.left ? "right" : "left";

    // Set final score - winner gets 7, loser gets current score
    if (winner === "left") {
      this.scoreLeft = 7;
    } else {
      this.scoreRight = 7;
    }

    console.log(
      `${time()} ${green}${bold}[PONG]${reset} ${bold}Player disconnected. Winner: ${winner}, Score: ${
        this.scoreLeft
      }-${this.scoreRight}${reset}`
    );

    // Save match result only if NOT a tournament match
    // Tournament matches are saved separately via TournamentService
    if (this.matchId && !this.isTournament) {
      try {
        await PongService.updateMatchScore(
          this.matchId,
          this.scoreLeft,
          this.scoreRight
        );
        console.log(
          `${time()} ${green}${bold}[PONG]${reset} ${bold}Match ${
            this.matchId
          } completed (disconnect). Winner: ${winner}${reset}`
        );
      } catch (error) {
        console.error(`${time()} [ERROR] Failed to update match score:`, error);
      }
    } else if (this.isTournament) {
      console.log(
        `${time()} ${green}${bold}[PONG]${reset} ${bold}Tournament match ${
          this.matchId
        } completed (disconnect). Winner: ${winner}. Will be saved to tournament table by winner.${reset}`
      );
    }

    // Notify the remaining player (send to both, but disconnected socket will fail gracefully)
    const gameOverMessage = {
      type: "gameOver",
      winner: winner,
      leftScore: this.scoreLeft,
      rightScore: this.scoreRight,
      reason: "opponent_disconnected",
    };

    // Send to the connected (winning) player
    const connectedSocket =
      disconnectedSocket === this.left ? this.right : this.left;
    this.send(connectedSocket, gameOverMessage);

    console.log(
      `${time()} ${green}${bold}[PONG]${reset} ${bold}Sent gameOver message to winning player${reset}`
    );
  }
  async end_game(winner) {
    // Prevent duplicate processing
    if (this.gameEnded) {
      console.log(
        `${time()} ${green}${bold}[PONG]${reset} ${bold}Game already ended, skipping duplicate end_game call${reset}`
      );
      return;
    }
    this.gameEnded = true;

    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }

    // Only save to pong_matches if this is NOT a tournament match
    // Tournament matches are saved separately via TournamentService
    if (this.matchId && !this.isTournament) {
      try {
        await PongService.updateMatchScore(
          this.matchId,
          this.scoreLeft,
          this.scoreRight
        );
        console.log(
          `${time()} ${green}${bold}[PONG]${reset} ${bold}Match ${
            this.matchId
          } completed and saved. Winner: ${winner}, Score: ${this.scoreLeft}-${
            this.scoreRight
          }${reset}`
        );
      } catch (error) {
        console.error(`${time()} [ERROR] Failed to update match score:`, error);
      }
    } else if (this.isTournament) {
      console.log(
        `${time()} ${green}${bold}[PONG]${reset} ${bold}Tournament match ${
          this.matchId
        } completed. Winner: ${winner}, Score: ${this.scoreLeft}-${
          this.scoreRight
        }. Will be saved to tournament table by winner.${reset}`
      );
    }

    this.broadcast({
      type: "gameOver",
      winner: winner,
      leftScore: this.scoreLeft,
      rightScore: this.scoreRight,
    });
  }
}

module.exports = { PongGameRoom };
