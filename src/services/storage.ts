import {
  AchievementDefinition,
  BigramStatRecord,
  DashboardSummary,
  DailyProgressState,
  KeyStatRecord,
  LevelInfo,
  LevelUpEvent,
  PersonalBests,
  SessionKeyDelta,
  SessionResult,
  StoredAppData,
  StreakState,
  UserSettings,
  WeakBigramInsight,
  WeakKeyAnalysis,
  WeakKeyInsight,
} from '../types';
import { evaluateNewAchievements } from '../data/achievements';

const STORAGE_KEY = 'type_rush_store_v1';
const STORE_VERSION = 3;
export const DAILY_GOAL_BONUS_XP = 120;

export const DEFAULT_SETTINGS: UserSettings = {
  playerName: 'Pilot',
  darkTheme: true,
  soundEnabled: true,
  soundProfile: 'tactile',
  soundVolume: 0.55,
  buttonSounds: true,
  visualPulse: true,
  countdownEnabled: true,
  caretStyle: 'bar',
  defaultMode: 'paragraph',
  defaultDifficulty: 'medium',
  defaultDuration: 30,
  dailyGoalWords: 400,
  dailyGoalMinutes: 15,
  targetWpm: 60,
  targetAccuracy: 95,
  sidebarCollapsed: false,
};

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

export function createEmptyDailyProgress(): DailyProgressState {
  return {
    dateKey: getLocalDateKey(),
    wordsTyped: 0,
    secondsPracticed: 0,
    sessionsCompleted: 0,
    goalAwarded: false,
  };
}

export function createEmptyPersonalBests(): PersonalBests {
  return {
    bestWpm: 0,
    bestAccuracy: 0,
    speedRushWords: 0,
    speedRushWpm: 0,
    endlessWords: 0,
    endlessWpm: 0,
    timeAttackScore: 0,
    timeAttackBestWpm: 0,
  };
}

export function createEmptyStore(): StoredAppData {
  return {
    version: STORE_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    sessions: [],
    totalXp: 0,
    streak: {
      current: 0,
      longest: 0,
      lastActiveDate: null,
    },
    dailyProgress: createEmptyDailyProgress(),
    personalBests: createEmptyPersonalBests(),
    achievements: {},
    keyStats: {},
    bigramStats: {},
    challengeClears: {},
  };
}

export function loadStore(): StoredAppData {
  if (typeof window === 'undefined') return createEmptyStore();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyStore();
    const parsed = JSON.parse(raw) as Partial<StoredAppData>;
    const todayKey = getLocalDateKey();

    const parsedDaily = parsed.dailyProgress;
    const dailyProgress: DailyProgressState =
      parsedDaily && parsedDaily.dateKey === todayKey
        ? {
            dateKey: todayKey,
            wordsTyped: typeof parsedDaily.wordsTyped === 'number' ? parsedDaily.wordsTyped : 0,
            secondsPracticed:
              typeof parsedDaily.secondsPracticed === 'number'
                ? parsedDaily.secondsPracticed
                : 0,
            sessionsCompleted:
              typeof parsedDaily.sessionsCompleted === 'number'
                ? parsedDaily.sessionsCompleted
                : 0,
            goalAwarded: Boolean(parsedDaily.goalAwarded),
          }
        : createEmptyDailyProgress();

    const sessions = Array.isArray(parsed.sessions) ? parsed.sessions : [];
    const baseBests = createEmptyPersonalBests();
    const pb = parsed.personalBests ?? baseBests;

    // Backfill secondsPracticed today if upgrading from v2
    if (dailyProgress.secondsPracticed === 0 && sessions.length > 0) {
      dailyProgress.secondsPracticed = Math.round(
        sessions
          .filter((s) => getLocalDateKey(new Date(s.timestamp)) === todayKey)
          .reduce((sum, s) => sum + s.elapsedSeconds, 0)
      );
    }

    return {
      version: STORE_VERSION,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
      sessions,
      totalXp: typeof parsed.totalXp === 'number' ? parsed.totalXp : 0,
      streak: {
        current: typeof parsed.streak?.current === 'number' ? parsed.streak.current : 0,
        longest: typeof parsed.streak?.longest === 'number' ? parsed.streak.longest : 0,
        lastActiveDate: parsed.streak?.lastActiveDate ?? null,
      },
      dailyProgress,
      personalBests: {
        bestWpm: sessions.reduce((m, s) => Math.max(m, s.wpm), pb.bestWpm ?? 0),
        bestAccuracy: sessions.reduce((m, s) => Math.max(m, s.accuracy), pb.bestAccuracy ?? 0),
        speedRushWords: pb.speedRushWords ?? 0,
        speedRushWpm: pb.speedRushWpm ?? 0,
        endlessWords: pb.endlessWords ?? 0,
        endlessWpm: pb.endlessWpm ?? 0,
        timeAttackScore: pb.timeAttackScore ?? 0,
        timeAttackBestWpm: pb.timeAttackBestWpm ?? 0,
      },
      achievements:
        parsed.achievements && typeof parsed.achievements === 'object' ? parsed.achievements : {},
      keyStats: parsed.keyStats && typeof parsed.keyStats === 'object' ? parsed.keyStats : {},
      bigramStats:
        parsed.bigramStats && typeof parsed.bigramStats === 'object' ? parsed.bigramStats : {},
      challengeClears:
        parsed.challengeClears && typeof parsed.challengeClears === 'object'
          ? parsed.challengeClears
          : {},
    };
  } catch {
    return createEmptyStore();
  }
}

