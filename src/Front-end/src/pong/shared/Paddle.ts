import { Mesh, MeshBuilder, Scene, StandardMaterial, Color3, Vector3 } from '@babylonjs/core';
import { AdvancedDynamicTexture, TextBlock } from '@babylonjs/gui/2D';

export class Paddle {
    public mesh: Mesh;
    public score: number = 0;
    public scoreDisplay: Mesh | null = null;
    public scoreText: TextBlock | null = null;
    private scene: Scene;
    public username: string;

    constructor(scene: Scene, position: Vector3, username: string, color: string = "#ff5733") {
        this.scene = scene;
        this.username = username;

        // Create paddle mesh
        this.mesh = MeshBuilder.CreateBox('paddle', {width: 1, height: 0.2, depth: 0.01}, this.scene);
        this.mesh.position = position;
        this.mesh.rotate(Vector3.Up(), Math.PI / 2);

        const paddleMaterial = new StandardMaterial("paddleMaterial", this.scene);
        paddleMaterial.diffuseColor = Color3.FromHexString(color);
        this.mesh.material = paddleMaterial;

        this.createScore(position.x);
    }

    private createScore(x: number) {
        this.scoreDisplay = MeshBuilder.CreatePlane('score', {width: 2, height: 2}, this.scene);
        this.scoreDisplay.position = new Vector3(x < 0 ? -9 : 9, 0, 0);
        this.scoreDisplay.rotation.x = Math.PI / 3;
        this.scoreDisplay.rotation.y = Math.PI;

        const texture = AdvancedDynamicTexture.CreateForMesh(this.scoreDisplay);
        this.scoreText = new TextBlock();
        this.scoreText.textHorizontalAlignment = TextBlock.HORIZONTAL_ALIGNMENT_CENTER;
        this.scoreText.text = "0";
        this.scoreText.color = "white";
        this.scoreText.fontSize = 1000;
        texture.addControl(this.scoreText);
    }

    public updateScore(newScore: number) {
        this.score = newScore;
        if (this.scoreText) {
            this.scoreText.text = String(newScore);
        }
    }

    public moveUp(distance: number) {
        if (this.mesh.position.z - distance >= -3) {
            this.mesh.position.z -= distance;
        }
    }

    public moveDown(distance: number) {
        if (this.mesh.position.z + distance <= 3) {
            this.mesh.position.z += distance;
        }
    }

    public setPosition(z: number) {
        // Clamp position between -3 and 3
        this.mesh.position.z = Math.max(-3, Math.min(3, z));
    }
}
