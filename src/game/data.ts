import { computeEstimatedAuctionValueLakhs } from './formatters';
import { MatchFormat, PlayerWeakness, StadiumId, StadiumSpec, TeamData, PlayerProfile } from './types';

const BAT_WEAK_POOL: PlayerWeakness[] = [
  'Short Ball',
  'Inswinging Yorker',
  'Wide Swing',
  'Left-Arm Spin',
  'Wrist Spin',
  'Slower Ball',
];

const BOWL_WEAK_POOL: PlayerWeakness[] = [
  'Death Pressure',
  'Full Tosses',
  'Left-Hand Sweepers',
  'Dew Grip Loss',
];

function deriveTraits(
  id: string,
  role: PlayerProfile['role'],
  battingRating: number,
  bowlingRating: number,
  isPace: boolean,
  isCaptain?: boolean
): {
  clutchRating: number;
  battingWeaknesses: PlayerWeakness[];
  bowlingWeaknesses: PlayerWeakness[];
  marketPriceLakhs: number;
} {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  const maxSkill = Math.max(battingRating, bowlingRating);
  const clutchBase =
    (isCaptain ? 9 : 0) +
    Math.round(maxSkill * 0.72 + (h % 26) + (role === 'All-rounder' ? 5 : 0));
  const clutchRating = Math.max(52, Math.min(98, clutchBase));

  const bw1 = BAT_WEAK_POOL[h % BAT_WEAK_POOL.length];
  const bw2 = BAT_WEAK_POOL[(h + 3) % BAT_WEAK_POOL.length];
  const battingWeaknesses = bw1 === bw2 ? [bw1] : [bw1, bw2];

  const bowlW1: PlayerWeakness = isPace
    ? (h % 2 === 0 ? 'Death Pressure' : 'Full Tosses')
    : (h % 2 === 0 ? 'Left-Hand Sweepers' : 'Dew Grip Loss');
  const bowlW2 = BOWL_WEAK_POOL[(h + 1) % BOWL_WEAK_POOL.length];
  const bowlingWeaknesses: PlayerWeakness[] = bowlW1 === bowlW2 ? [bowlW1] : [bowlW1, bowlW2];

  const marketPriceLakhs = computeEstimatedAuctionValueLakhs(maxSkill, clutchRating);
  return { clutchRating, battingWeaknesses, bowlingWeaknesses, marketPriceLakhs };
}

export const FORMAT_META: Record<
  MatchFormat,
  {
    label: string;
    shortLabel: string;
    defaultOvers: number;
    ballColor: string;
    isWhiteBall: boolean;
    defaultImportance: number;
    crowdBase: number;
    tournamentName: string;
  }
> = {
  T20: {
    label: 'T20 International',
    shortLabel: 'T20I',
    defaultOvers: 20,
    ballColor: '#f8fafc',
    isWhiteBall: true,
    defaultImportance: 0.78,
    crowdBase: 0.88,
    tournamentName: 'Champions T20 Series',
  },
  ODI: {
    label: 'One-Day International',
    shortLabel: 'ODI',
    defaultOvers: 20, // playable compact broadcast match (displays ODI branding & rules)
    ballColor: '#f8fafc',
    isWhiteBall: true,
    defaultImportance: 0.82,
    crowdBase: 0.84,
    tournamentName: 'Bilateral ODI Trophy',
  },
  WORLD_CUP: {
    label: 'World Cup Final',
    shortLabel: 'WC FINAL',
    defaultOvers: 10, // crisp championship climax playable in minutes
    ballColor: '#f8fafc',
    isWhiteBall: true,
    defaultImportance: 1.0,
    crowdBase: 0.99,
    tournamentName: 'World Cricket Championship Final',
  },
  TEST: {
    label: 'Test Match',
    shortLabel: 'TEST',
    defaultOvers: 15, // showcase session simulation with red ball & whites atmosphere
    ballColor: '#9f1d24',
    isWhiteBall: false,
    defaultImportance: 0.85,
    crowdBase: 0.62,
    tournamentName: 'Heritage Test Series',
  },
  DOMESTIC: {
    label: 'Domestic First-Class',
    shortLabel: 'DOMESTIC',
    defaultOvers: 12,
    ballColor: '#9f1d24',
    isWhiteBall: false,
    defaultImportance: 0.42,
    crowdBase: 0.34,
    tournamentName: 'National Ranji Cup',
  },
};

