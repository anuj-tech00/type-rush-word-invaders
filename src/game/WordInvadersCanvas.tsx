import React, { useEffect, useRef, useState } from 'react';
import {
  Heart,
  Infinity as InfinityIcon,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Volume2,
  VolumeX,
  Home,
  Crosshair,
  Snowflake,
  Clock,
} from 'lucide-react';
import {
  GameLaunchConfig,
  GameSessionRecord,
  GameSettings,
  HudSnapshot,
  KeyStatRecord,
} from './types';
import { pickWord } from './wordBanks';
import { arcadeAudio } from './audioEngine';
import { formatClockTimer, formatSecondsCompact } from './storage';

interface WordInvadersCanvasProps {
  config: GameLaunchConfig;
  settings: GameSettings;
  weakKeys: string[];
  onToggleSound: () => void;
  onFinishRun: (
    record: GameSessionRecord,
    keyDelta: Record<string, KeyStatRecord>,
    bonusXp: number
  ) => void;
  onExitToMenu: () => void;
  onRestart: () => void;
}

interface FallingWord {
  id: number;
  text: string;
  x: number; // center x
  y: number;
  speed: number;
  typedCount: number;
  wrongInput: string;
  width: number;
  height: number;
  shakeTimer: number;
  hitFlash: number;
  freezeFlash: number;
  isFrozen: boolean;
  isBossWord: boolean;
  spawnAnim: number;
}

interface LaserBolt {
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
  color: string;
  isSalvo: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  glow: boolean;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  subText?: string;
  color: string;
  life: number;
  maxLife: number;
}

interface Star {
  x: number; // 0..1 normalized
  y: number; // 0..1 normalized
  size: number;
  speed: number;
  alpha: number;
  tint: string;
}

function createStarfield(): Star[] {
  const tints = ['#e2e8f0', '#bae6fd', '#ddd6fe', '#f8fafc', '#93c5fd'];
  const stars: Star[] = [];
  for (let i = 0; i < 150; i++) {
    const layer = i < 75 ? 0 : i < 120 ? 1 : 2;
    stars.push({
      x: Math.random(),
      y: Math.random(),
      size: layer === 0 ? 1.0 : layer === 1 ? 1.6 : 2.4,
      speed: layer === 0 ? 11 : layer === 1 ? 26 : 52,
      alpha:
        layer === 0
          ? 0.3 + Math.random() * 0.3
          : layer === 1
          ? 0.52 + Math.random() * 0.32
          : 0.78 + Math.random() * 0.22,
      tint: tints[i % tints.length],
    });
  }
  return stars;
}

function getComboMultiplier(combo: number): number {
  if (combo >= 15) return 5;
  if (combo >= 10) return 4;
  if (combo >= 6) return 3;
  if (combo >= 3) return 2;
  return 1;
}

function getModeLabel(config: GameLaunchConfig): string {
  const durTag =
    config.durationSeconds && config.durationSeconds > 0
      ? ` · ${Math.round(config.durationSeconds / 60)}m`
      : '';
  if (config.mode === 'campaign' && config.campaignLevel) {
    return `Sector ${String(config.campaignLevel.id).padStart(2, '0')} · ${config.campaignLevel.name}`;
  }
  if (config.mode === 'boss' && config.boss) {
    return `Boss · ${config.boss.name}`;
  }
  if (config.mode === 'time-attack') {
    return config.durationSeconds && config.durationSeconds > 0
      ? `Time Attack · ${formatClockTimer(config.durationSeconds)}`
      : 'Time Attack · Unlimited';
  }
  if (config.mode === 'practice') {
    return `Practice · ${config.difficulty.toUpperCase()}${durTag}`;
  }
  return `Survival · ${config.difficulty.toUpperCase()}${durTag}`;
}

