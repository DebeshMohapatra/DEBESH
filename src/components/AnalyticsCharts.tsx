import React from 'react';
import { BallEvent } from '../game/types';

export const WagonWheelSVG: React.FC<{ events: BallEvent[] }> = ({ events }) => {
  const size = 210;
  const cx = size / 2;
  const cy = size / 2;
  const r = 88;

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label="Wagon wheel shot chart">
        <circle cx={cx} cy={cy} r={r} fill="#164226" stroke="#e2e8f0" strokeOpacity="0.45" strokeWidth="1.5" />
        <circle cx={cx} cy={cy} r={r * 0.48} fill="none" stroke="#e2e8f0" strokeDasharray="4 4" strokeOpacity="0.35" />
        <rect x={cx - 4} y={cy - 14} width={8} height={28} rx="1" fill="#c7b487" />

        {events.map((ev) => {
          if (ev.runs === 0 && !ev.wicketStatus) return null;
          const rad = (ev.wagonAngleDeg * Math.PI) / 180;
          const dist = Math.min(1.04, ev.wagonDistanceNorm) * r;
          const x2 = cx + Math.sin(rad) * dist;
          const y2 = cy + Math.cos(rad) * dist;
          const color = ev.wicketStatus
            ? '#ef4444'
            : ev.runs === 6
              ? '#e2a83b'
              : ev.runs === 4
                ? '#38bdf8'
                : '#cbd5e1';
          return (
            <line
              key={ev.id}
              x1={cx}
              y1={cy - 8}
              x2={x2}
              y2={y2}
              stroke={color}
              strokeWidth={ev.runs >= 4 ? 2.1 : 1.2}
              strokeOpacity={ev.runs >= 4 ? 0.92 : 0.65}
            />
          );
        })}
      </svg>
      <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1.5">
        <span className="text-[#e2a83b]">Gold: 6</span>
        <span className="text-sky-400">Blue: 4</span>
        <span className="text-red-400">Red: W</span>
        <span className="text-slate-300">Grey: 1-3</span>
      </div>
    </div>
  );
};

export const PitchMapSVG: React.FC<{ events: BallEvent[] }> = ({ events }) => {
  const w = 136;
  const h = 210;

  return (
    <div className="flex flex-col items-center">
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-label="Pitch bounce map">
        <rect x="18" y="10" width="100" height="190" rx="4" fill="#c7b487" fillOpacity="0.88" stroke="#64748b" strokeWidth="1" />
        {/* Creases */}
        <line x1="22" y1="30" x2="114" y2="30" stroke="#f8fafc" strokeWidth="1.5" />
        <line x1="22" y1="180" x2="114" y2="180" stroke="#f8fafc" strokeWidth="1.5" />
        {/* Stumps */}
        <circle cx="63" cy="22" r="2" fill="#7c2d12" />
        <circle cx="68" cy="22" r="2" fill="#7c2d12" />
        <circle cx="73" cy="22" r="2" fill="#7c2d12" />

        {/* Length bands */}
        <line x1="18" y1="62" x2="118" y2="62" stroke="#1e293b" strokeOpacity="0.2" strokeDasharray="3 3" />
        <line x1="18" y1="112" x2="118" y2="112" stroke="#1e293b" strokeOpacity="0.2" strokeDasharray="3 3" />
        <line x1="18" y1="150" x2="118" y2="150" stroke="#1e293b" strokeOpacity="0.2" strokeDasharray="3 3" />

        {events.slice(-36).map((ev) => {
          const x = 68 + ev.pitchLine * 90;
          const y = 32 + ev.pitchLength * 138;
          const color = ev.wicketStatus
            ? '#ef4444'
            : ev.runs === 6
              ? '#e2a83b'
              : ev.runs === 4
                ? '#38bdf8'
                : ev.runs === 0
                  ? '#1e293b'
                  : '#22c55e';
          return <circle key={ev.id} cx={x} cy={y} r={ev.wicketStatus || ev.runs >= 4 ? 4.4 : 3.2} fill={color} fillOpacity="0.88" />;
        })}
      </svg>
      <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1.5">
        <span>Yorker</span>
        <span aria-hidden="true">·</span>
        <span>Good</span>
        <span aria-hidden="true">·</span>
        <span>Short</span>
      </div>
    </div>
  );
};
