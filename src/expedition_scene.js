// SCI Glade 2.5D Draft — Expedition Planet Scene (9 Independent Layer Groups)
// Supports instant zero-rebuild planet theme switching across all 20 GALACTIC_ZONES.
import * as THREE_MOD from '../vendor/three.module.min.js?v=3d11';
import {
  EXP_W,
  EXP_H,
  EXP_ARENA,
  EXP_CAVE,
  EXP_PIER,
  expCoastZ,
  isExpSeaWater,
  isOnExpPier,
  EXP_LAYER_DEFS,
  GALACTIC_ZONES,
  ORES,
} from './planets_combat_config.js?v=3d11';

const SEA_Y = -0.35;
const PIER_DECK_Y = 1.05;

// Clean boat-gate portal positions flush beside the pier (no far-left standalone arch!)
const PORTAL_HOME_POS = { x: 187, z: 168 };
const PORTAL_NEXT_POS = { x: 344, z: 196 };

// Single source of truth for offshore rocky islets (shared by mesh builder & isBoatBlocked!)
const ISLET_DEFS = [
  { x: 114, z: 212, baseR: 8.2, rx: 1.15, rz: 0.95, h: 4.5, seed: 8011, second: { dx: 5.5, dz: -2.2, s: 0.58 } },
  { x: 288, z: 220, baseR: 8.2, rx: 1.32, rz: 1.02, h: 5.6, seed: 8029, second: { dx: -6.2, dz: 3.0, s: 0.65 } },
];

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

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

function softNoise2D(x, z) {
  return (
    Math.sin(x * 0.041 + z * 0.029) * 0.46 +
    Math.cos(x * 0.023 - z * 0.047 + 1.2) * 0.34 +
    Math.sin((x - z) * 0.073 + 2.5) * 0.20
  );
}

// Shared sculpted beach + seabed elevation (y = 0 at shore crown, -0.35 at coastZ, -6.0 offshore)
function computeExpSeabedY(x, z) {
  const cZ = expCoastZ(x);
  const d = z - cZ;

  if (d <= -8.5) {
    return lerp(-0.24, 0.08, smoothstep(-13.0, -8.5, d));
  }
  if (d <= -3.2) {
    return lerp(0.08, 0.0, smoothstep(-8.5, -3.2, d));
  }
  if (d <= 0.0) {
    return lerp(0.0, SEA_Y + 0.01, smoothstep(-3.2, 0.0, d));
  }

  const span = Math.max(40, EXP_H - cZ);
  const tSea = clamp(d / span, 0, 1.35);
  const depthCurve = Math.pow(Math.min(1.0, tSea), 0.84) * (tSea > 1 ? 1 + (tSea - 1) * 0.25 : 1);
  let y = lerp(SEA_Y + 0.01, -6.0, Math.min(1.12, depthCurve));

  const rippleFade = smoothstep(1.0, 8.0, d) * (1.0 - smoothstep(55.0, 108.0, d));
  y += Math.sin(d * 0.78 + Math.sin(x * 0.065) * 1.6) * 0.08 * rippleFade;
  y += softNoise2D(x * 1.15, z * 1.15) * 0.16 * smoothstep(2.0, 16.0, d);

  if (z > EXP_H + 14) {
    y -= smoothstep(EXP_H + 14, EXP_H + 44, z) * 1.8;
  }
  return y;
}

// Distance to central Expedition path network (pier -> arena -> cave)
function distToExpPath(x, z) {
  // Pier ramp to arena south edge (198,149 -> 200,115)
  const d1 = distToSegment(x, z, EXP_PIER.x, 148, EXP_ARENA.x, EXP_ARENA.z + EXP_ARENA.r - 1);
  // Arena north edge to cave entrance (200,77 -> 200,45)
  const d2 = distToSegment(x, z, EXP_ARENA.x, EXP_ARENA.z - EXP_ARENA.r + 1, EXP_CAVE.doorX, EXP_CAVE.doorZ - 2);
  return Math.min(d1, d2);
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz || 1e-6;
  const t = clamp(((px - ax) * vx + (pz - az) * vz) / lenSq, 0, 1);
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

function resolveTex(THREE, textures, fnName, fallbackHex = '#dcdcdc', repeat = true) {
  if (textures && typeof textures[fnName] === 'function') {
    const t = textures[fnName]();
    if (t) return t;
  }
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = fallbackHex;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Convert a painted texture into a neutral bright luminance wash so vertex colors
// can tint it cleanly across all 20 planets (Earth green -> Mars red -> Nebula purple)
// without mutating the source texture cache.
function makeNeutralWashTex(THREE, srcTex, contrast = 1.0, baseLevel = 228, repX = 1, repY = 1) {
  let outTex = srcTex;
  try {
    const img = srcTex && srcTex.image;
    if (img && img.width > 0 && img.height > 0 && typeof document !== 'undefined') {
      const w = Math.min(256, img.width);
      const h = Math.min(256, img.height);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      let sum = 0;
      const count = w * h;
      for (let i = 0; i < px.length; i += 4) {
        sum += px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
      }
      const mean = sum / count || 128;
      for (let i = 0; i < px.length; i += 4) {
        const lum = px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114;
        const val = clamp(Math.round(baseLevel + (lum - mean) * contrast), 155, 255);
        px[i] = val;
        px[i + 1] = val;
        px[i + 2] = val;
        px[i + 3] = 255;
      }
      ctx.putImageData(data, 0, 0);
      outTex = new THREE.CanvasTexture(c);
      outTex.wrapS = THREE.RepeatWrapping;
      outTex.wrapT = THREE.RepeatWrapping;
      outTex.anisotropy = 8;
      if ('SRGBColorSpace' in THREE) outTex.colorSpace = THREE.SRGBColorSpace;
    }
  } catch {
    outTex = srcTex;
  }
  outTex.repeat.set(repX, repY);
  outTex.needsUpdate = true;
  return outTex;
}

// Create a painted radial rune sigil canvas for the Raid Arena center
function makeRuneSigilTex(THREE) {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  const cy = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(cx, cy, 18, cx, cy, 122);
  glow.addColorStop(0, 'rgba(255,255,255,0.28)');
  glow.addColorStop(0.55, 'rgba(255,255,255,0.14)');
  glow.addColorStop(0.82, 'rgba(255,255,255,0.42)');
  glow.addColorStop(0.92, 'rgba(255,255,255,0.0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.stroke();

  // 8-point sacred geometry rays & geometric glyph ticks
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x0 = cx + Math.cos(a) * 56;
    const y0 = cy + Math.sin(a) * 56;
    const x1 = cx + Math.cos(a) * 108;
    const y1 = cy + Math.sin(a) * 108;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    const am = a + Math.PI / 8;
    const rx = cx + Math.cos(am) * 97;
    const ry = cy + Math.sin(am) * 97;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inscribed twin squares (8-point star)
  ctx.lineWidth = 2.0;
  for (let s = 0; s < 2; s++) {
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const a = s * (Math.PI / 4) + k * (Math.PI / 2);
      const px = cx + Math.cos(a) * 84;
      const py = cy + Math.sin(a) * 84;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Faceted chunky Tiny Glade boulder geometry with subtle moss/cap vertex weights
function createSculptedRockGeo(THREE, radius, detail, seed, flattenY = 0.78) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const rng = mulberry32(seed);
  const planes = [];
  for (let i = 0; i < 6; i++) {
    const th = rng() * Math.PI * 2;
    const ph = Math.acos(2 * rng() - 1);
    planes.push({
      nx: Math.sin(ph) * Math.cos(th),
      ny: Math.cos(ph),
      nz: Math.sin(ph) * Math.sin(th),
      cut: 0.72 + rng() * 0.22,
      freq: 1.5 + rng() * 1.7,
      phase: rng() * 6.28,
    });
  }
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    let sc = 1.0;
    for (const p of planes) {
      const d = dir.x * p.nx + dir.y * p.ny + dir.z * p.nz;
      if (d > p.cut * 0.65) sc -= (d - p.cut * 0.65) * 0.34;
      sc += Math.sin(d * p.freq * 3.0 + p.phase) * 0.032;
    }
    v.multiplyScalar(clamp(sc, 0.62, 1.18));
    v.y *= flattenY;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

// Charming classic oared Wooden Sandal matching Town's rowboat (local +X bow, -X stern)
function buildRowboatMesh(THREE, woodMat, darkWoodMat, brassMat) {
  const boat = new THREE.Group();
  boat.name = 'expedition_rowboat';

  const stations = 22;
  const profilePts = 12;
  const hullPos = [];
  const hullUv = [];
  const hullCol = [];
  const hullIdx = [];

  function sandalHalfBeam(u) {
    const bowTaper = Math.pow(Math.sin(Math.pow(u, 0.74) * Math.PI), 0.70);
    return Math.max(0.06, 0.36 * (1.0 - u) + 1.32 * bowTaper);
  }
  function sandalSheerY(u) {
    return 0.72 + Math.pow(u - 0.44, 2.0) * 0.78;
  }

  for (let is = 0; is <= stations; is++) {
    const u = is / stations;
    const x = lerp(-3.2, 3.55, u);
    const halfBeam = sandalHalfBeam(u);
    const sheerY = sandalSheerY(u);
    const keelLift = smoothstep(0.76, 1.0, u) * 0.36 + smoothstep(0.20, 0.0, u) * 0.14;

    for (let ip = 0; ip <= profilePts; ip++) {
      const s = (ip / profilePts) * 2 - 1;
      const absS = Math.abs(s);
      const z = Math.sign(s) * Math.pow(absS, 0.80) * halfBeam;
      const y = lerp(-0.24 + keelLift, sheerY, Math.pow(absS, 1.42));

      hullPos.push(x, y, z);
      hullUv.push(u * 2.8, (s * 0.5 + 0.5) * 2.0);

      const trimBand = smoothstep(0.75, 0.83, absS) * (1.0 - smoothstep(0.92, 0.98, absS));
      hullCol.push(lerp(0.96, 0.86, trimBand), lerp(0.90, 0.46, trimBand), lerp(0.83, 0.36, trimBand));
    }
  }

  const hStride = profilePts + 1;
  for (let is = 0; is < stations; is++) {
    for (let ip = 0; ip < profilePts; ip++) {
      const a = is * hStride + ip;
      const b = a + 1;
      const c = a + hStride;
      const d = c + 1;
      hullIdx.push(a, b, c, b, d, c);
    }
  }

  const hullGeo = new THREE.BufferGeometry();
  hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(hullPos, 3));
  hullGeo.setAttribute('uv', new THREE.Float32BufferAttribute(hullUv, 2));
  hullGeo.setAttribute('color', new THREE.Float32BufferAttribute(hullCol, 3));
  hullGeo.setIndex(hullIdx);
  hullGeo.computeVertexNormals();

  const hullMat = new THREE.MeshStandardMaterial({
    map: woodMat.map || null,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  boat.add(hull);

  // Curved wooden gunwale cap rails
  for (const side of [-1, 1]) {
    const railPts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      railPts.push(new THREE.Vector3(lerp(-3.2, 3.55, u), sandalSheerY(u) + 0.03, side * sandalHalfBeam(u)));
    }
    const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 22, 0.075, 7, false), darkWoodMat);
    rail.castShadow = true;
    boat.add(rail);
  }

  // Stern transom closing board (-X)
  const transom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.96), darkWoodMat);
  transom.position.set(-3.16, 0.44, 0);
  transom.rotation.z = -0.18;
  transom.castShadow = true;
  boat.add(transom);

  // 7 curved inner structural wooden ribs
  for (const u of [0.16, 0.27, 0.38, 0.50, 0.62, 0.73, 0.84]) {
    const rx = lerp(-3.2, 3.55, u);
    const hb = sandalHalfBeam(u) * 0.94;
    const sy = sandalSheerY(u) - 0.06;
    const keelLift = smoothstep(0.76, 1.0, u) * 0.36 + smoothstep(0.20, 0.0, u) * 0.14;
    const ribPts = [];
    for (let k = 0; k <= 8; k++) {
      const s = (k / 8) * 2 - 1;
      const absS = Math.abs(s);
      ribPts.push(new THREE.Vector3(
        rx,
        lerp(-0.18 + keelLift, sy, Math.pow(absS, 1.42)) + 0.04,
        Math.sign(s) * Math.pow(absS, 0.80) * hb
      ));
    }
    boat.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribPts), 12, 0.048, 5, false), darkWoodMat));
  }

  // Raised solid inner bilge floor (y_local = 0.29) + slatted wooden floorboards (y_local = 0.33)
  // + inner hull hardware water-occluder (y_local = 0.27, colorWrite: false, depthWrite: true, renderOrder: -1)
  function sandalInnerHB(u, yTarget) {
    const keelLift = smoothstep(0.76, 1.0, u) * 0.36 + smoothstep(0.20, 0.0, u) * 0.14;
    const keelY = -0.24 + keelLift;
    const sheerY = sandalSheerY(u);
    const t = clamp((yTarget - keelY) / Math.max(0.05, sheerY - keelY), 0, 1);
    const absS = Math.pow(t, 1.0 / 1.42);
    return Math.pow(absS, 0.80) * sandalHalfBeam(u);
  }

  const occPos = [];
  const occIdx = [];
  const bilgePos = [];
  const occStations = 20;
  for (let i = 0; i <= occStations; i++) {
    const u = lerp(0.02, 0.96, i / occStations);
    const x = lerp(-3.2, 3.55, u);
    const hbOcc = Math.max(0.04, sandalInnerHB(u, 0.27) * 0.985);
    const hbBilge = Math.max(0.03, sandalInnerHB(u, 0.29) * 0.975);
    occPos.push(x, 0.27, -hbOcc, x, 0.27, hbOcc);
    bilgePos.push(x, 0.29, -hbBilge, x, 0.29, hbBilge);
  }
  for (let i = 0; i < occStations; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    occIdx.push(a, b, c, b, d, c);
  }

  const occluderGeo = new THREE.BufferGeometry();
  occluderGeo.setAttribute('position', new THREE.Float32BufferAttribute(occPos, 3));
  occluderGeo.setIndex(occIdx);
  const occluderMat = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: true,
    side: THREE.DoubleSide,
  });
  const waterOccluder = new THREE.Mesh(occluderGeo, occluderMat);
  waterOccluder.name = 'sandalWaterOccluder';
  waterOccluder.renderOrder = -1;
  boat.add(waterOccluder);

  const bilgeGeo = new THREE.BufferGeometry();
  bilgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(bilgePos, 3));
  bilgeGeo.setIndex(occIdx);
  bilgeGeo.computeVertexNormals();
  const bilgeFloor = new THREE.Mesh(bilgeGeo, darkWoodMat);
  bilgeFloor.receiveShadow = true;
  boat.add(bilgeFloor);

  // Raised slatted wooden floorboards cleanly above water level (y_local >= 0.30)
  for (const sz of [-0.46, -0.23, 0.0, 0.23, 0.46]) {
    const lenScale = Math.abs(sz) > 0.38 ? 3.1 : Math.abs(sz) > 0.18 ? 3.9 : 4.5;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(lenScale, 0.06, 0.18), hullMat);
    slat.position.set(0.06, 0.33, sz);
    slat.receiveShadow = true;
    boat.add(slat);
  }

  // 2 raised cross-seat benches (thwarts) sitting cleanly above water level & fitted to hull curve
  for (const st of [{ x: -1.15, y: 0.55, w: 0.62 }, { x: 1.05, y: 0.55, w: 0.62 }]) {
    const u = clamp((st.x + 3.2) / 6.75, 0.05, 0.95);
    const benchD = sandalInnerHB(u, st.y) * 1.94;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(st.w, 0.11, benchD), darkWoodMat);
    bench.position.set(st.x, st.y, 0);
    bench.castShadow = true;
    bench.receiveShadow = true;
    boat.add(bench);
  }

  // Bow rope coil & brass mooring ring (+X)
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc9ae7e, roughness: 0.94 });
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.065, 8, 18), ropeMat);
  coil.rotation.x = Math.PI * 0.5;
  coil.position.set(2.48, 0.62, 0);
  boat.add(coil);

  const bowStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.62, 8), darkWoodMat);
  bowStem.position.set(3.48, 0.92, 0);
  bowStem.rotation.z = -0.25;
  boat.add(bowStem);

  const mooringRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 8, 16), brassMat);
  mooringRing.position.set(3.64, 0.86, 0);
  mooringRing.rotation.y = Math.PI * 0.5;
  boat.add(mooringRing);

  // 2 pivoted wooden oars in brass oarlocks for animated rowing!
  const oarPivots = [];
  for (const side of [-1, 1]) {
    const lockPost = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.24, 6), brassMat);
    lockPost.position.set(0.05, 0.80, side * 1.30);
    boat.add(lockPost);
    const lockU = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12, Math.PI), brassMat);
    lockU.position.set(0.05, 0.94, side * 1.30);
    lockU.rotation.z = Math.PI;
    lockU.rotation.y = Math.PI * 0.5;
    boat.add(lockU);

    const pivot = new THREE.Group();
    pivot.position.set(0.05, 0.92, side * 1.30);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 3.1, 8), darkWoodMat);
    shaft.rotation.x = Math.PI * 0.5;
    shaft.position.set(0, 0, side * 0.72);
    shaft.castShadow = true;
    pivot.add(shaft);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 1.05), hullMat);
    blade.position.set(0, 0, side * 2.38);
    blade.castShadow = true;
    pivot.add(blade);

    pivot.rotation.y = side * -1.16;
    pivot.rotation.x = side * -0.14;
    boat.add(pivot);
    oarPivots.push({ pivot, side });
  }

  // Warm stern lantern post (-X) — glow halo lives in exp07_lights
  const sternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.15, 8), darkWoodMat);
  sternPost.position.set(-3.08, 1.16, 0);
  sternPost.rotation.z = 0.20;
  boat.add(sternPost);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.07), brassMat);
  hook.position.set(-3.26, 1.66, 0);
  boat.add(hook);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 6), brassMat);
  cap.position.set(-3.36, 1.54, 0);
  boat.add(cap);
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffdf9a,
    emissive: new THREE.Color(0xffb44c),
    emissiveIntensity: 0.9,
    roughness: 0.3,
  });
  const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.24, 8), bulbMat);
  bulb.position.set(-3.36, 1.38, 0);
  boat.add(bulb);

  boat.scale.setScalar(1.36);
  boat.userData.oarPivots = oarPivots;
  boat.userData.rowBlend = 0;
  boat.userData.lanternMat = bulbMat;
  return boat;
}

