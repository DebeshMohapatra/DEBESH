import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  applyMatchOutcomeToCareer,
  autoCompleteValidSquad,
  buildOpponentTeamDataForMatch,
  buildUserTeamDataForMatch,
  canPlayCompetitiveMatch,
  completeAllPreSeasonQuick,
  completeSeasonAndRollover,
  createInitialCareerState,
  establishFranchise,
  fastCompleteRemainingAuction,
  finaliseContractsAndRegister,
  hireStaffMember,
  recordLedgerTransaction,
  setLeadershipGroup,
  signSponsorSlot,
  stepAutoAuction,
  togglePlayerInXI,
  updateKitDesign,
} from './careerEngine';
import { applyTossDecision, createMatchState, simulateOver } from './engine';
import { loadCareer, saveCareer } from './saveManager';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const shim = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
    clear: () => store.clear(),
  };
  Object.defineProperty(globalThis, 'localStorage', { value: shim, configurable: true });
}

test('initial state enforces strict match lock and idempotent ledger', () => {
  let state = createInitialCareerState(1);
  assert.equal(state.stage, 'FRANCHISE_SETUP');
  assert.equal(state.franchise.operatingBudgetLakhs, 12000);
  assert.equal(state.ledger.netBalanceLakhs, 12000);
  assert.equal(canPlayCompetitiveMatch(state).unlocked, false);

  // Duplicate transaction ID must NEVER double-count
  const before = state.ledger.netBalanceLakhs;
  state = recordLedgerTransaction(state, {
    id: 'tx-s1-initial-capital',
    category: 'capital',
    description: 'Duplicate test',
    amountLakhs: 9999,
  });
  assert.equal(state.ledger.netBalanceLakhs, before);
  assert.equal(state.franchise.operatingBudgetLakhs, before);
});

test('full onboarding flow unlocks first competitive match cleanly', () => {
  let s = createInitialCareerState(1);

  // 1. Franchise identity
  s = establishFranchise(s, {
    managerName: 'Aarav Kulkarni',
    managerNationality: 'India',
    managerAge: 34,
    managerBackground: 'tactician',
    coachingPhilosophy: 'balanced',
    franchiseName: 'Pune Thunder',
    city: 'Pune',
    shortName: 'PNT',
    primaryColor: '#0f766e',
    secondaryColor: '#f59e0b',
    badgeIcon: 'bolt',
    stadiumId: 'wankhede',
    commercialPhilosophy: 'digital-first',
    recruitmentPhilosophy: 'balanced-value',
    objective: 'playoffs',
  });
  assert.equal(s.franchise.established, true);
  assert.equal(canPlayCompetitiveMatch(s).unlocked, false);

  // 2. Core sponsors & kit sync
  s = signSponsorSlot(s, 'fs-mj-1');
  s = signSponsorSlot(s, 'fs-km-1');
  assert.equal(s.franchise.kit.frontSponsorText, 'BharatPay Global');
  s = updateKitDesign(s, { homePrimary: '#115e59' });
  assert.equal(canPlayCompetitiveMatch(s).unlocked, false);

  // 3. Essential staff
  s = hireStaffMember(s, 'st-hc-1');
  s = hireStaffMember(s, 'st-bc-1');
  s = hireStaffMember(s, 'st-bl-1');
  s = hireStaffMember(s, 'st-ph-1');
  assert.equal(s.stage, 'AUCTION');
  assert.equal(canPlayCompetitiveMatch(s).unlocked, false);

  // Ledger balance must remain strictly synchronized with operatingBudgetLakhs
  assert.equal(s.franchise.operatingBudgetLakhs, s.ledger.netBalanceLakhs);

  // 4. Complete BPCL Mega Auction + Free-agent completion
  s = fastCompleteRemainingAuction(s);
  assert.equal(s.auction.completed, true);
  s = autoCompleteValidSquad(s);
  assert.ok(s.rosterIds.length >= s.rules.minSquadSize);
  assert.equal(s.playingXIIds.length, 11);
  assert.ok(s.captainId);
  assert.equal(canPlayCompetitiveMatch(s).unlocked, false);

  // 5. Finalise contracts & register
  s = finaliseContractsAndRegister(s);
  assert.equal(s.stage, 'PRE_SEASON');
  assert.equal(canPlayCompetitiveMatch(s).unlocked, false);

  // 6. Complete pre-season camp -> MATCH UNLOCKED
  s = completeAllPreSeasonQuick(s);
  assert.equal(s.stage, 'MATCH_UNLOCKED');
  assert.equal(canPlayCompetitiveMatch(s).unlocked, true);

  // 3D match team mapping reflects franchise identity & kit colors
  const userTeam = buildUserTeamDataForMatch(s);
  assert.equal(userTeam.name, 'Pune Thunder');
  assert.equal(userTeam.shortName, 'PNT');
  assert.equal(userTeam.primaryColor, '#115e59');
  assert.equal(userTeam.players.length, 11);
});