export function saveStore(data: StoredAppData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Gracefully handle quota errors
  }
}

export function clearStore(): StoredAppData {
  const empty = createEmptyStore();
  saveStore(empty);
  return empty;
}

function mergeKeyStats(
  existing: Record<string, KeyStatRecord>,
  delta?: Record<string, KeyStatRecord>
): Record<string, KeyStatRecord> {
  if (!delta) return existing;
  const next: Record<string, KeyStatRecord> = { ...existing };
  for (const [key, rec] of Object.entries(delta)) {
    const prev = next[key];
    if (!prev) {
      next[key] = {
        attempts: rec.attempts,
        hits: rec.hits,
        misses: rec.misses,
        confusedWith: { ...rec.confusedWith },
      };
    } else {
      const mergedConfused: Record<string, number> = { ...prev.confusedWith };
      for (const [typed, count] of Object.entries(rec.confusedWith)) {
        mergedConfused[typed] = (mergedConfused[typed] ?? 0) + count;
      }
      next[key] = {
        attempts: prev.attempts + rec.attempts,
        hits: prev.hits + rec.hits,
        misses: prev.misses + rec.misses,
        confusedWith: mergedConfused,
      };
    }
  }
  return next;
}

function mergeBigramStats(
  existing: Record<string, BigramStatRecord>,
  delta?: Record<string, BigramStatRecord>
): Record<string, BigramStatRecord> {
  if (!delta) return existing;
  const next: Record<string, BigramStatRecord> = { ...existing };
  for (const [bg, rec] of Object.entries(delta)) {
    const prev = next[bg];
    next[bg] = prev
      ? { attempts: prev.attempts + rec.attempts, misses: prev.misses + rec.misses }
      : { attempts: rec.attempts, misses: rec.misses };
  }
  return next;
}

export interface RecordSessionOutcome {
  nextStore: StoredAppData;
  savedResult: SessionResult;
  unlockedAchievements: AchievementDefinition[];
  levelUp: LevelUpEvent | null;
  dailyGoalJustCompleted: boolean;
}

