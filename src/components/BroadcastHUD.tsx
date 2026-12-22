import React from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  FastForward,
  Flame,
  IndianRupee,
  Newspaper,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { FORMAT_META, getPlayerById, getStadiumById, getTeamById } from '../game/data';
import {
  computeRequiredRate,
  computeRunRate,
  formatOvers,
  getActiveInnings,
} from '../game/engine';
import {
  formatIndianNumber,
  formatMeters,
  formatRupeesFromLakhs,
  formatSpeedKph,
} from '../game/formatters';
import {
  AggressionLevel,
  BallEvent,
  BattingIntent,
  CameraAngle,
  DeliveryLine,
  DeliveryType,
  FieldPreset,
  GraphicsQuality,
  MatchState,
  TacticalOrders,
} from '../game/types';
import { DrawerTab } from './ManagementDrawer';

interface BroadcastHUDProps {
  state: MatchState;
  isAnimatingBall: boolean;
  isReplayPlaying: boolean;
  autoPlay: boolean;
  hudCollapsed: boolean;
  cameraMode: CameraAngle;
  activeCamera: Exclude<CameraAngle, 'auto'>;
  graphicsQuality: GraphicsQuality;
  muted: boolean;
  eventBanner: { key: string; title: string; subtitle: string; tone: 'gold' | 'red' | 'blue' } | null;
  onBowlNext: () => void;
  onToggleAutoPlay: () => void;
  onSkipOver: () => void;
  onReplayLast: () => void;
  onChangeCamera: (c: CameraAngle) => void;
  onCycleQuality: () => void;
  onToggleMute: () => void;
  onUpdateTactics: (orders: Partial<TacticalOrders>) => void;
  onOpenDrawer: (tab?: DrawerTab) => void;
  onPause: () => void;
  onToggleCollapse: () => void;
  onStartSecondInnings: () => void;
}

const CAMERA_OPTIONS: { value: CameraAngle; label: string }[] = [
  { value: 'auto', label: 'Auto TV' },
  { value: 'broadcast', label: 'Broadcast' },
  { value: 'bowler', label: 'Bowler' },
  { value: 'batter', label: 'Batter' },
  { value: 'slip', label: 'Slip' },
  { value: 'boundary', label: 'Boundary' },
  { value: 'wicket', label: 'Wicket' },
  { value: 'drone', label: 'Drone' },
  { value: 'closeup', label: 'Close-Up' },
  { value: 'crowd', label: 'Crowd' },
  { value: 'dugout', label: 'Dugout' },
];

