import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Crosshair,
  Home,
  Lock,
  Play,
  RotateCcw,
  Skull,
  Sparkles,
  Trophy,
  BarChart3,
  Zap,
  Target,
  Flame,
  Shield,
  Rocket,
  Award,
  Star,
} from 'lucide-react';
import {
  AchievementDef,
  BossDefinition,
  CampaignLevel,
  Difficulty,
  DurationMinutes,
  GameRunResult,
  StoredGameData,
} from './types';
import { BOSSES, CAMPAIGN_LEVELS } from './wordBanks';
import { formatSecondsCompact, getWeakKeys } from './storage';
import { arcadeAudio } from './audioEngine';
import { DurationSelector } from './DurationSelector';

export function renderAchievementIcon(icon: AchievementDef['icon'], className = 'h-4 w-4') {
  switch (icon) {
    case 'zap':
      return <Zap className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'trophy':
      return <Trophy className={className} />;
    case 'skull':
      return <Skull className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'rocket':
      return <Rocket className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
  }
}

interface CampaignSelectProps {
  data: StoredGameData;
  onSelectLevel: (level: CampaignLevel) => void;
  onBack: () => void;
}

export const CampaignSelectView: React.FC<CampaignSelectProps> = ({
  data,
  onSelectLevel,
  onBack,
}) => (
  <ScreenShell
    eyebrow="Sector Progression"
    title="Campaign Mode"
    subtitle="Clear all 6 escalating sectors to unlock new battles and earn bonus XP."
    onBack={onBack}
  >
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {CAMPAIGN_LEVELS.map((level) => {
        const unlocked = level.id <= data.unlockedCampaignLevel;
        const best = data.campaignBestScores[level.id] ?? 0;
        const cleared = level.id < data.unlockedCampaignLevel || (level.id === 6 && best > 0);

        return (
          <div
            key={level.id}
            className={`relative flex flex-col justify-between rounded-2xl border p-5 backdrop-blur-md transition ${
              unlocked
                ? 'border-slate-700/75 bg-[#080d1f]/85 hover:border-sky-400/55'
                : 'border-slate-800/60 bg-[#050814]/70 opacity-65'
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold tracking-wider text-sky-300 uppercase">
                  {level.sector}
                </span>
                {!unlocked ? (
                  <Lock className="h-4 w-4 text-slate-500" />
                ) : cleared ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : null}
              </div>
              <h3 className="mt-2 font-display text-xl font-bold text-white">{level.name}</h3>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-slate-400">
                <span className="uppercase text-violet-300">{level.difficulty}</span>
                <span>{level.wordsRequired} words</span>
                <span>+{level.xpReward} XP</span>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-800/70 pt-4">
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {best > 0 ? `Best ${best.toLocaleString()}` : unlocked ? 'Ready' : 'Locked'}
              </span>
              <button
                type="button"
                disabled={!unlocked}
                onClick={() => {
                  arcadeAudio.playUiClick();
                  onSelectLevel(level);
                }}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold uppercase tracking-wider transition ${
                  unlocked
                    ? 'btn-primary-glow text-white'
                    : 'cursor-not-allowed border border-slate-800 bg-slate-900/60 text-slate-500'
                }`}
              >
                <Play className="h-3.5 w-3.5" />
                Launch
              </button>
            </div>
          </div>
        );
      })}
    </div>
  </ScreenShell>
);

interface TimeAttackSetupProps {
  data: StoredGameData;
  onStartTimeAttack: (opts: {
    difficulty: Difficulty;
    durationMinutes: DurationMinutes;
    speedMultiplier: number;
  }) => void;
  onBack: () => void;
}