export function recordSessionWithGamification(
  prev: StoredAppData,
  result: SessionResult,
  challengeXpBonus = 0,
  keyDelta?: SessionKeyDelta
): RecordSessionOutcome {
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();

  const prevLevelInfo = computeLevelInfo(prev.totalXp);

  let newCurrent = prev.streak.current;
  if (prev.streak.lastActiveDate === today) {
    newCurrent = Math.max(1, prev.streak.current);
  } else if (prev.streak.lastActiveDate === yesterday) {
    newCurrent = prev.streak.current + 1;
  } else {
    newCurrent = 1;
  }
  const newLongest = Math.max(prev.streak.longest, newCurrent);

  const baseDaily =
    prev.dailyProgress.dateKey === today ? prev.dailyProgress : createEmptyDailyProgress();
  const updatedWords = baseDaily.wordsTyped + result.totalWords;
  const updatedSeconds = Math.round(baseDaily.secondsPracticed + result.elapsedSeconds);
  const dailyGoalTarget = Math.max(50, prev.settings.dailyGoalWords || 400);
  const dailyGoalMet = updatedWords >= dailyGoalTarget;
  const dailyGoalJustCompleted = dailyGoalMet && !baseDaily.goalAwarded;
  const dailyBonusXp = dailyGoalJustCompleted ? DAILY_GOAL_BONUS_XP : 0;

  const updatedDaily: DailyProgressState = {
    dateKey: today,
    wordsTyped: updatedWords,
    secondsPracticed: updatedSeconds,
    sessionsCompleted: baseDaily.sessionsCompleted + 1,
    goalAwarded: baseDaily.goalAwarded || dailyGoalMet,
  };

  const prevBestWpm = Math.max(
    prev.personalBests.bestWpm,
    prev.sessions.reduce((max, s) => Math.max(max, s.wpm), 0)
  );
  const isPersonalBest =
    (result.wpm > 0 && result.wpm > prevBestWpm && prev.sessions.length > 0) ||
    (prev.sessions.length === 0 && result.wpm > 0);

  const personalBests: PersonalBests = {
    bestWpm: Math.max(prev.personalBests.bestWpm, result.wpm),
    bestAccuracy: Math.max(prev.personalBests.bestAccuracy, result.accuracy),
    speedRushWords:
      result.challengeCategory === 'speed-rush'
        ? Math.max(prev.personalBests.speedRushWords, result.totalWords)
        : prev.personalBests.speedRushWords,
    speedRushWpm:
      result.challengeCategory === 'speed-rush'
        ? Math.max(prev.personalBests.speedRushWpm, result.wpm)
        : prev.personalBests.speedRushWpm,
    endlessWords:
      result.challengeCategory === 'endless'
        ? Math.max(prev.personalBests.endlessWords, result.totalWords)
        : prev.personalBests.endlessWords,
    endlessWpm:
      result.challengeCategory === 'endless'
        ? Math.max(prev.personalBests.endlessWpm, result.wpm)
        : prev.personalBests.endlessWpm,
    timeAttackScore:
      result.challengeCategory === 'time-attack' && result.bonusScore
        ? Math.max(prev.personalBests.timeAttackScore, result.bonusScore)
        : prev.personalBests.timeAttackScore,
    timeAttackBestWpm:
      result.challengeCategory === 'time-attack'
        ? Math.max(prev.personalBests.timeAttackBestWpm, result.wpm)
        : prev.personalBests.timeAttackBestWpm,
  };

  const unlockedAchievements = evaluateNewAchievements(prev, result, newCurrent, dailyGoalMet);
  const achievementXpBonus = unlockedAchievements.reduce((sum, a) => sum + a.xpReward, 0);

  const updatedAchievements = { ...prev.achievements };
  const now = Date.now();
  unlockedAchievements.forEach((a) => {
    updatedAchievements[a.id] = { id: a.id, unlockedAt: now };
  });

  const savedResult: SessionResult = {
    ...result,
    isPersonalBest,
    xpEarned: result.xpEarned + challengeXpBonus + dailyBonusXp,
    unlockedAchievements: unlockedAchievements.map((a) => a.id),
    dailyGoalJustCompleted,
  };

  const challengeClears = { ...prev.challengeClears };
  if (result.source === 'challenge' && result.challengeId && result.challengeCategory !== 'weak-keys') {
    const existing = challengeClears[result.challengeId];
    const attempts = (existing?.attempts ?? 0) + 1;
    const isClear =
      Boolean(result.challengePassed) ||
      result.challengeCategory === 'speed-rush' ||
      (result.challengeCategory === 'endless' && result.totalWords > 0);

    if (isClear) {
      challengeClears[result.challengeId] = {
        clearedAt: existing?.clearedAt ?? result.timestamp,
        bestWpm: Math.max(existing?.bestWpm ?? 0, result.wpm),
        bestAccuracy: Math.max(existing?.bestAccuracy ?? 0, result.accuracy),
        bestScore:
          result.bonusScore !== undefined
            ? Math.max(existing?.bestScore ?? 0, result.bonusScore)
            : existing?.bestScore,
        bestWords: Math.max(existing?.bestWords ?? 0, result.totalWords),
        attempts,
      };
    } else if (existing) {
      challengeClears[result.challengeId] = {
        ...existing,
        attempts,
      };
    }
  }

  const nextKeyStats = mergeKeyStats(prev.keyStats, keyDelta?.keys);
  const nextBigramStats = mergeBigramStats(prev.bigramStats, keyDelta?.bigrams);

  const nextTotalXp = prev.totalXp + savedResult.xpEarned + achievementXpBonus;
  const nextLevelInfo = computeLevelInfo(nextTotalXp);

  const levelUp: LevelUpEvent | null =
    nextLevelInfo.level > prevLevelInfo.level
      ? {
          id: Date.now(),
          previousLevel: prevLevelInfo.level,
          newLevel: nextLevelInfo.level,
          newTitle: nextLevelInfo.title,
        }
      : null;

  const nextStore: StoredAppData = {
    ...prev,
    sessions: [savedResult, ...prev.sessions].slice(0, 300),
    totalXp: nextTotalXp,
    streak: {
      current: newCurrent,
      longest: newLongest,
      lastActiveDate: today,
    },
    dailyProgress: updatedDaily,
    personalBests,
    achievements: updatedAchievements,
    keyStats: nextKeyStats,
    bigramStats: nextBigramStats,
    challengeClears,
  };

  saveStore(nextStore);
  return {
    nextStore,
    savedResult,
    unlockedAchievements,
    levelUp,
    dailyGoalJustCompleted,
  };
}

