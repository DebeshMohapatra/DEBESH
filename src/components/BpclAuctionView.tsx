import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  FastForward,
  Gavel,
  Pause,
  Play,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  UserPlus,
  Zap,
} from 'lucide-react';
import {
  AutoAuctionStrategy,
  getSquadPlayers,
} from '../game/careerEngine';
import { CareerState } from '../game/careerTypes';
import { formatRupeesFromLakhs, getBidIncrementLakhs } from '../game/formatters';

interface BpclAuctionViewProps {
  career: CareerState;
  onSetScoutingTarget: (playerId: string, priority: 'none' | 'watch' | 'high', maxBidLakhs?: number) => void;
  onMarkPrepared: () => void;
  onBid: (jumpLakhs?: number) => void;
  onAiCounter: () => void;
  onFinalizeLot: () => void;
  onStepAutoAuction: (strategy: AutoAuctionStrategy) => void;
  onFastCompleteAuction: (strategy: AutoAuctionStrategy) => void;
  onSignFreeAgent: (playerId: string, kind: 'free-agent' | 'academy') => void;
  onAutoCompleteSquad: () => void;
  onJumpToSection: (section: CareerState['activeSection']) => void;
}

type AuctionTab = 'live' | 'prep' | 'free-agents';
type AutoSpeed = '1x' | '2x' | '4x';

const STRATEGY_OPTIONS: { id: AutoAuctionStrategy; label: string; desc: string }[] = [
  { id: 'balanced', label: 'Balanced Value', desc: 'Fills squad roles within valuation' },
  { id: 'star-power', label: 'Star Galacticos', desc: 'Aggressively chases high-clutch icons' },
  { id: 'youth-core', label: 'Youth & Domestic', desc: 'Prioritises emerging Indian talent' },
  { id: 'bowling-depth', label: 'Bowling First', desc: 'Locks pace & spin attacks early' },
];

const SPEED_MS: Record<AutoSpeed, number> = {
  '1x': 1050,
  '2x': 480,
  '4x': 190,
};

