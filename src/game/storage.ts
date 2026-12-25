import {
  AchievementDef,
  Difficulty,
  DurationMinutes,
  GameRunResult,
  GameSessionRecord,
  GameSettings,
  KeyStatRecord,
  LevelInfo,
  StoredGameData,
  WeakKeyStat,
} from './types';
import { ACHIEVEMENTS } from './wordBanks';

const STORAGE_KEY = 'type_rush_word_invaders_v1';
const DATA_VERSION = 2;

export const DEFAULT_SETTINGS: GameSettings = {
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

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function sanitizeDurationMinutes(value: unknown): DurationMinutes {
  if (value === null || value === undefined) return null;
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const rounded = Math.round(value);
  if (rounded < 1 || rounded > 120) return null;
  return rounded;
}

function sanitizeDifficulty(value: unknown): Difficulty {
  return value === 'easy' || value === 'medium' || value === 'hard' ? value : 'medium';
}

export function createEmptyGameData(): StoredGameData {
  return {
    version: DATA_VERSION,
    settings: { ...DEFAULT_SETTINGS },
    totalXp: 0,
    unlockedCampaignLevel: 1,
    campaignBestScores: {},
    defeatedBossIds: [],
    highScores: {
      survival: 0,
      timeAttack: 0,
      timeAttackWords: 0,
      bestWpm: 0,
      bestSurvivalSeconds: 0,
    },
    streak: {
      current: 0,
      longest: 0,
      lastActiveDate: null,
    },
    achievements: {},
    keyStats: {},
    sessions: [],
  };
}

export function loadGameData(): StoredGameData {
  if (typeof window === 'undefined') return createEmptyGameData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyGameData();
    const parsed = JSON.parse(raw) as Partial<StoredGameData>;
    const rawSettings = parsed.settings as Partial<GameSettings> | undefined;
    return {
      version: DATA_VERSION,
      settings: {
        soundEnabled:
          typeof rawSettings?.soundEnabled === 'boolean'
            ? rawSettings.soundEnabled
            : DEFAULT_SETTINGS.soundEnabled,
        shootVolume: clampNumber(rawSettings?.shootVolume, 0, 1, DEFAULT_SETTINGS.shootVolume),
        explosionVolume: clampNumber(
          rawSettings?.explosionVolume,
          0,
          1,
          DEFAULT_SETTINGS.explosionVolume
        ),
        musicEnabled:
          typeof rawSettings?.musicEnabled === 'boolean'
            ? rawSettings.musicEnabled
            : DEFAULT_SETTINGS.musicEnabled,
        musicVolume: clampNumber(rawSettings?.musicVolume, 0, 1, DEFAULT_SETTINGS.musicVolume),
        difficulty: sanitizeDifficulty(rawSettings?.difficulty),
        visualEffects:
          typeof rawSettings?.visualEffects === 'boolean'
            ? rawSettings.visualEffects
            : DEFAULT_SETTINGS.visualEffects,
        speedMultiplier: clampNumber(
          rawSettings?.speedMultiplier,
          0.6,
          1.8,
          DEFAULT_SETTINGS.speedMultiplier
        ),
        practiceSpeed: clampNumber(
          rawSettings?.practiceSpeed,
          0.5,
          2.0,
          DEFAULT_SETTINGS.practiceSpeed
        ),
        practiceFocusWeakKeys:
          typeof rawSettings?.practiceFocusWeakKeys === 'boolean'
            ? rawSettings.practiceFocusWeakKeys
            : DEFAULT_SETTINGS.practiceFocusWeakKeys,
        preferredDurationMinutes: sanitizeDurationMinutes(rawSettings?.preferredDurationMinutes),
      },
      totalXp: Math.max(0, clampNumber(parsed.totalXp, 0, 10_000_000, 0)),
      unlockedCampaignLevel: Math.round(
        clampNumber(parsed.unlockedCampaignLevel, 1, 6, 1)
      ),
      campaignBestScores:
        parsed.campaignBestScores && typeof parsed.campaignBestScores === 'object'
          ? parsed.campaignBestScores
          : {},
      defeatedBossIds: Array.isArray(parsed.defeatedBossIds) ? parsed.defeatedBossIds : [],
      highScores: {
        survival: Math.max(0, clampNumber(parsed.highScores?.survival, 0, 100_000_000, 0)),
        timeAttack: Math.max(0, clampNumber(parsed.highScores?.timeAttack, 0, 100_000_000, 0)),
        timeAttackWords: Math.max(
          0,
          clampNumber(parsed.highScores?.timeAttackWords, 0, 100_000, 0)
        ),
        bestWpm: Math.max(0, clampNumber(parsed.highScores?.bestWpm, 0, 500, 0)),
        bestSurvivalSeconds: Math.max(
          0,
          clampNumber(parsed.highScores?.bestSurvivalSeconds, 0, 86_400, 0)
        ),
      },
      streak: {
        current: Math.max(0, Math.round(clampNumber(parsed.streak?.current, 0, 10_000, 0))),
        longest: Math.max(0, Math.round(clampNumber(parsed.streak?.longest, 0, 10_000, 0))),
        lastActiveDate:
          typeof parsed.streak?.lastActiveDate === 'string'
            ? parsed.streak.lastActiveDate
            : null,
      },
      achievements:
        parsed.achievements && typeof parsed.achievements === 'object'
          ? parsed.achievements
          : {},
      keyStats:
        parsed.keyStats && typeof parsed.keyStats === 'object' ? parsed.keyStats : {},
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    };
  } catch {
    return createEmptyGameData();
  }
}

