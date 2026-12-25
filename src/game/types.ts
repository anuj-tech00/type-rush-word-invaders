export type AppScreen =
  | 'menu'
  | 'campaign'
  | 'time-attack-setup'
  | 'boss-select'
  | 'practice-setup'
  | 'playing'
  | 'gameover'
  | 'statistics'
  | 'settings';

export type GameMode =
  | 'survival'
  | 'campaign'
  | 'time-attack'
  | 'boss'
  | 'practice';

export type Difficulty = 'easy' | 'medium' | 'hard';

/** Duration in minutes (1..120), or null for Unlimited / no countdown timer. */
export type DurationMinutes = number | null;

export interface GameSettings {
  soundEnabled: boolean;
  shootVolume: number; // 0..1
  explosionVolume: number; // 0..1
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  difficulty: Difficulty;
  visualEffects: boolean;
  speedMultiplier: number; // 0.6..1.8 global falling speed multiplier
  practiceSpeed: number; // 0.5..2.0 practice speed multiplier
  practiceFocusWeakKeys: boolean;
  preferredDurationMinutes: DurationMinutes; // null = Unlimited, 1..120 = minutes
}

export interface CampaignLevel {
  id: number;
  name: string;
  sector: string;
  difficulty: Difficulty;
  wordsRequired: number;
  baseSpeed: number; // px/sec at 720p reference height
  spawnIntervalMs: number;
  maxActiveWords: number;
  xpReward: number;
}

export interface BossDefinition {
  id: string;
  name: string;
  designation: string;
  difficulty: Difficulty;
  maxHp: number; // number of long words required to defeat
  wordSpeed: number;
  spawnIntervalMs: number;
  accentColor: string;
  xpReward: number;
}

export interface GameLaunchConfig {
  mode: GameMode;
  difficulty: Difficulty;
  /** Optional countdown timer in seconds; undefined/null means Unlimited mode. */
  durationSeconds?: number | null;
  /** Falling speed multiplier (0.5..2.0). */
  speedMultiplier?: number;
  campaignLevel?: CampaignLevel;
  boss?: BossDefinition;
  practiceSpeed?: number;
  practiceFocusWeakKeys?: boolean;
  nonce: number;
}

export interface KeyStatRecord {
  attempts: number;
  hits: number;
  misses: number;
  confusedWith: Record<string, number>;
}

export interface GameSessionRecord {
  id: string;
  timestamp: number;
  mode: GameMode;
  label: string;
  difficulty: Difficulty;
  victory: boolean;
  score: number;
  wpm: number;
  accuracy: number;
  wordsDestroyed: number;
  totalCharsTyped: number; // total keystroke attempts (correct + incorrect)
  correctChars?: number;
  incorrectChars?: number;
  mistakes: number;
  highestCombo: number;
  survivalSeconds: number;
  configuredDurationSeconds?: number | null;
  xpEarned: number;
  campaignLevelId?: number;
  bossId?: string;
}

export interface GameRunResult extends GameSessionRecord {
  isNewBestScore: boolean;
  isNewBestWpm: boolean;
  personalBestScore: number;
  leveledUp: boolean;
  previousLevel: number;
  newLevel: number;
  newRankTitle: string;
  unlockedAchievements: AchievementDef[];
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: 'zap' | 'target' | 'trophy' | 'skull' | 'flame' | 'shield' | 'rocket' | 'award' | 'star' | 'sparkles';
  xpReward: number;
}

export interface StoredGameData {
  version: number;
  settings: GameSettings;
  totalXp: number;
  unlockedCampaignLevel: number; // 1..6
  campaignBestScores: Record<number, number>;
  defeatedBossIds: string[];
  highScores: {
    survival: number;
    timeAttack: number;
    timeAttackWords: number;
    bestWpm: number;
    bestSurvivalSeconds: number;
  };
  streak: {
    current: number;
    longest: number;
    lastActiveDate: string | null;
  };
  achievements: Record<string, number>; // id -> timestamp
  keyStats: Record<string, KeyStatRecord>;
  sessions: GameSessionRecord[];
}

export interface HudSnapshot {
  score: number;
  wpm: number;
  accuracy: number;
  lives: number;
  maxLives: number;
  levelLabel: string;
  combo: number;
  multiplier: number;
  wordsDestroyed: number;
  wordsTarget?: number;
  elapsedSeconds: number;
  remainingSeconds?: number;
  durationTotalSeconds?: number;
  bossHp?: number;
  bossMaxHp?: number;
  bossName?: string;
  isPaused: boolean;
  lockedWord?: string;
  isLockedFrozen?: boolean;
  typedPrefix?: string;
  wrongInput?: string;
  hasMistake?: boolean;
}

export interface LevelInfo {
  level: number;
  title: string;
  currentXp: number;
  neededXp: number;
  progressPercent: number;
}

export interface WeakKeyStat {
  key: string;
  attempts: number;
  hits: number;
  misses: number;
  accuracy: number;
  topConfusion?: { typed: string; count: number };
}
