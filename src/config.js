// Shared world geometry, coordinates, rivers, bridges, elevation & collision helpers for SCI Glade 2.5D (520×340)
export const WORLD_W = 520;
export const WORLD_H = 340;

export const INTERACT_RADIUS = 7.5;

export const PLAYER_BOUNDS = {
  minX: 19,
  maxX: 496,
  minZ: 19,
  maxZ: 332,
};

// Soft coastline curve (land is z <= coastZ(x); sea is z > coastZ(x))
export function coastZ(x) {
  if (x < 175) return 352;
  if (x < 310) {
    const t = (x - 175) / 135;
    const s = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return 352 + (252 - 352) * s;
  }
  if (x < 430) {
    const t = (x - 310) / 120;
    const s = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return 252 + (226 - 252) * s;
  }
  const t = Math.min(1, Math.max(0, (x - 430) / 90));
  return 226 + (218 - 226) * t;
}

// Diagonal rectangular wooden pier (OBB geometry)
export const PIER_A = { x: 326, z: 244 };
export const PIER_B = { x: 360, z: 276 };
export const PIER_HW = 5.6;

export function pierUV(x, z) {
  const dx = PIER_B.x - PIER_A.x;
  const dz = PIER_B.z - PIER_A.z;
  const len2 = dx * dx + dz * dz;
  const len = Math.sqrt(len2);
  const u = ((x - PIER_A.x) * dx + (z - PIER_A.z) * dz) / len2;
  const v = ((x - PIER_A.x) * -dz + (z - PIER_A.z) * dx) / len;
  return { u, v, len };
}

export function isOnPier(x, z) {
  const { u, v } = pierUV(x, z);
  return u >= -0.15 && u <= 1.0 && Math.abs(v) <= PIER_HW;
}

// Starting rowboat (Sandal) dock + open eastern sea portal to Expedition
export const BOAT_DOCK = { x: 368, z: 278 };
export const TOWN_SEA_PORTAL = { x: 486, z: 278 };

// Center circular plaza + circular stone ring wall radius
export const PLAZA = { x: 260, z: 148, r: 28 };
export const PLAZA_WALL_R = 28.4;

// Dedicated Mechanic Garage South-then-East Exit Road (car drives South out of bay, then East!)
export const GARAGE_RACE_ROAD = {
  southAx: 462,
  southAz: 126,
  southBx: 462,
  southBz: 144,
  ax: 462,
  az: 144,
  bx: 526,
  bz: 144,
  halfW: 5.4,
  gateX: 498,
  gateZ: 144,
};

// Further pushed-back mountain waterfall & enlarged asymmetric 3-lobed Healing Lagoon
export const WATERFALL = {
  x: 166,
  z: 11,
  poolX: 166,
  poolZ: 41,
  poolRx: 30,
  poolRz: 16,
  swimEntryX: 166,
  swimEntryZ: 58,
  lobes: [
    { x: 162, z: 37,   rx: 21.0, rz: 12.5 },
    { x: 183, z: 44,   rx: 18.0, rz: 12.5 },
    { x: 138, z: 38,   rx: 17.5, rz: 10.5 },
    { x: 117, z: 34.5, rx: 11.5, rz: 7.8  }, // West shore reaches x=105.5 right beside Hayvan Kulübesi!
  ],
};

// Smooth-min union signed field for organic non-circular kidney/cove lagoon
export function lagoonSignedField(x, z, pad = 0) {
  let dMin = Infinity;
  const k = 0.28;
  let hSum = 0;
  const vals = [];
  for (const lb of WATERFALL.lobes) {
    const rx = Math.max(1, lb.rx + pad);
    const rz = Math.max(1, lb.rz + pad);
    const nx = (x - lb.x) / rx;
    const nz = (z - lb.z) / rz;
    const v = Math.hypot(nx, nz) - 1.0;
    vals.push(v);
    if (v < dMin) dMin = v;
  }
  for (const v of vals) {
    hSum += Math.exp(-(v - dMin) / k);
  }
  let smin = dMin - k * Math.log(Math.max(1e-6, hSum));
  const ang = Math.atan2(z - WATERFALL.poolZ, x - WATERFALL.poolX);
  const wobble = 0.065 * Math.sin(ang * 3.0 + 0.6) + 0.038 * Math.cos(ang * 5.0 - 0.4);
  smin += wobble;
  return smin;
}

export function isInsideLagoon(x, z, pad = 0) {
  return lagoonSignedField(x, z, pad) <= 0;
}

