import { TEAM_LIST } from './data';
import { computeBasePriceLakhs, computeEstimatedAuctionValueLakhs } from './formatters';
import {
  AiFranchiseTeam,
  AuctionRoleCategory,
  CareerJobOffer,
  DomesticCompetition,
  ExtendedPlayerMeta,
  FranchiseSponsorDeal,
  InternationalBoard,
  LeagueRules,
  SponsorSlotKey,
  StaffMember,
} from './careerTypes';
import { PlayerProfile, StadiumId } from './types';

export const BPCL_DEFAULT_RULES: LeagueRules = {
  leagueName: 'Bharat Premier Cricket League',
  shortName: 'BPCL',
  minSquadSize: 13,
  maxSquadSize: 18,
  minWicketkeepers: 1,
  minBowlers: 4,
  minBatters: 4,
  maxOverseasInSquad: 6,
  maxOverseasInXI: 4,
  salaryCapLakhs: 10000, // ₹100.00 Cr purse cap
  playingXISize: 11,
  minReserves: 2,
  oversPerMatch: 10, // crisp playable 3D broadcast match
};

export const INDIAN_CITY_PRESETS: {
  city: string;
  abbr: string;
  stadiumId: StadiumId;
  primary: string;
  secondary: string;
}[] = [
  { city: 'Pune', abbr: 'PNE', stadiumId: 'wankhede', primary: '#1d4ed8', secondary: '#e2a83b' },
  { city: 'Lucknow', abbr: 'LKN', stadiumId: 'ahmedabad', primary: '#0f766e', secondary: '#f59e0b' },
  { city: 'Bhubaneswar', abbr: 'BBS', stadiumId: 'eden', primary: '#7c2d12', secondary: '#facc15' },
  { city: 'Kochi', abbr: 'KOC', stadiumId: 'chinnaswamy', primary: '#4c1d95', secondary: '#38bdf8' },
  { city: 'Nagpur', abbr: 'NGP', stadiumId: 'ahmedabad', primary: '#991b1b', secondary: '#fde047' },
  { city: 'Chandigarh', abbr: 'CHD', stadiumId: 'mcg', primary: '#1e3a8a', secondary: '#ef4444' },
];

export const AI_FRANCHISE_TEMPLATES: Omit<
  AiFranchiseTeam,
  | 'squadIds'
  | 'played'
  | 'won'
  | 'lost'
  | 'points'
  | 'runsFor'
  | 'oversFor'
  | 'runsAgainst'
  | 'oversAgainst'
  | 'netRunRate'
  | 'titles'
  | 'isUser'
