import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppScreen,
  BossDefinition,
  CampaignLevel,
  Difficulty,
  DurationMinutes,
  GameLaunchConfig,
  GameRunResult,
  GameSessionRecord,
  GameSettings,
  KeyStatRecord,
  StoredGameData,
} from './game/types';
import {
  getWeakKeys,
  loadGameData,
  recordGameSession,
  resetGameData,
  saveGameData,
} from './game/storage';
import { arcadeAudio } from './game/audioEngine';
import { MainMenu } from './game/MainMenu';
import { WordInvadersCanvas } from './game/WordInvadersCanvas';
import {
  BossSelectView,
  CampaignSelectView,
  GameOverView,
  PracticeSetupView,
  TimeAttackSetupView,
} from './game/GameOverlays';
import { StatisticsView } from './game/StatisticsView';
import { SettingsView } from './game/SettingsView';

export default function App() {
  const [data, setData] = useState<StoredGameData>(() => loadGameData());
  const [screen, setScreen] = useState<AppScreen>('menu');
  const [launchConfig, setLaunchConfig] = useState<GameLaunchConfig | null>(null);
  const [lastResult, setLastResult] = useState<GameRunResult | null>(null);
  const nonceRef = useRef(1);
  const dataRef = useRef(data);

  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  useEffect(() => {
    arcadeAudio.syncSettings(data.settings);
  }, [data.settings]);

  // Stop background music whenever leaving active gameplay
  useEffect(() => {
    if (screen !== 'playing') {
      arcadeAudio.stopMusic();
    }
  }, [screen]);

  const weakKeyLetters = useMemo(
    () => getWeakKeys(data).slice(0, 5).map((k) => k.key),
    [data]
  );

  const launchGame = useCallback((config: Omit<GameLaunchConfig, 'nonce'>) => {
    const nextNonce = nonceRef.current++;
    setLaunchConfig({ ...config, nonce: nextNonce });
    setLastResult(null);
    setScreen('playing');
  }, []);

  // Survival defaults to Unlimited (no forced countdown timer) unless user sets a default in Settings
  const handlePlayQuick = useCallback(() => {
    launchGame({
      mode: 'survival',
      difficulty: data.settings.difficulty,
      durationSeconds: null,
      speedMultiplier: data.settings.speedMultiplier,
    });
  }, [data.settings.difficulty, data.settings.speedMultiplier, launchGame]);

  const handleOpenTimeAttackSetup = useCallback(() => {
    setScreen('time-attack-setup');
  }, []);

  const handleStartTimeAttack = useCallback(
    (opts: {
      difficulty: Difficulty;
      durationMinutes: DurationMinutes;
      speedMultiplier: number;
    }) => {
      setData((prev) => {
        const next: StoredGameData = {
          ...prev,
          settings: {
            ...prev.settings,
            preferredDurationMinutes: opts.durationMinutes,
            speedMultiplier: opts.speedMultiplier,
          },
        };
        saveGameData(next);
        return next;
      });
      launchGame({
        mode: 'time-attack',
        difficulty: opts.difficulty,
        durationSeconds:
          opts.durationMinutes !== null ? opts.durationMinutes * 60 : null,
        speedMultiplier: opts.speedMultiplier,
      });
    },
    [launchGame]
  );

  const handleSelectCampaignLevel = useCallback(
    (level: CampaignLevel) => {
      launchGame({
        mode: 'campaign',
        difficulty: level.difficulty,
        speedMultiplier: data.settings.speedMultiplier,
        durationSeconds: null,
        campaignLevel: level,
      });
    },
    [data.settings.speedMultiplier, launchGame]
  );

  const handleSelectBoss = useCallback(
    (boss: BossDefinition) => {
      launchGame({
        mode: 'boss',
        difficulty: boss.difficulty,
        speedMultiplier: data.settings.speedMultiplier,
        durationSeconds: null,
        boss,
      });
    },
    [data.settings.speedMultiplier, launchGame]
  );

  const handleStartPractice = useCallback(
    (opts: {
      difficulty: Difficulty;
      speed: number;
      focusWeakKeys: boolean;
      durationMinutes: DurationMinutes;
    }) => {
      setData((prev) => {
        const next: StoredGameData = {
          ...prev,
          settings: {
            ...prev.settings,
            practiceSpeed: opts.speed,
            practiceFocusWeakKeys: opts.focusWeakKeys,
            preferredDurationMinutes: opts.durationMinutes,
          },
        };
        saveGameData(next);
        return next;
      });
      launchGame({
        mode: 'practice',
        difficulty: opts.difficulty,
        durationSeconds:
          opts.durationMinutes !== null ? opts.durationMinutes * 60 : null,
        practiceSpeed: opts.speed,
        practiceFocusWeakKeys: opts.focusWeakKeys,
      });
    },
    [launchGame]
  );

  const handlePracticeWeakKeys = useCallback(() => {
    launchGame({
      mode: 'practice',
      difficulty: data.settings.difficulty,
      durationSeconds:
        data.settings.preferredDurationMinutes !== null
          ? data.settings.preferredDurationMinutes * 60
          : null,
      practiceSpeed: data.settings.practiceSpeed,
      practiceFocusWeakKeys: true,
    });
  }, [
    data.settings.difficulty,
    data.settings.practiceSpeed,
    data.settings.preferredDurationMinutes,
    launchGame,
  ]);

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setData((prev) => {
      const nextSettings = { ...prev.settings, ...patch };
      arcadeAudio.syncSettings(nextSettings);
      const next: StoredGameData = {
        ...prev,
        settings: nextSettings,
      };
      saveGameData(next);
      return next;
    });
  }, []);

  const handleToggleSound = useCallback(() => {
    setData((prev) => {
      const nextEnabled = !prev.settings.soundEnabled;
      const nextSettings = { ...prev.settings, soundEnabled: nextEnabled };
      arcadeAudio.syncSettings(nextSettings);
      if (nextEnabled) {
        arcadeAudio.unlock();
        if (screen === 'playing') {
          arcadeAudio.startMusic();
        }
      }
      const next: StoredGameData = {
        ...prev,
        settings: nextSettings,
      };
      saveGameData(next);
      return next;
    });
  }, [screen]);

  const handleFinishRun = useCallback(
    (record: GameSessionRecord, keyDelta: Record<string, KeyStatRecord>, bonusXp: number) => {
      const { nextData, result } = recordGameSession(dataRef.current, record, keyDelta, bonusXp);
      dataRef.current = nextData;
      setData(nextData);
      setLastResult(result);
      setScreen('gameover');
    },
    []
  );

  const handleRestart = useCallback(() => {
    if (!launchConfig) return;
    launchGame({
      mode: launchConfig.mode,
      difficulty: launchConfig.difficulty,
      durationSeconds: launchConfig.durationSeconds,
      speedMultiplier: launchConfig.speedMultiplier,
      campaignLevel: launchConfig.campaignLevel,
      boss: launchConfig.boss,
      practiceSpeed: launchConfig.practiceSpeed,
      practiceFocusWeakKeys: launchConfig.practiceFocusWeakKeys,
    });
  }, [launchConfig, launchGame]);

  const handleResetAllProgress = useCallback(() => {
    const empty = resetGameData();
    arcadeAudio.syncSettings(empty.settings);
    dataRef.current = empty;
    setData(empty);
  }, []);

  if (screen === 'playing' && launchConfig) {
    return (
      <WordInvadersCanvas
        key={launchConfig.nonce}
        config={launchConfig}
        settings={data.settings}
        weakKeys={weakKeyLetters}
        onToggleSound={handleToggleSound}
        onFinishRun={handleFinishRun}
        onExitToMenu={() => setScreen('menu')}
        onRestart={handleRestart}
      />
    );
  }

  if (screen === 'gameover' && lastResult) {
    return (
      <GameOverView
        result={lastResult}
        onPlayAgain={handleRestart}
        onMenu={() => setScreen('menu')}
        onViewStats={() => setScreen('statistics')}
      />
    );
  }

  if (screen === 'campaign') {
    return (
      <CampaignSelectView
        data={data}
        onSelectLevel={handleSelectCampaignLevel}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'time-attack-setup') {
    return (
      <TimeAttackSetupView
        data={data}
        onStartTimeAttack={handleStartTimeAttack}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'boss-select') {
    return (
      <BossSelectView
        data={data}
        onSelectBoss={handleSelectBoss}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'practice-setup') {
    return (
      <PracticeSetupView
        data={data}
        onStartPractice={handleStartPractice}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'statistics') {
    return (
      <StatisticsView
        data={data}
        onPracticeWeakKeys={handlePracticeWeakKeys}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'settings') {
    return (
      <SettingsView
        settings={data.settings}
        onUpdateSettings={handleUpdateSettings}
        onResetAllProgress={handleResetAllProgress}
        onBack={() => setScreen('menu')}
      />
    );
  }

  return (
    <MainMenu
      data={data}
      onPlayQuick={handlePlayQuick}
      onStartSurvival={handlePlayQuick}
      onStartTimeAttack={handleOpenTimeAttackSetup}
      onNavigate={setScreen}
      onToggleSound={handleToggleSound}
    />
  );
}
