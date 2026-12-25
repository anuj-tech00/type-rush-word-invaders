import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Infinity as InfinityIcon,
  ShieldAlert,
  Target,
  Timer,
  Zap,
} from 'lucide-react';
import { ChallengeDefinition, Difficulty, StoredAppData } from '../types';
import {
  buildTimeAttackChallenge,
  CHALLENGE_CATEGORY_META,
  CHALLENGES,
  FEATURED_CHALLENGES,
} from '../data/challenges';

interface ChallengeModeProps {
  store: StoredAppData;
  onStartChallenge: (challenge: ChallengeDefinition) => void;
}

const CHALLENGE_BANNER = '/src/assets/images/challenge_arena_bg_1798204298369.jpg';

const TIER_COLORS: Record<string, string> = {
  bronze: 'text-amber-400',
  silver: 'text-slate-200',
  gold: 'text-yellow-300',
  apex: 'text-sky-300',
};

type LadderFilter = 'all' | 'time-attack' | 'sudden-death' | 'accuracy-tiers';

const LADDER_TABS: { id: LadderFilter; label: string }[] = [
  { id: 'all', label: 'All Tiers' },
  { id: 'time-attack', label: 'Time-Attack Tiers' },
  { id: 'sudden-death', label: 'Sudden-Death' },
  { id: 'accuracy-tiers', label: 'Accuracy Tiers' },
];

