import { ArrowRight, Keyboard, Sparkles, Target } from 'lucide-react';
import {
  ChallengeDefinition,
  PersonalizedRecommendation,
  WeakKeyAnalysis,
} from '../types';
import { createPersonalizedChallenge } from '../data/personalizedPractice';

interface WeakKeysPanelProps {
  analysis: WeakKeyAnalysis;
  recommendation: PersonalizedRecommendation;
  onLaunchPersonalized: (challenge: ChallengeDefinition) => void;
  onStartPractice: () => void;
}

const KEYBOARD_ROWS = [
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm'],
];

export function WeakKeysPanel({
  analysis,
  recommendation,
  onLaunchPersonalized,
  onStartPractice,
}: WeakKeysPanelProps) {
  if (!analysis.hasTelemetry) {
    return (
      <section className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <Target className="w-5 h-5 text-violet-400" />
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Weak Keys & Personalized Practice
            </h2>
            <p className="text-xs text-slate-400">
              Real per-key accuracy and confused letter combinations appear automatically after your first run.
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-dashed border-slate-800/80 p-8 text-center space-y-3">
          <Keyboard className="w-7 h-7 text-slate-500 mx-auto" />
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            No keystroke errors have been logged yet. TYPE RUSH never fabricates stats—complete one practice session so we can pinpoint your weakest letters and generate custom drills.
          </p>
          <button
            type="button"
            onClick={onStartPractice}
            className="btn-primary-glow inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer"
          >
            Start First Session
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="glass-panel rounded-2xl p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-50 flex items-center gap-2">
            <Target className="w-5 h-5 text-violet-400" />
            Weak Key Detection & Personalized Practice
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
            Analyzed {analysis.totalTrackedKeystrokes.toLocaleString()} real recorded keystrokes
          </p>
        </div>

        {recommendation.hasEnoughData && (
          <button
            type="button"
            onClick={() => onLaunchPersonalized(createPersonalizedChallenge(recommendation))}
            className="btn-primary-glow inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            Practice Weak Keys
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Personalized Recommendation Banner */}
      <div className="rounded-xl p-4 bg-slate-950/55 border border-violet-400/30 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-violet-300">
            Recommended Difficulty:{' '}
            <span className="capitalize text-slate-100 font-semibold">
              {recommendation.recommendedDifficulty}
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">{recommendation.summary}</p>
          <p className="text-[11px] text-slate-400">{recommendation.difficultyReason}</p>
        </div>
        {recommendation.focusKeys.length > 0 && (
          <div className="flex items-center gap-1.5 shrink-0">
            {recommendation.focusKeys.map((k) => (
              <span
                key={k}
                className="w-8 h-8 rounded-lg bg-rose-500/18 border border-rose-400/40 font-mono text-xs font-bold uppercase text-rose-300 flex items-center justify-center"
              >
                {k}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Three-column real telemetry breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Most Mistyped Letters */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-300">Most Mistyped Keys</h3>
          {analysis.weakestKeys.length === 0 ? (
            <p className="text-xs text-emerald-300">Zero missed keys recorded so far.</p>
          ) : (
            <div className="space-y-2.5">
              {analysis.weakestKeys.slice(0, 6).map((item) => (
                <div key={item.key} className="flex items-center gap-3">
                  <span className="w-9 h-8 rounded-lg bg-slate-900 border border-slate-700/70 font-mono text-xs font-bold text-slate-100 flex items-center justify-center shrink-0">
                    {item.displayKey === 'Space' ? 'SPC' : item.displayKey}
                  </span>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-slate-300">{item.accuracy}% acc</span>
                      <span className="text-rose-300">
                        {item.misses}/{item.attempts} miss
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.accuracy}%`,
                          background:
                            item.accuracy >= 92
                              ? '#34d399'
                              : item.accuracy >= 80
                              ? '#fbbf24'
                              : '#fb7185',
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Confused Letter Pairs */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-300">Frequently Confused Pairs</h3>
          {analysis.confusedPairs.length === 0 ? (
            <p className="text-xs text-slate-400">No repeated substitution errors logged yet.</p>
          ) : (
            <div className="divide-y divide-slate-800/70">
              {analysis.confusedPairs.slice(0, 6).map((pair, idx) => (
                <div
                  key={`${pair.expected}_${pair.typed}_${idx}`}
                  className="py-2 first:pt-0 flex items-center justify-between gap-3 text-xs font-mono"
                >
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 uppercase">
                      {pair.expected === ' ' ? 'SPC' : pair.expected}
                    </span>
                    <span className="text-slate-500">→ typed</span>
                    <span className="px-2 py-0.5 rounded bg-rose-500/18 text-rose-300 uppercase">
                      {pair.typed === ' ' ? 'SPC' : pair.typed}
                    </span>
                  </div>
                  <span className="text-slate-400 tabular-nums">{pair.count}×</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Difficult Word Combinations (Bigrams) */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-slate-300">Difficult Letter Pairs</h3>
          {analysis.difficultBigrams.length === 0 ? (
            <p className="text-xs text-slate-400">No missed 2-letter combinations recorded yet.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {analysis.difficultBigrams.slice(0, 6).map((bg) => (
                <div
                  key={bg.bigram}
                  className="rounded-xl p-3 bg-slate-950/55 border border-slate-800/80 space-y-1"
                >
                  <div className="font-mono text-sm font-bold uppercase text-slate-100">
                    {bg.bigram}
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-rose-300">
                    {bg.accuracy}% acc
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-slate-500">
                    {bg.misses} miss / {bg.attempts}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Keyboard Accuracy Heatmap */}
      <div className="pt-4 border-t border-slate-800/70 space-y-3 overflow-x-auto">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-300">Individual Key Accuracy Map</h3>
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span className="text-emerald-300">95–100%</span>
            <span className="text-amber-300">85–94%</span>
            <span className="text-rose-300">&lt;85%</span>
            <span className="text-slate-500">No data</span>
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5 min-w-[490px] py-1">
          {KEYBOARD_ROWS.map((row, rowIdx) => (
            <div
              key={rowIdx}
              className="flex items-center gap-1.5"
              style={{ marginLeft: rowIdx === 1 ? '18px' : rowIdx === 2 ? '36px' : 0 }}
            >
              {row.map((letter) => {
                const info = analysis.allKeyAccuracy[letter];
                let styleClass =
                  'bg-slate-950/50 border-slate-800/70 text-slate-500';
                if (info) {
                  if (info.accuracy >= 95) {
                    styleClass =
                      'bg-emerald-500/18 border-emerald-400/35 text-emerald-300';
                  } else if (info.accuracy >= 85) {
                    styleClass =
                      'bg-amber-500/18 border-amber-400/35 text-amber-300';
                  } else {
                    styleClass =
                      'bg-rose-500/22 border-rose-400/45 text-rose-300';
                  }
                }
                return (
                  <div
                    key={letter}
                    title={
                      info
                        ? `${letter.toUpperCase()}: ${info.accuracy}% (${info.hits}/${info.attempts})`
                        : `${letter.toUpperCase()}: No data yet`
                    }
                    className={`w-11 h-11 rounded-lg border flex flex-col items-center justify-center leading-none select-none transition-colors ${styleClass}`}
                  >
                    <span className="font-mono text-xs font-bold uppercase">{letter}</span>
                    {info && (
                      <span className="font-mono text-[9px] tabular-nums mt-0.5 opacity-90">
                        {info.accuracy}%
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
