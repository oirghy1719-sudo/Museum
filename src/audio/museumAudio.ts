interface StepNote {
  bass: number;
  notes: number[];
  melody: number;
}

// Gentle 60s romantic waltz/doo-wop progression echoing the video mood
const STEPS: StepNote[] = [
  { bass: 174.61, notes: [349.23, 440.0, 523.25], melody: 698.46 },
  { bass: 174.61, notes: [349.23, 440.0, 523.25], melody: 659.25 },
  { bass: 174.61, notes: [349.23, 440.0, 523.25], melody: 587.33 },
  { bass: 174.61, notes: [349.23, 440.0, 523.25], melody: 523.25 },
  { bass: 146.83, notes: [293.66, 349.23, 440.0], melody: 587.33 },
  { bass: 146.83, notes: [293.66, 349.23, 440.0], melody: 523.25 },
  { bass: 146.83, notes: [293.66, 349.23, 440.0], melody: 440.0 },
  { bass: 146.83, notes: [293.66, 349.23, 440.0], melody: 523.25 },
  { bass: 116.54, notes: [233.08, 293.66, 349.23], melody: 587.33 },
  { bass: 116.54, notes: [233.08, 293.66, 349.23], melody: 698.46 },
  { bass: 116.54, notes: [233.08, 293.66, 349.23], melody: 659.25 },
  { bass: 116.54, notes: [233.08, 293.66, 349.23], melody: 587.33 },
  { bass: 130.81, notes: [261.63, 329.63, 392.0], melody: 523.25 },
  { bass: 130.81, notes: [261.63, 329.63, 392.0], melody: 587.33 },
  { bass: 130.81, notes: [261.63, 329.63, 392.0], melody: 659.25 },
  { bass: 130.81, notes: [261.63, 329.63, 392.0], melody: 523.25 },
];

class MuseumAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private stepIdx = 0;
  private muted = false;
  private proposalSoft = false;
  private started = false;

  private getTargetGain(): number {
    if (this.muted) return 0;
    return this.proposalSoft ? 0.08 : 0.18;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getTargetGain();
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private syncGain(): void {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.getTargetGain(),
        this.ctx.currentTime,
        0.2
      );
    }
  }

  private playTone(
    freq: number,
    startTime: number,
    duration: number,
    peak: number,
    type: OscillatorType
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peak, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  public unlock(): void {
    this.ensureContext();
  }

  public startMusic(fadeDurationSec = 0.2): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.masterGain && fadeDurationSec > 0.25 && !this.muted) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
      this.masterGain.gain.linearRampToValueAtTime(
        this.getTargetGain(),
        ctx.currentTime + fadeDurationSec
      );
    }

    if (this.started) return;
    this.started = true;

    const tick = () => {
      if (!this.started || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      const beat = STEPS[this.stepIdx % STEPS.length];
      const now = this.ctx.currentTime;
      if (this.stepIdx % 2 === 0) {
        beat.notes.forEach((f) => this.playTone(f, now, 0.78, 0.05, 'triangle'));
        this.playTone(beat.bass, now, 0.45, 0.1, 'sine');
      } else {
        beat.notes.forEach((f) => this.playTone(f, now, 0.36, 0.026, 'sine'));
      }
      this.playTone(beat.melody, now, 0.56, 0.046, 'sine');
      this.stepIdx += 1;
    };

    tick();
    this.timerId = window.setInterval(tick, 460);
  }

  public fadeInIntroMusic(): void {
    this.startMusic(2.2);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncGain();
  }

  public setProposalSoftness(soft: boolean): void {
    this.proposalSoft = soft;
    this.syncGain();
  }

  public playDoorChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
      this.playTone(f, now + i * 0.09, 0.65, 0.09, 'sine')
    );
  }

  public playSoftBoop(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    this.playTone(420, now, 0.14, 0.07, 'triangle');
    this.playTone(350, now + 0.06, 0.16, 0.05, 'triangle');
  }

  public playCelebrationChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) =>
      this.playTone(f, now + i * 0.075, 1.35, 0.11, 'sine')
    );
  }

  public playYesChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    // Soft crystalline ascending chime (celesta-like overtones)
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((f, i) => {
      this.playTone(f, now + i * 0.095, 1.65, 0.075, 'sine');
      this.playTone(f * 2, now + i * 0.095 + 0.015, 0.85, 0.022, 'triangle');
    });
  }

  public playKissSparkle(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.muted) return;
    const now = ctx.currentTime;
    [659.25, 783.99, 987.77, 1318.51].forEach((f, i) =>
      this.playTone(f, now + i * 0.11, 1.1, 0.08, 'triangle')
    );
  }

  public playHeartbeat(volumeScale = 0.65, ignoreMusicMute = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!ignoreMusicMute && this.muted) return;

    const vol = Math.max(0.01, Math.min(1, volumeScale)) * 0.22;
    const now = ctx.currentTime;

    const triggerThump = (offset: number, startFreq: number, endFreq: number, peak: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + offset + 0.12);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(peak, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.18);
    };

    // Soft lub-dub
    triggerThump(0, 68, 42, vol);
    triggerThump(0.18, 76, 46, vol * 0.78);
  }

  public dispose(): void {
    this.started = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const museumAudio = new MuseumAudioEngine();
