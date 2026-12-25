import { GameSettings } from './types';

class ArcadeAudioEngine {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private musicActive = false;
  private currentSettings: GameSettings = {
    soundEnabled: true,
    shootVolume: 0.55,
    explosionVolume: 0.65,
    musicEnabled: true,
    musicVolume: 0.28,
    difficulty: 'medium',
    visualEffects: true,
    speedMultiplier: 1.0,
    practiceSpeed: 1.0,
    practiceFocusWeakKeys: false,
    preferredDurationMinutes: null,
  };

  public syncSettings(settings: GameSettings): void {
    this.currentSettings = settings;
    if (this.musicGain && this.ctx) {
      try {
        const target =
          settings.soundEnabled && settings.musicEnabled && this.musicActive
            ? Math.max(0, Math.min(1, settings.musicVolume))
            : 0;
        this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.03);
      } catch {
        // Ignore AudioParam scheduling errors when context is closed
      }
    }
    if (!settings.soundEnabled || !settings.musicEnabled) {
      this.stopMusic();
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioCtx();
        this.musicGain = null;
        this.noiseBuffer = null;
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {
          // Audio unlocks automatically on next user gesture
        });
      }
      if (!this.musicGain) {
        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.setValueAtTime(
          this.currentSettings.soundEnabled && this.currentSettings.musicEnabled
            ? this.currentSettings.musicVolume
            : 0,
          this.ctx.currentTime
        );
        this.musicGain.connect(this.ctx.destination);
      }
      if (!this.noiseBuffer) {
        const length = Math.floor(this.ctx.sampleRate * 0.45);
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buffer;
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock(): void {
    this.ensureContext();
  }

  public playUiClick(): void {
    if (!this.currentSettings.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const vol = Math.max(0.05, this.currentSettings.shootVolume) * 0.12;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.035);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playGameStart(): void {
    if (!this.currentSettings.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.22, this.currentSettings.shootVolume) * 0.14;
    const notes = [330, 440, 554.37, 659.25];
    notes.forEach((f, idx) => {
      const start = now + idx * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  }

  public playTargetFreeze(): void {
    if (!this.currentSettings.soundEnabled || this.currentSettings.shootVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = this.currentSettings.shootVolume * 0.085;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(1480, now + 0.06);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playLaserShot(combo = 0): void {
    if (!this.currentSettings.soundEnabled || this.currentSettings.shootVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = this.currentSettings.shootVolume;
    const pitchBoost = Math.min(280, combo * 16);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(760 + pitchBoost, now);
    osc.frequency.exponentialRampToValueAtTime(165, now + 0.085);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900 + pitchBoost, now);
    filter.Q.setValueAtTime(1.8, now);

    gain.gain.setValueAtTime(0.14 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);

    const snap = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snap.type = 'triangle';
    snap.frequency.setValueAtTime(1320 + pitchBoost * 0.6, now);
    snap.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    snapGain.gain.setValueAtTime(0.08 * vol, now);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    snap.connect(snapGain);
    snapGain.connect(ctx.destination);
    snap.start(now);
    snap.stop(now + 0.035);
  }

  public playError(): void {
    if (!this.currentSettings.soundEnabled || this.currentSettings.shootVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = this.currentSettings.shootVolume;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.11);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);

    gain.gain.setValueAtTime(0.09 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playExplosion(size: 'normal' | 'boss' = 'normal'): void {
    if (!this.currentSettings.soundEnabled || this.currentSettings.explosionVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = this.currentSettings.explosionVolume;
    const dur = size === 'boss' ? 0.65 : 0.32;

    const boom = ctx.createOscillator();
    const boomGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(size === 'boss' ? 115 : 155, now);
    boom.frequency.exponentialRampToValueAtTime(28, now + dur);

    boomGain.gain.setValueAtTime((size === 'boss' ? 0.32 : 0.22) * vol, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    boom.connect(boomGain);
    boomGain.connect(ctx.destination);
    boom.start(now);
    boom.stop(now + dur + 0.02);

    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(size === 'boss' ? 2400 : 1850, now);
      filter.frequency.exponentialRampToValueAtTime(160, now + dur);

      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime((size === 'boss' ? 0.26 : 0.18) * vol, now);
      nGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ctx.destination);
      noise.start(now);
      noise.stop(now + dur + 0.02);
    }
  }

  public playDamage(): void {
    if (!this.currentSettings.soundEnabled || this.currentSettings.explosionVolume <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const vol = this.currentSettings.explosionVolume;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.linearRampToValueAtTime(75, now + 0.28);

    gain.gain.setValueAtTime(0.18 * vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(720, now);

    osc.connect(lp);
    lp.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playVictory(): void {
    if (!this.currentSettings.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.25, this.currentSettings.explosionVolume) * 0.16;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, idx) => {
      const start = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, start);
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  public playGameOver(): void {
    if (!this.currentSettings.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const vol = Math.max(0.25, this.currentSettings.explosionVolume) * 0.15;
    const notes = [330, 293.66, 246.94, 196];
    notes.forEach((f, idx) => {
      const start = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, start);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, start);
      gain.gain.setValueAtTime(vol, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  public startMusic(): void {
    if (
      this.musicActive ||
      !this.currentSettings.soundEnabled ||
      !this.currentSettings.musicEnabled ||
      this.currentSettings.musicVolume <= 0.01
    ) {
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.musicGain) return;

    this.stopMusic();
    this.musicActive = true;
    this.musicGain.gain.setTargetAtTime(this.currentSettings.musicVolume, ctx.currentTime, 0.05);

    const bassSeq = [55, 55, 65.41, 55, 49, 49, 55, 61.74];
    const arpSeq = [220, 261.63, 329.63, 392, 329.63, 261.63, 293.66, 392];

    const tick = () => {
      if (
        !this.musicActive ||
        !this.ctx ||
        !this.musicGain ||
        !this.currentSettings.soundEnabled ||
        !this.currentSettings.musicEnabled ||
        this.currentSettings.musicVolume <= 0.01
      ) {
        this.stopMusic();
        return;
      }

      const now = this.ctx.currentTime;
      const step = this.musicStep++;

      const bass = this.ctx.createOscillator();
      const bFilter = this.ctx.createBiquadFilter();
      const bGain = this.ctx.createGain();
      bass.type = 'sawtooth';
      bass.frequency.setValueAtTime(bassSeq[step % bassSeq.length], now);
      bFilter.type = 'lowpass';
      bFilter.frequency.setValueAtTime(240, now);
      bFilter.frequency.exponentialRampToValueAtTime(110, now + 0.19);
      bGain.gain.setValueAtTime(0.08, now);
      bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
      bass.connect(bFilter);
      bFilter.connect(bGain);
      bGain.connect(this.musicGain);
      bass.start(now);
      bass.stop(now + 0.22);

      if (step % 2 === 0) {
        const arp = this.ctx.createOscillator();
        const aGain = this.ctx.createGain();
        arp.type = 'triangle';
        arp.frequency.setValueAtTime(arpSeq[(step / 2) % arpSeq.length], now);
        aGain.gain.setValueAtTime(0.045, now);
        aGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        arp.connect(aGain);
        aGain.connect(this.musicGain);
        arp.start(now);
        arp.stop(now + 0.3);
      }
    };

    tick();
    this.musicTimer = window.setInterval(tick, 225);
  }

  public stopMusic(): void {
    this.musicActive = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    if (this.musicGain && this.ctx) {
      try {
        this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
      } catch {
        // Ignore when context is closing
      }
    }
  }
}

export const arcadeAudio = new ArcadeAudioEngine();
