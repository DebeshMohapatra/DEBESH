import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyTossDecision,
  computeCrowdAttendance,
  computeRequiredRate,
  computeRunRate,
  createMatchState,
  extractHighlights,
  formatOvers,
  getRecommendedCamera,
  selectPlayerOfTheMatch,
  simulateBall,
  simulateOver,
  startSecondInnings,
} from './engine';
import { MatchConfig } from './types';
import { getStadiumById } from './data';

function makeConfig(overrides?: Partial<MatchConfig>): MatchConfig {
  return {
    id: 'test-match-1',
    format: 'WORLD_CUP',
    tournamentName: 'World Cricket Championship Final',
    stadiumId: 'ahmedabad',
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    oversPerInnings: 4,
    timeOfDay: 'night',
    weather: 'clear',
    ticketPriceFactor: 1.0,
    matchImportance: 1.0,
    seed: 424242,
    ...overrides,
  };
}

test('formatOvers and run-rate calculations stay accurate', () => {
  assert.equal(formatOvers(0), '0.0');
  assert.equal(formatOvers(5), '0.5');
  assert.equal(formatOvers(6), '1.0');
  assert.equal(formatOvers(19), '3.1');
  assert.equal(computeRunRate(36, 24), '9.00');
  assert.equal(computeRunRate(10, 0), '0.00');
  assert.equal(computeRequiredRate(100, 70, 18), '10.00');
});

test('crowd attendance responds to rivalry, format, and ticket price', () => {
  const wcFinal = computeCrowdAttendance(
    makeConfig({ format: 'WORLD_CUP', homeTeamId: 'ind', awayTeamId: 'pak' })
  );
  const domestic = computeCrowdAttendance(
    makeConfig({
      format: 'DOMESTIC',
      stadiumId: 'eden',
      homeTeamId: 'mum',
      awayTeamId: 'sa',
      matchImportance: 0.4,
      ticketPriceFactor: 1.3,
    })
  );
  assert.equal(wcFinal.isHighRivalry, true);
  assert.ok(wcFinal.occupancy > domestic.occupancy);
  assert.ok(wcFinal.intensity > domestic.intensity);
});

test('ball events strictly synchronize trajectories with simulation outcomes', () => {
  const stadium = getStadiumById('ahmedabad');
  let state = applyTossDecision(createMatchState(makeConfig({ oversPerInnings: 10 })), 'ind', 'bat');

  let sawSix = false;
  let sawFour = false;
  let sawWicket = false;

  for (let i = 0; i < 60 && state.phase === 'live'; i++) {
    const res = simulateBall(state, { battingAggression: 'assault' });
    state = res.state;
    const ev = res.event;

    assert.ok(ev.commentaryEvent.length > 10);
    assert.ok(ev.ballSpeedKph >= 80 && ev.ballSpeedKph <= 155);

    if (ev.runs === 6) {
      sawSix = true;
      assert.equal(ev.ballTrajectory.clearedBoundary, true);
      assert.equal(ev.fieldingOutcome, 'stands');
      const dist = Math.hypot(ev.ballTrajectory.landing.x, ev.ballTrajectory.landing.z + 8.9);
      assert.ok(dist >= stadium.boundaryRadius);
    }
    if (ev.runs === 4) {
      sawFour = true;
      assert.equal(ev.ballTrajectory.reachedBoundary, true);
      assert.equal(ev.ballTrajectory.clearedBoundary, false);
    }
    if (ev.wicketStatus) {
      sawWicket = true;
      assert.notEqual(ev.dismissalType, 'none');
      assert.ok(ev.dismissedBatterId);
    }
  }

  assert.ok(sawSix || sawFour, 'expected at least one boundary in 60 assault balls');
  assert.ok(sawWicket || state.innings[0].runs > 0);
});

