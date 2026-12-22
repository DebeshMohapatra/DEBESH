import { BallTrajectory, Vec3 } from '../game/types';

/**
 * Parametric cricket ball physics evaluator.
 * Combines gravity (9.81 m/s²), Magnus air-swing curve before bounce,
 * seam/spin lateral deviation after bounce, restitution bounce arcs,
 * and turf rolling deceleration for smooth, authentic delivery & shot motion.
 */
export const GRAVITY = 9.81;

export interface BallSample {
  x: number;
  y: number;
  z: number;
  bouncedNow: boolean;
}

/**
 * Evaluate ball position during bowler release -> pitch bounce -> batter contact.
 * `t` is normalized [0..1] over the delivery phase.
 */
export function sampleDeliveryPhysics(
  traj: BallTrajectory,
  t: number,
  bounceSplit = 0.62
): BallSample {
  const clamped = Math.max(0, Math.min(1, t));
  const swingX = traj.swingDeviationX ?? 0;
  const spinX = traj.spinDeviationX ?? 0;

  if (clamped < bounceSplit) {
    const u = clamped / bounceSplit;
    // Lateral Magnus swing arcs outward then curves late into the pitch point
    const swingArc = Math.sin(u * Math.PI) * swingX;
    const x = traj.release.x + (traj.bounce.x - traj.release.x) * u + swingArc;
    const z = traj.release.z + (traj.bounce.z - traj.release.z) * u;

    // Gravity-driven drop parabola matching exact release.y -> bounce.y endpoints
    const linearY = traj.release.y + (traj.bounce.y - traj.release.y) * u;
    const flightTime = 0.42;
    const sag = 0.5 * GRAVITY * flightTime * flightTime * u * (1 - u);
    const y = Math.max(0.055, linearY + sag * 0.42);
    return { x, y, z, bouncedNow: false };
  }

  const u = (clamped - bounceSplit) / (1 - bounceSplit);
  // Spin/seam bite kicks sharply off the pitch early, then settles into batter contact
  const turnEase = 1 - (1 - u) * (1 - u);
  const spinKick = Math.sin(u * Math.PI) * spinX * 0.65 + turnEase * (spinX * 0.12);
  const x = traj.bounce.x + (traj.contact.x - traj.bounce.x) * u + spinKick;
  const z = traj.bounce.z + (traj.contact.z - traj.bounce.z) * u;

  // Post-bounce restitution rise with slight gravity arc
  const riseLinear = traj.bounce.y + (traj.contact.y - traj.bounce.y) * u;
  const arcBoost = Math.sin(u * Math.PI) * 0.28;
  const y = Math.max(0.06, riseLinear + arcBoost);
  return { x, y, z, bouncedNow: clamped >= bounceSplit && clamped < bounceSplit + 0.06 };
}

/**
 * Evaluate ball position after bat contact through apex, bounce/landing, and turf roll.
 * `t` is normalized [0..1] over the shot flight phase.
 */
export function samplePostContactPhysics(
  traj: BallTrajectory,
  t: number,
  landingSplit = 0.72
): Vec3 {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < landingSplit) {
    const u = clamped / landingSplit;
    // Slight drag easing makes the ball launch fast off the willow and hang gently near apex
    const easeU = 1 - Math.pow(1 - u, 1.18);
    const inv = 1 - easeU;
    const x =
      inv * inv * traj.contact.x +
      2 * inv * easeU * traj.apex.x +
      easeU * easeU * traj.landing.x;
    const z =
      inv * inv * traj.contact.z +
      2 * inv * easeU * traj.apex.z +
      easeU * easeU * traj.landing.z;

    let y: number;
    if (traj.isAerial) {
      y =
        inv * inv * traj.contact.y +
        2 * inv * easeU * traj.apex.y +
        easeU * easeU * traj.landing.y;
    } else {
      // Ground shot: crisp low hop with decaying turf skimming bounces
      const base = Math.max(0.065, traj.contact.y * Math.pow(1 - u, 1.6));
      const skip = Math.abs(Math.sin(u * Math.PI * 3.5)) * 0.28 * (1 - u);
      y = base + skip;
    }
    return { x, y: Math.max(0.055, y), z };
  }

  // Rolling friction deceleration phase after landing -> final resting position
  const u = (clamped - landingSplit) / (1 - landingSplit);
  const decel = 1 - Math.pow(1 - u, 2.2);
  const x = traj.landing.x + (traj.final.x - traj.landing.x) * decel;
  const z = traj.landing.z + (traj.final.z - traj.landing.z) * decel;

  const hopDecay = traj.isAerial
    ? Math.abs(Math.sin(u * Math.PI * 2)) * 0.65 * Math.pow(1 - u, 1.8)
    : 0;
  const y =
    Math.max(0.06, traj.landing.y) * (1 - decel) +
    Math.max(0.06, traj.final.y) * decel +
    hopDecay;

  return { x, y: Math.max(0.055, y), z };
}
