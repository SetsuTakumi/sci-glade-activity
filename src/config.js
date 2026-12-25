// Shared world geometry, coordinates, collision helpers & layer metadata for SCI Glade 2.5D (520×340 spacious edition)
export const WORLD_W = 520;
export const WORLD_H = 340;

export const INTERACT_RADIUS = 7.5;

export const PLAYER_BOUNDS = {
  minX: 22,
  maxX: 494,
  minZ: 20,
  maxZ: 330,
};

// Soft coastline curve (land is z <= coastZ(x); sea is z > coastZ(x))
// Spacious dry SW corner (x < 175) for bottom-left Open-Air Cinema & Camp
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

// Dedicated Car-Only Eastern Race Road exiting the far-right Garage toward the Race Gate
export const GARAGE_RACE_ROAD = {
  ax: 454,
  az: 128,
  bx: 526,
  bz: 128,
  halfW: 5.8,
  gateX: 496,
  gateZ: 128,
};

// Pushed-back mountain waterfall & enlarged asymmetric multi-lobed Healing Lagoon (enter with [E]!)
export const WATERFALL = {
  x: 162,
  z: 18,
  poolX: 164,
  poolZ: 47,
  poolRx: 30,
  poolRz: 17,
  swimEntryX: 166,
  swimEntryZ: 65,
  lobes: [
    { x: 158, z: 43, rx: 21.0, rz: 13.5 },
    { x: 180, z: 50, rx: 18.5, rz: 13.0 },
    { x: 141, z: 50, rx: 14.5, rz: 10.5 },
  ],
};

// Smooth-min union signed field for organic non-circular kidney/cove lagoon
// Returns <= 0 inside the lagoon (expanded by `pad`), > 0 outside
export function lagoonSignedField(x, z, pad = 0) {
  let dMin = Infinity;
  const k = 0.28; // smooth-min blend softness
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
  // Log-sum-exp smooth min for seamless cove silhouette
  for (const v of vals) {
    hSum += Math.exp(-(v - dMin) / k);
  }
  let smin = dMin - k * Math.log(Math.max(1e-6, hSum));
  // Subtle harmonic shoreline wobble so it never reads as circles
  const ang = Math.atan2(z - WATERFALL.poolZ, x - WATERFALL.poolX);
  const wobble = 0.065 * Math.sin(ang * 3.0 + 0.6) + 0.038 * Math.cos(ang * 5.0 - 0.4);
  smin += wobble;
  return smin;
}

export function isInsideLagoon(x, z, pad = 0) {
  return lagoonSignedField(x, z, pad) <= 0;
}

// Spacious 50-plot furrowed farm (10 cols × 5 rows = 50 plantable furrows!) tucked under top-left Homestead & Hayvan Kulübesi
export const FARM_PLOT = {
  x: 66,
  z: 74,
  w: 46,
  d: 24,
  cols: 10,
  rows: 5,
};

