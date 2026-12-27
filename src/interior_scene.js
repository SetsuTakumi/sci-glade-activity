// Walkable 3D Tiny Glade Cutaway Room Interiors for SCI Glade 2.5D
// Exports buildInteriorScene(THREE, textures) covering all 7 enterable Town buildings.

export const INT_W = 46;
export const INT_H = 32;
export const EXIT_POS = { x: 23, z: 29.0 };
const OFF_X = 6;
const OFF_Z = 2;

const WALL_H = 9.5;
const WALL_T = 1.15;

const WALK_BOUNDS = {
  minX: 2.4,
  maxX: 43.6,
  minZ: 2.6,
  maxZ: 29.8,
};

const NEON_HEX_MAP = {
  cyan: '#22d3ee',
  magenta: '#f43f5e',
  gold: '#fbbf24',
  emerald: '#10b981',
  off: null,
};

const DEFAULT_GARAGE_STYLE = {
  bodyColor: '#e63946',
  neonColor: '#22d3ee',
  sticker: 'stripes',
};

const BUILDING_THEMES = {
  homestead: {
    floorKind: 'wood',
    floorHex: '#9c7149',
    plasterHex: '#f5ebd8',
    dadoHex: '#8d8074',
    timberHex: '#4f3522',
    trimHex: '#6c492d',
    backdropHex: '#1d1815',
    winSkyTop: '#b9dff5',
    winSkyBot: '#fff0c8',
    shaftColor: 0xffe6b0,
    shaftOpacity: 0.13,
    ambientTint: 0xffecd2,
    lightColor: 0xffc882,
    hasChandelier: true,
    rugColor: '#8d3632',
    rugAccent: '#e2c182',
  },
  cafe: {
    floorKind: 'checker',
    floorA: '#f2e6d0',
    floorB: '#bf7c5c',
    groutHex: '#966c54',
    plasterHex: '#f7efe1',
    dadoHex: '#6d8d94',
    timberHex: '#5a3d28',
    trimHex: '#7d593b',
    backdropHex: '#181e21',
    winSkyTop: '#90d8f5',
    winSkyBot: '#fff4cf',
    shaftColor: 0xfff0c2,
    shaftOpacity: 0.15,
    ambientTint: 0xfff3e0,
    lightColor: 0xffd599,
    hasChandelier: false,
  },
  arcade: {
    floorKind: 'arcade_carpet',
    plasterHex: '#332b4f',
    dadoHex: '#231c38',
    timberHex: '#2b1e2e',
    trimHex: '#8f6b46',
    backdropHex: '#110d1b',
    winSkyTop: '#6b4cb5',
    winSkyBot: '#ff71c6',
    shaftColor: 0xb788ff,
    shaftOpacity: 0.11,
    ambientTint: 0xd0bcff,
    lightColor: 0xffa6e8,
    hasChandelier: false,
  },
  garage: {
    floorKind: 'concrete',
    plasterHex: '#cfd4d8',
    dadoHex: '#525b64',
    timberHex: '#2f363f',
    trimHex: '#46505b',
    backdropHex: '#14171c',
    winSkyTop: '#a6c8e0',
    winSkyBot: '#eef5fb',
    shaftColor: 0xdceeff,
    shaftOpacity: 0.12,
    ambientTint: 0xe4eef7,
    lightColor: 0xfff2dc,
    hasChandelier: false,
  },
  blacksmith: {
    floorKind: 'stone',
    floorHex: '#47423e',
    plasterHex: '#928578',
    dadoHex: '#4d4640',
    timberHex: '#36271d',
    trimHex: '#4d3a2c',
    backdropHex: '#14100d',
    winSkyTop: '#d48d59',
    winSkyBot: '#ffb469',
    shaftColor: 0xffb36c,
    shaftOpacity: 0.14,
    ambientTint: 0xffd4ae,
    lightColor: 0xff8b3d,
    hasChandelier: false,
  },
  market: {
    floorKind: 'sandstone',
    plasterHex: '#f6edda',
    dadoHex: '#5f8799',
    timberHex: '#63442a',
    trimHex: '#855c37',
    backdropHex: '#1a1914',
    winSkyTop: '#a8dff7',
    winSkyBot: '#fff0c4',
    shaftColor: 0xffe9b5,
    shaftOpacity: 0.14,
    ambientTint: 0xfff2dc,
    lightColor: 0xffda94,
    hasChandelier: false,
  },
  townhall: {
    floorKind: 'checker',
    floorA: '#f0eadb',
    floorB: '#6a727b',
    groutHex: '#596069',
    plasterHex: '#f3ede0',
    dadoHex: '#563c2c',
    timberHex: '#452f21',
    trimHex: '#b89444',
    backdropHex: '#17141a',
    winSkyTop: '#c4d8f2',
    winSkyBot: '#ffe7aa',
    shaftColor: 0xffe29e,
    shaftOpacity: 0.16,
    ambientTint: 0xfff0d4,
    lightColor: 0xffd685,
    hasChandelier: true,
  },
  ranch: {
    floorKind: 'wood',
    floorHex: '#8a623f',
    plasterHex: '#d9c3a3',
    dadoHex: '#8a372e',
    timberHex: '#4d321e',
    trimHex: '#6b462a',
    backdropHex: '#1a1410',
    winSkyTop: '#b4dcf2',
    winSkyBot: '#fff1c9',
    shaftColor: 0xffe8b5,
    shaftOpacity: 0.16,
    ambientTint: 0xffe8cb,
    lightColor: 0xffcf82,
    hasChandelier: false,
  },
};

// --- Small deterministic helpers ---

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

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
  return null;
}

function wrapTex(T, canvas, { repeatX = 1, repeatY = 1, repeat = false, srgb = true } = {}) {
  if (!canvas) return null;
  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping;
  tex.wrapT = repeat ? T.RepeatWrapping : T.ClampToEdgeWrapping;
  if (repeat) tex.repeat.set(repeatX, repeatY);
  if (srgb && 'SRGBColorSpace' in T) tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function resolveHexColor(val, fallback) {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    const key = val.trim().toLowerCase();
    if (key in NEON_HEX_MAP) return NEON_HEX_MAP[key];
    return val;
  }
  return fallback;
}

