// Real-time Web Audio Synthesizer Engine for 30-second track previews
// Produces distinct musical loops per track seed & genre BPM with live waveform analyzer data.

export interface PreviewTrackMeta {
  id: string;
  title: string;
  artistName: string;
  bpm: number;
  seed: number;
  durationSec: number;
}

class MusicPreviewEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private schedulerId: number | null = null;
  private tickId: number | null = null;
  private startedAt = 0;
  private pausedOffset = 0;
  private currentVolume = 0.72;
  private currentTrack: PreviewTrackMeta | null = null;
  private playing = false;
  private nextStepTime = 0;
  private stepCount = 0;
  private readonly maxPreviewSec = 30;
  private onStateChange?: (state: {
    playing: boolean;
    elapsed: number;
    duration: number;
    ended?: boolean;
  }) => void;

  public subscribe(
    cb: (state: { playing: boolean; elapsed: number; duration: number; ended?: boolean }) => void
  ) {
    this.onStateChange = cb;
  }

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.currentVolume;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.8;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public getAnalyser(): AnalyserNode | null {
    return this.analyser;
  }

  public setVolume(vol: number) {
    this.currentVolume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.currentVolume, this.ctx.currentTime, 0.02);
    }
  }

  public getVolume(): number {
    return this.currentVolume;
  }

  public play(track: PreviewTrackMeta, startFrom = 0) {
    const isSame = this.currentTrack?.id === track.id;
    this.stopTimers();
    this.ensureContext();
    if (!this.ctx || !this.masterGain) return;

    this.currentTrack = track;
    this.pausedOffset = isSame && startFrom === 0 ? Math.min(this.pausedOffset, this.maxPreviewSec - 0.5) : startFrom;
    this.startedAt = this.ctx.currentTime - this.pausedOffset;
    this.nextStepTime = this.ctx.currentTime + 0.04;
    this.stepCount = Math.floor(this.pausedOffset * ((track.bpm || 118) / 30));
    this.playing = true;

    const stepDur = 60 / Math.max(70, Math.min(165, track.bpm || 118)) / 2;

    this.schedulerId = window.setInterval(() => {
      if (!this.ctx || !this.masterGain || !this.playing || !this.currentTrack) return;
      while (this.nextStepTime < this.ctx.currentTime + 0.14) {
        this.scheduleStep(this.stepCount, this.nextStepTime, stepDur, this.currentTrack.seed);
        this.nextStepTime += stepDur;
        this.stepCount += 1;
      }
    }, 45);

    this.tickId = window.setInterval(() => {
      if (!this.ctx || !this.playing) return;
      const elapsed = this.ctx.currentTime - this.startedAt;
      if (elapsed >= this.maxPreviewSec) {
        this.pausedOffset = 0;
        this.playing = false;
        this.stopTimers();
        this.onStateChange?.({ playing: false, elapsed: this.maxPreviewSec, duration: this.maxPreviewSec, ended: true });
        return;
      }
      this.onStateChange?.({ playing: true, elapsed, duration: this.maxPreviewSec });
    }, 80);

    this.onStateChange?.({ playing: true, elapsed: this.pausedOffset, duration: this.maxPreviewSec });
  }

  public pause() {
    if (!this.playing) return;
    if (this.ctx) {
      this.pausedOffset = Math.min(this.maxPreviewSec, Math.max(0, this.ctx.currentTime - this.startedAt));
    }
    this.playing = false;
    this.stopTimers();
    this.onStateChange?.({ playing: false, elapsed: this.pausedOffset, duration: this.maxPreviewSec });
  }

  public seek(sec: number) {
    if (!this.currentTrack) return;
    const clamped = Math.max(0, Math.min(this.maxPreviewSec, sec));
    this.pausedOffset = clamped;
    if (this.playing) {
      this.play(this.currentTrack, clamped);
    } else {
      this.onStateChange?.({ playing: false, elapsed: clamped, duration: this.maxPreviewSec });
    }
  }

  public stop() {
    this.playing = false;
    this.pausedOffset = 0;
    this.stopTimers();
    this.onStateChange?.({ playing: false, elapsed: 0, duration: this.maxPreviewSec });
  }

  private stopTimers() {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    if (this.tickId !== null) {
      window.clearInterval(this.tickId);
      this.tickId = null;
    }
  }

  private scheduleStep(step: number, time: number, stepDur: number, seed: number) {
    if (!this.ctx || !this.masterGain) return;
    const roots = [110, 123.47, 130.81, 146.83, 164.81, 174.61, 196];
    const root = roots[Math.abs(Math.floor(seed)) % roots.length];
    const progressions = [
      [1, 1.25, 1.5, 1.122],
      [1, 1.189, 1.498, 1.335],
      [1, 1.498, 1.189, 1.335],
      [1, 1.335, 1.498, 1.25],
    ];
    const ratios = progressions[Math.abs(Math.floor(seed / 3)) % progressions.length];
    const chord = ratios[Math.floor(step / 8) % ratios.length];
    const baseFreq = root * chord;

    // Kick drum on even eighth notes
    if (step % 2 === 0) {
      const kickOsc = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();
      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(145, time);
      kickOsc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
      kickGain.gain.setValueAtTime(0.32, time);
      kickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.19);
      kickOsc.connect(kickGain);
      kickGain.connect(this.masterGain);
      kickOsc.start(time);
      kickOsc.stop(time + 0.21);
    }

    // Bass groove
    if (step % 2 === 0 || step % 8 === 7) {
      const bassOsc = this.ctx.createOscillator();
      const bassFilter = this.ctx.createBiquadFilter();
      const bassGain = this.ctx.createGain();
      bassOsc.type = 'sawtooth';
      bassOsc.frequency.setValueAtTime(baseFreq, time);
      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(420, time);
      bassGain.gain.setValueAtTime(0.14, time);
      bassGain.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 1.4);
      bassOsc.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(this.masterGain);
      bassOsc.start(time);
      bassOsc.stop(time + stepDur * 1.5);
    }

    // Lush chord pad at bar start
    if (step % 8 === 0) {
      const intervals = [2, 2.5, 3];
      for (const mult of intervals) {
        const padOsc = this.ctx.createOscillator();
        const padFilter = this.ctx.createBiquadFilter();
        const padGain = this.ctx.createGain();
        padOsc.type = 'triangle';
        padOsc.frequency.setValueAtTime(baseFreq * mult, time);
        padFilter.type = 'lowpass';
        padFilter.frequency.setValueAtTime(1200, time);
        padGain.gain.setValueAtTime(0.001, time);
        padGain.gain.linearRampToValueAtTime(0.06, time + 0.25);
        padGain.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 7.8);
        padOsc.connect(padFilter);
        padFilter.connect(padGain);
        padGain.connect(this.masterGain);
        padOsc.start(time);
        padOsc.stop(time + stepDur * 8);
      }
    }

    // Melodic synth lead / pluck
    const pattern = [0, 1, 2, 1, 3, 2, 1, 2];
    const scale = [2, 2.245, 2.5, 3, 4];
    const noteIdx = (pattern[step % 8] + (seed % 2)) % scale.length;
    const arpOsc = this.ctx.createOscillator();
    const arpGain = this.ctx.createGain();
    arpOsc.type = seed % 2 === 0 ? 'sine' : 'triangle';
    arpOsc.frequency.setValueAtTime(baseFreq * scale[noteIdx], time);
    arpGain.gain.setValueAtTime(0.08, time);
    arpGain.gain.exponentialRampToValueAtTime(0.001, time + stepDur * 0.9);
    arpOsc.connect(arpGain);
    arpGain.connect(this.masterGain);
    arpOsc.start(time);
    arpOsc.stop(time + stepDur);
  }
}

export const previewEngine = new MusicPreviewEngine();
