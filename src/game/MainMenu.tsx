import React from 'react';
import {
  Play,
  Map,
  Shield,
  Timer,
  Skull,
  Crosshair,
  BarChart3,
  Settings,
  Volume2,
  VolumeX,
  Trophy,
  Flame,
} from 'lucide-react';
import { AppScreen, StoredGameData } from './types';
import { computeLevelInfo } from './storage';
import { arcadeAudio } from './audioEngine';

interface MainMenuProps {
  data: StoredGameData;
  onPlayQuick: () => void;
  onStartSurvival: () => void;
  onStartTimeAttack: () => void;
  onNavigate: (screen: AppScreen) => void;
  onToggleSound: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  data,
  onPlayQuick,
  onStartSurvival,
  onStartTimeAttack,
  onNavigate,
  onToggleSound,
}) => {
  const levelInfo = computeLevelInfo(data.totalXp);
  const totalWords = data.sessions.reduce((sum, s) => sum + s.wordsDestroyed, 0);

  const runAction = (fn: () => void) => {
    arcadeAudio.unlock();
    arcadeAudio.playUiClick();
    fn();
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#040610] text-slate-100">
      {/* Generated deep-space nebula backdrop with CSS gradient fallback */}
      <div
        className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#070a1b] via-[#040610] to-[#08051a]"
        aria-hidden="true"
      >
        <img
          src="/src/assets/images/word_invaders_space_bg_1798205711402.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#040610]/60 via-[#040610]/50 to-[#040610]/92" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_40%,transparent_0%,rgba(4,6,16,0.72)_100%)]" />
      </div>

      {/* Minimal Top Pilot Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-5 sm:px-8">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-400/40 bg-violet-500/15 font-mono text-sm font-bold text-violet-200 shadow-[0_0_20px_rgba(139,92,246,0.28)]">
            {levelInfo.level}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold tracking-wide text-white">
                {levelInfo.title}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-sky-300">
                LVL {levelInfo.level}
              </span>
            </div>
            <div className="mt-1 h-1.5 w-36 overflow-hidden rounded-full bg-slate-900/90 sm:w-44">
              <div
                className="progress-glow h-full rounded-full"
                style={{ width: `${Math.max(4, levelInfo.progressPercent)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-5">
          <div className="hidden items-center gap-4 font-mono text-xs tabular-nums text-slate-300 md:flex">
            <span className="flex items-center gap-1.5">
              <Trophy className="h-3.5 w-3.5 text-amber-400" />
              {data.highScores.survival.toLocaleString()}
            </span>
            <span className="flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5 text-violet-400" />
              {data.streak.current}d streak
            </span>
            <span className="text-slate-500">·</span>
            <span className="text-sky-300">{totalWords.toLocaleString()} words</span>
          </div>

          <button
            type="button"
            onClick={() => runAction(onToggleSound)}
            aria-label={data.settings.soundEnabled ? 'Mute sound' : 'Enable sound'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-950/60 text-slate-200 backdrop-blur-md transition hover:border-sky-400/60 hover:text-sky-300"
          >
            {data.settings.soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4 text-rose-400" />
            )}
          </button>
        </div>
      </header>

      {/* Main Centered Arcade Stage */}
      <main className="relative z-10 mx-auto flex min-h-[calc(100vh-88px)] max-w-5xl flex-col items-center justify-center px-5 py-8 sm:px-8">
        <div className="text-center view-enter">
          <p className="font-mono text-xs font-semibold tracking-[0.34em] text-sky-300 uppercase">
            Orbital Typing Arcade
          </p>
          <h1 className="mt-2 font-display text-5xl font-extrabold tracking-tight text-white sm:text-7xl">
            TYPE <span className="text-gradient-brand">RUSH</span>
          </h1>
          <p className="mt-1 font-display text-lg font-bold tracking-[0.28em] text-violet-300/95 uppercase sm:text-2xl">
            Word Invaders
          </p>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
            Lock on with your first keystroke, blast falling enemy words out of orbit, and defend the fleet against escalating waves and dreadnought bosses.
          </p>
        </div>

        {/* Hero Primary CTA: 1. PLAY GAME */}
        <div className="mt-8 w-full max-w-md view-enter">
          <button
            type="button"
            onClick={() => runAction(onPlayQuick)}
            className="btn-primary-glow group flex w-full items-center justify-center gap-3 rounded-2xl px-8 py-4 text-lg font-extrabold tracking-wider text-white uppercase"
          >
            <Play className="h-5 w-5 fill-white transition-transform group-hover:scale-110" />
            Play Game
          </button>
        </div>

        {/* Game Mode Grid: 2..6 */}
        <section className="mt-7 grid w-full max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 view-enter">
          <MenuCard
            icon={<Map className="h-5 w-5 text-sky-300" />}
            title="Campaign Mode"
            meta={`Sector ${data.unlockedCampaignLevel}/6 unlocked`}
            accent="hover:border-sky-400/55"
            onClick={() => runAction(() => onNavigate('campaign'))}
          />
          <MenuCard
            icon={<Shield className="h-5 w-5 text-violet-300" />}
            title="Survival Mode"
            meta={
              data.highScores.survival > 0
                ? `Best ${data.highScores.survival.toLocaleString()} pts`
                : '3 lives · Endless waves'
            }
            accent="hover:border-violet-400/55"
            onClick={() => runAction(onStartSurvival)}
          />
          <MenuCard
            icon={<Timer className="h-5 w-5 text-amber-300" />}
            title="Time Attack"
            meta={
              data.highScores.timeAttack > 0
                ? `Best ${data.highScores.timeAttack.toLocaleString()} pts · Custom timer`
                : '1–120m custom · Presets'
            }
            accent="hover:border-amber-400/55"
            onClick={() => runAction(onStartTimeAttack)}
          />
          <MenuCard
            icon={<Skull className="h-5 w-5 text-rose-400" />}
            title="Boss Battle"
            meta={`${data.defeatedBossIds.length}/3 dreadnoughts cleared`}
            accent="hover:border-rose-400/55"
            onClick={() => runAction(() => onNavigate('boss-select'))}
          />
          <MenuCard
            icon={<Crosshair className="h-5 w-5 text-emerald-300" />}
            title="Practice Mode"
            meta="No lives lost · Weak keys"
            accent="hover:border-emerald-400/55"
            onClick={() => runAction(() => onNavigate('practice-setup'))}
          />
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => runAction(() => onNavigate('statistics'))}
              className="group flex flex-col items-start justify-between rounded-2xl border border-slate-800/85 bg-[#070b1a]/78 p-4 text-left backdrop-blur-md transition duration-150 hover:-translate-y-0.5 hover:border-sky-400/55"
            >
              <BarChart3 className="h-5 w-5 text-sky-300 transition-transform group-hover:scale-110" />
              <div className="mt-4">
                <p className="font-display text-sm font-bold tracking-wide text-white uppercase">
                  Statistics
                </p>
                <p className="mt-0.5 font-mono text-[11px] tabular-nums text-slate-400">
                  {data.highScores.bestWpm > 0 ? `${data.highScores.bestWpm} WPM` : 'Telemetry'}
                </p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => runAction(() => onNavigate('settings'))}
              className="group flex flex-col items-start justify-between rounded-2xl border border-slate-800/85 bg-[#070b1a]/78 p-4 text-left backdrop-blur-md transition duration-150 hover:-translate-y-0.5 hover:border-violet-400/55"
            >
              <Settings className="h-5 w-5 text-violet-300 transition-transform group-hover:scale-110" />
              <div className="mt-4">
                <p className="font-display text-sm font-bold tracking-wide text-white uppercase">
                  Settings
                </p>
                <p className="mt-0.5 font-mono text-[11px] text-slate-400 uppercase">
                  {data.settings.difficulty}
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Subtle Bottom Control Legend */}
        <p className="mt-8 font-mono text-[11px] tracking-wider text-slate-500 uppercase">
          Physical keyboard ready · Difficulty: {data.settings.difficulty} · Best WPM:{' '}
          <span className="tabular-nums text-slate-300">{data.highScores.bestWpm}</span>
        </p>
      </main>
    </div>
  );
};

interface MenuCardProps {
  icon: React.ReactNode;
  title: string;
  meta: string;
  accent: string;
  onClick: () => void;
}

const MenuCard: React.FC<MenuCardProps> = ({ icon, title, meta, accent, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`group flex items-center gap-4 rounded-2xl border border-slate-800/85 bg-[#070b1a]/78 p-4 text-left backdrop-blur-md transition duration-150 hover:-translate-y-0.5 ${accent}`}
  >
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700/60 bg-slate-900/80 transition-transform group-hover:scale-105">
      {icon}
    </div>
    <div className="min-w-0">
      <p className="font-display text-sm font-bold tracking-wide text-white uppercase">{title}</p>
      <p className="mt-0.5 truncate font-mono text-xs tabular-nums text-slate-400">{meta}</p>
    </div>
  </button>
);