test('complete two-innings match finishes with winner, POTM, and highlights', () => {
  let state = applyTossDecision(createMatchState(makeConfig({ oversPerInnings: 2 })), 'ind', 'bat');

  // Play innings 1
  for (let o = 0; o < 4 && state.phase === 'live'; o++) {
    state = simulateOver(state).state;
  }
  assert.equal(state.phase, 'innings-break');
  assert.ok((state.target ?? 0) >= 1);

  // Start innings 2 and complete match
  state = startSecondInnings(state);
  assert.equal(state.currentInningsIndex, 1);

  for (let o = 0; o < 4 && state.phase === 'live'; o++) {
    state = simulateOver(state).state;
  }
  assert.equal(state.phase, 'complete');
  assert.ok(state.resultText && state.resultText.length > 5);
  assert.ok(state.playerOfTheMatchId);

  const potm = selectPlayerOfTheMatch(state);
  assert.ok(potm.length > 0);

  const allEvents = [...state.innings[0].events, ...(state.innings[1]?.events ?? [])];
  assert.ok(allEvents.length >= 2);
  const highlights = extractHighlights(allEvents);
  assert.ok(Array.isArray(highlights));
  for (const clip of highlights) {
    assert.ok(clip.priority >= 6);
  }
});

test('broadcast camera director picks context-aware angles and respects manual locks', () => {
  let state = applyTossDecision(createMatchState(makeConfig({ oversPerInnings: 2 })), 'ind', 'bat');
  const { event } = simulateBall(state);
  assert.equal(getRecommendedCamera(event, 'drone'), 'drone');
  assert.equal(getRecommendedCamera({ ...event, runs: 6, wicketStatus: false, milestone: 'none' }, 'auto'), 'boundary');
  assert.equal(getRecommendedCamera({ ...event, wicketStatus: true, dismissalType: 'bowled', milestone: 'none' }, 'auto'), 'wicket');
  assert.equal(getRecommendedCamera({ ...event, milestone: 'match-won' }, 'auto'), 'drone');
});

import {
  computeEstimatedAuctionValueLakhs,
  formatIndianNumber,
  formatMeters,
  formatRupeesFromLakhs,
  formatSpeedKph,
} from './formatters';
import {
  buildUserAuctionTeam,
  createAuctionState,
  finalizeCurrentLot,
  getDefaultSponsors,
  getTotalSponsorPurseLakhs,
  placeUserBid,
  triggerAiCounterBid,
} from './manager';
import { generateAuctionMediaItem, generateSponsorMediaItem } from './media';
import { getTeamById, setCustomTeamOverride } from './data';
import {
  getAvailableBatters,
  getAvailableBowlers,
  selectNextBatter,
  selectNextBowler,
} from './engine';

test('Indian metric and Rupee formatters produce exact en-IN outputs', () => {
  assert.equal(formatIndianNumber(132000), '1,32,000');
  assert.equal(formatRupeesFromLakhs(75), '₹75 Lakh');
  assert.equal(formatRupeesFromLakhs(1400), '₹14 Cr');
  assert.equal(formatRupeesFromLakhs(1250), '₹12.50 Cr');
  assert.equal(formatMeters(84.26), '84.3 m');
  assert.equal(formatSpeedKph(142.34), '142.3 km/h');
});

test('higher clutch rating drives significantly higher auction valuation', () => {
  const lowClutch = computeEstimatedAuctionValueLakhs(88, 55);
  const highClutch = computeEstimatedAuctionValueLakhs(88, 95);
  assert.ok(highClutch > lowClutch * 1.4, `expected ${highClutch} > ${lowClutch * 1.4}`);
});

test('auction bidding, AI counter-bid, hammer finalize, and custom team override work end-to-end', () => {
  const sponsors = getDefaultSponsors();
  const extraPurse = getTotalSponsorPurseLakhs(sponsors);
  let auc = createAuctionState(extraPurse, 12);
  assert.equal(auc.franchises[0].purseLakhs, 10000 + extraPurse);

  auc = placeUserBid(auc);
  assert.equal(auc.lots[0].highestBidderId, 'user-xi');

  const counter = triggerAiCounterBid(auc);
  assert.ok(counter.state.lots[0].currentBidLakhs >= auc.lots[0].currentBidLakhs);

  // User re-bids higher and hammers
  auc = placeUserBid(counter.state, 100);
  const sold = finalizeCurrentLot(auc);
  assert.ok(sold.soldPlayer);
  assert.equal(sold.winner?.id, 'user-xi');
  assert.ok(sold.priceLakhs > 0);

  const media = generateAuctionMediaItem(sold.soldPlayer!, sold.winner!.name, sold.priceLakhs);
  assert.ok(media.headline.length > 5);
  const spMedia = generateSponsorMediaItem(sponsors.title, 'India');
  assert.equal(spMedia.type, 'newspaper');

  const baseTeam = getTeamById('ind');
  const drafted = buildUserAuctionTeam(baseTeam, sold.state);
  assert.equal(drafted.players.length, 11);
  assert.ok(drafted.players.some((p) => p.id === sold.soldPlayer!.id));
  assert.notEqual(drafted.players[0].role, 'Bowler');

  setCustomTeamOverride(drafted);
  assert.ok(getTeamById('ind').players.some((p) => p.id === sold.soldPlayer!.id));
  setCustomTeamOverride(null);
});

