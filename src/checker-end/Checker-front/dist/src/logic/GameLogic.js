import { Variant } from "../types.js";
import { CaptureCalculator } from "./CaptureCalculator.js";
import { MoveValidator } from "./MoveValidator.js";
import { DIAGONAL_DIRECTIONS, ORTHOGONAL_DIRECTIONS } from "../constants.js";
import { PositionUtils } from "../utils/PositionUtils.js";
export class GameLogic {
    boardSize;
    variant;
    captureCalc;
    moveValidator;
    constructor(boardSize, variant) {
        this.boardSize = boardSize;
        this.variant = variant;
        this.captureCalc = new CaptureCalculator(boardSize, variant);
        this.moveValidator = new MoveValidator(boardSize, variant, this.captureCalc);
    }
    updateBoardSize(size) {
        this.boardSize = size;
        this.captureCalc.updateConfig(size, this.variant);
        this.moveValidator.updateConfig(size, this.variant);
    }
    updateVariant(variant) {
        this.variant = variant;
        this.captureCalc.updateConfig(this.boardSize, variant);
        this.moveValidator.updateConfig(this.boardSize, variant);
    }
    computeCaptureSequences(piece, pieces) {
        return this.captureCalc.computeCaptureSequences(piece, pieces);
    }
    hasAvailableCapturesGlobal(color, pieces) {
        for (const piece of pieces.filter(p => p.color === color)) {
            const sequences = this.computeCaptureSequences(piece, pieces);
            if (sequences && sequences.length > 0)
                return true;
        }
        return false;
    }
    getLongestCaptureLength(color, pieces) {
        let maxLength = 0;
        const playerPieces = pieces.filter(p => p.color === color);
        for (const piece of playerPieces) {
            const sequences = this.computeCaptureSequences(piece, pieces);
            for (const seq of sequences) {
                if (seq.length > maxLength) {
                    maxLength = seq.length;
                }
            }
        }
        return maxLength;
    }
    isMoveMaximumCapture(piece, target, pieces, color) {
        const pieceSequences = this.computeCaptureSequences(piece, pieces);
        if (pieceSequences.length === 0) {
            return false;
        }
        let targetSequenceLength = 0;
        for (const seq of pieceSequences) {
            if (seq.some(step => step.landing.x === target.x && step.landing.z === target.z)) {
                targetSequenceLength = Math.max(targetSequenceLength, seq.length);
            }
        }
        if (targetSequenceLength === 0) {
            return false;
        }
        const maxLength = this.getLongestCaptureLength(color, pieces);
        return targetSequenceLength === maxLength;
    }
    tryMove(piece, target, pieces, currentPlayer, mustCaptureAgain) {
        return this.moveValidator.tryMove(piece, target, pieces, currentPlayer, mustCaptureAgain);
    }
    getValidMoveTargets(piece, pieces, currentPlayer, mustCaptureAgain) {
        const validTargets = [];
        const mustCapture = mustCaptureAgain || this.hasAvailableCapturesGlobal(currentPlayer, pieces);
        if (mustCapture) {
            const sequences = this.computeCaptureSequences(piece, pieces);
            if (!sequences || sequences.length === 0)
                return validTargets;
            if (this.variant === Variant.INTERNATIONAL || this.variant === Variant.TURKISH) {
                let globalMaxLength = 0;
                pieces.filter(p => p.color === currentPlayer).forEach(p => {
                    const pieceSequences = this.computeCaptureSequences(p, pieces);
                    pieceSequences.forEach(seq => {
                        if (seq.length > globalMaxLength)
                            globalMaxLength = seq.length;
                    });
                });
                const allowedSequences = sequences.filter(seq => seq.length === globalMaxLength);
                const landingPositions = new Set();
                allowedSequences.forEach(seq => {
                    if (seq.length === 0)
                        return;
                    seq.forEach(step => {
                        landingPositions.add(PositionUtils.toKey(step.landing));
                    });
                });
                landingPositions.forEach(positionKey => {
                    const pos = PositionUtils.fromKey(positionKey);
                    validTargets.push(pos);
                });
            }
            else {
                const landingPositions = new Set();
                sequences.forEach(seq => {
                    if (seq.length === 0)
                        return;
                    const lastStep = seq[seq.length - 1];
                    if (!lastStep)
                        return;
                    landingPositions.add(PositionUtils.toKey(lastStep.landing));
                });
                landingPositions.forEach(positionKey => {
                    const pos = PositionUtils.fromKey(positionKey);
                    validTargets.push(pos);
                });
            }
            return validTargets;
        }
        if (this.variant === Variant.TURKISH) {
            let directions;
            if (piece.isKing) {
                directions = ORTHOGONAL_DIRECTIONS;
            }
            else {
                const forwardDir = piece.color === "red" ? { dx: 0, dz: 1 } : { dx: 0, dz: -1 };
                directions = [forwardDir, { dx: 1, dz: 0 }, { dx: -1, dz: 0 }];
            }
            directions.forEach(dir => {
                const targetX = piece.position.x + dir.dx;
                const targetZ = piece.position.z + dir.dz;
                if (targetX < 0 || targetX >= this.boardSize || targetZ < 0 || targetZ >= this.boardSize)
                    return;
                if (pieces.some(p => PositionUtils.equals(p.gridPos, { x: targetX, z: targetZ })))
                    return;
                validTargets.push({ x: targetX, z: targetZ });
            });
        }
        else {
            const directions = piece.isKing ? DIAGONAL_DIRECTIONS :
                (piece.color === "red" ?
                    [{ dx: 1, dz: 1 }, { dx: -1, dz: 1 }] :
                    [{ dx: 1, dz: -1 }, { dx: -1, dz: -1 }]);
            directions.filter(dir => this.isDirectionAllowed(piece, dir.dz)).forEach(dir => {
                const targetX = piece.position.x + dir.dx;
                const targetZ = piece.position.z + dir.dz;
                if (targetX < 0 || targetX >= this.boardSize || targetZ < 0 || targetZ >= this.boardSize)
                    return;
                if (pieces.some(p => PositionUtils.equals(p.gridPos, { x: targetX, z: targetZ })))
                    return;
                validTargets.push({ x: targetX, z: targetZ });
            });
        }
        return validTargets;
    }
    isDirectionAllowed(piece, dz) {
        if (piece.isKing)
            return true;
        if (this.variant === Variant.INTERNATIONAL)
            return true;
        if (this.variant === Variant.TURKISH) {
            return piece.color === "red" ? dz >= 0 : dz <= 0;
        }
        return piece.color === "red" ? dz > 0 : dz < 0;
    }
}
//# sourceMappingURL=GameLogic.js.map