>[] = [
  {
    id: 'bpcl-mum',
    name: 'Mumbai Mariners',
    shortName: 'MUM',
    city: 'Mumbai',
    ownerName: 'Konkan Marine Holdings',
    primaryColor: '#1d4ed8',
    secondaryColor: '#f59e0b',
    stadiumId: 'wankhede',
    budgetLakhs: 10000,
    philosophy: 'star-power',
    fanBase: 94,
    brandValueLakhs: 48000,
    rivalryLevel: 95,
  },
  {
    id: 'bpcl-che',
    name: 'Chennai Monarchs',
    shortName: 'CHE',
    city: 'Chennai',
    ownerName: 'Coromandel Sports Trust',
    primaryColor: '#eab308',
    secondaryColor: '#1e3a8a',
    stadiumId: 'chinnaswamy',
    budgetLakhs: 10000,
    philosophy: 'balanced-value',
    fanBase: 92,
    brandValueLakhs: 45500,
    rivalryLevel: 92,
  },
  {
    id: 'bpcl-blr',
    name: 'Bengaluru Strikers',
    shortName: 'BLR',
    city: 'Bengaluru',
    ownerName: 'Deccan Venture Group',
    primaryColor: '#dc2626',
    secondaryColor: '#fbbf24',
    stadiumId: 'chinnaswamy',
    budgetLakhs: 10000,
    philosophy: 'star-power',
    fanBase: 90,
    brandValueLakhs: 42000,
    rivalryLevel: 88,
  },
  {
    id: 'bpcl-kol',
    name: 'Kolkata Chargers',
    shortName: 'KOL',
    city: 'Kolkata',
    ownerName: 'Hooghly Heritage Corp',
    primaryColor: '#6d28d9',
    secondaryColor: '#facc15',
    stadiumId: 'eden',
    budgetLakhs: 10000,
    philosophy: 'bowling-depth',
    fanBase: 86,
    brandValueLakhs: 39000,
    rivalryLevel: 82,
  },
  {
    id: 'bpcl-ahm',
    name: 'Ahmedabad Titans',
    shortName: 'AHM',
    city: 'Ahmedabad',
    ownerName: 'Sabarmati Infra Group',
    primaryColor: '#0284c7',
    secondaryColor: '#f97316',
    stadiumId: 'ahmedabad',
    budgetLakhs: 10000,
    philosophy: 'all-rounders',
    fanBase: 88,
    brandValueLakhs: 41000,
    rivalryLevel: 85,
  },
  {
    id: 'bpcl-del',
    name: 'Delhi Mavericks',
    shortName: 'DEL',
    city: 'New Delhi',
    ownerName: 'Yamuna Athletics Ltd',
    primaryColor: '#1e40af',
    secondaryColor: '#ef4444',
    stadiumId: 'ahmedabad',
    budgetLakhs: 10000,
    philosophy: 'youth-core',
    fanBase: 84,
    brandValueLakhs: 37500,
    rivalryLevel: 80,
  },
  {
    id: 'bpcl-hyd',
    name: 'Hyderabad Blasters',
    shortName: 'HYD',
    city: 'Hyderabad',
    ownerName: 'Charminar Media Network',
    primaryColor: '#ea580c',
    secondaryColor: '#18181b',
    stadiumId: 'eden',
    budgetLakhs: 10000,
    philosophy: 'bowling-depth',
    fanBase: 82,
    brandValueLakhs: 35000,
    rivalryLevel: 76,
  },
];

export const STAFF_MARKET: StaffMember[] = [
  { id: 'st-hc-1', name: 'Rajesh Shastri', role: 'head-coach', roleLabel: 'Head Coach', rating: 88, specialty: 'Tactical Man-Management', annualSalaryLakhs: 320, experienceYears: 14, isEssential: true, hired: false },
  { id: 'st-hc-2', name: 'Vikram Rathore', role: 'head-coach', roleLabel: 'Head Coach', rating: 81, specialty: 'Youth Development', annualSalaryLakhs: 210, experienceYears: 8, isEssential: true, hired: false },
  { id: 'st-bc-1', name: 'Sanjay Bangar', role: 'batting-coach', roleLabel: 'Batting Coach', rating: 85, specialty: 'Powerplay & Spin Play', annualSalaryLakhs: 165, experienceYears: 11, isEssential: true, hired: false },
  { id: 'st-bl-1', name: 'Zaheer Merchant', role: 'bowling-coach', roleLabel: 'Bowling Coach', rating: 87, specialty: 'Death Yorkers & Swing', annualSalaryLakhs: 185, experienceYears: 12, isEssential: true, hired: false },
  { id: 'st-fl-1', name: 'R. Sridhar', role: 'fielding-coach', roleLabel: 'Fielding Coach', rating: 83, specialty: 'Boundary Saves & Catching', annualSalaryLakhs: 110, experienceYears: 9, isEssential: false, hired: false },
  { id: 'st-ft-1', name: 'Nitin Desai', role: 'fitness-coach', roleLabel: 'Fitness Coach', rating: 84, specialty: 'Stamina & Load Control', annualSalaryLakhs: 125, experienceYears: 10, isEssential: false, hired: false },
  { id: 'st-ph-1', name: 'Dr. Kavita Nair', role: 'physio', roleLabel: 'Physiotherapist', rating: 86, specialty: 'Rapid Injury Recovery', annualSalaryLakhs: 140, experienceYears: 11, isEssential: true, hired: false },
  { id: 'st-an-1', name: 'Arjun Menon', role: 'analyst', roleLabel: 'Data Analyst', rating: 85, specialty: 'Weakness Matchups', annualSalaryLakhs: 130, experienceYears: 7, isEssential: false, hired: false },
  { id: 'st-sc-1', name: 'Deepak Kulkarni', role: 'scout', roleLabel: 'Chief Scout', rating: 84, specialty: 'Ranji & U19 Gems', annualSalaryLakhs: 115, experienceYears: 13, isEssential: false, hired: false },
  { id: 'st-tm-1', name: 'Prakash Rao', role: 'team-manager', roleLabel: 'Team Manager', rating: 82, specialty: 'Logistics & Operations', annualSalaryLakhs: 95, experienceYears: 15, isEssential: false, hired: false },
  { id: 'st-cm-1', name: 'Ananya Verma', role: 'commercial-lead', roleLabel: 'Commercial Lead', rating: 86, specialty: 'Sponsor Negotiations', annualSalaryLakhs: 145, experienceYears: 9, isEssential: false, hired: false },
];

