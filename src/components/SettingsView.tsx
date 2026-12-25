import { useState } from 'react';
import {
  Check,
  Download,
  Moon,
  RotateCcw,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CaretStyle,
  Difficulty,
  PracticeMode,
  SoundProfile,
  StoredAppData,
  TestDuration,
  UserSettings,
} from '../types';
import { soundEngine } from '../services/soundEngine';
import { exportSessionsToCsv } from '../services/storage';

interface SettingsViewProps {
  store: StoredAppData;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onResetAllData: () => void;
}

const SOUND_PROFILES: { id: SoundProfile; label: string; desc: string }[] = [
  { id: 'tactile', label: 'Tactile Switch', desc: 'Crisp high-definition mechanical click' },
  { id: 'thocky', label: 'Thocky Linear', desc: 'Deep muted low-frequency key feel' },
  { id: 'soft', label: 'Soft Acoustic', desc: 'Gentle understated tap response' },
];

const CARET_STYLES: { id: CaretStyle; label: string }[] = [
  { id: 'bar', label: 'Neon Bar' },
  { id: 'block', label: 'Block Frame' },
  { id: 'underline', label: 'Underline' },
];

const DAILY_WORD_GOALS = [200, 400, 600, 1000];
const DAILY_MINUTE_GOALS = [5, 10, 15, 30];
const TARGET_WPMS = [40, 60, 80, 100];
const TARGET_ACCS = [90, 95, 97, 99];

