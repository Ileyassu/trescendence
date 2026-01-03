import { Scene } from '@babylonjs/core';
import { Vector3 } from '@babylonjs/core';
import { Paddle } from '../shared/Paddle';
import { Ball } from '../shared/Ball';

export class AIGame {
    private scene: Scene;
    private playerPaddle: Paddle;
    private aiPaddle: Paddle;
    private ball: Ball;
    private ballVelocity = { x: 0.04, z: 0.04 };
    private gameActive = false;
    private aiReactionTime = 0;
    private aiReactionDelay = 3; // Faster AI reactions (was 10)
    private onGameEnd: ((playerScore: number, aiScore: number) => void) | null = null;

    constructor(
        scene: Scene,
        playerName: string,
        onGameEnd?: (playerScore: number, aiScore: number) => void
    ) {
        this.scene = scene;
        this.onGameEnd = onGameEnd || null;

        // Create player paddle
        this.playerPaddle = new Paddle(
            scene,
            new Vector3(5.5, 0.1, 0),
            playerName,
            "#06b6d4" // Cyan
        );

        // Create AI paddle
        this.aiPaddle = new Paddle(
            scene,
            new Vector3(-5.5, 0.1, 0),
            "AI",
            "#ec4899" // Pink
        );

        // Create ball
        this.ball = new Ball(scene, new Vector3(0, 0.15, 0));

        // Setup controls
        this.setupControls();
    }

    private setupControls() {
        const inputMap: { [key: string]: boolean } = {};

        window.addEventListener('keydown', (event) => {
            inputMap[event.key] = true;
        });

        window.addEventListener('keyup', (event) => {
            inputMap[event.key] = false;
        });

        this.scene.onBeforeRenderObservable.add(() => {
            if (!this.gameActive) return;

            // Player controls (WASD or Arrow keys)
            if (inputMap['w'] || inputMap['W'] || inputMap['ArrowUp']) {
                this.playerPaddle.moveUp(0.1);
            }
            if (inputMap['s'] || inputMap['S'] || inputMap['ArrowDown']) {
                this.playerPaddle.moveDown(0.1);
            }

            // AI control
            this.updateAI();

            // Update ball
            this.updateBall();
        });
    }

    private updateAI() {
        // AI only reacts periodically (simulates human reaction time)
        this.aiReactionTime++;

        // AI starts tracking when ball is on its half of the field
        if (this.aiReactionTime >= this.aiReactionDelay && this.ball.mesh.position.x < 0) {
            this.aiReactionTime = 0;

            const ballZ = this.ball.mesh.position.z;
            const paddleZ = this.aiPaddle.mesh.position.z;
            const diff = ballZ - paddleZ;

            // Reduced randomness for better accuracy
            const error = (Math.random() - 0.5) * 0.15;
            const targetDiff = diff + error;

            // Dynamic speed based on distance - faster when far, precise when close
            let speed = 0.1;
            const distance = Math.abs(targetDiff);
            
            if (distance > 1) {
                speed = 0.15; // Move faster when ball is far
            } else if (distance < 0.3) {
                speed = 0.08; // Slow down for precision when close
            }

            // Check if AI can actually move in the desired direction
            // Paddle bounds are -2.5 to 2.5
            const canMoveUp = paddleZ > -2.4; // Leave small margin
            const canMoveDown = paddleZ < 2.4; // Leave small margin

            if (Math.abs(targetDiff) > 0.15) {
                // targetDiff > 0 means ball is at higher Z, so paddle needs to move DOWN (increase Z)
                // targetDiff < 0 means ball is at lower Z, so paddle needs to move UP (decrease Z)
                if (targetDiff > 0 && canMoveDown) {
                    this.aiPaddle.moveDown(speed);
                } else if (targetDiff < 0 && canMoveUp) {
                    this.aiPaddle.moveUp(speed);
                }
            }
        }
    }

    private updateBall() {
        // Move ball
        this.ball.mesh.position.x += this.ballVelocity.x;
        this.ball.mesh.position.z += this.ballVelocity.z;

        // Wall collisions (top and bottom)
        if (this.ball.mesh.position.z > 3 || this.ball.mesh.position.z < -3) {
            this.ballVelocity.z = -this.ballVelocity.z;
            this.ball.mesh.position.z = Math.max(-3, Math.min(3, this.ball.mesh.position.z));
        }

        // Paddle collisions
        this.checkPaddleCollision(this.playerPaddle, 5.5);
        this.checkPaddleCollision(this.aiPaddle, -5.5);

        // Score (ball goes off screen)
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

        const isAtPaddle = this.ballVelocity.x > 0
            ? ballPos.x >= paddleX - 0.1 && ballPos.x <= paddleX + 0.1
            : ballPos.x <= paddleX + 0.1 && ballPos.x >= paddleX - 0.1;

        const isWithinPaddle = ballPos.z >= paddleZ - 0.5 && ballPos.z <= paddleZ + 0.5;

        if (isAtPaddle && isWithinPaddle) {
            this.ballVelocity.x = -this.ballVelocity.x;
            this.ball.mesh.position.x = paddleX + (this.ballVelocity.x > 0 ? 0.2 : -0.2);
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
    }
}
