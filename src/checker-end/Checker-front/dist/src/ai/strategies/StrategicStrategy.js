import { AIStrategy } from "../AIStrategy.js";
import { GameLogic } from "../../logic/GameLogic.js";
import { Variant } from "../../types.js";
import { PositionUtils } from "../../utils/PositionUtils.js";
export class StrategicStrategy extends AIStrategy {
    gameLogic;
    constructor(color, variant, boardSize) {
        super(color, 1500);
        this.gameLogic = new GameLogic(boardSize, variant);
    }
    getBestMove(pieces, boardSize) {
        this.startTimer();
        const myPieces = pieces.filter(p => p.color === this.color);
        const enemyPieces = pieces.filter(p => p.color !== this.color);
        const forcedCaptures = this.findBestCaptures(myPieces, pieces, boardSize);
        if (forcedCaptures.length > 0) {
            return forcedCaptures[0] || null;
        }
        const strategicMoves = this.evaluateStrategicMoves(myPieces, enemyPieces, pieces, boardSize);
        if (strategicMoves.length === 0)
            return null;
        return strategicMoves[0] || null;
    }
    findBestCaptures(myPieces, pieces, boardSize) {
        const captures = [];
        for (const piece of myPieces) {
            if (this.isTimeUp())
                break;
            const sequences = this.gameLogic.computeCaptureSequences(piece, pieces);
            if (sequences.length === 0)
                continue;
            const maxLen = Math.max(...sequences.map(s => s.length));
            for (const seq of sequences) {
                if (seq.length === maxLen && seq[0]) {
                    const target = seq[0].landing;
                    let score = 200 + maxLen * 100;
                    const capturedPiece = pieces.find(p => PositionUtils.equals(p.gridPos, seq[0].capturedPos) && p.color !== piece.color);
                    if (capturedPiece?.isKing)
                        score += 150;
                    if (PositionUtils.isPromotion(piece, target, boardSize))
                        score += 100;
                    const wouldBeSafe = !this.isPositionThreatened(target, pieces, piece);
                    if (wouldBeSafe)
                        score += 50;
                    captures.push({ piece, target, score });
                }
            }
        }
        captures.sort((a, b) => b.score - a.score);
        return captures;
    }
    evaluateStrategicMoves(myPieces, enemyPieces, pieces, boardSize) {
        const moves = [];
        for (const piece of myPieces) {
            if (this.isTimeUp())
                break;
            const targets = this.gameLogic.getValidMoveTargets(piece, pieces, this.color, false);
            for (const target of targets) {
                if (this.isTimeUp())
                    break;
                let score = 0;
                if (PositionUtils.isPromotion(piece, target, boardSize)) {
                    score += 150;
                }
                if (piece.isKing) {
                    score += 20;
                }
                score += this.evaluatePosition(target, boardSize) * 3;
                score += this.advancementScore(piece, target, boardSize);
                if (PositionUtils.isOnEdge(target, boardSize)) {
                    score += 10;
                }
                const centerDist = PositionUtils.getCenterDistance(target, boardSize);
                if (centerDist <= 2)
                    score += 8;
                const wouldBeThreatened = this.isPositionThreatened(target, pieces, piece);
                if (wouldBeThreatened) {
                    score -= 50;
                }
                const hasSupport = this.hasAllySupport(target, myPieces, piece);
                if (hasSupport) {
                    score += 15;
                }
                const threatensEnemy = this.threatensPiece(target, enemyPieces);
                if (threatensEnemy) {
                    score += 25;
                }
                score += Math.random() * 3;
                moves.push({ piece, target, score });
            }
        }
        moves.sort((a, b) => b.score - a.score);
        return moves;
    }
    evaluatePosition(pos, boardSize) {
        const centerDist = PositionUtils.getCenterDistance(pos, boardSize);
        return Math.max(0, 8 - centerDist);
    }
    advancementScore(piece, target, boardSize) {
        if (piece.isKing)
            return 0;
        const advancement = piece.color === "red" ? target.z : (boardSize - 1 - target.z);
        return advancement * 3;
    }
    isPositionThreatened(target, allPieces, movingPiece) {
        const enemyPieces = allPieces.filter(p => p.color !== movingPiece.color);
        return enemyPieces.some(enemy => {
            const captures = this.gameLogic.computeCaptureSequences(enemy, allPieces);
            return captures.some(seq => seq.some(step => PositionUtils.equals(step.capturedPos, target)));
        });
    }
    hasAllySupport(target, myPieces, movingPiece) {
        return myPieces.some(ally => {
            if (PositionUtils.equals(ally.gridPos, movingPiece.gridPos))
                return false;
            const dx = Math.abs(ally.gridPos.x - target.x);
            const dz = Math.abs(ally.gridPos.z - target.z);
            return dx === 1 && dz === 1;
        });
    }
    threatensPiece(target, enemyPieces) {
        return enemyPieces.some(enemy => {
            const dx = Math.abs(target.x - enemy.gridPos.x);
            const dz = Math.abs(target.z - enemy.gridPos.z);
            return dx === 1 && dz === 1;
        });
    }
}
//# sourceMappingURL=StrategicStrategy.js.map