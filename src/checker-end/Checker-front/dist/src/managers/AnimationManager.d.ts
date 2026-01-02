import { Scene } from "@babylonjs/core";
import type { GamePiece, GridPosition } from "../types.js";
export declare class AnimationManager {
    private scene;
    constructor(scene: Scene);
    animateMove(piece: GamePiece, target: GridPosition, onComplete: () => void): void;
}
//# sourceMappingURL=AnimationManager.d.ts.map