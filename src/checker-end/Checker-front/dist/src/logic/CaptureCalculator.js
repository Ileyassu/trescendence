import { Variant } from "../types.js";
import { DIAGONAL_DIRECTIONS, ORTHOGONAL_DIRECTIONS } from "../constants.js";
import { PositionUtils } from "../utils/PositionUtils.js";
export class CaptureCalculator {
    boardSize;
    variant;
    constructor(boardSize, variant) {
        this.boardSize = boardSize;
        this.variant = variant;
    }
    updateConfig(boardSize, variant) {
        this.boardSize = boardSize;
        this.variant = variant;
    }
    computeCaptureSequences(piece, pieces) {
        if (this.variant === Variant.AMERICAN) {
            return this.computeAmericanCaptures(piece, pieces);
        }
        else if (this.variant === Variant.TURKISH) {
            return this.computeTurkishCaptures(piece, pieces);
        }
        return this.computeInternationalCaptures(piece, pieces);
    }
    computeAmericanCaptures(piece, pieces) {
        const sequences = [];
        const occupiedMap = PositionUtils.buildOccupiedMap(pieces, piece);
        const dfs = (currentX, currentZ, currentSequence, isKing) => {
            let extended = false;
            const directions = isKing ? DIAGONAL_DIRECTIONS :
                (piece.color === "red" ?
                    [{ dx: 1, dz: 1 }, { dx: -1, dz: 1 }] :
                    [{ dx: 1, dz: -1 }, { dx: -1, dz: -1 }]);
            for (const direction of directions) {
                const targetX = currentX + direction.dx * 2;
                const targetZ = currentZ + direction.dz * 2;
                const middleX = currentX + direction.dx;
                const middleZ = currentZ + direction.dz;
                if (targetX < 0 || targetX >= this.boardSize || targetZ < 0 || targetZ >= this.boardSize)
                    continue;
                if (occupiedMap.has(PositionUtils.toKey({ x: targetX, z: targetZ })))
                    continue;
                const middlePiece = occupiedMap.get(PositionUtils.toKey({ x: middleX, z: middleZ }));
                if (!middlePiece || middlePiece.color === piece.color)
                    continue;
                occupiedMap.delete(PositionUtils.toKey({ x: middleX, z: middleZ }));
                currentSequence.push({
                    capturedPos: { x: middleX, z: middleZ },
                    landing: { x: targetX, z: targetZ }
                });
                const reachedLastRank = (piece.color === "red" && targetZ === this.boardSize - 1) ||
                    (piece.color === "blue" && targetZ === 0);
                if (!reachedLastRank) {
                    dfs(targetX, targetZ, currentSequence, isKing);
                }
                currentSequence.pop();
                occupiedMap.set(PositionUtils.toKey({ x: middleX, z: middleZ }), middlePiece);
                extended = true;
            }
            if (!extended && currentSequence.length > 0) {
                sequences.push([...currentSequence]);
            }
        };
        dfs(piece.position.x, piece.position.z, [], piece.isKing);
        return sequences;
    }
    computeTurkishCaptures(piece, pieces) {
        const sequences = [];
        const occupiedMap = PositionUtils.buildOccupiedMap(pieces, piece);
        const dfs = (currentX, currentZ, currentSequence, occupied, lastDirection, isCurrentlyKing) => {
            let extended = false;
            let directions;
            if (isCurrentlyKing) {
                directions = ORTHOGONAL_DIRECTIONS;
            }
            else {
                if (piece.color === "red") {
                    directions = [
                        { dx: 0, dz: 1 },
                        { dx: 1, dz: 0 },
                        { dx: -1, dz: 0 }
                    ];
                }
                else {
                    directions = [
                        { dx: 0, dz: -1 },
                        { dx: 1, dz: 0 },
                        { dx: -1, dz: 0 }
                    ];
                }
            }
            for (const direction of directions) {
                if (lastDirection &&
                    direction.dx === -lastDirection.dx &&
                    direction.dz === -lastDirection.dz) {
                    continue;
                }
                if (isCurrentlyKing) {
                    let searchX = currentX + direction.dx;
                    let searchZ = currentZ + direction.dz;
                    while (searchX >= 0 && searchX < this.boardSize &&
                        searchZ >= 0 && searchZ < this.boardSize &&
                        !occupied.has(PositionUtils.toKey({ x: searchX, z: searchZ }))) {
                        searchX += direction.dx;
                        searchZ += direction.dz;
                    }
                    if (searchX < 0 || searchX >= this.boardSize ||
                        searchZ < 0 || searchZ >= this.boardSize)
                        continue;
                    const targetPiece = occupied.get(PositionUtils.toKey({ x: searchX, z: searchZ }));
                    if (!targetPiece || targetPiece.color === piece.color)
                        continue;
                    let landingX = searchX + direction.dx;
                    let landingZ = searchZ + direction.dz;
                    while (landingX >= 0 && landingX < this.boardSize &&
                        landingZ >= 0 && landingZ < this.boardSize) {
                        if (occupied.has(PositionUtils.toKey({ x: landingX, z: landingZ })))
                            break;
                        occupied.delete(PositionUtils.toKey({ x: searchX, z: searchZ }));
                        currentSequence.push({
                            capturedPos: { x: searchX, z: searchZ },
                            landing: { x: landingX, z: landingZ }
                        });
                        dfs(landingX, landingZ, currentSequence, occupied, direction, isCurrentlyKing);
                        currentSequence.pop();
                        occupied.set(PositionUtils.toKey({ x: searchX, z: searchZ }), targetPiece);
                        extended = true;
                        landingX += direction.dx;
                        landingZ += direction.dz;
                    }
                }
                else {
                    const middleX = currentX + direction.dx;
                    const middleZ = currentZ + direction.dz;
                    const landingX = currentX + direction.dx * 2;
                    const landingZ = currentZ + direction.dz * 2;
                    if (landingX < 0 || landingX >= this.boardSize ||
                        landingZ < 0 || landingZ >= this.boardSize)
                        continue;
                    if (occupied.has(PositionUtils.toKey({ x: landingX, z: landingZ })))
                        continue;
                    const middlePiece = occupied.get(PositionUtils.toKey({ x: middleX, z: middleZ }));
                    if (!middlePiece || middlePiece.color === piece.color)
                        continue;
                    occupied.delete(PositionUtils.toKey({ x: middleX, z: middleZ }));
                    currentSequence.push({
                        capturedPos: { x: middleX, z: middleZ },
                        landing: { x: landingX, z: landingZ }
                    });
                    const willPromote = (piece.color === "red" && landingZ === this.boardSize - 1) ||
                        (piece.color === "blue" && landingZ === 0);
                    dfs(landingX, landingZ, currentSequence, occupied, direction, willPromote);
                    currentSequence.pop();
                    occupied.set(PositionUtils.toKey({ x: middleX, z: middleZ }), middlePiece);
                    extended = true;
                }
            }
            if (!extended && currentSequence.length > 0) {
                sequences.push([...currentSequence]);
            }
        };
        dfs(piece.position.x, piece.position.z, [], new Map(occupiedMap), null, piece.isKing);
        return sequences;
    }
    computeInternationalCaptures(piece, pieces) {
        const sequences = [];
        const occupiedMap = PositionUtils.buildOccupiedMap(pieces, piece);
        const dfsMan = (currentX, currentZ, currentSequence, occupied) => {
            let extended = false;
            for (const direction of DIAGONAL_DIRECTIONS) {
                const middleX = currentX + direction.dx;
                const middleZ = currentZ + direction.dz;
                const landingX = currentX + direction.dx * 2;
                const landingZ = currentZ + direction.dz * 2;
                if (landingX < 0 || landingX >= this.boardSize ||
                    landingZ < 0 || landingZ >= this.boardSize)
                    continue;
                if (occupied.has(PositionUtils.toKey({ x: landingX, z: landingZ })))
                    continue;
                const middlePiece = occupied.get(PositionUtils.toKey({ x: middleX, z: middleZ }));
                if (!middlePiece || middlePiece.color === piece.color)
                    continue;
                occupied.delete(PositionUtils.toKey({ x: middleX, z: middleZ }));
                currentSequence.push({
                    capturedPos: { x: middleX, z: middleZ },
                    landing: { x: landingX, z: landingZ }
                });
                dfsMan(landingX, landingZ, currentSequence, occupied);
                currentSequence.pop();
                occupied.set(PositionUtils.toKey({ x: middleX, z: middleZ }), middlePiece);
                extended = true;
            }
            if (!extended && currentSequence.length > 0) {
                sequences.push([...currentSequence]);
            }
        };
        const dfsKing = (currentX, currentZ, currentSequence, occupied) => {
            let extended = false;
            for (const direction of DIAGONAL_DIRECTIONS) {
                let searchX = currentX + direction.dx;
                let searchZ = currentZ + direction.dz;
                while (searchX >= 0 && searchX < this.boardSize &&
                    searchZ >= 0 && searchZ < this.boardSize &&
                    !occupied.has(PositionUtils.toKey({ x: searchX, z: searchZ }))) {
                    searchX += direction.dx;
                    searchZ += direction.dz;
                }
                if (searchX < 0 || searchX >= this.boardSize ||
                    searchZ < 0 || searchZ >= this.boardSize)
                    continue;
                const enemyPiece = occupied.get(PositionUtils.toKey({ x: searchX, z: searchZ }));
                if (!enemyPiece || enemyPiece.color === piece.color)
                    continue;
                let landingX = searchX + direction.dx;
                let landingZ = searchZ + direction.dz;
                while (landingX >= 0 && landingX < this.boardSize &&
                    landingZ >= 0 && landingZ < this.boardSize) {
                    if (occupied.has(PositionUtils.toKey({ x: landingX, z: landingZ })))
                        break;
                    occupied.delete(PositionUtils.toKey({ x: searchX, z: searchZ }));
                    currentSequence.push({
                        capturedPos: { x: searchX, z: searchZ },
                        landing: { x: landingX, z: landingZ }
                    });
                    dfsKing(landingX, landingZ, currentSequence, occupied);
                    currentSequence.pop();
                    occupied.set(PositionUtils.toKey({ x: searchX, z: searchZ }), enemyPiece);
                    extended = true;
                    landingX += direction.dx;
                    landingZ += direction.dz;
                }
            }
            if (!extended && currentSequence.length > 0) {
                sequences.push([...currentSequence]);
            }
        };
        if (piece.isKing) {
            dfsKing(piece.position.x, piece.position.z, [], new Map(occupiedMap));
        }
        else {
            dfsMan(piece.position.x, piece.position.z, [], new Map(occupiedMap));
        }
        return sequences;
    }
}
//# sourceMappingURL=CaptureCalculator.js.map