// 2 Meandering Turquoise Rivers flowing out from the Healing Lagoon
export const RIVERS = [
  {
    id: 'river_east',
    halfW: 2.7,
    points: [
      [196, 40],
      [228, 38],
      [260, 37],     // Directly behind Belediye Binası (260, 66)!
      [298, 42],
      [315, 76],
      [316.6, 115.2],// Market road bridge
      [317.8, 149.5],// Arcade road bridge
      [315, 190],
      [311.5, 222.5],// Pier road bridge
      [298, 262],    // Into the sea past coastZ(298) ~ 254
    ],
  },
  {
    id: 'river_west',
    halfW: 2.3,
    points: [
      [132, 43],
      [130.5, 55.5], // New RED bridge east of Hayvan Kulübesi!
      [124, 82],
      [122, 118],
      [125.0, 158.5],// Blacksmith-Halısaha road bridge
      [134, 208],
      [142.0, 265.6],// Amphitheater-Camp road bridge
      [162, 306],
      [184, 333],
      [202, 349],    // Into the sea past coastZ(202) ~ 342.4
    ],
  },
];

// 6 Arched Stone & Timber Walkable Footbridges mathematically aligned to EVERY road-river crossing
export const BRIDGES = [
  { id: 'bridge_nw_lagoon',   x: 130.5, z: 55.5,  angle: 0.11,  len: 10.6, halfW: 4.7, archH: 0.82 },
  { id: 'bridge_west_smith',  x: 125.0, z: 158.5, angle: 0.185, len: 10.6, halfW: 4.7, archH: 0.80 },
  { id: 'bridge_sw_camp',     x: 142.0, z: 265.6, angle: -0.54, len: 10.8, halfW: 4.8, archH: 0.82 },
  { id: 'bridge_east_market', x: 316.6, z: 115.2, angle: -0.41, len: 10.8, halfW: 4.7, archH: 0.84 },
  { id: 'bridge_east_main',   x: 317.8, z: 149.5, angle: 0.02,  len: 10.8, halfW: 4.8, archH: 0.86 },
  { id: 'bridge_east_se',     x: 311.5, z: 222.5, angle: 0.98,  len: 11.4, halfW: 4.8, archH: 0.85 },
];

export function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  if (len2 === 0) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

export function distToRiver(x, z) {
  let best = Infinity;
  let bestHalfW = 0;
  for (const r of RIVERS) {
    for (let i = 0; i < r.points.length - 1; i++) {
      const [ax, az] = r.points[i];
      const [bx, bz] = r.points[i + 1];
      const d = distToSegment(x, z, ax, az, bx, bz) - r.halfW;
      if (d < best) {
        best = d;
        bestHalfW = r.halfW;
      }
    }
  }
  return { dist: best, halfW: bestHalfW };
}

export function isInsideRiver(x, z, pad = 0) {
  return distToRiver(x, z).dist <= pad;
}

export function getBridgeAt(x, z, pad = 0) {
  for (const br of BRIDGES) {
    const dx = x - br.x;
    const dz = z - br.z;
    const cos = Math.cos(-br.angle);
    const sin = Math.sin(-br.angle);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    if (Math.abs(lx) <= br.len * 0.5 + pad && Math.abs(lz) <= br.halfW + pad) {
      return { bridge: br, lx, lz, u: lx / (br.len * 0.5) };
    }
  }
  return null;
}

// Spacious 50-plot furrowed farm (10 cols × 5 rows = 50) — left edge (x=21) aligned flush with Homestead!
// Leaves a spacious 13u walkable lane (z: 43..56) between Homestead and Farm.
export const FARM_PLOT = {
  x: 44,
  z: 68,
  w: 46,
  d: 24,
  cols: 10,
  rows: 5,
};

