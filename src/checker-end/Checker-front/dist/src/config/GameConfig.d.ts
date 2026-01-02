import { Variant } from "../types.js";
export interface VariantConfig {
    boardSize: number;
    initialPieces: {
        red: number;
        blue: number;
    };
}
export declare const VARIANT_CONFIGS: Record<Variant, VariantConfig>;
export declare const AI_THINKING_TIME: {
    easy: number;
    medium: number;
    hard: number;
};
export declare const CAMERA_CONFIG: {
    defaultRadius: number;
    internationalRadius: number;
    minRadius: number;
    maxRadius: number;
    alpha: number;
    beta: number;
};
//# sourceMappingURL=GameConfig.d.ts.map