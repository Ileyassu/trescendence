import {DirectionalLight, ShadowGenerator,PhotoDome  ,Scene, Engine, ArcRotateCamera, Vector3, HemisphericLight, MeshBuilder, StandardMaterial, Color3,Texture } from '@babylonjs/core';
import { AdvancedDynamicTexture, Button, Control } from '@babylonjs/gui';

export class GameScene {
    public engine: Engine;
    public scene: Scene;
    private camera: ArcRotateCamera;

    constructor(canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true);
        this.scene = new Scene(this.engine);

        const galaxyDome = new PhotoDome(
            "galaxyDome", // Name for the dome
            "../../public/media/asset_game/backgroun.png", // PATH TO YOUR IMAGE
            {
                resolution:  100, // Lower res for geometry, image texture stays high res
                size: 20,     // How big the dome is (should be larger than your scene content)
                useDirectMapping: false // 'false' is usually better for equirectangular images
            },
            this.scene
        );
        this.camera = new ArcRotateCamera(
            "camera",
            Math.PI / 2,
            Math.PI / 5,
            12,
            Vector3.Zero(),
            this.scene
        );
        this.camera.fov = 0.8;
        this.camera.setTarget(Vector3.Zero());
        
        
        const light = new HemisphericLight('light', new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.8;

        
        const ground = MeshBuilder.CreateGround('ground', {width: 12, height: 6}, this.scene);
        ground.material = new StandardMaterial("groundMaterial", this.scene);
        (ground.material as StandardMaterial).diffuseTexture = new Texture("../../public/media/asset_game/image.png", this.scene);

        
        this.createWall('wallNorth', new Vector3(0, 0.1, -3));
        this.createWall('wallSouth', new Vector3(0, 0.1, 3));

        // Add the button using Babylon.js GUI
            this.addVerticalViewButton();

        this.engine.runRenderLoop(() => {
            this.scene.render();
        });

        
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

    private addVerticalViewButton() {
    // Create a fullscreen UI for the button
    const guiTexture = AdvancedDynamicTexture.CreateFullscreenUI("UI");

    // Create the button
    const button = Button.CreateSimpleButton("verticalViewButton", "Vertical View");
    button.width = "50px"; // Slightly wider for a modern look
    button.height = "50px"; // Slightly taller for better visibility
    button.color = "white"; // Text color
    button.background = "linear-gradient(to right, #4CAF50, #2E7D32)"; // Gradient background
    button.cornerRadius = 10; // Rounded corners
    button.shadowBlur = 10; // Add a shadow blur
    button.shadowOffsetX = 2; // Horizontal shadow offset
    button.shadowOffsetY = 2; // Vertical shadow offset
    button.shadowColor = "rgba(0, 0, 0, 0.3)"; // Shadow color
    button.fontSize = "18px"; // Larger font size for better readability
    button.fontWeight = "bold"; // Bold text for emphasis
    button.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
    button.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
    button.paddingRight = "20px";
    button.paddingBottom = "20px";
    
    // Add hover effect
    button.onPointerEnterObservable.add(() => {
        button.background = "linear-gradient(to right, #66BB6A, #388E3C)"; // Lighter gradient on hover
        button.color = "#E8F5E9"; // Slightly lighter text color
    });
    
    button.onPointerOutObservable.add(() => {
        button.background = "linear-gradient(to right, #4CAF50, #2E7D32)"; // Restore original gradient
        button.color = "white"; // Restore original text color
    });

    // Track the camera state (vertical or normal)
    let isVertical = false;

    // Reference to the light
    const light = this.scene.lights[0] as HemisphericLight; // Assuming the first light is the one you want to move

    // Add click event listener to toggle the camera view
    button.onPointerClickObservable.add(() => {
    if (isVertical) {
        // Switch to normal view
        this.camera.alpha = Math.PI / 2; // Default horizontal rotation
        this.camera.beta = Math.PI / 5; // Default vertical angle
        this.camera.radius = 12; // Default distance
        // button.textBlock.text = "Vertical View"; // Update button text

        // Move the light to its normal position
        light.direction = new Vector3(0, 1, 0); // Light pointing downward
    } else {
        // Switch to vertical view
        this.camera.alpha = Math.PI / 2; // Keep horizontal rotation
        this.camera.beta = 0; // Look straight down
        this.camera.radius = 12; // Keep the same distance
        // button.textBlock.text = "Normal View"; // Update button text

        // Move the light to match the vertical view
        light.direction = new Vector3(0, 0.8, 1); // Light pointing along the Z-axis
    }
    isVertical = !isVertical; // Toggle the state
    });

    // Add the button to the GUI
    guiTexture.addControl(button);
    }
}
