export type MatchFormat = 'TEST' | 'ODI' | 'T20' | 'DOMESTIC' | 'WORLD_CUP';

export type StadiumId =
  | 'ahmedabad'
  | 'eden'
  | 'wankhede'
  | 'lords'
  | 'mcg'
  | 'chinnaswamy';

export type TimeOfDay = 'morning' | 'afternoon' | 'golden' | 'sunset' | 'night';

export type WeatherCondition = 'clear' | 'cloudy' | 'overcast' | 'rain' | 'heavy-rain';

export type GraphicsQuality = 'LOW' | 'MEDIUM' | 'HIGH';

export type CameraAngle =
  | 'auto'
  | 'broadcast'
  | 'bowler'
  | 'batter'
  | 'slip'
  | 'boundary'
  | 'wicket'
  | 'drone'
  | 'closeup'
  | 'crowd'
  | 'dugout';

export type DeliveryType =
  | 'fast'
  | 'seam'
  | 'swing'
  | 'yorker'
  | 'bouncer'
  | 'slower'
  | 'off-spin'
  | 'leg-spin'
  | 'left-arm-orthodox'
  | 'wrist-spin';

export type ShotType =
  | 'forward-defence'
  | 'back-foot-defence'
  | 'cover-drive'
  | 'straight-drive'
  | 'pull'
  | 'hook'
  | 'cut'
  | 'square-drive'
  | 'sweep'
  | 'reverse-sweep'
  | 'paddle-sweep'
  | 'lofted-drive'
  | 'helicopter'
  | 'leave';

export type DismissalType =
  | 'none'
  | 'bowled'
  | 'caught'
  | 'lbw'
  | 'stumped'
  | 'run-out';

export type FieldingOutcome =
  | 'none'
  | 'ground-fielding'
  | 'diving-catch'
  | 'high-catch'
  | 'boundary-save'
  | 'direct-hit-throw'
  | 'relay-throw'
  | 'wicketkeeping'
  | 'stumping'
  | 'run-out-attempt'
  | 'clean-boundary'
  | 'stands';

export type CrowdReaction =
  | 'murmur'
  | 'clap'
  | 'cheer-four'
  | 'roar-six'
  | 'wicket-eruption'
  | 'appeal-gasp'
  | 'ovation'
  | 'wave'
  | 'groan'
  | 'victory';

export type MilestoneType =
  | 'none'
  | 'fifty'
  | 'century'
  | 'double-century'
  | 'triple-century'
  | 'five-wicket-haul'
  | 'ten-wicket-haul'
  | 'hat-trick'
  | 'last-over'
  | 'super-over'
  | 'innings-complete'
  | 'match-won';

export type BowlingStyle =
  | 'fast'
  | 'seam'
  | 'swing'
  | 'off-spin'
  | 'leg-spin'
  | 'left-arm-orthodox'
  | 'wrist-spin';

export type AggressionLevel = 'defend' | 'balanced' | 'aggressive' | 'assault';
export type BowlingPlan = 'line-length' | 'attacking' | 'short-stuff' | 'yorker-death' | 'spin-web';
export type FieldPreset = 'attacking' | 'balanced' | 'defensive' | 'death';

export type BattingIntent =
  | 'auto'
  | 'defence'
  | 'rotate'
  | 'cover-drive'
  | 'lofted-straight'
  | 'pull-hook'
  | 'sweep-scoop';

export type DeliveryLine = 'auto' | 'outside-off' | 'stumps' | 'leg-side';

export type PlayerWeakness =
  | 'Short Ball'
  | 'Inswinging Yorker'
  | 'Wide Swing'
  | 'Left-Arm Spin'
  | 'Wrist Spin'
  | 'Slower Ball'
  | 'Death Pressure'
  | 'Full Tosses'
  | 'Left-Hand Sweepers'
  | 'Dew Grip Loss';

export interface PlayerAppearance {
  skinTone: string;
  hairColor: string;
  hairStyle: 'short' | 'fade' | 'curly' | 'long' | 'beard-short' | 'cap';
  heightScale: number; // 0.94 - 1.07
  buildScale: number; // 0.92 - 1.08
}

