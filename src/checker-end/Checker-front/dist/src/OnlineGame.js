import { CheckersGame } from './Game.js';
import { MatchmakingAPI } from './matchmaking/MatchmakingAPI.js';
import { GameStateManager } from './managers/GameStateManager.js';
import { GameNetworkSync } from './managers/GameNetworkSync.js';
import { BackendAPI } from './services/BackendAPI.js';
import { Variant } from './types.js';
import { ArcRotateCamera, Vector3 } from '@babylonjs/core';
export class OnlineCheckersGame extends CheckersGame {
    gameStateManager;
    networkSync;
    matchmakingAPI = null;
    backendAPI = null;
    myColor = null;
    roomId = null;
    isOnlineMode = false;
    cameraSetup = false;
    isInitialized = false;
    piecesSynced = false;
    localTimerEnabled = false;
    localTimePerPlayer = 600;
    backendMatchId = null;
    player1Id = null;
    player2Id = null;
    gameStartTime = 0;
    timerMinutesSetting = 0;
    static instance = null;
    constructor() {
        if (OnlineCheckersGame.instance) {
            console.warn('⚠️ Instance already exists, returning existing');
            return OnlineCheckersGame.instance;
        }
        console.log('🎮 OnlineCheckersGame constructor starting...');
        super();
        console.log('✅ Parent CheckersGame initialized');
        OnlineCheckersGame.instance = this;
        this.backendAPI = BackendAPI.getInstance('http://localhost:3003');
        console.log('✅ BackendAPI initialized');
        if (!this.gameStateManager) {
            this.gameStateManager = new GameStateManager(this.boardSize, this.variant);
            console.log('✅ GameStateManager initialized for local/AI game');
        }
        setTimeout(() => this.checkForOnlineMode(), 100);
    }
    async checkForOnlineMode() {
        if (this.isInitialized) {
            console.warn('⚠️ Already initialized');
            return;
        }
        const urlParams = new URLSearchParams(window.location.search);
        const isOnline = urlParams.get('online') === 'true';
        if (!isOnline) {
            console.log('ℹ️ Not online mode - using local/AI game');
            return;
        }
        console.log('🌐 ONLINE MODE DETECTED - Starting initialization...');
        this.isOnlineMode = true;
        let matchDataStr = localStorage.getItem('onlineMatchData');
        let attempts = 0;
        while (!matchDataStr && attempts < 50) {
            await new Promise(resolve => setTimeout(resolve, 100));
            matchDataStr = localStorage.getItem('onlineMatchData');
            attempts++;
        }
        if (!matchDataStr) {
            console.error('❌ No match data found');
            alert('Connection lost. Returning to home.');
            window.location.href = '/';
            return;
        }
        let matchData;
        try {
            matchData = JSON.parse(matchDataStr);
        }
        catch (error) {
            console.error('❌ Invalid match data:', error);
            window.location.href = '/';
            return;
        }
        if (!matchData.color || !matchData.roomId || !matchData.settings) {
            console.error('❌ Incomplete match data');
            window.location.href = '/';
            return;
        }
        this.myColor = matchData.color;
        this.roomId = matchData.roomId;
        if (matchData.player1Id)
            this.player1Id = matchData.player1Id;
        if (matchData.player2Id)
            this.player2Id = matchData.player2Id;
        console.log('========================================');
        console.log('🎮 ONLINE GAME INITIALIZATION');
        console.log('========================================');
        console.log('Room ID:', this.roomId);
        console.log('Your Color:', this.myColor);
        console.log('Player1 ID:', this.player1Id);
        console.log('Player2 ID:', this.player2Id);
        console.log('Variant:', matchData.settings.variant);
        console.log('Timer:', matchData.settings.timerMinutes ? `${matchData.settings.timerMinutes} min` : 'OFF');
        console.log('========================================');
        this.setupBoardForOnline(matchData);
        if (!this.gameStateManager) {
            this.gameStateManager = new GameStateManager(this.boardSize, this.variant);
            console.log('✅ GameStateManager created for online game');
        }
        if (matchData.settings.timerMinutes) {
            this.localTimerEnabled = true;
            this.localTimePerPlayer = matchData.settings.timerMinutes * 60;
            this.redTimeRemaining = this.localTimePerPlayer;
            this.blueTimeRemaining = this.localTimePerPlayer;
            this.timerMinutesSetting = matchData.settings.timerMinutes;
            this.gameStateManager.setTimers(this.localTimePerPlayer, this.localTimePerPlayer);
            console.log(`⏱️ Timer initialized: ${matchData.settings.timerMinutes} minutes per player`);
        }
        else {
            this.timerMinutesSetting = 0;
        }
        if (this.player1Id && this.player2Id && this.backendAPI) {
            this.createBackendMatch();
        }
        await this.setupOnlineConnection(matchData);
    }
    setupBoardForOnline(matchData) {
        const variant = matchData.settings.variant;
        if (variant === 'international') {
            this.boardSize = 10;
            this.variant = Variant.INTERNATIONAL;
            this.score = { red: 20, blue: 20 };
            console.log('🌍 International Checkers: 10×10 board, 20 pieces each');
        }
        else if (variant === 'turkish') {
            this.boardSize = 8;
            this.variant = Variant.TURKISH;
            this.score = { red: 16, blue: 16 };
            console.log('🇹🇷 Turkish Checkers: 8×8 board, 16 pieces each');
        }
        else {
            this.boardSize = 8;
            this.variant = Variant.AMERICAN;
            this.score = { red: 12, blue: 12 };
            console.log('🇺🇸 American Checkers: 8×8 board, 12 pieces each');
        }
        this.gameLogic.updateBoardSize(this.boardSize);
        this.gameLogic.updateVariant(this.variant);
        this.boardManager.updateBoardSize(this.boardSize);
        this.boardManager.updateVariant(this.variant);
        this.boardManager.createBoard();
        console.log('🏗️ Board created with correct variant settings');
    }
    async setupOnlineConnection(matchData) {
        try {
            this.matchmakingAPI = new MatchmakingAPI();
            await this.matchmakingAPI.connect();
            console.log('✅ Connected to server');
            this.uiManager.updateMessage('🌐 Connected to server');
            this.setupOnlineEventHandlers();
            this.isInitialized = true;
            console.log('✅ Online game ready');
        }
        catch (error) {
            console.error('❌ Failed to connect:', error);
            alert('Failed to connect to game server');
            window.location.href = '/';
        }
    }
    setupOnlineEventHandlers() {
        if (!this.matchmakingAPI)
            return;
        console.log('🎧 Setting up online event handlers');
        this.matchmakingAPI.onMatchFound((data) => {
            console.log('🎮 Match found!', data);
            this.myColor = data.color;
            if (!this.piecesSynced && data.gameState && data.gameState.pieces) {
                console.log('🔄 Syncing pieces from match_found');
                this.syncPiecesFromServer(data.gameState.pieces);
                this.piecesSynced = true;
                if (this.matchmakingAPI) {
                    this.networkSync = new GameNetworkSync(this.matchmakingAPI, this.gameStateManager, this.boardManager, this.roomId, this.myColor);
                    this.networkSync.onMoveCompletedCallback(() => {
                        this.updateUI();
                    });
                    this.networkSync.onStateUpdatedCallback(() => {
                        this.updateUI();
                    });
                }
                setTimeout(() => {
                    this.setupOnlineCamera();
                }, 300);
                this.uiManager.updateMessage(`🌐 Match Ready - You are ${this.myColor === 'red' ? '🔴 Red' : '🔵 Blue'}`);
                this.addResignButton();
                this.addOpponentInfoDisplay();
                this.updateUI();
            }
            if (data.gameState && data.gameState.timers) {
                this.redTimeRemaining = data.gameState.timers.red;
                this.blueTimeRemaining = data.gameState.timers.blue;
                this.updateUI();
            }
        });
        this.matchmakingAPI.onGameStart((data) => {
            console.log('🚀 Game started', data);
            if (data.color)
                this.myColor = data.color;
            this.gameStartTime = Date.now();
            console.log('⏱️ Started tracking game duration');
            if (data.gameState) {
                if (!this.piecesSynced && data.gameState.pieces && data.gameState.pieces.length > 0) {
                    console.log('🔄 Syncing pieces from game_start');
                    this.syncPiecesFromServer(data.gameState.pieces);
                    this.piecesSynced = true;
                    if (!this.networkSync && this.matchmakingAPI) {
                        this.networkSync = new GameNetworkSync(this.matchmakingAPI, this.gameStateManager, this.boardManager, this.roomId, this.myColor);
                        this.networkSync.onMoveCompletedCallback(() => {
                            this.updateUI();
                        });
                        this.networkSync.onStateUpdatedCallback(() => {
                            this.updateUI();
                        });
                    }
                    this.addResignButton();
                    this.addOpponentInfoDisplay();
                }
                this.gameStateManager.updateFromServer(data.gameState);
                if (data.gameState.timers) {
                    this.redTimeRemaining = data.gameState.timers.red;
                    this.blueTimeRemaining = data.gameState.timers.blue;
                    this.localTimerEnabled = true;
                }
                if (!this.cameraSetup && this.myColor) {
                    setTimeout(() => this.setupOnlineCamera(), 300);
                }
            }
            this.uiManager.updateMessage(`🎮 Game Started - You are ${this.myColor}`);
            this.updateUI();
        });
        this.matchmakingAPI.onMove((data) => {
            console.log('♟️ Move received:', {
                movedBy: data.by,
                from: data.move.from,
                to: data.move.to
            });
            if (this.networkSync) {
                const serverGameState = {
                    ...data.gameState,
                    moveCount: data.gameState.moveCount || this.gameStateManager.getMoveCount() + 1
                };
                this.networkSync.handleMoveMade(data.move, data.by, serverGameState, { fullResyncOnConflict: true, autoReconcile: true });
            }
            if (data.gameState && data.gameState.timers) {
                this.redTimeRemaining = data.gameState.timers.red;
                this.blueTimeRemaining = data.gameState.timers.blue;
            }
            this.updateUI();
        });
        this.matchmakingAPI.onMoveRejected((data) => {
            console.error('❌ Move rejected:', data.reason);
            this.uiManager.updateMessage(`❌ ${data.reason}`);
            if (this.networkSync) {
                this.networkSync.handleMoveRejected(data.reason);
            }
            this.updateUI();
        });
        this.matchmakingAPI.onOpponentReconnected((data) => {
            console.log('✅ Opponent reconnected');
            this.uiManager.updateMessage('✅ Opponent reconnected');
            const opponentInfo = document.getElementById('opponent-info');
            if (opponentInfo) {
                opponentInfo.innerHTML = `
          <h3 style="margin: 0 0 8px 0;">🌐 Opponent</h3>
          <p style="margin: 0; color: #4ade80;">✅ Connected</p>
        `;
            }
        });
        this.matchmakingAPI.onOpponentDisconnected((data) => {
            console.log('⚠️ Opponent disconnected');
            this.uiManager.updateMessage(`⚠️ Opponent disconnected (${data.waitTime}s)`);
            const opponentInfo = document.getElementById('opponent-info');
            if (opponentInfo) {
                opponentInfo.innerHTML = `
          <h3 style="margin: 0 0 8px 0;">🌐 Opponent</h3>
          <p style="margin: 0; color: #f87171;">⚠️ Disconnected</p>
        `;
            }
        });
        this.matchmakingAPI.onGameEnd((data) => {
            console.log('🏁 Game ended:', data);
            this.handleGameEnd(data);
        });
        this.matchmakingAPI.onTimerUpdate((data) => {
            console.log('⏱️ Timer update:', data);
            this.redTimeRemaining = data.timers.red;
            this.blueTimeRemaining = data.timers.blue;
            this.currentPlayer = data.currentPlayer;
            this.uiManager.updateTimers(data.timers.red, data.timers.blue, data.currentPlayer);
        });
        this.matchmakingAPI.onError((error) => {
            console.error('⚠️ Online error:', error);
            this.uiManager.updateMessage(`⚠️ ${error.message}`);
        });
    }
    syncPiecesFromServer(serverPieces) {
        console.log(`🔄 Syncing ${serverPieces.length} pieces from server`);
        console.log('📦 Server pieces:', serverPieces);
        this.boardManager.clearPieces();
        serverPieces.forEach((pieceData, index) => {
            console.log(`🎯 [${index + 1}/${serverPieces.length}] Creating ${pieceData.color} at (${pieceData.gridPos.x}, ${pieceData.gridPos.z}), King: ${pieceData.isKing}`);
            this.boardManager.createPiece(pieceData.gridPos.x, pieceData.gridPos.z, pieceData.color, pieceData.isKing);
        });
        const createdPieces = this.boardManager.getPieces();
        console.log(`✅ ${createdPieces.length} pieces created successfully`);
        if (createdPieces.length !== serverPieces.length) {
            console.error(`❌ MISMATCH: Expected ${serverPieces.length}, got ${createdPieces.length}`);
        }
    }
    setupOnlineCamera() {
        if (this.cameraSetup || !this.myColor) {
            console.warn('⚠️ Camera already setup or color unknown');
            return;
        }
        const cameras = this.scene.cameras;
        if (!cameras || cameras.length === 0) {
            console.error('❌ No cameras found');
            return;
        }
        const camera = cameras[0];
        const center = (this.boardSize - 1) / 2;
        const radius = this.boardSize === 10 ? 18 : 16;
        console.log(`🎥 Setting up camera for ${this.myColor}`);
        camera.detachControl();
        camera.inputs.clear();
        camera.target = new Vector3(center, 0, center);
        camera.radius = radius;
        camera.beta = Math.PI / 3;
        if (this.myColor === 'red') {
            camera.alpha = -Math.PI / 2;
            console.log('🔴 RED: Your pieces at BOTTOM (facing NORTH)');
        }
        else {
            camera.alpha = Math.PI / 2;
            console.log('🔵 BLUE: Your pieces at BOTTOM (facing SOUTH)');
        }
        camera.lowerRadiusLimit = camera.radius;
        camera.upperRadiusLimit = camera.radius;
        camera.lowerAlphaLimit = camera.alpha;
        camera.upperAlphaLimit = camera.alpha;
        camera.lowerBetaLimit = camera.beta;
        camera.upperBetaLimit = camera.beta;
        const canvas = this.scene.getEngine().getRenderingCanvas();
        if (canvas) {
            camera.attachControl(canvas, false);
            console.log('✅ Camera locked and picking enabled');
        }
        else {
            console.error('❌ Canvas not found');
        }
        this.cameraSetup = true;
    }
    handlePick(pickedMesh) {
        if (!this.isOnlineMode) {
            super.handlePick(pickedMesh);
            return;
        }
        if (!this.gameStateManager) {
            console.error('❌ GameStateManager not initialized');
            super.handlePick(pickedMesh);
            return;
        }
        if (!this.gameStateManager.canMakeMove()) {
            console.log('⏳ Cannot make move - processing');
            this.uiManager.updateMessage('⏳ Processing...');
            return;
        }
        const currentPlayer = this.gameStateManager.getCurrentPlayer();
        if (currentPlayer !== this.myColor) {
            console.log(`⚠️ Not your turn - ${currentPlayer}'s turn`);
            this.uiManager.updateMessage(`⚠️ Wait for ${currentPlayer}'s turn!`);
            return;
        }
        const pieces = this.boardManager.getPieces();
        const squares = this.boardManager.getSquares();
        const isPiece = pieces.some(p => p === pickedMesh);
        const isSquare = squares.some(s => s === pickedMesh);
        if (!isPiece && !isSquare) {
            console.log('🧹 Clicked on empty space - clearing selection');
            this.clearSelectionAndMoves();
            this.updateUI();
            return;
        }
        if (isPiece) {
            const piece = pickedMesh;
            console.log(`🖱️ Clicked piece: ${piece.color} at (${piece.gridPos.x}, ${piece.gridPos.z}), King: ${piece.isKing}`);
            if (!this.gameStateManager.canSelectPiece(piece)) {
                console.log('❌ Cannot select this piece');
                this.clearSelectionAndMoves();
                this.updateUI();
                return;
            }
            if (this.gameStateManager.getSelectedPiece() === piece) {
                console.log('🔄 Deselecting piece');
                this.clearSelectionAndMoves();
                this.updateUI();
                return;
            }
            const prevSelected = this.gameStateManager.getSelectedPiece();
            if (prevSelected && prevSelected.material !== prevSelected.originalMaterial) {
                prevSelected.material = prevSelected.originalMaterial;
            }
            this.clearValidMoveSquares();
            this.gameStateManager.selectPiece(piece);
            console.log(`✅ Selected: ${piece.color} at (${piece.gridPos.x}, ${piece.gridPos.z})`);
            const validMoves = this.gameLogic.getValidMoveTargets(piece, pieces, this.myColor, this.gameStateManager.getMustCaptureAgain());
            console.log(`📍 Valid moves for ${piece.isKing ? 'KING' : 'regular'} piece: ${validMoves.length}`);
            validMoves.forEach(move => {
                console.log(`   → (${move.x}, ${move.z})`);
            });
            this.gameStateManager.setValidMoves(validMoves);
            const highlightMaterial = this.scene.materials.find(m => m.name === 'highlight');
            if (highlightMaterial) {
                piece.material = highlightMaterial;
            }
            this.showValidMoveSquares(validMoves);
            this.updateUI();
            return;
        }
        if (isSquare) {
            const square = pickedMesh;
            const selectedPiece = this.gameStateManager.getSelectedPiece();
            if (!selectedPiece || !square.isPlayable) {
                console.log('❌ No piece selected or square not playable');
                this.clearSelectionAndMoves();
                this.updateUI();
                return;
            }
            console.log(`🎯 Attempting move to (${square.gridPos.x}, ${square.gridPos.z})`);
            if (!this.gameStateManager.isValidMove(square.gridPos)) {
                console.log('❌ Invalid move - not in valid moves list');
                return;
            }
            if (!this.networkSync) {
                console.error('❌ Network sync not initialized');
                return;
            }
            console.log(`📤 Sending move: (${selectedPiece.gridPos.x}, ${selectedPiece.gridPos.z}) → (${square.gridPos.x}, ${square.gridPos.z})`);
            const sent = this.networkSync.sendMove(selectedPiece.gridPos, square.gridPos);
            if (sent) {
                console.log('✅ Move sent successfully');
                this.clearSelectionAndMoves();
                this.updateUI();
            }
            else {
                console.error('❌ Failed to send move');
            }
        }
    }
    clearSelectionAndMoves() {
        const selectedPiece = this.gameStateManager.getSelectedPiece();
        if (selectedPiece && selectedPiece.material !== selectedPiece.originalMaterial) {
            selectedPiece.material = selectedPiece.originalMaterial;
        }
        this.gameStateManager.clearSelection();
        this.gameStateManager.clearValidMoves();
        this.clearValidMoveSquares();
    }
    showValidMoveSquares(moves) {
        const squares = this.boardManager.getSquares();
        const validMoveMaterial = this.scene.materials.find(m => m.name === 'validMove');
        if (!validMoveMaterial)
            return;
        moves.forEach(move => {
            const square = squares.find(s => s.gridPos.x === move.x && s.gridPos.z === move.z);
            if (square) {
                square.material = validMoveMaterial;
            }
        });
    }
    clearValidMoveSquares() {
        const squares = this.boardManager.getSquares();
        squares.forEach(square => {
            if (square.originalMaterial) {
                square.material = square.originalMaterial;
            }
        });
    }
    async createBackendMatch() {
        if (!this.backendAPI || !this.player1Id || !this.player2Id) {
            console.warn('⚠️ Cannot create backend match - missing data');
            return;
        }
        try {
            console.log('📤 Creating match in backend...');
            const gameTimer = this.timerMinutesSetting;
            let variantStr = 'american';
            if (this.variant === Variant.INTERNATIONAL) {
                variantStr = 'international';
            }
            else if (this.variant === Variant.TURKISH) {
                variantStr = 'turkish';
            }
            const response = await this.backendAPI.createMatch(this.player1Id, this.player2Id, variantStr, gameTimer);
            if (response.success && response.data) {
                this.backendMatchId = response.data.id;
                console.log(`✅ Backend match created with ID: ${this.backendMatchId}`);
            }
            else {
                console.error('❌ Failed to create backend match:', response.error);
            }
        }
        catch (error) {
            console.error('❌ Error creating backend match:', error);
        }
    }
    async updateBackendWinner(winner) {
        if (!this.backendAPI || !this.backendMatchId) {
            console.warn('⚠️ Cannot update backend match - no match ID');
            return;
        }
        try {
            const winnerId = winner === 'red' ? this.player1Id : this.player2Id;
            if (!winnerId) {
                console.error('❌ Winner ID not found');
                return;
            }
            console.log(`📤 Updating backend match ${this.backendMatchId} with winner: ${winnerId}`);
            const response = await this.backendAPI.updateMatchWinner(this.backendMatchId, winnerId);
            if (response.success) {
                console.log(`✅ Backend match updated successfully`);
            }
            else {
                console.error('❌ Failed to update backend match:', response.error);
            }
        }
        catch (error) {
            console.error('❌ Error updating backend match:', error);
        }
    }
    async handleGameEnd(data) {
        this.gameOver = true;
        this.stopTimer();
        const didIWin = data.winner === this.myColor;
        const isDraw = data.reason === 'draw' || data.winner === null;
        const resultEmoji = isDraw ? '🤝' : (didIWin ? '🎉' : '😔');
        const resultText = isDraw ? 'DRAW!' : (didIWin ? 'YOU WON!' : 'YOU LOST');
        if (!isDraw && data.winner) {
            await this.updateBackendWinner(data.winner);
        }
        let message = `${resultEmoji} ${resultText}\n\n`;
        message += `Winner: ${data.winner === 'red' ? '🔴 Red' : data.winner === 'blue' ? '🔵 Blue' : 'Draw'}\n`;
        message += `Reason: ${data.reason}\n`;
        message += `Final Score: Red ${data.finalScore.red} - Blue ${data.finalScore.blue}`;
        setTimeout(() => {
            alert(message);
            if (confirm('Return to home?')) {
                localStorage.removeItem('onlineMatchData');
                localStorage.removeItem('currentRoomId');
                window.location.href = '/';
            }
        }, 1000);
    }
    addResignButton() {
        const existingBtn = document.getElementById('resign-btn');
        if (existingBtn)
            return;
        const resignBtn = document.createElement('button');
        resignBtn.textContent = '🏳️ Resign';
        resignBtn.id = 'resign-btn';
        resignBtn.onclick = () => this.handleResign();
        resignBtn.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      padding: 12px 24px;
      background: linear-gradient(135deg, #f5576c 0%, #f093fb 100%);
      color: white;
      border: none;
      border-radius: 10px;
      cursor: pointer;
      font-weight: 700;
      font-size: 16px;
      box-shadow: 0 4px 15px rgba(245, 87, 108, 0.4);
      transition: all 0.3s ease;
      z-index: 1000;
    `;
        document.body.appendChild(resignBtn);
    }
    addOpponentInfoDisplay() {
        const existingInfo = document.getElementById('opponent-info');
        if (existingInfo)
            return;
        const opponentInfo = document.createElement('div');
        opponentInfo.id = 'opponent-info';
        opponentInfo.innerHTML = `
      <h3 style="margin: 0 0 8px 0;">🌐 Opponent</h3>
      <p style="margin: 0; color: #4ade80;">✅ Connected</p>
    `;
        opponentInfo.style.cssText = `
      position: fixed;
      top: 120px;
      right: 20px;
      background: rgba(0,0,0,0.7);
      backdrop-filter: blur(10px);
      padding: 15px 20px;
      border-radius: 12px;
      color: white;
      border: 2px solid rgba(255,255,255,0.1);
      box-shadow: 0 4px 20px rgba(0,0,0,0.5);
      z-index: 1000;
    `;
        document.body.appendChild(opponentInfo);
    }
    handleResign() {
        if (!this.matchmakingAPI || !this.roomId)
            return;
        if (confirm('Are you sure you want to resign?')) {
            console.log('🏳️ Resigning');
            this.matchmakingAPI.resign();
            setTimeout(() => {
                localStorage.removeItem('onlineMatchData');
                localStorage.removeItem('currentRoomId');
                window.location.href = '/';
            }, 500);
        }
    }
    resetGame() {
        if (this.isOnlineMode && this.myColor && this.roomId) {
            alert('Cannot reset online game. Please finish or resign.');
            return;
        }
        super.resetGame();
    }
    updateUI() {
        if (!this.isOnlineMode || !this.gameStateManager) {
            super.updateUI();
            return;
        }
        this.uiManager.updateScore(this.gameStateManager.getScore());
        if (this.localTimerEnabled || this.gameStateManager.hasTimers()) {
            this.uiManager.updateTimers(this.redTimeRemaining, this.blueTimeRemaining, this.currentPlayer);
        }
        const mustCapture = this.gameStateManager.getMustCaptureAgain();
        if (mustCapture) {
            this.uiManager.showContinueCapture(this.currentPlayer);
        }
        else {
            const isMyTurn = this.currentPlayer === this.myColor;
            const message = isMyTurn ?
                `${this.currentPlayer === 'red' ? '🔴' : '🔵'} Your Turn!` :
                `${this.currentPlayer === 'red' ? '🔴' : '🔵'} Opponent's Turn`;
            this.uiManager.updateMessage(message);
        }
    }
}
export { OnlineCheckersGame as default };
//# sourceMappingURL=OnlineGame.js.map