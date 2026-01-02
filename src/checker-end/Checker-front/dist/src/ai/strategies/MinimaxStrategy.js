import { AIStrategy } from "../AIStrategy.js";
import { GameLogic } from "../../logic/GameLogic.js";
import { Variant } from "../../types.js";
import { AIEvaluator } from "../AIEvaluator.js";
import { PositionUtils } from "../../utils/PositionUtils.js";
const WIN_SCORE = 10000;
const LOSS_SCORE = -10000;
const MAX_EVAL_SCORE = 5000;
export class MinimaxStrategy extends AIStrategy {
    gameLogic;
    evaluator;
    transpositionTable = new Map();
    MAX_TABLE_SIZE = 100000;
    nodeCount = 0;
    lastNodeCount = 0;
    lastMaxDepth = 0;
    lastSearchTime = 0;
    constructor(color, variant, boardSize) {
        super(color, 3500);
        this.gameLogic = new GameLogic(boardSize, variant);
        this.evaluator = new AIEvaluator(this.gameLogic, color);
        this.validateEvaluator(boardSize);
    }
    validateEvaluator(boardSize) {
        console.log('🔍 Validating AI Evaluator...');
        try {
            const emptyScore = this.evaluator.evaluateBoard([], boardSize);
            if (!isFinite(emptyScore)) {
                console.error('❌ Evaluator failed on empty board');
            }
        }
        catch (error) {
            console.error('❌ Evaluator crashed on empty board:', error);
        }
        console.log('Evaluator validation complete');
    }
    getBestMove(pieces, boardSize) {
        this.transpositionTable.clear();
        this.startTimer();
        this.nodeCount = 0;
        const searchStartTime = Date.now();
        const pieceCount = pieces.length;
        const maxDepth = this.calculateMaxDepth(pieceCount, boardSize);
        this.lastMaxDepth = maxDepth;
        console.log(`🤖 AI starting search: ${pieceCount} pieces, max depth ${maxDepth}`);
        let bestMove = null;
        let bestScore = LOSS_SCORE;
        for (let depth = 2; depth <= maxDepth; depth++) {
            if (this.isTimeUp()) {
                console.log(`⏱️ Time up at depth ${depth}`);
                break;
            }
            const result = this.searchAtDepth(pieces, boardSize, depth);
            if (result && !this.isTimeUp()) {
                bestMove = result;
                bestScore = result.score;
                console.log(`🔍 Depth ${depth}: Score ${bestScore.toFixed(1)}, nodes ${this.nodeCount}`);
                if (!isFinite(bestScore)) {
                    console.error('❌ Non-finite score detected:', bestScore);
                    break;
                }
                if (bestScore >= WIN_SCORE - 1000 && depth >= 4) {
                    console.log('Clear winning move found at depth', depth);
                    break;
                }
                if (pieceCount < 8 && Math.abs(bestScore) > 2000 && depth >= 6) {
                    console.log('Strong endgame move found');
                    break;
                }
            }
        }
        this.lastNodeCount = this.nodeCount;
        this.lastSearchTime = Date.now() - searchStartTime;
        if (bestMove) {
            if (!isFinite(bestMove.score)) {
                console.error('❌ Best move has non-finite score:', bestMove.score);
                bestMove.score = 0;
            }
            if (this.nodeCount < maxDepth * 10) {
                console.warn(`⚠️ Low node count (${this.nodeCount}) for depth ${maxDepth}`);
                console.warn('Possible premature cutoff or bug in move generation!');
            }
        }
        console.log(`AI searched ${this.nodeCount} nodes, best score: ${bestScore.toFixed(1)}`);
        return bestMove;
    }
    calculateMaxDepth(pieceCount, boardSize) {
        if (boardSize === 10) {
            if (pieceCount > 30)
                return 4;
            if (pieceCount > 20)
                return 6;
            if (pieceCount > 12)
                return 8;
            if (pieceCount > 6)
                return 10;
            return 12;
        }
        else {
            if (pieceCount > 20)
                return 5;
            if (pieceCount > 12)
                return 7;
            if (pieceCount > 6)
                return 9;
            if (pieceCount > 3)
                return 11;
            return 13;
        }
    }
    searchAtDepth(pieces, boardSize, depth) {
        const myPieces = pieces.filter(p => p.color === this.color);
        const orderedMoves = this.orderMoves(myPieces, pieces, boardSize);
        let bestMove = null;
        let bestScore = -Infinity;
        let alpha = -Infinity;
        const beta = Infinity;
        console.log(`🔍 Root search at depth ${depth} with ${orderedMoves.length} piece groups`);
        for (const moveSet of orderedMoves) {
            if (this.isTimeUp())
                break;
            for (const target of moveSet.targets) {
                if (this.isTimeUp())
                    break;
                try {
                    const simPieces = this.simulateMove(pieces, moveSet.piece, target, boardSize);
                    if (!simPieces)
                        continue;
                    const score = -this.minimax(simPieces, depth - 1, false, -beta, -alpha, boardSize);
                    if (!isFinite(score)) {
                        console.error('⚠️ Non-finite score:', score);
                        continue;
                    }
                    if (score > bestScore) {
                        bestScore = score;
                        bestMove = { piece: moveSet.piece, target, score };
                        alpha = Math.max(alpha, score);
                        console.log(`✨ New best move: (${target.x},${target.z}) score ${score.toFixed(1)}`);
                    }
                    if (alpha >= beta)
                        break;
                }
                catch (error) {
                    console.warn("Move error:", error);
                    continue;
                }
            }
            if (alpha >= beta)
                break;
        }
        return bestMove;
    }
    minimax(pieces, depth, isMaximizing, alpha, beta, boardSize) {
        this.nodeCount++;
        if (this.nodeCount % 50 === 0 && this.isTimeUp()) {
            const score = this.evaluator.evaluateBoard(pieces, boardSize);
            return isFinite(score) ? score : 0;
        }
        const redCount = pieces.filter(p => p.color === "red").length;
        const blueCount = pieces.filter(p => p.color === "blue").length;
        if (redCount === 0) {
            return this.color === "blue" ? WIN_SCORE : LOSS_SCORE;
        }
        if (blueCount === 0) {
            return this.color === "red" ? WIN_SCORE : LOSS_SCORE;
        }
        if (depth === 0) {
            const score = this.quiescence(pieces, boardSize, alpha, beta, 4);
            if (!isFinite(score)) {
                console.error("⚠️ Non-finite score from quiescence:", score);
                return 0;
            }
            return score;
        }
        const stateHash = this.hashState(pieces);
        const cached = this.transpositionTable.get(stateHash);
        if (cached && cached.depth >= depth) {
            if (cached.flag === 'exact')
                return cached.score;
            if (cached.flag === 'lowerbound')
                alpha = Math.max(alpha, cached.score);
            if (cached.flag === 'upperbound')
                beta = Math.min(beta, cached.score);
            if (alpha >= beta)
                return cached.score;
        }
        const currentColor = isMaximizing ? this.color : (this.color === "red" ? "blue" : "red");
        const currentPieces = pieces.filter(p => p.color === currentColor);
        if (currentPieces.length === 0) {
            return isMaximizing ? LOSS_SCORE : WIN_SCORE;
        }
        const branchLimit = this.calculateBranchLimit(depth, boardSize);
        if (isMaximizing) {
            let maxEval = LOSS_SCORE;
            let moveCount = 0;
            let flag = 'upperbound';
            for (const currentPiece of currentPieces) {
                if (this.isTimeUp())
                    break;
                const targets = this.gameLogic.getValidMoveTargets(currentPiece, pieces, currentColor, false);
                for (const target of targets) {
                    if (this.isTimeUp())
                        break;
                    moveCount++;
                    if (moveCount > branchLimit)
                        break;
                    const simPieces = this.simulateMove(pieces, currentPiece, target, boardSize);
                    if (!simPieces)
                        continue;
                    const evalScore = this.minimax(simPieces, depth - 1, false, alpha, beta, boardSize);
                    if (!isFinite(evalScore)) {
                        console.error("⚠️ Non-finite eval from minimax:", evalScore);
                        continue;
                    }
                    if (evalScore > maxEval) {
                        maxEval = evalScore;
                        flag = 'exact';
                    }
                    alpha = Math.max(alpha, evalScore);
                    if (beta <= alpha) {
                        flag = 'lowerbound';
                        break;
                    }
                }
                if (beta <= alpha || this.isTimeUp())
                    break;
            }
            if (maxEval === LOSS_SCORE && moveCount > 0) {
                maxEval = this.evaluator.evaluateBoard(pieces, boardSize);
            }
            this.storeTransposition(stateHash, maxEval, depth, flag);
            return maxEval;
        }
        else {
            let minEval = WIN_SCORE;
            let moveCount = 0;
            let flag = 'lowerbound';
            for (const currentPiece of currentPieces) {
                if (this.isTimeUp())
                    break;
                const targets = this.gameLogic.getValidMoveTargets(currentPiece, pieces, currentColor, false);
                for (const target of targets) {
                    if (this.isTimeUp())
                        break;
                    moveCount++;
                    if (moveCount > branchLimit)
                        break;
                    const simPieces = this.simulateMove(pieces, currentPiece, target, boardSize);
                    if (!simPieces)
                        continue;
                    const evalScore = this.minimax(simPieces, depth - 1, true, alpha, beta, boardSize);
                    if (!isFinite(evalScore)) {
                        console.error("⚠️ Non-finite eval from minimax:", evalScore);
                        continue;
                    }
                    if (evalScore < minEval) {
                        minEval = evalScore;
                        flag = 'exact';
                    }
                    beta = Math.min(beta, evalScore);
                    if (beta <= alpha) {
                        flag = 'upperbound';
                        break;
                    }
                }
                if (beta <= alpha || this.isTimeUp())
                    break;
            }
            if (minEval === WIN_SCORE && moveCount > 0) {
                minEval = this.evaluator.evaluateBoard(pieces, boardSize);
            }
            this.storeTransposition(stateHash, minEval, depth, flag);
            return minEval;
        }
    }
    quiescence(pieces, boardSize, alpha, beta, depth) {
        const standPat = this.evaluator.evaluateBoard(pieces, boardSize);
        if (!isFinite(standPat)) {
            console.error('⚠️ Non-finite standPat score:', standPat);
            return 0;
        }
        if (depth === 0)
            return standPat;
        if (standPat >= beta)
            return beta;
        if (alpha < standPat)
            alpha = standPat;
        const myPieces = pieces.filter(p => p.color === this.color);
        for (const piece of myPieces) {
            const sequences = this.gameLogic.computeCaptureSequences(piece, pieces);
            if (sequences.length === 0)
                continue;
            for (const seq of sequences) {
                if (seq.length === 0 || !seq[0])
                    continue;
                const target = seq[0].landing;
                const simPieces = this.simulateMove(pieces, piece, target, boardSize);
                if (!simPieces)
                    continue;
                const score = -this.quiescence(simPieces, boardSize, -beta, -alpha, depth - 1);
                if (!isFinite(score))
                    continue;
                if (score >= beta)
                    return beta;
                if (score > alpha)
                    alpha = score;
            }
        }
        return alpha;
    }
    orderMoves(myPieces, pieces, boardSize) {
        const orderedMoves = [];
        const maxCaptureLength = this.gameLogic.getLongestCaptureLength(this.color, pieces);
        for (const piece of myPieces) {
            const targets = this.gameLogic.getValidMoveTargets(piece, pieces, this.color, false);
            if (targets.length === 0)
                continue;
            let priority = 0;
            const captureSequences = this.gameLogic.computeCaptureSequences(piece, pieces);
            const hasMaxCapture = captureSequences.some(seq => seq.length === maxCaptureLength);
            if (hasMaxCapture && maxCaptureLength > 0) {
                priority += 2000;
                priority += maxCaptureLength * 300;
            }
            else if (captureSequences.length > 0) {
                priority += 1000;
            }
            if (piece.isKing)
                priority += 50;
            priority += targets.length * 5;
            const centerDist = PositionUtils.getCenterDistance(piece.gridPos, boardSize);
            priority += Math.max(0, 10 - centerDist);
            const threatens = pieces.filter(p => p.color !== this.color).some(enemy => {
                return targets.some(target => {
                    const dx = Math.abs(target.x - enemy.gridPos.x);
                    const dz = Math.abs(target.z - enemy.gridPos.z);
                    return dx === 1 && dz === 1;
                });
            });
            if (threatens)
                priority += 30;
            const canPromote = targets.some(t => PositionUtils.isPromotion(piece, t, boardSize));
            if (canPromote)
                priority += 200;
            orderedMoves.push({ piece, targets, priority });
        }
        orderedMoves.sort((a, b) => b.priority - a.priority);
        return orderedMoves;
    }
    calculateBranchLimit(depth, boardSize) {
        if (depth > 6)
            return 12;
        if (depth > 4)
            return 20;
        if (depth > 2)
            return 35;
        return boardSize === 10 ? 50 : 60;
    }
    hashState(pieces) {
        const sorted = [...pieces].sort((a, b) => {
            if (a.gridPos.x !== b.gridPos.x)
                return a.gridPos.x - b.gridPos.x;
            return a.gridPos.z - b.gridPos.z;
        });
        return sorted.map(p => `${p.color[0]}${p.isKing ? 'K' : 'M'}${p.gridPos.x}${p.gridPos.z}`).join('|');
    }
    storeTransposition(hash, score, depth, flag) {
        if (!isFinite(score)) {
            console.error('⚠️ Attempted to store non-finite score:', score);
            return;
        }
        if (this.transpositionTable.size >= this.MAX_TABLE_SIZE) {
            const entries = Array.from(this.transpositionTable.entries());
            entries.slice(0, this.MAX_TABLE_SIZE / 2).forEach(([key]) => {
                this.transpositionTable.delete(key);
            });
        }
        this.transpositionTable.set(hash, { score, depth, flag });
    }
    simulateMove(pieces, piece, target, boardSize) {
        const moveResult = this.gameLogic.tryMove(piece, target, pieces, piece.color, false);
        if (!moveResult.success)
            return null;
        const newPieces = [];
        for (const p of pieces) {
            if (PositionUtils.equals(p.gridPos, piece.gridPos)) {
                const moved = {
                    ...p,
                    gridPos: { x: target.x, z: target.z },
                    position: { ...p.position, x: target.x, z: target.z }
                };
                if (!moved.isKing) {
                    if ((moved.color === "red" && target.z === boardSize - 1) ||
                        (moved.color === "blue" && target.z === 0)) {
                        moved.isKing = true;
                    }
                }
                newPieces.push(moved);
            }
            else if (moveResult.isCapture && p === moveResult.capturedPiece) {
                continue;
            }
            else {
                newPieces.push({
                    ...p,
                    position: { ...p.position },
                    gridPos: { ...p.gridPos }
                });
            }
        }
        return newPieces;
    }
}
//# sourceMappingURL=MinimaxStrategy.js.map