export const STADIUMS: Record<StadiumId, StadiumSpec> = {
  ahmedabad: {
    id: 'ahmedabad',
    name: 'Sardar Grand Bowl',
    city: 'Ahmedabad',
    country: 'India',
    inspiredBy: 'Narendra Modi Stadium Inspired',
    capacity: 132000,
    boundaryRadius: 74,
    tiers: 2,
    architecture: 'colosseum',
    seatPrimary: '#1d4ed8',
    seatSecondary: '#f97316',
    roofColor: '#dbeafe',
    exteriorColor: '#334155',
    towerCount: 0, // circular LED roof ring lights
    pitchPaceBias: 0.05,
    pitchBounceBias: 1.06,
    defaultTime: 'night',
  },
  eden: {
    id: 'eden',
    name: 'Hooghly Gardens',
    city: 'Kolkata',
    country: 'India',
    inspiredBy: 'Eden Gardens Inspired',
    capacity: 68000,
    boundaryRadius: 69,
    tiers: 3,
    architecture: 'tiered-classic',
    seatPrimary: '#166534',
    seatSecondary: '#e2e8f0',
    roofColor: '#f1f5f9',
    exteriorColor: '#475569',
    towerCount: 4,
    pitchPaceBias: 0.02,
    pitchBounceBias: 1.0,
    defaultTime: 'golden',
  },
  wankhede: {
    id: 'wankhede',
    name: 'Marine Drive Arena',
    city: 'Mumbai',
    country: 'India',
    inspiredBy: 'Wankhede Stadium Inspired',
    capacity: 33000,
    boundaryRadius: 65,
    tiers: 2,
    architecture: 'coastal-arch',
    seatPrimary: '#0284c7',
    seatSecondary: '#fb923c',
    roofColor: '#f8fafc',
    exteriorColor: '#3f4f63',
    towerCount: 4,
    pitchPaceBias: 0.08,
    pitchBounceBias: 1.1,
    defaultTime: 'sunset',
  },
  lords: {
    id: 'lords',
    name: "St. John's Pavilion",
    city: 'London',
    country: 'England',
    inspiredBy: "Lord's Cricket Ground Inspired",
    capacity: 31100,
    boundaryRadius: 71,
    tiers: 2,
    architecture: 'pavilion',
    seatPrimary: '#3f6212',
    seatSecondary: '#f5f0e1',
    roofColor: '#e7e2d5',
    exteriorColor: '#7f2f2b',
    towerCount: 4,
    pitchPaceBias: 0.14,
    pitchBounceBias: 1.08,
    defaultTime: 'afternoon',
  },
  mcg: {
    id: 'mcg',
    name: 'Yarra Mega Oval',
    city: 'Melbourne',
    country: 'Australia',
    inspiredBy: 'MCG Inspired',
    capacity: 100024,
    boundaryRadius: 79,
    tiers: 3,
    architecture: 'mega-oval',
    seatPrimary: '#1e3a5f',
    seatSecondary: '#64748b',
    roofColor: '#cbd5e1',
    exteriorColor: '#2c3747',
    towerCount: 6,
    pitchPaceBias: 0.16,
    pitchBounceBias: 1.14,
    defaultTime: 'golden',
  },
  chinnaswamy: {
    id: 'chinnaswamy',
    name: 'Garden City Park',
    city: 'Bengaluru',
    country: 'India',
    inspiredBy: 'M. Chinnaswamy Inspired',
    capacity: 40000,
    boundaryRadius: 62,
    tiers: 2,
    architecture: 'intimate-bowl',
    seatPrimary: '#991b1b',
    seatSecondary: '#fbbf24',
    roofColor: '#e2e8f0',
    exteriorColor: '#374151',
    towerCount: 4,
    pitchPaceBias: 0.04,
    pitchBounceBias: 1.04,
    defaultTime: 'night',
  },
};

export const STADIUM_LIST: StadiumSpec[] = Object.values(STADIUMS);

