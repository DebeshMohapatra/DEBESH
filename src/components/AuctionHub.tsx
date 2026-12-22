import React from 'react';
import { Gavel, Flame, ShieldAlert, ArrowRight, IndianRupee, Users, Award } from 'lucide-react';
import { formatRupeesFromLakhs, getBidIncrementLakhs } from '../game/formatters';
import { AuctionState, MediaItem } from '../game/types';
import { MediaFeed } from './MediaFeed';

interface AuctionHubProps {
  auction: AuctionState;
  auctionMedia: MediaItem[];
  onBid: (jumpLakhs?: number) => void;
  onAiCounter: () => void;
  onFinalizeLot: () => void;
  onFinishAuction: () => void;
  onOpenSponsors: () => void;
  onBack: () => void;
}

export const AuctionHub: React.FC<AuctionHubProps> = ({
  auction,
  auctionMedia,
  onBid,
  onAiCounter,
  onFinalizeLot,
  onFinishAuction,
  onOpenSponsors,
  onBack,
}) => {
  const lot = auction.lots[auction.lotIndex];
  const player = lot ? auction.pool.find((p) => p.id === lot.playerId) : null;
  const userFranchise = auction.franchises.find((f) => f.isUser)!;
  const highestBidder = lot?.highestBidderId
    ? auction.franchises.find((f) => f.id === lot.highestBidderId)
    : null;
  const nextInc = lot ? (lot.highestBidderId ? getBidIncrementLakhs(lot.currentBidLakhs) : 0) : 0;
  const canAffordNext = lot ? lot.currentBidLakhs + nextInc <= userFranchise.purseLakhs : false;
  const canAffordJump = lot ? lot.currentBidLakhs + 100 <= userFranchise.purseLakhs : false;

  const userSquad = userFranchise.squadIds
    .map((id) => {
      const pl = auction.pool.find((p) => p.id === id);
      const l = auction.lots.find((x) => x.playerId === id);
      return pl ? { player: pl, price: l?.soldPriceLakhs ?? 0 } : null;
    })
    .filter(Boolean) as { player: NonNullable<typeof player>; price: number }[];

  return (
    <div className="fixed inset-0 z-40 bg-[#070d16] text-slate-100 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="px-4 sm:px-6 py-3 bg-[#0a121f] border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <Gavel className="w-6 h-6 text-[#e2a83b] shrink-0" />
          <div className="min-w-0">
            <h1 className="font-display font-extrabold uppercase tracking-wider text-xl sm:text-2xl text-white leading-none truncate">
              Premier Mega Auction
            </h1>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5 tabular-nums">
              Lot {Math.min(auction.lotIndex + 1, auction.lots.length)} / {auction.lots.length} · Higher Clutch Rating Drives Bidding Wars
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onOpenSponsors}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider border border-slate-700 text-slate-200 hover:border-[#e2a83b] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Award className="w-3.5 h-3.5 text-[#e2a83b]" />
            Sponsors
          </button>
          <button
            onClick={onBack}
            className="px-3 py-1.5 text-xs font-bold uppercase tracking-wider border border-slate-700 text-slate-300 hover:text-white cursor-pointer whitespace-nowrap shrink-0"
          >
            Back
          </button>
          <button
            onClick={onFinishAuction}
            className="flex items-center gap-1.5 px-4 py-1.5 bg-[#e2a83b] text-[#090f18] font-display font-extrabold uppercase tracking-wider text-sm hover:bg-[#f0b94b] cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Play With Squad</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Sold Banner */}
      {auction.lastSoldBanner && (
        <div className="bg-[#e2a83b] text-[#090f18] px-4 py-1.5 text-center font-display font-extrabold uppercase tracking-widest text-sm shrink-0">
          {auction.lastSoldBanner}
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Franchise Purses */}
          <aside className="lg:col-span-3 space-y-3">
            <h2 className="font-display font-bold uppercase tracking-widest text-xs text-slate-400">
              Franchise Purses (₹)
            </h2>
            <div className="space-y-2">
              {auction.franchises.map((f) => {
                const isLead = highestBidder?.id === f.id;
                return (
                  <div
                    key={f.id}
                    className={`p-3 border transition-colors ${
                      isLead
                        ? 'bg-[#172133] border-[#e2a83b]'
                        : f.isUser
                          ? 'bg-[#0e1a2b] border-slate-600'
                          : 'bg-[#0b1320] border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="w-2.5 h-2.5 shrink-0" style={{ backgroundColor: f.color }} />
                        <span className="font-semibold text-sm text-white truncate">{f.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0 tabular-nums">
                        {f.squadIds.length}/11
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between font-mono tabular-nums">
                      <span className="text-base font-bold text-[#e2a83b]">
                        {formatRupeesFromLakhs(f.purseLakhs)}
                      </span>
                      {isLead && (
                        <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
                          High Bid
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Drafted Squad Strip */}
            <div className="pt-2">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display font-bold uppercase tracking-widest text-xs text-slate-400 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Your Drafted XI ({userSquad.length})
                </h2>
              </div>
              <div className="space-y-1 max-h-56 overflow-y-auto">
                {userSquad.length === 0 ? (
                  <p className="text-xs text-slate-500 p-2 border border-dashed border-slate-800">
                    Bid on players to build your custom squad. Empty slots auto-fill from your selected team.
                  </p>
                ) : (
                  userSquad.map(({ player: sp, price }) => (
                    <div
                      key={sp.id}
                      className="flex items-center justify-between px-2.5 py-1.5 bg-[#0e1726] border border-slate-800 text-xs"
                    >
                      <span className="text-slate-100 font-medium truncate">
                        {sp.shortName} <span className="text-slate-500 font-mono text-[10px]">CL {sp.clutchRating}</span>
                      </span>
                      <span className="font-mono text-[#e2a83b] font-bold tabular-nums whitespace-nowrap shrink-0">
                        {formatRupeesFromLakhs(price)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>

          {/* Center: Active Auction Lot Stage */}
          <main className="lg:col-span-5">
            {auction.completed || !lot || !player ? (
              <div className="bg-[#0b1320] border border-[#e2a83b]/60 p-8 text-center space-y-4">
                <Gavel className="w-10 h-10 text-[#e2a83b] mx-auto" />
                <h2 className="font-display font-extrabold uppercase tracking-wider text-3xl text-white">
                  Auction Complete
                </h2>
                <p className="text-sm text-slate-300">
                  You signed {userSquad.length} marquee players with {formatRupeesFromLakhs(userFranchise.purseLakhs)} left in the purse.
                </p>
                <button
                  onClick={onFinishAuction}
                  className="px-6 py-3 bg-[#e2a83b] text-[#090f18] font-display font-extrabold uppercase tracking-widest text-base hover:bg-[#f0b94b] cursor-pointer"
                >
                  Enter Stadium With Squad
                </button>
              </div>
            ) : (
              <div className="bg-[#0b1320] border border-slate-700 p-5 space-y-4">
                <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono uppercase tracking-widest text-[#e2a83b]">
                      {player.role} · {player.battingHand} · {player.bowlingStyle.replace(/-/g, ' ')}
                    </div>
                    <h2 className="font-display font-extrabold uppercase tracking-tight text-3xl sm:text-4xl text-white leading-none mt-1">
                      {player.name}
                    </h2>
                    <div className="mt-2 flex items-start gap-1.5 text-xs font-mono text-rose-300">
                      <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
                      <span>
                        Weak: {player.battingWeaknesses.join(', ')} (Bat) · {player.bowlingWeaknesses[0]} (Bowl)
                      </span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display font-extrabold text-4xl text-white leading-none tabular-nums">
                      {Math.max(player.battingRating, player.bowlingRating)}
                    </div>
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      OVR
                    </div>
                  </div>
                </div>

                {/* Ratings + Prominent Clutch Meter */}
                <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums">
                  {[
                    ['BAT', player.battingRating],
                    ['PWR', player.powerRating],
                    ['BOWL', player.bowlingRating],
                    ['FLD', player.fieldingRating],
                  ].map(([lbl, val]) => (
                    <div key={String(lbl)} className="bg-[#0e1726] border border-slate-800 py-2">
                      <div className="text-[10px] text-slate-400">{lbl}</div>
                      <div className="text-lg font-bold text-white">{val}</div>
                    </div>
                  ))}
                </div>

                <div className="bg-[#111b2d] border border-[#e2a83b]/40 p-3">
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="flex items-center gap-1.5 text-[#e2a83b] font-bold uppercase tracking-wider">
                      <Flame className="w-4 h-4" />
                      Clutch Meter (Price Multiplier)
                    </span>
                    <span className="text-white font-bold tabular-nums">{player.clutchRating} / 100</span>
                  </div>
                  <div className="h-2.5 bg-slate-900 overflow-hidden">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${player.clutchRating}%`,
                        background: 'linear-gradient(90deg, #38bdf8 0%, #e2a83b 65%, #f43f5e 100%)',
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1.5 tabular-nums">
                    <span>Base {formatRupeesFromLakhs(lot.basePriceLakhs)}</span>
                    <span>Est. Value {formatRupeesFromLakhs(lot.estimatedMaxLakhs)}</span>
                  </div>
                </div>

                {/* Live Current Bid Readout */}
                <div className="bg-[#080e18] border border-slate-700 p-4 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                      Current Bid
                    </div>
                    <div className="font-display font-extrabold text-4xl text-[#e2a83b] tabular-nums flex items-center gap-1 leading-none mt-1">
                      <IndianRupee className="w-7 h-7 shrink-0" />
                      <span>{formatRupeesFromLakhs(lot.currentBidLakhs).replace('₹', '')}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-mono uppercase tracking-widest text-slate-400">
                      Highest Bidder
                    </div>
                    <div className="font-display font-bold uppercase text-xl text-white mt-0.5">
                      {highestBidder ? highestBidder.name : 'No Bids Yet'}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => onBid()}
                    disabled={!canAffordNext}
                    className="py-3 bg-[#e2a83b] text-[#090f18] font-display font-extrabold uppercase tracking-wider text-base hover:bg-[#f0b94b] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Bid {lot.highestBidderId ? `+${formatRupeesFromLakhs(nextInc)}` : formatRupeesFromLakhs(lot.basePriceLakhs)}
                  </button>
                  <button
                    onClick={() => onBid(100)}
                    disabled={!canAffordJump}
                    className="py-3 bg-[#1d4ed8] text-white font-display font-extrabold uppercase tracking-wider text-base hover:bg-[#2563eb] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Jump Bid +₹1 Cr
                  </button>
                  <button
                    onClick={onAiCounter}
                    className="py-2.5 border border-slate-600 text-slate-100 font-display font-bold uppercase tracking-wider text-sm hover:border-[#38bdf8] cursor-pointer whitespace-nowrap"
                  >
                    AI Counter-Bid
                  </button>
                  <button
                    onClick={onFinalizeLot}
                    className="py-2.5 bg-emerald-600 text-white font-display font-extrabold uppercase tracking-wider text-sm hover:bg-emerald-500 cursor-pointer whitespace-nowrap"
                  >
                    {highestBidder ? 'Hammer · Sell Lot' : 'Pass / Unsold'}
                  </button>
                </div>

                {/* Recent Bids */}
                {lot.bidHistory.length > 0 && (
                  <div className="pt-2 border-t border-slate-800 space-y-1">
                    <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Bid History
                    </div>
                    {lot.bidHistory.slice(0, 4).map((b, idx) => (
                      <div key={idx} className="flex justify-between text-xs font-mono tabular-nums text-slate-300">
                        <span>{b.franchiseName}</span>
                        <span className="text-[#e2a83b] font-bold">{formatRupeesFromLakhs(b.amountLakhs)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </main>

          {/* Right: Auction Press & Social Ticker */}
          <aside className="lg:col-span-4 space-y-3">
            <h2 className="font-display font-bold uppercase tracking-widest text-xs text-slate-400">
              Auction Press &amp; Social Buzz
            </h2>
            <MediaFeed items={auctionMedia} compact />
          </aside>
        </div>
      </div>
    </div>
  );
};
