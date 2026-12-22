import { useCallback, useEffect, useRef, useState } from 'react';
import { StadiumAudioEngine } from './audio/StadiumAudioEngine';
import { AuctionHub } from './components/AuctionHub';
import { BroadcastHUD } from './components/BroadcastHUD';
import { CareerHub } from './components/CareerHub';
import { DrawerTab, ManagementDrawer } from './components/ManagementDrawer';
import { MatchEndModal } from './components/MatchEndModal';
import { PauseModal } from './components/PauseModal';
import { PreMatchSequence } from './components/PreMatchSequence';
import { SaveLoadModal } from './components/SaveLoadModal';
import { SelectionModal } from './components/SelectionModal';
import { SponsorshipPanel } from './components/SponsorshipPanel';
import { TitleScreen } from './components/TitleScreen';
import {
  applyMatchOutcomeToCareer,
  autoCompleteValidSquad,
  autoSelectXIAndLeadership,
  buildOpponentTeamDataForMatch,
  buildUserTeamDataForMatch,
  canPlayCompetitiveMatch,
  completeAllPreSeasonQuick,
  createInitialCareerState,
  establishFranchise,
  evaluateProgressionChecks,
  fastCompleteRemainingAuction,
  finaliseContractsAndRegister,
  finalizeBpclAuctionLot,
  hireStaffMember,
  markAuctionPrepared,
  placeUserBpclBid,
  runAiBpclCounterBid,
  runPreSeasonActivity,
  setLeadershipGroup,
  setScoutingTarget,
  signFreeAgentOrAcademy,
  signSponsorSlot,
  simulateAiRoundFixtures,
  stepAutoAuction,
  togglePlayerInXI,
  updateKitDesign,
} from './game/careerEngine';
import { CareerState } from './game/careerTypes';
import { loadCareer, saveCareer } from './game/saveManager';
import {
  FORMAT_META,
  getStadiumById,
  getTeamById,
  setCustomTeamOverride,
} from './game/data';
import {
  applyTossDecision,
  createMatchState,
  extractHighlights,
  getActiveInnings,
  getAvailableBatters,
  getAvailableBowlers,
  selectNextBatter,
  selectNextBowler,
  simulateBall,
  simulateOver,
  startSecondInnings,
} from './game/engine';
import {
  buildUserAuctionTeam,
  createAuctionState,
  finalizeCurrentLot,
  getDefaultSponsors,
  getTotalSponsorPurseLakhs,
  placeUserBid,
  triggerAiCounterBid,
} from './game/manager';
import {
  generateAuctionMediaItem,
  generateSponsorMediaItem,
} from './game/media';
import {
  loadPreferences,
  saveHighlightSummary,
  savePreferences,
} from './game/storage';
import {
  AuctionState,
  BallEvent,
  CameraAngle,
  GraphicsQuality,
  MatchFormat,
  MatchState,
  MediaItem,
  ReplayClip,
  SponsorDeal,
  StadiumId,
  TacticalOrders,
  TimeOfDay,
  WeatherCondition,
} from './game/types';
import { MatchSceneController } from './three/MatchScene';

type ScreenMode = 'title' | 'career' | 'auction' | 'pre-match' | 'playing' | 'paused' | 'gameover';

function buildInitialConfig(
  format: MatchFormat,
  stadiumId: StadiumId,
  homeTeamId: string,
  awayTeamId: string,
  timeOfDay: TimeOfDay,
  weather: WeatherCondition
) {
  const fmt = FORMAT_META[format];
  return {
    id: `cm-${Date.now()}`,
    format,
    tournamentName: fmt.tournamentName,
    stadiumId,
    homeTeamId,
    awayTeamId,
    oversPerInnings: fmt.defaultOvers,
    timeOfDay,
    weather,
    ticketPriceFactor: format === 'WORLD_CUP' ? 1.15 : format === 'DOMESTIC' ? 0.75 : 1.0,
    matchImportance: fmt.defaultImportance,
    seed: Math.floor(Math.random() * 1000000) + 1001,
  };
}

