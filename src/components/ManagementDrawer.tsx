import React from 'react';
import { Film, Flame, Play, ShieldAlert, X } from 'lucide-react';
import { getTeamById, STADIUM_LIST } from '../game/data';
import { extractHighlights, formatOvers, getActiveInnings } from '../game/engine';
import { formatMeters, formatRupeesFromLakhs, formatSpeedKph } from '../game/formatters';
import {
  AggressionLevel,
  BattingIntent,
  BowlingPlan,
  DeliveryLine,
  DeliveryType,
  FieldPreset,
  GraphicsQuality,
  MatchState,
  ReplayClip,
  SponsorDeal,
  StadiumId,
  TacticalOrders,
  TimeOfDay,
  WeatherCondition,
} from '../game/types';
import { PitchMapSVG, WagonWheelSVG } from './AnalyticsCharts';
import { MediaFeed } from './MediaFeed';
import { SponsorshipPanel } from './SponsorshipPanel';

export type DrawerTab =
  | 'tactics'
  | 'squad'
  | 'scorecard'
  | 'analytics'
  | 'media'
  | 'sponsors'
  | 'commentary'
  | 'highlights'
  | 'settings';

interface ManagementDrawerProps {
  open: boolean;
  activeTab: DrawerTab;
  state: MatchState;
  sponsors: Record<'title' | 'kit' | 'partner', SponsorDeal>;
  graphicsQuality: GraphicsQuality;
  volume: number;
  onChangeTab: (tab: DrawerTab) => void;
  onClose: () => void;
  onUpdateTactics: (orders: Partial<TacticalOrders>) => void;
  onSelectSponsor: (deal: SponsorDeal) => void;
  onPlayReplayClip: (clip: ReplayClip) => void;
  onChangeTime: (t: TimeOfDay) => void;
  onChangeWeather: (w: WeatherCondition) => void;
  onChangeStadium: (s: StadiumId) => void;
  onChangeQuality: (q: GraphicsQuality) => void;
  onChangeVolume: (v: number) => void;
}

const TABS: { id: DrawerTab; label: string }[] = [
  { id: 'tactics', label: 'Tactics' },
  { id: 'squad', label: 'Squad' },
  { id: 'scorecard', label: 'Scorecard' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'media', label: 'Press' },
  { id: 'sponsors', label: 'Sponsors' },
  { id: 'commentary', label: 'Comms' },
  { id: 'highlights', label: 'Replays' },
  { id: 'settings', label: 'Visuals' },
];