export const SPONSOR_SLOT_META: { key: SponsorSlotKey; label: string; requiredForSetup: boolean }[] = [
  { key: 'main-jersey', label: 'Main Jersey Front', requiredForSetup: true },
  { key: 'kit-manufacturer', label: 'Kit Manufacturer', requiredForSetup: true },
  { key: 'sleeve', label: 'Sleeve Sponsor', requiredForSetup: false },
  { key: 'equipment', label: 'Equipment Partner', requiredForSetup: false },
  { key: 'training', label: 'Training Kit Sponsor', requiredForSetup: false },
  { key: 'stadium', label: 'Stadium Naming Partner', requiredForSetup: false },
  { key: 'digital', label: 'Digital Streaming Partner', requiredForSetup: false },
  { key: 'travel', label: 'Official Travel Partner', requiredForSetup: false },
  { key: 'hospitality', label: 'Hospitality Partner', requiredForSetup: false },
];

export const SPONSOR_DEAL_CATALOG: FranchiseSponsorDeal[] = [
  // Main Jersey
  { id: 'fs-mj-1', slot: 'main-jersey', name: 'BharatPay Global', tagline: 'Instant digital payments for a billion fans', accentColor: '#e2a83b', annualFeeLakhs: 1400, bonusPerSixLakhs: 6, bonusPerWicketLakhs: 12, bonusPerWinLakhs: 60, durationSeasons: 2, satisfaction: 78, minReputation: 0 },
  { id: 'fs-mj-2', slot: 'main-jersey', name: 'Surya Telecom 5G', tagline: 'Zero-lag coverage across every stadium', accentColor: '#22c55e', annualFeeLakhs: 1650, bonusPerSixLakhs: 4, bonusPerWicketLakhs: 10, bonusPerWinLakhs: 50, durationSeasons: 3, satisfaction: 75, minReputation: 0 },
  { id: 'fs-mj-3', slot: 'main-jersey', name: 'Deccan EV Motors', tagline: 'Driving India to an electric tomorrow', accentColor: '#38bdf8', annualFeeLakhs: 1250, bonusPerSixLakhs: 10, bonusPerWicketLakhs: 8, bonusPerWinLakhs: 75, durationSeasons: 2, satisfaction: 80, minReputation: 0 },
  // Kit Manufacturer
  { id: 'fs-km-1', slot: 'kit-manufacturer', name: 'Vayu Athletics', tagline: 'Engineered breathable match kits', accentColor: '#f97316', annualFeeLakhs: 650, bonusPerSixLakhs: 3, bonusPerWicketLakhs: 6, bonusPerWinLakhs: 25, durationSeasons: 3, satisfaction: 80, minReputation: 0 },
  { id: 'fs-km-2', slot: 'kit-manufacturer', name: 'Indus Sportswear', tagline: 'Built for subcontinental heat', accentColor: '#eab308', annualFeeLakhs: 540, bonusPerSixLakhs: 4, bonusPerWicketLakhs: 5, bonusPerWinLakhs: 32, durationSeasons: 2, satisfaction: 78, minReputation: 0 },
  // Sleeve
  { id: 'fs-sl-1', slot: 'sleeve', name: 'Kaveri Cements', tagline: 'Solid foundations every innings', accentColor: '#94a3b8', annualFeeLakhs: 420, bonusPerSixLakhs: 2, bonusPerWicketLakhs: 3, bonusPerWinLakhs: 18, durationSeasons: 2, satisfaction: 76, minReputation: 0 },
  // Equipment
  { id: 'fs-eq-1', slot: 'equipment', name: 'Indus Willow Gear', tagline: 'Grade-1 Kashmir & English willow craft', accentColor: '#d97706', annualFeeLakhs: 380, bonusPerSixLakhs: 5, bonusPerWicketLakhs: 2, bonusPerWinLakhs: 15, durationSeasons: 2, satisfaction: 80, minReputation: 0 },
  // Training
  { id: 'fs-tr-1', slot: 'training', name: 'Monsoon Hydra', tagline: 'Electrolyte recovery under floodlights', accentColor: '#06b6d4', annualFeeLakhs: 340, bonusPerSixLakhs: 2, bonusPerWicketLakhs: 4, bonusPerWinLakhs: 14, durationSeasons: 2, satisfaction: 80, minReputation: 0 },
  // Stadium
  { id: 'fs-st-1', slot: 'stadium', name: 'Narmada Realty', tagline: 'Iconic skylines & arenas', accentColor: '#6366f1', annualFeeLakhs: 560, bonusPerSixLakhs: 1, bonusPerWicketLakhs: 2, bonusPerWinLakhs: 24, durationSeasons: 3, satisfaction: 77, minReputation: 0 },
  // Digital
  { id: 'fs-dg-1', slot: 'digital', name: 'CricPulse Cloud', tagline: 'Real-time analytics & fan streams', accentColor: '#a855f7', annualFeeLakhs: 460, bonusPerSixLakhs: 3, bonusPerWicketLakhs: 3, bonusPerWinLakhs: 20, durationSeasons: 2, satisfaction: 79, minReputation: 0 },
  // Travel
  { id: 'fs-tv-1', slot: 'travel', name: 'BharatSky Airlines', tagline: 'Flying champions city to city', accentColor: '#0ea5e9', annualFeeLakhs: 480, bonusPerSixLakhs: 2, bonusPerWicketLakhs: 3, bonusPerWinLakhs: 22, durationSeasons: 2, satisfaction: 78, minReputation: 0 },
  // Hospitality
  { id: 'fs-hp-1', slot: 'hospitality', name: 'Royal Palace Suites', tagline: 'Championship luxury hospitality', accentColor: '#f43f5e', annualFeeLakhs: 360, bonusPerSixLakhs: 1, bonusPerWicketLakhs: 2, bonusPerWinLakhs: 18, durationSeasons: 2, satisfaction: 82, minReputation: 0 },
];