export function SettingsView({
  store,
  onUpdateSettings,
  onResetAllData,
}: SettingsViewProps) {
  const { settings } = store;
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [exportNotice, setExportNotice] = useState(false);

  const applySetting = (patch: Partial<UserSettings>) => {
    onUpdateSettings(patch);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1400);
  };

  const handleTestSound = () => {
    soundEngine.unlock();
    soundEngine.playKeystroke(settings.soundProfile, settings.soundVolume, false);
  };

  const handleTestAchievementSound = () => {
    soundEngine.unlock();
    soundEngine.playAchievement(settings.soundVolume);
  };

  const handleExportCsv = () => {
    const csv = exportSessionsToCsv(store);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `type-rush-history-${dateStamp}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportNotice(true);
    window.setTimeout(() => setExportNotice(false), 2000);
  };

  return (
    <div className="view-enter space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-50 tracking-tight">
            Settings
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Personalize your theme, sound effects, daily improvement targets, Practice Arena defaults, and CSV export.
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 transition-opacity duration-200 ${
            savedNotice ? 'opacity-100' : 'opacity-0'
          }`}
          aria-live="polite"
        >
          <Check className="w-3.5 h-3.5" />
          Saved locally
        </div>
      </div>

      {/* Player Profile & Appearance */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold text-slate-50">
          Profile & Appearance
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-end">
          <label className="space-y-2 block">
            <span className="text-xs font-medium text-slate-300">Display Name</span>
            <input
              type="text"
              maxLength={24}
              value={settings.playerName}
              onChange={(e) => applySetting({ playerName: e.target.value || 'Pilot' })}
              placeholder="Enter callsign"
              className="w-full px-4 py-2.5 rounded-xl text-sm bg-slate-950/75 border border-slate-700/80 text-slate-100 placeholder:text-slate-500 focus:border-sky-400 outline-none"
            />
          </label>

          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">Interface Theme</span>
            <div className="flex gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800">
              <button
                type="button"
                onClick={() => applySetting({ darkTheme: true })}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  settings.darkTheme
                    ? 'bg-violet-600/90 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark Theme
              </button>
              <button
                type="button"
                onClick={() => applySetting({ darkTheme: false })}
                className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  !settings.darkTheme
                    ? 'bg-sky-500/25 text-sky-900 border border-sky-400/40'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                Light Theme
              </button>
            </div>
          </div>
        </div>

        <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80 cursor-pointer max-w-md">
          <div>
            <div className="text-xs font-medium text-slate-200">Collapse Sidebar</div>
            <div className="text-[11px] text-slate-500">Compact icon navigation rail on desktop</div>
          </div>
          <input
            type="checkbox"
            checked={settings.sidebarCollapsed}
            onChange={(e) => applySetting({ sidebarCollapsed: e.target.checked })}
            className="w-4 h-4 accent-violet-500 cursor-pointer"
          />
        </label>
      </section>

      {/* Daily Improvement Goals */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-50">
            Daily Improvement Goals
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Set realistic daily targets for speed, accuracy, practice time, and words typed.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">Target WPM</span>
            <div className="flex gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800">
              {TARGET_WPMS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => applySetting({ targetWpm: v })}
                  className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums cursor-pointer ${
                    settings.targetWpm === v
                      ? 'bg-sky-500/25 text-sky-200 border border-sky-400/35'
                      : 'text-slate-400 hover:text-slate-100 border border-transparent'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">Target Accuracy (%)</span>
            <div className="flex gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800">
              {TARGET_ACCS.map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => applySetting({ targetAccuracy: v })}
                  className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums cursor-pointer ${
                    settings.targetAccuracy === v
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/35'
                      : 'text-slate-400 hover:text-slate-100 border border-transparent'
                  }`}
                >
                  {v}%
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">Daily Practice Duration</span>
            <div className="flex gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800">
              {DAILY_MINUTE_GOALS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => applySetting({ dailyGoalMinutes: m })}
                  className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums cursor-pointer ${
                    settings.dailyGoalMinutes === m
                      ? 'bg-violet-600/90 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {m}m
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">Daily Word Target</span>
            <div className="flex gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800">
              {DAILY_WORD_GOALS.map((goal) => (
                <button
                  key={goal}
                  type="button"
                  onClick={() => applySetting({ dailyGoalWords: goal })}
                  className={`flex-1 py-2 rounded-lg text-xs font-mono tabular-nums cursor-pointer ${
                    settings.dailyGoalWords === goal
                      ? 'bg-violet-600/90 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {goal}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Sound Effects & Animations */}
      <section className="glass-panel rounded-2xl p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Sound Effects & Animations
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Optional synthesized audio for button clicks, typing, completion, and achievement unlocks.
            </p>
          </div>
          <button
            type="button"
            onClick={() => applySetting({ soundEnabled: !settings.soundEnabled })}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              settings.soundEnabled
                ? 'bg-violet-500/20 border-violet-400/40 text-violet-200'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
          >
            {settings.soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            {settings.soundEnabled ? 'Sound On' : 'Sound Off'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {SOUND_PROFILES.map((profile) => {
            const active = settings.soundProfile === profile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => {
                  applySetting({ soundProfile: profile.id, soundEnabled: true });
                  soundEngine.playKeystroke(profile.id, settings.soundVolume, false);
                }}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-500/15 border-violet-400/50 text-slate-50'
                    : 'bg-slate-950/50 border-slate-800/80 text-slate-300 hover:border-slate-700'
                }`}
              >
                <div className="text-sm font-semibold">{profile.label}</div>
                <div className="text-xs text-slate-400 mt-1">{profile.desc}</div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">Output Volume</span>
              <span className="font-mono tabular-nums text-sky-300">
                {Math.round(settings.soundVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.soundVolume}
              onChange={(e) => applySetting({ soundVolume: parseFloat(e.target.value) })}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleTestSound}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-100 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Volume2 className="w-3.5 h-3.5 text-sky-300" />
              Test Key
            </button>
            <button
              type="button"
              onClick={handleTestAchievementSound}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-100 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              Test Fanfare
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t border-slate-800/70">
          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80 cursor-pointer">
            <div>
              <div className="text-xs font-medium text-slate-200">Button Click Sounds</div>
              <div className="text-[11px] text-slate-500">Subtle UI tap audio</div>
            </div>
            <input
              type="checkbox"
              checked={settings.buttonSounds}
              onChange={(e) => applySetting({ buttonSounds: e.target.checked })}
              className="w-4 h-4 accent-violet-500 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80 cursor-pointer">
            <div>
              <div className="text-xs font-medium text-slate-200">3-2-1-GO Countdown</div>
              <div className="text-[11px] text-slate-500">Animated start launch</div>
            </div>
            <input
              type="checkbox"
              checked={settings.countdownEnabled}
              onChange={(e) => applySetting({ countdownEnabled: e.target.checked })}
              className="w-4 h-4 accent-sky-400 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/50 border border-slate-800/80 cursor-pointer">
            <div>
              <div className="text-xs font-medium text-slate-200">Keystroke Glow Pulse</div>
              <div className="text-[11px] text-slate-500">Visual keypress ripple</div>
            </div>
            <input
              type="checkbox"
              checked={settings.visualPulse}
              onChange={(e) => applySetting({ visualPulse: e.target.checked })}
              className="w-4 h-4 accent-sky-400 cursor-pointer"
            />
          </label>
        </div>

        <div className="space-y-2 max-w-sm">
          <span className="text-xs font-medium text-slate-300">Caret Style</span>
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800/80">
            {CARET_STYLES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => applySetting({ caretStyle: c.id })}
                className={`flex-1 py-1.5 px-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  settings.caretStyle === c.id
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/35'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Arena Defaults */}
      <section className="glass-panel rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-lg font-semibold text-slate-50">
          Default Practice Arena Setup
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">Default Mode</span>
            <div className="flex gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800">
              {(['paragraph', 'words'] as PracticeMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => applySetting({ defaultMode: m })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                    settings.defaultMode === m
                      ? 'bg-violet-600/90 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">Typing Difficulty</span>
            <div className="flex gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => applySetting({ defaultDifficulty: d })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                    settings.defaultDifficulty === d
                      ? 'bg-sky-500/25 text-sky-200'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <span className="text-xs font-medium text-slate-300">Default Duration</span>
            <div className="flex gap-1 p-1 rounded-xl bg-slate-950/70 border border-slate-800">
              {([15, 30, 60, 120] as TestDuration[]).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => applySetting({ defaultDuration: sec })}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono tabular-nums cursor-pointer ${
                    settings.defaultDuration === sec
                      ? 'bg-slate-800 text-slate-50 border border-slate-600/70'
                      : 'text-slate-400 hover:text-slate-100 border border-transparent'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Export & Reset Data */}
      <section className="glass-panel rounded-2xl p-6 space-y-5 border-rose-500/20">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800/70">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Export Session History (CSV)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Download all {store.sessions.length} saved session{store.sessions.length === 1 ? '' : 's'} as a spreadsheet-ready CSV file.
            </p>
          </div>
          <button
            type="button"
            disabled={store.sessions.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-sky-200 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 disabled:opacity-45 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {exportNotice ? 'CSV Exported!' : 'Export CSV'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-50">
              Reset Local Statistics
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Clears your saved sessions, weak-key telemetry, XP, streak, daily goals, and achievement badges.
            </p>
          </div>

          {!confirmingReset ? (
            <button
              type="button"
              onClick={() => setConfirmingReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Reset All Statistics
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmingReset(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetAllData();
                  setConfirmingReset(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-500 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
