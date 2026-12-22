import {
  MediaItem,
  PlayerProfile,
  StadiumId,
  TacticalOrders,
} from './types';

export type ProgressionStage =
  | 'FRANCHISE_SETUP'
  | 'AUCTION'
  | 'SQUAD_BUILDING'
  | 'CONTRACT_FINALISATION'
  | 'TEAM_REGISTRATION'
  | 'PRE_SEASON'
  | 'MATCH_UNLOCKED';

export type CareerStageTier = 'A' | 'B' | 'C' | 'D' | 'E';

export type CoachingPhilosophy =
  | 'aggressive-t20'
  | 'bowling-led'
  | 'youth-dev'
  | 'experienced'
  | 'analytics'
  | 'balanced';

export type RecruitmentPhilosophy =
  | 'star-power'
  | 'youth-core'
  | 'bowling-depth'
  | 'balanced-value'
  | 'all-rounders';

export type CommercialPhilosophy =
  | 'mass-market'
  | 'premium-luxury'
  | 'digital-first'
  | 'regional-pride';

export type CareerNavSection =
  | 'dashboard'
  | 'career'
  | 'franchise'
  | 'auction'
  | 'squad'
  | 'tactics'
  | 'fixtures'
  | 'competitions'
  | 'scouting'
  | 'recruitment'
  | 'training'
  | 'staff'
  | 'finance'
  | 'sponsorship'
  | 'player-commercials'
  | 'kit-room'
  | 'equipment'
  | 'ticketing'
  | 'merchandise'
  | 'media-rights'
  | 'stadium'
  | 'ownership'
  | 'analytics'
  | 'news'
  | 'history'
  | 'settings';

export type LedgerCategory =
  | 'capital'
  | 'auction'
  | 'player-salary'
  | 'staff-salary'
  | 'sponsorship'
  | 'kit-equipment'
  | 'ticketing'
  | 'merchandise'
  | 'media-rights'
  | 'prize-money'
  | 'hospitality'
  | 'stadium'
  | 'marketing'
  | 'travel'
  | 'medical';

export interface LedgerEntry {
  id: string; // unique idempotency key — never double-recorded!
  dateIso: string;
  season: number;
  category: LedgerCategory;
  description: string;
  amountLakhs: number; // positive = income, negative = expenditure
  referenceId?: string;
}

export interface CentralLedger {
  entries: LedgerEntry[];
  recordedIds: Record<string, true>;
  totalIncomeLakhs: number;
  totalExpenseLakhs: number;
  netBalanceLakhs: number;
}

export type SponsorSlotKey =
  | 'main-jersey'
  | 'sleeve'
  | 'equipment'
  | 'kit-manufacturer'
  | 'training'
  | 'stadium'
  | 'digital'
  | 'travel'
  | 'hospitality';

export interface FranchiseSponsorDeal {
  id: string;
  slot: SponsorSlotKey;
  name: string;
  tagline: string;
  accentColor: string;
  annualFeeLakhs: number;
  bonusPerSixLakhs: number;
  bonusPerWicketLakhs: number;
  bonusPerWinLakhs: number;
  durationSeasons: number;
  satisfaction: number; // 0..100
  minReputation: number;
}

export type StaffRoleKey =
  | 'head-coach'
  | 'batting-coach'
  | 'bowling-coach'
  | 'fielding-coach'
  | 'fitness-coach'
  | 'physio'
  | 'analyst'
  | 'scout'
  | 'team-manager'
  | 'commercial-lead';

export interface StaffMember {
  id: string;
  name: string;
  role: StaffRoleKey;
  roleLabel: string;
  rating: number; // 50..98
  specialty: string;
  annualSalaryLakhs: number;
  experienceYears: number;
  isEssential: boolean;
  hired: boolean;
}

export type AuctionRoleCategory =
  | 'Opening Batter'
  | 'Top-Order Batter'
  | 'Middle-Order Batter'
  | 'Finisher'
  | 'Wicketkeeper'
  | 'Fast Bowler'
  | 'Swing Bowler'
  | 'Spinner'
  | 'All-rounder';

