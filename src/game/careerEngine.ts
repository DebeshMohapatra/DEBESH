import {
  AI_FRANCHISE_TEMPLATES,
  BPCL_DEFAULT_RULES,
  buildUnifiedPlayerPool,
  DOMESTIC_COMPETITIONS,
  INITIAL_JOB_OFFERS,
  INTERNATIONAL_BOARDS,
  SPONSOR_DEAL_CATALOG,
  STAFF_MARKET,
} from './careerData';
import {
  AiFranchiseTeam,
  CareerNavSection,
  CareerNotification,
  CareerState,
  CommercialPhilosophy,
  CoachingPhilosophy,
  FranchiseProfile,
  FranchiseSponsorDeal,
  KitDesign,
  LeagueFixture,
  LedgerEntry,
  ManagerProfile,
  ProgressionCheckItem,
  ProgressionStage,
  RecruitmentPhilosophy,
  SponsorSlotKey,
} from './careerTypes';
import { getStadiumById } from './data';
import { formatRupeesFromLakhs, getBidIncrementLakhs } from './formatters';
import { MatchState, MediaItem, PlayerProfile, TeamData } from './types';

export const CAREER_SCHEMA_VERSION = 2;

export function addDaysIso(dateIso: string, days: number): string {
  const d = new Date(dateIso);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function recordLedgerTransaction(
  state: CareerState,
  entry: Omit<LedgerEntry, 'dateIso' | 'season'> & { dateIso?: string; season?: number }
): CareerState {
  // Strictly idempotent — never double-record the same transaction ID!
  if (state.ledger.recordedIds[entry.id]) return state;

  const full: LedgerEntry = {
    ...entry,
    dateIso: entry.dateIso ?? state.currentDateIso,
    season: entry.season ?? state.season,
  };
  const isIncome = full.amountLakhs >= 0;
  const totalIncomeLakhs = state.ledger.totalIncomeLakhs + (isIncome ? full.amountLakhs : 0);
  const totalExpenseLakhs = state.ledger.totalExpenseLakhs + (isIncome ? 0 : Math.abs(full.amountLakhs));
  const netBalanceLakhs = state.ledger.netBalanceLakhs + full.amountLakhs;

  const operatingBudgetLakhs = state.franchise.operatingBudgetLakhs + full.amountLakhs;
  const auctionBudgetLakhs =
    full.category === 'auction'
      ? Math.max(0, state.franchise.auctionBudgetLakhs + full.amountLakhs)
      : state.franchise.auctionBudgetLakhs;

  return {
    ...state,
    franchise: {
      ...state.franchise,
      operatingBudgetLakhs,
      auctionBudgetLakhs,
    },
    ledger: {
      entries: [full, ...state.ledger.entries].slice(0, 200),
      recordedIds: { ...state.ledger.recordedIds, [full.id]: true },
      totalIncomeLakhs,
      totalExpenseLakhs,
      netBalanceLakhs,
    },
  };
}

export function pushNotification(
  state: CareerState,
  title: string,
  body: string,
  severity: CareerNotification['severity'] = 'info',
  targetSection?: CareerNavSection
): CareerState {
  const n: CareerNotification = {
    id: `notif-${Date.now()}-${state.notifications.length}`,
    dateIso: state.currentDateIso,
    title,
    body,
    severity,
    targetSection,
    read: false,
  };
  return { ...state, notifications: [n, ...state.notifications].slice(0, 40) };
}

export function pushMedia(state: CareerState, item: MediaItem): CareerState {
  return { ...state, mediaFeed: [item, ...state.mediaFeed].slice(0, 40) };
}

export function getPlayerByIdFromCareer(state: CareerState, playerId: string): PlayerProfile | undefined {
  return state.playerPool.find((p) => p.id === playerId);
}

export function getSquadPlayers(state: CareerState): PlayerProfile[] {
  return state.rosterIds
    .map((id) => state.playerPool.find((p) => p.id === id))
    .filter(Boolean) as PlayerProfile[];
}

export function getSalaryCommitmentLakhs(state: CareerState): number {
  return Object.values(state.contracts)
    .filter((c) => c.franchiseId === state.franchise.id)
    .reduce((acc, c) => acc + c.annualSalaryLakhs, 0);
}

export function getStaffPayrollLakhs(state: CareerState): number {
  return state.staff.filter((s) => s.hired).reduce((acc, s) => acc + s.annualSalaryLakhs, 0);
}

export function generateRoundRobinFixtures(teams: AiFranchiseTeam[], startDateIso: string): LeagueFixture[] {
  const fixtures: LeagueFixture[] = [];
  const ids = teams.map((t) => t.id);
  const n = ids.length;
  let roundNum = 1;
  let dateCursor = startDateIso;
  // Single round-robin (7 rounds for 8 teams = 28 matches) — crisp, fast-paced season!
  const list = [...ids];
  for (let r = 0; r < n - 1; r++) {
    for (let i = 0; i < n / 2; i++) {
      const homeId = r % 2 === 0 ? list[i] : list[n - 1 - i];
      const awayId = r % 2 === 0 ? list[n - 1 - i] : list[i];
      const homeTeam = teams.find((t) => t.id === homeId)!;
      fixtures.push({
        id: `fx-s1-r${roundNum}-m${i + 1}`,
        round: roundNum,
        dateIso: dateCursor,
        homeTeamId: homeId,
        awayTeamId: awayId,
        stadiumId: homeTeam.stadiumId,
        importance: 0.72 + (roundNum / (n - 1)) * 0.22,
        stage: 'league',
        completed: false,
      });
      dateCursor = addDaysIso(dateCursor, 1);
    }
    const last = list.pop()!;
    list.splice(1, 0, last);
    roundNum++;
  }
  return fixtures;
}

export function createInitialCareerState(saveSlotId = 1): CareerState {
  const { pool, meta } = buildUnifiedPlayerPool();
  const startDateIso = '2026-03-01';

  const userTeamId = 'bpcl-user';
  const franchise: FranchiseProfile = {
    id: userTeamId,
    established: false,
    name: 'Deccan Royals',
    city: 'Pune',
    shortName: 'DCR',
    primaryColor: '#1d4ed8',
    secondaryColor: '#e2a83b',
    accentColor: '#38bdf8',
    badgeIcon: 'crown',
    stadiumId: 'wankhede',
    ownerName: 'User Ownership Group',
    boardChair: 'Meera Deshmukh',
    commercialPhilosophy: 'digital-first',
    recruitmentPhilosophy: 'balanced-value',
    objective: 'playoffs',
    initialCapitalLakhs: 12000, // ₹120.00 Cr
    operatingBudgetLakhs: 0, // populated strictly by central ledger below
    auctionBudgetLakhs: 0,
    brandValueLakhs: 18500,
    fanPopularity: 52,
    commercialReputation: 50,
    ownershipStakePct: 100,
    stadiumOwnership: 'leased',
    kit: {
      homePrimary: '#1d4ed8',
      homeSecondary: '#e2a83b',
      homeAccent: '#38bdf8',
      alternatePrimary: '#0f172a',
      alternateSecondary: '#e2a83b',
      trainingColor: '#1e293b',
      travelColor: '#172554',
      equipmentBrand: 'Indus Willow Gear',
      frontSponsorText: 'Sponsor Open',
      sleeveSponsorText: 'BPCL',
      pattern: 'chevron',
    },
    ticketPriceRupees: 1500,
    merchPriceIndex: 1.0,
    mediaRightsContractLakhs: 1800, // ₹18 Cr annual league share
  };

  const userLeagueEntry: AiFranchiseTeam = {
    id: userTeamId,
    name: franchise.name,
    shortName: franchise.shortName,
    city: franchise.city,
    ownerName: franchise.ownerName,
    primaryColor: franchise.primaryColor,
    secondaryColor: franchise.secondaryColor,
    stadiumId: franchise.stadiumId,
    budgetLakhs: 10000,
    philosophy: franchise.recruitmentPhilosophy,
    fanBase: franchise.fanPopularity,
    brandValueLakhs: franchise.brandValueLakhs,
    rivalryLevel: 70,
    squadIds: [],
    played: 0,
    won: 0,
    lost: 0,
    points: 0,
    runsFor: 0,
    oversFor: 0,
    runsAgainst: 0,
    oversAgainst: 0,
    netRunRate: 0,
    titles: 0,
    isUser: true,
  };

  const aiTeams: AiFranchiseTeam[] = AI_FRANCHISE_TEMPLATES.map((tpl) => ({
    ...tpl,
    squadIds: [],
    played: 0,
    won: 0,
    lost: 0,
    points: 0,
    runsFor: 0,
    oversFor: 0,
    runsAgainst: 0,
    oversAgainst: 0,
    netRunRate: 0,
    titles: tpl.id === 'bpcl-mum' ? 3 : tpl.id === 'bpcl-che' ? 3 : 1,
    isUser: false,
  }));

  const teams = [userLeagueEntry, ...aiTeams];
  const fixtures = generateRoundRobinFixtures(teams, '2026-04-02');

  const manager: ManagerProfile = {
    name: '',
    nationality: 'India',
    age: 34,
    background: 'tactician',
    philosophy: 'balanced',
    roleTitle: 'Franchise Head Coach & Director',
    careerTier: 'A',
    reputation: 42,
    boardConfidence: 70,
    fanSentiment: 62,
    domesticInfluence: 28,
    trophiesWon: 0,
    matchesManaged: 0,
    matchesWon: 0,
    matchesLost: 0,
  };

  const auctionLots = pool.map((pl, idx) => ({
    playerId: pl.id,
    basePriceLakhs: meta[pl.id].basePriceLakhs,
    expectedPriceLakhs: meta[pl.id].expectedPriceLakhs,
    currentBidLakhs: meta[pl.id].basePriceLakhs,
    highestBidderId: null,
    status: (idx === 0 ? 'active' : 'pending') as 'active' | 'pending',
    round: 1 as const,
    bidHistory: [],
  }));

  let state: CareerState = {
    schemaVersion: CAREER_SCHEMA_VERSION,
    saveSlotId,
    lastSavedIso: new Date().toISOString(),
    currentDateIso: startDateIso,
    season: 1,
    stage: 'FRANCHISE_SETUP',
    manager,
    franchise,
    rules: BPCL_DEFAULT_RULES,
    teams,
    fixtures,
    activeFixtureId: fixtures[0]?.id ?? null,
    domesticCompetitions: DOMESTIC_COMPETITIONS.map((d) => ({ ...d })),
    internationalBoards: INTERNATIONAL_BOARDS.map((b) => ({ ...b })),
    jobOffers: INITIAL_JOB_OFFERS.map((j) => ({ ...j })),
    staff: STAFF_MARKET.map((s) => ({ ...s })),
    playerPool: pool,
    playerMeta: meta,
    rosterIds: [],
    playingXIIds: [],
    reserveIds: [],
    captainId: null,
    viceCaptainId: null,
    leadershipIds: [],
    contracts: {},
    sponsors: {},
    ledger: {
      entries: [],
      recordedIds: {},
      totalIncomeLakhs: 0,
      totalExpenseLakhs: 0,
      netBalanceLakhs: 0,
    },
    preSeason: {
      trainingIntensity: 'balanced',
      completedActivities: {
        teamMeeting: false,
        fitnessCamp: false,
        battingCamp: false,
        bowlingCamp: false,
        fieldingDrills: false,
        practiceMatch: false,
        captainsBriefing: false,
      },
      teamMorale: 68,
      teamFitness: 78,
      teamCohesion: 42,
    },
    auction: {
      prepared: false,
      completed: false,
      unsoldRoundStarted: false,
      lotIndex: 0,
      lots: auctionLots,
    },
    tactics: {
      battingAggression: 'balanced',
      battingIntent: 'auto',
      bowlingPlan: 'line-length',
      deliveryChoice: 'auto',
      targetLine: 'auto',
      fieldPreset: 'balanced',
    },
    notifications: [],
    mediaFeed: [
      {
        id: 'news-career-open',
        type: 'newspaper',
        outlet: 'The Cricket Gazette',
        headline: 'NEW FRANCHISE ENTERS BPCL SEASON 1',
        body: 'With a ₹120 Cr capital allocation and a ₹100 Cr auction purse cap, the league awaits your brand launch, staff appointments, and mega-auction strategy.',
        tag: 'Season Launch',
        timestampLabel: startDateIso,
        tone: 'auction',
      },
    ],
    seasonHistory: [],
    activeSection: 'dashboard',
  };

  // Record opening capital & BPCL media rights distribution atomically
  state = recordLedgerTransaction(state, {
    id: 'tx-s1-initial-capital',
    category: 'capital',
    description: 'Initial Ownership Capital Allocation',
    amountLakhs: 10000, // ₹100 Cr auction purse backing
  });
  // Directly seed operating reserve (+₹20 Cr extra operating buffer)
  state = {
    ...recordLedgerTransaction(state, {
      id: 'tx-s1-operating-capital',
      category: 'media-rights',
      description: 'BPCL Season 1 Central Media Rights Advance',
      amountLakhs: 2000,
    }),
    franchise: {
      ...state.franchise,
      operatingBudgetLakhs: 12000,
      auctionBudgetLakhs: BPCL_DEFAULT_RULES.salaryCapLakhs,
    },
  };
  state = pushNotification(
    state,
    'Welcome to BPCL!',
    'Complete franchise setup, hire essential staff, sign core sponsors, and build your squad in the Auction to unlock your first match.',
    'urgent',
    'franchise'
  );
  return state;
}

export function establishFranchise(
  state: CareerState,
  input: {
    managerName: string;
    managerNationality: string;
    managerAge: number;
    managerBackground: ManagerProfile['background'];
    coachingPhilosophy: CoachingPhilosophy;
    franchiseName: string;
    city: string;
    shortName: string;
    primaryColor: string;
    secondaryColor: string;
    badgeIcon: FranchiseProfile['badgeIcon'];
    stadiumId: FranchiseProfile['stadiumId'];
    commercialPhilosophy: CommercialPhilosophy;
    recruitmentPhilosophy: RecruitmentPhilosophy;
    objective: FranchiseProfile['objective'];
  }
): CareerState {
  const abbr = input.shortName.trim().toUpperCase().slice(0, 4) || 'BPC';
  const name = input.franchiseName.trim() || 'Deccan Royals';
  const mName = input.managerName.trim() || 'Head Coach';

  const updatedTeams = state.teams.map((t) =>
    t.isUser
      ? {
          ...t,
          name,
          shortName: abbr,
          city: input.city,
          primaryColor: input.primaryColor,
          secondaryColor: input.secondaryColor,
          stadiumId: input.stadiumId,
          philosophy: input.recruitmentPhilosophy,
        }
      : t
  );
  const updatedFixtures = state.fixtures.map((fx) =>
    fx.homeTeamId === state.franchise.id ? { ...fx, stadiumId: input.stadiumId } : fx
  );

  let next: CareerState = {
    ...state,
    manager: {
      ...state.manager,
      name: mName,
      nationality: input.managerNationality,
      age: input.managerAge,
      background: input.managerBackground,
      philosophy: input.coachingPhilosophy,
    },
    franchise: {
      ...state.franchise,
      established: true,
      name,
      city: input.city,
      shortName: abbr,
      primaryColor: input.primaryColor,
      secondaryColor: input.secondaryColor,
      badgeIcon: input.badgeIcon,
      stadiumId: input.stadiumId,
      commercialPhilosophy: input.commercialPhilosophy,
      recruitmentPhilosophy: input.recruitmentPhilosophy,
      objective: input.objective,
      kit: {
        ...state.franchise.kit,
        homePrimary: input.primaryColor,
        homeSecondary: input.secondaryColor,
      },
    },
    teams: updatedTeams,
    fixtures: updatedFixtures,
    stage: state.stage === 'FRANCHISE_SETUP' ? 'AUCTION' : state.stage,
  };

  next = pushMedia(next, {
    id: `news-est-${Date.now()}`,
    type: 'newspaper',
    outlet: 'Mumbai Sporting Chronicle',
    headline: `${name.toUpperCase()} UNVEILED IN ${input.city.toUpperCase()}`,
    body: `Manager ${mName} takes charge with a ${input.coachingPhilosophy.replace(/-/g, ' ')} blueprint at ${getStadiumById(input.stadiumId).name}.`,
    tag: 'Franchise Launch',
    timestampLabel: state.currentDateIso,
    tone: 'hype',
  });
  return syncProgressionStage(next);
}

export function hireStaffMember(state: CareerState, staffId: string): CareerState {
  const target = state.staff.find((s) => s.id === staffId);
  if (!target || target.hired) return state;
  if (state.franchise.operatingBudgetLakhs < target.annualSalaryLakhs) return state;

  // Replace existing person in same role if any
  const updatedStaff = state.staff.map((s) => {
    if (s.id === staffId) return { ...s, hired: true };
    if (s.role === target.role && s.hired) return { ...s, hired: false };
    return s;
  });

  let next: CareerState = { ...state, staff: updatedStaff };
  next = recordLedgerTransaction(next, {
    id: `tx-s${state.season}-staff-${staffId}`,
    category: 'staff-salary',
    description: `Annual Contract: ${target.name} (${target.roleLabel})`,
    amountLakhs: -target.annualSalaryLakhs,
    referenceId: staffId,
  });
  return syncProgressionStage(next);
}

export function signSponsorSlot(state: CareerState, dealId: string): CareerState {
  const deal = SPONSOR_DEAL_CATALOG.find((d) => d.id === dealId);
  if (!deal) return state;
  if (state.sponsors[deal.slot]?.id === deal.id) return state;

  const updatedKit = { ...state.franchise.kit };
  if (deal.slot === 'main-jersey') updatedKit.frontSponsorText = deal.name;
  if (deal.slot === 'sleeve') updatedKit.sleeveSponsorText = deal.name;
  if (deal.slot === 'equipment') updatedKit.equipmentBrand = deal.name;

  let next: CareerState = {
    ...state,
    sponsors: { ...state.sponsors, [deal.slot]: { ...deal } },
    franchise: {
      ...state.franchise,
      kit: updatedKit,
      brandValueLakhs: state.franchise.brandValueLakhs + Math.round(deal.annualFeeLakhs * 1.4),
      commercialReputation: Math.min(100, state.franchise.commercialReputation + 4),
    },
  };

  next = recordLedgerTransaction(next, {
    id: `tx-s${state.season}-sponsor-${deal.slot}-${deal.id}`,
    category: 'sponsorship',
    description: `Sponsorship Signed: ${deal.name} (${deal.slot})`,
    amountLakhs: deal.annualFeeLakhs,
    referenceId: deal.id,
  });
  next = pushMedia(next, {
    id: `news-sp-${deal.id}-${Date.now()}`,
    type: 'newspaper',
    outlet: 'Deccan Match Times',
    headline: `${state.franchise.name} Signs ${formatRupeesFromLakhs(deal.annualFeeLakhs)} ${deal.name} Deal`,
    body: `${deal.tagline}. Performance bonus adds +₹${deal.bonusPerSixLakhs} Lakh per six and +₹${deal.bonusPerWicketLakhs} Lakh per wicket.`,
    tag: 'Commercial',
    timestampLabel: state.currentDateIso,
    tone: 'auction',
  });
  return syncProgressionStage(next);
}

export function updateKitDesign(state: CareerState, kit: Partial<KitDesign>): CareerState {
  const merged = { ...state.franchise.kit, ...kit };
  const updatedTeams = state.teams.map((t) =>
    t.isUser ? { ...t, primaryColor: merged.homePrimary, secondaryColor: merged.homeSecondary } : t
  );
  return {
    ...state,
    franchise: {
      ...state.franchise,
      primaryColor: merged.homePrimary,
      secondaryColor: merged.homeSecondary,
      kit: merged,
    },
    teams: updatedTeams,
  };
}

export function setScoutingTarget(
  state: CareerState,
  playerId: string,
  priority: 'none' | 'watch' | 'high',
  maxBidLakhs?: number
): CareerState {
  const curr = state.playerMeta[playerId];
  if (!curr) return state;
  return {
    ...state,
    playerMeta: {
      ...state.playerMeta,
      [playerId]: {
        ...curr,
        scoutingPriority: priority,
        maxBidLakhs: maxBidLakhs ?? curr.maxBidLakhs,
      },
    },
  };
}

export function markAuctionPrepared(state: CareerState): CareerState {
  return { ...state, auction: { ...state.auction, prepared: true } };
}

export function placeUserBpclBid(state: CareerState, jumpLakhs?: number): CareerState {
  const lot = state.auction.lots[state.auction.lotIndex];
  if (!lot || lot.status !== 'active') return state;
  if (state.rosterIds.length >= state.rules.maxSquadSize) return state;

  const meta = state.playerMeta[lot.playerId];
  const overseasCount = state.rosterIds.filter((id) => state.playerMeta[id]?.isOverseas).length;
  if (meta?.isOverseas && overseasCount >= state.rules.maxOverseasInSquad) return state;

  const inc = jumpLakhs ?? (lot.highestBidderId ? getBidIncrementLakhs(lot.currentBidLakhs) : 0);
  const nextBid = lot.currentBidLakhs + inc;
  if (nextBid > state.franchise.auctionBudgetLakhs) return state;

  const lots = [...state.auction.lots];
  lots[state.auction.lotIndex] = {
    ...lot,
    currentBidLakhs: nextBid,
    highestBidderId: state.franchise.id,
    bidHistory: [
      {
        teamName: state.franchise.name,
        teamColor: state.franchise.primaryColor,
        amountLakhs: nextBid,
      },
      ...lot.bidHistory.slice(0, 6),
    ],
  };

  return { ...state, auction: { ...state.auction, lots } };
}

export function runAiBpclCounterBid(state: CareerState): { state: CareerState; didBid: boolean } {
  const lot = state.auction.lots[state.auction.lotIndex];
  if (!lot || lot.status !== 'active') return { state, didBid: false };
  const player = state.playerPool.find((p) => p.id === lot.playerId)!;
  const meta = state.playerMeta[lot.playerId];
  const inc = lot.highestBidderId ? getBidIncrementLakhs(lot.currentBidLakhs) : 0;
  const nextBid = lot.currentBidLakhs + inc;

  // Different AI recruitment philosophies value players differently!
  const candidates = state.teams.filter((t) => {
    if (t.isUser || t.id === lot.highestBidderId) return false;
    if (t.budgetLakhs < nextBid || t.squadIds.length >= state.rules.maxSquadSize) return false;
    const overseas = t.squadIds.filter((id) => state.playerMeta[id]?.isOverseas).length;
    if (meta.isOverseas && overseas >= state.rules.maxOverseasInSquad) return false;

    let philosophyMult = 1.0;
    if (t.philosophy === 'star-power' && player.clutchRating >= 85) philosophyMult = 1.24;
    if (t.philosophy === 'youth-core' && meta.age <= 24) philosophyMult = 1.28;
    if (t.philosophy === 'bowling-depth' && player.role === 'Bowler') philosophyMult = 1.25;
    if (t.philosophy === 'all-rounders' && player.role === 'All-rounder') philosophyMult = 1.3;
    const maxWilling = lot.expectedPriceLakhs * (0.8 + (player.clutchRating / 100) * 0.35) * philosophyMult;
    return nextBid <= maxWilling;
  });

  if (candidates.length === 0) return { state, didBid: false };
  const bidder = candidates[(Math.round(nextBid) + player.clutchRating) % candidates.length];

  const lots = [...state.auction.lots];
  lots[state.auction.lotIndex] = {
    ...lot,
    currentBidLakhs: nextBid,
    highestBidderId: bidder.id,
    bidHistory: [
      { teamName: bidder.name, teamColor: bidder.primaryColor, amountLakhs: nextBid },
      ...lot.bidHistory.slice(0, 6),
    ],
  };

  return { state: { ...state, auction: { ...state.auction, lots } }, didBid: true };
}

function addPlayerToFranchiseSingleSource(
  state: CareerState,
  playerId: string,
  priceLakhs: number,
  acquisitionType: 'auction' | 'unsold-round' | 'free-agent' | 'academy'
): CareerState {
  if (state.rosterIds.includes(playerId)) return state;
  const player = state.playerPool.find((p) => p.id === playerId);
  if (!player) return state;

  const updatedMeta = {
    ...state.playerMeta,
    [playerId]: { ...state.playerMeta[playerId], currentOrgId: state.franchise.id },
  };
  const updatedTeams = state.teams.map((t) =>
    t.isUser ? { ...t, squadIds: [...t.squadIds, playerId] } : t
  );
  const newContract = {
    playerId,
    franchiseId: state.franchise.id,
    annualSalaryLakhs: priceLakhs,
    seasonsRemaining: 3,
    signedDateIso: state.currentDateIso,
    acquisitionType,
    finalised: false,
  };

  let next: CareerState = {
    ...state,
    rosterIds: [...state.rosterIds, playerId],
    playerMeta: updatedMeta,
    teams: updatedTeams,
    contracts: { ...state.contracts, [playerId]: newContract },
    franchise: {
      ...state.franchise,
      brandValueLakhs: state.franchise.brandValueLakhs + Math.round(updatedMeta[playerId].commercialMarketability * 6),
    },
  };

  next = recordLedgerTransaction(next, {
    id: `tx-s${state.season}-acq-${playerId}`,
    category: 'auction',
    description: `${acquisitionType === 'free-agent' ? 'Free Agent' : acquisitionType === 'academy' ? 'Academy Promo' : 'Auction Signing'}: ${player.name}`,
    amountLakhs: -priceLakhs,
    referenceId: playerId,
  });

  next = pushMedia(next, {
    id: `auc-news-${playerId}-${Date.now()}`,
    type: priceLakhs >= 800 ? 'newspaper' : 'social',
    outlet: priceLakhs >= 800 ? 'The Cricket Gazette' : 'BPCLBuzz',
    handle: priceLakhs >= 800 ? undefined : '@BPCLBuzzIN',
    headline: `${state.franchise.name} Signs ${player.shortName} for ${formatRupeesFromLakhs(priceLakhs)}`,
    body: `${updatedMeta[playerId].auctionRole} (Clutch ${player.clutchRating}/100) joins the squad under ${acquisitionType.replace('-', ' ')} rules.`,
    tag: priceLakhs >= 800 ? 'Marquee Buy' : 'Signed',
    timestampLabel: state.currentDateIso,
    tone: 'auction',
    engagement: priceLakhs >= 800 ? 'Lead Story' : '28.4K likes',
  });
  return next;
}

export function finalizeBpclAuctionLot(state: CareerState): CareerState {
  const lot = state.auction.lots[state.auction.lotIndex];
  if (!lot || lot.status !== 'active') return state;
  const player = state.playerPool.find((p) => p.id === lot.playerId)!;
  const lots = [...state.auction.lots];
  let next = state;

  if (lot.highestBidderId) {
    const winnerTeam = state.teams.find((t) => t.id === lot.highestBidderId)!;
    lots[state.auction.lotIndex] = {
      ...lot,
      status: 'sold',
      soldToId: winnerTeam.id,
      soldPriceLakhs: lot.currentBidLakhs,
    };

    if (winnerTeam.isUser) {
      next = addPlayerToFranchiseSingleSource(
        next,
        player.id,
        lot.currentBidLakhs,
        lot.round === 2 ? 'unsold-round' : 'auction'
      );
    } else {
      next = {
        ...next,
        teams: next.teams.map((t) =>
          t.id === winnerTeam.id
            ? {
                ...t,
                budgetLakhs: Math.max(0, t.budgetLakhs - lot.currentBidLakhs),
                squadIds: [...t.squadIds, player.id],
              }
            : t
        ),
        playerMeta: {
          ...next.playerMeta,
          [player.id]: { ...next.playerMeta[player.id], currentOrgId: winnerTeam.id },
        },
      };
    }
    next = {
      ...next,
      auction: {
        ...next.auction,
        lots,
        lastBanner: `SOLD! ${player.name} → ${winnerTeam.shortName} for ${formatRupeesFromLakhs(lot.currentBidLakhs)}`,
      },
    };
  } else {
    lots[state.auction.lotIndex] = { ...lot, status: 'unsold' };
    next = {
      ...next,
      auction: { ...next.auction, lots, lastBanner: `UNSOLD: ${player.name}` },
    };
  }

  // Advance to next pending lot
  const nextPending = lots.findIndex((l, i) => i > state.auction.lotIndex && l.status === 'pending');
  if (nextPending !== -1) {
    lots[nextPending] = { ...lots[nextPending], status: 'active' };
    return {
      ...next,
      auction: { ...next.auction, lots, lotIndex: nextPending, prepared: true },
    };
  }

  // Start Unsold Round 2 once if unsold players remain
  const unsoldIdx = lots.findIndex((l) => l.status === 'unsold');
  if (!next.auction.unsoldRoundStarted && unsoldIdx !== -1) {
    lots[unsoldIdx] = { ...lots[unsoldIdx], status: 'active', round: 2 };
    return {
      ...next,
      auction: {
        ...next.auction,
        lots,
        lotIndex: unsoldIdx,
        unsoldRoundStarted: true,
        lastBanner: 'Accelerated Unsold Round Started!',
      },
    };
  }

  return syncProgressionStage({
    ...next,
    auction: { ...next.auction, lots, completed: true, lastBanner: 'Mega Auction Complete!' },
  });
}

export type AutoAuctionStrategy = 'balanced' | 'star-power' | 'youth-core' | 'bowling-depth';

export interface AutoAuctionStepResult {
  state: CareerState;
  action: 'user-bid' | 'ai-bid' | 'sold' | 'unsold' | 'done';
  teamName?: string;
  amountLakhs?: number;
}

export function stepAutoAuction(
  state: CareerState,
  strategy: AutoAuctionStrategy = 'balanced'
): AutoAuctionStepResult {
  if (state.auction.completed) {
    return { state, action: 'done' };
  }
  let curr: CareerState = state.auction.prepared
    ? state
    : { ...state, auction: { ...state.auction, prepared: true } };

  const lot = curr.auction.lots[curr.auction.lotIndex];
  if (!lot || lot.status !== 'active') {
    return { state: curr, action: 'done' };
  }

  const meta = curr.playerMeta[lot.playerId];
  const pl = curr.playerPool.find((p) => p.id === lot.playerId);
  if (!meta || !pl) {
    return { state: finalizeBpclAuctionLot(curr), action: 'unsold' };
  }

  const squad = getSquadPlayers(curr);
  const needMore = curr.rosterIds.length < curr.rules.maxSquadSize;
  const belowMin = curr.rosterIds.length < curr.rules.minSquadSize;
  const overseasCount = curr.rosterIds.filter((id) => curr.playerMeta[id]?.isOverseas).length;

  const inc = lot.highestBidderId ? getBidIncrementLakhs(lot.currentBidLakhs) : 0;
  const nextBid = lot.currentBidLakhs + inc;

  // Reserve a modest cushion so we don't blow 100% of the purse on 3 superstars
  const slotsNeeded = Math.max(0, curr.rules.minSquadSize - curr.rosterIds.length);
  const reserveBufferLakhs = Math.max(0, (slotsNeeded - 1) * 40);
  const effectivePurse = Math.max(0, curr.franchise.auctionBudgetLakhs - reserveBufferLakhs);

  let stratMult = 1.0;
  let stratDesire = false;
  if (strategy === 'star-power') {
    stratMult = pl.clutchRating >= 84 ? 1.32 : 0.85;
    stratDesire = pl.clutchRating >= 84;
  } else if (strategy === 'youth-core') {
    stratMult = meta.age <= 25 || meta.isEmergingIndian ? 1.28 : 0.82;
    stratDesire = meta.age <= 25 || meta.isEmergingIndian;
  } else if (strategy === 'bowling-depth') {
    stratMult = pl.role === 'Bowler' || pl.role === 'All-rounder' ? 1.26 : 0.86;
    stratDesire = pl.role === 'Bowler';
  } else {
    stratMult = 1.06;
    stratDesire = belowMin || meta.scoutingPriority === 'high';
  }

  const wkCount = squad.filter((p) => p.role === 'Wicketkeeper').length;
  const bwlCount = squad.filter((p) => p.role === 'Bowler').length;
  const batCount = squad.filter((p) => p.role === 'Batter').length;
  const needWks = wkCount < curr.rules.minWicketkeepers;
  const needBowlers = bwlCount < curr.rules.minBowlers;
  const needBatters = batCount < curr.rules.minBatters;
  const roleCapped =
    (pl.role === 'Batter' && batCount >= curr.rules.minBatters + 1 && (needWks || needBowlers)) ||
    (pl.role === 'Wicketkeeper' && wkCount >= curr.rules.minWicketkeepers + 1 && (needBatters || needBowlers));

  const maxAutoBid = Math.max(meta.basePriceLakhs, meta.maxBidLakhs * stratMult);
  const roleNeeded =
    (needWks && pl.role === 'Wicketkeeper') ||
    (needBowlers && pl.role === 'Bowler') ||
    (needBatters && pl.role === 'Batter');

  const userCanBid =
    needMore &&
    !roleCapped &&
    lot.highestBidderId !== curr.franchise.id &&
    (!meta.isOverseas || overseasCount < curr.rules.maxOverseasInSquad) &&
    curr.franchise.auctionBudgetLakhs >= nextBid &&
    nextBid <= effectivePurse + (roleNeeded || belowMin ? 140 : 0);

  const userWantsToBid =
    userCanBid &&
    nextBid <= maxAutoBid * (roleNeeded ? 1.15 : 1.0) &&
    (meta.scoutingPriority === 'high' || roleNeeded || stratDesire || (belowMin && !roleCapped));

  // Alternate naturally: if user wants and isn't leading, let user bid OR occasionally let AI open first
  const userLeads = lot.highestBidderId === curr.franchise.id;
  if (userWantsToBid && (!userLeads && (lot.bidHistory.length % 2 === 1 || lot.bidHistory.length === 0))) {
    const next = placeUserBpclBid(curr);
    if (next.auction.lots[next.auction.lotIndex].highestBidderId === curr.franchise.id) {
      return {
        state: next,
        action: 'user-bid',
        teamName: curr.franchise.name,
        amountLakhs: next.auction.lots[next.auction.lotIndex].currentBidLakhs,
      };
    }
  }

  // Otherwise try an AI counter-bid
  const aiRes = runAiBpclCounterBid(curr);
  if (aiRes.didBid) {
    const activeAfter = aiRes.state.auction.lots[aiRes.state.auction.lotIndex];
    const leader = aiRes.state.teams.find((t) => t.id === activeAfter.highestBidderId);
    return {
      state: aiRes.state,
      action: 'ai-bid',
      teamName: leader?.name,
      amountLakhs: activeAfter.currentBidLakhs,
    };
  }

  // If no AI countered and user wants to open/re-bid right now
  if (userWantsToBid && !userLeads) {
    const next = placeUserBpclBid(curr);
    if (next.auction.lots[next.auction.lotIndex].highestBidderId === curr.franchise.id) {
      return {
        state: next,
        action: 'user-bid',
        teamName: curr.franchise.name,
        amountLakhs: next.auction.lots[next.auction.lotIndex].currentBidLakhs,
      };
    }
  }

  // Nobody else wants to bid — drop the hammer!
  const hadBidder = Boolean(lot.highestBidderId);
  const winner = lot.highestBidderId ? curr.teams.find((t) => t.id === lot.highestBidderId) : undefined;
  const finalized = finalizeBpclAuctionLot(curr);
  return {
    state: finalized,
    action: hadBidder ? 'sold' : 'unsold',
    teamName: winner?.name,
    amountLakhs: lot.currentBidLakhs,
  };
}

export function fastCompleteRemainingAuction(
  state: CareerState,
  strategy: AutoAuctionStrategy = 'balanced'
): CareerState {
  // Smartly simulates all remaining lots obeying chosen strategy, purse caps & overseas limits
  let curr: CareerState = {
    ...state,
    auction: { ...state.auction, prepared: true },
  };

  let guard = 0;
  while (!curr.auction.completed && guard < 1800) {
    guard++;
    const step = stepAutoAuction(curr, strategy);
    curr = step.state;
    if (step.action === 'done') break;
  }
  return syncProgressionStage(curr);
}

export function signFreeAgentOrAcademy(
  state: CareerState,
  playerId: string,
  kind: 'free-agent' | 'academy'
): CareerState {
  const meta = state.playerMeta[playerId];
  if (!meta || meta.currentOrgId !== 'free-agent') return state;
  if (state.rosterIds.length >= state.rules.maxSquadSize) return state;

  const overseasCount = state.rosterIds.filter((id) => state.playerMeta[id]?.isOverseas).length;
  if (meta.isOverseas && overseasCount >= state.rules.maxOverseasInSquad) return state;

  const price = kind === 'academy' ? Math.min(30, meta.basePriceLakhs) : meta.basePriceLakhs;
  if (price > state.franchise.auctionBudgetLakhs) return state;

  return syncProgressionStage(addPlayerToFranchiseSingleSource(state, playerId, price, kind));
}

function createEmergencyAcademyPlayer(
  index: number,
  role: PlayerProfile['role'],
  seed: number
): PlayerProfile {
  const id = `bpcl-emerg-${role.toLowerCase().replace(/[^a-z]/g, '')}-${seed}-${index}`;
  const firstNames = ['Rohan', 'Pranav', 'Siddharth', 'Ankit', 'Kunal', 'Manav', 'Harsh', 'Tushar', 'Deepak', 'Aryan'];
  const lastNames = ['Jadhav', 'Deshmukh', 'Nair', 'Rana', 'Yadav', 'Tiwari', 'Chauhan', 'Patil', 'Bhat', 'Verma'];
  const fn = firstNames[(seed + index * 3) % firstNames.length];
  const ln = lastNames[(seed + index * 5) % lastNames.length];
  const battingRating = role === 'Bowler' ? 42 : role === 'All-rounder' ? 62 : 66;
  const bowlingRating = role === 'Batter' || role === 'Wicketkeeper' ? 28 : role === 'All-rounder' ? 62 : 68;
  const isPace = role === 'Bowler' ? index % 2 === 0 : true;
  return {
    id,
    name: `${fn} ${ln}`,
    shortName: `${fn[0]}. ${ln}`,
    jerseyNumber: 70 + ((seed + index * 3) % 29),
    role,
    battingHand: index % 3 === 0 ? 'LHB' : 'RHB',
    bowlingStyle: role === 'Bowler' ? (isPace ? 'fast' : 'off-spin') : 'seam',
    isPace,
    isKeeper: role === 'Wicketkeeper',
    battingRating,
    powerRating: role === 'Bowler' ? 45 : 64,
    bowlingRating,
    fieldingRating: 66,
    clutchRating: 56 + ((seed + index * 7) % 14),
    battingWeaknesses: ['Short Ball', 'Inswinging Yorker'],
    bowlingWeaknesses: ['Death Pressure'],
    marketPriceLakhs: 20,
    appearance: {
      skinTone: '#b07b55',
      hairColor: '#171717',
      hairStyle: index % 2 === 0 ? 'short' : 'fade',
      heightScale: 0.99,
      buildScale: 0.98,
    },
  };
}

export function autoCompleteValidSquad(state: CareerState): CareerState {
  let curr = state;
  const freeAgents = curr.playerPool.filter((p) => curr.playerMeta[p.id]?.currentOrgId === 'free-agent');

  // Fill required roles obeying overseas & budget caps strictly
  const trySign = (predicate: (p: PlayerProfile) => boolean, maxCount: number) => {
    for (const p of freeAgents) {
      if (curr.rosterIds.length >= curr.rules.maxSquadSize) break;
      const have = getSquadPlayers(curr).filter(predicate).length;
      if (have >= maxCount) break;
      if (!predicate(p)) continue;
      curr = signFreeAgentOrAcademy(curr, p.id, curr.playerMeta[p.id].isEmergingIndian ? 'academy' : 'free-agent');
    }
  };

  trySign((p) => p.role === 'Wicketkeeper', curr.rules.minWicketkeepers);
  trySign((p) => p.role === 'Batter', curr.rules.minBatters);
  trySign((p) => p.role === 'Bowler', curr.rules.minBowlers);
  trySign(() => true, curr.rules.minSquadSize);

  // Emergency domestic academy call-up fallback so a player can NEVER soft-lock
  // if free agents are exhausted or purse cannot cover market minimums.
  let emergencyIdx = 0;
  const ensureEmergencyRole = (role: PlayerProfile['role'], minCount: number) => {
    while (
      curr.rosterIds.length < curr.rules.maxSquadSize &&
      getSquadPlayers(curr).filter((p) => p.role === role).length < minCount
    ) {
      const p = createEmergencyAcademyPlayer(emergencyIdx++, role, curr.playerPool.length + curr.season * 17);
      const auctionRole =
        role === 'Wicketkeeper'
          ? 'Wicketkeeper'
          : role === 'Batter'
            ? 'Top-Order Batter'
            : role === 'Bowler'
              ? p.bowlingStyle === 'off-spin'
                ? 'Spinner'
                : 'Fast Bowler'
              : 'All-rounder';
      const added: CareerState = {
        ...curr,
        playerPool: [...curr.playerPool, p],
        playerMeta: {
          ...curr.playerMeta,
          [p.id]: {
            playerId: p.id,
            age: 19 + (emergencyIdx % 4),
            nationality: 'India',
            isOverseas: false,
            isEmergingIndian: true,
            auctionRole,
            formatSuitability: { t20: 66, odi: 62, test: 54 },
            potential: 78,
            form: 65,
            fitness: 92,
            injuryStatus: 'fit',
            injuryDaysLeft: 0,
            basePriceLakhs: 0,
            expectedPriceLakhs: 20,
            contractExpectationLakhs: 15,
            commercialMarketability: 35,
            personalEndorsementLakhs: 5,
            personalWealthLakhs: 18,
            agentName: 'Domestic Academy Pool',
            commercialReputation: 38,
            scoutingPriority: 'none',
            maxBidLakhs: 20,
            currentOrgId: 'free-agent',
            careerStats: { matches: 0, runs: 0, wickets: 0, fifties: 0, hundreds: 0, highScore: 0, bestBowling: '0/0' },
          },
        },
      };
      curr = addPlayerToFranchiseSingleSource(added, p.id, 0, 'academy');
    }
  };

  ensureEmergencyRole('Wicketkeeper', curr.rules.minWicketkeepers);
  ensureEmergencyRole('Batter', curr.rules.minBatters);
  ensureEmergencyRole('Bowler', curr.rules.minBowlers);
  while (curr.rosterIds.length < curr.rules.minSquadSize) {
    ensureEmergencyRole('All-rounder', getSquadPlayers(curr).filter((p) => p.role === 'All-rounder').length + 1);
  }

  return autoSelectXIAndLeadership(syncProgressionStage(curr));
}

export function autoSelectXIAndLeadership(state: CareerState): CareerState {
  const squad = getSquadPlayers(state);
  const roleRank: Record<PlayerProfile['role'], number> = {
    Batter: 0,
    Wicketkeeper: 1,
    'All-rounder': 2,
    Bowler: 3,
  };
  const selectedXI: PlayerProfile[] = [];
  let overseasUsed = 0;

  const tryPick = (pl: PlayerProfile) => {
    if (selectedXI.length >= state.rules.playingXISize) return;
    if (selectedXI.some((x) => x.id === pl.id)) return;
    const isOv = state.playerMeta[pl.id]?.isOverseas;
    if (isOv && overseasUsed >= state.rules.maxOverseasInXI) return;
    selectedXI.push(pl);
    if (isOv) overseasUsed++;
  };

  const sortedByOverall = [...squad].sort(
    (a, b) => Math.max(b.battingRating, b.bowlingRating) - Math.max(a.battingRating, a.bowlingRating)
  );
  // Guarantee 1 keeper + 4 batters/allrounders + 4 bowlers
  sortedByOverall.filter((p) => p.role === 'Wicketkeeper').slice(0, 1).forEach(tryPick);
  sortedByOverall.filter((p) => p.role === 'Batter').slice(0, 4).forEach(tryPick);
  sortedByOverall.filter((p) => p.role === 'Bowler').slice(0, 4).forEach(tryPick);
  sortedByOverall.forEach(tryPick);

  selectedXI.sort((a, b) => roleRank[a.role] - roleRank[b.role] || b.battingRating - a.battingRating);
  const xiIds = selectedXI.map((p) => p.id);
  const reserveIds = state.rosterIds.filter((id) => !xiIds.includes(id));

  const captainId =
    state.captainId && xiIds.includes(state.captainId)
      ? state.captainId
      : [...selectedXI].sort((a, b) => b.clutchRating - a.clutchRating)[0]?.id ?? null;
  const viceCaptainId =
    state.viceCaptainId && xiIds.includes(state.viceCaptainId) && state.viceCaptainId !== captainId
      ? state.viceCaptainId
      : selectedXI.find((p) => p.id !== captainId)?.id ?? null;

  const leadershipIds = [captainId, viceCaptainId, selectedXI[2]?.id].filter(Boolean) as string[];
  return syncProgressionStage({
    ...state,
    playingXIIds: xiIds,
    reserveIds,
    captainId,
    viceCaptainId,
    leadershipIds,
  });
}

export function togglePlayerInXI(state: CareerState, playerId: string): CareerState {
  if (!state.rosterIds.includes(playerId)) return state;
  const inXI = state.playingXIIds.includes(playerId);
  if (inXI) {
    const nextXI = state.playingXIIds.filter((id) => id !== playerId);
    let captainId = state.captainId;
    let viceCaptainId = state.viceCaptainId;
    if (captainId === playerId) {
      const candidateVC = viceCaptainId && nextXI.includes(viceCaptainId) ? viceCaptainId : null;
      const fallback = nextXI
        .map((id) => state.playerPool.find((p) => p.id === id))
        .filter((p): p is PlayerProfile => Boolean(p))
        .sort((a, b) => b.clutchRating - a.clutchRating)[0]?.id ?? null;
      captainId = candidateVC ?? fallback;
    }
    if (viceCaptainId === playerId || viceCaptainId === captainId) {
      viceCaptainId = nextXI.find((id) => id !== captainId) ?? null;
    }
    const leadershipIds = [captainId, viceCaptainId].filter(Boolean) as string[];
    return syncProgressionStage({
      ...state,
      playingXIIds: nextXI,
      reserveIds: [...state.reserveIds.filter((id) => id !== playerId), playerId],
      captainId,
      viceCaptainId,
      leadershipIds,
    });
  }
  if (state.playingXIIds.length >= state.rules.playingXISize) return state;
  const ovCount = state.playingXIIds.filter((id) => state.playerMeta[id]?.isOverseas).length;
  if (state.playerMeta[playerId]?.isOverseas && ovCount >= state.rules.maxOverseasInXI) return state;
  const nextXI = [...state.playingXIIds, playerId];
  const captainId = state.captainId && nextXI.includes(state.captainId) ? state.captainId : playerId;
  const viceCaptainId =
    state.viceCaptainId && nextXI.includes(state.viceCaptainId) && state.viceCaptainId !== captainId
      ? state.viceCaptainId
      : nextXI.find((id) => id !== captainId) ?? null;
  const leadershipIds = [captainId, viceCaptainId].filter(Boolean) as string[];
  return syncProgressionStage({
    ...state,
    playingXIIds: nextXI,
    reserveIds: state.reserveIds.filter((id) => id !== playerId),
    captainId,
    viceCaptainId,
    leadershipIds,
  });
}

export function setLeadershipGroup(
  state: CareerState,
  captainId: string | null,
  viceCaptainId: string | null
): CareerState {
  const cleanVC =
    viceCaptainId && viceCaptainId !== captainId
      ? viceCaptainId
      : state.playingXIIds.find((id) => id !== captainId) ?? null;
  const leadershipIds = [captainId, cleanVC].filter(Boolean) as string[];
  return syncProgressionStage({ ...state, captainId, viceCaptainId: cleanVC, leadershipIds });
}

export function finaliseContractsAndRegister(state: CareerState): CareerState {
  const updatedContracts = { ...state.contracts };
  for (const id of state.rosterIds) {
    if (updatedContracts[id]) {
      updatedContracts[id] = { ...updatedContracts[id], finalised: true };
    }
  }
  return syncProgressionStage({ ...state, contracts: updatedContracts });
}

export function runPreSeasonActivity(
  state: CareerState,
  activity: keyof CareerState['preSeason']['completedActivities']
): CareerState {
  const intensity = state.preSeason.trainingIntensity;
  const fitDelta = intensity === 'intense' ? 6 : intensity === 'balanced' ? 4 : 2;
  const moraleDelta = activity === 'teamMeeting' || activity === 'captainsBriefing' ? 6 : 3;
  const cohesionDelta = 5;

  const practiceResultText =
    activity === 'practiceMatch'
      ? `${state.franchise.name} XI posted 178/5 in 20 ov & defended by 14 runs in the intra-squad warm-up.`
      : state.preSeason.practiceResultText;

  // Apply real player form/fitness deltas
  const updatedMeta = { ...state.playerMeta };
  for (const id of state.rosterIds) {
    const m = updatedMeta[id];
    if (!m) continue;
    updatedMeta[id] = {
      ...m,
      fitness: Math.min(100, m.fitness + (activity === 'fitnessCamp' ? fitDelta + 3 : 1)),
      form: Math.min(100, m.form + (activity === 'battingCamp' || activity === 'bowlingCamp' || activity === 'practiceMatch' ? 4 : 1)),
    };
  }

  let next: CareerState = {
    ...state,
    playerMeta: updatedMeta,
    currentDateIso: addDaysIso(state.currentDateIso, 2),
    preSeason: {
      ...state.preSeason,
      completedActivities: { ...state.preSeason.completedActivities, [activity]: true },
      teamFitness: Math.min(100, state.preSeason.teamFitness + fitDelta),
      teamMorale: Math.min(100, state.preSeason.teamMorale + moraleDelta),
      teamCohesion: Math.min(100, state.preSeason.teamCohesion + cohesionDelta),
      practiceResultText,
    },
  };
  return syncProgressionStage(next);
}

export function completeAllPreSeasonQuick(state: CareerState): CareerState {
  const acts: (keyof CareerState['preSeason']['completedActivities'])[] = [
    'teamMeeting',
    'fitnessCamp',
    'battingCamp',
    'bowlingCamp',
    'fieldingDrills',
    'practiceMatch',
    'captainsBriefing',
  ];
  let curr = state;
  for (const a of acts) {
    if (!curr.preSeason.completedActivities[a]) curr = runPreSeasonActivity(curr, a);
  }
  return syncProgressionStage(curr);
}

export function evaluateProgressionChecks(state: CareerState): ProgressionCheckItem[] {
  const squad = getSquadPlayers(state);
  const wkCount = squad.filter((p) => p.role === 'Wicketkeeper').length;
  const bowlCount = squad.filter((p) => p.role === 'Bowler').length;
  const batCount = squad.filter((p) => p.role === 'Batter').length;
  const overseasSquad = squad.filter((p) => state.playerMeta[p.id]?.isOverseas).length;
  const overseasXI = state.playingXIIds.filter((id) => state.playerMeta[id]?.isOverseas).length;
  const essentialStaffHired =
    state.staff.some((s) => s.role === 'head-coach' && s.hired) &&
    state.staff.some((s) => s.role === 'batting-coach' && s.hired) &&
    state.staff.some((s) => s.role === 'bowling-coach' && s.hired) &&
    state.staff.some((s) => s.role === 'physio' && s.hired);
  const coreSponsorsSigned = Boolean(state.sponsors['main-jersey'] && state.sponsors['kit-manufacturer']);
  const contractsFinalised =
    state.rosterIds.length >= state.rules.minSquadSize &&
    state.rosterIds.every((id) => state.contracts[id]?.finalised);
  const preSeasonDone = Object.values(state.preSeason.completedActivities).filter(Boolean).length >= 5;

  return [
    {
      id: 'chk-franchise',
      label: 'Create Manager & Franchise Identity',
      description: 'Choose manager name, franchise brand, colors, city & stadium.',
      passed: state.franchise.established && state.manager.name.trim().length > 0,
      targetSection: 'franchise',
      requiredForStage: 'FRANCHISE_SETUP',
    },
    {
      id: 'chk-sponsors',
      label: 'Sign Core Sponsorships',
      description: 'Sign Main Jersey Front and Kit Manufacturer sponsors.',
      passed: coreSponsorsSigned,
      targetSection: 'sponsorship',
      requiredForStage: 'FRANCHISE_SETUP',
    },
    {
      id: 'chk-staff',
      label: 'Hire Essential Coaching Staff',
      description: 'Appoint Head Coach, Batting Coach, Bowling Coach & Physio.',
      passed: essentialStaffHired,
      targetSection: 'staff',
      requiredForStage: 'FRANCHISE_SETUP',
    },
    {
      id: 'chk-auction',
      label: 'Complete Mega Auction',
      description: 'Participate in and finish the BPCL player auction.',
      passed: state.auction.completed,
      targetSection: 'auction',
      requiredForStage: 'AUCTION',
    },
    {
      id: 'chk-squad-size',
      label: `Build Valid Squad (${state.rosterIds.length}/${state.rules.minSquadSize}–${state.rules.maxSquadSize})`,
      description: `Requires ${state.rules.minWicketkeepers} WK, ${state.rules.minBatters} BAT, ${state.rules.minBowlers} BOWL, max ${state.rules.maxOverseasInSquad} overseas.`,
      passed:
        squad.length >= state.rules.minSquadSize &&
        squad.length <= state.rules.maxSquadSize &&
        wkCount >= state.rules.minWicketkeepers &&
        bowlCount >= state.rules.minBowlers &&
        batCount >= state.rules.minBatters &&
        overseasSquad <= state.rules.maxOverseasInSquad,
      targetSection: 'squad',
      requiredForStage: 'SQUAD_BUILDING',
    },
    {
      id: 'chk-leadership-xi',
      label: `Set Playing XI (${state.playingXIIds.length}/${state.rules.playingXISize}) & Captain`,
      description: `Select ${state.rules.playingXISize} starters (max ${state.rules.maxOverseasInXI} overseas), ${state.rules.minReserves}+ reserves & Captain.`,
      passed:
        state.playingXIIds.length === state.rules.playingXISize &&
        state.reserveIds.length >= state.rules.minReserves &&
        overseasXI <= state.rules.maxOverseasInXI &&
        Boolean(state.captainId),
      targetSection: 'squad',
      requiredForStage: 'CONTRACT_FINALISATION',
    },
    {
      id: 'chk-contracts',
      label: 'Finalise Contracts & Register Squad',
      description: 'Confirm salary commitments within purse cap and register BPCL squad.',
      passed: contractsFinalised && getSalaryCommitmentLakhs(state) <= state.rules.salaryCapLakhs,
      targetSection: 'squad',
      requiredForStage: 'TEAM_REGISTRATION',
    },
    {
      id: 'chk-preseason',
      label: 'Complete Pre-Season Camp (5/7 Drills)',
      description: 'Prepare squad fitness, tactics, practice match & captain briefing.',
      passed: preSeasonDone,
      targetSection: 'training',
      requiredForStage: 'PRE_SEASON',
    },
  ];
}

export function canPlayCompetitiveMatch(state: CareerState): {
  unlocked: boolean;
  incomplete: ProgressionCheckItem[];
} {
  const checks = evaluateProgressionChecks(state);
  const incomplete = checks.filter((c) => !c.passed);
  return { unlocked: incomplete.length === 0, incomplete };
}

export function syncProgressionStage(state: CareerState): CareerState {
  const checks = evaluateProgressionChecks(state);
  const byId = Object.fromEntries(checks.map((c) => [c.id, c.passed]));
  let stage: ProgressionStage = 'FRANCHISE_SETUP';

  if (byId['chk-franchise'] && byId['chk-sponsors'] && byId['chk-staff']) stage = 'AUCTION';
  if (stage === 'AUCTION' && byId['chk-auction']) stage = 'SQUAD_BUILDING';
  if (stage === 'SQUAD_BUILDING' && byId['chk-squad-size']) stage = 'CONTRACT_FINALISATION';
  if (stage === 'CONTRACT_FINALISATION' && byId['chk-leadership-xi']) stage = 'TEAM_REGISTRATION';
  if (stage === 'TEAM_REGISTRATION' && byId['chk-contracts']) stage = 'PRE_SEASON';
  if (stage === 'PRE_SEASON' && byId['chk-preseason']) stage = 'MATCH_UNLOCKED';

  return { ...state, stage };
}

export function buildUserTeamDataForMatch(state: CareerState): TeamData {
  const players = state.playingXIIds
    .map((id) => state.playerPool.find((p) => p.id === id))
    .filter(Boolean) as PlayerProfile[];

  const finalPlayers = players.length >= 11 ? players : state.playerPool.slice(0, 11);
  return {
    id: 'ind', // maps cleanly into MatchScene / MatchState homeSlot without rewriting 3D textures
    name: state.franchise.name,
    shortName: state.franchise.shortName,
    primaryColor: state.franchise.kit.homePrimary,
    secondaryColor: state.franchise.kit.homeSecondary,
    accentColor: state.franchise.kit.homeAccent,
    helmetColor: state.franchise.kit.homePrimary,
    padColor: state.franchise.kit.homeSecondary,
    flagColors: [state.franchise.kit.homePrimary, '#ffffff', state.franchise.kit.homeSecondary],
    popularity: Math.max(0.55, state.franchise.fanPopularity / 100),
    players: finalPlayers.map((pl) => ({
      ...pl,
      isCaptain: pl.id === state.captainId,
    })),
  };
}

export function buildOpponentTeamDataForMatch(state: CareerState, opponentId: string): TeamData {
  const team = state.teams.find((t) => t.id === opponentId) ?? state.teams[1];
  const userRosterSet = new Set(state.rosterIds);
  const squad = team.squadIds
    .filter((id) => !userRosterSet.has(id))
    .map((id) => state.playerPool.find((p) => p.id === id))
    .filter(Boolean) as PlayerProfile[];
  const poolFill =
    squad.length >= 11
      ? squad
      : [
          ...squad,
          ...state.playerPool.filter(
            (p) => !userRosterSet.has(p.id) && !squad.some((s) => s.id === p.id)
          ),
        ];

  return {
    id: 'aus',
    name: team.name,
    shortName: team.shortName,
    primaryColor: team.primaryColor,
    secondaryColor: team.secondaryColor,
    accentColor: team.secondaryColor,
    helmetColor: team.primaryColor,
    padColor: team.secondaryColor,
    flagColors: [team.primaryColor, '#ffffff', team.secondaryColor],
    popularity: Math.max(0.55, team.fanBase / 100),
    players: poolFill.slice(0, 11),
  };
}

export function computeProjectedMatchTicketLakhs(state: CareerState, opponentId: string): number {
  const opp = state.teams.find((t) => t.id === opponentId);
  const cap = getStadiumById(state.franchise.stadiumId).capacity;
  const priceFactor = Math.max(0.45, Math.min(1.2, 1.35 - (state.franchise.ticketPriceRupees - 800) / 3600));
  const pop = ((state.franchise.fanPopularity + (opp?.fanBase ?? 75)) / 200) * priceFactor;
  const att = Math.round(cap * Math.min(0.98, Math.max(0.32, pop)));
  return Math.round((att * state.franchise.ticketPriceRupees) / 100000);
}

export function simulateAiRoundFixtures(state: CareerState, round: number): CareerState {
  const updatedFixtures = [...state.fixtures];
  const teamMap = Object.fromEntries(state.teams.map((t) => [t.id, { ...t }]));

  for (let i = 0; i < updatedFixtures.length; i++) {
    const fx = updatedFixtures[i];
    if (fx.round !== round || fx.completed) continue;
    if (fx.homeTeamId === state.franchise.id || fx.awayTeamId === state.franchise.id) continue;

    const homeRuns = 135 + Math.floor(((i * 37 + state.season * 13 + round * 19) % 52));
    const awayRuns = 128 + Math.floor(((i * 29 + state.season * 7 + round * 23) % 58));
    const homeWon = homeRuns >= awayRuns;
    const winnerId = homeWon ? fx.homeTeamId : fx.awayTeamId;
    const margin = Math.abs(homeRuns - awayRuns);

    updatedFixtures[i] = {
      ...fx,
      completed: true,
      winnerId,
      homeScoreText: `${homeRuns}/6`,
      awayScoreText: `${awayRuns}/8`,
      resultText: `${teamMap[winnerId].shortName} won by ${margin === 0 ? 'Super Over' : `${margin} runs`}`,
    };

    const ht = teamMap[fx.homeTeamId];
    const at = teamMap[fx.awayTeamId];
    const matchOvers = state.rules.oversPerMatch;
    ht.played++;
    at.played++;
    ht.runsFor += homeRuns;
    ht.oversFor += matchOvers;
    ht.runsAgainst += awayRuns;
    ht.oversAgainst += matchOvers;
    at.runsFor += awayRuns;
    at.oversFor += matchOvers;
    at.runsAgainst += homeRuns;
    at.oversAgainst += matchOvers;
    if (homeWon) {
      ht.won++;
      ht.points += 2;
      at.lost++;
    } else {
      at.won++;
      at.points += 2;
      ht.lost++;
    }
    ht.netRunRate = Number((ht.runsFor / Math.max(1, ht.oversFor) - ht.runsAgainst / Math.max(1, ht.oversAgainst)).toFixed(2));
    at.netRunRate = Number((at.runsFor / Math.max(1, at.oversFor) - at.runsAgainst / Math.max(1, at.oversAgainst)).toFixed(2));
  }

  return { ...state, fixtures: updatedFixtures, teams: Object.values(teamMap) };
}

export function applyMatchOutcomeToCareer(
  state: CareerState,
  match: MatchState,
  fixtureId: string
): CareerState {
  const fx = state.fixtures.find((f) => f.id === fixtureId);
  if (!fx || fx.completed) return state;

  const isTie = match.winnerTeamId === null;
  const userWon = match.winnerTeamId === 'ind';
  const oppWon = !isTie && !userWon;
  const opponentId = fx.homeTeamId === state.franchise.id ? fx.awayTeamId : fx.homeTeamId;
  const oppTeam = state.teams.find((t) => t.id === opponentId)!;

  const userInn = match.innings[0].battingTeamId === 'ind' ? match.innings[0] : match.innings[1];
  const oppInn = match.innings[0].battingTeamId === 'ind' ? match.innings[1] : match.innings[0];
  const uRuns = userInn?.runs ?? 0;
  const oRuns = oppInn?.runs ?? 0;

  let next: CareerState = {
    ...state,
    currentDateIso: addDaysIso(state.currentDateIso, 3),
    fixtures: state.fixtures.map((f) =>
      f.id === fixtureId
        ? {
            ...f,
            completed: true,
            winnerId: isTie ? undefined : userWon ? state.franchise.id : opponentId,
            resultText: match.resultText ?? (isTie ? 'Match Tied' : 'Match Complete'),
            homeScoreText: `${fx.homeTeamId === state.franchise.id ? uRuns : oRuns}/${(fx.homeTeamId === state.franchise.id ? userInn : oppInn)?.wickets ?? 0}`,
            awayScoreText: `${fx.awayTeamId === state.franchise.id ? uRuns : oRuns}/${(fx.awayTeamId === state.franchise.id ? userInn : oppInn)?.wickets ?? 0}`,
          }
        : f
    ),
    teams: state.teams.map((t) => {
      if (t.id === state.franchise.id) {
        const won = t.won + (userWon ? 1 : 0);
        const lost = t.lost + (oppWon ? 1 : 0);
        const rf = t.runsFor + uRuns;
        const ofr = t.oversFor + state.rules.oversPerMatch;
        const ra = t.runsAgainst + oRuns;
        const oa = t.oversAgainst + state.rules.oversPerMatch;
        return {
          ...t,
          played: t.played + 1,
          won,
          lost,
          points: t.points + (userWon ? 2 : isTie ? 1 : 0),
          runsFor: rf,
          oversFor: ofr,
          runsAgainst: ra,
          oversAgainst: oa,
          netRunRate: Number((rf / Math.max(1, ofr) - ra / Math.max(1, oa)).toFixed(2)),
        };
      }
      if (t.id === opponentId) {
        const won = t.won + (oppWon ? 1 : 0);
        const lost = t.lost + (userWon ? 1 : 0);
        const rf = t.runsFor + oRuns;
        const ofr = t.oversFor + state.rules.oversPerMatch;
        const ra = t.runsAgainst + uRuns;
        const oa = t.oversAgainst + state.rules.oversPerMatch;
        return {
          ...t,
          played: t.played + 1,
          won,
          lost,
          points: t.points + (oppWon ? 2 : isTie ? 1 : 0),
          runsFor: rf,
          oversFor: ofr,
          runsAgainst: ra,
          oversAgainst: oa,
          netRunRate: Number((rf / Math.max(1, ofr) - ra / Math.max(1, oa)).toFixed(2)),
        };
      }
      return t;
    }),
  };

  // Single-source-of-truth match revenue ledger entries
  const ticketRev = computeProjectedMatchTicketLakhs(state, opponentId);
  const merchRev = Math.round(
    (state.franchise.fanPopularity * 1.6 * state.franchise.merchPriceIndex) + (userWon ? 35 : 8)
  );
  const sponsorBonus = Math.round(
    match.sponsorEarningsLakhs +
      (userWon
        ? Object.values(state.sponsors).reduce((a, s) => a + (s?.bonusPerWinLakhs ?? 0), 0)
        : 0)
  );
  const travelCost = fx.awayTeamId === state.franchise.id ? -38 : -12;

  next = recordLedgerTransaction(next, {
    id: `tx-fx-${fixtureId}-ticket`,
    category: 'ticketing',
    description: `Gate Receipts vs ${oppTeam.shortName}`,
    amountLakhs: ticketRev,
    referenceId: fixtureId,
  });
  next = recordLedgerTransaction(next, {
    id: `tx-fx-${fixtureId}-merch`,
    category: 'merchandise',
    description: `Matchday Merchandise vs ${oppTeam.shortName}`,
    amountLakhs: merchRev,
    referenceId: fixtureId,
  });
  if (sponsorBonus > 0) {
    next = recordLedgerTransaction(next, {
      id: `tx-fx-${fixtureId}-sponsor-bonus`,
      category: 'sponsorship',
      description: `Sponsor Match Bonuses vs ${oppTeam.shortName}`,
      amountLakhs: sponsorBonus,
      referenceId: fixtureId,
    });
  }
  next = recordLedgerTransaction(next, {
    id: `tx-fx-${fixtureId}-travel`,
    category: 'travel',
    description: `Matchday Logistics & Travel (${oppTeam.shortName})`,
    amountLakhs: travelCost,
    referenceId: fixtureId,
  });

  // Update career player stats & form
  const updatedMeta = { ...next.playerMeta };
  if (userInn) {
    for (const bl of Object.values(userInn.battingCard)) {
      if (updatedMeta[bl.playerId]) {
        const m = updatedMeta[bl.playerId];
        updatedMeta[bl.playerId] = {
          ...m,
          form: Math.min(100, Math.max(30, m.form + (bl.runs >= 30 ? 6 : bl.runs === 0 ? -3 : 1))),
          fitness: Math.max(55, m.fitness - 3),
          careerStats: {
            ...m.careerStats,
            matches: m.careerStats.matches + 1,
            runs: m.careerStats.runs + bl.runs,
            fifties: m.careerStats.fifties + (bl.runs >= 50 && bl.runs < 100 ? 1 : 0),
            hundreds: m.careerStats.hundreds + (bl.runs >= 100 ? 1 : 0),
            highScore: Math.max(m.careerStats.highScore, bl.runs),
          },
        };
      }
    }
  }
  if (oppInn) {
    for (const bw of Object.values(oppInn.bowlingCard)) {
      if (updatedMeta[bw.playerId] && bw.balls > 0) {
        const m = updatedMeta[bw.playerId];
        updatedMeta[bw.playerId] = {
          ...m,
          form: Math.min(100, Math.max(30, m.form + (bw.wickets >= 2 ? 7 : 0))),
          fitness: Math.max(55, m.fitness - 4),
          careerStats: {
            ...m.careerStats,
            wickets: m.careerStats.wickets + bw.wickets,
          },
        };
      }
    }
  }

  const nextRep = Math.min(100, Math.max(20, next.manager.reputation + (userWon ? 5 : isTie ? 1 : -1)));
  const careerTier =
    nextRep >= 84 ? 'E' : nextRep >= 72 ? 'D' : nextRep >= 58 ? 'C' : nextRep >= 48 ? 'B' : 'A';
  const potmPlayer = match.playerOfTheMatchId
    ? next.playerPool.find((p) => p.id === match.playerOfTheMatchId)
    : undefined;

  next = {
    ...next,
    playerMeta: updatedMeta,
    manager: {
      ...next.manager,
      reputation: nextRep,
      careerTier,
      boardConfidence: Math.min(100, Math.max(20, next.manager.boardConfidence + (userWon ? 6 : isTie ? 1 : -3))),
      fanSentiment: Math.min(100, Math.max(25, next.manager.fanSentiment + (userWon ? 7 : isTie ? 2 : -2))),
      domesticInfluence: Math.min(100, Math.max(0, next.manager.domesticInfluence + (userWon ? 4 : isTie ? 2 : 1))),
      matchesManaged: next.manager.matchesManaged + 1,
      matchesWon: next.manager.matchesWon + (userWon ? 1 : 0),
      matchesLost: next.manager.matchesLost + (oppWon ? 1 : 0),
    },
    franchise: {
      ...next.franchise,
      fanPopularity: Math.min(100, next.franchise.fanPopularity + (userWon ? 3 : isTie ? 1 : 0)),
      brandValueLakhs: next.franchise.brandValueLakhs + (userWon ? 320 : isTie ? 150 : 60),
    },
    mediaFeed: [...match.mediaFeed, ...next.mediaFeed].slice(0, 40),
    lastMatchSummary: {
      fixtureId,
      opponentName: oppTeam.name,
      resultText: match.resultText ?? (isTie ? 'Match Tied' : 'Match Complete'),
      userWon,
      matchRevenueLakhs: ticketRev + merchRev + sponsorBonus + travelCost,
      playerOfMatch: potmPlayer?.name ?? match.playerOfTheMatchId ?? 'Star Performer',
    },
  };

  // Simulate rest of this round AI vs AI
  next = simulateAiRoundFixtures(next, fx.round);

  // Pick next unplayed user fixture
  const nextUserFx = next.fixtures.find(
    (f) => !f.completed && (f.homeTeamId === next.franchise.id || f.awayTeamId === next.franchise.id)
  );
  next = { ...next, activeFixtureId: nextUserFx?.id ?? null };

  // Roll season if all user fixtures done!
  if (!nextUserFx) {
    next = completeSeasonAndRollover(next);
  }
  return next;
}

export function completeSeasonAndRollover(state: CareerState): CareerState {
  const sorted = [...state.teams].sort((a, b) => b.points - a.points || b.netRunRate - a.netRunRate);
  const champ = sorted[0];
  const userPos = sorted.findIndex((t) => t.isUser) + 1;
  const userTeam = sorted.find((t) => t.isUser)!;
  const prizeLakhs = userPos === 1 ? 2000 : userPos === 2 ? 1200 : userPos <= 4 ? 650 : 250;

  let next = recordLedgerTransaction(state, {
    id: `tx-s${state.season}-prize`,
    category: 'prize-money',
    description: `BPCL Season ${state.season} Prize Money (Finish #${userPos})`,
    amountLakhs: prizeLakhs,
  });

  const nextSeason = state.season + 1;
  const resetTeams = state.teams.map((t) => ({
    ...t,
    played: 0,
    won: 0,
    lost: 0,
    points: 0,
    runsFor: 0,
    oversFor: 0,
    runsAgainst: 0,
    oversAgainst: 0,
    netRunRate: 0,
    titles: t.id === champ.id ? t.titles + 1 : t.titles,
  }));
  const newFixtures = generateRoundRobinFixtures(resetTeams, `${2026 + state.season}-04-02`);

  next = {
    ...next,
    season: nextSeason,
    teams: resetTeams,
    fixtures: newFixtures,
    activeFixtureId: newFixtures[0]?.id ?? null,
    manager: {
      ...next.manager,
      trophiesWon: next.manager.trophiesWon + (userPos === 1 ? 1 : 0),
      reputation: Math.min(100, next.manager.reputation + (userPos === 1 ? 14 : userPos <= 4 ? 6 : 1)),
    },
    seasonHistory: [
      {
        season: state.season,
        championName: champ.name,
        userFinishPos: userPos,
        userPoints: userTeam.points,
        netProfitLakhs: next.ledger.netBalanceLakhs,
        topRunScorer: state.playerPool[0]?.shortName ?? '—',
        topWicketTaker: state.playerPool[state.playerPool.length - 1]?.shortName ?? '—',
      },
      ...next.seasonHistory,
    ],
  };

  next = pushNotification(
    next,
    `Season ${state.season} Complete — Finish #${userPos}!`,
    `${champ.name} lifted the trophy. Prize payout ${formatRupeesFromLakhs(prizeLakhs)} posted to ledger. Season ${nextSeason} fixtures generated!`,
    userPos === 1 ? 'success' : 'info',
    'history'
  );
  return next;
}