export default function App() {
  const prefs = useRef(loadPreferences());
  const mountRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<MatchSceneController | null>(null);
  const audioRef = useRef<StadiumAudioEngine | null>(null);

  const [format, setFormat] = useState<MatchFormat>('WORLD_CUP');
  const [stadiumId, setStadiumId] = useState<StadiumId>(
    (prefs.current.lastStadiumId as StadiumId) || 'ahmedabad'
  );
  const [homeTeamId, setHomeTeamId] = useState<string>('ind');
  const [awayTeamId, setAwayTeamId] = useState<string>('aus');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(
    prefs.current.lastTimeOfDay || 'night'
  );
  const [weather, setWeather] = useState<WeatherCondition>(
    prefs.current.lastWeather || 'clear'
  );

  const [screen, setScreen] = useState<ScreenMode>('title');
  const [matchState, setMatchState] = useState<MatchState>(() =>
    createMatchState(
      buildInitialConfig('WORLD_CUP', 'ahmedabad', 'ind', 'aus', 'night', 'clear')
    )
  );
  const matchStateRef = useRef<MatchState>(matchState);
  matchStateRef.current = matchState;

  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(
    prefs.current.graphicsQuality
  );
  const [cameraMode, setCameraMode] = useState<CameraAngle>(prefs.current.cameraMode);
  const [activeCamera, setActiveCamera] = useState<Exclude<CameraAngle, 'auto'>>('broadcast');
  const [muted, setMuted] = useState<boolean>(prefs.current.muted);
  const [volume, setVolume] = useState<number>(prefs.current.volume);

  const [isAnimatingBall, setIsAnimatingBall] = useState(false);
  const [isReplayPlaying, setIsReplayPlaying] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('tactics');
  const [sponsors, setSponsors] = useState<Record<'title' | 'kit' | 'partner', SponsorDeal>>(() =>
    getDefaultSponsors()
  );
  const [sponsorsModalOpen, setSponsorsModalOpen] = useState(false);
  const [auction, setAuction] = useState<AuctionState>(() =>
    createAuctionState(getTotalSponsorPurseLakhs(getDefaultSponsors()), 20)
  );
  const [auctionMedia, setAuctionMedia] = useState<MediaItem[]>([]);
  const [hasAuctionSquad, setHasAuctionSquad] = useState(false);
  const [webglError, setWebglError] = useState<string>('');
  const [eventBanner, setEventBanner] = useState<{
    key: string;
    title: string;
    subtitle: string;
    tone: 'gold' | 'red' | 'blue';
  } | null>(null);

  const [career, setCareer] = useState<CareerState>(() => loadCareer() ?? createInitialCareerState());
  const [hasSavedCareer, setHasSavedCareer] = useState<boolean>(() => Boolean(loadCareer()));
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [activeCareerFixtureId, setActiveCareerFixtureId] = useState<string | null>(null);
  const careerRef = useRef<CareerState>(career);
  careerRef.current = career;
  const activeCareerFixtureIdRef = useRef<string | null>(activeCareerFixtureId);
  activeCareerFixtureIdRef.current = activeCareerFixtureId;

  const updateCareer = useCallback((updater: (prev: CareerState) => CareerState) => {
    setCareer((prev) => {
      const next = saveCareer(updater(prev), prev.saveSlotId);
      setHasSavedCareer(true);
      return next;
    });
  }, []);

  const autoPlayRef = useRef(autoPlay);
  autoPlayRef.current = autoPlay;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const sponsorsRef = useRef(sponsors);
  sponsorsRef.current = sponsors;

  // Sync body dataset.state for accessibility & verification
  useEffect(() => {
    const mapped =
      screen === 'title' || screen === 'career' || screen === 'pre-match' || screen === 'auction'
        ? 'title'
        : screen === 'playing'
          ? 'playing'
          : screen === 'paused'
            ? 'paused'
            : 'gameover';
    document.body.dataset.state = mapped;
  }, [screen]);

  // Persist user preferences
  useEffect(() => {
    savePreferences({
      graphicsQuality,
      cameraMode,
      muted,
      volume,
      lastStadiumId: stadiumId,
      lastTimeOfDay: timeOfDay,
      lastWeather: weather,
    });
  }, [graphicsQuality, cameraMode, muted, volume, stadiumId, timeOfDay, weather]);

  const showTransientBanner = useCallback((ev: BallEvent) => {
    if (ev.milestone === 'hat-trick') {
      setEventBanner({
        key: `${ev.id}-ht`,
        title: 'HAT-TRICK!',
        subtitle: `${ev.bowlerName} makes history!`,
        tone: 'red',
      });
    } else if (ev.milestone === 'century' || ev.milestone === 'double-century') {
      setEventBanner({
        key: `${ev.id}-100`,
        title: ev.milestone === 'double-century' ? 'DOUBLE CENTURY!' : 'CENTURY!',
        subtitle: `${ev.strikerName} raises the bat to a roaring ovation`,
        tone: 'gold',
      });
    } else if (ev.milestone === 'fifty') {
      setEventBanner({
        key: `${ev.id}-50`,
        title: 'HALF-CENTURY!',
        subtitle: `${ev.strikerName} brings up fifty`,
        tone: 'gold',
      });
    } else if (ev.wicketStatus) {
      setEventBanner({
        key: `${ev.id}-w`,
        title: `WICKET! ${ev.dismissalType.toUpperCase()}`,
        subtitle: `${ev.strikerName} · ${ev.dismissalText ?? ''}`,
        tone: 'red',
      });
    } else if (ev.runs === 6) {
      setEventBanner({
        key: `${ev.id}-6`,
        title: 'MAXIMUM! SIX RUNS',
        subtitle: `${ev.strikerName} · ${ev.shotType.replace(/-/g, ' ')}`,
        tone: 'gold',
      });
    } else if (ev.runs === 4) {
      setEventBanner({
        key: `${ev.id}-4`,
        title: 'FOUR RUNS',
        subtitle: `${ev.strikerName} · ${ev.ballSpeedKph} km/h`,
        tone: 'blue',
      });
    }
  }, []);

  const bowlNextRef = useRef<() => void>(() => {});

  // Mount Three.js scene ONCE
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const audio = new StadiumAudioEngine();
    audio.setMuted(prefs.current.muted);
    audio.setVolume(prefs.current.volume);
    audioRef.current = audio;

    const controller = new MatchSceneController(
      container,
      matchStateRef.current,
      prefs.current.graphicsQuality,
      audio,
      {
        onActiveCameraChange: (cam) => setActiveCamera(cam),
        onWebGLContextError: (msg) => setWebglError(msg),
        onDeliveryComplete: (_event, wasReplay) => {
          setIsAnimatingBall(false);
          setIsReplayPlaying(false);
          if (wasReplay) {
            if (matchStateRef.current.phase === 'complete') {
              setScreen('gameover');
            }
            return;
          }

          const latest = matchStateRef.current;
          sceneRef.current?.syncWithMatchState(latest);

          if (latest.phase === 'complete') {
            setAutoPlay(false);
            setScreen('gameover');
            const inn1 = latest.innings[0];
            const inn2 = latest.innings[1];
            const allEvents = [...inn1.events, ...(inn2?.events ?? [])];
            saveHighlightSummary({
              matchId: latest.config.id,
              dateIso: new Date().toISOString(),
              teamsLabel: `${getTeamById(latest.config.homeTeamId).shortName} vs ${getTeamById(latest.config.awayTeamId).shortName}`,
              resultText: latest.resultText ?? 'Match Complete',
              stadiumName: getStadiumById(latest.config.stadiumId).name,
              format: latest.config.format,
              topClips: extractHighlights(allEvents).slice(0, 6),
            });
            const fxId = activeCareerFixtureIdRef.current;
            if (fxId) {
              setCareer((prev) => saveCareer(applyMatchOutcomeToCareer(prev, latest, fxId), prev.saveSlotId));
            }
          } else if (latest.phase === 'innings-break') {
            setAutoPlay(false);
          } else if (latest.pendingSelection) {
            setAutoPlay(false);
          } else if (autoPlayRef.current && screenRef.current === 'playing') {
            window.setTimeout(() => {
              if (autoPlayRef.current && screenRef.current === 'playing' && !matchStateRef.current.pendingSelection) {
                bowlNextRef.current();
              }
            }, 420);
          }
        },
      }
    );
    controller.setCameraMode(prefs.current.cameraMode);
    sceneRef.current = controller;

    // Support ?autostart=1 to jump directly into active gameplay
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const quick = applyTossDecision(matchStateRef.current, 'ind', 'bat');
      setMatchState(quick);
      controller.setPreMatchTour(false);
      controller.syncWithMatchState(quick);
      setScreen('playing');
    }

    return () => {
      controller.dispose();
      audio.dispose();
      sceneRef.current = null;
      audioRef.current = null;
    };
  }, []);

  const didMountPreviewRef = useRef(false);

  // Live preview updates when user changes setup dropdowns on Title Screen
  useEffect(() => {
    if (!didMountPreviewRef.current) {
      didMountPreviewRef.current = true;
      return;
    }
    if (screen !== 'title') return;
    const cfg = buildInitialConfig(format, stadiumId, homeTeamId, awayTeamId, timeOfDay, weather);
    const next = createMatchState(cfg);
    matchStateRef.current = next;
    setMatchState(next);
    sceneRef.current?.syncWithMatchState(next);
    sceneRef.current?.applyEnvironment(timeOfDay, weather);
  }, [format, stadiumId, homeTeamId, awayTeamId, timeOfDay, weather, screen]);

  const handleBowlNext = useCallback(() => {
    const curr = matchStateRef.current;
    if (isAnimatingBall || curr.phase !== 'live' || curr.pendingSelection) return;
    audioRef.current?.unlock();
    const { state: next, event } = simulateBall(curr, {
      manualSelection: !autoPlayRef.current,
      sponsors: sponsorsRef.current,
    });
    matchStateRef.current = next;
    setMatchState(next);
    if (next.mediaFeed.length > curr.mediaFeed.length) {
      audioRef.current?.playNewsAlert();
    }
    setIsAnimatingBall(true);
    setIsReplayPlaying(false);
    showTransientBanner(event);
    sceneRef.current?.triggerBall(event, false);
  }, [isAnimatingBall, showTransientBanner]);

  bowlNextRef.current = handleBowlNext;

  const handleSelectPendingPlayer = useCallback((playerId: string) => {
    const curr = matchStateRef.current;
    const next =
      curr.pendingSelection === 'next-batter'
        ? selectNextBatter(curr, playerId)
        : selectNextBowler(curr, playerId);
    matchStateRef.current = next;
    setMatchState(next);
    sceneRef.current?.syncWithMatchState(next);
  }, []);

  const handleAutoPickPending = useCallback(() => {
    const curr = matchStateRef.current;
    const pool =
      curr.pendingSelection === 'next-batter'
        ? getAvailableBatters(curr)
        : getAvailableBowlers(curr);
    if (pool.length > 0) handleSelectPendingPlayer(pool[0].id);
  }, [handleSelectPendingPlayer]);

  const handleSkipOver = useCallback(() => {
    if (isAnimatingBall || matchStateRef.current.phase !== 'live' || matchStateRef.current.pendingSelection) return;
    audioRef.current?.unlock();
    const { state: next, events } = simulateOver(matchStateRef.current, {
      sponsors: sponsorsRef.current,
    });
    matchStateRef.current = next;
    setMatchState(next);
    sceneRef.current?.syncWithMatchState(next);
    const last = events[events.length - 1];
    if (last) showTransientBanner(last);
    if (next.phase === 'complete') {
      setScreen('gameover');
      setAutoPlay(false);
      const inn1 = next.innings[0];
      const inn2 = next.innings[1];
      const allEvents = [...inn1.events, ...(inn2?.events ?? [])];
      saveHighlightSummary({
        matchId: next.config.id,
        dateIso: new Date().toISOString(),
        teamsLabel: `${getTeamById(next.config.homeTeamId).shortName} vs ${getTeamById(next.config.awayTeamId).shortName}`,
        resultText: next.resultText ?? 'Match Complete',
        stadiumName: getStadiumById(next.config.stadiumId).name,
        format: next.config.format,
        topClips: extractHighlights(allEvents).slice(0, 6),
      });
      const fxId = activeCareerFixtureIdRef.current;
      if (fxId) {
        setCareer((prev) => saveCareer(applyMatchOutcomeToCareer(prev, next, fxId), prev.saveSlotId));
      }
    }
  }, [isAnimatingBall, showTransientBanner]);

  const handleSelectSponsor = useCallback((deal: SponsorDeal) => {
    audioRef.current?.playCashChime();
    setSponsors((prev) => {
      const updated = { ...prev, [deal.slot]: deal };
      const teamName = getTeamById(homeTeamId).name;
      const item = generateSponsorMediaItem(deal, teamName);
      setAuctionMedia((m) => [item, ...m].slice(0, 20));
      setMatchState((ms) => ({ ...ms, mediaFeed: [item, ...ms.mediaFeed].slice(0, 30) }));
      return updated;
    });
  }, [homeTeamId]);

  const handleOpenAuction = useCallback(() => {
    audioRef.current?.unlock();
    const extraPurse = getTotalSponsorPurseLakhs(sponsorsRef.current);
    setAuction(createAuctionState(extraPurse, 20));
    setScreen('auction');
  }, []);

  const handleAuctionBid = useCallback((jumpLakhs?: number) => {
    audioRef.current?.playBidChime();
    setAuction((prev) => placeUserBid(prev, jumpLakhs));
  }, []);

  const handleAuctionAiCounter = useCallback(() => {
    audioRef.current?.playBidChime();
    setAuction((prev) => triggerAiCounterBid(prev).state);
  }, []);

  const handleAuctionFinalizeLot = useCallback(() => {
    audioRef.current?.playAuctionGavel();
    setAuction((prev) => {
      const res = finalizeCurrentLot(prev);
      if (res.soldPlayer && res.winner) {
        const media = generateAuctionMediaItem(res.soldPlayer, res.winner.name, res.priceLakhs);
        setAuctionMedia((m) => [media, ...m].slice(0, 20));
        if (res.winner.isUser) audioRef.current?.playCashChime();
      }
      return res.state;
    });
  }, []);

  const handleFinishAuction = useCallback(() => {
    const baseTeam = getTeamById(homeTeamId);
    const customTeam = buildUserAuctionTeam(baseTeam, auction);
    setCustomTeamOverride(customTeam);
    setHasAuctionSquad(true);
    const cfg = buildInitialConfig(format, stadiumId, homeTeamId, awayTeamId, timeOfDay, weather);
    const next = createMatchState(cfg);
    matchStateRef.current = { ...next, mediaFeed: [...auctionMedia, ...next.mediaFeed].slice(0, 30) };
    setMatchState(matchStateRef.current);
    sceneRef.current?.syncWithMatchState(matchStateRef.current);
    setScreen('title');
  }, [auction, auctionMedia, awayTeamId, format, homeTeamId, stadiumId, timeOfDay, weather]);

  const handleReplayEvent = useCallback((ev: BallEvent) => {
    if (isAnimatingBall) return;
    audioRef.current?.unlock();
    setIsAnimatingBall(true);
    setIsReplayPlaying(true);
    sceneRef.current?.triggerBall(ev, true);
  }, [isAnimatingBall]);

  const handleOpenCareerSection = useCallback((section: CareerState['activeSection']) => {
    updateCareer((prev) => ({ ...prev, activeSection: section }));
    setScreen('career');
  }, [updateCareer]);

  const handleReturnToTitle = useCallback(() => {
    setAutoPlay(false);
    setIsAnimatingBall(false);
    setIsReplayPlaying(false);
    setEventBanner(null);
    setActiveCareerFixtureId(null);
    setCustomTeamOverride(null);
    sceneRef.current?.setPaused(false);
    sceneRef.current?.setPreMatchTour(true);
    setScreen('title');
  }, []);

  const handleLaunchCareerMatch = useCallback(() => {
    const c = careerRef.current;
    if (!canPlayCompetitiveMatch(c).unlocked) {
      setScreen('career');
      return;
    }
    audioRef.current?.unlock();
    setAutoPlay(false);
    setIsAnimatingBall(false);
    setIsReplayPlaying(false);
    setEventBanner(null);
    const nextFixture =
      c.fixtures.find((f) => f.id === c.activeFixtureId && !f.completed) ??
      c.fixtures.find((f) => !f.completed && (f.homeTeamId === c.franchise.id || f.awayTeamId === c.franchise.id));
    if (!nextFixture) return;

    const oppId =
      nextFixture.homeTeamId === c.franchise.id ? nextFixture.awayTeamId : nextFixture.homeTeamId;
    const userTeam = buildUserTeamDataForMatch(c);
    const oppTeam = buildOpponentTeamDataForMatch(c, oppId);
    setCustomTeamOverride(userTeam);
    setCustomTeamOverride(oppTeam);

    const cfg = {
      id: `bpcl-${nextFixture.id}-${Date.now()}`,
      format: 'T20' as MatchFormat,
      tournamentName: `${c.rules.leagueName} · Season ${c.season} (R${nextFixture.round})`,
      stadiumId: nextFixture.stadiumId,
      homeTeamId: 'ind',
      awayTeamId: 'aus',
      oversPerInnings: c.rules.oversPerMatch,
      timeOfDay: 'night' as TimeOfDay,
      weather: 'clear' as WeatherCondition,
      ticketPriceFactor: Math.max(0.6, Math.min(1.8, c.franchise.ticketPriceRupees / 1500)),
      matchImportance: nextFixture.importance,
      seed: Math.floor(Math.random() * 1000000) + 1001,
    };

    const nextMatch = {
      ...createMatchState(cfg),
      tactics: { ...c.tactics },
      mediaFeed: [...c.mediaFeed].slice(0, 24),
    };
    const defaultSp = getDefaultSponsors();
    const mappedSponsors: Record<'title' | 'kit' | 'partner', SponsorDeal> = {
      title: c.sponsors['main-jersey']
        ? {
            id: c.sponsors['main-jersey'].id,
            slot: 'title',
            name: c.sponsors['main-jersey'].name,
            tagline: c.sponsors['main-jersey'].tagline,
            accentColor: c.sponsors['main-jersey'].accentColor,
            basePayoutLakhs: c.sponsors['main-jersey'].annualFeeLakhs,
            bonusPerSixLakhs: c.sponsors['main-jersey'].bonusPerSixLakhs,
            bonusPerWicketLakhs: c.sponsors['main-jersey'].bonusPerWicketLakhs,
            bonusPerWinLakhs: c.sponsors['main-jersey'].bonusPerWinLakhs,
          }
        : defaultSp.title,
      kit: c.sponsors['kit-manufacturer']
        ? {
            id: c.sponsors['kit-manufacturer'].id,
            slot: 'kit',
            name: c.sponsors['kit-manufacturer'].name,
            tagline: c.sponsors['kit-manufacturer'].tagline,
            accentColor: c.sponsors['kit-manufacturer'].accentColor,
            basePayoutLakhs: c.sponsors['kit-manufacturer'].annualFeeLakhs,
            bonusPerSixLakhs: c.sponsors['kit-manufacturer'].bonusPerSixLakhs,
            bonusPerWicketLakhs: c.sponsors['kit-manufacturer'].bonusPerWicketLakhs,
            bonusPerWinLakhs: c.sponsors['kit-manufacturer'].bonusPerWinLakhs,
          }
        : defaultSp.kit,
      partner: c.sponsors.sleeve
        ? {
            id: c.sponsors.sleeve.id,
            slot: 'partner',
            name: c.sponsors.sleeve.name,
            tagline: c.sponsors.sleeve.tagline,
            accentColor: c.sponsors.sleeve.accentColor,
            basePayoutLakhs: c.sponsors.sleeve.annualFeeLakhs,
            bonusPerSixLakhs: c.sponsors.sleeve.bonusPerSixLakhs,
            bonusPerWicketLakhs: c.sponsors.sleeve.bonusPerWicketLakhs,
            bonusPerWinLakhs: c.sponsors.sleeve.bonusPerWinLakhs,
          }
        : defaultSp.partner,
    };
    setSponsors(mappedSponsors);
    sponsorsRef.current = mappedSponsors;
    setActiveCareerFixtureId(nextFixture.id);
    setStadiumId(nextFixture.stadiumId);
    setTimeOfDay('night');
    setWeather('clear');
    matchStateRef.current = nextMatch;
    setMatchState(nextMatch);
    sceneRef.current?.setPreMatchTour(true);
    sceneRef.current?.syncWithMatchState(nextMatch);
    sceneRef.current?.applyEnvironment('night', 'clear');
    setScreen('pre-match');
  }, []);

  const handleStartMatchFlow = useCallback((skipToss = false) => {
    // Enforce onboarding lock strictly in game logic
    if (!canPlayCompetitiveMatch(careerRef.current).unlocked) {
      setScreen('career');
      return;
    }
    if (skipToss) {
      handleLaunchCareerMatch();
      return;
    }
    handleLaunchCareerMatch();
  }, [handleLaunchCareerMatch]);

  const handleCompleteToss = useCallback((winnerId: string, decision: 'bat' | 'bowl') => {
    audioRef.current?.unlock();
    const live = applyTossDecision(matchStateRef.current, winnerId, decision);
    matchStateRef.current = live;
    setMatchState(live);
    sceneRef.current?.setPreMatchTour(false);
    sceneRef.current?.syncWithMatchState(live);
    setScreen('playing');
  }, []);

  const handleStartSecondInnings = useCallback(() => {
    const next = startSecondInnings(matchStateRef.current);
    matchStateRef.current = next;
    setMatchState(next);
    sceneRef.current?.syncWithMatchState(next);
  }, []);

  const handleChangeCamera = useCallback((c: CameraAngle) => {
    setCameraMode(c);
    sceneRef.current?.setCameraMode(c);
  }, []);

  const handleCycleQuality = useCallback(() => {
    const next: GraphicsQuality =
      graphicsQuality === 'HIGH' ? 'MEDIUM' : graphicsQuality === 'MEDIUM' ? 'LOW' : 'HIGH';
    setGraphicsQuality(next);
    sceneRef.current?.setQuality(next);
  }, [graphicsQuality]);

  const handleToggleMute = useCallback(() => {
    audioRef.current?.unlock();
    setMuted((m) => {
      const next = !m;
      audioRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleUpdateTactics = useCallback((orders: Partial<TacticalOrders>) => {
    setMatchState((prev) => {
      const next = { ...prev, tactics: { ...prev.tactics, ...orders } };
      sceneRef.current?.syncWithMatchState(next);
      return next;
    });
  }, []);

  const handleLiveTimeChange = useCallback((t: TimeOfDay) => {
    setTimeOfDay(t);
    setMatchState((prev) => ({ ...prev, config: { ...prev.config, timeOfDay: t } }));
    sceneRef.current?.applyEnvironment(t, weather);
  }, [weather]);

  const handleLiveWeatherChange = useCallback((w: WeatherCondition) => {
    setWeather(w);
    setMatchState((prev) => ({ ...prev, config: { ...prev.config, weather: w } }));
    sceneRef.current?.applyEnvironment(timeOfDay, w);
  }, [timeOfDay]);

  const handleLiveStadiumChange = useCallback((s: StadiumId) => {
    setStadiumId(s);
    setMatchState((prev) => {
      const next = { ...prev, config: { ...prev.config, stadiumId: s } };
      sceneRef.current?.syncWithMatchState(next);
      return next;
    });
  }, []);

  const handleTogglePause = useCallback(() => {
    setScreen((prev) => {
      if (prev === 'playing') {
        setAutoPlay(false);
        sceneRef.current?.setPaused(true);
        return 'paused';
      }
      if (prev === 'paused') {
        sceneRef.current?.setPaused(false);
        return 'playing';
      }
      return prev;
    });
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (screenRef.current === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setScreen('career');
        return;
      }
      if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
        if (drawerOpen) {
          setDrawerOpen(false);
        } else if (screenRef.current === 'playing' || screenRef.current === 'paused') {
          handleTogglePause();
        }
        return;
      }
      if (e.key.toLowerCase() === 'm') {
        handleToggleMute();
        return;
      }
      if (screenRef.current !== 'playing') return;
      if (e.key === ' ') {
        e.preventDefault();
        if (matchStateRef.current.phase === 'innings-break') {
          handleStartSecondInnings();
        } else {
          handleBowlNext();
        }
      } else if (e.key.toLowerCase() === 'h') {
        setHudCollapsed((v) => !v);
      } else if (e.key.toLowerCase() === 'c') {
        const order: CameraAngle[] = ['auto', 'broadcast', 'bowler', 'batter', 'slip', 'boundary', 'wicket', 'drone', 'closeup', 'crowd', 'dugout'];
        const nextIdx = (order.indexOf(cameraMode) + 1) % order.length;
        handleChangeCamera(order[nextIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cameraMode, drawerOpen, handleBowlNext, handleChangeCamera, handleStartSecondInnings, handleToggleMute, handleTogglePause]);

  // Clear banner after animation finishes
  useEffect(() => {
    if (!eventBanner) return;
    const t = window.setTimeout(() => setEventBanner(null), 2700);
    return () => clearTimeout(t);
  }, [eventBanner]);

  const activeInn = getActiveInnings(matchState);

  return (
    <div
      className="relative w-screen h-screen overflow-hidden bg-[#080d14]"
      data-score={`${activeInn.runs}/${activeInn.wickets}`}
      data-phase={matchState.phase}
    >
      {/* Isolated Full-Viewport 3D WebGL Stadium Canvas */}
      <div
        ref={mountRef}
        data-testid="stadium-canvas-container"
        className="fixed inset-0 w-full h-full z-0"
      />

      {webglError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-red-900/90 border border-red-400/50 text-red-50 text-xs px-4 py-2 rounded">
          {webglError}
        </div>
      )}

      {screen === 'title' && (() => {
        const checks = evaluateProgressionChecks(career);
        const lockInfo = canPlayCompetitiveMatch(career);
        const hasFranchise = career.franchise.established;
        const hasSponsors = Boolean(career.sponsors['main-jersey'] && career.sponsors['kit-manufacturer']);
        const hasStaff = career.staff.filter((st) => st.isEssential).every((st) => st.hired);
        const hasAuction = career.auction.completed;
        const hasContractsAndXI =
          career.playingXIIds.length === career.rules.playingXISize &&
          Boolean(career.captainId) &&
          career.rosterIds.length >= career.rules.minSquadSize &&
          career.rosterIds.every((id) => career.contracts[id]?.finalised);
        const hasPreSeason = lockInfo.unlocked;

        const roadmap = [
          {
            id: 'franchise',
            stepNumber: 1,
            title: 'Establish Franchise',
            subtitle: hasFranchise ? `${career.franchise.name} ready` : 'Name, city, colors & stadium',
            done: hasFranchise,
            targetSection: 'franchise' as const,
          },
          {
            id: 'commercial-staff',
            stepNumber: 2,
            title: 'Sponsors & Staff',
            subtitle: hasSponsors && hasStaff ? 'Core deals & coaches hired' : 'Sign kit/title deals & coaches',
            done: hasSponsors && hasStaff,
            targetSection: (!hasSponsors ? 'sponsorship' : 'staff') as CareerState['activeSection'],
          },
          {
            id: 'auction',
            stepNumber: 3,
            title: 'Mega Auction',
            subtitle: hasAuction
              ? `${career.rosterIds.length} players acquired`
              : 'Live bidding or Auto-Auction',
            done: hasAuction,
            targetSection: 'auction' as const,
          },
          {
            id: 'squad',
            stepNumber: 4,
            title: 'Squad & Contracts',
            subtitle: hasContractsAndXI ? 'Playing XI & captain locked' : 'Set XI, captain & register',
            done: hasContractsAndXI,
            targetSection: 'squad' as const,
          },
          {
            id: 'preseason',
            stepNumber: 5,
            title: 'Pre-Season → Match',
            subtitle: hasPreSeason ? 'Opening match unlocked!' : 'Complete camp to kick off',
            done: hasPreSeason,
            targetSection: (hasPreSeason ? 'fixtures' : 'training') as CareerState['activeSection'],
          },
        ];

        const nextStep = roadmap.find((r) => !r.done);
        return (
          <TitleScreen
            stadiumId={career.franchise.stadiumId || stadiumId}
            careerSummary={{
              franchiseName: career.franchise.name,
              season: career.season,
              hasSave: hasSavedCareer,
              unlocked: lockInfo.unlocked,
              completedChecks: checks.filter((c) => c.passed).length,
              totalChecks: checks.length,
              cashLakhs: career.franchise.operatingBudgetLakhs,
              nextSection: nextStep?.targetSection ?? 'dashboard',
              roadmap,
            }}
            onOpenCareer={(section) => {
              if (section) {
                handleOpenCareerSection(section);
              } else {
                setScreen('career');
              }
            }}
            onOpenAuction={() => handleOpenCareerSection('auction')}
            onOpenSponsors={() => handleOpenCareerSection('sponsorship')}
            onOpenSaveModal={() => setSaveModalOpen(true)}
          />
        );
      })()}

      {screen === 'career' && (
        <CareerHub
          career={career}
          onSelectSection={(s) => updateCareer((prev) => ({ ...prev, activeSection: s }))}
          onEstablishFranchise={(input) => {
            audioRef.current?.playCashChime();
            updateCareer((prev) => establishFranchise(prev, input));
          }}
          onHireStaff={(staffId) => {
            audioRef.current?.playCashChime();
            updateCareer((prev) => hireStaffMember(prev, staffId));
          }}
          onSignSponsor={(dealId) => {
            audioRef.current?.playCashChime();
            updateCareer((prev) => signSponsorSlot(prev, dealId));
          }}
          onUpdateKit={(patch) => updateCareer((prev) => updateKitDesign(prev, patch))}
          onSetScoutingTarget={(id, prio, maxBid) =>
            updateCareer((prev) => setScoutingTarget(prev, id, prio, maxBid))
          }
          onMarkAuctionPrepared={() => updateCareer((prev) => markAuctionPrepared(prev))}
          onAuctionBid={(jump) => {
            audioRef.current?.playBidChime();
            updateCareer((prev) => placeUserBpclBid(prev, jump));
          }}
          onAuctionAiCounter={() => {
            audioRef.current?.playBidChime();
            updateCareer((prev) => runAiBpclCounterBid(prev).state);
          }}
          onAuctionFinalizeLot={() => {
            audioRef.current?.playAuctionGavel();
            updateCareer((prev) => finalizeBpclAuctionLot(prev));
          }}
          onStepAutoAuction={(strategy) => {
            updateCareer((prev) => {
              const res = stepAutoAuction(prev, strategy);
              if (res.action === 'sold' || res.action === 'unsold') {
                audioRef.current?.playAuctionGavel();
              } else if (res.action === 'user-bid') {
                audioRef.current?.playCashChime();
              } else if (res.action === 'ai-bid') {
                audioRef.current?.playBidChime();
              }
              return res.state;
            });
          }}
          onFastCompleteAuction={(strategy) => {
            audioRef.current?.playAuctionGavel();
            updateCareer((prev) => fastCompleteRemainingAuction(prev, strategy));
          }}
          onSignFreeAgent={(id, kind) => {
            audioRef.current?.playCashChime();
            updateCareer((prev) => signFreeAgentOrAcademy(prev, id, kind));
          }}
          onAutoCompleteSquad={() => updateCareer((prev) => autoCompleteValidSquad(prev))}
          onAutoSelectXI={() => updateCareer((prev) => autoSelectXIAndLeadership(prev))}
          onToggleXI={(id) => updateCareer((prev) => togglePlayerInXI(prev, id))}
          onSetLeadership={(cId, vcId) => updateCareer((prev) => setLeadershipGroup(prev, cId, vcId))}
          onFinaliseContracts={() => {
            audioRef.current?.playCashChime();
            updateCareer((prev) => finaliseContractsAndRegister(prev));
          }}
          onUpdateTactics={(patch) =>
            updateCareer((prev) => ({ ...prev, tactics: { ...prev.tactics, ...patch } }))
          }
          onRunPreSeasonActivity={(act) => updateCareer((prev) => runPreSeasonActivity(prev, act))}
          onCompleteAllPreSeason={() => updateCareer((prev) => completeAllPreSeasonQuick(prev))}
          onSetPreSeasonIntensity={(intensity) =>
            updateCareer((prev) => ({
              ...prev,
              preSeason: { ...prev.preSeason, trainingIntensity: intensity },
            }))
          }
          onUpdateTicketPrice={(price) =>
            updateCareer((prev) => ({
              ...prev,
              franchise: { ...prev.franchise, ticketPriceRupees: price },
            }))
          }
          onUpdateMerchIndex={(idx) =>
            updateCareer((prev) => ({
              ...prev,
              franchise: { ...prev.franchise, merchPriceIndex: idx },
            }))
          }
          onSimRound={(round) => updateCareer((prev) => simulateAiRoundFixtures(prev, round))}
          onLaunchMatch={handleLaunchCareerMatch}
          onOpenSaveModal={() => setSaveModalOpen(true)}
          onReturnTitle={handleReturnToTitle}
        />
      )}

      {saveModalOpen && (
        <SaveLoadModal
          activeSlotId={career.saveSlotId}
          onSaveToSlot={(slotId) => {
            const stamped = saveCareer(career, slotId);
            setCareer(stamped);
            setHasSavedCareer(true);
          }}
          onLoadSlot={(slotId) => {
            const loaded = loadCareer(slotId);
            if (loaded) {
              setActiveCareerFixtureId(null);
              setAutoPlay(false);
              setCareer(loaded);
              setHasSavedCareer(true);
              setScreen('career');
            }
          }}
          onNewCareer={(slotId) => {
            const fresh = saveCareer(createInitialCareerState(slotId), slotId);
            setActiveCareerFixtureId(null);
            setAutoPlay(false);
            setCareer(fresh);
            setHasSavedCareer(true);
            setScreen('career');
          }}
          onClose={() => setSaveModalOpen(false)}
        />
      )}

      {screen === 'auction' && (
        <AuctionHub
          auction={auction}
          auctionMedia={auctionMedia}
          onBid={handleAuctionBid}
          onAiCounter={handleAuctionAiCounter}
          onFinalizeLot={handleAuctionFinalizeLot}
          onFinishAuction={handleFinishAuction}
          onOpenSponsors={() => setSponsorsModalOpen(true)}
          onBack={() => setScreen('title')}
        />
      )}

      {screen === 'pre-match' && (
        <PreMatchSequence state={matchState} onCompleteToss={handleCompleteToss} />
      )}

      {(screen === 'playing' || screen === 'paused') && (
        <BroadcastHUD
          state={matchState}
          isAnimatingBall={isAnimatingBall}
          isReplayPlaying={isReplayPlaying}
          autoPlay={autoPlay}
          hudCollapsed={hudCollapsed}
          cameraMode={cameraMode}
          activeCamera={activeCamera}
          graphicsQuality={graphicsQuality}
          muted={muted}
          eventBanner={eventBanner}
          onBowlNext={handleBowlNext}
          onToggleAutoPlay={() => setAutoPlay((v) => !v)}
          onSkipOver={handleSkipOver}
          onReplayLast={() => {
            if (matchState.lastEvent) handleReplayEvent(matchState.lastEvent);
          }}
          onChangeCamera={handleChangeCamera}
          onCycleQuality={handleCycleQuality}
          onToggleMute={handleToggleMute}
          onUpdateTactics={handleUpdateTactics}
          onOpenDrawer={(tab = 'tactics') => {
            setDrawerTab(tab);
            setDrawerOpen(true);
          }}
          onPause={handleTogglePause}
          onToggleCollapse={() => setHudCollapsed((v) => !v)}
          onStartSecondInnings={handleStartSecondInnings}
        />
      )}

      {screen === 'playing' && matchState.pendingSelection && !isAnimatingBall && (
        <SelectionModal
          matchState={matchState}
          mode={matchState.pendingSelection}
          onSelect={handleSelectPendingPlayer}
          onAutoPick={handleAutoPickPending}
        />
      )}

      {sponsorsModalOpen && (
        <SponsorshipPanel
          isModal
          sponsors={sponsors}
          liveEarningsLakhs={matchState.sponsorEarningsLakhs}
          onSelectSponsor={handleSelectSponsor}
          onClose={() => setSponsorsModalOpen(false)}
        />
      )}

      {screen === 'paused' && (
        <PauseModal
          onResume={() => {
            sceneRef.current?.setPaused(false);
            setScreen('playing');
          }}
          onRestart={() => {
            sceneRef.current?.setPaused(false);
            handleStartMatchFlow(true);
          }}
          onReturnTitle={() => {
            if (activeCareerFixtureId) {
              setAutoPlay(false);
              setIsAnimatingBall(false);
              setIsReplayPlaying(false);
              sceneRef.current?.setPaused(false);
              sceneRef.current?.setPreMatchTour(true);
              setScreen('career');
            } else {
              handleReturnToTitle();
            }
          }}
        />
      )}

      {screen === 'gameover' && (
        <MatchEndModal
          state={matchState}
          returnLabel={activeCareerFixtureId ? 'Return to Franchise HQ' : 'New Match'}
          onNewMatch={() => {
            if (activeCareerFixtureId) {
              setIsAnimatingBall(false);
              setIsReplayPlaying(false);
              sceneRef.current?.setPreMatchTour(true);
              setScreen('career');
            } else {
              handleReturnToTitle();
            }
          }}
          onViewScorecard={() => {
            setDrawerTab('scorecard');
            setDrawerOpen(true);
          }}
          onPlayHighlight={(clip: ReplayClip) => {
            if (isAnimatingBall) return;
            setScreen('playing');
            handleReplayEvent(clip.event);
          }}
        />
      )}

      <ManagementDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        state={matchState}
        sponsors={sponsors}
        graphicsQuality={graphicsQuality}
        volume={volume}
        onChangeTab={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        onUpdateTactics={handleUpdateTactics}
        onSelectSponsor={handleSelectSponsor}
        onPlayReplayClip={(clip) => handleReplayEvent(clip.event)}
        onChangeTime={handleLiveTimeChange}
        onChangeWeather={handleLiveWeatherChange}
        onChangeStadium={handleLiveStadiumChange}
        onChangeQuality={(q) => {
          setGraphicsQuality(q);
          sceneRef.current?.setQuality(q);
        }}
        onChangeVolume={(v) => {
          setVolume(v);
          audioRef.current?.setVolume(v);
        }}
      />
    </div>
  );
}
