import React, { useState } from 'react';
import type { HourlyAirPoint } from '../types/air';
import type { VentilationWindow } from '../utils/impactMath';

interface HourlyChartProps {
  hourly: HourlyAirPoint[];
  bestWindow: VentilationWindow;
}

export const HourlyChart: React.FC<HourlyChartProps> = ({
  hourly,
  bestWindow,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (hourly.length === 0) {
    return (
      <div className="text-xs text-slate-500 py-4">
        Hourly dispersion data unavailable.
      </div>
    );
  }

  const maxPm = Math.max(40, ...hourly.map((h) => h.pm25));
  const bestHoursSet = new Set(bestWindow.hours);
  const activePoint =
    hoveredIdx !== null ? hourly[hoveredIdx] : undefined;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <span className="text-xs font-medium text-slate-700">
          24-hour PM2.5 dispersion
        </span>
        <span className="font-mono text-xs text-slate-600 tabular-nums">
          {activePoint
            ? `${activePoint.hourLabel} · ${activePoint.pm25} µg/m³`
            : `Peak ${Math.round(maxPm)} µg/m³`}
        </span>
      </div>

      <div
        className="h-24 flex items-end gap-[2px] pt-2 pb-1 border-b border-slate-200"
        role="img"
        aria-label={`24-hour PM2.5 chart showing lowest pollution window from ${bestWindow.startLabel} to ${bestWindow.endLabel}`}
      >
        {hourly.map((point, idx) => {
          const heightPct = Math.max(10, Math.round((point.pm25 / maxPm) * 100));
          const isBest = bestHoursSet.has(point.hourLabel);
          const isHovered = hoveredIdx === idx;
          let barColor = 'bg-slate-300';
          if (isBest) {
            barColor = 'bg-teal-600';
          } else if (point.pm25 >= 150) {
            barColor = 'bg-rose-500';
          } else if (point.pm25 >= 55) {
            barColor = 'bg-amber-500';
          } else if (point.pm25 >= 35) {
            barColor = 'bg-amber-400';
          }

          return (
            <button
              key={point.hourLabel}
              type="button"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              aria-label={`${point.hourLabel}: ${point.pm25} micrograms per cubic meter, US AQI ${point.usAqi}`}
              className={`flex-1 h-full flex items-end focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-teal-700 rounded-t-sm`}
            >
              <span
                style={{ height: `${heightPct}%` }}
                className={`w-full rounded-t-[2px] transition-opacity ${barColor} ${
                  isHovered ? 'opacity-100 ring-1 ring-slate-900' : 'opacity-85'
                }`}
              />
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px] font-mono text-slate-500 mt-1.5 tabular-nums">
        <span>00:00</span>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>23:00</span>
      </div>

      <div className="mt-2.5 text-xs text-slate-600 flex items-center justify-between gap-2">
        <span>Best air exchange window</span>
        <span className="font-mono font-medium text-teal-800 tabular-nums">
          {bestWindow.startLabel}–{bestWindow.endLabel}
        </span>
      </div>
    </div>
  );
};