export const DOMESTIC_COMPETITIONS: DomesticCompetition[] = [
  { id: 'dom-ranji', name: 'Ranji Trophy', formatLabel: 'First-Class (4-Day)', category: 'senior-fc', teamsCount: 38, leaderTeam: 'Mumbai', topRunScorer: 'Y. Jaiswal (642)', topWicketTaker: 'S. Mulani (34)', roundProgress: 'Round 6 / 7', emergingAlert: 'S. Khan averaging 71.4 in Elite Group A' },
  { id: 'dom-duleep', name: 'Duleep Trophy', formatLabel: 'Red-Ball Zonal', category: 'senior-fc', teamsCount: 4, leaderTeam: 'India B', topRunScorer: 'S. Iyer (412)', topWicketTaker: 'M. Avasthi (19)', roundProgress: 'Final Week', emergingAlert: 'Pace trio dominating green seam deck' },
  { id: 'dom-irani', name: 'Irani Cup', formatLabel: 'Champion Challenge', category: 'senior-fc', teamsCount: 2, leaderTeam: 'Mumbai', topRunScorer: 'A. Raha (138)', topWicketTaker: 'T. Kotia (8)', roundProgress: 'Scheduled Oct', emergingAlert: 'Strong selection trial for Test squad' },
  { id: 'dom-vht', name: 'Vijay Hazare Trophy', formatLabel: 'List-A (50 Over)', category: 'list-a', teamsCount: 38, leaderTeam: 'Karnataka', topRunScorer: 'P. Shaw (518)', topWicketTaker: 'A. Singh (17)', roundProgress: 'Quarter-Finals', emergingAlert: 'Finishers posting 125+ SR in chases' },
  { id: 'dom-smat', name: 'Syed Mushtaq Ali Trophy', formatLabel: 'Domestic T20', category: 't20', teamsCount: 38, leaderTeam: 'Tamil Nadu', topRunScorer: 'R. Parag (384)', topWicketTaker: 'T. Deshpan (16)', roundProgress: 'Completed', emergingAlert: '3 uncapped spinners caught BPCL scouts' },
  { id: 'dom-u19', name: 'India U19 Challenger', formatLabel: 'Youth Pathway', category: 'youth', teamsCount: 6, leaderTeam: 'India U19 Blue', topRunScorer: 'A. Vaibhav (294)', topWicketTaker: 'K. Verma (13)', roundProgress: 'Semi-Finals', emergingAlert: '18-yr-old left-arm pacer clocked 143 km/h' },
  { id: 'dom-ind-a', name: 'India A Shadow Series', formatLabel: 'Multi-Format', category: 'pathway', teamsCount: 4, leaderTeam: 'India A', topRunScorer: 'S. Gill (348)', topWicketTaker: 'M. Siraj (14)', roundProgress: 'Tour Active', emergingAlert: 'Direct feeder into senior national squad' },
  { id: 'dom-wom', name: "Women's Senior T20 Trophy", formatLabel: "Women's Domestic", category: 'womens', teamsCount: 36, leaderTeam: 'Railways', topRunScorer: 'S. Mandh (311)', topWicketTaker: 'R. Singh (15)', roundProgress: 'Super League', emergingAlert: 'Record broadcast reach across 14 cities' },
];