export const BroadcastHUD: React.FC<BroadcastHUDProps> = ({
  state,
  isAnimatingBall,
  isReplayPlaying,
  autoPlay,
  hudCollapsed,
  cameraMode,
  activeCamera,
  graphicsQuality,
  muted,
  eventBanner,
  onBowlNext,
  onToggleAutoPlay,
  onSkipOver,
  onReplayLast,
  onChangeCamera,
  onCycleQuality,
  onToggleMute,
  onUpdateTactics,
  onOpenDrawer,
  onPause,
  onToggleCollapse,
  onStartSecondInnings,
}) => {
  const inn = getActiveInnings(state);
  const batTeam = getTeamById(inn.battingTeamId);
  const bowlTeam = getTeamById(inn.bowlingTeamId);
  const stadium = getStadiumById(state.config.stadiumId);
  const fmt = FORMAT_META[state.config.format];
  const isUserBatting = state.config.homeTeamId === inn.battingTeamId;

  const striker = inn.battingCard[inn.strikerId];
  const nonStriker = inn.battingCard[inn.nonStrikerId];
  const bowler = inn.bowlingCard[inn.currentBowlerId];
  const strikerProf = getPlayerById(inn.battingTeamId, inn.strikerId);
  const bowlerProf = getPlayerById(inn.bowlingTeamId, inn.currentBowlerId);
  const strikerRt = state.playerRuntime[inn.strikerId] ?? { stamina: 95, riskLevel: 25, confidence: 65, ballsPlayedOrBowled: 0 };
  const bowlerRt = state.playerRuntime[inn.currentBowlerId] ?? { stamina: 95, riskLevel: 25, confidence: 65, ballsPlayedOrBowled: 0 };

  const crr = computeRunRate(inn.runs, inn.ballsBowled);
  const ballsLeft = Math.max(0, inn.maxBalls - inn.ballsBowled);
  const isChasing = state.currentInningsIndex === 1 && state.phase !== 'innings-break' && state.target !== undefined;
  const rrr = isChasing ? computeRequiredRate(state.target!, inn.runs, ballsLeft) : null;
  const needRuns = isChasing ? Math.max(0, state.target! - inn.runs) : null;
  const isBpcl = state.config.tournamentName.includes('BPCL') || state.config.tournamentName.includes('Bharat Premier');
  const formatBadge = isBpcl ? 'BPCL' : fmt.shortLabel;
  const lastEvent: BallEvent | undefined = state.lastEvent;
  const latestMedia = state.mediaFeed[0];

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Row: Quiet Broadcast Corner Meta + Utility Icons */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-0.5 bg-[#090f18]/86 border border-white/12 rounded-md px-3 py-1.5 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-100 whitespace-nowrap">
            <span>{stadium.name}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-[#e2a83b]">{formatBadge}</span>
            <span aria-hidden="true" className="text-slate-500">·</span>
            <span className="text-slate-300 capitalize">{state.config.timeOfDay}</span>
            {isReplayPlaying && (
              <>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="text-sky-400">REPLAY 0.5x</span>
              </>
            )}
          </div>
          <div className="text-[11px] text-slate-400 whitespace-nowrap tabular-nums flex items-center gap-1.5">
            <span>{formatIndianNumber(state.crowd.attendance)} crowd · {state.config.weather.replace('-', ' ')} · Cam: {activeCamera}</span>
            <span aria-hidden="true" className="text-slate-600">|</span>
            <span className="text-emerald-400 inline-flex items-center gap-0.5 font-mono">
              <IndianRupee className="w-3 h-3" />
              {formatRupeesFromLakhs(state.sponsorEarningsLakhs).replace('₹', '')}
            </span>
          </div>
        </div>

        {/* Compact Top-Right Utility Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Open management and scorecard"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenDrawer('tactics');
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md bg-[#090f18]/90 hover:bg-[#162235] border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#e2a83b]" />
            <span className="hidden sm:inline">Manager</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute stadium audio' : 'Mute stadium audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-[#090f18]/90 hover:bg-[#162235] border border-white/15 text-slate-100 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-slate-400" /> : <Volume2 className="w-4 h-4 text-[#e2a83b]" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause match"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md bg-[#090f18]/90 hover:bg-[#162235] border border-white/15 text-slate-100 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Transient Event Celebration Lower-Third (4 / 6 / WICKET / MILESTONE) */}
      {eventBanner && (
        <div
          key={eventBanner.key}
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 bottom-40 sm:bottom-36 z-30 animate-event-banner rounded-lg border px-7 py-2.5 text-center shadow-2xl ${
            eventBanner.tone === 'red'
              ? 'bg-[#2a0c10]/95 border-red-400/50 text-red-50'
              : eventBanner.tone === 'gold'
                ? 'bg-[#241b09]/95 border-[#e2a83b]/60 text-amber-50'
                : 'bg-[#091c2e]/95 border-sky-400/50 text-sky-50'
          }`}
        >
          <p className="font-broadcast text-3xl sm:text-4xl font-extrabold tracking-wider leading-none">
            {eventBanner.title}
          </p>
          <p className="text-xs text-slate-200/90 mt-1 whitespace-nowrap">
            {eventBanner.subtitle}
          </p>
        </div>
      )}

      {/* Innings Break Banner */}
      {state.phase === 'innings-break' && (
        <div className="pointer-events-auto self-center bg-[#0a1019]/95 border border-[#e2a83b]/50 rounded-xl px-6 py-4 text-center shadow-2xl animate-broadcast-in">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#e2a83b]">INNINGS BREAK</p>
          <p className="font-broadcast text-3xl font-bold text-slate-50 mt-1">
            {batTeam.name} {inn.runs}/{inn.wickets} ({formatOvers(inn.ballsBowled)})
          </p>
          <p className="text-sm text-slate-300 mt-1">
            {bowlTeam.name} need <span className="font-semibold text-[#e2a83b]">{state.target}</span> runs to win in {state.config.oversPerInnings} overs
          </p>
          <button
            type="button"
            onClick={onStartSecondInnings}
            className="mt-3 bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] font-broadcast text-lg font-bold tracking-wider px-6 py-2 rounded-lg cursor-pointer"
          >
            Start 2nd Innings
          </button>
        </div>
      )}

      {/* Bottom Broadcast Scorebug & Collapsible Action Dock */}
      <div className="flex flex-col items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={hudCollapsed ? 'Show broadcast controls' : 'Hide broadcast controls'}
          className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-0.5 rounded-t bg-[#090f18]/88 border border-b-0 border-white/12 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer"
        >
          {hudCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span>{hudCollapsed ? 'Show Scorebug' : 'Hide Controls'}</span>
        </button>

        {!hudCollapsed && (
          <div className="pointer-events-auto w-full max-w-6xl bg-[#090f18]/94 border border-white/14 rounded-lg shadow-2xl overflow-hidden">
            {/* Live TV Scorebug Row */}
            <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 gap-y-2 px-3.5 py-2 border-b border-white/10">
              {/* Team & Score */}
              <div className="flex items-center gap-3 shrink-0">
                <div
                  className="px-2.5 py-1 rounded font-broadcast text-lg font-bold text-white tracking-wider leading-none"
                  style={{ backgroundColor: batTeam.primaryColor }}
                >
                  {batTeam.shortName}
                </div>
                <div className="flex items-baseline gap-2 tabular-nums">
                  <span className="font-broadcast text-3xl font-extrabold text-slate-50 leading-none">
                    {inn.runs}/{inn.wickets}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#e2a83b]">
                    {formatOvers(inn.ballsBowled)}/{state.config.oversPerInnings}
                  </span>
                </div>
                <div className="hidden sm:flex flex-col text-[11px] leading-tight text-slate-300 tabular-nums border-l border-white/12 pl-3">
                  <span>CRR {crr}</span>
                  {rrr !== null && needRuns !== null ? (
                    <span className="text-[#e2a83b]">
                      Need {needRuns} ({ballsLeft}b) · RRR {rrr}
                    </span>
                  ) : (
                    <span className="text-slate-400">v {bowlTeam.shortName}</span>
                  )}
                </div>
              </div>

              {/* Batters & Partnership */}
              <div className="flex items-center gap-4 text-xs tabular-nums">
                {striker && (
                  <div className="whitespace-nowrap">
                    <span className="font-semibold text-slate-50">{striker.shortName}*</span>{' '}
                    <span className="font-mono font-bold text-[#e2a83b]">{striker.runs}</span>
                    <span className="text-slate-400"> ({striker.balls})</span>
                  </div>
                )}
                {nonStriker && (
                  <div className="hidden md:block whitespace-nowrap text-slate-300">
                    <span>{nonStriker.shortName}</span>{' '}
                    <span className="font-mono font-semibold">{nonStriker.runs}</span>
                    <span className="text-slate-500"> ({nonStriker.balls})</span>
                  </div>
                )}
              </div>

              {/* Bowler & Current Over */}
              <div className="flex items-center gap-3 text-xs tabular-nums">
                {bowler && (
                  <div className="whitespace-nowrap text-right">
                    <span className="text-slate-200 font-semibold">{bowler.shortName}</span>{' '}
                    <span className="font-mono text-sky-300">
                      {bowler.wickets}-{bowler.runs}
                    </span>
                    <span className="text-slate-500"> ({formatOvers(bowler.balls)})</span>
                  </div>
                )}
                <div className="hidden sm:flex items-center gap-1">
                  {inn.recentBallCodes.slice(-6).map((code, i) => (
                    <span
                      key={i}
                      className={`w-5 h-5 inline-flex items-center justify-center rounded text-[11px] font-mono font-bold ${
                        code === 'W'
                          ? 'bg-red-600 text-white'
                          : code === '6'
                            ? 'bg-[#e2a83b] text-[#090d14]'
                            : code === '4'
                              ? 'bg-sky-500 text-[#090d14]'
                              : 'bg-white/10 text-slate-200'
                      }`}
                    >
                      {code}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Real-Time Matchup Telemetry: Stamina, Clutch, Risk & Weaknesses + Tactical Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 bg-[#0b1320] border-b border-white/10 text-[10px] font-mono">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
                <span className="text-slate-200 whitespace-nowrap">
                  <strong className="text-[#e2a83b]">{strikerProf.shortName}</strong>{' '}
                  STAM {Math.round(strikerRt.stamina)}% · CL {strikerProf.clutchRating} · RISK {Math.round(strikerRt.riskLevel)}%
                </span>
                <span className="inline-flex items-center gap-1 text-rose-300 whitespace-nowrap">
                  <ShieldAlert className="w-3 h-3 text-rose-400 shrink-0" />
                  {strikerProf.battingWeaknesses[0]}
                </span>
                <span aria-hidden="true" className="text-slate-600 hidden md:inline">|</span>
                <span className="text-slate-300 whitespace-nowrap hidden md:inline">
                  <strong className="text-sky-400">{bowlerProf.shortName}</strong>{' '}
                  STAM {Math.round(bowlerRt.stamina)}% · Weak: {bowlerProf.bowlingWeaknesses[0]}
                </span>
              </div>

              {/* Dynamic Batting Manage vs Bowling Manage Bar */}
              <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                {isUserBatting ? (
                  <>
                    <span className="text-[#e2a83b] uppercase font-bold tracking-wider">Bat:</span>
                    <select
                      aria-label="Batting intent"
                      value={state.tactics.battingIntent}
                      onChange={(e) => onUpdateTactics({ battingIntent: e.target.value as BattingIntent })}
                      className="bg-[#121e30] border border-white/15 rounded px-2 py-0.5 text-[11px] text-slate-100 cursor-pointer"
                    >
                      <option value="auto">Auto Shot</option>
                      <option value="defence">Defence</option>
                      <option value="rotate">Rotate Strike</option>
                      <option value="cover-drive">Cover Drive</option>
                      <option value="lofted-straight">Lofted Straight</option>
                      <option value="pull-hook">Pull / Hook</option>
                      <option value="sweep-scoop">Sweep / Scoop</option>
                    </select>
                    <select
                      aria-label="Batting aggression"
                      value={state.tactics.battingAggression}
                      onChange={(e) => onUpdateTactics({ battingAggression: e.target.value as AggressionLevel })}
                      className="bg-[#121e30] border border-white/15 rounded px-2 py-0.5 text-[11px] text-slate-100 cursor-pointer"
                    >
                      <option value="defend">Low Risk</option>
                      <option value="balanced">Balanced</option>
                      <option value="aggressive">Aggressive</option>
                      <option value="assault">Assault</option>
                    </select>
                  </>
                ) : (
                  <>
                    <span className="text-sky-400 uppercase font-bold tracking-wider">Bowl:</span>
                    <select
                      aria-label="Delivery type"
                      value={state.tactics.deliveryChoice}
                      onChange={(e) => onUpdateTactics({ deliveryChoice: e.target.value as 'auto' | DeliveryType })}
                      className="bg-[#121e30] border border-white/15 rounded px-2 py-0.5 text-[11px] text-slate-100 cursor-pointer"
                    >
                      <option value="auto">Auto Delivery</option>
                      <option value="fast">Fast</option>
                      <option value="swing">Swing</option>
                      <option value="seam">Seam</option>
                      <option value="yorker">Yorker</option>
                      <option value="bouncer">Bouncer</option>
                      <option value="slower">Slower</option>
                      <option value="off-spin">Off-Spin</option>
                      <option value="leg-spin">Leg-Spin</option>
                      <option value="wrist-spin">Wrist-Spin</option>
                    </select>
                    <select
                      aria-label="Target line"
                      value={state.tactics.targetLine}
                      onChange={(e) => onUpdateTactics({ targetLine: e.target.value as DeliveryLine })}
                      className="bg-[#121e30] border border-white/15 rounded px-2 py-0.5 text-[11px] text-slate-100 cursor-pointer"
                    >
                      <option value="auto">Auto Line</option>
                      <option value="outside-off">Outside Off</option>
                      <option value="stumps">On Stumps</option>
                      <option value="leg-side">Leg Side</option>
                    </select>
                    <select
                      aria-label="Field preset"
                      value={state.tactics.fieldPreset}
                      onChange={(e) => onUpdateTactics({ fieldPreset: e.target.value as FieldPreset })}
                      className="bg-[#121e30] border border-white/15 rounded px-2 py-0.5 text-[11px] text-slate-100 cursor-pointer"
                    >
                      <option value="attacking">Attack Ring</option>
                      <option value="balanced">Balanced</option>
                      <option value="defensive">Defensive</option>
                      <option value="death">Death Field</option>
                    </select>
                  </>
                )}
              </div>
            </div>

            {/* Bottom Controls + Last Ball Commentary Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0d1522]/95">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  disabled={isAnimatingBall || state.phase !== 'live'}
                  onClick={onBowlNext}
                  className="inline-flex items-center gap-1.5 bg-[#e2a83b] hover:bg-[#eab855] disabled:opacity-45 text-[#090d14] font-semibold text-xs px-3.5 py-2 rounded cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  {isAnimatingBall ? 'Bowling…' : 'Next Ball'}
                </button>

                <button
                  type="button"
                  disabled={state.phase !== 'live' || Boolean(state.pendingSelection)}
                  onClick={onToggleAutoPlay}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded border cursor-pointer disabled:opacity-45 whitespace-nowrap ${
                    autoPlay
                      ? 'bg-emerald-600 border-emerald-400/50 text-white'
                      : 'bg-[#162235] border-white/12 text-slate-200 hover:bg-[#1e2f47]'
                  }`}
                >
                  {autoPlay ? 'Auto: ON' : 'Auto-Play'}
                </button>

                <button
                  type="button"
                  disabled={isAnimatingBall || state.phase !== 'live' || Boolean(state.pendingSelection)}
                  onClick={onSkipOver}
                  className="inline-flex items-center gap-1 bg-[#162235] hover:bg-[#1e2f47] disabled:opacity-45 border border-white/12 text-slate-200 text-xs font-medium px-2.5 py-2 rounded cursor-pointer whitespace-nowrap"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  Over
                </button>

                <button
                  type="button"
                  disabled={!lastEvent || isAnimatingBall}
                  onClick={onReplayLast}
                  className="inline-flex items-center gap-1 bg-[#162235] hover:bg-[#1e2f47] disabled:opacity-45 border border-white/12 text-slate-200 text-xs font-medium px-2.5 py-2 rounded cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Replay
                </button>

                <label className="inline-flex items-center gap-1.5 bg-[#162235] border border-white/12 rounded px-2 py-1.5 text-xs text-slate-200">
                  <Camera className="w-3.5 h-3.5 text-[#e2a83b]" />
                  <select
                    aria-label="Broadcast camera angle"
                    value={cameraMode}
                    onChange={(e) => onChangeCamera(e.target.value as CameraAngle)}
                    className="bg-transparent text-xs font-medium text-slate-100 cursor-pointer focus:outline-none"
                  >
                    {CAMERA_OPTIONS.map((c) => (
                      <option key={c.value} value={c.value} className="bg-[#0d1522] text-slate-100">
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                <button
                  type="button"
                  onClick={onCycleQuality}
                  aria-label="Cycle graphics quality"
                  className="bg-[#162235] hover:bg-[#1e2f47] border border-white/12 text-slate-300 text-[11px] font-mono font-semibold px-2.5 py-2 rounded cursor-pointer whitespace-nowrap"
                >
                  {graphicsQuality}
                </button>
              </div>

              <div className="flex-1 min-w-[200px] max-w-md text-right text-xs text-slate-300 truncate">
                {lastEvent ? (
                  <span className="tabular-nums">
                    {lastEvent.clutchTriggered && (
                      <Flame className="w-3.5 h-3.5 inline text-[#e2a83b] mr-1 -mt-0.5" />
                    )}
                    {lastEvent.over}.{lastEvent.ball} · {formatSpeedKph(lastEvent.ballSpeedKph)}
                    {lastEvent.ballTrajectory.distanceMeters ? ` · ${formatMeters(lastEvent.ballTrajectory.distanceMeters)}` : ''}
                    {' · '}
                    {lastEvent.commentaryEvent}
                  </span>
                ) : latestMedia ? (
                  <button
                    type="button"
                    onClick={() => onOpenDrawer('media')}
                    className="inline-flex items-center gap-1.5 text-slate-300 hover:text-[#e2a83b] cursor-pointer"
                  >
                    <Newspaper className="w-3 h-3 text-[#e2a83b] shrink-0" />
                    <span className="truncate">{latestMedia.headline}</span>
                  </button>
                ) : (
                  'Ready for the opening delivery under the lights.'
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