function p(
  id: string,
  name: string,
  shortName: string,
  jerseyNumber: number,
  role: PlayerProfile['role'],
  battingHand: 'RHB' | 'LHB',
  bowlingStyle: PlayerProfile['bowlingStyle'],
  battingRating: number,
  powerRating: number,
  bowlingRating: number,
  fieldingRating: number,
  skinTone: string,
  hairColor: string,
  hairStyle: PlayerProfile['appearance']['hairStyle'],
  heightScale = 1,
  buildScale = 1,
  flags?: { isCaptain?: boolean; isKeeper?: boolean }
): PlayerProfile {
  const isPace =
    bowlingStyle === 'fast' || bowlingStyle === 'seam' || bowlingStyle === 'swing';
  const traits = deriveTraits(id, role, battingRating, bowlingRating, isPace, flags?.isCaptain);
  return {
    id,
    name,
    shortName,
    jerseyNumber,
    role,
    battingHand,
    bowlingStyle,
    isPace,
    battingRating,
    powerRating,
    bowlingRating,
    fieldingRating,
    clutchRating: traits.clutchRating,
    battingWeaknesses: traits.battingWeaknesses,
    bowlingWeaknesses: traits.bowlingWeaknesses,
    marketPriceLakhs: traits.marketPriceLakhs,
    isCaptain: flags?.isCaptain,
    isKeeper: flags?.isKeeper,
    appearance: {
      skinTone,
      hairColor,
      hairStyle,
      heightScale,
      buildScale,
    },
  };
}

