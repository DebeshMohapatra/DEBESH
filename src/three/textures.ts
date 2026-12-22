import * as THREE from 'three';

export function createOutfieldGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Rich base emerald grass
  ctx.fillStyle = '#246633';
  ctx.fillRect(0, 0, size, size);

  // Crisp stadium mowing stripes + subtle cross-hatch
  const stripes = 18;
  const stripeW = size / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2b773c' : '#1f5a2c';
    ctx.fillRect(i * stripeW, 0, stripeW, size);
  }

  // Soft concentric radial mow bands (iconic broadcast look)
  const cx = size / 2;
  const cy = size / 2;
  for (let r = 60; r < size * 0.55; r += 48) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = r % 96 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
    ctx.lineWidth = 24;
    ctx.stroke();
  }

  // Subtle organic turf speckles
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const bright = Math.random() > 0.5;
    ctx.fillStyle = bright ? 'rgba(130, 210, 110, 0.08)' : 'rgba(10, 35, 16, 0.1)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Inner 30-yard fielding circle markings (dashed white)
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.215, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassBumpTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 8000; i++) {
    const v = 90 + Math.floor(Math.random() * 80);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.needsUpdate = true;
  return tex;
}

export function createPitchClayTexture(anisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Warm rolled clay pitch gradient
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#968a5e');
  grad.addColorStop(0.14, '#c7b487');
  grad.addColorStop(0.5, '#d5c397');
  grad.addColorStop(0.86, '#c7b487');
  grad.addColorStop(1, '#968a5e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle green tinge near the good length edges
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    ctx.fillStyle =
      Math.random() > 0.78 ? 'rgba(92, 118, 60, 0.14)' : 'rgba(90, 72, 42, 0.08)';
    ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 6);
  }

  // Footmark scuffs near both bowling creases
  const scuffY = [h * 0.14, h * 0.86];
  for (const sy of scuffY) {
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle = 'rgba(72, 56, 36, 0.18)';
      ctx.beginPath();
      ctx.ellipse(
        w * (0.28 + Math.random() * 0.44),
        sy + (Math.random() - 0.5) * 65,
        3 + Math.random() * 6,
        6 + Math.random() * 14,
        (Math.random() - 0.5) * 0.4,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  // Crisp chalk white creases (both ends)
  ctx.fillStyle = '#f8fafc';
  const drawEndCreases = (yPop: number, yBowl: number) => {
    // Popping crease
    ctx.fillRect(w * 0.06, yPop - 3, w * 0.88, 6);
    // Bowling crease
    ctx.fillRect(w * 0.2, yBowl - 2.5, w * 0.6, 5);
    // Return creases
    const dir = yBowl > yPop ? 1 : -1;
    ctx.fillRect(w * 0.2, yPop, 5, (yBowl - yPop) + dir * 48);
    ctx.fillRect(w * 0.8 - 5, yPop, 5, (yBowl - yPop) + dir * 48);
  };
  drawEndCreases(h * 0.115, h * 0.065);
  drawEndCreases(h * 0.885, h * 0.935);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createAdBoardTexture(primaryHex: string, accentHex: string, anisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const panels = [
    { bg: '#0c1a30', fg: accentHex, text: 'CRICKET MANAGER', sub: 'ULTIMATE EDITION' },
    { bg: primaryHex, fg: '#ffffff', text: 'WORLD SERIES', sub: 'LIVE BROADCAST' },
    { bg: '#141e2e', fg: '#f8fafc', text: 'CHAMPIONSHIP CUP', sub: 'OFFICIAL MATCH DAY' },
    { bg: '#1c2b1f', fg: '#e2a83b', text: 'POWERPLAY SPORTS', sub: 'GLOBAL ARENA' },
  ];
  const pw = w / panels.length;
  panels.forEach((p, idx) => {
    ctx.fillStyle = p.bg;
    ctx.fillRect(idx * pw, 0, pw, h);
    ctx.fillStyle = p.fg;
    ctx.fillRect(idx * pw, 0, pw, 8);
    ctx.fillRect(idx * pw, h - 8, pw, 8);
    ctx.font = '800 26px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(p.text, idx * pw + pw / 2, h * 0.44);
    ctx.font = '600 13px "DM Sans", sans-serif';
    ctx.fillStyle = p.fg;
    ctx.fillText(p.sub, idx * pw + pw / 2, h * 0.72);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  // Negative horizontal repeat fixes BackSide cylinder mirroring so signage reads left-to-right
  tex.repeat.set(-8, 1);
  tex.offset.set(1, 0);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createStandSeatingTexture(
  primaryHex: string,
  secondaryHex: string,
  anisotropy: number
): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark concrete riser base so stands have authentic architectural depth
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, w, h);

  const rows = 14;
  const rowH = h / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    // Alternating row seat tint
    const baseColor = r < 2 || r > 11 ? '#1e293b' : r % 3 === 0 ? secondaryHex : primaryHex;
    ctx.fillStyle = baseColor;
    ctx.globalAlpha = 0.78;
    ctx.fillRect(0, y + 3, w, rowH - 5);

    // Shadowed seat riser crevice
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(2, 6, 14, 0.72)';
    ctx.fillRect(0, y, w, 3.5);

    // Individual seat tick marks
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    for (let x = 0; x < w; x += 8) {
      ctx.fillRect(x, y + 3, 2, rowH - 5);
    }
  }

  // Vertical concrete stairways / aisles
  ctx.fillStyle = '#334155';
  const aislePositions = [w * 0.22, w * 0.52, w * 0.82];
  for (const ax of aislePositions) {
    ctx.fillRect(ax - 7, 0, 14, h);
    ctx.fillStyle = 'rgba(248, 250, 252, 0.25)';
    for (let y = 0; y < h; y += 8) {
      ctx.fillRect(ax - 5, y, 10, 2);
    }
    ctx.fillStyle = '#334155';
  }

  // Subtle vertical depth gradient (darker low, brighter upper overhang shadow)
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  vGrad.addColorStop(0.25, 'rgba(0, 0, 0, 0.08)');
  vGrad.addColorStop(0.85, 'rgba(0, 0, 0, 0.12)');
  vGrad.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(14, 1);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createSightScreenTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e5e7eb';
  ctx.fillRect(0, 0, w, h);
  // Subtle louver slats so it reads as a real cricket sight screen
  ctx.fillStyle = 'rgba(100, 116, 139, 0.22)';
  for (let y = 6; y < h; y += 8) {
    ctx.fillRect(0, y, w, 2);
  }
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createBrickFacadeTexture(baseHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(240,235,220,0.22)';
  ctx.lineWidth = 2;
  const rowH = 16;
  const colW = 32;
  for (let y = 0; y < size; y += rowH) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(size, y);
    ctx.stroke();
    const offset = ((y / rowH) % 2) * (colW / 2);
    for (let x = -offset; x < size; x += colW) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
    }
  }
  // Subtle recessed windows
  ctx.fillStyle = 'rgba(18, 28, 40, 0.55)';
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillRect(col * 64 + 18, row * 82 + 24, 28, 42);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 1);
  return tex;
}