// All town buildings & landmarks (spacious layout!)
export const BUILDINGS = [
  { id: 'townhall',     name: 'Belediye Binası',     icon: '🏛️', x: 260, z: 66,  w: 32, d: 21, doorX: 260, doorZ: 79,  roof: '#7c5c8a', wall: '#f5efe2', hasInterior: false, actionLabel: 'Sıralama & Yönetim' },
  { id: 'fountain',     name: 'Merkez Çeşme',        icon: '⛲', x: 260, z: 148, w: 12, d: 12, doorX: 260, doorZ: 156, roof: '#8ec5d6', wall: '#e8e0cf', hasInterior: false, actionLabel: 'Dilek At' },
  { id: 'questboard',   name: 'Günlük Görevler',     icon: '📜', x: 231, z: 124, w: 9,  d: 7,  doorX: 231, doorZ: 129, roof: '#8f6b47', wall: '#e9dcc5', hasInterior: false, actionLabel: 'Görev Tablosu' },
  { id: 'wheel',        name: 'Günlük Çarkıfelek',   icon: '🎡', x: 289, z: 124, w: 8,  d: 7,  doorX: 289, doorZ: 129, roof: '#d96b6b', wall: '#f7efe0', hasInterior: false, actionLabel: 'Çarkıfeleği Çevir' },
  { id: 'homestead',    name: 'Çiftlik Köşkü & Evim',icon: '🏡', x: 50,  z: 35,  w: 32, d: 22, doorX: 50,  doorZ: 48,  roof: '#b56357', wall: '#f2dfb8', hasInterior: true,  actionLabel: 'Eve Gir' },
  { id: 'cabin',        name: 'Hayvan Kulübesi',     icon: '🐾', x: 88,  z: 37,  w: 16, d: 13, doorX: 88,  doorZ: 46,  roof: '#9e7452', wall: '#e6d5b8', hasInterior: false, actionLabel: 'Evcil Hayvanlar & Barınak' },
  { id: 'halisaha',     name: 'Halısaha (1v1)',      icon: '⚽', x: 68,  z: 152, w: 38, d: 24, doorX: 90,  doorZ: 152, roof: '#3e8c52', wall: '#6b7e6d', hasInterior: false, actionLabel: 'Maça Gir (Kafa Topu)' },
  { id: 'blacksmith',   name: 'Demirci',             icon: '🔨', x: 166, z: 156, w: 24, d: 18, doorX: 166, doorZ: 168, roof: '#5e5b58', wall: '#e3dcd0', hasInterior: false, actionLabel: 'Demirci Atölyesi' },
  { id: 'camp',         name: 'Kamp & Dev Sinema',   icon: '🏕️', x: 68,  z: 294, w: 92, d: 74, screenX: 68, screenZ: 266, fireX: 68, fireZ: 288, doorX: 68, doorZ: 292, roof: '#c78a4e', wall: '#efe2cb', hasInterior: false, actionLabel: 'Kamp & YouTube Sinema' },
  { id: 'amphitheater', name: 'Amfi DJ Sahnesi',     icon: '🎵', x: 192, z: 252, w: 74, d: 48, doorX: 192, doorZ: 231, djSpotX: 192, djSpotZ: 235.5, djSpotY: 1.38, roof: '#6e5f8f', wall: '#ebe2d0', hasInterior: false, actionLabel: 'DJ Sahnesi & Müzik' },
  { id: 'market',       name: 'Pazar',               icon: '🛒', x: 356, z: 86,  w: 28, d: 18, doorX: 356, doorZ: 98,  roof: '#5b7d94', wall: '#f2ede2', hasInterior: false, actionLabel: 'Pazarı Aç' },
  { id: 'arcade',       name: 'Oyun Salonu',         icon: '🕹️', x: 364, z: 150, w: 26, d: 18, doorX: 349, doorZ: 150, roof: '#68548c', wall: '#e7e0ec', hasInterior: true,  actionLabel: 'Oyun Salonuna Gir' },
  { id: 'garage',       name: 'Araba Garajı',        icon: '🔧', x: 450, z: 126, w: 32, d: 22, doorX: 432, doorZ: 126, carStartX: 454, carStartZ: 128, roof: '#4d6575', wall: '#dfd8cd', hasInterior: true,  actionLabel: 'Garaja Gir & Yarış' },
  { id: 'cafe',         name: 'Sahil Kafesi',        icon: '☕', x: 392, z: 204, w: 28, d: 19, doorX: 380, doorZ: 216, roof: '#b8845a', wall: '#f5ecd9', hasInterior: true,  actionLabel: 'Kafeye Gir' },
];

