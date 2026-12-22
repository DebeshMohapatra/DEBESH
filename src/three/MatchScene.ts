import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FORMAT_META, getPlayerById, getStadiumById, getTeamById } from '../game/data';
import { formatOvers, getActiveInnings, getRecommendedCamera } from '../game/engine';
import {
  BallEvent,
  CameraAngle,
  FieldPreset,
  GraphicsQuality,
  MatchState,
  StadiumId,
  TimeOfDay,
  WeatherCondition,
} from '../game/types';
import { StadiumAudioEngine } from '../audio/StadiumAudioEngine';
import { BallAndTrailSystem, createBallAndTrail } from './BallAndTrail';
import { sampleDeliveryPhysics, samplePostContactPhysics } from './BallPhysics';
import { getCameraTargetForAngle, getPreMatchTourTarget } from './BroadcastCamera';
import { CrowdSystem, createCrowd3D } from './Crowd3D';
import { createLightingAndWeather, LightingWeatherRig } from './LightingAndWeather';
import { createPlayer3D, PlayerRig } from './Player3D';
import { createStadium3D, StadiumAssembly } from './Stadium3D';
import { createContactShadowTexture } from './textures';

export interface MatchSceneCallbacks {
  onDeliveryComplete?: (event: BallEvent, isReplay: boolean) => void;
  onActiveCameraChange?: (angle: Exclude<CameraAngle, 'auto'>) => void;
  onWebGLContextError?: (msg: string) => void;
}

type DeliveryStage = 'idle' | 'runup' | 'delivery' | 'flight' | 'celebrate';

interface FireworkParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  color: THREE.Color;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _dummy = new THREE.Object3D();

const FIELD_FORMATIONS: Record<FieldPreset, [number, number][]> = {
  attacking: [
    [4.2, -13.2], // first slip
    [7.5, -12.0], // second slip
    [13.5, -6.5], // gully / point
    [19.5, 4.5], // cover
    [14.0, 20.0], // mid-off
    [-14.0, 20.0], // mid-on
    [-18.0, 6.0], // mid-wicket
    [-12.0, -5.0], // square leg
    [-26.0, -16.0], // fine leg
  ],
  balanced: [
    [5.2, -13.0], // slip
    [24.0, -3.0], // backward point
    [29.0, 12.0], // cover
    [22.0, 32.0], // mid-off
    [-22.0, 32.0], // mid-on
    [-32.0, 14.0], // mid-wicket
    [-42.0, -10.0], // deep square leg
    [46.0, 28.0], // deep cover
    [-46.0, 42.0], // long-on
  ],
  defensive: [
    [48.0, -12.0], // deep point
    [52.0, 18.0], // deep extra cover
    [32.0, 52.0], // long-off
    [-32.0, 52.0], // long-on
    [-54.0, 18.0], // deep mid-wicket
    [-48.0, -18.0], // deep square
    [-26.0, -48.0], // fine leg
    [28.0, -44.0], // third man
    [22.0, 16.0], // saving single cover
  ],
  death: [
    [34.0, 54.0], // long-off
    [-34.0, 54.0], // long-on
    [56.0, 14.0], // deep cover
    [-56.0, 14.0], // cow corner
    [-50.0, -14.0], // deep square
    [-28.0, -46.0], // fine leg
    [30.0, -46.0], // third man
    [16.0, 18.0], // short cover
    [-16.0, 18.0], // short mid-wicket
  ],
};

