import { TEAM_LIST } from './data';
import {
  computeBasePriceLakhs,
  computeEstimatedAuctionValueLakhs,
  formatRupeesFromLakhs,
  getBidIncrementLakhs,
} from './formatters';
import {
  AuctionFranchise,
  AuctionLot,
  AuctionState,
  PlayerProfile,
  SponsorDeal,
  TeamData,
} from './types';

export const SPONSOR_CATALOG: SponsorDeal[] = [
  // Title sponsors (Jersey Front)
  {
    id: 'sp-title-bharat',
    name: 'BharatPay Global',
    slot: 'title',
    tagline: 'Instant digital payments for a billion fans',
    accentColor: '#e2a83b',
    basePayoutLakhs: 1400, // ₹14 Cr
    bonusPerSixLakhs: 6,
    bonusPerWicketLakhs: 12,
    bonusPerWinLakhs: 60,
  },
  {
    id: 'sp-title-deccan',
    name: 'Deccan Motors EV',
    slot: 'title',
    tagline: 'Powering India toward electric speed',
    accentColor: '#38bdf8',
    basePayoutLakhs: 1200, // ₹12 Cr
    bonusPerSixLakhs: 10,
    bonusPerWicketLakhs: 8,
    bonusPerWinLakhs: 75,
  },
  {
    id: 'sp-title-royal',
    name: 'Surya Telecom 5G',
    slot: 'title',
    tagline: 'Zero-lag coverage across every stadium',
    accentColor: '#22c55e',
    basePayoutLakhs: 1600, // ₹16 Cr
    bonusPerSixLakhs: 4,
    bonusPerWicketLakhs: 10,
    bonusPerWinLakhs: 50,
  },
  // Kit & Apparel sponsors
  {
    id: 'sp-kit-apex',
    name: 'Vayu Athletics',
    slot: 'kit',
    tagline: 'Engineered breathable match kits',
    accentColor: '#f97316',
    basePayoutLakhs: 650,
    bonusPerSixLakhs: 3,
    bonusPerWicketLakhs: 6,
    bonusPerWinLakhs: 25,
  },
  {
    id: 'sp-kit-crown',
    name: 'Indus Willow Gear',
    slot: 'kit',
    tagline: 'Grade-1 Kashmir & English willow craft',
    accentColor: '#eab308',
    basePayoutLakhs: 520,
    bonusPerSixLakhs: 5,
    bonusPerWicketLakhs: 5,
    bonusPerWinLakhs: 35,
  },
  // Official Beverage / Partner
  {
    id: 'sp-part-hydro',
    name: 'Monsoon Hydra',
    slot: 'partner',
    tagline: 'Electrolyte recovery under floodlights',
    accentColor: '#06b6d4',
    basePayoutLakhs: 400,
    bonusPerSixLakhs: 2,
    bonusPerWicketLakhs: 4,
    bonusPerWinLakhs: 20,
  },
  {
    id: 'sp-part-air',
    name: 'BharatSky Airlines',
    slot: 'partner',
    tagline: 'Flying champions city to city',
    accentColor: '#6366f1',
    basePayoutLakhs: 480,
    bonusPerSixLakhs: 3,
    bonusPerWicketLakhs: 3,
    bonusPerWinLakhs: 28,
  },
];

export function getDefaultSponsors(): Record<'title' | 'kit' | 'partner', SponsorDeal> {
  return {
    title: SPONSOR_CATALOG[0],
    kit: SPONSOR_CATALOG[3],
    partner: SPONSOR_CATALOG[5],
  };
}

export function getTotalSponsorPurseLakhs(
  sponsors: Record<'title' | 'kit' | 'partner', SponsorDeal>
): number {
  return (
    sponsors.title.basePayoutLakhs +
    sponsors.kit.basePayoutLakhs +
    sponsors.partner.basePayoutLakhs
  );
}

