import React, { useState } from 'react';
import { getStadiumById, getTeamById, FORMAT_META } from '../game/data';
import { MatchState } from '../game/types';

interface PreMatchSequenceProps {
  state: MatchState;
  onCompleteToss: (winnerId: string, decision: 'bat' | 'bowl') => void;
}

export const PreMatchSequence: React.FC<PreMatchSequenceProps> = ({
  state,
  onCompleteToss,
}) => {
  const [step, setStep] = useState<'toss' | 'playing-xi'>('toss');
  const [tossResult, setTossResult] = useState<{ winnerId: string; userWon: boolean } | null>(null);
  const [decision, setDecision] = useState<'bat' | 'bowl'>('bat');

  const home = getTeamById(state.config.homeTeamId);
  const away = getTeamById(state.config.awayTeamId);
  const stadium = getStadiumById(state.config.stadiumId);
  const fmt = FORMAT_META[state.config.format];

  const handleFlip = (call: 'heads' | 'tails') => {
    const coin = Math.random() < 0.5 ? 'heads' : 'tails';
    const userWon = call === coin;
    const winnerId = userWon ? home.id : away.id;
    setTossResult({ winnerId, userWon });
    if (!userWon) {
      setDecision(state.config.weather === 'overcast' ? 'bowl' : 'bat');
    }
  };

  const handleProceed = () => {
    const winner = tossResult?.winnerId ?? home.id;
    onCompleteToss(winner, decision);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center p-4">
      <div className="pointer-events-auto w-full max-w-2xl bg-[#0a1019]/95 border border-white/15 rounded-xl p-6 shadow-2xl animate-broadcast-in">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-[#e2a83b]">
              {state.config.tournamentName || `${fmt.tournamentName} · ${fmt.shortLabel}`}
            </p>
            <h2 className="font-broadcast text-3xl font-bold text-slate-50 mt-0.5">
              {home.name} vs {away.name}
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {stadium.name}, {stadium.city} · {state.crowd.attendance.toLocaleString()} spectators ({state.crowd.label})
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCompleteToss(home.id, 'bat')}
            className="text-xs font-medium text-slate-300 hover:text-white px-3 py-1.5 rounded border border-white/15 bg-white/5 cursor-pointer whitespace-nowrap shrink-0"
          >
            Skip Intro
          </button>
        </div>

        {step === 'toss' ? (
          <div className="mt-5 flex flex-col gap-5">
            <div className="grid grid-cols-3 gap-4 items-center text-center py-2">
              <div>
                <div
                  className="w-12 h-12 rounded-full mx-auto flex items-center justify-center font-broadcast font-bold text-lg text-white border border-white/20"
                  style={{ backgroundColor: home.primaryColor }}
                >
                  {home.shortName}
                </div>
                <p className="text-sm font-semibold text-slate-100 mt-2">{home.name}</p>
                <p className="text-xs text-slate-400">
                  Capt: {home.players.find((p) => p.isCaptain)?.shortName ?? home.players[0].shortName}
                </p>
              </div>
              <div>
                <p className="font-broadcast text-2xl font-bold text-[#e2a83b]">THE TOSS</p>
                <p className="text-xs text-slate-400 mt-1">
                  {state.config.weather.replace('-', ' ')} · {state.config.timeOfDay}
                </p>
              </div>
              <div>
                <div
                  className="w-12 h-12 rounded-full mx-auto flex items-center justify-center font-broadcast font-bold text-lg text-white border border-white/20"
                  style={{ backgroundColor: away.primaryColor }}
                >
                  {away.shortName}
                </div>
                <p className="text-sm font-semibold text-slate-100 mt-2">{away.name}</p>
                <p className="text-xs text-slate-400">
                  Capt: {away.players.find((p) => p.isCaptain)?.shortName ?? away.players[0].shortName}
                </p>
              </div>
            </div>

            {!tossResult ? (
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleFlip('heads')}
                  className="bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] font-semibold text-sm px-6 py-2.5 rounded-lg cursor-pointer transition-colors"
                >
                  Call Heads
                </button>
                <button
                  type="button"
                  onClick={() => handleFlip('tails')}
                  className="bg-[#162235] hover:bg-[#1f304a] text-slate-100 border border-white/15 font-semibold text-sm px-6 py-2.5 rounded-lg cursor-pointer transition-colors"
                >
                  Call Tails
                </button>
              </div>
            ) : (
              <div className="bg-[#111b2a] border border-white/10 rounded-lg p-4 text-center">
                <p className="text-sm font-semibold text-slate-100">
                  {tossResult.userWon
                    ? `${home.name} won the toss! Choose your innings:`
                    : `${away.name} won the toss and elected to ${decision} first.`}
                </p>
                {tossResult.userWon ? (
                  <div className="flex items-center justify-center gap-3 mt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setDecision('bat');
                        setStep('playing-xi');
                      }}
                      className="bg-[#e2a83b] text-[#090d14] font-semibold text-xs px-5 py-2 rounded-lg cursor-pointer"
                    >
                      Bat First
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDecision('bowl');
                        setStep('playing-xi');
                      }}
                      className="bg-[#1c2b42] text-slate-100 border border-white/15 font-semibold text-xs px-5 py-2 rounded-lg cursor-pointer"
                    >
                      Bowl First
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStep('playing-xi')}
                    className="mt-3 bg-[#e2a83b] text-[#090d14] font-semibold text-xs px-5 py-2 rounded-lg cursor-pointer"
                  >
                    View Playing XIs
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="font-semibold text-[#e2a83b] mb-2">{home.name} XI</p>
                <div className="space-y-1 text-slate-300 max-h-64 overflow-y-auto cm-scroll pr-1">
                  {home.players.map((p, idx) => (
                    <div key={p.id} className="flex justify-between gap-2">
                      <span className="truncate">
                        {idx + 1}. {p.shortName}{p.isCaptain ? ' (C)' : ''}
                      </span>
                      <span className="text-slate-500 shrink-0">{p.role}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-semibold text-sky-300 mb-2">{away.name} XI</p>
                <div className="space-y-1 text-slate-300 max-h-64 overflow-y-auto cm-scroll pr-1">
                  {away.players.map((p, idx) => (
                    <div key={p.id} className="flex justify-between gap-2">
                      <span className="truncate">
                        {idx + 1}. {p.shortName}{p.isCaptain ? ' (C)' : ''}
                      </span>
                      <span className="text-slate-500 shrink-0">{p.role}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <p className="text-xs text-slate-400">
                {getTeamById(tossResult?.winnerId ?? home.id).shortName} elected to {decision} first
              </p>
              <button
                type="button"
                onClick={handleProceed}
                className="bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] font-broadcast text-lg font-bold tracking-wider px-6 py-2 rounded-lg cursor-pointer"
              >
                Walk Out to Middle
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
