class RouteAudioEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private ambientRunning = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
  }

  public playTone(freq: number, duration = 0.08, type: OscillatorType = 'sine', volume = 0.06, slideTo?: number): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playNodeSelect(stepIndex: number): void {
    // Musical pentatonic rise as the player extends their path
    const scale = [330, 392, 440, 494, 587, 659, 784];
    const pitch = scale[stepIndex % scale.length];
    this.playTone(pitch, 0.09, 'triangle', 0.055, pitch * 1.04);
  }

  public playUndo(): void {
    this.playTone(340, 0.07, 'sine', 0.045, 240);
  }

  public playReset(): void {
    this.playTone(300, 0.14, 'triangle', 0.05, 160);
  }

  public playBlocked(): void {
    this.playTone(155, 0.14, 'sawtooth', 0.045, 115);
  }

  public playHint(): void {
    this.playTone(587, 0.11, 'sine', 0.05);
    setTimeout(() => this.playTone(880, 0.16, 'sine', 0.045), 75);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, 0.28, 'triangle', 0.065), idx * 95);
    });
  }

  public playDrawTick(stepIndex: number): void {
    const scale = [392, 440, 494, 523.25, 587.33, 659.25, 784, 880];
    const pitch = scale[stepIndex % scale.length];
    this.playTone(pitch, 0.06, 'sine', 0.036, pitch * 1.03);
  }

  public playCheckpoint(): void {
    this.playTone(659.25, 0.12, 'triangle', 0.055);
    setTimeout(() => this.playTone(987.77, 0.2, 'sine', 0.05), 70);
  }

  public playNearMiss(): void {
    this.playTone(220, 0.07, 'sine', 0.025, 248);
  }

  public playJourneyStep(stepIndex: number): void {
    const base = 320 + (stepIndex % 6) * 42;
    this.playTone(base, 0.07, 'triangle', 0.03, base * 1.08);
  }

  public setAmbientEnabled(enabled: boolean): void {
    if (!enabled) {
      this.stopAmbient();
      return;
    }
    this.startAmbient();
  }

  private startAmbient(): void {
    if (this.ambientRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.018, ctx.currentTime + 1.4);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, ctx.currentTime);

    const freqs = [110, 164.81, 220];
    const oscs = freqs.map((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, ctx.currentTime);
      osc.connect(filter);
      osc.start();
      return osc;
    });

    filter.connect(gain);
    gain.connect(ctx.destination);

    this.ambientGain = gain;
    this.ambientOscs = oscs;
    this.ambientRunning = true;
  }

  private stopAmbient(): void {
    if (!this.ambientRunning || !this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.ambientGain) {
      this.ambientGain.gain.cancelScheduledValues(now);
      this.ambientGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    }
    const oscs = this.ambientOscs;
    setTimeout(() => {
      oscs.forEach((o) => {
        try {
          o.stop();
          o.disconnect();
        } catch {
          // already stopped
        }
      });
    }, 420);
    this.ambientOscs = [];
    this.ambientGain = null;
    this.ambientRunning = false;
  }
}

export const audioEngine = new RouteAudioEngine();
