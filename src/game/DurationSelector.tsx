import React, { useState } from 'react';
import { Clock, Infinity as InfinityIcon } from 'lucide-react';
import { DurationMinutes } from './types';
import { arcadeAudio } from './audioEngine';

export const DURATION_PRESETS: number[] = [1, 3, 5, 10, 15];

interface DurationSelectorProps {
  value: DurationMinutes;
  onChange: (minutes: DurationMinutes) => void;
  allowUnlimited?: boolean;
  label?: string;
  compact?: boolean;
}

export const DurationSelector: React.FC<DurationSelectorProps> = ({
  value,
  onChange,
  allowUnlimited = true,
  label = 'Session Duration',
  compact = false,
}) => {
  const isPreset = value !== null && DURATION_PRESETS.includes(value);
  const [customActive, setCustomActive] = useState<boolean>(value !== null && !isPreset);
  const [customText, setCustomText] = useState<string>(
    value !== null && !isPreset ? String(value) : '7'
  );
  const [error, setError] = useState<string | null>(null);

  const selectPreset = (mins: DurationMinutes) => {
    arcadeAudio.playUiClick();
    setCustomActive(false);
    setError(null);
    onChange(mins);
  };

  const activateCustom = () => {
    arcadeAudio.playUiClick();
    setCustomActive(true);
    const parsed = Number(customText.trim());
    if (Number.isInteger(parsed) && parsed >= 1 && parsed <= 120) {
      setError(null);
      onChange(parsed);
    } else {
      setError('Enter a whole number from 1 to 120 minutes.');
    }
  };

  const handleCustomChange = (raw: string) => {
    setCustomText(raw);
    const trimmed = raw.trim();
    if (!trimmed) {
      setError('Enter a duration between 1 and 120 minutes.');
      return;
    }
    if (!/^\d+$/.test(trimmed)) {
      setError('Only whole numbers (1–120 minutes) are allowed.');
      return;
    }
    const num = Number(trimmed);
    if (!Number.isFinite(num) || num < 1 || num > 120) {
      setError('Duration must be between 1 and 120 minutes.');
      return;
    }
    setError(null);
    onChange(num);
  };

  return (
    <div>
      {!compact && (
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold tracking-[0.16em] text-slate-400 uppercase">
            <Clock className="h-3.5 w-3.5 text-sky-400" />
            {label}
          </label>
          <span className="font-mono text-xs font-semibold text-sky-300">
            {value === null ? 'Unlimited' : `${value} min`}
          </span>
        </div>
      )}

      <div
        className={`flex flex-wrap gap-2 ${compact ? '' : 'mt-2.5'}`}
        role="group"
        aria-label={label}
      >
        {DURATION_PRESETS.map((mins) => {
          const active = !customActive && value === mins;
          return (
            <button
              key={mins}
              type="button"
              aria-pressed={active}
              onClick={() => selectPreset(mins)}
              className={`rounded-xl border px-3 py-2 font-mono text-xs font-bold transition ${
                active
                  ? 'border-sky-400/75 bg-sky-500/20 text-sky-100 shadow-[0_0_16px_rgba(56,189,248,0.22)]'
                  : 'border-slate-700/70 bg-slate-900/65 text-slate-300 hover:border-slate-500 hover:text-white'
              }`}
            >
              {mins}m
            </button>
          );
        })}

        {allowUnlimited && (
          <button
            type="button"
            aria-pressed={!customActive && value === null}
            onClick={() => selectPreset(null)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 font-mono text-xs font-bold transition ${
              !customActive && value === null
                ? 'border-emerald-400/75 bg-emerald-500/20 text-emerald-100 shadow-[0_0_16px_rgba(52,211,153,0.22)]'
                : 'border-slate-700/70 bg-slate-900/65 text-slate-300 hover:border-slate-500 hover:text-white'
            }`}
          >
            <InfinityIcon className="h-3.5 w-3.5" />
            Unlimited
          </button>
        )}

        <button
          type="button"
          aria-pressed={customActive}
          onClick={activateCustom}
          className={`rounded-xl border px-3 py-2 font-mono text-xs font-bold transition ${
            customActive
              ? 'border-violet-400/75 bg-violet-500/20 text-violet-100 shadow-[0_0_16px_rgba(139,92,246,0.22)]'
              : 'border-slate-700/70 bg-slate-900/65 text-slate-300 hover:border-slate-500 hover:text-white'
          }`}
        >
          Custom
        </button>
      </div>

      {customActive && (
        <div className="mt-3">
          <div className="flex items-center gap-2.5">
            <input
              type="number"
              inputMode="numeric"
              min={1}
              max={120}
              step={1}
              value={customText}
              onChange={(e) => handleCustomChange(e.target.value)}
              placeholder="1–120"
              aria-label="Custom duration in minutes"
              className={`w-28 rounded-xl border bg-slate-950/85 px-3 py-2 font-mono text-sm font-bold tabular-nums text-white outline-none transition ${
                error
                  ? 'border-rose-500/80 focus:border-rose-400'
                  : 'border-slate-700 focus:border-violet-400'
              }`}
            />
            <span className="font-mono text-xs text-slate-400">minutes (1–120)</span>
          </div>
          {error && <p className="mt-1.5 text-xs font-medium text-rose-300">{error}</p>}
        </div>
      )}
    </div>
  );
};
