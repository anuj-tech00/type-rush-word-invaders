import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppScreen,
  BossDefinition,
  CampaignLevel,
  Difficulty,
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
} from './game/GameOverlays';
import { StatisticsView } from './game/StatisticsView';
import { SettingsView } from './game/SettingsView';

export default function App() {
  const [data, setData] = useState<StoredGameData>(() => loadGameData());
  const [screen, setScreen] = useState<AppScreen>('menu');
  const [launchConfig, setLaunchConfig] = useState<GameLaunchConfig | null>(null);
  const [lastResult, setLastResult] = useState<GameRunResult | null>(null);
  const nonceRef = useRef(1);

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

  const handlePlayQuick = useCallback(() => {
    launchGame({
      mode: 'survival',
      difficulty: data.settings.difficulty,
    });
  }, [data.settings.difficulty, launchGame]);

  const handleStartTimeAttack = useCallback(() => {
    launchGame({
      mode: 'time-attack',
      difficulty: data.settings.difficulty,
    });
  }, [data.settings.difficulty, launchGame]);

  const handleSelectCampaignLevel = useCallback(
    (level: CampaignLevel) => {
      launchGame({
        mode: 'campaign',
        difficulty: level.difficulty,
        campaignLevel: level,
      });
    },
    [launchGame]
  );

  const handleSelectBoss = useCallback(
    (boss: BossDefinition) => {
      launchGame({
        mode: 'boss',
        difficulty: boss.difficulty,
        boss,
      });
    },
    [launchGame]
  );

  const handleStartPractice = useCallback(
    (opts: { difficulty: Difficulty; speed: number; focusWeakKeys: boolean }) => {
      setData((prev) => {
        const next: StoredGameData = {
          ...prev,
          settings: {
            ...prev.settings,
            practiceSpeed: opts.speed,
            practiceFocusWeakKeys: opts.focusWeakKeys,
          },
        };
        saveGameData(next);
        return next;
      });
      launchGame({
        mode: 'practice',
        difficulty: opts.difficulty,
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
      practiceSpeed: data.settings.practiceSpeed,
      practiceFocusWeakKeys: true,
    });
  }, [data.settings.difficulty, data.settings.practiceSpeed, launchGame]);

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

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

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
      campaignLevel: launchConfig.campaignLevel,
      boss: launchConfig.boss,
      practiceSpeed: launchConfig.practiceSpeed,
      practiceFocusWeakKeys: launchConfig.practiceFocusWeakKeys,
    });
  }, [launchConfig, launchGame]);

  const handleResetAllProgress = useCallback(() => {
    const empty = resetGameData();
    arcadeAudio.syncSettings(empty.settings);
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
      onStartTimeAttack={handleStartTimeAttack}
      onNavigate={setScreen}
      onToggleSound={handleToggleSound}
    />
  );
}
