import { Scene, StandardMaterial } from "@babylonjs/core";
export interface MaterialSet {
    [key: string]: StandardMaterial;
    black: StandardMaterial;
    white: StandardMaterial;
    lightBrown: StandardMaterial;
    red: StandardMaterial;
    blue: StandardMaterial;
    redKing: StandardMaterial;
    blueKing: StandardMaterial;
    wood: StandardMaterial;
    highlight: StandardMaterial;
    validMove: StandardMaterial;
}
export declare class MaterialFactory {
    static createMaterials(scene: Scene): MaterialSet;
}
//# sourceMappingURL=MaterialConfig.d.ts.map