export const INTERNATIONAL_BOARDS: InternationalBoard[] = [
  { id: 'int-ind', country: 'India', code: 'IND', rankingT20: 1, rankingODI: 1, rankingTest: 2, boardReputation: 98, vacancyOpen: false, availableRole: 'Assistant Coach', minManagerReputation: 78 },
  { id: 'int-aus', country: 'Australia', code: 'AUS', rankingT20: 2, rankingODI: 2, rankingTest: 1, boardReputation: 96, vacancyOpen: false, availableRole: 'White-Ball Consultant', minManagerReputation: 82 },
  { id: 'int-eng', country: 'England', code: 'ENG', rankingT20: 3, rankingODI: 4, rankingTest: 3, boardReputation: 92, vacancyOpen: true, availableRole: 'T20 Head Coach', minManagerReputation: 80 },
  { id: 'int-sa', country: 'South Africa', code: 'RSA', rankingT20: 4, rankingODI: 3, rankingTest: 4, boardReputation: 88, vacancyOpen: false, availableRole: 'Batting Coach', minManagerReputation: 74 },
  { id: 'int-pak', country: 'Pakistan', code: 'PAK', rankingT20: 6, rankingODI: 5, rankingTest: 7, boardReputation: 82, vacancyOpen: true, availableRole: 'Head Coach', minManagerReputation: 76 },
  { id: 'int-sl', country: 'Sri Lanka', code: 'SL', rankingT20: 8, rankingODI: 6, rankingTest: 6, boardReputation: 76, vacancyOpen: true, availableRole: 'Head Coach', minManagerReputation: 68 },
  { id: 'int-ban', country: 'Bangladesh', code: 'BAN', rankingT20: 9, rankingODI: 8, rankingTest: 8, boardReputation: 74, vacancyOpen: false, availableRole: 'Bowling Coach', minManagerReputation: 64 },
  { id: 'int-nz', country: 'New Zealand', code: 'NZ', rankingT20: 5, rankingODI: 7, rankingTest: 5, boardReputation: 90, vacancyOpen: false, availableRole: 'Strategic Analyst', minManagerReputation: 78 },
  { id: 'int-afg', country: 'Afghanistan', code: 'AFG', rankingT20: 7, rankingODI: 9, rankingTest: 10, boardReputation: 72, vacancyOpen: true, availableRole: 'Head Coach', minManagerReputation: 62 },
  { id: 'int-wi', country: 'West Indies', code: 'WI', rankingT20: 10, rankingODI: 10, rankingTest: 9, boardReputation: 78, vacancyOpen: true, availableRole: 'T20 Director', minManagerReputation: 70 },
  { id: 'int-ire', country: 'Ireland', code: 'IRE', rankingT20: 11, rankingODI: 11, rankingTest: 11, boardReputation: 64, vacancyOpen: true, availableRole: 'Head Coach', minManagerReputation: 58 },
  { id: 'int-zim', country: 'Zimbabwe', code: 'ZIM', rankingT20: 12, rankingODI: 12, rankingTest: 12, boardReputation: 60, vacancyOpen: true, availableRole: 'Head Coach', minManagerReputation: 54 },
];

