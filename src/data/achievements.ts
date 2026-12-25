import { AchievementDefinition, SessionResult, StoredAppData } from '../types';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-run',
    title: 'Ignition',
    description: 'Complete your very first typing session.',
    icon: 'rocket',
    tier: 'bronze',
    xpReward: 75,
    category: 'consistency',
  },
  {
    id: 'speed-50',
    title: 'Velocity Spark',
    description: 'Reach 50 WPM or higher in any completed session.',
    icon: 'zap',
    tier: 'bronze',
    xpReward: 100,
    category: 'speed',
  },
  {
    id: 'speed-75',
    title: 'Turbo Surge',
    description: 'Reach 75 WPM or higher with at least 90% accuracy.',
    icon: 'zap',
    tier: 'silver',
    xpReward: 180,
    category: 'speed',
  },
  {
    id: 'speed-100',
    title: 'Hyperdrive',
    description: 'Break the 100 WPM barrier in a completed session.',
    icon: 'trophy',
    tier: 'apex',
    xpReward: 350,
    category: 'speed',
  },
  {
    id: 'accuracy-98',
    title: 'Sharpshooter',
    description: 'Finish a session with 98% or higher accuracy (20+ words).',
    icon: 'target',
    tier: 'silver',
    xpReward: 150,
    category: 'accuracy',
  },
  {
    id: 'accuracy-master-clear',
    title: 'Precision Sovereign',
    description: 'Earn the Accuracy Master reward by holding 98%+ accuracy.',
    icon: 'shield',
    tier: 'gold',
    xpReward: 220,
    category: 'accuracy',
  },
  {
    id: 'speed-rush-25',
    title: 'Rapid Fire',
    description: 'Type 25 or more words during a 30s Speed Rush run.',
    icon: 'timer',
    tier: 'silver',
    xpReward: 160,
    category: 'challenge',
  },
  {
    id: 'endless-100',
    title: 'Marathon Runner',
    description: 'Type 100 or more words in a single Endless Mode run.',
    icon: 'infinity',
    tier: 'gold',
    xpReward: 240,
    category: 'challenge',
  },
  {
    id: 'time-attack-win',
    title: 'Clockbreaker',
    description: 'Complete a full paragraph inside the Time Attack limit.',
    icon: 'award',
    tier: 'silver',
    xpReward: 180,
    category: 'challenge',
  },
  {
    id: 'streak-3',
    title: 'Momentum Locked',
    description: 'Build a 3-day typing practice streak.',
    icon: 'flame',
    tier: 'bronze',
    xpReward: 120,
    category: 'consistency',
  },
  {
    id: 'streak-7',
    title: 'Unstoppable Week',
    description: 'Maintain a 7-day typing practice streak.',
    icon: 'flame',
    tier: 'gold',
    xpReward: 300,
    category: 'consistency',
  },
  {
    id: 'daily-goal-hit',
    title: 'Target Acquired',
    description: 'Reach your daily typing word goal for the first time.',
    icon: 'sparkles',
    tier: 'silver',
    xpReward: 140,
    category: 'consistency',
  },
];

export function evaluateNewAchievements(
  store: StoredAppData,
  latestRun: SessionResult,
  newStreak: number,
  dailyGoalMet: boolean
): AchievementDefinition[] {
  const unlockedNow: AchievementDefinition[] = [];
  const totalSessions = store.sessions.length + 1;

  const has = (id: string) => Boolean(store.achievements[id]);

  const check = (id: string, condition: boolean) => {
    if (!condition || has(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) unlockedNow.push(def);
  };

  check('first-run', totalSessions >= 1);
  check('speed-50', latestRun.wpm >= 50);
  check('speed-75', latestRun.wpm >= 75 && latestRun.accuracy >= 90);
  check('speed-100', latestRun.wpm >= 100);
  check('accuracy-98', latestRun.accuracy >= 98 && latestRun.totalWords >= 20);
  check(
    'accuracy-master-clear',
    latestRun.challengeCategory === 'accuracy-master' && Boolean(latestRun.accuracyMasterReward)
  );
  check(
    'speed-rush-25',
    latestRun.challengeCategory === 'speed-rush' && latestRun.totalWords >= 25
  );
  check(
    'endless-100',
    latestRun.challengeCategory === 'endless' && latestRun.totalWords >= 100
  );
  check(
    'time-attack-win',
    latestRun.challengeCategory === 'time-attack' &&
      latestRun.completionReason === 'completed'
  );
  check('streak-3', newStreak >= 3);
  check('streak-7', newStreak >= 7);
  check('daily-goal-hit', dailyGoalMet);

  return unlockedNow;
}
