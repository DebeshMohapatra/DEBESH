import React from 'react';
import { ShieldAlert, Zap, UserCheck, Flame } from 'lucide-react';
import { formatRupeesFromLakhs } from '../game/formatters';
import { MatchState, PlayerProfile } from '../game/types';
import { getAvailableBatters, getAvailableBowlers, getActiveInnings } from '../game/engine';

interface SelectionModalProps {
  matchState: MatchState;
  mode: 'next-batter' | 'next-bowler';
  onSelect: (playerId: string) => void;
  onAutoPick: () => void;
}

function MeterBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-[10px] font-mono uppercase text-slate-400 w-10 shrink-0">{label}</span>
      <div className="flex-1 h-1.5 bg-slate-800 overflow-hidden">
        <div className="h-full" style={{ width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }} />
      </div>
      <span className="text-[10px] font-mono tabular-nums text-slate-200 w-7 text-right shrink-0">
        {Math.round(value)}
      </span>
    </div>
  );
}

export const SelectionModal: React.FC<SelectionModalProps> = ({
  matchState,
  mode,
  onSelect,
  onAutoPick,
}) => {
  const inn = getActiveInnings(matchState);
  const candidates: PlayerProfile[] =
    mode === 'next-batter'
      ? getAvailableBatters(matchState)
      : getAvailableBowlers(matchState);

  const handleAuto = () => {
    if (candidates.length === 0) {
      onAutoPick();
      return;
    }
    const sorted = [...candidates].sort((a, b) => {
      const ra = mode === 'next-batter' ? a.battingRating + a.clutchRating * 0.2 : a.bowlingRating + (matchState.playerRuntime[a.id]?.stamina ?? 100) * 0.25;
      const rb = mode === 'next-batter' ? b.battingRating + b.clutchRating * 0.2 : b.bowlingRating + (matchState.playerRuntime[b.id]?.stamina ?? 100) * 0.25;
      return rb - ra;
    });
    onSelect(sorted[0].id);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-[#0b121e] border border-[#e2a83b]/60 w-full max-w-3xl max-h-[86vh] flex flex-col">
        <div className="px-5 py-3.5 bg-[#080e18] border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-5 h-5 text-[#e2a83b]" />
            <div>
              <h2 className="font-display font-extrabold uppercase tracking-wider text-xl text-white leading-none">
                {mode === 'next-batter' ? 'Send Next Batter' : 'Select Next Bowler'}
              </h2>
              <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
                Score {inn.runs}/{inn.wickets} · Review Stamina, Clutch, Risk &amp; Weaknesses
              </p>
            </div>
          </div>
          <button
            onClick={handleAuto}
            className="px-3.5 py-2 bg-[#e2a83b] text-[#090f18] font-display font-extrabold uppercase tracking-wider text-xs hover:bg-[#f0b94b] cursor-pointer whitespace-nowrap shrink-0"
          >
            Auto-Pick Best
          </button>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {candidates.map((pl) => {
            const rt = matchState.playerRuntime[pl.id] ?? {
              stamina: 95,
              riskLevel: 25,
              confidence: 65,
              ballsPlayedOrBowled: 0,
            };
            const mainRating = mode === 'next-batter' ? pl.battingRating : pl.bowlingRating;
            const weaknesses = mode === 'next-batter' ? pl.battingWeaknesses : pl.bowlingWeaknesses;
            const bLine = inn.bowlingCard[pl.id];
            return (
              <button
                key={pl.id}
                onClick={() => onSelect(pl.id)}
                className="text-left p-3.5 bg-[#0e1726] border border-slate-700 hover:border-[#e2a83b] transition-colors cursor-pointer space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-display font-bold uppercase tracking-wide text-base text-white truncate">
                      {pl.name}
                    </div>
                    <div className="text-[10px] font-mono text-slate-400 uppercase tracking-wider">
                      {pl.role} · {pl.battingHand} · {pl.bowlingStyle.replace(/-/g, ' ')}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display font-extrabold text-xl text-[#e2a83b] leading-none tabular-nums">
                      {mainRating}
                    </div>
                    <div className="text-[9px] font-mono uppercase text-slate-400">
                      {mode === 'next-batter' ? 'BAT' : 'BOWL'}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <MeterBar
                    label="STAM"
                    value={rt.stamina}
                    color={rt.stamina > 65 ? '#22c55e' : rt.stamina > 35 ? '#eab308' : '#ef4444'}
                  />
                  <MeterBar
                    label="CLUTCH"
                    value={pl.clutchRating}
                    color={pl.clutchRating >= 85 ? '#f59e0b' : '#38bdf8'}
                  />
                  <MeterBar
                    label="RISK"
                    value={rt.riskLevel}
                    color={rt.riskLevel > 65 ? '#ef4444' : rt.riskLevel > 40 ? '#f97316' : '#94a3b8'}
                  />
                </div>

                <div className="flex items-start gap-1.5 text-[10px] text-rose-300/90 font-mono">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <span>Weak: {weaknesses.join(' · ')}</span>
                </div>

                <div className="flex items-center justify-between pt-1.5 border-t border-slate-800 text-[10px] font-mono text-slate-400 tabular-nums">
                  <span className="flex items-center gap-1">
                    {pl.clutchRating >= 86 && <Flame className="w-3 h-3 text-[#e2a83b]" />}
                    {pl.marketPriceLakhs ? formatRupeesFromLakhs(pl.marketPriceLakhs) : 'Retained'}
                  </span>
                  {mode === 'next-bowler' && bLine ? (
                    <span className="text-slate-200 flex items-center gap-1">
                      <Zap className="w-3 h-3 text-[#38bdf8]" />
                      {Math.floor(bLine.balls / 6)}.{bLine.balls % 6} ov · {bLine.wickets}/{bLine.runs}
                    </span>
                  ) : (
                    <span>PWR {pl.powerRating}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
