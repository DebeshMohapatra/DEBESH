import { FORMAT_META, getStadiumById, getTeamById } from './data';
import { formatMeters, formatSpeedKph } from './formatters';
import { generateMatchMediaItem } from './media';
import {
  BallEvent,
  BallTrajectory,
  BattingLine,
  BowlingLine,
  CameraAngle,
  CrowdMetrics,
  CrowdReaction,
  DeliveryType,
  DismissalType,
  FieldingOutcome,
  InningsState,
  MatchConfig,
  MatchState,
  MilestoneType,
  PlayerProfile,
  PlayerRuntimeState,
  ReplayClip,
  ShotType,
  SponsorDeal,
  TacticalOrders,
  WeatherCondition,
} from './types';

// Deterministic Mulberry32 PRNG for reproducible tests & replays
export function nextRand(state: { rngState: number }): number {
  state.rngState = (state.rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(state.rngState ^ (state.rngState >>> 15), 1 | state.rngState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function formatOvers(balls: number): string {
  const full = Math.floor(balls / 6);
  const rem = balls % 6;
  return `${full}.${rem}`;
}

export function computeRunRate(runs: number, balls: number): string {
  if (balls <= 0) return '0.00';
  return ((runs * 6) / balls).toFixed(2);
}

export function computeRequiredRate(
  target: number | undefined,
  runs: number,
  ballsLeft: number
): string {
  if (!target || ballsLeft <= 0) return '0.00';
  const needed = Math.max(0, target - runs);
  return ((needed * 6) / ballsLeft).toFixed(2);
}

export function computeCrowdAttendance(
  config: MatchConfig,
  liveTension = 0.4
): CrowdMetrics {
  const stadium = getStadiumById(config.stadiumId);
  const home = getTeamById(config.homeTeamId);
  const away = getTeamById(config.awayTeamId);
  const fmt = FORMAT_META[config.format];

  const isIndPak =
    (home.id === 'ind' && away.id === 'pak') ||
    (home.id === 'pak' && away.id === 'ind');
  const isIndAus =
    (home.id === 'ind' && away.id === 'aus') ||
    (home.id === 'aus' && away.id === 'ind');
  const isEngAus =
    (home.id === 'eng' && away.id === 'aus') ||
    (home.id === 'aus' && away.id === 'eng');
  const isHighRivalry = isIndPak || isIndAus || isEngAus;

  const avgPop = (home.popularity + away.popularity) * 0.5;
  const pricePenalty = Math.max(0, (config.ticketPriceFactor - 0.85) * 0.22);
  const weatherPenalty =
    config.weather === 'heavy-rain'
      ? 0.2
      : config.weather === 'rain'
        ? 0.1
        : 0;

  let occupancy =
    fmt.crowdBase * 0.45 +
    config.matchImportance * 0.35 +
    avgPop * 0.22 +
    (isHighRivalry ? 0.16 : 0) -
    pricePenalty -
    weatherPenalty;

  occupancy = Math.max(0.18, Math.min(1.0, occupancy));
  const attendance = Math.round(stadium.capacity * occupancy);

  const intensity = Math.max(
    0.2,
    Math.min(
      1.0,
      occupancy * 0.65 +
        liveTension * 0.25 +
        (isIndPak ? 0.2 : isHighRivalry ? 0.1 : 0) +
        (config.format === 'WORLD_CUP' ? 0.12 : 0)
    )
  );

  let label = 'Steady Crowd';
  if (config.format === 'WORLD_CUP') label = 'World Cup Sell-Out';
  else if (isIndPak) label = 'Electric Rivalry Full House';
  else if (config.format === 'DOMESTIC') label = 'Intimate Domestic Crowd';
  else if (occupancy >= 0.92) label = 'Packed Capacity';
  else if (occupancy >= 0.72) label = 'Roaring Stands';
  else if (occupancy >= 0.5) label = 'Traditional Crowd';

  return { occupancy, attendance, intensity, isHighRivalry, label };
}

function getWeatherModifiers(weather: WeatherCondition, timeOfDay: MatchConfig['timeOfDay']) {
  const isOvercast = weather === 'cloudy' || weather === 'overcast';
  const isRain = weather === 'rain' || weather === 'heavy-rain';
  const isDew = timeOfDay === 'night' && !isRain;
  return {
    swingBonus: isOvercast ? 0.18 : isRain ? 0.12 : 0,
    spinPenalty: isDew ? 0.16 : isRain ? 0.22 : 0,
    outfieldSlow: weather === 'heavy-rain' ? 0.22 : weather === 'rain' ? 0.12 : 0,
    isDew,
  };
}

function initRuntimeMap(homeId: string, awayId: string): Record<string, PlayerRuntimeState> {
  const map: Record<string, PlayerRuntimeState> = {};
  for (const pl of [...getTeamById(homeId).players, ...getTeamById(awayId).players]) {
    map[pl.id] = { stamina: 100, riskLevel: 28, confidence: 65, ballsPlayedOrBowled: 0 };
  }
  return map;
}

function ensureRuntime(map: Record<string, PlayerRuntimeState>, id: string): PlayerRuntimeState {
  if (!map[id]) {
    map[id] = { stamina: 100, riskLevel: 28, confidence: 65, ballsPlayedOrBowled: 0 };
  }
  return map[id];
}

function createInnings(
  inningsNumber: 1 | 2,
  battingTeamId: string,
  bowlingTeamId: string,
  maxOvers: number
): InningsState {
  const batTeam = getTeamById(battingTeamId);
  const bowlTeam = getTeamById(bowlingTeamId);

  const opener1 = batTeam.players[0];
  const opener2 = batTeam.players[1];
  const openingBowler = bowlTeam.players[9] ?? bowlTeam.players[10];

  const battingCard: Record<string, BattingLine> = {};
  for (const pl of batTeam.players) {
    battingCard[pl.id] = {
      playerId: pl.id,
      name: pl.name,
      shortName: pl.shortName,
      runs: 0,
      balls: 0,
      fours: 0,
      sixes: 0,
      isOut: false,
      dismissalText: 'did not bat',
      onStrike: pl.id === opener1.id,
    };
  }
  battingCard[opener1.id].dismissalText = 'batting';
  battingCard[opener2.id].dismissalText = 'batting';

  const bowlingCard: Record<string, BowlingLine> = {};
  for (const pl of bowlTeam.players) {
    bowlingCard[pl.id] = {
      playerId: pl.id,
      name: pl.name,
      shortName: pl.shortName,
      balls: 0,
      maidens: 0,
      runs: 0,
      wickets: 0,
      dots: 0,
      currentOverRuns: 0,
    };
  }

  return {
    inningsNumber,
    battingTeamId,
    bowlingTeamId,
    runs: 0,
    wickets: 0,
    ballsBowled: 0,
    maxBalls: maxOvers * 6,
    extras: 0,
    strikerId: opener1.id,
    nonStrikerId: opener2.id,
    currentBowlerId: openingBowler.id,
    battingOrderNextIndex: 2,
    partnershipRuns: 0,
    partnershipBalls: 0,
    recentBallCodes: [],
    battingCard,
    bowlingCard,
    fallOfWickets: [],
    events: [],
    overSummaries: [],
    consecutiveWicketsByBowler: {},
    completed: false,
  };
}

export function createMatchState(config: MatchConfig): MatchState {
  const seedObj = { rngState: config.seed || 20261221 };
  const tossWinnerId = nextRand(seedObj) < 0.5 ? config.homeTeamId : config.awayTeamId;
  const tossDecision: 'bat' | 'bowl' =
    config.weather === 'overcast' || config.timeOfDay === 'night'
      ? nextRand(seedObj) < 0.65
        ? 'bowl'
        : 'bat'
      : nextRand(seedObj) < 0.6
        ? 'bat'
        : 'bowl';

  const firstBat =
    tossDecision === 'bat'
      ? tossWinnerId
      : tossWinnerId === config.homeTeamId
        ? config.awayTeamId
        : config.homeTeamId;
  const firstBowl = firstBat === config.homeTeamId ? config.awayTeamId : config.homeTeamId;

  const crowd = computeCrowdAttendance(config, 0.35);

  return {
    config,
    phase: 'toss',
    tossWinnerId,
    tossDecision,
    currentInningsIndex: 0,
    innings: [createInnings(1, firstBat, firstBowl, config.oversPerInnings), null],
    tactics: {
      battingAggression:
        config.format === 'TEST' || config.format === 'DOMESTIC' ? 'balanced' : 'aggressive',
      battingIntent: 'auto',
      bowlingPlan: 'line-length',
      deliveryChoice: 'auto',
      targetLine: 'auto',
      fieldPreset: 'balanced',
    },
    crowd,
    rngState: seedObj.rngState,
    playerRuntime: initRuntimeMap(config.homeTeamId, config.awayTeamId),
    pendingSelection: null,
    sponsorEarningsLakhs: 0,
    mediaFeed: [],
  };
}

export function applyTossDecision(
  state: MatchState,
  tossWinnerId: string,
  decision: 'bat' | 'bowl'
): MatchState {
  const firstBat =
    decision === 'bat'
      ? tossWinnerId
      : tossWinnerId === state.config.homeTeamId
        ? state.config.awayTeamId
        : state.config.homeTeamId;
  const firstBowl =
    firstBat === state.config.homeTeamId
      ? state.config.awayTeamId
      : state.config.homeTeamId;

  return {
    ...state,
    phase: 'live',
    tossWinnerId,
    tossDecision: decision,
    currentInningsIndex: 0,
    innings: [createInnings(1, firstBat, firstBowl, state.config.oversPerInnings), null],
    target: undefined,
    resultText: undefined,
    winnerTeamId: undefined,
    playerOfTheMatchId: undefined,
    pendingSelection: null,
    playerRuntime: initRuntimeMap(state.config.homeTeamId, state.config.awayTeamId),
    sponsorEarningsLakhs: 0,
  };
}

export function selectNextBatter(state: MatchState, batterId: string): MatchState {
  const inn = getActiveInnings(state);
  const line = inn.battingCard[batterId];
  if (!line || line.isOut || batterId === inn.strikerId || batterId === inn.nonStrikerId) {
    return state;
  }

  // On ball 6 of an over, simulateBall swaps strikerId and nonStrikerId before the user
  // picks the replacement batter, leaving the dismissed batter at nonStrikerId.
  const replaceNonStriker = Boolean(
    inn.battingCard[inn.nonStrikerId]?.isOut && !inn.battingCard[inn.strikerId]?.isOut
  );

  const nextStrikerId = replaceNonStriker ? inn.strikerId : batterId;
  const nextNonStrikerId = replaceNonStriker ? batterId : inn.nonStrikerId;
  const updatedCard = {
    ...inn.battingCard,
    [batterId]: {
      ...line,
      dismissalText: 'batting',
      onStrike: !replaceNonStriker,
    },
  };
  if (replaceNonStriker && updatedCard[nextStrikerId]) {
    updatedCard[nextStrikerId] = { ...updatedCard[nextStrikerId], onStrike: true };
  } else if (!replaceNonStriker && updatedCard[nextNonStrikerId]) {
    updatedCard[nextNonStrikerId] = { ...updatedCard[nextNonStrikerId], onStrike: false };
  }

  const updatedInn: InningsState = {
    ...inn,
    strikerId: nextStrikerId,
    nonStrikerId: nextNonStrikerId,
    battingCard: updatedCard,
  };
  const innings: [InningsState, InningsState | null] = [state.innings[0], state.innings[1]];
  innings[state.currentInningsIndex] = updatedInn;

  const needsNextBowler =
    inn.ballsBowled > 0 &&
    inn.ballsBowled % 6 === 0 &&
    inn.ballsBowled < inn.maxBalls &&
    inn.wickets < 10;

  return {
    ...state,
    innings,
    pendingSelection: needsNextBowler ? 'next-bowler' : null,
  };
}

export function selectNextBowler(state: MatchState, bowlerId: string): MatchState {
  const inn = getActiveInnings(state);
  if (!inn.bowlingCard[bowlerId]) return state;
  const updatedInn: InningsState = { ...inn, currentBowlerId: bowlerId };
  const innings: [InningsState, InningsState | null] = [state.innings[0], state.innings[1]];
  innings[state.currentInningsIndex] = updatedInn;
  return { ...state, innings, pendingSelection: null };
}

export function getAvailableBatters(state: MatchState): PlayerProfile[] {
  const inn = getActiveInnings(state);
  const team = getTeamById(inn.battingTeamId);
  return team.players.filter((pl) => {
    const line = inn.battingCard[pl.id];
    return line && !line.isOut && pl.id !== inn.nonStrikerId && pl.id !== inn.strikerId;
  });
}

export function getAvailableBowlers(state: MatchState): PlayerProfile[] {
  const inn = getActiveInnings(state);
  const team = getTeamById(inn.bowlingTeamId);
  return team.players.filter((pl) => pl.id !== state.lastBowlerId);
}

function chooseNextBowlerAuto(innings: InningsState, currentBowlerId: string): string {
  const bowlTeam = getTeamById(innings.bowlingTeamId);
  const candidates = [...bowlTeam.players]
    .sort((a, b) => b.bowlingRating - a.bowlingRating)
    .slice(0, 5)
    .filter((pl) => pl.id !== currentBowlerId);
  if (candidates.length === 0) return currentBowlerId;
  const overNum = Math.floor(innings.ballsBowled / 6);
  return candidates[overNum % candidates.length].id;
}

function evaluateWeaknessMatch(
  batter: PlayerProfile,
  bowler: PlayerProfile,
  delivery: DeliveryType,
  isDeathOvers: boolean,
  isDew: boolean
): { batterWeaknessHit?: string; bowlerWeaknessHit?: string } {
  let batterWeaknessHit: string | undefined;
  let bowlerWeaknessHit: string | undefined;

  if (delivery === 'bouncer' && batter.battingWeaknesses.includes('Short Ball')) {
    batterWeaknessHit = 'Short Ball';
  } else if (delivery === 'yorker' && batter.battingWeaknesses.includes('Inswinging Yorker')) {
    batterWeaknessHit = 'Inswinging Yorker';
  } else if (delivery === 'swing' && batter.battingWeaknesses.includes('Wide Swing')) {
    batterWeaknessHit = 'Wide Swing';
  } else if (delivery === 'left-arm-orthodox' && batter.battingWeaknesses.includes('Left-Arm Spin')) {
    batterWeaknessHit = 'Left-Arm Spin';
  } else if ((delivery === 'wrist-spin' || delivery === 'leg-spin') && batter.battingWeaknesses.includes('Wrist Spin')) {
    batterWeaknessHit = 'Wrist Spin';
  } else if (delivery === 'slower' && batter.battingWeaknesses.includes('Slower Ball')) {
    batterWeaknessHit = 'Slower Ball';
  }

  if (isDeathOvers && bowler.bowlingWeaknesses.includes('Death Pressure')) {
    bowlerWeaknessHit = 'Death Pressure';
  } else if (isDew && !bowler.isPace && bowler.bowlingWeaknesses.includes('Dew Grip Loss')) {
    bowlerWeaknessHit = 'Dew Grip Loss';
  } else if (batter.battingHand === 'LHB' && !bowler.isPace && bowler.bowlingWeaknesses.includes('Left-Hand Sweepers')) {
    bowlerWeaknessHit = 'Left-Hand Sweepers';
  } else if (isDeathOvers && bowler.bowlingWeaknesses.includes('Full Tosses')) {
    bowlerWeaknessHit = 'Full Tosses';
  }

  return { batterWeaknessHit, bowlerWeaknessHit };
}

function chooseDeliveryType(
  bowler: PlayerProfile,
  tactics: TacticalOrders,
  rng: { rngState: number }
): DeliveryType {
  if (tactics.deliveryChoice && tactics.deliveryChoice !== 'auto') {
    return tactics.deliveryChoice;
  }
  const r = nextRand(rng);
  if (!bowler.isPace) {
    return bowler.bowlingStyle;
  }
  if (tactics.bowlingPlan === 'yorker-death') {
    if (r < 0.48) return 'yorker';
    if (r < 0.72) return 'slower';
    return bowler.bowlingStyle;
  }
  if (tactics.bowlingPlan === 'short-stuff') {
    if (r < 0.46) return 'bouncer';
    if (r < 0.68) return 'slower';
    return 'fast';
  }
  if (r < 0.16) return 'yorker';
  if (r < 0.30) return 'bouncer';
  if (r < 0.44) return 'slower';
  if (r < 0.65) return 'swing';
  if (r < 0.85) return 'seam';
  return 'fast';
}

function chooseShotForOutcome(
  delivery: DeliveryType,
  runs: number,
  isWicket: boolean,
  dismissal: DismissalType,
  batter: PlayerProfile,
  intent: TacticalOrders['battingIntent'],
  rng: { rngState: number }
): { shot: ShotType; angleDeg: number } {
  const r = nextRand(rng);
  const isLeft = batter.battingHand === 'LHB';
  const sign = isLeft ? -1 : 1;

  if (dismissal === 'stumped') return { shot: 'lofted-drive', angleDeg: 10 * sign };

  if (intent === 'pull-hook' && runs >= 1) return { shot: r < 0.5 ? 'pull' : 'hook', angleDeg: -74 * sign };
  if (intent === 'sweep-scoop' && runs >= 1) return { shot: r < 0.5 ? 'sweep' : 'reverse-sweep', angleDeg: (r < 0.5 ? -72 : 88) * sign };
  if (intent === 'cover-drive' && runs >= 1) return { shot: r < 0.6 ? 'cover-drive' : 'square-drive', angleDeg: 48 * sign };
  if (intent === 'lofted-straight' && runs >= 4) return { shot: r < 0.25 ? 'helicopter' : 'lofted-drive', angleDeg: 14 * sign };
  if (intent === 'defence' && runs === 0) return { shot: r < 0.5 ? 'forward-defence' : 'back-foot-defence', angleDeg: 22 * sign };

  if (runs === 6) {
    if (delivery === 'yorker' && r < 0.4) return { shot: 'helicopter', angleDeg: -35 * sign };
    if (delivery === 'bouncer') return { shot: r < 0.5 ? 'hook' : 'pull', angleDeg: -72 * sign };
    if (delivery.includes('spin') || delivery === 'left-arm-orthodox') {
      return { shot: r < 0.55 ? 'lofted-drive' : 'sweep', angleDeg: (r < 0.55 ? 25 : -68) * sign };
    }
    return {
      shot: r < 0.45 ? 'lofted-drive' : r < 0.75 ? 'pull' : 'straight-drive',
      angleDeg: (r < 0.45 ? 28 : r < 0.75 ? -78 : 4) * sign,
    };
  }
  if (runs === 4) {
    if (delivery === 'bouncer') return { shot: 'pull', angleDeg: -82 * sign };
    if (delivery.includes('spin') || delivery === 'left-arm-orthodox') {
      const s = r < 0.34 ? 'sweep' : r < 0.55 ? 'reverse-sweep' : r < 0.78 ? 'cover-drive' : 'cut';
      const a = s === 'sweep' ? -70 : s === 'reverse-sweep' ? 88 : s === 'cover-drive' ? 42 : 92;
      return { shot: s, angleDeg: a * sign };
    }
    const pool: [ShotType, number][] = [
      ['cover-drive', 44],
      ['straight-drive', 8],
      ['square-drive', 74],
      ['cut', 102],
      ['pull', -76],
    ];
    const [s, a] = pool[Math.floor(r * pool.length)];
    return { shot: s, angleDeg: a * sign };
  }
  if (isWicket && dismissal === 'caught') {
    const pool: [ShotType, number][] = [
      ['lofted-drive', 22],
      ['pull', -74],
      ['cover-drive', 52],
      ['cut', 105],
      ['sweep', -64],
    ];
    const [s, a] = pool[Math.floor(r * pool.length)];
    return { shot: s, angleDeg: a * sign };
  }
  if (runs === 0) {
    if (r < 0.2) return { shot: 'leave', angleDeg: 0 };
    if (r < 0.55) return { shot: 'forward-defence', angleDeg: 22 * sign };
    return { shot: 'back-foot-defence', angleDeg: 55 * sign };
  }
  const pool: [ShotType, number][] = [
    ['cover-drive', 48],
    ['straight-drive', 14],
    ['paddle-sweep', -132],
    ['square-drive', 78],
    ['pull', -64],
    ['cut', 108],
    ['sweep', -78],
  ];
  const [s, a] = pool[Math.floor(r * pool.length)];
  return { shot: s, angleDeg: a * sign };
}

function buildTrajectory(
  boundaryRadius: number,
  delivery: DeliveryType,
  targetLine: TacticalOrders['targetLine'],
  runs: number,
  isWicket: boolean,
  dismissal: DismissalType,
  angleDeg: number,
  rng: { rngState: number }
): {
  trajectory: BallTrajectory;
  pitchLine: number;
  pitchLength: number;
  wagonDistanceNorm: number;
  fieldingOutcome: FieldingOutcome;
} {
  const release = { x: nextRand(rng) < 0.5 ? -0.62 : 0.62, y: 2.08, z: 10.6 };
  const pitchLine =
    targetLine === 'outside-off'
      ? 0.22 + nextRand(rng) * 0.22
      : targetLine === 'leg-side'
        ? -0.35 + nextRand(rng) * 0.18
        : targetLine === 'stumps'
          ? (nextRand(rng) - 0.5) * 0.18
          : (nextRand(rng) - 0.5) * 0.62;

  const pitchLength =
    delivery === 'yorker'
      ? 0.08 + nextRand(rng) * 0.08
      : delivery === 'bouncer'
        ? 0.68 + nextRand(rng) * 0.2
        : 0.22 + nextRand(rng) * 0.34;

  // Realistic lateral air swing & pitch spin turn
  const swingDeviationX =
    delivery === 'swing' ? (nextRand(rng) < 0.5 ? -0.36 : 0.36) : delivery === 'seam' ? 0.12 : 0;
  const spinDeviationX =
    delivery === 'off-spin'
      ? -0.45
      : delivery === 'leg-spin' || delivery === 'wrist-spin'
        ? 0.48
        : delivery === 'left-arm-orthodox'
          ? 0.38
          : 0;

  const bounceZ = -9.1 + pitchLength * 13.5;
  const bounce = { x: pitchLine * 0.85 + swingDeviationX * 0.65, y: 0.036, z: bounceZ };
  const contactY = delivery === 'yorker' ? 0.16 : delivery === 'bouncer' ? 1.48 : 0.72 + nextRand(rng) * 0.35;
  const contact = { x: pitchLine * 0.42 + swingDeviationX * 0.4 + spinDeviationX * 0.65, y: contactY, z: -8.9 };

  const rad = (angleDeg * Math.PI) / 180;
  const dirX = Math.sin(rad);
  const dirZ = Math.cos(rad);

  if (isWicket && (dismissal === 'bowled' || dismissal === 'lbw' || dismissal === 'stumped')) {
    return {
      trajectory: {
        release,
        bounce,
        contact: { x: 0, y: dismissal === 'lbw' ? 0.48 : 0.42, z: -9.7 },
        apex: { x: pitchLine * 0.2, y: 0.62, z: -9.3 },
        landing: { x: 0, y: 0.35, z: -10.2 },
        final: { x: (nextRand(rng) - 0.5) * 1.4, y: 0.04, z: -13.2 },
        isAerial: false,
        hitStumps: dismissal === 'bowled' || dismissal === 'stumped',
        reachedBoundary: false,
        clearedBoundary: false,
        swingDeviationX,
        spinDeviationX,
        distanceMeters: 0,
      },
      pitchLine,
      pitchLength,
      wagonDistanceNorm: 0.06,
      fieldingOutcome: dismissal === 'stumped' ? 'stumping' : 'wicketkeeping',
    };
  }

  if (runs === 6) {
    const dist = boundaryRadius + 8 + nextRand(rng) * 18;
    const apexH = 14 + nextRand(rng) * 11;
    const landing = { x: dirX * dist, y: 2.8, z: -8.9 + dirZ * dist };
    return {
      trajectory: {
        release,
        bounce,
        contact,
        apex: { x: dirX * dist * 0.48, y: apexH, z: -8.9 + dirZ * dist * 0.48 },
        landing,
        final: landing,
        isAerial: true,
        hitStumps: false,
        reachedBoundary: true,
        clearedBoundary: true,
        swingDeviationX,
        spinDeviationX,
        distanceMeters: Math.round(dist * 10) / 10,
      },
      pitchLine,
      pitchLength,
      wagonDistanceNorm: dist / boundaryRadius,
      fieldingOutcome: 'stands',
    };
  }

  if (runs === 4) {
    const dist = boundaryRadius + 0.6;
    const isLofted = nextRand(rng) < 0.28;
    const landDist = isLofted ? boundaryRadius * 0.8 : boundaryRadius * 0.36;
    return {
      trajectory: {
        release,
        bounce,
        contact,
        apex: { x: dirX * landDist * 0.55, y: isLofted ? 6.4 : 1.15, z: -8.9 + dirZ * landDist * 0.55 },
        landing: { x: dirX * landDist, y: 0.04, z: -8.9 + dirZ * landDist },
        final: { x: dirX * dist, y: 0.04, z: -8.9 + dirZ * dist },
        isAerial: isLofted,
        hitStumps: false,
        reachedBoundary: true,
        clearedBoundary: false,
        swingDeviationX,
        spinDeviationX,
        distanceMeters: Math.round(dist * 10) / 10,
      },
      pitchLine,
      pitchLength,
      wagonDistanceNorm: 1.01,
      fieldingOutcome: nextRand(rng) < 0.35 ? 'boundary-save' : 'clean-boundary',
    };
  }

  if (isWicket && dismissal === 'caught') {
    const dist = 16 + nextRand(rng) * (boundaryRadius * 0.55);
    const catchPt = { x: dirX * dist, y: 1.25, z: -8.9 + dirZ * dist };
    return {
      trajectory: {
        release,
        bounce,
        contact,
        apex: { x: dirX * dist * 0.5, y: 7 + nextRand(rng) * 7, z: -8.9 + dirZ * dist * 0.5 },
        landing: catchPt,
        final: catchPt,
        isAerial: true,
        hitStumps: false,
        reachedBoundary: false,
        clearedBoundary: false,
        swingDeviationX,
        spinDeviationX,
        distanceMeters: Math.round(dist * 10) / 10,
        fielderTarget: catchPt,
      },
      pitchLine,
      pitchLength,
      wagonDistanceNorm: dist / boundaryRadius,
      fieldingOutcome: nextRand(rng) < 0.45 ? 'diving-catch' : 'high-catch',
    };
  }

  if (isWicket && dismissal === 'run-out') {
    const dist = 20 + nextRand(rng) * 20;
    const fielderPt = { x: dirX * dist, y: 0.04, z: -8.9 + dirZ * dist };
    return {
      trajectory: {
        release,
        bounce,
        contact,
        apex: { x: dirX * dist * 0.45, y: 0.85, z: -8.9 + dirZ * dist * 0.45 },
        landing: fielderPt,
        final: { x: 0, y: 0.45, z: -10.06 },
        isAerial: false,
        hitStumps: true,
        reachedBoundary: false,
        clearedBoundary: false,
        swingDeviationX,
        spinDeviationX,
        distanceMeters: Math.round(dist * 10) / 10,
        fielderTarget: fielderPt,
        throwToStumps: { x: 0, y: 0.45, z: -10.06 },
      },
      pitchLine,
      pitchLength,
      wagonDistanceNorm: dist / boundaryRadius,
      fieldingOutcome: 'direct-hit-throw',
    };
  }

  if (runs === 0) {
    const dist = nextRand(rng) < 0.25 ? 2.5 : 8 + nextRand(rng) * 14;
    const pt = { x: dirX * dist, y: 0.04, z: -8.9 + dirZ * dist };
    return {
      trajectory: {
        release,
        bounce,
        contact,
        apex: { x: dirX * dist * 0.4, y: 0.55, z: -8.9 + dirZ * dist * 0.4 },
        landing: pt,
        final: pt,
        isAerial: false,
        hitStumps: false,
        reachedBoundary: false,
        clearedBoundary: false,
        swingDeviationX,
        spinDeviationX,
        distanceMeters: Math.round(dist * 10) / 10,
        fielderTarget: pt,
      },
      pitchLine,
      pitchLength,
      wagonDistanceNorm: dist / boundaryRadius,
      fieldingOutcome: nextRand(rng) < 0.35 ? 'wicketkeeping' : 'ground-fielding',
    };
  }

  const norm =
    runs === 1
      ? 0.38 + nextRand(rng) * 0.2
      : runs === 2
        ? 0.62 + nextRand(rng) * 0.2
        : 0.82 + nextRand(rng) * 0.14;
  const dist = boundaryRadius * norm;
  const pt = { x: dirX * dist, y: 0.04, z: -8.9 + dirZ * dist };
  return {
    trajectory: {
      release,
      bounce,
      contact,
      apex: { x: dirX * dist * 0.45, y: 1.4 + runs * 0.8, z: -8.9 + dirZ * dist * 0.45 },
      landing: { x: dirX * dist * 0.68, y: 0.04, z: -8.9 + dirZ * dist * 0.68 },
      final: pt,
      isAerial: false,
      hitStumps: false,
      reachedBoundary: false,
      clearedBoundary: false,
      swingDeviationX,
      spinDeviationX,
      distanceMeters: Math.round(dist * 10) / 10,
      fielderTarget: pt,
      throwToStumps: { x: 0, y: 0.85, z: runs === 1 ? -10.06 : 10.06 },
    },
    pitchLine,
    pitchLength,
    wagonDistanceNorm: norm,
    fieldingOutcome: runs >= 2 ? 'relay-throw' : nextRand(rng) < 0.25 ? 'run-out-attempt' : 'ground-fielding',
  };
}

export function generateCommentary(event: BallEvent, state: MatchState): string {
  const fmt = state.config.format;
  const bowl = event.bowlerName;
  const bat = event.strikerName;
  const speed = formatSpeedKph(event.ballSpeedKph);
  const shotLabel = event.shotType.replace(/-/g, ' ');
  const isFinal = fmt === 'WORLD_CUP';
  const weakNote = event.weaknessExploited ? ` Exposed weakness: ${event.weaknessExploited}!` : '';
  const clutchNote = event.clutchTriggered ? ' Pure clutch composure!' : '';

  if (event.wicketStatus) {
    if (event.dismissalType === 'bowled') {
      return isFinal
        ? `TIMBER! ${bowl} shatters the stumps at ${speed}! ${bat} is beaten all ends up!${weakNote}`
        : `CLEAN BOWLED! ${bowl} zips a ${event.deliveryType} at ${speed} through ${bat}'s gate.${weakNote}`;
    }
    if (event.dismissalType === 'caught') {
      return `WICKET! ${bat} plays the ${shotLabel} off ${bowl} and falls to a sharp ${event.fieldingOutcome.replace(/-/g, ' ')}!${weakNote}`;
    }
    if (event.dismissalType === 'lbw') {
      return `LBW! Huge appeal upheld — ${bowl} pins ${bat} in front at ${speed}.${weakNote}`;
    }
    if (event.dismissalType === 'stumped') {
      return `STUMPED! Lightning glovework catches ${bat} out of the crease off ${bowl}!`;
    }
    return `DIRECT HIT! ${bat} is run out attempting a risky single!`;
  }

  if (event.runs === 6) {
    const dist = formatMeters(event.ballTrajectory.distanceMeters ?? 82);
    return `MAXIMUM (${dist})! ${bat} launches ${bowl}'s ${event.deliveryType} with a ${shotLabel} into the stands!${clutchNote}`;
  }
  if (event.runs === 4) {
    return `FOUR! Crisp ${shotLabel} by ${bat} off ${bowl} (${speed}) racing to the rope.${weakNote}`;
  }
  if (event.runs === 3) return `Superb running! ${bat} drives into the deep and sprints back for three.`;
  if (event.runs === 2) return `Smartly placed by ${bat} off ${bowl} for a brisk couple.`;
  if (event.runs === 1) return `${bat} rotates strike with a tidy ${shotLabel} off ${bowl}.`;
  if (event.shotType === 'leave') return `Watchful leave outside off to ${bowl}'s ${speed} ${event.deliveryType}.`;
  return `Solid ${shotLabel} from ${bat} against ${bowl} (${speed}) — no run.`;
}

export interface SimulateBallOptions {
  overrideOrders?: Partial<TacticalOrders>;
  manualSelection?: boolean;
  sponsors?: Record<'title' | 'kit' | 'partner', SponsorDeal>;
}

export function simulateBall(
  prevState: MatchState,
  overrideOrOpts?: Partial<TacticalOrders> | SimulateBallOptions
): { state: MatchState; event: BallEvent } {
  const opts: SimulateBallOptions =
    overrideOrOpts &&
    ('overrideOrders' in overrideOrOpts || 'manualSelection' in overrideOrOpts || 'sponsors' in overrideOrOpts)
      ? (overrideOrOpts as SimulateBallOptions)
      : { overrideOrders: overrideOrOpts as Partial<TacticalOrders> | undefined };

  const rng = { rngState: prevState.rngState };
  const playerRuntime: Record<string, PlayerRuntimeState> = {};
  for (const [k, v] of Object.entries(prevState.playerRuntime ?? {})) {
    playerRuntime[k] = { ...v };
  }

  const state: MatchState = {
    ...prevState,
    tactics: opts.overrideOrders ? { ...prevState.tactics, ...opts.overrideOrders } : prevState.tactics,
    playerRuntime,
    pendingSelection: null,
    mediaFeed: [...(prevState.mediaFeed ?? [])],
    innings: [
      {
        ...prevState.innings[0],
        battingCard: { ...prevState.innings[0].battingCard },
        bowlingCard: { ...prevState.innings[0].bowlingCard },
        fallOfWickets: [...prevState.innings[0].fallOfWickets],
        events: [...prevState.innings[0].events],
        overSummaries: [...prevState.innings[0].overSummaries],
        recentBallCodes: [...prevState.innings[0].recentBallCodes],
        consecutiveWicketsByBowler: { ...prevState.innings[0].consecutiveWicketsByBowler },
      },
      prevState.innings[1]
        ? {
            ...prevState.innings[1],
            battingCard: { ...prevState.innings[1].battingCard },
            bowlingCard: { ...prevState.innings[1].bowlingCard },
            fallOfWickets: [...prevState.innings[1].fallOfWickets],
            events: [...prevState.innings[1].events],
            overSummaries: [...prevState.innings[1].overSummaries],
            recentBallCodes: [...prevState.innings[1].recentBallCodes],
            consecutiveWicketsByBowler: { ...prevState.innings[1].consecutiveWicketsByBowler },
          }
        : null,
    ],
  };

  if (state.phase !== 'live') state.phase = 'live';

  const inn = state.innings[state.currentInningsIndex]!;
  const batTeam = getTeamById(inn.battingTeamId);
  const bowlTeam = getTeamById(inn.bowlingTeamId);
  const stadium = getStadiumById(state.config.stadiumId);

  const striker = batTeam.players.find((pl) => pl.id === inn.strikerId) ?? batTeam.players[0];
  const nonStriker = batTeam.players.find((pl) => pl.id === inn.nonStrikerId) ?? batTeam.players[1];
  const bowler = bowlTeam.players.find((pl) => pl.id === inn.currentBowlerId) ?? bowlTeam.players[9];

  const strikerRt = ensureRuntime(playerRuntime, striker.id);
  const bowlerRt = ensureRuntime(playerRuntime, bowler.id);

  const weatherMod = getWeatherModifiers(state.config.weather, state.config.timeOfDay);
  const ballsLeft = Math.max(1, inn.maxBalls - inn.ballsBowled);
  const isDeathOvers = ballsLeft <= 18;
  const rrrVal = state.target ? ((state.target - inn.runs) * 6) / ballsLeft : 0;
  const clutchMoment =
    isDeathOvers || rrrVal >= 9.5 || inn.wickets >= 5 || state.config.format === 'WORLD_CUP';

  const agg = state.tactics.battingAggression;
  const aggMult = agg === 'assault' ? 1.38 : agg === 'aggressive' ? 1.18 : agg === 'defend' ? 0.65 : 1.0;
  const aggRisk = agg === 'assault' ? 0.048 : agg === 'aggressive' ? 0.022 : agg === 'defend' ? -0.022 : 0;

  const formatMult =
    state.config.format === 'T20' || state.config.format === 'WORLD_CUP'
      ? 1.14
      : state.config.format === 'ODI'
        ? 1.0
        : 0.72;

  const deliveryType = chooseDeliveryType(bowler, state.tactics, rng);
  const { batterWeaknessHit, bowlerWeaknessHit } = evaluateWeaknessMatch(
    striker,
    bowler,
    deliveryType,
    isDeathOvers,
    weatherMod.isDew
  );

  // Stamina effect: tired bowlers lose pace & control; tired batters lose timing
  const fatiguePenaltyBowl = Math.max(0, (70 - bowlerRt.stamina) / 100);
  const fatiguePenaltyBat = Math.max(0, (65 - strikerRt.stamina) / 100);

  // Clutch bonus in crunch moments
  const clutchBatBoost = clutchMoment ? (striker.clutchRating - 75) * 0.0022 : 0;
  const clutchBowlBoost = clutchMoment ? (bowler.clutchRating - 75) * 0.0018 : 0;
  const clutchTriggered = clutchMoment && (striker.clutchRating >= 82 || bowler.clutchRating >= 82);

  const skillDiff = (striker.battingRating - bowler.bowlingRating) / 100;

  const basePace = bowler.isPace
    ? deliveryType === 'slower'
      ? 116 + nextRand(rng) * 14
      : deliveryType === 'bouncer'
        ? 138 + nextRand(rng) * 12
        : 132 + nextRand(rng) * 17
    : 82 + nextRand(rng) * 14;
  const ballSpeedKph = Math.max(76, basePace - fatiguePenaltyBowl * 12);

  const baseWicketProb =
    state.config.format === 'TEST' || state.config.format === 'DOMESTIC' ? 0.042 : 0.062;
  const bowlingEnvBonus = bowler.isPace
    ? weatherMod.swingBonus * 0.14 + stadium.pitchPaceBias * 0.12
    : -weatherMod.spinPenalty * 0.12 - stadium.pitchPaceBias * 0.08;
  const fieldRisk =
    state.tactics.fieldPreset === 'attacking' ? 0.015 : state.tactics.fieldPreset === 'defensive' ? -0.01 : 0;
  const weaknessRisk = batterWeaknessHit ? 0.036 : 0;
  const bowlerWeakRelief = bowlerWeaknessHit ? -0.02 : 0;

  const wicketProb = Math.max(
    0.015,
    Math.min(
      0.28,
      baseWicketProb +
        aggRisk +
        bowlingEnvBonus +
        fieldRisk +
        weaknessRisk +
        bowlerWeakRelief +
        fatiguePenaltyBat * 0.06 +
        clutchBowlBoost -
        clutchBatBoost * 0.6 -
        skillDiff * 0.055
    )
  );

  // Store live calculated risk score (0-100)
  const riskSnapshot = Math.round(Math.min(98, Math.max(8, wicketProb * 420)));
  strikerRt.riskLevel = riskSnapshot;
  bowlerRt.riskLevel = Math.round(
    Math.min(95, Math.max(12, 32 + fatiguePenaltyBowl * 85 + (bowlerWeaknessHit ? 22 : 0)))
  );

  const roll = nextRand(rng);
  let runs = 0;
  let wicketStatus = false;
  let dismissalType: DismissalType = 'none';

  if (roll < wicketProb) {
    wicketStatus = true;
    const dRoll = nextRand(rng);
    if (!bowler.isPace && dRoll < 0.18) dismissalType = 'stumped';
    else if (dRoll < 0.56) dismissalType = 'caught';
    else if (dRoll < 0.78) dismissalType = 'bowled';
    else if (dRoll < 0.91) dismissalType = 'lbw';
    else dismissalType = 'run-out';
  } else {
    const r = nextRand(rng);
    const weaknessSixBoost = bowlerWeaknessHit ? 0.045 : 0;
    const sixProb = Math.max(
      0.02,
      (0.078 + (striker.powerRating - 78) * 0.0022 + weaknessSixBoost + clutchBatBoost) *
        aggMult *
        formatMult
    );
    const fourProb = Math.max(
      0.06,
      (0.145 + skillDiff * 0.08 + (bowlerWeaknessHit ? 0.05 : 0)) *
        aggMult *
        formatMult *
        (1 - weatherMod.outfieldSlow * 0.55)
    );
    const twoProb = 0.095;
    const threeProb = 0.018;
    const oneProb = 0.34;
    const dotProb = Math.max(0.12, 1 - (sixProb + fourProb + twoProb + threeProb + oneProb));

    if (r < sixProb) runs = 6;
    else if (r < sixProb + fourProb) runs = 4;
    else if (r < sixProb + fourProb + oneProb) runs = 1;
    else if (r < sixProb + fourProb + oneProb + twoProb) runs = 2;
    else if (r < sixProb + fourProb + oneProb + twoProb + threeProb) runs = 3;
    else if (r < sixProb + fourProb + oneProb + twoProb + threeProb + dotProb) runs = 0;
    else runs = 1;
  }

  // Drain stamina realistically
  strikerRt.stamina = Math.max(22, strikerRt.stamina - (1.0 + runs * 0.65));
  strikerRt.ballsPlayedOrBowled += 1;
  bowlerRt.stamina = Math.max(18, bowlerRt.stamina - (bowler.isPace ? 4.2 : 2.5));
  bowlerRt.ballsPlayedOrBowled += 1;

  const { shot, angleDeg } = chooseShotForOutcome(
    deliveryType,
    runs,
    wicketStatus,
    dismissalType,
    striker,
    state.tactics.battingIntent,
    rng
  );
  const { trajectory, pitchLine, pitchLength, wagonDistanceNorm, fieldingOutcome } = buildTrajectory(
    stadium.boundaryRadius,
    deliveryType,
    state.tactics.targetLine,
    runs,
    wicketStatus,
    dismissalType,
    angleDeg,
    rng
  );

  // Audio cue classification
  let soundCue: BallEvent['soundCue'] = 'sweet';
  if (wicketStatus && (dismissalType === 'bowled' || dismissalType === 'stumped')) soundCue = 'stumps';
  else if (wicketStatus && dismissalType === 'lbw') soundCue = 'pad';
  else if (wicketStatus && dismissalType === 'caught') soundCue = 'edge';
  else if (shot === 'leave') soundCue = 'leave';
  else if (runs === 0) soundCue = 'pad';

  const prevStrikerLine = inn.battingCard[striker.id];
  const prevBowlerLine = inn.bowlingCard[bowler.id];
  const strikerPrevRuns = prevStrikerLine.runs;
  const bowlerPrevWickets = prevBowlerLine.wickets;

  const overIndex = Math.floor(inn.ballsBowled / 6);
  const ballInOver = (inn.ballsBowled % 6) + 1;
  inn.ballsBowled += 1;

  const updatedStriker: BattingLine = {
    ...prevStrikerLine,
    runs: prevStrikerLine.runs + runs,
    balls: prevStrikerLine.balls + 1,
    fours: prevStrikerLine.fours + (runs === 4 ? 1 : 0),
    sixes: prevStrikerLine.sixes + (runs === 6 ? 1 : 0),
    isOut: wicketStatus,
    onStrike: !wicketStatus,
  };

  let dismissalText: string | undefined;
  if (wicketStatus) {
    if (dismissalType === 'bowled') dismissalText = `b ${bowler.shortName}`;
    else if (dismissalType === 'lbw') dismissalText = `lbw b ${bowler.shortName}`;
    else if (dismissalType === 'stumped') dismissalText = `st wk b ${bowler.shortName}`;
    else if (dismissalType === 'run-out') dismissalText = `run out`;
    else dismissalText = `c sub b ${bowler.shortName}`;
    updatedStriker.dismissalText = dismissalText;
  }

  inn.battingCard[striker.id] = updatedStriker;
  inn.runs += runs;
  inn.partnershipRuns += runs;
  inn.partnershipBalls += 1;

  // Sponsor live match bonuses
  if (opts.sponsors) {
    const allSp = Object.values(opts.sponsors);
    if (runs === 6) {
      state.sponsorEarningsLakhs += allSp.reduce((acc, s) => acc + s.bonusPerSixLakhs, 0);
    }
    if (wicketStatus) {
      state.sponsorEarningsLakhs += allSp.reduce((acc, s) => acc + s.bonusPerWicketLakhs, 0);
    }
  }

  const updatedBowler: BowlingLine = {
    ...prevBowlerLine,
    balls: prevBowlerLine.balls + 1,
    runs: prevBowlerLine.runs + runs,
    wickets: prevBowlerLine.wickets + (wicketStatus && dismissalType !== 'run-out' ? 1 : 0),
    dots: prevBowlerLine.dots + (runs === 0 && !wicketStatus ? 1 : 0),
    currentOverRuns: prevBowlerLine.currentOverRuns + runs,
  };

  let milestone: MilestoneType = 'none';
  if (wicketStatus && dismissalType !== 'run-out') {
    const streak = (inn.consecutiveWicketsByBowler[bowler.id] ?? 0) + 1;
    inn.consecutiveWicketsByBowler[bowler.id] = streak;
    if (streak >= 3) milestone = 'hat-trick';
    else if (bowlerPrevWickets === 4 && updatedBowler.wickets === 5) milestone = 'five-wicket-haul';
  } else {
    inn.consecutiveWicketsByBowler[bowler.id] = 0;
  }

  if (milestone === 'none' && !wicketStatus) {
    if (strikerPrevRuns < 300 && updatedStriker.runs >= 300) milestone = 'triple-century';
    else if (strikerPrevRuns < 200 && updatedStriker.runs >= 200) milestone = 'double-century';
    else if (strikerPrevRuns < 100 && updatedStriker.runs >= 100) milestone = 'century';
    else if (strikerPrevRuns < 50 && updatedStriker.runs >= 50) milestone = 'fifty';
  }

  const ballCode = wicketStatus ? 'W' : runs === 0 ? '·' : String(runs);
  if (ballInOver === 1) inn.recentBallCodes = [ballCode];
  else inn.recentBallCodes.push(ballCode);

  if (wicketStatus) {
    inn.wickets += 1;
    inn.fallOfWickets.push({
      wicketNumber: inn.wickets,
      score: inn.runs,
      oversText: formatOvers(inn.ballsBowled),
      batterName: striker.shortName,
      dismissalText: dismissalText ?? 'out',
    });
    inn.partnershipRuns = 0;
    inn.partnershipBalls = 0;

    if (inn.wickets < 10) {
      if (opts.manualSelection) {
        state.pendingSelection = 'next-batter';
      } else {
        const avail = batTeam.players.filter(
          (pl) => !inn.battingCard[pl.id].isOut && pl.id !== inn.nonStrikerId && pl.id !== striker.id
        );
        if (avail.length > 0) {
          const nextBat = avail[0];
          inn.strikerId = nextBat.id;
          inn.battingCard[nextBat.id] = {
            ...inn.battingCard[nextBat.id],
            dismissalText: 'batting',
            onStrike: true,
          };
        }
      }
    }
  } else if (runs % 2 === 1) {
    inn.battingCard[striker.id] = { ...inn.battingCard[striker.id], onStrike: false };
    inn.battingCard[nonStriker.id] = { ...inn.battingCard[nonStriker.id], onStrike: true };
    inn.strikerId = nonStriker.id;
    inn.nonStrikerId = striker.id;
  }

  if (ballInOver === 6) {
    if (updatedBowler.currentOverRuns === 0) updatedBowler.maidens += 1;
    inn.overSummaries.push({
      over: overIndex + 1,
      runs: updatedBowler.currentOverRuns,
      wickets: inn.recentBallCodes.filter((c) => c === 'W').length,
      totalRuns: inn.runs,
    });
    updatedBowler.currentOverRuns = 0;
    inn.bowlingCard[bowler.id] = updatedBowler;
    state.lastBowlerId = bowler.id;

    // Resting players recover a bit of stamina at end of over
    for (const [pid, rt] of Object.entries(playerRuntime)) {
      if (pid !== bowler.id) rt.stamina = Math.min(100, rt.stamina + 2.2);
    }

    if (!wicketStatus || inn.wickets < 10) {
      const s = inn.strikerId;
      inn.strikerId = inn.nonStrikerId;
      inn.nonStrikerId = s;
      if (inn.battingCard[inn.strikerId]) inn.battingCard[inn.strikerId].onStrike = true;
      if (inn.battingCard[inn.nonStrikerId]) inn.battingCard[inn.nonStrikerId].onStrike = false;
    }

    if (inn.ballsBowled < inn.maxBalls && inn.wickets < 10) {
      if (opts.manualSelection && state.pendingSelection !== 'next-batter') {
        state.pendingSelection = 'next-bowler';
      } else if (!opts.manualSelection) {
        inn.currentBowlerId = chooseNextBowlerAuto(inn, bowler.id);
      }
    }
  } else {
    inn.bowlingCard[bowler.id] = updatedBowler;
  }

  const chasedDown =
    state.currentInningsIndex === 1 && state.target !== undefined && inn.runs >= state.target;
  const allOut = inn.wickets >= 10;
  const oversDone = inn.ballsBowled >= inn.maxBalls;

  if (chasedDown || allOut || oversDone) {
    inn.completed = true;
    state.pendingSelection = null;
    if (state.currentInningsIndex === 0) {
      state.target = inn.runs + 1;
      state.phase = 'innings-break';
      milestone = 'innings-complete';
    } else {
      state.phase = 'complete';
      milestone = 'match-won';
      const inn1 = state.innings[0];
      const team1 = getTeamById(inn1.battingTeamId);
      const team2 = getTeamById(inn.battingTeamId);
      if (inn.runs >= (state.target ?? 0)) {
        const wktsLeft = 10 - inn.wickets;
        state.winnerTeamId = team2.id;
        state.resultText = `${team2.name} won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}`;
      } else if (inn.runs < inn1.runs) {
        const margin = inn1.runs - inn.runs;
        state.winnerTeamId = team1.id;
        state.resultText = `${team1.name} won by ${margin} run${margin === 1 ? '' : 's'}`;
      } else {
        state.winnerTeamId = null;
        state.resultText = 'Match Tied — Super Over thriller!';
      }
      if (opts.sponsors && state.winnerTeamId === state.config.homeTeamId) {
        state.sponsorEarningsLakhs += Object.values(opts.sponsors).reduce(
          (acc, s) => acc + s.bonusPerWinLakhs,
          0
        );
      }
      state.playerOfTheMatchId = selectPlayerOfTheMatch(state);
    }
  } else if (
    milestone === 'none' &&
    inn.maxBalls - inn.ballsBowled === 6 &&
    state.currentInningsIndex === 1
  ) {
    milestone = 'last-over';
  }

  let crowdReaction: CrowdReaction = 'murmur';
  let replayPriority = 0;
  if (milestone === 'match-won') {
    crowdReaction = 'victory';
    replayPriority = 10;
  } else if (milestone === 'hat-trick' || milestone === 'century' || milestone === 'double-century' || milestone === 'triple-century') {
    crowdReaction = 'ovation';
    replayPriority = 10;
  } else if (wicketStatus) {
    crowdReaction = 'wicket-eruption';
    replayPriority = dismissalType === 'bowled' || dismissalType === 'run-out' ? 9 : 8;
  } else if (runs === 6) {
    crowdReaction = 'roar-six';
    replayPriority = 8;
  } else if (runs === 4) {
    crowdReaction = 'cheer-four';
    replayPriority = 6;
  } else if (milestone === 'fifty' || milestone === 'five-wicket-haul') {
    crowdReaction = 'ovation';
    replayPriority = 7;
  } else if (runs >= 2) {
    crowdReaction = 'clap';
    replayPriority = 2;
  } else if (runs === 0 && ballInOver === 4 && nextRand(rng) < 0.25) {
    crowdReaction = 'wave';
    replayPriority = 1;
  }

  const tension =
    state.currentInningsIndex === 1 && state.target
      ? Math.max(0.3, Math.min(1, 1 - Math.abs(state.target - inn.runs - (inn.maxBalls - inn.ballsBowled) * 1.4) / 60))
      : 0.4 + (inn.wickets / 12) * 0.4;
  state.crowd = computeCrowdAttendance(state.config, tension);

  const event: BallEvent = {
    id: `${state.config.id}-i${inn.inningsNumber}-b${inn.ballsBowled}`,
    matchId: state.config.id,
    innings: inn.inningsNumber,
    over: overIndex,
    ball: ballInOver,
    totalBallInInnings: inn.ballsBowled,
    strikerId: striker.id,
    strikerName: striker.shortName,
    nonStrikerId: nonStriker.id,
    nonStrikerName: nonStriker.shortName,
    bowlerId: bowler.id,
    bowlerName: bowler.shortName,
    battingTeamId: inn.battingTeamId,
    bowlingTeamId: inn.bowlingTeamId,
    deliveryType,
    shotType: shot,
    runs,
    extras: 0,
    totalRunsThisBall: runs,
    wicketStatus,
    dismissalType,
    dismissedBatterId: wicketStatus ? striker.id : undefined,
    dismissalText,
    ballTrajectory: trajectory,
    fieldingOutcome,
    commentaryEvent: '',
    crowdReaction,
    replayPriority,
    milestone,
    ballSpeedKph: Math.round(ballSpeedKph * 10) / 10,
    pitchLine,
    pitchLength,
    wagonAngleDeg: angleDeg,
    wagonDistanceNorm,
    weaknessExploited: batterWeaknessHit || bowlerWeaknessHit,
    clutchTriggered,
    riskSnapshot,
    soundCue,
    scoreSnapshot: {
      runs: inn.runs,
      wickets: inn.wickets,
      oversText: formatOvers(inn.ballsBowled),
      target: state.target,
    },
  };

  event.commentaryEvent = generateCommentary(event, state);
  inn.events.push(event);
  state.lastEvent = event;
  state.rngState = rng.rngState;

  const media = generateMatchMediaItem(event, state);
  if (media) {
    state.mediaFeed = [media, ...state.mediaFeed].slice(0, 24);
  }

  return { state, event };
}

export function startSecondInnings(state: MatchState): MatchState {
  const inn1 = state.innings[0];
  const inn2 = createInnings(
    2,
    inn1.bowlingTeamId,
    inn1.battingTeamId,
    state.config.oversPerInnings
  );
  return {
    ...state,
    phase: 'live',
    currentInningsIndex: 1,
    innings: [inn1, inn2],
    target: inn1.runs + 1,
    pendingSelection: null,
    lastBowlerId: undefined,
  };
}

export function simulateOver(
  state: MatchState,
  options?: Omit<SimulateBallOptions, 'manualSelection'>
): { state: MatchState; events: BallEvent[] } {
  let curr = state;
  const events: BallEvent[] = [];
  const startInnIdx = curr.currentInningsIndex;
  const ballsToGo = 6 - (curr.innings[startInnIdx]!.ballsBowled % 6);
  for (let i = 0; i < ballsToGo; i++) {
    if (curr.phase !== 'live' || curr.currentInningsIndex !== startInnIdx) break;
    const res = simulateBall(curr, { ...options, manualSelection: false });
    curr = res.state;
    events.push(res.event);
  }
  return { state: curr, events };
}

export function selectPlayerOfTheMatch(state: MatchState): string {
  let bestId = '';
  let bestScore = -1;
  for (const inn of state.innings) {
    if (!inn) continue;
    for (const bat of Object.values(inn.battingCard)) {
      const impact =
        bat.runs + bat.sixes * 6 + bat.fours * 3 + (bat.runs >= 50 ? 15 : 0) + (bat.runs >= 100 ? 25 : 0);
      if (impact > bestScore) {
        bestScore = impact;
        bestId = bat.playerId;
      }
    }
    for (const bowl of Object.values(inn.bowlingCard)) {
      const impact =
        bowl.wickets * 24 + bowl.maidens * 8 + (bowl.wickets >= 3 ? 16 : 0) - bowl.runs * 0.25;
      if (impact > bestScore) {
        bestScore = impact;
        bestId = bowl.playerId;
      }
    }
  }
  return bestId || getTeamById(state.config.homeTeamId).players[0].id;
}

export function getRecommendedCamera(
  event: BallEvent | undefined,
  mode: CameraAngle
): Exclude<CameraAngle, 'auto'> {
  if (mode !== 'auto') return mode;
  if (!event) return 'broadcast';
  if (event.milestone === 'match-won') return 'drone';
  if (event.milestone === 'century' || event.milestone === 'double-century') return 'closeup';
  if (event.wicketStatus) {
    return event.dismissalType === 'bowled' || event.dismissalType === 'stumped' || event.dismissalType === 'run-out'
      ? 'wicket'
      : 'boundary';
  }
  if (event.runs === 6) return 'boundary';
  if (event.runs === 4) return 'broadcast';
  if (event.deliveryType === 'bouncer') return 'bowler';
  if (event.deliveryType === 'yorker') return 'wicket';
  return 'broadcast';
}

export function extractHighlights(events: BallEvent[]): ReplayClip[] {
  return events
    .filter((ev) => ev.replayPriority >= 6)
    .sort((a, b) => b.replayPriority - a.replayPriority || b.totalBallInInnings - a.totalBallInInnings)
    .slice(0, 12)
    .map((ev) => {
      let category: ReplayClip['category'] = 'four';
      let title = `FOUR · ${ev.strikerName}`;
      if (ev.milestone === 'match-won') {
        category = 'finish';
        title = `Winning Moment · ${ev.strikerName}`;
      } else if (ev.milestone === 'century' || ev.milestone === 'fifty' || ev.milestone === 'hat-trick') {
        category = 'milestone';
        title = `${ev.milestone.toUpperCase()} · ${ev.strikerName}`;
      } else if (ev.wicketStatus) {
        category = 'wicket';
        title = `WICKET · ${ev.strikerName} (${ev.dismissalType})`;
      } else if (ev.runs === 6) {
        category = 'six';
        title = `SIX · ${ev.strikerName}`;
      }
      return {
        id: ev.id,
        title,
        subtitle: `Ov ${ev.over}.${ev.ball} · ${ev.scoreSnapshot.runs}/${ev.scoreSnapshot.wickets} · ${formatSpeedKph(ev.ballSpeedKph)}`,
        category,
        priority: ev.replayPriority,
        event: ev,
      };
    });
}

export function getActiveInnings(state: MatchState): InningsState {
  return state.innings[state.currentInningsIndex] ?? state.innings[0];
}
