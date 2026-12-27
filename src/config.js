// Shared world geometry, coordinates, rivers, bridges, elevation & collision helpers for SCI Glade 2.5D (520×340)
export const WORLD_W = 520;
export const WORLD_H = 340;

export const INTERACT_RADIUS = 7.5;

export const PLAYER_BOUNDS = {
  minX: 18.2,
  maxX: 496.2,
  minZ: 18.2,
  maxZ: 332,
};

// Soft coastline curve (land is z <= coastZ(x); sea is z > coastZ(x))
// Extended into SW bottom-left beach starting at x = 68 (SW cinema stays dry west of x = 68)
export function coastZ(x) {
  if (x < 75) return 308;
  if (x < 185) {
    const t = (x - 75) / 110;
    const s = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return 308 + (298 - 308) * s;
  }
  if (x < 310) {
    const t = (x - 185) / 125;
    const s = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return 298 + (252 - 298) * s;
  }
  if (x < 430) {
    const t = (x - 310) / 120;
    const s = 0.5 - 0.5 * Math.cos(Math.PI * t);
    return 252 + (226 - 252) * s;
  }
  const t = Math.min(1, Math.max(0, (x - 430) / 90));
  return 226 + (218 - 226) * t;
}

// Diagonal Amfi DJ Sahnesi pose (angled diagonally down-left facing SE toward the sea)
export const AMFI_POSE = { x: 218, z: 254, rotY: 0.38 };

export function amfiLocalToWorld(lx, lz) {
  const c = Math.cos(AMFI_POSE.rotY);
  const s = Math.sin(AMFI_POSE.rotY);
  return {
    x: AMFI_POSE.x + lx * c + lz * s,
    z: AMFI_POSE.z - lx * s + lz * c,
  };
}

export function amfiWorldToLocal(wx, wz) {
  const dx = wx - AMFI_POSE.x;
  const dz = wz - AMFI_POSE.z;
  const c = Math.cos(AMFI_POSE.rotY);
  const s = Math.sin(AMFI_POSE.rotY);
  return {
    lx: dx * c - dz * s,
    lz: dx * s + dz * c,
  };
}

// Slightly diagonal Halısaha (coast-parallel, angled toward SW beach)
export const HALISAHA_POSE = { x: 118, z: 276, rotY: 0.16 };

export function halisahaLocalToWorld(lx, lz) {
  const c = Math.cos(HALISAHA_POSE.rotY);
  const s = Math.sin(HALISAHA_POSE.rotY);
  return {
    x: HALISAHA_POSE.x + lx * c + lz * s,
    z: HALISAHA_POSE.z - lx * s + lz * c,
  };
}

export function halisahaWorldToLocal(wx, wz) {
  const dx = wx - HALISAHA_POSE.x;
  const dz = wz - HALISAHA_POSE.z;
  const c = Math.cos(HALISAHA_POSE.rotY);
  const s = Math.sin(HALISAHA_POSE.rotY);
  return {
    lx: dx * c - dz * s,
    lz: dx * s + dz * c,
  };
}

export function isOnHalisahaPitch(wx, wz, pad = 0) {
  const { lx, lz } = halisahaWorldToLocal(wx, wz);
  return Math.abs(lx) <= 18.4 + pad && Math.abs(lz) <= 11.4 + pad;
}

// Diagonal Sahil Kafesi moved LEFT (West) of the Pier road, angled parallel to the coast
export const CAFE_POSE = { x: 284, z: 238, rotY: 0.38 };

export function cafeLocalToWorld(lx, lz) {
  const c = Math.cos(CAFE_POSE.rotY);
  const s = Math.sin(CAFE_POSE.rotY);
  return {
    x: CAFE_POSE.x + lx * c + lz * s,
    z: CAFE_POSE.z - lx * s + lz * c,
  };
}

export function cafeWorldToLocal(wx, wz) {
  const dx = wx - CAFE_POSE.x;
  const dz = wz - CAFE_POSE.z;
  const c = Math.cos(CAFE_POSE.rotY);
  const s = Math.sin(CAFE_POSE.rotY);
  return {
    lx: dx * c - dz * s,
    lz: dx * s + dz * c,
  };
}