export interface ScoreboardDisplay {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
}

export function createScoreboardDisplay(anisotropy: number): ScoreboardDisplay {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = anisotropy;
  return { canvas, ctx, texture };
}

export function updateScoreboardDisplay(
  board: ScoreboardDisplay,
  opts: {
    venueName: string;
    teamCode: string;
    runs: number;
    wickets: number;
    overs: string;
    target?: number;
    strikerText: string;
    bowlerText: string;
    accentColor: string;
  }
): void {
  const { ctx, canvas, texture } = board;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#070b12';
  ctx.fillRect(0, 0, w, h);

  // Subtle LED border frame
  ctx.strokeStyle = opts.accentColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Header strip
  ctx.fillStyle = '#111b2a';
  ctx.fillRect(7, 7, w - 14, 44);
  ctx.font = '700 22px "Barlow Condensed", sans-serif';
  ctx.fillStyle = opts.accentColor;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(opts.venueName.toUpperCase(), 20, 30);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(opts.target ? `TARGET ${opts.target}` : '1ST INNINGS', w - 20, 30);

  // Giant score
  ctx.textAlign = 'left';
  ctx.font = '800 84px "Barlow Condensed", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(`${opts.teamCode}  ${opts.runs}/${opts.wickets}`, 24, 118);

  ctx.textAlign = 'right';
  ctx.font = '700 44px "Barlow Condensed", sans-serif';
  ctx.fillStyle = opts.accentColor;
  ctx.fillText(`${opts.overs} OV`, w - 24, 122);

  // Divider
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(20, 174, w - 40, 2);

  // Bottom line: striker & bowler
  ctx.textAlign = 'left';
  ctx.font = '600 24px "DM Sans", sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(opts.strikerText, 24, 212);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(opts.bowlerText, w - 24, 212);

  texture.needsUpdate = true;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0,0,0,0.52)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
