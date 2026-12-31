class RouteAudioEngine {
  private ctx: AudioContext | null = null;
  private soundEnabled = true;
  private ambientGain: GainNode | null = null;
  private ambientOscs: OscillatorNode[] = [];
  private ambientRunning = false;
  private fxTimeouts: number[] = [];
  private ambientStopTimeout: number | null = null;
  private introStopTimeout: number | null = null;

  private scheduleFx(fn: () => void, delayMs: number): void {
    const id = window.setTimeout(() => {
      this.fxTimeouts = this.fxTimeouts.filter((t) => t !== id);
      fn();
    }, delayMs);
    this.fxTimeouts.push(id);
  }

  /** Cancels any queued sound-effect chimes (e.g. victory/hint/checkpoint notes) when leaving a screen. */
  public stopPendingEffects(): void {
    for (const id of this.fxTimeouts) {
      window.clearTimeout(id);
    }
    this.fxTimeouts = [];
  }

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
    this.scheduleFx(() => this.playTone(880, 0.16, 'sine', 0.045), 75);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.scheduleFx(() => this.playTone(n, 0.28, 'triangle', 0.065), idx * 95);
    });
  }

  public playDrawTick(stepIndex: number): void {
    const scale = [392, 440, 494, 523.25, 587.33, 659.25, 784, 880];
    const pitch = scale[stepIndex % scale.length];
    this.playTone(pitch, 0.06, 'sine', 0.036, pitch * 1.03);
  }

  public playCheckpoint(): void {
    this.playTone(659.25, 0.12, 'triangle', 0.055);
    this.scheduleFx(() => this.playTone(987.77, 0.2, 'sine', 0.05), 70);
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
    if (this.ambientStopTimeout !== null) {
      window.clearTimeout(this.ambientStopTimeout);
    }
    this.ambientStopTimeout = window.setTimeout(() => {
      this.ambientStopTimeout = null;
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

  private introMusicRunning = false;
  private introMusicTimer: number | null = null;
  private introChordTimer: number | null = null;
  private introTimeouts: number[] = [];
  private introMusicGain: GainNode | null = null;
  private introMusicOscs: OscillatorNode[] = [];
  private introActiveNodes: Set<AudioNode> = new Set();
  private introSoundEnabled = true;

  public setIntroSoundEnabled(enabled: boolean): void {
    this.introSoundEnabled = enabled;
    if (enabled) {
      this.startIntroSoundscape();
    } else {
      this.stopIntroSoundscape();
    }
  }

  public unlockAndStartIntroSound(enabled: boolean): void {
    this.introSoundEnabled = enabled;
    if (!enabled) {
      this.stopIntroSoundscape();
      return;
    }
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.startIntroSoundscape();
  }

  public startIntroSoundscape(): void {
    if (!this.introSoundEnabled || this.introMusicRunning) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.linearRampToValueAtTime(0.036, now + 0.9);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(760, now);

    // Rich 15-second emotional chord progression:
    // Ch1 (0-4.5s) Gentle wonder -> Ch2 (4.5-10.5s) Hopeful journey -> Ch3 (10.5-15s) Warm reunion
    const chords = [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7 (night forest)
      [164.81, 196.0, 246.94, 293.66], // Em7 (baby gets lost)
      [146.83, 174.61, 220.0, 261.63], // Dm7 (search begins)
      [196.0, 246.94, 293.66, 392.0],  // G6 (following the path)
      [261.63, 329.63, 392.0, 523.25], // Cmaj (reunion!)
    ];

    const oscs = chords[0].map((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((i - 1.5) * 3.5, now);
      const voiceGain = ctx.createGain();
      voiceGain.gain.setValueAtTime(i === 0 ? 0.4 : 0.22, now);
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start(now);
      this.introActiveNodes.add(osc);
      return osc;
    });

    filter.connect(master);
    master.connect(ctx.destination);

    this.introMusicGain = master;
    this.introMusicOscs = oscs;
    this.introMusicRunning = true;

    let chordIdx = 0;
    this.introChordTimer = window.setInterval(() => {
      if (!this.introSoundEnabled || !this.introMusicRunning || !this.ctx) return;
      chordIdx = (chordIdx + 1) % chords.length;
      const t = this.ctx.currentTime;
      const chord = chords[chordIdx];
      this.introMusicOscs.forEach((osc, i) => {
        try {
          osc.frequency.exponentialRampToValueAtTime(chord[i], t + 0.9);
        } catch {
          // ignore if stopped
        }
      });
    }, 3000);

    // Gentle repeating original music-box melody
    const motif = [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99];
    let idx = 0;
    const playPluck = () => {
      if (!this.introSoundEnabled || !this.introMusicRunning || !this.ctx) return;
      const note = motif[idx % motif.length];
      idx += 1;
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(note, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.024, t + 0.035);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
      o.connect(g);
      g.connect(this.ctx.destination);
      o.start(t);
      o.stop(t + 1.0);
    };
    playPluck();
    this.introMusicTimer = window.setInterval(playPluck, 625);
  }

  public stopIntroSoundscape(): void {
    if (this.introMusicTimer !== null) {
      window.clearInterval(this.introMusicTimer);
      this.introMusicTimer = null;
    }
    if (this.introChordTimer !== null) {
      window.clearInterval(this.introChordTimer);
      this.introChordTimer = null;
    }
    for (const id of this.introTimeouts) {
      window.clearTimeout(id);
    }
    this.introTimeouts = [];

    if (this.introMusicGain && this.ctx) {
      try {
        const now = this.ctx.currentTime;
        this.introMusicGain.gain.cancelScheduledValues(now);
        this.introMusicGain.gain.setValueAtTime(Math.max(0.0001, this.introMusicGain.gain.value), now);
        this.introMusicGain.gain.linearRampToValueAtTime(0.0001, now + 0.12);
      } catch {
        // ignore
      }
    }

    const oscs = this.introMusicOscs;
    const stopDelay = this.ctx ? 140 : 0;
    const ctxRef = this.ctx;
    if (this.introStopTimeout !== null) {
      window.clearTimeout(this.introStopTimeout);
      this.introStopTimeout = null;
    }
    if (oscs.length > 0 && ctxRef) {
      this.introStopTimeout = window.setTimeout(() => {
        this.introStopTimeout = null;
        oscs.forEach((o) => {
          try {
            o.stop();
            o.disconnect();
          } catch {
            // already stopped
          }
          this.introActiveNodes.delete(o);
        });
      }, stopDelay);
    }
    this.introMusicOscs = [];
    this.introMusicGain = null;
    this.introMusicRunning = false;
  }

  public playIntroChime(freq = 659.25, volume = 0.036): void {
    if (!this.introSoundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.02, now + 0.55);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.82);
  }

  public playStoryLostCue(): void {
    if (!this.introSoundEnabled) return;
    // Soft descending two-note call representing baby animal wondering where home is
    this.playIntroChime(587.33, 0.03);
    const t1 = window.setTimeout(() => this.playIntroChime(440.0, 0.028), 260);
    const t2 = window.setTimeout(() => this.playIntroChime(392.0, 0.024), 560);
    this.introTimeouts.push(t1, t2);
  }

  public playStoryPathCue(): void {
    if (!this.introSoundEnabled) return;
    // Rising hopeful shimmer as the magical path draws itself
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      const id = window.setTimeout(() => this.playIntroChime(f, 0.026), i * 160);
      this.introTimeouts.push(id);
    });
  }

  public playIntroReunion(): void {
    if (!this.introSoundEnabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      const id = window.setTimeout(() => this.playIntroChime(f, 0.042), i * 90);
      this.introTimeouts.push(id);
    });
  }

  public playIntroLaunch(): void {
    if (!this.introSoundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.5);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.58);
  }
}

export const audioEngine = new RouteAudioEngine();