export interface ExtendedPlayerMeta {
  playerId: string;
  age: number;
  nationality: string;
  isOverseas: boolean;
  isEmergingIndian: boolean;
  auctionRole: AuctionRoleCategory;
  formatSuitability: { t20: number; odi: number; test: number };
  potential: number;
  form: number; // 0..100
  fitness: number; // 0..100
  injuryStatus: 'fit' | 'minor' | 'injured';
  injuryDaysLeft: number;
  basePriceLakhs: number;
  expectedPriceLakhs: number;
  contractExpectationLakhs: number;
  commercialMarketability: number; // 0..100
  personalEndorsementLakhs: number;
  personalWealthLakhs: number;
  agentName: string;
  commercialReputation: number;
  scoutingPriority: 'none' | 'watch' | 'high';
  maxBidLakhs: number;
  currentOrgId: string; // franchise id or 'free-agent' or 'academy'
  careerStats: {
    matches: number;
    runs: number;
    wickets: number;
    fifties: number;
    hundreds: number;
    bestBowling: string;
    highScore: number;
  };
}

export interface PlayerContract {
  playerId: string;
  franchiseId: string;
  annualSalaryLakhs: number;
  seasonsRemaining: number;
  signedDateIso: string;
  acquisitionType: 'auction' | 'unsold-round' | 'free-agent' | 'academy' | 'transfer' | 'loan';
  finalised: boolean;
}

export interface KitDesign {
  homePrimary: string;
  homeSecondary: string;
  homeAccent: string;
  alternatePrimary: string;
  alternateSecondary: string;
  trainingColor: string;
  travelColor: string;
  equipmentBrand: string;
  frontSponsorText: string;
  sleeveSponsorText: string;
  pattern: 'stripes' | 'chevron' | 'gradient' | 'classic';
}

export interface LeagueRules {
  leagueName: string;
  shortName: string;
  minSquadSize: number;
  maxSquadSize: number;
  minWicketkeepers: number;
  minBowlers: number;
  minBatters: number;
  maxOverseasInSquad: number;
  maxOverseasInXI: number;
  salaryCapLakhs: number;
  playingXISize: number;
  minReserves: number;
  oversPerMatch: number;
}

export interface AiFranchiseTeam {
  id: string;
  name: string;
  shortName: string;
  city: string;
  ownerName: string;
  primaryColor: string;
  secondaryColor: string;
  stadiumId: StadiumId;
  budgetLakhs: number;
  philosophy: RecruitmentPhilosophy;
  fanBase: number;
  brandValueLakhs: number;
  rivalryLevel: number;
  squadIds: string[];
  played: number;
  won: number;
  lost: number;
  points: number;
  runsFor: number;
  oversFor: number;
  runsAgainst: number;
  oversAgainst: number;
  netRunRate: number;
  titles: number;
  isUser: boolean;
}

export interface LeagueFixture {
  id: string;
  round: number;
  dateIso: string;
  homeTeamId: string;
  awayTeamId: string;
  stadiumId: StadiumId;
  importance: number; // 0.5 - 1.0
  stage: 'league' | 'qualifier' | 'final';
  completed: boolean;
  winnerId?: string;
  resultText?: string;
  homeScoreText?: string;
  awayScoreText?: string;
}

export interface DomesticCompetition {
  id: string;
  name: string;
  formatLabel: string;
  category: 'senior-fc' | 'list-a' | 't20' | 'youth' | 'womens' | 'pathway';
  teamsCount: number;
  leaderTeam: string;
  topRunScorer: string;
  topWicketTaker: string;
  roundProgress: string;
  emergingAlert: string;
}

export interface InternationalBoard {
  id: string;
  country: string;
  code: string;
  rankingT20: number;
  rankingODI: number;
  rankingTest: number;
  boardReputation: number;
  vacancyOpen: boolean;
  availableRole: string;
  minManagerReputation: number;
}

export interface CareerJobOffer {
  id: string;
  tier: CareerStageTier;
  orgName: string;
  roleTitle: string;
  country: string;
  salaryLakhs: number;
  minReputation: number;
  reason: string;
  accepted: boolean;
}

export interface FranchiseProfile {
  id: string;
  established: boolean;
  name: string;
  city: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  badgeIcon: 'crown' | 'shield' | 'flame' | 'bolt' | 'lion' | 'eagle';
  stadiumId: StadiumId;
  ownerName: string;
  boardChair: string;
  commercialPhilosophy: CommercialPhilosophy;
  recruitmentPhilosophy: RecruitmentPhilosophy;
  objective: 'playoffs' | 'top-four' | 'title' | 'youth-rebuild';
  initialCapitalLakhs: number;
  operatingBudgetLakhs: number;
  auctionBudgetLakhs: number;
  brandValueLakhs: number;
  fanPopularity: number; // 0..100
  commercialReputation: number; // 0..100
  ownershipStakePct: number;
  stadiumOwnership: 'leased' | 'shared-state' | 'owned';
  kit: KitDesign;
  ticketPriceRupees: number;
  merchPriceIndex: number; // 0.8 - 1.4
  mediaRightsContractLakhs: number;
}

