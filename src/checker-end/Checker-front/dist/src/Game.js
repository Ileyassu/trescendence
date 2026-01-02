import { Engine, Scene, HemisphericLight, DirectionalLight, Vector3, Color4, ArcRotateCamera, Viewport, PointerEventTypes, PickingInfo } from "@babylonjs/core";
import { Variant } from "./types.js";
import { AudioManager } from "./managers/AudioManager.js";
import { GameLogic } from "./logic/GameLogic.js";
import { BoardManager } from "./managers/BoardManager.js";
import { UIManager } from "./managers/UIManager.js";
import { AnimationManager } from "./managers/AnimationManager.js";
import { AIPlayer } from "./ai/AIPlayer.js";
import { MaterialFactory } from "./config/MaterialConfig.js";
import { VARIANT_CONFIGS, CAMERA_CONFIG } from "./config/GameConfig.js";
import { PositionUtils } from "./utils/PositionUtils.js";
export class CheckersGame {
    canvas;
    newGameBtn;
    muteBtn;
    backHomeBtn;
    engine;
    scene;
    cameraRed;
    cameraBlue;
    isSplitScreen = false;
    is2DView = true;
    mainLight;
    directionalLight;
    audioManager;
    gameLogic;
    boardManager;
    uiManager;
    animationManager;
    aiPlayer = null;
    moveCount = 0;
    variant = Variant.AMERICAN;
    boardSize = 8;
    selectedPiece = null;
    currentPlayer = "red";
    score = { red: 12, blue: 12 };
    mustCaptureAgain = false;
    validMoveSquares = [];
    captureSequenceMap = new Map();
    gameOver = false;
    isAIGame = false;
    aiColor = "blue";
    aiThinking = false;
    timerEnabled = false;
    timePerPlayer = 600;
    redTimeRemaining = 600;
    blueTimeRemaining = 600;
    timerInterval = null;
    lastTimerUpdate = 0;
    isOnlineMode = false;
    constructor() {
        const urlParams = new URLSearchParams(window.location.search);
        this.isOnlineMode = urlParams.get('online') === 'true';
        console.log(`🎮 Game constructor - Online mode: ${this.isOnlineMode}`);
        this.loadSettings();
        this.initializeDOM();
        this.initializeEngine();
        const materials = MaterialFactory.createMaterials(this.scene);
        this.audioManager = new AudioManager();
        this.gameLogic = new GameLogic(this.boardSize, this.variant);
        this.boardManager = new BoardManager(this.scene, materials, this.boardSize, this.variant);
        this.uiManager = new UIManager();
        this.animationManager = new AnimationManager(this.scene);
        this.setupEventListeners();
        if (!this.isOnlineMode) {
            console.log(' Creating local game board');
            this.resetGame();
        }
        else {
            console.log('⏸️ Skipping board creation - waiting for online setup');
        }
        this.startRenderLoop();
        if (this.isSplitScreen) {
            document.body.classList.add('split-screen');
        }
    }
    loadSettings() {
        const settingsStr = localStorage.getItem('gameSettings');
        if (!settingsStr)
            return;
        const settings = JSON.parse(settingsStr);
        this.variant = settings.variant === 'international' ? Variant.INTERNATIONAL :
            settings.variant === 'turkish' ? Variant.TURKISH : Variant.AMERICAN;
        const config = VARIANT_CONFIGS[this.variant];
        this.boardSize = config.boardSize;
        this.isAIGame = settings.mode === 'ai';
        this.isSplitScreen = !this.isOnlineMode && settings.mode === 'local' && (settings.splitScreen === true);
        if (this.isAIGame && settings.difficulty) {
            this.aiPlayer = new AIPlayer(settings.difficulty, this.aiColor, this.variant, this.boardSize);
        }
        if (!this.isAIGame) {
            this.timerEnabled = settings.timerEnabled || false;
            if (this.timerEnabled && settings.timerMinutes) {
                this.timePerPlayer = settings.timerMinutes * 60;
                this.redTimeRemaining = this.timePerPlayer;
                this.blueTimeRemaining = this.timePerPlayer;
            }
        }
        else {
            this.timerEnabled = false;
        }
    }
    initializeDOM() {
        this.canvas = document.getElementById("renderCanvas");
        this.newGameBtn = document.getElementById("new-game");
        this.muteBtn = document.getElementById("mute-btn");
        this.backHomeBtn = document.getElementById("back-home");
        const viewToggleBtn = document.getElementById("view-toggle-btn");
        const cameraSaveBtn = document.getElementById("camera-save-btn");
        const cameraLockBtn = document.getElementById("camera-lock-btn");
        if (viewToggleBtn) {
            viewToggleBtn.addEventListener("click", () => this.toggleView());
        }
        if (cameraSaveBtn) {
            cameraSaveBtn.addEventListener("click", () => this.saveCameraPosition());
        }
        if (cameraLockBtn) {
            cameraLockBtn.addEventListener("click", () => this.toggleCameraLock());
        }
        document.addEventListener("keydown", (event) => {
            if (event.key === 'l' || event.key === 'L') {
                if (!this.isSplitScreen && this.is2DView) {
                    this.toggleCameraLock();
                }
            }
        });
    }
    initializeEngine() {
        this.engine = new Engine(this.canvas, true, {
            disableWebGL2Support: false,
            deterministicLockstep: false,
            lockstepMaxSteps: 4,
            preserveDrawingBuffer: false,
            premultipliedAlpha: false,
            audioEngine: false,
            stencil: true,
            antialias: true,
            powerPreference: "high-performance"
        });
        this.engine.enableOfflineSupport = false;
        this.scene = new Scene(this.engine);
        this.scene.clearColor = new Color4(0.08, 0.08, 0.12, 1);
        this.mainLight = new HemisphericLight("mainLight", new Vector3(0, 1, 0), this.scene);
        this.mainLight.intensity = 0.85;
        this.directionalLight = new DirectionalLight("dirLight", new Vector3(-1, -2, -1), this.scene);
        this.directionalLight.intensity = 0.5;
        this.directionalLight.position = new Vector3(5, 10, 5);
        if (this.isSplitScreen) {
            this.setupSplitScreenCameras();
        }
        else {
            this.setup2DCamera();
        }
    }
    setupSingleCamera() {
        const center = (this.boardSize - 1) / 2;
        const radius = this.boardSize === 10 ? CAMERA_CONFIG.internationalRadius : CAMERA_CONFIG.defaultRadius;
        this.cameraRed = new ArcRotateCamera("camera", CAMERA_CONFIG.alpha, CAMERA_CONFIG.beta, radius, new Vector3(center, 0, center), this.scene);
        this.cameraRed.attachControl(this.canvas, true);
        this.cameraRed.inputs.clear();
        this.lockCamera(this.cameraRed);
    }
    setupSplitScreenCameras() {
        const center = (this.boardSize - 1) / 2;
        const radius = this.boardSize === 10 ? CAMERA_CONFIG.internationalRadius + 2 : CAMERA_CONFIG.defaultRadius + 2;
        this.cameraRed = new ArcRotateCamera("cameraRed", -Math.PI / 2, Math.PI / 3, radius, new Vector3(center, 0, center), this.scene);
        this.cameraRed.viewport = new Viewport(0, 0, 0.5, 1);
        this.cameraRed.inputs.clear();
        this.lockCamera(this.cameraRed);
        this.cameraBlue = new ArcRotateCamera("cameraBlue", Math.PI / 2, Math.PI / 3, radius, new Vector3(center, 0, center), this.scene);
        this.cameraBlue.viewport = new Viewport(0.5, 0, 0.5, 1);
        this.cameraBlue.inputs.clear();
        this.lockCamera(this.cameraBlue);
        this.scene.activeCameras = [this.cameraRed, this.cameraBlue];
        console.log(' Split screen cameras setup:');
        console.log('   - Red (left): viewport 0-50%, alpha -π/2');
        console.log('   - Blue (right): viewport 50-100%, alpha π/2');
    }
    lockCamera(camera) {
        camera.lowerRadiusLimit = camera.radius;
        camera.upperRadiusLimit = camera.radius;
        camera.lowerAlphaLimit = camera.alpha;
        camera.upperAlphaLimit = camera.alpha;
        camera.lowerBetaLimit = camera.beta;
        camera.upperBetaLimit = camera.beta;
    }
    setup2DCamera() {
        const center = (this.boardSize - 1) / 2;
        const height = this.boardSize === 10 ? 22 : 17;
        const yOffset = -0.5;
        this.cameraRed = new ArcRotateCamera("camera2D", -Math.PI / 2, Math.PI / 4, height, new Vector3(center, yOffset, center), this.scene);
        this.cameraRed.attachControl(this.canvas, true);
        const savedPosition = this.loadCameraPosition();
        if (savedPosition) {
            console.log('📷 Loading saved camera position');
            this.cameraRed.alpha = savedPosition.alpha;
            this.cameraRed.beta = savedPosition.beta;
            this.cameraRed.radius = savedPosition.radius;
            if (savedPosition.isLocked) {
                this.lockCamera(this.cameraRed);
            }
        }
        this.cameraRed.lowerRadiusLimit = 10;
        this.cameraRed.upperRadiusLimit = 40;
        this.cameraRed.lowerBetaLimit = 0.1;
        this.cameraRed.upperBetaLimit = Math.PI / 2.2;
        this.cameraRed.panningSensibility = 0;
        this.cameraRed.wheelPrecision = 50;
        this.showCameraControls();
        console.log(`📐 2D Camera setup - Position: alpha=${this.cameraRed.alpha.toFixed(2)}, beta=${this.cameraRed.beta.toFixed(2)}, radius=${this.cameraRed.radius.toFixed(2)}`);
        setTimeout(() => {
            this.uiManager.showMessage('💡 Rotate camera to your preferred view, then press L or 🔒 Lock View button', 'info', 4000);
        }, 1000);
    }
    toggleView() {
        if (this.isSplitScreen) {
            console.log('⚠️ Cannot toggle view in split screen mode');
            return;
        }
        this.is2DView = !this.is2DView;
        if (this.cameraRed) {
            this.cameraRed.dispose();
        }
        if (this.is2DView) {
            console.log('📐 Switching to 2D view');
            this.setup2DCamera();
        }
        else {
            console.log('🎮 Switching to 3D view');
            this.setupSingleCamera();
        }
        this.updateViewButtonUI();
    }
    adjustLightingFor2D() {
        if (this.mainLight) {
            this.mainLight.intensity = 1.0;
        }
        if (this.directionalLight) {
            this.directionalLight.intensity = 0.7;
            this.directionalLight.direction = new Vector3(0, -1, -0.3);
        }
        console.log('💡 Lighting adjusted for 2D view');
    }
    adjustLightingFor3D() {
        if (this.mainLight) {
            this.mainLight.intensity = 0.85;
        }
        if (this.directionalLight) {
            this.directionalLight.intensity = 0.5;
            this.directionalLight.direction = new Vector3(-1, -2, -1);
        }
        console.log('💡 Lighting adjusted for 3D view');
    }
    saveCameraPosition() {
        if (!this.is2DView || !this.cameraRed) {
            console.log('⚠️ Can only save position in 2D view');
            return;
        }
        const position = {
            alpha: this.cameraRed.alpha,
            beta: this.cameraRed.beta,
            radius: this.cameraRed.radius,
            isLocked: false
        };
        localStorage.setItem('camera2DPosition', JSON.stringify(position));
        console.log('💾 Camera position saved:', position);
        this.uiManager.showMessage('📷 Position saved! Click "Lock View" to fix it', 'info', 2000);
    }
    loadCameraPosition() {
        const saved = localStorage.getItem('camera2DPosition');
        if (saved) {
            try {
                return JSON.parse(saved);
            }
            catch (e) {
                console.error('Failed to parse saved camera position:', e);
                return null;
            }
        }
        return null;
    }
    toggleCameraLock() {
        if (!this.is2DView || !this.cameraRed) {
            console.log('⚠️ Can only lock in 2D view');
            return;
        }
        const saved = this.loadCameraPosition();
        const isCurrentlyLocked = saved?.isLocked || false;
        if (isCurrentlyLocked) {
            this.cameraRed.lowerRadiusLimit = 10;
            this.cameraRed.upperRadiusLimit = 40;
            this.cameraRed.lowerBetaLimit = 0.1;
            this.cameraRed.upperBetaLimit = Math.PI / 2.5;
            this.cameraRed.lowerAlphaLimit = null;
            this.cameraRed.upperAlphaLimit = null;
            const position = {
                alpha: this.cameraRed.alpha,
                beta: this.cameraRed.beta,
                radius: this.cameraRed.radius,
                isLocked: false
            };
            localStorage.setItem('camera2DPosition', JSON.stringify(position));
            console.log('🔓 Camera unlocked');
            this.uiManager.showMessage('🔓 View unlocked - You can adjust rotation & zoom', 'info', 2000);
            this.updateLockButtonUI(false);
        }
        else {
            this.lockCamera(this.cameraRed);
            const position = {
                alpha: this.cameraRed.alpha,
                beta: this.cameraRed.beta,
                radius: this.cameraRed.radius,
                isLocked: true
            };
            localStorage.setItem('camera2DPosition', JSON.stringify(position));
            console.log('🔒 Camera locked');
            this.uiManager.showMessage('🔒 View locked! Perfect position saved', 'success', 2000);
            this.updateLockButtonUI(true);
        }
    }
    updateLockButtonUI(isLocked) {
        const lockBtn = document.getElementById('camera-lock-btn');
        if (lockBtn) {
            lockBtn.textContent = isLocked ? '🔓 Unlock View' : '🔒 Lock View';
        }
    }
    showCameraControls() {
        const lockBtn = document.getElementById('camera-lock-btn');
        if (lockBtn) {
            lockBtn.style.display = 'inline-block';
            const saved = this.loadCameraPosition();
            this.updateLockButtonUI(saved?.isLocked || false);
            console.log('📷 Camera lock button enabled');
        }
    }
    updateViewButtonUI() {
        const viewBtn = document.getElementById('view-toggle-btn');
        if (viewBtn) {
            viewBtn.textContent = this.is2DView ? '🎮 Switch to Perspective' : '📐 Switch to Top View';
        }
        const savePosBtn = document.getElementById('camera-save-btn');
        const lockBtn = document.getElementById('camera-lock-btn');
        if (this.is2DView) {
            if (savePosBtn)
                savePosBtn.style.display = 'inline-block';
            if (lockBtn) {
                lockBtn.style.display = 'inline-block';
                const saved = this.loadCameraPosition();
                this.updateLockButtonUI(saved?.isLocked || false);
            }
        }
        else {
            if (savePosBtn)
                savePosBtn.style.display = 'none';
            if (lockBtn)
                lockBtn.style.display = 'none';
        }
    }
    updateCamerasForBoardSize() {
        const center = (this.boardSize - 1) / 2;
        const radius = this.boardSize === 10 ? CAMERA_CONFIG.internationalRadius + 2 : CAMERA_CONFIG.defaultRadius + 2;
        if (this.isSplitScreen) {
            this.cameraRed.target = new Vector3(center, 0, center);
            this.cameraRed.radius = radius;
            this.cameraRed.alpha = -Math.PI / 2;
            this.cameraRed.beta = Math.PI / 3;
            this.cameraRed.viewport = new Viewport(0, 0, 0.5, 1);
            this.lockCamera(this.cameraRed);
            if (this.cameraBlue) {
                this.cameraBlue.target = new Vector3(center, 0, center);
                this.cameraBlue.radius = radius;
                this.cameraBlue.alpha = Math.PI / 2;
                this.cameraBlue.beta = Math.PI / 3;
                this.cameraBlue.viewport = new Viewport(0.5, 0, 0.5, 1);
                this.lockCamera(this.cameraBlue);
            }
            this.scene.activeCameras = [this.cameraRed, this.cameraBlue];
            console.log(' Cameras updated for split screen');
        }
        else {
            const singleRadius = this.boardSize === 10 ? CAMERA_CONFIG.internationalRadius : CAMERA_CONFIG.defaultRadius;
            this.cameraRed.target = new Vector3(center, 0, center);
            this.cameraRed.radius = singleRadius;
            this.cameraRed.alpha = CAMERA_CONFIG.alpha;
            this.cameraRed.beta = CAMERA_CONFIG.beta;
            this.lockCamera(this.cameraRed);
        }
    }
    getClickedSide(clientX) {
        const rect = this.canvas.getBoundingClientRect();
        const canvasX = clientX - rect.left;
        const halfWidth = rect.width / 2;
        return canvasX < halfWidth ? "red" : "blue";
    }
    pickWithCorrectCamera(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        if (!this.isSplitScreen) {
            const x = (clientX - rect.left) * (this.canvas.width / rect.width);
            const y = (clientY - rect.top) * (this.canvas.height / rect.height);
            return this.scene.pick(x, y);
        }
        const clickedSide = this.getClickedSide(clientX);
        const camera = clickedSide === "red" ? this.cameraRed : this.cameraBlue;
        const canvasX = clientX - rect.left;
        const canvasY = clientY - rect.top;
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        const scaledX = canvasX * scaleX;
        const scaledY = canvasY * scaleY;
        const savedCameras = this.scene.activeCameras;
        this.scene.activeCameras = [camera];
        const pickInfo = this.scene.pick(scaledX, scaledY, (mesh) => {
            if (mesh.name === "boardBase" || mesh.name.startsWith("crown_")) {
                return false;
            }
            const pieces = this.boardManager.getPieces();
            const squares = this.boardManager.getSquares();
            const isPiece = pieces.some(p => p === mesh);
            const isSquare = squares.some(s => s === mesh && s.isPlayable);
            return isPiece || isSquare;
        }, false, camera);
        this.scene.activeCameras = savedCameras;
        return pickInfo;
    }
    startTimer() {
        if (!this.timerEnabled || this.gameOver)
            return;
        this.stopTimer();
        this.lastTimerUpdate = Date.now();
        this.timerInterval = window.setInterval(() => {
            if (this.gameOver || this.aiThinking)
                return;
            const now = Date.now();
            const elapsed = (now - this.lastTimerUpdate) / 1000;
            this.lastTimerUpdate = now;
            if (this.currentPlayer === "red") {
                this.redTimeRemaining = Math.max(0, this.redTimeRemaining - elapsed);
                if (this.redTimeRemaining <= 0) {
                    this.handleTimeout("red");
                    return;
                }
            }
            else {
                this.blueTimeRemaining = Math.max(0, this.blueTimeRemaining - elapsed);
                if (this.blueTimeRemaining <= 0) {
                    this.handleTimeout("blue");
                    return;
                }
            }
            this.uiManager.updateTimers(this.redTimeRemaining, this.blueTimeRemaining, this.currentPlayer);
        }, 100);
    }
    stopTimer() {
        if (this.timerInterval !== null) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }
    handleTimeout(player) {
        this.stopTimer();
        this.gameOver = true;
        const winner = player === "red" ? "blue" : "red";
        this.uiManager.showTimeout(winner);
    }
    clearValidMoves() {
        this.validMoveSquares.forEach(square => {
            if (square.originalMaterial) {
                square.material = square.originalMaterial;
            }
        });
        this.validMoveSquares = [];
    }
    showValidMoves(piece) {
        this.clearValidMoves();
        this.captureSequenceMap.clear();
        const captureSequences = this.gameLogic.computeCaptureSequences(piece, this.boardManager.getPieces());
        if (captureSequences.length > 0) {
            const validMoveMaterial = this.scene.materials.find(m => m.name === "validMove");
            captureSequences.forEach(sequence => {
                const finalStep = sequence[sequence.length - 1];
                const finalPos = finalStep.landing;
                const posKey = `${finalPos.x},${finalPos.z}`;
                if (!this.captureSequenceMap.has(posKey)) {
                    this.captureSequenceMap.set(posKey, sequence);
                    const square = this.boardManager.getSquares().find(s => PositionUtils.equals(s.gridPos, finalPos));
                    if (square && validMoveMaterial) {
                        square.material = validMoveMaterial;
                        this.validMoveSquares.push(square);
                    }
                }
            });
        }
        else {
            const validTargets = this.gameLogic.getValidMoveTargets(piece, this.boardManager.getPieces(), this.currentPlayer, this.mustCaptureAgain);
            const validMoveMaterial = this.scene.materials.find(m => m.name === "validMove");
            validTargets.forEach(target => {
                const square = this.boardManager.getSquares().find(s => PositionUtils.equals(s.gridPos, target));
                if (square && validMoveMaterial) {
                    square.material = validMoveMaterial;
                    this.validMoveSquares.push(square);
                }
            });
        }
    }
    executeCaptureSequence(piece, sequence) {
        this.clearValidMoves();
        this.captureSequenceMap.clear();
        let currentPiece = piece;
        let stepIndex = 0;
        const executeNextStep = () => {
            if (stepIndex >= sequence.length) {
                currentPiece.material = currentPiece.originalMaterial;
                this.mustCaptureAgain = false;
                this.selectedPiece = null;
                this.clearValidMoves();
                if (!this.checkWinner()) {
                    this.switchPlayer();
                }
                else {
                    this.gameOver = true;
                    this.stopTimer();
                }
                this.updateUI();
                return;
            }
            const step = sequence[stepIndex];
            const capturedPos = step.capturedPos;
            const landing = step.landing;
            const pieces = this.boardManager.getPieces();
            const capturedPiece = pieces.find(p => p.gridPos.x === capturedPos.x && p.gridPos.z === capturedPos.z);
            if (capturedPiece) {
                const enemyColor = currentPiece.color === "red" ? "blue" : "red";
                this.score[enemyColor]--;
                this.updateUI();
                this.audioManager.playSound("capture");
                this.animationManager.animateMove(currentPiece, landing, () => {
                    if (capturedPiece) {
                        this.boardManager.removePiece(capturedPiece);
                    }
                    const wasPromoted = PositionUtils.isPromotion(currentPiece, landing, this.boardSize);
                    if (wasPromoted) {
                        this.boardManager.promoteToKing(currentPiece);
                        this.audioManager.playSound("promote");
                    }
                    setTimeout(() => {
                        this.audioManager.playSound("thud");
                        stepIndex++;
                        executeNextStep();
                    }, 50);
                });
            }
            else {
                stepIndex++;
                executeNextStep();
            }
        };
        executeNextStep();
    }
    executeMove(piece, target, isCapture, capturedPiece) {
        this.clearValidMoves();
        console.log('🎯 executeMove:', { isCapture, capturedPiece: capturedPiece?.gridPos, currentScore: { ...this.score } });
        if (isCapture) {
            this.audioManager.playSound("capture");
        }
        else {
            this.audioManager.playSound("move");
        }
        if (isCapture && capturedPiece) {
            const enemyColor = piece.color === "red" ? "blue" : "red";
            console.log('📉 Decreasing', enemyColor, 'score from', this.score[enemyColor], 'to', this.score[enemyColor] - 1);
            this.score[enemyColor]--;
            console.log('📊 New score:', { ...this.score });
            this.updateUI();
        }
        this.animationManager.animateMove(piece, target, () => {
            if (isCapture && capturedPiece) {
                this.boardManager.removePiece(capturedPiece);
            }
            const wasPromoted = PositionUtils.isPromotion(piece, target, this.boardSize);
            if (wasPromoted) {
                this.boardManager.promoteToKing(piece);
                this.audioManager.playSound("promote");
            }
            setTimeout(() => this.audioManager.playSound("thud"), 50);
            piece.material = piece.originalMaterial;
            if (isCapture && !wasPromoted) {
                const sequences = this.gameLogic.computeCaptureSequences(piece, this.boardManager.getPieces());
                if (sequences.length > 0) {
                    this.mustCaptureAgain = true;
                    this.selectedPiece = piece;
                    const highlightMaterial = this.scene.materials.find(m => m.name === "highlight");
                    if (highlightMaterial) {
                        this.selectedPiece.material = highlightMaterial;
                    }
                    this.showValidMoves(piece);
                    this.updateUI();
                    if (this.isAIGame && this.currentPlayer === this.aiColor) {
                        setTimeout(() => this.makeAIMove(), 800);
                    }
                    return;
                }
            }
            this.mustCaptureAgain = false;
            this.selectedPiece = null;
            this.clearValidMoves();
            if (!this.checkWinner()) {
                this.switchPlayer();
            }
            else {
                this.gameOver = true;
                this.stopTimer();
            }
            this.updateUI();
        });
    }
    switchPlayer() {
        this.currentPlayer = this.currentPlayer === "red" ? "blue" : "red";
        this.selectedPiece = null;
        this.mustCaptureAgain = false;
        this.clearValidMoves();
        this.moveCount++;
        this.updateUI();
        if (this.timerEnabled && !this.gameOver) {
            if (!this.isAIGame || this.currentPlayer !== this.aiColor) {
                this.startTimer();
            }
        }
        if (this.isAIGame && this.currentPlayer === this.aiColor && !this.gameOver) {
            setTimeout(() => this.makeAIMove(), 600);
        }
    }
    makeAIMove() {
        if (!this.aiPlayer || this.aiThinking || this.gameOver)
            return;
        this.aiThinking = true;
        this.updateUI();
        const thinkingTime = this.aiPlayer.getThinkingTime();
        setTimeout(() => {
            const pieces = this.boardManager.getPieces();
            const bestMove = this.aiPlayer?.getBestMove(pieces, this.boardSize);
            if (!bestMove) {
                this.aiThinking = false;
                this.updateUI();
                return;
            }
            const moveResult = this.gameLogic.tryMove(bestMove.piece, bestMove.target, pieces, this.currentPlayer, this.mustCaptureAgain);
            if (moveResult.success) {
                this.executeMove(bestMove.piece, bestMove.target, moveResult.isCapture, moveResult.capturedPiece);
            }
            this.aiThinking = false;
        }, thinkingTime);
    }
    checkWinner() {
        if (this.score.red === 0) {
            this.uiManager.showWinner("blue");
            return true;
        }
        if (this.score.blue === 0) {
            this.uiManager.showWinner("red");
            return true;
        }
        return false;
    }
    updateUI() {
        this.uiManager.updateScore(this.score);
        if (this.timerEnabled) {
            this.uiManager.updateTimers(this.redTimeRemaining, this.blueTimeRemaining, this.currentPlayer);
        }
        if (this.mustCaptureAgain) {
            this.uiManager.showContinueCapture(this.currentPlayer);
        }
        else {
            this.uiManager.showTurn(this.currentPlayer, this.isAIGame && this.currentPlayer === this.aiColor, this.aiThinking);
        }
        if (this.isSplitScreen) {
            this.uiManager.updateSplitScreenIndicator(this.currentPlayer);
        }
    }
    handlePick(pickedMesh) {
        const pieces = this.boardManager.getPieces();
        const squares = this.boardManager.getSquares();
        const isPiece = pieces.some(p => p === pickedMesh);
        if (isPiece) {
            const piece = pickedMesh;
            if (piece.color !== this.currentPlayer) {
                return;
            }
            if (this.mustCaptureAgain && this.selectedPiece && piece !== this.selectedPiece) {
                return;
            }
            if (this.selectedPiece && this.selectedPiece !== piece) {
                this.selectedPiece.material = this.selectedPiece.originalMaterial;
                this.selectedPiece = null;
                this.clearValidMoves();
            }
            this.selectedPiece = piece;
            const highlightMaterial = this.scene.materials.find(m => m.name === "highlight");
            if (highlightMaterial) {
                this.selectedPiece.material = highlightMaterial;
            }
            this.showValidMoves(piece);
            return;
        }
        const isSquare = squares.some(s => s === pickedMesh);
        if (isSquare) {
            const square = pickedMesh;
            if (!this.selectedPiece || !square.isPlayable) {
                return;
            }
            const posKey = `${square.gridPos.x},${square.gridPos.z}`;
            const captureSequence = this.captureSequenceMap.get(posKey);
            if (captureSequence) {
                this.executeCaptureSequence(this.selectedPiece, captureSequence);
            }
            else {
                const moveResult = this.gameLogic.tryMove(this.selectedPiece, square.gridPos, pieces, this.currentPlayer, this.mustCaptureAgain);
                if (!moveResult.success) {
                    this.selectedPiece.material = this.selectedPiece.originalMaterial;
                    this.selectedPiece = null;
                    this.clearValidMoves();
                    return;
                }
                this.executeMove(this.selectedPiece, square.gridPos, moveResult.isCapture, moveResult.capturedPiece);
            }
        }
    }
    setupEventListeners() {
        this.canvas.addEventListener("pointerdown", (event) => {
            if (this.gameOver || this.aiThinking)
                return;
            if (this.isAIGame && this.currentPlayer === this.aiColor)
                return;
            if (this.isSplitScreen) {
                const clickedSide = this.getClickedSide(event.clientX);
                if (clickedSide !== this.currentPlayer) {
                    this.uiManager.showWrongSideMessage(this.currentPlayer);
                    return;
                }
            }
            const pickInfo = this.pickWithCorrectCamera(event.clientX, event.clientY);
            if (pickInfo && pickInfo.hit && pickInfo.pickedMesh) {
                this.handlePick(pickInfo.pickedMesh);
            }
        });
        this.newGameBtn.addEventListener("click", () => this.resetGame());
        this.muteBtn.addEventListener("click", () => {
            const enabled = this.audioManager.toggle();
            this.muteBtn.textContent = enabled ? "🔇 Mute" : "🔊 Unmute";
        });
        this.backHomeBtn.addEventListener("click", () => {
            this.stopTimer();
            window.location.href = '/';
        });
        const viewToggleBtn = document.getElementById('view-toggle-btn');
        if (viewToggleBtn && !this.isSplitScreen) {
            viewToggleBtn.style.display = 'block';
            this.updateViewButtonUI();
        }
    }
    resetGame() {
        this.stopTimer();
        this.boardManager.clearPieces();
        this.boardManager.clearSquares();
        this.selectedPiece = null;
        this.mustCaptureAgain = false;
        this.gameOver = false;
        this.aiThinking = false;
        this.moveCount = 0;
        const config = VARIANT_CONFIGS[this.variant];
        this.boardSize = config.boardSize;
        this.score = { ...config.initialPieces };
        this.currentPlayer = "red";
        this.redTimeRemaining = this.timePerPlayer;
        this.blueTimeRemaining = this.timePerPlayer;
        this.gameLogic.updateBoardSize(this.boardSize);
        this.gameLogic.updateVariant(this.variant);
        this.boardManager.updateBoardSize(this.boardSize);
        this.boardManager.updateVariant(this.variant);
        this.boardManager.createBoard();
        this.boardManager.createAllPieces();
        this.updateCamerasForBoardSize();
        this.updateUI();
        if (this.timerEnabled) {
            if (!this.isAIGame || this.currentPlayer !== this.aiColor) {
                this.startTimer();
            }
        }
    }
    startRenderLoop() {
        this.engine.runRenderLoop(() => {
            this.scene.render();
        });
        window.addEventListener("resize", () => {
            this.engine.resize();
        });
    }
}
//# sourceMappingURL=Game.js.map