function resolveSharedTex(T, textures, fnName, keys, repeatX = 1, repeatY = 1) {
  let tex = null;
  if (textures && typeof textures[fnName] === 'function') {
    tex = textures[fnName]();
  } else if (textures && typeof textures === 'object') {
    for (const k of keys) {
      if (textures[k] && textures[k].isTexture) {
        tex = textures[k].clone();
        tex.needsUpdate = true;
        break;
      }
    }
  }
  if (tex) {
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

// --- Procedural canvas textures (cached per room builder) ---

function createProceduralTexLib(T) {
  const cache = new Map();

  function cached(key, fn) {
    if (cache.has(key)) return cache.get(key);
    const t = fn();
    if (t) cache.set(key, t);
    return t;
  }

  function makeGlowTex(hex = '#ffdca8') {
    return cached(`glow:${hex}`, () => {
      const c = makeCanvas(128, 128);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.22, hex);
      g.addColorStop(0.55, `${hex}55`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeSoftShadowTex() {
    return cached('shadow', () => {
      const c = makeCanvas(128, 128);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
      g.addColorStop(0, 'rgba(20,13,8,0.44)');
      g.addColorStop(0.55, 'rgba(20,13,8,0.20)');
      g.addColorStop(1, 'rgba(20,13,8,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makePlankFloorTex(baseHex = '#9c7149') {
    return cached(`plank:${baseHex}`, () => {
      const c = makeCanvas(512, 512);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const rng = mulberry32(41023);
      ctx.fillStyle = '#3f2c1b';
      ctx.fillRect(0, 0, 512, 512);

      const rows = 8;
      const rh = 512 / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        const splits = 2 + (r % 2);
        const offset = (r % 3) * 86;
        for (let s = 0; s <= splits; s++) {
          const sx = (offset + (s * 512) / splits) % 512;
          const sw = 512 / splits - 3;
          const shade = (rng() - 0.5) * 28;
          ctx.fillStyle = baseHex;
          ctx.fillRect(sx, y + 2, sw, rh - 4);
          if (sx + sw > 512) {
            ctx.fillRect(0, y + 2, sx + sw - 512, rh - 4);
          }
          ctx.fillStyle = shade >= 0
            ? `rgba(255,235,200,${(shade / 240).toFixed(3)})`
            : `rgba(40,22,10,${(-shade / 190).toFixed(3)})`;
          ctx.fillRect(sx, y + 2, sw, rh - 4);
          if (sx + sw > 512) {
            ctx.fillRect(0, y + 2, sx + sw - 512, rh - 4);
          }
          // Subtle grain lines
          ctx.fillStyle = 'rgba(55,34,16,0.09)';
          for (let g = 0; g < 4; g++) {
            const gy = y + 8 + rng() * (rh - 16);
            ctx.fillRect(0, gy, 512, 1.5);
          }
          // Nail dots
          ctx.fillStyle = 'rgba(35,22,12,0.45)';
          ctx.beginPath();
          ctx.arc((sx + 10) % 512, y + 10, 2, 0, Math.PI * 2);
          ctx.arc((sx + 10) % 512, y + rh - 10, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      return wrapTex(T, c, { repeat: true, repeatX: 3.4, repeatY: 2.4, srgb: true });
    });
  }

  function makeCheckerFloorTex(colA, colB, grout, rx = 6, ry = 4.2) {
    return cached(`checker:${colA}:${colB}:${rx}:${ry}`, () => {
      const c = makeCanvas(256, 256);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const rng = mulberry32(82217);
      ctx.fillStyle = grout;
      ctx.fillRect(0, 0, 256, 256);
      const half = 128;
      for (let iy = 0; iy < 2; iy++) {
        for (let ix = 0; ix < 2; ix++) {
          ctx.fillStyle = (ix + iy) % 2 === 0 ? colA : colB;
          ctx.fillRect(ix * half + 3, iy * half + 3, half - 6, half - 6);
          // Soft stone/marble sheen variation
          for (let d = 0; d < 10; d++) {
            const x = ix * half + 8 + rng() * (half - 16);
            const y = iy * half + 8 + rng() * (half - 16);
            const rad = 14 + rng() * 24;
            const g = ctx.createRadialGradient(x, y, 1, x, y, rad);
            g.addColorStop(0, rng() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(25,20,16,0.06)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.fillRect(ix * half + 3, iy * half + 3, half - 6, half - 6);
          }
          // Subtle inner bevel highlight
          ctx.strokeStyle = 'rgba(255,250,240,0.16)';
          ctx.lineWidth = 2;
          ctx.strokeRect(ix * half + 5, iy * half + 5, half - 10, half - 10);
        }
      }
      return wrapTex(T, c, { repeat: true, repeatX: rx, repeatY: ry, srgb: true });
    });
  }

  function makeConcreteFloorTex() {
    return cached('concrete', () => {
      const c = makeCanvas(512, 512);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const rng = mulberry32(99311);
      ctx.fillStyle = '#5c636b';
      ctx.fillRect(0, 0, 512, 512);
      // Soft concrete patches
      for (let i = 0; i < 90; i++) {
        const x = rng() * 512;
        const y = rng() * 512;
        const rad = 20 + rng() * 68;
        const g = ctx.createRadialGradient(x, y, 2, x, y, rad);
        g.addColorStop(0, rng() > 0.45 ? 'rgba(130,140,150,0.16)' : 'rgba(40,46,52,0.16)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 512, 512);
      }
      // Slab joints
      ctx.strokeStyle = 'rgba(32,36,41,0.45)';
      ctx.lineWidth = 4;
      for (let i = 0; i <= 512; i += 256) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
      }
      return wrapTex(T, c, { repeat: true, repeatX: 3.5, repeatY: 2.5, srgb: true });
    });
  }

  function makeHazardStripeTex() {
    return cached('hazard', () => {
      const c = makeCanvas(256, 64);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#24272c';
      ctx.fillRect(0, 0, 256, 64);
      ctx.fillStyle = '#eab308';
      for (let x = -64; x < 320; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 24, 0);
        ctx.lineTo(x + 56, 64);
        ctx.lineTo(x + 32, 64);
        ctx.closePath();
        ctx.fill();
      }
      return wrapTex(T, c, { repeat: true, repeatX: 3, repeatY: 1, srgb: true });
    });
  }

  function makeArcadeCarpetTex() {
    return cached('arcadeCarpet', () => {
      const c = makeCanvas(256, 256);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#211837';
      ctx.fillRect(0, 0, 256, 256);
      // Retro geometric diamond lattice
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.24)';
      ctx.lineWidth = 3;
      for (let y = 0; y < 256; y += 64) {
        for (let x = 0; x < 256; x += 64) {
          ctx.beginPath();
          ctx.moveTo(x + 32, y + 6);
          ctx.lineTo(x + 58, y + 32);
          ctx.lineTo(x + 32, y + 58);
          ctx.lineTo(x + 6, y + 32);
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.beginPath();
          ctx.arc(x + 32, y + 32, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(251, 191, 36, 0.25)';
          ctx.fillRect(x + 2, y + 2, 4, 4);
        }
      }
      return wrapTex(T, c, { repeat: true, repeatX: 5, repeatY: 3.5, srgb: true });
    });
  }

  function makeStoneFloorTex() {
    return cached('stoneFloor', () => {
      const c = makeCanvas(512, 512);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const rng = mulberry32(61433);
      ctx.fillStyle = '#27221f';
      ctx.fillRect(0, 0, 512, 512);
      const rows = 6;
      const rh = 512 / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        const cols = 4;
        const cw = 512 / cols;
        const off = (r % 2) * (cw * 0.5);
        for (let col = -1; col <= cols; col++) {
          const x = col * cw + off;
          const v = 64 + Math.floor(rng() * 34);
          ctx.fillStyle = `rgb(${v + 4},${v},${v - 4})`;
          ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
          ctx.strokeStyle = 'rgba(255,215,180,0.08)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 5, y + 5, cw - 10, rh - 10);
        }
      }
      // Faint soot/ember dust flecks
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = rng() > 0.7 ? 'rgba(255,140,60,0.07)' : 'rgba(20,16,14,0.22)';
        ctx.beginPath();
        ctx.arc(rng() * 512, rng() * 512, 2 + rng() * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      return wrapTex(T, c, { repeat: true, repeatX: 3.5, repeatY: 2.5, srgb: true });
    });
  }

  function makeSandstoneFloorTex() {
    return cached('sandstone', () => {
      const c = makeCanvas(512, 512);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const rng = mulberry32(31957);
      ctx.fillStyle = '#9f8769';
      ctx.fillRect(0, 0, 512, 512);
      const rows = 5;
      const rh = 512 / rows;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        const cols = 4;
        const cw = 512 / cols;
        const off = (r % 2) * 58;
        for (let col = -1; col <= cols; col++) {
          const x = col * cw + off;
          const lum = 185 + Math.floor(rng() * 34);
          ctx.fillStyle = `rgb(${lum + 22},${lum + 4},${lum - 24})`;
          ctx.fillRect(x + 3, y + 3, cw - 6, rh - 6);
          ctx.strokeStyle = 'rgba(255,245,220,0.2)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 5, y + 5, cw - 10, rh - 10);
        }
      }
      return wrapTex(T, c, { repeat: true, repeatX: 3.2, repeatY: 2.2, srgb: true });
    });
  }

  function makeRugTex(primary = '#8d3632', secondary = '#e2c182', inner = '#3c4f5c') {
    return cached(`rug:${primary}:${secondary}:${inner}`, () => {
      const c = makeCanvas(512, 320);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.fillStyle = primary;
      ctx.fillRect(0, 0, 512, 320);
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 14;
      ctx.strokeRect(18, 18, 476, 284);
      ctx.strokeStyle = inner;
      ctx.lineWidth = 6;
      ctx.strokeRect(36, 36, 440, 248);
      ctx.strokeStyle = secondary;
      ctx.lineWidth = 3;
      ctx.strokeRect(48, 48, 416, 224);
      // Central diamond medallion
      ctx.save();
      ctx.translate(256, 160);
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.moveTo(0, -74); ctx.lineTo(118, 0); ctx.lineTo(0, 74); ctx.lineTo(-118, 0);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = secondary; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = secondary;
      ctx.beginPath();
      ctx.moveTo(0, -34); ctx.lineTo(52, 0); ctx.lineTo(0, 34); ctx.lineTo(-52, 0);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = primary;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeLeadedWindowTex(skyTop, skyBot) {
    return cached(`win:${skyTop}:${skyBot}`, () => {
      const c = makeCanvas(192, 256);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, skyTop);
      g.addColorStop(1, skyBot);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 192, 256);
      // Soft sunlight flare disc
      const fg = ctx.createRadialGradient(130, 80, 6, 130, 80, 110);
      fg.addColorStop(0, 'rgba(255,255,240,0.68)');
      fg.addColorStop(1, 'rgba(255,255,240,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, 192, 256);
      // Diamond lead mullions
      ctx.strokeStyle = 'rgba(54,44,38,0.62)';
      ctx.lineWidth = 4;
      for (let i = -256; i < 384; i += 48) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 256, 256); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(i + 256, 0); ctx.lineTo(i, 256); ctx.stroke();
      }
      // Main cross mullions
      ctx.lineWidth = 9;
      ctx.strokeStyle = '#47362b';
      ctx.beginPath(); ctx.moveTo(96, 0); ctx.lineTo(96, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, 128); ctx.lineTo(192, 128); ctx.stroke();
      ctx.strokeRect(4, 4, 184, 248);
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeDoormatTex() {
    return cached('doormat', () => {
      const c = makeCanvas(256, 128);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#754e2c';
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = '#f2c97d';
      ctx.lineWidth = 7;
      ctx.strokeRect(10, 10, 236, 108);
      ctx.strokeStyle = '#4f331c';
      ctx.lineWidth = 2;
      for (let y = 20; y < 110; y += 10) {
        ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(240, y); ctx.stroke();
      }
      ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ffe9b3';
      ctx.fillText('KASABAYA ÇIK', 128, 66);
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeBadgeTex(label, bg = 'rgba(34,25,18,0.88)', border = '#f2c97d', color = '#fff2ce') {
    return cached(`badge:${label}:${bg}`, () => {
      const c = makeCanvas(320, 76);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.clearRect(0, 0, 320, 76);
      ctx.fillStyle = bg;
      ctx.strokeStyle = border;
      ctx.lineWidth = 4;
      const r = 18;
      ctx.beginPath();
      ctx.moveTo(r + 6, 8);
      ctx.lineTo(314 - r, 8);
      ctx.quadraticCurveTo(314, 8, 314, 8 + r);
      ctx.lineTo(314, 68 - r);
      ctx.quadraticCurveTo(314, 68, 314 - r, 68);
      ctx.lineTo(r + 6, 68);
      ctx.quadraticCurveTo(6, 68, 6, 68 - r);
      ctx.lineTo(6, 8 + r);
      ctx.quadraticCurveTo(6, 8, r + 6, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.font = 'bold 26px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(label, 160, 40);
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeSignTex(title, sub = '', bg = '#272a2e', border = '#d4aa5b', textHex = '#fff3d4') {
    return cached(`sign:${title}:${sub}:${bg}`, () => {
      const c = makeCanvas(512, 192);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 192);
      ctx.strokeStyle = border;
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 176);
      ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = textHex;
      ctx.fillText(title, 256, sub ? 74 : 96);
      if (sub) {
        ctx.font = '600 26px "Segoe UI", system-ui, sans-serif';
        ctx.fillStyle = border;
        ctx.fillText(sub, 256, 132);
      }
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeChalkboardMenuTex() {
    return cached('cafeMenu', () => {
      const c = makeCanvas(512, 256);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#24302d';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#d7b98c';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 496, 240);
      ctx.font = 'bold 34px "Georgia", serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f8e5b8';
      ctx.fillText('☕ SAHİL KAFESİ', 256, 52);
      ctx.strokeStyle = 'rgba(248,229,184,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(54, 72); ctx.lineTo(458, 72); ctx.stroke();
      ctx.font = '24px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#f1f5f0';
      const items = [
        ['Espresso', '35 ₺'],
        ['Vanilya Latte', '55 ₺'],
        ['Tereyağlı Kruvasan', '45 ₺'],
        ['Taze Limonata', '40 ₺'],
      ];
      items.forEach(([name, price], i) => {
        const y = 110 + i * 34;
        ctx.fillText(name, 48, y);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#f5ca7a';
        ctx.fillText(price, 464, y);
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f1f5f0';
      });
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeBlackjackFeltTex() {
    return cached('bjFelt', () => {
      const c = makeCanvas(512, 320);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const g = ctx.createRadialGradient(256, 110, 20, 256, 160, 280);
      g.addColorStop(0, '#1f7a4c');
      g.addColorStop(1, '#0e4529');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 320);
      ctx.strokeStyle = '#e7c96d';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(256, 70, 190, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.stroke();
      ctx.font = 'bold 26px "Georgia", serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f5dd8b';
      ctx.fillText('BLACKJACK PAYS 3 TO 2', 256, 138);
      ctx.font = '18px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillText('DEALER STANDS ON 17', 256, 170);
      // 3 betting circles
      for (const cx of [136, 256, 376]) {
        ctx.strokeStyle = '#f4d36e';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(cx, 240, 28, 0, Math.PI * 2); ctx.stroke();
      }
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeRouletteFeltTex() {
    return cached('rouletteFelt', () => {
      const c = makeCanvas(512, 256);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#145a36';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#ecd078';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 22, 476, 212);
      // 0 green slot
      ctx.fillStyle = '#198754';
      ctx.fillRect(24, 30, 50, 196);
      ctx.strokeRect(24, 30, 50, 196);
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff'; ctx.fillText('0', 49, 128);
      // Grid of numbers
      const cols = 10;
      const cw = 41;
      const ch = 64;
      for (let col = 0; col < cols; col++) {
        for (let row = 0; row < 3; row++) {
          const n = col * 3 + (3 - row);
          const x = 78 + col * cw;
          const y = 32 + row * ch;
          const isRed = (n % 2 === 1 && (n < 11 || n > 18)) || (n % 2 === 0 && n > 10 && n < 19);
          ctx.fillStyle = isRed ? '#b62b31' : '#1b1d22';
          ctx.fillRect(x, y, cw - 2, ch - 2);
          ctx.strokeStyle = '#ebd17c';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, cw - 2, ch - 2);
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText(String(n), x + cw * 0.48, y + ch * 0.5);
        }
      }
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeSlotScreenTex(themeHex, syms) {
    return cached(`slot:${themeHex}:${syms.join('')}`, () => {
      const c = makeCanvas(256, 160);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#100c1a';
      ctx.fillRect(0, 0, 256, 160);
      ctx.strokeStyle = themeHex;
      ctx.lineWidth = 6;
      ctx.strokeRect(6, 6, 244, 148);
      for (let i = 0; i < 3; i++) {
        const x = 18 + i * 76;
        ctx.fillStyle = '#fdf8ef';
        ctx.fillRect(x, 24, 68, 112);
        ctx.strokeStyle = '#2d2336';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, 24, 68, 112);
        ctx.font = 'bold 42px "Segoe UI Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#1a1520';
        ctx.fillText(syms[i % syms.length], x + 34, 82);
      }
      // Payline laser
      ctx.strokeStyle = themeHex;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(10, 80); ctx.lineTo(246, 80); ctx.stroke();
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeBannerTex(bgHex = '#6c2544', goldHex = '#e6c064') {
    return cached(`banner:${bgHex}:${goldHex}`, () => {
      const c = makeCanvas(192, 420);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 192, 420);
      // Gold trim border
      ctx.strokeStyle = goldHex;
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, 168, 396);
      // Subtle crest medallion
      ctx.fillStyle = goldHex;
      ctx.beginPath();
      ctx.arc(96, 150, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = bgHex;
      ctx.beginPath();
      ctx.arc(96, 150, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = goldHex;
      ctx.font = 'bold 34px "Georgia", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SCI', 96, 152);
      // Chevron ornamental lines
      ctx.strokeStyle = goldHex;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(46, 250); ctx.lineTo(96, 290); ctx.lineTo(146, 250); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(46, 290); ctx.lineTo(96, 330); ctx.lineTo(146, 290); ctx.stroke();
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeQuiltTex() {
    return cached('quilt', () => {
      const c = makeCanvas(256, 256);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const cols = ['#b85046', '#e6c9a2', '#52807a', '#d98f58'];
      const s = 64;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = cols[(x + y) % cols.length];
          ctx.fillRect(x * s, y * s, s, s);
          ctx.strokeStyle = 'rgba(255,244,225,0.48)';
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 2;
          ctx.strokeRect(x * s + 5, y * s + 5, s - 10, s - 10);
        }
      }
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makePaintingTex() {
    return cached('painting', () => {
      const c = makeCanvas(256, 160);
      if (!c) return null;
      const ctx = c.getContext('2d');
      const g = ctx.createLinearGradient(0, 0, 0, 100);
      g.addColorStop(0, '#7ab4d8');
      g.addColorStop(1, '#f7d8a3');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 256, 160);
      ctx.fillStyle = '#fff5d4';
      ctx.beginPath(); ctx.arc(190, 48, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6f8f65';
      ctx.beginPath(); ctx.moveTo(0, 118); ctx.quadraticCurveTo(70, 62, 160, 112); ctx.lineTo(256, 86); ctx.lineTo(256, 160); ctx.lineTo(0, 160); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#4e754a';
      ctx.beginPath(); ctx.moveTo(0, 134); ctx.quadraticCurveTo(110, 96, 256, 132); ctx.lineTo(256, 160); ctx.lineTo(0, 160); ctx.closePath(); ctx.fill();
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeDynoScreenTex() {
    return cached('dynoScreen', () => {
      const c = makeCanvas(256, 160);
      if (!c) return null;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0e1722';
      ctx.fillRect(0, 0, 256, 160);
      ctx.strokeStyle = 'rgba(56,189,248,0.22)';
      ctx.lineWidth = 1;
      for (let x = 24; x < 248; x += 28) { ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, 140); ctx.stroke(); }
      for (let y = 20; y < 144; y += 24) { ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(244, y); ctx.stroke(); }
      // HP curve
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(20, 132); ctx.quadraticCurveTo(120, 88, 224, 30); ctx.stroke();
      // Torque curve
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(20, 120); ctx.quadraticCurveTo(125, 42, 232, 82); ctx.stroke();
      ctx.font = 'bold 16px monospace';
      ctx.fillStyle = '#22d3ee'; ctx.fillText('HP 680', 22, 24);
      ctx.fillStyle = '#fb923c'; ctx.fillText('DYNO OK', 156, 24);
      return wrapTex(T, c, { repeat: false, srgb: true });
    });
  }

  function makeCarDecalCanvas(sticker) {
    const c = makeCanvas(256, 256);
    if (!c) return null;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);
    if (sticker === 'stripes') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(88, 0, 30, 256);
      ctx.fillRect(138, 0, 30, 256);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(80, 0, 5, 256);
      ctx.fillRect(171, 0, 5, 256);
    } else if (sticker === 'flame') {
      const g = ctx.createLinearGradient(0, 20, 0, 240);
      g.addColorStop(0, '#fef08a');
      g.addColorStop(0.45, '#f97316');
      g.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = g;
      for (const bx of [68, 128, 188]) {
        ctx.beginPath();
        ctx.moveTo(bx - 24, 240);
        ctx.quadraticCurveTo(bx - 16, 110, bx, 26);
        ctx.quadraticCurveTo(bx + 18, 120, bx + 24, 240);
        ctx.closePath();
        ctx.fill();
      }
    } else if (sticker === 'star') {
      ctx.save();
      ctx.translate(128, 128);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const rad = i % 2 === 0 ? 74 : 30;
        if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
      }
      ctx.closePath();
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();
    } else if (sticker === 'num07') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(128, 128, 72, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 8; ctx.stroke();
      ctx.font = 'bold 84px "Segoe UI", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#111827';
      ctx.fillText('07', 128, 134);
    }
    return c;
  }

  return {
    makeGlowTex,
    makeSoftShadowTex,
    makePlankFloorTex,
    makeCheckerFloorTex,
    makeConcreteFloorTex,
    makeHazardStripeTex,
    makeArcadeCarpetTex,
    makeStoneFloorTex,
    makeSandstoneFloorTex,
    makeRugTex,
    makeLeadedWindowTex,
    makeDoormatTex,
    makeBadgeTex,
    makeSignTex,
    makeChalkboardMenuTex,
    makeBlackjackFeltTex,
    makeRouletteFeltTex,
    makeSlotScreenTex,
    makeBannerTex,
    makeQuiltTex,
    makePaintingTex,
    makeDynoScreenTex,
    makeCarDecalCanvas,
    disposeAll() {
      for (const tex of cache.values()) {
        try { tex.dispose?.(); } catch {}
      }
      cache.clear();
    },
  };
}

// --- Main builder ---

export function buildInteriorScene(THREE, textures = {}) {
  const root = new THREE.Group();
  root.name = 'interior_scene_root';

  const roomGroup = new THREE.Group();
  roomGroup.name = 'interior_room_group';
  root.add(roomGroup);

  const texLib = createProceduralTexLib(THREE);
  const softShadowTex = texLib.makeSoftShadowTex();
  const warmGlowTex = (textures?.makeLightGlowTex ? textures.makeLightGlowTex('#ffdca8') : null) || texLib.makeGlowTex('#ffdca8');
  const fireGlowTex = (textures?.makeLightGlowTex ? textures.makeLightGlowTex('#ff7b33') : null) || texLib.makeGlowTex('#ff7b33');
  const coolGlowTex = (textures?.makeLightGlowTex ? textures.makeLightGlowTex('#6ee7ff') : null) || texLib.makeGlowTex('#6ee7ff');
  const pinkGlowTex = (textures?.makeLightGlowTex ? textures.makeLightGlowTex('#f472b6') : null) || texLib.makeGlowTex('#f472b6');

  // Shared state updated on each configureInterior()
  let activeBuildingId = 'homestead';
  let currentGarageStyle = { ...DEFAULT_GARAGE_STYLE };
  let colliders = [];
  let interactables = [];
  let seats = [];
  let animState = {
    flames: [],
    sparks: [],
    lanterns: [],
    dustMotes: [],
    slotBulbs: [],
    slotScreens: [],
    rouletteWheel: null,
    rouletteBallPivot: null,
    exitRingMat: null,
    exitBadge: null,
    neonStrips: [],
    carRefs: null,
    garageBeaconMat: null,
  };

  // --- Geometry / Material helpers (tracked per rebuild) ---
  let roomDisposables = [];

  function trackGeo(g) {
    roomDisposables.push(g);
    return g;
  }
  function trackMat(m) {
    roomDisposables.push(m);
    return m;
  }
  function cleanMatOpts(opts) {
    if (opts && 'map' in opts && !opts.map) {
      const copy = { ...opts };
      delete copy.map;
      return copy;
    }
    return opts;
  }
  function stdMat(opts) {
    return trackMat(new THREE.MeshStandardMaterial(cleanMatOpts(opts)));
  }
  function basicMat(opts) {
    return trackMat(new THREE.MeshBasicMaterial(cleanMatOpts(opts)));
  }
  function makeBox(w, h, d, mat, x = 0, y = 0, z = 0, cast = true, recv = true) {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    return m;
  }
  function makeCyl(rt, rb, h, seg, mat, x = 0, y = 0, z = 0, cast = true, recv = true) {
    const m = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rt, rb, h, seg)), mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = recv;
    return m;
  }
  function addShadowDisc(parent, x, z, rx, rz = rx, opacity = 0.55) {
    if (!softShadowTex) return null;
    const mat = basicMat({
      map: softShadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const m = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(rx * 2, rz * 2)), mat);
    m.rotation.x = -Math.PI * 0.5;
    m.position.set(x, 0.025, z);
    parent.add(m);
    return m;
  }
  function addCollider(minX, maxX, minZ, maxZ) {
    colliders.push({ minX, maxX, minZ, maxZ });
  }
  function addInteractable(item) {
    interactables.push(item);
  }
  function addSeat(seat) {
    seats.push(seat);
  }

  function clearRoom() {
    if (animState.carRefs?.decalTex) {
      try { animState.carRefs.decalTex.dispose?.(); } catch {}
      animState.carRefs.decalTex = null;
    }
    while (roomGroup.children.length > 0) {
      roomGroup.remove(roomGroup.children[0]);
    }
    for (const d of roomDisposables) {
      try { d.dispose?.(); } catch {}
    }
    roomDisposables = [];
    colliders = [];
    interactables = [];
    seats = [];
    animState = {
      flames: [],
      sparks: [],
      lanterns: [],
      dustMotes: [],
      slotBulbs: [],
      slotScreens: [],
      rouletteWheel: null,
      rouletteBallPivot: null,
      exitRingMat: null,
      exitBadge: null,
      neonStrips: [],
      carRefs: null,
      garageBeaconMat: null,
    };
  }

  // --- Shared Tiny Glade architectural elements ---

  function addWindowAndShaft(parent, { x, y, z, side = 'back', w = 3.8, h = 4.4, theme }) {
    const winGroup = new THREE.Group();
    winGroup.position.set(x, y, z);
    if (side === 'left') winGroup.rotation.y = Math.PI * 0.5;
    else if (side === 'right') winGroup.rotation.y = -Math.PI * 0.5;

    const frameMat = stdMat({ color: theme.timberHex, roughness: 0.78 });
    const sillMat = stdMat({ color: '#c8bfb1', roughness: 0.85 });
    const glassTex = texLib.makeLeadedWindowTex(theme.winSkyTop, theme.winSkyBot);
    const glassMat = basicMat({
      map: glassTex || undefined,
      color: glassTex ? 0xffffff : theme.winSkyBot,
    });

    // Recessed pane
    const pane = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(w, h)), glassMat);
    pane.position.z = 0.08;
    winGroup.add(pane);

    // Timber outer frame + stone sill
    winGroup.add(makeBox(w + 0.48, 0.28, 0.36, frameMat, 0, h * 0.5 + 0.1, 0.14, true, false));
    winGroup.add(makeBox(0.28, h + 0.3, 0.34, frameMat, -w * 0.5 - 0.12, 0, 0.14, true, false));
    winGroup.add(makeBox(0.28, h + 0.3, 0.34, frameMat, w * 0.5 + 0.12, 0, 0.14, true, false));
    winGroup.add(makeBox(w + 0.72, 0.32, 0.62, sillMat, 0, -h * 0.5 - 0.12, 0.24, true, true));
    // Soft arch cap
    const arch = makeBox(w + 0.2, 0.34, 0.26, sillMat, 0, h * 0.5 + 0.38, 0.1, false, false);
    winGroup.add(arch);

    parent.add(winGroup);

    // Soft translucent diagonal light shaft streaming onto interior floor
    const shaftMat = basicMat({
      color: theme.shaftColor,
      transparent: true,
      opacity: theme.shaftOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const shaftLen = 9.5;
    const shaftGeo = trackGeo(new THREE.PlaneGeometry(w * 0.96, shaftLen));
    const shaft = new THREE.Mesh(shaftGeo, shaftMat);
    if (side === 'back') {
      shaft.position.set(x, y - 2.6, z + 3.4);
      shaft.rotation.x = -0.68;
    } else if (side === 'left') {
      shaft.position.set(x + 3.6, y - 2.6, z);
      shaft.rotation.y = Math.PI * 0.5;
      shaft.rotation.x = -0.62;
    } else {
      shaft.position.set(x - 3.6, y - 2.6, z);
      shaft.rotation.y = -Math.PI * 0.5;
      shaft.rotation.x = -0.62;
    }
    parent.add(shaft);

    // Subtle floating dust motes inside the shaft
    const moteMat = basicMat({ color: theme.shaftColor, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 6, 5)), moteMat);
      const bx = shaft.position.x + (i - 1.5) * 0.7;
      const by = 1.6 + i * 1.1;
      const bz = shaft.position.z + ((i % 2) * 1.1 - 0.55);
      m.position.set(bx, by, bz);
      parent.add(m);
      animState.dustMotes.push({ mesh: m, bx, by, bz, phase: x * 0.4 + z * 0.3 + i * 1.7 });
    }
  }

  function addHangingLantern(parent, x, y, z, colorHex = 0xffcb7a, ropeLen = 2.2, scale = 1.0, addPt = false) {
    const g = new THREE.Group();
    g.position.set(x, y, z);

    const ironMat = stdMat({ color: '#2b2d30', roughness: 0.45, metalness: 0.75 });
    const glassMat = basicMat({ color: colorHex });
    // Chain / cord
    g.add(makeCyl(0.04, 0.04, ropeLen, 6, ironMat, 0, ropeLen * 0.5 + 0.25, 0, false, false));
    // Cap & bottom collar
    g.add(makeCyl(0.18 * scale, 0.44 * scale, 0.22 * scale, 8, ironMat, 0, 0.34 * scale, 0, false, false));
    g.add(makeCyl(0.28 * scale, 0.22 * scale, 0.14 * scale, 8, ironMat, 0, -0.34 * scale, 0, false, false));
    // Glowing bulb core
    const bulb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.26 * scale, 0.22 * scale, 0.56 * scale, 8)), glassMat);
    g.add(bulb);

    // Glow halo sprite
    const haloMat = new THREE.SpriteMaterial({
      map: colorHex === 0xf472b6 ? pinkGlowTex : colorHex === 0x22d3ee ? coolGlowTex : warmGlowTex,
      color: colorHex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    trackMat(haloMat);
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(2.8 * scale, 2.8 * scale, 1);
    g.add(halo);

    let pt = null;
    if (addPt) {
      pt = new THREE.PointLight(colorHex, 1.35, 16, 1.6);
      pt.position.set(0, -0.3, 0);
      g.add(pt);
    }

    parent.add(g);
    animState.lanterns.push({
      haloMat,
      pointLight: pt,
      baseIntensity: pt ? pt.intensity : 0,
      baseOpacity: 0.58,
      phase: x * 0.71 + z * 0.43,
      group: g,
    });
    return g;
  }

  function addChandelier(parent, x, y, z, goldColor = '#b89444') {
    const ch = new THREE.Group();
    ch.position.set(x, y, z);
    const metalMat = stdMat({ color: goldColor, roughness: 0.36, metalness: 0.72 });
    const waxMat = stdMat({ color: '#faf1dd', roughness: 0.8 });
    const flameMat = basicMat({ color: 0xffd166 });

    ch.add(makeCyl(0.06, 0.06, 2.6, 6, metalMat, 0, 1.4, 0, false, false));
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.65, 0.09, 8, 24)), metalMat);
    ring.rotation.x = Math.PI * 0.5;
    ch.add(ring);

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const rx = Math.cos(a) * 1.65;
      const rz = Math.sin(a) * 1.65;
      const spoke = makeBox(1.65, 0.06, 0.06, metalMat, rx * 0.5, 0.3, rz * 0.5, false, false);
      spoke.rotation.y = -a;
      ch.add(spoke);
      ch.add(makeCyl(0.08, 0.09, 0.38, 6, waxMat, rx, 0.25, rz, false, false));
      const fl = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.08, 0.24, 6)), flameMat);
      fl.position.set(rx, 0.54, rz);
      ch.add(fl);
      animState.flames.push({ mesh: fl, baseY: 0.54, baseSy: 1.0, phase: i * 1.3 + x });
    }

    const pt = new THREE.PointLight(0xffcb80, 1.65, 22, 1.4);
    pt.position.set(0, -0.35, 0);
    ch.add(pt);
    animState.lanterns.push({
      haloMat: null,
      pointLight: pt,
      baseIntensity: 1.65,
      baseOpacity: 0,
      phase: 1.2,
      group: ch,
    });
    parent.add(ch);
  }

  function addFlameCluster(parent, x, y, z, scale = 1.0, lightIntensity = 2.6, lightDist = 18) {
    const fg = new THREE.Group();
    fg.position.set(x, y, z);

    const layers = [
      { col: 0xff5a1f, r: 0.65, h: 1.55, ox: 0, oz: 0 },
      { col: 0xff922b, r: 0.45, h: 1.35, ox: -0.25, oz: 0.1 },
      { col: 0xffb347, r: 0.38, h: 1.25, ox: 0.28, oz: -0.08 },
      { col: 0xffe066, r: 0.28, h: 0.92, ox: 0.0, oz: 0.06 },
    ];
    layers.forEach((L, idx) => {
      const m = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(L.r * scale, L.h * scale, 7)),
        basicMat({ color: L.col, transparent: true, opacity: idx === 0 ? 0.85 : 0.92 })
      );
      const baseY = (L.h * scale) * 0.45;
      m.position.set(L.ox * scale, baseY, L.oz * scale);
      fg.add(m);
      animState.flames.push({ mesh: m, baseY, baseSy: 1.0, phase: idx * 1.4 + x });
    });

    // Warm glow sprite
    const haloMat = new THREE.SpriteMaterial({
      map: fireGlowTex,
      color: 0xff8b3d,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    trackMat(haloMat);
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.9 * scale, 0.15);
    halo.scale.set(4.2 * scale, 3.6 * scale, 1);
    fg.add(halo);

    // Rising embers/sparks
    const sparkMat = basicMat({ color: 0xffd166 });
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08 * scale, 0.08 * scale, 0.08 * scale)), sparkMat);
      sp.position.set((i - 2.5) * 0.18 * scale, 0.4, (i % 2 - 0.5) * 0.2 * scale);
      fg.add(sp);
      animState.sparks.push({
        mesh: sp,
        ox: (i - 2.5) * 0.22 * scale,
        oz: ((i % 3) - 1) * 0.16 * scale,
        speed: 0.9 + (i % 3) * 0.35,
        maxH: 2.8 * scale,
        phase: i * 0.9,
      });
    }

    const pt = new THREE.PointLight(0xff8a3c, lightIntensity, lightDist, 1.45);
    pt.position.set(0, 1.15 * scale, 0.9);
    fg.add(pt);
    animState.lanterns.push({
      haloMat,
      pointLight: pt,
      baseIntensity: lightIntensity,
      baseOpacity: 0.62,
      phase: x * 0.5,
      group: null,
    });

    parent.add(fg);
  }

  function addPottedPlant(parent, x, z, scale = 1.0) {
    const pg = new THREE.Group();
    pg.position.set(x, 0, z);
    const potMat = stdMat({ color: '#b86843', roughness: 0.85 });
    const soilMat = stdMat({ color: '#3b2b20', roughness: 0.95 });
    const leafMat1 = stdMat({ color: '#3e7a48', roughness: 0.72 });
    const leafMat2 = stdMat({ color: '#58995a', roughness: 0.7 });
    const stemMat = stdMat({ color: '#3f5f35', roughness: 0.82 });

    addShadowDisc(parent, x, z, 0.88 * scale, 0.88 * scale, 0.48);
    pg.add(makeCyl(0.62 * scale, 0.44 * scale, 0.92 * scale, 10, potMat, 0, 0.46 * scale, 0));
    pg.add(makeCyl(0.68 * scale, 0.64 * scale, 0.18 * scale, 10, potMat, 0, 0.88 * scale, 0));
    pg.add(makeCyl(0.56 * scale, 0.56 * scale, 0.06 * scale, 10, soilMat, 0, 0.91 * scale, 0, false, true));

    // Clustered organic leaves
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + x * 0.3;
      const stem = makeCyl(0.04 * scale, 0.05 * scale, (1.1 + (i % 2) * 0.35) * scale, 5, stemMat, Math.cos(a) * 0.16 * scale, 1.38 * scale, Math.sin(a) * 0.16 * scale, false, false);
      stem.rotation.z = -Math.cos(a) * 0.28;
      stem.rotation.x = Math.sin(a) * 0.28;
      pg.add(stem);

      const leaf = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.42 * scale, 1)),
        i % 2 === 0 ? leafMat1 : leafMat2
      );
      leaf.scale.set(1.15, 0.68, 0.95);
      leaf.position.set(Math.cos(a) * 0.44 * scale, (1.82 + (i % 2) * 0.36) * scale, Math.sin(a) * 0.44 * scale);
      leaf.castShadow = true;
      pg.add(leaf);
    }
    const crown = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.5 * scale, 1)), leafMat2);
    crown.position.set(0, 2.3 * scale, 0);
    crown.castShadow = true;
    pg.add(crown);
    parent.add(pg);
  }

  function addBookshelf(parent, x, z, w = 3.8, h = 5.4, rotY = 0) {
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);
    bg.rotation.y = rotY;
    const oakMat = stdMat({ color: '#5c3d26', roughness: 0.78 });
    const backMat = stdMat({ color: '#3b2617', roughness: 0.88 });
    const bookColors = ['#a63a3a', '#355c7d', '#5c7c4e', '#c89b3c', '#6b4c7a', '#b8643a', '#d8cbb4'];

    bg.add(makeBox(w, h, 0.16, backMat, 0, h * 0.5, -0.45));
    bg.add(makeBox(0.22, h, 1.0, oakMat, -w * 0.5 + 0.11, h * 0.5, 0));
    bg.add(makeBox(0.22, h, 1.0, oakMat, w * 0.5 - 0.11, h * 0.5, 0));
    bg.add(makeBox(w + 0.32, 0.28, 1.22, oakMat, 0, h, 0.08));

    const shelves = 4;
    const rng = mulberry32(Math.floor(x * 91 + z * 37));
    for (let s = 0; s < shelves; s++) {
      const sy = 0.7 + s * 1.15;
      bg.add(makeBox(w - 0.2, 0.14, 0.96, oakMat, 0, sy, 0));
      let bx = -w * 0.5 + 0.42;
      while (bx < w * 0.5 - 0.55) {
        const bw = 0.18 + rng() * 0.14;
        const bh = 0.62 + rng() * 0.28;
        const col = bookColors[Math.floor(rng() * bookColors.length)];
        const bMat = stdMat({ color: col, roughness: 0.78 });
        const bk = makeBox(bw, bh, 0.62, bMat, bx, sy + 0.07 + bh * 0.5, 0.06, false, true);
        if (rng() > 0.85) bk.rotation.z = (rng() - 0.5) * 0.18;
        bg.add(bk);
        bx += bw + 0.04;
      }
    }
    parent.add(bg);
  }

  function addChair(parent, x, z, lookX, lookZ, style = 'cafe', seatId = '') {
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = Math.atan2(lookX - x, lookZ - z);

    addShadowDisc(parent, x, z, style === 'armchair' ? 1.15 : 0.72, style === 'armchair' ? 1.1 : 0.72, 0.45);

    if (style === 'armchair') {
      const woodMat = stdMat({ color: '#4d331f', roughness: 0.78 });
      const fabMat = stdMat({ color: '#9c4338', roughness: 0.88 });
      const cushMat = stdMat({ color: '#d4a373', roughness: 0.9 });
      // Turned legs
      for (const lx of [-0.72, 0.72]) {
        for (const lz of [-0.62, 0.62]) {
          cg.add(makeCyl(0.09, 0.07, 0.36, 6, woodMat, lx, 0.18, lz));
        }
      }
      // Deep plush seat base + cushion
      cg.add(makeBox(1.72, 0.46, 1.56, fabMat, 0, 0.52, 0));
      cg.add(makeBox(1.36, 0.24, 1.24, cushMat, 0, 0.82, 0.06));
      // Rolled arms
      cg.add(makeBox(0.32, 0.72, 1.56, fabMat, -0.82, 0.9, 0));
      cg.add(makeBox(0.32, 0.72, 1.56, fabMat, 0.82, 0.9, 0));
      // Wingback backrest
      cg.add(makeBox(1.82, 1.38, 0.34, fabMat, 0, 1.34, -0.66));
      cg.add(makeBox(0.28, 0.64, 0.54, fabMat, -0.78, 1.48, -0.36));
      cg.add(makeBox(0.28, 0.64, 0.54, fabMat, 0.78, 1.48, -0.36));
      // Cozy throw pillow
      const pil = makeBox(0.76, 0.52, 0.22, stdMat({ color: '#f0dfbe', roughness: 0.9 }), 0.16, 1.15, -0.38);
      pil.rotation.x = -0.24;
      pil.rotation.z = 0.12;
      cg.add(pil);
      addSeat({ id: seatId, x, y: 0.74, z, lookX, lookZ, kind: 'armchair', label: '🪑 Koltuğa Otur' });
    } else {
      const woodMat = stdMat({ color: '#6b472a', roughness: 0.75 });
      const cushMat = stdMat({ color: '#5c8f7d', roughness: 0.84 });
      for (const lx of [-0.42, 0.42]) {
        for (const lz of [-0.4, 0.4]) {
          cg.add(makeCyl(0.055, 0.045, 0.72, 6, woodMat, lx, 0.36, lz));
        }
      }
      cg.add(makeCyl(0.54, 0.52, 0.1, 14, woodMat, 0, 0.72, 0));
      cg.add(makeCyl(0.46, 0.48, 0.09, 14, cushMat, 0, 0.8, 0));
      // Bentwood curved backrest posts + rail
      cg.add(makeCyl(0.05, 0.05, 0.98, 6, woodMat, -0.38, 1.2, -0.4));
      cg.add(makeCyl(0.05, 0.05, 0.98, 6, woodMat, 0.38, 1.2, -0.4));
      cg.add(makeBox(0.92, 0.24, 0.1, woodMat, 0, 1.62, -0.42));
      cg.add(makeBox(0.76, 0.12, 0.08, woodMat, 0, 1.25, -0.42));
      addSeat({ id: seatId, x, y: 0.76, z, lookX, lookZ, kind: 'cafe_chair', label: '🪑 Sandalyeye Otur' });
    }
    parent.add(cg);
    return cg;
  }

  function addStackedTires(parent, x, z, count = 3) {
    const tireMat = stdMat({ color: '#1b1d22', roughness: 0.9 });
    const geo = trackGeo(new THREE.TorusGeometry(0.56, 0.24, 8, 16));
    geo.rotateX(Math.PI * 0.5);
    addShadowDisc(parent, x, z, 0.9, 0.9, 0.5);
    for (let i = 0; i < count; i++) {
      const t = new THREE.Mesh(geo, tireMat);
      t.position.set(x + (i % 2) * 0.06, 0.22 + i * 0.42, z - (i % 2) * 0.05);
      t.castShadow = true;
      t.receiveShadow = true;
      parent.add(t);
    }
  }

  function addOilDrum(parent, x, z, colorHex) {
    const dMat = stdMat({ color: colorHex, roughness: 0.48, metalness: 0.35 });
    const ribMat = stdMat({ color: '#2b3036', roughness: 0.4, metalness: 0.65 });
    addShadowDisc(parent, x, z, 0.72, 0.72, 0.48);
    parent.add(makeCyl(0.56, 0.56, 1.62, 14, dMat, x, 0.81, z));
    for (const ry of [0.46, 1.16]) {
      const rib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.57, 0.04, 6, 16)), ribMat);
      rib.rotation.x = Math.PI * 0.5;
      rib.position.set(x, ry, z);
      parent.add(rib);
    }
  }

  // --- Build base cutaway room shell ---

  function buildRoomShell(theme, buildingId) {
    // Cozy surrounding cutaway diorama plinth skirt
    const skirtMat = stdMat({ color: theme.backdropHex, roughness: 0.96, metalness: 0.02 });
    const plinth = makeBox(INT_W + 2.4, 1.8, INT_H + 2.4, skirtMat, INT_W * 0.5, -0.95, INT_H * 0.5, false, true);
    roomGroup.add(plinth);

    // Subtle stone beveled foundation rim
    const foundMat = stdMat({ color: theme.dadoHex, roughness: 0.92 });
    roomGroup.add(makeBox(INT_W + 0.9, 0.42, INT_H + 0.9, foundMat, INT_W * 0.5, -0.18, INT_H * 0.5, false, true));

    // Floor surface per building
    let floorTex = null;
    if (theme.floorKind === 'wood') {
      floorTex = texLib.makePlankFloorTex(theme.floorHex);
    } else if (theme.floorKind === 'checker') {
      floorTex = texLib.makeCheckerFloorTex(theme.floorA, theme.floorB, theme.groutHex, 7, 5);
    } else if (theme.floorKind === 'arcade_carpet') {
      floorTex = texLib.makeArcadeCarpetTex();
    } else if (theme.floorKind === 'concrete') {
      floorTex = texLib.makeConcreteFloorTex();
    } else if (theme.floorKind === 'stone') {
      floorTex = texLib.makeStoneFloorTex();
    } else if (theme.floorKind === 'sandstone') {
      floorTex = texLib.makeSandstoneFloorTex();
    }
    const floorMat = stdMat({
      map: floorTex || undefined,
      color: floorTex ? 0xffffff : (theme.floorHex || '#9c7149'),
      roughness: theme.floorKind === 'checker' ? 0.55 : theme.floorKind === 'concrete' ? 0.72 : 0.86,
      metalness: theme.floorKind === 'checker' ? 0.08 : 0.02,
    });
    const floor = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(INT_W, INT_H)), floorMat);
    floor.rotation.x = -Math.PI * 0.5;
    floor.position.set(INT_W * 0.5, 0, INT_H * 0.5);
    floor.receiveShadow = true;
    roomGroup.add(floor);

    // Sculpted stone & half-timber wall materials
    const plasterTex = resolveSharedTex(THREE, textures, 'makePlasterWallTex', ['plaster'], 4, 2);
    const stoneTex = resolveSharedTex(THREE, textures, 'makeStoneWallTex', ['stoneWall'], 4, 1.2);
    const plasterMat = stdMat({
      map: plasterTex || undefined,
      color: theme.plasterHex,
      roughness: 0.9,
    });
    const dadoMat = stdMat({
      map: stoneTex || undefined,
      color: theme.dadoHex,
      roughness: 0.88,
    });
    const timberMat = stdMat({ color: theme.timberHex, roughness: 0.78 });
    const trimMat = stdMat({ color: theme.trimHex, roughness: 0.72 });
    const capStoneMat = stdMat({ color: '#c4bcae', roughness: 0.86 });

    const dadoH = 2.45;
    const upperH = WALL_H - dadoH;

    // Back wall (z = 0..WALL_T)
    roomGroup.add(makeBox(INT_W, dadoH, WALL_T, dadoMat, INT_W * 0.5, dadoH * 0.5, WALL_T * 0.5));
    roomGroup.add(makeBox(INT_W, upperH, WALL_T * 0.9, plasterMat, INT_W * 0.5, dadoH + upperH * 0.5, WALL_T * 0.45));
    // Left wall (x = 0..WALL_T)
    roomGroup.add(makeBox(WALL_T, dadoH, INT_H, dadoMat, WALL_T * 0.5, dadoH * 0.5, INT_H * 0.5));
    roomGroup.add(makeBox(WALL_T * 0.9, upperH, INT_H, plasterMat, WALL_T * 0.45, dadoH + upperH * 0.5, INT_H * 0.5));
    // Right wall (x = INT_W-WALL_T..INT_W)
    roomGroup.add(makeBox(WALL_T, dadoH, INT_H, dadoMat, INT_W - WALL_T * 0.5, dadoH * 0.5, INT_H * 0.5));
    roomGroup.add(makeBox(WALL_T * 0.9, upperH, INT_H, plasterMat, INT_W - WALL_T * 0.45, dadoH + upperH * 0.5, INT_H * 0.5));

    // Dado chair rail & top cutaway cornice coping
    roomGroup.add(makeBox(INT_W - 0.6, 0.24, 0.42, trimMat, INT_W * 0.5, dadoH + 0.08, WALL_T + 0.05));
    roomGroup.add(makeBox(0.42, 0.24, INT_H - 0.6, trimMat, WALL_T + 0.05, dadoH + 0.08, INT_H * 0.5));
    roomGroup.add(makeBox(0.42, 0.24, INT_H - 0.6, trimMat, INT_W - WALL_T - 0.05, dadoH + 0.08, INT_H * 0.5));

    roomGroup.add(makeBox(INT_W + 0.35, 0.38, WALL_T + 0.35, capStoneMat, INT_W * 0.5, WALL_H + 0.14, WALL_T * 0.5));
    roomGroup.add(makeBox(WALL_T + 0.35, 0.38, INT_H + 0.35, capStoneMat, WALL_T * 0.5, WALL_H + 0.14, INT_H * 0.5));
    roomGroup.add(makeBox(WALL_T + 0.35, 0.38, INT_H + 0.35, capStoneMat, INT_W - WALL_T * 0.5, WALL_H + 0.14, INT_H * 0.5));

    // Tiny Glade sculpted corner stone quoins on back & cutaway front corners
    const quoinMat = stdMat({ color: '#b5aca0', roughness: 0.9 });
    for (let y = 0.6; y < WALL_H; y += 1.2) {
      const long = Math.floor(y / 1.2) % 2 === 0;
      const qw = long ? 1.15 : 0.72;
      roomGroup.add(makeBox(qw, 0.56, WALL_T + 0.22, quoinMat, 0.62, y, INT_H - 0.4));
      roomGroup.add(makeBox(qw, 0.56, WALL_T + 0.22, quoinMat, INT_W - 0.62, y, INT_H - 0.4));
    }

    // Half-timber vertical posts along widened 46u back wall
    for (const px of [1.2, 8.6, 16.0, 23.0, 30.0, 37.4, 44.8]) {
      roomGroup.add(makeBox(0.36, WALL_H, 0.26, timberMat, px, WALL_H * 0.5, WALL_T + 0.02));
    }
    // Horizontal upper tie-beam on back wall
    roomGroup.add(makeBox(INT_W - 1.2, 0.32, 0.24, timberMat, INT_W * 0.5, 7.85, WALL_T + 0.02));
    // Diagonal timber braces on back outer bays
    for (const [bx, dir] of [[4.9, 1], [41.1, -1]]) {
      const brace = makeBox(0.22, 2.3, 0.18, timberMat, bx, 6.75, WALL_T + 0.03);
      brace.rotation.z = dir * 0.72;
      roomGroup.add(brace);
    }

    // Side wall vertical half-timber posts & stubby cutaway ceiling corbels
    for (const pz of [6.5, 13.5, 20.5, 27.0]) {
      roomGroup.add(makeBox(0.26, WALL_H, 0.36, timberMat, WALL_T + 0.02, WALL_H * 0.5, pz));
      roomGroup.add(makeBox(0.26, WALL_H, 0.36, timberMat, INT_W - WALL_T - 0.02, WALL_H * 0.5, pz));
      // Corbel brackets hinting at ceiling framing without blocking sightlines
      roomGroup.add(makeBox(1.5, 0.32, 0.36, timberMat, WALL_T + 0.72, WALL_H - 0.28, pz));
      roomGroup.add(makeBox(1.5, 0.32, 0.36, timberMat, INT_W - WALL_T - 0.72, WALL_H - 0.28, pz));
    }

    // Partial cutaway overhead ceiling beams (only spanning rear z = 0..6.2 so camera sees right in!)
    for (const bz of [1.8, 4.6]) {
      roomGroup.add(makeBox(INT_W - 1.2, 0.44, 0.48, timberMat, INT_W * 0.5, WALL_H - 0.18, bz, true, false));
    }
    for (const rx of [7.5, 17.5, 28.5, 38.5]) {
      const rafter = makeBox(0.32, 0.34, 6.2, timberMat, rx, WALL_H + 0.12, 3.1, true, false);
      rafter.rotation.x = 0.08;
      roomGroup.add(rafter);
    }

    // Low cutaway front threshold wall centered on EXIT_POS.x (23.0)
    const frontH = 0.88;
    const sideFrontW = (INT_W - 7.4) * 0.5;
    roomGroup.add(makeBox(sideFrontW, frontH, 0.86, dadoMat, sideFrontW * 0.5, frontH * 0.5, INT_H - 0.4));
    roomGroup.add(makeBox(sideFrontW, 0.2, 1.02, capStoneMat, sideFrontW * 0.5, frontH + 0.08, INT_H - 0.4));
    roomGroup.add(makeBox(sideFrontW, frontH, 0.86, dadoMat, INT_W - sideFrontW * 0.5, frontH * 0.5, INT_H - 0.4));
    roomGroup.add(makeBox(sideFrontW, 0.2, 1.02, capStoneMat, INT_W - sideFrontW * 0.5, frontH + 0.08, INT_H - 0.4));
    // Timber doorway jamb stubs framing exit opening
    roomGroup.add(makeBox(0.46, 1.55, 0.96, timberMat, EXIT_POS.x - 3.65, 0.78, INT_H - 0.4));
    roomGroup.add(makeBox(0.46, 1.55, 0.96, timberMat, EXIT_POS.x + 3.65, 0.78, INT_H - 0.4));
    // Brass doorway threshold strip
    const brassMat = stdMat({ color: '#d4ab53', roughness: 0.32, metalness: 0.78 });
    roomGroup.add(makeBox(6.8, 0.08, 0.65, brassMat, EXIT_POS.x, 0.04, INT_H - 0.36));

    // Glowing "🚪 Kasabaya Çık" doormat at EXIT_POS (17, 21.5)
    const matTex = texLib.makeDoormatTex();
    const doormat = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.4, 0.07, 2.3)),
      stdMat({ map: matTex || undefined, color: matTex ? 0xffffff : '#8a5d36', roughness: 0.92 })
    );
    doormat.position.set(EXIT_POS.x, 0.04, EXIT_POS.z);
    doormat.receiveShadow = true;
    roomGroup.add(doormat);

    // Subtle animated welcoming glow ring around exit doormat
    const ringMat = basicMat({
      color: 0xffd27a,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const exitRing = new THREE.Mesh(trackGeo(new THREE.RingGeometry(2.35, 2.75, 32)), ringMat);
    exitRing.rotation.x = -Math.PI * 0.5;
    exitRing.position.set(EXIT_POS.x, 0.06, EXIT_POS.z);
    roomGroup.add(exitRing);
    animState.exitRingMat = ringMat;

    // Floating readable sign badge above exit mat
    const badgeTex = texLib.makeBadgeTex('🚪 Kasabaya Çık');
    if (badgeTex) {
      const bMat = new THREE.SpriteMaterial({ map: badgeTex, transparent: true, opacity: 0.92, depthWrite: false });
      trackMat(bMat);
      const badge = new THREE.Sprite(bMat);
      badge.scale.set(4.5, 1.08, 1);
      badge.position.set(EXIT_POS.x, 1.95, EXIT_POS.z + 0.55);
      roomGroup.add(badge);
      animState.exitBadge = badge;
    }

    // Sunlit leaded windows tailored per building mood (centered on 46u back wall)
    if (buildingId === 'homestead') {
      addWindowAndShaft(roomGroup, { x: 14.5, y: 5.5, z: WALL_T, side: 'back', w: 3.4, h: 4.1, theme });
      addWindowAndShaft(roomGroup, { x: 31.5, y: 5.5, z: WALL_T, side: 'back', w: 3.4, h: 4.1, theme });
      addWindowAndShaft(roomGroup, { x: WALL_T, y: 5.4, z: 11.2, side: 'left', w: 3.6, h: 4.0, theme });
      addWindowAndShaft(roomGroup, { x: INT_W - WALL_T, y: 5.4, z: 11.2, side: 'right', w: 3.6, h: 4.0, theme });
    } else if (buildingId === 'cafe' || buildingId === 'market') {
      addWindowAndShaft(roomGroup, { x: 8.5, y: 5.6, z: WALL_T, side: 'back', w: 3.8, h: 4.2, theme });
      addWindowAndShaft(roomGroup, { x: 37.5, y: 5.6, z: WALL_T, side: 'back', w: 3.8, h: 4.2, theme });
      addWindowAndShaft(roomGroup, { x: WALL_T, y: 5.5, z: 12.0, side: 'left', w: 4.4, h: 4.2, theme });
      addWindowAndShaft(roomGroup, { x: INT_W - WALL_T, y: 5.5, z: 12.0, side: 'right', w: 4.4, h: 4.2, theme });
    } else if (buildingId === 'townhall') {
      addWindowAndShaft(roomGroup, { x: 23.0, y: 5.7, z: WALL_T, side: 'back', w: 5.4, h: 4.8, theme });
      addWindowAndShaft(roomGroup, { x: WALL_T, y: 5.6, z: 11.5, side: 'left', w: 4.2, h: 4.4, theme });
      addWindowAndShaft(roomGroup, { x: INT_W - WALL_T, y: 5.6, z: 11.5, side: 'right', w: 4.2, h: 4.4, theme });
    } else if (buildingId === 'garage') {
      addWindowAndShaft(roomGroup, { x: 23.0, y: 6.2, z: WALL_T, side: 'back', w: 6.6, h: 2.8, theme });
      addWindowAndShaft(roomGroup, { x: WALL_T, y: 6.0, z: 20.5, side: 'left', w: 4.2, h: 2.6, theme });
    } else if (buildingId === 'arcade') {
      addWindowAndShaft(roomGroup, { x: 14.0, y: 6.0, z: WALL_T, side: 'back', w: 3.4, h: 3.0, theme });
      addWindowAndShaft(roomGroup, { x: WALL_T, y: 6.0, z: 12.0, side: 'left', w: 3.4, h: 3.0, theme });
      addWindowAndShaft(roomGroup, { x: INT_W - WALL_T, y: 6.0, z: 18.5, side: 'right', w: 3.4, h: 3.0, theme });
    } else if (buildingId === 'blacksmith') {
      addWindowAndShaft(roomGroup, { x: 27.5, y: 5.8, z: WALL_T, side: 'back', w: 3.0, h: 3.0, theme });
      addWindowAndShaft(roomGroup, { x: INT_W - WALL_T, y: 5.6, z: 15.0, side: 'right', w: 3.4, h: 3.2, theme });
    }

    // Soft interior fill light tinted subtly for room mood
    const fill = new THREE.PointLight(theme.ambientTint, buildingId === 'arcade' ? 0.72 : 0.45, 36, 1.3);
    fill.position.set(INT_W * 0.5, 7.2, INT_H * 0.48);
    roomGroup.add(fill);

    if (theme.hasChandelier) {
      addChandelier(roomGroup, INT_W * 0.5, 6.9, 11.4, buildingId === 'townhall' ? '#d4af37' : '#3a322d');
    }
  }

  // --- 1. Homestead (Çiftlik Köşkü & Evim) ---

  function buildHomestead(theme) {
    // Large cozy woven living room rug centered in front of fireplace
    const rugTex = texLib.makeRugTex(theme.rugColor, theme.rugAccent, '#364d56');
    const rug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(13.0, 0.06, 8.6)),
      stdMat({ map: rugTex || undefined, color: rugTex ? 0xffffff : theme.rugColor, roughness: 0.96 })
    );
    rug.position.set(17.0, 0.03, 10.6);
    rug.receiveShadow = true;
    roomGroup.add(rug);

    // Small bedside cream runner rug
    const sideRugTex = texLib.makeRugTex('#5c7c72', '#f2e0bd', '#b8644e');
    const sideRug = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(4.2, 0.05, 5.2)),
      stdMat({ map: sideRugTex || undefined, color: sideRugTex ? 0xffffff : '#5c7c72', roughness: 0.96 })
    );
    sideRug.position.set(10.6, 0.025, 14.5);
    sideRug.receiveShadow = true;
    roomGroup.add(sideRug);

    // Crackling 3D Stone Fireplace at (17.0, 3.0)
    const fp = new THREE.Group();
    fp.position.set(17.0, 0, 2.55);
    const stoneMat = stdMat({ color: '#787169', roughness: 0.92 });
    const darkBrick = stdMat({ color: '#3b2620', roughness: 0.95 });
    const mantleMat = stdMat({ color: '#593a22', roughness: 0.72 });
    const logMat = stdMat({ color: '#3e291b', roughness: 0.92 });
    const brassMat = stdMat({ color: '#d4a64a', roughness: 0.35, metalness: 0.78 });

    // Raised hearth slab
    fp.add(makeBox(7.6, 0.42, 3.2, stoneMat, 0, 0.21, 0.65));
    // Left & right sculpted stone piers
    fp.add(makeBox(1.8, 3.6, 2.1, stoneMat, -2.55, 2.0, -0.05));
    fp.add(makeBox(1.8, 3.6, 2.1, stoneMat, 2.55, 2.0, -0.05));
    // Back firebox & lintel + tapering stone chimney breast up past cornice
    fp.add(makeBox(3.4, 2.6, 0.8, darkBrick, 0, 1.7, -0.85));
    fp.add(makeBox(7.2, 1.15, 2.25, stoneMat, 0, 4.1, -0.05));
    fp.add(makeBox(5.2, 4.8, 1.85, stoneMat, 0, 7.0, -0.25));
    // Heavy oak mantlepiece shelf
    fp.add(makeBox(7.8, 0.32, 2.55, mantleMat, 0, 3.72, 0.12));
    // Mantle props: candlesticks + ceramic pot + cozy landscape painting
    for (const cx of [-2.45, 2.45]) {
      fp.add(makeCyl(0.18, 0.24, 0.18, 8, brassMat, cx, 3.96, 0.45));
      fp.add(makeCyl(0.08, 0.08, 0.56, 8, stdMat({ color: '#faf2e1', roughness: 0.8 }), cx, 4.32, 0.45));
    }
    const paintTex = texLib.makePaintingTex();
    fp.add(makeBox(3.8, 2.3, 0.18, mantleMat, 0, 6.0, 0.72));
    const canvasMesh = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.4, 1.95)),
      basicMat({ map: paintTex || undefined, color: paintTex ? 0xffffff : '#8ab6d4' })
    );
    canvasMesh.position.set(0, 6.0, 0.83);
    fp.add(canvasMesh);

    // Crossed charred firewood logs + ash glow bed
    const ash = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.25, 0.18, 10)), basicMat({ color: 0xff6229 }));
    ash.position.set(0, 0.48, -0.15);
    fp.add(ash);
    for (const [rot, oz] of [[0.45, -0.08], [-0.42, 0.08], [0.05, -0.28]]) {
      const log = makeCyl(0.2, 0.22, 1.9, 7, logMat, 0, 0.66, oz);
      log.rotation.z = Math.PI * 0.5;
      log.rotation.y = rot;
      fp.add(log);
    }
    roomGroup.add(fp);
    addFlameCluster(roomGroup, 17.0, 0.65, 2.55, 1.15, 2.8, 19);
    addCollider(13.2, 20.8, 1.1, 4.9);

    // 2 Sittable Armchairs facing the crackling fireplace
    addChair(roomGroup, 12.6, 8.6, 17.0, 3.0, 'armchair', 'home_armchair_1');
    addChair(roomGroup, 21.4, 8.6, 17.0, 3.0, 'armchair', 'home_armchair_2');

    // Tiny side tea table beside left armchair
    const stMat = stdMat({ color: '#69462b', roughness: 0.75 });
    roomGroup.add(makeCyl(0.68, 0.68, 0.12, 12, stMat, 14.5, 1.18, 8.9));
    roomGroup.add(makeCyl(0.1, 0.14, 1.12, 8, stMat, 14.5, 0.56, 8.9));
    roomGroup.add(makeCyl(0.14, 0.1, 0.22, 8, stdMat({ color: '#f7f3eb', roughness: 0.3 }), 14.4, 1.35, 8.85));

    // Cozy bookshelf against back-left wall
    addBookshelf(roomGroup, 6.2, 2.0, 4.0, 5.2, 0);
    addCollider(4.0, 8.4, 1.2, 2.9);

    // Cozy Quilted Bed against left wall
    const bed = new THREE.Group();
    bed.position.set(5.8, 0, 14.5);
    const oakMat = stdMat({ color: '#5c3b23', roughness: 0.74 });
    const mattressMat = stdMat({ color: '#f5efe2', roughness: 0.88 });
    const quiltTex = texLib.makeQuiltTex();
    const quiltMat = stdMat({ map: quiltTex || undefined, color: quiltTex ? 0xffffff : '#b85046', roughness: 0.88 });
    const pillowMat = stdMat({ color: '#fdfaf2', roughness: 0.86 });
    addShadowDisc(roomGroup, 5.8, 14.5, 4.2, 3.0, 0.52);
    // Headboard (west) & footboard (east)
    bed.add(makeBox(0.45, 3.0, 5.0, oakMat, -3.35, 1.5, 0));
    bed.add(makeBox(0.36, 1.55, 5.0, oakMat, 3.35, 0.78, 0));
    bed.add(makeBox(6.8, 0.75, 4.85, oakMat, 0, 0.45, 0));
    // Mattress + fluffy pillows + patchwork quilt + folded throw
    bed.add(makeBox(6.3, 0.62, 4.5, mattressMat, 0, 1.04, 0));
    bed.add(makeBox(4.6, 0.72, 4.62, quiltMat, 0.85, 1.08, 0));
    bed.add(makeBox(1.5, 0.3, 4.66, stdMat({ color: '#52807a', roughness: 0.88 }), 2.25, 1.38, 0));
    bed.add(makeBox(1.1, 0.34, 1.85, pillowMat, -2.35, 1.48, -1.05));
    bed.add(makeBox(1.1, 0.34, 1.85, pillowMat, -2.35, 1.48, 1.05));
    // Nightstand + glowing lamp
    bed.add(makeBox(1.4, 1.35, 1.4, oakMat, -2.5, 0.68, -3.45));
    bed.add(makeCyl(0.24, 0.3, 0.48, 8, stdMat({ color: '#c48f48', roughness: 0.45 }), -2.5, 1.6, -3.45));
    bed.add(makeCyl(0.28, 0.56, 0.58, 10, basicMat({ color: 0xffe49e }), -2.5, 2.08, -3.45, false, false));
    roomGroup.add(bed);
    addCollider(2.0, 9.4, 11.7, 17.3);
    addInteractable({ type: 'panel', label: '🛏️ Dinlen & Ev Yönetimi', x: 10.6, z: 14.5, r: 4.5 });

    // Tall Wooden Wardrobe & Freestanding Full-Length Mirror at back-right
    const ward = new THREE.Group();
    ward.position.set(27.8, 0, 2.55);
    const wardMat = stdMat({ color: '#6b4428', roughness: 0.72 });
    const panelMat = stdMat({ color: '#56351e', roughness: 0.76 });
    ward.add(makeBox(4.8, 6.2, 2.2, wardMat, 0, 3.1, 0));
    ward.add(makeBox(5.2, 0.38, 2.5, panelMat, 0, 6.25, 0.12));
    // Doors & brass knobs
    ward.add(makeBox(2.05, 5.2, 0.14, panelMat, -1.12, 3.0, 1.12));
    ward.add(makeBox(2.05, 5.2, 0.14, panelMat, 1.12, 3.0, 1.12));
    for (const kx of [-0.26, 0.26]) {
      const knob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 8)), brassMat);
      knob.position.set(kx, 3.0, 1.25);
      ward.add(knob);
    }
    roomGroup.add(ward);

    // Tall gilded freestanding mirror beside wardrobe
    const mir = new THREE.Group();
    mir.position.set(30.9, 0, 6.6);
    mir.rotation.y = -0.65;
    mir.add(makeBox(1.85, 4.4, 0.22, brassMat, 0, 2.6, 0));
    const mirrorGlass = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(1.52, 4.05)),
      stdMat({ color: '#dce8f0', roughness: 0.08, metalness: 0.92 })
    );
    mirrorGlass.position.set(0, 2.6, 0.13);
    mir.add(mirrorGlass);
    mir.add(makeBox(0.18, 0.9, 1.1, wardMat, -0.82, 0.45, 0));
    mir.add(makeBox(0.18, 0.9, 1.1, wardMat, 0.82, 0.45, 0));
    roomGroup.add(mir);

    addCollider(25.1, 31.4, 1.4, 4.4);
    addInteractable({ type: 'wardrobe', label: '👤 Karakter Stüdyosu (Gardırop)', x: 28.0, z: 7.4, r: 4.5 });

    // Farm Ledger Desk against right wall
    const desk = new THREE.Group();
    desk.position.set(28.6, 0, 14.6);
    addShadowDisc(roomGroup, 28.6, 14.6, 2.7, 2.2, 0.5);
    desk.add(makeBox(4.2, 0.24, 2.6, oakMat, 0, 2.02, 0));
    desk.add(makeBox(1.1, 1.9, 2.3, wardMat, -1.45, 0.95, 0));
    desk.add(makeBox(1.1, 1.9, 2.3, wardMat, 1.45, 0.95, 0));
    // Open parchment ledger + inkwell + brass quill + stack of gold coins
    desk.add(makeBox(1.45, 0.1, 1.05, stdMat({ color: '#f6ebd2', roughness: 0.88 }), -0.25, 2.18, 0.12));
    desk.add(makeCyl(0.16, 0.18, 0.24, 8, stdMat({ color: '#1e2430', roughness: 0.3 }), 0.95, 2.26, -0.25));
    const quill = makeCyl(0.02, 0.05, 0.65, 5, stdMat({ color: '#f7f3e8', roughness: 0.6 }), 1.08, 2.52, -0.2);
    quill.rotation.z = -0.35;
    desk.add(quill);
    desk.add(makeCyl(0.24, 0.24, 0.28, 10, brassMat, -1.25, 2.28, -0.45));
    roomGroup.add(desk);
    addCollider(26.1, 31.6, 12.8, 16.4);
    addInteractable({ type: 'panel', label: '📜 Çiftlik & Ev Paneli', x: 24.4, z: 14.6, r: 4.5 });

    // Potted warmth in front corners
    addPottedPlant(roomGroup, 3.6, 19.6, 1.0);
    addPottedPlant(roomGroup, 30.4, 19.6, 1.05);
    addHangingLantern(roomGroup, 6.0, 5.2, 12.0, 0xffd185, 4.1, 0.95);
    addHangingLantern(roomGroup, 28.0, 5.2, 12.0, 0xffd185, 4.1, 0.95);
  }

  // --- 2. Cafe (Sahil Kafesi) ---

  function buildCafe() {
    const oakMat = stdMat({ color: '#825a38', roughness: 0.72 });
    const slateMat = stdMat({ color: '#39464d', roughness: 0.68 });
    const marbleMat = stdMat({ color: '#f6f4ef', roughness: 0.25, metalness: 0.06 });
    const brassMat = stdMat({ color: '#d4a654', roughness: 0.3, metalness: 0.8 });
    const glassMat = stdMat({ color: '#e6f5fa', roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.42 });

    // Back-wall chalkboard menu
    const menuTex = texLib.makeChalkboardMenuTex();
    roomGroup.add(makeBox(8.6, 4.2, 0.24, oakMat, 17.0, 6.0, 1.32));
    const menuPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(8.0, 3.7)),
      basicMat({ map: menuTex || undefined, color: menuTex ? 0xffffff : '#24302d' })
    );
    menuPlane.position.set(17.0, 6.0, 1.46);
    roomGroup.add(menuPlane);

    // Coffee syrup & mug wall shelf
    roomGroup.add(makeBox(10.0, 0.22, 0.9, oakMat, 17.0, 3.4, 1.6));
    const jarColors = ['#d97736', '#5c8f7d', '#c94c52', '#e8d9bd', '#4f7a99'];
    for (let i = 0; i < 6; i++) {
      const jc = jarColors[i % jarColors.length];
      roomGroup.add(makeCyl(0.24, 0.24, 0.56 + (i % 2) * 0.16, 10, stdMat({ color: jc, roughness: 0.35 }), 13.4 + i * 1.4, 3.82, 1.65));
    }

    // Marble/Oak Espresso Bar & Pastry Glass Counter
    const bar = new THREE.Group();
    bar.position.set(17.0, 0, 4.9);
    addShadowDisc(roomGroup, 17.0, 4.9, 9.2, 2.1, 0.52);
    bar.add(makeBox(16.6, 2.15, 2.4, oakMat, 0, 1.075, 0));
    // Vertical decorative wood slats along counter front
    for (let sx = -7.8; sx <= 7.8; sx += 0.9) {
      bar.add(makeBox(0.32, 1.9, 0.12, stdMat({ color: '#6b472a', roughness: 0.78 }), sx, 1.05, 1.22));
    }
    // Thick veined white marble counter slab
    bar.add(makeBox(17.2, 0.28, 2.9, marbleMat, 0, 2.28, 0.05));

    // Shiny brass/copper Espresso Machine
    bar.add(makeBox(2.4, 1.45, 1.5, brassMat, -3.4, 3.12, -0.15));
    bar.add(makeBox(2.2, 0.35, 1.2, slateMat, -3.4, 2.52, 0.25));
    for (const px of [-3.9, -2.9]) {
      bar.add(makeCyl(0.22, 0.22, 0.26, 8, slateMat, px, 2.92, 0.58));
      bar.add(makeCyl(0.18, 0.14, 0.28, 8, marbleMat, px, 2.66, 0.58));
    }
    // Stacked porcelain cups
    for (let i = 0; i < 3; i++) {
      bar.add(makeCyl(0.22, 0.16, 0.26, 10, marbleMat, -5.8, 2.55 + i * 0.27, 0.0));
    }

    // Glass Pastry Display Case filled with croissants & cakes
    bar.add(makeBox(5.2, 1.45, 1.7, glassMat, 3.4, 3.14, 0.12, false, false));
    bar.add(makeBox(5.32, 0.12, 1.78, brassMat, 3.4, 3.88, 0.12, false, false));
    bar.add(makeBox(5.32, 0.12, 1.78, brassMat, 3.4, 2.48, 0.12, false, false));
    const pastryCols = ['#d99b4e', '#f2a6b3', '#e8c488', '#b85c4b', '#f5e6c8'];
    for (let row = 0; row < 2; row++) {
      const py = 2.68 + row * 0.58;
      bar.add(makeBox(4.8, 0.08, 1.4, marbleMat, 3.4, py - 0.1, 0.12));
      for (let c = 0; c < 4; c++) {
        const px = 1.65 + c * 1.15;
        const pMat = stdMat({ color: pastryCols[(c + row * 2) % pastryCols.length], roughness: 0.72 });
        const pastry = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 9, 8)), pMat);
        pastry.scale.set(1.2, 0.75, 1.0);
        pastry.position.set(px, py + 0.14, 0.12);
        bar.add(pastry);
      }
    }
    roomGroup.add(bar);
    addCollider(8.3, 25.7, 1.5, 6.45);
    addInteractable({ type: 'panel', label: '☕ Sipariş Ver & Menü', x: 17.0, z: 8.0, r: 4.5 });

    // 3 Warm hanging pendant lamps above the espresso counter
    for (const lx of [12.0, 17.0, 22.0]) {
      addHangingLantern(roomGroup, lx, 5.2, 5.1, 0xffd280, 4.1, 0.9, lx === 17.0);
    }

    // 4 Charming 3D Café Tables with 8 Sittable Chairs
    const cafeTables = [
      { x: 7.4, z: 11.2 },
      { x: 26.6, z: 11.2 },
      { x: 8.2, z: 16.8 },
      { x: 25.8, z: 16.8 },
    ];
    cafeTables.forEach((t, idx) => {
      const tg = new THREE.Group();
      tg.position.set(t.x, 0, t.z);
      addShadowDisc(roomGroup, t.x, t.z, 1.35, 1.35, 0.52);
      // Pedestal & marble top
      tg.add(makeCyl(0.14, 0.22, 1.48, 8, slateMat, 0, 0.74, 0));
      tg.add(makeCyl(0.8, 0.85, 0.12, 12, slateMat, 0, 0.06, 0));
      tg.add(makeCyl(1.18, 1.18, 0.12, 20, brassMat, 0, 1.5, 0));
      tg.add(makeCyl(1.12, 1.12, 0.13, 20, marbleMat, 0, 1.52, 0));
      // Tiny vase + flower + coffee cup
      tg.add(makeCyl(0.12, 0.16, 0.34, 8, stdMat({ color: '#6ca0a8', roughness: 0.35 }), 0, 1.74, 0));
      const bud = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 7)), stdMat({ color: '#f5b762', roughness: 0.65 }));
      bud.position.set(0, 2.02, 0);
      tg.add(bud);
      tg.add(makeCyl(0.11, 0.08, 0.18, 8, marbleMat, -0.45, 1.66, 0.38));
      tg.add(makeCyl(0.11, 0.08, 0.18, 8, marbleMat, 0.45, 1.66, -0.35));
      roomGroup.add(tg);
      addCollider(t.x - 0.9, t.x + 0.9, t.z - 0.9, t.z + 0.9);

      // Pair of sittable bentwood chairs flanking table
      addChair(roomGroup, t.x - 2.1, t.z, t.x, t.z, 'cafe', `cafe_chair_${idx * 2 + 1}`);
      addChair(roomGroup, t.x + 2.1, t.z, t.x, t.z, 'cafe', `cafe_chair_${idx * 2 + 2}`);

      // Cozy pendant lamp over each table
      addHangingLantern(roomGroup, t.x, 5.4, t.z, 0xffd78e, 3.8, 0.72, false);
    });

    // Cozy potted plants framing corners
    addPottedPlant(roomGroup, 3.4, 3.5, 1.15);
    addPottedPlant(roomGroup, 30.6, 3.5, 1.15);
    addPottedPlant(roomGroup, 3.4, 20.2, 1.0);
    addPottedPlant(roomGroup, 30.6, 20.2, 1.0);
  }

  // --- 3. Arcade (Oyun Salonu) ---

  function buildArcade() {
    const darkWood = stdMat({ color: '#2b1b2e', roughness: 0.65 });
    const brassMat = stdMat({ color: '#e5b84c', roughness: 0.28, metalness: 0.8 });
    const leatherMat = stdMat({ color: '#6b1d2f', roughness: 0.52 });
    const neonCyan = basicMat({ color: 0x22d3ee });
    const neonPink = basicMat({ color: 0xf472b6 });
    const neonGold = basicMat({ color: 0xfbbf24 });

    // Glowing architectural neon wall strips along dado rail
    for (const [x, z, w, d, mat] of [
      [17.0, 1.24, 31.0, 0.14, neonCyan],
      [1.24, 12.0, 0.14, 21.0, neonPink],
      [32.76, 12.0, 0.14, 21.0, neonPink],
    ]) {
      const strip = makeBox(w, 0.12, d, mat, x, 2.58, z, false, false);
      roomGroup.add(strip);
      animState.neonStrips.push({ mat, baseOpacity: 1, phase: x + z });
    }

    // Marquee wall sign above Arcade Counter
    const signTex = texLib.makeSignTex('🕹️ OYUN SALONU', 'BLACKJACK · RULET · SLOT', '#1b112c', '#f472b6', '#7ef9ff');
    roomGroup.add(makeBox(9.8, 3.2, 0.34, darkWood, 16.4, 6.2, 1.35));
    const signPlane = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(9.2, 2.75)),
      basicMat({ map: signTex || undefined, color: signTex ? 0xffffff : '#1b112c' })
    );
    signPlane.position.set(16.4, 6.2, 1.55);
    roomGroup.add(signPlane);

    // Arcade Counter (back center)
    const counter = new THREE.Group();
    counter.position.set(16.4, 0, 4.1);
    addShadowDisc(roomGroup, 16.4, 4.1, 5.8, 2.0, 0.55);
    counter.add(makeBox(10.6, 2.1, 2.4, darkWood, 0, 1.05, 0));
    counter.add(makeBox(11.0, 0.24, 2.8, stdMat({ color: '#3e2942', roughness: 0.4 }), 0, 2.2, 0));
    counter.add(makeBox(10.7, 0.1, 0.12, neonCyan, 0, 2.05, 1.26, false, false));
    // Trophies & prize boxes on counter
    for (const tx of [-3.4, -2.0, 2.0, 3.4]) {
      counter.add(makeCyl(0.28, 0.16, 0.68, 10, brassMat, tx, 2.66, 0));
      counter.add(makeBox(0.54, 0.16, 0.54, darkWood, tx, 2.38, 0));
    }
    counter.add(makeBox(1.8, 0.9, 1.0, stdMat({ color: '#38bdf8', roughness: 0.2, transparent: true, opacity: 0.45 }), 0, 2.78, 0, false, false));
    roomGroup.add(counter);
    addCollider(10.8, 22.0, 1.5, 5.75);
    addInteractable({ type: 'panel', label: '🕹️ Tüm Oyunlar', x: 16.4, z: 7.4, r: 4.5 });

    // Row of 3 Glowing 3D Slot Machines along back-right wall (facing +Z camera!)
    const slotThemes = [
      { col: '#f43f5e', syms: ['7️⃣', '🍒', '💎'] },
      { col: '#22d3ee', syms: ['⭐', '7️⃣', '🔔'] },
      { col: '#fbbf24', syms: ['💎', '🍋', '7️⃣'] },
    ];
    slotThemes.forEach((st, i) => {
      const sx = 24.8 + i * 2.65;
      const sz = 3.55;
      const sm = new THREE.Group();
      sm.position.set(sx, 0, sz);
      addShadowDisc(roomGroup, sx, sz, 1.25, 1.2, 0.5);
      const bodyMat = stdMat({ color: '#241a32', roughness: 0.45, metalness: 0.35 });
      const accentMat = basicMat({ color: st.col });
      // Base stand & cabinet body
      sm.add(makeBox(2.05, 1.9, 1.6, bodyMat, 0, 0.95, 0));
      sm.add(makeBox(1.96, 2.8, 1.45, bodyMat, 0, 3.25, -0.05));
      // Glowing marquee topper
      sm.add(makeBox(1.92, 0.72, 1.1, accentMat, 0, 4.95, 0.05, false, false));
      // Glowing 3-reel screen
      const scrTex = texLib.makeSlotScreenTex(st.col, st.syms);
      const scrMat = basicMat({ map: scrTex || undefined, color: scrTex ? 0xffffff : st.col });
      const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.62, 1.22)), scrMat);
      screen.position.set(0, 3.55, 0.72);
      sm.add(screen);
      animState.slotScreens.push({ mat: scrMat, phase: i * 1.4 });
      // Marquee chasing bulbs
      for (let b = 0; b < 3; b++) {
        const bulbMat = basicMat({ color: b % 2 === 0 ? 0xffffff : st.col });
        const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 8, 6)), bulbMat);
        bulb.position.set(-0.6 + b * 0.6, 4.95, 0.64);
        sm.add(bulb);
        animState.slotBulbs.push({ mat: bulbMat, idx: i * 3 + b, baseColor: st.col });
      }
      // Tilted button deck + chrome pull lever
      sm.add(makeBox(1.92, 0.28, 0.76, stdMat({ color: '#3b2e4d', roughness: 0.4 }), 0, 2.02, 0.92));
      sm.add(makeCyl(0.14, 0.16, 0.12, 8, basicMat({ color: st.col }), 0, 2.2, 0.96, false, false));
      const lever = makeCyl(0.05, 0.05, 1.25, 6, stdMat({ color: '#dfe5ec', roughness: 0.2, metalness: 0.9 }), 1.1, 3.15, 0.25);
      lever.rotation.x = 0.24;
      sm.add(lever);
      const leverBall = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.16, 8, 8)), stdMat({ color: st.col, roughness: 0.2 }));
      leverBall.position.set(1.1, 3.74, 0.4);
      sm.add(leverBall);
      // Coin tray
      sm.add(makeBox(1.4, 0.3, 0.4, stdMat({ color: '#9ca3af', roughness: 0.3, metalness: 0.8 }), 0, 1.38, 0.86));
      roomGroup.add(sm);
    });
    addCollider(23.4, 31.6, 1.5, 5.1);
    addInteractable({ type: 'arcade_game', game: 'slots', label: '🎰 Slot Makineleri', x: 27.5, z: 6.9, r: 4.5 });

    // Physical 3D Blackjack Table at (8.6, 13.0)
    const bj = new THREE.Group();
    bj.position.set(8.6, 0, 13.0);
    addShadowDisc(roomGroup, 8.6, 13.0, 4.0, 2.9, 0.58);
    // Pedestal legs + brass footrail
    bj.add(makeBox(1.3, 1.65, 1.5, darkWood, -1.65, 0.825, 0));
    bj.add(makeBox(1.3, 1.65, 1.5, darkWood, 1.65, 0.825, 0));
    bj.add(makeBox(6.6, 0.42, 4.3, leatherMat, 0, 1.88, 0));
    // Felt surface with crisp painted arcs
    const bjTex = texLib.makeBlackjackFeltTex();
    const bjFelt = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.8, 0.12, 3.55)),
      stdMat({ map: bjTex || undefined, color: bjTex ? 0xffffff : '#186a42', roughness: 0.94 })
    );
    bjFelt.position.set(0, 2.09, 0);
    bjFelt.receiveShadow = true;
    bj.add(bjFelt);
    // Chip stacks + scattered cards
    const chipCols = ['#e11d48', '#2563eb', '#eab308', '#f8fafc'];
    chipCols.forEach((cc, i) => {
      bj.add(makeCyl(0.16, 0.16, 0.28 + (i % 2) * 0.12, 10, stdMat({ color: cc, roughness: 0.4 }), -1.6 + i * 0.45, 2.3, -1.0));
    });
    for (let c = 0; c < 4; c++) {
      const card = makeBox(0.32, 0.03, 0.46, stdMat({ color: '#fdfaf3', roughness: 0.5 }), -0.7 + c * 0.48, 2.18, 0.65);
      card.rotation.y = (c - 1.5) * 0.14;
      bj.add(card);
    }
    // 3 decorative bar stools facing blackjack table
    for (const sx of [-1.7, 0, 1.7]) {
      bj.add(makeCyl(0.08, 0.12, 1.1, 6, brassMat, sx, 0.55, 2.75));
      bj.add(makeCyl(0.46, 0.44, 0.18, 12, leatherMat, sx, 1.15, 2.75));
    }
    roomGroup.add(bj);
    addCollider(5.1, 12.1, 10.6, 15.6);
    addInteractable({ type: 'arcade_game', game: 'blackjack', label: '🃏 Blackjack Masası', x: 8.6, z: 16.9, r: 4.5 });

    // Physical 3D Roulette Wheel Table at (23.4, 13.2)
    const rl = new THREE.Group();
    rl.position.set(23.4, 0, 13.2);
    addShadowDisc(roomGroup, 23.4, 13.2, 4.9, 2.8, 0.58);
    rl.add(makeBox(1.3, 1.65, 1.5, darkWood, -2.5, 0.825, 0));
    rl.add(makeBox(1.3, 1.65, 1.5, darkWood, 2.5, 0.825, 0));
    rl.add(makeBox(8.2, 0.42, 4.1, leatherMat, 0, 1.88, 0));
    const rlTex = texLib.makeRouletteFeltTex();
    const rlFelt = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(5.2, 0.12, 3.2)),
      stdMat({ map: rlTex || undefined, color: rlTex ? 0xffffff : '#145a36', roughness: 0.94 })
    );
    rlFelt.position.set(1.15, 2.09, 0);
    rlFelt.receiveShadow = true;
    rl.add(rlFelt);

    // Spinning 3D Roulette Wheel bowl on left end
    const wheelBowl = new THREE.Group();
    wheelBowl.position.set(-2.55, 2.16, 0);
    wheelBowl.add(makeCyl(1.42, 1.25, 0.36, 20, darkWood, 0, 0.08, 0));
    const innerWheel = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const col = i === 0 ? '#16a34a' : i % 2 === 0 ? '#b91c1c' : '#111827';
      const wedge = makeBox(0.45, 0.14, 0.65, stdMat({ color: col, roughness: 0.55 }), Math.cos(a) * 0.82, 0.24, Math.sin(a) * 0.82);
      wedge.rotation.y = -a + Math.PI * 0.5;
      innerWheel.add(wedge);
    }
    innerWheel.add(makeCyl(0.32, 0.48, 0.42, 12, brassMat, 0, 0.38, 0));
    innerWheel.add(makeBox(0.95, 0.08, 0.12, brassMat, 0, 0.52, 0));
    innerWheel.add(makeBox(0.12, 0.08, 0.95, brassMat, 0, 0.52, 0));
    wheelBowl.add(innerWheel);
    animState.rouletteWheel = innerWheel;

    // Orbiting ivory ball
    const ballPivot = new THREE.Group();
    const ball = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.12, 10, 8)), basicMat({ color: 0xffffff }));
    ball.position.set(1.1, 0.34, 0);
    ballPivot.add(ball);
    wheelBowl.add(ballPivot);
    animState.rouletteBallPivot = ballPivot;

    rl.add(wheelBowl);
    roomGroup.add(rl);
    addCollider(19.1, 27.7, 10.9, 15.6);
    addInteractable({ type: 'arcade_game', game: 'roulette', label: '🎡 Rulet Masası', x: 23.4, z: 17.0, r: 4.5 });

    // Retro lounge accent corner left
    addHangingLantern(roomGroup, 8.6, 5.4, 13.0, 0x22d3ee, 3.8, 0.85, true);
    addHangingLantern(roomGroup, 23.4, 5.4, 13.2, 0xf472b6, 3.8, 0.85, true);
    addHangingLantern(roomGroup, 27.5, 5.8, 4.4, 0xfbbf24, 3.4, 0.72, false);
    addPottedPlant(roomGroup, 3.6, 4.0, 0.95);
  }

  // --- 4. Garage (Araba Garajı İç Atölye) ---

  function applyGarageStyle(stylePatch = {}) {
    if (stylePatch && typeof stylePatch === 'object') {
      currentGarageStyle = { ...currentGarageStyle, ...stylePatch };
    }
    const refs = animState.carRefs;
    if (!refs) return;

    const bodyHex = resolveHexColor(currentGarageStyle.bodyColor, DEFAULT_GARAGE_STYLE.bodyColor) || DEFAULT_GARAGE_STYLE.bodyColor;
    refs.bodyMat.color.set(bodyHex);

    const rawNeon = currentGarageStyle.neonColor !== undefined
      ? currentGarageStyle.neonColor
      : currentGarageStyle.neon;
    const neonHex = resolveHexColor(rawNeon, null);
    if (neonHex) {
      refs.neonPoolMat.color.set(neonHex);
      refs.neonPoolMat.opacity = 0.78;
      refs.neonStripMat.color.set(neonHex);
      refs.neonStripMat.opacity = 0.95;
      if (refs.neonLight) {
        refs.neonLight.color.set(neonHex);
        refs.neonLight.intensity = 1.65;
      }
    } else {
      refs.neonPoolMat.opacity = 0;
      refs.neonStripMat.opacity = 0;
      if (refs.neonLight) refs.neonLight.intensity = 0;
    }

    // Update live sticker decal texture on hood & roof
    const stickerId = currentGarageStyle.sticker || 'none';
    if (refs.decalTex) {
      try { refs.decalTex.dispose(); } catch {}
      refs.decalTex = null;
    }
    if (stickerId && stickerId !== 'none') {
      const c = texLib.makeCarDecalCanvas(stickerId);
      if (c) {
        const t = new THREE.CanvasTexture(c);
        if ('SRGBColorSpace' in THREE) t.colorSpace = THREE.SRGBColorSpace;
        t.needsUpdate = true;
        refs.decalTex = t;
        refs.hoodDecalMat.map = t;
        refs.hoodDecalMat.opacity = 0.95;
        refs.hoodDecalMat.needsUpdate = true;
        refs.roofDecalMat.map = t;
        refs.roofDecalMat.opacity = 0.92;
        refs.roofDecalMat.needsUpdate = true;
      }
    } else {
      refs.hoodDecalMat.map = null;
      refs.hoodDecalMat.opacity = 0;
      refs.hoodDecalMat.needsUpdate = true;
      refs.roofDecalMat.map = null;
      refs.roofDecalMat.opacity = 0;
      refs.roofDecalMat.needsUpdate = true;
    }
  }

  function buildGarage() {
    const steelMat = stdMat({ color: '#374151', roughness: 0.44, metalness: 0.72 });
    const postBlue = stdMat({ color: '#2563eb', roughness: 0.42, metalness: 0.45 });
    const safetyYellow = stdMat({ color: '#eab308', roughness: 0.46, metalness: 0.35 });
    const redToolMat = stdMat({ color: '#c83232', roughness: 0.38, metalness: 0.4 });
    const chromeMat = stdMat({ color: '#dfe5ec', roughness: 0.2, metalness: 0.9 });
    const tireMat = stdMat({ color: '#1a1c20', roughness: 0.9 });

    // Hazard stripe border around central hydraulic lift bay
    const hazardTex = texLib.makeHazardStripeTex();
    const hazMat = basicMat({ map: hazardTex || undefined, color: hazardTex ? 0xffffff : '#eab308' });
    roomGroup.add(makeBox(9.2, 0.04, 0.45, hazMat, 17.0, 0.02, 7.0, false, true));
    roomGroup.add(makeBox(9.2, 0.04, 0.45, hazMat, 17.0, 0.02, 14.2, false, true));
    roomGroup.add(makeBox(0.45, 0.04, 7.65, hazMat, 12.6, 0.02, 10.6, false, true));
    roomGroup.add(makeBox(0.45, 0.04, 7.65, hazMat, 21.4, 0.02, 10.6, false, true));

    // Back wall garage banner sign
    const signTex = texLib.makeSignTex('SCI GARAGE', 'BOYA · NEON · DYNO TUNING', '#1c2430', '#eab308', '#f8fafc');
    roomGroup.add(makeBox(10.6, 2.8, 0.26, steelMat, 17.0, 4.1, 1.32));
    const sp = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(10.0, 2.35)),
      basicMat({ map: signTex || undefined, color: signTex ? 0xffffff : '#1c2430' })
    );
    sp.position.set(17.0, 4.1, 1.48);
    roomGroup.add(sp);

    // --- 2-Post Hydraulic Mechanic Lift + Live Customizable Sports Car (grouped rigidly so expandZ moves together!) ---
    const bayX = 17.0;
    const bayZ = 10.6;
    const liftY = 1.65;
    const liftBay = new THREE.Group();
    liftBay.position.set(bayX, 0, bayZ);

    for (const dpz of [-2.95, 2.95]) {
      liftBay.add(makeBox(1.5, 0.22, 1.2, steelMat, 0, 0.11, dpz));
      liftBay.add(makeBox(0.58, 6.2, 0.58, postBlue, 0, 3.1, dpz));
      const dir = dpz < 0 ? 1 : -1;
      liftBay.add(makeBox(0.84, 1.05, 0.84, safetyYellow, 0, liftY, dpz));
      for (const ax of [-1.45, 1.45]) {
        const arm = makeBox(2.2, 0.18, 0.22, safetyYellow, ax * 0.68, liftY - 0.16, dpz + dir * 1.15);
        arm.rotation.y = (ax < 0 ? 1 : -1) * dir * 0.55;
        liftBay.add(arm);
        liftBay.add(makeCyl(0.2, 0.2, 0.14, 10, tireMat, ax * 1.15, liftY - 0.04, dir * 1.12));
      }
    }
    liftBay.add(makeBox(0.45, 0.36, 6.5, postBlue, 0, 6.2, 0));

    // Soft neon underglow pool on concrete floor directly under lifted car
    const neonPoolMat = basicMat({
      map: coolGlowTex,
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const neonPool = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(8.6, 5.2)), neonPoolMat);
    neonPool.rotation.x = -Math.PI * 0.5;
    neonPool.position.set(0, 0.06, 0);
    liftBay.add(neonPool);

    const neonLight = new THREE.PointLight(0x22d3ee, 1.65, 12, 1.5);
    neonLight.position.set(0, 0.9, 0);
    liftBay.add(neonLight);

    // Hero 3D Customizable Sports Car (facing +X toward Garage Bay Exit!)
    const car = new THREE.Group();
    car.position.set(0, liftY, 0);
    car.rotation.y = Math.PI * 0.5; // +Z nose points toward +X!

    const bodyMat = stdMat({ color: '#e63946', roughness: 0.24, metalness: 0.55 });
    const trimMat = stdMat({ color: '#1b1f26', roughness: 0.45, metalness: 0.5 });
    const glassMat = stdMat({ color: '#1e293b', roughness: 0.12, metalness: 0.78 });
    const neonStripMat = basicMat({ color: 0x22d3ee, transparent: true, opacity: 0.95 });
    const hoodDecalMat = basicMat({ transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const roofDecalMat = basicMat({ transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });

    // Underbody chassis + diffuser + dual chrome exhaust tips
    car.add(makeBox(3.15, 0.26, 6.4, trimMat, 0, 0.42, 0));
    car.add(makeBox(2.98, 0.72, 6.05, bodyMat, 0, 0.82, 0));
    // Sculpted sloped hood + front splitter
    const hood = makeBox(2.8, 0.38, 2.08, bodyMat, 0, 1.0, 1.98);
    hood.rotation.x = 0.15;
    car.add(hood);
    car.add(makeBox(3.05, 0.1, 0.55, trimMat, 0, 0.32, 3.05));
    // Hood decal plane
    const hoodDecal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.15, 1.9)), hoodDecalMat);
    hoodDecal.rotation.x = -Math.PI * 0.5 + 0.15;
    hoodDecal.position.set(0, 1.22, 1.98);
    car.add(hoodDecal);
    // Sleek cabin greenhouse + roof cap + decal
    car.add(makeBox(2.44, 0.72, 2.68, glassMat, 0, 1.44, -0.25));
    car.add(makeBox(2.26, 0.15, 1.92, bodyMat, 0, 1.84, -0.35));
    const roofDecal = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(1.9, 1.6)), roofDecalMat);
    roofDecal.rotation.x = -Math.PI * 0.5;
    roofDecal.position.set(0, 1.93, -0.35);
    car.add(roofDecal);
    // Side mirrors
    for (const sx of [-1.42, 1.42]) {
      car.add(makeBox(0.32, 0.18, 0.22, bodyMat, sx, 1.32, 0.65));
    }
    // Aggressive rear wing spoiler
    for (const sx of [-0.92, 0.92]) {
      car.add(makeBox(0.11, 0.56, 0.36, trimMat, sx, 1.4, -2.72));
    }
    const wing = makeBox(3.02, 0.12, 0.68, bodyMat, 0, 1.72, -2.78);
    wing.rotation.x = -0.16;
    car.add(wing);
    // LED headlights, red taillights, dual chrome exhausts
    for (const sx of [-1.0, 1.0]) {
      const hl = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.6, 0.22)), basicMat({ color: 0xf0fdff }));
      hl.position.set(sx, 0.86, 3.04);
      car.add(hl);
      const tl = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.68, 0.2)), basicMat({ color: 0xff2b43 }));
      tl.rotation.y = Math.PI;
      tl.position.set(sx, 0.92, -3.04);
      car.add(tl);
    }
    for (const sx of [-0.62, 0.62]) {
      const ex = makeCyl(0.13, 0.13, 0.34, 10, chromeMat, sx, 0.44, -3.14);
      ex.rotation.x = Math.PI * 0.5;
      car.add(ex);
    }
    // Side neon strips
    for (const sx of [-1.52, 1.52]) {
      car.add(makeBox(0.09, 0.09, 3.9, neonStripMat, sx, 0.34, 0, false, false));
    }
    // 4 Wide alloy sports wheels with red brake calipers
    const tireGeo = trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.48, 16));
    tireGeo.rotateZ(Math.PI * 0.5);
    const rimGeo = trackGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.5, 12));
    rimGeo.rotateZ(Math.PI * 0.5);
    for (const sx of [-1.48, 1.48]) {
      for (const sz of [-1.92, 1.96]) {
        const w = new THREE.Group();
        w.position.set(sx, 0.54, sz);
        w.add(new THREE.Mesh(tireGeo, tireMat));
        w.add(new THREE.Mesh(rimGeo, chromeMat));
        w.add(makeBox(0.53, 0.64, 0.09, trimMat, 0, 0, 0));
        w.add(makeBox(0.53, 0.09, 0.64, trimMat, 0, 0, 0));
        w.add(makeBox(0.16, 0.24, 0.18, redToolMat, sx < 0 ? -0.18 : 0.18, 0.08, 0.22));
        car.add(w);
      }
    }
    liftBay.add(car);
    roomGroup.add(liftBay);
    animState.carRefs = { bodyMat, neonPoolMat, neonStripMat, neonLight, hoodDecalMat, roofDecalMat, decalTex: null };
    applyGarageStyle(currentGarageStyle);

    addCollider(12.6, 21.4, 6.8, 14.3);

    // --- Paint & Neon Spray Booth (Left side) ---
    const booth = new THREE.Group();
    booth.position.set(5.2, 0, 9.8);
    const whiteFrame = stdMat({ color: '#eef2f5', roughness: 0.4 });
    const boothGlass = stdMat({ color: '#d8f1fa', roughness: 0.15, transparent: true, opacity: 0.28 });
    booth.add(makeBox(5.6, 0.18, 8.2, steelMat, 0, 0.09, 0));
    booth.add(makeBox(5.6, 4.9, 0.22, whiteFrame, 0, 2.45, -4.0));
    booth.add(makeBox(5.6, 4.9, 0.22, boothGlass, 0, 2.45, 4.0, false, false));
    booth.add(makeBox(0.22, 4.9, 8.2, whiteFrame, -2.7, 2.45, 0));
    booth.add(makeBox(5.6, 0.26, 8.2, whiteFrame, 0, 4.95, 0));
    // Glowing neon tube rack on booth wall
    ['#22d3ee', '#f43f5e', '#fbbf24', '#10b981'].forEach((nc, i) => {
      booth.add(makeBox(0.14, 2.8, 0.14, basicMat({ color: nc }), -2.4, 2.5, -2.0 + i * 1.3, false, false));
    });
    // Spray paint can shelf
    booth.add(makeBox(1.6, 1.35, 3.8, steelMat, -1.5, 0.72, 0));
    ['#e63946', '#14b8a6', '#3b82f6', '#f97316', '#8b5cf6', '#eab308'].forEach((pc, i) => {
      booth.add(makeCyl(0.16, 0.16, 0.52, 8, stdMat({ color: pc, roughness: 0.3 }), -1.5, 1.66, -1.35 + i * 0.54));
    });
    roomGroup.add(booth);
    addCollider(2.0, 8.4, 5.4, 14.2);
    addInteractable({ type: 'panel', label: '🎨 Boya & Neon Atölyesi', x: 10.2, z: 10.4, r: 4.5 });

    // --- Engine & Dyno Tuning Bench (Right side) ---
    const dyno = new THREE.Group();
    dyno.position.set(28.4, 0, 9.8);
    addShadowDisc(roomGroup, 28.4, 9.8, 3.2, 4.5, 0.52);
    dyno.add(makeBox(4.8, 1.95, 7.6, steelMat, 0, 0.98, 0));
    dyno.add(makeBox(5.1, 0.22, 8.0, stdMat({ color: '#9c7853', roughness: 0.72 }), 0, 2.02, 0));
    // Pegboard backing
    dyno.add(makeBox(0.22, 3.2, 7.2, stdMat({ color: '#2b3138', roughness: 0.85 }), 2.25, 3.65, 0));
    // Mini V8 Chrome Engine Block on stand
    const eng = new THREE.Group();
    eng.position.set(-0.6, 2.15, -1.4);
    eng.add(makeBox(1.2, 0.9, 1.5, stdMat({ color: '#94a3b8', roughness: 0.35, metalness: 0.8 }), 0, 0.45, 0));
    const bankL = makeBox(0.55, 0.45, 1.4, redToolMat, -0.45, 0.92, 0); bankL.rotation.z = 0.5;
    const bankR = makeBox(0.55, 0.45, 1.4, redToolMat, 0.45, 0.92, 0); bankR.rotation.z = -0.5;
    eng.add(bankL, bankR);
    eng.add(makeCyl(0.32, 0.32, 0.4, 12, chromeMat, 0, 1.18, 0.4));
    dyno.add(eng);
    // Dyno monitor showing glowing torque/HP graph
    const dynoTex = texLib.makeDynoScreenTex();
    const mon = new THREE.Group();
    mon.position.set(-0.2, 2.14, 1.9);
    mon.rotation.y = -Math.PI * 0.42;
    mon.add(makeBox(2.3, 1.5, 0.18, stdMat({ color: '#1b212a', roughness: 0.4 }), 0, 1.15, 0));
    const monScreen = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(2.08, 1.28)),
      basicMat({ map: dynoTex || undefined, color: dynoTex ? 0xffffff : '#22d3ee' })
    );
    monScreen.position.set(0, 1.15, 0.11);
    mon.add(monScreen);
    dyno.add(mon);
    roomGroup.add(dyno);
    addCollider(25.4, 31.8, 5.6, 14.0);
    addInteractable({ type: 'panel', label: '🔧 Motor & Modifiye Tezgahı', x: 23.4, z: 10.4, r: 4.5 });

    // Rolling Red Tool Chests against back wall
    for (const cx of [10.6, 23.4]) {
      const tc = new THREE.Group();
      tc.position.set(cx, 0, 2.8);
      tc.add(makeBox(2.8, 2.3, 1.5, redToolMat, 0, 1.28, 0));
      for (let d = 0; d < 4; d++) {
        tc.add(makeBox(2.4, 0.08, 0.12, chromeMat, 0, 0.56 + d * 0.48, 0.78));
      }
      for (const wx of [-1.1, 1.1]) {
        for (const wz of [-0.5, 0.5]) {
          tc.add(makeCyl(0.16, 0.16, 0.14, 8, tireMat, wx, 0.16, wz));
        }
      }
      roomGroup.add(tc);
    }
    addCollider(9.0, 12.2, 1.8, 3.8);
    addCollider(21.8, 25.0, 1.8, 3.8);

    // Stacked rubber racing tires & oil drums
    addStackedTires(roomGroup, 4.0, 3.2, 4);
    addStackedTires(roomGroup, 5.4, 3.4, 2);
    addStackedTires(roomGroup, 30.0, 3.2, 3);
    addStackedTires(roomGroup, 3.8, 19.2, 3);
    addOilDrum(roomGroup, 29.8, 19.2, '#d6493e');
    addOilDrum(roomGroup, 28.2, 20.0, '#2563eb');
    addCollider(2.6, 6.4, 2.0, 4.2);
    addCollider(28.8, 31.4, 2.0, 4.2);

    // Garage Bay Exit ("🏎️ Araca Bin & Dışarı Sür") — checkered roll-up door on right-front wall
    const bayDoor = new THREE.Group();
    bayDoor.position.set(INT_W - WALL_T - 0.08, 0, 17.8);
    bayDoor.add(makeBox(0.32, 5.6, 4.8, stdMat({ color: '#8f98a3', roughness: 0.45, metalness: 0.6 }), 0, 2.8, 0));
    for (let y = 0.6; y < 5.4; y += 0.65) {
      bayDoor.add(makeBox(0.36, 0.08, 4.7, steelMat, -0.02, y, 0));
    }
    // Beacon glow above bay door
    const beaconMat = basicMat({ color: 0x10b981 });
    bayDoor.add(makeCyl(0.24, 0.24, 0.36, 10, beaconMat, -0.18, 5.95, 0, false, false));
    animState.garageBeaconMat = beaconMat;
    roomGroup.add(bayDoor);
    // Floor drive-out arrow pad
    const exitPad = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(4.4, 3.2)),
      basicMat({ map: hazardTex || undefined, color: hazardTex ? 0xffffff : '#10b981', transparent: true, opacity: 0.85 })
    );
    exitPad.rotation.x = -Math.PI * 0.5;
    exitPad.position.set(27.0, 0.04, 17.6);
    roomGroup.add(exitPad);

    const bayBadge = texLib.makeBadgeTex('🏁 Yarışa Çık', 'rgba(16,44,34,0.9)', '#10b981', '#d1fae5');
    if (bayBadge) {
      const bm = new THREE.SpriteMaterial({ map: bayBadge, transparent: true, opacity: 0.94, depthWrite: false });
      trackMat(bm);
      const bs = new THREE.Sprite(bm);
      bs.scale.set(4.1, 0.96, 1);
      bs.position.set(27.2, 2.35, 17.6);
      roomGroup.add(bs);
    }

    addInteractable({ type: 'drive_race', label: '🏎️ Araca Bin & Dışarı Sür', x: 25.4, z: 18.2, r: 4.5 });

    // Overhead industrial workshop lights
    addHangingLantern(roomGroup, 13.0, 6.2, 10.6, 0xfff0d4, 3.2, 0.9, true);
    addHangingLantern(roomGroup, 21.0, 6.2, 10.6, 0xfff0d4, 3.2, 0.9, true);
  }

  // --- 5. Blacksmith (Demirci Atölyesi) ---

  function buildBlacksmith() {
    const stoneMat = stdMat({ color: '#5c5550', roughness: 0.94 });
    const darkStone = stdMat({ color: '#38332f', roughness: 0.95 });
    const oakMat = stdMat({ color: '#593d25', roughness: 0.82 });
    const ironMat = stdMat({ color: '#2b2d33', roughness: 0.36, metalness: 0.85 });
    const steelMat = stdMat({ color: '#9ca8b8', roughness: 0.22, metalness: 0.9 });

    // Ember dust ring on floor around forge
    const emberPool = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(11.0, 8.0)),
      basicMat({ map: fireGlowTex, color: 0xff6b2b, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    emberPool.rotation.x = -Math.PI * 0.5;
    emberPool.position.set(10.5, 0.04, 6.2);
    roomGroup.add(emberPool);

    // Roaring Glowing Forge Furnace (back-left)
    const forge = new THREE.Group();
    forge.position.set(10.5, 0, 3.6);
    addShadowDisc(roomGroup, 10.5, 3.8, 4.6, 2.8, 0.6);
    forge.add(makeBox(8.2, 1.9, 4.0, stoneMat, 0, 0.95, 0));
    forge.add(makeBox(1.8, 2.8, 3.8, darkStone, -3.1, 3.2, 0));
    forge.add(makeBox(1.8, 2.8, 3.8, darkStone, 3.1, 3.2, 0));
    forge.add(makeBox(8.0, 1.1, 4.1, stoneMat, 0, 4.8, 0));
    // Tapering stone chimney hood
    forge.add(makeBox(6.0, 4.5, 3.0, darkStone, 0, 7.5, -0.4));
    // Hot glowing coal bed
    forge.add(makeBox(4.3, 0.36, 2.4, basicMat({ color: 0xff5a1f }), 0, 1.96, 0.35, false, false));
    // Coal bin + iron tongs beside forge
    forge.add(makeBox(2.2, 1.4, 2.0, oakMat, -5.6, 0.7, 0.4));
    forge.add(makeBox(1.8, 0.6, 1.6, stdMat({ color: '#1b1a1c', roughness: 0.96 }), -5.6, 1.5, 0.4));
    roomGroup.add(forge);
    addFlameCluster(roomGroup, 10.5, 2.05, 4.1, 1.35, 3.4, 22);
    addCollider(5.0, 14.9, 1.4, 5.9);

    // Water Quench Trough
    const trough = new THREE.Group();
    trough.position.set(10.0, 0, 11.2);
    addShadowDisc(roomGroup, 10.0, 11.2, 2.3, 1.5, 0.5);
    trough.add(makeBox(3.8, 1.32, 2.0, oakMat, 0, 0.66, 0));
    trough.add(makeBox(3.96, 0.14, 2.16, ironMat, 0, 0.38, 0));
    trough.add(makeBox(3.96, 0.14, 2.16, ironMat, 0, 1.05, 0));
    const water = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(3.32, 1.52)),
      stdMat({ color: '#2b7a8c', roughness: 0.12, metalness: 0.35, transparent: true, opacity: 0.9 })
    );
    water.rotation.x = -Math.PI * 0.5;
    water.position.y = 1.28;
    trough.add(water);
    roomGroup.add(trough);
    addCollider(7.9, 12.1, 9.9, 12.5);

    // Anvil on Banded Oak Stump
    const anvilGrp = new THREE.Group();
    anvilGrp.position.set(16.6, 0, 10.8);
    addShadowDisc(roomGroup, 16.6, 10.8, 1.55, 1.55, 0.55);
    anvilGrp.add(makeCyl(0.95, 1.05, 1.25, 12, oakMat, 0, 0.625, 0));
    anvilGrp.add(makeCyl(1.02, 1.02, 0.12, 12, ironMat, 0, 0.38, 0));
    anvilGrp.add(makeCyl(0.98, 0.98, 0.12, 12, ironMat, 0, 1.0, 0));
    // Forged steel anvil
    anvilGrp.add(makeBox(1.5, 0.28, 0.9, ironMat, 0, 1.38, 0));
    anvilGrp.add(makeBox(0.92, 0.54, 0.58, ironMat, 0, 1.72, 0));
    anvilGrp.add(makeBox(1.85, 0.34, 0.72, ironMat, -0.05, 2.08, 0));
    const horn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.95, 8)), ironMat);
    horn.rotation.z = -Math.PI * 0.5;
    horn.position.set(1.22, 2.08, 0);
    anvilGrp.add(horn);
    // Glowing red-hot blade blank + hammer resting on top
    anvilGrp.add(makeBox(1.35, 0.08, 0.2, basicMat({ color: 0xff6b2b }), 0.1, 2.3, 0.05, false, false));
    roomGroup.add(anvilGrp);
    addCollider(15.2, 18.0, 9.5, 12.1);
    addInteractable({ type: 'panel', label: '🔨 Silah & Alet Geliştir', x: 16.6, z: 13.0, r: 4.5 });

    // 3D Weapon Rack against back-right wall
    const rack = new THREE.Group();
    rack.position.set(25.6, 0, 3.6);
    addShadowDisc(roomGroup, 25.6, 3.6, 3.9, 1.4, 0.48);
    rack.add(makeBox(6.8, 0.3, 1.4, oakMat, 0, 0.15, 0));
    rack.add(makeBox(0.32, 4.6, 0.5, oakMat, -3.1, 2.3, -0.25));
    rack.add(makeBox(0.32, 4.6, 0.5, oakMat, 3.1, 2.3, -0.25));
    rack.add(makeBox(6.4, 0.28, 0.36, oakMat, 0, 3.85, -0.2));
    rack.add(makeBox(6.4, 0.28, 0.36, oakMat, 0, 1.9, -0.2));

    // Gleaming swords, battle-axe & pickaxes
    for (let i = 0; i < 4; i++) {
      const wx = -2.2 + i * 1.1;
      const bladeMat = i === 3 ? stdMat({ color: '#7ee8fa', roughness: 0.15, metalness: 0.75, emissive: '#1e6e8c', emissiveIntensity: 0.45 }) : steelMat;
      rack.add(makeBox(0.18, 2.8, 0.08, bladeMat, wx, 2.65, 0.12));
      rack.add(makeBox(0.66, 0.12, 0.18, stdMat({ color: '#b58d3d', roughness: 0.35, metalness: 0.8 }), wx, 1.25, 0.12));
      rack.add(makeCyl(0.08, 0.08, 0.58, 6, oakMat, wx, 0.92, 0.12));
    }
    // Round studded shields on right bay
    const shieldWood = stdMat({ color: '#7c4331', roughness: 0.75 });
    for (const [sy, sz] of [[3.2, 0.2], [1.4, 0.22]]) {
      const sh = makeCyl(0.92, 0.92, 0.14, 16, shieldWood, 2.15, sy, sz);
      sh.rotation.x = Math.PI * 0.5;
      rack.add(sh);
      const boss = makeCyl(0.24, 0.28, 0.2, 10, steelMat, 2.15, sy, sz + 0.05);
      boss.rotation.x = Math.PI * 0.5;
      rack.add(boss);
    }
    roomGroup.add(rack);
    addCollider(21.8, 29.5, 1.8, 5.1);
    addInteractable({ type: 'panel', label: '🔨 Silah & Alet Geliştir', x: 25.6, z: 7.4, r: 4.5 });

    // Grindstone wheel + stacked ingot crates
    const gr = new THREE.Group();
    gr.position.set(28.4, 0, 14.5);
    gr.add(makeBox(1.8, 1.4, 0.9, oakMat, 0, 0.7, 0));
    const wheel = makeCyl(0.95, 0.95, 0.34, 16, stdMat({ color: '#9c958b', roughness: 0.95 }), 0, 1.55, 0);
    wheel.rotation.x = Math.PI * 0.5;
    gr.add(wheel);
    roomGroup.add(gr);
    addCollider(27.0, 29.8, 13.4, 15.6);

    addOilDrum(roomGroup, 4.2, 15.2, '#474340');
    addOilDrum(roomGroup, 4.5, 17.0, '#614128');
    addCollider(3.0, 5.6, 14.2, 18.0);
    addHangingLantern(roomGroup, 16.6, 5.6, 11.2, 0xffaa55, 3.6, 0.92, true);
    addHangingLantern(roomGroup, 25.6, 5.6, 6.4, 0xffaa55, 3.6, 0.85, false);
  }

  // --- 6. Market (Kasaba Pazarı) ---

  function buildMarket() {
    const oakMat = stdMat({ color: '#7a5433', roughness: 0.8 });
    const lightWood = stdMat({ color: '#b58b5b', roughness: 0.82 });
    const creamMat = stdMat({ color: '#f5ecd9', roughness: 0.88 });
    const tealMat = stdMat({ color: '#3b7c8a', roughness: 0.82 });
    const terraMat = stdMat({ color: '#c45b47', roughness: 0.82 });

    // Overhead festive pennant bunting garland strung across market
    const buntingCols = [0xd9534f, 0xf0ad4e, 0x5bc0de, 0x5cb85c, 0xf7e7be];
    for (let i = 0; i < 11; i++) {
      const t = i / 10;
      const bx = 3.5 + t * 27.0;
      const sag = Math.sin(t * Math.PI) * 1.15;
      const flag = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(0.45, 0.95, 3)),
        stdMat({ color: buntingCols[i % buntingCols.length], roughness: 0.82 })
      );
      flag.rotation.x = Math.PI;
      flag.position.set(bx, 7.6 - sag, 10.6);
      roomGroup.add(flag);
    }

    // Timber Produce Stall (Back-Left)
    const st1 = new THREE.Group();
    st1.position.set(9.4, 0, 5.2);
    addShadowDisc(roomGroup, 9.4, 5.2, 5.4, 2.5, 0.48);
    st1.add(makeBox(9.6, 2.0, 2.8, oakMat, 0, 1.0, 0));
    for (const px of [-4.5, 4.5]) {
      st1.add(makeBox(0.36, 5.2, 0.36, oakMat, px, 2.6, 1.2));
      st1.add(makeBox(0.36, 5.6, 0.36, oakMat, px, 2.8, -1.2));
    }
    // Striped teal & cream awning
    for (let i = 0; i < 8; i++) {
      const stripe = makeBox(1.26, 0.22, 3.6, i % 2 === 0 ? tealMat : creamMat, -4.4 + i * 1.26, 5.15, 0.2);
      stripe.rotation.x = 0.22;
      st1.add(stripe);
    }
    // Crates overflowing with colorful 3D apples, oranges, pumpkins & cabbages
    const produceCols = ['#d93b3b', '#f28c28', '#5c9e47', '#f5c542', '#7e488f'];
    for (let c = 0; c < 4; c++) {
      const cx = -3.2 + c * 2.15;
      st1.add(makeBox(1.75, 0.72, 1.4, lightWood, cx, 2.34, 0.35));
      for (let f = 0; f < 6; f++) {
        const fruit = new THREE.Mesh(
          trackGeo(new THREE.SphereGeometry(0.28, 8, 7)),
          stdMat({ color: produceCols[(c + (f % 2)) % produceCols.length], roughness: 0.65 })
        );
        fruit.position.set(cx + ((f % 3) - 1) * 0.45, 2.75 + Math.floor(f / 3) * 0.24, 0.1 + (f % 2) * 0.42);
        st1.add(fruit);
      }
    }
    roomGroup.add(st1);
    addCollider(4.2, 14.6, 2.2, 7.2);
    addInteractable({ type: 'panel', label: '🛒 Pazar Alışverişi', x: 9.4, z: 9.4, r: 4.5 });

    // Timber Seed & Grain Stall (Back-Right)
    const st2 = new THREE.Group();
    st2.position.set(24.6, 0, 5.2);
    addShadowDisc(roomGroup, 24.6, 5.2, 5.4, 2.5, 0.48);
    st2.add(makeBox(9.6, 2.0, 2.8, oakMat, 0, 1.0, 0));
    for (const px of [-4.5, 4.5]) {
      st2.add(makeBox(0.36, 5.2, 0.36, oakMat, px, 2.6, 1.2));
      st2.add(makeBox(0.36, 5.6, 0.36, oakMat, px, 2.8, -1.2));
    }
    for (let i = 0; i < 8; i++) {
      const stripe = makeBox(1.26, 0.22, 3.6, i % 2 === 0 ? terraMat : creamMat, -4.4 + i * 1.26, 5.15, 0.2);
      stripe.rotation.x = 0.22;
      st2.add(stripe);
    }
    // Plump burlap seed sacks displaying colorful grain tops
    const burlapMat = stdMat({ color: '#c4a478', roughness: 0.96 });
    const grainCols = ['#e6b84c', '#7c629c', '#5fa352', '#d97736'];
    for (let s = 0; s < 4; s++) {
      const sx = -3.1 + s * 2.05;
      st2.add(makeCyl(0.62, 0.72, 1.3, 10, burlapMat, sx, 2.64, 0.15));
      st2.add(makeCyl(0.54, 0.54, 0.22, 10, stdMat({ color: grainCols[s], roughness: 0.85 }), sx, 3.24, 0.15));
    }
    roomGroup.add(st2);
    addCollider(19.4, 29.8, 2.2, 7.2);
    addInteractable({ type: 'panel', label: '🛒 Pazar Alışverişi', x: 24.6, z: 9.4, r: 4.5 });

    // Side-Left Fishing Rods & Artisan Honey/Jam Jars Counter
    const leftStall = new THREE.Group();
    leftStall.position.set(4.8, 0, 14.2);
    addShadowDisc(roomGroup, 4.8, 14.2, 2.6, 3.6, 0.48);
    leftStall.add(makeBox(3.4, 2.0, 6.2, oakMat, 0, 1.0, 0));
    leftStall.add(makeBox(3.6, 0.22, 6.5, lightWood, 0, 2.08, 0));
    // Rows of glowing honey, jam & berry glass jars
    const jarCols = ['#f2b844', '#c83e4d', '#6d4c9a', '#6eb863', '#f28a3d'];
    for (let j = 0; j < 6; j++) {
      leftStall.add(makeCyl(0.28, 0.28, 0.56, 10, stdMat({ color: jarCols[j % jarCols.length], roughness: 0.24, metalness: 0.05 }), -0.45, 2.48, -2.1 + j * 0.85));
      leftStall.add(makeCyl(0.22, 0.22, 0.14, 10, creamMat, -0.45, 2.8, -2.1 + j * 0.85));
    }
    // Barrel of upright fishing rods
    leftStall.add(makeCyl(0.75, 0.65, 1.45, 12, oakMat, 0.85, 0.72, 3.8));
    for (let r = 0; r < 3; r++) {
      const rod = makeCyl(0.035, 0.06, 4.4, 6, stdMat({ color: '#c49a52', roughness: 0.6 }), 0.75 + (r - 1) * 0.22, 2.85, 3.8 + (r - 1) * 0.18);
      rod.rotation.z = (r - 1) * 0.12;
      leftStall.add(rod);
    }
    roomGroup.add(leftStall);
    addCollider(2.2, 7.6, 10.6, 18.4);
    addInteractable({ type: 'panel', label: '🛒 Pazar Alışverişi', x: 9.8, z: 14.4, r: 4.5 });

    // Side-Right Wooden Florist & Bread Market Cart
    const cart = new THREE.Group();
    cart.position.set(28.8, 0, 14.4);
    addShadowDisc(roomGroup, 28.8, 14.4, 2.5, 3.5, 0.5);
    cart.add(makeBox(3.4, 1.45, 5.4, lightWood, 0, 1.55, 0));
    for (const wz of [-1.8, 1.8]) {
      const wh = makeCyl(0.95, 0.95, 0.22, 14, oakMat, -1.78, 0.95, wz);
      wh.rotation.z = Math.PI * 0.5;
      cart.add(wh);
    }
    // Fresh golden loaves & bright flower pots on top of cart
    for (let b = 0; b < 3; b++) {
      const loaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.45, 9, 7)), stdMat({ color: '#d49042', roughness: 0.85 }));
      loaf.scale.set(1.2, 0.62, 0.82);
      loaf.position.set(-0.55, 2.48, -1.6 + b * 1.15);
      cart.add(loaf);
    }
    const bloomCols = ['#e85d75', '#f5b841', '#c77dff'];
    for (let f = 0; f < 3; f++) {
      cart.add(makeCyl(0.32, 0.24, 0.44, 8, stdMat({ color: '#b86843', roughness: 0.85 }), 0.72, 2.48, -1.5 + f * 1.5));
      const bl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.34, 8, 7)), stdMat({ color: bloomCols[f], roughness: 0.65 }));
      bl.position.set(0.72, 2.86, -1.5 + f * 1.5);
      cart.add(bl);
    }
    roomGroup.add(cart);
    addPottedPlant(roomGroup, 29.8, 19.6, 0.92);
    addCollider(26.2, 31.4, 11.2, 17.6);

    addPottedPlant(roomGroup, 3.4, 3.4, 1.0);
    addPottedPlant(roomGroup, 30.6, 3.4, 1.0);
    addHangingLantern(roomGroup, 17.0, 5.8, 10.6, 0xffd580, 3.6, 0.95, true);
    addHangingLantern(roomGroup, 9.4, 5.8, 6.2, 0xffd580, 3.4, 0.72, false);
    addHangingLantern(roomGroup, 24.6, 5.8, 6.2, 0xffd580, 3.4, 0.72, false);
  }

  // --- 7. Town Hall (Belediye Meclis Salonu) ---

  function buildTownHall() {
    const walnutMat = stdMat({ color: '#4d321f', roughness: 0.66 });
    const goldMat = stdMat({ color: '#d9b146', roughness: 0.28, metalness: 0.85 });
    const velvetMat = stdMat({ color: '#7c1f35', roughness: 0.9 });
    const marbleMat = stdMat({ color: '#ece6da', roughness: 0.35, metalness: 0.08 });

    // Grand Red-Carpet Aisle running from entrance up to dais
    const carpet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.6, 0.06, 13.8)),
      velvetMat
    );
    carpet.position.set(17.0, 0.03, 13.8);
    carpet.receiveShadow = true;
    roomGroup.add(carpet);
    // Gleaming gold border trim along carpet sides
    for (const gx of [13.85, 20.15]) {
      roomGroup.add(makeBox(0.24, 0.07, 13.8, goldMat, gx, 0.035, 13.8, false, true));
    }

    // 2-step elevated marble/oak council dais at back
    roomGroup.add(makeBox(16.6, 0.26, 6.8, marbleMat, 17.0, 0.13, 4.8));
    roomGroup.add(makeBox(14.8, 0.28, 5.6, walnutMat, 17.0, 0.38, 4.2));

    // Velvet Banners with golden SCI civic crest
    const bannerTex = texLib.makeBannerTex('#6c2038', '#e5c158');
    const bMat = stdMat({ map: bannerTex || undefined, color: bannerTex ? 0xffffff : '#6c2038', roughness: 0.88, side: THREE.DoubleSide });
    for (const [bx, bz, ry] of [
      [11.4, 1.42, 0],
      [22.6, 1.42, 0],
      [1.42, 16.0, Math.PI * 0.5],
      [32.58, 16.0, -Math.PI * 0.5],
    ]) {
      const bn = new THREE.Group();
      bn.position.set(bx, 5.8, bz);
      bn.rotation.y = ry;
      const rod = makeCyl(0.1, 0.1, 3.0, 8, goldMat, 0, 2.15, 0);
      rod.rotation.z = Math.PI * 0.5;
      bn.add(rod);
      const cloth = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(2.4, 4.4)), bMat);
      bn.add(cloth);
      bn.add(makeBox(2.4, 0.22, 0.08, goldMat, 0, -2.25, 0.02));
      roomGroup.add(bn);
    }

    // Law Bookshelves flanking back corners
    addBookshelf(roomGroup, 6.2, 2.0, 4.2, 6.0, 0);
    addBookshelf(roomGroup, 27.8, 2.0, 4.2, 6.0, 0);
    addCollider(3.8, 8.6, 1.3, 3.0);
    addCollider(25.4, 30.2, 1.3, 3.0);

    // Carved Mayor Oak Desk centered on dais
    const desk = new THREE.Group();
    desk.position.set(17.0, 0.52, 4.9);
    addShadowDisc(roomGroup, 17.0, 5.1, 4.4, 2.2, 0.5);
    desk.add(makeBox(7.2, 2.15, 2.5, walnutMat, 0, 1.08, 0));
    desk.add(makeBox(7.7, 0.26, 2.95, walnutMat, 0, 2.24, 0));
    // Gold front trim frame on desk
    desk.add(makeBox(6.2, 1.35, 0.12, goldMat, 0, 1.12, 1.28));
    desk.add(makeBox(5.85, 1.08, 0.14, walnutMat, 0, 1.12, 1.3));
    // Leather blotter, brass gavel, town charter scroll, green banker's lamp
    desk.add(makeBox(2.2, 0.06, 1.25, stdMat({ color: '#1b4332', roughness: 0.7 }), 0, 2.4, 0.1));
    const gavelHead = makeCyl(0.14, 0.14, 0.45, 8, walnutMat, 1.9, 2.54, 0.1);
    gavelHead.rotation.z = Math.PI * 0.5;
    desk.add(gavelHead);
    desk.add(makeBox(0.32, 0.16, 0.32, goldMat, 1.9, 2.44, 0.38));
    desk.add(makeCyl(0.16, 0.2, 0.48, 8, goldMat, -2.3, 2.6, -0.35));
    desk.add(makeBox(0.85, 0.32, 0.42, stdMat({ color: '#15803d', roughness: 0.25 }), -2.3, 2.95, -0.25));
    // Tall tufted crimson Mayor's wingback chair behind desk
    desk.add(makeBox(2.3, 3.2, 0.42, velvetMat, 0, 2.3, -2.0));
    desk.add(makeBox(2.45, 0.24, 0.48, goldMat, 0, 3.92, -2.0));
    roomGroup.add(desk);
    addCollider(12.8, 21.2, 2.2, 7.2);
    addInteractable({ type: 'panel', label: '🏛️ Sıralama & Yönetim', x: 17.0, z: 9.4, r: 4.5 });

    // Golden Leaderboard Podium at (25.6, 9.6)
    const pod = new THREE.Group();
    pod.position.set(25.6, 0, 9.6);
    pod.rotation.y = -0.35;
    addShadowDisc(roomGroup, 25.6, 9.6, 2.3, 1.7, 0.52);
    // 1st / 2nd / 3rd marble steps
    pod.add(makeBox(3.4, 1.25, 2.0, marbleMat, 0, 0.625, 0));
    pod.add(makeBox(1.3, 2.1, 1.7, marbleMat, 0, 1.05, 0));
    pod.add(makeBox(1.1, 1.6, 1.6, marbleMat, -1.2, 0.8, 0));
    pod.add(makeBox(1.1, 1.4, 1.6, marbleMat, 1.2, 0.7, 0));
    // Giant gleaming Golden Trophy Cup on #1 pedestal!
    pod.add(makeBox(0.85, 0.24, 0.85, walnutMat, 0, 2.22, 0));
    pod.add(makeCyl(0.18, 0.34, 0.55, 10, goldMat, 0, 2.58, 0));
    pod.add(makeCyl(0.58, 0.22, 0.85, 14, goldMat, 0, 3.22, 0));
    // Subtle trophy sparkle halo
    const tGlow = new THREE.SpriteMaterial({
      map: warmGlowTex,
      color: 0xffd700,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    trackMat(tGlow);
    const ts = new THREE.Sprite(tGlow);
    ts.position.set(0, 3.45, 0.2);
    ts.scale.set(2.4, 2.4, 1);
    pod.add(ts);
    roomGroup.add(pod);
    addCollider(23.5, 27.7, 7.6, 11.4);
    addInteractable({ type: 'panel', label: '🏛️ Sıralama & Yönetim', x: 24.0, z: 12.6, r: 4.5 });

    // Civic Brass Globe on Walnut Pedestal (mirrored left side)
    const gl = new THREE.Group();
    gl.position.set(8.4, 0, 9.6);
    addShadowDisc(roomGroup, 8.4, 9.6, 1.5, 1.5, 0.5);
    gl.add(makeBox(1.6, 1.85, 1.6, walnutMat, 0, 0.925, 0));
    gl.add(makeCyl(0.12, 0.24, 0.4, 8, goldMat, 0, 2.02, 0));
    const globe = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.75, 16, 14)),
      stdMat({ color: '#3b7ea1', roughness: 0.42, metalness: 0.18 })
    );
    globe.position.y = 2.86;
    gl.add(globe);
    const meridian = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.84, 0.06, 8, 22)), goldMat);
    meridian.position.y = 2.86;
    gl.add(meridian);
    roomGroup.add(gl);
    addCollider(6.8, 10.0, 8.0, 11.2);

    // Bay-laurel topiary urns flanking front doorway & dais
    addPottedPlant(roomGroup, 10.2, 19.8, 1.05);
    addPottedPlant(roomGroup, 23.8, 19.8, 1.05);
    addPottedPlant(roomGroup, 4.0, 19.8, 0.95);
    addPottedPlant(roomGroup, 30.0, 19.8, 0.95);
  }

  // --- Public API ---

  function buildRanchInterior() {
    const wood = stdMat({ color: '#7c5433', roughness: 0.86 });
    const darkWood = stdMat({ color: '#4d321d', roughness: 0.9 });
    const hayMat = stdMat({ color: '#e3c261', roughness: 0.95 });
    const barnRed = stdMat({ color: '#9c3e33', roughness: 0.85 });
    const metal = stdMat({ color: '#9aa4ae', roughness: 0.36, metalness: 0.65 });
    const milkSilver = stdMat({ color: '#dce3eb', roughness: 0.25, metalness: 0.82 });
    const cowWhite = stdMat({ color: '#f7f3ea', roughness: 0.86 });
    const cowSpot = stdMat({ color: '#5c3c28', roughness: 0.88 });
    const wool = stdMat({ color: '#f4efe6', roughness: 0.95 });
    const waterMat = stdMat({ color: '#3eaee6', roughness: 0.15, transparent: true, opacity: 0.86 });

    for (const rz of [6.5, 13.0, 19.5]) {
      roomGroup.add(makeBox(30.0, 0.45, 0.45, darkWood, 17, 7.6, rz));
      for (const lx of [10, 24]) {
        const lg = new THREE.Group();
        lg.position.set(lx, 6.2, rz);
        lg.add(makeCyl(0.06, 0.06, 1.4, 6, darkWood, 0, 0.7, 0));
        lg.add(makeBox(0.55, 0.68, 0.55, basicMat({ color: 0xffd27a }), 0, 0, 0, false, false));
        roomGroup.add(lg);
      }
    }

    const signTex = texLib.makeSignTex('HAYVAN AHIRI', 'YEM SİLOSU • ÜRÜNLER • AHIR', '#4d2b1c', '#f2c868');
    const signMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.5, 2.5)), basicMat({ map: signTex || null, color: signTex ? 0xffffff : 0xffe4a0 }));
    signMesh.position.set(17, 6.0, 1.4);
    roomGroup.add(signMesh);

    for (let i = 0; i < 3; i++) {
      const sz = 6.2 + i * 5.2;
      roomGroup.add(makeBox(7.2, 0.22, 4.4, hayMat, 6.0, 0.11, sz));
      roomGroup.add(makeBox(7.4, 1.45, 0.24, wood, 6.0, 0.72, sz - 2.3));
      roomGroup.add(makeBox(0.24, 1.45, 4.8, wood, 9.6, 0.72, sz));
      roomGroup.add(makeBox(2.2, 0.7, 0.9, waterMat, 8.2, 0.35, sz + 1.1));
      colliders.push({ minX: 2.2, maxX: 9.8, minZ: sz - 2.4, maxZ: sz + 2.4 });
      if (i === 0) {
        const cow = new THREE.Group();
        cow.position.set(5.4, 0, sz);
        cow.add(makeBox(2.5, 1.35, 1.4, cowWhite, 0, 1.45, 0));
        cow.add(makeBox(1.1, 0.85, 1.46, cowSpot, 0.3, 1.6, 0));
        cow.add(makeBox(0.9, 0.9, 0.9, cowWhite, 1.55, 1.9, 0));
        for (const [lx, lz] of [[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]]) {
          cow.add(makeBox(0.32, 0.85, 0.32, cowWhite, lx, 0.42, lz));
        }
        roomGroup.add(cow);
      } else if (i === 1) {
        const sheep = new THREE.Group();
        sheep.position.set(5.4, 0, sz);
        sheep.add(makeBox(1.7, 1.1, 1.15, wool, 0, 1.05, 0));
        sheep.add(makeBox(0.6, 0.6, 0.55, darkWood, 1.05, 1.25, 0));
        for (const [lx, lz] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) {
          sheep.add(makeBox(0.22, 0.65, 0.22, darkWood, lx, 0.32, lz));
        }
        roomGroup.add(sheep);
      } else {
        for (const [hx, hz] of [[4.4, sz - 0.6], [6.2, sz + 0.5]]) {
          const hen = new THREE.Group();
          hen.position.set(hx, 0, hz);
          hen.add(makeBox(0.62, 0.52, 0.48, wool, 0, 0.48, 0));
          hen.add(makeBox(0.3, 0.3, 0.28, cowWhite, 0.32, 0.78, 0));
          hen.add(makeBox(0.14, 0.12, 0.14, barnRed, 0.34, 0.96, 0));
          roomGroup.add(hen);
        }
      }
    }

    roomGroup.add(makeBox(5.6, 1.35, 2.2, wood, 17, 0.68, 5.2));
    for (const mx of [15.4, 16.5, 18.2]) {
      roomGroup.add(makeCyl(0.34, 0.42, 1.15, 12, milkSilver, mx, 1.9, 5.2));
    }
    colliders.push({ minX: 14.0, maxX: 20.0, minZ: 4.0, maxZ: 6.4 });
    interactables.push({ type: 'venue', venueId: 'ranch', label: '🐄 Hayvan Çiftliği Yönetimi (Silo & Ürünler)', x: 17, z: 7.4 });

    roomGroup.add(makeCyl(2.4, 2.6, 6.2, 16, metal, 27.6, 3.1, 6.4));
    roomGroup.add(makeBox(2.2, 1.4, 1.8, darkWood, 26.2, 0.7, 7.6));
    colliders.push({ minX: 24.8, maxX: 30.4, minZ: 3.8, maxZ: 9.0 });
    interactables.push({ type: 'venue', venueId: 'ranch', label: '🌾 Yem Silosu (Yem Doldur / Topla)', x: 25.0, z: 8.6 });

    for (const [bx, by, bz] of [[27.4, 0.65, 13.0], [27.4, 0.65, 14.6], [27.4, 1.8, 13.8]]) {
      roomGroup.add(makeBox(2.3, 1.2, 1.5, hayMat, bx, by, bz));
    }
    colliders.push({ minX: 26.0, maxX: 29.0, minZ: 12.1, maxZ: 15.5 });
  }

  function configureInterior(buildingId, { garageStyle } = {}) {
    clearRoom();
    const id = (buildingId && BUILDING_THEMES[buildingId]) ? buildingId : 'homestead';
    activeBuildingId = id;
    if (garageStyle && typeof garageStyle === 'object') {
      currentGarageStyle = { ...currentGarageStyle, ...garageStyle };
    }

    const theme = BUILDING_THEMES[id];
    buildRoomShell(theme, id);
    const shellChildCount = roomGroup.children.length;

    if (id === 'homestead') buildHomestead(theme);
    else if (id === 'cafe') buildCafe();
    else if (id === 'arcade') buildArcade();
    else if (id === 'garage') buildGarage();
    else if (id === 'blacksmith') buildBlacksmith();
    else if (id === 'market') buildMarket();
    else if (id === 'townhall') buildTownHall();
    else if (id === 'ranch') buildRanchInterior();

    // Wall-preserving piecewise expansion into spacious 46×32 room (keeps wall-mounted props & garage bayDoor flush!)
    const expandX = (x34) => {
      if (x34 <= 2.0) return x34;                 // left-wall strips/banners stay flush
      if (x34 >= INT_W - 2.5) return x34;         // already using INT_W (e.g. garage bayDoor)
      if (x34 >= 32.0) return x34 + (INT_W - 34); // right-wall strips/banners stay flush
      return 2.8 + ((x34 - 2.0) / 30.0) * (INT_W - 5.6); // 17 -> 23, wide airy aisles!
    };
    const expandZ = (z24) => {
      if (z24 <= 5.5) return z24;                 // back-wall signs, fireplace, counters & shelves stay flush!
      return 5.5 + ((z24 - 5.5) / 16.5) * (INT_H - 8.0); // spread mid/front room across 32u depth!
    };

    for (let i = shellChildCount; i < roomGroup.children.length; i++) {
      const ch = roomGroup.children[i];
      ch.position.x = expandX(ch.position.x);
      ch.position.z = expandZ(ch.position.z);
    }
    for (const c of colliders) {
      const cx = (c.minX + c.maxX) * 0.5;
      const hw = (c.maxX - c.minX) * 0.5;
      const cz = (c.minZ + c.maxZ) * 0.5;
      const hd = (c.maxZ - c.minZ) * 0.5;
      const ncx = expandX(cx);
      const ncz = expandZ(cz);
      c.minX = ncx - hw;
      c.maxX = ncx + hw;
      c.minZ = ncz - hd;
      c.maxZ = ncz + hd;
    }
    for (const it of interactables) {
      it.x = expandX(it.x);
      it.z = expandZ(it.z);
    }
    for (const s of seats) {
      s.x = expandX(s.x);
      s.z = expandZ(s.z);
      s.lookX = expandX(s.lookX);
      s.lookZ = expandZ(s.lookZ);
    }
    for (const sp of animState.sparks) {
      sp.ox = expandX(sp.ox);
      sp.oz = expandZ(sp.oz);
    }

    // 3D Vintage Desk Telephone prop accurately placed on each NPC shop counter in 46×32 coords
    const PHONE_SPOTS = {
      cafe:       { x: 27.6, y: 2.42, z: 4.95 },
      arcade:     { x: 25.8, y: 2.32, z: 4.25 },
      townhall:   { x: 25.6, y: 2.90, z: 5.05 },
      market:     { x: 16.6, y: 2.12, z: 5.45 },
      blacksmith: { x: 21.8, y: 1.38, z: 12.8 },
      garage:     { x: 16.2, y: 1.92, z: 2.95 },
    };
    const pSpot = PHONE_SPOTS[id];
    if (pSpot) {
      const phoneG = new THREE.Group();
      const bodyMat = stdMat({ color: '#c83232', roughness: 0.35, metalness: 0.15 });
      const brassP = stdMat({ color: '#e6c15c', roughness: 0.28, metalness: 0.8 });
      phoneG.add(makeBox(0.85, 0.36, 0.72, bodyMat, 0, 0.18, 0));
      const handset = makeCyl(0.14, 0.14, 0.92, 8, bodyMat, 0, 0.56, 0.0);
      handset.rotation.z = Math.PI * 0.5;
      phoneG.add(handset);
      phoneG.add(makeCyl(0.16, 0.16, 0.08, 10, brassP, 0, 0.26, 0.34));
      const halo = new THREE.Mesh(
        trackGeo(new THREE.RingGeometry(0.58, 0.78, 24)),
        basicMat({ color: 0xffd27a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
      );
      halo.rotation.x = -Math.PI * 0.5;
      halo.position.y = 0.04;
      phoneG.add(halo);
      phoneG.position.set(pSpot.x, pSpot.y, pSpot.z);
      roomGroup.add(phoneG);
    }

    return { buildingId: activeBuildingId, seatsCount: seats.length, interactablesCount: interactables.length };
  }

  function setGarageCarStyle(style) {
    applyGarageStyle(style);
  }

  function isBlocked(x, z, r = 1.2) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return true;
    if (x < WALK_BOUNDS.minX || x > WALK_BOUNDS.maxX || z < WALK_BOUNDS.minZ || z > WALK_BOUNDS.maxZ) {
      return true;
    }
    const rad = Math.max(0, Number.isFinite(r) ? r : 1.2);
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (x + rad > c.minX && x - rad < c.maxX && z + rad > c.minZ && z - rad < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  function getInteractable(x, z) {
    // 1. Exit doormat always takes top priority
    const exitDist = Math.hypot(x - EXIT_POS.x, z - EXIT_POS.z);
    if (exitDist < 3.6) {
      return { type: 'exit', label: '🚪 Kasabaya Çık', x: EXIT_POS.x, z: EXIT_POS.z };
    }

    // 2. Active room interactables (r < 4.5, nearest wins)
    let bestIt = null;
    let bestItDist = 4.5;
    for (let i = 0; i < interactables.length; i++) {
      const it = interactables[i];
      const maxR = it.r !== undefined ? it.r : 4.5;
      const d = Math.hypot(x - it.x, z - it.z);
      if (d < Math.min(maxR, bestItDist)) {
        bestItDist = d;
        bestIt = it;
      }
    }
    if (bestIt) return { ...bestIt };

    // 3. Nearest sittable seat (r < 3.4)
    let bestSeat = null;
    let bestSeatDist = 3.4;
    for (let i = 0; i < seats.length; i++) {
      const s = seats[i];
      const d = Math.hypot(x - s.x, z - s.z);
      if (d < bestSeatDist) {
        bestSeatDist = d;
        bestSeat = s;
      }
    }
    if (bestSeat) {
      return { type: 'seat', seat: bestSeat, label: bestSeat.label || '🪑 Otur' };
    }
    return null;
  }

  function getSeats() {
    return seats.slice();
  }

  function update(time = 0, dt = 0.016) {
    const t = Number.isFinite(time) ? time : 0;
    const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 0, 0.1);

    // 1. Fireplace, forge & candle flames
    for (let i = 0; i < animState.flames.length; i++) {
      const f = animState.flames[i];
      const flick = 0.86 + Math.sin(t * 11.5 + f.phase) * 0.14 + Math.cos(t * 19.2 + f.phase * 1.7) * 0.08;
      f.mesh.scale.set(0.94 + Math.sin(t * 9.0 + f.phase) * 0.07, flick, 0.94 + Math.cos(t * 8.2 + f.phase) * 0.07);
      f.mesh.position.y = f.baseY * (0.94 + flick * 0.06);
    }

    // 2. Rising forge & fireplace embers
    for (let i = 0; i < animState.sparks.length; i++) {
      const sp = animState.sparks[i];
      const u = (t * sp.speed + sp.phase) % 1;
      sp.mesh.position.y = 0.4 + u * sp.maxH;
      sp.mesh.position.x = sp.ox + Math.sin(t * 4.2 + sp.phase) * 0.34;
      sp.mesh.position.z = sp.oz + Math.cos(t * 3.6 + sp.phase) * 0.24;
      const sc = Math.max(0.15, 1.0 - u * 0.88);
      sp.mesh.scale.setScalar(sc);
    }

    // 3. Hanging lanterns & fire point light shimmer
    for (let i = 0; i < animState.lanterns.length; i++) {
      const l = animState.lanterns[i];
      const pulse = 0.9 + Math.sin(t * 3.8 + l.phase) * 0.07 + Math.cos(t * 8.4 + l.phase * 2.1) * 0.04;
      if (l.pointLight) l.pointLight.intensity = l.baseIntensity * pulse;
      if (l.haloMat) l.haloMat.opacity = clamp(l.baseOpacity * pulse, 0.1, 0.95);
    }

    // 4. Floating dust motes in diagonal light shafts
    for (let i = 0; i < animState.dustMotes.length; i++) {
      const m = animState.dustMotes[i];
      m.mesh.position.x = m.bx + Math.sin(t * 0.7 + m.phase) * 0.45;
      m.mesh.position.y = m.by + Math.sin(t * 0.55 + m.phase * 1.4) * 0.32;
      m.mesh.position.z = m.bz + Math.cos(t * 0.62 + m.phase) * 0.38;
    }

    // 5. Arcade roulette wheel & orbiting ivory ball
    if (animState.rouletteWheel) {
      animState.rouletteWheel.rotation.y += safeDt * 1.35;
    }
    if (animState.rouletteBallPivot) {
      animState.rouletteBallPivot.rotation.y -= safeDt * 3.6;
    }

    // 6. Arcade chasing slot marquee bulbs & pulsing neon strips
    for (let i = 0; i < animState.slotBulbs.length; i++) {
      const sb = animState.slotBulbs[i];
      const step = Math.floor(t * 5.0 + sb.idx) % 3;
      sb.mat.color.set(step === 0 ? '#ffffff' : sb.baseColor);
    }
    for (let i = 0; i < animState.slotScreens.length; i++) {
      const sc = animState.slotScreens[i];
      const v = 0.88 + Math.sin(t * 2.6 + sc.phase) * 0.12;
      sc.mat.color.setRGB(v, v, v);
    }

    // 7. Garage beacon gentle pulse
    if (animState.garageBeaconMat) {
      const on = Math.sin(t * 4.5) > -0.15;
      animState.garageBeaconMat.color.setHex(on ? 0x34d399 : 0x065f46);
    }

    // 8. Exit doormat welcoming pulse
    if (animState.exitRingMat) {
      animState.exitRingMat.opacity = 0.34 + (Math.sin(t * 3.0) * 0.5 + 0.5) * 0.32;
    }
    if (animState.exitBadge) {
      animState.exitBadge.position.y = 1.95 + Math.sin(t * 2.6) * 0.09;
    }
  }

  // Initialize default room cleanly
  configureInterior('homestead');

  // In-room 3D shopkeeper NPC controller (stands at counter on_duty, walks in from door when summoned!)
  let roomNpc = null;
  function setNpcActor(actorObj) {
    if (roomNpc?.group && roomNpc.group.parent) roomNpc.group.parent.remove(roomNpc.group);
    roomNpc = actorObj || null;
    if (roomNpc?.group) {
      root.add(roomNpc.group);
    }
  }

  return {
    root,
    configureInterior,
    setGarageCarStyle,
    setNpcActor,
    isBlocked,
    getInteractable,
    getSeats,
    update,
    INT_W,
    INT_H,
    EXIT_POS,
    OFF_X,
    OFF_Z,
  };
}
