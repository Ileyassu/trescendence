import { Mesh, MeshBuilder, Scene, StandardMaterial, Color3, Vector3 } from '@babylonjs/core';

export class Ball {
    public mesh: Mesh;
    private scene: Scene;

    constructor(scene: Scene, position: Vector3, color: string = "#8feeff") {
        this.scene = scene;

        this.mesh = MeshBuilder.CreateSphere('ball', {diameter: 0.2}, this.scene);
        this.mesh.position = position;

        const ballMaterial = new StandardMaterial("ballMaterial", this.scene);
        ballMaterial.diffuseColor = Color3.FromHexString(color);
        this.mesh.material = ballMaterial;
    }

    public setPosition(x: number, y: number, z: number) {
        this.mesh.position.x = x;
        this.mesh.position.y = y;
        this.mesh.position.z = z;
    }
}