export function createAuctionState(
  extraPurseLakhs = 0,
  poolLimit = 24
): AuctionState {
  // Gather top marquee pool across teams sorted by clutch-weighted valuation
  const allPlayers: PlayerProfile[] = TEAM_LIST.flatMap((t) => t.players);
  const scored = [...allPlayers]
    .sort((a, b) => {
      const va = computeEstimatedAuctionValueLakhs(
        Math.max(a.battingRating, a.bowlingRating),
        a.clutchRating
      );
      const vb = computeEstimatedAuctionValueLakhs(
        Math.max(b.battingRating, b.bowlingRating),
        b.clutchRating
      );
      return vb - va;
    })
    .slice(0, poolLimit);

  const userPurse = 10000 + extraPurseLakhs; // ₹100.00 Cr + sponsorship boost
  const franchises: AuctionFranchise[] = [
    {
      id: 'user-xi',
      name: 'Your Franchise XI',
      shortName: 'YOU',
      color: '#e2a83b',
      purseLakhs: userPurse,
      squadIds: [],
      isUser: true,
    },
    {
      id: 'ai-mum',
      name: 'Mumbai Titans',
      shortName: 'MT',
      color: '#1d4ed8',
      purseLakhs: 10000,
      squadIds: [],
    },
    {
      id: 'ai-che',
      name: 'Chennai Kings',
      shortName: 'CK',
      color: '#eab308',
      purseLakhs: 10000,
      squadIds: [],
    },
    {
      id: 'ai-blr',
      name: 'Bengaluru Royals',
      shortName: 'BR',
      color: '#dc2626',
      purseLakhs: 10000,
      squadIds: [],
    },
    {
      id: 'ai-kol',
      name: 'Kolkata Knights',
      shortName: 'KK',
      color: '#7c3aed',
      purseLakhs: 10000,
      squadIds: [],
    },
  ];

  const lots: AuctionLot[] = scored.map((pl, idx) => {
    const rating = Math.max(pl.battingRating, pl.bowlingRating);
    const base = computeBasePriceLakhs(rating, pl.clutchRating);
    const est = computeEstimatedAuctionValueLakhs(rating, pl.clutchRating);
    return {
      playerId: pl.id,
      basePriceLakhs: base,
      estimatedMaxLakhs: est,
      currentBidLakhs: base,
      highestBidderId: null,
      status: idx === 0 ? 'active' : 'pending',
      bidHistory: [],
    };
  });

  return {
    active: true,
    lotIndex: 0,
    lots,
    franchises,
    pool: scored,
    completed: false,
  };
}

export function placeUserBid(state: AuctionState, jumpIncrementLakhs?: number): AuctionState {
  const lot = state.lots[state.lotIndex];
  if (!lot || lot.status !== 'active') return state;
  const user = state.franchises.find((f) => f.isUser)!;

  const inc = jumpIncrementLakhs ?? (lot.highestBidderId ? getBidIncrementLakhs(lot.currentBidLakhs) : 0);
  const nextBid = lot.currentBidLakhs + inc;
  if (nextBid > user.purseLakhs) return state;

  const updatedLots = [...state.lots];
  updatedLots[state.lotIndex] = {
    ...lot,
    currentBidLakhs: nextBid,
    highestBidderId: user.id,
    bidHistory: [
      { franchiseName: user.name, amountLakhs: nextBid },
      ...lot.bidHistory.slice(0, 6),
    ],
  };

  return { ...state, lots: updatedLots };
}

export function triggerAiCounterBid(state: AuctionState): { state: AuctionState; didBid: boolean } {
  const lot = state.lots[state.lotIndex];
  if (!lot || lot.status !== 'active') return { state, didBid: false };

  const player = state.pool.find((p) => p.id === lot.playerId)!;
  const inc = lot.highestBidderId ? getBidIncrementLakhs(lot.currentBidLakhs) : 0;
  const nextBid = lot.currentBidLakhs + inc;

  // Higher clutch rating pushes AI willingness up noticeably!
  const clutchAggression = 0.85 + (player.clutchRating / 100) * 0.42;
  const aiCandidates = state.franchises.filter(
    (f) =>
      !f.isUser &&
      f.id !== lot.highestBidderId &&
      f.purseLakhs >= nextBid &&
      nextBid <= lot.estimatedMaxLakhs * clutchAggression
  );

  if (aiCandidates.length === 0) return { state, didBid: false };

  const bidder = aiCandidates[Math.floor((nextBid + player.clutchRating) % aiCandidates.length)];
  const updatedLots = [...state.lots];
  updatedLots[state.lotIndex] = {
    ...lot,
    currentBidLakhs: nextBid,
    highestBidderId: bidder.id,
    bidHistory: [
      { franchiseName: bidder.name, amountLakhs: nextBid },
      ...lot.bidHistory.slice(0, 6),
    ],
  };

  return { state: { ...state, lots: updatedLots }, didBid: true };
}