// 360-degree building approach info (allows clicking & entering from ANY side of a building!)
export function getBuildingApproachInfo(b, px, pz) {
  let lx = px - b.x;
  let lz = pz - b.z;
  const rotY = b.rotY || 0;
  if (rotY) {
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    lx = (px - b.x) * c - (pz - b.z) * s;
    lz = (px - b.x) * s + (pz - b.z) * c;
  }
  const hw = (b.w || 16) * 0.5;
  const hd = (b.d || 14) * 0.5;
  const dx = Math.max(0, Math.abs(lx) - hw);
  const dz = Math.max(0, Math.abs(lz) - hd);
  const edgeDist = Math.hypot(dx, dz);
  const clx = Math.max(-(hw + 3.2), Math.min(hw + 3.2, lx));
  const clz = Math.max(-(hd + 3.2), Math.min(hd + 3.2, lz));
  let tx = clx;
  let tz = clz;
  if (Math.abs(lx) <= hw && Math.abs(lz) <= hd) {
    if (hw - Math.abs(lx) < hd - Math.abs(lz)) tx = lx >= 0 ? hw + 3.2 : -(hw + 3.2);
    else tz = lz >= 0 ? hd + 3.2 : -(hd + 3.2);
  }
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  return {
    edgeDist,
    targetX: b.x + tx * c + tz * s,
    targetZ: b.z - tx * s + tz * c,
  };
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
  gateX: 497.5,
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
// East river routes behind Belediye Binası & enters the sea to the RIGHT of Pier & Sahil Kafesi (no bridge to Pier!)
// Every bridge crossing flows strictly North-South (dx = 0) so all 5 East-West bridges sit 100% perpendicular & straight!
export const RIVERS = [
  {
    id: 'river_east',
    halfW: 2.7,
    points: [
      [192.5, 41.5], // Slightly inside east lagoon shore so headwater has zero stone/gap
      [228, 38],
      [260, 37],     // Directly behind Belediye Binası (260, 66)!
      [318, 42],
      [372, 58],
      [402, 86],
      [404.0, 98.0], // Straight N-S segment through both east bridges
      [404.0, 150.0],
      [410, 188],
      [416, 236],    // Into the sea RIGHT of Pier & Sahil Kafesi (coastZ(416) ~ 227.5)!
    ],
  },
  {
    id: 'river_west',
    halfW: 2.3,
    points: [
      [131.0, 43.0],
      [131.0, 66.0], // Straight N-S segment through bridge_nw_lagoon
      [127, 96],
      [132.0, 128.0],// Straight N-S segment through shifted bridge_west_smith (z=142)
      [132.0, 156.0],
      [146, 212],
      [158.0, 244.0],// Straight N-S segment through bridge_sw_camp
      [158.0, 268.0],
      [168, 290],
      [176, 314],    // Into the sea past coastZ(176) ~ 303!
    ],
  },
];

// 4 Arched Stone & Timber Walkable Footbridges mathematically aligned strictly perpendicular (angle = 0.0) to each river!
// (bridge_east_main removed because Oyun Salonu moved above Halısaha — no redundant 2nd East bridge!)
export const BRIDGES = [
  { id: 'bridge_nw_lagoon',   x: 131.0, z: 55.5,  angle: 0.0, len: 10.8, halfW: 4.7, archH: 0.82 },
  { id: 'bridge_west_smith',  x: 132.0, z: 142.0, angle: 0.0, len: 11.0, halfW: 4.7, archH: 0.80 },
  { id: 'bridge_sw_camp',     x: 158.0, z: 256.0, angle: 0.0, len: 11.2, halfW: 4.8, archH: 0.82 },
  { id: 'bridge_east_market', x: 404.0, z: 110.0, angle: 0.0, len: 11.2, halfW: 4.8, archH: 0.84 },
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

// Spacious 50-plot furrowed farm (10 cols × 5 rows = 50) — aligned flush with 46u-wide Homestead (x: 21..67)!
// Shifted slightly further South to z=78, leaving a spacious courtyard & road lane (z: 43..66).
export const FARM_PLOT = {
  x: 44,
  z: 78,
  w: 46,
  d: 24,
  cols: 10,
  rows: 5,
};

const _amfiDjSpot = amfiLocalToWorld(0, -16.5);
const _amfiDoor = amfiLocalToWorld(0, -21.5);
const _cafeDoor = cafeLocalToWorld(0, 10.5);
const _haliDoor = halisahaLocalToWorld(0, -11.5);

// All town buildings & landmarks (homestead, townhall, blacksmith, market, arcade, garage, cafe, ranch have 3D walkable interiors!)
export const BUILDINGS = [
  { id: 'townhall',     name: 'Belediye Binası',     icon: '🏛️', x: 260, z: 66,  w: 32, d: 21, doorX: 260, doorZ: 79,    roof: '#7c5c8a', wall: '#f5efe2', hasInterior: true,  actionLabel: 'İçeri Gir' },
  { id: 'fountain',     name: 'Merkez Çeşme',        icon: '⛲', x: 260, z: 148, w: 12, d: 12, doorX: 260, doorZ: 156,   roof: '#8ec5d6', wall: '#e8e0cf', hasInterior: false, actionLabel: 'Dilek At' },
  { id: 'questboard',   name: 'Günlük Görevler',     icon: '📜', x: 238, z: 116, w: 8,  d: 6,  doorX: 238, doorZ: 121,   roof: '#8f6b47', wall: '#e9dcc5', hasInterior: false, actionLabel: 'Görev Tablosu' },
  { id: 'wheel',        name: 'Günlük Çarkıfelek',   icon: '🎡', x: 282, z: 116, w: 7,  d: 6,  doorX: 282, doorZ: 121,   roof: '#d96b6b', wall: '#f7efe0', hasInterior: false, actionLabel: 'Çarkıfeleği Çevir' },
  { id: 'homestead',    name: 'Çiftlik Köşkü & Evim',icon: '🏡', x: 44,  z: 31,  w: 46, d: 23, doorX: 34,  doorZ: 44,    roof: '#b56357', wall: '#f2dfb8', hasInterior: true,  actionLabel: 'Eve Gir' },
  { id: 'cabin',        name: 'Hayvan Kulübesi',     icon: '🐾', x: 96,  z: 32,  w: 13, d: 11, doorX: 96,  doorZ: 40,    roof: '#9e7452', wall: '#e6d5b8', hasInterior: false, actionLabel: 'Yoldaşlar & Kulübe' },
  { id: 'ranch',        name: 'Hayvan Çiftliği',     icon: '🐄', x: 32,  z: 176, w: 20, d: 34, doorX: 43,  doorZ: 176,   roof: '#a8463b', wall: '#eddcc4', hasInterior: true,  actionLabel: 'Ahıra Gir' },
  { id: 'halisaha',     name: 'Halısaha (1v1)',      icon: '⚽', x: HALISAHA_POSE.x, z: HALISAHA_POSE.z, rotY: HALISAHA_POSE.rotY, w: 38, d: 24, doorX: _haliDoor.x, doorZ: _haliDoor.z, roof: '#3e8c52', wall: '#6b7e6d', hasInterior: false, actionLabel: 'Maça Gir (Kafa Topu)' },
  { id: 'blacksmith',   name: 'Demirci',             icon: '🔨', x: 166, z: 134, w: 24, d: 18, doorX: 166, doorZ: 146,   roof: '#5e5b58', wall: '#e3dcd0', hasInterior: true,  actionLabel: 'Atölyeye Gir' },
  { id: 'camp',         name: 'Kamp & Dev Sinema',   icon: '🏕️', x: 48,  z: 264, w: 62, d: 52, screenX: 23.5, screenZ: 264, screenRotY: Math.PI * 0.5, fireX: 33.8, fireZ: 264, doorX: 64, doorZ: 264, roof: '#c78a4e', wall: '#efe2cb', hasInterior: false, actionLabel: 'Kamp & YouTube Sinema' },
  { id: 'amphitheater', name: 'Amfi DJ Sahnesi',     icon: '🎵', x: AMFI_POSE.x, z: AMFI_POSE.z, rotY: AMFI_POSE.rotY, w: 74, d: 48, doorX: _amfiDoor.x, doorZ: _amfiDoor.z, djSpotX: _amfiDjSpot.x, djSpotZ: _amfiDjSpot.z, djSpotY: 1.38, roof: '#6e5f8f', wall: '#ebe2d0', hasInterior: false, actionLabel: 'DJ Sahnesi & Müzik' },
  { id: 'market',       name: 'Pazar',               icon: '🛒', x: 356, z: 86,  w: 28, d: 18, doorX: 356, doorZ: 98,    roof: '#5b7d94', wall: '#f2ede2', hasInterior: true,  actionLabel: 'Pazara Gir' },
  { id: 'arcade',       name: 'Oyun Salonu',         icon: '🕹️', x: 112, z: 222, w: 26, d: 20, doorX: 112, doorZ: 235,   roof: '#68548c', wall: '#e7e0ec', hasInterior: true,  actionLabel: 'Oyun Salonuna Gir' },
  { id: 'garage',       name: 'Araba Garajı',        icon: '🔧', x: 462, z: 118, w: 32, d: 22, doorX: 444, doorZ: 122, altDoorX: 462, altDoorZ: 129.5, carStartX: 462, carStartZ: 120, roof: '#4d6575', wall: '#dfd8cd', hasInterior: true, actionLabel: 'Garaja Gir & Modifiye' },
  { id: 'cafe',         name: 'Sahil Kafesi',        icon: '☕', x: CAFE_POSE.x, z: CAFE_POSE.z, rotY: CAFE_POSE.rotY, w: 28, d: 19, doorX: _cafeDoor.x, doorZ: _cafeDoor.z, roof: '#b8845a', wall: '#f5ecd9', hasInterior: true,  actionLabel: 'Kafeye Gir' },
];

// Road segments extending smoothly to every building door & crossing the 4 arched footbridges
export const ROADS = [
  // Plaza to Townhall (North)
  { ax: 260, az: 148, bx: 260, bz: 77,  halfW: 6.2 },
  // Plaza to Market (NE) — stays south of compact Wheel (282, 116)
  { ax: 278, az: 132, bx: 356, bz: 98,  halfW: 4.8 },
  // Market to Garage pedestrian entrance (straight over bridge_east_market at 404.0, 110.0)
  { ax: 356, az: 98,  bx: 392, bz: 110, halfW: 4.8 },
  { ax: 392, az: 110, bx: 416, bz: 110, halfW: 4.8 },
  { ax: 416, az: 110, bx: 444, bz: 122, halfW: 4.8 },
  // Plaza to Pier entrance (SE — ZERO river / ZERO bridge needed!)
  { ax: 276, az: 170, bx: 326, bz: 244, halfW: 5.0 },
  // Short waterfront path from Pier entrance LEFT to diagonal Sahil Kafesi stairs
  { ax: 326, az: 244, bx: _cafeDoor.x, bz: _cafeDoor.z, halfW: 4.4 },
  // Plaza SE directly to diagonal Sahil Kafesi stairs
  { ax: 268, az: 174, bx: _cafeDoor.x, bz: _cafeDoor.z, halfW: 4.6 },
  // Plaza NW to Healing Lagoon stepping stones (166, 58)
  { ax: 242, az: 132, bx: 166, bz: 60,  halfW: 4.6 },
  // Lagoon shore to Hayvan Kulübesi & top-left 46u Homestead (straight over bridge_nw_lagoon at 131.0, 55.5)
  { ax: 166, az: 60.0, bx: 142, bz: 55.5, halfW: 4.4 },
  { ax: 142, az: 55.5, bx: 120, bz: 55.5, halfW: 4.4 },
  { ax: 120, az: 55.5, bx: 96,  bz: 46.5, halfW: 4.3 },
  { ax: 96,  az: 46.5, bx: 34,  bz: 45.0, halfW: 4.6 },
  // Walkable courtyard lane between Homestead & shifted 50-plot Farm (z: 78) down to west meadow
  { ax: 34,  az: 46,  bx: 76,  bz: 55,  halfW: 4.2 },
  { ax: 76,  az: 55,  bx: 76,  bz: 142, halfW: 4.5 },
  // Plaza to shifted Blacksmith (SW, z: 134)
  { ax: 234, az: 148, bx: 166, bz: 146, halfW: 4.8 },
  // Blacksmith to west lane (straight over bridge_west_smith at 132.0, 142.0)
  { ax: 166, az: 146, bx: 144, bz: 142, halfW: 4.5 },
  { ax: 144, az: 142, bx: 120, bz: 142, halfW: 4.5 },
  { ax: 120, az: 142, bx: 76,  bz: 142, halfW: 4.5 },
  // Blacksmith to diagonal Amphitheater
  { ax: 166, az: 146, bx: _amfiDoor.x, bz: _amfiDoor.z, halfW: 4.8 },
  // Plaza SW directly to diagonal Amphitheater
  { ax: 244, az: 172, bx: _amfiDoor.x, bz: _amfiDoor.z, halfW: 4.8 },
  // Amphitheater straight over bridge_sw_camp (158.0, 256.0) to Halısaha & Cinema
  { ax: _amfiDoor.x, az: _amfiDoor.z, bx: 170, bz: 256, halfW: 4.8 },
  { ax: 170, az: 256, bx: 146, bz: 256, halfW: 4.8 },
  { ax: 146, az: 256, bx: _haliDoor.x, bz: _haliDoor.z, halfW: 4.8 },
  { ax: _haliDoor.x, az: _haliDoor.z, bx: 64,  bz: 264, halfW: 4.8 },
  // West lane down to Tokyo Oyun Salonu (112, 222) & Dev Sinema
  { ax: 76,  az: 142, bx: 76,  bz: 262, halfW: 4.4 },
  { ax: 76,  az: 235, bx: 112, bz: 235, halfW: 4.5 },
  { ax: 112, az: 235, bx: _haliDoor.x, bz: _haliDoor.z, halfW: 4.4 },
  // Single dirt entrance spur from West lane into the Hayvan Çiftliği single East gate (68.8, 176)
  { ax: 76,  az: 176.0, bx: 44, bz: 176.0, halfW: 4.4 },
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

// 32 Cinema seats sitting directly on flat dirt ground (NO green terrace blocks!)
const CINEMA_SEATS = [];
const CINEMA_Z_OFFS = [-14.4, -10.4, -6.4, -2.4, 2.4, 6.4, 10.4, 14.4];
for (let row = 0; row < 4; row++) {
  const x = Math.round((43.0 + row * 5.0) * 10) / 10; // 43.0, 48.0, 53.0, 58.0 (campfire sits at x=33.8 between screen & row 1!)
  const floorY = 0.06;
  const y = 0.78;
  for (let col = 0; col < 8; col++) {
    const zOff = CINEMA_Z_OFFS[col];
    const z = Math.round((264 + zOff) * 10) / 10;
    CINEMA_SEATS.push({
      id: `cin_${row * 8 + col + 1}`,
      x,
      z,
      y,
      floorY,
      row,
      lookX: 23.5,
      lookZ: Math.round((264 + zOff * 0.65) * 10) / 10,
      kind: 'cinema',
    });
  }
}

// Diagonal Amphitheater local seat positions transformed into world coords via AMFI_POSE
const DJ_LOCAL_SEATS = [
  { id: 'dj_1',  lx: -24, lz: 1,  y: 0.78 },
  { id: 'dj_2',  lx: -12, lz: 4,  y: 0.78 },
  { id: 'dj_3',  lx: 0,   lz: 5,  y: 0.78 },
  { id: 'dj_4',  lx: 12,  lz: 4,  y: 0.78 },
  { id: 'dj_5',  lx: 24,  lz: 1,  y: 0.78 },
  { id: 'dj_6',  lx: -27, lz: 9,  y: 1.24 },
  { id: 'dj_7',  lx: -14, lz: 12, y: 1.24 },
  { id: 'dj_8',  lx: 0,   lz: 13, y: 1.24 },
  { id: 'dj_9',  lx: 14,  lz: 12, y: 1.24 },
  { id: 'dj_10', lx: 27,  lz: 9,  y: 1.24 },
];

export const CAMP_SEATS = [
  ...CINEMA_SEATS, // 32 Cinema seats (4 rows × 8) on flat dirt ground!

  // Wider diagonal open-air DJ Amphitheater seats facing the rotated DJ booth
  ...DJ_LOCAL_SEATS.map((s) => {
    const wp = amfiLocalToWorld(s.lx, s.lz);
    return {
      id: s.id,
      x: wp.x,
      z: wp.z,
      y: s.y,
      lookX: _amfiDjSpot.x,
      lookZ: _amfiDjSpot.z,
      kind: 'dj',
    };
  }),

  // 4 Mathematically Centered Plaza Ring Wall Benches + 2 Off-Road Scenic Benches
  ...computeCenteredPlazaBenches(),
  { id: 'bench_lagoon', x: 184.0, z: 60.0,  y: 0.80, lookX: 170.0, lookZ: 42.0,  kind: 'bench' },
  { id: 'bench_river',  x: 304.0, z: 152.0, y: 0.80, lookX: 318.0, lookZ: 152.0, kind: 'bench' },
];

// Soft-feathered dirt yards (compact cinema dirt apron so corners grow lush 3D grass!)
export const DIRT_APRONS = [
  { x: 166, z: 147, rx: 14.5, rz: 9.0 },  // Shifted Blacksmith front yard
  { x: 34,  z: 46,  rx: 14.5, rz: 6.4 },  // Homestead front porch apron
  { x: 96,  z: 42,  rx: 10.0, rz: 5.4 },  // Hayvan Kulübesi approach apron
  { x: 50,  z: 264, rx: 20.6, rz: 20.6 }, // Exact circular cinema dirt clearing (grass grows right to edge!)
  { x: 356, z: 100, rx: 12.0, rz: 6.0 },  // Market stalls apron
  { x: 112, z: 235, rx: 13.0, rz: 6.5 },  // Tokyo Oyun Salonu front neon plaza apron
  { x: 444, z: 124, rx: 9.5,  rz: 8.5 },  // Garage pedestrian driveway apron
  { x: _cafeDoor.x, z: _cafeDoor.z, rx: 8.5, rz: 5.5 }, // Cafe front stairs apron
  { x: 48,  z: 176, rx: 12.0, rz: 17.5 }, // Shortened Barn yard apron (northern grazing pasture stays lush green!)
];

// Low decorative stone walls & open-gated accents (hall_l_wall, hall_r_wall & smith_fence removed!)
export const WALLS = [
  { id: 'market_wall',  x: 380, z: 85,   w: 14, d: 2.2, h: 2.9, style: 'stone' },
  { id: 'ne_rock',      x: 472, z: 54,   w: 18, d: 12, h: 4.2, style: 'rock' },
];

// Custom rustic timber fences matching the exact user-drawn layout around shifted Farm (z=78), Hayvan Çiftliği & Hayvan Kulübesi
// SINGLE entrance gate to Hayvan Çiftliği at East fence (z: 171..181) — garden south gap & northern pasture gate closed!
export const CUSTOM_FENCES = [
  // Continuous unbroken South & East fence of the 50-plot Farm
  { id: 'farm_south_fence',      ax: 17.0,  az: 91.4,  bx: 68.8,  bz: 91.4 },
  { id: 'farm_east_fence',       ax: 68.8,  az: 91.4,  bx: 68.8,  bz: 65.5 },
  // Hayvan Çiftliği enclosure (z: 91.4 .. 214.0) with ONLY 1 East entrance gate at z: 171.0..181.0
  { id: 'ranch_east_fence_n',    ax: 68.8,  az: 91.4,  bx: 68.8,  bz: 171.0 },
  { id: 'ranch_east_fence_s',    ax: 68.8,  az: 181.0, bx: 68.8,  bz: 214.0 },
  { id: 'ranch_south_fence',     ax: 17.2,  az: 214.0, bx: 68.8,  bz: 214.0 },
  // Purple fence south of the kennel road connecting into the SW post of bridge_nw_lagoon (125.6, 59.4)
  { id: 'kennel_purple_fence_a', ax: 80.5,  az: 54.0,  bx: 113.5, bz: 54.6 },
  { id: 'kennel_purple_fence_b', ax: 113.5, az: 54.6,  bx: 125.6, bz: 59.4 },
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
    if (b.id === 'camp') {
      // Exact circular clearing + screen deck + 4 tent pads so 3D grass grows flush right up to the dirt edge!
      if (Math.hypot(x - 50, z - 264) <= 19.8 + pad) return true;
      if (x >= 19.8 - pad && x <= 26.8 + pad && z >= 239.0 - pad && z <= 289.0 + pad) return true;
      for (const [tx, tz] of [[36, 236], [36, 292], [69, 240], [69, 288]]) {
        if (Math.hypot(x - tx, z - tz) <= 2.6 + pad) return true;
      }
      continue;
    }
    if (b.id === 'ranch') {
      // Keep lush 3D grass across the open northern grazing pasture; exclude only shorter Barn, Silo & low troughs!
      if (x >= 21.5 - pad && x <= 41.5 + pad && z >= 158.0 - pad && z <= 194.0 + pad) return true;
      if (Math.hypot(x - 33.0, z - 200.5) <= 5.6 + pad) return true;
      if (Math.hypot(x - 34, z - 112) <= 3.6 + pad) return true;
      if (Math.hypot(x - 54, z - 128) <= 3.4 + pad) return true;
      if (Math.hypot(x - 31, z - 135) <= 3.2 + pad) return true;
      continue;
    }
    if (b.id === 'halisaha') {
      const { lx, lz } = halisahaWorldToLocal(x, z);
      if (Math.abs(lx) <= 19.6 + pad && Math.abs(lz) <= 12.6 + pad) return true;
      continue;
    }
    if (b.id === 'cafe') {
      const { lx, lz } = cafeWorldToLocal(x, z);
      if (Math.abs(lx) <= b.w * 0.5 + pad && Math.abs(lz) <= b.d * 0.5 + pad) return true;
      continue;
    }
    if (b.id === 'amphitheater') {
      // Grassy open-air Amphitheater! Exclude ONLY stage, stairs, speaker towers, 2 curved seat arcs & 4 flag bases
      const { lx, lz } = amfiWorldToLocal(x, z);
      if (Math.abs(lx) <= 13.8 + pad && lz >= -21.5 - pad && lz <= -11.5 + pad) return true; // stage deck
      if (Math.abs(lx) <= 5.2 + pad && lz >= -24.5 - pad && lz <= -8.5 + pad) return true; // front/rear stairs
      if (Math.abs(lx) > 15.2 - pad && Math.abs(lx) < 21.5 + pad && lz >= -20.5 - pad && lz <= -12.5 + pad) return true; // speakers
      const rArc = Math.hypot(lx, lz + 15);
      if (lz > -6 && Math.abs(lx) <= 31 + pad && (Math.abs(rArc - 20.5) <= 2.3 + pad || Math.abs(rArc - 28.5) <= 2.5 + pad)) return true; // curved seating arcs
      continue;
    }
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

// Smooth walkable ground elevation for stairs, pier, diagonal DJ stage, cafe porch & arched river footbridges!
export function getTownWalkHeight(x, z) {
  if (isOnPier(x, z)) return 1.12;

  // Arched river footbridges
  const brHit = getBridgeAt(x, z, 0.2);
  if (brHit) {
    const t = Math.max(-1, Math.min(1, brHit.u));
    return 0.06 + brHit.bridge.archH * Math.cos(t * Math.PI * 0.5);
  }

  // Diagonal DJ Amphitheater wide stage deck (local w:26, d:8.4 centered at lx=0, lz=-16.5) + front/rear stairs!
  {
    const { lx, lz } = amfiWorldToLocal(x, z);
    if (Math.abs(lx) <= 12.6 && lz >= -20.5 && lz <= -12.5) return 1.38;
    if (Math.abs(lx) <= 4.8 && lz > -12.5 && lz <= -9.0) {
      const t = (lz - -12.5) / 3.5;
      return 1.38 + (0.06 - 1.38) * t;
    }
    if (Math.abs(lx) <= 4.8 && lz >= -24.0 && lz < -20.5) {
      const t = (lz - -24.0) / 3.5;
      return 0.06 + (1.38 - 0.06) * t;
    }
  }

  // Diagonal Sahil Kafesi front wooden veranda & steps
  {
    const { lx, lz } = cafeWorldToLocal(x, z);
    if (Math.abs(lx) <= 11.5 && lz >= 5.5 && lz <= 12.5) {
      if (lz <= 9.5) return 0.86;
      const t = (12.5 - lz) / 3.0;
      return 0.06 + (0.86 - 0.06) * t;
    }
  }

  return 0.06;
}

// Free 2D sea navigation collision check for Town Sandal boat (extended SW coast!)
export function isTownBoatBlocked(x, z, radius = 3.8) {
  if (x < 85 || x > WORLD_W - 14 || z < 210 || z > WORLD_H - 10) return true;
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
  // Prevent squeezing behind top-left widened Homestead
  if (x < 68 && z < 21) return true;
  // SW cinema fence line
  if (x < 74 && z > 302.8) return true;

  // Sea water unless on the diagonal wooden pier
  if (isSeaWater(x, z) && !isOnPier(x, z)) return true;

  // Meandering rivers blocked UNLESS walking over one of the 5 arched footbridges!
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
      if (x > 19.5 && x < 27.0 && z > 239.0 && z < 289.0) return true;
      if (Math.hypot(x - b.fireX, z - b.fireZ) < 2.6 + radius * 0.6) return true;
      continue;
    }
    if (b.id === 'amphitheater') {
      const { lx, lz } = amfiWorldToLocal(x, z);
      // Block vertical non-stair edges of stage box so player walks UP the wide front/rear stairs!
      if (Math.abs(lx) < 13.5 && lz > -21.0 && lz < -12.0) {
        const onDeck = Math.abs(lx) <= 12.2 && lz >= -20.2 && lz <= -12.8;
        const onStair = Math.abs(lx) <= 4.6;
        if (!onDeck && !onStair) return true;
      }
      // Speaker towers in local coords (lx: ±18.5)
      if (Math.abs(lx) > 16.0 && Math.abs(lx) < 21.0 && lz > -20.0 && lz < -13.0) return true;
      continue;
    }
    if (b.id === 'cabin') {
      // Block only the kennel rear/sides; open grassy companion yard is 100% walkable!
      if (x > b.x - 5.5 && x < b.x + 5.5 && z > b.z - 5.2 && z < b.z + 2.8) return true;
      continue;
    }
    if (b.id === 'ranch') {
      // Walkable pasture & barn yard; block only shorter Barn body, Feed Silo & low pasture troughs
      if (x > 22.0 - radius * 0.6 && x < 40.2 + radius * 0.6 && z > 159.0 - radius * 0.6 && z < 193.0 + radius * 0.6) {
        return true;
      }
      if (Math.hypot(x - 33.0, z - 200.5) < 4.7 + radius * 0.7) return true;
      if (Math.hypot(x - 34, z - 112) < 2.2) return true;
      if (Math.hypot(x - 54, z - 128) < 2.0) return true;
      continue;
    }
    if (b.id === 'halisaha') {
      // Open walkable rotated soccer field! Block only the 4 corner floodlight pole bases & outer goal frames.
      const { lx, lz } = halisahaWorldToLocal(x, z);
      const dx = Math.abs(lx);
      const dz = Math.abs(lz);
      if (dx > 17.6 - radius * 0.3 && dx < 19.6 + radius * 0.3 && dz > 10.6 - radius * 0.3 && dz < 12.6 + radius * 0.3) {
        return true;
      }
      if (dx > 16.8 && dx < 19.2 && dz < 3.6) return true;
      continue;
    }
    if (b.id === 'garage') {
      // Solid building footprint while letting player walk cleanly up to BOTH West door (444,122) & South car bay (462,129.5)!
      if (
        x > b.x - b.w * 0.48 - radius &&
        x < b.x + b.w * 0.48 + radius &&
        z > b.z - b.d * 0.45 - radius &&
        z < b.z + 9.4 + radius * 0.4
      ) {
        return true;
      }
      continue;
    }
    if (b.id === 'cafe') {
      // Diagonal cafe: allow walking up front veranda stairs (lz: 5.5 .. 12.5) right to the cafe door!
      const { lx, lz } = cafeWorldToLocal(x, z);
      if (Math.abs(lx) < b.w * 0.44 + radius && lz > -b.d * 0.28 - radius && lz <= 5.5) {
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
