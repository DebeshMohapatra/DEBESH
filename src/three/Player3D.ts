import * as THREE from 'three';
import { PlayerProfile, ShotType, TeamData, BowlingStyle } from '../game/types';

export type PlayerPose =
  | 'idle'
  | 'bat-stance'
  | 'take-guard'
  | 'adjust-gloves'
  | 'bat-shot'
  | 'run'
  | 'celebrate-century'
  | 'bowl-runup'
  | 'bowl-release'
  | 'keeper-crouch'
  | 'field-ready'
  | 'field-dive'
  | 'field-throw'
  | 'celebrate-wicket';

export interface PlayerRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  batPivot: THREE.Group;
  batMesh: THREE.Mesh;
  helmet: THREE.Group;
  contactShadow: THREE.Mesh;
  role: 'batter' | 'non-striker' | 'bowler' | 'keeper' | 'fielder';
  homePos: THREE.Vector3;
  isLeftHanded: boolean;
  updateAppearance: (player: PlayerProfile, team: TeamData, isTestWhites: boolean) => void;
  setPose: (
    pose: PlayerPose,
    t: number,
    opts?: { shotType?: ShotType; bowlingStyle?: BowlingStyle; dt?: number }
  ) => void;
}

// Shared low-overhead geometries across all 13 visible 3D players
const geoCache = {
  torso: new THREE.CylinderGeometry(0.21, 0.175, 0.62, 10),
  collar: new THREE.TorusGeometry(0.105, 0.028, 6, 12),
  pelvis: new THREE.CylinderGeometry(0.175, 0.165, 0.22, 10),
  head: new THREE.SphereGeometry(0.135, 12, 10),
  hair: new THREE.SphereGeometry(0.142, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
  beard: new THREE.SphereGeometry(0.122, 10, 8, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.4),
  helmetDome: new THREE.SphereGeometry(0.155, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.64),
  helmetPeak: new THREE.BoxGeometry(0.18, 0.022, 0.13),
  helmetGrille: new THREE.BoxGeometry(0.16, 0.075, 0.015),
  upperArm: new THREE.CapsuleGeometry(0.056, 0.25, 4, 6),
  glove: new THREE.SphereGeometry(0.068, 8, 6),
  thigh: new THREE.CapsuleGeometry(0.082, 0.3, 4, 6),
  shin: new THREE.CapsuleGeometry(0.068, 0.29, 4, 6),
  pad: new THREE.BoxGeometry(0.135, 0.44, 0.09),
  shoe: new THREE.BoxGeometry(0.11, 0.08, 0.24),
  batBlade: new THREE.BoxGeometry(0.115, 0.62, 0.045),
  batHandle: new THREE.CylinderGeometry(0.018, 0.022, 0.32, 8),
  shadowDisc: new THREE.CircleGeometry(0.46, 16),
};

export function createPlayer3D(
  role: PlayerRig['role'],
  shadowTexture: THREE.Texture,
  withHelmet: boolean,
  withPads: boolean,
  withBat: boolean
): PlayerRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  body.position.y = 0.92;
  root.add(body);

  // Materials unique per player so appearance updates cleanly
  const jerseyMat = new THREE.MeshStandardMaterial({ color: '#1a56db', roughness: 0.72, metalness: 0.04 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.55, metalness: 0.12 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1a56db', roughness: 0.78, metalness: 0.02 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#c68d65', roughness: 0.62, metalness: 0.02 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#171516', roughness: 0.85 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: '#0f2d73', roughness: 0.28, metalness: 0.22 });
  const padMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.6 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.45 });
  const batWoodMat = new THREE.MeshStandardMaterial({ color: '#d7b377', roughness: 0.58, metalness: 0.04 });
  const handleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
  const grilleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.25, metalness: 0.85 });

  // Torso & collar
  const torso = new THREE.Mesh(geoCache.torso, jerseyMat);
  torso.position.y = 0.31;
  torso.castShadow = true;
  body.add(torso);

  const collar = new THREE.Mesh(geoCache.collar, trimMat);
  collar.position.set(0, 0.62, 0);
  collar.rotation.x = Math.PI / 2;
  body.add(collar);

  const pelvis = new THREE.Mesh(geoCache.pelvis, pantsMat);
  pelvis.position.y = -0.02;
  body.add(pelvis);

  // Side accent stripe on jersey
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.34), trimMat);
  stripe.position.y = 0.34;
  body.add(stripe);

  // Head assembly
  const head = new THREE.Group();
  head.position.set(0, 0.77, 0);
  body.add(head);

  const skull = new THREE.Mesh(geoCache.head, skinMat);
  skull.castShadow = true;
  head.add(skull);

  const hair = new THREE.Mesh(geoCache.hair, hairMat);
  hair.position.y = 0.02;
  head.add(hair);

  const beard = new THREE.Mesh(geoCache.beard, hairMat);
  beard.position.set(0, -0.025, 0.028);
  beard.visible = false;
  head.add(beard);

  // Subtle eyes
  const eyeGeo = new THREE.SphereGeometry(0.015, 6, 6);
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.045, 0.018, 0.12);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.045, 0.018, 0.12);
  head.add(eyeL, eyeR);

  // Helmet + peak + metallic grille
  const helmet = new THREE.Group();
  const hDome = new THREE.Mesh(geoCache.helmetDome, helmetMat);
  hDome.position.y = 0.02;
  helmet.add(hDome);
  const hPeak = new THREE.Mesh(geoCache.helmetPeak, helmetMat);
  hPeak.position.set(0, 0.03, 0.15);
  hPeak.rotation.x = 0.15;
  helmet.add(hPeak);
  const hGrille = new THREE.Mesh(geoCache.helmetGrille, grilleMat);
  hGrille.position.set(0, -0.04, 0.165);
  helmet.add(hGrille);
  helmet.visible = withHelmet;
  head.add(helmet);

  // Arms
  const makeArm = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.56, 0);
    const upper = new THREE.Mesh(geoCache.upperArm, jerseyMat);
    upper.position.y = -0.17;
    upper.castShadow = true;
    g.add(upper);
    const lower = new THREE.Mesh(geoCache.upperArm, skinMat);
    lower.scale.set(0.84, 0.9, 0.84);
    lower.position.y = -0.42;
    g.add(lower);
    const hand = new THREE.Mesh(geoCache.glove, withPads ? gloveMat : skinMat);
    hand.position.y = -0.58;
    g.add(hand);
    return g;
  };
  const leftArm = makeArm(-0.26);
  const rightArm = makeArm(0.26);
  body.add(leftArm, rightArm);

  // Bat attached to right hand pivot
  const batPivot = new THREE.Group();
  batPivot.position.set(0, -0.58, 0.04);
  const batHandle = new THREE.Mesh(geoCache.batHandle, handleMat);
  batHandle.position.y = -0.14;
  batPivot.add(batHandle);
  const batMesh = new THREE.Mesh(geoCache.batBlade, batWoodMat);
  batMesh.position.y = -0.52;
  batMesh.castShadow = true;
  batPivot.add(batMesh);
  batPivot.visible = withBat;
  rightArm.add(batPivot);

  // Legs + optional batting/keeping pads
  const makeLeg = (x: number) => {
    const g = new THREE.Group();
    g.position.set(x, -0.04, 0);
    const thigh = new THREE.Mesh(geoCache.thigh, pantsMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    g.add(thigh);
    const shin = new THREE.Mesh(geoCache.shin, pantsMat);
    shin.position.y = -0.56;
    g.add(shin);
    if (withPads) {
      const pad = new THREE.Mesh(geoCache.pad, padMat);
      pad.position.set(0, -0.52, 0.085);
      pad.castShadow = true;
      g.add(pad);
    }
    const shoe = new THREE.Mesh(geoCache.shoe, shoeMat);
    shoe.position.set(0, -0.84, 0.05);
    g.add(shoe);
    return g;
  };
  const leftLeg = makeLeg(-0.115);
  const rightLeg = makeLeg(0.115);
  body.add(leftLeg, rightLeg);

  // Grounded contact shadow disc
  const contactShadow = new THREE.Mesh(
    geoCache.shadowDisc,
    new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.028;
  root.add(contactShadow);

  const rig: PlayerRig = {
    root,
    body,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    batPivot,
    batMesh,
    helmet,
    contactShadow,
    role,
    homePos: new THREE.Vector3(),
    isLeftHanded: false,
    updateAppearance(player: PlayerProfile, team: TeamData, isTestWhites: boolean) {
      jerseyMat.color.set(isTestWhites ? '#f1ede4' : team.primaryColor);
      trimMat.color.set(isTestWhites ? team.primaryColor : team.secondaryColor);
      pantsMat.color.set(isTestWhites ? '#eae5da' : team.primaryColor);
      skinMat.color.set(player.appearance.skinTone);
      hairMat.color.set(player.appearance.hairColor);
      beard.visible = player.appearance.hairStyle === 'beard-short';
      helmetMat.color.set(team.helmetColor);
      padMat.color.set(isTestWhites ? '#f5f2ea' : team.padColor);
      rig.isLeftHanded = player.battingHand === 'LHB';
      root.scale.set(
        player.appearance.buildScale,
        player.appearance.heightScale,
        player.appearance.buildScale
      );
    },
    setPose(pose, t, opts) {
      const target = {
        bodyY: 0.92,
        bodyRx: 0,
        bodyRy: 0,
        bodyRz: 0,
        headRx: 0,
        headRy: 0,
        laRx: 0,
        laRy: 0,
        laRz: 0,
        raRx: 0,
        raRy: 0,
        raRz: 0,
        llRx: 0,
        llRz: 0,
        rlRx: 0,
        rlRz: 0,
        batRx: 0,
        batRz: 0,
      };
      helmet.visible = withHelmet;

      const s = rig.isLeftHanded ? -1 : 1;

      switch (pose) {
        case 'bat-stance': {
          target.bodyY = 0.87 + Math.sin(t * 2.4) * 0.015;
          target.bodyRy = s * 0.72;
          target.bodyRx = 0.24;
          target.headRy = -s * 0.68;
          target.headRx = -0.15;
          target.llRx = -0.22;
          target.rlRx = 0.24;
          target.laRx = -0.55;
          target.laRz = s * 0.2;
          target.raRx = -0.62;
          target.raRz = -s * 0.24;
          target.batRx = 0.35;
          target.batRz = s * 0.22;
          break;
        }
        case 'take-guard': {
          target.bodyY = 0.86;
          target.bodyRy = s * 0.62;
          target.bodyRx = 0.28;
          target.headRx = 0.1;
          target.laRx = -0.7;
          target.laRz = 0.2;
          target.raRx = -0.72;
          target.raRz = -0.22;
          target.batRx = 0.1;
          break;
        }
        case 'adjust-gloves': {
          target.bodyRy = s * 0.35;
          target.laRx = -1.15;
          target.laRz = -0.3 + Math.sin(t * 10) * 0.08;
          target.raRx = -1.1;
          target.raRz = 0.3;
          target.batRx = 0.9;
          break;
        }
        case 'bat-shot': {
          const phase = Math.min(1, Math.max(0, t));
          const shot = opts?.shotType ?? 'cover-drive';
          const swing = Math.sin(phase * Math.PI);
          if (shot === 'forward-defence' || shot === 'back-foot-defence') {
            target.bodyY = 0.83;
            target.bodyRx = shot === 'forward-defence' ? 0.42 : 0.12;
            target.bodyRy = s * 0.4;
            target.llRx = shot === 'forward-defence' ? -0.52 : 0.12;
            target.rlRx = shot === 'forward-defence' ? 0.38 : -0.18;
            target.laRx = -0.9;
            target.laRz = 0.15;
            target.raRx = -0.85;
            target.raRz = -0.18;
            target.batRx = 0.2;
            target.batRz = 0.1;
          } else if (shot === 'pull' || shot === 'hook') {
            target.bodyRy = s * (0.6 - phase * 2.1);
            target.bodyRx = -0.15;
            target.raRx = -1.6 + phase * 0.4;
            target.raRy = -s * 0.7;
            target.raRz = -s * 0.85;
            target.laRx = -1.5 + phase * 0.4;
            target.laRy = s * 0.5;
            target.laRz = s * 0.65;
            target.batRx = -1.2;
            target.batRz = s * 1.15;
          } else if (shot === 'sweep' || shot === 'reverse-sweep' || shot === 'paddle-sweep') {
            target.bodyY = 0.64;
            target.bodyRx = 0.48;
            target.bodyRy = s * (shot === 'reverse-sweep' ? -1.4 : 1.1) * phase;
            target.llRx = -1.1;
            target.rlRx = 0.95;
            target.raRx = -1.25;
            target.raRz = -s * 0.9;
            target.laRx = -1.1;
            target.laRz = s * 0.55;
            target.batRx = -0.8;
            target.batRz = s * 1.25;
          } else if (shot === 'helicopter' || shot === 'lofted-drive') {
            target.bodyY = 0.86 + swing * 0.14;
            target.bodyRy = s * (0.75 - phase * 1.85);
            target.bodyRx = -0.12 * swing;
            target.llRx = -0.42;
            target.rlRx = 0.35;
            target.raRx = -0.5 - phase * 2.1;
            target.raRy = -s * 0.35;
            target.raRz = -s * 0.45;
            target.laRx = -0.6 - phase * 1.9;
            target.laRy = s * 0.2;
            target.laRz = s * 0.35;
            target.batRx = 0.4 - phase * 1.6;
            target.batRz = shot === 'helicopter' ? s * 1.2 : 0.2;
          } else {
            // Classic cover / straight / square drive / cut
            target.bodyY = 0.82;
            target.bodyRx = 0.34;
            target.bodyRy = s * (0.65 - phase * 0.95);
            target.llRx = -0.58;
            target.rlRx = 0.44;
            target.raRx = -0.5 - phase * 1.55;
            target.raRz = -s * 0.25;
            target.laRx = -0.55 - phase * 1.45;
            target.laRz = s * 0.25;
            target.batRx = 0.35 - phase * 1.15;
            target.batRz = 0.12 * s;
          }
          break;
        }
        case 'bowl-runup': {
          const stride = Math.sin(t * 14);
          target.bodyY = 0.92 + Math.abs(stride) * 0.05;
          target.bodyRx = 0.18;
          target.llRx = stride * 0.85;
          target.rlRx = -stride * 0.85;
          target.laRx = -stride * 0.95;
          target.raRx = stride * 0.95;
          break;
        }
        case 'bowl-release': {
          const ph = Math.min(1, Math.max(0, t));
          const isSpin =
            opts?.bowlingStyle === 'off-spin' ||
            opts?.bowlingStyle === 'leg-spin' ||
            opts?.bowlingStyle === 'left-arm-orthodox' ||
            opts?.bowlingStyle === 'wrist-spin';
          const armWheel = isSpin ? -Math.PI * 1.4 * ph : -Math.PI * 2.1 * ph;
          target.bodyY = 0.92 + Math.sin(ph * Math.PI) * (isSpin ? 0.08 : 0.19);
          target.bodyRx = 0.25 + ph * 0.3;
          target.bodyRy = (0.5 - ph) * 1.1;
          target.raRx = armWheel - 0.6;
          target.raRz = -0.25;
          target.laRx = -1.1 + ph * 1.4;
          target.laRz = 0.45;
          target.llRx = -0.65;
          target.rlRx = 0.55;
          break;
        }
        case 'keeper-crouch': {
          target.bodyY = 0.66 + Math.sin(t * 2.5) * 0.015;
          target.bodyRx = 0.45;
          target.headRx = -0.4;
          target.llRx = -0.95;
          target.llRz = -0.18;
          target.rlRx = -0.95;
          target.rlRz = 0.18;
          target.laRx = -0.85;
          target.laRz = -0.22;
          target.raRx = -0.85;
          target.raRz = 0.22;
          break;
        }
        case 'field-ready': {
          target.bodyY = 0.85 + Math.sin(t * 2 + homeOffsetSeed(rig.homePos)) * 0.015;
          target.bodyRx = 0.2;
          target.laRx = -0.4;
          target.laRz = -0.18;
          target.raRx = -0.4;
          target.raRz = 0.18;
          target.llRx = -0.18;
          target.llRz = -0.12;
          target.rlRx = -0.18;
          target.rlRz = 0.12;
          break;
        }
        case 'field-dive': {
          target.bodyY = 0.42;
          target.bodyRz = Math.PI * 0.42;
          target.bodyRx = 0.25;
          target.raRx = -2.4;
          target.raRz = -0.3;
          target.laRx = -2.1;
          target.laRz = 0.3;
          target.llRx = 0.35;
          target.rlRx = -0.18;
          break;
        }
        case 'field-throw': {
          const ph = Math.min(1, Math.max(0, t));
          target.bodyRy = (0.4 - ph) * 1.3;
          target.raRx = -2.5 + ph * 2.0;
          target.raRz = -0.45;
          target.laRx = -0.6;
          target.laRz = 0.4;
          target.llRx = -0.48;
          target.rlRx = 0.42;
          break;
        }
        case 'run': {
          const stride = Math.sin(t * 15);
          target.bodyY = 0.9 + Math.abs(stride) * 0.04;
          target.bodyRx = 0.22;
          target.llRx = stride * 0.8;
          target.rlRx = -stride * 0.8;
          target.laRx = -stride * 0.7;
          target.raRx = stride * 0.55;
          target.batRx = 0.95;
          break;
        }
        case 'celebrate-century': {
          helmet.visible = false;
          target.bodyY = 0.92 + Math.abs(Math.sin(t * 5)) * 0.06;
          target.raRx = -2.85;
          target.raRz = -0.35;
          target.laRx = -2.6;
          target.laRz = 0.4;
          target.batRx = -0.2;
          target.headRx = -0.22;
          break;
        }
        case 'celebrate-wicket': {
          target.bodyY = 0.92 + Math.abs(Math.sin(t * 8)) * 0.14;
          target.raRx = -2.75;
          target.raRz = -0.55;
          target.laRx = -2.75;
          target.laRz = 0.55;
          target.llRx = Math.sin(t * 8) * 0.28;
          target.rlRx = -Math.sin(t * 8) * 0.28;
          break;
        }
        default: {
          target.bodyY = 0.92 + Math.sin(t * 2) * 0.01;
          break;
        }
      }

      const dt = opts?.dt;
      const damp = (curr: number, next: number, lambda: number) =>
        dt && dt > 0 ? THREE.MathUtils.damp(curr, next, lambda, dt) : next;

      // Faster damping for explosive batting swings/releases, softer for stance/celebrations
      const k = pose === 'bat-shot' || pose === 'bowl-release' || pose === 'field-dive' ? 22 : 14;
      body.position.set(0, damp(body.position.y, target.bodyY, k), 0);
      body.rotation.set(
        damp(body.rotation.x, target.bodyRx, k),
        damp(body.rotation.y, target.bodyRy, k),
        damp(body.rotation.z, target.bodyRz, k)
      );
      head.rotation.set(damp(head.rotation.x, target.headRx, k), damp(head.rotation.y, target.headRy, k), 0);
      leftArm.rotation.set(
        damp(leftArm.rotation.x, target.laRx, k),
        damp(leftArm.rotation.y, target.laRy, k),
        damp(leftArm.rotation.z, target.laRz, k)
      );
      rightArm.rotation.set(
        damp(rightArm.rotation.x, target.raRx, k),
        damp(rightArm.rotation.y, target.raRy, k),
        damp(rightArm.rotation.z, target.raRz, k)
      );
      leftLeg.rotation.set(damp(leftLeg.rotation.x, target.llRx, k), 0, damp(leftLeg.rotation.z, target.llRz, k));
      rightLeg.rotation.set(damp(rightLeg.rotation.x, target.rlRx, k), 0, damp(rightLeg.rotation.z, target.rlRz, k));
      batPivot.rotation.set(damp(batPivot.rotation.x, target.batRx, k), 0, damp(batPivot.rotation.z, target.batRz, k));
    },
  };

  return rig;
}

function homeOffsetSeed(v: THREE.Vector3): number {
  return (v.x * 0.17 + v.z * 0.23) % (Math.PI * 2);
}
