import { Scene, Vector3 } from "@babylonjs/core";
import { Paddle } from "./shared/Paddle";
import { Ball } from "./shared/Ball";
import { GameState } from "./shared/types";

export class RemoteClient {
  private scene: Scene;
  private leftPaddle: Paddle;
  private rightPaddle: Paddle;
  private ball: Ball;
  private ws: WebSocket | null = null;
  private myPaddle: "left" | "right" | null = null;
  private onGameOver: ((winner: "left" | "right") => void) | null = null;

  constructor(scene: Scene, playerName: string) {
    this.scene = scene;

    // Create game objects (will be controlled by server)
    // Left paddle is on the LEFT side (negative X)
    this.leftPaddle = new Paddle(
      scene,
      new Vector3(-5.5, 0.1, 0),
      playerName,
      "#06b6d4"
    );
    // Right paddle is on the RIGHT side (positive X)
    this.rightPaddle = new Paddle(
      scene,
      new Vector3(5.5, 0.1, 0),
      "Opponent",
      "#ec4899"
    );
    this.ball = new Ball(scene, new Vector3(0, 0.15, 0));

    // Setup mouse/keyboard control
    this.setupControls();
  }

  private setupControls() {
    const canvas = this.scene.getEngine().getRenderingCanvas();
    if (!canvas) return;

    canvas.addEventListener("mousemove", (e) => {
      if (!this.myPaddle) return;

      const rect = canvas.getBoundingClientRect();
      const mouseY = e.clientY - rect.top;

      // Convert to game coordinates (-3 to 3)
      const centerY = canvas.height / 2;
      let mouseZ = -((mouseY - centerY) / centerY) * 3;
      mouseZ = Math.max(-3, Math.min(3, mouseZ));

      this.sendPaddleMove(mouseZ);
    });

    // Also support keyboard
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

  connect(onGameOver: (winner: "left" | "right") => void) {
    this.onGameOver = onGameOver;

    const token = localStorage.getItem("token");
    if (!token) {
      throw new Error("Not authenticated");
    }

    this.ws = new WebSocket(`wss://localhost:3000/ws/pong?token=${token}`);

    this.ws.onopen = () => {
      console.log("✅ Connected to Pong server");
      this.send({ type: "join" });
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

  // Connect to a specific tournament match
  connectTournament(
    matchId: number,
    isPlayer1: boolean,
    onGameOver: (winner: "left" | "right") => void,
    onWaiting?: () => void,
    onGameStart?: () => void
  ) {
    this.onGameOver = onGameOver;

    const token = localStorage.getItem("token");
    if (!token) {
      throw new Error("Not authenticated");
    }

    this.ws = new WebSocket(`wss://localhost:3000/ws/pong?token=${token}`);

    this.ws.onopen = () => {
      console.log("✅ Connected to Pong server for tournament match");
      this.send({ type: "join_tournament", matchId, isPlayer1 });
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      // Handle waiting message for tournament
      if (data.type === "waiting") {
        console.log("⏳ Waiting for opponent in tournament match");
        onWaiting?.();
      } else if (data.type === "assignPaddle") {
        // Game is starting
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

  // Connect to a private challenge game (from chat invite)
  connectChallenge(
    challengeId: string,
    challengerId: number,
    challengedId: number,
    onGameOver: (winner: "left" | "right") => void,
    onWaiting?: () => void,
    onGameStart?: () => void
  ) {
    this.onGameOver = onGameOver;

    const token = localStorage.getItem("token");
    if (!token) {
      throw new Error("Not authenticated");
    }

    this.ws = new WebSocket(`wss://localhost:3000/ws/pong?token=${token}`);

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
      });
    };

    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      // Handle waiting message for challenge
      if (data.type === "waiting") {
        console.log("⏳ Waiting for opponent in challenge match");
        onWaiting?.();
      } else if (data.type === "assignPaddle") {
        // Game is starting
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

      // Update paddle names
      if (this.myPaddle === "left") {
        this.leftPaddle.username = "You";
      } else {
        this.rightPaddle.username = "You";
      }
    } else if (data.type === "gameState") {
      this.updateGameState(data.state);
    } else if (data.type === "pointScored") {
      const paddle =
        data.player === "left" ? this.leftPaddle : this.rightPaddle;
      paddle.updateScore(data.newScore);
    } else if (data.type === "gameOver") {
      this.onGameOver?.(data.winner);
    } else if (data.type === "error") {
      console.error("❌ Game error:", data.code);
    }
  }

  private updateGameState(state: GameState) {
    // Update ball position
    this.ball.setPosition(state.ballX, 0.15, state.ballY);

    // Update paddle positions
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
