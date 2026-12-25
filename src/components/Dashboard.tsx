import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Gauge,
  Keyboard,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { StoredAppData } from '../types';
import {
  computeDashboardSummary,
  DAILY_GOAL_BONUS_XP,
  formatDurationCompact,
  getDailyGoalStatus,
  getEffectiveStreak,
  getMotivationalMessage,
  getWeeklySeries,
} from '../services/storage';
import { ACHIEVEMENTS } from '../data/achievements';
import { WeeklyWpmChart } from './Charts';
import { AchievementIcon } from './CelebrationOverlay';

interface DashboardProps {
  store: StoredAppData;
  onStartPractice: () => void;
  onOpenChallenges: () => void;
  onOpenProgress: () => void;
  onOpenSettings: () => void;
}

const HERO_BG = '/src/assets/images/dashboard_hero_bg_1798204297552.jpg';

export function Dashboard({
  store,
  onStartPractice,
  onOpenChallenges,
  onOpenProgress,
  onOpenSettings,
}: DashboardProps) {
  const [heroFailed, setHeroFailed] = useState(false);

  const summary = computeDashboardSummary(store);
  const streak = getEffectiveStreak(store.streak);
  const dailyGoal = getDailyGoalStatus(store);
  const motivation = getMotivationalMessage(store);
  const weeklyData = getWeeklySeries(store.sessions);
  const recentRuns = store.sessions.slice(0, 6);
  const hasRuns = store.sessions.length > 0;

  const unlockedCount = Object.keys(store.achievements).length;
  const featuredBadges = ACHIEVEMENTS.slice(0, 6);

  return (
    <div className="view-enter space-y-6">
      {/* Welcome Hero Banner */}
      <section className="hero-dark-overlay glass-panel rounded-2xl relative overflow-hidden min-h-[235px] flex items-center">
        {!heroFailed ? (
          <img
            src={HERO_BG}
            alt="Abstract dark navy glass light trails"
            referrerPolicy="no-referrer"
            onError={() => setHeroFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-75"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(ellipse 65% 80% at 80% 40%, rgba(139,92,246,0.28), rgba(56,189,248,0.16) 45%, rgba(4,7,18,0.95) 85%)',
            }}
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#040712]/95 via-[#060b1d]/82 to-[#040712]/28"
        />

        <div className="relative z-10 p-7 md:p-10 w-full flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="space-y-4 max-w-xl">
            <div className="text-xs font-medium text-sky-300 tracking-wide">
              Level {summary.levelInfo.level} · {summary.levelInfo.title} · {unlockedCount}/{ACHIEVEMENTS.length} Badges
            </div>
            <h1 className="font-display text-3xl md:text-[42px] font-bold tracking-tight leading-[1.1] text-slate-50 text-balance">
              Welcome back, <span className="text-gradient-brand">{store.settings.playerName}</span>
            </h1>
            <p className="text-sm md:text-base text-slate-300 leading-relaxed">
              {hasRuns
                ? `You have logged ${summary.totalSessions} session${summary.totalSessions === 1 ? '' : 's'} with a personal best of ${summary.bestWpm} WPM. Keep the momentum rolling with a focused sprint.`
                : 'Ready to sharpen your speed and accuracy? Launch your first session in the Practice Arena to establish your baseline and start climbing ranks.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartPractice}
                className="btn-primary-glow inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                <Keyboard className="w-4 h-4" />
                Start Practicing
              </button>
              <button
                type="button"
                onClick={onOpenChallenges}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-medium text-slate-200 bg-slate-900/65 hover:bg-slate-800/80 border border-slate-700/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                Challenge Mode
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Level XP Progress Module */}
          <div className="hero-level-card w-full lg:w-[278px] rounded-xl bg-slate-950/60 backdrop-blur-md border border-slate-700/50 p-5 space-y-3 shrink-0">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Current Typing Level</span>
              <span className="font-mono font-semibold tabular-nums text-violet-300">
                LV {summary.levelInfo.level}
              </span>
            </div>
            <div className="font-display text-2xl font-bold text-slate-50 leading-none">
              {summary.levelInfo.title}
            </div>
            <div className="space-y-1.5 pt-1">
              <div className="h-2 w-full rounded-full bg-slate-800/90 overflow-hidden">
                <div
                  className="h-full rounded-full progress-glow"
                  style={{ width: `${Math.max(hasRuns ? 4 : 0, summary.levelInfo.progressPercent)}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-400">
                <span>{summary.levelInfo.currentXpInLevel} XP</span>
                <span>{summary.levelInfo.xpForNextLevel} XP to next</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Motivation & 4 Daily Improvement Goals Strip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {dailyGoal.completed && dailyGoal.minutesCompleted ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : (
                <Target className="w-5 h-5 text-sky-400" />
              )}
              <div>
                <h2 className="font-display text-base font-semibold text-slate-50">
                  Daily Improvement Goals
                </h2>
                <p className="text-xs text-slate-400">
                  {dailyGoal.completed
                    ? `Word goal completed · +${DAILY_GOAL_BONUS_XP} bonus XP claimed`
                    : `${dailyGoal.remainingWords} words left for +${DAILY_GOAL_BONUS_XP} bonus XP`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="text-xs font-medium text-slate-400 hover:text-sky-300 transition-colors cursor-pointer whitespace-nowrap"
            >
              Adjust Goals
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Words</span>
                <span className={`font-mono tabular-nums ${dailyGoal.completed ? 'text-emerald-300' : 'text-sky-300'}`}>
                  {dailyGoal.percent}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-900/90 overflow-hidden">
                <div className="h-full rounded-full progress-glow" style={{ width: `${dailyGoal.percent}%` }} />
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-300">
                {dailyGoal.wordsToday}/{dailyGoal.goalWords}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Duration</span>
                <span className={`font-mono tabular-nums ${dailyGoal.minutesCompleted ? 'text-emerald-300' : 'text-sky-300'}`}>
                  {dailyGoal.minutesPercent}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-900/90 overflow-hidden">
                <div className="h-full rounded-full progress-glow" style={{ width: `${dailyGoal.minutesPercent}%` }} />
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-300">
                {dailyGoal.minutesToday}m/{dailyGoal.goalMinutes}m
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Target WPM</span>
                <span className={`font-mono tabular-nums ${dailyGoal.wpmCompleted ? 'text-emerald-300' : 'text-violet-300'}`}>
                  {dailyGoal.wpmPercent}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-900/90 overflow-hidden">
                <div className="h-full rounded-full progress-glow" style={{ width: `${dailyGoal.wpmPercent}%` }} />
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-300">
                {dailyGoal.bestWpmToday}/{dailyGoal.targetWpm}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-400">Accuracy</span>
                <span className={`font-mono tabular-nums ${dailyGoal.accuracyCompleted ? 'text-emerald-300' : 'text-emerald-300/80'}`}>
                  {dailyGoal.accuracyPercent}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-900/90 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${dailyGoal.accuracyPercent}%`,
                    background: 'linear-gradient(90deg, #10b981, #38bdf8)',
                  }}
                />
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-300">
                {dailyGoal.avgAccToday}%/{dailyGoal.targetAccuracy}%
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 flex flex-col justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-medium text-violet-300">
            <Sparkles className="w-4 h-4" />
            <span>Daily Coach</span>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{motivation}</p>
          <div className="text-xs text-slate-500 font-mono tabular-nums">
            Lifetime: {summary.totalWordsTyped.toLocaleString()} words · {summary.totalCharactersTyped.toLocaleString()} chars
          </div>
        </div>
      </section>

      {/* Primary KPI Grid */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4">
        <StatCard
          label="Best WPM"
          value={String(summary.bestWpm)}
          unit="WPM"
          accent="text-sky-300"
          icon={<Trophy className="w-4 h-4 text-sky-400" />}
          hint={hasRuns ? 'All-time peak' : 'Complete a run'}
        />
        <StatCard
          label="Average WPM"
          value={String(summary.averageWpm)}
          unit="WPM"
          accent="text-slate-50"
          icon={<Gauge className="w-4 h-4 text-violet-400" />}
          hint={hasRuns ? `${summary.totalSessions} total runs` : 'Baseline pending'}
        />
        <StatCard
          label="Average Accuracy"
          value={String(summary.averageAccuracy)}
          unit="%"
          accent={summary.averageAccuracy >= 95 ? 'text-emerald-300' : 'text-slate-50'}
          icon={<Target className="w-4 h-4 text-emerald-400" />}
          hint={hasRuns ? 'Across saved runs' : 'Target 95%+'}
        />
        <StatCard
          label="Practice Time"
          value={formatDurationCompact(summary.totalPracticeSeconds)}
          accent="text-slate-50"
          icon={<Clock className="w-4 h-4 text-indigo-300" />}
          hint={hasRuns ? `${summary.totalCharactersTyped.toLocaleString()} chars` : 'Timer starts on play'}
        />
        <StatCard
          label="Daily Streak"
          value={String(streak)}
          unit={streak === 1 ? 'day' : 'days'}
          accent={streak > 0 ? 'text-amber-300' : 'text-slate-50'}
          icon={<Flame className="w-4 h-4 text-amber-400" />}
          hint={store.streak.longest > 0 ? `Longest: ${store.streak.longest}d` : 'Practice today'}
          className="col-span-2 md:col-span-1"
        />
      </section>

      {/* Main Analytics Split: Weekly Graph + Recent Activity */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <div className="xl:col-span-7 glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-50">
                Weekly Performance
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Average WPM recorded across the last 7 days
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenProgress}
              className="text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Full Statistics
            </button>
          </div>

          <WeeklyWpmChart data={weeklyData} height={235} />

          {!hasRuns && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800/70">
              <p className="text-xs text-slate-400">
                Your 7-day speed curve fills in automatically once you finish your first session.
              </p>
              <button
                type="button"
                onClick={onStartPractice}
                className="text-xs font-semibold text-violet-300 hover:text-violet-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                Run first test
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="xl:col-span-5 glass-panel rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-50">
                Recent Activity
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Latest completed practice and challenge runs
              </p>
            </div>
            {recentRuns.length > 0 && (
              <span className="text-xs font-mono tabular-nums text-slate-400">
                Last {recentRuns.length}
              </span>
            )}
          </div>

          {recentRuns.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4 gap-3 rounded-xl border border-dashed border-slate-800/80">
              <div className="w-11 h-11 rounded-xl bg-slate-900/90 border border-slate-700/60 flex items-center justify-center text-sky-400">
                <Keyboard className="w-5 h-5" />
              </div>
              <div className="space-y-1 max-w-xs">
                <div className="text-sm font-medium text-slate-200">No sessions recorded yet</div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Complete a quick 15s or 30s drill to see your WPM, accuracy, and XP logs right here.
                </p>
              </div>
              <button
                type="button"
                onClick={onStartPractice}
                className="mt-1 px-4 py-2 rounded-lg text-xs font-semibold text-white btn-primary-glow cursor-pointer whitespace-nowrap"
              >
                Open Practice Arena
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/70 flex-1">
              {recentRuns.map((run) => {
                const dateLabel = new Date(run.timestamp).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                });
                return (
                  <div
                    key={run.id}
                    className="py-3 first:pt-1 last:pb-0 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-100 truncate">
                        {run.source === 'challenge' && run.challengeTitle
                          ? run.challengeTitle
                          : `${run.mode === 'paragraph' ? 'Paragraph' : 'Words'} · ${run.difficulty.charAt(0).toUpperCase() + run.difficulty.slice(1)}`}
                      </div>
                      <div className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <span>{dateLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{run.totalWords} words</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-violet-300">+{run.xpEarned} XP</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0 font-mono tabular-nums">
                      <div className="text-sm font-semibold text-sky-300">{run.wpm} WPM</div>
                      <div className="text-xs text-slate-400">{run.accuracy}% acc</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Achievement Badges Preview Strip */}
      <section className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-violet-400" />
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-50">
                Achievement Badges
              </h2>
              <p className="text-xs text-slate-400">
                {unlockedCount} of {ACHIEVEMENTS.length} unlocked
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenProgress}
            className="text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            View All Badges
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {featuredBadges.map((badge) => {
            const unlocked = Boolean(store.achievements[badge.id]);
            return (
              <div
                key={badge.id}
                className={`rounded-xl p-3.5 border transition-all flex flex-col items-center text-center gap-2 ${
                  unlocked
                    ? 'bg-gradient-to-b from-violet-500/18 to-sky-500/10 border-violet-400/40'
                    : 'bg-slate-950/45 border-slate-800/70 opacity-60'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                    unlocked
                      ? 'bg-violet-500/25 border-violet-400/50 text-sky-300'
                      : 'bg-slate-900 border-slate-800 text-slate-500'
                  }`}
                >
                  <AchievementIcon name={badge.icon} className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-100 leading-tight">
                    {badge.title}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                    {unlocked ? 'Unlocked' : `+${badge.xpReward} XP`}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  unit?: string;
  accent: string;
  icon: React.ReactNode;
  hint: string;
  className?: string;
}

function StatCard({ label, value, unit, accent, icon, hint, className = '' }: StatCardProps) {
  return (
    <div className={`glass-panel rounded-2xl p-5 flex flex-col justify-between gap-3 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-slate-400 font-medium">{label}</span>
        {icon}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className={`font-display text-3xl font-bold tabular-nums leading-none ${accent}`}>
          {value}
        </span>
        {unit && <span className="text-xs font-mono text-slate-500">{unit}</span>}
      </div>
      <div className="text-[11px] text-slate-500">{hint}</div>
    </div>
  );
}