export function finalizeCurrentLot(
  state: AuctionState
): {
  state: AuctionState;
  soldPlayer: PlayerProfile | null;
  winner: AuctionFranchise | null;
  priceLakhs: number;
} {
  const lot = state.lots[state.lotIndex];
  if (!lot || lot.status !== 'active') {
    return { state, soldPlayer: null, winner: null, priceLakhs: 0 };
  }
  const player = state.pool.find((p) => p.id === lot.playerId)!;
  const winner = lot.highestBidderId
    ? state.franchises.find((f) => f.id === lot.highestBidderId) ?? null
    : null;

  const updatedLots = [...state.lots];
  const updatedFranchises = state.franchises.map((f) => {
    if (winner && f.id === winner.id) {
      return {
        ...f,
        purseLakhs: Math.max(0, f.purseLakhs - lot.currentBidLakhs),
        squadIds: [...f.squadIds, player.id],
      };
    }
    return f;
  });

  updatedLots[state.lotIndex] = {
    ...lot,
    status: winner ? 'sold' : 'unsold',
    soldToId: winner?.id,
    soldPriceLakhs: winner ? lot.currentBidLakhs : undefined,
  };

  const nextIdx = state.lotIndex + 1;
  const completed = nextIdx >= updatedLots.length;
  if (!completed) {
    updatedLots[nextIdx] = { ...updatedLots[nextIdx], status: 'active' };
  }

  const banner = winner
    ? `SOLD! ${player.shortName} → ${winner.shortName} for ${formatRupeesFromLakhs(lot.currentBidLakhs)}`
    : `UNSOLD: ${player.shortName}`;

  return {
    state: {
      ...state,
      lots: updatedLots,
      franchises: updatedFranchises,
      lotIndex: completed ? state.lotIndex : nextIdx,
      completed,
      active: !completed,
      lastSoldBanner: banner,
    },
    soldPlayer: winner ? player : null,
    winner,
    priceLakhs: winner ? lot.currentBidLakhs : 0,
  };
}

export function buildUserAuctionTeam(
  baseTeam: TeamData,
  auction: AuctionState
): TeamData {
  const user = auction.franchises.find((f) => f.isUser);
  if (!user || user.squadIds.length === 0) return baseTeam;

  const boughtPlayers: PlayerProfile[] = user.squadIds
    .map((id) => {
      const pl = auction.pool.find((p) => p.id === id);
      const lot = auction.lots.find((l) => l.playerId === id);
      if (!pl) return null;
      return { ...pl, marketPriceLakhs: lot?.soldPriceLakhs ?? pl.marketPriceLakhs };
    })
    .filter(Boolean) as PlayerProfile[];

  // Pad to 11 players from baseTeam if user drafted fewer than 11
  const filled = [...boughtPlayers];
  for (const bp of baseTeam.players) {
    if (filled.length >= 11) break;
    if (!filled.some((x) => x.id === bp.id)) filled.push(bp);
  }

  const roleRank: Record<PlayerProfile['role'], number> = {
    Batter: 0,
    Wicketkeeper: 1,
    'All-rounder': 2,
    Bowler: 3,
  };
  const ordered = filled
    .slice(0, 11)
    .sort((a, b) => roleRank[a.role] - roleRank[b.role] || b.battingRating - a.battingRating);

  return {
    ...baseTeam,
    players: ordered,
  };
}
