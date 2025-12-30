# Pong Game Integration Guide

## Table of Contents
1. [Current Architecture Overview](#current-architecture-overview)
2. [Integration Strategy](#integration-strategy)
3. [Step-by-Step Integration Plan](#step-by-step-integration-plan)
4. [WebSocket Integration](#websocket-integration)
5. [Frontend Integration](#frontend-integration)
6. [Database & API Integration](#database--api-integration)
7. [Authentication Integration](#authentication-integration)
8. [Testing Strategy](#testing-strategy)
9. [Deployment Considerations](#deployment-considerations)

---

## Current Architecture Overview

### Existing Services

#### 1. **Main Backend** (`src/Back-end/`)
- **Technology**: Fastify with HTTPS
- **Port**: 3000
- **Features**:
  - User authentication (JWT, OAuth2: Google, GitHub, 42 Intra)
  - User management with profiles
  - Chat system with WebSocket
  - Notification system with WebSocket
  - **Pong Match Management** (Database only, no game logic)
  - Checkers game support
  - Rate limiting and security headers
- **Database**: SQLite (better-sqlite3)
- **Key Files**:
  - `server.js` - Main server setup
  - `routes/PongRoutes.js` - Pong match CRUD operations
  - `controllers/PongController.js` - Match creation, scoring
  - `services/PongService.js` - Database operations

#### 2. **Main Frontend** (`src/Front-end/`)
- **Technology**: Vite + TypeScript + Custom JSX
- **Port**: 5173
- **Features**:
  - SPA with custom router
  - User authentication UI
  - Dashboard, Leaderboard, Profile pages
  - Chat UI
  - **Pong Game Page** (UI only, no game logic)
- **Key Files**:
  - `pages/PongGame.tsx` - Game UI placeholder
  - `router.ts` - Client-side routing

#### 3. **Pong Backend** (`src/Pong-end/Pong-back/`)
- **Technology**: Fastify with WebSocket (ES Modules)
- **Port**: 3001
- **Features**:
  - Real-time multiplayer game logic
  - Room management (matchmaking)
  - Game physics (ball movement, paddle collision)
  - Score tracking during gameplay
- **Key Files**:
  - `src/server.js` - WebSocket server
  - `src/GameRoom.js` - Game state and physics
  - `src/RoomManager.js` - Matchmaking logic

#### 4. **Pong Frontend** (`src/Pong-end/Pong-front/`)
- **Technology**: Static HTML/JS (separate from main frontend)
- **Port**: 3002
- **Features**:
  - WebSocket client for real-time gameplay
  - Canvas-based rendering (likely)
  - Paddle controls

---

## Integration Strategy

### Goal
Merge the Pong game backend and frontend into the main application while:
1. Maintaining the existing match history system
2. Enabling real-time multiplayer gameplay
3. Preserving authentication and user context
4. Using a unified WebSocket connection strategy

### Approach: **Unified Backend with Separate WebSocket Route**

**Why this approach?**
- ✅ Single backend service (easier deployment)
- ✅ Shared authentication and database
- ✅ Consistent API patterns
- ✅ Simplified CORS and security management
- ✅ Reduced infrastructure complexity

---

## Game Modes Overview

Your Pong implementation has **three distinct game modes**:

### 1. **Remote Multiplayer** (Network)
- **Backend**: WebSocket server on port 3001
- **Frontend**: `Pong-front/src/remote/`
- **Technology**: Babylon.js + WebSocket
- **Features**: Real-time multiplayer, matchmaking, server-authoritative
- **Players**: 2 players on different computers

### 2. **Local Multiplayer** (Same Computer)
- **Backend**: None (client-side only)
- **Frontend**: `Pong-front/src/local/`
- **Technology**: Babylon.js
- **Features**: Two players share keyboard (WASD + Arrow keys)
- **Players**: 2 players on same computer

### 3. **AI Mode** (Single Player)
- **Backend**: None (client-side only)
- **Frontend**: `Pong-front/src/AI/`
- **Technology**: Babylon.js with AI logic
- **Features**: AI paddle follows ball with slight randomization
- **Players**: 1 player vs AI

---

## Step-by-Step Integration Plan

### Phase 1: Backend Integration - Remote Multiplayer Only (Priority: HIGH)

#### Step 1.1: Move Game Logic to Main Backend

1. **Create new directory structure:**
   ```
   src/Back-end/
   ├── game/
   │   ├── PongGameRoom.js      # From Pong-back/src/GameRoom.js
   │   ├── PongRoomManager.js   # From Pong-back/src/RoomManager.js
   │   └── PongConfig.js        # Game constants
   ```

2. **Convert ES Modules to CommonJS:**

   The Pong backend uses ES modules (`import/export`), but the main backend uses CommonJS (`require/module.exports`).

   **Before (ES Module):**
   ```javascript
   import { GameRoom } from './GameRoom.js';
   export class RoomManager { ... }
   ```

   **After (CommonJS):**
   ```javascript
   const { GameRoom } = require('./GameRoom');
   class RoomManager { ... }
   module.exports = { RoomManager };
   ```

3. **Copy and adapt files:**
   - Copy `Pong-back/src/GameRoom.js` → `Back-end/game/PongGameRoom.js`
   - Copy `Pong-back/src/RoomManager.js` → `Back-end/game/PongRoomManager.js`
   - Copy `Pong-back/config/config.js` → `Back-end/game/PongConfig.js`
   - Update all `import` to `require` statements
   - Update all `export` to `module.exports`

#### Step 1.2: Create Pong WebSocket Route

1. **Create `src/Back-end/routes/PongWebSocketRoutes.js`:**

```javascript
const { PongRoomManager } = require('../game/PongRoomManager');

const roomManager = new PongRoomManager();

async function pongWebSocketRoutes(fastify) {
    fastify.get('/ws/pong', { websocket: true }, (connection, req) => {
        // Verify JWT token from query parameter
        const token = req.query.token;
        if (!token) {
            connection.close(4001, 'Authentication required');
            return;
        }

        let user;
        try {
            user = fastify.jwt.verify(token);
        } catch (error) {
            connection.close(4002, 'Invalid token');
            return;
        }

        const userId = user.id;
        const socket = connection;

        console.log(`✅ User ${userId} connected to Pong game`);

        socket.on('message', (msg) => {
            try {
                const data = JSON.parse(msg.toString());

                if (data.type === 'join') {
                    // Store userId with socket for match creation
                    socket.userId = userId;
                    roomManager.handleJoin(socket);
                } else if (data.type === 'move') {
                    const room = roomManager.getRoom(socket);
                    if (room) {
                        room.updatePaddle(socket, data.y);
                    }
                }
            } catch (e) {
                console.error('Pong WebSocket error:', e);
            }
        });

        socket.on('close', () => {
            console.log(`❌ User ${userId} disconnected from Pong game`);
            roomManager.handleDisconnect(socket);
        });
    });
}

module.exports = pongWebSocketRoutes;
```

2. **Register route in `server.js`:**

```javascript
const PongWebSocketRoutes = require('./routes/PongWebSocketRoutes');

// After other routes
fastify.register(PongWebSocketRoutes);
```

#### Step 1.3: Link Game Results to Database

Modify `PongGameRoom.js` to save match results to the database:

```javascript
const PongService = require('../services/PongService');

class PongGameRoom {
    constructor(playerLeft, playerRight) {
        // Store user IDs
        this.leftUserId = playerLeft.userId;
        this.rightUserId = playerRight.userId;

        // Create match record in database
        this.createMatchRecord();

        // ... existing code ...
    }

    async createMatchRecord() {
        // Create match in database
        const match = await PongService.createMatch(this.leftUserId, this.rightUserId);
        this.matchId = match.id;
        console.log(`Match created in DB: ${this.matchId}`);
    }

    async end_game(winner) {
        clearInterval(this.interval);

        // Update match score in database
        if (this.matchId) {
            await PongService.updateMatchScore(
                this.matchId,
                this.scoreLeft,
                this.scoreRight
            );
            console.log(`Match ${this.matchId} completed and saved`);
        }

        this.broadcast({ type: 'gameOver', winner: winner });
    }

    // ... rest of the code ...
}
```

---

### Phase 2: Frontend Integration (Priority: HIGH)

The frontend integration involves bringing all three game modes into the main application. Each mode will be a separate component with shared rendering logic.

#### Step 2.1: Move Game Client Code

1. **Create unified game directory structure:**
   ```
   src/Front-end/src/pong/
   ├── shared/
   │   ├── BabylonEngine.ts      # Babylon.js setup
   │   ├── Paddle.ts              # Paddle class (from Pong-front)
   │   ├── Ball.ts                # Ball class (from Pong-front)
   │   ├── GameScene.ts           # Scene setup (ground, walls, camera)
   │   └── types.ts               # TypeScript types
   ├── modes/
   │   ├── RemoteGame.ts          # WebSocket multiplayer
   │   ├── LocalGame.ts           # Local 2-player
   │   └── AIGame.ts              # Single player vs AI
   ├── RemoteClient.ts            # WebSocket connection
   └── PongGame.tsx               # Main game selector UI
   ```

2. **Copy and adapt existing Babylon.js code:**
   - Copy `Pong-front/src/local/paddle.ts` → `pong/shared/Paddle.ts`
   - Copy `Pong-front/src/local/ball.ts` → `pong/shared/Ball.ts`
   - Extract common scene setup → `pong/shared/GameScene.ts`
   - Adapt for TypeScript and remove duplicate code

#### Step 2.2: Install Babylon.js Dependencies

1. **Add Babylon.js to main frontend:**
   ```bash
   cd src/Front-end
   npm install @babylonjs/core @babylonjs/gui @babylonjs/inspector
   ```

2. **Update `package.json`:**
   ```json
   {
     "dependencies": {
       "lucide": "^0.552.0",
       "lucide-react": "^0.552.0",
       "@babylonjs/core": "^7.0.0",
       "@babylonjs/gui": "^7.0.0",
       "@babylonjs/inspector": "^7.0.0"
     }
   }
   ```

#### Step 2.3: Create Shared Game Components

**File: `src/Front-end/src/pong/shared/Paddle.ts`**

```typescript
import { Mesh, MeshBuilder, Scene, StandardMaterial, Color3, Vector3 } from '@babylonjs/core';
import { AdvancedDynamicTexture, TextBlock } from '@babylonjs/gui/2D';

export class Paddle {
    public mesh: Mesh;
    public score: number = 0;
    public scoreDisplay: Mesh | null = null;
    public scoreText: TextBlock | null = null;
    private scene: Scene;
    public username: string;

    constructor(scene: Scene, position: Vector3, username: string, color: string = "#ff5733") {
        this.scene = scene;
        this.username = username;

        // Create paddle mesh
        this.mesh = MeshBuilder.CreateBox('paddle', {width: 1, height: 0.2, depth: 0.01}, this.scene);
        this.mesh.position = position;
        this.mesh.rotate(Vector3.Up(), Math.PI / 2);

        const paddleMaterial = new StandardMaterial("paddleMaterial", this.scene);
        paddleMaterial.diffuseColor = Color3.FromHexString(color);
        this.mesh.material = paddleMaterial;

        this.createScore(position.x);
    }

    private createScore(x: number) {
        this.scoreDisplay = MeshBuilder.CreatePlane('score', {width: 2, height: 2}, this.scene);
        this.scoreDisplay.position = new Vector3(x < 0 ? -9 : 9, 0, 0);
        this.scoreDisplay.rotation.x = Math.PI / 3;
        this.scoreDisplay.rotation.y = Math.PI;

        const texture = AdvancedDynamicTexture.CreateForMesh(this.scoreDisplay);
        this.scoreText = new TextBlock();
        this.scoreText.textHorizontalAlignment = TextBlock.HORIZONTAL_ALIGNMENT_CENTER;
        this.scoreText.text = "0";
        this.scoreText.color = "white";
        this.scoreText.fontSize = 1000;
        texture.addControl(this.scoreText);
    }

    public updateScore(newScore: number) {
        this.score = newScore;
        if (this.scoreText) {
            this.scoreText.text = String(newScore);
        }
    }

    public moveUp(distance: number) {
        if (this.mesh.position.z + distance <= 3) {
            this.mesh.position.z += distance;
        }
    }

    public moveDown(distance: number) {
        if (this.mesh.position.z - distance >= -3) {
            this.mesh.position.z -= distance;
        }
    }

    public setPosition(z: number) {
        // Clamp position between -3 and 3
        this.mesh.position.z = Math.max(-3, Math.min(3, z));
    }
}
```

**File: `src/Front-end/src/pong/shared/Ball.ts`**

```typescript
import { Mesh, MeshBuilder, Scene, StandardMaterial, Color3, Vector3 } from '@babylonjs/core';

export class Ball {
    public mesh: Mesh;
    private scene: Scene;

    constructor(scene: Scene, position: Vector3, color: string = "#ffffff") {
        this.scene = scene;

        this.mesh = MeshBuilder.CreateSphere('ball', {diameter: 0.2}, this.scene);
        this.mesh.position = position;

        const ballMaterial = new StandardMaterial("ballMaterial", this.scene);
        ballMaterial.diffuseColor = Color3.FromHexString(color);
        this.mesh.material = ballMaterial;
    }

    public setPosition(x: number, y: number, z: number) {
        this.mesh.position.x = x;
        this.mesh.position.y = y;
        this.mesh.position.z = z;
    }
}
```

**File: `src/Front-end/src/pong/shared/GameScene.ts`**

```typescript
import { Scene, Engine, ArcRotateCamera, Vector3, HemisphericLight, MeshBuilder, StandardMaterial, Texture, Color3 } from '@babylonjs/core';

export class GameScene {
    public engine: Engine;
    public scene: Scene;
    private camera: ArcRotateCamera;

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true);
        this.scene = new Scene(this.engine);

        // Setup camera
        this.camera = new ArcRotateCamera(
            "camera",
            Math.PI / 2,
            Math.PI / 5,
            12,
            Vector3.Zero(),
            this.scene
        );
        this.camera.setTarget(Vector3.Zero());

        // Setup lighting
        const light = new HemisphericLight('light', new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.8;

        // Create ground
        const ground = MeshBuilder.CreateGround('ground', {width: 12, height: 6}, this.scene);
        ground.material = new StandardMaterial("groundMaterial", this.scene);
        (ground.material as StandardMaterial).diffuseColor = Color3.FromHexString("#1a1a2e");

        // Create walls
        this.createWall('wallNorth', new Vector3(0, 0.1, -3));
        this.createWall('wallSouth', new Vector3(0, 0.1, 3));

        // Start render loop
        this.engine.runRenderLoop(() => {
            this.scene.render();
        });

        // Handle window resize
        window.addEventListener('resize', () => {
            this.engine.resize();
        });
    }

    private createWall(name: string, position: Vector3) {
        const wall = MeshBuilder.CreateBox(name, {width: 12, height: 0.2, depth: 0.2}, this.scene);
        wall.position = position;
        wall.material = new StandardMaterial(name + "Material", this.scene);
        (wall.material as StandardMaterial).diffuseColor = Color3.FromHexString("#5a7e8a");
    }

    public dispose() {
        this.scene.dispose();
        this.engine.dispose();
    }
}
```

#### Step 2.4: Create Local Game Mode

**File: `src/Front-end/src/pong/modes/LocalGame.ts`**

```typescript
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

    constructor(scene: Scene, player1Name: string, player2Name: string) {
        this.scene = scene;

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
        } else if (this.ball.mesh.position.x < -6) {
            this.leftPaddle.updateScore(this.leftPaddle.score + 1);
            this.resetBall();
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

    public start() {
        this.gameActive = true;
    }

    public stop() {
        this.gameActive = false;
    }
}
```

#### Step 2.5: Create AI Game Mode

**File: `src/Front-end/src/pong/modes/AIGame.ts`**

```typescript
import { Scene, Mesh } from '@babylonjs/core';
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
    private aiReactionDelay = 10; // Frames between AI reactions

    constructor(scene: Scene, playerName: string) {
        this.scene = scene;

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

        if (this.aiReactionTime >= this.aiReactionDelay && this.ball.mesh.position.x < -2) {
            this.aiReactionTime = 0;

            const ballZ = this.ball.mesh.position.z;
            const paddleZ = this.aiPaddle.mesh.position.z;
            const diff = ballZ - paddleZ;

            // Add some randomness to make AI beatable
            const error = (Math.random() - 0.5) * 0.3;
            const targetDiff = diff + error;

            if (Math.abs(targetDiff) > 0.2) {
                if (targetDiff > 0) {
                    this.aiPaddle.moveUp(0.1);
                } else {
                    this.aiPaddle.moveDown(0.1);
                }
            }
        }
    }

    private updateBall() {
        // Same as LocalGame (reuse logic)
        this.ball.mesh.position.x += this.ballVelocity.x;
        this.ball.mesh.position.z += this.ballVelocity.z;

        if (this.ball.mesh.position.z > 3 || this.ball.mesh.position.z < -3) {
            this.ballVelocity.z = -this.ballVelocity.z;
            this.ball.mesh.position.z = Math.max(-3, Math.min(3, this.ball.mesh.position.z));
        }

        this.checkPaddleCollision(this.playerPaddle, 5.5);
        this.checkPaddleCollision(this.aiPaddle, -5.5);

        if (this.ball.mesh.position.x > 6) {
            this.aiPaddle.updateScore(this.aiPaddle.score + 1);
            this.resetBall();
        } else if (this.ball.mesh.position.x < -6) {
            this.playerPaddle.updateScore(this.playerPaddle.score + 1);
            this.resetBall();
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

    public start() {
        this.gameActive = true;
    }

    public stop() {
        this.gameActive = false;
    }
}
```

#### Step 2.6: Create Remote Game Client

**File: `src/Front-end/src/pong/RemoteClient.ts`**

```typescript
import { getToken } from '@/utils/api';
import { Scene } from '@babylonjs/core';
import { Vector3 } from '@babylonjs/core';
import { Paddle } from './shared/Paddle';
import { Ball } from './shared/Ball';

export interface GameState {
    ballX: number;
    ballY: number;
    leftY: number;
    rightY: number;
}

export interface GameScore {
    player: 'left' | 'right';
    newScore: number;
}

export class RemoteClient {
    private scene: Scene;
    private leftPaddle: Paddle;
    private rightPaddle: Paddle;
    private ball: Ball;
    private ws: WebSocket | null = null;
    private myPaddle: 'left' | 'right' | null = null;
    private onGameOver: ((winner: 'left' | 'right') => void) | null = null;

    constructor(scene: Scene, playerName: string) {
        this.scene = scene;

        // Create game objects (will be controlled by server)
        this.leftPaddle = new Paddle(scene, new Vector3(5.5, 0.1, 0), playerName, "#06b6d4");
        this.rightPaddle = new Paddle(scene, new Vector3(-5.5, 0.1, 0), "Opponent", "#ec4899");
        this.ball = new Ball(scene, new Vector3(0, 0.15, 0));

        // Setup mouse/keyboard control
        this.setupControls();
    }

    private setupControls() {
        let mouseZ = 0;

        this.scene.getEngine().getRenderingCanvas()?.addEventListener('mousemove', (e) => {
            if (!this.myPaddle) return;

            const canvas = this.scene.getEngine().getRenderingCanvas();
            if (!canvas) return;

            const rect = canvas.getBoundingClientRect();
            const mouseY = e.clientY - rect.top;

            // Convert to game coordinates (-3 to 3)
            const centerY = canvas.height / 2;
            mouseZ = -((mouseY - centerY) / centerY) * 3;
            mouseZ = Math.max(-3, Math.min(3, mouseZ));

            this.sendPaddleMove(mouseZ);
        });
    }

    connect(onGameOver: (winner: 'left' | 'right') => void) {
        this.onGameOver = onGameOver;

        const token = localStorage.getItem('token');
        if (!token) {
            throw new Error('Not authenticated');
        }

        this.ws = new WebSocket(`wss://localhost:3000/ws/pong?token=${token}`);

        this.ws.onopen = () => {
            console.log('Connected to Pong server');
            this.send({ type: 'join' });
        };

        this.ws.onmessage = (event) => {
            const data = JSON.parse(event.data);

            if (data.type === 'assignPaddle') {
                this.myPaddle = data.paddle;
                console.log(`Assigned paddle: ${this.myPaddle}`);
            } else if (data.type === 'gameState') {
                this.updateGameState(data.state);
            } else if (data.type === 'pointScored') {
                const paddle = data.player === 'left' ? this.leftPaddle : this.rightPaddle;
                paddle.updateScore(data.newScore);
            } else if (data.type === 'gameOver') {
                this.onGameOver?.(data.winner);
            }
        };

        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };

        this.ws.onclose = () => {
            console.log('Disconnected from Pong server');
        };
    }

    private updateGameState(state: GameState) {
        // Update ball position
        this.ball.setPosition(state.ballX, state.ballY, 0);

        // Update paddle positions
        this.leftPaddle.setPosition(state.leftY);
        this.rightPaddle.setPosition(state.rightY);
    }

    private sendPaddleMove(z: number) {
        this.send({ type: 'move', y: z });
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
```

#### Step 2.7: Update PongGame.tsx with Mode Selection

Replace the entire PongGame.tsx with a mode selector and Babylon.js integration:

```typescript
import { Header } from '@/components/afterLogin/Header';
import { Sidebar } from '@/components/afterLogin/Sidebar';
import { logger } from '@/utils/logger';
import { createElement, Gamepad2, Users, Bot, ArrowLeft } from 'lucide';
import { GameScene } from '@/pong/shared/GameScene';
import { LocalGame } from '@/pong/modes/LocalGame';
import { AIGame } from '@/pong/modes/AIGame';
import { RemoteClient } from '@/pong/RemoteClient';

type GameMode = 'menu' | 'local' | 'ai' | 'remote';

export function PongGame() {
    let currentMode: GameMode = 'menu';
    let gameScene: GameScene | null = null;
    let currentGame: LocalGame | AIGame | RemoteClient | null = null;

    const container = (
        <div class="flex min-h-screen relative bg-black">
            {/* Background effects */}
            <div class="fixed inset-0 overflow-hidden pointer-events-none" style="z-index: 0;">
                <div class="absolute inset-0 animate-grid" style="background-image: linear-gradient(to right, rgba(139, 92, 246, 0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(139, 92, 246, 0.5) 1px, transparent 1px); background-size: 80px 80px; opacity: 0.4; height: 200%;"></div>
            </div>

            <div class="fixed inset-0 overflow-hidden pointer-events-none" style="z-index: 1;">
                <div class="absolute top-0 left-1/4 w-96 h-96 bg-primary/6 rounded-full blur-[140px]"></div>
                <div class="absolute bottom-1/4 right-1/3 w-80 h-80 bg-cyan-500/5 rounded-full blur-[140px]"></div>
            </div>

            <div style="position: relative; z-index: 10;">
                <Sidebar />
            </div>

            <div class="flex-1 flex flex-col" style="position: relative; z-index: 10;">
                <Header />

                <main class="flex-1 p-8" id="game-main">
                    {/* Mode Selection Menu */}
                    <div id="mode-menu" class="max-w-4xl mx-auto">
                        <h1 class="text-white text-4xl font-bold mb-2">Pong Game</h1>
                        <p class="text-secondary-text text-lg mb-8">Choose your game mode</p>

                        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
                            {/* Local Mode */}
                            <button id="btn-local" class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-8 hover:border-primary/50 transition-all duration-300 hover:scale-105 cursor-pointer">
                                <div class="flex flex-col items-center gap-4">
                                    <div id="icon-local" class="w-16 h-16 rounded-full bg-cyan-500/20 flex items-center justify-center"></div>
                                    <h3 class="text-white text-xl font-bold">Local Multiplayer</h3>
                                    <p class="text-secondary-text text-sm text-center">Two players on same computer</p>
                                    <span class="text-cyan-400 text-xs">WASD + Arrow Keys</span>
                                </div>
                            </button>

                            {/* AI Mode */}
                            <button id="btn-ai" class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-8 hover:border-primary/50 transition-all duration-300 hover:scale-105 cursor-pointer">
                                <div class="flex flex-col items-center gap-4">
                                    <div id="icon-ai" class="w-16 h-16 rounded-full bg-pink-500/20 flex items-center justify-center"></div>
                                    <h3 class="text-white text-xl font-bold">vs AI</h3>
                                    <p class="text-secondary-text text-sm text-center">Play against computer opponent</p>
                                    <span class="text-pink-400 text-xs">Single Player</span>
                                </div>
                            </button>

                            {/* Remote Mode */}
                            <button id="btn-remote" class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-8 hover:border-primary/50 transition-all duration-300 hover:scale-105 cursor-pointer">
                                <div class="flex flex-col items-center gap-4">
                                    <div id="icon-remote" class="w-16 h-16 rounded-full bg-purple-500/20 flex items-center justify-center"></div>
                                    <h3 class="text-white text-xl font-bold">Online Multiplayer</h3>
                                    <p class="text-secondary-text text-sm text-center">Play against online opponent</p>
                                    <span class="text-purple-400 text-xs">Matchmaking</span>
                                </div>
                            </button>
                        </div>
                    </div>

                    {/* Game Canvas Container */}
                    <div id="game-container" class="hidden max-w-7xl mx-auto">
                        <div class="mb-4 flex items-center gap-4">
                            <button id="btn-back" class="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all duration-300 flex items-center gap-2">
                                <span id="icon-back"></span>
                                <span>Back to Menu</span>
                            </button>
                            <h2 id="game-title" class="text-white text-2xl font-bold"></h2>
                        </div>

                        <div class="bg-primary-dark/40 backdrop-blur-xl border border-primary/20 rounded-xl p-4">
                            <canvas id="renderCanvas" style="width: 100%; height: 600px; border-radius: 8px;"></canvas>
                        </div>
                    </div>
                </main>
            </div>
        </div>
    ) as HTMLElement;

    // Add icons
    const iconLocal = container.querySelector('#icon-local');
    if (iconLocal) iconLocal.appendChild(createElement(Users, { size: 32, color: '#06b6d4' }));

    const iconAI = container.querySelector('#icon-ai');
    if (iconAI) iconAI.appendChild(createElement(Bot, { size: 32, color: '#ec4899' }));

    const iconRemote = container.querySelector('#icon-remote');
    if (iconRemote) iconRemote.appendChild(createElement(Gamepad2, { size: 32, color: '#8b5cf6' }));

    const iconBack = container.querySelector('#icon-back');
    if (iconBack) iconBack.appendChild(createElement(ArrowLeft, { size: 20 }));

    // Get elements
    const modeMenu = container.querySelector('#mode-menu') as HTMLElement;
    const gameContainer = container.querySelector('#game-container') as HTMLElement;
    const gameTitle = container.querySelector('#game-title') as HTMLElement;
    const canvas = container.querySelector('#renderCanvas') as HTMLCanvasElement;

    // Mode selection handlers
    const btnLocal = container.querySelector('#btn-local') as HTMLButtonElement;
    const btnAI = container.querySelector('#btn-ai') as HTMLButtonElement;
    const btnRemote = container.querySelector('#btn-remote') as HTMLButtonElement;
    const btnBack = container.querySelector('#btn-back') as HTMLButtonElement;

    async function startGame(mode: GameMode) {
        currentMode = mode;
        modeMenu.classList.add('hidden');
        gameContainer.classList.remove('hidden');

        // Initialize Babylon.js scene
        gameScene = new GameScene(canvas);

        if (mode === 'local') {
            gameTitle.textContent = 'Local Multiplayer';
            const player1 = prompt('Player 1 name:', 'Player 1') || 'Player 1';
            const player2 = prompt('Player 2 name:', 'Player 2') || 'Player 2';
            currentGame = new LocalGame(gameScene.scene, player1, player2);
            (currentGame as LocalGame).start();
        } else if (mode === 'ai') {
            gameTitle.textContent = 'vs AI';
            const { requireAuth } = await import('@/requiredAuth');
            const user = await requireAuth();
            currentGame = new AIGame(gameScene.scene, user?.username || 'Player');
            (currentGame as AIGame).start();
        } else if (mode === 'remote') {
            gameTitle.textContent = 'Online Multiplayer - Waiting for opponent...';
            const { requireAuth } = await import('@/requiredAuth');
            const user = await requireAuth();
            currentGame = new RemoteClient(gameScene.scene, user?.username || 'Player');
            (currentGame as RemoteClient).connect((winner) => {
                gameTitle.textContent = `Game Over - ${winner === 'left' ? 'Left' : 'Right'} Player Wins!`;
            });
        }
    }

    function backToMenu() {
        if (currentGame) {
            if ('stop' in currentGame) {
                (currentGame as LocalGame | AIGame).stop();
            } else {
                (currentGame as RemoteClient).disconnect();
            }
            currentGame = null;
        }

        if (gameScene) {
            gameScene.dispose();
            gameScene = null;
        }

        gameContainer.classList.add('hidden');
        modeMenu.classList.remove('hidden');
        currentMode = 'menu';
    }

    btnLocal.addEventListener('click', () => startGame('local'));
    btnAI.addEventListener('click', () => startGame('ai'));
    btnRemote.addEventListener('click', () => startGame('remote'));
    btnBack.addEventListener('click', backToMenu);

    return container;
```

---

### Phase 3: Authentication Integration (Priority: MEDIUM)

The Pong WebSocket already uses JWT tokens from query parameters (similar to Chat WebSocket). This ensures:
- Only authenticated users can play
- User IDs are tracked for match history
- Consistent with existing patterns

**No additional changes needed** - authentication is already integrated in Step 1.2.

---

### Phase 4: Database Integration (Priority: MEDIUM)

Each game mode has different database requirements:

#### Remote Multiplayer
- **Already integrated** in Phase 1.3
- Matches are created when game starts
- Scores updated when game ends
- Both players' stats updated automatically

#### Local Multiplayer
Since local games run entirely in the browser, we need to save match results after the game ends:

**Update `LocalGame.ts` to track game completion:**

```typescript
export class LocalGame {
    // ... existing code ...

    private onGameEnd: ((leftScore: number, rightScore: number) => void) | null = null;

    constructor(
        scene: Scene,
        player1Name: string,
        player2Name: string,
        onGameEnd?: (leftScore: number, rightScore: number) => void
    ) {
        // ... existing code ...
        this.onGameEnd = onGameEnd || null;
    }

    private updateBall() {
        // ... existing ball physics ...

        // Check for game end (first to 7 points)
        if (this.leftPaddle.score >= 7 || this.rightPaddle.score >= 7) {
            this.stop();
            this.onGameEnd?.(this.leftPaddle.score, this.rightPaddle.score);
        }
    }
}
```

**Save local match to database from PongGame.tsx:**

```typescript
async function startGame(mode: GameMode) {
    // ... existing code ...

    if (mode === 'local') {
        gameTitle.textContent = 'Local Multiplayer';
        const player1 = prompt('Player 1 name:', 'Player 1') || 'Player 1';
        const player2 = prompt('Player 2 name:', 'Player 2') || 'Player 2';

        // Get current user
        const { requireAuth } = await import('@/requiredAuth');
        const user = await requireAuth();

        currentGame = new LocalGame(
            gameScene.scene,
            player1,
            player2,
            async (leftScore, rightScore) => {
                // Save match to database
                try {
                    // Local games are counted for the logged-in user only
                    const response = await fetch('https://localhost:3000/pong_matches/create', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${localStorage.getItem('token')}`
                        },
                        body: JSON.stringify({
                            player1Id: user.id,
                            player2Id: user.id  // Same player (local game)
                        })
                    });

                    const data = await response.json();
                    const matchId = data.match.id;

                    // Update match score
                    await fetch(`https://localhost:3000/pong_matches/${matchId}/update-score`, {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'Authorization': `Bearer ${localStorage.getItem('token')}`
                        },
                        body: JSON.stringify({
                            player1Score: leftScore,
                            player2Score: rightScore
                        })
                    });

                    logger.log('Local match saved to database');
                } catch (error) {
                    console.error('Failed to save local match:', error);
                }
            }
        );
        (currentGame as LocalGame).start();
    }
    // ... rest of modes ...
}
```

#### AI Mode
Similar to local mode, but mark it as an AI game:

**Option 1: Add `is_ai_match` column to database**

```sql
ALTER TABLE pong_matches ADD COLUMN is_ai_match BOOLEAN DEFAULT 0;
```

**Option 2: Use a special user ID for AI**

Create a special "AI" user in the database with a reserved ID (e.g., -1):

```sql
INSERT INTO users (id, username, email, password_hash, image_url)
VALUES (-1, 'AI', 'ai@system', '', '/media/avatar/ai.png');
```

Then save AI matches like this:

```typescript
if (mode === 'ai') {
    gameTitle.textContent = 'vs AI';
    const { requireAuth } = await import('@/requiredAuth');
    const user = await requireAuth();

    currentGame = new AIGame(
        gameScene.scene,
        user?.username || 'Player',
        async (playerScore, aiScore) => {
            // Save AI match
            try {
                const response = await fetch('https://localhost:3000/pong_matches/create', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    },
                    body: JSON.stringify({
                        player1Id: user.id,
                        player2Id: -1  // AI player ID
                    })
                });

                const data = await response.json();

                await fetch(`https://localhost:3000/pong_matches/${data.match.id}/update-score`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${localStorage.getItem('token')}`
                    },
                    body: JSON.stringify({
                        player1Score: playerScore,
                        player2Score: aiScore
                    })
                });

                logger.log('AI match saved to database');
            } catch (error) {
                console.error('Failed to save AI match:', error);
            }
        }
    );
    (currentGame as AIGame).start();
}
```

#### Match History Display

All three game modes will appear in the user's match history. You can distinguish them in the UI:

**Update match history API to include match type:**

```javascript
// Back-end/services/PongService.js
function getAllpong_matchesByUserId(userId) {
    const matches = db.prepare(`
        SELECT
            pm.*,
            u1.username as player1_username,
            u2.username as player2_username,
            CASE
                WHEN player1_id = player2_id THEN 'local'
                WHEN player2_id = -1 THEN 'ai'
                ELSE 'remote'
            END as match_type
        FROM pong_matches pm
        LEFT JOIN users u1 ON pm.player1_id = u1.id
        LEFT JOIN users u2 ON pm.player2_id = u2.id
        WHERE player1_id = ? OR player2_id = ?
        ORDER BY time DESC
    `).all(userId, userId);

    return matches;
}
```

**Display in Profile:**

```tsx
<div class="match-history">
    {matches.map(match => (
        <div class="match-card">
            <span class={`badge ${match.match_type}`}>
                {match.match_type === 'remote' ? '🌐 Online' :
                 match.match_type === 'ai' ? '🤖 vs AI' :
                 '👥 Local'}
            </span>
            <span>{match.player1_username} vs {match.player2_username}</span>
            <span class="score">{match.player1_score} - {match.player2_score}</span>
            <span class="time">{formatDate(match.time)}</span>
        </div>
    ))}
</div>
```

---

### Phase 5: Testing Strategy - All Game Modes

#### Unit Tests
1. Test `PongGameRoom` physics independently
2. Test `PongRoomManager` matchmaking logic
3. Test database integration in `PongService`

#### Integration Tests
1. WebSocket connection with valid/invalid tokens
2. Full game flow: join → play → score → end
3. Match history persistence
4. Disconnection handling

#### Manual Testing Checklist
- [ ] Two players can join and play
- [ ] Paddle movement is smooth
- [ ] Ball physics work correctly
- [ ] Scores update in real-time
- [ ] Match is saved to database after completion
- [ ] User stats are updated (matches played/won)
- [ ] Leaderboard reflects new matches
- [ ] Disconnection doesn't crash server
- [ ] Reconnection works properly

---

### Phase 5: Testing Strategy - All Game Modes

#### Unit Tests

**Local Mode:**
1. Test paddle movement with keyboard input
2. Test ball physics (wall bounce, paddle collision)
3. Test scoring logic
4. Test game end condition (first to 7)

**AI Mode:**
1. Test AI paddle movement logic
2. Test AI reaction time
3. Test AI can win/lose
4. Test AI difficulty (should be beatable)

**Remote Mode:**
1. Test WebSocket connection
2. Test matchmaking (pairing two players)
3. Test paddle synchronization
4. Test score synchronization
5. Test disconnection handling

#### Integration Tests

**Local Mode:**
```bash
# Manual test steps:
1. Navigate to Pong Game page
2. Click "Local Multiplayer"
3. Enter player names
4. Test WASD controls for Player 1
5. Test Arrow keys for Player 2
6. Play until someone reaches 7 points
7. Verify match is saved to database
8. Check profile page shows match in history
```

**AI Mode:**
```bash
# Manual test steps:
1. Navigate to Pong Game page
2. Click "vs AI"
3. Test WASD or Arrow key controls
4. Observe AI paddle following ball
5. Win/lose a game
6. Verify AI match is saved with AI opponent
7. Check profile page shows AI match
```

**Remote Mode:**
```bash
# Manual test steps:
1. Open two browser windows (or incognito)
2. Login as different users in each
3. Both click "Online Multiplayer"
4. Verify they are paired together
5. Test paddle movement in both windows
6. Verify ball movement is synchronized
7. Score a point, verify both players see score update
8. Complete game, verify match saved for both players
9. Test disconnection (close one window)
10. Verify other player gets error message
```

#### Manual Testing Checklist

**Local Mode:**
- [ ] Paddle controls work for both players
- [ ] Ball bounces correctly off walls
- [ ] Ball bounces correctly off paddles
- [ ] Scores update correctly
- [ ] Game ends at 7 points
- [ ] Match saved to database
- [ ] Match appears in match history

**AI Mode:**
- [ ] Player paddle controls work
- [ ] AI paddle follows ball
- [ ] AI makes mistakes (beatable)
- [ ] Ball physics work correctly
- [ ] Scores update correctly
- [ ] Game ends at 7 points
- [ ] AI match saved to database
- [ ] AI match distinguishable in history

**Remote Mode:**
- [ ] Two players can connect
- [ ] Matchmaking works
- [ ] Both players see game start
- [ ] Paddle movement synchronized
- [ ] Ball movement synchronized
- [ ] Scores synchronized
- [ ] Game end synchronized
- [ ] Match saved for both players
- [ ] Disconnection handled gracefully
- [ ] Stats updated for both players

**Cross-Mode Testing:**
- [ ] Can switch between modes without errors
- [ ] Babylon.js resources cleaned up properly
- [ ] No memory leaks when switching modes
- [ ] All three modes appear correctly in match history
- [ ] Leaderboard reflects matches from all modes

---

### Phase 6: Deployment & Docker Configuration

#### Step 6.1: Update docker-compose.yml

**Remove** the separate Pong services and update main backend:

```yaml
services:
    back-end:
        build: ./Back-end
        container_name: back-end
        ports:
          - "3000:3000"
        env_file:
            - ../.env
        networks:
            - ft_transcendence
        volumes:
            - db_volume:/db
            - uploads_volume:/uploads
            - ./Back-end:/app
            - /etc/timezone:/etc/timezone:ro
            - /etc/localtime:/etc/localtime:ro
            - /app/node_modules
        restart: always

    front-end:
        build: ./Front-end
        container_name: front-end
        ports:
            - "5173:5173"
        volumes:
            - ./Front-end:/app
            - /app/node_modules
        networks:
            - ft_transcendence
        depends_on:
            - back-end
        restart: always

    # Remove pong-back and pong-front services

volumes:
    db_volume:
        driver: local
        driver_opts:
            type: 'none'
            o: 'bind'
            device: '~/data/db'
    uploads_volume:
        driver: local
        driver_opts:
            type: 'none'
            o: 'bind'
            device: '~/data/uploads'

networks:
    ft_transcendence:
        driver: bridge
```

#### Step 6.2: Update Backend Dockerfile (if needed)

Ensure all dependencies are installed:

```dockerfile
# Back-end/Dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package.json ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ["node", "server.js"]
```

---

## WebSocket Integration Details

### Connection Flow

```
1. User opens PongGame page
2. Frontend gets JWT token from localStorage
3. Frontend connects to wss://localhost:3000/ws/pong?token=<JWT>
4. Backend verifies token
5. Backend creates socket with userId attached
6. User sends { type: 'join' }
7. RoomManager pairs players
8. GameRoom starts, broadcasts paddle assignments
9. Players send paddle movements
10. GameRoom broadcasts game state at 60 FPS
11. Game ends, scores saved to database
12. WebSocket connections close
```

### Message Types

**Client → Server:**
```javascript
{ type: 'join' }
{ type: 'move', y: <number> }
```

**Server → Client:**
```javascript
{ type: 'assignPaddle', paddle: 'left' | 'right' }
{ type: 'gameState', state: { ballX, ballY, leftY, rightY } }
{ type: 'pointScored', player: 'left' | 'right', newScore: number }
{ type: 'gameOver', winner: 'left' | 'right' }
{ type: 'error', code: number }
```

---

## API Integration

The REST API for match history remains unchanged:

### Existing Endpoints
- `POST /pong_matches/create` - Create match record
- `GET /pong_matches/:id` - Get match details
- `POST /pong_matches/:id/update-score` - Update match score
- `DELETE /pong_matches/:id` - Delete match
- `GET /users/:userId/pong_matches` - Get user's match history

These endpoints can be used for:
- Displaying match history on profile page
- Building leaderboards
- Analytics and statistics

---

## Configuration Updates

### Environment Variables (`.env`)

Add if needed:
```
# Existing
JWT_SECRET=your_secret
GOOGLE_CLIENT_ID=...
# ... other vars ...

# Pong-specific (optional)
PONG_TICK_RATE=60
PONG_MAX_SCORE=7
```

### Frontend Config (`config.ts`)

Update WebSocket URL:
```typescript
export const config = {
    API_URL: 'https://localhost:3000',
    WS_URL: 'wss://localhost:3000',
    PONG_WS_PATH: '/ws/pong',
    CHAT_WS_PATH: '/ws/chat',
};
```

---

## Migration Checklist

### Before Migration
- [ ] Backup database
- [ ] Document current Pong service behavior
- [ ] Test existing match history functionality
- [ ] Review rate limiting for WebSocket

### During Migration
- [ ] Copy game logic files
- [ ] Convert ES modules to CommonJS
- [ ] Create WebSocket route
- [ ] Integrate with database
- [ ] Update frontend game page
- [ ] Test locally

### After Migration
- [ ] Remove old Pong services from docker-compose
- [ ] Update documentation
- [ ] Test full game flow
- [ ] Monitor performance
- [ ] Clean up unused code in `Pong-end/`

---

## Common Issues & Solutions

### Issue 1: Module System Mismatch
**Problem:** Pong backend uses ES modules, main backend uses CommonJS

**Solution:** Convert all `import/export` to `require/module.exports` (See Step 1.1)

### Issue 2: WebSocket on Different Port
**Problem:** Frontend tries to connect to `:3001` instead of `:3000`

**Solution:** Update all WebSocket URLs to use main backend port

### Issue 3: CORS Issues
**Problem:** WebSocket connection blocked by CORS

**Solution:** Already configured in main backend - no changes needed

### Issue 4: Authentication Not Working
**Problem:** JWT token not being sent or verified

**Solution:** Use same pattern as Chat WebSocket (query parameter)

### Issue 5: Match Not Saved to Database
**Problem:** Game ends but no database record

**Solution:** Call `PongService.createMatch()` at game start and `updateMatchScore()` at game end

---

## Performance Considerations

### Backend
- **Game Loop**: 60 FPS (one broadcast per 16ms)
- **Max Concurrent Games**: Limited by server resources
- **Memory**: Each game room holds minimal state
- **CPU**: Physics calculations are lightweight

### Frontend
- **Canvas Rendering**: 60 FPS synchronized with server state
- **WebSocket Messages**: ~60 messages/second per player during game
- **Bandwidth**: ~10-20 KB/s per player

### Optimization Tips
1. Implement game room pooling if many concurrent games expected
2. Add rate limiting to prevent move spam
3. Use binary WebSocket messages instead of JSON for better performance
4. Implement predictive rendering on client to smooth out network lag

---

## Security Considerations

### Already Implemented
- ✅ JWT authentication for WebSocket
- ✅ Rate limiting on REST endpoints
- ✅ HTTPS/WSS only
- ✅ CORS configuration

### Additional Recommendations
1. **Validate all game inputs**: Ensure paddle positions are within bounds
2. **Server-side validation**: Don't trust client-side physics
3. **Disconnect timeout**: Remove idle connections
4. **Anti-cheat**: Server controls all game logic (already done)

---

## Future Enhancements

### Phase 7: Advanced Features (Optional)

1. **Tournaments**
   - Create tournament bracket system
   - Schedule matches
   - Track tournament winners

2. **Spectator Mode**
   - Allow users to watch ongoing matches
   - Read-only WebSocket connection
   - No paddle control

3. **AI Opponent**
   - Implement AI player (as per Requirements.md)
   - Use simple heuristics (predict ball position)
   - Make AI beatable

4. **Game Customization**
   - Power-ups (larger paddle, faster ball, etc.)
   - Different maps/themes
   - Configurable scoring rules

5. **Advanced 3D Graphics**
   - Implement with Babylon.js (as per Requirements.md)
   - 3D paddles and ball
   - Camera effects

---

## Summary

### What Gets Merged

#### Remote Multiplayer Mode
- ✅ Pong WebSocket backend → Main backend (`/ws/pong` route)
- ✅ Game logic (GameRoom, RoomManager) → `Back-end/game/` directory
- ✅ Real-time synchronization via WebSocket
- ✅ Server-authoritative physics
- ✅ Matchmaking system

#### Local Multiplayer Mode
- ✅ Babylon.js game client → `Front-end/src/pong/modes/LocalGame.ts`
- ✅ Two-player keyboard controls (WASD + Arrows)
- ✅ Client-side physics
- ✅ Match results saved after game ends

#### AI Mode
- ✅ Babylon.js game with AI → `Front-end/src/pong/modes/AIGame.ts`
- ✅ AI paddle logic with reaction time
- ✅ Single-player experience
- ✅ AI matches tracked separately

#### Shared Components
- ✅ Babylon.js rendering → `Front-end/src/pong/shared/`
- ✅ Paddle and Ball classes
- ✅ Game scene setup
- ✅ Match history API (works for all modes)

### What Gets Removed
- ❌ Separate Pong backend service (port 3001)
- ❌ Separate Pong frontend service (port 3002)
- ❌ Standalone HTML files (local.html, playWithAI.html, remote.html)
- ❌ Pong docker services in docker-compose.yml

### What Stays
- ✅ Match history API endpoints
- ✅ Database schema for `pong_matches`
- ✅ User stats (matches played/won)
- ✅ Authentication system
- ✅ Leaderboard functionality

### Game Mode Comparison

| Feature | Local | AI | Remote |
|---------|-------|----|----|
| **Players** | 2 (same computer) | 1 vs AI | 2 (different computers) |
| **Backend Required** | No | No | Yes (WebSocket) |
| **Technology** | Babylon.js | Babylon.js | Babylon.js + WebSocket |
| **Physics** | Client-side | Client-side | Server-side |
| **Matchmaking** | No | No | Yes |
| **Real-time Sync** | No | No | Yes |
| **Match Saved** | Yes (after game) | Yes (after game) | Yes (real-time) |
| **Stats Updated** | Yes | Yes | Yes |
| **Controls** | WASD + Arrows | WASD or Arrows | Mouse/Touch |

### Benefits
- 🚀 Three game modes in one unified application
- 🎮 Caters to different play styles (casual local, practice with AI, competitive online)
- 🔒 Unified authentication across all modes
- 📊 All matches tracked in one place
- 🐳 Simpler deployment (fewer containers)
- 🎨 Consistent UI/UX with Babylon.js 3D graphics
- 📈 Better user engagement (multiple ways to play)

---

## Quick Start Commands

### 1. Install Babylon.js
```bash
cd src/Front-end
npm install @babylonjs/core @babylonjs/gui @babylonjs/inspector
```

### 2. Backup Current State
```bash
cd /home/abdelilah/Desktop/ft_transcendence
git add .
git commit -m "Pre-Pong integration backup"
```

### 3. Create Directory Structure
```bash
# Backend game logic
mkdir -p src/Back-end/game

# Frontend game modes
mkdir -p src/Front-end/src/pong/shared
mkdir -p src/Front-end/src/pong/modes
```
4. Start Migration
```bash
# Copy remote game backend logic
cp -r src/Pong-end/Pong-back/src/* src/Back-end/game/

# Copy frontend game files (will need adaptation)
# Local mode
cp s5. Test Each Mode
```bash
cd src
docker-compose down
docker-compose up --build
```

### 6. Test Games
```
Test Local Mode:
1. Open https://localhost:5173
2. Login
3. Navigate to Pong Game
4. Click "Local Multiplayer"
5. Play using WASD (Player 1) + Arrow Keys (Player 2)

Test AI Mode:
1. Same steps but click "vs AI"
2. Play against computer

Test Remote Mode:
1. Open in two browsers/incognito
2. Login as different users
3. Both click "Online Multiplayer"
4. Both should be matched and play together
```

---

## Implementation Priority

### Phase 1: Remote Multiplayer (1-2 days)
**Why first?** Most complex, requires backend changes

1. Move game logic to main backend
2. Create WebSocket route
3. Link to database
4. Basic testing

### Phase 2: Local Multiplayer (1 day)
**Why second?** Simpler, no backend needed

1. Copy Babylon.js code
2. Adapt to TypeScript
3. Integrate into PongGame.tsx
4. Add database saving

### Phase 3: AI Mode (1 day)
**Why last?** Similar to local, just add AI logic

1. Copy AI game code
2. Adapt AI paddle logic
3. Integrate into PongGame.tsx
4. Add database saving

### Phase 4: Polish & Testing (1-2 days)
1. UI improvements
2. Match history display
3. Leaderboard updates
4. Bug fixes

**Total: 4-6 days**

---

## Architecture Diagrams

### Before Integration
```
┌─────────────────┐     ┌─────────────────┐
│   Main Backend  │     │  Pong Backend   │
│   Port 3000     │     │   Port 3001     │
│                 │     │                 │
│ - Auth          │     │ - WebSocket     │
│ - Chat          │     │ - Game Logic    │
│ - Pong DB       │     │ - Matchmaking   │
└────────┬────────┘     └────────┬────────┘
         │                       │
         │                       │
┌────────┴────────┐     ┌────────┴────────┐
│  Main Frontend  │     │  Pong Frontend  │
│   Port 5173     │     │   Port 3002     │
│                 │     │                 │
│ - Profile       │     │ - Babylon.js    │
│ - Chat UI       │     │ - 3 Game Modes  │
│ - Pong Placeholder    │ - AI Logic      │
└─────────────────┘     └─────────────────┘
```

### After Integration
```
┌───────────────────────────────┐
│      Main Backend             │
│       Port 3000               │
│                               │
│ - Auth                        │
│ - Chat                        │
│ - Pong DB                     │
│ - /ws/pong (Remote Mode)      │
│ - game/GameRoom.js            │
│ - game/RoomManager.js         │
└──────────────┬────────────────┘
               │
               │
┌──────────────┴────────────────┐
│      Main Frontend            │
│       Port 5173               │
│                               │
│ - Profile                     │
│ - Chat UI                     │
│ - Pong Game (3 modes)         │
│   ├─ Local (Babylon.js)       │
│   ├─ AI (Babylon.js + AI)     │
│   └─ Remote (Babylon.js + WS) │
└───────────────────────────────┘
```

---

## File Structure After Integration

```
src/
├── Back-end/
│   ├── server.js                    # Register PongWebSocketRoutes
│   ├── game/                        # NEW
│   │   ├── PongGameRoom.js          # From Pong-back
│   │   ├── PongRoomManager.js       # From Pong-back
│   │   └── PongConfig.js            # Game constants
│   ├── routes/
│   │   ├── PongRoutes.js            # Existing (match history)
│   │   └── PongWebSocketRoutes.js   # NEW (remote game)
│   ├── controllers/
│   │   └── PongController.js        # Existing (match CRUD)
│   └── services/
│       └── PongService.js           # Existing (database)
│
├── Front-end/
│   ├── package.json                 # Add Babylon.js deps
│   ├── src/
│   │   ├── pages/
│   │   │   └── PongGame.tsx         # UPDATED (mode selector)
│   │   └── pong/                    # NEW
│   │       ├── shared/
│   │       │   ├── GameScene.ts     # Babylon setup
│   │       │   ├── Paddle.ts        # Paddle class
│   │       │   ├── Ball.ts          # Ball class
│   │       │   └── types.ts         # TypeScript types
│   │       ├── modes/
│   │       │   ├── LocalGame.ts     # Local multiplayer
│   │       │   ├── AIGame.ts        # AI mode
│   │       │   └── RemoteGame.ts    # Online multiplayer
│   │       └── RemoteClient.ts      # WebSocket client
│   │
│   └── public/
│       └── media/
│           └── assets/
│               └── ground.jpg        # Game texture
│
└── docker-compose.yml               # REMOVE pong-back, pong-front

REMOVE:
├── Pong-end/                        # Can be archived/deleted
│   ├── Pong-back/                   # Merged into Back-end
│   └── Pong-front/                  # Merged into Front-end
# Edit each backend file to replace import/export with require/module.exports
```

### 5. Test Each Mode
### 4. Start Migration
```bash
# Copy game logic
cp -r src/Pong-end/Pong-back/src/* src/Back-end/game/

# Convert modules (manual step)
# Edit each file to replace import/export with require/module.exports
```

### 3. Test Locally
```bash
cd src
docker-compose down
docker-compose up --build
```

### 4. Test Game
```
1. Open https://localhost:5173
2. Login
3. Navigate to Pong Game
4. Click "Start Game"
5. Open in another browser/incognito
6. Login as different user
7. Click "Start Game"
8. Both players should be matched and able to play
```

---

## Contact & Support

For questions or issues during integration:
1. Check this guide's "Common Issues" section
2. Review existing Chat WebSocket implementation (similar pattern)
3. Test each phase incrementally
4. Consult `Back-end.md` for API documentation

Good luck with the integration! 🎮🚀