// All town buildings & landmarks (homestead, townhall, blacksmith, market, arcade, garage, cafe have 3D walkable interiors!)
export const BUILDINGS = [
  { id: 'townhall',     name: 'Belediye Binası',     icon: '🏛️', x: 260, z: 66,  w: 32, d: 21, doorX: 260, doorZ: 79,    roof: '#7c5c8a', wall: '#f5efe2', hasInterior: true,  actionLabel: 'İçeri Gir' },
  { id: 'fountain',     name: 'Merkez Çeşme',        icon: '⛲', x: 260, z: 148, w: 12, d: 12, doorX: 260, doorZ: 156,   roof: '#8ec5d6', wall: '#e8e0cf', hasInterior: false, actionLabel: 'Dilek At' },
  { id: 'questboard',   name: 'Günlük Görevler',     icon: '📜', x: 238, z: 116, w: 8,  d: 6,  doorX: 238, doorZ: 121,   roof: '#8f6b47', wall: '#e9dcc5', hasInterior: false, actionLabel: 'Görev Tablosu' },
  { id: 'wheel',        name: 'Günlük Çarkıfelek',   icon: '🎡', x: 282, z: 116, w: 7,  d: 6,  doorX: 282, doorZ: 121,   roof: '#d96b6b', wall: '#f7efe0', hasInterior: false, actionLabel: 'Çarkıfeleği Çevir' },
  { id: 'homestead',    name: 'Çiftlik Köşkü & Evim',icon: '🏡', x: 37,  z: 30,  w: 32, d: 22, doorX: 37,  doorZ: 43,    roof: '#b56357', wall: '#f2dfb8', hasInterior: true,  actionLabel: 'Eve Gir' },
  { id: 'cabin',        name: 'Hayvan Kulübesi',     icon: '🐾', x: 96,  z: 32,  w: 13, d: 11, doorX: 96,  doorZ: 40,    roof: '#9e7452', wall: '#e6d5b8', hasInterior: false, actionLabel: 'Yoldaşlar & Kulübe' },
  { id: 'halisaha',     name: 'Halısaha (1v1)',      icon: '⚽', x: 68,  z: 152, w: 38, d: 24, doorX: 90,  doorZ: 152,   roof: '#3e8c52', wall: '#6b7e6d', hasInterior: false, actionLabel: 'Maça Gir (Kafa Topu)' },
  { id: 'blacksmith',   name: 'Demirci',             icon: '🔨', x: 166, z: 156, w: 24, d: 18, doorX: 166, doorZ: 168,   roof: '#5e5b58', wall: '#e3dcd0', hasInterior: true,  actionLabel: 'Atölyeye Gir' },
  { id: 'camp',         name: 'Kamp & Dev Sinema',   icon: '🏕️', x: 64,  z: 290, w: 92, d: 74, screenX: 23.5, screenZ: 290, screenRotY: Math.PI * 0.5, fireX: 74, fireZ: 290, doorX: 70, doorZ: 290, roof: '#c78a4e', wall: '#efe2cb', hasInterior: false, actionLabel: 'Kamp & YouTube Sinema' },
  { id: 'amphitheater', name: 'Amfi DJ Sahnesi',     icon: '🎵', x: 192, z: 252, w: 74, d: 48, doorX: 192, doorZ: 231,   djSpotX: 192, djSpotZ: 235.5, djSpotY: 1.38, roof: '#6e5f8f', wall: '#ebe2d0', hasInterior: false, actionLabel: 'DJ Sahnesi & Müzik' },
  { id: 'market',       name: 'Pazar',               icon: '🛒', x: 356, z: 86,  w: 28, d: 18, doorX: 356, doorZ: 98,    roof: '#5b7d94', wall: '#f2ede2', hasInterior: true,  actionLabel: 'Pazara Gir' },
  { id: 'arcade',       name: 'Oyun Salonu',         icon: '🕹️', x: 364, z: 150, w: 26, d: 18, doorX: 349, doorZ: 150,   roof: '#68548c', wall: '#e7e0ec', hasInterior: true,  actionLabel: 'Oyun Salonuna Gir' },
  { id: 'garage',       name: 'Araba Garajı',        icon: '🔧', x: 462, z: 118, w: 32, d: 22, doorX: 444, doorZ: 122,   carStartX: 462, carStartZ: 120, roof: '#4d6575', wall: '#dfd8cd', hasInterior: true, actionLabel: 'Garaja Gir & Modifiye' },
  { id: 'cafe',         name: 'Sahil Kafesi',        icon: '☕', x: 392, z: 204, w: 28, d: 19, doorX: 392, doorZ: 213.2, roof: '#b8845a', wall: '#f5ecd9', hasInterior: true,  actionLabel: 'Kafeye Gir' },
];

