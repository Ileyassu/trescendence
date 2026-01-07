import { Scene } from "@babylonjs/core";
import { Vector3 } from "@babylonjs/core";
import { Paddle } from "../shared/Paddle";
import { Ball } from "../shared/Ball";

export class AIGame {
  private scene: Scene;
  private playerPaddle: Paddle;
  private aiPaddle: Paddle;
  private ball: Ball;
  private ballVelocity = { x: 0.04, z: 0.04 };
  private gameActive = false;
  private aiReactionTime = 0;
  private aiReactionDelay = 2;
  private onGameEnd: ((playerScore: number, aiScore: number) => void) | null =
    null;
  private keydownHandler: (event: KeyboardEvent) => void;
  private keyupHandler: (event: KeyboardEvent) => void;
  private renderObserver: any;

  constructor(
    scene: Scene,
    playerName: string,
    onGameEnd?: (playerScore: number, aiScore: number) => void
  ) {
    this.scene = scene;
    this.onGameEnd = onGameEnd || null;


    this.playerPaddle = new Paddle(
      scene,
      new Vector3(5.5, 0.1, 0),
      playerName,
      "#06b6d4"
    );


    this.aiPaddle = new Paddle(
      scene,
      new Vector3(-5.5, 0.1, 0),
      "AI",
      "#ec4899"
    );


    this.ball = new Ball(scene, new Vector3(0, 0.15, 0));


    this.setupControls();
  }

  private setupControls() {
    const inputMap: { [key: string]: boolean } = {};

    this.keydownHandler = (event) => {
      inputMap[event.key] = true;
    };

    this.keyupHandler = (event) => {
      inputMap[event.key] = false;
    };

    window.addEventListener("keydown", this.keydownHandler);
    window.addEventListener("keyup", this.keyupHandler);

    this.renderObserver = this.scene.onBeforeRenderObservable.add(() => {
      if (!this.gameActive) return;


      if (inputMap["w"] || inputMap["W"] || inputMap["ArrowUp"]) {
        this.playerPaddle.moveUp(0.1);
      }
      if (inputMap["s"] || inputMap["S"] || inputMap["ArrowDown"]) {
        this.playerPaddle.moveDown(0.1);
      }


      this.updateAI();


      this.updateBall();
    });
  }

  private updateAI() {

    this.aiReactionTime++;


    if (this.aiReactionTime >= this.aiReactionDelay && this.ball.mesh.position.x < 0) {
      this.aiReactionTime = 0;

      const ballZ = this.ball.mesh.position.z;
      const paddleZ = this.aiPaddle.mesh.position.z;
      const diff = ballZ - paddleZ;


      const error = (Math.random() - 0.5) * 0.15;
      const targetDiff = diff + error;


      let speed = 0.1;
      const distance = Math.abs(targetDiff);

      



      const canMoveUp = paddleZ > -2.4 + speed && this.ballVelocity.x < 0;
      const canMoveDown = paddleZ < 2.4 - speed && this.ballVelocity.x < 0;

      if (Math.abs(targetDiff) > 0.15) {


        if (targetDiff > 0 && canMoveDown) {
          this.aiPaddle.moveDown(speed);
        } else if (targetDiff < 0 && canMoveUp) {
          this.aiPaddle.moveUp(speed);
        }
      }
    }
  }

  private updateBall() {

    this.ball.mesh.position.x += this.ballVelocity.x;
    this.ball.mesh.position.z += this.ballVelocity.z;

    const wallExtent = 0.1;
    if (this.ball.mesh.position.z > 3 - wallExtent || this.ball.mesh.position.z < -3 + wallExtent) {
      this.ballVelocity.z = -this.ballVelocity.z;
      this.ball.mesh.position.z = Math.max(
        -3,
        Math.min(3, this.ball.mesh.position.z)
      );
    }


    this.checkPaddleCollision(this.playerPaddle, 5.5);
    this.checkPaddleCollision(this.aiPaddle, -5.5);


    if (this.ball.mesh.position.x > 6) {
      this.aiPaddle.updateScore(this.aiPaddle.score + 1);
      this.resetBall();
      this.checkGameEnd();
    } else if (this.ball.mesh.position.x < -6) {
      this.playerPaddle.updateScore(this.playerPaddle.score + 1);
      this.resetBall();
      this.checkGameEnd();
    }
  }

  private checkPaddleCollision(paddle: Paddle, paddleX: number) {
    const ballPos = this.ball.mesh.position;
    const paddleZ = paddle.mesh.position.z;

    const isAtPaddle =
      this.ballVelocity.x > 0
        ? ballPos.x >= paddleX - 0.1 && ballPos.x <= paddleX + 0.1
        : ballPos.x <= paddleX + 0.1 && ballPos.x >= paddleX - 0.1;

    const isWithinPaddle =
      ballPos.z >= paddleZ - 0.5 && ballPos.z <= paddleZ + 0.5;

    if (isAtPaddle && isWithinPaddle) {
      this.ballVelocity.x = -this.ballVelocity.x;
      if (Math.abs(this.ballVelocity.x) < 0.5  && this.ballVelocity.x > 0)
        this.ballVelocity.x +=  0.001;
    if (Math.abs(this.ballVelocity.x) < 0.5  && this.ballVelocity.x < 0)
        this.ballVelocity.x -=  0.001;
    if (Math.abs(this.ballVelocity.z) < 0.5 && this.ballVelocity.z > 0)
        this.ballVelocity.z +=  0.001;
    if (Math.abs(this.ballVelocity.z) < 0.5 && this.ballVelocity.z < 0)
        this.ballVelocity.z -=  0.001;
    this.ball.mesh.position.x =  paddleX + (this.ballVelocity.x > 0 ? 0.2 : -0.2);
    }
  }

  private resetBall() {
    this.ball.mesh.position.x = 0;
    this.ball.mesh.position.z = 0;
    this.ballVelocity.x = -this.ballVelocity.x;
  }

  private checkGameEnd() {
    if (this.playerPaddle.score >= 7 || this.aiPaddle.score >= 7) {
      this.stop();
      if (this.onGameEnd) {
        this.onGameEnd(this.playerPaddle.score, this.aiPaddle.score);
      }
    }
  }

  public start() {
    this.gameActive = true;
  }

  public stop() {
    this.gameActive = false;

    // Remove event listeners
    if (this.keydownHandler) {
      window.removeEventListener("keydown", this.keydownHandler);
    }
    if (this.keyupHandler) {
      window.removeEventListener("keyup", this.keyupHandler);
    }

    // Remove render observer
    if (this.renderObserver) {
      this.scene.onBeforeRenderObservable.remove(this.renderObserver);
    }
  }
}