function formatKeyLabel(key: string): string {
  if (key === ' ') return 'Space';
  return key.toUpperCase();
}

export function analyzeWeakKeys(store: StoredAppData): WeakKeyAnalysis {
  const keyEntries = Object.entries(store.keyStats);
  if (keyEntries.length === 0) {
    return {
      hasTelemetry: false,
      totalTrackedKeystrokes: 0,
      weakestKeys: [],
      confusedPairs: [],
      difficultBigrams: [],
      allKeyAccuracy: {},
    };
  }

  let totalTrackedKeystrokes = 0;
  const allKeyAccuracy: Record<string, WeakKeyInsight> = {};
  const confusedPairs: { expected: string; typed: string; count: number }[] = [];

  for (const [key, rec] of keyEntries) {
    totalTrackedKeystrokes += rec.attempts;
    const accuracy =
      rec.attempts === 0 ? 100 : Math.max(0, Math.min(100, Math.round((rec.hits / rec.attempts) * 100)));
    const missRate = rec.attempts === 0 ? 0 : rec.misses / rec.attempts;

    let topConfusion: { typed: string; count: number } | undefined;
    for (const [typed, count] of Object.entries(rec.confusedWith)) {
      confusedPairs.push({ expected: key, typed, count });
      if (!topConfusion || count > topConfusion.count) {
        topConfusion = { typed, count };
      }
    }

    allKeyAccuracy[key] = {
      key,
      displayKey: formatKeyLabel(key),
      attempts: rec.attempts,
      hits: rec.hits,
      misses: rec.misses,
      accuracy,
      missRate,
      topConfusion,
    };
  }

  const weakestKeys = Object.values(allKeyAccuracy)
    .filter((k) => k.misses > 0)
    .sort((a, b) => {
      if (b.missRate !== a.missRate) return b.missRate - a.missRate;
      return b.misses - a.misses;
    })
    .slice(0, 10);

  confusedPairs.sort((a, b) => b.count - a.count);

  const difficultBigrams: WeakBigramInsight[] = Object.entries(store.bigramStats)
    .filter(([, rec]) => rec.misses > 0)
    .map(([bigram, rec]) => ({
      bigram,
      attempts: rec.attempts,
      misses: rec.misses,
      accuracy: Math.max(0, Math.min(100, Math.round(((rec.attempts - rec.misses) / rec.attempts) * 100))),
    }))
    .sort((a, b) => {
      if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
      return b.misses - a.misses;
    })
    .slice(0, 8);

  return {
    hasTelemetry: true,
    totalTrackedKeystrokes,
    weakestKeys,
    confusedPairs: confusedPairs.slice(0, 8),
    difficultBigrams,
    allKeyAccuracy,
  };
}

