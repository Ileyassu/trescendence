import { Scene, StandardMaterial, Color3 } from "@babylonjs/core";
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
export class MaterialFactory {
  public static createMaterials(scene: Scene): MaterialSet {
    const materials = {} as MaterialSet;
    materials.black = new StandardMaterial("black", scene);
    materials.black.diffuseColor = new Color3(0.15, 0.15, 0.2);
    materials.white = new StandardMaterial("white", scene);
    materials.white.diffuseColor = new Color3(0.92, 0.92, 0.85);
    materials.lightBrown = new StandardMaterial("lightBrown", scene);
    materials.lightBrown.diffuseColor = new Color3(0.8, 0.7, 0.55);
    materials.red = new StandardMaterial("red", scene);
    materials.red.diffuseColor = new Color3(0.9, 0.2, 0.2);
    materials.red.specularColor = new Color3(0.3, 0.1, 0.1);
    materials.blue = new StandardMaterial("blue", scene);
    materials.blue.diffuseColor = new Color3(0.2, 0.4, 0.9);
    materials.blue.specularColor = new Color3(0.1, 0.2, 0.4);
    materials.redKing = new StandardMaterial("redKing", scene);
    materials.redKing.diffuseColor = new Color3(0.9, 0.2, 0.2);
    materials.redKing.specularColor = new Color3(0.3, 0.1, 0.1);
    materials.blueKing = new StandardMaterial("blueKing", scene);
    materials.blueKing.diffuseColor = new Color3(0.2, 0.4, 0.9);
    materials.blueKing.specularColor = new Color3(0.1, 0.2, 0.4);
    materials.wood = new StandardMaterial("wood", scene);
    materials.wood.diffuseColor = new Color3(0.4, 0.25, 0.1);
    materials.highlight = new StandardMaterial("highlight", scene);
    materials.highlight.diffuseColor = new Color3(0.3, 0.95, 0.3);
    materials.highlight.emissiveColor = new Color3(0.1, 0.3, 0.1);
    materials.validMove = new StandardMaterial("validMove", scene);
    materials.validMove.diffuseColor = new Color3(0.4, 0.8, 0.4);
    materials.validMove.alpha = 0.7;
    return materials;
  }
}