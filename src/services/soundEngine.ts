import { SoundProfile } from '../types';

class MechanicalSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay rejection before user gesture
      });
    }
    if (!this.noiseBuffer && this.ctx) {
      const length = Math.floor(this.ctx.sampleRate * 0.04);
      const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (length * 0.25));
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public playButtonClick(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0.01) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.028);

    gain.gain.setValueAtTime(0.045 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  public playCountdownTick(volume: number, isGo = false): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0.01) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = isGo ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(isGo ? 880 : 440, now);
    if (isGo) {
      osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.14);
    }

    const dur = isGo ? 0.22 : 0.09;
    gain.gain.setValueAtTime((isGo ? 0.11 : 0.075) * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  public playKeystroke(profile: SoundProfile, volume: number, isSpace = false): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0.01) return;

    const now = ctx.currentTime;
    const gainValue = Math.min(1, Math.max(0, volume));

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    const baseFreq =
      profile === 'tactile'
        ? isSpace
          ? 190
          : 320
        : profile === 'thocky'
        ? isSpace
          ? 110
          : 165
        : isSpace
        ? 220
        : 260;
    const pitchJitter = 1 + (Math.random() - 0.5) * 0.08;

    osc.type = profile === 'tactile' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(45, baseFreq * 0.42), now + 0.038);

    const oscPeak = (profile === 'soft' ? 0.07 : 0.14) * gainValue;
    oscGain.gain.setValueAtTime(oscPeak, now);
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.05);

    if (this.noiseBuffer && profile !== 'soft') {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(profile === 'tactile' ? 2800 : 1100, now);
      filter.Q.setValueAtTime(profile === 'tactile' ? 2.2 : 1.4, now);

      const noiseGain = ctx.createGain();
      const noisePeak = (profile === 'tactile' ? 0.12 : 0.08) * gainValue;
      noiseGain.gain.setValueAtTime(noisePeak, now);
      noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

      noise.connect(filter);
      filter.connect(noiseGain);
      noiseGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + 0.03);
    }
  }

  public playError(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0.01) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.09);

    gain.gain.setValueAtTime(0.085 * volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, now);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playComplete(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0.01) return;

    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.09 * volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });
  }

  public playAchievement(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0.01) return;

    const now = ctx.currentTime;
    const notes = [587.33, 739.99, 880.0, 1174.66];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.1 * volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.38);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  }

  public playLevelUp(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0.01) return;

    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.11 * volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.48);
    });
  }

  public playFail(volume: number): void {
    const ctx = this.ensureContext();
    if (!ctx || volume <= 0.01) return;

    const now = ctx.currentTime;
    const notes = [240, 175];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.11 * volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.27);
    });
  }
}

export const soundEngine = new MechanicalSoundEngine();