export function getLevelTitle(level: number): string {
  if (level >= 25) return 'Grandmaster';
  if (level >= 18) return 'Apex Phantom';
  if (level >= 12) return 'Velocity';
  if (level >= 8) return 'Striker';
  if (level >= 5) return 'Sprinter';
  if (level >= 3) return 'Apprentice';
  return 'Novice';
}

export function computeLevelInfo(totalXp: number): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  let needed = 200;

  while (remaining >= needed && level < 50) {
    remaining -= needed;
    level++;
    needed = Math.round(200 + (level - 1) * 90);
  }

  return {
    level,
    title: getLevelTitle(level),
    currentXpInLevel: remaining,
    xpForNextLevel: needed,
    progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
  };
}

export function computeDashboardSummary(data: StoredAppData): DashboardSummary {
  const sessions = data.sessions;
  const totalSessions = sessions.length;
  const levelInfo = computeLevelInfo(data.totalXp);

  if (totalSessions === 0) {
    return {
      bestWpm: 0,
      averageWpm: 0,
      averageAccuracy: 0,
      totalPracticeSeconds: 0,
      totalSessions: 0,
      totalCharactersTyped: 0,
      totalWordsTyped: 0,
      levelInfo,
    };
  }

  const bestWpm = sessions.reduce((max, s) => Math.max(max, s.wpm), 0);
  const averageWpm = Math.round(
    sessions.reduce((sum, s) => sum + s.wpm, 0) / totalSessions
  );
  const averageAccuracy = Math.round(
    sessions.reduce((sum, s) => sum + s.accuracy, 0) / totalSessions
  );
  const totalPracticeSeconds = Math.round(
    sessions.reduce((sum, s) => sum + s.elapsedSeconds, 0)
  );
  const totalCharactersTyped = sessions.reduce((sum, s) => sum + s.totalTypedChars, 0);
  const totalWordsTyped = sessions.reduce((sum, s) => sum + s.totalWords, 0);

  return {
    bestWpm,
    averageWpm,
    averageAccuracy,
    totalPracticeSeconds,
    totalSessions,
    totalCharactersTyped,
    totalWordsTyped,
    levelInfo,
  };
}

export function getEffectiveStreak(streak: StreakState): number {
  if (!streak.lastActiveDate || streak.current === 0) return 0;
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();
  if (streak.lastActiveDate === today || streak.lastActiveDate === yesterday) {
    return streak.current;
  }
  return 0;
}

export function getDailyGoalStatus(store: StoredAppData) {
  const todayKey = getLocalDateKey();
  const todaySessions = store.sessions.filter(
    (s) => getLocalDateKey(new Date(s.timestamp)) === todayKey
  );
  const wordsToday =
    store.dailyProgress.dateKey === todayKey ? store.dailyProgress.wordsTyped : 0;
  const secondsToday =
    store.dailyProgress.dateKey === todayKey ? store.dailyProgress.secondsPracticed : 0;
  const minutesToday = Math.round((secondsToday / 60) * 10) / 10;

  const avgWpmToday =
    todaySessions.length > 0
      ? Math.round(todaySessions.reduce((sum, s) => sum + s.wpm, 0) / todaySessions.length)
      : 0;
  const bestWpmToday = todaySessions.reduce((max, s) => Math.max(max, s.wpm), 0);
  const avgAccToday =
    todaySessions.length > 0
      ? Math.round(todaySessions.reduce((sum, s) => sum + s.accuracy, 0) / todaySessions.length)
      : 0;

  const goalWords = Math.max(50, store.settings.dailyGoalWords || 400);
  const goalMinutes = Math.max(1, store.settings.dailyGoalMinutes || 15);
  const targetWpm = Math.max(10, store.settings.targetWpm || 60);
  const targetAccuracy = Math.max(70, Math.min(100, store.settings.targetAccuracy || 95));

  const remainingWords = Math.max(0, goalWords - wordsToday);
  const remainingMinutes = Math.max(0, Math.round((goalMinutes - minutesToday) * 10) / 10);

  return {
    goalWords,
    wordsToday,
    remainingWords,
    percent: Math.min(100, Math.round((wordsToday / goalWords) * 100)),
    completed: wordsToday >= goalWords,
    goalMinutes,
    minutesToday,
    remainingMinutes,
    minutesPercent: Math.min(100, Math.round((minutesToday / goalMinutes) * 100)),
    minutesCompleted: minutesToday >= goalMinutes,
    targetWpm,
    bestWpmToday,
    avgWpmToday,
    wpmPercent: Math.min(100, Math.round((bestWpmToday / targetWpm) * 100)),
    wpmCompleted: bestWpmToday >= targetWpm,
    targetAccuracy,
    avgAccToday,
    accuracyPercent: Math.min(100, Math.round((avgAccToday / targetAccuracy) * 100)),
    accuracyCompleted: todaySessions.length > 0 && avgAccToday >= targetAccuracy,
    todaySessionsCount: todaySessions.length,
  };
}

