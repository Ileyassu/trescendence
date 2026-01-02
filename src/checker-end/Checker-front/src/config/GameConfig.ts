import { Variant } from "../types.js";
export interface VariantConfig {
  boardSize: number;
  initialPieces: { red: number; blue: number };
}
export const VARIANT_CONFIGS: Record<Variant, VariantConfig> = {
  [Variant.AMERICAN]: {
    boardSize: 8,
    initialPieces: { red: 12, blue: 12 }
  },
  [Variant.INTERNATIONAL]: {
    boardSize: 10,
    initialPieces: { red: 20, blue: 20 }
  },
  [Variant.TURKISH]: {
    boardSize: 8,
    initialPieces: { red: 16, blue: 16 }
  }
};
export const AI_THINKING_TIME = {
  easy: 300,
  medium: 1500,
  hard: 3500
};
export const CAMERA_CONFIG = {
  defaultRadius: 16,
  internationalRadius: 18,
  minRadius: 10,
  maxRadius: 25,
  alpha: -Math.PI / 2,
  beta: Math.PI / 3
};