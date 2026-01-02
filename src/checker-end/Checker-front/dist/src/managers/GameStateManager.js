import { Variant } from '../types.js';
export class GameStateManager {
    boardSize;
    variant;
    currentPlayer = 'red';
    score = { red: 0, blue: 0 };
    mustCaptureAgain = false;
    moveCount = 0;
    selectedPiece = null;
    validMoveSquares = [];
    timers = null;
    gameOver = false;
    pendingMoveApproval = false;
    moveApplicationInProgress = false;
    constructor(boardSize, variant) {
        this.boardSize = boardSize;
        this.variant = variant;
        const config = this.getInitialScore();
        this.score = config;
    }
    getInitialScore() {
        switch (this.variant) {
            case Variant.INTERNATIONAL:
                return { red: 20, blue: 20 };
            case Variant.TURKISH:
                return { red: 16, blue: 16 };
            default:
                return { red: 12, blue: 12 };
        }
    }
    reset() {
        this.currentPlayer = 'red';
        this.score = this.getInitialScore();
        this.mustCaptureAgain = false;
        this.moveCount = 0;
        this.selectedPiece = null;
        this.validMoveSquares = [];
        this.gameOver = false;
        this.pendingMoveApproval = false;
        this.moveApplicationInProgress = false;
        if (this.timers) {
            const minutes = Math.floor(this.timers.red / 60);
            this.timers = { red: minutes * 60, blue: minutes * 60 };
        }
        console.log('🔄 Game state reset');
    }
    updateFromServer(snapshot) {
        this.currentPlayer = snapshot.currentPlayer;
        this.score = snapshot.score;
        this.mustCaptureAgain = snapshot.mustCaptureAgain;
        this.moveCount = snapshot.moveCount;
        if (snapshot.timers) {
            this.timers = snapshot.timers;
        }
        console.log('📥 State updated from server:', {
            player: this.currentPlayer,
            score: this.score,
            moveCount: this.moveCount
        });
    }
    getSnapshot() {
        return {
            pieces: [],
            currentPlayer: this.currentPlayer,
            score: this.score,
            mustCaptureAgain: this.mustCaptureAgain,
            moveCount: this.moveCount,
            timers: this.timers || undefined
        };
    }
    selectPiece(piece) {
        if (this.selectedPiece === piece) {
            this.clearSelection();
            return;
        }
        if (piece.color !== this.currentPlayer) {
            console.warn('⚠️ Cannot select opponent piece');
            return;
        }
        if (this.mustCaptureAgain && this.selectedPiece && piece !== this.selectedPiece) {
            console.warn('⚠️ Must continue capture with same piece');
            return;
        }
        this.selectedPiece = piece;
        console.log(`Selected: ${piece.color} piece at (${piece.gridPos.x}, ${piece.gridPos.z})`);
    }
    clearSelection() {
        this.selectedPiece = null;
        this.validMoveSquares = [];
        console.log('🗑️ Selection cleared');
    }
    setValidMoves(moves) {
        this.validMoveSquares = moves;
        console.log(`Valid moves: ${moves.length}`);
    }
    clearValidMoves() {
        this.validMoveSquares = [];
    }
    getSelectedPiece() {
        return this.selectedPiece;
    }
    getValidMoves() {
        return this.validMoveSquares;
    }
    setPendingMoveApproval(pending) {
        this.pendingMoveApproval = pending;
        console.log(`${pending ? '⏳' : '✅'} Move approval: ${pending}`);
    }
    isPendingMoveApproval() {
        return this.pendingMoveApproval;
    }
    setMoveApplicationInProgress(inProgress) {
        this.moveApplicationInProgress = inProgress;
        console.log(`${inProgress ? '⏳' : '✅'} Move application: ${inProgress}`);
    }
    isMoveApplicationInProgress() {
        return this.moveApplicationInProgress;
    }
    canMakeMove() {
        return !this.pendingMoveApproval && !this.moveApplicationInProgress && !this.gameOver;
    }
    getCurrentPlayer() {
        return this.currentPlayer;
    }
    setCurrentPlayer(player) {
        this.currentPlayer = player;
    }
    getScore() {
        return { ...this.score };
    }
    updateScore(score) {
        this.score = { ...score };
        console.log(`📊 Score updated: Red ${score.red} - Blue ${score.blue}`);
    }
    getMustCaptureAgain() {
        return this.mustCaptureAgain;
    }
    setMustCaptureAgain(value) {
        this.mustCaptureAgain = value;
    }
    getMoveCount() {
        return this.moveCount;
    }
    setTimers(red, blue) {
        this.timers = { red, blue };
        console.log(`⏱️ Timers set: Red ${red}s, Blue ${blue}s`);
    }
    getTimers() {
        return this.timers ? { ...this.timers } : null;
    }
    updateTimer(color, remaining) {
        if (this.timers) {
            this.timers[color] = Math.max(0, remaining);
        }
    }
    hasTimers() {
        return this.timers !== null;
    }
    checkWinner() {
        if (this.score.red === 0)
            return 'blue';
        if (this.score.blue === 0)
            return 'red';
        return null;
    }
    getBoardSize() {
        return this.boardSize;
    }
    getVariant() {
        return this.variant;
    }
    isValidMove(target) {
        return this.validMoveSquares.some(move => move.x === target.x && move.z === target.z);
    }
    canSelectPiece(piece) {
        if (piece.color !== this.currentPlayer)
            return false;
        if (this.mustCaptureAgain && this.selectedPiece && piece !== this.selectedPiece) {
            return false;
        }
        return true;
    }
}
//# sourceMappingURL=GameStateManager.js.map