// Road segments extending smoothly to every building door & crossing the 4 arched footbridges
export const ROADS = [
  // Plaza to Townhall (North)
  { ax: 260, az: 148, bx: 260, bz: 77,  halfW: 6.2 },
  // Plaza to Market (NE) — stays south of compact Wheel (282, 116)
  { ax: 278, az: 132, bx: 356, bz: 98,  halfW: 4.8 },
  // Market to Garage pedestrian entrance (East)
  { ax: 356, az: 98,  bx: 444, bz: 122, halfW: 4.8 },
  // Plaza to Arcade (East, over bridge_east_main at x=317.8, z=149)
  { ax: 286, az: 149, bx: 349, bz: 150, halfW: 5.0 },
  // Arcade to Garage pedestrian entrance
  { ax: 374, az: 148, bx: 444, bz: 124, halfW: 4.6 },
  // Arcade to Cafe stairs (SE)
  { ax: 358, az: 156, bx: 392, bz: 216, halfW: 4.8 },
  // Plaza to Pier entrance (SE, over bridge_east_se at x=311.5, z=204)
  { ax: 276, az: 170, bx: 326, bz: 244, halfW: 5.0 },
  // Cafe to Pier
  { ax: 392, az: 216, bx: 332, bz: 242, halfW: 4.6 },
  // Plaza NW to Healing Lagoon stepping stones (166, 58)
  { ax: 242, az: 132, bx: 166, bz: 60,  halfW: 4.6 },
  // Lagoon shore to Hayvan Kulübesi & top-left Homestead (over new RED bridge_nw_lagoon at 130.5, 55.5)
  { ax: 166, az: 60.0, bx: 135, bz: 56.0, halfW: 4.4 },
  { ax: 135, az: 56.0, bx: 126, bz: 55.0, halfW: 4.4 },
  { ax: 126, az: 55.0, bx: 96,  bz: 46.5, halfW: 4.3 },
  { ax: 96,  az: 46.5, bx: 37,  bz: 43.5, halfW: 4.6 },
  // Walkable lane between Homestead & 50-plot Farm down to Halısaha!
  { ax: 37,  az: 46,  bx: 74,  bz: 54,  halfW: 4.2 },
  { ax: 74,  az: 54,  bx: 74,  bz: 136, halfW: 4.5 },
  { ax: 74,  az: 136, bx: 90,  bz: 152, halfW: 4.5 },
  // Plaza to Blacksmith (SW)
  { ax: 234, az: 154, bx: 166, bz: 168, halfW: 4.8 },
  // Blacksmith to Halısaha (over bridge_west_smith at x=125, z=158)
  { ax: 154, az: 164, bx: 90,  bz: 152, halfW: 4.5 },
  // Blacksmith to Wider Amphitheater (South)
  { ax: 166, az: 168, bx: 192, bz: 231, halfW: 4.8 },
  // Plaza SW directly to Amphitheater
  { ax: 244, az: 172, bx: 204, bz: 231, halfW: 4.8 },
  // Amphitheater to bottom-left 32-seat Cinema (stops at east/north clearing edge)
  { ax: 158, az: 256, bx: 84,  bz: 286, halfW: 5.0 },
  // Halısaha down to bottom-left Cinema
  { ax: 82,  az: 166, bx: 74,  bz: 264, halfW: 4.4 },
];

export function isPlazaWallGap(angle) {
  const wx = PLAZA.x + Math.cos(angle) * PLAZA_WALL_R;
  const wz = PLAZA.z + Math.sin(angle) * PLAZA_WALL_R;
  for (const r of ROADS) {
    if (distToSegment(wx, wz, r.ax, r.az, r.bx, r.bz) <= r.halfW + 2.0) {
      return true;
    }
  }
  return false;
}

// Compute the 4 widest contiguous solid wall spans around PLAZA_WALL_R so benches sit 100% centered on solid stone!
function computeCenteredPlazaBenches() {
  const N = 360;
  const solid = [];
  for (let i = 0; i < N; i++) {
    solid.push(!isPlazaWallGap((i / N) * Math.PI * 2));
  }
  const spans = [];
  let start = -1;
  for (let i = 0; i < N; i++) {
    if (solid[i] && start === -1) start = i;
    else if (!solid[i] && start !== -1) {
      spans.push({ start, end: i - 1 });
      start = -1;
    }
  }
  if (start !== -1) {
    if (spans.length > 0 && spans[0].start === 0) {
      spans[0].start = start - N;
    } else {
      spans.push({ start, end: N - 1 });
    }
  }
  spans.sort((a, b) => (b.end - b.start) - (a.end - a.start));
  const r = PLAZA_WALL_R - 2.25;
  return spans.slice(0, 4).map((sp, idx) => {
    const midDeg = (sp.start + sp.end) * 0.5;
    const rad = (midDeg / N) * Math.PI * 2;
    return {
      id: `bench_plaza_${idx + 1}`,
      x: PLAZA.x + Math.cos(rad) * r,
      z: PLAZA.z + Math.sin(rad) * r,
      y: 0.80,
      lookX: PLAZA.x,
      lookZ: PLAZA.z,
      kind: 'bench',
    };
  });
}

