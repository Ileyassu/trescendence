export class AudioManager {
    audioCtx = null;
    audioEnabled = true;
    constructor() { }
    getAudioContext() {
        if (!this.audioCtx) {
            this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        return this.audioCtx;
    }
    playLayeredSound(frequency, duration, volume) {
        if (!this.audioEnabled)
            return;
        try {
            const audioCtx = this.getAudioContext();
            const now = audioCtx.currentTime;
            const masterGain = audioCtx.createGain();
            masterGain.connect(audioCtx.destination);
            masterGain.gain.setValueAtTime(volume, now);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
            const lowBody = audioCtx.createOscillator();
            const lowGain = audioCtx.createGain();
            lowBody.type = "sine";
            lowBody.frequency.value = frequency * 0.4;
            lowBody.detune.value = -40;
            lowGain.gain.setValueAtTime(0, now);
            lowGain.gain.linearRampToValueAtTime(0.9, now + 0.003);
            lowGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 1.2);
            lowBody.connect(lowGain);
            lowGain.connect(masterGain);
            lowBody.start(now);
            lowBody.stop(now + duration * 1.2);
            const midBody = audioCtx.createOscillator();
            const midGain = audioCtx.createGain();
            midBody.type = "triangle";
            midBody.frequency.value = frequency * 1.2;
            midBody.detune.value = -20;
            midGain.gain.setValueAtTime(0, now);
            midGain.gain.linearRampToValueAtTime(0.4, now + 0.002);
            midGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.8);
            midBody.connect(midGain);
            midGain.connect(masterGain);
            midBody.start(now);
            midBody.stop(now + duration * 0.8);
            const attack = audioCtx.createOscillator();
            const attackGain = audioCtx.createGain();
            attack.type = "square";
            attack.frequency.value = frequency * 8;
            attackGain.gain.setValueAtTime(0, now);
            attackGain.gain.linearRampToValueAtTime(0.25, now + 0.0008);
            attackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.012);
            attack.connect(attackGain);
            attackGain.connect(masterGain);
            attack.start(now);
            attack.stop(now + 0.012);
            const bufferSize = audioCtx.sampleRate * 0.035;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const output = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                const decay = Math.exp(-i / (bufferSize * 0.15));
                const randomness = (Math.random() * 2 - 1);
                const texture = Math.sin(i * 0.3) * 0.3;
                output[i] = (randomness + texture) * decay;
            }
            const noise = audioCtx.createBufferSource();
            const noiseGain = audioCtx.createGain();
            const noiseFilter = audioCtx.createBiquadFilter();
            noiseFilter.type = "bandpass";
            noiseFilter.frequency.value = 1200;
            noiseFilter.Q.value = 1.5;
            noise.buffer = buffer;
            noiseGain.gain.setValueAtTime(0, now);
            noiseGain.gain.linearRampToValueAtTime(0.2, now + 0.001);
            noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
            noise.connect(noiseFilter);
            noiseFilter.connect(noiseGain);
            noiseGain.connect(masterGain);
            noise.start(now);
            const woodResonance = audioCtx.createOscillator();
            const resonanceGain = audioCtx.createGain();
            woodResonance.type = "sine";
            woodResonance.frequency.value = 420;
            woodResonance.detune.value = -15;
            resonanceGain.gain.setValueAtTime(0, now);
            resonanceGain.gain.linearRampToValueAtTime(0.15, now + 0.005);
            resonanceGain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.6);
            woodResonance.connect(resonanceGain);
            resonanceGain.connect(masterGain);
            woodResonance.start(now + 0.002);
            woodResonance.stop(now + duration * 0.6);
            masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        }
        catch (error) {
            console.warn("Audio error:", error);
        }
    }
    playSound(type) {
        const configs = {
            move: { freq: 165, duration: 0.18, volume: 0.28 },
            capture: { freq: 145, duration: 0.22, volume: 0.32 },
            promote: { freq: 240, duration: 0.15, volume: 0.25 },
            place: { freq: 180, duration: 0.12, volume: 0.24 },
            thud: { freq: 155, duration: 0.16, volume: 0.26 }
        };
        const config = configs[type];
        this.playLayeredSound(config.freq, config.duration, config.volume);
    }
    toggle() {
        this.audioEnabled = !this.audioEnabled;
        return this.audioEnabled;
    }
}
//# sourceMappingURL=AudioManager.js.map