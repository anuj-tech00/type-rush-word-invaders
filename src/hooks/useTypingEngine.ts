import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChallengeDefinition,
  Difficulty,
  EngineStatus,
  PracticeMode,
  SessionKeyDelta,
  SessionResult,
  TestDuration,
  UserSettings,
  WpmSample,
} from '../types';
import {
  generateEndlessSentence,
  generateInitialEndlessText,
  generatePracticeText,
} from '../data/textLibrary';
import { soundEngine } from '../services/soundEngine';

export type CountdownStep = 3 | 2 | 1 | 'GO' | null;

interface UseTypingEngineOptions {
  mode: PracticeMode;
  difficulty: Difficulty;
  duration: TestDuration;
  settings: UserSettings;
  activeChallenge?: ChallengeDefinition | null;
  onSessionComplete: (
    result: SessionResult,
    challengeXpBonus: number,
    keyDelta: SessionKeyDelta
  ) => void;
}

export interface TypingEngineMetrics {
  correctChars: number;
  incorrectChars: number;
  totalTypedChars: number;
  mistakeCount: number;
  wpm: number;
  accuracy: number;
  progressPercent: number;
  remainingSeconds: number;
  elapsedSeconds: number;
  totalWords: number;
  sentencesCompleted: number;
}

function createEmptyKeyDelta(): SessionKeyDelta {
  return { keys: {}, bigrams: {} };
}

