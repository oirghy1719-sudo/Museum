import { MusicTrack } from '../types/museum';

type BuiltinPreset = 'doowop' | 'musicbox' | 'piano' | 'strings';

interface StepNote {
  bass: number;
  notes: number[];
  melody: number;
}

const PRESET_PATTERNS: Record<BuiltinPreset, { stepMs: number; wave: OscillatorType; steps: StepNote[] }> = {
  doowop: {
    stepMs: 460,
    wave: 'triangle',
    steps: [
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
    ],
  },
  musicbox: {
    stepMs: 520,
    wave: 'sine',
    steps: [
      { bass: 196.0, notes: [392.0, 493.88, 587.33], melody: 783.99 },
      { bass: 196.0, notes: [392.0, 493.88, 587.33], melody: 987.77 },
      { bass: 164.81, notes: [329.63, 392.0, 493.88], melody: 880.0 },
      { bass: 164.81, notes: [329.63, 392.0, 493.88], melody: 783.99 },
      { bass: 130.81, notes: [261.63, 329.63, 392.0], melody: 659.25 },
      { bass: 130.81, notes: [261.63, 329.63, 392.0], melody: 783.99 },
      { bass: 146.83, notes: [293.66, 369.99, 440.0], melody: 739.99 },
      { bass: 146.83, notes: [293.66, 369.99, 440.0], melody: 659.25 },
    ],
  },
  piano: {
    stepMs: 600,
    wave: 'sine',
    steps: [
      { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88], melody: 523.25 },
      { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88], melody: 659.25 },
      { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0], melody: 587.33 },
      { bass: 110.0, notes: [220.0, 261.63, 329.63, 392.0], melody: 523.25 },
      { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63], melody: 440.0 },
      { bass: 87.31, notes: [174.61, 220.0, 261.63, 329.63], melody: 523.25 },
      { bass: 98.0, notes: [196.0, 246.94, 293.66, 349.23], melody: 493.88 },
      { bass: 98.0, notes: [196.0, 246.94, 293.66, 349.23], melody: 392.0 },
    ],
  },
  strings: {
    stepMs: 680,
    wave: 'triangle',
    steps: [
      { bass: 146.83, notes: [293.66, 369.99, 440.0], melody: 587.33 },
      { bass: 146.83, notes: [293.66, 369.99, 440.0], melody: 739.99 },
      { bass: 123.47, notes: [246.94, 293.66, 369.99], melody: 659.25 },
      { bass: 123.47, notes: [246.94, 293.66, 369.99], melody: 587.33 },
      { bass: 98.0, notes: [196.0, 246.94, 293.66], melody: 493.88 },
      { bass: 110.0, notes: [220.0, 277.18, 329.63], melody: 554.37 },
      { bass: 146.83, notes: [293.66, 369.99, 440.0], melody: 587.33 },
      { bass: 146.83, notes: [293.66, 369.99, 440.0], melody: 880.0 },
    ],
  },
};

export function extractYouTubeId(url: string): string | null {
  try {
    const u = new URL(url.trim());
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.slice(1).split('/')[0] || null;
    }
    if (u.searchParams.get('v')) {
      return u.searchParams.get('v');
    }
    const parts = u.pathname.split('/');
    const embedIdx = parts.indexOf('embed');
    if (embedIdx !== -1 && parts[embedIdx + 1]) return parts[embedIdx + 1];
    return null;
  } catch {
    return null;
  }
}

class RomanticAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private isPaused = false;
  private isMuted = false;
  private userVolume = 0.7;
  private proposalSoft = false;
  private activePreset: BuiltinPreset = 'doowop';
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private mp3Audio: HTMLAudioElement | null = null;
  private currentTrackId = 'track-doowop';

  private getEffectiveGain(): number {
    if (this.isMuted || this.isPaused) return 0;
    const base = this.userVolume * 0.28;
    return this.proposalSoft ? base * 0.42 : base;
  }

  private getEffectiveHtmlVolume(): number {
    if (this.isMuted || this.isPaused) return 0;
    const base = this.userVolume;
    return this.proposalSoft ? base * 0.35 : base;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.getEffectiveGain();
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private syncGains(): void {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.getEffectiveGain(),
        this.ctx.currentTime,
        0.22
      );
    }
    if (this.mp3Audio) {
      this.mp3Audio.volume = Math.max(0, Math.min(1, this.getEffectiveHtmlVolume()));
    }
  }

  public startTrack(track: MusicTrack): void {
    const isSameTrack = this.currentTrackId === track.id && this.isPlaying;
    this.currentTrackId = track.id;

    if (track.source === 'mp3' && track.url) {
      this.stopBuiltinLoop();
      if (!this.mp3Audio) {
        this.mp3Audio = new Audio();
        this.mp3Audio.loop = true;
      }
      if (!isSameTrack || this.mp3Audio.src !== track.url) {
        this.mp3Audio.src = track.url;
      }
      this.mp3Audio.volume = this.getEffectiveHtmlVolume();
      if (!this.isPaused && !this.isMuted) {
        void this.mp3Audio.play().catch(() => {});
      }
      this.isPlaying = true;
      return;
    }

    // Stop MP3 if switching back to builtin or youtube
    if (this.mp3Audio) {
      this.mp3Audio.pause();
    }

    if (track.source === 'youtube') {
      this.stopBuiltinLoop();
      this.isPlaying = true;
      return;
    }

    const nextPreset = track.builtinPreset || 'doowop';
    if (isSameTrack && this.activePreset === nextPreset) return;
    this.activePreset = nextPreset;
    this.startBuiltinLoop();
  }

  private stopBuiltinLoop(): void {
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }

  private startBuiltinLoop(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.stopBuiltinLoop();
    this.isPlaying = true;
    const pattern = PRESET_PATTERNS[this.activePreset] || PRESET_PATTERNS.doowop;

    const tick = () => {
      if (!this.isPlaying || this.isPaused || this.isMuted || !this.ctx || !this.masterGain) {
        return;
      }
      if (this.ctx.state !== 'running') return;
      const p = PRESET_PATTERNS[this.activePreset] || PRESET_PATTERNS.doowop;
      const beat = p.steps[this.stepIndex % p.steps.length];
      const now = this.ctx.currentTime;

      if (this.stepIndex % 2 === 0) {
        beat.notes.forEach((freq) => {
          this.playWarmTone(freq, now, 0.78, 0.052, p.wave);
        });
        this.playWarmTone(beat.bass, now, 0.45, 0.11, 'sine');
      } else {
        beat.notes.forEach((freq) => {
          this.playWarmTone(freq, now, 0.36, 0.028, 'sine');
        });
      }
      this.playWarmTone(beat.melody, now, 0.56, 0.048, 'sine');
      this.stepIndex += 1;
    };

    tick();
    this.stepTimer = window.setInterval(tick, pattern.stepMs);
  }

  public startMusic(): void {
    if (this.currentTrackId.startsWith('track-')) {
      this.startBuiltinLoop();
    }
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (this.mp3Audio) {
      if (paused) this.mp3Audio.pause();
      else if (!this.isMuted) void this.mp3Audio.play().catch(() => {});
    }
    this.syncGains();
  }

  public setVolume(vol: number): void {
    this.userVolume = Math.max(0, Math.min(1, vol));
    this.syncGains();
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.mp3Audio) {
      if (muted) this.mp3Audio.pause();
      else if (!this.isPaused) void this.mp3Audio.play().catch(() => {});
    }
    this.syncGains();
  }

  public setProposalSoftness(soft: boolean): void {
    this.proposalSoft = soft;
    this.syncGains();
  }

  private playWarmTone(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    type: OscillatorType
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(peakGain, startTime + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  public playDoorChime(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this.playWarmTone(freq, now + i * 0.09, 0.65, 0.09, 'sine');
    });
  }

  public playSoftBoop(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;
    this.playWarmTone(420, now, 0.14, 0.07, 'triangle');
    this.playWarmTone(350, now + 0.06, 0.16, 0.05, 'triangle');
  }

  public playCelebrationChord(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
      this.playWarmTone(freq, now + i * 0.075, 1.35, 0.11, 'sine');
    });
  }

  public playKissSparkle(): void {
    const ctx = this.ensureContext();
    if (!ctx || this.isMuted) return;
    const now = ctx.currentTime;
    [659.25, 783.99, 987.77, 1318.51].forEach((freq, i) => {
      this.playWarmTone(freq, now + i * 0.11, 1.1, 0.08, 'triangle');
    });
  }

  public dispose(): void {
    this.isPlaying = false;
    this.stopBuiltinLoop();
    if (this.mp3Audio) {
      this.mp3Audio.pause();
      this.mp3Audio.src = '';
      this.mp3Audio = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export const romanticAudio = new RomanticAudioEngine();