test('match outcome reconciles ledger, standings, AI round & season rollover idempotently', () => {
  let s = createInitialCareerState(1);
  s = establishFranchise(s, {
    managerName: 'Coach Test',
    managerNationality: 'India',
    managerAge: 36,
    managerBackground: 'tactician',
    coachingPhilosophy: 'balanced',
    franchiseName: 'Lucknow Aces',
    city: 'Lucknow',
    shortName: 'LKA',
    primaryColor: '#1d4ed8',
    secondaryColor: '#e2a83b',
    badgeIcon: 'crown',
    stadiumId: 'ahmedabad',
    commercialPhilosophy: 'mass-market',
    recruitmentPhilosophy: 'balanced-value',
    objective: 'title',
  });
  s = signSponsorSlot(s, 'fs-mj-1');
  s = signSponsorSlot(s, 'fs-km-1');
  s = hireStaffMember(s, 'st-hc-1');
  s = hireStaffMember(s, 'st-bc-1');
  s = hireStaffMember(s, 'st-bl-1');
  s = hireStaffMember(s, 'st-ph-1');
  s = fastCompleteRemainingAuction(s);
  s = autoCompleteValidSquad(s);
  s = finaliseContractsAndRegister(s);
  s = completeAllPreSeasonQuick(s);

  const fx = s.fixtures.find((f) => f.homeTeamId === s.franchise.id || f.awayTeamId === s.franchise.id)!;
  const oppId = fx.homeTeamId === s.franchise.id ? fx.awayTeamId : fx.homeTeamId;
  const oppTeam = buildOpponentTeamDataForMatch(s, oppId);
  assert.equal(oppTeam.id, 'aus');

  let match = createMatchState({
    id: 'test-bpcl-m1',
    format: 'T20',
    tournamentName: 'BPCL',
    stadiumId: fx.stadiumId,
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    oversPerInnings: 2,
    timeOfDay: 'night',
    weather: 'clear',
    ticketPriceFactor: 1,
    matchImportance: 0.8,
    seed: 777,
  });
  match = applyTossDecision(match, 'ind', 'bat');
  for (let i = 0; i < 6 && match.phase !== 'complete'; i++) {
    match = simulateOver(match).state;
  }
  match = { ...match, phase: 'complete', winnerTeamId: 'ind', resultText: 'LKA won by 12 runs' };

  const prevCash = s.franchise.operatingBudgetLakhs;
  s = applyMatchOutcomeToCareer(s, match, fx.id);
  assert.equal(s.fixtures.find((f) => f.id === fx.id)?.completed, true);
  assert.equal(s.manager.matchesManaged, 1);
  assert.equal(s.manager.matchesWon, 1);
  assert.notEqual(s.franchise.operatingBudgetLakhs, prevCash);
  assert.equal(s.franchise.operatingBudgetLakhs, s.ledger.netBalanceLakhs);

  // Calling again with same fixture must be a no-op
  const cashAfterFirst = s.franchise.operatingBudgetLakhs;
  s = applyMatchOutcomeToCareer(s, match, fx.id);
  assert.equal(s.franchise.operatingBudgetLakhs, cashAfterFirst);
  assert.equal(s.manager.matchesManaged, 1);

  // Season rollover advances season, records history, and credits prize money
  s = completeSeasonAndRollover(s);
  assert.equal(s.season, 2);
  assert.equal(s.seasonHistory.length, 1);
  assert.equal(s.teams.find((t) => t.isUser)?.played, 0);
  assert.equal(s.franchise.operatingBudgetLakhs, s.ledger.netBalanceLakhs);
});

