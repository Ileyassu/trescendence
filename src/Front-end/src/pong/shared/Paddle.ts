import {Mesh,MeshBuilder,Scene,StandardMaterial,Color3,Vector3,} from "@babylonjs/core";
import { AdvancedDynamicTexture, TextBlock } from "@babylonjs/gui/2D";
import { AdvancedDynamicTexture, TextBlock, Control } from "@babylonjs/gui";

export class Paddle {
  public mesh: Mesh;
  public score: number = 0;
  public scoreDisplay: Mesh | null = null;
  public scoreText: TextBlock | null = null;
  public usernameText: TextBlock | null = null;
  private scene: Scene;
  public username: string;

  constructor(scene: Scene,position: Vector3,username: string,color: string = "#06b6d4") {
    this.scene = scene;
    this.username = username;

    
    this.mesh = MeshBuilder.CreateBox(
      "paddle",
      { width: 1, height: 0.2, depth: 0.01 },
      this.scene
    );
    this.mesh.position = position;
    this.mesh.rotate(Vector3.Up(), Math.PI / 2);

    const paddleMaterial = new StandardMaterial("paddleMaterial", this.scene);
    paddleMaterial.diffuseColor = Color3.FromHexString("#06b6d4");
    this.mesh.material = paddleMaterial;

    this.createScore(position.x);
    this.createusername(position.x);
  }

  private createScore(x: number) {
    this.scoreDisplay = AdvancedDynamicTexture.CreateFullscreenUI("UI");

    this.scoreText = new TextBlock();
    // this.scoreText.textHorizontalAlignment = TextBlock.HORIZONTAL_ALIGNMENT_CENTER;
    this.scoreText.text = "0";
    this.scoreText.color = "white";
    this.scoreText.fontSize = 100;
    if (x > 0) {
      this.scoreText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT; // Center horizontally
      this.scoreText.paddingLeft = "20px"; // Add some padding from the left
    } else {
      this.scoreText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT; // Center horizontally
        this.scoreText.paddingRight = "20px"; // Add some padding from the righ
    }
    this.scoreText.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_TOP; // Position at the top
    this.scoreText.paddingTop = "50px"; // Add some padding from the top
    this.scoreDisplay.addControl(this.scoreText);
  }
  private createusername(x: number) {
        // Create a fullscreen UI for the username
        const guiTexture = AdvancedDynamicTexture.CreateFullscreenUI("UI");

        // Create a TextBlock for the username
        this.usernameText = new TextBlock();
        this.usernameText.text = `${this.username}`; // Display the username (e.g., Player 1, Player 2)
        this.usernameText.color ="white"; // Text color
        this.usernameText.fontSize = 24; // Font size
        this.usernameText.fontWeight = "bold"; // Bold text
        if (x > 0) {  
        this.usernameText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT; // Center horizontally
        this.usernameText.paddingLeft = "20px"; // Add some padding from the left
        } 
        else {
        this.usernameText.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT; // Center horizontally
        this.usernameText.paddingRight = "20px"; // Add some padding from the right
        }
        this.usernameText.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_TOP; // Position at the top
        this.usernameText.paddingTop = "20px"; // Add some padding from the top
    
        // Add the TextBlock to the GUI
        guiTexture.addControl(this.usernameText);
  }
  public updateScore(newScore: number) {
    this.score = newScore;
    if (this.scoreText) {
      this.scoreText.text = String(newScore);
    }
  }
  public updateUsername(newUsername: string) {
    this.usernameText.text = newUsername;
  }
  public moveUp(distance: number) {
    
    
    if (this.mesh.position.z - distance >= -2.5) {
      this.mesh.position.z -= distance;
    }
  }

  public moveDown(distance: number) {
    
    
    if (this.mesh.position.z + distance <= 2.5) {
      this.mesh.position.z += distance;
    }
  }

  public setPosition(z: number) {
    
    this.mesh.position.z = Math.max(-2.5, Math.min(2.5, z));
  }
}