const CINEMA_SEATS = [];
const CINEMA_Z_OFFS = [-15.8, -11.5, -7.2, -2.9, 2.9, 7.2, 11.5, 15.8];
for (let row = 0; row < 4; row++) {
  const x = Math.round((42.5 + row * 5.2) * 10) / 10; // 42.5, 47.7, 52.9, 58.1 (close to screen at x=23.5!)
  const floorY = Math.round((0.45 + row * 0.65) * 100) / 100; // 0.45, 1.10, 1.75, 2.40
  const y = Math.round((floorY + 0.72) * 100) / 100;
  for (let col = 0; col < 8; col++) {
    const zOff = CINEMA_Z_OFFS[col];
    const z = Math.round((290 + zOff) * 10) / 10;
    CINEMA_SEATS.push({
      id: `cin_${row * 8 + col + 1}`,
      x,
      z,
      y,
      floorY,
      row,
      lookX: 23.5,
      lookZ: Math.round((290 + zOff * 0.65) * 10) / 10,
      kind: 'cinema',
    });
  }
}

export const CAMP_SEATS = [
  ...CINEMA_SEATS, // 32 Cinema seats (4 rows × 8)!

  // Wider open-air DJ Amphitheater seats (2 curved grass-grounded tiers facing (192, 235.5))
  { id: 'dj_1',  x: 168, z: 253, y: 0.78, lookX: 192, lookZ: 235.5, kind: 'dj' },
  { id: 'dj_2',  x: 180, z: 256, y: 0.78, lookX: 192, lookZ: 235.5, kind: 'dj' },
  { id: 'dj_3',  x: 192, z: 257, y: 0.78, lookX: 192, lookZ: 235.5, kind: 'dj' },
  { id: 'dj_4',  x: 204, z: 256, y: 0.78, lookX: 192, lookZ: 235.5, kind: 'dj' },
  { id: 'dj_5',  x: 216, z: 253, y: 0.78, lookX: 192, lookZ: 235.5, kind: 'dj' },
  { id: 'dj_6',  x: 165, z: 261, y: 1.24, lookX: 192, lookZ: 235.5, kind: 'dj' },
  { id: 'dj_7',  x: 178, z: 264, y: 1.24, lookX: 192, lookZ: 235.5, kind: 'dj' },
  { id: 'dj_8',  x: 192, z: 265, y: 1.24, lookX: 192, lookZ: 235.5, kind: 'dj' },
  { id: 'dj_9',  x: 206, z: 264, y: 1.24, lookX: 192, lookZ: 235.5, kind: 'dj' },
  { id: 'dj_10', x: 219, z: 261, y: 1.24, lookX: 192, lookZ: 235.5, kind: 'dj' },

  // 4 Mathematically Centered Plaza Ring Wall Benches + 2 Off-Road Scenic Benches
  ...computeCenteredPlazaBenches(),
  { id: 'bench_lagoon', x: 184.0, z: 60.0,  y: 0.80, lookX: 170.0, lookZ: 42.0,  kind: 'bench' },
  { id: 'bench_river',  x: 304.0, z: 152.0, y: 0.80, lookX: 318.0, lookZ: 152.0, kind: 'bench' },
];

// Soft-feathered dirt yards (NO amphitheater apron so grass stays natural!)
export const DIRT_APRONS = [
  { x: 166, z: 169, rx: 14.5, rz: 9.0 },  // Blacksmith front yard
  { x: 37,  z: 45,  rx: 13.0, rz: 6.2 },  // Homestead front porch apron
  { x: 96,  z: 42,  rx: 10.0, rz: 5.4 },  // Hayvan Kulübesi approach apron
  { x: 56,  z: 290, rx: 32.0, rz: 27.0 }, // Bottom-left rotated 32-seat cinema yard
  { x: 356, z: 100, rx: 12.0, rz: 6.0 },  // Market stalls apron
  { x: 444, z: 124, rx: 9.5,  rz: 8.5 },  // Garage pedestrian driveway apron
  { x: 392, z: 216, rx: 9.5,  rz: 5.5 },  // Cafe front stairs apron
];