export function getMotivationalMessage(store: StoredAppData): string {
  const goal = getDailyGoalStatus(store);
  const streak = getEffectiveStreak(store.streak);
  const totalRuns = store.sessions.length;

  if (totalRuns === 0) {
    return 'Every fast typist started with run number one. Focus on clean letters first and speed follows naturally.';
  }
  if (goal.completed && goal.minutesCompleted) {
    return streak >= 3
      ? `Both daily targets crushed on a ${streak}-day streak! Try a Weak Keys drill to keep sharpening.`
      : 'Both daily word and duration goals completed! Great consistency today.';
  }
  if (goal.percent >= 70 && !goal.completed) {
    return `Almost there—just ${goal.remainingWords} words left to hit today's word target and claim +${DAILY_GOAL_BONUS_XP} bonus XP.`;
  }
  if (streak >= 5) {
    return `You are on a ${streak}-day streak. Protect the momentum with one focused session today.`;
  }
  const latest = store.sessions[0];
  if (latest && latest.accuracy >= 98) {
    return `Razor-sharp ${latest.accuracy}% accuracy on your last run. Try nudging your pace up 5 WPM next.`;
  }
  if (latest && latest.accuracy < 92) {
    return 'Slow down by 10% on tricky words—fewer backspaces instantly lifts your real WPM.';
  }
  return `${goal.remainingWords} words remaining for today's goal. Short, rhythmic bursts beat long tired sessions.`;
}

export function getWeeklySeries(sessions: SessionResult[]) {
  const days: {
    label: string;
    dateKey: string;
    avgWpm: number;
    bestWpm: number;
    sessionsCount: number;
    avgAccuracy: number;
    practiceMinutes: number;
  }[] = [];

  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getLocalDateKey(d);
    const label = d.toLocaleDateString(undefined, { weekday: 'short' });
    const daySessions = sessions.filter((s) => getLocalDateKey(new Date(s.timestamp)) === key);
    if (daySessions.length === 0) {
      days.push({
        label,
        dateKey: key,
        avgWpm: 0,
        bestWpm: 0,
        sessionsCount: 0,
        avgAccuracy: 0,
        practiceMinutes: 0,
      });
    } else {
      const avgWpm = Math.round(
        daySessions.reduce((sum, s) => sum + s.wpm, 0) / daySessions.length
      );
      const bestWpm = daySessions.reduce((max, s) => Math.max(max, s.wpm), 0);
      const avgAccuracy = Math.round(
        daySessions.reduce((sum, s) => sum + s.accuracy, 0) / daySessions.length
      );
      const practiceMinutes = Math.round(
        (daySessions.reduce((sum, s) => sum + s.elapsedSeconds, 0) / 60) * 10
      ) / 10;
      days.push({
        label,
        dateKey: key,
        avgWpm,
        bestWpm,
        sessionsCount: daySessions.length,
        avgAccuracy,
        practiceMinutes,
      });
    }
  }
  return days;
}

