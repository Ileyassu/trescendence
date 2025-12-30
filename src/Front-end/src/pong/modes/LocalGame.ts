import { Scene } from '@babylonjs/core';
import { Vector3 } from '@babylonjs/core';
import { Paddle } from '../shared/Paddle';
import { Ball } from '../shared/Ball';

export class LocalGame {
    private scene: Scene;
    private leftPaddle: Paddle;
    private rightPaddle: Paddle;
    private ball: Ball;
    private ballVelocity = { x: 0.04, z: 0.04 };
    private gameActive = false;
    private onGameEnd: ((leftScore: number, rightScore: number) => void) | null = null;

    constructor(
        scene: Scene,
        player1Name: string,
        player2Name: string,
        onGameEnd?: (leftScore: number, rightScore: number) => void
    ) {
        this.scene = scene;
        this.onGameEnd = onGameEnd || null;

        // Create paddles with different colors
        this.leftPaddle = new Paddle(
            scene,
            new Vector3(5.5, 0.1, 0),
            player1Name,
            "#06b6d4" // Cyan
        );

        this.rightPaddle = new Paddle(
            scene,
            new Vector3(-5.5, 0.1, 0),
            player2Name,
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

            // Player 1 controls (WASD)
            if (inputMap['w'] || inputMap['W']) {
                this.leftPaddle.moveUp(0.1);
            }
            if (inputMap['s'] || inputMap['S']) {
                this.leftPaddle.moveDown(0.1);
            }

            // Player 2 controls (Arrow keys)
            if (inputMap['ArrowUp']) {
                this.rightPaddle.moveUp(0.1);
            }
            if (inputMap['ArrowDown']) {
                this.rightPaddle.moveDown(0.1);
            }

            // Update ball
            this.updateBall();
        });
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
        this.checkPaddleCollision(this.leftPaddle, 5.5);
        this.checkPaddleCollision(this.rightPaddle, -5.5);

        // Score (ball goes off screen)
        if (this.ball.mesh.position.x > 6) {
            this.rightPaddle.updateScore(this.rightPaddle.score + 1);
            this.resetBall();
            this.checkGameEnd();
        } else if (this.ball.mesh.position.x < -6) {
            this.leftPaddle.updateScore(this.leftPaddle.score + 1);
            this.resetBall();
            this.checkGameEnd();
        }
    }

    private checkPaddleCollision(paddle: Paddle, paddleX: number) {
        const ballPos = this.ball.mesh.position;
        const paddleZ = paddle.mesh.position.z;

        // Check if ball is at paddle's X position
        const isAtPaddle = this.ballVelocity.x > 0
            ? ballPos.x >= paddleX - 0.1 && ballPos.x <= paddleX + 0.1
            : ballPos.x <= paddleX + 0.1 && ballPos.x >= paddleX - 0.1;

        // Check if ball is within paddle's Z range
        const isWithinPaddle = ballPos.z >= paddleZ - 0.5 && ballPos.z <= paddleZ + 0.5;

        if (isAtPaddle && isWithinPaddle) {
            this.ballVelocity.x = -this.ballVelocity.x;
            // Adjust ball position to prevent sticking
            this.ball.mesh.position.x = paddleX + (this.ballVelocity.x > 0 ? 0.2 : -0.2);
        }
    }

    private resetBall() {
        this.ball.mesh.position.x = 0;
        this.ball.mesh.position.z = 0;
        this.ballVelocity.x = -this.ballVelocity.x;
    }

    private checkGameEnd() {
        if (this.leftPaddle.score >= 7 || this.rightPaddle.score >= 7) {
            this.stop();
            if (this.onGameEnd) {
                this.onGameEnd(this.leftPaddle.score, this.rightPaddle.score);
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