// Low decorative stone walls & open-gated accents (keeps farm lane 100% open!)
export const WALLS = [
  { id: 'hall_l_wall',  x: 230, z: 66,   w: 16, d: 2.2, h: 3.0, style: 'stone' },
  { id: 'hall_r_wall',  x: 290, z: 66,   w: 16, d: 2.2, h: 3.0, style: 'stone' },
  { id: 'smith_fence',  x: 147, z: 156,  w: 1.6, d: 15, h: 2.2, style: 'fence' },
  { id: 'market_wall',  x: 380, z: 85,   w: 14, d: 2.2, h: 2.9, style: 'stone' },
  { id: 'sw_cliff_w',   x: 26,  z: 329,  w: 12, d: 5.5, h: 4.5, style: 'rock' },
  { id: 'ne_rock',      x: 472, z: 54,   w: 18, d: 12, h: 4.2, style: 'rock' },
];

// Custom rustic timber fences matching the exact user-drawn layout around Farm & Hayvan Kulübesi
export const CUSTOM_FENCES = [
  // L-fence along bottom (South) & right (East) edges of the 50-plot Farm
  { id: 'farm_south_fence',      ax: 17.5,  az: 81.4, bx: 68.6,  bz: 81.4 },
  { id: 'farm_east_fence',       ax: 68.6,  az: 81.4, bx: 68.6,  bz: 56.0 },
  // Purple fence south of the kennel road connecting into the SW post of the new RED bridge (125.6, 59.4)
  { id: 'kennel_purple_fence_a', ax: 80.5,  az: 54.0, bx: 113.5, bz: 54.6 },
  { id: 'kennel_purple_fence_b', ax: 113.5, az: 54.6, bx: 125.6, bz: 59.4 },
];

export function isRoadOrPlaza(x, z, pad = 0) {
  if (Math.hypot(x - PLAZA.x, z - PLAZA.z) <= PLAZA.r + pad) return true;
  for (const r of ROADS) {
    if (distToSegment(x, z, r.ax, r.az, r.bx, r.bz) <= r.halfW + pad) return true;
  }
  // Keep Mechanic Garage South-then-East exit road clear of grass & trees
  if (distToSegment(x, z, GARAGE_RACE_ROAD.southAx, GARAGE_RACE_ROAD.southAz, GARAGE_RACE_ROAD.southBx, GARAGE_RACE_ROAD.southBz) <= GARAGE_RACE_ROAD.halfW + pad + 1.4) {
    return true;
  }
  if (distToSegment(x, z, GARAGE_RACE_ROAD.ax, GARAGE_RACE_ROAD.az, GARAGE_RACE_ROAD.bx, GARAGE_RACE_ROAD.bz) <= GARAGE_RACE_ROAD.halfW + pad + 1.4) {
    return true;
  }
  for (const a of DIRT_APRONS) {
    const nx = (x - a.x) / (a.rx + pad);
    const nz = (z - a.z) / (a.rz + pad);
    if (nx * nx + nz * nz <= 1.0) return true;
  }
  return false;
}

export function isBuildingFootprint(x, z, pad = 0) {
  for (const b of BUILDINGS) {
    if (
      x >= b.x - b.w * 0.5 - pad &&
      x <= b.x + b.w * 0.5 + pad &&
      z >= b.z - b.d * 0.5 - pad &&
      z <= b.z + b.d * 0.5 + pad
    ) {
      return true;
    }
  }
  if (
    x >= FARM_PLOT.x - FARM_PLOT.w * 0.5 - pad &&
    x <= FARM_PLOT.x + FARM_PLOT.w * 0.5 + pad &&
    z >= FARM_PLOT.z - FARM_PLOT.d * 0.5 - pad &&
    z <= FARM_PLOT.z + FARM_PLOT.d * 0.5 + pad
  ) {
    return true;
  }
  if (isInsideLagoon(x, z, pad + 2.5)) return true;
  if (isInsideRiver(x, z, pad + 1.8)) return true;
  if (Math.hypot(x - WATERFALL.x, z - WATERFALL.z) <= 12.0 + pad) return true;
  return false;
}

export function isWallFootprint(x, z, pad = 0) {
  for (const w of WALLS) {
    if (
      x >= w.x - w.w * 0.5 - pad &&
      x <= w.x + w.w * 0.5 + pad &&
      z >= w.z - w.d * 0.5 - pad &&
      z <= w.z + w.d * 0.5 + pad
    ) {
      return true;
    }
  }
  for (const f of CUSTOM_FENCES) {
    if (distToSegment(x, z, f.ax, f.az, f.bx, f.bz) <= 0.45 + pad) return true;
  }
  return false;
}

