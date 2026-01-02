import { Mesh, StandardMaterial } from "@babylonjs/core";
export interface GridPosition {
    x: number;
    z: number;
}
export interface GamePiece extends Mesh {
    color: "red" | "blue";
    isKing: boolean;
    originalMaterial: StandardMaterial;
    gridPos: GridPosition;
}
export interface GameSquare extends Mesh {
    gridPos: GridPosition;
    isPlayable: boolean;
    originalMaterial?: StandardMaterial;
}
export interface MoveResult {
    success: boolean;
    isCapture: boolean;
    capturedPiece?: GamePiece;
}
export interface CaptureStep {
    capturedPos: GridPosition;
    landing: GridPosition;
}
export type CaptureSequence = CaptureStep[];
export interface Direction {
    dx: number;
    dz: number;
}
export interface GameScore {
    red: number;
    blue: number;
}
export declare enum Variant {
    AMERICAN = "american",
    INTERNATIONAL = "international",
    TURKISH = "turkish"
}
export interface GameSettings {
    mode: 'local' | 'ai' | 'online';
    difficulty?: 'easy' | 'medium' | 'hard';
    variant: 'american' | 'international' | 'turkish';
    timerEnabled?: boolean;
    timerMinutes?: number;
    splitScreen?: boolean;
}
//# sourceMappingURL=types.d.ts.map