export function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class MatchSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private maxAnisotropy: number;
  private audio: StadiumAudioEngine;
  private callbacks: MatchSceneCallbacks;

  private lighting: LightingWeatherRig;
  private stadiumAssembly: StadiumAssembly;
  private crowd: CrowdSystem;
  private ballSystem: BallAndTrailSystem;
  private shadowTexture: THREE.CanvasTexture;

  private striker: PlayerRig;
  private nonStriker: PlayerRig;
  private bowler: PlayerRig;
  private keeper: PlayerRig;
  private fielders: PlayerRig[] = [];

  private fireworkMesh: THREE.InstancedMesh;
  private fireworks: FireworkParticle[] = [];

  private currentStadiumId: StadiumId;
  private quality: GraphicsQuality;
  private cameraMode: CameraAngle = 'auto';
  private activeCameraAngle: Exclude<CameraAngle, 'auto'> = 'broadcast';
  private preMatchTour = true;
  private paused = false;

  private currentEvent: BallEvent | null = null;
  private isReplay = false;
  private stage: DeliveryStage = 'idle';
  private stageTimer = 0;
  private hitstopTimer = 0;
  private cameraShake = 0;
  private impactPlayed = false;
  private bounceSoundPlayed = false;
  private boardSoundPlayed = false;
  private stumpSoundPlayed = false;
  private footstepTimer = 0;

  private frameId = 0;
  private disposed = false;
  private lastTs = 0;
  private elapsedTime = 0;
  private smoothLookAt = new THREE.Vector3(0, 1.35, -7.5);
  private resizeObserver: ResizeObserver;
  private matchState: MatchState;

  constructor(
    container: HTMLElement,
    initialState: MatchState,
    quality: GraphicsQuality,
    audio: StadiumAudioEngine,
    callbacks: MatchSceneCallbacks
  ) {
    this.container = container;
    this.matchState = initialState;
    this.currentStadiumId = initialState.config.stadiumId;
    this.quality = quality;
    this.audio = audio;
    this.callbacks = callbacks;

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && quality !== 'LOW';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.maxAnisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.applyQualityRendererSettings(quality);

    const rect = container.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(200, rect.height || window.innerHeight);
    this.renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Handle context loss safely
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onWebGLContextError?.('WebGL context paused — restoring…');
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.callbacks.onWebGLContextError?.('');
    });

    this.scene = new THREE.Scene();

    // Studio PBR reflection map (zero 404, keeps metallic helmets/glasses/stump grilles crisp)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    if ('environmentIntensity' in this.scene) {
      (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.48;
    }
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.25, 620);
    this.camera.position.set(0, 12.5, 38);

    this.shadowTexture = createContactShadowTexture();

    // Build initial world
    this.lighting = createLightingAndWeather(this.isSoftwareGl);
    this.scene.add(this.lighting.group);

    const stadiumSpec = getStadiumById(this.currentStadiumId);
    const homeTeam = getTeamById(initialState.config.homeTeamId);
    const awayTeam = getTeamById(initialState.config.awayTeamId);

    this.stadiumAssembly = createStadium3D(stadiumSpec, homeTeam, this.maxAnisotropy);
    this.scene.add(this.stadiumAssembly.group);

    this.crowd = createCrowd3D(
      stadiumSpec,
      homeTeam,
      awayTeam,
      initialState.crowd.occupancy,
      quality
    );
    this.scene.add(this.crowd.group);

    this.ballSystem = createBallAndTrail();
    this.scene.add(this.ballSystem.group);

    // Build 13 visible 3D players (2 batters, 1 bowler, 1 wicketkeeper, 9 fielders)
    this.striker = createPlayer3D('batter', this.shadowTexture, true, true, true);
    this.nonStriker = createPlayer3D('non-striker', this.shadowTexture, true, true, true);
    this.bowler = createPlayer3D('bowler', this.shadowTexture, false, false, false);
    this.keeper = createPlayer3D('keeper', this.shadowTexture, true, true, false);
    this.scene.add(this.striker.root, this.nonStriker.root, this.bowler.root, this.keeper.root);

    for (let i = 0; i < 9; i++) {
      const f = createPlayer3D('fielder', this.shadowTexture, false, false, false);
      this.fielders.push(f);
      this.scene.add(f.root);
    }

    // Fireworks celebration particle pool (zero-GC InstancedMesh)
    const fwGeo = new THREE.SphereGeometry(0.28, 6, 5);
    const fwMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    this.fireworkMesh = new THREE.InstancedMesh(fwGeo, fwMat, 180);
    this.fireworkMesh.count = 0;
    this.fireworkMesh.frustumCulled = false;
    this.scene.add(this.fireworkMesh);

    this.syncWithMatchState(initialState);
    this.applyEnvironment(initialState.config.timeOfDay, initialState.config.weather);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTs = performance.now();
    this.startLoop();
  }

  private applyQualityRendererSettings(quality: GraphicsQuality): void {
    this.quality = quality;
    const dpr = this.isSoftwareGl
      ? 1
      : quality === 'HIGH'
        ? Math.min(window.devicePixelRatio, 2)
        : quality === 'MEDIUM'
          ? Math.min(window.devicePixelRatio, 1.35)
          : 0.85;
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && quality !== 'LOW';
  }

  public setQuality(quality: GraphicsQuality): void {
    this.applyQualityRendererSettings(quality);
    this.crowd.setQuality(quality);
    this.handleResize();
  }

  public setPreMatchTour(enabled: boolean): void {
    this.preMatchTour = enabled;
    if (!enabled) {
      this.activeCameraAngle = this.cameraMode === 'auto' ? 'broadcast' : this.cameraMode;
      this.callbacks.onActiveCameraChange?.(this.activeCameraAngle);
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public setCameraMode(mode: CameraAngle): void {
    this.cameraMode = mode;
    if (mode !== 'auto') {
      this.activeCameraAngle = mode;
      this.callbacks.onActiveCameraChange?.(mode);
    }
  }

  public applyEnvironment(timeOfDay: TimeOfDay, weather: WeatherCondition): void {
    const res = this.lighting.applyEnvironment(timeOfDay, weather, this.scene);
    this.stadiumAssembly.setNightLights(res.floodlightStrength);
    this.stadiumAssembly.outfieldMat.roughness = res.wetRoughness;
    this.stadiumAssembly.setRainCovers(res.showRainCovers);
    this.audio.setWeather(weather);
  }

  public rebuildStadiumIfNeeded(state: MatchState): void {
    if (state.config.stadiumId === this.currentStadiumId) return;
    this.currentStadiumId = state.config.stadiumId;

    this.scene.remove(this.stadiumAssembly.group);
    this.stadiumAssembly.dispose();
    this.scene.remove(this.crowd.group);
    this.crowd.dispose();

    const spec = getStadiumById(this.currentStadiumId);
    const home = getTeamById(state.config.homeTeamId);
    const away = getTeamById(state.config.awayTeamId);

    this.stadiumAssembly = createStadium3D(spec, home, this.maxAnisotropy);
    this.scene.add(this.stadiumAssembly.group);

    this.crowd = createCrowd3D(spec, home, away, state.crowd.occupancy, this.quality);
    this.scene.add(this.crowd.group);

    this.applyEnvironment(state.config.timeOfDay, state.config.weather);
    this.syncWithMatchState(state);
  }

  public syncWithMatchState(state: MatchState): void {
    this.matchState = state;
    this.rebuildStadiumIfNeeded(state);

    const inn = getActiveInnings(state);
    const batTeam = getTeamById(inn.battingTeamId);
    const bowlTeam = getTeamById(inn.bowlingTeamId);
    const fmt = FORMAT_META[state.config.format];
    const isWhites = !fmt.isWhiteBall;

    this.ballSystem.setWhiteBall(fmt.isWhiteBall);
    this.crowd.setOccupancy(state.crowd.occupancy);
    this.crowd.setTeams(batTeam, bowlTeam);
    this.audio.setCrowdIntensity(state.crowd.intensity);

    const strikerProf = getPlayerById(inn.battingTeamId, inn.strikerId);
    const nonStrikerProf = getPlayerById(inn.battingTeamId, inn.nonStrikerId);
    const bowlerProf = getPlayerById(inn.bowlingTeamId, inn.currentBowlerId);
    const keeperProf = bowlTeam.players.find((pl) => pl.isKeeper) ?? bowlTeam.players[0];

    this.striker.updateAppearance(strikerProf, batTeam, isWhites);
    this.nonStriker.updateAppearance(nonStrikerProf, batTeam, isWhites);
    this.bowler.updateAppearance(bowlerProf, bowlTeam, isWhites);
    this.keeper.updateAppearance(keeperProf, bowlTeam, isWhites);

    const activeFielders = bowlTeam.players.filter(
      (pl) => pl.id !== bowlerProf.id && pl.id !== keeperProf.id
    );
    const coords = FIELD_FORMATIONS[state.tactics.fieldPreset];
    const R = getStadiumById(state.config.stadiumId).boundaryRadius;
    const scaleR = R / 68;

    this.fielders.forEach((f, idx) => {
      const prof = activeFielders[idx] ?? bowlTeam.players[idx % bowlTeam.players.length];
      f.updateAppearance(prof, bowlTeam, isWhites);
      const [fx, fz] = coords[idx % coords.length];
      const clampedX = fx * Math.min(1.06, scaleR);
      const clampedZ = fz * Math.min(1.06, scaleR);
      f.homePos.set(clampedX, 0, clampedZ);
      f.root.position.copy(f.homePos);
      f.root.lookAt(0, 0, -9);
    });

    this.resetPositions();

    const sCard = inn.battingCard[inn.strikerId];
    const bCard = inn.bowlingCard[inn.currentBowlerId];
    this.stadiumAssembly.updateScoreboards({
      teamCode: batTeam.shortName,
      runs: inn.runs,
      wickets: inn.wickets,
      overs: formatOvers(inn.ballsBowled),
      target: state.target,
      strikerText: `${strikerProf.shortName}* ${sCard?.runs ?? 0} (${sCard?.balls ?? 0})`,
      bowlerText: `${bowlerProf.shortName} ${bCard?.wickets ?? 0}-${bCard?.runs ?? 0}`,
      accentColor: '#e2a83b',
    });
  }

  private resetPositions(): void {
    this.stadiumAssembly.strikerWicket.reset();
    this.stadiumAssembly.bowlerWicket.reset();

    const sSign = this.striker.isLeftHanded ? -1 : 1;
    this.striker.root.position.set(sSign * 0.45, 0, -8.85);
    this.striker.root.rotation.set(0, 0, 0);

    this.nonStriker.root.position.set(-1.35, 0, 8.9);
    this.nonStriker.root.rotation.set(0, Math.PI, 0);

    this.bowler.root.position.set(0.65, 0, 17.5);
    this.bowler.root.rotation.set(0, Math.PI, 0);

    this.keeper.root.position.set(0, 0, -14.2);
    this.keeper.root.rotation.set(0, 0, 0);

    this.fielders.forEach((f) => {
      f.root.position.copy(f.homePos);
      f.root.lookAt(0, 0, -9);
    });

    this.ballSystem.reset();
    this.ballSystem.setBallPosition(0.65, 1.35, 17.5);
  }

  public triggerBall(event: BallEvent, isReplay = false): void {
    this.preMatchTour = false;
    this.currentEvent = event;
    this.isReplay = isReplay;
    this.stage = 'runup';
    this.stageTimer = 0;
    this.impactPlayed = false;
    this.bounceSoundPlayed = false;
    this.boardSoundPlayed = false;
    this.stumpSoundPlayed = false;
    this.footstepTimer = 0;
    this.resetPositions();
    if (!isReplay && (event.clutchTriggered || event.milestone === 'last-over')) {
      this.audio.playHeartbeat();
    }

    if (isReplay) {
      this.ballSystem.showReplayArc(
        event.ballTrajectory,
        event.wicketStatus ? '#ef4444' : event.runs === 6 ? '#f59e0b' : '#38bdf8'
      );
      this.activeCameraAngle = event.wicketStatus ? 'wicket' : event.runs >= 4 ? 'boundary' : 'bowler';
      this.callbacks.onActiveCameraChange?.(this.activeCameraAngle);
    } else if (this.cameraMode === 'auto') {
      this.activeCameraAngle = 'broadcast';
      this.callbacks.onActiveCameraChange?.('broadcast');
    }

    const bounceColor = event.wicketStatus
      ? '#ef4444'
      : event.runs >= 4
        ? '#f59e0b'
        : event.runs === 0
          ? '#94a3b8'
          : '#38bdf8';
    this.ballSystem.showBounceMarker(event.ballTrajectory.bounce.x, event.ballTrajectory.bounce.z, bounceColor);
  }

  public spawnFireworks(count = 60): void {
    const palette = ['#f59e0b', '#38bdf8', '#f43f5e', '#4ade80', '#ffffff'];
    const R = getStadiumById(this.currentStadiumId).boundaryRadius;
    const centerAngle = Math.random() * Math.PI * 2;
    const cx = Math.sin(centerAngle) * (R * 0.7);
    const cz = Math.cos(centerAngle) * (R * 0.7);
    const cy = 28 + Math.random() * 14;

    for (let i = 0; i < count && this.fireworks.length < 180; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const speed = 10 + Math.random() * 18;
      this.fireworks.push({
        pos: new THREE.Vector3(cx, cy, cz),
        vel: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed + 4,
          Math.sin(phi) * Math.sin(theta) * speed
        ),
        life: 0,
        maxLife: 1.3 + Math.random() * 0.9,
        color: new THREE.Color(palette[i % palette.length]),
      });
    }
  }

  private updateFireworks(dt: number): void {
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const p = this.fireworks[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.fireworks.splice(i, 1);
        continue;
      }
      p.vel.y -= 12 * dt;
      p.pos.addScaledVector(p.vel, dt);
    }

    this.fireworkMesh.count = this.fireworks.length;
    for (let i = 0; i < this.fireworks.length; i++) {
      const p = this.fireworks[i];
      const fade = 1 - p.life / p.maxLife;
      _dummy.position.copy(p.pos);
      _dummy.scale.setScalar(fade * 1.4);
      _dummy.updateMatrix();
      this.fireworkMesh.setMatrixAt(i, _dummy.matrix);
      this.fireworkMesh.setColorAt(i, p.color);
    }
    this.fireworkMesh.instanceMatrix.needsUpdate = true;
    if (this.fireworkMesh.instanceColor) this.fireworkMesh.instanceColor.needsUpdate = true;
  }

  private updateDeliveryChoreography(dt: number): void {
    const ev = this.currentEvent;
    if (!ev || this.stage === 'idle') {
      // Lively idle stadium atmosphere
      this.striker.setPose('bat-stance', this.elapsedTime, { dt });
      this.nonStriker.setPose('bat-stance', this.elapsedTime + 1.2, { dt });
      this.keeper.setPose('keeper-crouch', this.elapsedTime, { dt });
      this.bowler.setPose('idle', this.elapsedTime, { dt });
      this.fielders.forEach((f, i) => f.setPose('field-ready', this.elapsedTime + i * 0.4, { dt }));
      return;
    }

    const simDt = this.isReplay ? dt * 0.52 : dt;
    this.stageTimer += simDt;
    const traj = ev.ballTrajectory;
    const bowlerProf = getPlayerById(ev.bowlingTeamId, ev.bowlerId);

    if (this.stage === 'runup') {
      const dur = bowlerProf.isPace ? 0.72 : 0.48;
      const t = Math.min(1, this.stageTimer / dur);
      const startZ = bowlerProf.isPace ? 19.5 : 14.2;
      const z = THREE.MathUtils.lerp(startZ, traj.release.z, t);
      this.bowler.root.position.set(traj.release.x, 0, z);
      this.bowler.setPose('bowl-runup', this.stageTimer, { dt: simDt });
      this.footstepTimer += simDt;
      if (this.footstepTimer > (bowlerProf.isPace ? 0.19 : 0.24)) {
        this.footstepTimer = 0;
        this.audio.playFootstep();
      }
      this.ballSystem.setBallPosition(traj.release.x, 1.35, z);
      this.striker.setPose(t < 0.5 ? 'take-guard' : 'bat-stance', this.elapsedTime, { dt });
      this.keeper.setPose('keeper-crouch', this.elapsedTime, { dt });
      this.nonStriker.setPose('bat-stance', this.elapsedTime, { dt });

      if (t >= 1) {
        this.stage = 'delivery';
        this.stageTimer = 0;
      }
    } else if (this.stage === 'delivery') {
      const dur = bowlerProf.isPace ? 0.46 : 0.64;
      const t = Math.min(1, this.stageTimer / dur);
      this.bowler.setPose('bowl-release', Math.min(1, t * 1.4), {
        bowlingStyle: bowlerProf.bowlingStyle,
        dt: simDt,
      });

      // Parametric ball physics: gravity, Magnus air swing, pitch bounce & spin/seam deviation
      const sample = sampleDeliveryPhysics(traj, t, 0.62);
      this.ballSystem.setBallPosition(sample.x, sample.y, sample.z);
      this.ballSystem.recordTrailPoint(sample.x, sample.y, sample.z);
      if (sample.bouncedNow && !this.bounceSoundPlayed) {
        this.bounceSoundPlayed = true;
        this.audio.playPitchBounce();
      }

      if (t > 0.65) {
        this.striker.setPose('bat-shot', (t - 0.65) / 0.35, { shotType: ev.shotType, dt: simDt });
      } else {
        this.striker.setPose('bat-stance', this.elapsedTime, { dt });
      }
      this.keeper.setPose('keeper-crouch', this.elapsedTime, { dt });

      if (t >= 1) {
        if (!this.impactPlayed) {
          this.impactPlayed = true;
          if (ev.wicketStatus && (ev.dismissalType === 'bowled' || ev.dismissalType === 'stumped')) {
            this.audio.playStumpRattle();
            this.hitstopTimer = 0.06;
            this.cameraShake = 0.65;
          } else {
            const pwr = ev.runs === 6 ? 1.0 : ev.runs === 4 ? 0.8 : ev.runs === 0 ? 0.3 : 0.55;
            const cue = ev.soundCue ?? (ev.shotType === 'leave' ? 'leave' : 'sweet');
            this.audio.playSoundCue(cue, pwr);
            if (ev.runs === 6) {
              this.hitstopTimer = 0.05;
              this.cameraShake = 0.55;
            }
          }
          if (this.cameraMode === 'auto' && !this.isReplay) {
            const nextCam = getRecommendedCamera(ev, this.cameraMode);
            if (nextCam !== this.activeCameraAngle) {
              this.activeCameraAngle = nextCam;
              this.callbacks.onActiveCameraChange?.(nextCam);
            }
          }
        }
        this.stage = 'flight';
        this.stageTimer = 0;
      }
    } else if (this.stage === 'flight') {
      const dur = ev.runs === 6 ? 1.45 : ev.runs === 4 ? 1.25 : ev.wicketStatus ? 1.15 : 1.05;
      const t = Math.min(1, this.stageTimer / dur);

      this.striker.setPose('bat-shot', 0.85, { shotType: ev.shotType, dt: simDt });

      // Shatter stumps on bowled/stumped/run-out
      if (ev.wicketStatus && (ev.dismissalType === 'bowled' || ev.dismissalType === 'stumped')) {
        this.stadiumAssembly.strikerWicket.shatter(Math.min(1, t * 1.4));
      }

      // Parametric post-contact flight with drag easing, aerial hop decay, and turf friction
      const pos = samplePostContactPhysics(traj, t, 0.72);
      this.ballSystem.setBallPosition(pos.x, pos.y, pos.z);
      this.ballSystem.recordTrailPoint(pos.x, pos.y, pos.z);

      // Animate nearest fielder chasing/diving
      if (traj.fielderTarget) {
        let bestIdx = 0;
        let bestD = Infinity;
        this.fielders.forEach((f, idx) => {
          const d = Math.hypot(f.homePos.x - traj.fielderTarget!.x, f.homePos.z - traj.fielderTarget!.z);
          if (d < bestD) {
            bestD = d;
            bestIdx = idx;
          }
        });
        const chaser = this.fielders[bestIdx];
        chaser.root.position.lerpVectors(
          chaser.homePos,
          _v1.set(traj.fielderTarget.x, 0, traj.fielderTarget.z),
          Math.min(1, t * 1.15)
        );
        chaser.root.lookAt(traj.fielderTarget.x, 0, traj.fielderTarget.z);
        if (t > 0.72 && ev.fieldingOutcome === 'diving-catch') {
          chaser.setPose('field-dive', t, { dt: simDt });
        } else if (t > 0.8 && traj.throwToStumps) {
          chaser.setPose('field-throw', (t - 0.8) / 0.2, { dt: simDt });
          if (ev.dismissalType === 'run-out' && !this.stumpSoundPlayed) {
            this.stumpSoundPlayed = true;
            this.audio.playStumpRattle();
            this.stadiumAssembly.strikerWicket.shatter(0.8);
          }
        } else {
          chaser.setPose('run', this.stageTimer, { dt: simDt });
        }
      }

      // Batters running between wickets when runs scored (1,2,3)
      if (ev.runs >= 1 && ev.runs <= 3 && !ev.wicketStatus) {
        const runProg = Math.sin(t * Math.PI * 0.95);
        this.striker.root.position.z = THREE.MathUtils.lerp(-8.85, 8.2, runProg);
        this.nonStriker.root.position.z = THREE.MathUtils.lerp(8.9, -8.2, runProg);
        this.striker.setPose('run', this.stageTimer, { dt: simDt });
        this.nonStriker.setPose('run', this.stageTimer + 0.5, { dt: simDt });
      }

      if (ev.runs === 4 && t > 0.92 && !this.boardSoundPlayed) {
        this.boardSoundPlayed = true;
        this.audio.playBoundaryBoard();
      }

      if (t >= 1) {
        this.stage = 'celebrate';
        this.stageTimer = 0;
        this.crowd.setReaction(ev.crowdReaction);
        this.audio.playCrowdReaction(ev.crowdReaction);

        if (
          (ev.runs === 6 || ev.milestone === 'match-won' || ev.milestone === 'century') &&
          (this.matchState.config.format === 'T20' || this.matchState.config.format === 'WORLD_CUP')
        ) {
          this.spawnFireworks(ev.milestone === 'match-won' ? 95 : 42);
        }
      }
    } else if (this.stage === 'celebrate') {
      const dur =
        ev.milestone === 'century' || ev.milestone === 'match-won'
          ? 2.2
          : ev.wicketStatus || ev.runs >= 4
            ? 1.45
            : 0.75;
      if (ev.milestone === 'century' || ev.milestone === 'double-century') {
        this.striker.setPose('celebrate-century', this.elapsedTime, { dt });
      } else if (ev.wicketStatus) {
        this.bowler.setPose('celebrate-wicket', this.elapsedTime, { dt });
        this.fielders.forEach((f, i) => f.setPose('celebrate-wicket', this.elapsedTime + i * 0.2, { dt }));
      }

      if (this.stageTimer >= dur) {
        this.stage = 'idle';
        const completed = ev;
        const wasReplay = this.isReplay;
        this.isReplay = false;
        this.callbacks.onDeliveryComplete?.(completed, wasReplay);
      }
    }
  }

  private updateCamera(dt: number): void {
    const R = getStadiumById(this.currentStadiumId).boundaryRadius;
    const target = this.preMatchTour
      ? getPreMatchTourTarget(this.elapsedTime, R)
      : getCameraTargetForAngle(
          this.activeCameraAngle,
          this.elapsedTime,
          R,
          this.ballSystem.ballMesh.position,
          this.stage === 'flight' || this.stage === 'delivery'
        );

    const lambda = this.preMatchTour ? 2.5 : 4.2;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, target.pos.x, lambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, target.pos.y, lambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, target.pos.z, lambda, dt);

    this.smoothLookAt.x = THREE.MathUtils.damp(this.smoothLookAt.x, target.look.x, lambda + 1, dt);
    this.smoothLookAt.y = THREE.MathUtils.damp(this.smoothLookAt.y, target.look.y, lambda + 1, dt);
    this.smoothLookAt.z = THREE.MathUtils.damp(this.smoothLookAt.z, target.look.z, lambda + 1, dt);

    // Trauma-squared impact camera shake on sixes/bowled wickets
    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 2.4);
      const mag = this.cameraShake * this.cameraShake * 0.48;
      _v2.set(
        this.smoothLookAt.x + (Math.random() - 0.5) * mag,
        this.smoothLookAt.y + (Math.random() - 0.5) * mag,
        this.smoothLookAt.z
      );
      this.camera.lookAt(_v2);
    } else {
      this.camera.lookAt(this.smoothLookAt);
    }

    if (Math.abs(this.camera.fov - target.fov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, target.fov, 3.8, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private handleResize(): void {
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(320, rect.width || window.innerWidth);
    const h = Math.max(200, rect.height || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTs) / 1000;
      this.lastTs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));

      if (!this.paused) {
        this.elapsedTime += dt;
        if (this.hitstopTimer > 0) {
          this.hitstopTimer -= dt;
        } else {
          this.updateDeliveryChoreography(dt);
        }
        this.crowd.update(this.elapsedTime, dt);
        this.lighting.update(dt);
        this.updateFireworks(dt);
      }
      this.updateCamera(dt);

      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    this.frameId = requestAnimationFrame(tick);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    this.lighting.dispose();
    this.stadiumAssembly.dispose();
    this.crowd.dispose();
    this.ballSystem.dispose();
    this.shadowTexture.dispose();
    this.fireworkMesh.geometry.dispose();
    (this.fireworkMesh.material as THREE.Material).dispose();
    this.renderer.dispose();
  }
}
