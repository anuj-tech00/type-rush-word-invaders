import React, { useState } from 'react';
import {
  Volume2,
  Music,
  Sparkles,
  Trash2,
  Zap,
  Bomb,
} from 'lucide-react';
import { Difficulty, GameSettings } from './types';
import { ScreenShell } from './GameOverlays';
import { DurationSelector } from './DurationSelector';
import { arcadeAudio } from './audioEngine';

interface SettingsViewProps {
  settings: GameSettings;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetAllProgress: () => void;
  onBack: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onResetAllProgress,
  onBack,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const testShoot = () => {
    arcadeAudio.unlock();
    arcadeAudio.playLaserShot(4);
  };

  const testExplosion = () => {
    arcadeAudio.unlock();
    arcadeAudio.playExplosion('normal');
  };

  return (
    <ScreenShell
      eyebrow="Audio & Controls"
      title="Settings"
      subtitle="Tune laser volume, explosion impact, background synthwave music, difficulty, and visual effects."
      onBack={onBack}
    >
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Audio Section */}
        <section className="rounded-2xl border border-slate-800/80 bg-[#080d1f]/88 p-6 backdrop-blur-md">
          <h2 className="font-display text-lg font-bold text-white">Audio Mix</h2>

          <div className="mt-5 space-y-5">
            {/* Master Sound */}
            <ToggleRow
              icon={<Volume2 className="h-4 w-4 text-sky-300" />}
              title="Sound Effects"
              description="Master toggle for laser shots, explosions, alerts, and music."
              enabled={settings.soundEnabled}
              onToggle={() => {
                onUpdateSettings({ soundEnabled: !settings.soundEnabled });
              }}
            />

            {/* Background Music Toggle */}
            <ToggleRow
              icon={<Music className="h-4 w-4 text-violet-300" />}
              title="Background Music"
              description="Procedural dark synthwave pulse during active gameplay."
              enabled={settings.musicEnabled}
              onToggle={() => {
                onUpdateSettings({ musicEnabled: !settings.musicEnabled });
              }}
            />

            {/* Shooting Volume */}
            <VolumeSlider
              icon={<Zap className="h-4 w-4 text-sky-300" />}
              label="Laser Shooting Volume"
              value={settings.shootVolume}
              disabled={!settings.soundEnabled}
              onChange={(v) => onUpdateSettings({ shootVolume: v })}
              onTest={testShoot}
            />

            {/* Explosion Volume */}
            <VolumeSlider
              icon={<Bomb className="h-4 w-4 text-rose-400" />}
              label="Explosion Volume"
              value={settings.explosionVolume}
              disabled={!settings.soundEnabled}
              onChange={(v) => onUpdateSettings({ explosionVolume: v })}
              onTest={testExplosion}
            />

            {/* Music Volume */}
            <VolumeSlider
              icon={<Music className="h-4 w-4 text-violet-300" />}
              label="Background Music Volume"
              value={settings.musicVolume}
              disabled={!settings.soundEnabled || !settings.musicEnabled}
              onChange={(v) => onUpdateSettings({ musicVolume: v })}
            />
          </div>
        </section>

        {/* Gameplay & Visuals */}
        <section className="rounded-2xl border border-slate-800/80 bg-[#080d1f]/88 p-6 backdrop-blur-md">
          <h2 className="font-display text-lg font-bold text-white">Gameplay & Visuals</h2>