export interface PlayerProfile {
  id: string;
  name: string;
  shortName: string;
  jerseyNumber: number;
  role: 'Batter' | 'All-rounder' | 'Wicketkeeper' | 'Bowler';
  battingHand: 'RHB' | 'LHB';
  bowlingStyle: BowlingStyle;
  isPace: boolean;
  isCaptain?: boolean;
  isKeeper?: boolean;
  battingRating: number; // 0-100
  powerRating: number; // 0-100
  bowlingRating: number; // 0-100
  fieldingRating: number; // 0-100
  clutchRating: number; // 0-100 — drives crunch performance & IPL auction price!
  battingWeaknesses: PlayerWeakness[];
  bowlingWeaknesses: PlayerWeakness[];
  marketPriceLakhs?: number; // populated from auction or default valuation
  appearance: PlayerAppearance;
}

export interface PlayerRuntimeState {
  stamina: number; // 0..100
  riskLevel: number; // 0..100
  confidence: number; // 0..100
  ballsPlayedOrBowled: number;
}

export interface SponsorDeal {
  id: string;
  name: string;
  slot: 'title' | 'kit' | 'partner';
  tagline: string;
  accentColor: string;
  basePayoutLakhs: number; // ₹ Lakhs added to auction/team purse
  bonusPerSixLakhs: number;
  bonusPerWicketLakhs: number;
  bonusPerWinLakhs: number;
}

export interface MediaItem {
  id: string;
  type: 'newspaper' | 'social';
  outlet: string;
  handle?: string;
  headline: string;
  body: string;
  tag: string;
  timestampLabel: string;
  tone: 'hype' | 'drama' | 'tactical' | 'record' | 'auction';
  engagement?: string;
}

export interface AuctionFranchise {
  id: string;
  name: string;
  shortName: string;
  color: string;
  purseLakhs: number;
  squadIds: string[];
  isUser?: boolean;
}

export interface AuctionLot {
  playerId: string;
  basePriceLakhs: number;
  estimatedMaxLakhs: number;
  currentBidLakhs: number;
  highestBidderId: string | null;
  status: 'pending' | 'active' | 'sold' | 'unsold';
  soldToId?: string;
  soldPriceLakhs?: number;
  bidHistory: { franchiseName: string; amountLakhs: number }[];
}

export interface AuctionState {
  active: boolean;
  lotIndex: number;
  lots: AuctionLot[];
  franchises: AuctionFranchise[];
  pool: PlayerProfile[];
  completed: boolean;
  lastSoldBanner?: string;
}

export interface TeamData {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  helmetColor: string;
  padColor: string;
  flagColors: [string, string, string];
  popularity: number; // 0.5 - 1.0
  isDomestic?: boolean;
  players: PlayerProfile[];
}

