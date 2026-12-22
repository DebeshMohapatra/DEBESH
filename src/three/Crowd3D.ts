import * as THREE from 'three';
import { CrowdReaction, GraphicsQuality, StadiumSpec, TeamData } from '../game/types';

export interface CrowdSystem {
  group: THREE.Group;
  setReaction: (reaction: CrowdReaction) => void;
  setOccupancy: (occupancy: number) => void;
  setQuality: (quality: GraphicsQuality) => void;
  setTeams: (home: TeamData, away: TeamData) => void;
  update: (time: number, dt: number) => void;
  dispose: () => void;
}

interface SeatData {
  x: number;
  y: number;
  z: number;
  angle: number;
  scale: number;
  phase: number;
  tier: number;
  isHome: boolean;
  isNeutral: boolean;
}

const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

export function createCrowd3D(
  stadium: StadiumSpec,
  home: TeamData,
  away: TeamData,
  initialOccupancy: number,
  initialQuality: GraphicsQuality
): CrowdSystem {
  const group = new THREE.Group();
  const maxSeats = 3200;
  const maxFlags = 96;

  // Spectator composite silhouette (compact stadium proportions nestled onto tiered risers)
  const spectatorGeo = new THREE.CapsuleGeometry(0.24, 0.52, 3, 5);
  const spectatorMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.9,
    metalness: 0.0,
  });
  const mesh = new THREE.InstancedMesh(spectatorGeo, spectatorMat, maxSeats);
  mesh.frustumCulled = false;

  // Fluttering team/national flags
  const flagGeo = new THREE.PlaneGeometry(1.45, 0.92, 2, 1);
  const flagMat = new THREE.MeshStandardMaterial({
    color: '#d8dee9',
    side: THREE.DoubleSide,
    roughness: 0.78,
  });
  const flagsMesh = new THREE.InstancedMesh(flagGeo, flagMat, maxFlags);
  flagsMesh.frustumCulled = false;

  const seats: SeatData[] = [];
  const flagIndices: number[] = [];

  const innerR = stadium.boundaryRadius + 8.0;
  const rowsPerTier = stadium.tiers === 3 ? 6 : 7;
  const totalRows = stadium.tiers * rowsPerTier;

  for (let i = 0; i < maxSeats; i++) {
    const tier = Math.floor((i / maxSeats) * stadium.tiers);
    const rowInTier = Math.floor(Math.random() * rowsPerTier);
    const rowGlobal = tier * rowsPerTier + rowInTier;
    const angle = (i * 2.399963) % (Math.PI * 2); // golden angle distribution for natural fill
    const r = innerR + tier * 5.2 + rowInTier * 1.18;
    const y = 2.0 + tier * 6.8 + rowInTier * 0.85;
    const isHome = Math.cos(angle) > -0.22;
    const isNeutral = Math.random() < 0.28;

    seats.push({
      x: Math.sin(angle) * r,
      y,
      z: Math.cos(angle) * r,
      angle,
      scale: 0.8 + Math.random() * 0.24,
      phase: Math.random() * Math.PI * 2,
      tier: Math.min(2, rowGlobal % 3),
      isHome,
      isNeutral,
    });

    if (flagIndices.length < maxFlags && i % 39 === 0) {
      flagIndices.push(i);
    }
  }

  let currentHome = home;
  let currentAway = away;
  let occupancy = initialOccupancy;
  let quality: GraphicsQuality = initialQuality;
  let reaction: CrowdReaction = 'murmur';
  let reactionTimer = 0;

  const applyColors = () => {
    const cHome = new THREE.Color(currentHome.primaryColor).multiplyScalar(0.86);
    const cAway = new THREE.Color(currentAway.primaryColor).multiplyScalar(0.8);
    const cAccent = new THREE.Color(currentHome.secondaryColor).multiplyScalar(0.82);
    const cNeutral = new THREE.Color('#8c9bb0');

    for (let i = 0; i < maxSeats; i++) {
      const s = seats[i];
      if (s.isNeutral) _color.copy(cNeutral).offsetHSL(0, 0, (s.phase - 3) * 0.05);
      else if (s.isHome) {
        _color.copy(i % 7 === 0 ? cAccent : cHome);
      } else {
        _color.copy(cAway);
      }
      mesh.setColorAt(i, _color);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    flagIndices.forEach((seatIdx, fi) => {
      const s = seats[seatIdx];
      const palette = s.isHome ? currentHome.flagColors : currentAway.flagColors;
      _color.set(palette[fi % palette.length]);
      flagsMesh.setColorAt(fi, _color);
    });
    if (flagsMesh.instanceColor) flagsMesh.instanceColor.needsUpdate = true;
  };

  const getVisibleCount = () => {
    const qFactor = quality === 'HIGH' ? 1.0 : quality === 'MEDIUM' ? 0.65 : 0.35;
    return Math.max(240, Math.min(maxSeats, Math.round(maxSeats * occupancy * qFactor)));
  };

  const updateMatrices = (time: number) => {
    const visibleCount = getVisibleCount();
    mesh.count = visibleCount;
    const isWild =
      reaction === 'roar-six' ||
      reaction === 'wicket-eruption' ||
      reaction === 'victory' ||
      reaction === 'ovation';
    const isCheer = reaction === 'cheer-four' || reaction === 'clap';
    const isWave = reaction === 'wave';

    for (let i = 0; i < visibleCount; i++) {
      const s = seats[i];
      let hop = Math.sin(time * 2.2 + s.phase) * 0.06;
      if (isWild) {
        hop = Math.abs(Math.sin(time * 7.5 + s.phase)) * 0.62;
      } else if (isCheer) {
        hop = Math.abs(Math.sin(time * 5.2 + s.phase)) * 0.34;
      } else if (isWave) {
        const wave = Math.sin(s.angle * 2 - time * 3.4);
        hop = wave > 0.3 ? (wave - 0.3) * 0.95 : 0;
      } else if (reaction === 'groan') {
        hop = -0.14;
      }
      _dummy.position.set(s.x, s.y + hop, s.z);
      _dummy.rotation.set(0, s.angle + Math.PI, isWild ? Math.sin(time * 8 + s.phase) * 0.14 : 0);
      _dummy.scale.set(s.scale, s.scale * (isWild ? 1.08 : 1.0), s.scale);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;

    const flagVis = Math.min(flagIndices.length, Math.max(12, Math.round(flagIndices.length * occupancy)));
    flagsMesh.count = flagVis;
    for (let fi = 0; fi < flagVis; fi++) {
      const s = seats[flagIndices[fi]];
      if (!s) continue;
      const waveAmp = isWild ? 0.55 : 0.24;
      _dummy.position.set(s.x, s.y + 1.55 + (isWild ? 0.45 : 0), s.z);
      _dummy.rotation.set(
        Math.sin(time * 5.5 + s.phase) * waveAmp,
        s.angle + Math.PI + Math.cos(time * 3.2 + fi) * 0.35,
        Math.sin(time * 4.2 + s.phase) * waveAmp * 0.6
      );
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      flagsMesh.setMatrixAt(fi, _dummy.matrix);
    }
    flagsMesh.instanceMatrix.needsUpdate = true;
  };

  applyColors();
  updateMatrices(0);

  group.add(mesh);
  group.add(flagsMesh);

  return {
    group,
    setReaction(r) {
      reaction = r;
      reactionTimer =
        r === 'victory' ? 12 : r === 'roar-six' || r === 'wicket-eruption' || r === 'ovation' ? 4.2 : 2.6;
    },
    setOccupancy(occ) {
      occupancy = Math.max(0.18, Math.min(1, occ));
    },
    setQuality(q) {
      quality = q;
    },
    setTeams(h, a) {
      currentHome = h;
      currentAway = a;
      applyColors();
    },
    update(time, dt) {
      if (reactionTimer > 0 && reaction !== 'victory') {
        reactionTimer -= dt;
        if (reactionTimer <= 0) {
          reaction = 'murmur';
        }
      }
      updateMatrices(time);
    },
    dispose() {
      spectatorGeo.dispose();
      spectatorMat.dispose();
      flagGeo.dispose();
      flagMat.dispose();
    },
  };
}
