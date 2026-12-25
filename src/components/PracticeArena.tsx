import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Infinity as InfinityIcon,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Target,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  ChallengeDefinition,
  Difficulty,
  PracticeMode,
  SessionKeyDelta,
  SessionResult,
  TestDuration,
  UserSettings,
} from '../types';
import { useTypingEngine } from '../hooks/useTypingEngine';
import { ResultScreen } from './ResultScreen';

interface PracticeArenaProps {
  settings: UserSettings;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onSessionComplete: (
    result: SessionResult,
    challengeXpBonus: number,
    keyDelta: SessionKeyDelta
  ) => Partial<SessionResult> | void;
  activeChallenge: ChallengeDefinition | null;
  challengeLaunchNonce: number;
  onExitChallenge: () => void;
  onViewProgress: () => void;
  dailyGoalRemaining: number;
}

const DIFFICULTIES: { id: Difficulty; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'medium', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
];

const MODES: { id: PracticeMode; label: string }[] = [
  { id: 'paragraph', label: 'Paragraph' },
  { id: 'words', label: 'Words' },
];

const DURATIONS: TestDuration[] = [15, 30, 60, 120];

export function PracticeArena({
  settings,
  onUpdateSettings,
  onSessionComplete,
  activeChallenge,
  challengeLaunchNonce,
  onExitChallenge,
  onViewProgress,
  dailyGoalRemaining,
}: PracticeArenaProps) {
  const [mode, setMode] = useState<PracticeMode>(
    activeChallenge?.mode ?? settings.defaultMode
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(
    activeChallenge?.difficulty ?? settings.defaultDifficulty
  );
  const [duration, setDuration] = useState<TestDuration>(
    activeChallenge?.duration ?? settings.defaultDuration
  );
  const [isInputFocused, setIsInputFocused] = useState(false);

  const passageContainerRef = useRef<HTMLDivElement | null>(null);
  const activeCharRef = useRef<HTMLSpanElement | null>(null);

  const engine = useTypingEngine({
    mode,
    difficulty,
    duration,
    settings,
    activeChallenge,
    onSessionComplete: (result, bonus, keyDelta) => {
      const meta = onSessionComplete(result, bonus, keyDelta);
      if (meta) {
        engine.syncResultMeta(meta);
      }
    },
  });

  const isEndless = Boolean(activeChallenge?.isEndless);

  // Sync when a challenge or weak-key drill is launched
  useEffect(() => {
    if (activeChallenge) {
      setMode(activeChallenge.mode);
      setDifficulty(activeChallenge.difficulty);
      setDuration(activeChallenge.duration);
      engine.reset({
        newText: true,
        autoStart: settings.countdownEnabled,
        withCountdown: settings.countdownEnabled,
        mode: activeChallenge.mode,
        difficulty: activeChallenge.difficulty,
        duration: activeChallenge.duration,
        isEndless: Boolean(activeChallenge.isEndless),
        customPassage: activeChallenge.customPassage,
      });
      if (!settings.countdownEnabled) {
        engine.focusInput();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChallenge?.id, challengeLaunchNonce]);

  // Keep active character scrolled neatly into view
  useEffect(() => {
    if (activeCharRef.current && passageContainerRef.current) {
      const container = passageContainerRef.current;
      const charEl = activeCharRef.current;
      const topRel = charEl.offsetTop - container.scrollTop;
      const targetBand = container.clientHeight * 0.42;
      if (topRel > container.clientHeight - 76 || topRel < 24) {
        container.scrollTo({
          top: Math.max(0, charEl.offsetTop - targetBand),
          behavior: 'smooth',
        });
      }
    }
  }, [engine.typedText.length]);

  // Escape key pauses/resumes cleanly
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (engine.status === 'RUNNING') {
          e.preventDefault();
          engine.pause();
        } else if (engine.status === 'PAUSED') {
          e.preventDefault();
          engine.resume();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engine]);

  const handleModeChange = (nextMode: PracticeMode) => {
    if (activeChallenge) return;
    setMode(nextMode);
    engine.reset({
      newText: true,
      autoStart: false,
      mode: nextMode,
      difficulty,
      duration,
      isEndless: false,
    });
  };

  const handleDifficultyChange = (nextDiff: Difficulty) => {
    if (activeChallenge) return;
    setDifficulty(nextDiff);
    engine.reset({
      newText: true,
      autoStart: false,
      mode,
      difficulty: nextDiff,
      duration,
      isEndless: false,
    });
  };

  const handleDurationChange = (nextDur: TestDuration) => {
    if (activeChallenge) return;
    setDuration(nextDur);
    engine.reset({
      newText: true,
      autoStart: false,
      mode,
      difficulty,
      duration: nextDur,
      isEndless: false,
    });
  };

  const wordTokens = useMemo(() => {
    const tokens: { text: string; startIndex: number; isSpace: boolean }[] = [];
    const target = engine.targetText;
    let i = 0;
    while (i < target.length) {
      if (target[i] === ' ') {
        tokens.push({ text: ' ', startIndex: i, isSpace: true });
        i++;
      } else {
        let j = i;
        while (j < target.length && target[j] !== ' ') j++;
        tokens.push({ text: target.slice(i, j), startIndex: i, isSpace: false });
        i = j;
      }
    }
    return tokens;
  }, [engine.targetText]);

  if ((engine.status === 'COMPLETED' || engine.status === 'FAILED') && engine.lastResult) {
    return (
      <ResultScreen
        result={engine.lastResult}
        challenge={activeChallenge}
        onRetry={() =>
          engine.reset({
            newText: isEndless,
            autoStart: true,
            withCountdown: settings.countdownEnabled,
          })
        }
        onNextPassage={() =>
          engine.reset({
            newText: true,
            autoStart: true,
            withCountdown: settings.countdownEnabled,
          })
        }
        onViewProgress={onViewProgress}
        onBackToChallenges={activeChallenge ? onExitChallenge : undefined}
      />
    );
  }

  const formattedTime = isEndless
    ? `${Math.floor(engine.metrics.elapsedSeconds)}s`
    : engine.metrics.remainingSeconds >= 10
    ? Math.ceil(engine.metrics.remainingSeconds).toString()
    : engine.metrics.remainingSeconds.toFixed(1);

  const timeProgressPct = isEndless
    ? Math.min(100, (engine.metrics.mistakeCount / 10) * 100)
    : Math.min(100, Math.max(0, (engine.metrics.elapsedSeconds / duration) * 100));

  const recentMistakeFlash =
    engine.lastPulseKey &&
    !engine.lastPulseKey.ok &&
    (activeChallenge?.category === 'accuracy-master' ||
      activeChallenge?.category === 'endless' ||
      activeChallenge?.category === 'sudden-death');

  return (
    <div className="view-enter space-y-6 max-w-5xl mx-auto">
      {/* Active challenge banner */}
      {activeChallenge && (
        <div
          className="glass-panel rounded-2xl px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
          style={{ borderColor: 'rgba(139, 92, 246, 0.42)' }}
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-violet-300 font-medium">
              <span>Challenge Active</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span>{activeChallenge.subtitle}</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="font-mono text-amber-300">+{activeChallenge.xpBonus} XP Bonus</span>
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              {activeChallenge.title}
            </h2>
            <p className="text-xs text-slate-300">{activeChallenge.description}</p>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
              {activeChallenge.category === 'accuracy-master' && (
                <span
                  className={`inline-flex items-center gap-1 ${
                    engine.metrics.accuracy >= 98 ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  <Target className="w-3.5 h-3.5" />
                  98% Gate {engine.metrics.accuracy >= 98 ? '· Active' : '· Below'}
                </span>
              )}
              {activeChallenge.isEndless && (
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <InfinityIcon className="w-3.5 h-3.5" />
                  {engine.metrics.mistakeCount}/10 mistakes
                </span>
              )}
              {activeChallenge.category === 'speed-rush' && (
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <Zap className="w-3.5 h-3.5" />
                  {engine.metrics.totalWords} words
                </span>
              )}
              {activeChallenge.category === 'sudden-death' && (
                <span className="inline-flex items-center gap-1 text-rose-300">
                  <ShieldAlert className="w-3.5 h-3.5" />
                  0 Mistakes
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={onExitChallenge}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white bg-slate-800/70 hover:bg-slate-700/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              Exit
            </button>
          </div>
        </div>
      )}

      {/* Configuration Toolbar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800/70">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                disabled={Boolean(activeChallenge)}
                onClick={() => handleModeChange(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === m.id
                    ? 'bg-violet-600/90 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-100'
                } ${activeChallenge ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800/70">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                type="button"
                disabled={Boolean(activeChallenge)}
                onClick={() => handleDifficultyChange(d.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  difficulty === d.id
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/35'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                } ${activeChallenge ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {d.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800/70">
            {DURATIONS.map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={Boolean(activeChallenge)}
                onClick={() => handleDurationChange(sec)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors whitespace-nowrap shrink-0 ${
                  duration === sec && !isEndless
                    ? 'bg-slate-800 text-slate-50 border border-slate-600/70'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                } ${activeChallenge ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            settings.soundEnabled
              ? 'bg-violet-500/15 border-violet-400/30 text-violet-200'
              : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
          }`}
          title="Toggle mechanical keystroke sound"
        >
          {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          {settings.soundEnabled ? 'Sound On' : 'Muted'}
        </button>
      </div>

      {/* Live Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400">
            {isEndless ? 'Elapsed' : 'Countdown'}
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span
              className={`font-display text-3xl font-bold tabular-nums leading-none ${
                !isEndless && engine.metrics.remainingSeconds <= 5 && engine.status === 'RUNNING'
                  ? 'text-rose-400'
                  : 'text-sky-300'
              }`}
            >
              {formattedTime}
            </span>
            {!isEndless && <span className="text-xs font-mono text-slate-500">sec</span>}
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400">Live Speed</span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold tabular-nums leading-none text-slate-50">
              {engine.metrics.wpm}
            </span>
            <span className="text-xs font-mono text-slate-500">WPM</span>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400">Accuracy</span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span
              className={`font-display text-3xl font-bold tabular-nums leading-none ${
                engine.metrics.accuracy >= 98
                  ? 'text-emerald-300'
                  : engine.metrics.accuracy >= 90
                  ? 'text-slate-50'
                  : 'text-rose-300'
              }`}
            >
              {engine.metrics.accuracy}
            </span>
            <span className="text-xs font-mono text-slate-500">%</span>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between">
          <span className="text-xs text-slate-400">Mistakes</span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span
              className={`font-display text-3xl font-bold tabular-nums leading-none ${
                engine.metrics.mistakeCount > 0 ? 'text-rose-300' : 'text-slate-200'
              }`}
            >
              {engine.metrics.mistakeCount}
            </span>
            <span className="text-xs font-mono text-slate-500">
              {isEndless
                ? '/ 10 max'
                : activeChallenge?.category === 'sudden-death'
                ? '/ 0 max'
                : 'slips'}
            </span>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-4 flex flex-col justify-between col-span-2 lg:col-span-1">
          <span className="text-xs text-slate-400">
            {isEndless || activeChallenge?.category === 'speed-rush' ? 'Words Typed' : 'Progress'}
          </span>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold tabular-nums leading-none text-violet-300">
              {isEndless || activeChallenge?.category === 'speed-rush'
                ? engine.metrics.totalWords
                : engine.metrics.progressPercent}
            </span>
            <span className="text-xs font-mono text-slate-500">
              {isEndless || activeChallenge?.category === 'speed-rush' ? 'words' : '%'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Interactive Typing Surface */}
      <div
        key={recentMistakeFlash ? `shake_${engine.lastPulseKey?.id}` : 'arena_surface'}
        onClick={() => {
          if (engine.status !== 'PAUSED' && engine.status !== 'COUNTDOWN') {
            engine.focusInput();
          }
        }}
        className={`glass-panel rounded-2xl relative overflow-hidden transition-colors duration-150 cursor-text ${
          recentMistakeFlash
            ? 'mistake-shake border-rose-500/70 shadow-[0_0_38px_-10px_rgba(251,113,133,0.45)]'
            : isInputFocused && engine.status === 'RUNNING'
            ? 'border-sky-400/50 shadow-[0_0_40px_-14px_rgba(56,189,248,0.3)]'
            : engine.status === 'PAUSED'
            ? 'border-amber-400/35'
            : 'border-slate-700/60'
        }`}
      >
        {/* Top dual progress / Endless mistake meter */}
        <div className="h-1.5 w-full bg-slate-900/90 relative overflow-hidden">
          <div
            className="h-full transition-all duration-150 ease-out"
            style={{
              width: `${isEndless ? timeProgressPct : Math.max(engine.metrics.progressPercent, timeProgressPct)}%`,
              background: isEndless
                ? engine.metrics.mistakeCount >= 7
                  ? 'linear-gradient(90deg, #f59e0b 0%, #fb7185 100%)'
                  : 'linear-gradient(90deg, #8b5cf6 0%, #38bdf8 100%)'
                : 'linear-gradient(90deg, #8b5cf6 0%, #38bdf8 100%)',
              boxShadow: isEndless && engine.metrics.mistakeCount >= 7
                ? '0 0 14px rgba(251,113,133,0.6)'
                : '0 0 14px rgba(56,189,248,0.55)',
            }}
          />
        </div>

        {/* Keystroke glow feedback pulse */}
        {engine.lastPulseKey && (settings.visualPulse || !engine.lastPulseKey.ok) && engine.status === 'RUNNING' && (
          <div
            key={engine.lastPulseKey.id}
            className="pointer-events-none absolute inset-0 arena-key-pulse"
            style={{
              background: engine.lastPulseKey.ok
                ? 'radial-gradient(circle at center, rgba(56,189,248,0.06), transparent 70%)'
                : 'radial-gradient(circle at center, rgba(251,113,133,0.18), transparent 70%)',
            }}
          />
        )}

        {/* Real hidden keyboard input */}
        <input
          ref={engine.inputRef}
          type="text"
          value={engine.typedText}
          onChange={(e) => engine.handleInputChange(e.target.value)}
          onFocus={() => setIsInputFocused(true)}
          onBlur={() => setIsInputFocused(false)}
          onPaste={(e) => e.preventDefault()}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-label="Typing practice input field"
          disabled={engine.status === 'PAUSED' || engine.status === 'COUNTDOWN'}
          className="absolute opacity-0 w-px h-px top-0 left-0 pointer-events-none"
        />

        {/* Passage viewport */}
        <div
          ref={passageContainerRef}
          className={`relative px-7 md:px-10 py-8 md:py-10 min-h-[260px] max-h-[360px] overflow-y-auto font-mono text-xl md:text-[23px] leading-[1.9] tracking-[0.015em] select-none transition-all duration-200 ${
            engine.status === 'PAUSED' || engine.status === 'COUNTDOWN'
              ? 'blur-[5px] opacity-35'
              : 'opacity-100'
          }`}
        >
          <div className="flex flex-wrap gap-y-1">
            {wordTokens.map((token) => {
              if (token.isSpace) {
                const idx = token.startIndex;
                const isTyped = idx < engine.typedText.length;
                const isActive = idx === engine.typedText.length;
                const isCorrect = isTyped && engine.typedText[idx] === ' ';

                return (
                  <span
                    key={idx}
                    ref={isActive ? activeCharRef : undefined}
                    className={`relative inline-block w-[0.62ch] ${
                      isTyped && !isCorrect ? 'bg-rose-500/35 rounded-sm' : ''
                    }`}
                  >
                    {isActive && (
                      <CaretMarker
                        styleType={settings.caretStyle}
                        blink={engine.status === 'IDLE' || !isInputFocused}
                      />
                    )}
                    {'\u00A0'}
                  </span>
                );
              }

              return (
                <span key={token.startIndex} className="inline-flex whitespace-nowrap">
                  {token.text.split('').map((char, offset) => {
                    const idx = token.startIndex + offset;
                    const isTyped = idx < engine.typedText.length;
                    const isActive = idx === engine.typedText.length;
                    const isCorrect = isTyped && engine.typedText[idx] === char;

                    let colorClass = 'text-slate-500/90';
                    if (isTyped) {
                      colorClass = isCorrect
                        ? 'text-emerald-300'
                        : 'text-rose-200 bg-rose-500/28 underline decoration-rose-400 decoration-2 underline-offset-4 rounded-[3px]';
                    }

                    return (
                      <span
                        key={idx}
                        ref={isActive ? activeCharRef : undefined}
                        className={`relative inline-block transition-colors duration-75 ${colorClass}`}
                      >
                        {isActive && (
                          <CaretMarker
                            styleType={settings.caretStyle}
                            blink={engine.status === 'IDLE' || !isInputFocused}
                          />
                        )}
                        {char}
                      </span>
                    );
                  })}
                </span>
              );
            })}
          </div>
        </div>

        {/* 3, 2, 1, GO! Countdown Overlay */}
        {engine.status === 'COUNTDOWN' && engine.countdownStep !== null && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#040712]/60 backdrop-blur-sm z-20 pointer-events-none">
            <div
              key={String(engine.countdownStep)}
              className={`countdown-pop font-display font-extrabold tracking-tight select-none ${
                engine.countdownStep === 'GO'
                  ? 'text-6xl md:text-8xl text-gradient-brand'
                  : 'text-7xl md:text-9xl text-slate-50 drop-shadow-[0_0_32px_rgba(139,92,246,0.75)]'
              }`}
            >
              {engine.countdownStep}
            </div>
            <div className="mt-2 text-xs font-medium tracking-widest text-sky-300">
              {engine.countdownStep === 'GO' ? 'TYPE NOW' : 'GET READY'}
            </div>
          </div>
        )}

        {/* Paused Overlay */}
        {engine.status === 'PAUSED' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-navy-950/55 backdrop-blur-sm z-10 gap-4">
            <h3 className="font-display text-2xl font-bold text-slate-50">Session Paused</h3>
            <p className="text-sm text-slate-300">
              {isEndless
                ? `Frozen at ${engine.metrics.totalWords} words · ${engine.metrics.mistakeCount}/10 mistakes.`
                : `Timer frozen at ${formattedTime}s remaining.`}
            </p>
            <button
              type="button"
              onClick={engine.resume}
              className="btn-primary-glow inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold text-white cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Resume Practice
            </button>
          </div>
        )}

        {/* Bottom status hint bar */}
        <div className="px-7 md:px-10 py-3.5 border-t border-slate-800/70 bg-slate-950/35 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            {engine.status === 'IDLE' && (
              <span>Click Start Test for countdown or begin typing directly.</span>
            )}
            {engine.status === 'COUNTDOWN' && (
              <span className="text-violet-300">Hands on home row — launching…</span>
            )}
            {engine.status === 'RUNNING' && isInputFocused && (
              <span className="text-sky-300">
                {isEndless
                  ? `Continuous stream active · ${10 - engine.metrics.mistakeCount} mistake${10 - engine.metrics.mistakeCount === 1 ? '' : 's'} remaining`
                  : 'Live capture active · Press Esc to pause'}
              </span>
            )}
            {engine.status === 'RUNNING' && !isInputFocused && (
              <button
                type="button"
                onClick={engine.focusInput}
                className="text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer"
              >
                Typing box unfocused — click here to resume key capture
              </button>
            )}
            {engine.status === 'PAUSED' && <span>Paused · Press Esc or click Resume</span>}
          </div>

          <div className="font-mono tabular-nums text-slate-400">
            {dailyGoalRemaining > 0
              ? `${dailyGoalRemaining} words to daily goal`
              : 'Daily goal reached!'}
          </div>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        {engine.status === 'IDLE' && (
          <button
            type="button"
            onClick={() => engine.start({ withCountdown: settings.countdownEnabled, autoFocus: true })}
            className="btn-primary-glow inline-flex items-center gap-2 px-7 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            Start Test
          </button>
        )}

        {engine.status === 'RUNNING' && (
          <button
            type="button"
            onClick={engine.pause}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Pause className="w-4 h-4" />
            Pause
          </button>
        )}

        {engine.status === 'PAUSED' && (
          <button
            type="button"
            onClick={engine.resume}
            className="btn-primary-glow inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume
          </button>
        )}

        <button
          type="button"
          onClick={() => engine.reset({ newText: true, autoStart: false, isEndless })}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-medium text-slate-200 bg-slate-800/75 hover:bg-slate-700/80 border border-slate-700/70 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          Restart
        </button>
      </div>
    </div>
  );
}

function CaretMarker({ styleType, blink }: { styleType: UserSettings['caretStyle']; blink: boolean }) {
  if (styleType === 'block') {
    return (
      <span
        aria-hidden="true"
        className={`absolute inset-0 rounded-[3px] bg-sky-400/30 border border-sky-400/60 pointer-events-none ${
          blink ? 'caret-blink' : ''
        }`}
      />
    );
  }
  if (styleType === 'underline') {
    return (
      <span
        aria-hidden="true"
        className={`absolute left-0 right-0 bottom-0 h-[3px] rounded-full bg-sky-400 shadow-[0_0_10px_#38bdf8] pointer-events-none ${
          blink ? 'caret-blink' : ''
        }`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`absolute left-[-1px] top-[0.22em] bottom-[0.18em] w-[2.5px] rounded-full bg-sky-400 shadow-[0_0_12px_#38bdf8] pointer-events-none ${
        blink ? 'caret-blink' : ''
      }`}
    />
  );
}