export function getMonthlySeries(sessions: SessionResult[]) {
  // 30-day rolling series grouped into 4 weekly buckets + recent 30d improvement delta
  const buckets: {
    label: string;
    dateKey: string;
    avgWpm: number;
    bestWpm: number;
    sessionsCount: number;
    avgAccuracy: number;
  }[] = [];

  const today = new Date();
  today.setHours(23, 59, 59, 999);

  for (let w = 3; w >= 0; w--) {
    const end = new Date(today);
    end.setDate(today.getDate() - w * 7);
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    start.setHours(0, 0, 0, 0);

    const startMs = start.getTime();
    const endMs = end.getTime();

    const subset = sessions.filter((s) => s.timestamp >= startMs && s.timestamp <= endMs);
    const label = w === 0 ? 'This Wk' : w === 1 ? 'Last Wk' : `${w}w Ago`;
    const dateKey = `${start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}–${end.toLocaleDateString(undefined, { day: 'numeric' })}`;

    if (subset.length === 0) {
      buckets.push({
        label,
        dateKey,
        avgWpm: 0,
        bestWpm: 0,
        sessionsCount: 0,
        avgAccuracy: 0,
      });
    } else {
      buckets.push({
        label,
        dateKey,
        avgWpm: Math.round(subset.reduce((sum, s) => sum + s.wpm, 0) / subset.length),
        bestWpm: subset.reduce((max, s) => Math.max(max, s.wpm), 0),
        sessionsCount: subset.length,
        avgAccuracy: Math.round(subset.reduce((sum, s) => sum + s.accuracy, 0) / subset.length),
      });
    }
  }

  return buckets;
}

export function exportSessionsToCsv(store: StoredAppData): string {
  const escapeCsv = (val: string | number | boolean | undefined) => {
    const str = val === undefined ? '' : String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    'Date',
    'Source',
    'Mode',
    'Challenge Title',
    'Difficulty',
    'Duration Target (s)',
    'Elapsed (s)',
    'WPM',
    'Accuracy (%)',
    'Correct Chars',
    'Incorrect Chars',
    'Mistakes',
    'Total Words',
    'XP Earned',
    'Score',
  ];

  const rows = store.sessions.map((s) => [
    new Date(s.timestamp).toISOString(),
    s.source,
    s.mode,
    s.challengeTitle ?? '',
    s.difficulty,
    s.durationTarget,
    s.elapsedSeconds,
    s.wpm,
    s.accuracy,
    s.correctChars,
    s.incorrectChars,
    s.mistakeCount,
    s.totalWords,
    s.xpEarned,
    s.bonusScore ?? '',
  ]);

  return [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join(
    '\n'
  );
}

export function formatDurationCompact(totalSeconds: number): string {
  if (totalSeconds <= 0) return '0m';
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = Math.floor(totalSeconds % 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs > 0 ? `${secs}s` : ''}`.trim();
  return `${secs}s`;
}

export function getCoachingFeedback(
  wpm: number,
  accuracy: number,
  mistakes: number,
  completionReason: SessionResult['completionReason']
): { headline: string; tip: string } {
  if (completionReason === 'sudden-death') {
    return {
      headline: 'Sudden-Death Run Ended',
      tip: 'Slow your cadence by roughly 10% on tricky consonant pairs. Clean rhythm outlasts frantic bursts.',
    };
  }
  if (completionReason === 'mistake-limit') {
    return {
      headline: 'Endless Streak Complete',
      tip: 'You pushed through until hitting the 10-mistake limit. Check Weak Keys in Progress & Statistics to target those errors.',
    };
  }
  if (accuracy >= 98 && wpm >= 75) {
    return {
      headline: 'Commanding Pace & Precision',
      tip: 'Elite control. Push your ceiling on Hard Time Attack or chase the Hyperdrive 100 WPM badge.',
    };
  }
  if (accuracy >= 98) {
    return {
      headline: 'Flawless Precision Control',
      tip: 'Incredible accuracy discipline. Trust your rhythm and look one full word ahead to raise your WPM.',
    };
  }
  if (accuracy >= 96 && wpm >= 50) {
    return {
      headline: 'Sharp & Consistent Rhythm',
      tip: 'Your accuracy base is locked in. Practice looking one word ahead of the caret to lift raw speed.',
    };
  }
  if (accuracy < 90) {
    return {
      headline: 'Prioritize Accuracy First',
      tip: `You logged ${mistakes} error${mistakes === 1 ? '' : 's'}. Launch a personalized Weak Keys drill to turn those letters into strengths.`,
    };
  }
  if (wpm >= 60) {
    return {
      headline: 'Strong Forward Momentum',
      tip: 'Great speed already. Tightening accuracy above 96% will unlock even higher effective WPM.',
    };
  }
  return {
    headline: 'Solid Foundation Logged',
    tip: 'Short daily runs build lasting muscle memory. Try a 30-second Speed Rush to stretch your rhythm.',
  };
}
