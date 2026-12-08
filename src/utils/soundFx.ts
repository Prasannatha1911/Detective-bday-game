// Synthesized Web Audio API effects so the experience works reliably without external audio asset failures.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private chimeNodes: OscillatorNode[] = [];

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopRain();
      this.stopCelebrationChime();
    }
  }

  public stopCelebrationChime() {
    for (const osc of this.chimeNodes) {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    }
    this.chimeNodes = [];
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public startRain() {
    if (this.muted || this.rainNode) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
      data[i] *= 0.8;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.value = 0.045;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    this.rainNode = noise;
    this.rainGain = gain;
  }

  public stopRain() {
    if (this.rainNode) {
      try {
        this.rainNode.stop();
        this.rainNode.disconnect();
      } catch {
        // Ignore already stopped audio nodes
      }
      this.rainNode = null;
    }
    if (this.rainGain) {
      this.rainGain.disconnect();
      this.rainGain = null;
    }
  }

  public playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(540, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.06);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
  }

  public playPickup() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.09, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.24);
    });
  }

  public playSuccess() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [440, 554.37, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.09, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.36);
    });
  }

  public playError() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [190, 150].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.1);
      gain.gain.setValueAtTime(0.07, now + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.1);
      osc.stop(now + idx * 0.1 + 0.2);
    });
  }

  public playEnvelopeOpen() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.16);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playSuspenseReveal() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [220, 277.18, 329.63].forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.07, now + 0.8);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 2.3);
    });
  }

  public playCelebrationFanfare() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopCelebrationChime();

    const now = ctx.currentTime + 0.05;
    const beat = 0.36;

    // "Happy Birthday to You" melody in C Major (celesta / chime music-box arrangement)
    const melody: Array<{ f: number; beatOffset: number; dur: number; chord?: number[] }> = [
      // Phrase 1: Hap-py birth-day to you
      { f: 392.0, beatOffset: 0.0, dur: 0.45 },
      { f: 392.0, beatOffset: 0.65, dur: 0.35 },
      { f: 440.0, beatOffset: 1.0, dur: 0.9, chord: [261.63, 329.63] },
      { f: 392.0, beatOffset: 2.0, dur: 0.9 },
      { f: 523.25, beatOffset: 3.0, dur: 0.9, chord: [261.63, 329.63] },
      { f: 493.88, beatOffset: 4.0, dur: 1.75, chord: [246.94, 392.0] },

      // Phrase 2: Hap-py birth-day to you
      { f: 392.0, beatOffset: 6.0, dur: 0.45 },
      { f: 392.0, beatOffset: 6.65, dur: 0.35 },
      { f: 440.0, beatOffset: 7.0, dur: 0.9, chord: [246.94, 349.23] },
      { f: 392.0, beatOffset: 8.0, dur: 0.9 },
      { f: 587.33, beatOffset: 9.0, dur: 0.9, chord: [246.94, 392.0] },
      { f: 523.25, beatOffset: 10.0, dur: 1.75, chord: [261.63, 329.63] },

      // Phrase 3: Hap-py birth-day dear Eggu
      { f: 392.0, beatOffset: 12.0, dur: 0.45 },
      { f: 392.0, beatOffset: 12.65, dur: 0.35 },
      { f: 783.99, beatOffset: 13.0, dur: 0.9, chord: [261.63, 329.63] },
      { f: 659.25, beatOffset: 14.0, dur: 0.9 },
      { f: 523.25, beatOffset: 15.0, dur: 0.9, chord: [261.63, 329.63] },
      { f: 493.88, beatOffset: 16.0, dur: 0.9 },
      { f: 440.0, beatOffset: 17.0, dur: 1.65, chord: [220.0, 349.23] },

      // Phrase 4: Hap-py birth-day to you!
      { f: 698.46, beatOffset: 19.0, dur: 0.45 },
      { f: 698.46, beatOffset: 19.65, dur: 0.35 },
      { f: 659.25, beatOffset: 20.0, dur: 0.9, chord: [261.63, 329.63] },
      { f: 523.25, beatOffset: 21.0, dur: 0.9 },
      { f: 587.33, beatOffset: 22.0, dur: 0.9, chord: [246.94, 392.0] },
      { f: 523.25, beatOffset: 23.0, dur: 2.6, chord: [261.63, 329.63, 392.0] },
    ];

    melody.forEach((n) => {
      const startTime = now + n.beatOffset * beat;
      const ringDur = n.dur * beat + 0.55;

      // Bell chime fundamental (warm sine)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.f, startTime);
      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(0.11, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + ringDur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + ringDur + 0.05);
      this.chimeNodes.push(osc);

      // Celesta octave shimmer (2x overtone for crisp chime sparkle)
      const shimmer = ctx.createOscillator();
      const shimmerGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(n.f * 2, startTime);
      shimmerGain.gain.setValueAtTime(0.001, startTime);
      shimmerGain.gain.linearRampToValueAtTime(0.035, startTime + 0.01);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0008, startTime + Math.min(ringDur * 0.65, 0.75));
      shimmer.connect(shimmerGain);
      shimmerGain.connect(ctx.destination);
      shimmer.start(startTime);
      shimmer.stop(startTime + ringDur + 0.05);
      this.chimeNodes.push(shimmer);

      // Soft warm harmony chords underneath phrase accents
      if (n.chord) {
        n.chord.forEach((cf) => {
          const pad = ctx.createOscillator();
          const padGain = ctx.createGain();
          pad.type = 'triangle';
          pad.frequency.setValueAtTime(cf, startTime);
          padGain.gain.setValueAtTime(0.001, startTime);
          padGain.gain.linearRampToValueAtTime(0.028, startTime + 0.03);
          padGain.gain.exponentialRampToValueAtTime(0.0008, startTime + ringDur + 0.25);
          pad.connect(padGain);
          padGain.connect(ctx.destination);
          pad.start(startTime);
          pad.stop(startTime + ringDur + 0.3);
          this.chimeNodes.push(pad);
        });
      }
    });
  }
}

export const soundFx = new SoundEngine();
