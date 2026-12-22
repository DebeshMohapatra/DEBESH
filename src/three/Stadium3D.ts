import * as THREE from 'three';
import { StadiumSpec, TeamData } from '../game/types';
import {
  createAdBoardTexture,
  createBrickFacadeTexture,
  createGrassBumpTexture,
  createOutfieldGrassTexture,
  createPitchClayTexture,
  createScoreboardDisplay,
  createSightScreenTexture,
  createStandSeatingTexture,
  ScoreboardDisplay,
  updateScoreboardDisplay,
} from './textures';

export interface WicketRig {
  group: THREE.Group;
  stumps: THREE.Mesh[];
  bails: THREE.Mesh[];
  reset: () => void;
  shatter: (progress: number) => void;
}

export interface StadiumAssembly {
  group: THREE.Group;
  outfieldMat: THREE.MeshStandardMaterial;
  pitchCoversGroup: THREE.Group;
  strikerWicket: WicketRig;
  bowlerWicket: WicketRig;
  floodlightMaterials: THREE.MeshBasicMaterial[];
  floodlightBeams: THREE.Mesh[];
  scoreboards: ScoreboardDisplay[];
  updateScoreboards: (opts: {
    teamCode: string;
    runs: number;
    wickets: number;
    overs: string;
    target?: number;
    strikerText: string;
    bowlerText: string;
    accentColor: string;
  }) => void;
  setRainCovers: (visible: boolean) => void;
  setNightLights: (strength: number) => void;
  dispose: () => void;
}

function createWicketRig(zPos: number): WicketRig {
  const group = new THREE.Group();
  group.position.set(0, 0.025, zPos);
  const stumpMat = new THREE.MeshStandardMaterial({ color: '#ead8b1', roughness: 0.48, metalness: 0.05 });
  const zingMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#ef4444',
    emissiveIntensity: 0.15,
    roughness: 0.35,
  });

  const stumpGeo = new THREE.CylinderGeometry(0.022, 0.024, 0.72, 8);
  const bailGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.11, 6);

  const stumps: THREE.Mesh[] = [];
  [-0.115, 0, 0.115].forEach((x) => {
    const s = new THREE.Mesh(stumpGeo, stumpMat);
    s.position.set(x, 0.36, 0);
    s.castShadow = true;
    group.add(s);
    stumps.push(s);
  });

  const bails: THREE.Mesh[] = [];
  [-0.058, 0.058].forEach((x) => {
    const b = new THREE.Mesh(bailGeo, zingMat);
    b.position.set(x, 0.735, 0);
    b.rotation.z = Math.PI / 2;
    group.add(b);
    bails.push(b);
  });

  const reset = () => {
    stumps[0].position.set(-0.115, 0.36, 0);
    stumps[1].position.set(0, 0.36, 0);
    stumps[2].position.set(0.115, 0.36, 0);
    stumps.forEach((s) => s.rotation.set(0, 0, 0));
    bails[0].position.set(-0.058, 0.735, 0);
    bails[1].position.set(0.058, 0.735, 0);
    bails.forEach((b) => b.rotation.set(0, 0, Math.PI / 2));
    zingMat.emissiveIntensity = 0.15;
  };

  const shatter = (p: number) => {
    const t = Math.min(1, Math.max(0, p));
    zingMat.emissiveIntensity = 2.4;
    // Off stump cartwheels back dramatically
    stumps[2].position.set(0.115 + t * 0.65, 0.36 + Math.sin(t * Math.PI) * 0.55, -t * 2.1);
    stumps[2].rotation.set(-t * 4.2, t * 1.4, t * 1.8);
    stumps[1].position.set(-t * 0.15, 0.36 + Math.sin(t * Math.PI) * 0.2, -t * 0.9);
    stumps[1].rotation.set(-t * 1.1, 0, -t * 0.45);
    // Bails fly high
    bails[0].position.set(-0.058 - t * 1.1, 0.74 + Math.sin(t * Math.PI) * 1.35 - t * 0.68, -t * 2.4);
    bails[0].rotation.set(t * 7, t * 5, t * 6);
    bails[1].position.set(0.058 + t * 1.3, 0.74 + Math.sin(t * Math.PI) * 1.6 - t * 0.68, -t * 1.8);
    bails[1].rotation.set(-t * 6, t * 8, t * 5);
  };

  return { group, stumps, bails, reset, shatter };
}