export const INITIAL_JOB_OFFERS: CareerJobOffer[] = [
  { id: 'job-state-u19', tier: 'C', orgName: 'Maharashtra State Cricket Assoc.', roleTitle: 'U19 Pathway Advisor', country: 'India', salaryLakhs: 140, minReputation: 58, reason: 'Rewarded for developing emerging Indian talent in BPCL.', accepted: false },
  { id: 'job-ind-a', tier: 'D', orgName: 'India A Selection Panel', roleTitle: 'India A Head Coach', country: 'India', salaryLakhs: 280, minReputation: 72, reason: 'Consistent BPCL playoff finishes and youth development.', accepted: false },
  { id: 'job-ind-asst', tier: 'D', orgName: 'National Cricket Board (India)', roleTitle: 'Senior Assistant Coach', country: 'India', salaryLakhs: 420, minReputation: 80, reason: 'Proven tactical mastery under crunch pressure.', accepted: false },
  { id: 'job-eng-t20', tier: 'E', orgName: 'England & Wales Cricket', roleTitle: 'International T20 Head Coach', country: 'England', salaryLakhs: 560, minReputation: 84, reason: 'Global franchise reputation & championship trophies.', accepted: false },
];

const NATIONALITY_MAP: Record<string, string> = {
  ind: 'India',
  mum: 'India',
  aus: 'Australia',
  pak: 'Pakistan',
  eng: 'England',
  sa: 'South Africa',
};

const AGENTS = ['Prism Sports India', 'Krest Athlete Mgmt', 'Crown Cricket Partners', 'Vanguard Talent'];

