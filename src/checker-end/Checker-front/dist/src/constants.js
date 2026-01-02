import { Vector3 } from "@babylonjs/core";
export const DIAGONAL_DIRECTIONS = [
    { dx: 1, dz: 1 },
    { dx: 1, dz: -1 },
    { dx: -1, dz: 1 },
    { dx: -1, dz: -1 }
];
export const ORTHOGONAL_DIRECTIONS = [
    { dx: 0, dz: 1 },
    { dx: 0, dz: -1 },
    { dx: 1, dz: 0 },
    { dx: -1, dz: 0 }
];
export const PIECE_PROFILE = [
    new Vector3(0, 0, 0),
    new Vector3(0.32, 0, 0),
    new Vector3(0.32, 0.05, 0),
    new Vector3(0.3, 0.08, 0),
    new Vector3(0.25, 0.1, 0),
    new Vector3(0.17, 0.11, 0),
    new Vector3(0, 0.115, 0)
];
export const PIECE_HEIGHT = {
    base: 0.115,
    crown: 0.20
};
export const ANIMATION_FRAMES = {
    move: 20,
    arcMid: 10
};
//# sourceMappingURL=constants.js.map