          <div className="mt-5">
            <label className="text-xs font-semibold tracking-[0.16em] text-slate-400 uppercase">
              Default Difficulty
            </label>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    arcadeAudio.playUiClick();
                    onUpdateSettings({ difficulty: d });
                  }}
                  className={`rounded-xl border py-2.5 text-sm font-bold uppercase tracking-wider transition ${
                    settings.difficulty === d
                      ? 'border-sky-400/70 bg-sky-500/20 text-sky-200 shadow-[0_0_16px_rgba(56,189,248,0.2)]'
                      : 'border-slate-700/70 bg-slate-900/60 text-slate-400 hover:text-white'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 border-t border-slate-800/70 pt-5">
            <DurationSelector
              value={settings.preferredDurationMinutes}
              onChange={(mins) => onUpdateSettings({ preferredDurationMinutes: mins })}
              allowUnlimited
              label="Default Timed Session Duration"
            />
          </div>

          <div className="mt-6 border-t border-slate-800/70 pt-5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold tracking-[0.16em] text-slate-400 uppercase">
                Falling Speed Multiplier
              </label>
              <span className="font-mono text-sm font-bold tabular-nums text-sky-300">
                {settings.speedMultiplier.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.8}
              step={0.1}
              value={settings.speedMultiplier}
              onChange={(e) => onUpdateSettings({ speedMultiplier: parseFloat(e.target.value) })}
              className="mt-3 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-sky-400"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-500">
              <span>0.6× Steady</span>
              <span>1.0× Standard</span>
              <span>1.8× Hyper</span>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-800/70 pt-5">
            <ToggleRow
              icon={<Sparkles className="h-4 w-4 text-amber-300" />}
              title="Visual Effects & Screen Shake"
              description="Nebula glow, neon bloom, shockwaves, dense explosion particles, and micro screen shake."
              enabled={settings.visualEffects}
              onToggle={() => {
                arcadeAudio.playUiClick();
                onUpdateSettings({ visualEffects: !settings.visualEffects });
              }}
            />
          </div>
        </section>

        {/* Reset Progress (inline confirmation — no window.confirm) */}
        <section className="rounded-2xl border border-rose-500/25 bg-[#0e0713]/80 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-rose-200">
                <Trash2 className="h-4 w-4 text-rose-400" />
                Reset Progress
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Clears all high scores, campaign unlocks, boss clears, achievements, weak keys, and session history.
              </p>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  arcadeAudio.playUiClick();
                  setConfirmReset(true);
                }}
                className="rounded-xl border border-rose-500/45 bg-rose-500/15 px-4 py-2 text-xs font-bold uppercase tracking-wider text-rose-200 transition hover:bg-rose-500/25"
              >
                Reset Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-300 transition hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAllProgress();
                    setConfirmReset(false);
                  }}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-rose-500"
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </ScreenShell>
  );
};

const ToggleRow: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}> = ({ icon, title, description, enabled, onToggle }) => (
  <div className="flex items-center justify-between gap-4">
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700/70 bg-slate-900/80">
        {icon}
      </div>
      <div>
        <p className="text-sm font-bold text-white">{title}</p>
        <p className="text-xs text-slate-400">{description}</p>
      </div>
    </div>
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      className={`relative h-6 w-11 shrink-0 rounded-full transition ${
        enabled ? 'bg-sky-500' : 'bg-slate-700'
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
          enabled ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  </div>
);

const VolumeSlider: React.FC<{
  icon: React.ReactNode;
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  onTest?: () => void;
}> = ({ icon, label, value, disabled, onChange, onTest }) => (
  <div className={disabled ? 'opacity-45' : ''}>
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-300 uppercase">
        {icon}
        {label}
      </span>
      <div className="flex items-center gap-2.5">
        {onTest && (
          <button
            type="button"
            disabled={disabled}
            onClick={onTest}
            className="rounded-lg border border-slate-700 bg-slate-900/80 px-2.5 py-1 text-[10px] font-bold tracking-wider text-sky-300 uppercase transition hover:border-sky-400/50 disabled:cursor-not-allowed"
          >
            Test
          </button>
        )}
        <span className="w-10 text-right font-mono text-xs font-bold tabular-nums text-white">
          {Math.round(value * 100)}%
        </span>
      </div>
    </div>
    <input
      type="range"
      min={0}
      max={1}
      step={0.05}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="mt-2 h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-sky-400 disabled:cursor-not-allowed"
    />
  </div>
);