// Create swirling portal vortex ShaderMaterial
function createPortalVortexMat(THREE, colA, colB) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColorA: { value: new THREE.Color(colA) },
      uColorB: { value: new THREE.Color(colB) },
      uTime: { value: 0 },
      uNight: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uTime;
      uniform float uNight;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ang = atan(p.y, p.x);
        float swirl1 = sin(ang * 4.0 + r * 9.5 - uTime * 3.1) * 0.5 + 0.5;
        float swirl2 = cos(ang * 3.0 - r * 7.2 + uTime * 2.4) * 0.5 + 0.5;
        float ring = smoothstep(0.98, 0.72, r) * smoothstep(0.08, 0.42, r);
        float core = exp(-r * r * 6.5);
        vec3 col = mix(uColorA, uColorB, clamp(swirl1 * 0.7 + swirl2 * 0.45, 0.0, 1.0));
        col += vec3(0.95, 0.98, 1.0) * core * (0.75 + 0.25 * sin(uTime * 4.5));
        float rimGlow = smoothstep(0.70, 0.95, r) * smoothstep(1.0, 0.92, r);
        col = mix(col, uColorB * 1.45, rimGlow * 0.8);
        float boost = mix(1.05, 1.38, uNight);
        float alpha = smoothstep(1.0, 0.78, r) * (0.68 + 0.28 * swirl1 + core * 0.25);
        gl_FragColor = vec4(col * boost, clamp(alpha, 0.0, 0.96));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

// Graceful floating translucent boat-gate arch skimming cleanly over the sea (no tall clunky stone pillar!)
function buildSeaPortalArch(THREE, x, z, colA, colB, faceAngle = 0) {
  const grp = new THREE.Group();
  grp.position.set(x, 0, z);
  grp.rotation.y = faceAngle;

  // Soft glowing water-surface shimmer disc + concentric ripple ring
  const waterShimmerMat = new THREE.ShaderMaterial({
    uniforms: {
      uColorA: { value: new THREE.Color(colA) },
      uColorB: { value: new THREE.Color(colB) },
      uTime: { value: 0 },
      uNight: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uTime;
      uniform float uNight;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        if (r > 1.0) discard;
        float ripple = smoothstep(0.62, 0.96, sin(r * 16.0 - uTime * 2.8)) * (1.0 - r);
        float core = smoothstep(0.95, 0.15, r) * 0.36;
        vec3 col = mix(uColorA, uColorB, clamp(r * 0.8 + 0.15 * sin(uTime * 1.9), 0.0, 1.0));
        float alpha = (core + ripple * 0.48) * smoothstep(1.0, 0.72, r) * mix(0.82, 1.05, uNight);
        gl_FragColor = vec4(col * 1.25, clamp(alpha, 0.0, 0.82));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shimmerDisc = new THREE.Mesh(new THREE.CircleGeometry(7.8, 36), waterShimmerMat);
  shimmerDisc.rotation.x = -Math.PI * 0.5;
  shimmerDisc.position.y = SEA_Y + 0.09;
  grp.add(shimmerDisc);

  // Floating sleek arch assembly gently bobbing above the sea
  const archGrp = new THREE.Group();
  archGrp.position.y = SEA_Y + 0.35;

  const ringMatA = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colA),
    transparent: true,
    opacity: 0.78,
  });
  const ringMatB = new THREE.MeshBasicMaterial({
    color: new THREE.Color(colB),
    transparent: true,
    opacity: 0.72,
  });

  // Main wide open translucent turquoise boat-gate horseshoe arch
  const mainArch = new THREE.Mesh(new THREE.TorusGeometry(6.0, 0.30, 12, 36, Math.PI), ringMatA);
  archGrp.add(mainArch);

  const innerArch = new THREE.Mesh(new THREE.TorusGeometry(5.35, 0.12, 8, 36, Math.PI), ringMatB);
  archGrp.add(innerArch);

  // Two low translucent anchor crystals gently resting at sea level on left & right feet
  const footGeo = new THREE.CylinderGeometry(0.42, 0.78, 1.35, 8);
  for (const sx of [-1, 1]) {
    const foot = new THREE.Mesh(footGeo, ringMatA);
    foot.position.set(sx * 6.0, 0.15, 0);
    archGrp.add(foot);
  }

  // Translucent shimmering portal veil inside the half-circle arch
  const vortexMat = createPortalVortexMat(THREE, colA, colB);
  const vortex = new THREE.Mesh(new THREE.CircleGeometry(5.35, 32, 0, Math.PI), vortexMat);
  archGrp.add(vortex);

  // Twin gentle floating accent halos above the arch crown
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 6, 20), ringMatA);
  ringA.position.set(0, 6.9, 0);
  archGrp.add(ringA);
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.06, 6, 24), ringMatB);
  ringB.position.set(0, 6.9, 0);
  ringB.rotation.x = Math.PI * 0.35;
  archGrp.add(ringB);

  grp.add(archGrp);
  return {
    group: grp,
    archGrp,
    vortexMat,
    waterShimmerMat,
    ringA,
    ringB,
    ringMatA,
    ringMatB,
  };
}

