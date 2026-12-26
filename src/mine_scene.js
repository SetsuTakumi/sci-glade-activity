// Layered 2.5D Underground Mine Scene for SCI Glade
// Exports buildMineScene(THREE, textures) matching MINE_LAYER_DEFS in planets_combat_config.js
import * as THREE_MOD from '../vendor/three.module.min.js?v=3d10';
import {
  MINE_W,
  MINE_H,
  MINE_EXIT,
  MINE_LADDER,
  MINE_LAYER_DEFS,
  ORES,
} from './planets_combat_config.js?v=3d10';

const DEFAULT_ZONE = {
  id: 'earth',
  tier: 0,
  planet: 'Dünya',
  name: 'Zümrüt Kıyı',
  seaTop: '#4da8b8',
  seaBot: '#1d4d5e',
  oreTint: '#9ee8ff',
  mineWall: '#2b2622',
  mineFloor: '#3d3731',
};

const PLAY_BOUNDS = {
  minX: 15.0,
  maxX: 201.5,
  minZ: 18.2,
  maxZ: 140.2,
};

const CART_WEST = { x: 62.0, z: 86.0, rotY: 0.16, r: 2.95 };
const CART_EAST = { x: 150.0, z: 52.0, rotY: -0.09, r: 2.95 };

// Curated outer-flank ore pocket candidates (strictly outside central dodge lane x:86..134,
// away from MINE_EXIT (110,134), MINE_LADDER (110,22), carts, and eastern stream).
const ORE_CANDIDATES = [
  // West flank & corners
  { x: 26, z: 34 },
  { x: 48, z: 32 },
  { x: 70, z: 30 },
  { x: 24, z: 56 },
  { x: 44, z: 56 },
  { x: 72, z: 54 },
  { x: 26, z: 78 },
  { x: 40, z: 92 },
  { x: 26, z: 104 },
  { x: 52, z: 112 },
  { x: 72, z: 116 },
  { x: 28, z: 126 },
  // East flank (kept cleanly west of streamWestEdge(z) ~ 172..181)
  { x: 144, z: 30 },
  { x: 162, z: 34 },
  { x: 160, z: 68 },
  { x: 145, z: 74 },
  { x: 158, z: 92 },
  { x: 144, z: 106 },
  { x: 160, z: 116 },
  { x: 146, z: 126 },
];

// --- Pure deterministic math helpers ---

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

function hashString(str) {
  let h = 2166136261 >>> 0;
  const s = String(str || 'earth');
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function softNoise2D(x, z) {
  return (
    Math.sin(x * 0.061 + z * 0.043) * 0.44 +
    Math.cos(x * 0.037 - z * 0.071 + 1.4) * 0.34 +
    Math.sin((x - z) * 0.097 + 2.1) * 0.22
  );
}

// Curved western shoreline of the eastern underground crystal stream (x ~ 172..181 -> 208)
function streamWestEdge(z) {
  return 176.5 + Math.sin(z * 0.052 + 0.6) * 3.2 + Math.cos(z * 0.097) * 1.3;
}

function resolveTex(T, textures, factoryName, dictKeys, fallbackHex = '#b8b0a4') {
  if (textures && typeof textures[factoryName] === 'function') {
    return textures[factoryName]();
  }
  if (textures && typeof textures === 'object') {
    for (const k of dictKeys) {
      if (textures[k] && textures[k].isTexture) {
        const cloned = textures[k].clone();
        cloned.needsUpdate = true;
        return cloned;
      }
    }
  }
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (factoryName === 'makeLightGlowTex') {
      const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
      g.addColorStop(0, fallbackHex);
      g.addColorStop(0.5, fallbackHex + '66');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 64);
    } else {
      ctx.fillStyle = fallbackHex;
      ctx.fillRect(0, 0, 64, 64);
    }
    const tex = new T.CanvasTexture(c);
    if ('SRGBColorSpace' in T) tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
    tex.wrapT = T.RepeatWrapping;
    return tex;
  }
  return null;
}

function makeSignTexture(T, label, bgHex = '#4f3723', borderHex = '#2e1e12', textHex = '#fcecc9') {
  if (typeof document === 'undefined' || !document.createElement) return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 72;
  const ctx = c.getContext('2d');
  ctx.fillStyle = borderHex;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = bgHex;
  ctx.fillRect(5, 5, c.width - 10, c.height - 10);

  // Subtle plank grain
  ctx.fillStyle = 'rgba(255,235,205,0.06)';
  ctx.fillRect(5, 16, c.width - 10, 4);
  ctx.fillRect(5, 44, c.width - 10, 3);

  ctx.strokeStyle = 'rgba(252,226,170,0.42)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, c.width - 20, c.height - 20);

  // Corner nail heads
  ctx.fillStyle = '#241b16';
  for (const [nx, ny] of [[18, 18], [238, 18], [18, 54], [238, 54]]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(20,10,4,0.65)';
  ctx.fillText(label, c.width * 0.5 + 1.5, c.height * 0.5 + 2.5);
  ctx.fillStyle = textHex;
  ctx.fillText(label, c.width * 0.5, c.height * 0.5 + 1);

  const tex = new T.CanvasTexture(c);
  if ('SRGBColorSpace' in T) tex.colorSpace = T.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Lift dark planet mine hexes into a readable painterly range while preserving planet hue
function tuneColor(T, hex, minL, maxL, satScale = 0.85, lShift = 0) {
  const col = new T.Color(hex || '#3d3731');
  const hsl = { h: 0, s: 0, l: 0 };
  col.getHSL(hsl);
  const newS = clamp(hsl.s * satScale, 0, 0.88);
  const newL = clamp(lerp(minL, maxL, clamp(hsl.l * 1.45, 0, 1)) + lShift, 0.08, 0.92);
  col.setHSL(hsl.h, newS, newL);
  return col;
}

function disposeGroupContents(group, skipShared = true) {
  for (let i = group.children.length - 1; i >= 0; i--) {
    const child = group.children[i];
    child.traverse((obj) => {
      if (obj.geometry && (!skipShared || !obj.geometry.userData?.shared)) {
        obj.geometry.dispose();
      }
      if (obj.material) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of mats) {
          if (m && (!skipShared || !m.userData?.shared)) {
            m.dispose();
          }
        }
      }
    });
    group.remove(child);
  }
}