export const TimeAttackSetupView: React.FC<TimeAttackSetupProps> = ({
  data,
  onStartTimeAttack,
  onBack,
}) => {
  const [difficulty, setDifficulty] = useState<Difficulty>(data.settings.difficulty);
  const [durationMinutes, setDurationMinutes] = useState<DurationMinutes>(
    data.settings.preferredDurationMinutes ?? 3
  );
  const [speedMultiplier, setSpeedMultiplier] = useState<number>(data.settings.speedMultiplier);

  return (
    <ScreenShell
      eyebrow="Timed High-Score Sprint"
      title="Time Attack"
      subtitle="Pick a preset duration (1–15 min), enter a custom timer (1–120 min), or play Unlimited."
      onBack={onBack}
    >
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-700/75 bg-[#080d1f]/88 p-6 backdrop-blur-md sm:p-8">
        <DurationSelector
          value={durationMinutes}
          onChange={setDurationMinutes}
          allowUnlimited
          label="Mission Duration"
        />

        <div className="mt-6">
          <label className="text-xs font-semibold tracking-[0.16em] text-slate-400 uppercase">
            Difficulty
          </label>
          <div className="mt-2.5 grid grid-cols-3 gap-2.5">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  arcadeAudio.playUiClick();
                  setDifficulty(d);
                }}
                className={`rounded-xl border py-2.5 text-sm font-bold uppercase tracking-wider transition ${
                  difficulty === d
                    ? 'border-sky-400/70 bg-sky-500/20 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                    : 'border-slate-700/70 bg-slate-900/60 text-slate-400 hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold tracking-[0.16em] text-slate-400 uppercase">
              Falling Speed
            </label>
            <span className="font-mono text-sm font-bold tabular-nums text-sky-300">
              {speedMultiplier.toFixed(1)}×
            </span>
          </div>
          <input
            type="range"
            min={0.6}
            max={1.8}
            step={0.1}
            value={speedMultiplier}
            onChange={(e) => setSpeedMultiplier(parseFloat(e.target.value))}
            className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-sky-400"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-500">
            <span>0.6× Steady</span>
            <span>1.0× Standard</span>
            <span>1.8× Hyper</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            arcadeAudio.playUiClick();
            onStartTimeAttack({ difficulty, durationMinutes, speedMultiplier });
          }}
          className="btn-primary-glow mt-7 flex w-full items-center justify-center gap-2.5 rounded-xl py-3.5 text-sm font-bold uppercase tracking-wider text-white"
        >
          <Play className="h-4 w-4" />
          Launch Time Attack
        </button>
      </div>
    </ScreenShell>
  );
};

interface BossSelectProps {
  data: StoredGameData;
  onSelectBoss: (boss: BossDefinition) => void;
  onBack: () => void;
}

export const BossSelectView: React.FC<BossSelectProps> = ({ data, onSelectBoss, onBack }) => (
  <ScreenShell
    eyebrow="Dreadnought Encounters"
    title="Boss Battle"
    subtitle="Destroy long, high-value words to fire plasma salvos and shatter the mothership hull."
    onBack={onBack}
  >
    <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
      {BOSSES.map((boss) => {
        const defeated = data.defeatedBossIds.includes(boss.id);
        return (
          <div
            key={boss.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-700/75 bg-[#080d1f]/88 p-6 backdrop-blur-md transition hover:-translate-y-0.5"
            style={{
              boxShadow: `0 18px 42px -24px ${boss.accentColor}`,
            }}
          >
            <div>
              <div className="flex items-center justify-between">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-xl border"
                  style={{
                    borderColor: `${boss.accentColor}66`,
                    backgroundColor: `${boss.accentColor}1f`,
                    color: boss.accentColor,
                  }}
                >
                  <Skull className="h-6 w-6" />
                </div>
                {defeated && (
                  <span className="flex items-center gap-1 font-mono text-xs font-semibold text-emerald-300 uppercase">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Cleared
                  </span>
                )}
              </div>

              <h3 className="mt-4 font-display text-2xl font-bold text-white">{boss.name}</h3>
              <p className="mt-0.5 font-mono text-xs text-slate-400">{boss.designation}</p>

              <div className="mt-5 space-y-2 border-t border-slate-800/70 pt-4 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Hull Strength</span>
                  <span className="font-bold text-white">{boss.maxHp} Words</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Difficulty</span>
                  <span className="uppercase" style={{ color: boss.accentColor }}>
                    {boss.difficulty}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Bounty</span>
                  <span className="text-sky-300">+{boss.xpReward} XP</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                arcadeAudio.playUiClick();
                onSelectBoss(boss);
              }}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold uppercase tracking-wider text-white transition hover:brightness-110"
              style={{
                background: `linear-gradient(135deg, ${boss.accentColor}, #4f46e5)`,
                boxShadow: `0 10px 26px -10px ${boss.accentColor}`,
              }}
            >
              <Play className="h-4 w-4" />
              Engage Boss
            </button>
          </div>
        );
      })}
    </div>
  </ScreenShell>
);