export function buildExpeditionScene(THREE = THREE_MOD, textures = null) {
  const root = new THREE.Group();
  root.name = 'expedition_scene_root';

  // Build all 9 exact THREE.Group layer keys matching EXP_LAYER_DEFS
  const layers = {};
  for (const def of EXP_LAYER_DEFS) {
    const g = new THREE.Group();
    g.name = def.key;
    layers[def.key] = g;
    root.add(g);
  }

  // Shared base textures (safe fallback if omitted)
  const rawGrassTex = resolveTex(THREE, textures, 'makeWatercolorGrassTex', '#8cab64', true);
  const rawSandTex = resolveTex(THREE, textures, 'makeSandSeabedTex', '#e5cd99', true);
  const cobbleTex = resolveTex(THREE, textures, 'makeCobbleTex', '#cfc3b0', true);
  const dirtTex = resolveTex(THREE, textures, 'makeDirtPathTex', '#c8a679', true);
  const stoneWallTex = resolveTex(THREE, textures, 'makeStoneWallTex', '#bfb4a2', true);
  const woodTex = resolveTex(THREE, textures, 'makeWoodPlankTex', '#9a714c', true);
  const glowTex = resolveTex(THREE, textures, 'makeLightGlowTex', '#ffdca8', false);
  const runeSigilTex = makeRuneSigilTex(THREE);

  cobbleTex.repeat.set(3.2, 3.2);
  dirtTex.repeat.set(1.6, 5.2);
  stoneWallTex.repeat.set(2.0, 2.0);
  woodTex.repeat.set(1.6, 2.6);

  const neutralGrassTex = makeNeutralWashTex(THREE, rawGrassTex, 0.78, 232, 10, 6);
  const neutralSandTex = makeNeutralWashTex(THREE, rawSandTex, 0.92, 234, 14, 5);

  const colTmpA = new THREE.Color();
  const colTmpB = new THREE.Color();
  const colTmpC = new THREE.Color();

  // =========================================================================
  // 01 · exp01_baseTerrain — Soft matte watercolor terrain tinted per planet
  // =========================================================================
  const tMinX = -70;
  const tMaxX = EXP_W + 70;
  const tMinZ = -70;
  const tMaxZ = 186;
  const tW = tMaxX - tMinX;
  const tD = tMaxZ - tMinZ;
  const terrainGeo = new THREE.PlaneGeometry(tW, tD, 96, 56);
  terrainGeo.rotateX(-Math.PI * 0.5);
  terrainGeo.translate((tMinX + tMaxX) * 0.5, 0, (tMinZ + tMaxZ) * 0.5);

  const tPos = terrainGeo.attributes.position;
  const tBlend = new Float32Array(tPos.count);
  const tColors = new Float32Array(tPos.count * 3);
  for (let i = 0; i < tPos.count; i++) {
    const x = tPos.getX(i);
    const z = tPos.getZ(i);
    const cZ = expCoastZ(x);
    const dCoast = z - cZ;

    // Gentle flat playfield; drop smoothly underneath the sculpted beach/seabed near shore
    let y = 0.0;
    if (dCoast > -10.5) {
      y = -0.35 - smoothstep(-10.5, 10.0, dCoast) * 3.8;
    } else {
      const distArena = Math.hypot(x - EXP_ARENA.x, z - EXP_ARENA.z);
      const distPath = distToExpPath(x, z);
      const flatMask = smoothstep(EXP_ARENA.r + 3.0, EXP_ARENA.r + 18.0, distArena) *
                       smoothstep(6.5, 16.0, distPath) *
                       smoothstep(18.0, 34.0, Math.hypot(x - EXP_CAVE.x, z - EXP_CAVE.doorZ));
      y = softNoise2D(x * 0.72, z * 0.72) * 0.14 * flatMask;
    }
    tPos.setY(i, y);

    // Deterministic grassA/grassB organic watercolor patch blend weight
    const n = softNoise2D(x * 0.65, z * 0.65) * 0.5 + 0.5;
    tBlend[i] = clamp(n * 0.85 + (smoothstep(32, 0, Math.min(x, EXP_W - x)) * 0.18), 0, 1);
  }
  terrainGeo.computeVertexNormals();
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(tColors, 3));

  const terrainMat = new THREE.MeshStandardMaterial({
    map: neutralGrassTex,
    vertexColors: true,
    roughness: 0.97,
    metalness: 0.0,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  layers.exp01_baseTerrain.add(terrainMesh);

  // =========================================================================
  // 02 · exp02_beachSeabed — Wide beach & sculpted seabed to y = -6.0
  // =========================================================================
  const sMinX = -70;
  const sMaxX = EXP_W + 70;
  const sMinZ = 136;
  const sMaxZ = EXP_H + 64;
  const sW = sMaxX - sMinX;
  const sD = sMaxZ - sMinZ;
  const seabedGeo = new THREE.PlaneGeometry(sW, sD, 112, 54);
  seabedGeo.rotateX(-Math.PI * 0.5);
  seabedGeo.translate((sMinX + sMaxX) * 0.5, 0, (sMinZ + sMaxZ) * 0.5);

  const sPos = seabedGeo.attributes.position;
  const sShoreAttr = new Float32Array(sPos.count); // signed dist from coastZ
  const sColors = new Float32Array(sPos.count * 3);
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const z = sPos.getZ(i);
    sPos.setY(i, computeExpSeabedY(x, z));
    sShoreAttr[i] = z - expCoastZ(x);
  }
  seabedGeo.computeVertexNormals();
  seabedGeo.setAttribute('color', new THREE.BufferAttribute(sColors, 3));

  const seabedMat = new THREE.MeshStandardMaterial({
    map: neutralSandTex,
    vertexColors: true,
    roughness: 0.93,
    metalness: 0.0,
  });
  const seabedMesh = new THREE.Mesh(seabedGeo, seabedMat);
  seabedMesh.receiveShadow = true;
  layers.exp02_beachSeabed.add(seabedMesh);

  // Underwater pebbles & smooth coastal stones seated accurately on the seabed
  const pebRng = mulberry32(410921);
  const pebGeo = createSculptedRockGeo(THREE, 1.0, 1, 7731, 0.52);
  const pebMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.88,
    metalness: 0.04,
  });
  const PEB_COUNT = 115;
  const pebbleInst = new THREE.InstancedMesh(pebGeo, pebMat, PEB_COUNT);
  pebbleInst.receiveShadow = true;
  const pebSeeds = [];
  const dummy = new THREE.Object3D();
  for (let i = 0; i < PEB_COUNT; i++) {
    const px = 12 + pebRng() * (EXP_W - 24);
    const cZ = expCoastZ(px);
    const pz = cZ - 2.2 + pebRng() * 78.0;
    const py = computeExpSeabedY(px, pz);
    const sc = 0.55 + pebRng() * 1.45;
    dummy.position.set(px, py + sc * 0.14, pz);
    dummy.rotation.set(pebRng() * 0.3, pebRng() * Math.PI * 2, pebRng() * 0.3);
    dummy.scale.set(sc * (0.9 + pebRng() * 0.55), sc * (0.65 + pebRng() * 0.35), sc * (0.85 + pebRng() * 0.45));
    dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, dummy.matrix);
    pebSeeds.push(pebRng());
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  layers.exp02_beachSeabed.add(pebbleInst);

  // =========================================================================
  // 03 · exp03_wideOcean — GLSL Ocean, 2 Islets, Pier, Rowboat & 2 Portals
  // =========================================================================
  const oMinX = -70;
  const oMaxX = EXP_W + 70;
  const oMinZ = 136;
  const oMaxZ = EXP_H + 64;
  const oceanGeo = new THREE.PlaneGeometry(oMaxX - oMinX, oMaxZ - oMinZ, 128, 60);
  oceanGeo.rotateX(-Math.PI * 0.5);
  oceanGeo.translate((oMinX + oMaxX) * 0.5, SEA_Y, (oMinZ + oMaxZ) * 0.5);

  const oceanMat = new THREE.ShaderMaterial({
    uniforms: {
      uSeaTop: { value: new THREE.Color('#4da8b8') },
      uSeaBot: { value: new THREE.Color('#1d4d5e') },
      uTime: { value: 0.0 },
      uNight: { value: 0.0 },
      uFogColor: { value: new THREE.Color(0xcbe4ee) },
      uFogDensity: { value: 0.0017 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWaveH;
      varying float vFogDepth;

      float calcCoastZ(float wx) {
        float t = clamp(wx / 400.0, 0.0, 1.0);
        return 156.0 + sin(t * 6.2831853) * 5.0 + cos(t * 9.4247779) * 2.5;
      }

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float dShore = wp.z - calcCoastZ(wp.x);
        float amp = smoothstep(-0.5, 16.0, dShore);
        float w1 = sin(wp.x * 0.14 + uTime * 1.35 + wp.z * 0.09) * 0.18;
        float w2 = cos(wp.z * 0.21 - uTime * 1.05 + wp.x * 0.06) * 0.12;
        float wave = (w1 + w2) * amp;
        wp.y += wave;
        vWaveH = wave;
        vWorldPos = wp.xyz;
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uSeaTop;
      uniform vec3 uSeaBot;
      uniform float uTime;
      uniform float uNight;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec3 vWorldPos;
      varying float vWaveH;
      varying float vFogDepth;

      float calcCoastZ(float wx) {
        float t = clamp(wx / 400.0, 0.0, 1.0);
        return 156.0 + sin(t * 6.2831853) * 5.0 + cos(t * 9.4247779) * 2.5;
      }

      void main() {
        float cZ = calcCoastZ(vWorldPos.x);
        float d = vWorldPos.z - cZ;
        if (d < -1.1) discard;

        float depthT = smoothstep(0.0, 74.0, d);
        vec3 baseCol = mix(uSeaTop, uSeaBot, pow(depthT, 0.78));

        // Animated underwater caustics strongest in shallow corridor
        vec2 cp = vWorldPos.xz * 0.24;
        float ca1 = sin(cp.x * 2.3 + uTime * 1.15 + cos(cp.y * 1.9 - uTime * 0.85) * 1.3);
        float ca2 = cos(cp.y * 2.6 - uTime * 1.02 + sin(cp.x * 2.1 + uTime * 0.72) * 1.2);
        float caustic = pow(clamp((ca1 * ca2) * 0.5 + 0.5, 0.0, 1.0), 3.4);
        float shallowMask = 1.0 - smoothstep(14.0, 62.0, d);
        baseCol += mix(vec3(0.42, 0.65, 0.72), uSeaTop * 1.4, 0.5) * caustic * shallowMask * mix(0.32, 0.14, uNight);

        // Moving subtle surface wave sheen & sunlit sparkles
        float glint = smoothstep(0.14, 0.28, vWaveH + sin(vWorldPos.x * 0.42 + vWorldPos.z * 0.35 - uTime * 2.4) * 0.08);
        baseCol += mix(vec3(0.85, 0.96, 1.0), vec3(0.45, 0.62, 0.88), uNight) * glint * mix(0.24, 0.10, uNight);

        // Pulsing white shoreline foam rolling softly onto curved beach
        float waveRoll = sin(d * 1.35 - uTime * 2.6 + sin(vWorldPos.x * 0.16) * 1.8) * 0.5 + 0.5;
        float shoreLine = (1.0 - smoothstep(-0.15, 2.2, d)) * smoothstep(-0.7, 0.2, d);
        float secondaryBand = smoothstep(0.6, 1.4, d) * (1.0 - smoothstep(3.8, 7.6, d)) * smoothstep(0.58, 0.92, waveRoll);
        float foam = clamp(shoreLine * 0.92 + secondaryBand * 0.52, 0.0, 1.0);

        // Subtle foaming collars around offshore islets & floating boat-gate portals
        float dIslet1 = length((vWorldPos.xz - vec2(114.0, 212.0)) * vec2(0.85, 1.05));
        float dIslet2 = length((vWorldPos.xz - vec2(288.0, 220.0)) * vec2(0.80, 1.08));
        float dPortH  = length(vWorldPos.xz - vec2(150.0, 186.0));
        float dPortN  = length(vWorldPos.xz - vec2(344.0, 196.0));
        float ring1 = smoothstep(7.2, 8.8, dIslet1) * (1.0 - smoothstep(8.8, 11.4, dIslet1));
        float ring2 = smoothstep(8.8, 10.6, dIslet2) * (1.0 - smoothstep(10.6, 13.6, dIslet2));
        float ringH = smoothstep(6.2, 7.6, dPortH) * (1.0 - smoothstep(7.6, 9.8, dPortH));
        float ringN = smoothstep(6.2, 7.6, dPortN) * (1.0 - smoothstep(7.6, 9.8, dPortN));
        float collarPulse = 0.55 + 0.45 * sin(uTime * 2.2 + dIslet1 * 0.4);
        foam = max(foam, (ring1 + ring2 + ringH * 0.85 + ringN * 0.85) * 0.62 * collarPulse);

        vec3 foamCol = mix(vec3(0.95, 0.98, 1.0), vec3(0.58, 0.72, 0.84), uNight);
        vec3 col = mix(baseCol, foamCol, foam * 0.82);

        // Soft ambient night dimming keeping water vibrant
        col *= mix(1.0, 0.56, uNight);

        // Match scene exponential squared fog
        float fogF = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));

        float alpha = smoothstep(-0.7, 1.9, d) * mix(0.76, 0.94, depthT);
        alpha = max(alpha, foam * 0.85 * smoothstep(-0.7, 0.1, d));
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
      }
    `,
    transparent: true,
    depthWrite: false,
  });

  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.renderOrder = 2;
  layers.exp03_wideOcean.add(oceanMesh);

  // Two scenic offshore rocky islets driven by shared ISLET_DEFS (matches isBoatBlocked!)
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7f7c78, roughness: 0.94, metalness: 0.04 });
  const darkRockMat = new THREE.MeshStandardMaterial({ color: 0x525255, roughness: 0.92, metalness: 0.05 });
  const mossCapMat = new THREE.MeshStandardMaterial({ color: 0x5f8c58, roughness: 0.95, metalness: 0.0 });
  for (const isl of ISLET_DEFS) {
    const iGrp = new THREE.Group();
    iGrp.position.set(isl.x, 0, isl.z);
    const bedY = computeExpSeabedY(isl.x, isl.z);

    const baseRock = new THREE.Mesh(createSculptedRockGeo(THREE, isl.baseR, 2, isl.seed, 0.72), darkRockMat);
    baseRock.position.y = bedY + (isl.h - bedY) * 0.36;
    baseRock.scale.set(isl.rx, 1.0, isl.rz);
    baseRock.castShadow = true;
    baseRock.receiveShadow = true;
    iGrp.add(baseRock);

    const topRock = new THREE.Mesh(createSculptedRockGeo(THREE, 5.2, 2, isl.seed + 7, 0.68), rockMat);
    topRock.position.set(-0.6, isl.h * 0.42, -0.3);
    topRock.scale.set(isl.rx * 0.9, 1.0, isl.rz * 0.85);
    topRock.castShadow = true;
    topRock.receiveShadow = true;
    iGrp.add(topRock);

    const cap = new THREE.Mesh(createSculptedRockGeo(THREE, 4.4, 1, isl.seed + 19, 0.28), mossCapMat);
    cap.position.set(-0.6, isl.h * 0.86, -0.3);
    cap.scale.set(isl.rx * 0.86, 1.0, isl.rz * 0.80);
    cap.receiveShadow = true;
    iGrp.add(cap);

    const sec = new THREE.Mesh(createSculptedRockGeo(THREE, 5.2 * isl.second.s, 1, isl.seed + 31, 0.9), rockMat);
    sec.position.set(isl.second.dx, bedY + 2.4, isl.second.dz);
    sec.castShadow = true;
    iGrp.add(sec);

    layers.exp03_wideOcean.add(iGrp);
  }

  // Center Wooden Landing Pier at EXP_PIER (x: 198, z: 158, w: 12, d: 18)
  const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0xb98d63, roughness: 0.86, metalness: 0.04 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ map: woodTex, color: 0x6f5136, roughness: 0.92, metalness: 0.04 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b36c, roughness: 0.38, metalness: 0.72 });

  const pierGrp = new THREE.Group();
  pierGrp.name = 'expedition_pier';

  // Main deck planks
  const deckGeo = new THREE.BoxGeometry(EXP_PIER.w, 0.42, EXP_PIER.d);
  const deck = new THREE.Mesh(deckGeo, woodMat);
  deck.position.set(EXP_PIER.x, PIER_DECK_Y - 0.21, EXP_PIER.z);
  deck.castShadow = true;
  deck.receiveShadow = true;
  pierGrp.add(deck);

  // Side timber trim beams
  const trimGeo = new THREE.BoxGeometry(0.62, 0.56, EXP_PIER.d + 0.3);
  for (const sx of [-1, 1]) {
    const trim = new THREE.Mesh(trimGeo, darkWoodMat);
    trim.position.set(EXP_PIER.x + sx * (EXP_PIER.w * 0.5 - 0.22), PIER_DECK_Y - 0.24, EXP_PIER.z);
    trim.castShadow = true;
    pierGrp.add(trim);
  }

  // Gently sloped beach ramp at pier north edge (z = 149 -> 144.8)
  const rampGeo = new THREE.BoxGeometry(EXP_PIER.w * 0.86, 0.32, 4.8);
  const ramp = new THREE.Mesh(rampGeo, woodMat);
  ramp.position.set(EXP_PIER.x, (PIER_DECK_Y + 0.05) * 0.5 - 0.14, EXP_PIER.z - EXP_PIER.d * 0.5 - 2.0);
  ramp.rotation.x = Math.atan2(PIER_DECK_Y - 0.05, 4.6);
  ramp.receiveShadow = true;
  pierGrp.add(ramp);

  // Seabed pilings extending into floor with wet darkened collars
  const pilingXs = [EXP_PIER.x - 5.2, EXP_PIER.x + 5.2];
  const pilingZs = [EXP_PIER.z - 7.8, EXP_PIER.z - 2.6, EXP_PIER.z + 2.6, EXP_PIER.z + 7.8];
  const wetCollarMat = new THREE.MeshStandardMaterial({ color: 0x352c24, roughness: 0.55 });
  for (const px of pilingXs) {
    for (const pz of pilingZs) {
      const floorY = computeExpSeabedY(px, pz) - 0.6;
      const topY = pz > EXP_PIER.z + 5 ? PIER_DECK_Y + 1.95 : PIER_DECK_Y + 0.9;
      const h = Math.max(1.2, topY - floorY);
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, h, 8), darkWoodMat);
      pile.position.set(px, floorY + h * 0.5, pz);
      pile.castShadow = true;
      pierGrp.add(pile);

      // Rope cap wrap on top of mooring bollards
      const rope = new THREE.Mesh(new THREE.TorusGeometry(0.50, 0.09, 6, 12), brassMat);
      rope.rotation.x = Math.PI * 0.5;
      rope.position.set(px, topY - 0.28, pz);
      pierGrp.add(rope);

      if (floorY < SEA_Y - 0.2) {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.56, 0.72, 8), wetCollarMat);
        collar.position.set(px, SEA_Y + 0.02, pz);
        pierGrp.add(collar);
      }
    }
  }
  // Low side rope rails along middle pier posts
  const railMat = new THREE.MeshStandardMaterial({ color: 0xc2a47a, roughness: 0.95 });
  for (const sx of [-1, 1]) {
    const px = EXP_PIER.x + sx * 5.2;
    const ropeBar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 10.6, 6), railMat);
    ropeBar.rotation.x = Math.PI * 0.5;
    ropeBar.position.set(px, PIER_DECK_Y + 0.66, EXP_PIER.z - 2.6);
    pierGrp.add(ropeBar);
  }
  layers.exp03_wideOcean.add(pierGrp);

  // Moored proportional wooden rowboat right off pier end (198, SEA_Y + 0.16, 171)
  const boatMesh = buildRowboatMesh(THREE, woodMat, darkWoodMat, brassMat);
  boatMesh.position.set(EXP_PIER.x, SEA_Y + 0.16, 171);
  boatMesh.rotation.y = 0.06;
  layers.exp03_wideOcean.add(boatMesh);

  // Clean floating translucent turquoise Home boat-gate arch just west of the pier (150, 186)
  // & matching Next-Planet boat-gate arch on the eastern sea lane (344, 196)
  const portalHome = buildSeaPortalArch(THREE, PORTAL_HOME_POS.x, PORTAL_HOME_POS.z, '#2dd4bf', '#38bdf8', 0.35);
  const portalNext = buildSeaPortalArch(THREE, PORTAL_NEXT_POS.x, PORTAL_NEXT_POS.z, '#38bdf8', '#a855f7', -0.45);
  layers.exp03_wideOcean.add(portalHome.group);
  layers.exp03_wideOcean.add(portalNext.group);

  // =========================================================================
  // 04 · exp04_arenaPaths — Clean raised paths & dodge-friendly Raid Arena
  // =========================================================================
  const dirtPathMat = new THREE.MeshStandardMaterial({
    map: dirtTex,
    color: 0xd9be98,
    roughness: 0.94,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // Pier (198, 149) -> Arena South (200, 114) dirt & cobble path
  const pathSouthLen = 36;
  const pathSouth = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.14, pathSouthLen), dirtPathMat);
  pathSouth.position.set(199, 0.02, 131);
  pathSouth.rotation.y = Math.atan2(-2, 35);
  pathSouth.receiveShadow = true;
  layers.exp04_arenaPaths.add(pathSouth);

  // Arena North (200, 77) -> Cave Entrance (200, 44) path
  const pathNorth = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.14, 34), dirtPathMat);
  pathNorth.position.set(200, 0.02, 60.5);
  pathNorth.receiveShadow = true;
  layers.exp04_arenaPaths.add(pathNorth);

  // Raised stepping stones along both paths for crisp handcrafted Tiny Glade charm
  const stepMat = new THREE.MeshStandardMaterial({ map: stoneWallTex, color: 0xddd4c6, roughness: 0.90 });
  const stepRng = mulberry32(55102);
  const stepGeo = createSculptedRockGeo(THREE, 1.4, 0, 55103, 0.12);
  const addSteppingTrail = (zStart, zEnd, xStart, xEnd, count) => {
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const sx = lerp(xStart, xEnd, t) + (stepRng() - 0.5) * 3.4;
      const sz = lerp(zStart, zEnd, t) + (stepRng() - 0.5) * 1.1;
      const st = new THREE.Mesh(stepGeo, stepMat);
      st.position.set(sx, 0.08, sz);
      st.rotation.y = stepRng() * Math.PI * 2;
      st.scale.set(0.85 + stepRng() * 0.55, 1.0, 0.72 + stepRng() * 0.42);
      st.receiveShadow = true;
      layers.exp04_arenaPaths.add(st);
    }
  };
  addSteppingTrail(119, 145, 200, 198, 9);
  addSteppingTrail(48, 74, 200, 200, 9);

  // Circular Carved Stone Raid Arena Floor (r = 20 at EXP_ARENA 200, 96)
  const arenaFloorMat = new THREE.MeshStandardMaterial({
    map: cobbleTex,
    color: 0xd8d1c5,
    roughness: 0.90,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const arenaFloor = new THREE.Mesh(new THREE.CylinderGeometry(EXP_ARENA.r, EXP_ARENA.r + 0.55, 0.18, 48), arenaFloorMat);
  arenaFloor.position.set(EXP_ARENA.x, 0.01, EXP_ARENA.z);
  arenaFloor.receiveShadow = true;
  layers.exp04_arenaPaths.add(arenaFloor);

  // Crisp inlaid contrast rings & compass spokes for LoL-style dodge readability
  const arenaInlayMat = new THREE.MeshStandardMaterial({ color: 0x6f6a64, roughness: 0.85 });
  const arenaRimMat = new THREE.MeshStandardMaterial({ map: stoneWallTex, color: 0xbcb3a4, roughness: 0.88 });
  const arenaAccentMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.35,
    roughness: 0.55,
  });

  const midRing = new THREE.Mesh(new THREE.RingGeometry(12.2, 12.85, 48), arenaInlayMat);
  midRing.rotation.x = -Math.PI * 0.5;
  midRing.position.set(EXP_ARENA.x, 0.115, EXP_ARENA.z);
  layers.exp04_arenaPaths.add(midRing);

  const innerRing = new THREE.Mesh(new THREE.RingGeometry(4.85, 5.4, 36), arenaAccentMat);
  innerRing.rotation.x = -Math.PI * 0.5;
  innerRing.position.set(EXP_ARENA.x, 0.12, EXP_ARENA.z);
  layers.exp04_arenaPaths.add(innerRing);

  // Four cardinal stone inlay spokes
  const spokeGeo = new THREE.BoxGeometry(0.95, 0.04, 14.0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sp = new THREE.Mesh(spokeGeo, arenaInlayMat);
    sp.position.set(
      EXP_ARENA.x + Math.sin(a) * 12.6,
      0.105,
      EXP_ARENA.z + Math.cos(a) * 12.6
    );
    sp.rotation.y = a;
    sp.receiveShadow = true;
    layers.exp04_arenaPaths.add(sp);
  }

  // Outer carved chamfered stone border blocks leaving clean N/S entry openings
  const curbGeo = new THREE.BoxGeometry(2.85, 0.34, 1.45);
  const curbCount = 36;
  for (let i = 0; i < curbCount; i++) {
    const a = (i / curbCount) * Math.PI * 2;
    // Leave crisp openings north (PI) and south (0) matching the path
    if (Math.abs(Math.sin(a)) < 0.24) continue;
    const cBlk = new THREE.Mesh(curbGeo, arenaRimMat);
    cBlk.position.set(
      EXP_ARENA.x + Math.sin(a) * (EXP_ARENA.r + 0.35),
      0.16,
      EXP_ARENA.z + Math.cos(a) * (EXP_ARENA.r + 0.35)
    );
    cBlk.rotation.y = a;
    cBlk.castShadow = true;
    cBlk.receiveShadow = true;
    layers.exp04_arenaPaths.add(cBlk);
  }

  // =========================================================================
  // 05 · exp05_caveAndPillar — Raid Pillar (200,96) & Cave Entrance (200,34)
  // =========================================================================
  // --- A) RAID PILLAR (200, 96) ---
  const pillarGrp = new THREE.Group();
  pillarGrp.position.set(EXP_ARENA.x, 0.1, EXP_ARENA.z);

  const plinthMat = new THREE.MeshStandardMaterial({ map: stoneWallTex, color: 0xbcb6ac, roughness: 0.86, metalness: 0.06 });
  const obeliskDarkMat = new THREE.MeshStandardMaterial({ color: 0x4b4c52, roughness: 0.72, metalness: 0.14 });
  const raidCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x9ee8ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.25,
  });

  const pBase1 = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.58, 5.1), plinthMat);
  pBase1.position.y = 0.29;
  pBase1.castShadow = true;
  pBase1.receiveShadow = true;
  pillarGrp.add(pBase1);

  const pBase2 = new THREE.Mesh(new THREE.CylinderGeometry(1.95, 2.38, 1.05, 8), plinthMat);
  pBase2.position.y = 1.1;
  pBase2.castShadow = true;
  pillarGrp.add(pBase2);

  // Tapered carved stone obelisk shaft
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.48, 5.0, 4), obeliskDarkMat);
  obelisk.rotation.y = Math.PI * 0.25;
  obelisk.position.y = 4.05;
  obelisk.castShadow = true;
  pillarGrp.add(obelisk);

  const obCap = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.0, 0.55, 8), plinthMat);
  obCap.position.y = 6.65;
  pillarGrp.add(obCap);

  // Floating rotating glowing rune crystal + 2 orbiting shards
  const floatCrystalGrp = new THREE.Group();
  floatCrystalGrp.position.y = 8.8;
  const mainCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 0), raidCrystalMat);
  mainCrystal.scale.set(0.85, 1.55, 0.85);
  mainCrystal.castShadow = true;
  floatCrystalGrp.add(mainCrystal);

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.05, 0.08, 6, 28),
    new THREE.MeshBasicMaterial({ color: 0x9ee8ff, transparent: true, opacity: 0.82 })
  );
  orbitRing.rotation.x = Math.PI * 0.42;
  floatCrystalGrp.add(orbitRing);

  const shardGeo = new THREE.OctahedronGeometry(0.34, 0);
  const orbitShards = [];
  for (let i = 0; i < 3; i++) {
    const sh = new THREE.Mesh(shardGeo, raidCrystalMat);
    sh.scale.set(0.7, 1.5, 0.7);
    floatCrystalGrp.add(sh);
    orbitShards.push(sh);
  }
  pillarGrp.add(floatCrystalGrp);

  // 4 low corner stone braziers tucked tightly on the pedestal corners (keeps arena wide open!)
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x2f3136, roughness: 0.58, metalness: 0.65 });
  const brazierLocalPts = [
    [-2.08, -2.08],
    [2.08, -2.08],
    [-2.08, 2.08],
    [2.08, 2.08],
  ];
  for (const [bx, bz] of brazierLocalPts) {
    const bStand = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.75, 6), plinthMat);
    bStand.position.set(bx, 0.92, bz);
    bStand.castShadow = true;
    pillarGrp.add(bStand);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.34, 0.34, 8), ironMat);
    bowl.position.set(bx, 1.42, bz);
    pillarGrp.add(bowl);
  }

  // Glowing ground sigil disc (`E` starts Raid wave!)
  const sigilMat = new THREE.MeshBasicMaterial({
    map: runeSigilTex,
    color: 0x9ee8ff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sigilDisc = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 10.6), sigilMat);
  sigilDisc.rotation.x = -Math.PI * 0.5;
  sigilDisc.position.y = 0.04;
  pillarGrp.add(sigilDisc);

  layers.exp05_caveAndPillar.add(pillarGrp);

  // --- B) CAVE / MINE ENTRANCE (EXP_CAVE: 200, 34; doorZ: 46) ---
  const caveGrp = new THREE.Group();
  caveGrp.position.set(EXP_CAVE.x, 0, EXP_CAVE.z);

  const caveRockMat = new THREE.MeshStandardMaterial({ color: 0x6c6662, roughness: 0.94, metalness: 0.04 });
  const caveWallMat = new THREE.MeshStandardMaterial({ color: 0x2b2622, roughness: 0.98, metalness: 0.0 });
  const tunnelDarkMat = new THREE.MeshBasicMaterial({ color: 0x0b0b0e });

  // Deep hollow mine tunnel recess (side walls, roof, dark floor, pitch-black back)
  const tWallL = new THREE.Mesh(new THREE.BoxGeometry(1.0, 9.6, 12.0), caveWallMat);
  tWallL.position.set(-5.6, 4.7, 3.8);
  caveGrp.add(tWallL);
  const tWallR = new THREE.Mesh(new THREE.BoxGeometry(1.0, 9.6, 12.0), caveWallMat);
  tWallR.position.set(5.6, 4.7, 3.8);
  caveGrp.add(tWallR);
  const tCeil = new THREE.Mesh(new THREE.BoxGeometry(12.2, 1.0, 12.0), caveWallMat);
  tCeil.position.set(0, 9.4, 3.8);
  caveGrp.add(tCeil);
  const tFloor = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.2, 12.2), caveWallMat);
  tFloor.position.set(0, 0.02, 3.8);
  tFloor.receiveShadow = true;
  caveGrp.add(tFloor);
  const tunnelBack = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 9.4), tunnelDarkMat);
  tunnelBack.position.set(0, 4.6, 0.8);
  caveGrp.add(tunnelBack);

  // Multi-tiered rocky arch massing wrapping left, right, and soaring brow
  const archBlocks = [
    { x: -9.8, y: 4.5, z: 4.8, r: 6.4, sy: 1.15, sx: 1.1, seed: 301 },
    { x: 9.8,  y: 4.5, z: 4.8, r: 6.4, sy: 1.15, sx: 1.1, seed: 302 },
    { x: -12.6, y: 3.0, z: 8.6, r: 4.8, sy: 0.85, sx: 1.1, seed: 303 },
    { x: 12.6,  y: 3.0, z: 8.6, r: 4.8, sy: 0.85, sx: 1.1, seed: 304 },
    { x: -6.8, y: 11.4, z: 3.6, r: 6.2, sy: 0.92, sx: 1.25, seed: 305 },
    { x: 6.8,  y: 11.4, z: 3.6, r: 6.2, sy: 0.92, sx: 1.25, seed: 306 },
    { x: 0.0,  y: 13.8, z: 2.2, r: 7.4, sy: 0.78, sx: 1.48, seed: 307 },
    { x: 0.0,  y: 18.0, z: -2.0, r: 9.2, sy: 0.72, sx: 1.55, seed: 308 },
    { x: -13.0, y: 10.6, z: -1.5, r: 7.8, sy: 1.05, sx: 1.15, seed: 309 },
    { x: 13.0,  y: 10.6, z: -1.5, r: 7.8, sy: 1.05, sx: 1.15, seed: 310 },
  ];
  for (const ab of archBlocks) {
    const m = new THREE.Mesh(createSculptedRockGeo(THREE, ab.r, 2, ab.seed, ab.sy), caveRockMat);
    m.position.set(ab.x, ab.y, ab.z);
    m.scale.set(ab.sx, 1.0, 0.96);
    m.castShadow = true;
    m.receiveShadow = true;
    caveGrp.add(m);
  }

  // Sturdy timber support beams framing the mouth
  const beamSetsZ = [9.2, 6.2, 3.2];
  for (const bz of beamSetsZ) {
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(1.05, 8.8, 1.05), darkWoodMat);
      post.position.set(sx * 4.95, 4.3, bz);
      post.castShadow = true;
      caveGrp.add(post);

      // Angled corner brace
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.9, 0.72), darkWoodMat);
      brace.position.set(sx * 3.85, 7.2, bz);
      brace.rotation.z = sx * 0.78;
      caveGrp.add(brace);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.6, 1.12, 1.15), woodMat);
    lintel.position.set(0, 8.5, bz);
    lintel.castShadow = true;
    caveGrp.add(lintel);
  }

  // Mine cart rail stub emerging out of dark tunnel onto path (z: 2..18 local -> 36..52 world)
  const mineRailMat = new THREE.MeshStandardMaterial({ color: 0x9aa4b0, roughness: 0.36, metalness: 0.8 });
  for (const rx of [-1.45, 1.45]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 16.5), mineRailMat);
    rail.position.set(rx, 0.16, 10.2);
    rail.castShadow = true;
    caveGrp.add(rail);
  }
  const sleeperGeo = new THREE.BoxGeometry(4.1, 0.16, 0.56);
  for (let i = 0; i < 12; i++) {
    const sl = new THREE.Mesh(sleeperGeo, darkWoodMat);
    sl.position.set(0, 0.08, 3.0 + i * 1.38);
    sl.receiveShadow = true;
    caveGrp.add(sl);
  }

  // Wooden plank stack / crate beside right shoulder of entrance (keeps doorway unobstructed)
  const crate = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.7, 2.1), woodMat);
  crate.position.set(10.8, 0.85, 11.4);
  crate.rotation.y = 0.28;
  crate.castShadow = true;
  caveGrp.add(crate);

  // Glowing planet-tinted crystal clusters flanking the cave mouth
  const caveCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x9ee8ff,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.78,
    roughness: 0.22,
    metalness: 0.18,
  });
  const caveCrystalPositions = [
    { x: -7.4, y: 0.8, z: 9.8, sc: 1.15, rz: 0.28, rx: 0.16 },
    { x: -8.6, y: 0.5, z: 10.9, sc: 0.78, rz: 0.55, rx: 0.22 },
    { x: -6.4, y: 0.6, z: 11.1, sc: 0.65, rz: -0.18, rx: 0.30 },
    { x: 7.4,  y: 0.9, z: 9.6, sc: 1.22, rz: -0.32, rx: 0.15 },
    { x: 8.8,  y: 0.6, z: 10.8, sc: 0.82, rz: -0.58, rx: 0.20 },
    { x: 6.4,  y: 0.5, z: 11.2, sc: 0.64, rz: 0.22, rx: 0.28 },
    { x: -2.4, y: 10.2, z: 8.5, sc: 0.72, rz: 0.25, rx: 0.35 },
    { x: 2.8,  y: 10.4, z: 8.3, sc: 0.68, rz: -0.22, rx: 0.38 },
  ];
  const prismGeo = new THREE.CylinderGeometry(0.18, 0.62, 2.9, 6);
  for (const cp of caveCrystalPositions) {
    const cr = new THREE.Mesh(prismGeo, caveCrystalMat);
    cr.position.set(cp.x, cp.y + cp.sc * 0.65, cp.z);
    cr.rotation.set(cp.rx, cp.x * 0.4, cp.rz);
    cr.scale.setScalar(cp.sc);
    caveGrp.add(cr);
  }

  layers.exp05_caveAndPillar.add(caveGrp);

  // =========================================================================
  // 06 · exp06_rocksAndOres — Perimeter boulders + 6 glowing 3D ore veins
  // =========================================================================
  const boulderMat = new THREE.MeshStandardMaterial({ color: 0x86817b, roughness: 0.92, metalness: 0.04 });
  const boulderPositions = [];
  const bRng = mulberry32(601204);
  const boulderCandidates = [
    [60, 56, 3.2], [96, 50, 2.6], [140, 56, 3.0], [162, 48, 2.5],
    [240, 48, 2.8], [268, 56, 3.1], [302, 48, 2.7], [342, 54, 3.3],
    [54, 92, 3.4], [76, 108, 2.4], [146, 86, 2.2], [156, 122, 2.6],
    [248, 84, 2.4], [244, 124, 2.5], [332, 92, 3.2], [352, 106, 2.8],
    [68, 140, 2.5], [134, 138, 2.3], [168, 140, 2.0],
    [232, 138, 2.1], [274, 136, 2.4], [328, 138, 2.6],
  ];
  for (let i = 0; i < boulderCandidates.length; i++) {
    const [bx, bz, br] = boulderCandidates[i];
    const b = new THREE.Mesh(createSculptedRockGeo(THREE, br, 1, 6100 + i * 17, 0.72), boulderMat);
    b.position.set(bx, br * 0.24, bz);
    b.rotation.y = bRng() * Math.PI * 2;
    b.scale.set(1.0 + bRng() * 0.35, 0.8 + bRng() * 0.35, 0.9 + bRng() * 0.32);
    b.castShadow = true;
    b.receiveShadow = true;
    layers.exp06_rocksAndOres.add(b);
    boulderPositions.push({ x: bx, z: bz, r: br * 0.82 });
  }

  // 6 distinct glowing 3D surface ore veins on left & right flanks
  const oreSpecs = [
    { id: 'exp_ore_0', ore: ORES[0], x: 84,  z: 72  }, // Bronze
    { id: 'exp_ore_1', ore: ORES[1], x: 122, z: 102 }, // Iron
    { id: 'exp_ore_2', ore: ORES[2], x: 92,  z: 128 }, // Gold
    { id: 'exp_ore_3', ore: ORES[4], x: 314, z: 74  }, // Emerald
    { id: 'exp_ore_4', ore: ORES[5], x: 278, z: 104 }, // Ruby
    { id: 'exp_ore_5', ore: ORES[6], x: 306, z: 128 }, // Diamond
  ];

  const oreNodes = [];
  const oreVisuals = [];
  const hostMat = new THREE.MeshStandardMaterial({ color: 0x4b4a4e, roughness: 0.90, metalness: 0.12 });
  const veinShardGeo = new THREE.OctahedronGeometry(0.95, 0);

  for (let i = 0; i < oreSpecs.length; i++) {
    const spec = oreSpecs[i];
    const grp = new THREE.Group();
    grp.position.set(spec.x, 0, spec.z);
    grp.userData.oreId = spec.id;
    grp.userData.kind = 'ore';

    // Host dark rock boulder
    const host = new THREE.Mesh(createSculptedRockGeo(THREE, 2.55, 1, 700 + i * 31, 0.72), hostMat);
    host.position.y = 0.82;
    host.castShadow = true;
    host.receiveShadow = true;
    grp.add(host);

    // Subtle ground mineral aura ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(spec.ore.color),
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const auraRing = new THREE.Mesh(new THREE.RingGeometry(2.3, 3.1, 24), ringMat);
    auraRing.rotation.x = -Math.PI * 0.5;
    auraRing.position.y = 0.08;
    grp.add(auraRing);

    // Faceted glowing ore shards erupting outward
    const crystalMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.ore.color),
      emissive: new THREE.Color(spec.ore.color),
      emissiveIntensity: 0.65,
      roughness: 0.22,
      metalness: 0.42,
    });
    const oRng = mulberry32(9900 + i * 53);
    for (let s = 0; s < 7; s++) {
      const a = (s / 7) * Math.PI * 2 + oRng() * 0.4;
      const rad = 0.45 + oRng() * 1.15;
      const sh = new THREE.Mesh(veinShardGeo, crystalMat);
      sh.position.set(Math.cos(a) * rad, 1.3 + oRng() * 0.9, Math.sin(a) * rad);
      sh.rotation.set((oRng() - 0.5) * 0.9, oRng() * Math.PI, (oRng() - 0.5) * 0.9);
      const sx = 0.48 + oRng() * 0.36;
      const sy = 0.85 + oRng() * 0.9;
      sh.scale.set(sx, sy, sx);
      sh.castShadow = true;
      grp.add(sh);
    }

    layers.exp06_rocksAndOres.add(grp);

    const node = {
      id: spec.id,
      ore: spec.ore,
      hp: spec.ore.hp,
      maxHp: spec.ore.hp,
      x: spec.x,
      z: spec.z,
      radius: 3.2,
      mesh: grp,
      alive: true,
      reset() {
        this.alive = true;
        this.hp = this.maxHp;
        this.mesh.visible = true;
        this.mesh.scale.set(1, 1, 1);
      },
    };
    oreNodes.push(node);
    oreVisuals.push({ node, crystalMat, ringMat, baseColor: new THREE.Color(spec.ore.color) });
  }

  // =========================================================================
  // 07 · exp07_lights — Strictly separate glows/sprites & <= 3 PointLights
  // =========================================================================
  // EXACTLY 3 PointLights for smooth WebGL performance across all GPUs
  const pillarPointLight = new THREE.PointLight(0x9ee8ff, 3.2, 62, 1.5);
  pillarPointLight.position.set(EXP_ARENA.x, 7.6, EXP_ARENA.z);
  layers.exp07_lights.add(pillarPointLight);

  const cavePointLight = new THREE.PointLight(0xffb866, 2.8, 52, 1.6);
  cavePointLight.position.set(EXP_CAVE.x, 5.8, EXP_CAVE.doorZ + 0.6);
  layers.exp07_lights.add(cavePointLight);

  const pierPointLight = new THREE.PointLight(0xffcf88, 2.3, 44, 1.7);
  pierPointLight.position.set(EXP_PIER.x, 4.4, EXP_PIER.z + 7.5);
  layers.exp07_lights.add(pierPointLight);

  const makeGlowSprite = (hexColor, scale, opacity = 0.72) => {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(hexColor),
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(scale, scale, 1);
    return sp;
  };

  // Raid Pillar floating crystal halo & glowing vertical rune strips
  const pillarHalo = makeGlowSprite(0x9ee8ff, 12.5, 0.58);
  pillarHalo.position.set(EXP_ARENA.x, 8.8, EXP_ARENA.z);
  layers.exp07_lights.add(pillarHalo);

  const runeStripMat = new THREE.MeshBasicMaterial({
    color: 0x9ee8ff,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.8, 0.12), runeStripMat);
    strip.position.set(
      EXP_ARENA.x + Math.sin(a) * 1.15,
      4.15,
      EXP_ARENA.z + Math.cos(a) * 1.15
    );
    strip.rotation.y = a;
    layers.exp07_lights.add(strip);
  }

  // 4 corner brazier fire cones + warm glow sprites around Raid Pillar pedestal
  const brazierFlames = [];
  const flameGeo = new THREE.ConeGeometry(0.46, 1.25, 7);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xffa63d,
    transparent: true,
    opacity: 0.92,
  });
  for (let i = 0; i < brazierLocalPts.length; i++) {
    const [bx, bz] = brazierLocalPts[i];
    const wx = EXP_ARENA.x + bx;
    const wz = EXP_ARENA.z + bz;
    const fl = new THREE.Mesh(flameGeo, flameMat);
    fl.position.set(wx, 2.25, wz);
    layers.exp07_lights.add(fl);
    const halo = makeGlowSprite(0xff9c38, 4.4, 0.62);
    halo.position.set(wx, 2.35, wz);
    layers.exp07_lights.add(halo);
    brazierFlames.push({ fl, halo, phase: i * 1.7 });
  }

  // Cave mouth lanterns & flanking crystal glow halos
  const caveHalos = [];
  for (const sx of [-1, 1]) {
    const lx = EXP_CAVE.x + sx * 4.95;
    const lz = EXP_CAVE.z + 10.1;
    const lampBulb = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: 0xffe49d })
    );
    lampBulb.position.set(lx, 6.2, lz);
    layers.exp07_lights.add(lampBulb);
    const lampHalo = makeGlowSprite(0xffbd66, 6.8, 0.68);
    lampHalo.position.set(lx, 6.2, lz);
    layers.exp07_lights.add(lampHalo);
    caveHalos.push(lampHalo);
  }
  const caveCrystalHalos = [];
  for (const [cx, cy, cz] of [
    [EXP_CAVE.x - 7.6, 2.4, EXP_CAVE.z + 10.2],
    [EXP_CAVE.x + 7.6, 2.4, EXP_CAVE.z + 10.2],
  ]) {
    const sp = makeGlowSprite(0x9ee8ff, 7.2, 0.44);
    sp.position.set(cx, cy, cz);
    layers.exp07_lights.add(sp);
    caveCrystalHalos.push(sp);
  }

  // Pier corner lanterns + boat bow lantern glow sprite
  const pierLanternHalos = [];
  for (const sx of [-1, 1]) {
    const px = EXP_PIER.x + sx * 5.2;
    const pz = EXP_PIER.z + 7.8;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe39e })
    );
    bulb.position.set(px, PIER_DECK_Y + 2.15, pz);
    layers.exp07_lights.add(bulb);
    const halo = makeGlowSprite(0xffc970, 5.4, 0.62);
    halo.position.set(px, PIER_DECK_Y + 2.15, pz);
    layers.exp07_lights.add(halo);
    pierLanternHalos.push(halo);
  }
  const boatLanternHalo = makeGlowSprite(0xffd27a, 3.6, 0.56);
  boatLanternHalo.position.set(boatMesh.position.x - 3.36 * 1.36, 1.38 * 1.36, boatMesh.position.z);
  layers.exp07_lights.add(boatLanternHalo);

  // Portal beacon halos matching clean floating boat-gate arches
  const portalHomeHalo = makeGlowSprite(0x2dd4bf, 18.0, 0.42);
  portalHomeHalo.position.set(PORTAL_HOME_POS.x, 4.4, PORTAL_HOME_POS.z);
  layers.exp07_lights.add(portalHomeHalo);

  const portalNextHalo = makeGlowSprite(0xa855f7, 18.0, 0.44);
  portalNextHalo.position.set(PORTAL_NEXT_POS.x, 4.4, PORTAL_NEXT_POS.z);
  layers.exp07_lights.add(portalNextHalo);

  // Glowing halo sprite per surface ore vein (toggled cleanly with node.alive!)
  const oreHalos = oreNodes.map((node) => {
    const sp = makeGlowSprite(node.ore.color, 6.2, 0.42);
    sp.position.set(node.x, 1.9, node.z);
    layers.exp07_lights.add(sp);
    return { node, sprite: sp, baseColor: new THREE.Color(node.ore.color) };
  });

  // =========================================================================
  // 08 · exp08_foliage — STRICTLY 4 corner trees + lush grass/bushes/flowers
  // =========================================================================
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6c4c34, roughness: 0.94 });
  const canopyMatA = new THREE.MeshStandardMaterial({ color: 0x4f7f47, roughness: 0.90 });
  const canopyMatB = new THREE.MeshStandardMaterial({ color: 0x6c9d5c, roughness: 0.88 });
  const treeMeshes = [];

  // Strictly 4 far-corner accent trees (ZERO trees in the combat/dodge arena!)
  const treeCorners = [
    { x: 36,  z: 56,  sc: 1.18, seed: 1101 },
    { x: 364, z: 58,  sc: 1.24, seed: 1102 },
    { x: 42,  z: 134, sc: 1.06, seed: 1103 },
    { x: 358, z: 130, sc: 1.10, seed: 1104 },
  ];
  for (const tc of treeCorners) {
    const tRng = mulberry32(tc.seed);
    const tGrp = new THREE.Group();
    tGrp.position.set(tc.x, 0, tc.z);

    // Flared tapered trunk
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 1.25, 7.6, 8), trunkMat);
    trunk.position.y = 3.6;
    trunk.rotation.z = (tRng() - 0.5) * 0.14;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    tGrp.add(trunk);

    // Two subtle branching limbs
    for (let b = 0; b < 2; b++) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 3.6, 6), trunkMat);
      br.position.set((b === 0 ? -1 : 1) * 1.15, 6.2, (tRng() - 0.5) * 0.6);
      br.rotation.z = (b === 0 ? 1 : -1) * 0.68;
      tGrp.add(br);
    }

    // Soft puffy multi-lobe canopy crown
    const crown = new THREE.Group();
    crown.position.y = 8.4;
    const puffs = [
      [0, 1.3, 0, 3.8],
      [-2.6, 0.2, 1.1, 2.9],
      [2.6, 0.4, -0.8, 3.0],
      [-1.0, -0.2, -2.1, 2.6],
      [1.2, 0.0, 2.2, 2.5],
      [0.4, 2.7, 0.5, 2.4],
    ];
    for (let p = 0; p < puffs.length; p++) {
      const [px, py, pz, pr] = puffs[p];
      const puffGeo = createSculptedRockGeo(THREE, pr, 2, tc.seed + p * 19, 0.86);
      const puff = new THREE.Mesh(puffGeo, p % 2 === 0 ? canopyMatA : canopyMatB);
      puff.position.set(px, py, pz);
      puff.castShadow = true;
      puff.receiveShadow = true;
      crown.add(puff);
    }
    tGrp.add(crown);
    tGrp.scale.setScalar(tc.sc);
    layers.exp08_foliage.add(tGrp);
    treeMeshes.push({ crown, phase: tc.seed * 0.3 });
  }

  // Exclusion test for grass/bushes/wildflowers (keeps arena, paths, cave, ores, beach clean!)
  const isClearFoliageSpot = (x, z, extraPad = 0) => {
    if (x < 28 + extraPad || x > EXP_W - 28 - extraPad || z < 36 + extraPad) return false;
    if (z > expCoastZ(x) - 8.5 - extraPad) return false;
    if (Math.hypot(x - EXP_ARENA.x, z - EXP_ARENA.z) < EXP_ARENA.r + 3.4 + extraPad) return false;
    if (distToExpPath(x, z) < 7.2 + extraPad) return false;
    if (Math.abs(x - EXP_CAVE.x) < 15.5 + extraPad && z < EXP_CAVE.doorZ + 9.0 + extraPad) return false;
    for (const o of oreNodes) {
      if (Math.hypot(x - o.x, z - o.z) < 4.8 + extraPad) return false;
    }
    for (const b of boulderPositions) {
      if (Math.hypot(x - b.x, z - b.z) < b.r + 1.5 + extraPad) return false;
    }
    return true;
  };

  // Small round bushes tucked cleanly outside combat space (smooth Tiny Glade puffs)
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x528249, roughness: 0.92 });
  const bushRng = mulberry32(84210);
  const bushGeo = createSculptedRockGeo(THREE, 1.55, 2, 84211, 0.74);
  let placedBushes = 0;
  for (let tries = 0; tries < 400 && placedBushes < 34; tries++) {
    const bx = 30 + bushRng() * (EXP_W - 60);
    const bz = 40 + bushRng() * 112;
    if (!isClearFoliageSpot(bx, bz, 1.2)) continue;
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, 0, bz);
    const main = new THREE.Mesh(bushGeo, bushMat);
    const sc = 0.75 + bushRng() * 0.65;
    main.position.y = sc * 0.55;
    main.scale.setScalar(sc);
    main.castShadow = true;
    main.receiveShadow = true;
    bGrp.add(main);
    const side = new THREE.Mesh(bushGeo, canopyMatB);
    side.position.set((bushRng() - 0.5) * 1.4, sc * 0.36, (bushRng() - 0.5) * 1.4);
    side.scale.setScalar(sc * 0.62);
    bGrp.add(side);
    layers.exp08_foliage.add(bGrp);
    placedBushes++;
  }

  // Wind-swaying & player-bending InstancedMesh grass tufts (custom ShaderMaterial!)
  const makeGrassTuftGeo = () => {
    const positions = [];
    const uvs = [];
    const indices = [];
    const blades = 3;
    let vOff = 0;
    for (let i = 0; i < blades; i++) {
      const ang = (i / blades) * Math.PI;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const hw = 0.52;
      const h = 1.45 + (i % 2) * 0.28;
      positions.push(
        -ca * hw, 0, -sa * hw,
         ca * hw, 0,  sa * hw,
         ca * hw * 0.14, h, sa * hw * 0.14,
        -ca * hw * 0.14, h, -sa * hw * 0.14
      );
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
      indices.push(vOff, vOff + 1, vOff + 2, vOff, vOff + 2, vOff + 3);
      vOff += 4;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  };

  const grassShaderMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0.0 },
      uWind: { value: 1.0 },
      uNight: { value: 0.0 },
      uPlayerPos: { value: new THREE.Vector3(-999, 0, -999) },
      uGrassBase: { value: new THREE.Color('#4f7a4d') },
      uGrassTip: { value: new THREE.Color('#80b36a') },
      uFogColor: { value: new THREE.Color(0xcbe4ee) },
      uFogDensity: { value: 0.0017 },
    },
    vertexShader: `
      uniform float uTime;
      uniform float uWind;
      uniform vec3 uPlayerPos;
      varying float vH;
      varying float vFogDepth;

      void main() {
        vH = uv.y;
        vec4 instWorld = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec3 pos = position;
        float sway = sin(uTime * 2.1 + instWorld.x * 0.18 + instWorld.z * 0.15) * 0.28 * uWind * uv.y * uv.y;
        pos.x += sway;
        pos.z += cos(uTime * 1.6 + instWorld.z * 0.21) * 0.16 * uWind * uv.y * uv.y;

        // Player-bending push-away radius
        vec2 toInst = instWorld.xz - uPlayerPos.xz;
        float d = length(toInst);
        if (d < 4.2 && d > 0.001) {
          float push = (1.0 - d / 4.2) * uv.y * 1.65;
          vec2 dir = toInst / d;
          pos.x += dir.x * push;
          pos.z += dir.y * push;
          pos.y -= push * 0.35;
        }

        vec4 wp = instanceMatrix * vec4(pos, 1.0);
        vec4 mv = viewMatrix * wp;
        vFogDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uGrassBase;
      uniform vec3 uGrassTip;
      uniform float uNight;
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying float vH;
      varying float vFogDepth;

      void main() {
        vec3 col = mix(uGrassBase, uGrassTip, smoothstep(0.0, 1.0, vH));
        col *= mix(1.0, 0.48, uNight);
        float fogF = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        col = mix(col, uFogColor, clamp(fogF, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    side: THREE.DoubleSide,
  });

  const grassRng = mulberry32(88310);
  const grassSpots = [];
  for (let tries = 0; tries < 4200 && grassSpots.length < 950; tries++) {
    const gx = 28 + grassRng() * (EXP_W - 56);
    const gz = 37 + grassRng() * 116;
    if (!isClearFoliageSpot(gx, gz, 0)) continue;
    grassSpots.push({
      x: gx,
      z: gz,
      sc: 0.72 + grassRng() * 0.78,
      ry: grassRng() * Math.PI * 2,
    });
  }
  const grassInst = new THREE.InstancedMesh(makeGrassTuftGeo(), grassShaderMat, grassSpots.length);
  for (let i = 0; i < grassSpots.length; i++) {
    const gs = grassSpots[i];
    dummy.position.set(gs.x, 0.0, gs.z);
    dummy.rotation.set(0, gs.ry, 0);
    dummy.scale.set(gs.sc, gs.sc * (0.8 + grassRng() * 0.45), gs.sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  layers.exp08_foliage.add(grassInst);

  // Soft wildflowers scattered outside arena/paths
  const flRng = mulberry32(93215);
  const flowerGeo = new THREE.DodecahedronGeometry(0.36, 0);
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 });
  const flSpots = [];
  for (let tries = 0; tries < 900 && flSpots.length < 150; tries++) {
    const fx = 30 + flRng() * (EXP_W - 60);
    const fz = 38 + flRng() * 112;
    if (!isClearFoliageSpot(fx, fz, 0.4)) continue;
    flSpots.push({ x: fx, z: fz, sc: 0.7 + flRng() * 0.85, huePick: flRng() });
  }
  const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flSpots.length);
  for (let i = 0; i < flSpots.length; i++) {
    const fs = flSpots[i];
    dummy.position.set(fs.x, 0.42 + fs.sc * 0.18, fs.z);
    dummy.rotation.set(flRng() * 0.4, flRng() * Math.PI * 2, flRng() * 0.4);
    dummy.scale.set(fs.sc, fs.sc * 0.65, fs.sc);
    dummy.updateMatrix();
    flowerInst.setMatrixAt(i, dummy.matrix);
  }
  flowerInst.instanceMatrix.needsUpdate = true;
  layers.exp08_foliage.add(flowerInst);

  // =========================================================================
  // 09 · exp09_borderAtmos — North/West/East cliffs, motes & wind ribbons
  // =========================================================================
  const cliffRockMat = new THREE.MeshStandardMaterial({ color: 0x6f6964, roughness: 0.96, metalness: 0.04 });
  const cliffCapMat = new THREE.MeshStandardMaterial({ color: 0x5d8754, roughness: 0.95, metalness: 0.0 });
  const cliffRng = mulberry32(990012);

  const addCliffStack = (x, z, r, h, seed) => {
    const body = new THREE.Mesh(createSculptedRockGeo(THREE, r, 1, seed, h / r), cliffRockMat);
    body.position.set(x, h * 0.34, z);
    body.castShadow = true;
    body.receiveShadow = true;
    layers.exp09_borderAtmos.add(body);

    const cap = new THREE.Mesh(createSculptedRockGeo(THREE, r * 0.88, 1, seed + 13, 0.24), cliffCapMat);
    cap.position.set(x, h * 0.92, z);
    cap.receiveShadow = true;
    layers.exp09_borderAtmos.add(cap);
  };

  // North ridge (skip cave central mouth opening x: 185..215 where exp05 cave arch anchors)
  for (let x = 0; x <= EXP_W; x += 22) {
    if (Math.abs(x - EXP_CAVE.x) < 21) continue;
    const h = 15 + cliffRng() * 14;
    const r = 13 + cliffRng() * 6;
    addCliffStack(x + (cliffRng() - 0.5) * 6, 19 + (cliffRng() - 0.5) * 5, r, h, 9000 + x);
    // Back taller tier for dramatic silhouette
    addCliffStack(x + (cliffRng() - 0.5) * 8, 2 + (cliffRng() - 0.5) * 4, r * 1.15, h + 11, 9500 + x);
  }

  // West edge rocky cliffs stopping before open sea corridor (~152)
  for (let z = 34; z <= 148; z += 19) {
    const h = z > 130 ? 11 + cliffRng() * 5 : 15 + cliffRng() * 12;
    const r = 11.5 + cliffRng() * 4.5;
    addCliffStack(14 + (cliffRng() - 0.5) * 5, z, r, h, 9700 + z);
  }

  // East edge rocky cliffs stopping before open sea corridor (~146)
  for (let z = 34; z <= 144; z += 19) {
    const h = z > 126 ? 11 + cliffRng() * 5 : 15 + cliffRng() * 12;
    const r = 11.5 + cliffRng() * 4.5;
    addCliffStack(EXP_W - 14 + (cliffRng() - 0.5) * 5, z, r, h, 9900 + z);
  }

  // Drifting planet-colored atmospheric motes
  const MOTE_COUNT = 165;
  const motePos = new Float32Array(MOTE_COUNT * 3);
  const moteSeeds = new Float32Array(MOTE_COUNT * 3);
  const moteRng = mulberry32(44112);
  for (let i = 0; i < MOTE_COUNT; i++) {
    motePos[i * 3] = 18 + moteRng() * (EXP_W - 36);
    motePos[i * 3 + 1] = 2.0 + moteRng() * 24.0;
    motePos[i * 3 + 2] = 36 + moteRng() * (EXP_H - 52);
    moteSeeds[i * 3] = moteRng() * Math.PI * 2;
    moteSeeds[i * 3 + 1] = 0.5 + moteRng() * 1.4;
    moteSeeds[i * 3 + 2] = 1.4 + moteRng() * 2.8;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    map: glowTex,
    color: 0x9ee8ff,
    size: 2.8,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  layers.exp09_borderAtmos.add(motePoints);

  // Gentle translucent wind ribbons drifting lazily over the planet
  const ribbons = [];
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0xeefaff,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ribRng = mulberry32(72019);
  for (let i = 0; i < 6; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-12, 0, 0),
      new THREE.Vector3(-4, 0.9, 2.2),
      new THREE.Vector3(4, -0.6, -2.0),
      new THREE.Vector3(12, 0.4, 0.8),
    ]);
    const rGeo = new THREE.TubeGeometry(curve, 18, 0.24, 4, false);
    const rMesh = new THREE.Mesh(rGeo, ribbonMat);
    const baseZ = 56 + i * 28 + ribRng() * 12;
    const baseY = 12 + ribRng() * 14;
    rMesh.position.set(ribRng() * EXP_W, baseY, baseZ);
    layers.exp09_borderAtmos.add(rMesh);
    ribbons.push({
      mesh: rMesh,
      speed: 7.5 + ribRng() * 6.5,
      baseY,
      phase: ribRng() * Math.PI * 2,
    });
  }

  // =========================================================================
  // Dynamic Planet Theme Switcher — INSTANT (zero rebuild!)
  // =========================================================================
  let currentZone = GALACTIC_ZONES[0];

  function setPlanet(zoneInput) {
    const z = (zoneInput && zoneInput.grassA) ? zoneInput : GALACTIC_ZONES[0];
    currentZone = z;

    const gA = new THREE.Color(z.grassA);
    const gB = new THREE.Color(z.grassB);
    const sandC = new THREE.Color(z.sand);
    const seaTop = new THREE.Color(z.seaTop);
    const seaBot = new THREE.Color(z.seaBot);
    const oreTint = new THREE.Color(z.oreTint);
    const portalA = new THREE.Color(z.portalA);
    const portalB = new THREE.Color(z.portalB);
    const mineWall = new THREE.Color(z.mineWall);
    const mineFloor = new THREE.Color(z.mineFloor);
    const fogCol = new THREE.Color(z.fogHex);

    root.userData.planetId = z.id;
    root.userData.planetSkyHex = z.skyHex;
    root.userData.planetFogHex = z.fogHex;

    // 01: Base terrain vertex colors
    const tcAttr = terrainGeo.attributes.color;
    for (let i = 0; i < tcAttr.count; i++) {
      colTmpA.copy(gA).lerp(gB, tBlend[i]);
      tcAttr.setXYZ(i, colTmpA.r, colTmpA.g, colTmpA.b);
    }
    tcAttr.needsUpdate = true;

    // 02: Beach & sculpted seabed vertex colors + underwater pebbles
    const scAttr = seabedGeo.attributes.color;
    colTmpB.copy(sandC).multiplyScalar(0.72); // wet shoreline sand
    colTmpC.copy(sandC).lerp(seaBot, 0.56);  // deep offshore seabed tint
    for (let i = 0; i < scAttr.count; i++) {
      const d = sShoreAttr[i];
      if (d <= -2.0) {
        colTmpA.copy(sandC);
      } else if (d <= 2.5) {
        colTmpA.copy(sandC).lerp(colTmpB, smoothstep(-2.0, 2.5, d));
      } else {
        colTmpA.copy(colTmpB).lerp(colTmpC, smoothstep(2.5, 72.0, d));
      }
      scAttr.setXYZ(i, colTmpA.r, colTmpA.g, colTmpA.b);
    }
    scAttr.needsUpdate = true;

    for (let i = 0; i < PEB_COUNT; i++) {
      colTmpA.copy(sandC).lerp(mineFloor, 0.35 + pebSeeds[i] * 0.42);
      pebbleInst.setColorAt(i, colTmpA);
    }
    if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;

    // 03: Ocean shader, islet caps & portals
    oceanMat.uniforms.uSeaTop.value.copy(seaTop);
    oceanMat.uniforms.uSeaBot.value.copy(seaBot);
    oceanMat.uniforms.uFogColor.value.copy(fogCol);

    mossCapMat.color.copy(gA).lerp(gB, 0.25);
    darkRockMat.color.copy(mineWall).lerp(new THREE.Color(0x666460), 0.48);
    rockMat.color.copy(mineFloor).lerp(new THREE.Color(0x8a8680), 0.55);

    // Home boat-gate stays an unmistakable inviting translucent turquoise; Next uses full planet portalA/B
    const homeA = new THREE.Color('#2dd4bf');
    const homeB = new THREE.Color('#38bdf8').lerp(portalB, 0.18);
    portalHome.vortexMat.uniforms.uColorA.value.copy(homeA);
    portalHome.vortexMat.uniforms.uColorB.value.copy(homeB);
    portalHome.waterShimmerMat.uniforms.uColorA.value.copy(homeA);
    portalHome.waterShimmerMat.uniforms.uColorB.value.copy(homeB);
    portalHome.ringMatA.color.copy(homeA);
    portalHome.ringMatB.color.copy(homeB);
    portalHomeHalo.material.color.copy(homeA);

    portalNext.vortexMat.uniforms.uColorA.value.copy(portalA);
    portalNext.vortexMat.uniforms.uColorB.value.copy(portalB);
    portalNext.waterShimmerMat.uniforms.uColorA.value.copy(portalA);
    portalNext.waterShimmerMat.uniforms.uColorB.value.copy(portalB);
    portalNext.ringMatA.color.copy(portalA);
    portalNext.ringMatB.color.copy(portalB);
    portalNextHalo.material.color.copy(portalB);

    // 04: Arena inlay accent
    arenaAccentMat.color.copy(oreTint);
    arenaAccentMat.emissive.copy(portalB);

    // 05: Cave rock/tunnel & Raid Pillar crystals
    caveWallMat.color.copy(mineWall);
    caveRockMat.color.copy(mineFloor).lerp(new THREE.Color(0x7c7874), 0.52);
    caveCrystalMat.color.copy(oreTint);
    caveCrystalMat.emissive.copy(oreTint);

    raidCrystalMat.color.copy(oreTint).lerp(portalB, 0.35);
    raidCrystalMat.emissive.copy(portalB);
    orbitRing.material.color.copy(oreTint);
    sigilMat.color.copy(oreTint).lerp(portalB, 0.4);

    // 06: Surface ore veins (blend signature ore hue with zone.oreTint for cohesion + distinction)
    for (const ov of oreVisuals) {
      colTmpA.copy(ov.baseColor).lerp(oreTint, 0.34);
      ov.crystalMat.color.copy(colTmpA);
      ov.crystalMat.emissive.copy(colTmpA);
      ov.ringMat.color.copy(colTmpA);
    }

    // 07: PointLights & glow sprites
    pillarPointLight.color.copy(oreTint).lerp(portalB, 0.45);
    pillarHalo.material.color.copy(oreTint).lerp(portalB, 0.35);
    runeStripMat.color.copy(oreTint).lerp(portalB, 0.30);
    for (const sp of caveCrystalHalos) {
      sp.material.color.copy(oreTint);
    }
    for (const oh of oreHalos) {
      colTmpA.copy(oh.baseColor).lerp(oreTint, 0.35);
      oh.sprite.material.color.copy(colTmpA);
    }

    // 08: Foliage (4 corner trees, bushes, wind grass, wildflowers)
    canopyMatA.color.copy(gB).lerp(new THREE.Color(0x2d4029), 0.14);
    canopyMatB.color.copy(gA).lerp(new THREE.Color(0xffeab8), 0.12);
    bushMat.color.copy(gB).lerp(gA, 0.35);
    grassShaderMat.uniforms.uGrassBase.value.copy(gB);
    grassShaderMat.uniforms.uGrassTip.value.copy(gA).lerp(new THREE.Color(0xfff6cf), 0.22);
    grassShaderMat.uniforms.uFogColor.value.copy(fogCol);

    for (let i = 0; i < flSpots.length; i++) {
      const p = flSpots[i].huePick;
      if (p < 0.36) colTmpA.copy(oreTint).lerp(new THREE.Color(0xffffff), 0.45);
      else if (p < 0.72) colTmpA.set(0xfff4d6).lerp(portalA, 0.25);
      else colTmpA.copy(portalB).lerp(new THREE.Color(0xffffff), 0.38);
      flowerInst.setColorAt(i, colTmpA);
    }
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;

    // 09: Cliffs, atmospheric motes & wind ribbons
    cliffRockMat.color.copy(mineFloor).lerp(new THREE.Color(0x88817b), 0.56);
    cliffCapMat.color.copy(gA).lerp(gB, 0.35);
    moteMat.color.copy(oreTint).lerp(new THREE.Color(0xffffff), 0.3);
    ribbonMat.color.copy(fogCol).lerp(new THREE.Color(0xffffff), 0.55);
  }

  // Apply initial planet colors (Earth)
  setPlanet(GALACTIC_ZONES[0]);

  // =========================================================================
  // Smooth Per-Frame Animation Update
  // =========================================================================
  let nightSmoothed = 0;
  function update(time, dt = 0.016, opts = {}) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
    const targetNight = opts.isNight ? 1.0 : opts.isSunset ? 0.38 : 0.0;
    nightSmoothed += (targetNight - nightSmoothed) * Math.min(1, safeDt * 3.5);
    const wind = opts.windStrength ?? 1.0;

    // Sync optional dynamic fog color/density from caller
    if (opts.fogColor) {
      oceanMat.uniforms.uFogColor.value.set(opts.fogColor);
      grassShaderMat.uniforms.uFogColor.value.set(opts.fogColor);
    }
    if (typeof opts.fogDensity === 'number') {
      oceanMat.uniforms.uFogDensity.value = opts.fogDensity;
      grassShaderMat.uniforms.uFogDensity.value = opts.fogDensity;
    }

    // Ocean & Portals
    oceanMat.uniforms.uTime.value = time;
    oceanMat.uniforms.uNight.value = nightSmoothed;

    portalHome.vortexMat.uniforms.uTime.value = time;
    portalHome.vortexMat.uniforms.uNight.value = nightSmoothed;
    portalHome.waterShimmerMat.uniforms.uTime.value = time;
    portalHome.waterShimmerMat.uniforms.uNight.value = nightSmoothed;
    portalHome.archGrp.position.y = SEA_Y + 0.35 + Math.sin(time * 1.6) * 0.14;
    portalHome.ringA.rotation.z = time * 0.9;
    portalHome.ringB.rotation.z = -time * 0.6;
    portalHome.ringB.rotation.y = time * 0.7;

    portalNext.vortexMat.uniforms.uTime.value = time + 1.4;
    portalNext.vortexMat.uniforms.uNight.value = nightSmoothed;
    portalNext.waterShimmerMat.uniforms.uTime.value = time + 1.4;
    portalNext.waterShimmerMat.uniforms.uNight.value = nightSmoothed;
    portalNext.archGrp.position.y = SEA_Y + 0.35 + Math.cos(time * 1.55) * 0.14;
    portalNext.ringA.rotation.z = -time * 0.95;
    portalNext.ringB.rotation.z = time * 0.65;
    portalNext.ringB.rotation.y = -time * 0.72;

    // Gentle Sandal bob/rocking & animated rowing oars without overwriting horizontal position
    boatMesh.position.y = SEA_Y + 0.16 + Math.sin(time * 2.1) * 0.14;
    boatMesh.rotation.x = Math.sin(time * 1.45 + 0.4) * 0.045;
    boatMesh.rotation.z = Math.cos(time * 1.8) * 0.038;
    if (boatMesh.userData.oarPivots) {
      const rowing = Boolean(opts.inBoat && opts.boatMoving);
      boatMesh.userData.rowBlend = lerp(boatMesh.userData.rowBlend || 0, rowing ? 1.0 : 0.0, Math.min(1, safeDt * 6.0));
      const rb = boatMesh.userData.rowBlend;
      const rowPhase = time * 4.8;
      const activeSweep = Math.cos(rowPhase) * 0.56;
      const activeDip = 0.08 + Math.sin(rowPhase) * 0.24;
      for (const { pivot, side } of boatMesh.userData.oarPivots) {
        pivot.rotation.y = side * lerp(-1.16, activeSweep, rb);
        pivot.rotation.x = side * lerp(-0.14, activeDip, rb);
      }
    }
    if (boatMesh.userData.lanternMat) {
      boatMesh.userData.lanternMat.emissiveIntensity = lerp(0.5, 1.5, nightSmoothed) * (1.0 + Math.sin(time * 5.7) * 0.04);
    }
    boatLanternHalo.position.set(
      boatMesh.position.x - Math.cos(boatMesh.rotation.y) * (3.36 * 1.36),
      boatMesh.position.y + (1.38 * 1.36),
      boatMesh.position.z + Math.sin(boatMesh.rotation.y) * (3.36 * 1.36)
    );

    // Raid Pillar crystal bob/spin & orbiting shards + sigil rotation
    floatCrystalGrp.position.y = 8.85 + Math.sin(time * 2.2) * 0.55;
    mainCrystal.rotation.y = time * 0.95;
    orbitRing.rotation.z = time * 1.35;
    for (let i = 0; i < orbitShards.length; i++) {
      const a = time * 1.6 + (i / orbitShards.length) * Math.PI * 2;
      orbitShards[i].position.set(Math.cos(a) * 2.1, Math.sin(a * 2.0) * 0.35, Math.sin(a) * 2.1);
      orbitShards[i].rotation.y = -a * 1.5;
    }
    sigilDisc.rotation.z = time * 0.18;
    sigilMat.opacity = 0.62 + 0.22 * Math.sin(time * 2.8) + nightSmoothed * 0.18;
    pillarHalo.position.y = floatCrystalGrp.position.y + 0.1;
    const pillarPulse = 11.8 + Math.sin(time * 2.6) * 1.2 + nightSmoothed * 2.4;
    pillarHalo.scale.set(pillarPulse, pillarPulse, 1);

    // PointLight & brazier flame flicker
    const nightBoost = 1.0 + nightSmoothed * 0.85;
    pillarPointLight.intensity = (2.9 + Math.sin(time * 3.1) * 0.35) * nightBoost;
    cavePointLight.intensity = (2.5 + Math.sin(time * 4.7 + 1.0) * 0.32) * nightBoost;
    pierPointLight.intensity = (2.0 + Math.sin(time * 3.9 + 2.0) * 0.24) * nightBoost;

    for (const bf of brazierFlames) {
      const flick = 0.86 + Math.sin(time * 9.5 + bf.phase) * 0.14 + Math.cos(time * 14.3 + bf.phase) * 0.08;
      bf.fl.scale.set(1.0, flick, 1.0);
      bf.fl.rotation.y = time * 2.2 + bf.phase;
      const hs = (3.9 + flick * 1.1) * (1.0 + nightSmoothed * 0.32);
      bf.halo.scale.set(hs, hs, 1);
      bf.halo.material.opacity = 0.50 + nightSmoothed * 0.26;
    }
    for (const sp of caveHalos) sp.material.opacity = 0.54 + nightSmoothed * 0.30;
    for (const sp of pierLanternHalos) sp.material.opacity = 0.48 + nightSmoothed * 0.32;
    portalHomeHalo.material.opacity = (0.38 + 0.12 * Math.sin(time * 2.4)) + nightSmoothed * 0.26;
    portalNextHalo.material.opacity = (0.40 + 0.12 * Math.cos(time * 2.6)) + nightSmoothed * 0.26;

    // Ore vein halo sync & subtle pulse
    for (let i = 0; i < oreHalos.length; i++) {
      const oh = oreHalos[i];
      oh.sprite.visible = Boolean(oh.node.alive && oh.node.mesh.visible);
      if (oh.sprite.visible) {
        const hs = 5.6 + Math.sin(time * 2.3 + i * 1.1) * 0.7;
        oh.sprite.scale.set(hs, hs, 1);
        oh.sprite.material.opacity = (0.32 + nightSmoothed * 0.22);
      }
    }

    // Wind grass tufts & player bending + gentle tree crown sway
    grassShaderMat.uniforms.uTime.value = time;
    grassShaderMat.uniforms.uWind.value = wind;
    grassShaderMat.uniforms.uNight.value = nightSmoothed;
    if (opts.playerPos) {
      grassShaderMat.uniforms.uPlayerPos.value.set(opts.playerPos.x, 0, opts.playerPos.z);
    } else {
      grassShaderMat.uniforms.uPlayerPos.value.set(-999, 0, -999);
    }
    for (const tm of treeMeshes) {
      tm.crown.rotation.z = Math.sin(time * 0.9 + tm.phase) * 0.032 * wind;
      tm.crown.rotation.x = Math.cos(time * 0.75 + tm.phase) * 0.022 * wind;
    }

    // Atmospheric drifting motes
    const mAttr = moteGeo.attributes.position;
    for (let i = 0; i < MOTE_COUNT; i++) {
      const ph = moteSeeds[i * 3];
      const sp = moteSeeds[i * 3 + 1];
      let mx = mAttr.getX(i) + safeDt * sp * 1.15 * wind;
      let my = mAttr.getY(i) + Math.sin(time * 0.8 + ph) * safeDt * 0.55;
      if (mx > EXP_W - 14) mx = 16;
      if (my > 27) my = 2.5;
      if (my < 1.8) my = 25;
      mAttr.setX(i, mx);
      mAttr.setY(i, my);
    }
    mAttr.needsUpdate = true;
    moteMat.opacity = 0.45 + nightSmoothed * 0.32;

    // Gentle wind ribbons wrapping smoothly east-to-west
    for (const rb of ribbons) {
      rb.mesh.position.x += rb.speed * wind * safeDt;
      if (rb.mesh.position.x > EXP_W + 24) rb.mesh.position.x = -24;
      rb.mesh.position.y = rb.baseY + Math.sin(time * 0.7 + rb.phase) * 1.25;
      rb.mesh.rotation.y = Math.sin(time * 0.4 + rb.phase) * 0.14;
    }
  }

  // =========================================================================
  // Collision & Interaction Queries
  // =========================================================================
  function isBlocked(x, z, radius = 1.4) {
    // Allow full movement on wooden landing pier (over sea edge)
    const onPier = isOnExpPier(x, z);

    // Out of world bounds
    if (x < 26 + radius || x > EXP_W - 26 - radius || z > EXP_H - 6) return true;

    // Ocean blocks walking unless safely on the pier
    if (!onPier && isExpSeaWater(x, z)) return true;

    // Cave doorway & back wall check (lets player step right to doorZ = 46)
    const dxCave = Math.abs(x - EXP_CAVE.x);
    if (dxCave < 5.0) {
      if (z < 41.2) return true;
    } else if (dxCave < 15.8 && z < 43.0 + radius * 0.5) {
      return true;
    } else if (z < 35.0 + radius) {
      return true;
    }

    // Raid Pillar tight central core only (keeps the entire r = 20 Raid Arena wide open!)
    if (Math.hypot(x - EXP_ARENA.x, z - EXP_ARENA.z) < 2.95 + radius) return true;

    // Alive surface ore veins & flank boulders (never inside arena!)
    for (const o of oreNodes) {
      if (o.alive && Math.hypot(x - o.x, z - o.z) < 2.2 + radius * 0.65) return true;
    }
    for (const b of boulderPositions) {
      if (Math.hypot(x - b.x, z - b.z) < b.r + radius * 0.55) return true;
    }
    // 4 far-corner tree trunks
    for (const tc of treeCorners) {
      if (Math.hypot(x - tc.x, z - tc.z) < 1.55 + radius * 0.5) return true;
    }

    return false;
  }

  // Free 2D sea navigation collision check for Expedition Sandal boat (pier + ALL islets + shore + bounds!)
  function isBoatBlocked(x, z, radius = 3.2) {
    if (x < 18 || x > EXP_W - 18 || z < 152 || z > EXP_H - 12) return true;
    if (z <= expCoastZ(x) + radius + 1.2) return true;

    // Wooden landing pier rectangular box with padding so boat hugs sides & never passes through
    if (
      Math.abs(x - EXP_PIER.x) <= EXP_PIER.w * 0.5 + radius + 0.5 &&
      z >= EXP_PIER.z - EXP_PIER.d * 0.5 - radius &&
      z <= EXP_PIER.z + EXP_PIER.d * 0.5 + radius + 0.5
    ) {
      return true;
    }

    // Exact shared offshore rocky islets (main elliptical rock + secondary outcrop)
    for (const isl of ISLET_DEFS) {
      const rxPad = isl.baseR * isl.rx + radius + 0.35;
      const rzPad = isl.baseR * isl.rz + radius + 0.35;
      const nx = (x - isl.x) / rxPad;
      const nz = (z - isl.z) / rzPad;
      if (nx * nx + nz * nz <= 1.0) return true;

      if (isl.second) {
        const sx = isl.x + isl.second.dx;
        const sz = isl.z + isl.second.dz;
        const sr = 5.2 * isl.second.s + radius + 0.25;
        if (Math.hypot(x - sx, z - sz) <= sr) return true;
      }
    }

    return false;
  }

  function getInteractable(x, z) {
    const candidates = [];

    const dRaid = Math.hypot(x - EXP_ARENA.x, z - EXP_ARENA.z);
    if (dRaid <= 9.2) {
      candidates.push({ dist: dRaid, type: 'raid', label: 'Raid Sütunu — Dalgayı Başlat (E)' });
    }
    const dCave = Math.hypot(x - EXP_CAVE.doorX, z - EXP_CAVE.doorZ);
    if (dCave <= 10.5) {
      candidates.push({ dist: dCave, type: 'cave', label: 'Maden Mağarası — İçeri Gir (E)' });
    }
    const dBoatDock = Math.min(
      Math.hypot(x - EXP_PIER.x, z - 163.5),
      Math.hypot(x - boatMesh.position.x, z - boatMesh.position.z)
    );
    if (dBoatDock <= 11.5) {
      candidates.push({ dist: dBoatDock, type: 'boat', label: 'Kayığa Bin / İskele (E)' });
    }
    const dHome = Math.hypot(x - PORTAL_HOME_POS.x, z - PORTAL_HOME_POS.z);
    if (dHome <= 16.5) {
      candidates.push({ dist: dHome, type: 'home', label: '🏡 Kasabaya Dönüş Geçidi (E)' });
    }
    const dNext = Math.hypot(x - PORTAL_NEXT_POS.x, z - PORTAL_NEXT_POS.z);
    if (dNext <= 16.5) {
      candidates.push({ dist: dNext, type: 'next', label: '🌀 Sonraki Gezegen Geçidi (E)' });
    }

    if (!candidates.length) return null;
    candidates.sort((a, b) => a.dist - b.dist);
    return { type: candidates[0].type, label: candidates[0].label };
  }

  return {
    root,
    layers,
    boatMesh,
    oreNodes,
    setPlanet,
    update,
    isBlocked,
    isBoatBlocked,
    getInteractable,
  };
}
