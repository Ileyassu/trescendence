import { Scene, Engine, ArcRotateCamera, Vector3, HemisphericLight, MeshBuilder, StandardMaterial, Color3 } from '@babylonjs/core';

export class GameScene {
    public engine: Engine;
    public scene: Scene;
    private camera: ArcRotateCamera;

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true);
        this.scene = new Scene(this.engine);

        // Setup camera
        this.camera = new ArcRotateCamera(
            "camera",
            Math.PI / 2,
            Math.PI / 5,
            12,
            Vector3.Zero(),
            this.scene
        );
        this.camera.setTarget(Vector3.Zero());

        // Setup lighting
        const light = new HemisphericLight('light', new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.8;

        // Create ground
        const ground = MeshBuilder.CreateGround('ground', {width: 12, height: 6}, this.scene);
        ground.material = new StandardMaterial("groundMaterial", this.scene);
        (ground.material as StandardMaterial).diffuseColor = Color3.FromHexString("#1a1a2e");

        // Create walls
        this.createWall('wallNorth', new Vector3(0, 0.1, -3));
        this.createWall('wallSouth', new Vector3(0, 0.1, 3));

        // Start render loop
        this.engine.runRenderLoop(() => {
            this.scene.render();
        });

        // Handle window resize
        window.addEventListener('resize', () => {
            this.engine.resize();
        });
    }

    private createWall(name: string, position: Vector3) {
        const wall = MeshBuilder.CreateBox(name, {width: 12, height: 0.2, depth: 0.2}, this.scene);
        wall.position = position;
        wall.material = new StandardMaterial(name + "Material", this.scene);
        (wall.material as StandardMaterial).diffuseColor = Color3.FromHexString("#5a7e8a");
    }

    public dispose() {
        this.scene.dispose();
        this.engine.dispose();
    }
}