export function createStadium3D(
  stadium: StadiumSpec,
  homeTeam: TeamData,
  anisotropy: number
): StadiumAssembly {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];

  const R = stadium.boundaryRadius;

  // Extended surrounding park / urban ground plane so no floating void
  const outerGeo = new THREE.CircleGeometry(460, 48);
  const outerMat = new THREE.MeshStandardMaterial({
    color: '#1b2c20',
    roughness: 0.95,
    metalness: 0,
  });
  const outerGround = new THREE.Mesh(outerGeo, outerMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.15;
  outerGround.receiveShadow = true;
  group.add(outerGround);
  disposables.push(outerGeo, outerMat);

  // Subtle distant trees / skyline ring outside the bowl
  const skyRingGeo = new THREE.BoxGeometry(14, 18, 12);
  const skyRingMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.88 });
  const skyInst = new THREE.InstancedMesh(skyRingGeo, skyRingMat, 36);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const dist = R + 68 + (i % 3) * 26;
    const h = 0.7 + ((i * 37) % 10) * 0.28;
    dummy.position.set(Math.sin(a) * dist, (18 * h) / 2 - 0.15, Math.cos(a) * dist);
    dummy.rotation.y = a;
    dummy.scale.set(0.8 + (i % 4) * 0.3, h, 0.9);
    dummy.updateMatrix();
    skyInst.setMatrixAt(i, dummy.matrix);
  }
  skyInst.instanceMatrix.needsUpdate = true;
  group.add(skyInst);
  disposables.push(skyRingGeo, skyRingMat);

  // Main emerald outfield grass disc
  const grassTex = createOutfieldGrassTexture(anisotropy);
  const grassBump = createGrassBumpTexture();
  const outfieldGeo = new THREE.CircleGeometry(R + 8.5, 64);
  const outfieldMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: grassTex,
    bumpMap: grassBump,
    bumpScale: 0.04,
    roughness: 0.88,
    metalness: 0.02,
  });
  const outfield = new THREE.Mesh(outfieldGeo, outfieldMat);
  outfield.rotation.x = -Math.PI / 2;
  outfield.receiveShadow = true;
  group.add(outfield);
  disposables.push(grassTex, grassBump, outfieldGeo, outfieldMat);

  // Outer perimeter track / apron between boundary and stands
  const apronGeo = new THREE.RingGeometry(R + 4.5, R + 9.2, 64);
  const apronMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.86 });
  const apron = new THREE.Mesh(apronGeo, apronMat);
  apron.rotation.x = -Math.PI / 2;
  apron.position.y = 0.015;
  apron.receiveShadow = true;
  group.add(apron);
  disposables.push(apronGeo, apronMat);

  // Raised 22-yard cricket pitch square (subtle offset avoids Z-fighting)
  const pitchTex = createPitchClayTexture(anisotropy);
  const squareGeo = new THREE.PlaneGeometry(11.5, 26);
  const squareMat = new THREE.MeshStandardMaterial({ color: '#3b7338', roughness: 0.9 });
  const square = new THREE.Mesh(squareGeo, squareMat);
  square.rotation.x = -Math.PI / 2;
  square.position.y = 0.018;
  square.receiveShadow = true;
  group.add(square);
  disposables.push(squareGeo, squareMat);

  const pitchGeo = new THREE.PlaneGeometry(3.2, 23.2);
  const pitchMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: pitchTex,
    roughness: 0.84,
    metalness: 0.01,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
  pitchMesh.rotation.x = -Math.PI / 2;
  pitchMesh.position.y = 0.025;
  pitchMesh.receiveShadow = true;
  group.add(pitchMesh);
  disposables.push(pitchTex, pitchGeo, pitchMat);

  // Two full 3-stump + 2-bail wicket assemblies
  const strikerWicket = createWicketRig(-10.06);
  const bowlerWicket = createWicketRig(10.06);
  group.add(strikerWicket.group, bowlerWicket.group);

  // Crisp white boundary rope cushion
  const ropeGeo = new THREE.TorusGeometry(R, 0.28, 10, 96);
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55 });
  const rope = new THREE.Mesh(ropeGeo, ropeMat);
  rope.rotation.x = Math.PI / 2;
  rope.position.y = 0.26;
  group.add(rope);
  disposables.push(ropeGeo, ropeMat);

  // Continuous LED perimeter advertising boards ring
  const adTex = createAdBoardTexture(homeTeam.primaryColor, '#e2a83b', anisotropy);
  const adGeo = new THREE.CylinderGeometry(R + 4.4, R + 4.4, 1.35, 64, 1, true);
  const adMat = new THREE.MeshStandardMaterial({
    map: adTex,
    side: THREE.BackSide,
    roughness: 0.42,
    emissive: '#ffffff',
    emissiveMap: adTex,
    emissiveIntensity: 0.25,
  });
  const adRing = new THREE.Mesh(adGeo, adMat);
  adRing.position.y = 0.68;
  group.add(adRing);
  disposables.push(adTex, adGeo, adMat);

  // Sight screens at both ends (behind stumps along Z axis)
  const sightTex = createSightScreenTexture();
  const sightMat = new THREE.MeshStandardMaterial({ map: sightTex, color: '#ffffff', roughness: 0.62 });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6, metalness: 0.35 });
  const sightGeo = new THREE.BoxGeometry(11.5, 4.4, 0.35);
  [-1, 1].forEach((dir) => {
    const sg = new THREE.Group();
    sg.position.set(0, 2.2, dir * (R + 2.8));
    const panel = new THREE.Mesh(sightGeo, sightMat);
    sg.add(panel);
    const legGeo = new THREE.BoxGeometry(0.4, 4.8, 0.5);
    const legL = new THREE.Mesh(legGeo, frameMat);
    legL.position.set(-5.7, 0.1, 0);
    const legR = new THREE.Mesh(legGeo, frameMat);
    legR.position.set(5.7, 0.1, 0);
    sg.add(legL, legR);
    group.add(sg);
    disposables.push(legGeo);
  });
  disposables.push(sightTex, sightGeo, sightMat, frameMat);

  // Player dugouts with curved canopy roofs along the off-side boundary
  const dugoutMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.3 });
  const benchMat = new THREE.MeshStandardMaterial({ color: homeTeam.primaryColor, roughness: 0.65 });
  [-1, 1].forEach((side) => {
    const dg = new THREE.Group();
    const angle = Math.PI * 0.5 + side * 0.16;
    dg.position.set(Math.sin(angle) * (R + 2.6), 0, Math.cos(angle) * (R + 2.6));
    dg.lookAt(0, 0, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.25, 2.6), dugoutMat);
    base.position.y = 0.125;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.18, 2.8), dugoutMat);
    roof.position.y = 2.45;
    const back = new THREE.Mesh(new THREE.BoxGeometry(7.2, 2.3, 0.18), dugoutMat);
    back.position.set(0, 1.25, -1.2);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 0.8), benchMat);
    bench.position.set(0, 0.45, -0.5);
    dg.add(base, roof, back, bench);
    group.add(dg);
  });
  disposables.push(dugoutMat, benchMat);

  // Rain pitch covers (blue waterproof tarps slid over pitch during rain)
  const pitchCoversGroup = new THREE.Group();
  const tarpMat = new THREE.MeshStandardMaterial({
    color: '#0284c7',
    roughness: 0.28,
    metalness: 0.12,
  });
  const tarpMain = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 22), tarpMat);
  tarpMain.position.set(0, 0.1, 0);
  const tarpRollL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 12, 10), tarpMat);
  tarpRollL.rotation.x = Math.PI / 2;
  tarpRollL.position.set(-2.4, 0.28, 0);
  const tarpRollR = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 12, 10), tarpMat);
  tarpRollR.rotation.x = Math.PI / 2;
  tarpRollR.position.set(2.4, 0.28, 0);
  pitchCoversGroup.add(tarpMain, tarpRollL, tarpRollR);
  pitchCoversGroup.visible = false;
  group.add(pitchCoversGroup);
  disposables.push(tarpMat);

  // Multi-tier stadium stands bowl (customized by stadium architecture!)
  const bowlGroup = new THREE.Group();
  const seatTex1 = createStandSeatingTexture(stadium.seatPrimary, '#1e3a5f', anisotropy);
  const seatTex2 = createStandSeatingTexture(stadium.seatSecondary, stadium.seatPrimary, anisotropy);
  const seatMat1 = new THREE.MeshStandardMaterial({ map: seatTex1, color: '#cbd5e1', roughness: 0.88, side: THREE.BackSide });
  const seatMat2 = new THREE.MeshStandardMaterial({ map: seatTex2, color: '#cbd5e1', roughness: 0.88, side: THREE.BackSide });
  const concreteMat = new THREE.MeshStandardMaterial({ color: stadium.exteriorColor, roughness: 0.86, side: THREE.BackSide });
  const roofMat = new THREE.MeshStandardMaterial({
    color: stadium.roofColor,
    roughness: 0.45,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });
  disposables.push(seatTex1, seatTex2);

  const innerR = R + 6.5;
  for (let tier = 0; tier < stadium.tiers; tier++) {
    const rBottom = innerR + tier * 5.2;
    const rTop = rBottom + 9.4;
    const yBottom = 1.2 + tier * 6.8;
    const yTop = yBottom + 6.6;

    const tierGeo = new THREE.CylinderGeometry(rTop, rBottom, yTop - yBottom, 56, 1, true);
    const tierMesh = new THREE.Mesh(tierGeo, tier % 2 === 0 ? seatMat1 : seatMat2);
    tierMesh.position.y = (yBottom + yTop) / 2;
    bowlGroup.add(tierMesh);
    disposables.push(tierGeo);

    // Tier fascia balcony ring
    const fasciaGeo = new THREE.CylinderGeometry(rBottom, rBottom, 1.35, 56, 1, true);
    const fasciaMesh = new THREE.Mesh(fasciaGeo, concreteMat);
    fasciaMesh.position.y = yBottom + 0.45;
    bowlGroup.add(fasciaMesh);
    disposables.push(fasciaGeo);
  }

  // Outer structural facade shell (encloses back of stands cleanly with no gaps under roof!)
  const topR = innerR + (stadium.tiers - 1) * 5.2 + 9.8;
  const totalH = 1.4 + stadium.tiers * 6.8;
  const facadeTex =
    stadium.architecture === 'pavilion' ? createBrickFacadeTexture(stadium.exteriorColor) : null;
  const shellGeo = new THREE.CylinderGeometry(topR + 1.8, topR + 0.8, totalH + 3.2, 56, 1, true);
  const shellMat = facadeTex
    ? new THREE.MeshStandardMaterial({
        color: '#e2e8f0',
        map: facadeTex,
        roughness: 0.78,
        metalness: 0.1,
        side: THREE.DoubleSide,
      })
    : new THREE.MeshStandardMaterial({
        color: stadium.exteriorColor,
        roughness: 0.82,
        metalness: 0.1,
        side: THREE.DoubleSide,
      });
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.position.y = (totalH + 2.8) / 2;
  bowlGroup.add(shell);
  disposables.push(shellGeo, shellMat);
  if (facadeTex) disposables.push(facadeTex);

  // Cantilevered canopy roof ring
  const roofInner = stadium.architecture === 'colosseum' ? innerR + 4.5 : innerR + 7.2;
  const roofOuter = topR + 3.2;
  const roofGeo = new THREE.RingGeometry(roofInner, roofOuter, 56);
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.rotation.x = Math.PI / 2;
  roofMesh.position.y = totalH + 2.4;
  bowlGroup.add(roofMesh);
  disposables.push(roofGeo, roofMat);

  // Roof support trusses
  const trussCount = 24;
  const trussGeo = new THREE.BoxGeometry(0.45, 2.8, 0.45);
  const trussInst = new THREE.InstancedMesh(trussGeo, concreteMat, trussCount);
  for (let i = 0; i < trussCount; i++) {
    const a = (i / trussCount) * Math.PI * 2;
    dummy.position.set(Math.sin(a) * (topR + 0.2), totalH + 1.0, Math.cos(a) * (topR + 0.2));
    dummy.rotation.set(0, a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    trussInst.setMatrixAt(i, dummy.matrix);
  }
  trussInst.instanceMatrix.needsUpdate = true;
  bowlGroup.add(trussInst);
  disposables.push(trussGeo);

  // Signature Lord's Victorian Pavilion / Media Pod or VIP Glass Boxes
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#93c5fd',
    roughness: 0.14,
    metalness: 0.72,
    opacity: 0.72,
    transparent: true,
  });
  if (stadium.architecture === 'pavilion') {
    // Classic Victorian pavilion at northern end (-Z)
    const pavMat = new THREE.MeshStandardMaterial({ color: '#7f2f2b', roughness: 0.78 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#f5f0e1', roughness: 0.65 });
    const pav = new THREE.Group();
    pav.position.set(0, 0, -(R + 12));
    const pavBody = new THREE.Mesh(new THREE.BoxGeometry(36, 15, 11), pavMat);
    pavBody.position.y = 7.5;
    const pavVeranda = new THREE.Mesh(new THREE.BoxGeometry(37, 1.2, 12.2), trimMat);
    pavVeranda.position.y = 7.2;
    const pavRoof = new THREE.Mesh(new THREE.BoxGeometry(38, 1.6, 13), trimMat);
    pavRoof.position.y = 15.6;
    pav.add(pavBody, pavVeranda, pavRoof);
    bowlGroup.add(pav);

    // Iconic futuristic elevated Media Centre pod at southern end (+Z)
    const pod = new THREE.Group();
    pod.position.set(0, 14.5, R + 12.5);
    const podShell = new THREE.Mesh(
      new THREE.CapsuleGeometry(3.8, 16, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25, metalness: 0.4 })
    );
    podShell.rotation.z = Math.PI / 2;
    const podWindow = new THREE.Mesh(new THREE.BoxGeometry(15.5, 2.8, 0.4), glassMat);
    podWindow.position.set(0, 0.2, -3.7);
    pod.add(podShell, podWindow);
    bowlGroup.add(pod);
    disposables.push(pavMat, trimMat);
  } else {
    // Wrap-around VIP corporate glass hospitality band
    const vipGeo = new THREE.CylinderGeometry(innerR + 5.0, innerR + 5.0, 2.4, 48, 1, true);
    const vipBand = new THREE.Mesh(vipGeo, glassMat);
    vipBand.position.y = 8.4;
    vipBand.material.side = THREE.BackSide;
    bowlGroup.add(vipBand);
    disposables.push(vipGeo);
  }

  group.add(bowlGroup);
  disposables.push(seatMat1, seatMat2, concreteMat, glassMat);

  // Floodlight towers / LED roof ring lights
  const floodlightMaterials: THREE.MeshBasicMaterial[] = [];
  const floodlightBeams: THREE.Mesh[] = [];
  const poleMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.42, metalness: 0.65 });
  const beamMat = new THREE.MeshBasicMaterial({
    color: '#fef3c7',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  if (stadium.towerCount === 0) {
    // Sardar Grand Bowl circular roof LED ring!
    const ringLedMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    floodlightMaterials.push(ringLedMat);
    const ledRingGeo = new THREE.TorusGeometry(roofInner + 0.6, 0.55, 8, 64);
    const ledRing = new THREE.Mesh(ledRingGeo, ringLedMat);
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = totalH + 2.1;
    group.add(ledRing);
    disposables.push(ledRingGeo, ringLedMat);
  } else {
    const towerAngles =
      stadium.towerCount === 6
        ? [0.4, 1.45, 2.5, 3.55, 4.6, 5.65]
        : [0.78, 2.36, 3.92, 5.5];
    for (const a of towerAngles) {
      const tg = new THREE.Group();
      const dist = topR + 6;
      tg.position.set(Math.sin(a) * dist, 0, Math.cos(a) * dist);
      tg.lookAt(0, 12, 0);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.85, 44, 8), poleMat);
      mast.position.y = 22;
      tg.add(mast);

      const headFrame = new THREE.Mesh(new THREE.BoxGeometry(11, 7.2, 1.4), poleMat);
      headFrame.position.set(0, 44.5, 0.6);
      headFrame.rotation.x = 0.42;
      tg.add(headFrame);

      const bankMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
      floodlightMaterials.push(bankMat);
      const bank = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 6.4), bankMat);
      bank.position.set(0, 44.4, 1.38);
      bank.rotation.x = 0.42;
      tg.add(bank);

      // Subtle volumetric light cone visible at dusk/night
      const beam = new THREE.Mesh(new THREE.ConeGeometry(16, 48, 12, 1, true), beamMat);
      beam.position.set(0, 26, 15);
      beam.rotation.x = -0.95;
      tg.add(beam);
      floodlightBeams.push(beam);

      group.add(tg);
      disposables.push(bankMat);
    }
  }
  disposables.push(poleMat, beamMat);

  // Two Giant Electronic Stadium Scoreboards (angled inward above stands)
  const scoreboards: ScoreboardDisplay[] = [];
  const boardFrameMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.4, metalness: 0.5 });
  const boardAngles = [Math.PI * 0.22, Math.PI * 1.22];
  for (const a of boardAngles) {
    const sbDisplay = createScoreboardDisplay(anisotropy);
    scoreboards.push(sbDisplay);
    const sg = new THREE.Group();
    sg.position.set(Math.sin(a) * (topR - 1.5), totalH + 5.8, Math.cos(a) * (topR - 1.5));
    sg.lookAt(0, 6, 0);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(20, 10.4, 0.9), boardFrameMat);
    sg.add(frame);
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(19, 9.5),
      new THREE.MeshBasicMaterial({ map: sbDisplay.texture })
    );
    screen.position.z = 0.5;
    sg.add(screen);
    group.add(sg);
    disposables.push(sbDisplay.texture);
  }
  disposables.push(boardFrameMat);

  return {
    group,
    outfieldMat,
    pitchCoversGroup,
    strikerWicket,
    bowlerWicket,
    floodlightMaterials,
    floodlightBeams,
    scoreboards,
    updateScoreboards(opts) {
      for (const b of scoreboards) {
        updateScoreboardDisplay(b, { ...opts, venueName: stadium.name });
      }
    },
    setRainCovers(visible) {
      pitchCoversGroup.visible = visible;
    },
    setNightLights(strength) {
      const bright = new THREE.Color('#fef9c3').multiplyScalar(0.75 + strength * 0.85);
      const dim = new THREE.Color('#94a3b8');
      for (const m of floodlightMaterials) {
        m.color.copy(dim).lerp(bright, Math.min(1, strength));
      }
      beamMat.opacity = Math.max(0, strength - 0.35) * 0.11;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