export function ChallengeMode({ store, onStartChallenge }: ChallengeModeProps) {
  const [selectedLadder, setSelectedLadder] = useState<LadderFilter>('all');
  const [timeAttackDifficulty, setTimeAttackDifficulty] = useState<Difficulty>('medium');
  const [imgFailed, setImgFailed] = useState(false);

  const timeAttackChallenge = buildTimeAttackChallenge(timeAttackDifficulty);
  const pb = store.personalBests;
  const clearedLadderCount = CHALLENGES.filter((c) => Boolean(store.challengeClears[c.id])).length;

  const groupedCategories: ('time-attack' | 'sudden-death' | 'accuracy-tiers')[] =
    selectedLadder === 'all'
      ? ['time-attack', 'sudden-death', 'accuracy-tiers']
      : [selectedLadder];

  return (
    <div className="view-enter space-y-9">
      {/* Hero Banner */}
      <div className="hero-dark-overlay glass-panel rounded-2xl relative overflow-hidden min-h-[195px] flex items-center">
        {!imgFailed ? (
          <img
            src={CHALLENGE_BANNER}
            alt="Matte mechanical keyboard keycaps lit in purple and blue"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
        ) : (
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 75% 40%, rgba(139,92,246,0.28), rgba(56,189,248,0.12) 45%, rgba(4,7,18,0.95) 85%)',
            }}
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#040712]/95 via-[#070b1a]/82 to-[#040712]/35"
        />

        <div className="relative z-10 p-7 md:p-9 flex flex-col md:flex-row md:items-end justify-between gap-6 w-full">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-sky-300 tracking-wide">
              4 Core Game Modes · Classic Tier Ladder
            </div>
            <h1 className="font-display text-3xl md:text-4xl font-bold text-slate-50 tracking-tight text-balance">
              Challenge Mode
            </h1>
            <p className="text-sm md:text-base text-slate-300 leading-relaxed">
              Push your limits across Speed Rush, Accuracy Master, Endless Mode, and scored Time Attack—then climb the classic precision ladder below.
            </p>
          </div>

          <div className="flex items-center gap-6 shrink-0 font-mono tabular-nums">
            <div>
              <div className="text-[11px] text-slate-400">Best Speed Rush</div>
              <div className="text-2xl font-bold text-sky-300">
                {pb.speedRushWords}
                <span className="text-xs text-slate-400 ml-1">words</span>
              </div>
            </div>
            <div className="h-9 w-px bg-slate-700/60" />
            <div>
              <div className="text-[11px] text-slate-400">Time Attack High</div>
              <div className="text-2xl font-bold text-violet-300">
                {pb.timeAttackScore.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Featured Core Game Modes */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-slate-800/70">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-50">
              Featured Game Modes
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Dedicated competitive arenas with live feedback and saved personal records
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* A. Speed Rush */}
          {(() => {
            const sr = FEATURED_CHALLENGES[0];
            return (
              <div className="glass-panel-interactive rounded-2xl p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-300">
                      <Zap className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono tabular-nums text-sky-300">
                      30s Sprint · +{sr.xpBonus} XP max
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-slate-50">Speed Rush</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{sr.description}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800/70 flex items-center justify-between gap-4">
                  <div className="text-xs font-mono tabular-nums text-slate-300">
                    {pb.speedRushWords > 0
                      ? `High: ${pb.speedRushWords} words · ${pb.speedRushWpm} WPM`
                      : 'No high score yet'}
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartChallenge(sr)}
                    className="btn-primary-glow inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Play Speed Rush
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* B. Accuracy Master */}
          {(() => {
            const am = FEATURED_CHALLENGES[1];
            const amRecord = store.challengeClears[am.id];
            return (
              <div className="glass-panel-interactive rounded-2xl p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300">
                      <Target className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono tabular-nums text-emerald-300">
                      98%+ Reward · +{am.xpBonus} XP
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-slate-50">Accuracy Master</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{am.description}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800/70 flex items-center justify-between gap-4">
                  <div className="text-xs font-mono tabular-nums text-slate-300">
                    {amRecord
                      ? `Best: ${amRecord.bestAccuracy}% acc · ${amRecord.bestWpm} WPM`
                      : 'Target: 98% or higher'}
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartChallenge(am)}
                    className="btn-primary-glow inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Play Accuracy
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* C. Endless Mode */}
          {(() => {
            const em = FEATURED_CHALLENGES[2];
            return (
              <div className="glass-panel-interactive rounded-2xl p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-violet-500/15 border border-violet-400/35 flex items-center justify-center text-violet-300">
                      <InfinityIcon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-mono tabular-nums text-violet-300">
                      Unlimited · 10-Mistake Limit
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-slate-50">Endless Mode</h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">{em.description}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800/70 flex items-center justify-between gap-4">
                  <div className="text-xs font-mono tabular-nums text-slate-300">
                    {pb.endlessWords > 0
                      ? `Best: ${pb.endlessWords} words · ${pb.endlessWpm} WPM`
                      : 'Endless continuous flow'}
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartChallenge(em)}
                    className="btn-primary-glow inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Start Endless
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })()}

          {/* D. Time Attack with Difficulty Selector */}
          <div className="glass-panel-interactive rounded-2xl p-6 flex flex-col justify-between gap-5 relative overflow-hidden">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300">
                  <Timer className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono tabular-nums text-amber-300">
                  {timeAttackChallenge.duration}s Limit · +{timeAttackChallenge.xpBonus} XP
                </span>
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-slate-50">Time Attack</h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  {timeAttackChallenge.description}
                </p>
              </div>

              {/* Difficulty selection inside Time Attack card */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/75 border border-slate-800/80 w-fit">
                {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setTimeAttackDifficulty(diff)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                      timeAttackDifficulty === diff
                        ? 'bg-sky-500/25 text-sky-200 border border-sky-400/35'
                        : 'text-slate-400 hover:text-slate-100 border border-transparent'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/70 flex items-center justify-between gap-4">
              <div className="text-xs font-mono tabular-nums text-slate-300">
                {pb.timeAttackScore > 0
                  ? `Best Score: ${pb.timeAttackScore.toLocaleString()} PTS`
                  : 'Speed + accuracy score'}
              </div>
              <button
                type="button"
                onClick={() => onStartChallenge(timeAttackChallenge)}
                className="btn-primary-glow inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
              >
                Launch Attack
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Classic Precision & Endurance Ladder (Preserved) */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-50">
              Precision Ladder · {clearedLadderCount}/{CHALLENGES.length} Cleared
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Classic sudden-death runs and tiered speed-accuracy gates
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-950/65 border border-slate-800/80 w-fit">
            {LADDER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedLadder(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedLadder === tab.id
                    ? 'bg-violet-600/90 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-8">
          {groupedCategories.map((cat) => {
            const items = CHALLENGES.filter((c) => c.category === cat);
            const meta = CHALLENGE_CATEGORY_META[cat];

            return (
              <div key={cat} className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-2 border-b border-slate-800/70">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-slate-100 flex items-center gap-2">
                      {cat === 'time-attack' && <Timer className="w-4 h-4 text-sky-400" />}
                      {cat === 'sudden-death' && <ShieldAlert className="w-4 h-4 text-rose-400" />}
                      {cat === 'accuracy-tiers' && <Award className="w-4 h-4 text-violet-400" />}
                      {meta.label}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{meta.summary}</p>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {items.filter((i) => Boolean(store.challengeClears[i.id])).length}/{items.length} cleared
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {items.map((challenge) => {
                    const record = store.challengeClears[challenge.id];
                    const isCleared = Boolean(record);

                    return (
                      <div
                        key={challenge.id}
                        className="glass-panel-interactive rounded-2xl p-5 flex flex-col justify-between gap-5"
                        style={
                          isCleared ? { borderColor: 'rgba(52, 211, 153, 0.32)' } : undefined
                        }
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`font-medium ${
                                challenge.tier
                                  ? TIER_COLORS[challenge.tier] ?? 'text-violet-300'
                                  : challenge.category === 'sudden-death'
                                  ? 'text-rose-300'
                                  : 'text-sky-300'
                              }`}
                            >
                              {challenge.subtitle}
                            </span>
                            {isCleared ? (
                              <span className="inline-flex items-center gap-1 text-emerald-300 font-medium whitespace-nowrap">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Cleared
                              </span>
                            ) : (
                              <span className="font-mono tabular-nums text-violet-300/90 whitespace-nowrap">
                                +{challenge.xpBonus} XP
                              </span>
                            )}
                          </div>

                          <div>
                            <h4 className="font-display text-lg font-semibold text-slate-50">
                              {challenge.title}
                            </h4>
                            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                              {challenge.description}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono tabular-nums text-slate-300 pt-1">
                            <span className="capitalize">{challenge.difficulty}</span>
                            <span aria-hidden="true" className="text-slate-600">·</span>
                            <span>{challenge.duration}s</span>
                            {challenge.targetWpm !== undefined && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="inline-flex items-center gap-1 text-sky-300">
                                  <Zap className="w-3 h-3" />
                                  {challenge.targetWpm}+ WPM
                                </span>
                              </>
                            )}
                            {challenge.minAccuracy !== undefined && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="inline-flex items-center gap-1 text-violet-300">
                                  <Target className="w-3 h-3" />
                                  {challenge.minAccuracy}%+
                                </span>
                              </>
                            )}
                            {challenge.category === 'sudden-death' && (
                              <>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="text-rose-300">0 Errors</span>
                              </>
                            )}
                          </div>
                        </div>

                        <div className="pt-3 border-t border-slate-800/70 flex items-center justify-between gap-3">
                          <div className="text-[11px] font-mono tabular-nums text-slate-400 truncate">
                            {record
                              ? `Best: ${record.bestWpm} WPM · ${record.bestAccuracy}%`
                              : 'Not attempted yet'}
                          </div>
                          <button
                            type="button"
                            onClick={() => onStartChallenge(challenge)}
                            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                              isCleared
                                ? 'bg-slate-800/90 hover:bg-slate-700 text-slate-100 border border-slate-700/80'
                                : 'btn-primary-glow text-white'
                            }`}
                          >
                            {isCleared ? 'Replay' : 'Launch'}
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
