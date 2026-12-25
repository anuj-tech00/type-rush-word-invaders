import {
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Flame,
  Infinity as InfinityIcon,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { ChallengeDefinition, SessionResult } from '../types';
import { getCoachingFeedback } from '../services/storage';
import { ACHIEVEMENTS } from '../data/achievements';
import { MiniWpmSparkline } from './Charts';
import { AchievementIcon } from './CelebrationOverlay';

interface ResultScreenProps {
  result: SessionResult;
  challenge?: ChallengeDefinition | null;
  onRetry: () => void;
  onNextPassage: () => void;
  onViewProgress: () => void;
  onBackToChallenges?: () => void;
}

export function ResultScreen({
  result,
  challenge,
  onRetry,
  onNextPassage,
  onViewProgress,
  onBackToChallenges,
}: ResultScreenProps) {
  const feedback = getCoachingFeedback(
    result.wpm,
    result.accuracy,
    result.mistakeCount,
    result.completionReason
  );

  const isFailed =
    result.completionReason === 'sudden-death' ||
    (challenge?.category === 'time-attack' && result.challengePassed === false);

  const isPassedChallenge =
    challenge !== undefined && challenge !== null && result.challengePassed === true;

  const unlockedDefs = (result.unlockedAchievements ?? [])
    .map((id) => ACHIEVEMENTS.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  return (
    <div className="view-enter space-y-6 max-w-4xl mx-auto">
      {/* Banner Header */}
      <div
        className="glass-panel rounded-2xl p-6 md:p-8 relative overflow-hidden"
        style={{
          borderColor: isFailed
            ? 'rgba(251, 113, 133, 0.35)'
            : isPassedChallenge || result.accuracyMasterReward
            ? 'rgba(52, 211, 153, 0.38)'
            : 'rgba(139, 92, 246, 0.32)',
        }}
      >
        <div
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full blur-3xl opacity-25"
          style={{
            background: isFailed
              ? 'radial-gradient(circle, #fb7185, transparent 70%)'
              : 'radial-gradient(circle, #8b5cf6, transparent 70%)',
          }}
        />

        <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium tracking-wide text-slate-300">
              {isFailed ? (
                <>
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                  <span className="text-rose-300">
                    {challenge ? `${challenge.title} · Attempt Ended` : 'Run Interrupted'}
                  </span>
                </>
              ) : result.completionReason === 'mistake-limit' ? (
                <>
                  <InfinityIcon className="w-4 h-4 text-sky-400" />
                  <span className="text-sky-300">Endless Mode · 10 Mistakes Reached</span>
                </>
              ) : isPassedChallenge ? (
                <>
                  <Award className="w-4 h-4 text-emerald-400" />
                  <span className="text-emerald-300">
                    {challenge.title} ·{' '}
                    {result.accuracyMasterReward ? '98%+ Reward Earned' : 'Challenge Cleared'}
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-sky-400" />
                  <span className="text-sky-300">
                    {result.completionReason === 'completed' ? 'Passage Completed' : 'Time Complete'}
                  </span>
                </>
              )}
              {result.isPersonalBest && !isFailed && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    New Personal Best
                  </span>
                </>
              )}
              {result.dailyGoalJustCompleted && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-300">
                    <Flame className="w-3.5 h-3.5" />
                    Daily Goal Completed
                  </span>
                </>
              )}
            </div>

            <h2 className="font-display text-3xl md:text-4xl font-bold text-slate-50 tracking-tight">
              {feedback.headline}
            </h2>
            <p className="text-sm md:text-base text-slate-300 max-w-2xl leading-relaxed">
              {feedback.tip}
            </p>
          </div>

          <div className="flex flex-col items-start md:items-end shrink-0">
            <span className="text-xs text-slate-400 mb-1">
              {result.bonusScore !== undefined ? 'Time Attack Score' : 'Final Speed'}
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-5xl md:text-6xl font-bold tabular-nums text-gradient-brand leading-none">
                {result.bonusScore !== undefined ? result.bonusScore.toLocaleString() : result.wpm}
              </span>
              <span className="text-sm font-mono text-slate-400">
                {result.bonusScore !== undefined ? 'PTS' : 'WPM'}
              </span>
            </div>
            <span className="mt-2 text-xs font-mono tabular-nums text-violet-300">
              +{result.xpEarned} XP earned
              {result.bonusScore !== undefined ? ` · ${result.wpm} WPM` : ''}
            </span>
          </div>
        </div>

        {/* Challenge criteria recap */}
        {challenge && (
          <div className="relative mt-6 pt-5 border-t border-slate-800/80 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-300">
            <span className="text-slate-400 font-medium">Mode Summary:</span>
            {challenge.category === 'speed-rush' && (
              <span className="font-mono tabular-nums inline-flex items-center gap-1.5 text-sky-300">
                <Zap className="w-3.5 h-3.5" />
                {result.totalWords} words in {result.elapsedSeconds.toFixed(1)}s
              </span>
            )}
            {challenge.category === 'accuracy-master' && (
              <span className="font-mono tabular-nums inline-flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-violet-400" />
                98% Reward Threshold ·{' '}
                <span className={result.accuracyMasterReward ? 'text-emerald-300' : 'text-amber-300'}>
                  {result.accuracyMasterReward ? 'Unlocked (+Bonus XP)' : `${result.accuracy}% reached`}
                </span>
              </span>
            )}
            {challenge.category === 'endless' && (
              <span className="font-mono tabular-nums inline-flex items-center gap-1.5 text-sky-300">
                <InfinityIcon className="w-3.5 h-3.5" />
                {result.sentencesCompleted ?? 0} sentence{(result.sentencesCompleted ?? 0) === 1 ? '' : 's'} cleared · {result.mistakeCount}/10 mistakes
              </span>
            )}
            {challenge.targetWpm !== undefined && challenge.category !== 'accuracy-master' && (
              <span className="font-mono tabular-nums inline-flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-sky-400" />
                Target {challenge.targetWpm} WPM ·{' '}
                <span className={result.wpm >= challenge.targetWpm ? 'text-emerald-300' : 'text-rose-300'}>
                  {result.wpm >= challenge.targetWpm ? 'Met' : 'Short'}
                </span>
              </span>
            )}
            {challenge.minAccuracy !== undefined && challenge.category !== 'accuracy-master' && (
              <span className="font-mono tabular-nums inline-flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-violet-400" />
                Min {challenge.minAccuracy}% Acc ·{' '}
                <span className={result.accuracy >= challenge.minAccuracy ? 'text-emerald-300' : 'text-rose-300'}>
                  {result.accuracy >= challenge.minAccuracy ? 'Met' : 'Short'}
                </span>
              </span>
            )}
            {challenge.category === 'sudden-death' && (
              <span className="font-mono tabular-nums inline-flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
                0 Mistakes Allowed ·{' '}
                <span className={result.mistakeCount === 0 ? 'text-emerald-300' : 'text-rose-300'}>
                  {result.mistakeCount} Logged
                </span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Stat breakdown */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="glass-panel rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1.5">Accuracy</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-100">
            {result.accuracy}%
          </div>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1.5">Correct Chars</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-emerald-300">
            {result.correctChars}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1.5">Incorrect Chars</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-rose-300">
            {result.incorrectChars}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {result.mistakeCount} total slip{result.mistakeCount === 1 ? '' : 's'}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-4">
          <div className="text-xs text-slate-400 mb-1.5">Total Words</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-slate-100">
            {result.totalWords}
          </div>
        </div>
        <div className="glass-panel rounded-xl p-4 col-span-2 md:col-span-1">
          <div className="text-xs text-slate-400 mb-1.5">Duration</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-sky-300">
            {result.elapsedSeconds.toFixed(1)}s
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {challenge?.isEndless ? 'Endless run' : `Target ${result.durationTarget}s`}
          </div>
        </div>
      </div>

      {/* Newly Unlocked Badges */}
      {unlockedDefs.length > 0 && (
        <div
          className="glass-panel rounded-2xl p-5 space-y-3"
          style={{ borderColor: 'rgba(139, 92, 246, 0.42)' }}
        >
          <div className="flex items-center gap-2 text-xs font-medium text-violet-300">
            <Award className="w-4 h-4" />
            <span>Achievements Unlocked This Run</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {unlockedDefs.map((badge) => (
              <div
                key={badge.id}
                className="flex items-center gap-3 p-3 rounded-xl bg-slate-950/60 border border-violet-400/25"
              >
                <div className="w-10 h-10 rounded-lg bg-violet-500/20 border border-violet-400/40 flex items-center justify-center text-sky-300 shrink-0">
                  <AchievementIcon name={badge.icon} className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-100 truncate">{badge.title}</div>
                  <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                    +{badge.xpReward} XP reward
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pace curve */}
      <div className="glass-panel rounded-2xl p-6">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">Session Pace Curve</h3>
            <p className="text-xs text-slate-400">
              {challenge?.isEndless
                ? 'Endless Mode'
                : result.mode === 'paragraph'
                ? 'Paragraph'
                : 'Words'}{' '}
              · {result.difficulty.charAt(0).toUpperCase() + result.difficulty.slice(1)} difficulty
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            Peak {Math.max(result.wpm, ...result.wpmHistory.map((h) => h.wpm))} WPM
          </span>
        </div>
        <MiniWpmSparkline samples={result.wpmHistory} />
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onRetry}
            className="btn-primary-glow inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Retry
          </button>
          <button
            type="button"
            onClick={onNextPassage}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-slate-100 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Next Passage
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {challenge && onBackToChallenges && (
            <button
              type="button"
              onClick={onBackToChallenges}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              All Challenges
            </button>
          )}
          <button
            type="button"
            onClick={onViewProgress}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-sky-300 hover:text-sky-200 hover:bg-sky-500/10 border border-sky-500/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <BarChart3 className="w-4 h-4" />
            View Progress
          </button>
        </div>
      </div>
    </div>
  );
}