export function isBeachOrSea(x, z, sandWidth = 10) {
  return z >= coastZ(x) - sandWidth;
}

export function isSeaWater(x, z) {
  return z > coastZ(x);
}

// Smooth walkable ground elevation for stairs, pier, DJ stage, cafe porch & arched river footbridges!
export function getTownWalkHeight(x, z) {
  if (isOnPier(x, z)) return 1.12;

  // Arched river footbridges
  const brHit = getBridgeAt(x, z, 0.2);
  if (brHit) {
    const t = Math.max(-1, Math.min(1, brHit.u));
    return 0.06 + brHit.bridge.archH * Math.cos(t * Math.PI * 0.5);
  }

  // DJ Amphitheater wide stage deck (w:26, d:8.4 centered at 192, 235.5) + front/rear stairs!
  if (Math.abs(x - 192) <= 12.6 && z >= 231.5 && z <= 239.5) return 1.38;
  if (Math.abs(x - 192) <= 4.8 && z > 239.5 && z <= 243.0) {
    const t = (z - 239.5) / 3.5;
    return 1.38 + (0.06 - 1.38) * t;
  }
  if (Math.abs(x - 192) <= 4.8 && z >= 228.0 && z < 231.5) {
    const t = (z - 228.0) / 3.5;
    return 0.06 + (1.38 - 0.06) * t;
  }

  // Sahil Kafesi front wooden veranda & steps!
  if (Math.abs(x - 392) <= 11.5 && z >= 209.5 && z <= 216.5) {
    if (z <= 213.5) return 0.86;
    const t = (216.5 - z) / 3.0;
    return 0.06 + (0.86 - 0.06) * t;
  }

  // 4-tier terraced grass open-air cinema seating (x: 38.0..64.5, z: 270.0..310.0)
  if (x >= 38.0 && x <= 64.5 && z >= 270.0 && z <= 310.0) {
    const zEdge = Math.min(z - 270.0, 310.0 - z);
    const zBlend = Math.min(1, Math.max(0, zEdge / 2.2));
    let h = 0.06;
    if (x < 40.0) {
      h = 0.06 + ((x - 38.0) / 2.0) * (0.45 - 0.06);
    } else if (x <= 60.6) {
      const rowIdx = Math.min(3, Math.max(0, Math.floor((x - 40.0) / 5.2)));
      const rowStart = 40.0 + rowIdx * 5.2;
      const frac = (x - rowStart) / 5.2;
      const curY = 0.45 + rowIdx * 0.65;
      const nextY = rowIdx < 3 ? curY + 0.65 : curY;
      h = frac > 0.82 && rowIdx < 3 ? curY + ((frac - 0.82) / 0.18) * (nextY - curY) : curY;
    } else {
      h = 2.40 + ((x - 60.6) / (64.5 - 60.6)) * (0.06 - 2.40);
    }
    return 0.06 + (h - 0.06) * zBlend;
  }

  return 0.06;
}

// Free 2D sea navigation collision check for Town Sandal boat
export function isTownBoatBlocked(x, z, radius = 3.8) {
  if (x < 200 || x > WORLD_W - 14 || z < 210 || z > WORLD_H - 10) return true;
  if (z <= coastZ(x) + radius + 1.5) return true;
  const { u, v } = pierUV(x, z);
  if (u >= -0.05 && u <= 1.06 && Math.abs(v) <= PIER_HW + radius + 0.6) return true;
  return false;
}