test('saveManager persists and migrates career slots cleanly', () => {
  installMemoryLocalStorage();
  const initial = createInitialCareerState(2);
  saveCareer(initial, 2);
  const loaded = loadCareer(2);
  assert.ok(loaded);
  assert.equal(loaded!.saveSlotId, 2);
  assert.equal(loaded!.franchise.operatingBudgetLakhs, 12000);
  assert.equal(loaded!.ledger.netBalanceLakhs, 12000);
});

test('playability guards: no duplicate opponent players, tie awards 1 pt each, captaincy reassigns, emergency academy prevents soft-lock', () => {
  let s = createInitialCareerState(1);
  s = establishFranchise(s, {
    managerName: 'Guard Tester',
    managerNationality: 'India',
    managerAge: 33,
    managerBackground: 'tactician',
    coachingPhilosophy: 'balanced',
    franchiseName: 'Deccan Royals',
    city: 'Hyderabad',
    shortName: 'DCR',
    primaryColor: '#1d4ed8',
    secondaryColor: '#e2a83b',
    badgeIcon: 'crown',
    stadiumId: 'ahmedabad',
    commercialPhilosophy: 'mass-market',
    recruitmentPhilosophy: 'balanced-value',
    objective: 'playoffs',
  });
  s = signSponsorSlot(s, 'fs-mj-1');
  s = signSponsorSlot(s, 'fs-km-1');
  s = hireStaffMember(s, 'st-hc-1');
  s = hireStaffMember(s, 'st-bc-1');
  s = hireStaffMember(s, 'st-bl-1');
  s = hireStaffMember(s, 'st-ph-1');

  // Force empty free-agent market AND zero auction purse to test soft-lock immunity
  const lockedMeta = { ...s.playerMeta };
  for (const id of Object.keys(lockedMeta)) {
    lockedMeta[id] = { ...lockedMeta[id], currentOrgId: 'bpcl-mum' };
  }
  const depleted = {
    ...s,
    franchise: { ...s.franchise, auctionBudgetLakhs: 0 },
    playerMeta: lockedMeta,
    auction: { ...s.auction, completed: true },
  };
  s = autoCompleteValidSquad(depleted);
  assert.ok(s.rosterIds.length >= s.rules.minSquadSize, 'emergency call-ups must prevent soft-lock');
  assert.equal(s.playingXIIds.length, 11);
  assert.ok(s.captainId && s.playingXIIds.includes(s.captainId));

  // Benching the captain must auto-reassign captaincy to an active XI player
  const oldCaptain = s.captainId!;
  s = togglePlayerInXI(s, oldCaptain);
  assert.notEqual(s.captainId, oldCaptain);
  assert.ok(s.captainId && s.playingXIIds.includes(s.captainId));
  assert.notEqual(s.captainId, s.viceCaptainId);

  // Put captain back and verify setLeadershipGroup keeps captain & VC distinct
  s = togglePlayerInXI(s, oldCaptain);
  s = setLeadershipGroup(s, s.playingXIIds[0], s.playingXIIds[0]);
  assert.notEqual(s.captainId, s.viceCaptainId);

  // Opponent squad must NEVER contain players already on user roster
  const fx = s.fixtures.find((f) => f.homeTeamId === s.franchise.id || f.awayTeamId === s.franchise.id)!;
  const oppId = fx.homeTeamId === s.franchise.id ? fx.awayTeamId : fx.homeTeamId;
  const oppTeam = buildOpponentTeamDataForMatch(s, oppId);
  const userSet = new Set(s.rosterIds);
  for (const pl of oppTeam.players) {
    assert.equal(userSet.has(pl.id), false, `duplicate player ${pl.id} found on opponent team`);
  }

  // Tied match awards 1 point each and does not increment won or lost
  s = finaliseContractsAndRegister(s);
  s = completeAllPreSeasonQuick(s);
  let tiedMatch = createMatchState({
    id: 'test-tie-1',
    format: 'T20',
    tournamentName: 'BPCL',
    stadiumId: fx.stadiumId,
    homeTeamId: 'ind',
    awayTeamId: 'aus',
    oversPerInnings: 2,
    timeOfDay: 'night',
    weather: 'clear',
    ticketPriceFactor: 1,
    matchImportance: 0.8,
    seed: 123,
  });
  tiedMatch = applyTossDecision(tiedMatch, 'ind', 'bat');
  tiedMatch = {
    ...tiedMatch,
    phase: 'complete',
    winnerTeamId: null,
    resultText: 'Match Tied — Super Over thriller!',
  };
  s = applyMatchOutcomeToCareer(s, tiedMatch, fx.id);
  const userRow = s.teams.find((t) => t.id === s.franchise.id)!;
  const oppRow = s.teams.find((t) => t.id === oppId)!;
  assert.equal(userRow.played, 1);
  assert.equal(userRow.won, 0);
  assert.equal(userRow.lost, 0);
  assert.equal(userRow.points, 1);
  assert.equal(oppRow.points, 1);
  assert.equal(s.manager.matchesWon, 0);
  assert.equal(s.manager.matchesLost, 0);
});

