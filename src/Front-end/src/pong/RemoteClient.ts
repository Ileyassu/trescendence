import { Scene, Vector3 } from "@babylonjs/core";
import { Paddle } from "./shared/Paddle";
import { Ball } from "./shared/Ball";
import { GameState } from "./shared/types";



export interface GameOverData {
  winner: "left" | "right";
  leftScore: number;
  rightScore: number;
  myPaddle: "left" | "right" | null;
  reason?: "opponent_disconnected" | "normal";
}

export class RemoteClient {
  private scene: Scene;
  private leftPaddle: Paddle;
  private rightPaddle: Paddle;
  private ball: Ball;
  private ws: WebSocket | null = null;
  private myname: string = "Player1";
  private player2: string = "Player2";
  private myPaddle: "left" | "right" | null = null;
  private onGameOver: ((data: GameOverData) => void) | null = null;

  constructor(scene: Scene, playerName: string) {
    this.scene = scene;
    this.myname = playerName;
    this.leftPaddle = new Paddle(
      scene,
      new Vector3(-5.5, 0.1, 0),
      playerName,
      "#06b6d4"
    );

    this.rightPaddle = new Paddle(
      scene,
      new Vector3(5.5, 0.1, 0),
      "Opponent",
      "#ec4899"
    );
    this.ball = new Ball(scene, new Vector3(0, 0.15, 0));

    this.setupControls();
  }

  private setupControls() {
    const canvas = this.scene.getEngine().getRenderingCanvas();
    if (!canvas) return;

    const inputMap: { [key: string]: boolean } = {};

    window.addEventListener("keydown", (event) => {
      inputMap[event.key] = true;
    });

    window.addEventListener("keyup", (event) => {
      inputMap[event.key] = false;
    });

    this.scene.onBeforeRenderObservable.add(() => {
      if (!this.myPaddle) return;

      const paddle =
        this.myPaddle === "left" ? this.leftPaddle : this.rightPaddle;
      let moved = false;

      if (inputMap["w"] || inputMap["W"] || inputMap["ArrowUp"]) {
        paddle.moveUp(0.1);
        moved = true;
      }
      if (inputMap["s"] || inputMap["S"] || inputMap["ArrowDown"]) {
        paddle.moveDown(0.1);
        moved = true;
      }

      if (moved) {
        this.sendPaddleMove(paddle.mesh.position.z);
      }
    });
  }

  connect(onGameOver: (data: GameOverData) => void) {
    this.onGameOver = onGameOver;

    const token = localStorage.getItem("token");
    if (!token) {
      throw new Error("Not authenticated");
    }

    this.ws = new WebSocket(`wss://${window.location.hostname}:3000/ws/pong?token=${token}`);

    this.ws.onopen = () => {
      console.log("✅ Connected to Pong server");
      this.send({ type: "join" , username: this.myname  });
    };

    this.ws.onmessage = (event) => {
      this.handleMessage(event);
    };

    this.ws.onerror = (error) => {
      console.error("❌ WebSocket error:", error);
    };

    this.ws.onclose = () => {
      console.log("🔌 Disconnected from Pong server");
    };
  }

  connectTournament(
    matchId: number,
    isPlayer1: boolean,
    onGameOver: (data: GameOverData) => void,
    onWaiting?: () => void,
    onGameStart?: () => void
  ) {
    this.onGameOver = onGameOver;

    const token = localStorage.getItem("token");
    if (!token) {
      throw new Error("Not authenticated");
    }

    this.ws = new WebSocket(`wss://${window.location.hostname}:3000/ws/pong?token=${token}`);

    this.ws.onopen = () => {
      console.log("✅ Connected to Pong server for tournament match");
      this.send({ type: "join_tournament", matchId, isPlayer1, username: this.myname });
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "waiting") {
        console.log("⏳ Waiting for opponent in tournament match");
        onWaiting?.();
      } else if (data.type === "assignPaddle") {
        onGameStart?.();
        this.handleMessage(event);
      } else {
        this.handleMessage(event);
      }
    };

