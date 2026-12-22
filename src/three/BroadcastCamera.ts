import * as THREE from 'three';
import { CameraAngle } from '../game/types';

export interface CameraPresetTarget {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
}

const _pos = new THREE.Vector3();
const _look = new THREE.Vector3();

export function getCameraTargetForAngle(
  angle: Exclude<CameraAngle, 'auto'>,
  time: number,
  boundaryRadius: number,
  ballPos: THREE.Vector3,
  isTrackingBall: boolean
): CameraPresetTarget {
  switch (angle) {
    case 'broadcast': {
      // Classic elevated TV broadcast behind bowler looking toward striker
      const bx = isTrackingBall ? ballPos.x * 0.25 : 0;
      const bz = isTrackingBall ? ballPos.z * 0.15 : 0;
      _pos.set(bx, 11.5, 36);
      _look.set(bx * 0.6, 1.35, -7.5 + bz);
      return { pos: _pos, look: _look, fov: 36 };
    }
    case 'bowler': {
      _pos.set(-1.6, 2.8, 18.5);
      _look.set(ballPos.x * 0.15, 1.2, -10);
      return { pos: _pos, look: _look, fov: 44 };
    }
    case 'batter': {
      _pos.set(1.3, 2.4, -15.5);
      _look.set(ballPos.x * 0.2, 1.3, 8);
      return { pos: _pos, look: _look, fov: 46 };
    }
    case 'slip': {
      _pos.set(4.8, 1.45, -13.8);
      _look.set(0, 1.15, -6.5);
      return { pos: _pos, look: _look, fov: 42 };
    }
    case 'boundary': {
      const a = Math.atan2(ballPos.x, ballPos.z);
      const dist = Math.max(24, boundaryRadius * 0.72);
      _pos.set(Math.sin(a + 0.45) * dist, 10.5, Math.cos(a + 0.45) * dist);
      _look.set(ballPos.x, Math.max(1.2, ballPos.y * 0.8), ballPos.z);
      return { pos: _pos, look: _look, fov: 44 };
    }
    case 'wicket': {
      _pos.set(3.2, 1.05, -13.5);
      _look.set(0, 0.72, -10.06);
      return { pos: _pos, look: _look, fov: 34 };
    }
    case 'drone': {
      const orbit = time * 0.12;
      const r = boundaryRadius * 1.12;
      _pos.set(Math.sin(orbit) * r, 48, Math.cos(orbit) * r);
      _look.set(0, 2, 0);
      return { pos: _pos, look: _look, fov: 46 };
    }
    case 'closeup': {
      _pos.set(2.4, 1.9, -6.2);
      _look.set(0, 1.45, -9.3);
      return { pos: _pos, look: _look, fov: 32 };
    }
    case 'crowd': {
      _pos.set(boundaryRadius * 0.92, 14, boundaryRadius * 0.45);
      _look.set(-boundaryRadius * 0.2, 3, -boundaryRadius * 0.15);
      return { pos: _pos, look: _look, fov: 50 };
    }
    case 'dugout': {
      _pos.set(boundaryRadius + 0.5, 2.2, 11);
      _look.set(0, 1.4, -8);
      return { pos: _pos, look: _look, fov: 42 };
    }
  }
}

export function getPreMatchTourTarget(time: number, boundaryRadius: number): CameraPresetTarget {
  const orbit = time * 0.16;
  const r = boundaryRadius * 0.88;
  _pos.set(Math.sin(orbit) * r, 24 + Math.sin(time * 0.35) * 4.5, Math.cos(orbit) * r);
  _look.set(0, 2.2, -3);
  return { pos: _pos, look: _look, fov: 48 };
}
