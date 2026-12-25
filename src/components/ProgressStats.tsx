import { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Clock,
  Infinity as InfinityIcon,
  Keyboard,
  Search,
  Target,
  Timer,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import {
  ChallengeDefinition,
  Difficulty,
  PracticeMode,
  SessionResult,
  StoredAppData,
  TestDuration,
} from '../types';
import {
  analyzeWeakKeys,
  computeDashboardSummary,
  formatDurationCompact,
  getDailyGoalStatus,
  getMonthlySeries,
  getWeeklySeries,
} from '../services/storage';
import { buildPersonalizedRecommendation } from '../data/personalizedPractice';
import { ACHIEVEMENTS } from '../data/achievements';
import {
  AccuracyTrendChart,
  MetricBarChart,
  MiniWpmSparkline,
  WeeklyWpmChart,
} from './Charts';
import { AchievementIcon } from './CelebrationOverlay';
import { WeakKeysPanel } from './WeakKeysPanel';

interface ProgressStatsProps {
  store: StoredAppData;
  onStartPractice: () => void;
  onLaunchPersonalized: (challenge: ChallengeDefinition) => void;
}

const DURATIONS: TestDuration[] = [15, 30, 60, 120];

export function ProgressStats({
  store,
  onStartPractice,
  onLaunchPersonalized,
}: ProgressStatsProps) {
  const [diffFilter, setDiffFilter] = useState<'all' | Difficulty>('all');
  const [modeFilter, setModeFilter] = useState<'all' | PracticeMode>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSession, setSelectedSession] = useState<SessionResult | null>(null);

  const summary = computeDashboardSummary(store);
  const weeklyData = useMemo(() => getWeeklySeries(store.sessions), [store.sessions]);
  const monthlyData = useMemo(() => getMonthlySeries(store.sessions), [store.sessions]);
  const dailyGoal = useMemo(() => getDailyGoalStatus(store), [store]);
  const weakAnalysis = useMemo(() => analyzeWeakKeys(store), [store]);
  const recommendation = useMemo(
    () => buildPersonalizedRecommendation(store, weakAnalysis),
    [store, weakAnalysis]
  );

  const pb = store.personalBests;
  const unlockedCount = Object.keys(store.achievements).length;

  const filteredSessions = useMemo(() => {
    return store.sessions.filter((s) => {
      if (diffFilter !== 'all' && s.difficulty !== diffFilter) return false;
      if (modeFilter !== 'all' && s.mode !== modeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const label = `${s.challengeTitle ?? ''} ${s.mode} ${s.difficulty} ${s.passagePreview}`.toLowerCase();
        if (!label.includes(q)) return false;
      }
      return true;
    });
  }, [diffFilter, modeFilter, searchQuery, store.sessions]);

  const recordsByDuration = useMemo(() => {
    return DURATIONS.map((sec) => {
      const subset = store.sessions.filter(
        (s) => s.durationTarget === sec && s.challengeCategory !== 'endless'
      );
      if (subset.length === 0) return { duration: sec, bestWpm: 0, avgAcc: 0, count: 0 };
      const bestWpm = subset.reduce((max, s) => Math.max(max, s.wpm), 0);
      const avgAcc = Math.round(subset.reduce((sum, s) => sum + s.accuracy, 0) / subset.length);
      return { duration: sec, bestWpm, avgAcc, count: subset.length };
    });
  }, [store.sessions]);

  const difficultyBars = useMemo(() => {
    const tiers: Difficulty[] = ['easy', 'medium', 'hard'];
    return tiers.map((tier) => {
      const subset = store.sessions.filter((s) => s.difficulty === tier);
      const avgWpm =
        subset.length === 0
          ? 0
          : Math.round(subset.reduce((sum, s) => sum + s.wpm, 0) / subset.length);
      return {
        label: tier.charAt(0).toUpperCase() + tier.slice(1),
        value: avgWpm,
        sublabel: `${subset.length} run${subset.length === 1 ? '' : 's'}`,
      };
    });
  }, [store.sessions]);

  const practiceTimeBars = useMemo(
    () =>
      weeklyData.map((d) => ({
        label: d.label,
        value: d.practiceMinutes,
        sublabel: d.sessionsCount > 0 ? `${d.sessionsCount}r` : undefined,
      })),
    [weeklyData]
  );

  const monthlyBars = useMemo(
    () =>
      monthlyData.map((m) => ({
        label: m.label,
        value: m.avgWpm,
        sublabel: m.dateKey,
      })),
    [monthlyData]
  );

  const recentTrendDelta = useMemo(() => {
    if (store.sessions.length < 4) return null;
    const recent = store.sessions.slice(0, 3);
    const prev = store.sessions.slice(3, 6);
    if (prev.length === 0) return null;
    const recAvg = Math.round(recent.reduce((s, r) => s + r.wpm, 0) / recent.length);
    const prevAvg = Math.round(prev.reduce((s, r) => s + r.wpm, 0) / prev.length);
    return recAvg - prevAvg;
  }, [store.sessions]);

  const badgeGallery = (
    <section className="glass-panel rounded-2xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Award className="w-5 h-5 text-violet-400" />
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Achievement Badges
            </h2>
            <p className="text-xs text-slate-400">
              {unlockedCount} of {ACHIEVEMENTS.length} badges earned
            </p>
          </div>
        </div>
        <div className="w-40 h-2 rounded-full bg-slate-900 overflow-hidden border border-slate-800">
          <div
            className="h-full rounded-full progress-glow"
            style={{ width: `${Math.round((unlockedCount / ACHIEVEMENTS.length) * 100)}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {ACHIEVEMENTS.map((badge) => {
          const unlocked = store.achievements[badge.id];
          return (
            <div
              key={badge.id}
              className={`rounded-xl p-4 border flex items-start gap-3.5 transition-all ${
                unlocked
                  ? 'bg-gradient-to-br from-violet-500/18 via-slate-900/60 to-sky-500/12 border-violet-400/40'
                  : 'bg-slate-950/50 border-slate-800/75 opacity-65'
              }`}
            >
              <div
                className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                  unlocked
                    ? 'bg-violet-500/25 border-violet-400/50 text-sky-300'
                    : 'bg-slate-900 border-slate-800 text-slate-500'
                }`}
              >
                <AchievementIcon name={badge.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="text-sm font-semibold text-slate-100 leading-tight truncate">
                  {badge.title}
                </div>
                <p className="text-xs text-slate-400 leading-snug">{badge.description}</p>
                <div className="text-[11px] font-mono tabular-nums pt-0.5">
                  {unlocked ? (
                    <span className="text-emerald-300">
                      Unlocked ·{' '}
                      {new Date(unlocked.unlockedAt).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </span>
                  ) : (
                    <span className="text-violet-300">+{badge.xpReward} XP reward</span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );

  if (store.sessions.length === 0) {
    return (
      <div className="view-enter space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-50 tracking-tight">
            Progress & Statistics
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real performance analytics, weak-key detection, personalized drills, and saved session history.
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-12 flex flex-col items-center justify-center text-center gap-4 min-h-[280px]">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 border border-slate-700/60 flex items-center justify-center text-violet-400">
            <BarChart3 className="w-7 h-7" />
          </div>
          <div className="space-y-1.5 max-w-md">
            <h2 className="font-display text-xl font-semibold text-slate-100">
              No statistics collected yet
            </h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Finish your first typing session to unlock daily, weekly, and monthly trend charts, weak-key heatmaps, and searchable history.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartPractice}
            className="btn-primary-glow inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer mt-2"
          >
            <Keyboard className="w-4 h-4" />
            Start Practicing
          </button>
        </div>

        <WeakKeysPanel
          analysis={weakAnalysis}
          recommendation={recommendation}
          onLaunchPersonalized={onLaunchPersonalized}
          onStartPractice={onStartPractice}
        />

        {badgeGallery}
      </div>
    );
  }

  return (
    <div className="view-enter space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-50 tracking-tight">
            Progress & Statistics
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {summary.totalSessions} session{summary.totalSessions === 1 ? '' : 's'} ·{' '}
            {formatDurationCompact(summary.totalPracticeSeconds)} practiced ·{' '}
            {summary.totalCharactersTyped.toLocaleString()} characters ·{' '}
            {summary.totalWordsTyped.toLocaleString()} words
          </p>
        </div>
        {recentTrendDelta !== null && (
          <div className="text-xs font-mono tabular-nums text-slate-300">
            Recent trend:{' '}
            <span className={recentTrendDelta >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
              {recentTrendDelta >= 0 ? '+' : ''}
              {recentTrendDelta} WPM
            </span>{' '}
            vs previous runs
          </div>
        )}
      </div>

      {/* Mode Personal Best Records */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-panel rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Highest WPM</span>
            <Trophy className="w-4 h-4 text-sky-400" />
          </div>
          <div className="font-display text-3xl font-bold tabular-nums text-sky-300 leading-none">
            {pb.bestWpm}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500">
            Avg {summary.averageWpm} WPM
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Avg Accuracy</span>
            <Target className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="font-display text-3xl font-bold tabular-nums text-emerald-300 leading-none">
            {summary.averageAccuracy}%
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500">
            Peak {pb.bestAccuracy}%
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Speed Rush</span>
            <Zap className="w-4 h-4 text-sky-300" />
          </div>
          <div className="font-display text-3xl font-bold tabular-nums text-slate-50 leading-none">
            {pb.speedRushWords}
            <span className="text-xs font-mono text-slate-500 ml-1">w</span>
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500">
            Best {pb.speedRushWpm} WPM
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-4 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Endless Best</span>
            <InfinityIcon className="w-4 h-4 text-violet-400" />
          </div>
          <div className="font-display text-3xl font-bold tabular-nums text-violet-300 leading-none">
            {pb.endlessWords}
            <span className="text-xs font-mono text-slate-500 ml-1">w</span>
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500">
            Best {pb.endlessWpm} WPM
          </div>
        </div>
        <div className="glass-panel rounded-2xl p-4 space-y-1.5 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Time Attack</span>
            <Timer className="w-4 h-4 text-amber-400" />
          </div>
          <div className="font-display text-3xl font-bold tabular-nums text-amber-300 leading-none">
            {pb.timeAttackScore.toLocaleString()}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500">
            {formatDurationCompact(summary.totalPracticeSeconds)} total
          </div>
        </div>
      </div>

      {/* 4 Daily Improvement Goals Snapshot */}
      <section className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Daily Improvement Goals
            </h2>
            <p className="text-xs text-slate-400">
              Today&apos;s live progress toward your four personal targets
            </p>
          </div>
          <Clock className="w-4 h-4 text-sky-400" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <GoalMiniBar
            label="Target WPM"
            current={`${dailyGoal.bestWpmToday}`}
            target={`${dailyGoal.targetWpm} WPM`}
            percent={dailyGoal.wpmPercent}
            done={dailyGoal.wpmCompleted}
          />
          <GoalMiniBar
            label="Target Accuracy"
            current={`${dailyGoal.avgAccToday}%`}
            target={`${dailyGoal.targetAccuracy}%`}
            percent={dailyGoal.accuracyPercent}
            done={dailyGoal.accuracyCompleted}
          />
          <GoalMiniBar
            label="Daily Duration"
            current={`${dailyGoal.minutesToday}m`}
            target={`${dailyGoal.goalMinutes}m`}
            percent={dailyGoal.minutesPercent}
            done={dailyGoal.minutesCompleted}
          />
          <GoalMiniBar
            label="Daily Words"
            current={`${dailyGoal.wordsToday}`}
            target={`${dailyGoal.goalWords}w`}
            percent={dailyGoal.percent}
            done={dailyGoal.completed}
          />
        </div>
      </section>

      {/* Weak Keys Detection & Personalized Practice */}
      <WeakKeysPanel
        analysis={weakAnalysis}
        recommendation={recommendation}
        onLaunchPersonalized={onLaunchPersonalized}
        onStartPractice={onStartPractice}
      />

      {/* Charts Grid: Daily WPM + Weekly Accuracy */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 glass-panel rounded-2xl p-6 space-y-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Daily WPM Progress
            </h2>
            <p className="text-xs text-slate-400">Last 7 days average speed</p>
          </div>
          <WeeklyWpmChart data={weeklyData} height={225} />
        </div>

        <div className="xl:col-span-5 glass-panel rounded-2xl p-6 space-y-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Weekly Accuracy Trend
            </h2>
            <p className="text-xs text-slate-400">Average accuracy percentage per active day</p>
          </div>
          <AccuracyTrendChart data={weeklyData} height={225} />
        </div>
      </div>

      {/* Charts Grid: Monthly Improvement + Practice Time + Difficulty */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              Monthly Improvement
            </h2>
            <p className="text-xs text-slate-400">4-week average WPM progression</p>
          </div>
          <MetricBarChart data={monthlyBars} height={190} />
        </div>

        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              Daily Practice Time
            </h2>
            <p className="text-xs text-slate-400">Minutes logged over last 7 days</p>
          </div>
          <MetricBarChart
            data={practiceTimeBars}
            height={190}
            suffix="m"
            gradient="linear-gradient(180deg, #34d399 0%, #0ea5e9 100%)"
          />
        </div>

        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-50">
              WPM by Difficulty
            </h2>
            <p className="text-xs text-slate-400">Compare pace across complexity tiers</p>
          </div>
          <MetricBarChart data={difficultyBars} height={190} />
        </div>
      </div>

      {/* Duration Records */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {recordsByDuration.map((rec) => (
          <div key={rec.duration} className="glass-panel rounded-2xl p-5 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-mono">{rec.duration}s Record</span>
              <span className="font-mono tabular-nums text-slate-500">
                {rec.count} run{rec.count === 1 ? '' : 's'}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-3xl font-bold tabular-nums text-slate-50 leading-none">
                {rec.bestWpm}
              </span>
              <span className="text-xs font-mono text-slate-500">WPM</span>
            </div>
            <div className="text-xs font-mono tabular-nums text-slate-400">
              {rec.count > 0 ? `Avg acc: ${rec.avgAcc}%` : 'No runs yet'}
            </div>
          </div>
        ))}
      </div>

      {/* Achievement Badges Gallery */}
      {badgeGallery}

      {/* Filterable Session History */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Session History
            </h2>
            <p className="text-xs text-slate-400">
              Showing {filteredSessions.length} of {store.sessions.length} saved runs · Click any row to inspect details
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter runs..."
                className="pl-8 pr-3 py-2 rounded-lg text-xs bg-slate-950/70 border border-slate-800 text-slate-200 placeholder:text-slate-500 focus:border-sky-400/60 outline-none w-44"
              />
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950/70 border border-slate-800">
              {(['all', 'easy', 'medium', 'hard'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setDiffFilter(tier)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    diffFilter === tier
                      ? 'bg-violet-600/90 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {tier === 'all' ? 'All' : tier.charAt(0).toUpperCase() + tier.slice(1)}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950/70 border border-slate-800">
              {(['all', 'paragraph', 'words'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModeFilter(m)}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    modeFilter === m
                      ? 'bg-sky-500/25 text-sky-200'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {m === 'all' ? 'Both' : m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-slate-800/80 text-xs text-slate-400 font-medium">
                <th className="py-2.5 pr-4">Date & Time</th>
                <th className="py-2.5 px-3">Game Mode</th>
                <th className="py-2.5 px-3">Difficulty</th>
                <th className="py-2.5 px-3 text-right">WPM</th>
                <th className="py-2.5 px-3 text-right">Accuracy</th>
                <th className="py-2.5 px-3 text-right">Mistakes</th>
                <th className="py-2.5 px-3 text-right">Duration</th>
                <th className="py-2.5 pl-3 text-right">XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs text-slate-400">
                    No runs match your current filters.
                  </td>
                </tr>
              ) : (
                filteredSessions.map((run) => (
                  <tr
                    key={run.id}
                    onClick={() => setSelectedSession(run)}
                    className="hover:bg-slate-800/35 transition-colors cursor-pointer"
                  >
                    <td className="py-3 pr-4 text-xs font-mono tabular-nums text-slate-400 whitespace-nowrap">
                      {new Date(run.timestamp).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}{' '}
                      {new Date(run.timestamp).toLocaleTimeString(undefined, {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 px-3 text-slate-100 whitespace-nowrap">
                      <span className="font-medium">
                        {run.source === 'challenge' && run.challengeTitle
                          ? run.challengeTitle
                          : run.mode === 'paragraph'
                          ? 'Paragraph Practice'
                          : 'Word Drill'}
                      </span>
                      {run.bonusScore !== undefined && (
                        <span className="ml-2 text-xs font-mono text-amber-300">
                          · {run.bonusScore.toLocaleString()} pts
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-300 capitalize">
                      {run.difficulty}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-sky-300">
                      {run.wpm}
                    </td>
                    <td
                      className={`py-3 px-3 text-right font-mono tabular-nums ${
                        run.accuracy >= 98
                          ? 'text-emerald-300'
                          : run.accuracy < 88
                          ? 'text-rose-300'
                          : 'text-slate-200'
                      }`}
                    >
                      {run.accuracy}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-400">
                      {run.mistakeCount}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-300">
                      {run.elapsedSeconds.toFixed(1)}s
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums text-xs text-violet-300">
                      +{run.xpEarned}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Session Inspection Modal */}
      {selectedSession && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
          onClick={() => setSelectedSession(null)}
        >
          <div
            className="glass-panel rounded-2xl p-6 md:p-7 max-w-xl w-full space-y-5 shadow-2xl level-up-pop"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs text-sky-300 font-medium">
                  {new Date(selectedSession.timestamp).toLocaleString()}
                </div>
                <h3 className="font-display text-2xl font-bold text-slate-50 mt-0.5">
                  {selectedSession.source === 'challenge' && selectedSession.challengeTitle
                    ? selectedSession.challengeTitle
                    : `${selectedSession.mode === 'paragraph' ? 'Paragraph' : 'Words'} · ${selectedSession.difficulty.charAt(0).toUpperCase() + selectedSession.difficulty.slice(1)}`}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSession(null)}
                aria-label="Close session detail"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 font-mono tabular-nums">
              <div className="rounded-xl p-3 bg-slate-950/60 border border-slate-800/80">
                <div className="text-[11px] text-slate-400">WPM</div>
                <div className="text-2xl font-bold text-sky-300">{selectedSession.wpm}</div>
              </div>
              <div className="rounded-xl p-3 bg-slate-950/60 border border-slate-800/80">
                <div className="text-[11px] text-slate-400">Accuracy</div>
                <div className="text-2xl font-bold text-emerald-300">{selectedSession.accuracy}%</div>
              </div>
              <div className="rounded-xl p-3 bg-slate-950/60 border border-slate-800/80">
                <div className="text-[11px] text-slate-400">Mistakes</div>
                <div className="text-2xl font-bold text-rose-300">{selectedSession.mistakeCount}</div>
              </div>
            </div>

            <div className="text-xs text-slate-400 flex flex-wrap gap-x-4 gap-y-1 font-mono tabular-nums">
              <span>{selectedSession.correctChars} correct chars</span>
              <span>·</span>
              <span>{selectedSession.totalWords} words</span>
              <span>·</span>
              <span>{selectedSession.elapsedSeconds.toFixed(1)}s duration</span>
              <span>·</span>
              <span className="text-violet-300">+{selectedSession.xpEarned} XP</span>
            </div>

            <MiniWpmSparkline samples={selectedSession.wpmHistory} height={115} />

            {selectedSession.passagePreview && (
              <p className="text-xs font-mono text-slate-400 leading-relaxed p-3 rounded-xl bg-slate-950/50 border border-slate-800/70">
                {selectedSession.passagePreview}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function GoalMiniBar({
  label,
  current,
  target,
  percent,
  done,
}: {
  label: string;
  current: string;
  target: string;
  percent: number;
  done: boolean;
}) {
  return (
    <div className="rounded-xl p-4 bg-slate-950/45 border border-slate-800/75 space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400">{label}</span>
        <span className={`font-mono tabular-nums ${done ? 'text-emerald-300' : 'text-sky-300'}`}>
          {done ? 'Met' : `${percent}%`}
        </span>
      </div>
      <div className="text-sm font-mono tabular-nums text-slate-100">
        {current} <span className="text-slate-500">/ {target}</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${percent}%`,
            background: done
              ? 'linear-gradient(90deg, #10b981, #34d399)'
              : 'linear-gradient(90deg, #8b5cf6, #38bdf8)',
          }}
        />
      </div>
    </div>
  );
}