function ClutchDial({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = 34;
  const c = 2 * Math.PI * r;
  const dash = (clamped / 100) * c;
  const tone = clamped >= 85 ? '#e2a83b' : clamped >= 70 ? '#38bdf8' : '#94a3b8';

  return (
    <div className="relative w-22 h-22 shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 84 84" className="w-full h-full -rotate-90" aria-hidden="true">
        <circle cx="42" cy="42" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="7" />
        <circle
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke={tone}
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-broadcast text-2xl font-extrabold text-white tabular-nums">
          {clamped}
        </span>
        <span className="text-[9px] font-bold uppercase tracking-widest text-slate-400 mt-0.5">
          Clutch
        </span>
      </div>
    </div>
  );
}

function PlayerPortraitBadge({
  name,
  jerseyNumber,
  skinTone,
  primaryColor,
  isOverseas,
}: {
  name: string;
  jerseyNumber: number;
  skinTone: string;
  primaryColor: string;
  isOverseas: boolean;
}) {
  const initials = name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return (
    <div
      className="relative w-24 h-28 sm:w-28 sm:h-32 rounded-xl overflow-hidden border border-white/15 shrink-0 flex flex-col items-center justify-end shadow-[0_14px_34px_rgba(0,0,0,0.55)]"
      style={{
        background: `radial-gradient(circle at 50% 24%, ${primaryColor}66 0%, #0d1626 68%, #070b13 100%)`,
      }}
    >
      {/* Jersey silhouette SVG */}
      <svg viewBox="0 0 110 126" className="w-full h-full" aria-hidden="true">
        {/* Subtle broadcast diagonal light */}
        <path d="M0 0 L52 0 L18 126 L0 126 Z" fill="rgba(255,255,255,0.04)" />
        {/* Head & neck */}
        <circle cx="55" cy="36" r="19" fill={skinTone} />
        <path
          d="M36 33 C36 16, 74 16, 74 33 C70 25, 40 25, 36 33 Z"
          fill="#171717"
        />
        <rect x="49" y="52" width="12" height="14" rx="4" fill={skinTone} />
        {/* Broadcast cricket kit shoulders */}
        <path
          d="M15 126 L22 76 C24 68, 36 62, 49 62 L61 62 C74 62, 86 68, 88 76 L95 126 Z"
          fill={primaryColor}
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
        {/* Collar V */}
        <path d="M44 62 L55 79 L66 62 Z" fill="#070d16" />
        {/* Gold shoulder trim */}
        <path d="M22 76 L44 66" stroke="#e2a83b" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
        <path d="M88 76 L66 66" stroke="#e2a83b" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
        {/* Jersey Number */}
        <text
          x="55"
          y="108"
          textAnchor="middle"
          fill="rgba(255,255,255,0.92)"
          fontSize="24"
          fontWeight="800"
          fontFamily="ui-sans-serif, system-ui, sans-serif"
        >
          {jerseyNumber}
        </text>
      </svg>
      <span
        className={`absolute top-2 left-2 text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded ${
          isOverseas ? 'bg-sky-500/90 text-[#05101c]' : 'bg-[#e2a83b] text-[#090d14]'
        }`}
      >
        {isOverseas ? 'OS' : 'IND'}
      </span>
      <span className="absolute top-2 right-2 font-mono text-[9px] font-bold text-slate-200/80">
        {initials}
      </span>
    </div>
  );
}

function AttrBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px] font-mono">
        <span className="uppercase tracking-wider text-slate-400">{label}</span>
        <span className="font-bold text-slate-100 tabular-nums">{value}</span>
      </div>
      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${Math.max(4, Math.min(100, value))}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export const BpclAuctionView: React.FC<BpclAuctionViewProps> = ({
  career,
  onSetScoutingTarget,
  onMarkPrepared,
  onBid,
  onAiCounter,
  onFinalizeLot,
  onStepAutoAuction,
  onFastCompleteAuction,
  onSignFreeAgent,
  onAutoCompleteSquad,
  onJumpToSection,
}) => {
  const [tab, setTab] = useState<AuctionTab>(career.auction.completed ? 'free-agents' : 'live');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [autoRunning, setAutoRunning] = useState(false);
  const [autoStrategy, setAutoStrategy] = useState<AutoAuctionStrategy>('balanced');
  const [autoSpeed, setAutoSpeed] = useState<AutoSpeed>('2x');

  const stepRef = useRef(onStepAutoAuction);
  stepRef.current = onStepAutoAuction;

  // Live broadcast auto-auction loop
  useEffect(() => {
    if (!autoRunning) return;
    if (career.auction.completed) {
      setAutoRunning(false);
      return;
    }
    const timer = window.setInterval(() => {
      stepRef.current(autoStrategy);
    }, SPEED_MS[autoSpeed]);
    return () => window.clearInterval(timer);
  }, [autoRunning, autoSpeed, autoStrategy, career.auction.completed]);

  const squad = useMemo(() => getSquadPlayers(career), [career]);
  const overseasInSquad = squad.filter((p) => career.playerMeta[p.id]?.isOverseas).length;
  const activeLot = career.auction.lots[career.auction.lotIndex];
  const activePlayer = activeLot ? career.playerPool.find((p) => p.id === activeLot.playerId) : undefined;
  const activeMeta = activePlayer ? career.playerMeta[activePlayer.id] : undefined;
  const userLeading = activeLot?.highestBidderId === career.franchise.id;
  const leadingTeam = activeLot?.highestBidderId
    ? career.teams.find((t) => t.id === activeLot.highestBidderId)
    : null;

  const recentResults = useMemo(() => {
    return career.auction.lots
      .filter((l) => l.status === 'sold' || l.status === 'unsold')
      .slice(-6)
      .reverse();
  }, [career.auction.lots]);

  const filteredPool = useMemo(() => {
    const q = search.trim().toLowerCase();
    return career.playerPool.filter((p) => {
      if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
      if (q && !p.name.toLowerCase().includes(q) && !career.playerMeta[p.id].nationality.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [career.playerPool, career.playerMeta, roleFilter, search]);

  const freeAgents = useMemo(
    () => filteredPool.filter((p) => career.playerMeta[p.id]?.currentOrgId === 'free-agent'),
    [filteredPool, career.playerMeta]
  );

  const nextBidInc = activeLot?.highestBidderId ? getBidIncrementLakhs(activeLot.currentBidLakhs) : 0;
  const nextBidAmount = (activeLot?.currentBidLakhs ?? 0) + nextBidInc;
  const jumpBidAmount = (activeLot?.currentBidLakhs ?? 0) + 100;
  const squadFull = career.rosterIds.length >= career.rules.maxSquadSize;
  const overseasFull = Boolean(activeMeta?.isOverseas && overseasInSquad >= career.rules.maxOverseasInSquad);
  const canBaseChecks =
    !career.auction.completed &&
    Boolean(activeLot && activeMeta) &&
    !userLeading &&
    !squadFull &&
    !overseasFull;
  const canUserBid = canBaseChecks && career.franchise.auctionBudgetLakhs >= nextBidAmount;
  const canUserJumpBid = canBaseChecks && career.franchise.auctionBudgetLakhs >= jumpBidAmount;
  const bidDisabledReason = career.auction.completed
    ? ''
    : userLeading
      ? 'You hold the highest bid — let rivals counter or drop the hammer.'
      : squadFull
        ? `Squad full (${career.rosterIds.length}/${career.rules.maxSquadSize}).`
        : overseasFull
          ? `Overseas cap reached (${overseasInSquad}/${career.rules.maxOverseasInSquad}).`
          : career.franchise.auctionBudgetLakhs < nextBidAmount
            ? `Need ${formatRupeesFromLakhs(nextBidAmount - career.franchise.auctionBudgetLakhs)} more in purse (${formatRupeesFromLakhs(nextBidAmount)} required).`
            : '';

  const soldCount = career.auction.lots.filter((l) => l.status === 'sold').length;
  const auctionProgressPct = Math.round(
    (Math.min(career.auction.lotIndex + (career.auction.completed ? 1 : 0), career.auction.lots.length) /
      Math.max(1, career.auction.lots.length)) *
      100
  );

  return (
    <div className="space-y-4">
      {/* Broadcast Stage Header */}
      <div
        className="rounded-xl border border-[#e2a83b]/35 overflow-hidden shadow-[0_18px_45px_rgba(0,0,0,0.45)]"
        style={{
          background:
            'radial-gradient(ellipse at 22% 0%, rgba(226,168,59,0.16) 0%, rgba(10,17,29,0.96) 52%, #060a12 100%)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#e2a83b] text-[#090d14] flex items-center justify-center shrink-0">
              <Gavel className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.24em] text-[#e2a83b]">
                <span>{autoRunning ? 'ON AIR · AUTO-AUCTION' : 'BPCL LIVE AUCTION FLOOR'}</span>
                <span aria-hidden="true" className="text-slate-600">·</span>
                <span className="text-slate-300">
                  {career.auction.completed
                    ? 'HAMMER CLOSED'
                    : career.auction.unsoldRoundStarted
                      ? 'ACCELERATED ROUND 2'
                      : `LOT ${career.auction.lotIndex + 1} OF ${career.auction.lots.length}`}
                </span>
              </div>
              <h2 className="font-broadcast text-2xl font-extrabold text-white tracking-wide leading-tight">
                Season {career.season} Mega Player Auction
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Your Purse</div>
              <div className="font-broadcast text-2xl font-extrabold text-[#e2a83b] leading-none">
                {formatRupeesFromLakhs(career.franchise.auctionBudgetLakhs)}
              </div>
            </div>
            <div className="h-7 w-px bg-white/10 hidden sm:block" />
            <div className="text-right">
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Squad</div>
              <div className="font-broadcast text-2xl font-bold text-slate-50 leading-none">
                {career.rosterIds.length}/{career.rules.maxSquadSize}
              </div>
              <div className="text-[10px] text-slate-400">
                OS {overseasInSquad}/{career.rules.maxOverseasInSquad}
              </div>
            </div>
            <div className="h-7 w-px bg-white/10 hidden sm:block" />
            <div className="text-right font-mono text-[11px] text-slate-300 leading-tight">
              <div>
                WK {squad.filter((p) => p.role === 'Wicketkeeper').length} · BAT{' '}
                {squad.filter((p) => p.role === 'Batter').length}
              </div>
              <div>
                AR {squad.filter((p) => p.role === 'All-rounder').length} · BWL{' '}
                {squad.filter((p) => p.role === 'Bowler').length}
              </div>
            </div>
          </div>
        </div>

        {/* Hairline Auction Progress Bar + Sub-Nav */}
        <div className="h-1 bg-white/5 w-full">
          <div
            className="h-full bg-gradient-to-r from-[#e2a83b] via-amber-300 to-emerald-400 transition-all duration-300"
            style={{ width: `${auctionProgressPct}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-[#070d16]/90">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'live', label: 'Broadcast Stage' },
                { id: 'prep', label: 'Scouting Shortlist' },
                { id: 'free-agents', label: `Free Agents (${freeAgents.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  tab === t.id
                    ? 'bg-[#e2a83b] text-[#090d14]'
                    : 'text-slate-300 hover:bg-white/[0.06]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 tabular-nums">
            {career.auction.lastBanner && (
              <>
                <span
                  className={`font-semibold truncate max-w-md ${
                    career.auction.lastBanner.startsWith('SOLD!')
                      ? 'text-emerald-300'
                      : 'text-[#e2a83b]'
                  }`}
                >
                  {career.auction.lastBanner}
                </span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>{soldCount} sold</span>
            <span aria-hidden="true">·</span>
            <span>{auctionProgressPct}% complete</span>
          </div>
        </div>
      </div>

      {/* LIVE BROADCAST AUCTION STAGE */}
      {tab === 'live' && (
        <div className="space-y-4">
          {career.auction.completed ? (
            <div className="rounded-xl border border-emerald-500/40 bg-gradient-to-br from-emerald-950/40 via-[#0a111d] to-[#080d14] p-8 text-center space-y-3 shadow-xl">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
              <h3 className="font-broadcast text-4xl font-extrabold text-white tracking-wide">
                BPCL Mega Auction Complete
              </h3>
              <p className="text-sm text-slate-300 max-w-xl mx-auto">
                Your franchise secured <strong className="text-white">{career.rosterIds.length}</strong> players with{' '}
                <strong className="text-[#e2a83b]">
                  {formatRupeesFromLakhs(career.franchise.auctionBudgetLakhs)}
                </strong>{' '}
                remaining. Head to Squad &amp; XI to lock your captain, batting order, and contracts.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setTab('free-agents')}
                  className="px-4 py-2.5 rounded-lg bg-[#142033] hover:bg-[#1d2e49] border border-white/15 text-xs font-bold text-slate-100 cursor-pointer"
                >
                  Browse Free Agents
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onAutoCompleteSquad();
                    onJumpToSection('squad');
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#e2a83b] hover:bg-[#eab855] text-[#090d14] text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                >
                  Auto-Fill Squad &amp; Finalise XI
                </button>
              </div>
            </div>
          ) : (
            activeLot &&
            activePlayer &&
            activeMeta && (
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
                {/* Main Stage Card (8 cols) */}
                <div
                  className="xl:col-span-8 rounded-xl border border-white/12 overflow-hidden flex flex-col justify-between shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
                  style={{
                    background:
                      'radial-gradient(ellipse at 18% 12%, rgba(226,168,59,0.14) 0%, rgba(11,19,32,0.98) 46%, #060b14 100%)',
                  }}
                >
                  {/* Spotlight Player Hero */}
                  <div className="p-5 sm:p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <PlayerPortraitBadge
                          name={activePlayer.name}
                          jerseyNumber={activePlayer.jerseyNumber}
                          skinTone={activePlayer.appearance.skinTone}
                          primaryColor={leadingTeam?.primaryColor ?? career.franchise.primaryColor}
                          isOverseas={activeMeta.isOverseas}
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em]">
                            <span className="text-[#e2a83b]">
                              {activeLot.round === 2 ? 'Accelerated Unsold' : 'On The Block'}
                            </span>
                            <span className="text-slate-600">·</span>
                            <span className="text-sky-300">{activeMeta.auctionRole}</span>
                            <span className="text-slate-600">·</span>
                            <span className="text-slate-400">{activeMeta.nationality}</span>
                          </div>
                          <h3 className="font-broadcast text-4xl sm:text-5xl font-extrabold text-white leading-none tracking-wide mt-1.5">
                            {activePlayer.name}
                          </h3>
                          <p className="text-xs text-slate-300 mt-2">
                            Age {activeMeta.age} · {activePlayer.battingHand} ·{' '}
                            {activePlayer.bowlingStyle.replace(/-/g, ' ')} ·{' '}
                            <span className="text-slate-400">
                              {activeMeta.careerStats.matches} matches, {activeMeta.careerStats.runs} runs,{' '}
                              {activeMeta.careerStats.wickets} wkts
                            </span>
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300">
                            <span className="inline-flex items-center gap-1 text-rose-300">
                              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                              Weak vs {activePlayer.battingWeaknesses[0]}
                            </span>
                            <span className="text-emerald-300">
                              Marketability {activeMeta.commercialMarketability}/100
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="self-start sm:self-center">
                        <ClutchDial value={activePlayer.clutchRating} />
                      </div>
                    </div>

                    {/* Attribute Meters */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                      <AttrBar label="Batting" value={activePlayer.battingRating} color="#e2a83b" />
                      <AttrBar label="Power" value={activePlayer.powerRating} color="#f59e0b" />
                      <AttrBar label="Bowling" value={activePlayer.bowlingRating} color="#38bdf8" />
                      <AttrBar label="Form" value={activeMeta.form} color="#34d399" />
                    </div>

                    {/* Televised Live Price Board */}
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2">
                      <div className="sm:col-span-3 rounded-lg bg-[#0b1320]/90 border border-white/10 p-3.5 tabular-nums flex flex-col justify-center">
                        <span className="text-[10px] uppercase tracking-wider text-slate-400">
                          Base Price
                        </span>
                        <span className="font-broadcast text-2xl font-bold text-slate-200 leading-tight mt-0.5">
                          {formatRupeesFromLakhs(activeLot.basePriceLakhs)}
                        </span>
                      </div>
                      <div className="sm:col-span-3 rounded-lg bg-[#0b1320]/90 border border-white/10 p-3.5 tabular-nums flex flex-col justify-center">
                        <span className="text-[10px] uppercase tracking-wider text-slate-400">
                          Est. Market
                        </span>
                        <span className="font-broadcast text-2xl font-bold text-sky-300 leading-tight mt-0.5">
                          {formatRupeesFromLakhs(activeLot.expectedPriceLakhs)}
                        </span>
                      </div>
                      <div
                        className="sm:col-span-6 rounded-lg border p-3.5 tabular-nums flex items-center justify-between gap-3 transition-colors"
                        style={{
                          background: leadingTeam
                            ? `linear-gradient(120deg, ${leadingTeam.primaryColor}33 0%, rgba(28,22,11,0.92) 60%)`
                            : 'rgba(28,22,11,0.85)',
                          borderColor: leadingTeam ? '#e2a83b' : 'rgba(226,168,59,0.45)',
                        }}
                      >
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#e2a83b]">
                            {activeLot.highestBidderId ? 'Current Highest Bid' : 'Opening Bid'}
                          </div>
                          <div className="font-broadcast text-4xl font-extrabold text-white leading-none mt-1">
                            {formatRupeesFromLakhs(activeLot.currentBidLakhs)}
                          </div>
                        </div>
                        <div className="text-right min-w-0">
                          <div className="text-[10px] uppercase tracking-wider text-slate-400">
                            Leading Paddle
                          </div>
                          <div className="text-sm font-extrabold text-white truncate">
                            {leadingTeam ? leadingTeam.name : 'No Bids Yet'}
                          </div>
                          {userLeading && (
                            <div className="text-[10px] font-bold text-emerald-300">YOUR FRANCHISE</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Physical Bidding Desk Footer */}
                  <div className="bg-[#050911] border-t border-white/10 px-5 sm:px-6 py-4 space-y-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={!canUserBid || autoRunning}
                        onClick={() => onBid()}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#e2a83b] hover:bg-[#eab855] disabled:opacity-40 disabled:cursor-not-allowed text-[#090d14] font-broadcast text-xl font-extrabold tracking-wider cursor-pointer shadow-[0_6px_22px_rgba(226,168,59,0.22)]"
                      >
                        <Gavel className="w-4 h-4" />
                        Place Bid ({formatRupeesFromLakhs(nextBidAmount)})
                      </button>

                      <button
                        type="button"
                        disabled={!canUserJumpBid || autoRunning}
                        onClick={() => onBid(100)}
                        className="px-4 py-3 rounded-lg bg-[#142238] hover:bg-[#1e3252] disabled:opacity-40 disabled:cursor-not-allowed border border-[#e2a83b]/45 text-xs font-bold text-[#e2a83b] uppercase tracking-wider cursor-pointer"
                      >
                        Jump +₹1 Cr
                      </button>

                      <button
                        type="button"
                        disabled={autoRunning}
                        onClick={onAiCounter}
                        className="px-4 py-3 rounded-lg bg-[#0f1a2b] hover:bg-[#18273f] disabled:opacity-40 border border-white/15 text-xs font-semibold text-slate-100 cursor-pointer"
                      >
                        Rival Counter
                      </button>

                      <button
                        type="button"
                        disabled={autoRunning}
                        onClick={onFinalizeLot}
                        className="px-4 py-3 rounded-lg bg-red-700 hover:bg-red-600 disabled:opacity-40 text-white text-xs font-extrabold uppercase tracking-wider cursor-pointer ml-auto"
                      >
                        Hammer / Next
                      </button>
                    </div>
                    {autoRunning ? (
                      <p className="text-[11px] font-medium text-emerald-300">
                        Live Auto-Auction is running ({autoSpeed} · {STRATEGY_OPTIONS.find((s) => s.id === autoStrategy)?.label}) — click Pause anytime to take over bidding manually.
                      </p>
                    ) : (
                      bidDisabledReason && (
                        <p className="text-[11px] font-medium text-amber-300/90">{bidDisabledReason}</p>
                      )
                    )}
                  </div>
                </div>

                {/* Right Control Rail: Auto-Auction Studio + Live Bid Feed (4 cols) */}
                <div className="xl:col-span-4 space-y-4">
                  {/* AUTO-AUCTION STUDIO CONSOLE */}
                  <div className="rounded-xl border border-emerald-500/35 bg-gradient-to-b from-[#0b1f1a]/90 to-[#080f19] p-4 space-y-3 shadow-lg">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Zap className="w-4 h-4 text-emerald-400" />
                        <h4 className="font-broadcast text-xl font-bold tracking-wide text-white leading-none">
                          Auto-Auction Director
                        </h4>
                      </div>
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        {autoRunning ? 'RUNNING' : 'READY'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {STRATEGY_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setAutoStrategy(opt.id)}
                          className={`text-left rounded-md px-2.5 py-2 border transition-colors cursor-pointer ${
                            autoStrategy === opt.id
                              ? 'bg-emerald-500/20 border-emerald-400/70 text-white'
                              : 'bg-[#0b1320] border-white/10 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <div className="text-[11px] font-bold leading-tight">{opt.label}</div>
                          <div className="text-[9px] text-slate-400 mt-0.5 leading-tight">
                            {opt.desc}
                          </div>
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">
                        Broadcast Speed
                      </span>
                      <div className="flex items-center gap-1">
                        {(['1x', '2x', '4x'] as AutoSpeed[]).map((sp) => (
                          <button
                            key={sp}
                            type="button"
                            onClick={() => setAutoSpeed(sp)}
                            className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold cursor-pointer ${
                              autoSpeed === sp
                                ? 'bg-[#e2a83b] text-[#090d14]'
                                : 'bg-[#0d1726] text-slate-300 border border-white/10'
                            }`}
                          >
                            {sp}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <button
                        type="button"
                        data-testid="toggle-auto-auction-btn"
                        onClick={() => setAutoRunning((v) => !v)}
                        className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-extrabold uppercase tracking-wider cursor-pointer ${
                          autoRunning
                            ? 'bg-amber-500 hover:bg-amber-400 text-[#090d14]'
                            : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        }`}
                      >
                        {autoRunning ? (
                          <>
                            <Pause className="w-3.5 h-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" /> Auto-Auction
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        data-testid="fast-finish-auction-btn"
                        onClick={() => {
                          setAutoRunning(false);
                          onFastCompleteAuction(autoStrategy);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-[#142033] hover:bg-[#1e304c] border border-white/15 text-xs font-bold text-slate-100 cursor-pointer"
                      >
                        <FastForward className="w-3.5 h-3.5 text-[#e2a83b]" />
                        Skip to End
                      </button>
                    </div>
                  </div>

                  {/* Live Bid Ledger */}
                  <div className="rounded-xl border border-white/10 bg-[#080f19] p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                        Live Bid Feed
                      </h4>
                      <span className="font-mono text-[10px] text-slate-500">
                        {activeLot.bidHistory.length} paddles
                      </span>
                    </div>
                    <div className="space-y-1.5 max-h-36 overflow-y-auto cm-scroll">
                      {activeLot.bidHistory.length === 0 ? (
                        <p className="text-xs text-slate-500 py-2">
                          Waiting for the opening paddle on {activePlayer.shortName}...
                        </p>
                      ) : (
                        activeLot.bidHistory.map((b, i) => (
                          <div
                            key={`${b.teamName}-${i}`}
                            className={`flex items-center justify-between text-xs rounded px-2.5 py-1.5 border ${
                              i === 0
                                ? 'bg-[#1b1509] border-[#e2a83b]/45'
                                : 'bg-[#0e1726] border-white/5'
                            }`}
                          >
                            <span className="flex items-center gap-2 truncate">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: b.teamColor }}
                              />
                              <span className={`truncate ${i === 0 ? 'font-bold text-white' : 'text-slate-300'}`}>
                                {b.teamName}
                              </span>
                            </span>
                            <span className="font-mono font-bold text-[#e2a83b] tabular-nums">
                              {formatRupeesFromLakhs(b.amountLakhs)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Recent Hammer Ticker */}
                  {recentResults.length > 0 && (
                    <div className="rounded-xl border border-white/10 bg-[#080f19] p-4 space-y-2">
                      <h4 className="text-[11px] font-bold uppercase tracking-[0.18em] text-slate-400">
                        Recent Hammer Results
                      </h4>
                      <div className="space-y-1.5 max-h-32 overflow-y-auto cm-scroll">
                        {recentResults.map((l) => {
                          const pl = career.playerPool.find((p) => p.id === l.playerId);
                          const buyer = l.soldToId
                            ? career.teams.find((t) => t.id === l.soldToId)
                            : undefined;
                          return (
                            <div
                              key={l.playerId}
                              className="flex items-center justify-between text-[11px] bg-[#0d1626] rounded px-2.5 py-1.5 border border-white/5"
                            >
                              <span className="text-slate-200 truncate font-medium">
                                {pl?.shortName ?? l.playerId}
                              </span>
                              {l.status === 'sold' && buyer ? (
                                <span className="font-mono text-emerald-300 tabular-nums shrink-0">
                                  {buyer.shortName} · {formatRupeesFromLakhs(l.soldPriceLakhs ?? l.currentBidLakhs)}
                                </span>
                              ) : (
                                <span className="text-slate-500 uppercase text-[10px]">Unsold</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {/* Bottom 8-Franchise War Room Purse Strip */}
          <div className="rounded-xl border border-white/10 bg-[#070d16] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">
                Franchise War Rooms · Remaining Purses
              </h4>
              <span className="text-[10px] text-slate-500 font-mono">
                Cap: {formatRupeesFromLakhs(10000)}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {career.teams.map((t) => {
                const purse = t.isUser ? career.franchise.auctionBudgetLakhs : t.budgetLakhs;
                const pct = Math.max(2, Math.min(100, Math.round((purse / 10000) * 100)));
                const isLead = activeLot?.highestBidderId === t.id;
                return (
                  <div
                    key={t.id}
                    className={`rounded-lg p-2.5 border transition-colors ${
                      isLead
                        ? 'bg-[#1f1809] border-[#e2a83b]'
                        : t.isUser
                          ? 'bg-[#101c2d] border-sky-400/45'
                          : 'bg-[#0b1320] border-white/8'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: t.primaryColor }}
                        />
                        <span className="font-broadcast text-base font-bold text-white leading-none truncate">
                          {t.shortName}
                        </span>
                      </span>
                      {t.isUser && (
                        <span className="text-[9px] font-extrabold text-sky-300">YOU</span>
                      )}
                    </div>
                    <div className="font-mono text-[11px] font-bold text-[#e2a83b] tabular-nums mt-1">
                      {formatRupeesFromLakhs(purse)}
                    </div>
                    <div className="h-1 bg-white/10 rounded-full overflow-hidden mt-1.5">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: t.primaryColor }}
                      />
                    </div>
                    <div className="text-[9px] font-mono text-slate-400 mt-1 tabular-nums">
                      {t.squadIds.length}/{career.rules.maxSquadSize} players
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* PREP & FREE AGENTS SHARED SEARCH BAR */}
      {(tab === 'prep' || tab === 'free-agents') && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0a1019] border border-white/10 rounded-xl p-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search player or country..."
                  className="bg-[#111b2a] border border-white/12 rounded pl-8 pr-3 py-1.5 text-xs text-slate-100 w-52"
                />
              </div>
              {['ALL', 'Batter', 'Wicketkeeper', 'All-rounder', 'Bowler'].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-2.5 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                    roleFilter === r
                      ? 'bg-[#e2a83b] text-[#090d14]'
                      : 'bg-[#111b2a] text-slate-300 border border-white/10'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              {tab === 'free-agents' && (
                <button
                  type="button"
                  onClick={onAutoCompleteSquad}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Auto-Sign Missing Roles
                </button>
              )}
              {tab === 'prep' && !career.auction.prepared && (
                <button
                  type="button"
                  onClick={onMarkPrepared}
                  className="px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                >
                  Lock Auction Shortlist
                </button>
              )}
            </div>
          </div>

          <div className="bg-[#0a1019] border border-white/10 rounded-xl overflow-x-auto cm-scroll">
            <table className="w-full text-xs text-left min-w-[740px]">
              <thead className="bg-[#111b2a] text-slate-400 uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="p-2.5">Player</th>
                  <th className="p-2.5">Role / Nat</th>
                  <th className="p-2.5 text-right">Bat/Bwl</th>
                  <th className="p-2.5 text-right">Clutch</th>
                  <th className="p-2.5 text-right">Base</th>
                  <th className="p-2.5 text-right">Est. Value</th>
                  <th className="p-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 tabular-nums">
                {(tab === 'prep' ? filteredPool : freeAgents).slice(0, 45).map((p) => {
                  const m = career.playerMeta[p.id];
                  const isSignedByUser = career.rosterIds.includes(p.id);
                  return (
                    <tr key={p.id} className="hover:bg-white/[0.03]">
                      <td className="p-2.5">
                        <div className="font-semibold text-slate-100">{p.name}</div>
                        <div className="text-[10px] text-slate-400">
                          {p.battingWeaknesses[0]} · Age {m.age}
                        </div>
                      </td>
                      <td className="p-2.5 text-slate-300">
                        <div>{m.auctionRole}</div>
                        <div className="text-[10px] text-slate-400">
                          {m.nationality} {m.isOverseas ? '· OS' : m.isEmergingIndian ? '· Emerging' : ''}
                        </div>
                      </td>
                      <td className="p-2.5 text-right font-mono text-slate-200">
                        {p.battingRating}/{p.bowlingRating}
                      </td>
                      <td className="p-2.5 text-right font-mono font-bold text-[#e2a83b]">
                        {p.clutchRating}
                      </td>
                      <td className="p-2.5 text-right font-mono text-slate-300">
                        {formatRupeesFromLakhs(m.basePriceLakhs)}
                      </td>
                      <td className="p-2.5 text-right font-mono text-sky-300">
                        {formatRupeesFromLakhs(m.expectedPriceLakhs)}
                      </td>
                      <td className="p-2.5 text-right">
                        {tab === 'prep' ? (
                          <div className="inline-flex items-center gap-1">
                            {(['none', 'watch', 'high'] as const).map((prio) => (
                              <button
                                key={prio}
                                type="button"
                                onClick={() => onSetScoutingTarget(p.id, prio)}
                                className={`px-2 py-1 rounded text-[10px] font-bold uppercase cursor-pointer ${
                                  m.scoutingPriority === prio
                                    ? prio === 'high'
                                      ? 'bg-[#e2a83b] text-[#090d14]'
                                      : prio === 'watch'
                                        ? 'bg-sky-600 text-white'
                                        : 'bg-slate-600 text-white'
                                    : 'bg-[#111b2a] text-slate-400'
                                }`}
                              >
                                {prio === 'high' && <Star className="w-2.5 h-2.5 inline mr-0.5" />}
                                {prio}
                              </button>
                            ))}
                          </div>
                        ) : isSignedByUser ? (
                          <span className="text-emerald-400 font-semibold">Signed</span>
                        ) : (
                          <button
                            type="button"
                            disabled={
                              career.rosterIds.length >= career.rules.maxSquadSize ||
                              (m.isOverseas && overseasInSquad >= career.rules.maxOverseasInSquad) ||
                              career.franchise.auctionBudgetLakhs < m.basePriceLakhs
                            }
                            onClick={() => onSignFreeAgent(p.id, m.isEmergingIndian ? 'academy' : 'free-agent')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                          >
                            <UserPlus className="w-3 h-3" />
                            {m.isEmergingIndian ? 'Academy' : 'Sign'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
