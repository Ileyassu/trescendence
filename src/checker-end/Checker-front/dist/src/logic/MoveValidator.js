import { Variant } from "../types.js";
import { DIAGONAL_DIRECTIONS, ORTHOGONAL_DIRECTIONS } from "../constants.js";
import { PositionUtils } from "../utils/PositionUtils.js";
import { CaptureCalculator } from "./CaptureCalculator.js";
export class MoveValidator {
    boardSize;
    variant;
    captureCalc;
    constructor(boardSize, variant, captureCalc) {
        this.boardSize = boardSize;
        this.variant = variant;
        this.captureCalc = captureCalc;
    }
    updateConfig(boardSize, variant) {
        this.boardSize = boardSize;
        this.variant = variant;
    }
    tryMove(piece, target, pieces, currentPlayer, mustCaptureAgain) {
        const deltaX = target.x - piece.position.x;
        const deltaZ = target.z - piece.position.z;
        const isOccupied = pieces.some(p => PositionUtils.equals(p.gridPos, target));
        if (isOccupied)
            return { success: false, isCapture: false };
        if (this.variant === Variant.TURKISH) {
            return this.tryMoveTurkish(piece, target, deltaX, deltaZ, pieces, currentPlayer, mustCaptureAgain);
        }
        return this.tryMoveDiagonal(piece, target, deltaX, deltaZ, pieces, currentPlayer, mustCaptureAgain);
    }
    tryMoveTurkish(piece, target, deltaX, deltaZ, pieces, currentPlayer, mustCaptureAgain) {
        const isOrthogonal = (deltaX === 0 && deltaZ !== 0) || (deltaX !== 0 && deltaZ === 0);
        if (!isOrthogonal)
            return { success: false, isCapture: false };
        const distance = Math.abs(deltaX) + Math.abs(deltaZ);
        if (distance === 1) {
            if (!piece.isKing) {
                if (deltaX === 0) {
                    if (piece.color === "red" && deltaZ < 0)
                        return { success: false, isCapture: false };
                    if (piece.color === "blue" && deltaZ > 0)
                        return { success: false, isCapture: false };
                }
            }
            if (this.hasAvailableCapturesGlobal(currentPlayer, pieces) && !mustCaptureAgain) {
                return { success: false, isCapture: false };
            }
            return { success: true, isCapture: false };
        }
        const dirX = deltaX === 0 ? 0 : (deltaX > 0 ? 1 : -1);
        const dirZ = deltaZ === 0 ? 0 : (deltaZ > 0 ? 1 : -1);
        if (!piece.isKing) {
            if (deltaX === 0) {
                if (piece.color === "red" && deltaZ < 0)
                    return { success: false, isCapture: false };
                if (piece.color === "blue" && deltaZ > 0)
                    return { success: false, isCapture: false };
            }
            if (distance !== 2)
                return { success: false, isCapture: false };
            const middleX = piece.position.x + dirX;
            const middleZ = piece.position.z + dirZ;
            const capturedPiece = pieces.find(p => PositionUtils.equals(p.gridPos, { x: middleX, z: middleZ }) && p.color !== piece.color);
            if (!capturedPiece)
                return { success: false, isCapture: false };
            return this.validateMaximumCapture(piece, target, pieces, currentPlayer, capturedPiece);
        }
        let capturedPiece;
        let captureCount = 0;
        for (let i = 1; i < distance; i++) {
            const checkX = piece.position.x + dirX * i;
            const checkZ = piece.position.z + dirZ * i;
            const pieceAtPos = pieces.find(p => PositionUtils.equals(p.gridPos, { x: checkX, z: checkZ }));
            if (pieceAtPos) {
                if (pieceAtPos.color === piece.color)
                    return { success: false, isCapture: false };
                capturedPiece = pieceAtPos;
                captureCount++;
                if (captureCount > 1)
                    return { success: false, isCapture: false };
            }
        }
        if (capturedPiece) {
            return this.validateMaximumCapture(piece, target, pieces, currentPlayer, capturedPiece);
        }
        return { success: false, isCapture: false };
    }
    validateMaximumCapture(piece, target, pieces, currentPlayer, capturedPiece) {
        const sequences = this.captureCalc.computeCaptureSequences(piece, pieces);
        if (sequences.length === 0)
            return { success: false, isCapture: false };
        let globalMaxLength = 0;
        pieces.filter(p => p.color === currentPlayer).forEach(p => {
            const pieceSeqs = this.captureCalc.computeCaptureSequences(p, pieces);
            pieceSeqs.forEach(seq => {
                if (seq.length > globalMaxLength)
                    globalMaxLength = seq.length;
            });
        });
        const isValid = sequences.some(seq => {
            if (seq.length !== globalMaxLength)
                return false;
            return seq.some(step => PositionUtils.equals(step.landing, target));
        });
        if (!isValid)
            return { success: false, isCapture: false };
        return { success: true, isCapture: true, capturedPiece };
    }
    tryMoveDiagonal(piece, target, deltaX, deltaZ, pieces, currentPlayer, mustCaptureAgain) {
        if (Math.abs(deltaX) !== Math.abs(deltaZ))
            return { success: false, isCapture: false };
        if (Math.abs(deltaX) === 1) {
            if (!this.isDirectionAllowed(piece, deltaZ))
                return { success: false, isCapture: false };
            if (this.hasAvailableCapturesGlobal(currentPlayer, pieces) && !mustCaptureAgain) {
                return { success: false, isCapture: false };
            }
            return { success: true, isCapture: false };
        }
        if (this.variant === Variant.AMERICAN && Math.abs(deltaX) === 2) {
            if (!piece.isKing && !this.isDirectionAllowed(piece, deltaZ)) {
                return { success: false, isCapture: false };
            }
            const middleX = (piece.position.x + target.x) / 2;
            const middleZ = (piece.position.z + target.z) / 2;
            const capturedPiece = pieces.find(p => PositionUtils.equals(p.gridPos, { x: middleX, z: middleZ }) && p.color !== piece.color);
            if (capturedPiece) {
                return { success: true, isCapture: true, capturedPiece };
            }
            return { success: false, isCapture: false };
        }
        if (this.variant === Variant.INTERNATIONAL && Math.abs(deltaX) >= 2) {
            const dirX = deltaX > 0 ? 1 : -1;
            const dirZ = deltaZ > 0 ? 1 : -1;
            const distance = Math.abs(deltaX);
            let capturedPiece;
            let captureIndex = -1;
            for (let i = 1; i < distance; i++) {
                const checkX = piece.position.x + dirX * i;
                const checkZ = piece.position.z + dirZ * i;
                const pieceAtPos = pieces.find(p => PositionUtils.equals(p.gridPos, { x: checkX, z: checkZ }));
                if (pieceAtPos) {
                    if (capturedPiece)
                        return { success: false, isCapture: false };
                    if (pieceAtPos.color === piece.color)
                        return { success: false, isCapture: false };
                    capturedPiece = pieceAtPos;
                    captureIndex = i;
                }
            }
            if (capturedPiece && captureIndex > 0) {
                const sequences = this.captureCalc.computeCaptureSequences(piece, pieces);
                if (sequences.length === 0)
                    return { success: false, isCapture: false };
                let globalMaxLength = 0;
                pieces.filter(p => p.color === currentPlayer).forEach(p => {
                    const pieceSequences = this.captureCalc.computeCaptureSequences(p, pieces);
                    pieceSequences.forEach(seq => {
                        if (seq.length > globalMaxLength)
                            globalMaxLength = seq.length;
                    });
                });
                const isValid = sequences.some(seq => {
                    if (seq.length !== globalMaxLength)
                        return false;
                    return seq.some(step => PositionUtils.equals(step.landing, target));
                });
                if (!isValid)
                    return { success: false, isCapture: false };
                return { success: true, isCapture: true, capturedPiece };
            }
        }
        return { success: false, isCapture: false };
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
    hasAvailableCapturesGlobal(color, pieces) {
        for (const piece of pieces.filter(p => p.color === color)) {
            const sequences = this.captureCalc.computeCaptureSequences(piece, pieces);
            if (sequences && sequences.length > 0)
                return true;
        }
        return false;
    }
}
//# sourceMappingURL=MoveValidator.js.map