export function useTypingEngine({
  mode,
  difficulty,
  duration,
  settings,
  activeChallenge,
  onSessionComplete,
}: UseTypingEngineOptions) {
  const isEndless = Boolean(activeChallenge?.isEndless);

  const buildInitialText = useCallback(
    (
      nextMode: PracticeMode,
      nextDiff: Difficulty,
      nextDur: TestDuration,
      endlessFlag: boolean,
      customPassage?: string
    ) => {
      if (customPassage && customPassage.trim().length > 0) {
        return customPassage.trim();
      }
      return endlessFlag
        ? generateInitialEndlessText(nextDiff)
        : generatePracticeText(nextMode, nextDiff, nextDur);
    },
    []
  );

  const [targetText, setTargetText] = useState<string>(() =>
    buildInitialText(mode, difficulty, duration, isEndless, activeChallenge?.customPassage)
  );
  const [typedText, setTypedText] = useState<string>('');
  const [status, setStatus] = useState<EngineStatus>('IDLE');
  const [countdownStep, setCountdownStep] = useState<CountdownStep>(null);
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [mistakeCount, setMistakeCount] = useState<number>(0);
  const [wpmHistory, setWpmHistory] = useState<WpmSample[]>([]);
  const [lastResult, setLastResult] = useState<SessionResult | null>(null);
  const [lastPulseKey, setLastPulseKey] = useState<{ id: number; ok: boolean } | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const countdownTimersRef = useRef<number[]>([]);
  const startAnchorRef = useRef<number>(0);
  const accumulatedMsRef = useRef<number>(0);
  const lastSampleSecRef = useRef<number>(0);
  const finalizedRef = useRef<boolean>(false);
  const keyDeltaRef = useRef<SessionKeyDelta>(createEmptyKeyDelta());

  const targetRef = useRef(targetText);
  const typedRef = useRef(typedText);
  const mistakeCountRef = useRef(mistakeCount);
  const wpmHistoryRef = useRef(wpmHistory);
  const statusRef = useRef(status);
  const settingsRef = useRef(settings);
  const challengeRef = useRef(activeChallenge);
  const onCompleteRef = useRef(onSessionComplete);

  targetRef.current = targetText;
  typedRef.current = typedText;
  mistakeCountRef.current = mistakeCount;
  wpmHistoryRef.current = wpmHistory;
  statusRef.current = status;
  settingsRef.current = settings;
  challengeRef.current = activeChallenge;
  onCompleteRef.current = onSessionComplete;

  const stopTimerLoop = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const clearCountdownTimers = useCallback(() => {
    countdownTimersRef.current.forEach((id) => window.clearTimeout(id));
    countdownTimersRef.current = [];
    setCountdownStep(null);
  }, []);

  const focusInput = useCallback(() => {
    window.requestAnimationFrame(() => {
      inputRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const computeCounts = useCallback((typed: string, target: string) => {
    let correct = 0;
    let incorrect = 0;
    for (let i = 0; i < typed.length; i++) {
      if (typed[i] === target[i]) {
        correct++;
      } else {
        incorrect++;
      }
    }
    return { correct, incorrect };
  }, []);

  const recordKeystrokeTelemetry = useCallback(
    (index: number, typedChar: string, target: string) => {
      const expectedRaw = target[index];
      if (!expectedRaw) return;
      const expected = expectedRaw.toLowerCase();
      const actual = typedChar.toLowerCase();
      const isMatch = typedChar === expectedRaw;

      const delta = keyDeltaRef.current;
      if (!delta.keys[expected]) {
        delta.keys[expected] = { attempts: 0, hits: 0, misses: 0, confusedWith: {} };
      }
      delta.keys[expected].attempts++;
      if (isMatch) {
        delta.keys[expected].hits++;
      } else {
        delta.keys[expected].misses++;
        delta.keys[expected].confusedWith[actual] =
          (delta.keys[expected].confusedWith[actual] ?? 0) + 1;
      }

      // Track 2-letter combinations (bigrams) strictly for alphabetic pairs
      if (index > 0) {
        const prevChar = target[index - 1].toLowerCase();
        if (/^[a-z]$/.test(prevChar) && /^[a-z]$/.test(expected)) {
          const bg = `${prevChar}${expected}`;
          if (!delta.bigrams[bg]) {
            delta.bigrams[bg] = { attempts: 0, misses: 0 };
          }
          delta.bigrams[bg].attempts++;
          if (!isMatch) {
            delta.bigrams[bg].misses++;
          }
        }
      }
    },
    []
  );

  const finalizeRun = useCallback(
    (
      reason: SessionResult['completionReason'],
      finalTyped: string,
      finalElapsedMs: number,
      finalMistakes: number
    ) => {
      if (finalizedRef.current) return;
      finalizedRef.current = true;
      stopTimerLoop();
      clearCountdownTimers();

      const target = targetRef.current;
      const { correct, incorrect } = computeCounts(finalTyped, target);
      const totalTyped = finalTyped.length;
      const elapsedSec = Math.max(0.5, finalElapsedMs / 1000);
      const elapsedMin = elapsedSec / 60;
      const wpm = Math.max(0, Math.round(correct / 5 / elapsedMin));
      const accuracy =
        totalTyped === 0 ? 100 : Math.max(0, Math.min(100, Math.round((correct / totalTyped) * 100)));
      const wordsCompleted =
        finalTyped.trim().length === 0 ? 0 : finalTyped.trim().split(/\s+/).length;
      const sentencesCompleted = (finalTyped.match(/[.!?]+(\s|$)/g) ?? []).length;

      const challenge = challengeRef.current ?? null;
      let challengePassed: boolean | undefined;
      let challengeXpBonus = 0;
      let bonusScore: number | undefined;
      let accuracyMasterReward = false;

      if (challenge) {
        if (challenge.category === 'sudden-death') {
          challengePassed =
            reason !== 'sudden-death' && finalMistakes <= (challenge.maxMistakes ?? 0);
        } else if (challenge.category === 'endless') {
          challengePassed = wordsCompleted >= 25;
          challengeXpBonus = Math.min(350, wordsCompleted * 2);
        } else if (challenge.category === 'speed-rush') {
          challengePassed = wordsCompleted >= 15;
          challengeXpBonus = Math.min(280, Math.round(wordsCompleted * 3.5));
        } else if (challenge.category === 'accuracy-master') {
          accuracyMasterReward = accuracy >= 98 && wordsCompleted >= 10;
          challengePassed = accuracyMasterReward;
          if (accuracyMasterReward) {
            challengeXpBonus = challenge.xpBonus;
          }
        } else if (challenge.category === 'weak-keys') {
          challengePassed = accuracy >= 92 && wordsCompleted >= 12;
          if (challengePassed) challengeXpBonus = challenge.xpBonus;
        } else if (challenge.category === 'time-attack' && challenge.completeParagraphOnly) {
          const remainingSec = Math.max(0, duration - elapsedSec);
          const finishedInTime = reason === 'completed';
          bonusScore = Math.max(
            0,
            Math.round(
              wpm * 10 +
                accuracy * 8 +
                (finishedInTime ? remainingSec * 15 : 0) * (accuracy >= 90 ? 1 : 0.65)
            )
          );
          challengePassed = finishedInTime && accuracy >= (challenge.minAccuracy ?? 88);
          if (challengePassed) challengeXpBonus = challenge.xpBonus;
        } else {
          const hitsWpm = challenge.targetWpm ? wpm >= challenge.targetWpm : true;
          const hitsAcc = challenge.minAccuracy ? accuracy >= challenge.minAccuracy : true;
          challengePassed = reason !== 'sudden-death' && hitsWpm && hitsAcc;
          if (challengePassed) challengeXpBonus = challenge.xpBonus;
        }
      }

      const baseXp = Math.max(
        15,
        Math.round(wpm * 0.9 + accuracy * 0.35 + (reason === 'completed' ? 25 : 10))
      );

      const finalSamples = [...wpmHistoryRef.current];
      const finalSecInt = Math.max(1, Math.round(elapsedSec));
      if (
        finalSamples.length === 0 ||
        finalSamples[finalSamples.length - 1].second < finalSecInt
      ) {
        finalSamples.push({ second: finalSecInt, wpm });
      }

      const result: SessionResult = {
        id: `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        timestamp: Date.now(),
        source: challenge ? 'challenge' : 'practice',
        challengeId: challenge?.id,
        challengeTitle: challenge?.title,
        challengeCategory: challenge?.category,
        challengeTier: challenge?.tier,
        challengePassed,
        mode,
        difficulty,
        durationTarget: duration,
        elapsedSeconds: Math.round(elapsedSec * 10) / 10,
        wpm,
        accuracy,
        correctChars: correct,
        incorrectChars: incorrect,
        totalTypedChars: totalTyped,
        mistakeCount: finalMistakes,
        totalWords: wordsCompleted,
        completionReason: reason,
        xpEarned: baseXp,
        bonusScore,
        accuracyMasterReward,
        sentencesCompleted,
        focusKeys: challenge?.focusKeys,
        wpmHistory: finalSamples,
        passagePreview: target.slice(0, 72) + (target.length > 72 ? '…' : ''),
      };

      const capturedDelta = keyDeltaRef.current;
      keyDeltaRef.current = createEmptyKeyDelta();

      setElapsedMs(finalElapsedMs);
      setWpmHistory(finalSamples);
      setLastResult(result);
      setStatus(reason === 'sudden-death' ? 'FAILED' : 'COMPLETED');

      if (settingsRef.current.soundEnabled) {
        if (
          reason === 'sudden-death' ||
          (challenge && challenge.category === 'time-attack' && !challengePassed)
        ) {
          soundEngine.playFail(settingsRef.current.soundVolume);
        } else {
          soundEngine.playComplete(settingsRef.current.soundVolume);
        }
      }

      onCompleteRef.current(result, challengeXpBonus, capturedDelta);
    },
    [clearCountdownTimers, computeCounts, difficulty, duration, mode, stopTimerLoop]
  );

  const runLoop = useCallback(() => {
    if (statusRef.current !== 'RUNNING') return;
    const now = performance.now();
    const currentElapsed = accumulatedMsRef.current + (now - startAnchorRef.current);

    if (!challengeRef.current?.isEndless) {
      const maxMs = duration * 1000;
      if (currentElapsed >= maxMs) {
        finalizeRun('timeout', typedRef.current, maxMs, mistakeCountRef.current);
        return;
      }
    }

    setElapsedMs(currentElapsed);

    const secFloor = Math.floor(currentElapsed / 1000);
    if (secFloor >= 1 && secFloor > lastSampleSecRef.current) {
      lastSampleSecRef.current = secFloor;
      const { correct } = computeCounts(typedRef.current, targetRef.current);
      const currentWpm = Math.max(0, Math.round(correct / 5 / (currentElapsed / 60000)));
      setWpmHistory((prev) => [...prev, { second: secFloor, wpm: currentWpm }]);
    }

    rafRef.current = window.requestAnimationFrame(runLoop);
  }, [computeCounts, duration, finalizeRun]);

  const beginActiveRun = useCallback(() => {
    soundEngine.unlock();
    finalizedRef.current = false;
    accumulatedMsRef.current = 0;
    lastSampleSecRef.current = 0;
    startAnchorRef.current = performance.now();
    setStatus('RUNNING');
    statusRef.current = 'RUNNING';
    rafRef.current = window.requestAnimationFrame(runLoop);
    focusInput();
  }, [focusInput, runLoop]);

  const start = useCallback(
    (options?: { withCountdown?: boolean; autoFocus?: boolean }) => {
      if (
        statusRef.current === 'RUNNING' ||
        statusRef.current === 'COUNTDOWN' ||
        statusRef.current === 'COMPLETED' ||
        statusRef.current === 'FAILED'
      ) {
        if (options?.autoFocus !== false) focusInput();
        return;
      }

      if (statusRef.current === 'PAUSED') {
        startAnchorRef.current = performance.now();
        setStatus('RUNNING');
        statusRef.current = 'RUNNING';
        rafRef.current = window.requestAnimationFrame(runLoop);
        if (options?.autoFocus !== false) focusInput();
        return;
      }

      const useCountdown = options?.withCountdown ?? settingsRef.current.countdownEnabled;
      soundEngine.unlock();

      if (!useCountdown) {
        beginActiveRun();
        return;
      }

      clearCountdownTimers();
      setStatus('COUNTDOWN');
      statusRef.current = 'COUNTDOWN';
      setCountdownStep(3);
      if (settingsRef.current.soundEnabled) {
        soundEngine.playCountdownTick(settingsRef.current.soundVolume, false);
      }

      const t1 = window.setTimeout(() => {
        setCountdownStep(2);
        if (settingsRef.current.soundEnabled) {
          soundEngine.playCountdownTick(settingsRef.current.soundVolume, false);
        }
      }, 650);

      const t2 = window.setTimeout(() => {
        setCountdownStep(1);
        if (settingsRef.current.soundEnabled) {
          soundEngine.playCountdownTick(settingsRef.current.soundVolume, false);
        }
      }, 1300);

      const t3 = window.setTimeout(() => {
        setCountdownStep('GO');
        if (settingsRef.current.soundEnabled) {
          soundEngine.playCountdownTick(settingsRef.current.soundVolume, true);
        }
      }, 1950);

      const t4 = window.setTimeout(() => {
        setCountdownStep(null);
        beginActiveRun();
      }, 2450);

      countdownTimersRef.current = [t1, t2, t3, t4];
    },
    [beginActiveRun, clearCountdownTimers, focusInput, runLoop]
  );

  const pause = useCallback(() => {
    if (statusRef.current !== 'RUNNING') return;
    stopTimerLoop();
    const now = performance.now();
    const updated = accumulatedMsRef.current + (now - startAnchorRef.current);
    accumulatedMsRef.current = updated;
    setElapsedMs(updated);
    setStatus('PAUSED');
    statusRef.current = 'PAUSED';
  }, [stopTimerLoop]);

  const resume = useCallback(() => {
    if (statusRef.current !== 'PAUSED') return;
    startAnchorRef.current = performance.now();
    setStatus('RUNNING');
    statusRef.current = 'RUNNING';
    rafRef.current = window.requestAnimationFrame(runLoop);
    focusInput();
  }, [focusInput, runLoop]);

  const reset = useCallback(
    (options?: {
      newText?: boolean;
      autoStart?: boolean;
      withCountdown?: boolean;
      mode?: PracticeMode;
      difficulty?: Difficulty;
      duration?: TestDuration;
      isEndless?: boolean;
      customPassage?: string;
    }) => {
      stopTimerLoop();
      clearCountdownTimers();
      finalizedRef.current = false;
      accumulatedMsRef.current = 0;
      lastSampleSecRef.current = 0;
      startAnchorRef.current = 0;
      keyDeltaRef.current = createEmptyKeyDelta();

      const nextMode = options?.mode ?? mode;
      const nextDiff = options?.difficulty ?? difficulty;
      const nextDur = options?.duration ?? duration;
      const nextEndless = options?.isEndless ?? Boolean(challengeRef.current?.isEndless);
      const nextCustom = options?.customPassage ?? challengeRef.current?.customPassage;

      if (options?.newText !== false) {
        const fresh = buildInitialText(nextMode, nextDiff, nextDur, nextEndless, nextCustom);
        setTargetText(fresh);
        targetRef.current = fresh;
      }

      setTypedText('');
      typedRef.current = '';
      setElapsedMs(0);
      setMistakeCount(0);
      mistakeCountRef.current = 0;
      setWpmHistory([]);
      wpmHistoryRef.current = [];
      setLastResult(null);
      setLastPulseKey(null);
      setStatus('IDLE');
      statusRef.current = 'IDLE';

      if (options?.autoStart) {
        window.requestAnimationFrame(() => {
          start({ withCountdown: options.withCountdown });
        });
      }
    },
    [buildInitialText, clearCountdownTimers, difficulty, duration, mode, start, stopTimerLoop]
  );

  const handleInputChange = useCallback(
    (nextValue: string) => {
      const currentStatus = statusRef.current;
      if (
        currentStatus === 'PAUSED' ||
        currentStatus === 'COUNTDOWN' ||
        currentStatus === 'COMPLETED' ||
        currentStatus === 'FAILED'
      ) {
        return;
      }

      const challenge = challengeRef.current;
      let target = targetRef.current;

      if (challenge?.isEndless && nextValue.length >= target.length - 110) {
        const appended = `${target} ${generateEndlessSentence(difficulty)}`;
        target = appended;
        targetRef.current = appended;
        setTargetText(appended);
      }

      const clamped = challenge?.isEndless ? nextValue : nextValue.slice(0, target.length);
      const prev = typedRef.current;

      if (currentStatus === 'IDLE' && clamped.length > 0) {
        soundEngine.unlock();
        finalizedRef.current = false;
        accumulatedMsRef.current = 0;
        lastSampleSecRef.current = 0;
        startAnchorRef.current = performance.now();
        setStatus('RUNNING');
        statusRef.current = 'RUNNING';
        rafRef.current = window.requestAnimationFrame(runLoop);
      }

      let updatedMistakes = mistakeCountRef.current;
      let latestOk = true;
      if (clamped.length > prev.length) {
        for (let i = prev.length; i < clamped.length; i++) {
          const isMatch = clamped[i] === target[i];
          recordKeystrokeTelemetry(i, clamped[i], target);
          if (!isMatch) {
            updatedMistakes++;
            latestOk = false;
          }
          if (settingsRef.current.soundEnabled) {
            if (isMatch) {
              soundEngine.playKeystroke(
                settingsRef.current.soundProfile,
                settingsRef.current.soundVolume,
                clamped[i] === ' '
              );
            } else {
              soundEngine.playError(settingsRef.current.soundVolume);
            }
          }
        }
        if (settingsRef.current.visualPulse || !latestOk) {
          setLastPulseKey({ id: Date.now() + Math.random(), ok: latestOk });
        }
      } else if (clamped.length < prev.length && settingsRef.current.soundEnabled) {
        soundEngine.playKeystroke('soft', settingsRef.current.soundVolume * 0.55, false);
      }

      typedRef.current = clamped;
      mistakeCountRef.current = updatedMistakes;
      setTypedText(clamped);
      setMistakeCount(updatedMistakes);

      if (
        challenge &&
        challenge.category === 'sudden-death' &&
        updatedMistakes > (challenge.maxMistakes ?? 0)
      ) {
        const nowElapsed =
          statusRef.current === 'RUNNING'
            ? accumulatedMsRef.current + (performance.now() - startAnchorRef.current)
            : elapsedMs;
        finalizeRun('sudden-death', clamped, nowElapsed, updatedMistakes);
        return;
      }

      if (
        challenge &&
        challenge.isEndless &&
        updatedMistakes >= (challenge.maxMistakes ?? 10)
      ) {
        const nowElapsed =
          statusRef.current === 'RUNNING'
            ? accumulatedMsRef.current + (performance.now() - startAnchorRef.current)
            : elapsedMs;
        finalizeRun('mistake-limit', clamped, nowElapsed, updatedMistakes);
        return;
      }

      if (!challenge?.isEndless && clamped.length >= target.length && target.length > 0) {
        const nowElapsed =
          statusRef.current === 'RUNNING'
            ? accumulatedMsRef.current + (performance.now() - startAnchorRef.current)
            : elapsedMs;
        finalizeRun('completed', clamped, nowElapsed, updatedMistakes);
      }
    },
    [difficulty, elapsedMs, finalizeRun, recordKeystrokeTelemetry, runLoop]
  );

  useEffect(() => {
    return () => {
      stopTimerLoop();
      clearCountdownTimers();
    };
  }, [clearCountdownTimers, stopTimerLoop]);

  const metrics: TypingEngineMetrics = useMemo(() => {
    const { correct, incorrect } = computeCounts(typedText, targetText);
    const totalTyped = typedText.length;
    const elapsedSec = elapsedMs / 1000;
    const remaining = isEndless ? 0 : Math.max(0, duration - elapsedSec);
    const wpm = elapsedSec >= 0.4 ? Math.max(0, Math.round(correct / 5 / (elapsedSec / 60))) : 0;
    const accuracy =
      totalTyped === 0 ? 100 : Math.max(0, Math.min(100, Math.round((correct / totalTyped) * 100)));
    const progressPercent = isEndless
      ? Math.min(100, Math.round((mistakeCount / 10) * 100))
      : targetText.length === 0
      ? 0
      : Math.min(100, Math.round((typedText.length / targetText.length) * 100));
    const totalWords = typedText.trim().length === 0 ? 0 : typedText.trim().split(/\s+/).length;
    const sentencesCompleted = (typedText.match(/[.!?]+(\s|$)/g) ?? []).length;

    return {
      correctChars: correct,
      incorrectChars: incorrect,
      totalTypedChars: totalTyped,
      mistakeCount,
      wpm,
      accuracy,
      progressPercent,
      remainingSeconds: remaining,
      elapsedSeconds: elapsedSec,
      totalWords,
      sentencesCompleted,
    };
  }, [computeCounts, duration, elapsedMs, isEndless, mistakeCount, targetText, typedText]);

  return {
    targetText,
    typedText,
    status,
    countdownStep,
    metrics,
    lastResult,
    lastPulseKey,
    inputRef,
    start,
    pause,
    resume,
    reset,
    focusInput,
    handleInputChange,
    syncResultMeta: (patch: Partial<SessionResult>) => {
      setLastResult((prev) => (prev ? { ...prev, ...patch } : prev));
    },
  };
}
