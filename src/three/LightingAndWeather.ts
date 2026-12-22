import * as THREE from 'three';
import { TimeOfDay, WeatherCondition } from '../game/types';

export interface LightingWeatherRig {
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  skyMesh: THREE.Mesh;
  applyEnvironment: (
    timeOfDay: TimeOfDay,
    weather: WeatherCondition,
    scene: THREE.Scene
  ) => { floodlightStrength: number; wetRoughness: number; showRainCovers: boolean };
  update: (dt: number) => void;
  dispose: () => void;
}

const TIME_PRESETS: Record<
  TimeOfDay,
  {
    topHex: string;
    horizonHex: string;
    fogHex: string;
    sunColor: string;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    floodlight: number;
  }
> = {
  morning: {
    topHex: '#3b82c4',
    horizonHex: '#dbeafe',
    fogHex: '#cfe0f0',
    sunColor: '#fff5e0',
    sunIntensity: 2.3,
    sunPos: [58, 42, 48],
    hemiSky: '#a8d1f7',
    hemiGround: '#325236',
    hemiIntensity: 0.95,
    floodlight: 0.1,
  },
  afternoon: {
    topHex: '#2563a8',
    horizonHex: '#bddaf5',
    fogHex: '#b6d2ec',
    sunColor: '#fffaf0',
    sunIntensity: 2.65,
    sunPos: [36, 78, 44],
    hemiSky: '#8fc5f8',
    hemiGround: '#2f4f32',
    hemiIntensity: 1.05,
    floodlight: 0.05,
  },
  golden: {
    topHex: '#1f3a61',
    horizonHex: '#e8a866',
    fogHex: '#b48d6f',
    sunColor: '#ffb55e',
    sunIntensity: 2.15,
    sunPos: [-78, 28, 34],
    hemiSky: '#a88a6e',
    hemiGround: '#1f3021',
    hemiIntensity: 0.62,
    floodlight: 0.65,
  },
  sunset: {
    topHex: '#162040',
    horizonHex: '#d46a47',
    fogHex: '#52404f',
    sunColor: '#ff7d4d',
    sunIntensity: 1.75,
    sunPos: [-85, 16, 20],
    hemiSky: '#6b5169',
    hemiGround: '#17211d',
    hemiIntensity: 0.56,
    floodlight: 0.92,
  },
  night: {
    topHex: '#040811',
    horizonHex: '#101b2e',
    fogHex: '#0b1422',
    sunColor: '#eef5ff',
    sunIntensity: 1.55,
    sunPos: [42, 62, 46],
    hemiSky: '#283d5e',
    hemiGround: '#122218',
    hemiIntensity: 0.54,
    floodlight: 1.0,
  },
};

export function createLightingAndWeather(isSoftwareGl: boolean): LightingWeatherRig {
  const group = new THREE.Group();

  // Warm/cool 3-point stadium rig (1 shadow-casting key light for crisp performance)
  const keyLight = new THREE.DirectionalLight('#fffaf0', 2.4);
  keyLight.position.set(42, 62, 46);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 10;
    keyLight.shadow.camera.far = 220;
    const d = 58;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
  }
  group.add(keyLight);

  const hemiLight = new THREE.HemisphereLight('#8fc5f8', '#2a442d', 0.95);
  group.add(hemiLight);

  const rimLight = new THREE.DirectionalLight('#cde4ff', 0.65);
  rimLight.position.set(-55, 36, -50);
  group.add(rimLight);

  // Gradient sky dome shader (fast, zero-404, smooth horizon blending)
  const skyUniforms = {
    topColor: { value: new THREE.Color('#2563a8') },
    bottomColor: { value: new THREE.Color('#bddaf5') },
    offset: { value: 18 },
    exponent: { value: 0.62 },
  };
  const skyGeo = new THREE.SphereGeometry(380, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      uniform float offset;
      uniform float exponent;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
        gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);

  // Animated rain streak pool (LineSegments)
  const dropCount = 900;
  const rainPositions = new Float32Array(dropCount * 6);
  for (let i = 0; i < dropCount; i++) {
    const x = (Math.random() - 0.5) * 140;
    const y = Math.random() * 50;
    const z = (Math.random() - 0.5) * 140;
    const i6 = i * 6;
    rainPositions[i6] = x;
    rainPositions[i6 + 1] = y;
    rainPositions[i6 + 2] = z;
    rainPositions[i6 + 3] = x - 0.18;
    rainPositions[i6 + 4] = y - 1.9;
    rainPositions[i6 + 5] = z;
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: '#cbd5e1',
    transparent: true,
    opacity: 0.42,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  group.add(rainLines);

  let currentRainIntensity = 0;

  return {
    group,
    keyLight,
    hemiLight,
    rimLight,
    skyMesh,
    applyEnvironment(timeOfDay, weather, scene) {
      const p = TIME_PRESETS[timeOfDay];
      const isCloudy = weather === 'cloudy' || weather === 'overcast';
      const isRain = weather === 'rain' || weather === 'heavy-rain';
      const isHeavy = weather === 'heavy-rain';

      const topC = new THREE.Color(p.topHex);
      const horC = new THREE.Color(p.horizonHex);
      const fogC = new THREE.Color(p.fogHex);

      if (isCloudy || isRain) {
        const overcastTint = new THREE.Color(timeOfDay === 'night' ? '#0f172a' : '#64748b');
        const blend = isHeavy ? 0.65 : isRain ? 0.5 : 0.34;
        topC.lerp(overcastTint, blend);
        horC.lerp(overcastTint, blend * 0.85);
        fogC.lerp(overcastTint, blend * 0.85);
      }

      skyUniforms.topColor.value.copy(topC);
      skyUniforms.bottomColor.value.copy(horC);
      scene.background = fogC.clone();
      scene.fog = new THREE.Fog(fogC.getHex(), isHeavy ? 95 : 155, isHeavy ? 280 : 410);

      keyLight.color.set(p.sunColor);
      keyLight.intensity = p.sunIntensity * (isHeavy ? 0.68 : isRain ? 0.78 : isCloudy ? 0.86 : 1);
      keyLight.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);

      hemiLight.color.set(p.hemiSky);
      hemiLight.groundColor.set(p.hemiGround);
      hemiLight.intensity = p.hemiIntensity;

      const floodlightStrength = Math.min(1, p.floodlight + (isHeavy ? 0.45 : isRain ? 0.32 : isCloudy ? 0.16 : 0));
      currentRainIntensity = isHeavy ? 1 : isRain ? 0.55 : 0;
      rainLines.visible = currentRainIntensity > 0;
      rainMat.opacity = isHeavy ? 0.52 : 0.32;

      return {
        floodlightStrength,
        wetRoughness: isHeavy ? 0.42 : isRain ? 0.56 : 0.88,
        showRainCovers: isHeavy,
      };
    },
    update(dt) {
      if (currentRainIntensity <= 0) return;
      const speed = 34 + currentRainIntensity * 24;
      const posAttr = rainGeo.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < dropCount; i++) {
        const i6 = i * 6;
        let y = arr[i6 + 1] - speed * dt;
        if (y < 0) y = 46 + Math.random() * 8;
        arr[i6 + 1] = y;
        arr[i6 + 4] = y - (1.4 + currentRainIntensity * 0.9);
      }
      posAttr.needsUpdate = true;
    },
    dispose() {
      skyGeo.dispose();
      skyMat.dispose();
      rainGeo.dispose();
      rainMat.dispose();
    },
  };
}
