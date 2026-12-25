import React from 'react';
import {
  Crosshair,
  Trophy,
  Flame,
  AlertTriangle,
  Play,
} from 'lucide-react';
import { StoredGameData } from './types';
import {
  computeLevelInfo,
  formatSecondsCompact,
  getWeakKeys,
  getWeeklyChartData,
} from './storage';
import { ACHIEVEMENTS } from './wordBanks';
import { ScreenShell, renderAchievementIcon } from './GameOverlays';
import { arcadeAudio } from './audioEngine';

interface StatisticsViewProps {
  data: StoredGameData;
  onPracticeWeakKeys: () => void;
  onBack: () => void;
}

export const StatisticsView: React.FC<StatisticsViewProps> = ({
  data,
  onPracticeWeakKeys,
  onBack,
}) => {
  const sessions = data.sessions;
  const totalSessions = sessions.length;
  const totalWords = sessions.reduce((s, r) => s + r.wordsDestroyed, 0);
  const totalChars = sessions.reduce((s, r) => s + r.totalCharsTyped, 0);
  const totalMistakes = sessions.reduce((s, r) => s + r.mistakes, 0);
  const totalTime = sessions.reduce((s, r) => s + r.survivalSeconds, 0);
  const avgWpm =
    totalSessions > 0 ? Math.round(sessions.reduce((s, r) => s + r.wpm, 0) / totalSessions) : 0;
  const avgAcc =
    totalSessions > 0
      ? Math.round(sessions.reduce((s, r) => s + r.accuracy, 0) / totalSessions)
      : 0;

  const levelInfo = computeLevelInfo(data.totalXp);
  const weakKeys = getWeakKeys(data);
  const weekly = getWeeklyChartData(sessions);
  const maxWeeklyWpm = Math.max(40, ...weekly.map((d) => d.avgWpm));

  return (
    <ScreenShell
      eyebrow="Real Recorded Telemetry"
      title="Statistics"
      subtitle="Every metric, weak-key breakdown, and chart is computed strictly from your completed Word Invaders missions."
      onBack={onBack}
      action={
        <div className="rounded-2xl border border-violet-500/35 bg-[#080d1f]/85 px-5 py-3 text-right">
          <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-violet-300 uppercase">
            {levelInfo.title} · Level {levelInfo.level}
          </p>
          <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-white">
            {data.totalXp.toLocaleString()} Total XP
          </p>
          <div className="mt-1.5 h-1.5 w-36 overflow-hidden rounded-full bg-slate-900">
            <div
              className="progress-glow h-full rounded-full"
              style={{ width: `${Math.max(4, levelInfo.progressPercent)}%` }}
            />
          </div>
        </div>
      }
    >
      {/* Core KPI Grid */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <KpiCard label="Average WPM" value={String(avgWpm)} accent="text-sky-300" />
        <KpiCard
          label="Highest WPM"
          value={String(data.highScores.bestWpm)}
          accent="text-violet-300"
        />
        <KpiCard
          label="Average Accuracy"
          value={totalSessions > 0 ? `${avgAcc}%` : '—'}
          accent={avgAcc >= 95 ? 'text-emerald-300' : 'text-white'}
        />
        <KpiCard
          label="Words Destroyed"
          value={totalWords.toLocaleString()}
          accent="text-amber-300"
        />
        <KpiCard
          label="Characters Typed"
          value={totalChars.toLocaleString()}
          accent="text-slate-100"
        />
        <KpiCard
          label="Total Mistakes"
          value={totalMistakes.toLocaleString()}
          accent="text-rose-300"
        />
        <KpiCard
          label="Total Game Time"
          value={formatSecondsCompact(totalTime)}
          accent="text-slate-100"
        />
        <KpiCard
          label="Best Survival"
          value={formatSecondsCompact(data.highScores.bestSurvivalSeconds)}
          accent="text-emerald-300"
        />
      </div>

      {/* High Score Banner Strip */}
      <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl border border-slate-800/80 bg-[#080d1f]/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-amber-400" />
            <div>
              <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Survival High Score
              </p>
              <p className="font-mono text-xl font-bold tabular-nums text-white">
                {data.highScores.survival.toLocaleString()}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-800/80 bg-[#080d1f]/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <Trophy className="h-5 w-5 text-sky-400" />
            <div>
              <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Time Attack Best
              </p>
              <p className="font-mono text-xl font-bold tabular-nums text-white">
                {data.highScores.timeAttack.toLocaleString()}
                <span className="ml-2 text-xs text-slate-400">
                  ({data.highScores.timeAttackWords}w)
                </span>
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-2xl border border-slate-800/80 bg-[#080d1f]/80 px-5 py-4">
          <div className="flex items-center gap-3">
            <Flame className="h-5 w-5 text-violet-400" />
            <div>
              <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Streak · Mistakes · Best Run
              </p>
              <p className="font-mono text-base font-bold tabular-nums text-white">
                {data.streak.current}d
                <span className="ml-2 text-xs text-rose-300">{totalMistakes.toLocaleString()} miss</span>
                <span className="ml-2 text-xs text-emerald-300">
                  {formatSecondsCompact(data.highScores.bestSurvivalSeconds)}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Progress + Weak Keys */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Weekly WPM Chart */}
        <div className="rounded-2xl border border-slate-800/80 bg-[#080d1f]/85 p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Last 7 Days · WPM</h2>
              <p className="text-xs text-slate-400">Average typing speed per day played</p>
            </div>
            <span className="font-mono text-xs tabular-nums text-slate-400">
              {totalSessions} mission{totalSessions === 1 ? '' : 's'}
            </span>
          </div>

          <div className="mt-6 flex h-44 items-end gap-3 px-1">
            {weekly.map((day, i) => {
              const pct = day.avgWpm > 0 ? Math.max(8, (day.avgWpm / maxWeeklyWpm) * 100) : 3;
              return (
                <div key={i} className="flex flex-1 flex-col items-center gap-2">
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-sky-300">
                    {day.avgWpm > 0 ? day.avgWpm : ''}
                  </span>
                  <div className="relative flex h-32 w-full items-end overflow-hidden rounded-lg bg-slate-900/80">
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${
                        day.avgWpm > 0
                          ? 'bg-gradient-to-t from-violet-600 to-sky-400 shadow-[0_0_16px_rgba(56,189,248,0.28)]'
                          : 'bg-slate-800/70'
                      }`}
                      style={{ height: `${pct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Weak Keys Detection */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-800/80 bg-[#080d1f]/85 p-5">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              Weak Keys
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Letters with the lowest accuracy from your actual keystrokes.
            </p>

            {weakKeys.length === 0 ? (
              <div className="mt-6 rounded-xl border border-slate-800/70 bg-slate-950/60 p-5 text-center text-xs text-slate-400">
                No missed keys recorded yet. Play a mission to unlock targeted weak-key analysis.
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {weakKeys.slice(0, 5).map((wk) => (
                  <div key={wk.key} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/40 bg-rose-500/15 font-mono text-sm font-bold text-rose-200 uppercase">
                        {wk.key}
                      </span>
                      <div>
                        <p className="font-mono text-xs tabular-nums text-slate-200">
                          {wk.accuracy}% acc · {wk.misses} miss{wk.misses === 1 ? '' : 'es'}
                        </p>
                        {wk.topConfusion && (
                          <p className="text-[11px] text-slate-500">
                            Often hit <span className="font-mono text-slate-300 uppercase">{wk.topConfusion.typed}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-900">
                      <div
                        className="h-full rounded-full bg-rose-400"
                        style={{ width: `${Math.max(8, wk.accuracy)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={weakKeys.length === 0}
            onClick={() => {
              arcadeAudio.playUiClick();
              onPracticeWeakKeys();
            }}
            className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold uppercase tracking-wider transition ${
              weakKeys.length > 0
                ? 'border border-emerald-500/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                : 'cursor-not-allowed border border-slate-800 bg-slate-900/50 text-slate-500'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            Drill Weak Keys
          </button>
        </div>
      </div>

      {/* Achievements */}
      <div className="mt-6 rounded-2xl border border-slate-800/80 bg-[#080d1f]/85 p-5">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">Achievements</h2>
          <span className="font-mono text-xs tabular-nums text-amber-300">
            {Object.keys(data.achievements).length} / {ACHIEVEMENTS.length} unlocked
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ACHIEVEMENTS.map((ach) => {
            const unlocked = Boolean(data.achievements[ach.id]);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-3.5 transition ${
                  unlocked
                    ? 'border-amber-400/45 bg-amber-500/10'
                    : 'border-slate-800/70 bg-slate-950/50 opacity-55'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={unlocked ? 'text-amber-300' : 'text-slate-500'}>
                    {renderAchievementIcon(ach.icon, 'h-4 w-4')}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">+{ach.xpReward} XP</span>
                </div>
                <p className="mt-2 font-display text-sm font-bold text-white">{ach.title}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{ach.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Missions */}
      <div className="mt-6 rounded-2xl border border-slate-800/80 bg-[#080d1f]/85 p-5">
        <h2 className="font-display text-lg font-bold text-white">Recent Missions</h2>
        {sessions.length === 0 ? (
          <div className="mt-4 rounded-xl border border-slate-800/60 bg-slate-950/50 p-8 text-center text-sm text-slate-400">
            No missions logged yet. Blast your first wave of words to start building your flight log.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 font-mono text-[10px] tracking-wider text-slate-400 uppercase">
                  <th className="pb-2.5 pr-4">Mode</th>
                  <th className="pb-2.5 pr-4">Outcome</th>
                  <th className="pb-2.5 pr-4 text-right">Score</th>
                  <th className="pb-2.5 pr-4 text-right">WPM</th>
                  <th className="pb-2.5 pr-4 text-right">Acc</th>
                  <th className="pb-2.5 pr-4 text-right">Words</th>
                  <th className="pb-2.5 pr-4 text-right">Time</th>
                  <th className="pb-2.5 text-right">Played</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono tabular-nums">
                {sessions.slice(0, 12).map((s) => (
                  <tr key={s.id} className="text-slate-200 hover:bg-slate-900/40">
                    <td className="py-2.5 pr-4 font-sans font-semibold text-white">{s.label}</td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`text-[11px] font-semibold uppercase ${
                          s.victory ? 'text-emerald-300' : 'text-rose-400'
                        }`}
                      >
                        {s.victory ? 'Clear' : 'Defeat'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-right">{s.score.toLocaleString()}</td>
                    <td className="py-2.5 pr-4 text-right text-sky-300">{s.wpm}</td>
                    <td className="py-2.5 pr-4 text-right">{s.accuracy}%</td>
                    <td className="py-2.5 pr-4 text-right">{s.wordsDestroyed}</td>
                    <td className="py-2.5 pr-4 text-right text-slate-400">
                      {formatSecondsCompact(s.survivalSeconds)}
                    </td>
                    <td className="py-2.5 text-right text-slate-500">
                      {new Date(s.timestamp).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalSessions === 0 && (
        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={() => {
              arcadeAudio.playUiClick();
              onBack();
            }}
            className="btn-primary-glow inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold text-white uppercase tracking-wider"
          >
            <Play className="h-4 w-4" />
            Launch First Mission
          </button>
        </div>
      )}
    </ScreenShell>
  );
};

const KpiCard: React.FC<{ label: string; value: string; accent: string }> = ({
  label,
  value,
  accent,
}) => (
  <div className="rounded-2xl border border-slate-800/80 bg-[#080d1f]/82 p-4">
    <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">{label}</p>
    <p className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${accent}`}>{value}</p>
  </div>
);