    this.ws.onerror = (error) => {
      console.error("❌ WebSocket error:", error);
    };

    this.ws.onclose = () => {
      console.log("🔌 Disconnected from Pong server");
    };
  }

  connectChallenge(
    challengeId: string,
    challengerId: number,
    challengedId: number,
    onGameOver: (data: GameOverData) => void,
    onWaiting?: () => void,
    onGameStart?: () => void
  ) {
    this.onGameOver = onGameOver;

    const token = localStorage.getItem("token");
    if (!token) {
      throw new Error("Not authenticated");
    }

    this.ws = new WebSocket(`wss://${window.location.hostname}:3000/ws/pong?token=${token}`);

    this.ws.onopen = () => {
      console.log("✅ Connected to Pong server for challenge match");
      console.log("📤 Sending challenge join:", {
        challengeId,
        challengerId,
        challengedId,
      });
      this.send({
        type: "join_challenge",
        challengeId,
        challengerId,
        challengedId,
        username: this.myname,
      });
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "waiting") {
        console.log("⏳ Waiting for opponent in challenge match");
        onWaiting?.();
      } else if (data.type === "assignPaddle") {
        onGameStart?.();
        this.handleMessage(event);
      } else if (data.type === "error") {
        console.error("❌ Challenge error:", data.message);
      } else {
        this.handleMessage(event);
      }
    };

    this.ws.onerror = (error) => {
      console.error("❌ WebSocket error:", error);
    };

    this.ws.onclose = () => {
      console.log("🔌 Disconnected from Pong server");
    };
  }

  private handleMessage(event: MessageEvent) {
    const data = JSON.parse(event.data);

    if (data.type === "assignPaddle") {
      this.myPaddle = data.paddle;
      console.log(`🎮 Assigned paddle: ${this.myPaddle}`);
      this.myname = data.usernames[0] || "Player1";
      this.player2 = data.usernames[1] || "Player2";
      if (this.myPaddle === "left") {
        this.leftPaddle.updateUsername( this.myname);
        this.rightPaddle.updateUsername( this.player2);
        this.leftPaddle.username = "You";
      } else {
        this.rightPaddle.updateUsername( this.myname);
        this.leftPaddle.updateUsername( this.player2);
        this.rightPaddle.username = "You";
      }
    } else if (data.type === "gameState") {
      this.updateGameState(data.state);
    } else if (data.type === "pointScored") {
      const paddle =
        data.player === "left" ? this.leftPaddle : this.rightPaddle;
      paddle.updateScore(data.newScore);
    } else if (data.type === "gameOver") {
      console.log("🏁 Received gameOver - RAW data:", JSON.stringify(data));
      console.log("🏁 Winner value:", data.winner);
      console.log("🏁 Winner type:", typeof data.winner);
      console.log("🏁 Winner stringified:", JSON.stringify(data.winner));
      console.log(
        "🏁 leftScore:",
        data.leftScore,
        "rightScore:",
        data.rightScore
      );
      console.log("🏁 myPaddle:", this.myPaddle);
      console.log("🏁 reason:", data.reason);

      const gameOverData = {
        winner: data.winner,
        leftScore: data.leftScore ?? 0,
        rightScore: data.rightScore ?? 0,
        myPaddle: this.myPaddle,
        reason: data.reason || "normal",
      };

      console.log("🏁 Calling onGameOver with:", JSON.stringify(gameOverData));

      this.onGameOver?.(gameOverData);
    } else if (data.type === "error") {
      console.error("❌ Game error:", data.code);
    }
  }

  private updateGameState(state: GameState) {
    this.ball.setPosition(state.ballX, 0.15, state.ballY);

    this.leftPaddle.setPosition(state.leftY);
    this.rightPaddle.setPosition(state.rightY);
  }

  private sendPaddleMove(z: number) {
    this.send({ type: "move", y: z });
  }

  private send(data: any) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect() {
    this.ws?.close();
    this.ws = null;
  }
}
