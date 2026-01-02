import { Scene, MeshBuilder, Vector3, StandardMaterial, Mesh, Color3 } from "@babylonjs/core";
import { Variant } from "../types.js";
import { PIECE_PROFILE, PIECE_HEIGHT } from "../constants.js";
export class BoardManager {
    scene;
    materials;
    boardSize;
    variant;
    squares = [];
    pieces = [];
    constructor(scene, materials, boardSize, variant) {
        this.scene = scene;
        this.materials = materials;
        this.boardSize = boardSize;
        this.variant = variant;
    }
    updateBoardSize(size) {
        this.boardSize = size;
    }
    updateVariant(variant) {
        this.variant = variant;
    }
    createBoard() {
        this.clearSquares();
        const oldBase = this.scene.getMeshByName("boardBase");
        if (oldBase) {
            oldBase.dispose();
        }
        const baseSize = this.boardSize + 1;
        const boardBase = MeshBuilder.CreateBox("boardBase", {
            width: baseSize,
            depth: baseSize,
            height: 0.3
        }, this.scene);
        const center = (this.boardSize - 1) / 2;
        boardBase.position = new Vector3(center, -0.18, center);
        boardBase.material = this.materials.wood;
        boardBase.isPickable = false;
        const useTurkishBoard = this.variant === Variant.TURKISH;
        for (let x = 0; x < this.boardSize; x++) {
            for (let z = 0; z < this.boardSize; z++) {
                const square = MeshBuilder.CreateGround(`square_${x}_${z}`, {
                    width: 0.95,
                    height: 0.95
                }, this.scene);
                square.position = new Vector3(x, 0, z);
                square.isPickable = true;
                square.gridPos = { x, z };
                if (useTurkishBoard) {
                    square.material = (x + z) % 2 === 0 ? this.materials.white : this.materials.lightBrown;
                    square.isPlayable = true;
                    square.originalMaterial = square.material;
                }
                else {
                    if ((x + z) % 2 === 0) {
                        square.material = this.materials.white || null;
                        square.isPlayable = false;
                    }
                    else {
                        square.material = this.materials.black || null;
                        square.originalMaterial = this.materials.black;
                        square.isPlayable = true;
                    }
                }
                this.squares.push(square);
            }
        }
    }
    createPiece(x, z, color, isKing = false) {
        const piece = MeshBuilder.CreateLathe(`piece_${color}_${x}_${z}`, {
            shape: PIECE_PROFILE,
            tessellation: 48,
            sideOrientation: Mesh.DOUBLESIDE
        }, this.scene);
        piece.position = new Vector3(x, PIECE_HEIGHT.base, z);
        piece.color = color;
        piece.isKing = isKing;
        piece.isPickable = true;
        piece.gridPos = { x, z };
        piece.originalMaterial = this.getPieceMaterial(color, isKing);
        piece.material = piece.originalMaterial;
        if (isKing) {
            this.addKingCrown(piece, color);
        }
        this.pieces.push(piece);
        return piece;
    }
    addKingCrown(piece, color) {
        const crownColor = new Color3(1, 0.75, 0);
        const crownBase = MeshBuilder.CreateCylinder(`crown_base_${piece.name}`, {
            diameterTop: 0.38,
            diameterBottom: 0.42,
            height: 0.08,
            tessellation: 32
        }, this.scene);
        crownBase.parent = piece;
        crownBase.position.y = PIECE_HEIGHT.crown - 0.02;
        crownBase.isPickable = false;
        const baseMat = new StandardMaterial(`crown_base_mat_${piece.name}`, this.scene);
        baseMat.diffuseColor = crownColor;
        baseMat.specularColor = new Color3(0.6, 0.6, 0.6);
        baseMat.emissiveColor = crownColor.scale(0.15);
        crownBase.material = baseMat;
        const numPoints = 5;
        const radius = 0.2;
        for (let i = 0; i < numPoints; i++) {
            const angle = (i / numPoints) * Math.PI * 2;
            const offsetX = Math.cos(angle) * radius;
            const offsetZ = Math.sin(angle) * radius;
            const spike = MeshBuilder.CreateCylinder(`crown_spike_${i}_${piece.name}`, {
                diameterTop: 0.02,
                diameterBottom: 0.08,
                height: 0.15,
                tessellation: 8
            }, this.scene);
            spike.parent = crownBase;
            spike.position = new Vector3(offsetX, 0.1, offsetZ);
            spike.isPickable = false;
            const spikeMat = new StandardMaterial(`spike_mat_${i}_${piece.name}`, this.scene);
            spikeMat.diffuseColor = crownColor.scale(1.1);
            spikeMat.specularColor = new Color3(0.8, 0.8, 0.8);
            spikeMat.emissiveColor = crownColor.scale(0.25);
            spike.material = spikeMat;
            const jewel = MeshBuilder.CreateSphere(`jewel_${i}_${piece.name}`, {
                diameter: 0.08,
                segments: 16
            }, this.scene);
            jewel.parent = spike;
            jewel.position.y = 0.08;
            jewel.isPickable = false;
            const jewelMat = new StandardMaterial(`jewel_mat_${i}_${piece.name}`, this.scene);
            const jewelColor = new Color3(1, 0.85, 0.1);
            jewelMat.diffuseColor = jewelColor;
            jewelMat.specularColor = new Color3(1, 1, 1);
            jewelMat.emissiveColor = jewelColor.scale(0.4);
            jewelMat.alpha = 0.95;
            jewel.material = jewelMat;
        }
        const centerJewel = MeshBuilder.CreateSphere(`center_jewel_${piece.name}`, {
            diameter: 0.12,
            segments: 20
        }, this.scene);
        centerJewel.parent = crownBase;
        centerJewel.position.y = 0.12;
        centerJewel.isPickable = false;
        const centerJewelMat = new StandardMaterial(`center_jewel_mat_${piece.name}`, this.scene);
        const centerColor = new Color3(1, 0.9, 0.2);
        centerJewelMat.diffuseColor = centerColor;
        centerJewelMat.specularColor = new Color3(1, 1, 1);
        centerJewelMat.emissiveColor = centerColor.scale(0.5);
        centerJewelMat.alpha = 0.9;
        centerJewel.material = centerJewelMat;
    }
    createAllPieces() {
        this.clearPieces();
        if (this.variant === Variant.AMERICAN) {
            for (let x = 0; x < 8; x++) {
                for (let z = 0; z < 8; z++) {
                    if ((x + z) % 2 !== 0) {
                        if (z < 3)
                            this.createPiece(x, z, "red");
                        if (z > 4)
                            this.createPiece(x, z, "blue");
                    }
                }
            }
        }
        else if (this.variant === Variant.INTERNATIONAL) {
            for (let x = 0; x < 10; x++) {
                for (let z = 0; z < 10; z++) {
                    if ((x + z) % 2 !== 0) {
                        if (z < 4)
                            this.createPiece(x, z, "red");
                        if (z > 5)
                            this.createPiece(x, z, "blue");
                    }
                }
            }
        }
        else if (this.variant === Variant.TURKISH) {
            for (let x = 0; x < 8; x++) {
                this.createPiece(x, 1, "red");
                this.createPiece(x, 2, "red");
                this.createPiece(x, 5, "blue");
                this.createPiece(x, 6, "blue");
            }
        }
    }
    promoteToKing(piece) {
        if (piece.isKing)
            return;
        console.log(`👑 Promoting piece to KING at (${piece.gridPos.x}, ${piece.gridPos.z})`);
        piece.isKing = true;
        piece.originalMaterial = this.getPieceMaterial(piece.color, true);
        piece.material = piece.originalMaterial;
        this.addKingCrown(piece, piece.color);
    }
    getPieceMaterial(color, isKing) {
        if (isKing) {
            return (color === "red" ? this.materials.redKing : this.materials.blueKing);
        }
        return (color === "red" ? this.materials.red : this.materials.blue);
    }
    clearSquares() {
        this.squares.forEach(square => {
            try {
                square.dispose();
            }
            catch (error) {
                console.warn("Error disposing square:", error);
            }
        });
        this.squares = [];
        const allMeshes = this.scene.meshes.filter(m => m.name.startsWith("square_"));
        allMeshes.forEach(mesh => {
            try {
                mesh.dispose();
            }
            catch (error) {
                console.warn("Error disposing orphaned mesh:", error);
            }
        });
    }
    clearPieces() {
        this.pieces.forEach(piece => {
            try {
                if (piece.getChildren) {
                    piece.getChildren().forEach(child => {
                        try {
                            child.dispose();
                        }
                        catch (e) {
                            console.warn("Error disposing child:", e);
                        }
                    });
                }
                piece.dispose();
            }
            catch (error) {
                console.warn("Error disposing piece:", error);
            }
        });
        this.pieces = [];
        const allPieces = this.scene.meshes.filter(m => m.name.startsWith("piece_") ||
            m.name.startsWith("crown_") ||
            m.name.startsWith("jewel_"));
        allPieces.forEach(mesh => {
            try {
                mesh.dispose();
            }
            catch (error) {
                console.warn("Error disposing orphaned piece:", error);
            }
        });
    }
    getSquares() {
        return this.squares;
    }
    getPieces() {
        return this.pieces;
    }
    removePiece(piece) {
        try {
            if (piece.getChildren) {
                piece.getChildren().forEach(child => {
                    try {
                        child.dispose();
                    }
                    catch (e) {
                        console.warn("Error disposing child:", e);
                    }
                });
            }
            piece.dispose();
        }
        catch (error) {
            console.warn("Error disposing piece:", error);
        }
        const index = this.pieces.indexOf(piece);
        if (index > -1) {
            this.pieces.splice(index, 1);
        }
    }
}
//# sourceMappingURL=BoardManager.js.map