interface PracticeSetupProps {
  data: StoredGameData;
  onStartPractice: (opts: {
    difficulty: Difficulty;
    speed: number;
    focusWeakKeys: boolean;
    durationMinutes: DurationMinutes;
  }) => void;
  onBack: () => void;
}

export const PracticeSetupView: React.FC<PracticeSetupProps> = ({
  data,
  onStartPractice,
  onBack,
}) => {
  const [difficulty, setDifficulty] = useState<Difficulty>(data.settings.difficulty);
  const [speed, setSpeed] = useState<number>(data.settings.practiceSpeed);
  const [durationMinutes, setDurationMinutes] = useState<DurationMinutes>(
    data.settings.preferredDurationMinutes
  );
  const weakKeys = getWeakKeys(data);
  const [focusWeakKeys, setFocusWeakKeys] = useState<boolean>(
    data.settings.practiceFocusWeakKeys && weakKeys.length > 0
  );

  return (
    <ScreenShell
      eyebrow="Zero-Risk Training"
      title="Practice Mode"
      subtitle="No lives lost. Set a custom timer or play Unlimited, tune falling speed, and target your real weak keys."
      onBack={onBack}
    >
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-700/75 bg-[#080d1f]/88 p-6 backdrop-blur-md sm:p-8">
        {/* Session Duration */}
        <DurationSelector
          value={durationMinutes}
          onChange={setDurationMinutes}
          allowUnlimited
          label="Practice Duration"
        />

        {/* Difficulty */}
        <div className="mt-6">
          <label className="text-xs font-semibold tracking-[0.16em] text-slate-400 uppercase">
            Word Difficulty
          </label>
          <div className="mt-2.5 grid grid-cols-3 gap-2.5">
            {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => {
                  arcadeAudio.playUiClick();
                  setDifficulty(d);
                }}
                className={`rounded-xl border py-2.5 text-sm font-bold uppercase tracking-wider transition ${
                  difficulty === d
                    ? 'border-sky-400/70 bg-sky-500/20 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                    : 'border-slate-700/70 bg-slate-900/60 text-slate-400 hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Speed slider */}
        <div className="mt-6">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold tracking-[0.16em] text-slate-400 uppercase">
              Word Fall Speed
            </label>
            <span className="font-mono text-sm font-bold tabular-nums text-sky-300">
              {speed.toFixed(1)}×
            </span>
          </div>
          <input
            type="range"
            min={0.5}
            max={2.0}
            step={0.1}
            value={speed}
            onChange={(e) => setSpeed(parseFloat(e.target.value))}
            className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-sky-400"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-500">
            <span>0.5× Calm</span>
            <span>1.0× Standard</span>
            <span>2.0× Turbo</span>
          </div>
        </div>

        {/* Weak Keys Drill */}
        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-950/60 p-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="flex items-center gap-2 text-sm font-bold text-white">
                <Crosshair className="h-4 w-4 text-emerald-400" />
                Target Weak Keys
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {weakKeys.length > 0
                  ? `Prioritizes words containing: ${weakKeys
                      .slice(0, 5)
                      .map((k) => k.key.toUpperCase())
                      .join(', ')}`
                  : 'Play a mission first to detect your personal weak keys.'}
              </p>
            </div>
            <button
              type="button"
              disabled={weakKeys.length === 0}
              onClick={() => {
                arcadeAudio.playUiClick();
                setFocusWeakKeys((v) => !v);
              }}
              aria-pressed={focusWeakKeys}
              className={`relative h-6 w-11 shrink-0 rounded-full transition ${
                focusWeakKeys ? 'bg-emerald-500' : 'bg-slate-700'
              } ${weakKeys.length === 0 ? 'cursor-not-allowed opacity-40' : ''}`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  focusWeakKeys ? 'translate-x-5' : 'translate-x-0.5'
                }`}
              />
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            arcadeAudio.playUiClick();
            onStartPractice({ difficulty, speed, focusWeakKeys, durationMinutes });
          }}
          className="btn-primary-glow mt-7 flex w-full items-center justify-center gap-2.5 rounded-xl py-3.5 text-sm font-bold uppercase tracking-wider text-white"
        >
          <Play className="h-4 w-4" />
          Start Practice Session
        </button>
      </div>
    </ScreenShell>
  );
};

