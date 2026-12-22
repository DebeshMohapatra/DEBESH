import React from 'react';
import { Award, Play, RotateCcw } from 'lucide-react';
import { getPlayerById, getStadiumById, getTeamById } from '../game/data';
import { extractHighlights, formatOvers } from '../game/engine';
import { MatchState, ReplayClip } from '../game/types';

interface MatchEndModalProps {
  state: MatchState;
  onNewMatch: () => void;
  onViewScorecard: () => void;
  onPlayHighlight: (clip: ReplayClip) => void;
  returnLabel?: string;
}

export const MatchEndModal: React.FC<MatchEndModalProps> = ({
  state,
  onNewMatch,
  onViewScorecard,
  onPlayHighlight,
  returnLabel,
}) => {
  const inn1 = state.innings[0];
  const inn2 = state.innings[1];
  const t1 = getTeamById(inn1.battingTeamId);
  const t2 = getTeamById(inn2?.battingTeamId ?? inn1.bowlingTeamId);
  const stadium = getStadiumById(state.config.stadiumId);
  const winnerTeam = state.winnerTeamId ? getTeamById(state.winnerTeamId) : null;

  const potmId = state.playerOfTheMatchId ?? t1.players[0].id;
  const potmTeam = t1.players.some((p) => p.id === potmId) ? t1 : t2;
  const potm = getPlayerById(potmTeam.id, potmId);

  const allEvents = [...inn1.events, ...(inn2?.events ?? [])];
  const highlights = extractHighlights(allEvents).slice(0, 3);

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="pointer-events-auto w-full max-w-xl bg-[#0a1019]/96 border border-[#e2a83b]/45 rounded-xl p-6 shadow-2xl animate-broadcast-in">
        <div className="text-center border-b border-white/10 pb-4">
          <p className="text-xs font-semibold tracking-[0.2em] text-[#e2a83b]">
            MATCH PRESENTATION · {stadium.name}
          </p>
          <h2 className="font-broadcast text-4xl font-extrabold text-slate-50 mt-1">
            {state.resultText ?? 'Match Complete'}
          </h2>
          {winnerTeam && (
            <p className="text-xs text-slate-300 mt-1">
              {state.config.format === 'WORLD_CUP' || state.config.tournamentName.toLowerCase().includes('final')
                ? 'Champions'
                : 'Winner'}
              : {winnerTeam.name}
            </p>
          )}
        </div>

        {/* Summary Scoreboard */}
        <div className="grid grid-cols-2 gap-3 my-4 tabular-nums">
          <div className="bg-[#111b2a] border border-white/10 rounded-lg p-3">
            <div className="text-xs text-slate-400">{t1.name}</div>
            <div className="font-broadcast text-3xl font-bold text-slate-50">
              {inn1.runs}/{inn1.wickets}
            </div>
            <div className="font-mono text-xs text-[#e2a83b]">{formatOvers(inn1.ballsBowled)} overs</div>
          </div>
          {inn2 && (
            <div className="bg-[#111b2a] border border-white/10 rounded-lg p-3">
              <div className="text-xs text-slate-400">{t2.name}</div>
              <div className="font-broadcast text-3xl font-bold text-slate-50">
                {inn2.runs}/{inn2.wickets}
              </div>
              <div className="font-mono text-xs text-[#e2a83b]">{formatOvers(inn2.ballsBowled)} overs</div>
            </div>
          )}
        </div>

        {/* Player of the Match */}
        <div className="flex items-center justify-between gap-3 bg-[#1c160b] border border-[#e2a83b]/35 rounded-lg p-3.5 mb-4">
          <div className="flex items-center gap-3">
            <Award className="w-7 h-7 text-[#e2a83b] shrink-0" />
            <div>
              <div className="text-[11px] font-semibold text-[#e2a83b]">Player of the Match</div>
              <div className="text-base font-bold text-slate-50">
                {potm.name} ({potmTeam.shortName})
              </div>
            </div>
          </div>
          <div className="text-xs text-slate-300">{potm.role}</div>
        </div>

        {/* Top Highlight Replays */}
        {highlights.length > 0 && (
          <div className="mb-5">
            <p className="text-xs font-semibold text-slate-400 mb-2">Watch Key Highlights</p>
            <div className="flex flex-col gap-1.5">
              {highlights.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onPlayHighlight(c)}
                  className="flex items-center justify-between bg-[#111b2a] hover:bg-[#19283d] border border-white/10 rounded px-3 py-2 text-xs text-slate-200 cursor-pointer"
                >
                  <span>{c.title}</span>
                  <span className="inline-flex items-center gap-1 text-[#e2a83b] font-semibold">
                    <Play className="w-3 h-3 fill-current" /> Replay
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onViewScorecard}
            className="px-4 py-2.5 rounded-lg bg-[#162235] hover:bg-[#1f304a] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
          >
            Full Scorecard
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onNewMatch}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] font-broadcast text-lg font-bold tracking-wider cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {returnLabel ?? 'New Match'}
          </button>
        </div>
      </div>
    </div>
  );
};