test('manual batter/bowler selection, stamina drain, sponsor earnings, and media feed operate during match', () => {
  const sponsors = getDefaultSponsors();
  let state = applyTossDecision(createMatchState(makeConfig({ oversPerInnings: 4 })), 'ind', 'bat');
  const initialBowlerId = state.innings[0].currentBowlerId;
  const startStamina = state.playerRuntime[initialBowlerId].stamina;

  let sawSelectionPrompt = false;
  for (let i = 0; i < 30 && state.phase === 'live'; i++) {
    if (state.pendingSelection === 'next-batter') {
      sawSelectionPrompt = true;
      const batters = getAvailableBatters(state);
      assert.ok(batters.length > 0);
      state = selectNextBatter(state, batters[0].id);
      assert.equal(state.pendingSelection, null);
    } else if (state.pendingSelection === 'next-bowler') {
      sawSelectionPrompt = true;
      const bowlers = getAvailableBowlers(state);
      assert.ok(bowlers.length > 0);
      state = selectNextBowler(state, bowlers[0].id);
      assert.equal(state.pendingSelection, null);
    }
    const res = simulateBall(state, {
      manualSelection: true,
      sponsors,
      overrideOrders: { battingAggression: 'assault', battingIntent: 'lofted-straight' },
    });
    state = res.state;
  }

  assert.ok(sawSelectionPrompt, 'expected at least one manual wicket or over bowler selection prompt');
  assert.ok(
    state.playerRuntime[initialBowlerId].stamina < startStamina,
    'expected bowler stamina to drain after deliveries'
  );
  assert.ok(state.sponsorEarningsLakhs >= 0);
  assert.ok(Array.isArray(state.mediaFeed));
});

test('wicket on ball 6 preserves surviving batter and transitions to next-bowler selection', () => {
  let state = applyTossDecision(createMatchState(makeConfig({ oversPerInnings: 4 })), 'ind', 'bat');
  const inn = state.innings[0];
  const dismissedId = inn.strikerId;
  const survivorId = inn.nonStrikerId;

  // Simulate post-ball-6-wicket state (swap already occurred: survivor is strikerId, dismissed is nonStrikerId)
  const swappedInn = {
    ...inn,
    ballsBowled: 6,
    wickets: 1,
    strikerId: survivorId,
    nonStrikerId: dismissedId,
    battingCard: {
      ...inn.battingCard,
      [dismissedId]: { ...inn.battingCard[dismissedId], isOut: true, dismissalText: 'b bowler', onStrike: false },
      [survivorId]: { ...inn.battingCard[survivorId], isOut: false, onStrike: true },
    },
  };
  state = {
    ...state,
    innings: [swappedInn, null],
    pendingSelection: 'next-batter',
    lastBowlerId: inn.currentBowlerId,
  };

  const availBatters = getAvailableBatters(state);
  assert.ok(availBatters.length > 0);
  const incomingId = availBatters[0].id;

  const afterBatter = selectNextBatter(state, incomingId);
  const updatedInn = afterBatter.innings[0];
  assert.equal(updatedInn.strikerId, survivorId, 'surviving batter must remain on strike');
  assert.equal(updatedInn.nonStrikerId, incomingId, 'incoming batter must replace dismissed batter');
  assert.equal(updatedInn.battingCard[survivorId].onStrike, true);
  assert.equal(updatedInn.battingCard[incomingId].onStrike, false);
  assert.equal(updatedInn.battingCard[dismissedId].isOut, true);
  assert.equal(afterBatter.pendingSelection, 'next-bowler', 'must transition to next-bowler selection after ball 6');

  const availBowlers = getAvailableBowlers(afterBatter);
  assert.ok(availBowlers.length > 0);
  const afterBowler = selectNextBowler(afterBatter, availBowlers[0].id);
  assert.equal(afterBowler.pendingSelection, null);
  assert.equal(afterBowler.innings[0].currentBowlerId, availBowlers[0].id);
});