function jitterGeometryVertices(geo, amp, rng, flattenBottomY = null) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n = 1 + (Math.sin(vx * 3.1 + vy * 2.3 + vz * 1.9) * 0.5 + (rng() - 0.5)) * amp;
    let nx = vx * n;
    let ny = vy * (0.92 + (rng() - 0.5) * amp * 0.7);
    let nz = vz * n;
    if (flattenBottomY !== null && ny < flattenBottomY) {
      ny = flattenBottomY;
    }
    pos.setXYZ(i, nx, ny, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildMineScene(THREE = THREE_MOD, textures = {}) {
  const T = THREE || THREE_MOD;
  const root = new T.Group();
  root.name = 'mine_scene_root';

  // Ensure ALL 7 exact layer keys from MINE_LAYER_DEFS exist as THREE.Group objects
  const layers = {};
  for (const def of MINE_LAYER_DEFS) {
    const grp = new T.Group();
    grp.name = def.key;
    layers[def.key] = grp;
    root.add(grp);
  }

  // Mutable array reference returned to callers (updated in-place on configureMineFloor)
  const oreNodes = [];
  const oreVisuals = []; // parallel runtime animation refs linked to oreNodes
  const colliders = [];  // static circle colliders { x, z, r }
  const torchEntries = [];
  const dustData = [];

  let activeZone = { ...DEFAULT_ZONE };
  let activeFloorDepth = 1;
  let lastTime = 0;

  // Shared procedural textures
  const stoneTex = resolveTex(T, textures, 'makeStoneWallTex', ['stoneWall'], '#a9a299');
  if (stoneTex) stoneTex.repeat.set(14, 10);

  const floorAccentStoneTex = resolveTex(T, textures, 'makeCobbleTex', ['cobble'], '#b4aa9c');
  if (floorAccentStoneTex) floorAccentStoneTex.repeat.set(2.5, 2.5);

  const dirtTex = resolveTex(T, textures, 'makeDirtPathTex', ['dirt'], '#8f785c');
  if (dirtTex) dirtTex.repeat.set(4, 16);

  const woodTex = resolveTex(T, textures, 'makeWoodPlankTex', ['wood'], '#8a6443');
  if (woodTex) woodTex.repeat.set(1.5, 1.5);

  const darkWoodTex = resolveTex(T, textures, 'makeWoodPlankTex', ['wood'], '#5e432b');
  if (darkWoodTex) darkWoodTex.repeat.set(2, 1);

  const wallRockTex = resolveTex(T, textures, 'makeStoneWallTex', ['stoneWall'], '#807a72');
  if (wallRockTex) wallRockTex.repeat.set(16, 4);

  const glowWarmTex = resolveTex(T, textures, 'makeLightGlowTex', ['lightGlow'], '#ffb85c');
  const glowHotTex = resolveTex(T, textures, 'makeLightGlowTex', ['lightGlow'], '#fff0c2');
  const glowWhiteTex = resolveTex(T, textures, 'makeLightGlowTex', ['lightGlow'], '#e8f4ff');

  // Shared reusable materials (updated dynamically on configureMineFloor)
  const matFloor = new T.MeshStandardMaterial({
    map: stoneTex,
    color: tuneColor(T, DEFAULT_ZONE.mineFloor, 0.36, 0.48, 0.80),
    roughness: 0.94,
    metalness: 0.04,
  });
  matFloor.userData.shared = true;

  const matFloorSkirt = new T.MeshStandardMaterial({
    color: tuneColor(T, DEFAULT_ZONE.mineWall, 0.14, 0.22, 0.72),
    roughness: 0.98,
    metalness: 0.0,
  });
  matFloorSkirt.userData.shared = true;

  const matFloorPatch = new T.MeshStandardMaterial({
    map: floorAccentStoneTex,
    color: tuneColor(T, DEFAULT_ZONE.mineFloor, 0.28, 0.40, 0.82),
    roughness: 0.95,
    metalness: 0.03,
  });
  matFloorPatch.userData.shared = true;

  const matCobbleApron = new T.MeshStandardMaterial({
    map: floorAccentStoneTex,
    color: tuneColor(T, DEFAULT_ZONE.mineFloor, 0.44, 0.56, 0.68),
    roughness: 0.9,
    metalness: 0.04,
  });
  matCobbleApron.userData.shared = true;

  const matDirtPath = new T.MeshStandardMaterial({
    map: dirtTex,
    color: new T.Color('#8e7b63'),
    roughness: 0.97,
    metalness: 0.0,
  });
  matDirtPath.userData.shared = true;

  const matCaveWall = new T.MeshStandardMaterial({
    map: wallRockTex,
    color: tuneColor(T, DEFAULT_ZONE.mineWall, 0.28, 0.38, 0.88),
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.06,
    flatShading: true,
  });
  matCaveWall.userData.shared = true;

  const matWallBoulder = new T.MeshStandardMaterial({
    color: tuneColor(T, DEFAULT_ZONE.mineWall, 0.26, 0.36, 0.9),
    roughness: 0.93,
    metalness: 0.06,
    flatShading: true,
  });
  matWallBoulder.userData.shared = true;

  const matHostRock = new T.MeshStandardMaterial({
    color: tuneColor(T, DEFAULT_ZONE.mineWall, 0.28, 0.39, 0.78),
    roughness: 0.94,
    metalness: 0.06,
    flatShading: true,
  });
  matHostRock.userData.shared = true;

  const matTimber = new T.MeshStandardMaterial({
    map: woodTex,
    color: new T.Color('#9c7450'),
    roughness: 0.88,
    metalness: 0.04,
  });
  matTimber.userData.shared = true;

  const matDarkTimber = new T.MeshStandardMaterial({
    map: darkWoodTex,
    color: new T.Color('#6b4d34'),
    roughness: 0.9,
    metalness: 0.05,
  });
  matDarkTimber.userData.shared = true;

  const matIron = new T.MeshStandardMaterial({
    color: new T.Color('#5a626e'),
    roughness: 0.42,
    metalness: 0.78,
  });
  matIron.userData.shared = true;

  const matRailSteel = new T.MeshStandardMaterial({
    color: new T.Color('#a8b4c4'),
    roughness: 0.3,
    metalness: 0.86,
  });
  matRailSteel.userData.shared = true;

  const matStreamBed = new T.MeshStandardMaterial({
    color: tuneColor(T, DEFAULT_ZONE.seaBot, 0.14, 0.26, 0.9),
    roughness: 0.86,
    metalness: 0.08,
  });
  matStreamBed.userData.shared = true;

  const matShoreWetStone = new T.MeshStandardMaterial({
    color: tuneColor(T, DEFAULT_ZONE.mineWall, 0.22, 0.32, 0.88),
    roughness: 0.46,
    metalness: 0.16,
    flatShading: true,
  });
  matShoreWetStone.userData.shared = true;

  const matSubCrystal = new T.MeshStandardMaterial({
    color: new T.Color(DEFAULT_ZONE.oreTint),
    emissive: new T.Color(DEFAULT_ZONE.oreTint),
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.25,
    flatShading: true,
  });
  matSubCrystal.userData.shared = true;

  const matCartOre = new T.MeshStandardMaterial({
    color: new T.Color(DEFAULT_ZONE.oreTint),
    emissive: new T.Color(DEFAULT_ZONE.oreTint),
    emissiveIntensity: 0.35,
    roughness: 0.26,
    metalness: 0.48,
    flatShading: true,
  });
  matCartOre.userData.shared = true;

  const matRope = new T.MeshStandardMaterial({
    color: new T.Color('#b6976a'),
    roughness: 0.95,
    metalness: 0.0,
  });
  matRope.userData.shared = true;

  const matGoldTrim = new T.MeshStandardMaterial({
    color: new T.Color('#cfa355'),
    roughness: 0.38,
    metalness: 0.72,
  });
  matGoldTrim.userData.shared = true;

  // Helper to register static collider
  function addCollider(x, z, r) {
    colliders.push({ x, z, r });
  }

  // =========================================================================
  // LAYER 01: mine01_cavernFloor — Flat textured floor + recessed rock patches + LoL arena sightline
  // =========================================================================
  const floorGroup = layers.mine01_cavernFloor;
  {
    const baseSkirtGeo = new T.PlaneGeometry(MINE_W + 100, MINE_H + 100);
    const baseSkirt = new T.Mesh(baseSkirtGeo, matFloorSkirt);
    baseSkirt.rotation.x = -Math.PI / 2;
    baseSkirt.position.set(MINE_W * 0.5, -0.36, MINE_H * 0.5);
    baseSkirt.receiveShadow = true;
    floorGroup.add(baseSkirt);

    // Main playable cavern stone floor (MINE_W x MINE_H)
    const floorGeo = new T.PlaneGeometry(MINE_W, MINE_H, 1, 1);
    const floorMesh = new T.Mesh(floorGeo, matFloor);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(MINE_W * 0.5, 0, MINE_H * 0.5);
    floorMesh.receiveShadow = true;
    floorGroup.add(floorMesh);

    // Subtle recessed flat stone slabs & mineral floor patches (keeps central lane ultra readable)
    const rng = mulberry32(101337);
    const slabGeo = new T.CylinderGeometry(1, 1.06, 0.05, 8);
    const slabCount = 26;
    const slabInst = new T.InstancedMesh(slabGeo, matFloorPatch, slabCount);
    slabInst.receiveShadow = true;
    const dummy = new T.Object3D();
    for (let i = 0; i < slabCount; i++) {
      let sx;
      let sz;
      if (i < 16) {
        sx = 20 + rng() * 64;
        sz = 24 + rng() * 110;
      } else {
        sx = 136 + rng() * 34;
        sz = 26 + rng() * 106;
      }
      const rx = 3.2 + rng() * 5.2;
      const rz = 2.6 + rng() * 4.4;
      dummy.position.set(sx, 0.005, sz);
      dummy.rotation.set(0, rng() * Math.PI, 0);
      dummy.scale.set(rx, 1, rz);
      dummy.updateMatrix();
      slabInst.setMatrixAt(i, dummy.matrix);
    }
    slabInst.instanceMatrix.needsUpdate = true;
    floorGroup.add(slabInst);

    // Subtle central circular dodge-sightline stone medallion (purely flat visual guide, zero collision)
    const arenaOuter = new T.Mesh(new T.RingGeometry(16.6, 18.2, 48), matCobbleApron);
    arenaOuter.rotation.x = -Math.PI / 2;
    arenaOuter.position.set(110, 0.018, 78);
    arenaOuter.receiveShadow = true;
    floorGroup.add(arenaOuter);

    const arenaInnerDisc = new T.Mesh(new T.CircleGeometry(16.5, 48), matFloorPatch);
    arenaInnerDisc.rotation.x = -Math.PI / 2;
    arenaInnerDisc.position.set(110, 0.01, 78);
    arenaInnerDisc.receiveShadow = true;
    floorGroup.add(arenaInnerDisc);

    // Crisp faint cardinal sightline stone inlays inside central ring
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2;
      const bar = new T.Mesh(new T.PlaneGeometry(1.1, 7.2), matCobbleApron);
      bar.rotation.x = -Math.PI / 2;
      bar.rotation.z = ang;
      bar.position.set(110 + Math.sin(ang) * 12.6, 0.022, 78 + Math.cos(ang) * 12.6);
      bar.receiveShadow = true;
      floorGroup.add(bar);
    }

    // Subtle dark edge shadow skirt around inner cavern perimeter for grounded figure-ground depth
    const edgeShade = new T.MeshStandardMaterial({
      color: 0x0b0a09,
      transparent: true,
      opacity: 0.34,
      roughness: 1,
      depthWrite: false,
    });
    const westEdge = new T.Mesh(new T.PlaneGeometry(10, MINE_H), edgeShade);
    westEdge.rotation.x = -Math.PI / 2;
    westEdge.position.set(17.5, 0.016, MINE_H * 0.5);
    floorGroup.add(westEdge);

    const northEdge = new T.Mesh(new T.PlaneGeometry(MINE_W, 12), edgeShade);
    northEdge.rotation.x = -Math.PI / 2;
    northEdge.position.set(MINE_W * 0.5, 0.016, 17);
    floorGroup.add(northEdge);
  }

  // =========================================================================
  // LAYER 02: mine02_subStream — Shimmering underground crystal stream along eastern edge
  // =========================================================================
  const streamGroup = layers.mine02_subStream;
  const streamUniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new T.Color(DEFAULT_ZONE.seaBot) },
    uShallowColor: { value: new T.Color(DEFAULT_ZONE.seaTop) },
    uCrystalColor: { value: new T.Color(DEFAULT_ZONE.oreTint) },
  };
  {
    const zMin = 6;
    const zMax = 146;
    const segZ = 56;
    const segX = 16;
    const eastX = 208;

    // Build curved stream surface & bed matching streamWestEdge(z)
    const surfPositions = [];
    const surfUVs = [];
    const surfShore = [];
    const surfIndices = [];

    const bedPositions = [];
    const bedIndices = [];

    for (let iz = 0; iz <= segZ; iz++) {
      const v = iz / segZ;
      const z = lerp(zMin, zMax, v);
      const xW = streamWestEdge(z);
      for (let ix = 0; ix <= segX; ix++) {
        const u = ix / segX;
        const x = lerp(xW, eastX, u);
        surfPositions.push(x, 0.08, z);
        surfUVs.push(u, v);
        surfShore.push(u); // 0 right at curved western shoreline, 1 under eastern cliff

        const depth = -0.05 - Math.sin(clamp(u * 1.45, 0, 1) * Math.PI * 0.5) * 0.55;
        bedPositions.push(x, depth, z);
      }
    }
    const stride = segX + 1;
    for (let iz = 0; iz < segZ; iz++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iz * stride + ix;
        const b = a + 1;
        const c = a + stride;
        const d = c + 1;
        surfIndices.push(a, c, b, b, c, d);
        bedIndices.push(a, c, b, b, c, d);
      }
    }

    const bedGeo = new T.BufferGeometry();
    bedGeo.setAttribute('position', new T.Float32BufferAttribute(bedPositions, 3));
    bedGeo.setIndex(bedIndices);
    bedGeo.computeVertexNormals();
    const bedMesh = new T.Mesh(bedGeo, matStreamBed);
    bedMesh.receiveShadow = true;
    streamGroup.add(bedMesh);

    // Subtle dark recessed rim under water surface along shoreline
    const streamGeo = new T.BufferGeometry();
    streamGeo.setAttribute('position', new T.Float32BufferAttribute(surfPositions, 3));
    streamGeo.setAttribute('uv', new T.Float32BufferAttribute(surfUVs, 2));
    streamGeo.setAttribute('aShore', new T.Float32BufferAttribute(surfShore, 1));
    streamGeo.setIndex(surfIndices);
    streamGeo.computeVertexNormals();

    const streamMat = new T.ShaderMaterial({
      uniforms: streamUniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        attribute float aShore;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vShore;
        uniform float uTime;
        void main() {
          vUv = uv;
          vShore = aShore;
          vec3 p = position;
          float wave = sin(p.z * 0.34 - uTime * 1.8 + p.x * 0.22) * 0.035;
          wave += cos(p.x * 0.45 + p.z * 0.19 - uTime * 1.1) * 0.02;
          p.y += wave * smoothstep(0.0, 0.22, aShore);
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uCrystalColor;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        varying float vShore;

        float caustic(vec2 p, float t) {
          vec2 i = p;
          float c = 0.0;
          c += sin(i.x * 1.7 + sin(i.y * 1.3 + t * 0.9)) * 0.5 + 0.5;
          c *= sin(i.y * 1.9 - cos(i.x * 1.4 - t * 0.75)) * 0.5 + 0.5;
          float ripple = sin(length(fract(p * 0.38) - 0.5) * 20.0 - t * 2.2) * 0.5 + 0.5;
          return clamp(c * 0.75 + ripple * 0.35, 0.0, 1.0);
        }

        void main() {
          vec2 p = vWorldPos.xz * 0.26;
          float c1 = caustic(p + vec2(0.0, -uTime * 0.22), uTime * 0.9);
          float c2 = caustic(p * 1.55 + vec2(1.7, -uTime * 0.34), uTime * 1.15);
          float shimmer = smoothstep(0.45, 0.96, c1 * 0.62 + c2 * 0.48);

          // Depth gradient from luminous shallow bank into deep crystal pool
          float depthT = smoothstep(0.03, 0.68, vShore);
          vec3 col = mix(uShallowColor, uDeepColor, depthT);

          // Caustic glowing veins & subtle bright mineral highlights
          col = mix(col, uCrystalColor * 1.15, shimmer * (0.48 - 0.14 * depthT));

          // Soft shimmering shoreline ribbon right at western edge
          float foamWave = sin(vWorldPos.z * 0.42 - uTime * 2.1) * 0.018 + 0.045;
          float edgeFoam = 1.0 - smoothstep(0.0, foamWave, vShore);
          col = mix(col, mix(uCrystalColor, vec3(0.95, 0.98, 1.0), 0.55), edgeFoam * 0.72);

          // Subtle glistening micro-sparkles
          float spark = pow(max(0.0, sin(vWorldPos.x * 2.7 + uTime * 1.6) * sin(vWorldPos.z * 2.3 - uTime * 1.9)), 12.0);
          col += uCrystalColor * spark * 0.65;

          float alphaBank = smoothstep(0.0, 0.045, vShore);
          float alphaEnds = smoothstep(0.0, 0.06, vUv.y) * smoothstep(1.0, 0.94, vUv.y);
          float alpha = mix(0.68, 0.88, depthT) * alphaBank * alphaEnds;
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const streamMesh = new T.Mesh(streamGeo, streamMat);
    streamMesh.renderOrder = 2;
    streamGroup.add(streamMesh);

    // Sculpted wet stone shoreline lip & submerged crystal pebbles along western bank
    const rng = mulberry32(202409);
    const bankRockGeo = jitterGeometryVertices(new T.DodecahedronGeometry(1, 0), 0.25, rng, -0.4);
    const bankRockCount = 34;
    const bankInst = new T.InstancedMesh(bankRockGeo, matShoreWetStone, bankRockCount);
    bankInst.castShadow = false;
    bankInst.receiveShadow = true;
    const dummy = new T.Object3D();
    for (let i = 0; i < bankRockCount; i++) {
      const z = lerp(16, 138, i / (bankRockCount - 1)) + (rng() - 0.5) * 1.6;
      const x = streamWestEdge(z) - 0.55 + (rng() - 0.5) * 1.1;
      const sx = 1.45 + rng() * 1.85;
      const sy = 0.26 + rng() * 0.38;
      const sz = 1.7 + rng() * 2.1;
      dummy.position.set(x, sy * 0.18, z);
      dummy.rotation.set((rng() - 0.5) * 0.2, rng() * Math.PI * 2, (rng() - 0.5) * 0.2);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      bankInst.setMatrixAt(i, dummy.matrix);
    }
    bankInst.instanceMatrix.needsUpdate = true;
    streamGroup.add(bankInst);

    // Submerged glowing crystal outcrops peeking gently along the crystal stream
    const subCrysGeo = new T.OctahedronGeometry(0.95, 0);
    const subCrysCount = 14;
    const subCrysInst = new T.InstancedMesh(subCrysGeo, matSubCrystal, subCrysCount);
    for (let i = 0; i < subCrysCount; i++) {
      const z = lerp(22, 132, i / (subCrysCount - 1)) + (rng() - 0.5) * 3.0;
      const x = streamWestEdge(z) + 4.0 + rng() * 14.5;
      dummy.position.set(x, -0.02 + rng() * 0.32, z);
      dummy.rotation.set((rng() - 0.5) * 0.5, rng() * Math.PI * 2, (rng() - 0.5) * 0.5);
      dummy.scale.set(0.55 + rng() * 0.7, 0.9 + rng() * 1.3, 0.55 + rng() * 0.7);
      dummy.updateMatrix();
      subCrysInst.setMatrixAt(i, dummy.matrix);
    }
    subCrysInst.instanceMatrix.needsUpdate = true;
    streamGroup.add(subCrysInst);
  }

  // =========================================================================
  // LAYER 03: mine03_railsPaths — Wooden ties, twin steel rails, curved spurs & stepping-stone paths
  // =========================================================================
  const railsGroup = layers.mine03_railsPaths;
  {
    const rng = mulberry32(303505);

    // Packed dirt bed under central rail line (south exit -> north ladder)
    const centralDirt = new T.Mesh(new T.PlaneGeometry(8.4, 108), matDirtPath);
    centralDirt.rotation.x = -Math.PI / 2;
    centralDirt.position.set(110, 0.015, 78);
    centralDirt.receiveShadow = true;
    railsGroup.add(centralDirt);

    // Cobble aprons at MINE_EXIT (110,134) and MINE_LADDER (110,22)
    const exitApron = new T.Mesh(new T.CircleGeometry(10.5, 32), matCobbleApron);
    exitApron.rotation.x = -Math.PI / 2;
    exitApron.position.set(MINE_EXIT.x, 0.02, MINE_EXIT.z - 0.5);
    exitApron.receiveShadow = true;
    railsGroup.add(exitApron);

    const ladderApron = new T.Mesh(new T.CircleGeometry(9.2, 32), matCobbleApron);
    ladderApron.rotation.x = -Math.PI / 2;
    ladderApron.position.set(MINE_LADDER.x, 0.02, MINE_LADDER.z + 2.5);
    ladderApron.receiveShadow = true;
    railsGroup.add(ladderApron);

    // Helper: build curved railway ties + twin metallic steel rails
    const tieMatrices = [];
    const upVec = new T.Vector3(0, 1, 0);
    const tangent = new T.Vector3();
    const rightVec = new T.Vector3();
    const pt = new T.Vector3();

    function buildRailLine(points, gauge = 2.8, tieSpacing = 1.95) {
      const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(p[0], 0.09, p[1])));
      const len = curve.getLength();
      const numTies = Math.max(2, Math.floor(len / tieSpacing));
      const dummy = new T.Object3D();

      for (let i = 0; i <= numTies; i++) {
        const u = i / numTies;
        curve.getPointAt(u, pt);
        curve.getTangentAt(u, tangent);
        const yaw = Math.atan2(tangent.x, tangent.z);
        dummy.position.set(pt.x, 0.045, pt.z);
        dummy.rotation.set(0, yaw + (rng() - 0.5) * 0.03, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        tieMatrices.push(dummy.matrix.clone());
      }

      // Twin metallic rails offset laterally from centerline
      const railSamples = Math.max(12, Math.ceil(len / 2.2));
      for (const side of [-1, 1]) {
        const offsetPts = [];
        for (let i = 0; i <= railSamples; i++) {
          const u = i / railSamples;
          curve.getPointAt(u, pt);
          curve.getTangentAt(u, tangent);
          rightVec.crossVectors(tangent, upVec).normalize();
          offsetPts.push(
            new T.Vector3(
              pt.x + rightVec.x * side * (gauge * 0.5),
              0.125,
              pt.z + rightVec.z * side * (gauge * 0.5)
            )
          );
        }
        const railCurve = new T.CatmullRomCurve3(offsetPts);
        const railGeo = new T.TubeGeometry(railCurve, railSamples * 2, 0.115, 6, false);
        railGeo.scale(1, 0.72, 1); // slightly flat-topped mine rail profile
        const railMesh = new T.Mesh(railGeo, matRailSteel);
        railMesh.castShadow = true;
        railMesh.receiveShadow = true;
        railsGroup.add(railMesh);
      }
    }

    // Main north-south railway (Exit -> Ladder)
    buildRailLine([
      [110, 126],
      [110, 96],
      [110, 62],
      [110, 29],
    ]);

    // Gentle west branch spur to parked Cart 1
    buildRailLine([
      [110, 98],
      [100, 92],
      [82, 88],
      [60, 85.5],
    ]);

    // Gentle east-north branch spur to parked Cart 2
    buildRailLine([
      [110, 58],
      [122, 54],
      [138, 52.5],
      [152, 51.8],
    ]);

    // Single InstancedMesh for all wooden railway ties
    const tieGeo = new T.BoxGeometry(3.9, 0.09, 0.42);
    const tieInst = new T.InstancedMesh(tieGeo, matDarkTimber, tieMatrices.length);
    tieInst.receiveShadow = true;
    for (let i = 0; i < tieMatrices.length; i++) {
      tieInst.setMatrixAt(i, tieMatrices[i]);
    }
    tieInst.instanceMatrix.needsUpdate = true;
    railsGroup.add(tieInst);

    // Stepping-stone side paths leading gracefully toward outer ore alcoves & eastern crystal stream
    const steppingCurves = [
      // West alcove loop
      [[94, 78], [76, 76], [54, 62], [32, 48]],
      // Southwest alcove
      [[96, 86], [76, 102], [48, 114], [30, 120]],
      // East stream overlook
      [[126, 78], [145, 82], [160, 86], [167, 88]],
      // Southeast mineral bank
      [[124, 92], [142, 108], [158, 116]],
    ];

    const stepGeo = new T.CylinderGeometry(1, 1.08, 0.06, 7);
    const stepMats = [];
    const stepDummy = new T.Object3D();
    for (const pts of steppingCurves) {
      const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], 0.015, p[1])));
      const count = Math.floor(curve.getLength() / 3.9);
      for (let i = 0; i <= count; i++) {
        const u = i / Math.max(1, count);
        curve.getPointAt(u, pt);
        stepDummy.position.set(
          pt.x + (rng() - 0.5) * 0.9,
          0.02,
          pt.z + (rng() - 0.5) * 0.9
        );
        stepDummy.rotation.set(0, rng() * Math.PI * 2, 0);
        const rx = 1.05 + rng() * 0.65;
        const rz = 0.8 + rng() * 0.55;
        stepDummy.scale.set(rx, 1, rz);
        stepDummy.updateMatrix();
        stepMats.push(stepDummy.matrix.clone());
      }
    }
    const stepInst = new T.InstancedMesh(stepGeo, matCobbleApron, stepMats.length);
    stepInst.receiveShadow = true;
    for (let i = 0; i < stepMats.length; i++) {
      stepInst.setMatrixAt(i, stepMats[i]);
    }
    stepInst.instanceMatrix.needsUpdate = true;
    railsGroup.add(stepInst);
  }

  // =========================================================================
  // LAYER 04: mine04_oreVeins — Dynamic container regenerated in configureMineFloor
  // =========================================================================
  const oreVeinsGroup = layers.mine04_oreVeins;

  // =========================================================================
  // LAYER 05: mine05_propsPillars — Timber arches, 2 mine carts, barrels, exit doorway & ladder hoist
  // =========================================================================
  const propsGroup = layers.mine05_propsPillars;
  const ladderChainGroup = new T.Group();
  ladderChainGroup.name = 'ladder_hanging_chains';
  let pulleyWheelMesh = null;
  const torchMounts = []; // world coords for mine06_lights flame sprites & ground glow pools

  {
    const rng = mulberry32(505707);

    // Helper: heavy wooden mine support arch/post buttress along outer walls
    function addSupportPost(x, z, rotY = 0, addArchBeamLen = 0, withTorch = false) {
      const g = new T.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rotY;

      // Stone plinth base
      const plinth = new T.Mesh(new T.BoxGeometry(1.75, 0.72, 1.75), matHostRock);
      plinth.position.y = 0.36;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      g.add(plinth);

      // Vertical timber beam
      const postH = 10.6;
      const post = new T.Mesh(new T.BoxGeometry(1.05, postH, 1.05), matTimber);
      post.position.y = postH * 0.5 + 0.5;
      post.castShadow = true;
      post.receiveShadow = true;
      g.add(post);

      // Iron reinforcing bands
      for (const by of [2.1, 6.2, 9.6]) {
        const band = new T.Mesh(new T.BoxGeometry(1.18, 0.24, 1.18), matIron);
        band.position.y = by;
        g.add(band);
      }

      // Optional overhead beam + diagonal knee brace into wall
      if (addArchBeamLen > 0) {
        const beam = new T.Mesh(new T.BoxGeometry(1.12, 1.0, addArchBeamLen), matDarkTimber);
        beam.position.set(0, postH - 0.1, -addArchBeamLen * 0.5 + 0.5);
        beam.castShadow = true;
        g.add(beam);

        const brace = new T.Mesh(new T.BoxGeometry(0.68, 3.6, 0.68), matTimber);
        brace.position.set(0, postH - 1.9, -1.45);
        brace.rotation.x = Math.PI * 0.24;
        g.add(brace);
      }

      if (withTorch) {
        // Iron sconce bracket + wooden torch stick (flame sprite strictly in mine06_lights)
        const sconce = new T.Mesh(new T.BoxGeometry(0.28, 0.28, 0.78), matIron);
        sconce.position.set(0, 5.2, 0.85);
        g.add(sconce);

        const stick = new T.Mesh(new T.CylinderGeometry(0.11, 0.08, 1.15, 6), matDarkTimber);
        stick.position.set(0, 5.72, 1.18);
        stick.rotation.x = 0.18;
        g.add(stick);

        const tip = new T.Vector3(0, 6.38, 1.28);
        tip.applyAxisAngle(new T.Vector3(0, 1, 0), rotY);
        torchMounts.push({
          x: x + tip.x,
          y: tip.y,
          z: z + tip.z,
          groundX: x + Math.sin(rotY) * 2.1,
          groundZ: z + Math.cos(rotY) * 2.1,
          kind: 'torch',
        });
      }

      propsGroup.add(g);
      addCollider(x, z, 1.25);
    }

    // Wall-mounted support timber arches along flanks (leaves central dodge lane wide open)
    addSupportPost(42, 20.8, 0, 5.8, true);
    addSupportPost(76, 20.8, 0, 5.8, true);
    addSupportPost(144, 20.8, 0, 5.8, true);
    addSupportPost(168, 20.8, 0, 5.4, false);

    addSupportPost(17.5, 42, Math.PI * 0.5, 4.8, true);
    addSupportPost(17.5, 76, Math.PI * 0.5, 4.8, true);
    addSupportPost(17.5, 112, Math.PI * 0.5, 4.8, true);

    // Subtle flanking corner lantern posts well outside central lane
    addSupportPost(82, 58, 0.35, 0, true);
    addSupportPost(138, 98, -0.4, 0, true);
    addSupportPost(78, 129, 0.55, 0, true);
    addSupportPost(142, 129, -0.55, 0, true);

    // Two ore-loaded mine carts parked cleanly on spur tracks + wooden buffer stops
    function addMineCart(cfg, oreHex) {
      const g = new T.Group();
      g.position.set(cfg.x, 0, cfg.z);
      g.rotation.y = cfg.rotY;

      // Timber bumper stop slightly behind cart
      const stopDir = cfg.x < 110 ? -1 : 1;
      const bumper = new T.Group();
      bumper.position.set(stopDir * 3.1, 0, 0);
      const bPost1 = new T.Mesh(new T.BoxGeometry(0.45, 2.0, 0.45), matDarkTimber);
      bPost1.position.set(0, 1.0, -1.2);
      const bPost2 = bPost1.clone();
      bPost2.position.z = 1.2;
      const bBar = new T.Mesh(new T.BoxGeometry(0.55, 0.55, 3.2), matTimber);
      bBar.position.set(-stopDir * 0.15, 1.35, 0);
      bumper.add(bPost1, bPost2, bBar);
      g.add(bumper);

      // Chassis frame
      const frame = new T.Mesh(new T.BoxGeometry(4.4, 0.34, 2.6), matDarkTimber);
      frame.position.y = 0.72;
      frame.castShadow = true;
      g.add(frame);

      // 4 flanged steel wheels
      const wheelGeo = new T.CylinderGeometry(0.48, 0.48, 0.24, 14);
      wheelGeo.rotateX(Math.PI / 2);
      for (const wx of [-1.45, 1.45]) {
        for (const wz of [-1.18, 1.18]) {
          const w = new T.Mesh(wheelGeo, matIron);
          w.position.set(wx, 0.48, wz);
          w.castShadow = true;
          g.add(w);
        }
      }

      // Riveted iron hopper tub (slightly flared top rim)
      const tub = new T.Mesh(new T.BoxGeometry(4.2, 1.65, 2.55), matIron);
      tub.position.y = 1.65;
      tub.castShadow = true;
      tub.receiveShadow = true;
      g.add(tub);

      const tubRim = new T.Mesh(new T.BoxGeometry(4.52, 0.22, 2.86), matIron);
      tubRim.position.y = 2.48;
      tubRim.castShadow = true;
      g.add(tubRim);

      // Corner straps
      for (const sx of [-2.05, 2.05]) {
        for (const sz of [-1.25, 1.25]) {
          const strap = new T.Mesh(new T.BoxGeometry(0.22, 1.72, 0.22), matDarkTimber);
          strap.position.set(sx, 1.66, sz);
          g.add(strap);
        }
      }

      // Heaped ore chunks inside hopper (uses shared dynamic matCartOre for crystal tint or gold/copper)
      const rubbleMat = oreHex ? new T.MeshStandardMaterial({
        color: new T.Color(oreHex),
        emissive: new T.Color(oreHex),
        emissiveIntensity: 0.28,
        roughness: 0.34,
        metalness: 0.56,
        flatShading: true,
      }) : matCartOre;

      const mound = new T.Mesh(
        jitterGeometryVertices(new T.DodecahedronGeometry(1.42, 0), 0.2, rng, -0.35),
        matHostRock
      );
      mound.scale.set(1.22, 0.62, 0.78);
      mound.position.y = 2.52;
      g.add(mound);

      for (let i = 0; i < 8; i++) {
        const chunk = new T.Mesh(new T.OctahedronGeometry(0.42 + rng() * 0.24, 0), rubbleMat);
        chunk.position.set((rng() - 0.5) * 2.8, 2.68 + rng() * 0.52, (rng() - 0.5) * 1.45);
        chunk.rotation.set(rng() * 3, rng() * 3, rng() * 3);
        chunk.scale.set(1, 0.8 + rng() * 0.65, 1);
        g.add(chunk);
      }

      propsGroup.add(g);
      addCollider(cfg.x, cfg.z, cfg.r);
    }

    addMineCart(CART_WEST, '#f2c97d'); // Warm gold/copper haul
    addMineCart(CART_EAST, null);      // Dynamic planet-crystal haul

    // Helper: tool barrel + wooden supply crate clusters tucked neatly out of dodge lane
    function addBarrelCluster(x, z, includePickaxe = false) {
      const g = new T.Group();
      g.position.set(x, 0, z);

      const barrelGeo = new T.CylinderGeometry(0.72, 0.64, 1.85, 12);
      const b1 = new T.Mesh(barrelGeo, matTimber);
      b1.position.set(-0.6, 0.92, -0.25);
      b1.castShadow = true;
      b1.receiveShadow = true;
      g.add(b1);

      for (const hy of [0.42, 1.42]) {
        const hoop = new T.Mesh(new T.TorusGeometry(0.7, 0.055, 6, 14), matIron);
        hoop.rotation.x = Math.PI / 2;
        hoop.position.set(-0.6, hy, -0.25);
        g.add(hoop);
      }

      const crate = new T.Mesh(new T.BoxGeometry(1.45, 1.32, 1.45), matDarkTimber);
      crate.position.set(0.82, 0.66, 0.35);
      crate.rotation.y = 0.24;
      crate.castShadow = true;
      crate.receiveShadow = true;
      g.add(crate);

      // Coiled rope ring beside crate
      const coil = new T.Mesh(new T.TorusGeometry(0.45, 0.11, 7, 16), matRope);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(-0.15, 0.12, 0.95);
      g.add(coil);

      if (includePickaxe) {
        const handle = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 2.25, 6), matTimber);
        handle.position.set(0.55, 1.48, 0.85);
        handle.rotation.set(-0.28, 0.2, 0.25);
        g.add(handle);

        const head = new T.Mesh(new T.BoxGeometry(1.15, 0.18, 0.22), matRailSteel);
        head.position.set(0.82, 2.42, 0.56);
        head.rotation.set(0.08, 0.35, -0.22);
        g.add(head);
      }

      propsGroup.add(g);
      addCollider(x, z, 1.85);
    }

    addBarrelCluster(93, 130.5, true);
    addBarrelCluster(127, 130.5, false);
    addBarrelCluster(94, 24.5, false);
    addBarrelCluster(126, 24.5, true);
    addBarrelCluster(23.5, 65, true);
    addBarrelCluster(164, 108, false);

    // ---------------------------------------------------------------------
    // SOUTH EXIT: 🚪 Mağara Çıkışı wooden arched doorway at MINE_EXIT (110, 134)
    // Open overhead silhouette so southern camera always sees the player standing at exit!
    // ---------------------------------------------------------------------
    {
      const exitGrp = new T.Group();
      exitGrp.position.set(MINE_EXIT.x, 0, MINE_EXIT.z);

      // Sunlit warm dirt/stone threshold mat inviting exit back to expedition
      const threshold = new T.Mesh(new T.BoxGeometry(8.6, 0.14, 5.2), matCobbleApron);
      threshold.position.set(0, 0.07, 1.2);
      threshold.receiveShadow = true;
      exitGrp.add(threshold);

      // Two short stone curb steps leading southward into the doorway
      const step1 = new T.Mesh(new T.BoxGeometry(7.8, 0.28, 2.2), matHostRock);
      step1.position.set(0, 0.14, 3.0);
      exitGrp.add(step1);

      // Thick stone jamb bases framing exit opening (x = ±4.7)
      for (const side of [-1, 1]) {
        const jamb = new T.Mesh(new T.BoxGeometry(2.1, 3.2, 2.5), matHostRock);
        jamb.position.set(side * 4.85, 1.6, 1.6);
        jamb.castShadow = true;
        jamb.receiveShadow = true;
        exitGrp.add(jamb);

        const post = new T.Mesh(new T.BoxGeometry(1.18, 8.6, 1.18), matTimber);
        post.position.set(side * 4.65, 4.3, 1.45);
        post.castShadow = true;
        exitGrp.add(post);

        const ironStrap = new T.Mesh(new T.BoxGeometry(1.3, 0.28, 1.3), matIron);
        ironStrap.position.set(side * 4.65, 6.8, 1.45);
        exitGrp.add(ironStrap);

        // Hanging lantern bracket facing into the cavern
        const arm = new T.Mesh(new T.BoxGeometry(0.24, 0.24, 1.15), matIron);
        arm.position.set(side * 4.65, 6.2, 0.48);
        exitGrp.add(arm);

        const cage = new T.Mesh(new T.CylinderGeometry(0.28, 0.22, 0.65, 6), matIron);
        cage.position.set(side * 4.65, 5.75, -0.02);
        exitGrp.add(cage);

        torchMounts.push({
          x: MINE_EXIT.x + side * 4.65,
          y: 5.75,
          z: MINE_EXIT.z - 0.02,
          groundX: MINE_EXIT.x + side * 3.8,
          groundZ: MINE_EXIT.z - 1.2,
          kind: 'exitLantern',
        });

        addCollider(MINE_EXIT.x + side * 4.85, MINE_EXIT.z + 1.55, 1.35);
      }

      // Gently arched top timber lintel beam + wooden sign plaque ("ÇIKIŞ")
      const lintel = new T.Mesh(new T.BoxGeometry(12.2, 1.28, 1.55), matDarkTimber);
      lintel.position.set(0, 8.65, 1.45);
      lintel.castShadow = true;
      exitGrp.add(lintel);

      const archCurve = new T.Mesh(
        new T.TorusGeometry(4.65, 0.46, 6, 18, Math.PI),
        matTimber
      );
      archCurve.position.set(0, 5.0, 1.45);
      exitGrp.add(archCurve);

      const exitSignTex = makeSignTexture(T, 'ÇIKIŞ', '#593d24', '#2d1c0f', '#ffefc9');
      if (exitSignTex) {
        const signMat = new T.MeshStandardMaterial({
          map: exitSignTex,
          roughness: 0.72,
          metalness: 0.05,
        });
        const signBoard = new T.Mesh(new T.BoxGeometry(5.6, 1.65, 0.28), signMat);
        signBoard.position.set(0, 9.75, 0.85);
        signBoard.rotation.x = -0.18;
        exitGrp.add(signBoard);
      }

      propsGroup.add(exitGrp);
    }

    // ---------------------------------------------------------------------
    // NORTH LADDER / ELEVATOR: 🪜 Alt Kata İniş Merdiveni / Asansörü at MINE_LADDER (110, 22)
    // ---------------------------------------------------------------------
    {
      const ladGrp = new T.Group();
      ladGrp.position.set(MINE_LADDER.x, 0, MINE_LADDER.z);

      // Stone-rimmed sunken dark mine shaft pit
      const rimMat = matHostRock;
      const rimNorth = new T.Mesh(new T.BoxGeometry(8.8, 0.72, 1.05), rimMat);
      rimNorth.position.set(0, 0.36, -3.15);
      const rimWest = new T.Mesh(new T.BoxGeometry(1.05, 0.64, 5.8), rimMat);
      rimWest.position.set(-3.95, 0.32, -0.5);
      const rimEast = rimWest.clone();
      rimEast.position.x = 3.95;
      ladGrp.add(rimNorth, rimWest, rimEast);

      // Dark abyss shaft interior
      const shaftMat = new T.MeshBasicMaterial({ color: 0x090b10 });
      const pit = new T.Mesh(new T.BoxGeometry(6.9, 0.25, 4.9), shaftMat);
      pit.position.set(0, 0.03, -0.6);
      ladGrp.add(pit);

      // Heavy timber hoist gantry frame (open on south face so player approaches effortlessly)
      for (const sx of [-4.2, 4.2]) {
        const gPost = new T.Mesh(new T.BoxGeometry(0.95, 11.4, 0.95), matTimber);
        gPost.position.set(sx, 5.7, -2.5);
        gPost.castShadow = true;
        ladGrp.add(gPost);

        const frontStub = new T.Mesh(new T.BoxGeometry(0.68, 4.8, 0.68), matDarkTimber);
        frontStub.position.set(sx, 2.4, 1.8);
        frontStub.castShadow = true;
        ladGrp.add(frontStub);

        const sideRail = new T.Mesh(new T.BoxGeometry(0.45, 0.42, 4.6), matTimber);
        sideRail.position.set(sx, 3.3, -0.35);
        ladGrp.add(sideRail);

        // Lantern bracket flanking shaft entrance
        const lArm = new T.Mesh(new T.BoxGeometry(0.24, 0.24, 0.95), matIron);
        lArm.position.set(sx, 4.4, 2.35);
        ladGrp.add(lArm);

        torchMounts.push({
          x: MINE_LADDER.x + sx,
          y: 4.1,
          z: MINE_LADDER.z + 2.75,
          groundX: MINE_LADDER.x + sx * 0.72,
          groundZ: MINE_LADDER.z + 3.2,
          kind: 'ladderLantern',
        });

        addCollider(MINE_LADDER.x + sx, MINE_LADDER.z - 2.35, 1.05);
      }

      // Cross-beam & overhead iron pulley wheel
      const topBeam = new T.Mesh(new T.BoxGeometry(10.8, 1.15, 1.25), matDarkTimber);
      topBeam.position.set(0, 11.15, -2.5);
      topBeam.castShadow = true;
      ladGrp.add(topBeam);

      const hoistArm = new T.Mesh(new T.BoxGeometry(1.1, 0.9, 4.2), matDarkTimber);
      hoistArm.position.set(0, 10.65, -0.8);
      hoistArm.castShadow = true;
      ladGrp.add(hoistArm);

      pulleyWheelMesh = new T.Mesh(new T.TorusGeometry(1.15, 0.22, 8, 18), matGoldTrim);
      pulleyWheelMesh.position.set(0, 9.65, 0.65);
      pulleyWheelMesh.rotation.y = Math.PI / 2;
      ladGrp.add(pulleyWheelMesh);

      const pulleyHub = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.62, 10), matIron);
      pulleyHub.rotation.z = Math.PI / 2;
      pulleyHub.position.set(0, 9.65, 0.65);
      ladGrp.add(pulleyHub);

      // Swaying elevator rope/chain descending toward shaft
      ladderChainGroup.position.set(0, 9.5, 0.65);
      for (const rx of [-0.55, 0.55]) {
        const rope = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 8.8, 6), matRope);
        rope.position.set(rx, -4.4, 0);
        ladderChainGroup.add(rope);
      }
      // Hanging timber elevator lift platform peeking inside shaft opening
      const plat = new T.Mesh(new T.BoxGeometry(3.2, 0.26, 2.6), matTimber);
      plat.position.set(0, -8.85, -0.6);
      ladderChainGroup.add(plat);
      ladGrp.add(ladderChainGroup);

      // Sturdy wooden descent ladder resting against the north rim into the dark shaft
      const ladderUnit = new T.Group();
      ladderUnit.position.set(0, 0, -2.0);
      ladderUnit.rotation.x = 0.22;
      for (const lx of [-1.05, 1.05]) {
        const rail = new T.Mesh(new T.BoxGeometry(0.26, 7.2, 0.26), matTimber);
        rail.position.set(lx, 2.55, 0);
        rail.castShadow = true;
        ladderUnit.add(rail);
      }
      for (let r = 0; r < 9; r++) {
        const rung = new T.Mesh(new T.BoxGeometry(2.15, 0.16, 0.2), matTimber);
        rung.position.set(0, -0.1 + r * 0.72, 0.04);
        ladderUnit.add(rung);
      }
      ladGrp.add(ladderUnit);

      // Sign plaque ("ALT KAT")
      const ladderSignTex = makeSignTexture(T, 'ALT KAT', '#3a2d4c', '#1e1629', '#e2f1ff');
      if (ladderSignTex) {
        const lSignMat = new T.MeshStandardMaterial({
          map: ladderSignTex,
          roughness: 0.72,
          metalness: 0.05,
        });
        const lSign = new T.Mesh(new T.BoxGeometry(5.9, 1.65, 0.28), lSignMat);
        lSign.position.set(0, 12.25, -1.85);
        lSign.rotation.x = -0.16;
        ladGrp.add(lSign);
      }

      // Block stepping inside deep back shaft (player stands right at MINE_LADDER z=22 cleanly)
      addCollider(MINE_LADDER.x - 1.6, MINE_LADDER.z - 2.3, 1.1);
      addCollider(MINE_LADDER.x + 1.6, MINE_LADDER.z - 2.3, 1.1);
      addCollider(MINE_LADDER.x, MINE_LADDER.z - 2.6, 1.15);

      propsGroup.add(ladGrp);
    }
  }

  // =========================================================================
  // LAYER 06: mine06_lights — STRICTLY SEPARATE emissive/light layer (<= 4 PointLights!)
  // =========================================================================
  const lightsGroup = layers.mine06_lights;
  const oreHalosGroup = new T.Group();
  oreHalosGroup.name = 'ore_crystal_halos';
  lightsGroup.add(oreHalosGroup);

  const poolGeo = new T.PlaneGeometry(1, 1);
  poolGeo.userData.shared = true;

  // Exactly 4 PointLights total for silky-smooth WebGL performance!
  const exitPointLight = new T.PointLight(0xffdca3, 2.2, 62, 1.35);
  exitPointLight.position.set(MINE_EXIT.x, 7.2, MINE_EXIT.z - 2.0);
  lightsGroup.add(exitPointLight);

  const ladderPointLight = new T.PointLight(0xffcb85, 2.1, 62, 1.35);
  ladderPointLight.position.set(MINE_LADDER.x, 7.6, MINE_LADDER.z + 3.0);
  lightsGroup.add(ladderPointLight);

  const westPointLight = new T.PointLight(0xffb86b, 2.3, 72, 1.3);
  westPointLight.position.set(48, 8.2, 76);
  lightsGroup.add(westPointLight);

  const streamPointLight = new T.PointLight(0x7be0ff, 2.2, 74, 1.3);
  streamPointLight.position.set(176, 6.4, 76);
  lightsGroup.add(streamPointLight);

  // Build flickering wall torch / lantern sprites & ground glow pools strictly on mine06_lights
  const glowPoolExitMat = new T.MeshBasicMaterial({
    map: glowWarmTex,
    color: 0xffd796,
    transparent: true,
    opacity: 0.42,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const exitPool = new T.Mesh(poolGeo, glowPoolExitMat);
  exitPool.rotation.x = -Math.PI / 2;
  exitPool.position.set(MINE_EXIT.x, 0.055, MINE_EXIT.z - 0.8);
  exitPool.scale.set(19, 15, 1);
  lightsGroup.add(exitPool);

  const ladderPoolMat = new T.MeshBasicMaterial({
    map: glowWhiteTex,
    color: new T.Color(DEFAULT_ZONE.oreTint),
    transparent: true,
    opacity: 0.34,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const ladderPool = new T.Mesh(poolGeo, ladderPoolMat);
  ladderPool.rotation.x = -Math.PI / 2;
  ladderPool.position.set(MINE_LADDER.x, 0.055, MINE_LADDER.z + 0.8);
  ladderPool.scale.set(16, 13, 1);
  lightsGroup.add(ladderPool);

  // Soft stream-edge bioluminescent wash sprites along eastern crystal pool
  const streamGlowSprites = [];
  for (let i = 0; i < 6; i++) {
    const z = lerp(24, 128, i / 5);
    const x = streamWestEdge(z) + 10;
    const mat = new T.SpriteMaterial({
      map: glowWhiteTex,
      color: new T.Color(DEFAULT_ZONE.oreTint),
      transparent: true,
      opacity: 0.24,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new T.Sprite(mat);
    sp.position.set(x, 0.65, z);
    sp.scale.set(22, 11, 1);
    lightsGroup.add(sp);
    streamGlowSprites.push({ sp, mat, phase: i * 1.15 });
  }

  torchMounts.forEach((m, idx) => {
    const isExit = m.kind === 'exitLantern';
    const isLadder = m.kind === 'ladderLantern';
    const tint = isExit ? 0xffdd9c : isLadder ? 0xbbe8ff : 0xffaa48;
    const baseSize = isExit || isLadder ? 3.8 : 3.2;

    const outerMat = new T.SpriteMaterial({
      map: isLadder ? glowWhiteTex : glowWarmTex,
      color: tint,
      transparent: true,
      opacity: isExit || isLadder ? 0.88 : 0.84,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const outer = new T.Sprite(outerMat);
    outer.position.set(m.x, m.y, m.z);
    outer.scale.set(baseSize, baseSize * 1.18, 1);
    lightsGroup.add(outer);

    const coreMat = new T.SpriteMaterial({
      map: glowHotTex,
      color: 0xfff5d4,
      transparent: true,
      opacity: 0.95,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const core = new T.Sprite(coreMat);
    core.position.set(m.x, m.y + 0.08, m.z);
    core.scale.set(baseSize * 0.42, baseSize * 0.56, 1);
    lightsGroup.add(core);

    const poolMat = new T.MeshBasicMaterial({
      map: isLadder ? glowWhiteTex : glowWarmTex,
      color: tint,
      transparent: true,
      opacity: 0.25,
      blending: T.AdditiveBlending,
      depthWrite: false,
    });
    const pool = new T.Mesh(poolGeo, poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(m.groundX, 0.05, m.groundZ);
    const pScale = isExit || isLadder ? 10.5 : 8.8;
    pool.scale.set(pScale, pScale, 1);
    lightsGroup.add(pool);

    torchEntries.push({
      outer,
      core,
      pool,
      baseY: m.y,
      baseSize,
      basePoolOpacity: 0.25,
      phase: idx * 1.93 + 0.4,
      isLadder,
    });
  });

  // =========================================================================
  // LAYER 07: mine07_caveWallsAtmos — Sculpted cavern cliff walls (all 4 borders) + dust spores
  // =========================================================================
  const wallsGroup = layers.mine07_caveWallsAtmos;
  let sporePoints = null;
  let sporeGeo = null;
  let sporeColorAttr = null;

  {
    const rng = mulberry32(707909);

    function buildCliffRibbon({
      width,
      depth,
      segX,
      segZ,
      cx,
      cz,
      heightFn,
    }) {
      const geo = new T.PlaneGeometry(width, depth, segX, segZ);
      geo.rotateX(-Math.PI / 2);
      const pos = geo.attributes.position;
      const colors = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const lx = pos.getX(i);
        const lz = pos.getZ(i);
        const wx = cx + lx;
        const wz = cz + lz;
        const h = heightFn(wx, wz);
        pos.setY(i, h);

        // Painted vertex gradient: darker wet rock toe -> mid wall -> faintly lighter cliff crest
        const normH = clamp((h + 0.4) / 26, 0, 1);
        const vShade = lerp(0.56, 1.18, smoothstep(0.0, 0.9, normH));
        const cragVar = 0.92 + Math.sin(wx * 0.19 + wz * 0.15) * 0.08;
        colors[i * 3] = vShade * cragVar;
        colors[i * 3 + 1] = vShade * cragVar;
        colors[i * 3 + 2] = vShade * cragVar * (1.0 + normH * 0.06);
      }
      geo.setAttribute('color', new T.BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const mesh = new T.Mesh(geo, matCaveWall);
      mesh.position.set(cx, 0, cz);
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      wallsGroup.add(mesh);
    }

    // North wall (tall dramatic sculpted cliff behind MINE_LADDER)
    buildCliffRibbon({
      width: MINE_W + 120,
      depth: 74,
      segX: 56,
      segZ: 14,
      cx: MINE_W * 0.5,
      cz: -18,
      heightFn: (wx, wz) => {
        // z = 19 is inner floor edge -> rising steeply northward into z = -55
        const t = smoothstep(19, 10, wz);
        const n = softNoise2D(wx * 1.15, wz * 1.35);
        const ladderNotch = Math.exp(-Math.pow((wx - MINE_LADDER.x) / 14, 2)) * 5.2;
        const base = -0.45 + t * (21.5 + n * 6.2 - ladderNotch * (1 - smoothstep(16, 4, wz)));
        return base + smoothstep(8, -28, wz) * 9.5;
      },
    });

    // West wall
    buildCliffRibbon({
      width: 68,
      depth: MINE_H + 92,
      segX: 14,
      segZ: 44,
      cx: -19,
      cz: MINE_H * 0.5,
      heightFn: (wx, wz) => {
        const t = smoothstep(15, 4, wx);
        const n = softNoise2D(wx * 1.3, wz * 1.1);
        return -0.45 + t * (19.5 + n * 5.8) + smoothstep(2, -32, wx) * 8.0;
      },
    });

    // East wall cradling eastern crystal stream
    buildCliffRibbon({
      width: 72,
      depth: MINE_H + 92,
      segX: 14,
      segZ: 44,
      cx: MINE_W + 18,
      cz: MINE_H * 0.5,
      heightFn: (wx, wz) => {
        const t = smoothstep(202, 214, wx);
        const n = softNoise2D(wx * 1.25, wz * 1.05);
        return -0.45 + t * (20.0 + n * 6.0) + smoothstep(216, 250, wx) * 8.5;
      },
    });

    // South wall — low terraced rim across camera sightline (x: 56..164) so player & exit are NEVER blocked,
    // rising gently into SW/SE shoulders and extending far south so zero void is ever visible!
    buildCliffRibbon({
      width: MINE_W + 120,
      depth: 74,
      segX: 56,
      segZ: 14,
      cx: MINE_W * 0.5,
      cz: 176,
      heightFn: (wx, wz) => {
        const t = smoothstep(139, 148, wz);
        const n = softNoise2D(wx * 1.1, wz * 1.1);
        const cornerLift = (smoothstep(68, 22, wx) + smoothstep(152, 198, wx)) * 8.2;
        const exitDip = Math.exp(-Math.pow((wx - MINE_EXIT.x) / 11, 2)) * 2.2;
        const rimH = Math.max(2.6, 5.2 + cornerLift - exitDip + n * 1.6);
        const farSlope = smoothstep(162, 206, wz) * 3.0;
        return -0.45 + t * rimH + farSlope;
      },
    });

    // Chunky faceted rock buttresses framing the cavern walls for organic Tiny Glade silhouettes
    const boulderGeo = jitterGeometryVertices(new T.DodecahedronGeometry(1, 0), 0.28, rng, -0.45);
    const boulderMatrices = [];
    const dummy = new T.Object3D();

    // North cliff boulders
    for (let i = 0; i < 20; i++) {
      const x = lerp(12, 208, i / 19) + (rng() - 0.5) * 4;
      if (Math.abs(x - MINE_LADDER.x) < 10.5) continue;
      dummy.position.set(x, 1.5 + rng() * 2.2, 15.6 + (rng() - 0.5) * 2.2);
      dummy.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
      dummy.scale.set(4.5 + rng() * 3.5, 4.8 + rng() * 4.5, 3.6 + rng() * 2.5);
      dummy.updateMatrix();
      boulderMatrices.push(dummy.matrix.clone());
    }
    // West cliff boulders
    for (let i = 0; i < 14; i++) {
      const z = lerp(24, 136, i / 13) + (rng() - 0.5) * 3;
      dummy.position.set(12.2 + (rng() - 0.5) * 1.6, 1.4 + rng() * 2.2, z);
      dummy.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
      dummy.scale.set(3.8 + rng() * 2.8, 4.5 + rng() * 4.2, 4.4 + rng() * 3.2);
      dummy.updateMatrix();
      boulderMatrices.push(dummy.matrix.clone());
    }
    // East cliff boulders over water bank
    for (let i = 0; i < 14; i++) {
      const z = lerp(20, 138, i / 13) + (rng() - 0.5) * 3;
      dummy.position.set(205.0 + (rng() - 0.5) * 2.2, 1.6 + rng() * 2.5, z);
      dummy.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
      dummy.scale.set(4.0 + rng() * 3.2, 5.2 + rng() * 4.6, 4.6 + rng() * 3.4);
      dummy.updateMatrix();
      boulderMatrices.push(dummy.matrix.clone());
    }
    // South flank corner boulders (never occluding central view)
    for (const sx of [20, 34, 48, 174, 188, 200]) {
      dummy.position.set(sx + (rng() - 0.5) * 2, 1.2 + rng() * 1.2, 144.2 + (rng() - 0.5) * 1.6);
      dummy.rotation.set(rng() * 0.3, rng() * Math.PI * 2, rng() * 0.3);
      dummy.scale.set(4.5 + rng() * 2.8, 3.6 + rng() * 2.4, 3.8 + rng() * 2.2);
      dummy.updateMatrix();
      boulderMatrices.push(dummy.matrix.clone());
    }

    const boulderInst = new T.InstancedMesh(boulderGeo, matWallBoulder, boulderMatrices.length);
    boulderInst.castShadow = false;
    boulderInst.receiveShadow = true;
    for (let i = 0; i < boulderMatrices.length; i++) {
      boulderInst.setMatrixAt(i, boulderMatrices[i]);
    }
    boulderInst.instanceMatrix.needsUpdate = true;
    wallsGroup.add(boulderInst);

    // Subtle stalactite clusters hanging only along north cliff lip (high y=13..20, clear of camera)
    const stalGeo = new T.ConeGeometry(1.15, 5.8, 6);
    stalGeo.rotateX(Math.PI);
    const stalCount = 18;
    const stalInst = new T.InstancedMesh(stalGeo, matWallBoulder, stalCount);
    for (let i = 0; i < stalCount; i++) {
      const sx = lerp(22, 198, i / (stalCount - 1)) + (rng() - 0.5) * 4;
      dummy.position.set(sx, 16.5 + rng() * 3.8, 14.5 + rng() * 3.5);
      dummy.rotation.set((rng() - 0.5) * 0.14, rng() * Math.PI * 2, (rng() - 0.5) * 0.14);
      const s = 0.65 + rng() * 0.9;
      dummy.scale.set(s, 0.75 + rng() * 0.95, s);
      dummy.updateMatrix();
      stalInst.setMatrixAt(i, dummy.matrix);
    }
    stalInst.instanceMatrix.needsUpdate = true;
    wallsGroup.add(stalInst);

    // Drifting luminous cave dust spores (warm gold + planet crystal tinted motes)
    const sporeCount = 156;
    const positions = new Float32Array(sporeCount * 3);
    const colors = new Float32Array(sporeCount * 3);
    const warmCol = new T.Color('#ffe9b8');
    const crysCol = new T.Color(DEFAULT_ZONE.oreTint);

    for (let i = 0; i < sporeCount; i++) {
      const isStreamMote = i >= 130;
      const bx = isStreamMote
        ? 174 + rng() * 24
        : 20 + rng() * 176;
      const bz = isStreamMote
        ? 18 + rng() * 118
        : 22 + rng() * 116;
      const by = isStreamMote
        ? 0.9 + rng() * 4.5
        : 1.4 + rng() * 9.5;
      const isCrystal = isStreamMote || rng() > 0.48;
      dustData.push({
        bx,
        by,
        bz,
        ampX: 1.4 + rng() * 2.8,
        ampY: 0.6 + rng() * 1.6,
        ampZ: 1.4 + rng() * 2.8,
        speed: 0.35 + rng() * 0.55,
        phase: rng() * Math.PI * 2,
        isCrystal,
      });
      positions[i * 3] = bx;
      positions[i * 3 + 1] = by;
      positions[i * 3 + 2] = bz;
      const c = isCrystal ? crysCol : warmCol;
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    sporeGeo = new T.BufferGeometry();
    sporeGeo.setAttribute('position', new T.BufferAttribute(positions, 3));
    sporeColorAttr = new T.BufferAttribute(colors, 3);
    sporeGeo.setAttribute('color', sporeColorAttr);

    const sporeMat = new T.PointsMaterial({
      size: 1.85,
      map: glowWhiteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: T.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });
    sporePoints = new T.Points(sporeGeo, sporeMat);
    sporePoints.frustumCulled = false;
    wallsGroup.add(sporePoints);
  }

  // =========================================================================
  // ORE GENERATION & FLOOR CONFIGURATION
  // =========================================================================

  function pickWeightedOre(rng, zoneTier, floorDepth) {
    // Higher planets & deeper mine floors gently boost rare crystal weights
    const tierBoost = clamp(zoneTier / 19, 0, 1);
    const depthBoost = clamp((floorDepth - 1) / 10, 0, 1);
    const progress = clamp(tierBoost * 0.6 + depthBoost * 0.4, 0, 1);

    let total = 0;
    const weights = ORES.map((ore) => {
      let mult = 1;
      if (ore.id === 'bronze') mult = lerp(1.15, 0.38, progress);
      else if (ore.id === 'iron') mult = lerp(1.05, 0.55, progress);
      else if (ore.id === 'gold') mult = lerp(0.95, 1.15, progress);
      else if (ore.id === 'plat') mult = lerp(0.85, 1.45, progress);
      else if (ore.id === 'emerald') mult = lerp(0.75, 1.8, progress);
      else if (ore.id === 'ruby') mult = lerp(0.68, 2.2, progress);
      else if (ore.id === 'diamond') mult = lerp(0.55, 2.85, progress);
      else if (ore.id === 'geode') mult = lerp(0.9, 1.4, progress);
      const w = Math.max(0.5, ore.weight * mult);
      total += w;
      return w;
    });

    let roll = rng() * total;
    for (let i = 0; i < ORES.length; i++) {
      roll -= weights[i];
      if (roll <= 0) return ORES[i];
    }
    return ORES[0];
  }

  function createOreVeinMesh(ore, rng) {
    const grp = new T.Group();

    // Sculpted host rock boulder seated cleanly at y = 0
    const rockGeo = jitterGeometryVertices(new T.DodecahedronGeometry(1.85, 0), 0.28, rng, -0.58);
    const rockMesh = new T.Mesh(rockGeo, matHostRock);
    rockMesh.scale.set(1.05 + rng() * 0.22, 0.62 + rng() * 0.16, 1.0 + rng() * 0.2);
    rockMesh.position.y = 0.42;
    rockMesh.castShadow = true;
    rockMesh.receiveShadow = true;
    grp.add(rockMesh);

    const crystalMatList = [];
    const baseColor = new T.Color(ore.color);
    const isGem = ore.id === 'emerald' || ore.id === 'ruby' || ore.id === 'diamond' || ore.id === 'geode';

    const oreMat = new T.MeshStandardMaterial({
      color: baseColor,
      emissive: baseColor.clone().multiplyScalar(isGem ? 0.52 : 0.26),
      emissiveIntensity: isGem ? 0.85 : 0.42,
      roughness: isGem ? 0.18 : 0.34,
      metalness: isGem ? 0.22 : 0.68,
      flatShading: true,
    });
    crystalMatList.push(oreMat);

    const spikeGroup = new T.Group();
    grp.add(spikeGroup);

    if (ore.id === 'geode') {
      // Distinctive cracked dark amethyst geode shell opening toward the viewer
      const shellGeo = new T.SphereGeometry(1.65, 9, 7, 0, Math.PI * 1.45, 0, Math.PI * 0.88);
      const shell = new T.Mesh(shellGeo, matHostRock);
      shell.position.set(0, 1.25, -0.15);
      shell.rotation.set(0.25, 0.85, 0.1);
      shell.castShadow = true;
      grp.add(shell);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + rng() * 0.3;
        const r = i === 0 ? 0.0 : 0.55 + rng() * 0.25;
        const h = 1.15 + rng() * 0.75;
        const cGeo = new T.ConeGeometry(0.32 + rng() * 0.14, h, 5);
        const shard = new T.Mesh(cGeo, oreMat);
        shard.position.set(Math.cos(ang) * r, 1.1 + h * 0.28, 0.25 + Math.sin(ang) * r * 0.5);
        shard.rotation.set(0.55 + (rng() - 0.5) * 0.4, ang, (rng() - 0.5) * 0.45);
        shard.castShadow = true;
        spikeGroup.add(shard);
      }
    } else {
      // 5–7 angled faceted ore / crystal spires erupting asymmetrically from the rock
      const count = 5 + Math.floor(rng() * 3);
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.45;
        const dist = i === 0 ? 0.15 : 0.52 + rng() * 0.82;
        const h = i === 0 ? 2.45 + rng() * 0.65 : 1.15 + rng() * 1.35;
        const rad = i === 0 ? 0.56 : 0.34 + rng() * 0.28;

        const geo = isGem
          ? new T.CylinderGeometry(0.06, rad, h, 5 + Math.floor(rng() * 2))
          : new T.OctahedronGeometry(rad * 1.12, 0);
        const shard = new T.Mesh(geo, oreMat);
        shard.position.set(
          Math.cos(ang) * dist,
          isGem ? 0.78 + h * 0.35 : 0.85 + rng() * 0.85,
          Math.sin(ang) * dist
        );
        if (!isGem) {
          shard.scale.set(1.0 + rng() * 0.35, 1.1 + rng() * 0.7, 0.9 + rng() * 0.35);
        }
        shard.rotation.set(
          Math.sin(ang) * (0.28 + rng() * 0.45),
          rng() * Math.PI * 2,
          -Math.cos(ang) * (0.28 + rng() * 0.45)
        );
        shard.castShadow = true;
        shard.receiveShadow = true;
        spikeGroup.add(shard);
      }
    }

    return { grp, spikeGroup, crystalMatList, baseEmissive: isGem ? 0.85 : 0.42 };
  }

  function isOreSpotValid(x, z, chosen) {
    if (x < 21 || z < 23 || z > 130) return false;
    // Stay strictly clear of eastern underground crystal stream
    if (x > streamWestEdge(z) - 8.0) return false;
    // Keep central dodge lane spacious & unobstructed
    if (Math.abs(x - 110) < 25.0 && z > 28 && z < 126) return false;
    // Keep generous apron around Exit & Ladder
    if (Math.hypot(x - MINE_EXIT.x, z - MINE_EXIT.z) < 24) return false;
    if (Math.hypot(x - MINE_LADDER.x, z - MINE_LADDER.z) < 24) return false;
    // Avoid parked mine carts & static colliders
    for (const c of colliders) {
      if (Math.hypot(x - c.x, z - c.z) < c.r + 4.8) return false;
    }
    // Avoid overlapping existing ore veins
    for (const n of chosen) {
      if (Math.hypot(x - n.x, z - n.z) < 13.5) return false;
    }
    return true;
  }

  function configureMineFloor(zone = DEFAULT_ZONE, floorDepth = 1) {
    activeZone = zone && zone.mineFloor ? zone : DEFAULT_ZONE;
    activeFloorDepth = Math.max(1, Math.floor(Number(floorDepth) || 1));

    // Update dynamic stone, wall, stream & accent tints for the chosen planet
    const floorCol = tuneColor(T, activeZone.mineFloor, 0.36, 0.49, 0.82);
    const patchCol = tuneColor(T, activeZone.mineFloor, 0.27, 0.39, 0.84);
    const apronCol = tuneColor(T, activeZone.mineFloor, 0.43, 0.56, 0.68);
    const wallCol = tuneColor(T, activeZone.mineWall, 0.28, 0.39, 0.90);
    const boulderCol = tuneColor(T, activeZone.mineWall, 0.25, 0.36, 0.90);
    const skirtCol = tuneColor(T, activeZone.mineWall, 0.12, 0.21, 0.72);
    const crystalCol = new T.Color(activeZone.oreTint || DEFAULT_ZONE.oreTint);
    const seaTopCol = new T.Color(activeZone.seaTop || DEFAULT_ZONE.seaTop);
    const seaBotCol = new T.Color(activeZone.seaBot || DEFAULT_ZONE.seaBot);

    matFloor.color.copy(floorCol);
    matFloorPatch.color.copy(patchCol);
    matCobbleApron.color.copy(apronCol);
    matCaveWall.color.copy(wallCol);
    matWallBoulder.color.copy(boulderCol);
    matHostRock.color.copy(boulderCol).lerp(floorCol, 0.25);
    matFloorSkirt.color.copy(skirtCol);

    matStreamBed.color.copy(seaBotCol).multiplyScalar(0.75);
    matShoreWetStone.color.copy(boulderCol).multiplyScalar(0.88);
    matSubCrystal.color.copy(crystalCol);
    matSubCrystal.emissive.copy(crystalCol);
    matCartOre.color.copy(crystalCol);
    matCartOre.emissive.copy(crystalCol);

    streamUniforms.uDeepColor.value.copy(seaBotCol);
    streamUniforms.uShallowColor.value.copy(seaTopCol);
    streamUniforms.uCrystalColor.value.copy(crystalCol);

    // Tint stream light, stream wash sprites, ladder pool & dust spores
    streamPointLight.color.copy(crystalCol).lerp(seaTopCol, 0.35);
    ladderPoolMat.color.copy(crystalCol).lerp(new T.Color('#ffffff'), 0.2);
    for (const s of streamGlowSprites) {
      s.mat.color.copy(crystalCol);
    }
    if (sporeColorAttr) {
      const warm = new T.Color('#ffe9b8');
      for (let i = 0; i < dustData.length; i++) {
        const c = dustData[i].isCrystal ? crystalCol : warm;
        sporeColorAttr.setXYZ(i, c.r, c.g, c.b);
      }
      sporeColorAttr.needsUpdate = true;
    }

    // Safely dispose & rebuild all dynamic ore veins (mine04) + matching halos (mine06)
    disposeGroupContents(oreVeinsGroup, true);
    disposeGroupContents(oreHalosGroup, true);
    oreNodes.length = 0;
    oreVisuals.length = 0;

    const seed = hashString(`${activeZone.id}:${activeFloorDepth}:mine`);
    const rng = mulberry32(seed);
    const targetCount = clamp(10 + Math.floor((activeFloorDepth - 1) / 2), 10, 14);

    // Shuffle curated alcove spots deterministically
    const spots = ORE_CANDIDATES.map((s) => ({
      x: s.x + (rng() - 0.5) * 4.5,
      z: s.z + (rng() - 0.5) * 4.5,
    }));
    for (let i = spots.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = spots[i];
      spots[i] = spots[j];
      spots[j] = tmp;
    }

    const picked = [];
    for (const sp of spots) {
      if (picked.length >= targetCount) break;
      if (isOreSpotValid(sp.x, sp.z, picked)) {
        picked.push(sp);
      }
    }

    for (let i = 0; i < picked.length; i++) {
      const sp = picked[i];
      const ore = pickWeightedOre(rng, activeZone.tier || 0, activeFloorDepth);
      const radius = 2.55;
      const { grp, spikeGroup, crystalMatList, baseEmissive } = createOreVeinMesh(ore, rng);
      grp.position.set(sp.x, 0, sp.z);
      grp.rotation.y = rng() * Math.PI * 2;
      oreVeinsGroup.add(grp);

      // Strictly separate glowing halo sprite + ground pool inside mine06_lights
      const haloMat = new T.SpriteMaterial({
        map: glowWhiteTex,
        color: new T.Color(ore.color),
        transparent: true,
        opacity: ore.id === 'diamond' || ore.id === 'geode' ? 0.54 : 0.34,
        blending: T.AdditiveBlending,
        depthWrite: false,
      });
      const halo = new T.Sprite(haloMat);
      halo.position.set(sp.x, 1.9, sp.z);
      halo.scale.set(5.4, 5.4, 1);
      oreHalosGroup.add(halo);

      const gPoolMat = new T.MeshBasicMaterial({
        map: glowWhiteTex,
        color: new T.Color(ore.color),
        transparent: true,
        opacity: 0.22,
        blending: T.AdditiveBlending,
        depthWrite: false,
      });
      const gPool = new T.Mesh(poolGeo, gPoolMat);
      gPool.rotation.x = -Math.PI / 2;
      gPool.position.set(sp.x, 0.048, sp.z);
      gPool.scale.set(6.8, 6.8, 1);
      oreHalosGroup.add(gPool);

      const node = {
        id: `ore_f${activeFloorDepth}_${i}`,
        ore,
        hp: ore.hp,
        maxHp: ore.hp,
        x: sp.x,
        z: sp.z,
        radius,
        mesh: grp,
        alive: true,
      };
      oreNodes.push(node);
      oreVisuals.push({
        node,
        spikeGroup,
        crystalMatList,
        baseEmissive,
        halo,
        haloMat,
        baseHaloOpacity: haloMat.opacity,
        gPool,
        gPoolMat,
        basePoolOpacity: gPoolMat.opacity,
        phase: rng() * Math.PI * 2,
      });
    }
  }

  // Initialize default Earth Floor 1 immediately
  configureMineFloor(DEFAULT_ZONE, 1);

  // =========================================================================
  // COLLISION & INTERACTION HELPERS
  // =========================================================================

  function isBlocked(x, z, radius = 0) {
    const r = Math.max(0, Number(radius) || 0);
    if (x - r < PLAY_BOUNDS.minX || x + r > PLAY_BOUNDS.maxX) return true;
    if (z - r < PLAY_BOUNDS.minZ || z + r > PLAY_BOUNDS.maxZ) return true;

    // Eastern underground deep crystal stream pool
    if (z >= 8 && z <= 144 && x + r > streamWestEdge(z) - 0.15) return true;

    // Static mine carts, support posts, barrel clusters & shaft back wall
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      const dx = x - c.x;
      const dz = z - c.z;
      const rr = c.r + r;
      if (dx * dx + dz * dz < rr * rr) return true;
    }

    // Active ore vein boulders (mined veins become passable rubble)
    for (let i = 0; i < oreNodes.length; i++) {
      const n = oreNodes[i];
      if (!n.alive) continue;
      const dx = x - n.x;
      const dz = z - n.z;
      const rr = n.radius * 0.72 + r;
      if (dx * dx + dz * dz < rr * rr) return true;
    }

    return false;
  }

  function getInteractable(x, z) {
    const dExit = Math.hypot(x - MINE_EXIT.x, z - MINE_EXIT.z);
    if (dExit <= 8.5) {
      return { type: 'exit', label: '🚪 Mağara Çıkışı' };
    }
    const dLad = Math.hypot(x - MINE_LADDER.x, z - MINE_LADDER.z);
    if (dLad <= 8.5) {
      return { type: 'ladder', label: `🪜 Alt Kata İn (${activeFloorDepth + 1}. Kat)` };
    }
    return null;
  }

  // =========================================================================
  // FRAME UPDATE LOOP
  // =========================================================================

  function update(time = 0, dt = 0.016, _opts = {}) {
    const t = Number.isFinite(time) ? time : lastTime + (Number.isFinite(dt) ? dt : 0.016);
    lastTime = t;

    // 1. Shimmering underground crystal stream GLSL shader
    streamUniforms.uTime.value = t;

    // 2. Subtle flickering wall torches & ground glow pools (mine06_lights)
    for (let i = 0; i < torchEntries.length; i++) {
      const e = torchEntries[i];
      const flk =
        Math.sin(t * 7.2 + e.phase) * 0.065 +
        Math.sin(t * 13.7 + e.phase * 1.9) * 0.04;
      const s = e.baseSize * (1 + flk * (e.isLadder ? 0.6 : 1.0));
      e.outer.scale.set(s, s * 1.18, 1);
      e.outer.position.y = e.baseY + flk * 0.14;
      e.core.scale.set(s * 0.42, s * 0.56, 1);
      e.core.position.y = e.baseY + 0.08 + flk * 0.22;
      e.pool.material.opacity = e.basePoolOpacity * (1 + flk * 0.9);
    }

    // Gentle warm pulse on the 4 PointLights
    exitPointLight.intensity = 2.18 + Math.sin(t * 4.3) * 0.14;
    ladderPointLight.intensity = 2.08 + Math.sin(t * 3.8 + 1.2) * 0.12;
    westPointLight.intensity = 2.28 + Math.sin(t * 5.7 + 0.6) * 0.16;
    streamPointLight.intensity = 2.15 + Math.sin(t * 2.4 + 2.0) * 0.22;

    exitPool.material.opacity = 0.4 + Math.sin(t * 2.1) * 0.035;
    ladderPool.material.opacity = 0.33 + Math.sin(t * 2.7 + 1.1) * 0.04;

    // Stream ambient mist glow sprites
    for (let i = 0; i < streamGlowSprites.length; i++) {
      const sg = streamGlowSprites[i];
      sg.mat.opacity = 0.2 + Math.sin(t * 1.45 + sg.phase) * 0.05;
    }

    // 3. Subtle hoist chain sway at MINE_LADDER
    ladderChainGroup.rotation.z = Math.sin(t * 1.15) * 0.028;
    if (pulleyWheelMesh) {
      pulleyWheelMesh.rotation.x = Math.sin(t * 0.55) * 0.12;
    }

    // 4. Active / mined ore vein breathing & crystal halo sync
    for (let i = 0; i < oreVisuals.length; i++) {
      const v = oreVisuals[i];
      if (!v.node.alive) {
        v.spikeGroup.visible = false;
        v.halo.visible = false;
        v.gPool.visible = false;
        v.node.mesh.scale.set(0.88, 0.42, 0.88);
      } else {
        v.spikeGroup.visible = true;
        v.halo.visible = true;
        v.gPool.visible = true;
        v.node.mesh.scale.set(1, 1, 1);
        const pulse = 0.5 + 0.5 * Math.sin(t * 2.6 + v.phase);
        const hpRatio = clamp(v.node.hp / Math.max(1, v.node.maxHp), 0, 1);
        v.haloMat.opacity = v.baseHaloOpacity * (0.72 + pulse * 0.36) * (0.45 + 0.55 * hpRatio);
        v.gPoolMat.opacity = v.basePoolOpacity * (0.78 + pulse * 0.28);
        for (let m = 0; m < v.crystalMatList.length; m++) {
          v.crystalMatList[m].emissiveIntensity = v.baseEmissive * (0.82 + pulse * 0.34);
        }
      }
    }

    // 5. Drifting luminous cave dust spores
    if (sporeGeo) {
      const pos = sporeGeo.attributes.position;
      for (let i = 0; i < dustData.length; i++) {
        const d = dustData[i];
        pos.setXYZ(
          i,
          d.bx + Math.sin(t * d.speed + d.phase) * d.ampX,
          d.by + Math.sin(t * d.speed * 0.7 + d.phase * 1.3) * d.ampY,
          d.bz + Math.cos(t * d.speed * 0.85 + d.phase * 0.7) * d.ampZ
        );
      }
      pos.needsUpdate = true;
    }
  }

  return {
    root,
    layers,
    oreNodes,
    configureMineFloor,
    update,
    isBlocked,
    getInteractable,
  };
}