export const WordInvadersCanvas: React.FC<WordInvadersCanvasProps> = ({
  config,
  settings,
  weakKeys,
  onToggleSound,
  onFinishRun,
  onExitToMenu,
  onRestart,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const settingsRef = useRef(settings);
  const weakKeysRef = useRef(weakKeys);
  const finalizedRef = useRef(false);

  useEffect(() => {
    settingsRef.current = settings;
    arcadeAudio.syncSettings(settings);
  }, [settings]);

  useEffect(() => {
    weakKeysRef.current = weakKeys;
  }, [weakKeys]);

  const configuredDurationSeconds =
    typeof config.durationSeconds === 'number' &&
    Number.isFinite(config.durationSeconds) &&
    config.durationSeconds > 0
      ? Math.round(config.durationSeconds)
      : undefined;

  const initialMaxLives = config.mode === 'practice' ? 99 : 3;
  const initialLevelLabel =
    config.mode === 'campaign' && config.campaignLevel
      ? `SECTOR ${String(config.campaignLevel.id).padStart(2, '0')}`
      : config.mode === 'boss'
      ? 'BOSS BATTLE'
      : config.mode === 'time-attack'
      ? 'TIME ATTACK'
      : config.mode === 'practice'
      ? 'PRACTICE'
      : 'WAVE 1';

  const [hud, setHud] = useState<HudSnapshot>({
    score: 0,
    wpm: 0,
    accuracy: 100,
    lives: initialMaxLives,
    maxLives: initialMaxLives,
    levelLabel: initialLevelLabel,
    combo: 0,
    multiplier: 1,
    wordsDestroyed: 0,
    wordsTarget: config.campaignLevel?.wordsRequired,
    elapsedSeconds: 0,
    remainingSeconds: configuredDurationSeconds,
    durationTotalSeconds: configuredDurationSeconds,
    bossHp: config.boss?.maxHp,
    bossMaxHp: config.boss?.maxHp,
    bossName: config.boss?.name,
    isPaused: false,
  });

  const togglePauseRef = useRef<() => void>(() => {});
  const finishEarlyRef = useRef<() => void>(() => {});

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    finalizedRef.current = false;
    arcadeAudio.unlock();
    arcadeAudio.playGameStart();
    arcadeAudio.startMusic();

    let width = Math.max(320, container.clientWidth);
    let height = Math.max(420, container.clientHeight);
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      width = Math.max(320, container.clientWidth);
      height = Math.max(420, container.clientHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    // Simulation state strictly outside React render cycle
    const stars = createStarfield();
    let words: FallingWord[] = [];
    let lasers: LaserBolt[] = [];
    let particles: Particle[] = [];
    let shockwaves: Shockwave[] = [];
    let floaters: FloatingText[] = [];

    let nextWordId = 1;
    let lockedWordId: number | null = null;
    let isPaused = false;
    let isEnding = false;
    let bossDeathTimer = 0;

    let elapsedPlaySeconds = 0;
    let spawnCooldown = 0.55;
    let score = 0;
    let wordsDestroyed = 0;
    let totalCorrectChars = 0;
    let totalMistakes = 0;
    let totalTypedAttempts = 0;
    let combo = 0;
    let highestCombo = 0;
    let lives = initialMaxLives;
    let wave = 1;
    let bossHp = config.boss?.maxHp ?? 0;
    let bossHitFlash = 0;
    let bossX = width * 0.5;
    let bossDefeatedSequence = false;
    let cannonSide = 1;

    // Ship physics & feedback
    let shipAngle = 0;
    let shipRecoil = 0;
    let shieldFlash = 0;
    let errorEdgeFlash = 0;
    let shakeIntensity = 0;
    let muzzleFlash = 0;
    let hudSyncTimer = 0;

    // Per-key real telemetry delta
    const keyDelta: Record<string, KeyStatRecord> = {};
    const recordKey = (expected: string, typed: string, hit: boolean) => {
      const k = expected.toLowerCase();
      if (!/^[a-z]$/.test(k)) return;
      if (!keyDelta[k]) {
        keyDelta[k] = { attempts: 0, hits: 0, misses: 0, confusedWith: {} };
      }
      keyDelta[k].attempts += 1;
      if (hit) {
        keyDelta[k].hits += 1;
      } else {
        keyDelta[k].misses += 1;
        const t = typed.toLowerCase();
        if (/^[a-z]$/.test(t)) {
          keyDelta[k].confusedWith[t] = (keyDelta[k].confusedWith[t] ?? 0) + 1;
        }
      }
    };

    const getShipPos = () => ({ x: width * 0.5, y: height - 66 });
    const getDefenseLineY = () => height - 118;

    const getSpeedMult = (): number => {
      if (config.mode === 'practice') {
        return Math.max(0.5, Math.min(2.0, config.practiceSpeed ?? settingsRef.current.practiceSpeed ?? 1));
      }
      return Math.max(0.6, Math.min(1.8, config.speedMultiplier ?? settingsRef.current.speedMultiplier ?? 1));
    };

    const getDifficultySpeedBase = (): number => {
      if (config.mode === 'campaign' && config.campaignLevel) {
        return config.campaignLevel.baseSpeed;
      }
      if (config.mode === 'boss' && config.boss) {
        return config.boss.wordSpeed;
      }
      if (config.mode === 'practice') {
        return config.difficulty === 'easy' ? 46 : config.difficulty === 'hard' ? 76 : 60;
      }
      if (config.mode === 'time-attack') {
        return config.difficulty === 'easy' ? 54 : config.difficulty === 'hard' ? 88 : 70;
      }
      return config.difficulty === 'easy' ? 48 : config.difficulty === 'hard' ? 82 : 64;
    };

    const getSpawnIntervalSec = (): number => {
      const mult = getSpeedMult();
      if (config.mode === 'campaign' && config.campaignLevel) {
        const progressRatio = Math.min(1, wordsDestroyed / config.campaignLevel.wordsRequired);
        return Math.max(
          0.9,
          ((config.campaignLevel.spawnIntervalMs / 1000) * (1 - progressRatio * 0.22)) / Math.sqrt(mult)
        );
      }
      if (config.mode === 'boss' && config.boss) {
        return Math.max(1.4, config.boss.spawnIntervalMs / 1000 / Math.sqrt(mult));
      }
      if (config.mode === 'practice') {
        const base = config.difficulty === 'easy' ? 2.25 : config.difficulty === 'hard' ? 1.65 : 1.95;
        return Math.max(0.95, base / Math.sqrt(mult));
      }
      if (config.mode === 'time-attack') {
        const ramp = Math.min(0.7, elapsedPlaySeconds * 0.0045);
        return Math.max(0.85, (1.9 - ramp) / Math.sqrt(mult));
      }
      const diffBase = config.difficulty === 'easy' ? 2.25 : config.difficulty === 'hard' ? 1.6 : 1.9;
      return Math.max(0.82, (diffBase - (wave - 1) * 0.13) / Math.sqrt(mult));
    };

    const getMaxActiveWords = (): number => {
      if (config.mode === 'campaign' && config.campaignLevel) {
        return config.campaignLevel.maxActiveWords;
      }
      if (config.mode === 'boss') return 4;
      if (config.mode === 'practice') {
        return config.difficulty === 'easy' ? 4 : config.difficulty === 'hard' ? 6 : 5;
      }
      if (config.mode === 'time-attack') {
        return config.difficulty === 'easy' ? 5 : config.difficulty === 'hard' ? 7 : 6;
      }
      const baseMax = config.difficulty === 'easy' ? 4 : config.difficulty === 'hard' ? 6 : 5;
      return Math.min(8, baseMax + Math.floor((wave - 1) / 2));
    };

    const spawnExplosion = (x: number, y: number, color: string, scale = 1) => {
      const fx = settingsRef.current.visualEffects;
      shockwaves.push({
        x,
        y,
        radius: 8 * scale,
        maxRadius: (fx ? 78 : 46) * scale,
        life: 0,
        maxLife: 0.44 * (scale > 1.2 ? 1.3 : 1),
        color,
      });
      if (fx) {
        shockwaves.push({
          x,
          y,
          radius: 4 * scale,
          maxRadius: 48 * scale,
          life: 0,
          maxLife: 0.28,
          color: '#f8fafc',
        });
      }

      const count = fx ? Math.round(28 * scale) : Math.round(11 * scale);
      const palette = [color, '#f8fafc', '#38bdf8', '#a855f7', '#fbbf24'];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.38;
        const speed = (65 + Math.random() * 230) * scale;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.34 + Math.random() * 0.46,
          size: (2 + Math.random() * 3.8) * Math.min(1.45, scale),
          color: palette[Math.floor(Math.random() * palette.length)],
          glow: fx,
        });
      }

      if (fx) {
        shakeIntensity = Math.max(shakeIntensity, 5.5 * Math.min(2, scale));
      }
    };

    const spawnHitSpark = (x: number, y: number, color: string) => {
      const count = settingsRef.current.visualEffects ? 9 : 4;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 135;
        particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 0.16 + Math.random() * 0.2,
          size: 1.8 + Math.random() * 1.9,
          color,
          glow: settingsRef.current.visualEffects,
        });
      }
    };

    const computePodDimensions = (text: string) => {
      ctx.save();
      ctx.font = '600 17px "JetBrains Mono", ui-monospace, monospace';
      const tw = ctx.measureText(text).width;
      ctx.restore();
      return {
        width: Math.max(80, Math.ceil(tw + 32)),
        height: 38,
      };
    };

    const spawnWord = () => {
      if (words.length >= getMaxActiveWords()) return;
      if (config.mode === 'boss' && bossDefeatedSequence) return;

      const isBoss = config.mode === 'boss';
      const focusKeys =
        config.mode === 'practice' && config.practiceFocusWeakKeys ? weakKeysRef.current : undefined;
      const text = pickWord(
        config.difficulty,
        words.map((w) => w.text),
        { isBoss, focusKeys }
      );
      const dims = computePodDimensions(text);
      const margin = 28;
      const minX = margin + dims.width * 0.5;
      const maxX = Math.max(minX + 10, width - margin - dims.width * 0.5);
      const startY = isBoss ? 202 : 94;

      // Best-candidate spacing: never stack on top of existing words even when crowded
      let chosenX = minX + Math.random() * (maxX - minX);
      let bestMinClearance = -Infinity;

      for (let attempt = 0; attempt < 24; attempt++) {
        const candidateX = minX + Math.random() * (maxX - minX);
        if (words.length === 0) {
          chosenX = candidateX;
          break;
        }
        let minClearance = Infinity;
        let overlaps = false;
        for (const w of words) {
          const dx = Math.abs(w.x - candidateX);
          const dy = Math.abs(w.y - startY);
          const reqX = (w.width + dims.width) * 0.5 + 26;
          const clearance = dy < 92 ? dx - reqX : dx + dy * 0.6;
          if (clearance < minClearance) minClearance = clearance;
          if (dx < reqX && dy < 84) {
            overlaps = true;
          }
        }
        if (!overlaps) {
          chosenX = candidateX;
          break;
        }
        if (minClearance > bestMinClearance) {
          bestMinClearance = minClearance;
          chosenX = candidateX;
        }
      }

      const scaleH = Math.max(0.75, Math.min(1.25, height / 760));
      const baseSpeed = getDifficultySpeedBase() * getSpeedMult() * scaleH;
      const progressionBoost =
        config.mode === 'survival'
          ? 1 + Math.min(0.85, (wave - 1) * 0.085)
          : config.mode === 'time-attack'
          ? 1 + Math.min(0.55, elapsedPlaySeconds * 0.0022)
          : 1;
      const jitter = 0.9 + Math.random() * 0.2;

      words.push({
        id: nextWordId++,
        text,
        x: chosenX,
        y: startY,
        speed: baseSpeed * progressionBoost * jitter,
        typedCount: 0,
        wrongInput: '',
        width: dims.width,
        height: dims.height,
        shakeTimer: 0,
        hitFlash: 0,
        freezeFlash: 0,
        isFrozen: false,
        isBossWord: isBoss,
        spawnAnim: 0,
      });
    };

    const releaseWord = (word: FallingWord | undefined) => {
      if (!word) return;
      word.isFrozen = false;
      word.wrongInput = '';
    };

    const getWpmAndAcc = () => {
      const mins = Math.max(elapsedPlaySeconds, 1) / 60;
      const wpm = elapsedPlaySeconds < 1.2 ? 0 : Math.max(0, Math.round(totalCorrectChars / 5 / mins));
      const accuracy =
        totalTypedAttempts === 0
          ? 100
          : Math.max(0, Math.min(100, Math.round((totalCorrectChars / totalTypedAttempts) * 100)));
      return { wpm, accuracy };
    };

    const getRemainingSeconds = (): number | undefined => {
      if (configuredDurationSeconds === undefined) return undefined;
      return Math.max(0, configuredDurationSeconds - elapsedPlaySeconds);
    };

    const pushHud = (forcePaused?: boolean) => {
      const { wpm, accuracy } = getWpmAndAcc();
      const locked = words.find((w) => w.id === lockedWordId);
      const rem = getRemainingSeconds();
      const levelLabel =
        config.mode === 'campaign' && config.campaignLevel
          ? `SECTOR ${String(config.campaignLevel.id).padStart(2, '0')}`
          : config.mode === 'boss'
          ? 'BOSS BATTLE'
          : config.mode === 'time-attack'
          ? 'TIME ATTACK'
          : config.mode === 'practice'
          ? 'PRACTICE'
          : `WAVE ${wave}`;

      setHud({
        score,
        wpm,
        accuracy,
        lives,
        maxLives: initialMaxLives,
        levelLabel,
        combo,
        multiplier: getComboMultiplier(combo),
        wordsDestroyed,
        wordsTarget: config.campaignLevel?.wordsRequired,
        elapsedSeconds: Math.floor(elapsedPlaySeconds),
        remainingSeconds: rem !== undefined ? Math.max(0, Math.ceil(rem)) : undefined,
        durationTotalSeconds: configuredDurationSeconds,
        bossHp: config.mode === 'boss' ? Math.max(0, bossHp) : undefined,
        bossMaxHp: config.boss?.maxHp,
        bossName: config.boss?.name,
        isPaused: forcePaused !== undefined ? forcePaused : isPaused,
        lockedWord: locked?.text,
        isLockedFrozen: locked?.isFrozen ?? false,
        typedPrefix: locked ? locked.text.slice(0, locked.typedCount) : undefined,
        wrongInput: locked?.wrongInput || undefined,
        hasMistake: locked ? locked.wrongInput.length > 0 : false,
      });
    };

    const finalizeRun = (victory: boolean) => {
      if (finalizedRef.current) return;
      finalizedRef.current = true;
      isEnding = true;
      arcadeAudio.stopMusic();

      if (victory) {
        arcadeAudio.playVictory();
      } else {
        arcadeAudio.playGameOver();
      }

      const { wpm, accuracy } = getWpmAndAcc();
      const baseXp = Math.round(wordsDestroyed * 8 + wpm * 1.1 + highestCombo * 4);
      const bonusXp = victory
        ? config.mode === 'campaign' && config.campaignLevel
          ? config.campaignLevel.xpReward
          : config.mode === 'boss' && config.boss
          ? config.boss.xpReward
          : config.mode === 'time-attack'
          ? 120
          : 0
        : 0;

      const record: GameSessionRecord = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        timestamp: Date.now(),
        mode: config.mode,
        label: getModeLabel(config),
        difficulty: config.difficulty,
        victory,
        score,
        wpm,
        accuracy,
        wordsDestroyed,
        totalCharsTyped: totalTypedAttempts,
        correctChars: totalCorrectChars,
        incorrectChars: totalMistakes,
        mistakes: totalMistakes,
        highestCombo,
        survivalSeconds: Math.max(1, Math.round(elapsedPlaySeconds)),
        configuredDurationSeconds: configuredDurationSeconds ?? null,
        xpEarned: Math.max(10, baseXp),
        campaignLevelId: config.campaignLevel?.id,
        bossId: config.boss?.id,
      };

      onFinishRun(record, keyDelta, bonusXp);
    };

    const setPausedState = (next: boolean) => {
      if (isEnding || finalizedRef.current) return;
      isPaused = next;
      if (next) {
        arcadeAudio.stopMusic();
      } else {
        arcadeAudio.unlock();
        arcadeAudio.startMusic();
      }
      pushHud(next);
    };

    togglePauseRef.current = () => {
      arcadeAudio.playUiClick();
      setPausedState(!isPaused);
    };

    finishEarlyRef.current = () => {
      arcadeAudio.playUiClick();
      finalizeRun(true);
    };

    const handleWordDestroyed = (word: FallingWord) => {
      words = words.filter((w) => w.id !== word.id);
      if (lockedWordId === word.id) lockedWordId = null;

      wordsDestroyed += 1;
      combo += 1;
      if (combo > highestCombo) highestCombo = combo;
      const mult = getComboMultiplier(combo);
      const wordPoints = word.text.length * 15 * mult;
      score += wordPoints;

      if (config.mode === 'survival') {
        const nextWave = 1 + Math.floor(wordsDestroyed / 8);
        if (nextWave > wave) {
          wave = nextWave;
          floaters.push({
            x: width * 0.5,
            y: height * 0.36,
            vy: -24,
            text: `WAVE ${wave}`,
            subText: 'SPEED INCREASING',
            color: '#c4b5fd',
            life: 0,
            maxLife: 1.5,
          });
        }
      }

      spawnExplosion(
        word.x,
        word.y,
        word.isBossWord ? config.boss?.accentColor ?? '#a855f7' : mult >= 3 ? '#38bdf8' : '#8b5cf6',
        word.isBossWord ? 1.32 : 1.05
      );
      arcadeAudio.playExplosion('normal');

      floaters.push({
        x: word.x,
        y: word.y - 12,
        vy: -54,
        text: `+${wordPoints}`,
        subText: mult > 1 ? `COMBO ×${mult}` : undefined,
        color: mult >= 3 ? '#7dd3fc' : '#e2e8f0',
        life: 0,
        maxLife: 0.98,
      });

      if (config.mode === 'campaign' && config.campaignLevel) {
        if (wordsDestroyed >= config.campaignLevel.wordsRequired) {
          finalizeRun(true);
          return;
        }
      }

      if (config.mode === 'boss' && config.boss) {
        bossHp -= 1;
        bossHitFlash = 0.25;
        const ship = getShipPos();
        lasers.push({
          x: word.x,
          y: word.y,
          startX: word.x,
          startY: word.y,
          targetX: bossX,
          targetY: 132,
          progress: 0,
          duration: 0.22,
          color: config.boss.accentColor,
          isSalvo: true,
        });
        lasers.push({
          x: ship.x,
          y: ship.y - 24,
          startX: ship.x,
          startY: ship.y - 24,
          targetX: bossX + (Math.random() - 0.5) * 60,
          targetY: 136,
          progress: 0,
          duration: 0.24,
          color: '#38bdf8',
          isSalvo: true,
        });

        if (bossHp <= 0 && !bossDefeatedSequence) {
          bossDefeatedSequence = true;
          bossDeathTimer = 1.35;
          words = [];
          lockedWordId = null;
          score += 500;
          arcadeAudio.playExplosion('boss');
          spawnExplosion(bossX, 134, config.boss.accentColor, 1.9);
          pushHud();
          return;
        }
      }

      pushHud();
    };

    const fireLaserAt = (word: FallingWord, color: string) => {
      const ship = getShipPos();
      cannonSide *= -1;
      const muzzleX = ship.x + cannonSide * 18;
      const muzzleY = ship.y - 16;
      shipRecoil = 1;
      muzzleFlash = 1;

      lasers.push({
        x: muzzleX,
        y: muzzleY,
        startX: muzzleX,
        startY: muzzleY,
        targetX: word.x,
        targetY: word.y,
        progress: 0,
        duration: 0.095,
        color,
        isSalvo: false,
      });

      word.hitFlash = 0.16;
      spawnHitSpark(word.x, word.y + 8, color);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key;
      if (
        key === 'Backspace' ||
        key === 'Tab' ||
        key === ' ' ||
        key === '/' ||
        key === 'ArrowUp' ||
        key === 'ArrowDown'
      ) {
        e.preventDefault();
      }

      if (finalizedRef.current || isEnding) return;

      if (key === 'Escape') {
        e.preventDefault();
        if (isPaused) {
          setPausedState(false);
        } else if (lockedWordId !== null) {
          const prev = words.find((w) => w.id === lockedWordId);
          releaseWord(prev);
          lockedWordId = null;
          arcadeAudio.playUiClick();
          pushHud();
        } else {
          setPausedState(true);
        }
        return;
      }

      if (isPaused) {
        if (key === 'Enter') {
          e.preventDefault();
          setPausedState(false);
        }
        return;
      }

      arcadeAudio.unlock();

      if (key === 'Tab') {
        if (words.length <= 1) return;
        const sorted = [...words].sort((a, b) => b.y - a.y);
        const curIdx = sorted.findIndex((w) => w.id === lockedWordId);
        const prev = words.find((w) => w.id === lockedWordId);
        releaseWord(prev);

        const nextWord = sorted[(curIdx + 1) % sorted.length];
        if (nextWord) {
          lockedWordId = nextWord.id;
          // Freeze next word immediately if it already had partial progress
          nextWord.isFrozen = nextWord.typedCount > 0;
          if (nextWord.isFrozen) {
            nextWord.freezeFlash = 0.35;
          }
          arcadeAudio.playUiClick();
          pushHud();
        }
        return;
      }

      if (key === 'Backspace') {
        const target = words.find((w) => w.id === lockedWordId);
        if (!target) return;
        if (target.wrongInput.length > 0) {
          target.wrongInput = target.wrongInput.slice(0, -1);
          arcadeAudio.playUiClick();
        } else {
          releaseWord(target);
          lockedWordId = null;
          arcadeAudio.playUiClick();
        }
        pushHud();
        return;
      }

      if (key.length !== 1 || !/^[a-zA-Z]$/.test(key)) return;
      const lower = key.toLowerCase();
      if (words.length === 0) return;

      let target = words.find((w) => w.id === lockedWordId) ?? null;

      // Acquire lowest matching word if unlocked
      if (!target) {
        const matching = words
          .filter((w) => w.text[w.typedCount]?.toLowerCase() === lower)
          .sort((a, b) => b.y - a.y);

        if (matching.length === 0) {
          totalTypedAttempts += 1;
          totalMistakes += 1;
          combo = 0;
          errorEdgeFlash = 0.45;
          arcadeAudio.playError();
          pushHud();
          return;
        }

        target = matching[0];
        // Ensure strictly single locked target
        words.forEach((w) => {
          if (w.id !== target!.id) w.isFrozen = false;
        });
        lockedWordId = target.id;
      }

      // Preserve target while wrong characters exist — require Backspace to clear
      if (target.wrongInput.length > 0) {
        if (target.wrongInput.length < 3) {
          target.wrongInput += lower;
        }
        target.shakeTimer = 0.22;
        totalTypedAttempts += 1;
        totalMistakes += 1;
        combo = 0;
        errorEdgeFlash = 0.38;
        const expected = target.text[target.typedCount] ?? '';
        recordKey(expected, lower, false);
        arcadeAudio.playError();
        pushHud();
        return;
      }

      const expectedChar = target.text[target.typedCount]?.toLowerCase();
      totalTypedAttempts += 1;

      if (lower === expectedChar) {
        totalCorrectChars += 1;
        recordKey(expectedChar, lower, true);
        const wasFrozen = target.isFrozen;
        target.typedCount += 1;
        // Freeze the selected word at its exact current position on first correct letter!
        target.isFrozen = true;
        if (!wasFrozen) {
          target.freezeFlash = 0.45;
          arcadeAudio.playTargetFreeze();
        }
        arcadeAudio.playLaserShot(combo);
        fireLaserAt(target, target.isBossWord ? '#f472b6' : '#38bdf8');

        if (target.typedCount >= target.text.length) {
          handleWordDestroyed(target);
        } else {
          pushHud();
        }
      } else {
        target.wrongInput = lower;
        target.shakeTimer = 0.24;
        totalMistakes += 1;
        combo = 0;
        errorEdgeFlash = 0.42;
        recordKey(expectedChar, lower, false);
        arcadeAudio.playError();
        pushHud();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden && !isPaused && !isEnding && !finalizedRef.current) {
        setPausedState(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Drawing helpers
    const drawBackground = (dt: number) => {
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, '#040610');
      bgGrad.addColorStop(0.55, '#070b1a');
      bgGrad.addColorStop(1, '#090d20');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      if (settingsRef.current.visualEffects) {
        const neb1 = ctx.createRadialGradient(
          width * 0.18,
          height * 0.18,
          10,
          width * 0.18,
          height * 0.18,
          width * 0.44
        );
        neb1.addColorStop(0, 'rgba(139, 92, 246, 0.17)');
        neb1.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = neb1;
        ctx.fillRect(0, 0, width, height);

        const neb2 = ctx.createRadialGradient(
          width * 0.84,
          height * 0.32,
          10,
          width * 0.84,
          height * 0.32,
          width * 0.4
        );
        neb2.addColorStop(0, 'rgba(56, 189, 248, 0.13)');
        neb2.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = neb2;
        ctx.fillRect(0, 0, width, height);
      }

      for (const s of stars) {
        if (!isPaused) {
          s.y += (s.speed * dt) / height;
          if (s.y > 1.02) {
            s.y = -0.02;
            s.x = Math.random();
          }
        }
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.tint;
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Glowing defense perimeter line
      const lineY = getDefenseLineY();
      const lineGrad = ctx.createLinearGradient(0, lineY, width, lineY);
      const breachTint =
        shieldFlash > 0.05 ? 'rgba(244, 63, 94, 0.85)' : 'rgba(56, 189, 248, 0.3)';
      lineGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
      lineGrad.addColorStop(0.25, breachTint);
      lineGrad.addColorStop(
        0.5,
        shieldFlash > 0.05 ? 'rgba(251, 113, 133, 0.95)' : 'rgba(139, 92, 246, 0.48)'
      );
      lineGrad.addColorStop(0.75, breachTint);
      lineGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = shieldFlash > 0.05 ? 2.6 : 1.5;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(0, lineY);
      ctx.lineTo(width, lineY);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    const drawBoss = (t: number) => {
      if (config.mode !== 'boss' || !config.boss || bossDefeatedSequence) return;
      const accent = config.boss.accentColor;
      bossX = width * 0.5 + Math.sin(t * 0.72) * Math.min(130, width * 0.14);
      const bossY = 128 + Math.sin(t * 1.9) * 5;

      ctx.save();
      ctx.translate(bossX, bossY);

      if (settingsRef.current.visualEffects) {
        ctx.save();
        ctx.rotate(t * 0.55);
        ctx.strokeStyle = accent;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 74, 0, Math.PI * 0.7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, 74, Math.PI, Math.PI * 1.7);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = bossHitFlash > 0 ? '#ffffff' : '#11162b';
      ctx.strokeStyle = bossHitFlash > 0 ? '#fb7185' : accent;
      ctx.lineWidth = 2.2;
      if (settingsRef.current.visualEffects) {
        ctx.shadowColor = accent;
        ctx.shadowBlur = bossHitFlash > 0 ? 32 : 18;
      }

      ctx.beginPath();
      ctx.moveTo(0, 42);
      ctx.lineTo(-42, 24);
      ctx.lineTo(-96, 12);
      ctx.lineTo(-108, -14);
      ctx.lineTo(-56, -24);
      ctx.lineTo(-28, -38);
      ctx.lineTo(28, -38);
      ctx.lineTo(56, -24);
      ctx.lineTo(108, -14);
      ctx.lineTo(96, 12);
      ctx.lineTo(42, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.25)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-48, -16);
      ctx.lineTo(-32, 16);
      ctx.moveTo(48, -16);
      ctx.lineTo(32, 16);
      ctx.stroke();

      const corePulse = 1 + Math.sin(t * 5) * 0.14;
      const coreGrad = ctx.createRadialGradient(0, 2, 2, 0, 2, 20 * corePulse);
      coreGrad.addColorStop(0, '#f8fafc');
      coreGrad.addColorStop(0.45, bossHitFlash > 0 ? '#fb7185' : accent);
      coreGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(0, 2, 20 * corePulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(-78, 2, 4, 0, Math.PI * 2);
      ctx.arc(78, 2, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    };

    const drawSpaceship = (t: number) => {
      const ship = getShipPos();
      const locked = words.find((w) => w.id === lockedWordId);
      const targetAngle = locked
        ? Math.max(-0.42, Math.min(0.42, Math.atan2(locked.x - ship.x, ship.y - locked.y) * 0.6))
        : 0;
      shipAngle += (targetAngle - shipAngle) * 0.16;

      if (locked && settingsRef.current.visualEffects) {
        ctx.save();
        ctx.strokeStyle =
          locked.wrongInput.length > 0
            ? 'rgba(244, 63, 94, 0.42)'
            : locked.isFrozen
            ? 'rgba(56, 189, 248, 0.42)'
            : 'rgba(139, 92, 246, 0.24)';
        ctx.lineWidth = locked.isFrozen ? 1.6 : 1.2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(ship.x, ship.y - 26);
        ctx.lineTo(locked.x, locked.y + locked.height * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      ctx.save();
      ctx.translate(ship.x, ship.y + shipRecoil * 5);
      ctx.rotate(shipAngle);

      const boost = 1 + Math.min(0.65, combo * 0.05) + Math.sin(t * 42) * 0.14;
      const drawPlume = (px: number) => {
        const pGrad = ctx.createLinearGradient(px, 22, px, 22 + 28 * boost);
        pGrad.addColorStop(0, '#f8fafc');
        pGrad.addColorStop(0.35, '#38bdf8');
        pGrad.addColorStop(0.75, 'rgba(139, 92, 246, 0.55)');
        pGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.moveTo(px - 5, 22);
        ctx.lineTo(px + 5, 22);
        ctx.lineTo(px, 22 + 30 * boost);
        ctx.closePath();
        ctx.fill();
      };
      drawPlume(-10);
      drawPlume(10);

      if (settingsRef.current.visualEffects) {
        ctx.shadowColor = shieldFlash > 0.1 ? '#f43f5e' : '#38bdf8';
        ctx.shadowBlur = shieldFlash > 0.1 ? 26 : 16;
      }

      ctx.fillStyle = shieldFlash > 0.1 ? '#4c1d2e' : '#0f172a';
      ctx.strokeStyle = shieldFlash > 0.1 ? '#fb7185' : '#8b5cf6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -32);
      ctx.lineTo(13, -6);
      ctx.lineTo(30, 14);
      ctx.lineTo(25, 24);
      ctx.lineTo(10, 18);
      ctx.lineTo(0, 23);
      ctx.lineTo(-10, 18);
      ctx.lineTo(-25, 24);
      ctx.lineTo(-30, 14);
      ctx.lineTo(-13, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(-20, 2, 4, 14);
      ctx.fillRect(16, 2, 4, 14);

      ctx.shadowBlur = 0;
      const canopy = ctx.createLinearGradient(0, -18, 0, 8);
      canopy.addColorStop(0, '#bae6fd');
      canopy.addColorStop(0.55, '#38bdf8');
      canopy.addColorStop(1, '#4f46e5');
      ctx.fillStyle = canopy;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.lineTo(7, -2);
      ctx.lineTo(0, 9);
      ctx.lineTo(-7, -2);
      ctx.closePath();
      ctx.fill();

      if (muzzleFlash > 0.05) {
        ctx.globalAlpha = muzzleFlash;
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(cannonSide * 18, 0, 7 * muzzleFlash, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      if (shieldFlash > 0.05) {
        ctx.strokeStyle = `rgba(251, 113, 133, ${shieldFlash})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, 44, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const drawWords = (t: number) => {
      const defenseY = getDefenseLineY();
      ctx.textBaseline = 'middle';
      ctx.font = '600 17px "JetBrains Mono", ui-monospace, monospace';

      // Draw non-locked words first so the frozen locked word stays crisp on top!
      const ordered = [...words].sort((a, b) =>
        a.id === lockedWordId ? 1 : b.id === lockedWordId ? -1 : a.y - b.y
      );

      for (const word of ordered) {
        const isLocked = word.id === lockedWordId;
        const isFrozen = word.isFrozen && isLocked;
        const hasMistake = word.wrongInput.length > 0;
        const urgency = isFrozen ? 0 : Math.max(0, Math.min(1, (word.y - (defenseY - 210)) / 210));
        const shakeX = word.shakeTimer > 0 ? Math.sin(t * 75) * 5 : 0;
        const scale = 0.86 + 0.14 * Math.min(1, word.spawnAnim);

        const x = word.x + shakeX;
        const y = word.y;
        const hw = word.width * 0.5 * scale;
        const hh = word.height * 0.5 * scale;
        const c = 7;

        ctx.save();
        ctx.translate(x, y);

        // Cryo-lock outer pulse ring when frozen
        if (isFrozen && settingsRef.current.visualEffects) {
          const pulse = 1 + Math.sin(t * 6) * 0.04;
          ctx.strokeStyle = hasMistake
            ? 'rgba(251, 113, 133, 0.55)'
            : 'rgba(125, 211, 252, 0.58)';
          ctx.lineWidth = 1.4;
          const bw = (hw + 7) * pulse;
          const bh = (hh + 7) * pulse;
          const bl = 9;
          ctx.beginPath();
          // Four tactical corner lock brackets
          ctx.moveTo(-bw, -bh + bl);
          ctx.lineTo(-bw, -bh);
          ctx.lineTo(-bw + bl, -bh);
          ctx.moveTo(bw - bl, -bh);
          ctx.lineTo(bw, -bh);
          ctx.lineTo(bw, -bh + bl);
          ctx.moveTo(bw, bh - bl);
          ctx.lineTo(bw, bh);
          ctx.lineTo(bw - bl, bh);
          ctx.moveTo(-bw + bl, bh);
          ctx.lineTo(-bw, bh);
          ctx.lineTo(-bw, bh - bl);
          ctx.stroke();
        }

        // Chamfered enemy pod silhouette
        ctx.beginPath();
        ctx.moveTo(-hw + c, -hh);
        ctx.lineTo(hw - c, -hh);
        ctx.lineTo(hw, -hh + c);
        ctx.lineTo(hw, hh - c);
        ctx.lineTo(hw - c, hh);
        ctx.lineTo(-hw + c, hh);
        ctx.lineTo(-hw, hh - c);
        ctx.lineTo(-hw, -hh + c);
        ctx.closePath();

        if (word.hitFlash > 0.02) {
          ctx.fillStyle = 'rgba(30, 58, 138, 0.94)';
        } else if (isLocked && hasMistake) {
          ctx.fillStyle = 'rgba(76, 15, 34, 0.95)';
        } else if (isFrozen) {
          ctx.fillStyle = 'rgba(9, 28, 56, 0.96)';
        } else if (isLocked) {
          ctx.fillStyle = 'rgba(11, 24, 52, 0.95)';
        } else {
          ctx.fillStyle = 'rgba(8, 12, 26, 0.88)';
        }

        const borderColor =
          isLocked && hasMistake
            ? '#fb7185'
            : isFrozen
            ? '#7dd3fc'
            : isLocked
            ? '#38bdf8'
            : urgency > 0.65
            ? '#f43f5e'
            : word.isBossWord
            ? config.boss?.accentColor ?? '#a855f7'
            : 'rgba(139, 92, 246, 0.65)';

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = isLocked ? 2.4 : 1.4;

        if (settingsRef.current.visualEffects && (isLocked || urgency > 0.65)) {
          ctx.shadowColor = borderColor;
          ctx.shadowBlur = isFrozen ? 22 + word.freezeFlash * 16 : isLocked ? 18 : 12;
        }

        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Top lock tag
        if (isFrozen) {
          ctx.font = '700 9px "JetBrains Mono", ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = hasMistake ? '#fda4af' : '#bae6fd';
          ctx.fillText(hasMistake ? 'FIX TYPO' : 'FROZEN · LOCKED', 0, -hh - 12);
          ctx.font = '600 17px "JetBrains Mono", ui-monospace, monospace';
        } else if (isLocked) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.moveTo(0, -hh - 3);
          ctx.lineTo(-5, -hh - 9);
          ctx.lineTo(5, -hh - 9);
          ctx.closePath();
          ctx.fill();
        }

        const typed = word.text.slice(0, word.typedCount);
        const wrong = word.wrongInput;
        const remaining = word.text.slice(word.typedCount);

        const totalDisplay = typed + wrong + remaining;
        const totalW = ctx.measureText(totalDisplay).width;
        let cursorX = -totalW * 0.5;
        ctx.textAlign = 'left';

        if (typed.length > 0) {
          ctx.fillStyle = '#34d399';
          ctx.fillText(typed, cursorX, 1);
          cursorX += ctx.measureText(typed).width;
        }

        if (wrong.length > 0) {
          const wWidth = ctx.measureText(wrong).width;
          ctx.fillStyle = 'rgba(244, 63, 94, 0.32)';
          ctx.fillRect(cursorX - 1, -10, wWidth + 2, 20);
          ctx.fillStyle = '#fda4af';
          ctx.fillText(wrong, cursorX, 1);
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cursorX, 11);
          ctx.lineTo(cursorX + wWidth, 11);
          ctx.stroke();
          cursorX += wWidth;
        }

        if (remaining.length > 0) {
          ctx.fillStyle = isLocked ? '#f8fafc' : '#e2e8f0';
          ctx.fillText(remaining, cursorX, 1);
        }

        // Visual progress bar along bottom edge
        if (word.typedCount > 0) {
          const pct = word.typedCount / word.text.length;
          ctx.fillStyle = hasMistake ? '#fb7185' : '#34d399';
          ctx.fillRect(-hw + c, hh - 3.5, (word.width - c * 2) * scale * pct, 3);
        }

        ctx.restore();
      }
    };

    const drawLasers = () => {
      for (const l of lasers) {
        ctx.save();
        if (settingsRef.current.visualEffects) {
          ctx.shadowColor = l.color;
          ctx.shadowBlur = l.isSalvo ? 24 : 15;
        }
        const tailP = Math.max(0, l.progress - (l.isSalvo ? 0.42 : 0.32));
        const tx = l.startX + (l.targetX - l.startX) * tailP;
        const ty = l.startY + (l.targetY - l.startY) * tailP;

        ctx.strokeStyle = l.color;
        ctx.lineWidth = l.isSalvo ? 5.5 : 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(l.x, l.y);
        ctx.stroke();

        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = l.isSalvo ? 2.4 : 1.3;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(l.x, l.y);
        ctx.stroke();
        ctx.restore();
      }
    };

    const drawEffects = () => {
      for (const sw of shockwaves) {
        const alpha = Math.max(0, 1 - sw.life / sw.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha * 0.85;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3 * alpha + 1;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const p of particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.glow) {
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 10;
        }
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const f of floaters) {
        const alpha = Math.max(0, 1 - f.life / f.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '700 16px "Outfit", system-ui, sans-serif';
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        if (f.subText) {
          ctx.font = '600 11px "JetBrains Mono", monospace';
          ctx.fillStyle = '#c4b5fd';
          ctx.fillText(f.subText, f.x, f.y + 16);
        }
        ctx.restore();
      }

      if (errorEdgeFlash > 0.01) {
        const g = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.25,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.65
        );
        g.addColorStop(0, 'rgba(244, 63, 94, 0)');
        g.addColorStop(1, `rgba(244, 63, 94, ${errorEdgeFlash * 0.36})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      }
    };

    // Single authoritative animation & timer loop
    let lastTime = performance.now();
    let totalTime = 0;
    let rafId = 0;

    spawnWord();

    const frame = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      totalTime += dt;

      if (!isPaused && !finalizedRef.current) {
        elapsedPlaySeconds += dt;

        // Custom / Time-Attack countdown expiration guard (strictly non-negative)
        if (configuredDurationSeconds !== undefined && !isEnding) {
          if (elapsedPlaySeconds >= configuredDurationSeconds) {
            elapsedPlaySeconds = configuredDurationSeconds;
            pushHud();
            finalizeRun(true);
            return;
          }
        }

        // Boss defeat chain explosion finale
        if (bossDefeatedSequence && !finalizedRef.current) {
          bossDeathTimer -= dt;
          if (Math.random() < dt * 12) {
            spawnExplosion(
              bossX + (Math.random() - 0.5) * 180,
              128 + (Math.random() - 0.5) * 70,
              config.boss?.accentColor ?? '#a855f7',
              1.15
            );
          }
          if (bossDeathTimer <= 0) {
            finalizeRun(true);
            return;
          }
        }

        // Spawn falling words
        if (!isEnding && !bossDefeatedSequence) {
          spawnCooldown -= dt;
          if (spawnCooldown <= 0) {
            spawnWord();
            spawnCooldown = getSpawnIntervalSec();
          }
        }

        // Update falling words (frozen target stops vertically!)
        const defenseY = getDefenseLineY();
        for (let i = words.length - 1; i >= 0; i--) {
          const w = words[i];
          const frozen = w.isFrozen && w.id === lockedWordId;
          if (!frozen) {
            w.y += w.speed * dt;
          }
          w.spawnAnim = Math.min(1, w.spawnAnim + dt * 6);
          if (w.shakeTimer > 0) w.shakeTimer = Math.max(0, w.shakeTimer - dt);
          if (w.hitFlash > 0) w.hitFlash = Math.max(0, w.hitFlash - dt);
          if (w.freezeFlash > 0) w.freezeFlash = Math.max(0, w.freezeFlash - dt);

          // Frozen target can never breach bottom
          if (!frozen && w.y >= defenseY) {
            words.splice(i, 1);
            if (lockedWordId === w.id) lockedWordId = null;

            combo = 0;
            shieldFlash = 1;
            errorEdgeFlash = 0.65;
            if (settingsRef.current.visualEffects) {
              shakeIntensity = Math.max(shakeIntensity, 10);
            }
            spawnExplosion(w.x, defenseY - 6, '#f43f5e', 0.9);
            arcadeAudio.playDamage();

            if (config.mode !== 'practice') {
              lives -= 1;
              if (lives <= 0) {
                lives = 0;
                pushHud();
                finalizeRun(false);
                return;
              }
            }
            pushHud();
          }
        }

        // Update lasers
        for (let i = lasers.length - 1; i >= 0; i--) {
          const l = lasers[i];
          l.progress += dt / l.duration;
          l.x = l.startX + (l.targetX - l.startX) * Math.min(1, l.progress);
          l.y = l.startY + (l.targetY - l.startY) * Math.min(1, l.progress);
          if (l.progress >= 1) lasers.splice(i, 1);
        }

        // Update particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.96;
          p.vy *= 0.96;
          if (p.life >= p.maxLife) particles.splice(i, 1);
        }

        // Update shockwaves
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const sw = shockwaves[i];
          sw.life += dt;
          const p = sw.life / sw.maxLife;
          sw.radius = sw.maxRadius * (1 - Math.pow(1 - p, 3));
          if (sw.life >= sw.maxLife) shockwaves.splice(i, 1);
        }

        // Update floating text
        for (let i = floaters.length - 1; i >= 0; i--) {
          const f = floaters[i];
          f.life += dt;
          f.y += f.vy * dt;
          if (f.life >= f.maxLife) floaters.splice(i, 1);
        }

        shipRecoil = Math.max(0, shipRecoil - dt * 6);
        muzzleFlash = Math.max(0, muzzleFlash - dt * 10);
        shieldFlash = Math.max(0, shieldFlash - dt * 2.6);
        errorEdgeFlash = Math.max(0, errorEdgeFlash - dt * 2.4);
        bossHitFlash = Math.max(0, bossHitFlash - dt);
        shakeIntensity = Math.max(0, shakeIntensity - dt * 24);

        hudSyncTimer += dt;
        if (hudSyncTimer >= 0.12) {
          hudSyncTimer = 0;
          pushHud();
        }
      }

      // Render
      ctx.save();
      if (shakeIntensity > 0.2) {
        ctx.translate(
          (Math.random() - 0.5) * shakeIntensity * 1.8,
          (Math.random() - 0.5) * shakeIntensity * 1.8
        );
      }
      drawBackground(dt);
      drawBoss(totalTime);
      drawLasers();
      drawWords(totalTime);
      drawSpaceship(totalTime);
      drawEffects();
      ctx.restore();

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      arcadeAudio.stopMusic();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.nonce]);

  const bossPct =
    hud.bossMaxHp && hud.bossHp !== undefined
      ? Math.max(0, Math.round((hud.bossHp / hud.bossMaxHp) * 100))
      : 0;

  return (
    <div ref={containerRef} className="relative h-screen w-full overflow-hidden bg-[#040610] select-none">
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Top Arcade HUD */}
      <header className="pointer-events-none fixed top-0 left-0 right-0 z-20 px-3 pt-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-xl border border-slate-700/50 bg-[#060918]/82 px-3.5 py-2.5 backdrop-blur-md sm:gap-3 sm:px-4">
          {/* Left: Score, Level, Lives */}
          <div className="flex items-center gap-3 sm:gap-5">
            <div>
              <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">Score</p>
              <p className="font-mono text-base font-bold tabular-nums text-white sm:text-xl">
                {hud.score.toLocaleString()}
              </p>
            </div>

            <div className="hidden h-7 w-px bg-slate-700/60 sm:block" />

            <div className="hidden sm:block">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
                {hud.levelLabel}
              </p>
              <p className="font-mono text-sm font-semibold tabular-nums text-sky-300">
                {hud.wordsTarget
                  ? `${hud.wordsDestroyed}/${hud.wordsTarget} words`
                  : `${hud.wordsDestroyed} destroyed`}
              </p>
            </div>

            <div className="hidden h-7 w-px bg-slate-700/60 md:block" />

            <div className="flex items-center gap-1.5">
              {config.mode === 'practice' ? (
                <div className="flex items-center gap-1 text-emerald-300">
                  <InfinityIcon className="h-5 w-5" />
                  <span className="hidden text-xs font-semibold uppercase tracking-wider sm:inline">Safe</span>
                </div>
              ) : (
                Array.from({ length: hud.maxLives }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`h-4 w-4 sm:h-5 sm:w-5 transition-transform ${
                      i < hud.lives
                        ? 'fill-rose-500 text-rose-400 drop-shadow-[0_0_8px_rgba(244,63,94,0.75)]'
                        : 'text-slate-700'
                    }`}
                  />
                ))
              )}
            </div>
          </div>

          {/* Center: Countdown or Elapsed Clock + Combo */}
          <div className="flex items-center gap-3 sm:gap-4">
            {hud.remainingSeconds !== undefined ? (
              <div className="text-center">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">Time Left</p>
                <p
                  className={`font-mono text-lg font-bold tabular-nums sm:text-xl ${
                    hud.remainingSeconds <= 10 ? 'text-rose-400' : 'text-amber-300'
                  }`}
                >
                  {formatClockTimer(hud.remainingSeconds)}
                </p>
              </div>
            ) : (
              <div className="hidden text-center sm:block">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">
                  Elapsed
                </p>
                <p className="font-mono text-sm font-semibold tabular-nums text-slate-200">
                  {formatClockTimer(hud.elapsedSeconds)}
                </p>
              </div>
            )}

            {hud.combo >= 2 && (
              <div className="rounded-lg border border-violet-400/50 bg-violet-500/20 px-2.5 py-1 text-center shadow-[0_0_16px_rgba(139,92,246,0.3)]">
                <p className="font-mono text-xs font-bold tabular-nums text-violet-200">
                  {hud.combo} HIT · {hud.multiplier}×
                </p>
              </div>
            )}
          </div>

          {/* Right: Live WPM, Accuracy & Controls */}
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="text-right">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">WPM</p>
              <p className="font-mono text-base font-bold tabular-nums text-sky-300 sm:text-lg">{hud.wpm}</p>
            </div>
            <div className="hidden text-right sm:block">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">Acc</p>
              <p
                className={`font-mono text-lg font-bold tabular-nums ${
                  hud.accuracy >= 95 ? 'text-emerald-300' : hud.accuracy >= 85 ? 'text-slate-100' : 'text-rose-300'
                }`}
              >
                {hud.accuracy}%
              </p>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {config.mode === 'practice' && (
                <button
                  type="button"
                  onClick={() => finishEarlyRef.current()}
                  className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-500/25"
                >
                  Finish
                </button>
              )}
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/80 text-slate-200 transition hover:border-sky-400/60 hover:text-sky-300"
              >
                {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-rose-400" />}
              </button>
              <button
                type="button"
                onClick={() => togglePauseRef.current()}
                aria-label={hud.isPaused ? 'Resume game' : 'Pause game'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-900/80 text-slate-200 transition hover:border-violet-400/60 hover:text-violet-300"
              >
                {hud.isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Boss HP Bar */}
        {config.mode === 'boss' && hud.bossMaxHp !== undefined && hud.bossHp !== undefined && (
          <div className="mx-auto mt-2.5 max-w-xl rounded-lg border border-slate-700/60 bg-[#060918]/82 px-4 py-2 backdrop-blur-md">
            <div className="mb-1 flex items-center justify-between text-xs font-semibold">
              <span className="flex items-center gap-1.5 tracking-wider text-slate-100 uppercase">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                {hud.bossName}
              </span>
              <span className="font-mono tabular-nums text-slate-300">
                {hud.bossHp} / {hud.bossMaxHp} HP
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${bossPct}%`,
                  background: `linear-gradient(90deg, ${config.boss?.accentColor ?? '#a855f7'}, #f43f5e)`,
                  boxShadow: `0 0 14px ${config.boss?.accentColor ?? '#a855f7'}`,
                }}
              />
            </div>
          </div>
        )}
      </header>

      {/* Locked / Frozen Target & Controls Footer */}
      <footer className="pointer-events-none fixed bottom-3 left-0 right-0 z-10 flex items-center justify-between px-4 text-xs text-slate-400 sm:px-6">
        <div className="flex items-center gap-2 font-mono">
          {hud.lockedWord ? (
            <>
              {hud.isLockedFrozen ? (
                <Snowflake className={`h-3.5 w-3.5 ${hud.hasMistake ? 'text-rose-400' : 'text-sky-300'}`} />
              ) : (
                <Crosshair className="h-3.5 w-3.5 text-sky-400" />
              )}
              <span className="text-slate-300 uppercase tracking-wider">
                {hud.isLockedFrozen ? 'Frozen:' : 'Lock:'}
              </span>
              <span className="font-bold text-emerald-300">{hud.typedPrefix}</span>
              {hud.wrongInput && (
                <span className="rounded bg-rose-500/25 px-1 font-bold text-rose-300 underline">
                  {hud.wrongInput}
                </span>
              )}
              <span className="font-semibold text-slate-100">
                {hud.lockedWord.slice(hud.typedPrefix?.length ?? 0)}
              </span>
            </>
          ) : (
            <span className="text-slate-500">Type the first letter of any word to freeze &amp; lock target</span>
          )}
        </div>
        <div className="hidden items-center gap-4 font-mono text-[11px] text-slate-500 sm:flex">
          <span>ESC Release / Pause</span>
          <span>TAB Switch Target</span>
          <span>BACKSPACE Fix</span>
        </div>
      </footer>

      {/* Pause Overlay */}
      {hud.isPaused && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#03050d]/80 px-4 backdrop-blur-md">
          <div className="w-full max-w-sm rounded-2xl border border-violet-500/35 bg-[#090f24]/95 p-7 text-center shadow-[0_24px_80px_rgba(0,0,0,0.75)]">
            <p className="text-xs font-semibold tracking-[0.2em] text-sky-400 uppercase">Mission Paused</p>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-white">Timer Frozen</h2>

            <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950/60 p-3 font-mono">
              <div>
                <p className="text-[10px] text-slate-400 uppercase">Score</p>
                <p className="text-sm font-bold tabular-nums text-white">{hud.score.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase">WPM</p>
                <p className="text-sm font-bold tabular-nums text-sky-300">{hud.wpm}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 uppercase">Acc</p>
                <p className="text-sm font-bold tabular-nums text-emerald-300">{hud.accuracy}%</p>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-center gap-2 font-mono text-xs text-slate-300">
              <Clock className="h-3.5 w-3.5 text-sky-400" />
              {hud.remainingSeconds !== undefined ? (
                <span>
                  {formatClockTimer(hud.remainingSeconds)} remaining ·{' '}
                  {formatSecondsCompact(hud.elapsedSeconds)} elapsed
                </span>
              ) : (
                <span>Elapsed: {formatClockTimer(hud.elapsedSeconds)} · Unlimited</span>
              )}
            </div>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => togglePauseRef.current()}
                className="btn-primary-glow flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold text-white"
              >
                <Play className="h-4 w-4" />
                Resume Mission
              </button>
              <button
                type="button"
                onClick={() => {
                  arcadeAudio.playUiClick();
                  onRestart();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/70 py-2.5 text-sm font-semibold text-slate-200 transition hover:border-sky-400/50 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
                Restart
              </button>
              <button
                type="button"
                onClick={() => {
                  arcadeAudio.playUiClick();
                  onExitToMenu();
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-transparent py-2.5 text-sm font-semibold text-slate-400 transition hover:text-white"
              >
                <Home className="h-4 w-4" />
                Main Menu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
