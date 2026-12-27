// Procedural hand-painted / Tiny Glade-inspired CanvasTexture generators for SCI Glade 2.5D
import * as THREE from '../vendor/three.module.min.js?v=3d13';

const canvasCache = new Map();

function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(w, h);
  }
  throw new Error('Canvas environment unavailable for procedural textures.');
}

function parseHex(hex, fallback = '#ffffff') {
  const str = String(hex || fallback).trim().replace(/^#/, '');
  const full = str.length === 3
    ? str[0] + str[0] + str[1] + str[1] + str[2] + str[2]
    : str.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return parseHex(fallback);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function rgbStr(r, g, b, a = 1) {
  if (a >= 1) return `rgb(${clampByte(r)},${clampByte(g)},${clampByte(b)})`;
  return `rgba(${clampByte(r)},${clampByte(g)},${clampByte(b)},${a.toFixed(4)})`;
}

function shiftColor(rgb, dr, dg, db) {
  return {
    r: clampByte(rgb.r + dr),
    g: clampByte(rgb.g + dg),
    b: clampByte(rgb.b + db),
  };
}

function wrapTexture(canvas, { repeat = true, srgb = true, anisotropy = 8 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = anisotropy;
  if (srgb && 'SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

// Draw a soft radial dab seamlessly wrapped across canvas edges
function drawSeamlessWash(ctx, w, h, x, y, r, innerRgba, outerRgba) {
  for (let ox = -1; ox <= 1; ox++) {
    const px = x + ox * w;
    if (px + r < 0 || px - r > w) continue;
    for (let oy = -1; oy <= 1; oy++) {
      const py = y + oy * h;
      if (py + r < 0 || py - r > h) continue;
      const g = ctx.createRadialGradient(px, py, r * 0.08, px, py, r);
      g.addColorStop(0, innerRgba);
      g.addColorStop(1, outerRgba);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRoundedPoly(ctx, pts, radius) {
  const n = pts.length;
  if (n < 3) return;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const v1x = p0.x - p1.x;
    const v1y = p0.y - p1.y;
    const v2x = p2.x - p1.x;
    const v2y = p2.y - p1.y;
    const l1 = Math.hypot(v1x, v1y) || 1;
    const l2 = Math.hypot(v2x, v2y) || 1;
    const r = Math.min(radius, l1 * 0.42, l2 * 0.42);
    const sx = p1.x + (v1x / l1) * r;
    const sy = p1.y + (v1y / l1) * r;
    const ex = p1.x + (v2x / l2) * r;
    const ey = p1.y + (v2y / l2) * r;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
    ctx.quadraticCurveTo(p1.x, p1.y, ex, ey);
  }
  ctx.closePath();
}

function getCachedCanvas(key, w, h, painter) {
  let canvas = canvasCache.get(key);
  if (!canvas) {
    canvas = makeCanvas(w, h);
    const ctx = canvas.getContext('2d');
    painter(ctx, w, h);
    canvasCache.set(key, canvas);
  }
  return canvas;
}

/**
 * Soft, un-detailed matte warm meadow green / soil-tinted watercolor canvas.
 * Intentionally free of baked flowers or sharp grass blades (animated 3D blades live in Layer 10).
 */
export function makeWatercolorGrassTex() {
  const canvas = getCachedCanvas('watercolorGrass', 512, 512, (ctx, w, h) => {
    const rng = mulberry32(104729);
    ctx.fillStyle = '#8cab64';
    ctx.fillRect(0, 0, w, h);

    const washes = [
      [152, 180, 108, 0.22], // warm sunlit meadow
      [130, 162, 92, 0.20],  // soft moss sage
      [164, 184, 116, 0.18], // golden-olive highlight
      [146, 156, 102, 0.16], // subtle warm soil-undertone wash
      [122, 153, 88, 0.18],  // deeper pastoral green
    ];

    // Broad overlapping watercolor washes
    for (let i = 0; i < 110; i++) {
      const c = washes[i % washes.length];
      const x = rng() * w;
      const y = rng() * h;
      const r = 46 + rng() * 92;
      drawSeamlessWash(
        ctx,
        w,
        h,
        x,
        y,
        r,
        rgbStr(c[0], c[1], c[2], c[3]),
        rgbStr(c[0], c[1], c[2], 0)
      );
    }

    // Medium soft sponge dabs for subtle paper-wash depth
    for (let i = 0; i < 140; i++) {
      const warm = rng() > 0.45;
      const rCol = warm ? 158 + rng() * 14 : 124 + rng() * 12;
      const gCol = warm ? 182 + rng() * 12 : 154 + rng() * 12;
      const bCol = warm ? 112 + rng() * 10 : 88 + rng() * 10;
      const rad = 18 + rng() * 34;
      drawSeamlessWash(
        ctx,
        w,
        h,
        rng() * w,
        rng() * h,
        rad,
        rgbStr(rCol, gCol, bCol, 0.085),
        rgbStr(rCol, gCol, bCol, 0)
      );
    }

    // Ultra-subtle matte watercolor paper tooth (no blades, no harsh grain)
    for (let i = 0; i < 900; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const light = rng() > 0.5;
      ctx.fillStyle = light ? 'rgba(235,240,200,0.022)' : 'rgba(75,92,50,0.022)';
      ctx.beginPath();
      ctx.arc(x, y, 1.2 + rng() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return wrapTexture(canvas, { repeat: true, srgb: true, anisotropy: 8 });
}

/**
 * Golden dry/wet sand transitioning subtly with ripples & tiny pebbles.
 */
export function makeSandSeabedTex() {
  const canvas = getCachedCanvas('sandSeabed', 512, 512, (ctx, w, h) => {
    const rng = mulberry32(209715);
    ctx.fillStyle = '#e5cd99';
    ctx.fillRect(0, 0, w, h);

    // Soft warm watercolor sand clouds
    for (let i = 0; i < 85; i++) {
      const bright = rng() > 0.45;
      const cr = bright ? 242 : 212;
      const cg = bright ? 222 : 186;
      const cb = bright ? 176 : 134;
      drawSeamlessWash(
        ctx,
        w,
        h,
        rng() * w,
        rng() * h,
        32 + rng() * 74,
        rgbStr(cr, cg, cb, 0.16),
        rgbStr(cr, cg, cb, 0)
      );
    }

    // Seamless undulating sand ripples (periodic in 512x512)
    const numWaves = 12;
    for (let y = 0; y < h; y += 2) {
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const nx = (x / w) * Math.PI * 2;
        const ny = (y / h) * Math.PI * 2 * numWaves;
        const wave = Math.sin(ny + Math.sin(nx * 2) * 0.85 + Math.cos(nx) * 0.5);
        const alpha = Math.max(0, wave) * 0.075;
        if (x === 0) {
          ctx.fillStyle = `rgba(255,247,225,${alpha.toFixed(4)})`;
        }
      }
      // Paint horizontal segments with phase shift for curved coastal ripples
      for (let x = 0; x < w; x += 16) {
        const nx = (x / w) * Math.PI * 2;
        const ny = (y / h) * Math.PI * 2 * numWaves;
        const wave = Math.sin(ny + Math.sin(nx * 2) * 0.75 + Math.cos(nx * 3) * 0.35);
        if (wave > 0.1) {
          ctx.fillStyle = `rgba(255,246,222,${(wave * 0.07).toFixed(4)})`;
          ctx.fillRect(x, y, 16, 2);
        } else if (wave < -0.1) {
          ctx.fillStyle = `rgba(178,146,98,${(-wave * 0.055).toFixed(4)})`;
          ctx.fillRect(x, y, 16, 2);
        }
      }
    }

    // Fine mineral sand grains
    for (let i = 0; i < 1600; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const tone = rng();
      ctx.fillStyle = tone > 0.6
        ? 'rgba(255,250,235,0.09)'
        : tone > 0.25
          ? 'rgba(172,140,95,0.08)'
          : 'rgba(145,126,102,0.07)';
      ctx.fillRect(x, y, 1.6, 1.6);
    }

    // Tiny smooth coastal pebbles seamlessly wrapped
    const pebblePalette = [
      [188, 165, 126],
      [164, 146, 118],
      [212, 194, 156],
      [148, 138, 124],
      [196, 162, 124],
    ];
    for (let i = 0; i < 95; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const rx = 2.0 + rng() * 3.6;
      const ry = rx * (0.62 + rng() * 0.32);
      const rot = rng() * Math.PI;
      const col = pebblePalette[i % pebblePalette.length];

      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const cx = px + ox * w;
          const cy = py + oy * h;
          if (cx < -12 || cx > w + 12 || cy < -12 || cy > h + 12) continue;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.fillStyle = 'rgba(120,96,62,0.20)';
          ctx.beginPath();
          ctx.ellipse(0.8, 1.0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = rgbStr(col[0], col[1], col[2], 0.72);
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(255,250,238,0.25)';
          ctx.beginPath();
          ctx.ellipse(-rx * 0.24, -ry * 0.24, rx * 0.45, ry * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
  });
  return wrapTexture(canvas, { repeat: true, srgb: true, anisotropy: 8 });
}

/**
 * Warm Tiny Glade rounded cobblestone texture with soft sandy-mossy mortar.
 */
export function makeCobbleTex() {
  const canvas = getCachedCanvas('cobble', 512, 512, (ctx, w, h) => {
    const rng = mulberry32(314159);
    // Warm mortar base
    ctx.fillStyle = '#afa18c';
    ctx.fillRect(0, 0, w, h);

    // Subtle mossy & sandy variation in mortar joints
    for (let i = 0; i < 70; i++) {
      const mossy = rng() > 0.62;
      drawSeamlessWash(
        ctx,
        w,
        h,
        rng() * w,
        rng() * h,
        24 + rng() * 48,
        mossy ? 'rgba(124,142,96,0.22)' : 'rgba(150,134,112,0.22)',
        mossy ? 'rgba(124,142,96,0)' : 'rgba(150,134,112,0)'
      );
    }

    const stoneTones = [
      { r: 222, g: 211, b: 194 },
      { r: 210, g: 197, b: 178 },
      { r: 201, g: 187, b: 169 },
      { r: 230, g: 221, b: 206 },
      { r: 214, g: 196, b: 174 },
      { r: 196, g: 191, b: 181 },
      { r: 206, g: 184, b: 164 },
    ];

    const rows = 10;
    const cols = 8;
    const cellH = h / rows;
    const cellW = w / cols;

    for (let r = 0; r < rows; r++) {
      const rowShift = (r % 2) * (cellW * 0.5);
      for (let c = 0; c < cols; c++) {
        const cx = ((c * cellW + rowShift + (rng() - 0.5) * cellW * 0.18) + w) % w;
        const cy = ((r * cellH + cellH * 0.5 + (rng() - 0.5) * cellH * 0.14) + h) % h;
        const rx = cellW * (0.40 + rng() * 0.06);
        const ry = cellH * (0.39 + rng() * 0.06);
        const base = stoneTones[Math.floor(rng() * stoneTones.length)];
        const jit = (rng() - 0.5) * 14;
        const col = shiftColor(base, jit, jit * 0.9, jit * 0.8);

        // Build plump 7-sided rounded stone polygon
        const ptsLocal = [];
        const sides = 7;
        const rot0 = rng() * Math.PI * 2;
        for (let s = 0; s < sides; s++) {
          const ang = rot0 + (s / sides) * Math.PI * 2;
          const radScale = 0.90 + rng() * 0.18;
          ptsLocal.push({
            x: Math.cos(ang) * rx * radScale,
            y: Math.sin(ang) * ry * radScale,
          });
        }

        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            const px = cx + ox * w;
            const py = cy + oy * h;
            if (px < -cellW || px > w + cellW || py < -cellH || py > h + cellH) continue;

            // Soft recessed mortar shadow
            const shadowPts = ptsLocal.map((p) => ({ x: px + p.x + 1.8, y: py + p.y + 2.4 }));
            drawRoundedPoly(ctx, shadowPts, 10);
            ctx.fillStyle = 'rgba(84,72,58,0.34)';
            ctx.fill();

            // Main plump stone body with gentle top-left sunlit gradient
            const mainPts = ptsLocal.map((p) => ({ x: px + p.x, y: py + p.y }));
            drawRoundedPoly(ctx, mainPts, 10);
            const grad = ctx.createLinearGradient(px - rx, py - ry, px + rx, py + ry);
            const hi = shiftColor(col, 18, 16, 12);
            const lo = shiftColor(col, -20, -19, -17);
            grad.addColorStop(0, rgbStr(hi.r, hi.g, hi.b));
            grad.addColorStop(0.55, rgbStr(col.r, col.g, col.b));
            grad.addColorStop(1, rgbStr(lo.r, lo.g, lo.b));
            ctx.fillStyle = grad;
            ctx.fill();

            // Subtle warm rim highlight
            ctx.strokeStyle = 'rgba(255,250,240,0.28)';
            ctx.lineWidth = 1.2;
            ctx.stroke();
          }
        }
      }
    }
  });
  return wrapTexture(canvas, { repeat: true, srgb: true, anisotropy: 8 });
}

/**
 * Warm sunlit dirt road texture.
 */
export function makeDirtPathTex() {
  const canvas = getCachedCanvas('dirtPath', 512, 512, (ctx, w, h) => {
    const rng = mulberry32(424242);
    ctx.fillStyle = '#c8a679';
    ctx.fillRect(0, 0, w, h);

    const tones = [
      [212, 180, 134, 0.22],
      [188, 152, 106, 0.20],
      [224, 194, 150, 0.18],
      [174, 139, 96, 0.16],
    ];

    for (let i = 0; i < 110; i++) {
      const t = tones[i % tones.length];
      drawSeamlessWash(
        ctx,
        w,
        h,
        rng() * w,
        rng() * h,
        28 + rng() * 68,
        rgbStr(t[0], t[1], t[2], t[3]),
        rgbStr(t[0], t[1], t[2], 0)
      );
    }

    // Soft brushed footpath grain
    for (let i = 0; i < 1200; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const bright = rng() > 0.5;
      ctx.fillStyle = bright ? 'rgba(245,225,188,0.08)' : 'rgba(136,104,68,0.08)';
      ctx.beginPath();
      ctx.arc(x, y, 1.0 + rng() * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Occasional tiny embedded trail pebbles
    for (let i = 0; i < 55; i++) {
      const px = rng() * w;
      const py = rng() * h;
      const r = 1.6 + rng() * 2.6;
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const cx = px + ox * w;
          const cy = py + oy * h;
          if (cx < -6 || cx > w + 6 || cy < -6 || cy > h + 6) continue;
          ctx.fillStyle = 'rgba(222,208,184,0.55)';
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });
  return wrapTexture(canvas, { repeat: true, srgb: true, anisotropy: 8 });
}

/**
 * Layered rounded terracotta/slate shingle pattern with warm hand-painted variation.
 */
export function makeRoofTileTex(baseHex = '#b56357') {
  const key = `roofTile:${String(baseHex).toLowerCase()}`;
  const canvas = getCachedCanvas(key, 256, 256, (ctx, w, h) => {
    const base = parseHex(baseHex, '#b56357');
    const seed = (base.r * 73856093) ^ (base.g * 19349663) ^ (base.b * 83492791);
    const rng = mulberry32(seed >>> 0);

    ctx.fillStyle = rgbStr(base.r * 0.72, base.g * 0.72, base.b * 0.72);
    ctx.fillRect(0, 0, w, h);

    const rows = 8;
    const cols = 6;
    const rowH = h / rows;
    const tileW = w / cols;

    // Paint top-to-bottom with extra wrap row at r = -1 so overlaps tile seamlessly
    for (let r = -1; r <= rows; r++) {
      const yTop = r * rowH;
      const xOffset = (((r % 2) + 2) % 2) * (tileW * 0.5);

      for (let c = -1; c <= cols + 1; c++) {
        // Deterministic tile RNG per wrapped (r, c) so top & bottom edges match seamlessly!
        const wr = ((r % rows) + rows) % rows;
        const wc = ((c % cols) + cols) % cols;
        const tileRng = mulberry32(((seed ^ (wr * 131 + wc * 977)) >>> 0) + 17);

        const hueJit = (tileRng() - 0.5) * 26;
        const warmJit = (tileRng() - 0.5) * 14;
        const tileCol = shiftColor(base, hueJit + warmJit * 0.5, hueJit * 0.82, hueJit * 0.72 - warmJit * 0.3);

        const xLeft = c * tileW + xOffset;
        const th = rowH * 1.32;
        const tw = tileW * 0.96;

        // Under-shingle soft drop shadow
        ctx.fillStyle = 'rgba(28,18,16,0.28)';
        ctx.beginPath();
        ctx.moveTo(xLeft + 1, yTop + 3);
        ctx.lineTo(xLeft + tw + 1, yTop + 3);
        ctx.lineTo(xLeft + tw + 1, yTop + th * 0.68 + 3);
        ctx.quadraticCurveTo(xLeft + tw * 0.5, yTop + th + 4.5, xLeft + 1, yTop + th * 0.68 + 3);
        ctx.closePath();
        ctx.fill();

        // Rounded scalloped shingle body
        ctx.beginPath();
        ctx.moveTo(xLeft, yTop);
        ctx.lineTo(xLeft + tw, yTop);
        ctx.lineTo(xLeft + tw, yTop + th * 0.66);
        ctx.quadraticCurveTo(xLeft + tw * 0.5, yTop + th, xLeft, yTop + th * 0.66);
        ctx.closePath();

        const grad = ctx.createLinearGradient(xLeft, yTop, xLeft, yTop + th);
        const topShade = shiftColor(tileCol, -18, -18, -16);
        const botLight = shiftColor(tileCol, 18, 15, 11);
        grad.addColorStop(0, rgbStr(topShade.r, topShade.g, topShade.b));
        grad.addColorStop(0.55, rgbStr(tileCol.r, tileCol.g, tileCol.b));
        grad.addColorStop(1, rgbStr(botLight.r, botLight.g, botLight.b));
        ctx.fillStyle = grad;
        ctx.fill();

        // Warm hand-painted lip highlight
        ctx.strokeStyle = 'rgba(255,244,226,0.22)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(xLeft + 2, yTop + th * 0.65);
        ctx.quadraticCurveTo(xLeft + tw * 0.5, yTop + th - 1.5, xLeft + tw - 2, yTop + th * 0.65);
        ctx.stroke();

        // Occasional subtle lichen / weathered brushstroke speck
        if (tileRng() > 0.76) {
          ctx.fillStyle = 'rgba(138,154,104,0.18)';
          ctx.beginPath();
          ctx.arc(xLeft + tw * (0.3 + tileRng() * 0.4), yTop + th * 0.48, 3 + tileRng() * 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Soft overall sunlit wash
    for (let i = 0; i < 18; i++) {
      drawSeamlessWash(
        ctx,
        w,
        h,
        rng() * w,
        rng() * h,
        30 + rng() * 45,
        'rgba(255,238,210,0.05)',
        'rgba(255,238,210,0)'
      );
    }
  });
  return wrapTexture(canvas, { repeat: true, srgb: true, anisotropy: 8 });
}

/**
 * Cozy warm stucco/plaster wall with subtle hand-painted aging at bottom.
 */
export function makePlasterWallTex(baseHex = '#f4ead8') {
  const key = `plasterWall:${String(baseHex).toLowerCase()}`;
  const canvas = getCachedCanvas(key, 256, 256, (ctx, w, h) => {
    const base = parseHex(baseHex, '#f4ead8');
    const seed = (base.r * 2654435761) ^ (base.g * 40503) ^ (base.b * 97531);
    const rng = mulberry32(seed >>> 0);

    ctx.fillStyle = rgbStr(base.r, base.g, base.b);
    ctx.fillRect(0, 0, w, h);

    // Gentle stucco trowel watercolor washes
    for (let i = 0; i < 65; i++) {
      const delta = (rng() - 0.5) * 20;
      const c = shiftColor(base, delta, delta * 0.9, delta * 0.75);
      drawSeamlessWash(
        ctx,
        w,
        h,
        rng() * w,
        rng() * h,
        24 + rng() * 54,
        rgbStr(c.r, c.g, c.b, 0.22),
        rgbStr(c.r, c.g, c.b, 0)
      );
    }

    // Subtle plaster texture stipple
    for (let i = 0; i < 700; i++) {
      const x = rng() * w;
      const y = rng() * h;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,252,245,0.07)' : 'rgba(135,115,90,0.05)';
      ctx.fillRect(x, y, 2, 1.5);
    }

    // Warm earthy aging & faint moss patina near the bottom of the wall
    const ageGrad = ctx.createLinearGradient(0, h * 0.64, 0, h);
    ageGrad.addColorStop(0, 'rgba(138,116,88,0)');
    ageGrad.addColorStop(0.65, 'rgba(138,116,88,0.12)');
    ageGrad.addColorStop(1, 'rgba(116,98,74,0.25)');
    ctx.fillStyle = ageGrad;
    ctx.fillRect(0, h * 0.64, w, h * 0.36);

    for (let i = 0; i < 26; i++) {
      const x = rng() * w;
      const y = h * (0.80 + rng() * 0.19);
      const r = 10 + rng() * 22;
      const mossy = rng() > 0.55;
      drawSeamlessWash(
        ctx,
        w,
        h,
        x,
        y,
        r,
        mossy ? 'rgba(122,138,94,0.13)' : 'rgba(132,108,82,0.15)',
        mossy ? 'rgba(122,138,94,0)' : 'rgba(132,108,82,0)'
      );
    }
  });
  const tex = wrapTexture(canvas, { repeat: true, srgb: true, anisotropy: 8 });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/**
 * Tiny Glade irregular stacked warm stone blocks with faint moss.
 */
export function makeStoneWallTex() {
  const canvas = getCachedCanvas('stoneWall', 256, 256, (ctx, w, h) => {
    const rng = mulberry32(771239);
    // Warm recessed mortar
    ctx.fillStyle = '#8d8272';
    ctx.fillRect(0, 0, w, h);

    const blocks = [
      { r: 208, g: 198, b: 181 },
      { r: 195, g: 184, b: 167 },
      { r: 218, g: 209, b: 193 },
      { r: 184, g: 175, b: 161 },
      { r: 204, g: 190, b: 170 },
    ];

    const courses = 6;
    const courseH = h / courses;

    for (let r = 0; r < courses; r++) {
      const y0 = r * courseH;
      // Partition width w seamlessly into 4 or 5 irregular block widths
      const numBlocks = r % 2 === 0 ? 4 : 5;
      const weights = [];
      let sumW = 0;
      for (let b = 0; b < numBlocks; b++) {
        const wt = 0.72 + rng() * 0.65;
        weights.push(wt);
        sumW += wt;
      }
      const shiftX = rng() * w;
      let accX = 0;

      for (let b = 0; b < numBlocks; b++) {
        const bw = (weights[b] / sumW) * w;
        const bx = (shiftX + accX) % w;
        accX += bw;

        const base = blocks[Math.floor(rng() * blocks.length)];
        const jit = (rng() - 0.5) * 14;
        const col = shiftColor(base, jit, jit * 0.9, jit * 0.8);
        const padX = 2.4;
        const padY = 2.2;
        const rectW = Math.max(8, bw - padX * 2);
        const rectH = courseH - padY * 2;

        const pts = [
          { x: 0, y: (rng() - 0.5) * 1.8 },
          { x: rectW * 0.5, y: (rng() - 0.5) * 1.4 },
          { x: rectW, y: (rng() - 0.5) * 1.8 },
          { x: rectW, y: rectH + (rng() - 0.5) * 1.8 },
          { x: rectW * 0.5, y: rectH + (rng() - 0.5) * 1.4 },
          { x: 0, y: rectH + (rng() - 0.5) * 1.8 },
        ];

        for (let ox = -1; ox <= 1; ox++) {
          const px = bx + padX + ox * w;
          const py = y0 + padY;
          if (px + rectW < -4 || px > w + 4) continue;

          const shPts = pts.map((p) => ({ x: px + p.x + 1.2, y: py + p.y + 1.8 }));
          drawRoundedPoly(ctx, shPts, 6.5);
          ctx.fillStyle = 'rgba(58,50,42,0.40)';
          ctx.fill();

          const blkPts = pts.map((p) => ({ x: px + p.x, y: py + p.y }));
          drawRoundedPoly(ctx, blkPts, 6.5);
          const grad = ctx.createLinearGradient(px, py, px, py + rectH);
          const hi = shiftColor(col, 16, 15, 12);
          const lo = shiftColor(col, -18, -17, -15);
          grad.addColorStop(0, rgbStr(hi.r, hi.g, hi.b));
          grad.addColorStop(0.6, rgbStr(col.r, col.g, col.b));
          grad.addColorStop(1, rgbStr(lo.r, lo.g, lo.b));
          ctx.fillStyle = grad;
          ctx.fill();

          ctx.strokeStyle = 'rgba(255,248,236,0.25)';
          ctx.lineWidth = 1.0;
          ctx.stroke();
        }
      }
    }

    // Faint cozy moss tucked into stone joints
    for (let i = 0; i < 36; i++) {
      const mx = rng() * w;
      const my = Math.floor(rng() * courses) * courseH + (rng() - 0.5) * 4;
      drawSeamlessWash(
        ctx,
        w,
        h,
        mx,
        (my + h) % h,
        6 + rng() * 14,
        'rgba(116,144,84,0.26)',
        'rgba(116,144,84,0)'
      );
    }
  });
  return wrapTexture(canvas, { repeat: true, srgb: true, anisotropy: 8 });
}

/**
 * Weathered warm timber planks for pier, decks & fences.
 */
export function makeWoodPlankTex(baseHex = '#9a714c') {
  const key = `woodPlank:${String(baseHex).toLowerCase()}`;
  const canvas = getCachedCanvas(key, 256, 256, (ctx, w, h) => {
    const base = parseHex(baseHex, '#9a714c');
    const seed = (base.r * 19349663) ^ (base.g * 83492791) ^ (base.b * 73856093);
    const rng = mulberry32(seed >>> 0);

    ctx.fillStyle = rgbStr(base.r, base.g, base.b);
    ctx.fillRect(0, 0, w, h);

    const planks = 5;
    const plankH = h / planks;

    for (let p = 0; p < planks; p++) {
      const y0 = p * plankH;
      const tone = (rng() - 0.5) * 24;
      const pCol = shiftColor(base, tone, tone * 0.85, tone * 0.72);

      const grad = ctx.createLinearGradient(0, y0, 0, y0 + plankH);
      const hi = shiftColor(pCol, 12, 10, 8);
      const lo = shiftColor(pCol, -14, -12, -10);
      grad.addColorStop(0, rgbStr(hi.r, hi.g, hi.b));
      grad.addColorStop(0.5, rgbStr(pCol.r, pCol.g, pCol.b));
      grad.addColorStop(1, rgbStr(lo.r, lo.g, lo.b));
      ctx.fillStyle = grad;
      ctx.fillRect(0, y0, w, plankH);

      // Soft wood grain streaks (periodic across w)
      for (let g = 0; g < 16; g++) {
        const gy = y0 + 3 + rng() * (plankH - 6);
        const amp = 0.8 + rng() * 1.8;
        const freq = 1 + Math.floor(rng() * 3);
        const phase = rng() * Math.PI * 2;
        const dark = rng() > 0.35;
        ctx.strokeStyle = dark ? 'rgba(55,36,20,0.13)' : 'rgba(255,235,205,0.10)';
        ctx.lineWidth = 0.9 + rng() * 1.1;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 8) {
          const yy = gy + Math.sin((x / w) * Math.PI * 2 * freq + phase) * amp;
          if (x === 0) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }

      // Plank bevel gap seam
      ctx.fillStyle = 'rgba(42,27,16,0.52)';
      ctx.fillRect(0, y0, w, 2.2);
      ctx.fillStyle = 'rgba(255,236,208,0.16)';
      ctx.fillRect(0, y0 + 2.2, w, 1.2);

      // Staggered vertical plank butt-joint + two weathered nail heads
      const jointX = Math.round((0.18 + ((p * 0.37 + rng() * 0.12) % 0.68)) * w);
      ctx.fillStyle = 'rgba(44,28,16,0.44)';
      ctx.fillRect(jointX, y0 + 1, 1.8, plankH - 1);

      ctx.fillStyle = 'rgba(58,44,34,0.65)';
      for (const nx of [jointX - 6, jointX + 7]) {
        const wx = (nx + w) % w;
        ctx.beginPath();
        ctx.arc(wx, y0 + plankH * 0.28, 1.6, 0, Math.PI * 2);
        ctx.arc(wx, y0 + plankH * 0.72, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  return wrapTexture(canvas, { repeat: true, srgb: true, anisotropy: 8 });
}

/**
 * Crisp mowed striped turf + white soccer lines for the Halısaha (1v1) pitch.
 */
export function makePitchTex() {
  const canvas = getCachedCanvas('pitch', 1024, 512, (ctx, w, h) => {
    const rng = mulberry32(90210);
    const stripes = 12;
    const stripeW = w / stripes;

    // Alternating mowed grass stripes
    for (let s = 0; s < stripes; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#499954' : '#3f8b4a';
      ctx.fillRect(s * stripeW, 0, stripeW + 1, h);
    }

    // Subtle warm watercolor turf variation so it feels cohesive with Tiny Glade world
    for (let i = 0; i < 60; i++) {
      const x = rng() * w;
      const y = rng() * h;
      const r = 30 + rng() * 65;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      const warm = rng() > 0.5;
      g.addColorStop(0, warm ? 'rgba(140,196,105,0.11)' : 'rgba(42,110,58,0.10)');
      g.addColorStop(1, 'rgba(70,150,80,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp chalk-white pitch markings
    const mx = 46;
    const my = 34;
    const pw = w - mx * 2;
    const ph = h - my * 2;
    const cx = w * 0.5;
    const cy = h * 0.5;

    ctx.strokeStyle = 'rgba(248,250,244,0.92)';
    ctx.fillStyle = 'rgba(248,250,244,0.92)';
    ctx.lineWidth = 6;
    ctx.lineJoin = 'round';

    // Outer touchlines & goal lines
    ctx.strokeRect(mx, my, pw, ph);

    // Halfway line
    ctx.beginPath();
    ctx.moveTo(cx, my);
    ctx.lineTo(cx, my + ph);
    ctx.stroke();

    // Center circle & spot
    ctx.beginPath();
    ctx.arc(cx, cy, 74, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();

    // Left & Right penalty areas + goal boxes + penalty arcs
    const penW = 148;
    const penH = 264;
    const goalW = 56;
    const goalH = 132;

    // Left penalty & goal area
    ctx.strokeRect(mx, cy - penH * 0.5, penW, penH);
    ctx.strokeRect(mx, cy - goalH * 0.5, goalW, goalH);
    ctx.beginPath();
    ctx.arc(mx + 104, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx + 104, cy, 62, -0.78, 0.78);
    ctx.stroke();

    // Right penalty & goal area
    ctx.strokeRect(mx + pw - penW, cy - penH * 0.5, penW, penH);
    ctx.strokeRect(mx + pw - goalW, cy - goalH * 0.5, goalW, goalH);
    ctx.beginPath();
    ctx.arc(mx + pw - 104, cy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(mx + pw - 104, cy, 62, Math.PI - 0.78, Math.PI + 0.78);
    ctx.stroke();

    // Corner arcs
    const cr = 18;
    const corners = [
      [mx, my, 0, Math.PI * 0.5],
      [mx + pw, my, Math.PI * 0.5, Math.PI],
      [mx + pw, my + ph, Math.PI, Math.PI * 1.5],
      [mx, my + ph, Math.PI * 1.5, Math.PI * 2],
    ];
    for (const [qx, qy, a0, a1] of corners) {
      ctx.beginPath();
      ctx.arc(qx, qy, cr, a0, a1);
      ctx.stroke();
    }
  });
  return wrapTexture(canvas, { repeat: false, srgb: true, anisotropy: 8 });
}

/**
 * Soft radial cloud-puff alpha texture for chimney smoke & waterfall mist.
 */
export function makeSmokePuffTex() {
  const canvas = getCachedCanvas('smokePuff', 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const lobes = [
      { x: 64, y: 64, r: 54, a: 0.62 },
      { x: 50, y: 58, r: 38, a: 0.36 },
      { x: 78, y: 60, r: 36, a: 0.34 },
      { x: 60, y: 48, r: 34, a: 0.32 },
      { x: 68, y: 76, r: 36, a: 0.30 },
    ];
    for (const lb of lobes) {
      const g = ctx.createRadialGradient(lb.x, lb.y, lb.r * 0.08, lb.x, lb.y, lb.r);
      g.addColorStop(0, `rgba(255,255,255,${lb.a})`);
      g.addColorStop(0.45, `rgba(255,255,255,${(lb.a * 0.55).toFixed(3)})`);
      g.addColorStop(0.78, `rgba(255,255,255,${(lb.a * 0.16).toFixed(3)})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lb.x, lb.y, lb.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return wrapTexture(canvas, { repeat: false, srgb: true, anisotropy: 2 });
}

/**
 * Soft radial glow sprite texture for lamps, windows & fireflies.
 */
export function makeLightGlowTex(colorHex = '#ffdca8') {
  const key = `lightGlow:${String(colorHex).toLowerCase()}`;
  const canvas = getCachedCanvas(key, 128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const c = parseHex(colorHex, '#ffdca8');
    const core = shiftColor(c, 55, 55, 55);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = w * 0.48;

    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    g.addColorStop(0, rgbStr(core.r, core.g, core.b, 0.96));
    g.addColorStop(0.18, rgbStr(c.r, c.g, c.b, 0.72));
    g.addColorStop(0.45, rgbStr(c.r, c.g, c.b, 0.28));
    g.addColorStop(0.75, rgbStr(c.r, c.g, c.b, 0.07));
    g.addColorStop(1, rgbStr(c.r, c.g, c.b, 0));

    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  });
  return wrapTexture(canvas, { repeat: false, srgb: true, anisotropy: 2 });
}

/**
 * Procedural PBR Tangent-Space Normal Map, Roughness Map & Dirt/Wear Height Relief Pack
 * Covers Items 3 (dirt & wear), 4 (moisture & reflections), 9 (displacement/height), 11 (PBR), 19 (surface detail) & 21 (normal map depth).
 */
const pbrPackCache = new Map();

function heightToNormalAndRoughness(heightArr, roughArr, size, strength = 2.6) {
  const normCanvas = makeCanvas(size, size);
  const roughCanvas = makeCanvas(size, size);
  const nCtx = normCanvas.getContext('2d');
  const rCtx = roughCanvas.getContext('2d');
  const nImg = nCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const nData = nImg.data;
  const rData = rImg.data;
  const mask = size - 1;

  for (let y = 0; y < size; y++) {
    const ym = (y - 1) & mask;
    const yp = (y + 1) & mask;
    for (let x = 0; x < size; x++) {
      const xm = (x - 1) & mask;
      const xp = (x + 1) & mask;
      // 3x3 Sobel kernel on seamless wrapped heightmap
      const tl = heightArr[ym * size + xm];
      const tc = heightArr[ym * size + x];
      const tr = heightArr[ym * size + xp];
      const ml = heightArr[y * size + xm];
      const mr = heightArr[y * size + xp];
      const bl = heightArr[yp * size + xm];
      const bc = heightArr[yp * size + x];
      const br = heightArr[yp * size + xp];

      const dX = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) * strength;
      const dY = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) * strength;
      const invLen = 1.0 / Math.hypot(dX, dY, 1.0);
      const nx = -dX * invLen;
      const ny = -dY * invLen;
      const nz = 1.0 * invLen;

      const idx = (y * size + x) * 4;
      nData[idx]     = clampByte((nx * 0.5 + 0.5) * 255);
      nData[idx + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      nData[idx + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      nData[idx + 3] = 255;

      const rv = clampByte(roughArr[y * size + x] * 255);
      rData[idx] = rv;
      rData[idx + 1] = rv;
      rData[idx + 2] = rv;
      rData[idx + 3] = 255;
    }
  }
  nCtx.putImageData(nImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalMap = wrapTexture(normCanvas, { repeat: true, srgb: false, anisotropy: 4 });
  const roughnessMap = wrapTexture(roughCanvas, { repeat: true, srgb: false, anisotropy: 4 });
  return { normalMap, roughnessMap };
}

export function makePbrSurfacePack(kind = 'stone') {
  if (pbrPackCache.has(kind)) return pbrPackCache.get(kind);
  const size = 256; // Power-of-two seamless PBR height/roughness synthesis
  const h = new Float32Array(size * size);
  const r = new Float32Array(size * size);
  const rng = mulberry32(kind === 'stone' ? 91103 : kind === 'roof' ? 92207 : kind === 'wood' ? 93311 : kind === 'plaster' ? 94419 : 95527);

  // Seamless periodic multi-frequency noise helper
  const pNoise = (u, v, freq, phase = 0) =>
    0.5 + 0.28 * Math.sin((u * freq + phase) * Math.PI * 2) * Math.cos((v * freq - phase * 0.7) * Math.PI * 2) +
    0.22 * Math.sin(((u + v) * freq * 1.5 + phase * 1.3) * Math.PI * 2);

  let strength = 2.8;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const i = y * size + x;
      const grit = (rng() - 0.5) * 0.06;
      const fine = pNoise(u, v, 7, 0.4) * 0.16 + pNoise(u, v, 15, 1.9) * 0.08;

      if (kind === 'stone' || kind === 'cobble') {
        strength = 3.4;
        const rows = kind === 'cobble' ? 8 : 6;
        const cols = kind === 'cobble' ? 8 : 4;
        const rowIdx = Math.floor(v * rows);
        const stagU = (u + (rowIdx % 2) * (0.5 / cols)) % 1.0;
        const fu = (stagU * cols) % 1.0;
        const fv = (v * rows) % 1.0;
        const edgeX = Math.min(fu, 1 - fu);
        const edgeY = Math.min(fv, 1 - fv);
        const mortar = Math.min(1, Math.min(edgeX * 7.5, edgeY * 6.5));
        const bevel = Math.pow(mortar, 0.55);
        const wearChip = pNoise(u, v, 11, 2.3) > 0.76 ? -0.14 : 0;
        h[i] = bevel * 0.72 + fine + wearChip + grit;
        r[i] = 0.94 - bevel * 0.22 + (1 - mortar) * 0.06 + grit * 0.5;
      } else if (kind === 'roof') {
        strength = 3.2;
        const rows = 8;
        const cols = 10;
        const rowIdx = Math.floor(v * rows);
        const stagU = (u + (rowIdx % 2) * (0.5 / cols)) % 1.0;
        const fu = (stagU * cols) % 1.0;
        const fv = (v * rows) % 1.0;
        const overlap = 1.0 - fv * 0.55; // overlapping shingle step!
        const seamX = Math.min(1, Math.min(fu, 1 - fu) * 9.0);
        const lipY = Math.min(1, fv * 10.0);
        const tileH = overlap * Math.pow(seamX * lipY, 0.45);
        const mossWear = pNoise(u, v, 5, 1.1) > 0.72 ? 0.08 : 0;
        h[i] = tileH * 0.78 + fine * 0.7 + grit * 0.8;
        r[i] = 0.68 + (1 - tileH) * 0.22 + mossWear;
      } else if (kind === 'wood') {
        strength = 2.6;
        const planks = 6;
        const fv = (v * planks) % 1.0;
        const plankSeam = Math.min(1, Math.min(fv, 1 - fv) * 11.0);
        const grain = Math.sin((v * 48 + Math.sin(u * Math.PI * 4) * 0.65) * Math.PI * 2) * 0.12;
        const fineGrain = Math.sin((v * 110 + u * 6) * Math.PI * 2) * 0.05;
        h[i] = Math.pow(plankSeam, 0.5) * 0.65 + grain + fineGrain + grit * 0.5;
        r[i] = 0.76 - grain * 0.25 + (1 - plankSeam) * 0.18;
      } else {
        // plaster / stucco / terrain micro-relief with trowel wear & basal dirt grain
        strength = 2.1;
        const trowel = Math.sin((u * 6 + Math.cos(v * Math.PI * 4) * 0.5) * Math.PI * 2) * 0.18;
        const wearPit = pNoise(u, v, 9, 0.8) < 0.26 ? -0.16 : 0;
        h[i] = 0.5 + trowel + fine * 1.1 + wearPit + grit;
        r[i] = 0.84 - trowel * 0.12 - wearPit * 0.35;
      }
    }
  }

  const pack = heightToNormalAndRoughness(h, r, size, strength);
  pbrPackCache.set(kind, pack);
  return pack;
}

/**
 * Generates a rich procedural HDR-like Sky/Sun/Ground Environment Reflection Texture
 * (processed through PMREMGenerator when a renderer is passed) for PBR moisture & reflections!
 */
export function buildProceduralEnvMap(renderer, mode = 'day') {
  const w = 256, h = 128;
  const c = getCachedCanvas(`procEnv:${mode}`, w, h, (ctx) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    if (mode === 'night') {
      grad.addColorStop(0.0, '#0b1528');
      grad.addColorStop(0.46, '#1d3354');
      grad.addColorStop(0.52, '#283d4a');
      grad.addColorStop(1.0, '#10181c');
    } else if (mode === 'sunset') {
      grad.addColorStop(0.0, '#3e3563');
      grad.addColorStop(0.35, '#c96f63');
      grad.addColorStop(0.50, '#ffb076');
      grad.addColorStop(0.55, '#59483e');
      grad.addColorStop(1.0, '#2c2520');
    } else {
      grad.addColorStop(0.0, '#5aa4db');
      grad.addColorStop(0.42, '#bce3f5');
      grad.addColorStop(0.50, '#fff4d6');
      grad.addColorStop(0.55, '#6a8e58');
      grad.addColorStop(1.0, '#3b5234');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Warm sun / moon reflection hotspot for wet roof & metal specular highlights
    const sx = mode === 'sunset' ? w * 0.22 : w * 0.68;
    const sy = mode === 'sunset' ? h * 0.44 : h * 0.24;
    const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, 32);
    sg.addColorStop(0, mode === 'night' ? 'rgba(210,230,255,0.95)' : 'rgba(255,250,230,1.0)');
    sg.addColorStop(0.35, mode === 'sunset' ? 'rgba(255,165,95,0.65)' : 'rgba(255,236,185,0.5)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);
  });
  const equirect = new THREE.CanvasTexture(c);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  if ('SRGBColorSpace' in THREE) equirect.colorSpace = THREE.SRGBColorSpace;
  if (renderer && THREE.PMREMGenerator) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const rt = pmrem.fromEquirectangular(equirect);
    equirect.dispose();
    pmrem.dispose();
    return rt.texture;
  }
  return equirect;
}

/**
 * Optional convenience bundle returning fresh ready-to-use texture instances.
 */
export function createSharedTextures() {
  return {
    grass: makeWatercolorGrassTex(),
    sand: makeSandSeabedTex(),
    cobble: makeCobbleTex(),
    dirt: makeDirtPathTex(),
    roof: makeRoofTileTex(),
    plaster: makePlasterWallTex(),
    stoneWall: makeStoneWallTex(),
    wood: makeWoodPlankTex(),
    pitch: makePitchTex(),
    smokePuff: makeSmokePuffTex(),
    lightGlow: makeLightGlowTex(),
    pbrStone: makePbrSurfacePack('stone'),
    pbrRoof: makePbrSurfacePack('roof'),
    pbrWood: makePbrSurfacePack('wood'),
    pbrPlaster: makePbrSurfacePack('plaster'),
    pbrCobble: makePbrSurfacePack('cobble'),
  };
}
