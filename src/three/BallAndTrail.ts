import * as THREE from 'three';
import { BallTrajectory } from '../game/types';

export interface BallAndTrailSystem {
  group: THREE.Group;
  ballMesh: THREE.Mesh;
  bounceRing: THREE.Mesh;
  setWhiteBall: (isWhite: boolean) => void;
  reset: () => void;
  setBallPosition: (x: number, y: number, z: number) => void;
  recordTrailPoint: (x: number, y: number, z: number) => void;
  showReplayArc: (traj: BallTrajectory, colorHex?: string) => void;
  showBounceMarker: (x: number, z: number, colorHex: string) => void;
  dispose: () => void;
}

const MAX_TRAIL_POINTS = 64;

export function createBallAndTrail(): BallAndTrailSystem {
  const group = new THREE.Group();

  const ballGeo = new THREE.SphereGeometry(0.115, 14, 12); // slightly broadcast-oversized for readability
  const ballMat = new THREE.MeshPhysicalMaterial({
    color: '#f8fafc',
    roughness: 0.25,
    metalness: 0.05,
    clearcoat: 0.65,
  });
  const ballMesh = new THREE.Mesh(ballGeo, ballMat);
  ballMesh.castShadow = true;
  ballMesh.position.set(0, 1.2, 10);
  group.add(ballMesh);

  // Seam ring detail
  const seamGeo = new THREE.TorusGeometry(0.117, 0.012, 6, 18);
  const seamMat = new THREE.MeshBasicMaterial({ color: '#c81e1e' });
  const seam = new THREE.Mesh(seamGeo, seamMat);
  ballMesh.add(seam);

  // Hawk-Eye dynamic trail ribbon
  const trailPositions = new Float32Array(MAX_TRAIL_POINTS * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setDrawRange(0, 0);
  const trailMat = new THREE.LineBasicMaterial({
    color: '#f59e0b',
    transparent: true,
    opacity: 0.88,
  });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  group.add(trailLine);

  // Replay projected arc tube
  let arcMesh: THREE.Mesh | null = null;

  // Pitch bounce target ring
  const ringGeo = new THREE.RingGeometry(0.24, 0.38, 24);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  const bounceRing = new THREE.Mesh(ringGeo, ringMat);
  bounceRing.rotation.x = -Math.PI / 2;
  bounceRing.position.y = 0.04;
  bounceRing.visible = false;
  group.add(bounceRing);

  let trailCount = 0;

  return {
    group,
    ballMesh,
    bounceRing,
    setWhiteBall(isWhite) {
      ballMat.color.set(isWhite ? '#f8fafc' : '#9f1d24');
      seamMat.color.set(isWhite ? '#1e293b' : '#f8fafc');
    },
    reset() {
      trailCount = 0;
      trailGeo.setDrawRange(0, 0);
      bounceRing.visible = false;
      if (arcMesh) {
        group.remove(arcMesh);
        arcMesh.geometry.dispose();
        (arcMesh.material as THREE.Material).dispose();
        arcMesh = null;
      }
    },
    setBallPosition(x, y, z) {
      ballMesh.position.set(x, y, z);
      ballMesh.rotation.x += 0.35;
      ballMesh.rotation.y += 0.12;
    },
    recordTrailPoint(x, y, z) {
      if (trailCount < MAX_TRAIL_POINTS) {
        const i3 = trailCount * 3;
        trailPositions[i3] = x;
        trailPositions[i3 + 1] = y;
        trailPositions[i3 + 2] = z;
        trailCount += 1;
      } else {
        trailPositions.copyWithin(0, 3);
        const i3 = (MAX_TRAIL_POINTS - 1) * 3;
        trailPositions[i3] = x;
        trailPositions[i3 + 1] = y;
        trailPositions[i3 + 2] = z;
      }
      trailGeo.attributes.position.needsUpdate = true;
      trailGeo.setDrawRange(0, trailCount);
    },
    showReplayArc(traj, colorHex = '#f59e0b') {
      if (arcMesh) {
        group.remove(arcMesh);
        arcMesh.geometry.dispose();
        (arcMesh.material as THREE.Material).dispose();
      }
      const pts = [
        new THREE.Vector3(traj.release.x, traj.release.y, traj.release.z),
        new THREE.Vector3(traj.bounce.x, traj.bounce.y, traj.bounce.z),
        new THREE.Vector3(traj.contact.x, traj.contact.y, traj.contact.z),
        new THREE.Vector3(traj.apex.x, traj.apex.y, traj.apex.z),
        new THREE.Vector3(traj.landing.x, traj.landing.y, traj.landing.z),
      ];
      if (!traj.clearedBoundary) {
        pts.push(new THREE.Vector3(traj.final.x, Math.max(0.08, traj.final.y), traj.final.z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 48, 0.085, 6, false);
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.78,
      });
      arcMesh = new THREE.Mesh(geo, mat);
      group.add(arcMesh);
    },
    showBounceMarker(x, z, colorHex) {
      bounceRing.position.set(x, 0.045, z);
      ringMat.color.set(colorHex);
      bounceRing.visible = true;
    },
    dispose() {
      ballGeo.dispose();
      ballMat.dispose();
      seamGeo.dispose();
      seamMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      if (arcMesh) {
        arcMesh.geometry.dispose();
        (arcMesh.material as THREE.Material).dispose();
      }
    },
  };
}
