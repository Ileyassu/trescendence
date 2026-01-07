import { Scene } from '@babylonjs/core';
import { Vector3 } from '@babylonjs/core';
import { Paddle } from '../shared/Paddle';
import { Ball } from '../shared/Ball';
import { LoginForm } from '@/components/forms/LoginForm';

export class LocalGame {
    private scene: Scene;
    private leftPaddle: Paddle;
    private rightPaddle: Paddle;
    private ball: Ball;
    private ballVelocity = { x: 0.04, z: 0.04 };
    private gameActive = false;
    private onGameEnd: ((leftScore: number, rightScore: number) => void) | null = null;
    private keydownHandler: (event: KeyboardEvent) => void;
    private keyupHandler: (event: KeyboardEvent) => void;
    private renderObserver: any;

    constructor(scene: Scene,player1Name: string,player2Name: string,onGameEnd?: (leftScore: number, rightScore: number) => void) {
        this.scene = scene;
        this.onGameEnd = onGameEnd || null;

        
        this.leftPaddle = new Paddle(scene,new Vector3(5.5, 0.1, 0),player1Name,"#06b6d4" );

        this.rightPaddle = new Paddle(scene,new Vector3(-5.5, 0.1, 0),player2Name,"#ec4899" );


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

        window.addEventListener('keydown', this.keydownHandler);
        window.addEventListener('keyup', this.keyupHandler);

        this.renderObserver = this.scene.onBeforeRenderObservable.add(() => {
            if (!this.gameActive) return;


            if (inputMap['w'] || inputMap['W']) {
                this.leftPaddle.moveUp(0.1);
            }
            if (inputMap['s'] || inputMap['S']) {
                this.leftPaddle.moveDown(0.1);
            }


            if (inputMap['ArrowUp']) {
                this.rightPaddle.moveUp(0.1);
            }
            if (inputMap['ArrowDown']) {
                this.rightPaddle.moveDown(0.1);
            }


            this.updateBall();
        });
    }

    private updateBall() {

        this.ball.mesh.position.x += this.ballVelocity.x;
        this.ball.mesh.position.z += this.ballVelocity.z;

        const wallExtent = 0.1;
        if (this.ball.mesh.position.z > 3 - wallExtent || this.ball.mesh.position.z < -3 + wallExtent) {
            this.ballVelocity.z = -this.ballVelocity.z;
            
            this.ball.mesh.position.z = Math.max(-3, Math.min(3, this.ball.mesh.position.z));
        }


        this.checkPaddleCollision(this.leftPaddle, 5.5);
        this.checkPaddleCollision(this.rightPaddle, -5.5);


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


        const isAtPaddle = this.ballVelocity.x > 0
            ? ballPos.x >= paddleX - 0.1 && ballPos.x <= paddleX + 0.1
            : ballPos.x <= paddleX + 0.1 && ballPos.x >= paddleX - 0.1;


        const isWithinPaddle = ballPos.z >= paddleZ - 0.5 && ballPos.z <= paddleZ + 0.5;

        if (isAtPaddle && isWithinPaddle) {
            this.ballVelocity.x = -this.ballVelocity.x;
            this.ball.mesh.position.x = paddleX + (this.ballVelocity.x > 0 ? 0.2 : -0.2);
            if (Math.abs(this.ballVelocity.x) < 0.5  && this.ballVelocity.x > 0)
                this.ballVelocity.x +=  0.001;
            if (Math.abs(this.ballVelocity.x) < 0.5  && this.ballVelocity.x < 0)
                this.ballVelocity.x -=  0.001;
            if (Math.abs(this.ballVelocity.z) < 0.5 && this.ballVelocity.z > 0)
                this.ballVelocity.z +=  0.001;
            if (Math.abs(this.ballVelocity.z) < 0.5 && this.ballVelocity.z < 0)
                this.ballVelocity.z -=  0.001;
            console.log(`x ${this.ballVelocity.x}  y ${this.ballVelocity.z}`);
            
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

        // Remove event listeners
        if (this.keydownHandler) {
            window.removeEventListener('keydown', this.keydownHandler);
        }
        if (this.keyupHandler) {
            window.removeEventListener('keyup', this.keyupHandler);
        }

        // Remove render observer
        if (this.renderObserver) {
            this.scene.onBeforeRenderObservable.remove(this.renderObserver);
        }
    }
}