test('stepAutoAuction drives live bidding wars and completes auction cleanly obeying rules', () => {
  let s = createInitialCareerState(1);
  s = establishFranchise(s, {
    managerName: 'Auto Boss',
    managerNationality: 'India',
    managerAge: 35,
    managerBackground: 'tactician',
    coachingPhilosophy: 'balanced',
    franchiseName: 'Mumbai Thunder',
    city: 'Mumbai',
    shortName: 'MTH',
    primaryColor: '#0284c7',
    secondaryColor: '#e2a83b',
    badgeIcon: 'bolt',
    stadiumId: 'wankhede',
    commercialPhilosophy: 'digital-first',
    recruitmentPhilosophy: 'star-power',
    objective: 'title',
  });
  s = signSponsorSlot(s, 'fs-mj-1');
  s = signSponsorSlot(s, 'fs-km-1');
  s = hireStaffMember(s, 'st-hc-1');
  s = hireStaffMember(s, 'st-bc-1');
  s = hireStaffMember(s, 'st-bl-1');
  s = hireStaffMember(s, 'st-ph-1');

  const actions = new Set<string>();
  let steps = 0;
  while (!s.auction.completed && steps < 1800) {
    steps++;
    const res = stepAutoAuction(s, 'star-power');
    actions.add(res.action);
    s = res.state;
  }
  assert.equal(s.auction.completed, true, 'stepAutoAuction must complete the auction cleanly');
  assert.ok(actions.has('sold') || actions.has('unsold'));
  assert.ok(s.franchise.auctionBudgetLakhs >= 0, 'purse must never go negative');
  assert.ok(s.rosterIds.length <= s.rules.maxSquadSize);
  const overseas = s.rosterIds.filter((id) => s.playerMeta[id]?.isOverseas).length;
  assert.ok(overseas <= s.rules.maxOverseasInSquad);
});


