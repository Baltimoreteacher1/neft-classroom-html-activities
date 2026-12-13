/**
 * Lightweight, zero-asset Web Audio API ambient soundscape synthesizer.
 * Generates gentle harmonic warmth (optional, muted by default) with zero external audio URLs.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private active = false;

  start() {
    if (this.active || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.025, ctx.currentTime + 1.4);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, ctx.currentTime);

      filter.connect(master);
      master.connect(ctx.destination);

      // Gentle pentatonic warm chord (C3, G3, D4)
      const freqs = [130.81, 196.0, 293.66];
      const oscs: OscillatorNode[] = [];
      for (const freq of freqs) {
        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, ctx.currentTime);
        osc.connect(filter);
        osc.start();
        oscs.push(osc);
      }

      this.ctx = ctx;
      this.masterGain = master;
      this.oscillators = oscs;
      this.active = true;
    } catch {
      this.active = false;
    }
  }

  stop() {
    if (!this.active) return;
    try {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 0.4);
      }
      const ctxToClose = this.ctx;
      const oscsToStop = this.oscillators;
      setTimeout(() => {
        oscsToStop.forEach((osc) => {
          try {
            osc.stop();
          } catch {
            // Already stopped
          }
        });
        ctxToClose?.close().catch(() => {});
      }, 450);
    } catch {
      // Ignore audio teardown errors
    } finally {
      this.ctx = null;
      this.masterGain = null;
      this.oscillators = [];
      this.active = false;
    }
  }

  playChime() {
    if (!this.active || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    try {
      const ctx = this.ctx ?? new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.38);
    } catch {
      // Ignore chime errors
    }
  }
}

export const worldQuestAudio = new AmbientAudioEngine();