export function saveGameData(data: StoredGameData): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-browsing errors
  }
}

export function resetGameData(): StoredGameData {
  const empty = createEmptyGameData();
  saveGameData(empty);
  return empty;
}

export function getRankTitle(level: number): string {
  if (level >= 20) return 'Star Sovereign';
  if (level >= 15) return 'Fleet Admiral';
  if (level >= 10) return 'Nova Commander';
  if (level >= 7) return 'Laser Ace';
  if (level >= 4) return 'Wing Captain';
  if (level >= 2) return 'Star Pilot';
  return 'Cadet';
}

export function computeLevelInfo(totalXp: number): LevelInfo {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  let needed = 220;
  while (remaining >= needed && level < 50) {
    remaining -= needed;
    level++;
    needed = Math.round(220 + (level - 1) * 110);
  }
  return {
    level,
    title: getRankTitle(level),
    currentXp: remaining,
    neededXp: needed,
    progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
  };
}

function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function recordGameSession(
  prev: StoredGameData,
  record: GameSessionRecord,
  keyDelta: Record<string, KeyStatRecord>,
  bonusXp = 0
): { nextData: StoredGameData; result: GameRunResult } {
  const prevLevel = computeLevelInfo(prev.totalXp);

  // Merge key telemetry
  const nextKeys: Record<string, KeyStatRecord> = { ...prev.keyStats };
  for (const [k, delta] of Object.entries(keyDelta)) {
    const existing = nextKeys[k];
    if (!existing) {
      nextKeys[k] = {
        attempts: delta.attempts,
        hits: delta.hits,
        misses: delta.misses,
        confusedWith: { ...delta.confusedWith },
      };
    } else {
      const mergedConf = { ...existing.confusedWith };
      for (const [t, c] of Object.entries(delta.confusedWith)) {
        mergedConf[t] = (mergedConf[t] ?? 0) + c;
      }
      nextKeys[k] = {
        attempts: existing.attempts + delta.attempts,
        hits: existing.hits + delta.hits,
        misses: existing.misses + delta.misses,
        confusedWith: mergedConf,
      };
    }
  }

  // Update streak
  const today = getLocalDateKey();
  const yDate = new Date();
  yDate.setDate(yDate.getDate() - 1);
  const yesterday = getLocalDateKey(yDate);

  let currentStreak = prev.streak.current;
  if (prev.streak.lastActiveDate === today) {
    currentStreak = Math.max(1, prev.streak.current);
  } else if (prev.streak.lastActiveDate === yesterday) {
    currentStreak = prev.streak.current + 1;
  } else {
    currentStreak = 1;
  }
  const longestStreak = Math.max(prev.streak.longest, currentStreak);

  // Campaign progression
  let unlockedCampaignLevel = prev.unlockedCampaignLevel;
  const campaignBestScores = { ...prev.campaignBestScores };
  if (record.mode === 'campaign' && record.campaignLevelId) {
    campaignBestScores[record.campaignLevelId] = Math.max(
      campaignBestScores[record.campaignLevelId] ?? 0,
      record.score
    );
    if (record.victory && record.campaignLevelId >= unlockedCampaignLevel) {
      unlockedCampaignLevel = Math.min(6, record.campaignLevelId + 1);
    }
  }

  // Defeated bosses
  const defeatedBossIds = [...prev.defeatedBossIds];
  if (
    record.mode === 'boss' &&
    record.victory &&
    record.bossId &&
    !defeatedBossIds.includes(record.bossId)
  ) {
    defeatedBossIds.push(record.bossId);
  }

  // High scores & personal best for the current mode
  const isNewBestScore =
    (record.mode === 'survival' && record.score > prev.highScores.survival && record.score > 0) ||
    (record.mode === 'time-attack' && record.score > prev.highScores.timeAttack && record.score > 0) ||
    (record.mode === 'campaign' &&
      record.campaignLevelId !== undefined &&
      record.score > (prev.campaignBestScores[record.campaignLevelId] ?? 0) &&
      record.score > 0);
  const isNewBestWpm = record.wpm > prev.highScores.bestWpm && record.wpm > 0;

  const highScores = {
    survival:
      record.mode === 'survival'
        ? Math.max(prev.highScores.survival, record.score)
        : prev.highScores.survival,
    timeAttack:
      record.mode === 'time-attack'
        ? Math.max(prev.highScores.timeAttack, record.score)
        : prev.highScores.timeAttack,
    timeAttackWords:
      record.mode === 'time-attack'
        ? Math.max(prev.highScores.timeAttackWords, record.wordsDestroyed)
        : prev.highScores.timeAttackWords,
    bestWpm: Math.max(prev.highScores.bestWpm, record.wpm),
    bestSurvivalSeconds:
      record.mode === 'survival'
        ? Math.max(prev.highScores.bestSurvivalSeconds, record.survivalSeconds)
        : prev.highScores.bestSurvivalSeconds,
  };

  const personalBestScore =
    record.mode === 'survival'
      ? highScores.survival
      : record.mode === 'time-attack'
      ? highScores.timeAttack
      : record.mode === 'campaign' && record.campaignLevelId
      ? campaignBestScores[record.campaignLevelId] ?? record.score
      : Math.max(
          record.score,
          ...prev.sessions.filter((s) => s.mode === record.mode).map((s) => s.score)
        );

  // Achievements evaluation
  const nextAchievements = { ...prev.achievements };
  const unlockedAchievements: AchievementDef[] = [];
  const checkAch = (id: string, cond: boolean) => {
    if (!cond || nextAchievements[id]) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (!def) return;
    nextAchievements[id] = Date.now();
    unlockedAchievements.push(def);
  };

  checkAch('first-kill', record.wordsDestroyed >= 5);
  checkAch('combo-10', record.highestCombo >= 10);
  checkAch('wpm-60', record.wpm >= 60);
  checkAch('wpm-85', record.wpm >= 85 && record.accuracy >= 92);
  checkAch('accuracy-97', record.accuracy >= 97 && record.wordsDestroyed >= 15);
  checkAch('boss-slayer', record.mode === 'boss' && record.victory);
  checkAch(
    'campaign-3',
    unlockedCampaignLevel >= 4 || (record.campaignLevelId === 3 && record.victory)
  );
  checkAch(
    'campaign-6',
    record.mode === 'campaign' && record.campaignLevelId === 6 && record.victory
  );
  checkAch('time-attack-25', record.mode === 'time-attack' && record.wordsDestroyed >= 25);
  checkAch('survival-2000', record.mode === 'survival' && record.score >= 2000);

  const achXp = unlockedAchievements.reduce((s, a) => s + a.xpReward, 0);
  const totalXpEarned = record.xpEarned + bonusXp + achXp;
  const nextTotalXp = prev.totalXp + totalXpEarned;
  const nextLevel = computeLevelInfo(nextTotalXp);

  const savedRecord: GameSessionRecord = {
    ...record,
    xpEarned: totalXpEarned,
  };

  const nextData: StoredGameData = {
    ...prev,
    totalXp: nextTotalXp,
    unlockedCampaignLevel,
    campaignBestScores,
    defeatedBossIds,
    highScores,
    streak: {
      current: currentStreak,
      longest: longestStreak,
      lastActiveDate: today,
    },
    achievements: nextAchievements,
    keyStats: nextKeys,
    sessions: [savedRecord, ...prev.sessions].slice(0, 200),
  };

  saveGameData(nextData);

  return {
    nextData,
    result: {
      ...savedRecord,
      isNewBestScore,
      isNewBestWpm,
      personalBestScore,
      leveledUp: nextLevel.level > prevLevel.level,
      previousLevel: prevLevel.level,
      newLevel: nextLevel.level,
      newRankTitle: nextLevel.title,
      unlockedAchievements,
    },
  };
}