export const TEAMS: Record<string, TeamData> = {
  ind: {
    id: 'ind',
    name: 'India',
    shortName: 'IND',
    primaryColor: '#1a56db',
    secondaryColor: '#f59e0b',
    accentColor: '#38bdf8',
    helmetColor: '#0f2d73',
    padColor: '#1442b0',
    flagColors: ['#ff9933', '#ffffff', '#138808'],
    popularity: 1.0,
    players: [
      p('ind-1', 'Rohan Sharma', 'R. Sharma', 45, 'Batter', 'RHB', 'off-spin', 94, 96, 28, 82, '#c68d65', '#171516', 'beard-short', 1.0, 1.05, { isCaptain: true }),
      p('ind-2', 'Shubh Gill', 'S. Gill', 77, 'Batter', 'RHB', 'off-spin', 91, 86, 25, 88, '#cf9970', '#1e1917', 'fade', 1.02, 0.96),
      p('ind-3', 'Vikram Kohli', 'V. Kohli', 18, 'Batter', 'RHB', 'seam', 96, 88, 32, 95, '#c98e63', '#151314', 'beard-short', 1.0, 0.99),
      p('ind-4', 'Surya Yadav', 'S. Yadav', 63, 'Batter', 'RHB', 'off-spin', 89, 95, 22, 86, '#bc815a', '#181414', 'fade', 0.98, 0.97),
      p('ind-5', 'Rishav Pant', 'R. Pant', 17, 'Wicketkeeper', 'LHB', 'off-spin', 88, 92, 15, 85, '#c58b64', '#161313', 'short', 0.95, 1.03, { isKeeper: true }),
      p('ind-6', 'Harsh Pandya', 'H. Pandya', 33, 'All-rounder', 'RHB', 'fast', 84, 94, 83, 91, '#b87a52', '#171514', 'fade', 1.03, 0.96),
      p('ind-7', 'Ravin Jadeja', 'R. Jadeja', 8, 'All-rounder', 'LHB', 'left-arm-orthodox', 80, 81, 89, 98, '#be845b', '#1c1816', 'beard-short', 0.99, 0.97),
      p('ind-8', 'Karan Yadav', 'K. Yadav', 23, 'Bowler', 'LHB', 'wrist-spin', 38, 35, 91, 79, '#c28860', '#181515', 'short', 0.96, 0.96),
      p('ind-9', 'Mohd. Siraj', 'M. Siraj', 73, 'Bowler', 'RHB', 'seam', 32, 30, 89, 82, '#b97e56', '#161414', 'beard-short', 1.01, 0.98),
      p('ind-10', 'Jasprit Bumra', 'J. Bumra', 93, 'Bowler', 'RHB', 'fast', 34, 34, 97, 84, '#bc8258', '#151414', 'short', 1.01, 0.95),
      p('ind-11', 'Arsh Singh', 'A. Singh', 2, 'Bowler', 'LHB', 'swing', 29, 32, 87, 78, '#c78f66', '#1d1917', 'fade', 1.06, 0.94),
    ],
  },
  aus: {
    id: 'aus',
    name: 'Australia',
    shortName: 'AUS',
    primaryColor: '#eab308',
    secondaryColor: '#14532d',
    accentColor: '#facc15',
    helmetColor: '#14532d',
    padColor: '#166534',
    flagColors: ['#00247d', '#ffffff', '#cc142b'],
    popularity: 0.92,
    players: [
      p('aus-1', 'Travis Head', 'T. Head', 62, 'Batter', 'LHB', 'off-spin', 91, 95, 58, 88, '#e3be9f', '#784824', 'beard-short', 1.0, 1.0),
      p('aus-2', 'Mitchell Marsh', 'M. Marsh', 8, 'All-rounder', 'RHB', 'fast', 87, 94, 79, 86, '#e2b895', '#5d3e23', 'short', 1.05, 1.04),
      p('aus-3', 'Steve Smith', 'S. Smith', 49, 'Batter', 'RHB', 'leg-spin', 93, 80, 42, 89, '#e7c5a6', '#8d6437', 'short', 0.99, 0.96),
      p('aus-4', 'Marnus Labu', 'M. Labu', 33, 'Batter', 'RHB', 'leg-spin', 88, 79, 48, 92, '#e4c2a4', '#6d4a2b', 'fade', 1.0, 0.96),
      p('aus-5', 'Glenn Max', 'G. Max', 32, 'All-rounder', 'RHB', 'off-spin', 87, 96, 76, 94, '#e0b897', '#4a3320', 'beard-short', 1.02, 0.98),
      p('aus-6', 'Josh Inglis', 'J. Inglis', 48, 'Wicketkeeper', 'RHB', 'off-spin', 82, 84, 14, 88, '#e6c3a5', '#76522d', 'short', 0.98, 0.97, { isKeeper: true }),
      p('aus-7', 'Pat Cummins', 'P. Cummins', 30, 'Bowler', 'RHB', 'seam', 56, 62, 94, 87, '#e2bc9d', '#4c3220', 'fade', 1.04, 0.99, { isCaptain: true }),
      p('aus-8', 'Mitchell Starc', 'M. Starc', 56, 'Bowler', 'LHB', 'fast', 48, 60, 93, 83, '#e5c1a3', '#6b4829', 'short', 1.07, 0.98),
      p('aus-9', 'Adam Zampa', 'A. Zampa', 88, 'Bowler', 'RHB', 'leg-spin', 30, 32, 90, 82, '#e1b998', '#3e2918', 'long', 0.97, 0.94),
      p('aus-10', 'Josh Hazle', 'J. Hazle', 38, 'Bowler', 'LHB', 'seam', 31, 30, 92, 80, '#e6c2a2', '#5b3c22', 'short', 1.06, 0.98),
      p('aus-11', 'Nathan Ellis', 'N. Ellis', 12, 'Bowler', 'RHB', 'swing', 32, 34, 86, 84, '#e0b695', '#553a24', 'fade', 1.0, 0.97),
    ],
  },
  pak: {
    id: 'pak',
    name: 'Pakistan',
    shortName: 'PAK',
    primaryColor: '#15803d',
    secondaryColor: '#bef264',
    accentColor: '#22c55e',
    helmetColor: '#0c4f24',
    padColor: '#166534',
    flagColors: ['#01411c', '#ffffff', '#01411c'],
    popularity: 0.95,
    players: [
      p('pak-1', 'Babar Azam', 'B. Azam', 56, 'Batter', 'RHB', 'off-spin', 94, 85, 22, 85, '#c9936d', '#181414', 'beard-short', 1.0, 0.97, { isCaptain: true }),
      p('pak-2', 'Mohd. Rizwan', 'M. Rizwan', 16, 'Wicketkeeper', 'RHB', 'off-spin', 90, 84, 15, 89, '#c68f68', '#151212', 'beard-short', 0.96, 0.98, { isKeeper: true }),
      p('pak-3', 'Fakhar Zaman', 'F. Zaman', 39, 'Batter', 'LHB', 'left-arm-orthodox', 86, 93, 28, 84, '#c18a62', '#171414', 'short', 1.01, 0.99),
      p('pak-4', 'Saim Ayub', 'S. Ayub', 63, 'Batter', 'LHB', 'off-spin', 83, 89, 52, 86, '#cd9770', '#161313', 'curly', 0.98, 0.95),
      p('pak-5', 'Iftikhar Ahmed', 'I. Ahmed', 95, 'All-rounder', 'RHB', 'off-spin', 80, 91, 68, 80, '#be875e', '#1a1615', 'beard-short', 1.0, 1.03),
      p('pak-6', 'Shadab Khan', 'S. Khan', 7, 'All-rounder', 'RHB', 'leg-spin', 75, 82, 86, 92, '#c8916b', '#171313', 'fade', 1.0, 0.97),
      p('pak-7', 'Imad Wasim', 'I. Wasim', 9, 'All-rounder', 'LHB', 'left-arm-orthodox', 74, 78, 84, 83, '#cc9771', '#1c1715', 'short', 0.99, 0.98),
      p('pak-8', 'Shaheen Afridi', 'S. Afridi', 10, 'Bowler', 'LHB', 'swing', 42, 50, 94, 82, '#d19d77', '#1a1514', 'beard-short', 1.07, 0.97),
      p('pak-9', 'Naseem Shah', 'N. Shah', 71, 'Bowler', 'RHB', 'fast', 38, 44, 90, 81, '#d4a37d', '#191413', 'short', 1.02, 0.96),
      p('pak-10', 'Haris Rauf', 'H. Rauf', 97, 'Bowler', 'RHB', 'fast', 28, 34, 89, 83, '#c48b63', '#161313', 'fade', 1.03, 0.96),
      p('pak-11', 'Abrar Ahmed', 'A. Ahmed', 40, 'Bowler', 'RHB', 'wrist-spin', 25, 24, 86, 76, '#c78f69', '#1b1615', 'curly', 0.98, 0.95),
    ],
  },
  eng: {
    id: 'eng',
    name: 'England',
    shortName: 'ENG',
    primaryColor: '#1e3a8a',
    secondaryColor: '#dc2626',
    accentColor: '#ef4444',
    helmetColor: '#172554',
    padColor: '#1e3a8a',
    flagColors: ['#ffffff', '#cf142b', '#00247d'],
    popularity: 0.9,
    players: [
      p('eng-1', 'Phil Salt', 'P. Salt', 61, 'Batter', 'RHB', 'off-spin', 88, 95, 16, 86, '#e6c4a8', '#78502c', 'fade', 0.99, 1.0),
      p('eng-2', 'Jos Buttler', 'J. Buttler', 63, 'Wicketkeeper', 'RHB', 'off-spin', 92, 95, 14, 90, '#e8c7ac', '#6d4726', 'short', 1.0, 0.99, { isCaptain: true, isKeeper: true }),
      p('eng-3', 'Joe Root', 'J. Root', 66, 'Batter', 'RHB', 'off-spin', 94, 80, 62, 88, '#e9c8ae', '#946c41', 'short', 1.01, 0.94),
      p('eng-4', 'Harry Brook', 'H. Brook', 88, 'Batter', 'RHB', 'seam', 90, 92, 35, 89, '#e7c5a9', '#8a5d32', 'fade', 1.01, 0.97),
      p('eng-5', 'Ben Stokes', 'B. Stokes', 55, 'All-rounder', 'LHB', 'seam', 88, 93, 84, 93, '#e5bfa1', '#a34d2e', 'beard-short', 1.02, 1.03),
      p('eng-6', 'Liam Living', 'L. Living', 23, 'All-rounder', 'RHB', 'leg-spin', 82, 96, 74, 88, '#e2be9e', '#6f4c2c', 'short', 1.01, 1.0),
      p('eng-7', 'Sam Curran', 'S. Curran', 58, 'All-rounder', 'LHB', 'swing', 76, 82, 84, 88, '#e8c6aa', '#845932', 'curly', 0.96, 0.96),
      p('eng-8', 'Adil Rashid', 'A. Rashid', 95, 'Bowler', 'RHB', 'leg-spin', 44, 42, 90, 80, '#c8926d', '#1b1615', 'beard-short', 0.98, 0.97),
      p('eng-9', 'Jofra Archer', 'J. Archer', 22, 'Bowler', 'RHB', 'fast', 40, 56, 93, 89, '#6b4631', '#141111', 'fade', 1.05, 0.95),
      p('eng-10', 'Mark Wood', 'M. Wood', 33, 'Bowler', 'RHB', 'fast', 32, 42, 91, 86, '#e7c6aa', '#5b3c21', 'short', 1.02, 0.97),
      p('eng-11', 'Reece Topley', 'R. Topley', 38, 'Bowler', 'RHB', 'swing', 28, 28, 86, 76, '#e6c4a7', '#6a4728', 'short', 1.08, 0.94),
    ],
  },
  sa: {
    id: 'sa',
    name: 'South Africa',
    shortName: 'RSA',
    primaryColor: '#166534',
    secondaryColor: '#eab308',
    accentColor: '#facc15',
    helmetColor: '#14532d',
    padColor: '#15803d',
    flagColors: ['#007a4d', '#ffb612', '#de3831'],
    popularity: 0.84,
    players: [
      p('sa-1', 'Quin de Kock', 'Q. de Kock', 12, 'Wicketkeeper', 'LHB', 'off-spin', 90, 91, 14, 88, '#e3bfa0', '#634328', 'short', 0.97, 0.98, { isKeeper: true }),
      p('sa-2', 'Reeza Hendri', 'R. Hendri', 17, 'Batter', 'RHB', 'off-spin', 84, 82, 22, 84, '#b8825b', '#171413', 'fade', 1.0, 0.97),
      p('sa-3', 'Aiden Markra', 'A. Markra', 4, 'All-rounder', 'RHB', 'off-spin', 89, 89, 64, 92, '#e2be9e', '#4d3520', 'short', 1.03, 0.99, { isCaptain: true }),
      p('sa-4', 'Hein Klaasen', 'H. Klaasen', 45, 'Batter', 'RHB', 'off-spin', 91, 97, 16, 86, '#e5c1a3', '#8b5c31', 'beard-short', 1.02, 1.04),
      p('sa-5', 'David Miller', 'D. Miller', 10, 'Batter', 'LHB', 'off-spin', 88, 95, 18, 93, '#e1b99a', '#533821', 'short', 1.01, 0.99),
      p('sa-6', 'Trist Stubbs', 'T. Stubbs', 30, 'Batter', 'RHB', 'off-spin', 84, 92, 34, 89, '#e7c5a8', '#7d5630', 'fade', 1.02, 0.96),
      p('sa-7', 'Marco Jansen', 'M. Jansen', 70, 'All-rounder', 'RHB', 'swing', 68, 78, 89, 84, '#e6c5a7', '#6f4b2b', 'short', 1.08, 0.93),
      p('sa-8', 'Kesh Maharaj', 'K. Maharaj', 16, 'Bowler', 'RHB', 'left-arm-orthodox', 46, 48, 89, 80, '#be855c', '#181414', 'short', 0.99, 0.98),
      p('sa-9', 'Kagi Rabada', 'K. Rabada', 25, 'Bowler', 'LHB', 'fast', 38, 46, 95, 86, '#5c3c29', '#141111', 'fade', 1.04, 0.98),
      p('sa-10', 'Anrich Nortje', 'A. Nortje', 20, 'Bowler', 'RHB', 'fast', 24, 30, 91, 80, '#e3be9f', '#4e3521', 'beard-short', 1.02, 0.99),
      p('sa-11', 'Tabr Shamsi', 'T. Shamsi', 26, 'Bowler', 'RHB', 'wrist-spin', 24, 24, 86, 76, '#b9825a', '#161313', 'curly', 0.98, 1.0),
    ],
  },
  mum: {
    id: 'mum',
    name: 'Mumbai Domestic',
    shortName: 'MUM',
    primaryColor: '#1d4ed8',
    secondaryColor: '#f8fafc',
    accentColor: '#fbbf24',
    helmetColor: '#1e3a8a',
    padColor: '#f1f5f9',
    flagColors: ['#1d4ed8', '#f8fafc', '#fbbf24'],
    popularity: 0.62,
    isDomestic: true,
    players: [
      p('mum-1', 'Yash Jaiswal', 'Y. Jaiswal', 64, 'Batter', 'LHB', 'leg-spin', 88, 90, 28, 88, '#c58b63', '#171414', 'fade', 0.99, 0.95),
      p('mum-2', 'Prithvi Shaw', 'P. Shaw', 100, 'Batter', 'RHB', 'off-spin', 83, 88, 18, 79, '#be845b', '#171414', 'short', 0.96, 1.02),
      p('mum-3', 'Ajinkya Raha', 'A. Raha', 27, 'Batter', 'RHB', 'seam', 86, 76, 20, 89, '#c78d65', '#191514', 'short', 0.96, 0.96, { isCaptain: true }),
      p('mum-4', 'Shrey Iyer', 'S. Iyer', 41, 'Batter', 'RHB', 'leg-spin', 88, 89, 24, 87, '#c2885f', '#171414', 'beard-short', 1.01, 0.98),
      p('mum-5', 'Sarf Khan', 'S. Khan', 97, 'Batter', 'RHB', 'leg-spin', 85, 86, 22, 76, '#c1865d', '#161313', 'beard-short', 0.95, 1.08),
      p('mum-6', 'Hardik Tamore', 'H. Tamore', 24, 'Wicketkeeper', 'RHB', 'off-spin', 74, 72, 14, 83, '#c38a62', '#171414', 'short', 0.98, 0.97, { isKeeper: true }),
      p('mum-7', 'Shardul Thak', 'S. Thak', 54, 'All-rounder', 'RHB', 'swing', 68, 79, 82, 81, '#c0875f', '#181414', 'beard-short', 0.99, 1.01),
      p('mum-8', 'Tanush Kotia', 'T. Kotia', 19, 'All-rounder', 'RHB', 'off-spin', 70, 68, 81, 80, '#c68d65', '#171414', 'short', 1.02, 0.96),
      p('mum-9', 'Shams Mulani', 'S. Mulani', 14, 'All-rounder', 'LHB', 'left-arm-orthodox', 71, 66, 82, 82, '#c89069', '#191514', 'fade', 1.0, 0.96),
      p('mum-10', 'Mohit Avasthi', 'M. Avasthi', 32, 'Bowler', 'RHB', 'seam', 32, 30, 80, 77, '#c48a62', '#181515', 'short', 1.03, 0.97),
      p('mum-11', 'Tush Deshpan', 'T. Deshpan', 96, 'Bowler', 'LHB', 'fast', 30, 32, 82, 79, '#be845b', '#171414', 'fade', 1.01, 0.98),
    ],
  },
};

export const TEAM_LIST: TeamData[] = Object.values(TEAMS);

const customTeamOverrides: Record<string, TeamData> = {};

export function setCustomTeamOverride(team: TeamData | null, teamId?: string): void {
  if (!team) {
    if (teamId) {
      delete customTeamOverrides[teamId];
    } else {
      Object.keys(customTeamOverrides).forEach((k) => delete customTeamOverrides[k]);
    }
    return;
  }
  customTeamOverrides[team.id] = team;
}

export function getCustomTeamOverride(id: string): TeamData | null {
  return customTeamOverrides[id] ?? null;
}

export function getTeamById(id: string): TeamData {
  return customTeamOverrides[id] ?? TEAMS[id] ?? TEAMS.ind;
}

export function getStadiumById(id: StadiumId): StadiumSpec {
  return STADIUMS[id] ?? STADIUMS.ahmedabad;
}

export function getPlayerById(teamId: string, playerId: string): PlayerProfile {
  const team = getTeamById(teamId);
  return team.players.find((pl) => pl.id === playerId) ?? team.players[0];
}
