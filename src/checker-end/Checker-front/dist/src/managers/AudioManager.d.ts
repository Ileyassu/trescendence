export declare class AudioManager {
    private audioCtx;
    private audioEnabled;
    constructor();
    private getAudioContext;
    private playLayeredSound;
    playSound(type: "move" | "capture" | "promote" | "place" | "thud"): void;
    toggle(): boolean;
}
//# sourceMappingURL=AudioManager.d.ts.map