export interface StadiumSpec {
  id: StadiumId;
  name: string;
  city: string;
  country: string;
  inspiredBy: string;
  capacity: number;
  boundaryRadius: number; // meters
  tiers: 2 | 3;
  architecture: 'colosseum' | 'tiered-classic' | 'coastal-arch' | 'pavilion' | 'mega-oval' | 'intimate-bowl';
  seatPrimary: string;
  seatSecondary: string;
  roofColor: string;
  exteriorColor: string;
  towerCount: 0 | 4 | 6;
  pitchPaceBias: number; // -0.2 (spin) to +0.2 (pace)
  pitchBounceBias: number; // 0.85 - 1.2
  defaultTime: TimeOfDay;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BallTrajectory {
  release: Vec3;
  bounce: Vec3;
  contact: Vec3;
  apex: Vec3;
  landing: Vec3;
  final: Vec3;
  isAerial: boolean;
  hitStumps: boolean;
  reachedBoundary: boolean;
  clearedBoundary: boolean;
  swingDeviationX?: number; // lateral air swing (meters)
  spinDeviationX?: number; // lateral pitch turn (meters)
  distanceMeters?: number; // Indian metric shot distance
  fielderTarget?: Vec3;
  throwToStumps?: Vec3;
}

export interface BallEvent {
  id: string;
  matchId: string;
  innings: 1 | 2;
  over: number; // 0-indexed completed over number
  ball: number; // 1..6 within over
  totalBallInInnings: number;
  strikerId: string;
  strikerName: string;
  nonStrikerId: string;
  nonStrikerName: string;
  bowlerId: string;
  bowlerName: string;
  battingTeamId: string;
  bowlingTeamId: string;
  deliveryType: DeliveryType;
  shotType: ShotType;
  runs: number;
  extras: number;
  extraType?: 'wide' | 'noball' | 'bye' | 'legbye';
  totalRunsThisBall: number;
  wicketStatus: boolean;
  dismissalType: DismissalType;
  dismissedBatterId?: string;
  dismissalText?: string;
  ballTrajectory: BallTrajectory;
  fieldingOutcome: FieldingOutcome;
  commentaryEvent: string;
  crowdReaction: CrowdReaction;
  replayPriority: number; // 0 (low) to 10 (historic)
  milestone: MilestoneType;
  ballSpeedKph: number;
  pitchLine: number; // -1 (leg) to +1 (off)
  pitchLength: number; // 0 (yorker) to 1 (bouncer)
  wagonAngleDeg: number; // 0 = straight down ground, clockwise
  wagonDistanceNorm: number; // 0..1.2 (>1 = six)
  weaknessExploited?: string;
  clutchTriggered?: boolean;
  riskSnapshot?: number;
  soundCue?: 'sweet' | 'edge' | 'pad' | 'stumps' | 'leave';
  scoreSnapshot: {
    runs: number;
    wickets: number;
    oversText: string;
    target?: number;
  };
}

export interface BattingLine {
  playerId: string;
  name: string;
  shortName: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText: string;
  onStrike: boolean;
}

export interface BowlingLine {
  playerId: string;
  name: string;
  shortName: string;
  balls: number;
  maidens: number;
  runs: number;
  wickets: number;
  dots: number;
  currentOverRuns: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  oversText: string;
  batterName: string;
  dismissalText: string;
}

export interface InningsState {
  inningsNumber: 1 | 2;
  battingTeamId: string;
  bowlingTeamId: string;
  runs: number;
  wickets: number;
  ballsBowled: number;
  maxBalls: number;
  extras: number;
  strikerId: string;
  nonStrikerId: string;
  currentBowlerId: string;
  battingOrderNextIndex: number;
  partnershipRuns: number;
  partnershipBalls: number;
  recentBallCodes: string[]; // current over or last 6 balls
  battingCard: Record<string, BattingLine>;
  bowlingCard: Record<string, BowlingLine>;
  fallOfWickets: FallOfWicket[];
  events: BallEvent[];
  overSummaries: { over: number; runs: number; wickets: number; totalRuns: number }[];
  consecutiveWicketsByBowler: Record<string, number>;
  completed: boolean;
}

export interface TacticalOrders {
  battingAggression: AggressionLevel;
  battingIntent: BattingIntent;
  bowlingPlan: BowlingPlan;
  deliveryChoice: 'auto' | DeliveryType;
  targetLine: DeliveryLine;
  fieldPreset: FieldPreset;
}

export interface MatchConfig {
  id: string;
  format: MatchFormat;
  tournamentName: string;
  stadiumId: StadiumId;
  homeTeamId: string;
  awayTeamId: string;
  oversPerInnings: number;
  timeOfDay: TimeOfDay;
  weather: WeatherCondition;
  ticketPriceFactor: number; // 0.6 cheap to 1.5 premium
  matchImportance: number; // 0.4 domestic to 1.0 final
  seed: number;
}

export interface CrowdMetrics {
  occupancy: number; // 0.15 - 1.0
  attendance: number;
  intensity: number; // 0.2 - 1.0
  isHighRivalry: boolean;
  label: string;
}

export interface MatchState {
  config: MatchConfig;
  phase: 'pre-match' | 'toss' | 'live' | 'innings-break' | 'complete';
  tossWinnerId: string;
  tossDecision: 'bat' | 'bowl';
  currentInningsIndex: 0 | 1;
  innings: [InningsState, InningsState | null];
  target?: number;
  resultText?: string;
  winnerTeamId?: string | null;
  playerOfTheMatchId?: string;
  lastEvent?: BallEvent;
  tactics: TacticalOrders;
  crowd: CrowdMetrics;
  rngState: number;
  playerRuntime: Record<string, PlayerRuntimeState>;
  pendingSelection?: 'next-batter' | 'next-bowler' | null;
  lastBowlerId?: string;
  sponsorEarningsLakhs: number;
  mediaFeed: MediaItem[];
}

export interface ReplayClip {
  id: string;
  title: string;
  subtitle: string;
  category: 'wicket' | 'six' | 'four' | 'milestone' | 'finish';
  priority: number;
  event: BallEvent;
}

export interface MatchHighlightSummary {
  matchId: string;
  dateIso: string;
  teamsLabel: string;
  resultText: string;
  stadiumName: string;
  format: MatchFormat;
  topClips: ReplayClip[];
}