function deriveAuctionRole(pl: PlayerProfile, idx: number): AuctionRoleCategory {
  if (pl.role === 'Wicketkeeper') return 'Wicketkeeper';
  if (pl.role === 'All-rounder') return 'All-rounder';
  if (pl.role === 'Bowler') {
    if (!pl.isPace) return 'Spinner';
    return pl.bowlingStyle === 'swing' ? 'Swing Bowler' : 'Fast Bowler';
  }
  if (idx <= 1) return 'Opening Batter';
  if (idx === 2) return 'Top-Order Batter';
  if (pl.powerRating >= 91) return 'Finisher';
  return 'Middle-Order Batter';
}

export function buildUnifiedPlayerPool(): {
  pool: PlayerProfile[];
  meta: Record<string, ExtendedPlayerMeta>;
} {
  const pool: PlayerProfile[] = [];
  const meta: Record<string, ExtendedPlayerMeta> = {};

  TEAM_LIST.forEach((team) => {
    const nat = NATIONALITY_MAP[team.id] ?? 'India';
    const isOverseas = nat !== 'India';

    team.players.forEach((pl, idx) => {
      pool.push(pl);
      let h = 0;
      for (let i = 0; i < pl.id.length; i++) h = (h * 33 + pl.id.charCodeAt(i)) >>> 0;
      const skill = Math.max(pl.battingRating, pl.bowlingRating);
      const base = computeBasePriceLakhs(skill, pl.clutchRating);
      const expected = computeEstimatedAuctionValueLakhs(skill, pl.clutchRating);
      const age = 20 + (h % 14);
      const isEmergingIndian = !isOverseas && age <= 24;
      const commercial = Math.min(98, Math.max(42, Math.round(skill * 0.65 + pl.clutchRating * 0.35 + (h % 11) - 5)));

      meta[pl.id] = {
        playerId: pl.id,
        age,
        nationality: nat,
        isOverseas,
        isEmergingIndian,
        auctionRole: deriveAuctionRole(pl, idx),
        formatSuitability: {
          t20: Math.min(99, Math.round(skill * 0.6 + pl.powerRating * 0.4)),
          odi: Math.min(99, Math.round(skill * 0.75 + pl.clutchRating * 0.25)),
          test: Math.min(99, Math.round(skill * 0.7 + pl.fieldingRating * 0.2 + (age >= 25 ? 8 : 0))),
        },
        potential: Math.min(99, Math.max(skill, skill + (age < 26 ? 9 : 2))),
        form: 62 + (h % 26),
        fitness: 88 + (h % 12),
        injuryStatus: 'fit',
        injuryDaysLeft: 0,
        basePriceLakhs: base,
        expectedPriceLakhs: expected,
        contractExpectationLakhs: Math.round(expected * 0.85),
        commercialMarketability: commercial,
        personalEndorsementLakhs: Math.round((commercial / 100) * 650),
        personalWealthLakhs: Math.round(120 + (age - 19) * commercial * 18),
        agentName: AGENTS[h % AGENTS.length],
        commercialReputation: Math.min(99, commercial + 2),
        scoutingPriority: 'none',
        maxBidLakhs: expected,
        currentOrgId: 'free-agent',
        careerStats: {
          matches: 18 + (h % 85),
          runs: pl.role === 'Bowler' ? 95 + (h % 310) : 950 + (h % 3400),
          wickets: pl.role === 'Batter' ? h % 12 : 24 + (h % 110),
          fifties: pl.role === 'Bowler' ? 0 : 6 + (h % 28),
          hundreds: pl.role === 'Bowler' ? 0 : (h % 6),
          bestBowling: pl.role === 'Batter' ? '1/14' : `${3 + (h % 3)}/${16 + (h % 18)}`,
          highScore: pl.role === 'Bowler' ? 18 + (h % 28) : 64 + (h % 56),
        },
      };
    });
  });

  // Sort pool marquee-first (highest expected clutch-weighted price first)
  pool.sort((a, b) => meta[b.id].expectedPriceLakhs - meta[a.id].expectedPriceLakhs);
  return { pool, meta };
}