export function getWeakKeys(data: StoredGameData): WeakKeyStat[] {
  return Object.entries(data.keyStats)
    .filter(([key, rec]) => /^[a-z]$/.test(key) && rec.misses > 0)
    .map(([key, rec]) => {
      let topConfusion: { typed: string; count: number } | undefined;
      for (const [typed, count] of Object.entries(rec.confusedWith)) {
        if (!topConfusion || count > topConfusion.count) {
          topConfusion = { typed, count };
        }
      }
      return {
        key,
        attempts: rec.attempts,
        hits: rec.hits,
        misses: rec.misses,
        accuracy: Math.max(0, Math.round((rec.hits / Math.max(1, rec.attempts)) * 100)),
        topConfusion,
      };
    })
    .sort((a, b) => a.accuracy - b.accuracy || b.misses - a.misses)
    .slice(0, 8);
}

export function getWeeklyChartData(sessions: GameSessionRecord[]) {
  const days: { label: string; avgWpm: number; avgAcc: number; words: number; count: number }[] = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getLocalDateKey(d);
    const subset = sessions.filter((s) => getLocalDateKey(new Date(s.timestamp)) === key);
    if (subset.length === 0) {
      days.push({
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        avgWpm: 0,
        avgAcc: 0,
        words: 0,
        count: 0,
      });
    } else {
      days.push({
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        avgWpm: Math.round(subset.reduce((s, r) => s + r.wpm, 0) / subset.length),
        avgAcc: Math.round(subset.reduce((s, r) => s + r.accuracy, 0) / subset.length),
        words: subset.reduce((s, r) => s + r.wordsDestroyed, 0),
        count: subset.length,
      });
    }
  }
  return days;
}

export function formatSecondsCompact(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${rem}s`;
  return `${rem}s`;
}

export function formatClockTimer(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}