export const ManagementDrawer: React.FC<ManagementDrawerProps> = ({
  open,
  activeTab,
  state,
  sponsors,
  graphicsQuality,
  volume,
  onChangeTab,
  onClose,
  onUpdateTactics,
  onSelectSponsor,
  onPlayReplayClip,
  onChangeTime,
  onChangeWeather,
  onChangeStadium,
  onChangeQuality,
  onChangeVolume,
}) => {
  if (!open) return null;

  const inn = getActiveInnings(state);
  const batTeam = getTeamById(inn.battingTeamId);
  const bowlTeam = getTeamById(inn.bowlingTeamId);
  const allEvents = [...state.innings[0].events, ...(state.innings[1]?.events ?? [])];
  const highlights = extractHighlights(allEvents);

  const battingRows = Object.values(inn.battingCard);
  const bowlingRows = Object.values(inn.bowlingCard).filter((b) => b.balls > 0);

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="pointer-events-auto fixed inset-0 bg-black/45"
      />

      <aside
        role="dialog"
        aria-label="Match management drawer"
        className="pointer-events-auto relative z-10 flex flex-col w-full max-w-2xl h-full bg-[#0a1019]/98 border-l border-white/15 shadow-2xl animate-broadcast-in"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/12">
          <div>
            <h2 className="font-broadcast text-2xl font-bold text-slate-50 leading-none">
              Match Command
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              {batTeam.shortName} {inn.runs}/{inn.wickets} ({formatOvers(inn.ballsBowled)}) · {bowlTeam.name} bowling
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close management drawer"
            className="w-8 h-8 inline-flex items-center justify-center rounded border border-white/12 hover:bg-white/10 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Strip */}
        <nav
          aria-label="Management sections"
          className="flex items-center gap-1 px-4 py-2 border-b border-white/10 overflow-x-auto cm-scroll"
        >
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              className={`px-2.5 py-1.5 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === t.id
                  ? 'bg-[#e2a83b] text-[#090d14]'
                  : 'text-slate-300 hover:text-white hover:bg-white/8'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto cm-scroll p-5 space-y-6">
          {activeTab === 'tactics' && (
            <>
              <section>
                <h3 className="text-xs font-semibold text-[#e2a83b] mb-2">Batting Approach</h3>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    ['defend', 'Defend & Consolidate', 'Low risk, protect wickets'],
                    ['balanced', 'Balanced Rotation', 'Rotate strike & punish loose balls'],
                    ['aggressive', 'Aggressive Attack', 'Target boundaries frequently'],
                    ['assault', 'Powerplay Assault', 'Maximum lofted hitting'],
                  ] as [AggressionLevel, string, string][]).map(([id, title, sub]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateTactics({ battingAggression: id })}
                      className={`text-left p-3 rounded-lg border cursor-pointer transition-colors ${
                        state.tactics.battingAggression === id
                          ? 'bg-[#e2a83b]/15 border-[#e2a83b] text-slate-50'
                          : 'bg-[#121c2c] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold">{title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{sub}</div>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="text-xs font-semibold text-[#e2a83b] mb-2">Bowling Strategy</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {([
                    ['line-length', 'Line & Length'],
                    ['attacking', 'Attacking Stumps'],
                    ['short-stuff', 'Short Bouncers'],
                    ['yorker-death', 'Death Yorkers'],
                    ['spin-web', 'Spin Trap'],
                  ] as [BowlingPlan, string][]).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateTactics({ bowlingPlan: id })}
                      className={`px-3 py-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                        state.tactics.bowlingPlan === id
                          ? 'bg-sky-500/20 border-sky-400 text-sky-100'
                          : 'bg-[#121c2c] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="text-xs font-semibold text-[#e2a83b] mb-2">3D Field Placement</h3>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    ['attacking', 'Attacking Ring', 'Slips, gully & close catchers'],
                    ['balanced', 'Balanced Standard', 'Classic ODI/Test ring & cover'],
                    ['defensive', 'Defensive Boundary', 'Spread deep protecting ropes'],
                    ['death', 'Death Overs', 'Deep long-on/off & cow corner'],
                  ] as [FieldPreset, string, string][]).map(([id, label, sub]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onUpdateTactics({ fieldPreset: id })}
                      className={`text-left p-3 rounded-lg border cursor-pointer transition-colors ${
                        state.tactics.fieldPreset === id
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-50'
                          : 'bg-[#121c2c] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-semibold">{label}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{sub}</div>
                    </button>
                  ))}
                </div>
              </section>

              <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-semibold text-[#e2a83b] block mb-1.5">Preferred Shot / Batting Intent</span>
                  <select
                    value={state.tactics.battingIntent}
                    onChange={(e) => onUpdateTactics({ battingIntent: e.target.value as BattingIntent })}
                    className="w-full bg-[#121c2c] text-slate-100 text-xs rounded-lg border border-white/15 px-3 py-2 cursor-pointer"
                  >
                    <option value="auto">Auto (Play on Merit)</option>
                    <option value="defence">Solid Defence</option>
                    <option value="rotate">Rotate Strike</option>
                    <option value="cover-drive">Cover Drive</option>
                    <option value="lofted-straight">Lofted Straight</option>
                    <option value="pull-hook">Pull &amp; Hook</option>
                    <option value="sweep-scoop">Sweep &amp; Scoop</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-semibold text-sky-400 block mb-1.5">Target Delivery &amp; Line</span>
                  <div className="flex gap-1.5">
                    <select
                      value={state.tactics.deliveryChoice}
                      onChange={(e) => onUpdateTactics({ deliveryChoice: e.target.value as 'auto' | DeliveryType })}
                      className="flex-1 bg-[#121c2c] text-slate-100 text-xs rounded-lg border border-white/15 px-2.5 py-2 cursor-pointer"
                    >
                      <option value="auto">Auto Ball</option>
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
                      value={state.tactics.targetLine}
                      onChange={(e) => onUpdateTactics({ targetLine: e.target.value as DeliveryLine })}
                      className="flex-1 bg-[#121c2c] text-slate-100 text-xs rounded-lg border border-white/15 px-2.5 py-2 cursor-pointer"
                    >
                      <option value="auto">Auto Line</option>
                      <option value="outside-off">Outside Off</option>
                      <option value="stumps">Stumps</option>
                      <option value="leg-side">Leg Side</option>
                    </select>
                  </div>
                </label>
              </section>
            </>
          )}

          {activeTab === 'squad' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-[#e2a83b]">
                  {getTeamById(state.config.homeTeamId).name} Roster · Stamina, Clutch, Risk &amp; Weaknesses
                </h3>
              </div>
              <div className="space-y-2">
                {getTeamById(state.config.homeTeamId).players.map((pl) => {
                  const rt = state.playerRuntime[pl.id] ?? {
                    stamina: 96,
                    riskLevel: 24,
                    confidence: 65,
                    ballsPlayedOrBowled: 0,
                  };
                  return (
                    <div
                      key={pl.id}
                      className="p-3 bg-[#111b2a] border border-white/10 rounded-lg space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-white">
                            {pl.name}{' '}
                            <span className="text-[10px] font-mono text-slate-400">
                              #{pl.jerseyNumber} · {pl.role} · {pl.battingHand}
                            </span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            BAT {pl.battingRating} · PWR {pl.powerRating} · BOWL {pl.bowlingRating} · FLD {pl.fieldingRating}
                          </div>
                        </div>
                        <div className="text-right font-mono shrink-0">
                          <div className="text-xs font-bold text-[#e2a83b] tabular-nums">
                            {pl.marketPriceLakhs ? formatRupeesFromLakhs(pl.marketPriceLakhs) : 'Retained'}
                          </div>
                          <div className="text-[10px] text-slate-300 inline-flex items-center gap-1 tabular-nums">
                            {pl.clutchRating >= 85 && <Flame className="w-3 h-3 text-[#e2a83b]" />}
                            CLUTCH {pl.clutchRating}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-[10px] font-mono tabular-nums">
                        <div>
                          <div className="flex justify-between text-slate-400 mb-0.5">
                            <span>Stamina</span>
                            <span>{Math.round(rt.stamina)}%</span>
                          </div>
                          <div className="h-1.5 bg-slate-800">
                            <div
                              className="h-full"
                              style={{
                                width: `${rt.stamina}%`,
                                backgroundColor: rt.stamina > 65 ? '#22c55e' : rt.stamina > 35 ? '#eab308' : '#ef4444',
                              }}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-slate-400 mb-0.5">
                            <span>Clutch</span>
                            <span>{pl.clutchRating}</span>
                          </div>
                          <div className="h-1.5 bg-slate-800">
                            <div
                              className="h-full bg-[#e2a83b]"
                              style={{ width: `${pl.clutchRating}%` }}
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex justify-between text-slate-400 mb-0.5">
                            <span>Risk</span>
                            <span>{Math.round(rt.riskLevel)}%</span>
                          </div>
                          <div className="h-1.5 bg-slate-800">
                            <div
                              className="h-full"
                              style={{
                                width: `${rt.riskLevel}%`,
                                backgroundColor: rt.riskLevel > 65 ? '#ef4444' : '#f97316',
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex items-start gap-1.5 text-[10px] font-mono text-rose-300/90">
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <span>
                          Bat weak: {pl.battingWeaknesses.join(', ')} · Bowl weak: {pl.bowlingWeaknesses[0]}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'media' && <MediaFeed items={state.mediaFeed} />}

          {activeTab === 'sponsors' && (
            <SponsorshipPanel
              sponsors={sponsors}
              onSelectSponsor={onSelectSponsor}
              liveEarningsLakhs={state.sponsorEarningsLakhs}
            />
          )}

          {activeTab === 'scorecard' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-xs font-semibold text-[#e2a83b] mb-2">
                  {batTeam.name} Batting
                </h3>
                <table className="w-full text-xs tabular-nums">
                  <thead className="text-slate-400 border-b border-white/10">
                    <tr>
                      <th className="text-left py-1.5 font-medium">Batter</th>
                      <th className="text-right py-1.5 font-medium">R</th>
                      <th className="text-right py-1.5 font-medium">B</th>
                      <th className="text-right py-1.5 font-medium">4s</th>
                      <th className="text-right py-1.5 font-medium">6s</th>
                      <th className="text-right py-1.5 font-medium">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6">
                    {battingRows.map((b) => {
                      const sr = b.balls > 0 ? ((b.runs / b.balls) * 100).toFixed(1) : '—';
                      return (
                        <tr key={b.playerId} className={b.onStrike ? 'text-[#e2a83b]' : 'text-slate-200'}>
                          <td className="py-1.5 pr-2">
                            <div className="font-medium">{b.shortName}{b.onStrike ? '*' : ''}</div>
                            <div className="text-[10px] text-slate-400">{b.dismissalText}</div>
                          </td>
                          <td className="text-right font-mono font-bold">{b.runs}</td>
                          <td className="text-right font-mono text-slate-400">{b.balls}</td>
                          <td className="text-right font-mono text-slate-400">{b.fours}</td>
                          <td className="text-right font-mono text-slate-400">{b.sixes}</td>
                          <td className="text-right font-mono text-slate-400">{sr}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-sky-400 mb-2">
                  {bowlTeam.name} Bowling
                </h3>
                {bowlingRows.length === 0 ? (
                  <p className="text-xs text-slate-400">No overs bowled yet.</p>
                ) : (
                  <table className="w-full text-xs tabular-nums">
                    <thead className="text-slate-400 border-b border-white/10">
                      <tr>
                        <th className="text-left py-1.5 font-medium">Bowler</th>
                        <th className="text-right py-1.5 font-medium">O</th>
                        <th className="text-right py-1.5 font-medium">M</th>
                        <th className="text-right py-1.5 font-medium">R</th>
                        <th className="text-right py-1.5 font-medium">W</th>
                        <th className="text-right py-1.5 font-medium">Econ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/6">
                      {bowlingRows.map((bw) => {
                        const econ = bw.balls > 0 ? ((bw.runs * 6) / bw.balls).toFixed(2) : '0.00';
                        return (
                          <tr key={bw.playerId} className="text-slate-200">
                            <td className="py-1.5 font-medium">{bw.shortName}</td>
                            <td className="text-right font-mono">{formatOvers(bw.balls)}</td>
                            <td className="text-right font-mono text-slate-400">{bw.maidens}</td>
                            <td className="text-right font-mono">{bw.runs}</td>
                            <td className="text-right font-mono font-bold text-[#e2a83b]">{bw.wickets}</td>
                            <td className="text-right font-mono text-slate-400">{econ}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {inn.fallOfWickets.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold text-red-400 mb-1.5">Fall of Wickets</h3>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-300 tabular-nums">
                    {inn.fallOfWickets.map((f) => (
                      <span key={f.wicketNumber}>
                        {f.wicketNumber}-{f.score} ({f.batterName}, {f.oversText})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div className="bg-[#111b2a] border border-white/10 rounded-lg p-4">
                  <h3 className="text-xs font-semibold text-[#e2a83b] mb-3 text-center">Wagon Wheel</h3>
                  <WagonWheelSVG events={inn.events} />
                </div>
                <div className="bg-[#111b2a] border border-white/10 rounded-lg p-4">
                  <h3 className="text-xs font-semibold text-sky-400 mb-3 text-center">Pitch Map</h3>
                  <PitchMapSVG events={inn.events} />
                </div>
              </div>

              <div className="bg-[#111b2a] border border-white/10 rounded-lg p-4">
                <h3 className="text-xs font-semibold text-slate-200 mb-3">Over Run Progression</h3>
                {inn.overSummaries.length === 0 ? (
                  <p className="text-xs text-slate-400">Complete an over to inspect Manhattan scoring bars.</p>
                ) : (
                  <div className="flex items-end gap-2 h-32 pt-2">
                    {inn.overSummaries.map((o) => {
                      const pxH = Math.max(10, Math.min(86, Math.round(o.runs * 4.5)));
                      return (
                        <div key={o.over} className="flex-1 h-full flex flex-col items-center justify-end gap-1">
                          <span className="text-[10px] font-mono text-slate-300 tabular-nums">{o.runs}</span>
                          <div
                            className={`w-full max-w-[36px] rounded-t ${o.wickets > 0 ? 'bg-red-500' : o.runs >= 10 ? 'bg-[#e2a83b]' : 'bg-sky-500'}`}
                            style={{ height: `${pxH}px` }}
                          />
                          <span className="text-[10px] font-mono text-slate-500 whitespace-nowrap">Ov {o.over}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'commentary' && (
            <div className="space-y-2.5">
              {inn.events.length === 0 ? (
                <p className="text-xs text-slate-400">No deliveries bowled yet. Start the innings to follow ball-by-ball commentary.</p>
              ) : (
                [...inn.events].reverse().map((ev) => (
                  <div
                    key={ev.id}
                    className="flex gap-3 p-3 rounded-lg bg-[#111b2a] border border-white/8"
                  >
                    <div className="shrink-0 w-12 text-center">
                      <div className="font-mono text-xs text-slate-400">
                        {ev.over}.{ev.ball}
                      </div>
                      <div
                        className={`mt-1 font-broadcast text-lg font-bold leading-none py-0.5 rounded ${
                          ev.wicketStatus
                            ? 'bg-red-600/90 text-white'
                            : ev.runs === 6
                              ? 'bg-[#e2a83b] text-[#090d14]'
                              : ev.runs === 4
                                ? 'bg-sky-500 text-[#090d14]'
                                : 'bg-white/10 text-slate-200'
                        }`}
                      >
                        {ev.wicketStatus ? 'W' : ev.runs}
                      </div>
                    </div>
                    <div className="text-xs text-slate-200 leading-relaxed">
                      <div className="text-[11px] text-slate-400 mb-0.5 tabular-nums">
                        {ev.bowlerName} to {ev.strikerName} · {ev.deliveryType} · {formatSpeedKph(ev.ballSpeedKph)}
                        {ev.ballTrajectory.distanceMeters ? ` · ${formatMeters(ev.ballTrajectory.distanceMeters)}` : ''}
                        {ev.weaknessExploited ? ` · Exploited: ${ev.weaknessExploited}` : ''}
                      </div>
                      {ev.commentaryEvent}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'highlights' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                <Film className="w-4 h-4 text-[#e2a83b]" />
                <span>Auto-generated key moments reconstructed in 3D slow motion.</span>
              </div>
              {highlights.length === 0 ? (
                <p className="text-xs text-slate-400 bg-[#111b2a] rounded-lg p-4 border border-white/8">
                  Boundaries, sixes, wickets, and milestones will appear here automatically as the match unfolds.
                </p>
              ) : (
                highlights.map((clip) => (
                  <div
                    key={clip.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#111b2a] border border-white/10"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-100">{clip.title}</div>
                      <div className="text-[11px] text-slate-400 tabular-nums">{clip.subtitle}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onPlayReplayClip(clip);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1.5 bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] text-xs font-semibold px-3 py-1.5 rounded cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      Replay 3D
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-5">
              <label className="block">
                <span className="text-xs font-semibold text-[#e2a83b] block mb-1.5">Stadium Architecture</span>
                <select
                  value={state.config.stadiumId}
                  onChange={(e) => onChangeStadium(e.target.value as StadiumId)}
                  className="w-full bg-[#121c2c] text-slate-100 text-xs font-medium rounded-lg border border-white/15 px-3 py-2.5 cursor-pointer"
                >
                  {STADIUM_LIST.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} — {s.city} ({s.inspiredBy})
                    </option>
                  ))}
                </select>
              </label>

              <div>
                <span className="text-xs font-semibold text-[#e2a83b] block mb-1.5">Lighting & Time of Day</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['morning', 'afternoon', 'golden', 'sunset', 'night'] as TimeOfDay[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onChangeTime(t)}
                      className={`py-2 rounded-lg border text-xs font-medium capitalize cursor-pointer ${
                        state.config.timeOfDay === t
                          ? 'bg-[#e2a83b] border-[#e2a83b] text-[#090d14]'
                          : 'bg-[#121c2c] border-white/12 text-slate-200 hover:border-white/25'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-sky-400 block mb-1.5">Weather & Pitch Conditions</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['clear', 'cloudy', 'overcast', 'rain', 'heavy-rain'] as WeatherCondition[]).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => onChangeWeather(w)}
                      className={`py-2 rounded-lg border text-xs font-medium capitalize cursor-pointer ${
                        state.config.weather === w
                          ? 'bg-sky-500 border-sky-400 text-[#090d14]'
                          : 'bg-[#121c2c] border-white/12 text-slate-200 hover:border-white/25'
                      }`}
                    >
                      {w.replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold text-slate-200 block mb-1.5">
                  Graphics Quality (Tablet / Mobile Optimized)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['LOW', 'MEDIUM', 'HIGH'] as GraphicsQuality[]).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => onChangeQuality(q)}
                      className={`py-2 rounded-lg border text-xs font-mono font-semibold cursor-pointer ${
                        graphicsQuality === q
                          ? 'bg-emerald-500 border-emerald-400 text-[#090d14]'
                          : 'bg-[#121c2c] border-white/12 text-slate-200'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block">
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span>Stadium Audio Volume</span>
                  <span className="font-mono tabular-nums">{Math.round(volume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => onChangeVolume(parseFloat(e.target.value))}
                  className="w-full accent-[#e2a83b] cursor-pointer"
                />
              </label>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