// Sittable seats: 18 Cinema seats (3×6) + 10 wide DJ Amphitheater seats + 6 Town Benches (4 plaza + 2 scenic)
export const CAMP_SEATS = [
  // Row 1 (front cinema, facing screen at (68, 266))
  { id: 'cin_1',  x: 46,   z: 295, y: 0.72, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_2',  x: 54.8, z: 295, y: 0.72, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_3',  x: 63.6, z: 295, y: 0.72, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_4',  x: 72.4, z: 295, y: 0.72, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_5',  x: 81.2, z: 295, y: 0.72, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_6',  x: 90,   z: 295, y: 0.72, lookX: 68, lookZ: 266, kind: 'cinema' },
  // Row 2 (mid cinema)
  { id: 'cin_7',  x: 44,   z: 303, y: 0.78, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_8',  x: 53.6, z: 303, y: 0.78, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_9',  x: 63.2, z: 303, y: 0.78, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_10', x: 72.8, z: 303, y: 0.78, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_11', x: 82.4, z: 303, y: 0.78, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_12', x: 92,   z: 303, y: 0.78, lookX: 68, lookZ: 266, kind: 'cinema' },
  // Row 3 (back cinema)
  { id: 'cin_13', x: 42,   z: 311, y: 0.84, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_14', x: 52.4, z: 311, y: 0.84, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_15', x: 62.8, z: 311, y: 0.84, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_16', x: 73.2, z: 311, y: 0.84, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_17', x: 83.6, z: 311, y: 0.84, lookX: 68, lookZ: 266, kind: 'cinema' },
  { id: 'cin_18', x: 94,   z: 311, y: 0.84, lookX: 68, lookZ: 266, kind: 'cinema' },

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

  // 4 Enlarged Plaza Ring Wall Benches (aligned at PLAZA_WALL_R - 2.35 facing fountain) + 2 Scenic Benches
  { id: 'bench_nw',     x: 244.0, z: 127.6, y: 0.80, lookX: PLAZA.x, lookZ: PLAZA.z, kind: 'bench' },
  { id: 'bench_ne',     x: 276.0, z: 127.6, y: 0.80, lookX: PLAZA.x, lookZ: PLAZA.z, kind: 'bench' },
  { id: 'bench_sw',     x: 239.2, z: 163.5, y: 0.80, lookX: PLAZA.x, lookZ: PLAZA.z, kind: 'bench' },
  { id: 'bench_se',     x: 280.8, z: 163.5, y: 0.80, lookX: PLAZA.x, lookZ: PLAZA.z, kind: 'bench' },
  { id: 'bench_lagoon', x: 188.0, z: 66.0,  y: 0.80, lookX: 170.0,   lookZ: 47.0,    kind: 'bench' },
  { id: 'bench_market', x: 334.0, z: 96.0,  y: 0.80, lookX: 356.0,   lookZ: 86.0,    kind: 'bench' },
];

// Road segments extending smoothly to every building door & zone
export const ROADS = [
  // Plaza to Townhall (North)
  { ax: 260, az: 148, bx: 260, bz: 77,  halfW: 6.4 },
  // Plaza to compact Wheel (NE) & Market
  { ax: 274, az: 135, bx: 289, bz: 126, halfW: 4.5 },
  { ax: 289, az: 126, bx: 356, bz: 98,  halfW: 5.0 },
  // Market to far-right Garage (East)
  { ax: 356, az: 98,  bx: 432, bz: 126, halfW: 4.8 },
  // Plaza to Arcade (East)
  { ax: 286, az: 149, bx: 349, bz: 150, halfW: 5.2 },
  // Arcade to far-right Garage
  { ax: 374, az: 146, bx: 432, bz: 128, halfW: 4.6 },
  // Arcade to Cafe (SE)
  { ax: 354, az: 155, bx: 380, bz: 216, halfW: 5.0 },
  // Plaza to Pier entrance (SE)
  { ax: 276, az: 170, bx: 326, bz: 244, halfW: 5.2 },
  // Cafe to Pier
  { ax: 380, az: 216, bx: 332, bz: 242, halfW: 4.6 },
  // Plaza to Questboard (NW) & Lagoon Overlook / Hayvan Kulübesi / Homestead
  { ax: 246, az: 135, bx: 231, bz: 126, halfW: 4.5 },
  { ax: 231, az: 126, bx: 166, bz: 84,  halfW: 4.8 },
  { ax: 166, az: 84,  bx: 166, bz: 65,  halfW: 4.2 }, // Directly to Healing Lagoon stepping stones
  { ax: 166, az: 84,  bx: 112, bz: 66,  halfW: 4.5 },
  { ax: 112, az: 66,  bx: 88,  bz: 46,  halfW: 4.2 }, // To Hayvan Kulübesi
  { ax: 88,  az: 46,  bx: 50,  bz: 48,  halfW: 4.6 }, // To Homestead door
  // Homestead straight down to 50-plot Farm & Halısaha
  { ax: 50,  az: 48,  bx: 58,  bz: 62,  halfW: 4.4 },
  { ax: 66,  az: 86,  bx: 84,  bz: 148, halfW: 4.6 },
  // Plaza to Blacksmith (SW) straight into dirt yard
  { ax: 234, az: 154, bx: 166, bz: 168, halfW: 5.0 },
  // Blacksmith to Halısaha
  { ax: 154, az: 164, bx: 90,  bz: 152, halfW: 4.6 },
  // Blacksmith to Wider Amphitheater (South)
  { ax: 166, az: 168, bx: 192, bz: 231, halfW: 5.0 },
  // Plaza SW directly to Amphitheater
  { ax: 244, az: 172, bx: 204, bz: 231, halfW: 4.8 },
  // Amphitheater to bottom-left Giant Camp Cinema
  { ax: 158, az: 256, bx: 98,  bz: 286, halfW: 5.0 },
  // Halısaha down to bottom-left Giant Camp
  { ax: 84,  az: 166, bx: 72,  bz: 256, halfW: 4.4 },
];

// Soft-feathered dirt yards right in front of doors (NO amphitheater apron so grass shows naturally under DJ tiers!)
export const DIRT_APRONS = [
  { x: 166, z: 169, rx: 14.5, rz: 9.0 },  // Blacksmith front yard & anvil dirt
  { x: 50,  z: 50,  rx: 13.0, rz: 6.2 },  // Homestead front porch apron
  { x: 88,  z: 47,  rx: 9.5,  rz: 5.6 },  // Hayvan Kulübesi paddock entrance apron
  { x: 68,  z: 294, rx: 31.0, rz: 24.0 }, // Bottom-left camp fire & 18-seat cinema yard
  { x: 356, z: 100, rx: 12.0, rz: 6.0 },  // Market stalls apron
  { x: 432, z: 126, rx: 9.5,  rz: 9.0 },  // Garage pedestrian driveway apron
  { x: 380, z: 218, rx: 9.0,  rz: 6.0 },  // Cafe deck stairs apron
];

// Solid stone walls & low wooden fences
export const WALLS = [
  { id: 'hall_l_wall',  x: 230, z: 66,   w: 16,  d: 2.2, h: 3.0, style: 'stone' },
  { id: 'hall_r_wall',  x: 290, z: 66,   w: 16,  d: 2.2, h: 3.0, style: 'stone' },
  { id: 'farm_fence_w', x: 41,  z: 74,   w: 1.4, d: 25,  h: 2.0, style: 'fence' },
  { id: 'farm_fence_e', x: 91,  z: 74,   w: 1.4, d: 25,  h: 2.0, style: 'fence' },
  { id: 'farm_fence_s', x: 66,  z: 87.5, w: 50,  d: 1.4, h: 2.0, style: 'fence' },
  { id: 'smith_fence',  x: 147, z: 156,  w: 1.6, d: 15,  h: 2.2, style: 'fence' },
  { id: 'market_wall',  x: 380, z: 85,   w: 14,  d: 2.2, h: 2.9, style: 'stone' },
  { id: 'sw_cliff_w',   x: 26,  z: 326,  w: 14,  d: 8,   h: 4.5, style: 'rock' },
  { id: 'ne_rock',      x: 470, z: 54,   w: 18,  d: 12,  h: 4.2, style: 'rock' },
];

export function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  if (len2 === 0) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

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

export function isRoadOrPlaza(x, z, pad = 0) {
  if (Math.hypot(x - PLAZA.x, z - PLAZA.z) <= PLAZA.r + pad) return true;
  for (const r of ROADS) {
    if (distToSegment(x, z, r.ax, r.az, r.bx, r.bz) <= r.halfW + pad) return true;
  }
  // Keep dedicated car-only race road completely clear of grass & trees
  if (distToSegment(x, z, GARAGE_RACE_ROAD.ax, GARAGE_RACE_ROAD.az, GARAGE_RACE_ROAD.bx, GARAGE_RACE_ROAD.bz) <= GARAGE_RACE_ROAD.halfW + pad + 1.2) {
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
  if (isInsideLagoon(x, z, pad + 3.0)) return true;
  if (Math.hypot(x - WATERFALL.x, z - WATERFALL.z) <= 13.5 + pad) return true;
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
  return false;
}

export function isBeachOrSea(x, z, sandWidth = 10) {
  return z >= coastZ(x) - sandWidth;
}

export function isSeaWater(x, z) {
  return z > coastZ(x);
}

// Free 2D sea navigation collision check for Town Sandal boat (cannot pass through beach, pier, or map border!)
export function isTownBoatBlocked(x, z, radius = 3.2) {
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
  if (x < 68 && z < 44) return true;
  // Car-only eastern race road (players can only travel here inside the car driving animation!)
  if (x > 463 && Math.abs(z - GARAGE_RACE_ROAD.az) < 9) return true;
  if (x < 36 && z > 322) return true;

  // Sea water unless on the exact diagonal rectangular pier OBB
  if (isSeaWater(x, z) && !isOnPier(x, z)) return true;

  // Circular Plaza Stone Wall (open wherever a road intersects!)
  const pDist = Math.hypot(x - PLAZA.x, z - PLAZA.z);
  if (Math.abs(pDist - PLAZA_WALL_R) < 1.15 + radius * 0.7) {
    const angle = Math.atan2(z - PLAZA.z, x - PLAZA.x);
    if (!isPlazaWallGap(angle)) return true;
  }

  // Pushed-back waterfall cliff & asymmetric multi-lobed lagoon (swim mode bypasses in main.js)
  if (isInsideLagoon(x, z, 0.05)) return true;
  if (Math.hypot(x - WATERFALL.x, z - WATERFALL.z) <= 11.5) return true;

  for (const b of BUILDINGS) {
    if (b.id === 'wheel' || b.id === 'questboard') {
      if (Math.hypot(x - b.x, z - b.z) < 3.6 + radius * 0.6) return true;
      continue;
    }
    if (b.id === 'fountain') {
      if (Math.hypot(x - b.x, z - b.z) < 6.4 + radius) return true;
      continue;
    }
    if (b.id === 'camp') {
      // Bottom-left giant camp open; block screen stand & campfire core!
      if (x > 52 && x < 84 && z > 262 && z < 270) return true;
      if (Math.hypot(x - 68, z - 288) < 2.6 + radius * 0.6) return true;
      continue;
    }
    if (b.id === 'amphitheater') {
      // Wider stage stairs & DJ booth walkable; only block outer speaker towers
      if (x > 171 && x < 176 && z > 232 && z < 239) return true;
      if (x > 208 && x < 213 && z > 232 && z < 239) return true;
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

  if (isWallFootprint(x, z, radius * 0.8)) return true;
  return false;
}

export const LAYER_DEFS = [
  { key: 'layer01_baseTerrain',    label: '01 · Düz Zemin (Toprak/Çimen)' },
  { key: 'layer02_beachSeabed',    label: '02 · Sahil & Deniz Dibi' },
  { key: 'layer03_oceanWater',     label: '03 · Animasyonlu Deniz' },
  { key: 'layer04_roadsPlaza',     label: '04 · Yumuşak Yollar & Yarış Pisti' },
  { key: 'layer05a_waterfallDry',  label: '05A · Şelale Kayası & Göl Çanağı' },
  { key: 'layer05b_waterfallWater',label: '05B · Şelale Suyu & Şifa Gölü' },
  { key: 'layer06_pier',           label: '06 · Çapraz İskele & Sandal' },
  { key: 'layer07_wallsDecor',     label: '07 · 3B Tuğla Duvarlar & Banklar' },
  { key: 'layer08_buildings',      label: '08 · Binalar, Hayvan Kulübesi & Amfi' },
  { key: 'layer09_lights',         label: '09 · Dinamik Işıklar & Fenerler' },
  { key: 'layer10_foliage',        label: '10 · Çimen, Şerit Çalılar & Çiçek' },
  { key: 'layer11_borderForest',   label: '11 · Dış Orman & Tepeler' },
  { key: 'layer12_weatherWind',    label: '12 · Hava, Rüzgar & Duman' },
];