interface GameOverViewProps {
  result: GameRunResult;
  onPlayAgain: () => void;
  onMenu: () => void;
  onViewStats: () => void;
}

export const GameOverView: React.FC<GameOverViewProps> = ({
  result,
  onPlayAgain,
  onMenu,
  onViewStats,
}) => {
  const correctChars = result.correctChars ?? Math.max(0, result.totalCharsTyped - result.mistakes);
  const incorrectChars = result.incorrectChars ?? result.mistakes;

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#040610] px-4 py-10 text-slate-100">
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_30%,rgba(139,92,246,0.18),transparent_70%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-2xl rounded-3xl border border-slate-700/75 bg-[#080d1f]/92 p-7 backdrop-blur-xl shadow-[0_30px_90px_rgba(0,0,0,0.8)] sm:p-9 view-enter">
        <div className="text-center">
          <p
            className={`font-mono text-xs font-semibold tracking-[0.26em] uppercase ${
              result.victory ? 'text-emerald-300' : 'text-rose-400'
            }`}
          >
            {result.label}
          </p>
          <h2 className="mt-1.5 font-display text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            {result.victory ? 'MISSION CLEAR' : 'GAME OVER'}
          </h2>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3 font-mono text-xs">
            {result.isNewBestScore && (
              <span className="font-semibold tracking-wider text-amber-300 uppercase">
                ★ New Personal Best
              </span>
            )}
            {result.isNewBestWpm && (
              <span className="font-semibold tracking-wider text-sky-300 uppercase">
                ⚡ New Best WPM
              </span>
            )}
            {result.leveledUp && (
              <span className="font-semibold tracking-wider text-violet-300 uppercase">
                ↑ Level Up: {result.newLevel} ({result.newRankTitle})
              </span>
            )}
          </div>
        </div>

        {/* Key Metrics */}
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label="Final Score" value={result.score.toLocaleString()} accent="text-white" />
          <StatTile label="Speed" value={`${result.wpm} WPM`} accent="text-sky-300" />
          <StatTile
            label="Accuracy"
            value={`${result.accuracy}%`}
            accent={result.accuracy >= 95 ? 'text-emerald-300' : 'text-slate-100'}
          />
          <StatTile label="Words Blasted" value={String(result.wordsDestroyed)} accent="text-violet-300" />
        </div>

        {/* Secondary Detailed Telemetry */}
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono">
          <MiniStat label="Correct Chars" value={correctChars.toLocaleString()} />
          <MiniStat label="Incorrect Chars" value={incorrectChars.toLocaleString()} />
          <MiniStat label="Best Combo" value={`${result.highestCombo}×`} />
          <MiniStat label="Duration" value={formatSecondsCompact(result.survivalSeconds)} />
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3 font-mono">
          <MiniStat label="Personal Best" value={result.personalBestScore.toLocaleString()} />
          <MiniStat label="Mistakes" value={String(result.mistakes)} />
          <MiniStat label="XP Earned" value={`+${result.xpEarned}`} highlight />
        </div>

        {/* Unlocked Achievements */}
        {result.unlockedAchievements.length > 0 && (
          <div className="mt-6 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4">
            <p className="font-mono text-[11px] font-semibold tracking-[0.18em] text-amber-300 uppercase">
              Achievements Unlocked
            </p>
            <div className="mt-3 space-y-2">
              {result.unlockedAchievements.map((ach) => (
                <div key={ach.id} className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="text-amber-300">{renderAchievementIcon(ach.icon)}</span>
                    <div>
                      <p className="text-sm font-bold text-white">{ach.title}</p>
                      <p className="text-xs text-slate-300">{ach.description}</p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-semibold text-amber-300">
                    +{ach.xpReward} XP
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              arcadeAudio.playUiClick();
              onPlayAgain();
            }}
            className="btn-primary-glow flex items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-bold uppercase tracking-wider text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Play Again
          </button>
          <button
            type="button"
            onClick={() => {
              arcadeAudio.playUiClick();
              onMenu();
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/70 py-3.5 text-sm font-bold uppercase tracking-wider text-slate-200 transition hover:border-sky-400/50 hover:text-white"
          >
            <Home className="h-4 w-4" />
            Main Menu
          </button>
          <button
            type="button"
            onClick={() => {
              arcadeAudio.playUiClick();
              onViewStats();
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/70 py-3.5 text-sm font-bold uppercase tracking-wider text-slate-200 transition hover:border-violet-400/50 hover:text-white"
          >
            <BarChart3 className="h-4 w-4" />
            Statistics
          </button>
        </div>
      </div>
    </div>
  );
};

const StatTile: React.FC<{ label: string; value: string; accent: string }> = ({
  label,
  value,
  accent,
}) => (
  <div className="rounded-xl border border-slate-800/80 bg-slate-950/65 p-3.5 text-center">
    <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">{label}</p>
    <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${accent}`}>{value}</p>
  </div>
);

const MiniStat: React.FC<{ label: string; value: string; highlight?: boolean }> = ({
  label,
  value,
  highlight,
}) => (
  <div className="rounded-xl border border-slate-800/60 bg-slate-900/45 px-3 py-2.5 text-center">
    <p className="text-[10px] text-slate-400 uppercase">{label}</p>
    <p
      className={`mt-0.5 text-sm font-bold tabular-nums ${
        highlight ? 'text-violet-300' : 'text-slate-200'
      }`}
    >
      {value}
    </p>
  </div>
);

export const ScreenShell: React.FC<{
  eyebrow: string;
  title: string;
  subtitle: string;
  onBack: () => void;
  action?: React.ReactNode;
  children: React.ReactNode;
}> = ({ eyebrow, title, subtitle, onBack, action, children }) => (
  <div className="relative min-h-screen w-full bg-[#040610] text-slate-100">
    <div
      className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_65%_45%_at_18%_0%,rgba(139,92,246,0.14),transparent_65%),radial-gradient(ellipse_55%_40%_at_86%_0%,rgba(56,189,248,0.1),transparent_60%)]"
      aria-hidden="true"
    />
    <div className="relative z-10 mx-auto max-w-6xl px-5 py-7 sm:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <button
            type="button"
            onClick={() => {
              arcadeAudio.playUiClick();
              onBack();
            }}
            className="mb-4 inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2 text-xs font-semibold tracking-wider text-slate-300 uppercase transition hover:border-sky-400/50 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Main Menu
          </button>
          <p className="font-mono text-xs font-semibold tracking-[0.24em] text-sky-300 uppercase">
            {eyebrow}
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            {title}
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-400">{subtitle}</p>
        </div>
        {action}
      </div>

      <div className="mt-8 view-enter">{children}</div>
    </div>
  </div>
);
