export type NavView = 'dashboard' | 'practice' | 'challenge' | 'progress' | 'settings';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type PracticeMode = 'words' | 'paragraph';

export type TestDuration = 15 | 30 | 60 | 120;

export type SoundProfile = 'tactile' | 'thocky' | 'soft';

export type CaretStyle = 'bar' | 'block' | 'underline';

export type EngineStatus = 'IDLE' | 'COUNTDOWN' | 'RUNNING' | 'PAUSED' | 'COMPLETED' | 'FAILED';

export type ChallengeCategory =
  | 'speed-rush'
  | 'accuracy-master'
  | 'endless'
  | 'time-attack'
  | 'sudden-death'
  | 'accuracy-tiers'
  | 'weak-keys';

export type ChallengeTier = 'bronze' | 'silver' | 'gold' | 'apex';

export interface ChallengeDefinition {
  id: string;
  category: ChallengeCategory;
  title: string;
  subtitle: string;
  description: string;
  difficulty: Difficulty;
  mode: PracticeMode;
  duration: TestDuration;
  featured?: boolean;
  isEndless?: boolean;
  targetWpm?: number;
  minAccuracy?: number;
  maxMistakes?: number; // 0 for sudden-death, 10 for endless
  completeParagraphOnly?: boolean;
  customPassage?: string; // Used by Personalized Weak-Key Practice
  focusKeys?: string[]; // Weak keys targeted by this session
  xpBonus: number;
  tier?: ChallengeTier;
}

export interface WpmSample {
  second: number;
  wpm: number;
}

export interface KeyStatRecord {
  attempts: number;
  hits: number;
  misses: number;
  confusedWith: Record<string, number>;
}

export interface BigramStatRecord {
  attempts: number;
  misses: number;
}

export interface SessionKeyDelta {
  keys: Record<string, KeyStatRecord>;
  bigrams: Record<string, BigramStatRecord>;
}

export interface SessionResult {
  id: string;
  timestamp: number;
  source: 'practice' | 'challenge';
  challengeId?: string;
  challengeTitle?: string;
  challengeCategory?: ChallengeCategory;
  challengeTier?: ChallengeTier;
  challengePassed?: boolean;
  mode: PracticeMode;
  difficulty: Difficulty;
  durationTarget: TestDuration;
  elapsedSeconds: number;
  wpm: number;
  accuracy: number;
  correctChars: number;
  incorrectChars: number;
  totalTypedChars: number;
  mistakeCount: number;
  totalWords: number;
  completionReason: 'timeout' | 'completed' | 'sudden-death' | 'mistake-limit' | 'manual';
  xpEarned: number;
  bonusScore?: number;
  accuracyMasterReward?: boolean;
  sentencesCompleted?: number;
  isPersonalBest?: boolean;
  unlockedAchievements?: string[];
  dailyGoalJustCompleted?: boolean;
  focusKeys?: string[];
  wpmHistory: WpmSample[];
  passagePreview: string;
}

export interface UserSettings {
  playerName: string;
  darkTheme: boolean;
  soundEnabled: boolean;
  soundProfile: SoundProfile;
  soundVolume: number; // 0 to 1
  buttonSounds: boolean;
  visualPulse: boolean;
  countdownEnabled: boolean;
  caretStyle: CaretStyle;
  defaultMode: PracticeMode;
  defaultDifficulty: Difficulty;
  defaultDuration: TestDuration;
  dailyGoalWords: number;
  dailyGoalMinutes: number;
  targetWpm: number;
  targetAccuracy: number;
  sidebarCollapsed: boolean;
}

export interface StreakState {
  current: number;
  longest: number;
  lastActiveDate: string | null;
}

export interface DailyProgressState {
  dateKey: string;
  wordsTyped: number;
  secondsPracticed: number;
  sessionsCompleted: number;
  goalAwarded: boolean;
}

export interface PersonalBests {
  bestWpm: number;
  bestAccuracy: number;
  speedRushWords: number;
  speedRushWpm: number;
  endlessWords: number;
  endlessWpm: number;
  timeAttackScore: number;
  timeAttackBestWpm: number;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  icon:
    | 'zap'
    | 'target'
    | 'flame'
    | 'trophy'
    | 'infinity'
    | 'timer'
    | 'award'
    | 'sparkles'
    | 'shield'
    | 'rocket';
  tier: 'bronze' | 'silver' | 'gold' | 'apex';
  xpReward: number;
  category: 'speed' | 'accuracy' | 'challenge' | 'consistency';
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: number;
}

export interface StoredAppData {
  version: number;
  settings: UserSettings;
  sessions: SessionResult[];
  totalXp: number;
  streak: StreakState;
  dailyProgress: DailyProgressState;
  personalBests: PersonalBests;
  achievements: Record<string, UnlockedAchievement>;
  keyStats: Record<string, KeyStatRecord>;
  bigramStats: Record<string, BigramStatRecord>;
  challengeClears: Record<
    string,
    {
      clearedAt: number;
      bestWpm: number;
      bestAccuracy: number;
      bestScore?: number;
      bestWords?: number;
      attempts: number;
    }
  >;
}

export interface LevelInfo {
  level: number;
  title: string;
  currentXpInLevel: number;
  xpForNextLevel: number;
  progressPercent: number;
}

export interface DashboardSummary {
  bestWpm: number;
  averageWpm: number;
  averageAccuracy: number;
  totalPracticeSeconds: number;
  totalSessions: number;
  totalCharactersTyped: number;
  totalWordsTyped: number;
  levelInfo: LevelInfo;
}

export interface WeakKeyInsight {
  key: string;
  displayKey: string;
  attempts: number;
  hits: number;
  misses: number;
  accuracy: number;
  missRate: number;
  topConfusion?: { typed: string; count: number };
}

export interface WeakBigramInsight {
  bigram: string;
  attempts: number;
  misses: number;
  accuracy: number;
}

export interface WeakKeyAnalysis {
  hasTelemetry: boolean;
  totalTrackedKeystrokes: number;
  weakestKeys: WeakKeyInsight[];
  confusedPairs: { expected: string; typed: string; count: number }[];
  difficultBigrams: WeakBigramInsight[];
  allKeyAccuracy: Record<string, WeakKeyInsight>;
}

export interface PersonalizedRecommendation {
  hasEnoughData: boolean;
  recommendedDifficulty: Difficulty;
  difficultyReason: string;
  focusKeys: string[];
  focusBigrams: string[];
  summary: string;
  passage: string;
}

export interface ActiveChallengeLaunch {
  challenge: ChallengeDefinition;
  nonce: number;
}

export interface LevelUpEvent {
  id: number;
  previousLevel: number;
  newLevel: number;
  newTitle: string;
}

export interface AchievementToastEvent {
  toastId: string;
  achievement: AchievementDefinition;
}
