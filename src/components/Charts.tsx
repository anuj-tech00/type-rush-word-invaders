import { useState } from 'react';
import { WpmSample } from '../types';

export interface WeeklyPoint {
  label: string;
  dateKey: string;
  avgWpm: number;
  bestWpm: number;
  sessionsCount: number;
  avgAccuracy: number;
  practiceMinutes?: number;
}

interface WeeklyWpmChartProps {
  data: WeeklyPoint[];
  height?: number;
}

export function WeeklyWpmChart({ data, height = 220 }: WeeklyWpmChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 640;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 20;
  const padBottom = 34;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const hasData = data.some((d) => d.avgWpm > 0 || d.sessionsCount > 0);
  const maxVal = hasData
    ? Math.max(
        60,
        Math.ceil((Math.max(...data.map((d) => Math.max(d.avgWpm, d.bestWpm))) * 1.15) / 10) * 10
      )
    : 80;

  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;
  const points = data.map((d, i) => {
    const x = padLeft + i * stepX;
    const y = padTop + innerH - (d.avgWpm / maxVal) * innerH;
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const gridLevels = [0, 0.25, 0.5, 0.75, 1];
  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Daily typing speed chart"
      >
        <defs>
          <linearGradient id="weeklyLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#8b5cf6" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
          <linearGradient id="weeklyAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.28" />
            <stop offset="65%" stopColor="#38bdf8" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridLevels.map((lvl) => {
          const val = Math.round(maxVal * lvl);
          const y = padTop + innerH - lvl * innerH;
          return (
            <g key={lvl}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="rgba(148,163,184,0.16)"
                strokeDasharray={lvl === 0 ? undefined : '4 5'}
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 text-[11px] font-mono"
              >
                {val}
              </text>
            </g>
          );
        })}

        {hasData && (
          <>
            <path d={areaPath} fill="url(#weeklyAreaGrad)" />
            <path
              d={linePath}
              fill="none"
              stroke="url(#weeklyLineGrad)"
              strokeWidth="2.6"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </>
        )}

        {points.map((p, i) => (
          <g
            key={p.dateKey}
            onMouseEnter={() => setHoveredIdx(i)}
            onMouseLeave={() => setHoveredIdx(null)}
            className="cursor-pointer"
          >
            <rect
              x={p.x - 28}
              y={padTop}
              width={56}
              height={innerH + padBottom}
              fill="transparent"
            />
            {hoveredIdx === i && (
              <line
                x1={p.x}
                y1={padTop}
                x2={p.x}
                y2={padTop + innerH}
                stroke="rgba(56,189,248,0.4)"
                strokeDasharray="3 4"
              />
            )}
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredIdx === i ? 5.5 : p.sessionsCount > 0 ? 4 : 2.5}
              fill={p.sessionsCount > 0 ? '#38bdf8' : 'rgba(148,163,184,0.35)'}
              stroke="#080d1e"
              strokeWidth="2"
            />
            <text
              x={p.x}
              y={height - 10}
              textAnchor="middle"
              className={`text-[11px] font-medium ${
                hoveredIdx === i ? 'fill-slate-100' : 'fill-slate-500'
              }`}
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>

      {hovered && (
        <div
          className="pointer-events-none absolute top-2 right-3 rounded-lg px-3 py-2 text-xs glass-panel shadow-xl"
          style={{ borderColor: 'rgba(56,189,248,0.32)' }}
        >
          <div className="font-semibold text-slate-100 mb-0.5">
            {hovered.label} · {hovered.dateKey}
          </div>
          {hovered.sessionsCount > 0 ? (
            <div className="text-slate-300 font-mono tabular-nums space-y-0.5">
              <div>
                Avg: <span className="text-sky-300 font-semibold">{hovered.avgWpm} WPM</span>
              </div>
              <div>
                Peak: {hovered.bestWpm} WPM · Acc: {hovered.avgAccuracy}%
              </div>
              <div className="text-slate-400">
                {hovered.sessionsCount} session{hovered.sessionsCount === 1 ? '' : 's'}
              </div>
            </div>
          ) : (
            <div className="text-slate-400">No runs recorded</div>
          )}
        </div>
      )}
    </div>
  );
}

export function AccuracyTrendChart({ data, height = 205 }: WeeklyWpmChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const width = 560;
  const padLeft = 40;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 32;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const activePoints = data.map((d, i) => ({ ...d, index: i }));
  const hasData = data.some((d) => d.sessionsCount > 0);
  const minVal = hasData ? Math.max(60, Math.min(...data.filter((d) => d.sessionsCount > 0).map((d) => d.avgAccuracy)) - 6) : 70;
  const maxVal = 100;
  const range = Math.max(10, maxVal - minVal);
  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;

  const plotted = activePoints
    .filter((d) => d.sessionsCount > 0)
    .map((d) => ({
      x: padLeft + d.index * stepX,
      y: padTop + innerH - ((Math.max(minVal, d.avgAccuracy) - minVal) / range) * innerH,
      ...d,
    }));

  const linePath = plotted
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const hovered = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="relative w-full select-none">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" role="img" aria-label="Weekly accuracy trend">
        <defs>
          <linearGradient id="accLineGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((lvl) => {
          const val = Math.round(minVal + lvl * range);
          const y = padTop + innerH - lvl * innerH;
          return (
            <g key={lvl}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="rgba(148,163,184,0.16)"
                strokeDasharray={lvl === 0 ? undefined : '4 5'}
              />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                {val}%
              </text>
            </g>
          );
        })}

        {plotted.length >= 2 && (
          <path
            d={linePath}
            fill="none"
            stroke="url(#accLineGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {data.map((d, i) => {
          const x = padLeft + i * stepX;
          const y =
            d.sessionsCount > 0
              ? padTop + innerH - ((Math.max(minVal, d.avgAccuracy) - minVal) / range) * innerH
              : padTop + innerH;
          return (
            <g
              key={d.dateKey}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <rect x={x - 24} y={padTop} width={48} height={innerH + padBottom} fill="transparent" />
              <circle
                cx={x}
                cy={y}
                r={d.sessionsCount > 0 ? (hoveredIdx === i ? 5.5 : 4) : 2.5}
                fill={d.sessionsCount > 0 ? '#34d399' : 'rgba(148,163,184,0.3)'}
                stroke="#080d1e"
                strokeWidth="2"
              />
              <text x={x} y={height - 10} textAnchor="middle" className="fill-slate-500 text-[11px]">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>

      {hovered && (
        <div className="pointer-events-none absolute top-2 right-2 rounded-lg px-2.5 py-1.5 text-xs glass-panel font-mono tabular-nums">
          {hovered.sessionsCount > 0
            ? `${hovered.label}: ${hovered.avgAccuracy}% avg`
            : `${hovered.label}: No runs`}
        </div>
      )}
    </div>
  );
}

interface MiniWpmSparklineProps {
  samples: WpmSample[];
  height?: number;
}

export function MiniWpmSparkline({ samples, height = 110 }: MiniWpmSparklineProps) {
  const width = 520;
  const padX = 28;
  const padY = 16;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  if (samples.length < 2) {
    return (
      <div className="flex items-center justify-center h-[110px] rounded-xl border border-slate-800/70 text-xs text-slate-400">
        Pace curve requires at least 2 seconds of typing.
      </div>
    );
  }

  const maxWpm = Math.max(20, Math.ceil((Math.max(...samples.map((s) => s.wpm)) * 1.15) / 10) * 10);
  const maxSec = Math.max(1, samples[samples.length - 1].second);

  const pts = samples.map((s) => ({
    x: padX + (s.second / maxSec) * innerW,
    y: padY + innerH - (s.wpm / maxWpm) * innerH,
    ...s,
  }));

  const line = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`;

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" aria-label="WPM pace curve">
      <defs>
        <linearGradient id="sparkLine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
        <linearGradient id="sparkFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
        </linearGradient>
      </defs>
      <line
        x1={padX}
        y1={padY + innerH}
        x2={width - padX}
        y2={padY + innerH}
        stroke="rgba(148,163,184,0.18)"
      />
      <line
        x1={padX}
        y1={padY}
        x2={width - padX}
        y2={padY}
        stroke="rgba(148,163,184,0.1)"
        strokeDasharray="4 4"
      />
      <text x={padX - 6} y={padY + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
        {maxWpm}
      </text>
      <text x={padX - 6} y={padY + innerH + 3} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
        0
      </text>
      <path d={area} fill="url(#sparkFill)" />
      <path
        d={line}
        fill="none"
        stroke="url(#sparkLine)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx={pts[pts.length - 1].x} cy={pts[pts.length - 1].y} r="4" fill="#38bdf8" />
    </svg>
  );
}

interface BarChartPoint {
  label: string;
  value: number;
  sublabel?: string;
}

interface MetricBarChartProps {
  data: BarChartPoint[];
  height?: number;
  suffix?: string;
  gradient?: string;
}

export function MetricBarChart({
  data,
  height = 200,
  suffix = '',
  gradient = 'linear-gradient(180deg, #38bdf8 0%, #7c3aed 100%)',
}: MetricBarChartProps) {
  const maxVal = Math.max(10, ...data.map((d) => d.value));

  return (
    <div className="flex items-end justify-between gap-3 w-full pt-4" style={{ height }}>
      {data.map((item) => {
        const pct = item.value > 0 ? Math.max(8, (item.value / maxVal) * 100) : 0;
        return (
          <div
            key={item.label}
            className="flex-1 flex flex-col items-center justify-end h-full gap-2 min-w-0"
          >
            <span className="text-[11px] font-mono tabular-nums text-slate-300">
              {item.value}
              {suffix}
            </span>
            <div className="w-full max-w-[52px] flex-1 flex items-end rounded-lg bg-slate-900/60 overflow-hidden border border-slate-800/70">
              <div
                className="w-full rounded-t-md transition-all duration-300"
                style={{
                  height: `${pct}%`,
                  background: item.value > 0 ? gradient : 'transparent',
                }}
              />
            </div>
            <div className="text-center leading-tight">
              <div className="text-xs font-medium text-slate-300 truncate">{item.label}</div>
              {item.sublabel && (
                <div className="text-[10px] text-slate-500 font-mono tabular-nums truncate">
                  {item.sublabel}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