export interface ManagerProfile {
  name: string;
  nationality: string;
  age: number;
  background: 'former-player' | 'tactician' | 'analyst' | 'academy-director';
  philosophy: CoachingPhilosophy;
  roleTitle: string;
  careerTier: CareerStageTier;
  reputation: number; // 0..100
  boardConfidence: number; // 0..100
  fanSentiment: number; // 0..100
  domesticInfluence: number; // 0..100
  trophiesWon: number;
  matchesManaged: number;
  matchesWon: number;
  matchesLost: number;
}

export interface PreSeasonState {
  trainingIntensity: 'light' | 'balanced' | 'intense';
  completedActivities: {
    teamMeeting: boolean;
    fitnessCamp: boolean;
    battingCamp: boolean;
    bowlingCamp: boolean;
    fieldingDrills: boolean;
    practiceMatch: boolean;
    captainsBriefing: boolean;
  };
  teamMorale: number;
  teamFitness: number;
  teamCohesion: number;
  practiceResultText?: string;
}

export interface BpclAuctionLot {
  playerId: string;
  basePriceLakhs: number;
  expectedPriceLakhs: number;
  currentBidLakhs: number;
  highestBidderId: string | null;
  status: 'pending' | 'active' | 'sold' | 'unsold' | 'withdrawn';
  round: 1 | 2; // round 2 = unsold acceleration
  soldToId?: string;
  soldPriceLakhs?: number;
  bidHistory: { teamName: string; teamColor: string; amountLakhs: number }[];
}

export interface BpclAuctionState {
  prepared: boolean;
  completed: boolean;
  unsoldRoundStarted: boolean;
  lotIndex: number;
  lots: BpclAuctionLot[];
  lastBanner?: string;
}

export interface CareerNotification {
  id: string;
  dateIso: string;
  title: string;
  body: string;
  severity: 'info' | 'warning' | 'success' | 'urgent';
  targetSection?: CareerNavSection;
  read: boolean;
}

export interface ProgressionCheckItem {
  id: string;
  label: string;
  description: string;
  passed: boolean;
  targetSection: CareerNavSection;
  requiredForStage: ProgressionStage;
}

export interface SeasonHistoryRecord {
  season: number;
  championName: string;
  userFinishPos: number;
  userPoints: number;
  netProfitLakhs: number;
  topRunScorer: string;
  topWicketTaker: string;
}

export interface CareerState {
  schemaVersion: number;
  saveSlotId: number;
  lastSavedIso: string;
  currentDateIso: string;
  season: number;
  stage: ProgressionStage;
  manager: ManagerProfile;
  franchise: FranchiseProfile;
  rules: LeagueRules;
  teams: AiFranchiseTeam[];
  fixtures: LeagueFixture[];
  activeFixtureId: string | null;
  domesticCompetitions: DomesticCompetition[];
  internationalBoards: InternationalBoard[];
  jobOffers: CareerJobOffer[];
  staff: StaffMember[];
  playerPool: PlayerProfile[];
  playerMeta: Record<string, ExtendedPlayerMeta>;
  rosterIds: string[];
  playingXIIds: string[];
  reserveIds: string[];
  captainId: string | null;
  viceCaptainId: string | null;
  leadershipIds: string[];
  contracts: Record<string, PlayerContract>;
  sponsors: Partial<Record<SponsorSlotKey, FranchiseSponsorDeal>>;
  ledger: CentralLedger;
  preSeason: PreSeasonState;
  auction: BpclAuctionState;
  tactics: TacticalOrders;
  notifications: CareerNotification[];
  mediaFeed: MediaItem[];
  seasonHistory: SeasonHistoryRecord[];
  activeSection: CareerNavSection;
  lastMatchSummary?: {
    fixtureId: string;
    opponentName: string;
    resultText: string;
    userWon: boolean;
    matchRevenueLakhs: number;
    playerOfMatch: string;
  };
}
