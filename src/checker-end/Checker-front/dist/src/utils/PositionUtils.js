export class PositionUtils {
    static equals(pos1, pos2) {
        return pos1.x === pos2.x && pos1.z === pos2.z;
    }
    static toKey(pos) {
        return `${pos.x},${pos.z}`;
    }
    static fromKey(key) {
        const [xStr, zStr] = key.split(",");
        return { x: Number(xStr), z: Number(zStr) };
    }
    static isOnEdge(pos, boardSize) {
        return pos.x === 0 || pos.x === boardSize - 1 ||
            pos.z === 0 || pos.z === boardSize - 1;
    }
    static getCenterDistance(pos, boardSize) {
        const center = (boardSize - 1) / 2;
        return Math.abs(pos.x - center) + Math.abs(pos.z - center);
    }
    static isPromotion(piece, target, boardSize) {
        if (piece.isKing)
            return false;
        return (piece.color === "red" && target.z === boardSize - 1) ||
            (piece.color === "blue" && target.z === 0);
    }
    static buildOccupiedMap(pieces, ignorePiece) {
        const map = new Map();
        pieces.forEach(piece => {
            if (piece !== ignorePiece) {
                map.set(this.toKey(piece.gridPos), piece);
            }
        });
        return map;
    }
}
//# sourceMappingURL=PositionUtils.js.map