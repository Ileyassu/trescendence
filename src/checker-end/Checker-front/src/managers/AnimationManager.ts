import { Scene, Vector3, Animation, CubicEase, EasingFunction } from "@babylonjs/core";
import type { GamePiece, GridPosition } from "../types.js";
import { ANIMATION_FRAMES, PIECE_HEIGHT } from "../constants.js";
export class AnimationManager {
  constructor(private scene: Scene) {}
  public animateMove(
    piece: GamePiece,
    target: GridPosition,
    onComplete: () => void
  ): void {
    const startPos = piece.position.clone();
    const endPos = new Vector3(target.x, startPos.y, target.z);
    const animation = new Animation(
      "moveAnimation",
      "position",
      60,
      Animation.ANIMATIONTYPE_VECTOR3,
      Animation.ANIMATIONLOOPMODE_CONSTANT
    );
    const easing = new CubicEase();
    easing.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT);
    animation.setEasingFunction(easing);
    animation.setKeys([
      { frame: 0, value: startPos },
      {
        frame: ANIMATION_FRAMES.arcMid,
        value: new Vector3(
          (startPos.x + endPos.x) / 2,
          startPos.y + 0.5,
          (startPos.z + endPos.z) / 2
        )
      },
      { frame: ANIMATION_FRAMES.move, value: endPos }
    ]);
    piece.animations = [animation];
    const animatable = this.scene.beginAnimation(
      piece,
      0,
      ANIMATION_FRAMES.move,
      false
    );
    animatable.onAnimationEnd = () => {
      piece.position.x = target.x;
      piece.position.z = target.z;
      piece.gridPos = target;
      onComplete();
    };
  }
}