// Solid collision check for player walking
export function isBlockedForPlayer(x, z, radius = 1.6) {
  if (x < PLAYER_BOUNDS.minX || x > PLAYER_BOUNDS.maxX || z < PLAYER_BOUNDS.minZ || z > PLAYER_BOUNDS.maxZ) {
    return true;
  }
  // Prevent squeezing behind/left of top-left Homestead
  if (x < 54 && z < 39) return true;
  // Car-only eastern race road past Garage exit turn
  if (x > 480 && Math.abs(z - GARAGE_RACE_ROAD.az) < 8) return true;
  if (x < 33 && z > 325) return true;

  // Sea water unless on the diagonal wooden pier
  if (isSeaWater(x, z) && !isOnPier(x, z)) return true;

  // Meandering rivers blocked UNLESS walking over one of the 6 arched footbridges!
  if (isInsideRiver(x, z, -0.3) && !getBridgeAt(x, z, 0.9)) return true;

  // Circular Plaza Stone Wall (open wherever a road intersects!)
  const pDist = Math.hypot(x - PLAZA.x, z - PLAZA.z);
  if (Math.abs(pDist - PLAZA_WALL_R) < 1.15 + radius * 0.7) {
    const angle = Math.atan2(z - PLAZA.z, x - PLAZA.x);
    if (!isPlazaWallGap(angle)) return true;
  }

  // Pushed-back waterfall cliff, northern grey rocky ridge & asymmetric 4-lobed lagoon
  if (isInsideLagoon(x, z, 0.05)) return true;
  if (Math.hypot(x - WATERFALL.x, z - WATERFALL.z) <= 10.5) return true;
  if (x >= 103 && x <= 178 && z <= 22.5) return true;

  for (const b of BUILDINGS) {
    if (b.id === 'wheel' || b.id === 'questboard') {
      if (Math.hypot(x - b.x, z - b.z) < 3.0 + radius * 0.6) return true;
      continue;
    }
    if (b.id === 'fountain') {
      if (Math.hypot(x - b.x, z - b.z) < 6.4 + radius) return true;
      continue;
    }
    if (b.id === 'camp') {
      if (x > 19.5 && x < 27.0 && z > 265.0 && z < 315.0) return true;
      if (Math.hypot(x - b.fireX, z - b.fireZ) < 2.6 + radius * 0.6) return true;
      continue;
    }
    if (b.id === 'amphitheater') {
      // Block vertical non-stair edges of stage box so player walks UP the wide front/rear stairs!
      if (x > 178.5 && x < 205.5 && z > 231.0 && z < 240.0) {
        const onDeck = Math.abs(x - 192) <= 12.2 && z >= 231.8 && z <= 239.2;
        const onStair = Math.abs(x - 192) <= 4.6;
        if (!onDeck && !onStair) return true;
      }
      // Speaker towers
      if (x > 171 && x < 176 && z > 232 && z < 239) return true;
      if (x > 208 && x < 213 && z > 232 && z < 239) return true;
      continue;
    }
    if (b.id === 'cabin') {
      // Block only the kennel rear/sides; open grassy companion yard is 100% walkable!
      if (x > b.x - 5.5 && x < b.x + 5.5 && z > b.z - 5.2 && z < b.z + 2.8) return true;
      continue;
    }
    if (b.id === 'cafe') {
      // Allow walking up front veranda stairs (z: 210..216) right to the cafe door!
      if (x > b.x - b.w * 0.44 - radius && x < b.x + b.w * 0.44 + radius && z > b.z - b.d * 0.28 - radius && z <= 209.5) {
        return true;
      }
      continue;
    }
    if (
      x > b.x - b.w * 0.44 - radius &&
      x < b.x + b.w * 0.44 + radius &&
      z > b.z - b.d * 0.22 - radius &&
      z < b.z + b.d * 0.46 + radius
    ) {
      return true;
    }
  }

  for (const f of CUSTOM_FENCES) {
    if (distToSegment(x, z, f.ax, f.az, f.bx, f.bz) <= 0.55 + radius * 0.65) return true;
  }
  if (isWallFootprint(x, z, radius * 0.8)) return true;
  return false;
}

export const LAYER_DEFS = [
  { key: 'layer01_baseTerrain',    label: '01 · Düz Zemin (Toprak/Çimen)' },
  { key: 'layer02_beachSeabed',    label: '02 · Sahil & Deniz Dibi' },
  { key: 'layer03_oceanWater',     label: '03 · Animasyonlu Deniz' },
  { key: 'layer04_roadsPlaza',     label: '04 · Yumuşak Yollar & Köprüler' },
  { key: 'layer05a_waterfallDry',  label: '05A · Şelale Kayası & Nehir Yatağı' },
  { key: 'layer05b_waterfallWater',label: '05B · Şelale, Göl & Akan Nehirler' },
  { key: 'layer06_pier',           label: '06 · Çapraz İskele & Büyük Sandal' },
  { key: 'layer07_wallsDecor',     label: '07 · 3B Tuğla Duvarlar & Banklar' },
  { key: 'layer08_buildings',      label: '08 · Binalar, Kulübe & Tamir Garajı' },
  { key: 'layer09_lights',         label: '09 · Dinamik Işıklar & Fenerler' },
  { key: 'layer10_foliage',        label: '10 · 3B Tekli Çimen, Çalı & Çiçek' },
  { key: 'layer11_borderForest',   label: '11 · Pofuduk Ağaçlar & Dış Orman' },
  { key: 'layer12_weatherWind',    label: '12 · Hava, Rüzgar & Duman' },
];
