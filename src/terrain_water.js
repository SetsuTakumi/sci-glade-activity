// Layers 01–06: Base Terrain, Sculpted Beach/Seabed, GLSL Ocean, Roads/Plaza/Farm,
// Split Dry/Wet Waterfall (05A & 05B), and Exact Diagonal Pier + Bobbing Rowboat (06).
import * as THREE_MOD from '../vendor/three.module.min.js?v=3d13';
import {
  WORLD_W,
  WORLD_H,
  coastZ,
  PIER_A,
  PIER_B,
  PIER_HW,
  BOAT_DOCK,
  PLAZA,
  WATERFALL,
  ROADS,
  DIRT_APRONS,
  GARAGE_RACE_ROAD,
  RIVERS,
  BRIDGES,
  lagoonSignedField,
  isInsideLagoon,
  distToRiver,
  isInsideRiver,
  getBridgeAt,
  distToSegment,
  isRoadOrPlaza,
  isBuildingFootprint,
} from './config.js?v=3d13';
import {
  makeWatercolorGrassTex,
  makeSandSeabedTex,
  makeCobbleTex,
  makeDirtPathTex,
  makeStoneWallTex,
  makeWoodPlankTex,
  makeSmokePuffTex,
  makeLightGlowTex,
} from './textures.js?v=3d13';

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

function smoothstep(e0, e1, x) {
  const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Matches config.js coastZ(x) identically everywhere (SW corner x < 175 stays dry at z = 352 for Open-Air Cinema)
function visualCoastZ(x) {
  return coastZ(x);
}

// Simple deterministic 2D value-harmonic noise for organic meadow/seabed/rock sculpting
function softNoise2D(x, z) {
  return (
    Math.sin(x * 0.043 + z * 0.031) * 0.45 +
    Math.cos(x * 0.027 - z * 0.051 + 1.3) * 0.35 +
    Math.sin((x + z) * 0.079 + 2.4) * 0.20
  );
}

// Resolve a fresh/independent texture instance whether `textures` is a module, dictionary, or omitted
function resolveTex(textures, factoryFn, dictKeys, fallbackFactory) {
  if (textures && typeof textures[factoryFn] === 'function') {
    return textures[factoryFn]();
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
  return fallbackFactory();
}

// Shared beach + seabed elevation profile so pebbles & pilings sit accurately on the sculpted floor
function computeSeabedY(x, z) {
  const cZ = visualCoastZ(x);
  const d = z - cZ; // d < 0: dry/wet beach on land; d == 0: water's edge (y ~ -0.34); d > 0: sea floor

  let y;
  if (d <= -7.2) {
    // Tuck inland edge smoothly beneath Layer 01 grass
    const t = smoothstep(-11.0, -7.2, d);
    y = lerp(-0.18, 0.055, t);
  } else if (d <= -2.4) {
    // Sunlit dry golden beach crown sloping gently toward wet sand
    const t = smoothstep(-7.2, -2.4, d);
    y = lerp(0.055, 0.0, t);
  } else if (d <= 0.0) {
    // Swash zone dipping smoothly to meet ocean surface (y = -0.35) right at z = coastZ(x)
    const t = smoothstep(-2.4, 0.0, d);
    y = lerp(0.0, -0.34, t);
  } else {
    // Offshore seabed sloping gradually from ~-0.34 at coastZ(x) down to -6.2 past WORLD_H
    const span = Math.max(36, WORLD_H + 65 - cZ);
    const tSea = clamp(d / span, 0, 1.32);
    const eased = Math.pow(Math.min(1, tSea), 0.86) * (tSea > 1 ? 1 + (tSea - 1) * 0.42 : 1);
    y = lerp(-0.34, -6.2, eased);

    // Subtle sculpted underwater sand ripples & gentle coastal sandbar undulation
    const rippleFade = smoothstep(0.5, 5.5, d) * (1.0 - smoothstep(55.0, 115.0, d));
    const ripple = Math.sin(d * 0.92 + Math.sin(x * 0.09) * 1.4) * 0.075 * rippleFade;
    const bar = softNoise2D(x * 1.4, z * 1.4) * 0.14 * smoothstep(2.0, 14.0, d);
    y += ripple + bar;

    // Outer south perimeter skirt drop so no underside void ever shows
    if (z > WORLD_H + 82) {
      y -= smoothstep(WORLD_H + 82, WORLD_H + 110, z) * 2.4;
    }
  }

  // Carve smooth estuary mouth channel where rivers cross the golden beach into the sea!
  if (d < 8.5 && d > -12.0) {
    const dRiv = distToRiver(x, z).dist;
    if (dRiv < 2.8) {
      y -= smoothstep(2.8, -1.0, dRiv) * 0.88 * (1.0 - smoothstep(1.5, 8.5, d));
    }
  }
  return y;
}

// Merge static child meshes sharing the same material inside a Group (reduces hundreds of draw calls to ~5!)
function mergeStaticGroupByMaterial(THREE, root) {
  root.updateMatrixWorld(true);
  const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const toRemove = [];
  root.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSprite || obj.userData?.noBatch) return;
    if (!obj.geometry || !obj.geometry.attributes?.position || !obj.material) return;
    const mat = Array.isArray(obj.material) ? null : obj.material;
    if (!mat) return;
    const hasUv = Boolean(obj.geometry.attributes.uv);
    const hasCol = Boolean(obj.geometry.attributes.color);
    const key = `${mat.uuid}|${hasUv ? 1 : 0}|${hasCol ? 1 : 0}`;
    let b = buckets.get(key);
    if (!b) {
      b = { mat, hasUv, hasCol, castShadow: false, receiveShadow: false, geos: [] };
      buckets.set(key, b);
    }
    const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    const m = new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld);
    g.applyMatrix4(m);
    if (!g.attributes.normal) g.computeVertexNormals();
    b.geos.push(g);
    b.castShadow = b.castShadow || Boolean(obj.castShadow);
    b.receiveShadow = b.receiveShadow || Boolean(obj.receiveShadow);
    toRemove.push(obj);
  });
  for (const obj of toRemove) {
    if (obj.parent) obj.parent.remove(obj);
  }
  for (const b of buckets.values()) {
    if (b.geos.length === 0) continue;
    let totalV = 0;
    for (const g of b.geos) totalV += g.attributes.position.count;
    const pos = new Float32Array(totalV * 3);
    const norm = new Float32Array(totalV * 3);
    const uv = b.hasUv ? new Float32Array(totalV * 2) : null;
    const col = b.hasCol ? new Float32Array(totalV * 3) : null;
    let off = 0;
    for (const g of b.geos) {
      const vc = g.attributes.position.count;
      pos.set(g.attributes.position.array, off * 3);
      norm.set(g.attributes.normal.array, off * 3);
      if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, off * 2);
      if (col && g.attributes.color) col.set(g.attributes.color.array, off * 3);
      off += vc;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    if (uv) merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (col) merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(merged, b.mat);
    mesh.castShadow = b.castShadow;
    mesh.receiveShadow = b.receiveShadow;
    root.add(mesh);
  }
}

// Sample smooth corner-rounded polyline (zero overshoot past BRIDGES!) with arc-length parameterization
function sampleRoundedRiverPath(points, fillet = 8.0, segSamples = 12) {
  const n = points.length;
  if (n < 2) return [];
  const raw = [{ x: points[0][0], z: points[0][1] }];

  for (let i = 1; i < n - 1; i++) {
    const pPrev = points[i - 1];
    const pCurr = points[i];
    const pNext = points[i + 1];
    const v1x = pCurr[0] - pPrev[0];
    const v1z = pCurr[1] - pPrev[1];
    const v2x = pNext[0] - pCurr[0];
    const v2z = pNext[1] - pCurr[1];
    const l1 = Math.hypot(v1x, v1z) || 1;
    const l2 = Math.hypot(v2x, v2z) || 1;
    const f = Math.min(fillet, l1 * 0.28, l2 * 0.28);

    const ax = pCurr[0] - (v1x / l1) * f;
    const az = pCurr[1] - (v1z / l1) * f;
    const bx = pCurr[0] + (v2x / l2) * f;
    const bz = pCurr[1] + (v2z / l2) * f;

    // Straight approach steps leading into corner fillet
    const last = raw[raw.length - 1];
    const appLen = Math.hypot(ax - last.x, az - last.z);
    const appSteps = Math.max(2, Math.round(appLen / 5.5));
    for (let s = 1; s < appSteps; s++) {
      const t = s / appSteps;
      raw.push({ x: lerp(last.x, ax, t), z: lerp(last.z, az, t) });
    }
    raw.push({ x: ax, z: az });

    // Quadratic Bézier fillet around interior bend
    for (let s = 1; s <= segSamples; s++) {
      const t = s / segSamples;
      const omt = 1 - t;
      raw.push({
        x: omt * omt * ax + 2 * omt * t * pCurr[0] + t * t * bx,
        z: omt * omt * az + 2 * omt * t * pCurr[1] + t * t * bz,
      });
    }
  }

  const endPt = points[n - 1];
  const last = raw[raw.length - 1];
  const tailLen = Math.hypot(endPt[0] - last.x, endPt[1] - last.z);
  const tailSteps = Math.max(2, Math.round(tailLen / 5.5));
  for (let s = 1; s <= tailSteps; s++) {
    const t = s / tailSteps;
    raw.push({ x: lerp(last.x, endPt[0], t), z: lerp(last.z, endPt[1], t) });
  }

  // Compute cumulative arc length, tangent, and outward right normal
  let totalS = 0;
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    if (i > 0) totalS += Math.hypot(raw[i].x - raw[i - 1].x, raw[i].z - raw[i - 1].z);
    const prev = raw[Math.max(0, i - 1)];
    const next = raw[Math.min(raw.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const tl = Math.hypot(tx, tz) || 1;
    out.push({
      x: raw[i].x,
      z: raw[i].z,
      s: totalS,
      tx: tx / tl,
      tz: tz / tl,
      nx: -tz / tl,
      nz: tx / tl,
    });
  }
  const denom = totalS || 1;
  for (const pt of out) {
    pt.t = pt.s / denom;
    pt.totalLen = denom;
  }
  return out;
}

// Displace a sphere/icosahedron deterministically into a chunky faceted Tiny Glade boulder
function createSculptedRockGeo(THREE, radius, detail, seed, flattenY = 0.82, mossCap = true) {
  const geo = new THREE.IcosahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const rng = mulberry32(seed);

  // Random facet planes for crisp Stylized / Tiny Glade rock planes
  const planes = [];
  for (let i = 0; i < 7; i++) {
    const th = rng() * Math.PI * 2;
    const ph = Math.acos(2 * rng() - 1);
    planes.push({
      nx: Math.sin(ph) * Math.cos(th),
      ny: Math.cos(ph),
      nz: Math.sin(ph) * Math.sin(th),
      cut: 0.72 + rng() * 0.24,
      freq: 1.6 + rng() * 1.8,
      phase: rng() * 6.28,
    });
  }

  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();

    let scale = 1.0;
    for (const p of planes) {
      const d = dir.x * p.nx + dir.y * p.ny + dir.z * p.nz;
      if (d > p.cut * 0.65) {
        scale -= (d - p.cut * 0.65) * 0.34;
      }
      scale += Math.sin(d * p.freq * 3.0 + p.phase) * 0.035;
    }

    v.multiplyScalar(clamp(scale, 0.62, 1.18));
    v.y *= flattenY;
    pos.setXYZ(i, v.x, v.y, v.z);
  }

  geo.computeVertexNormals();
  const norm = geo.attributes.normal;

  for (let i = 0; i < pos.count; i++) {
    const ny = norm.getY(i);
    const vy = pos.getY(i) / (radius * flattenY || 1);
    const nJit = (Math.sin(pos.getX(i) * 1.7 + pos.getZ(i) * 2.1) * 0.5 + 0.5) * 0.08;

    // Base warm Tiny Glade limestone grey-taupe
    let r = 0.56 + vy * 0.06 + nJit;
    let g = 0.54 + vy * 0.06 + nJit * 0.95;
    let b = 0.50 + vy * 0.05 + nJit * 0.85;

    // Cool crevice shading on underside
    if (ny < 0.0) {
      const shade = clamp(-ny * 0.25, 0, 0.22);
      r -= shade;
      g -= shade * 0.95;
      b -= shade * 0.85;
    }

    // Velvety green moss on upward-facing rock ledges
    if (mossCap && ny > 0.48) {
      const m = smoothstep(0.48, 0.82, ny);
      r = lerp(r, 0.45 + nJit * 0.6, m);
      g = lerp(g, 0.61 + nJit * 0.7, m);
      b = lerp(b, 0.33 + nJit * 0.4, m);
    }

    colors[i * 3] = clamp(r, 0, 1);
    colors[i * 3 + 1] = clamp(g, 0, 1);
    colors[i * 3 + 2] = clamp(b, 0, 1);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

// ============================================================================
// LAYER 01 · BASE TERRAIN (Matte Watercolor Meadow, Cut Cleanly Around Sea)
// ============================================================================
function buildLayer01BaseTerrain(THREE, grassTex) {
  const group = new THREE.Group();
  group.name = 'layer01_baseTerrain';

  grassTex.wrapS = THREE.RepeatWrapping;
  grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(24, 16);

  const minX = -110;
  const maxX = WORLD_W + 110; // 630
  const minZ = -110;
  const maxZ = WORLD_H + 85;  // 425
  const step = 3.5;

  const cols = Math.round((maxX - minX) / step);
  const rows = Math.round((maxZ - minZ) / step);
  const stride = cols + 1;
  const vCount = (cols + 1) * (rows + 1);

  const positions = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);
  const colors = new Float32Array(vCount * 3);
  const seaSigned = new Float32Array(vCount);
  const lagoonField = new Float32Array(vCount);
  const riverField = new Float32Array(vCount);

  for (let iz = 0; iz <= rows; iz++) {
    const z = minZ + iz * step;
    for (let ix = 0; ix <= cols; ix++) {
      const x = minX + ix * step;
      const idx = iz * stride + ix;

      const cZ = visualCoastZ(x);
      const dCoast = z - cZ;
      seaSigned[idx] = dCoast;

      const lf = lagoonSignedField(x, z);
      lagoonField[idx] = lf;

      const dRiv = distToRiver(x, z).dist;
      riverField[idx] = dRiv;

      // Flatten strictly around town roads, buildings, plaza, pier & beach
      const flatTown =
        isRoadOrPlaza(x, z, 3.8) ||
        isBuildingFootprint(x, z, 4.5) ||
        (x > PIER_A.x - 14 && x < PIER_A.x + 14 && z > PIER_A.z - 12 && z < PIER_A.z + 10);

      let y = 0;
      if (!flatTown) {
        const n = softNoise2D(x, z);
        // Gentle calm breath in open town meadows (0..0.11)
        y += (n * 0.5 + 0.5) * 0.11;

        // Soft rolling pastoral hills outside playable town perimeter
        const outW = smoothstep(28, -44, x);
        const outE = smoothstep(WORLD_W - 28, WORLD_W + 50, x);
        const outN = smoothstep(28, -46, z);
        const outFactor = Math.max(outW, outE, outN);
        if (outFactor > 0) {
          y += outFactor * (1.1 + (n * 0.5 + 0.5) * 1.9);
        }
      }

      // Dip smoothly near coastline so Layer 02 golden beach overlaps cleanly without Z-fighting
      if (dCoast > -10.5) {
        y -= smoothstep(-10.5, -3.5, dCoast) * 0.24;
      }

      // Depress around multi-lobed Healing Lagoon rim so recessed stone basin hugs cleanly into grass
      if (lf < 0.20) {
        y -= smoothstep(0.20, -0.08, lf) * 0.78;
      }

      // Depress shallow rounded riverbeds along both meandering RIVERS & west ending pool
      if (dRiv < 2.2) {
        y -= smoothstep(2.2, -1.4, dRiv) * 1.15;
      }

      // Outer world skirt drop at extreme margins so camera never sees an edge void
      const skirt =
        Math.max(
          smoothstep(-78, -110, x),
          smoothstep(WORLD_W + 78, WORLD_W + 110, x),
          smoothstep(-78, -110, z),
          smoothstep(WORLD_H + 58, WORLD_H + 85, z)
        );
      if (skirt > 0) {
        y -= skirt * 7.5;
      }

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = (x - minX) / (maxX - minX);
      uvs[idx * 2 + 1] = (z - minZ) / (maxZ - minZ);

      // Subtle large-scale watercolor tint variation (sunlit center, lush north, warm coast)
      const n2 = softNoise2D(x * 0.55 + 31, z * 0.55 - 19);
      const coastWarm = smoothstep(-24, -5, dCoast) * 0.06;
      const lushNorth = smoothstep(90, 20, z) * 0.04;
      const cr = clamp(0.97 + n2 * 0.04 + coastWarm - lushNorth * 0.3, 0.85, 1.06);
      const cg = clamp(0.99 + n2 * 0.03 + lushNorth * 0.5, 0.88, 1.06);
      const cb = clamp(0.94 + n2 * 0.03 - coastWarm * 0.4, 0.84, 1.04);

      colors[idx * 3] = cr;
      colors[idx * 3 + 1] = cg;
      colors[idx * 3 + 2] = cb;
    }
  }

  const indices = [];
  for (let iz = 0; iz < rows; iz++) {
    for (let ix = 0; ix < cols; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;

      // Cut cleanly around the sea area (z > coastZ(x) - 4.0), lagoon interior & deep river centers
      const cutTri1 =
        (seaSigned[a] > -4.0 && seaSigned[c] > -4.0 && seaSigned[b] > -4.0) ||
        (lagoonField[a] < -0.05 && lagoonField[c] < -0.05 && lagoonField[b] < -0.05) ||
        (riverField[a] < -0.55 && riverField[c] < -0.55 && riverField[b] < -0.55);
      if (!cutTri1) {
        indices.push(a, c, b);
      }

      const cutTri2 =
        (seaSigned[b] > -4.0 && seaSigned[c] > -4.0 && seaSigned[d] > -4.0) ||
        (lagoonField[b] < -0.05 && lagoonField[c] < -0.05 && lagoonField[d] < -0.05) ||
        (riverField[b] < -0.55 && riverField[c] < -0.55 && riverField[d] < -0.55);
      if (!cutTri2) {
        indices.push(b, c, d);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: grassTex,
    vertexColors: true,
    roughness: 0.96,
    metalness: 0.0,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'baseGrassTerrain';
  mesh.receiveShadow = true;
  group.add(mesh);

  return group;
}

// ============================================================================
// LAYER 02 · BEACH & SCULPTED SEABED (Sloping to y = -5.8 + Underwater Pebbles)
// ============================================================================
function buildLayer02BeachSeabed(THREE, sandTex) {
  const group = new THREE.Group();
  group.name = 'layer02_beachSeabed';

  sandTex.wrapS = THREE.RepeatWrapping;
  sandTex.wrapT = THREE.RepeatWrapping;
  sandTex.repeat.set(28, 10);

  const minX = -110;
  const maxX = WORLD_W + 110;
  const cols = 260;
  const rows = 48;
  const stride = cols + 1;
  const vCount = (cols + 1) * (rows + 1);

  // Non-uniform row distribution: dense detail along beach/swash/shallows, smooth reach to deep sea
  const rowOffsets = new Float32Array(rows + 1);
  for (let r = 0; r <= rows; r++) {
    const t = r / rows;
    if (t <= 0.35) {
      // -10.5 to +6.5 (dry beach, wet sand, crystal shoreline)
      rowOffsets[r] = lerp(-10.5, 6.5, t / 0.35);
    } else {
      // +6.5 out to deep wide southern ocean margin
      const u = (t - 0.35) / 0.65;
      rowOffsets[r] = 6.5 + Math.pow(u, 1.35) * 195.0;
    }
  }

  const positions = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);
  const colors = new Float32Array(vCount * 3);

  for (let ix = 0; ix <= cols; ix++) {
    const x = lerp(minX, maxX, ix / cols);
    const cZ = visualCoastZ(x);

    for (let ir = 0; ir <= rows; ir++) {
      const idx = ir * stride + ix;
      const d = rowOffsets[ir];
      const z = Math.min(WORLD_H + 110, cZ + d);
      const y = computeSeabedY(x, z);

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = (x - minX) / (maxX - minX);
      uvs[idx * 2 + 1] = (z - 210) / 190;

      // Color grading: warm dry golden sand -> darker glistening wet sand -> sunlit shallow sand -> cool deep seabed
      const wetBand = smoothstep(-3.4, -0.4, d) * (1.0 - smoothstep(0.5, 5.5, d));
      const deepFade = smoothstep(12.0, 72.0, d);
      const dRiv = d < 8.5 && d > -12.0 ? distToRiver(x, z).dist : 99;
      const wetChannel = dRiv < 1.6 ? smoothstep(1.6, -0.5, dRiv) * 0.22 : 0;

      let cr = 1.03 - wetBand * 0.16 - deepFade * 0.24 - wetChannel * 0.95;
      let cg = 0.99 - wetBand * 0.17 - deepFade * 0.14 - wetChannel * 0.72;
      let cb = 0.91 - wetBand * 0.19 - deepFade * 0.05 - wetChannel * 0.45;

      colors[idx * 3] = clamp(cr, 0.55, 1.08);
      colors[idx * 3 + 1] = clamp(cg, 0.55, 1.08);
      colors[idx * 3 + 2] = clamp(cb, 0.55, 1.08);
    }
  }

  const indices = [];
  for (let ir = 0; ir < rows; ir++) {
    for (let ix = 0; ix < cols; ix++) {
      const a = ir * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: sandTex,
    vertexColors: true,
    roughness: 0.90,
    metalness: 0.02,
  });

  const seabedMesh = new THREE.Mesh(geo, mat);
  seabedMesh.name = 'beachAndSeabedMesh';
  seabedMesh.receiveShadow = true;
  group.add(seabedMesh);

  // Scattered coastal & underwater pebbles/rocks resting directly on the seabed
  const rng = mulberry32(551923);
  const pebbleCount = 220;
  const pebbleGeo = createSculptedRockGeo(THREE, 1.0, 1, 88112, 0.55, false);
  const pebbleMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.86,
    metalness: 0.03,
  });
  const pebbles = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
  pebbles.name = 'seabedPebbles';
  pebbles.receiveShadow = true;
  pebbles.castShadow = false;

  const dummy = new THREE.Object3D();
  const pColor = new THREE.Color();
  const palette = [0xd6c39b, 0xb7a689, 0x9b978d, 0xcab086, 0x868c88, 0xdfd0ae];

  let placed = 0;
  let guard = 0;
  while (placed < pebbleCount && guard < 1200) {
    guard++;
    const x = 18 + rng() * 497;
    const cZ = visualCoastZ(x);
    // Distribute from upper beach (-5m) down across shallow & wide mid seabed (+85m)
    const d = -5.0 + Math.pow(rng(), 1.25) * 90.0;
    const z = cZ + d;
    if (z > WORLD_H + 65) continue;
    // Keep clear of the pier ramp foot & river estuary mouths
    if (Math.hypot(x - PIER_A.x, z - PIER_A.z) < 7.5) continue;
    if (distToRiver(x, z).dist < 0.8) continue;

    const y = computeSeabedY(x, z);
    const s = (0.24 + Math.pow(rng(), 2.2) * 0.95) * (d > 4 ? 1.25 : 0.78);
    dummy.position.set(x, y + s * 0.16, z);
    dummy.rotation.set((rng() - 0.5) * 0.25, rng() * Math.PI * 2, (rng() - 0.5) * 0.25);
    dummy.scale.set(s * (0.9 + rng() * 0.5), s * (0.55 + rng() * 0.35), s * (0.85 + rng() * 0.45));
    dummy.updateMatrix();
    pebbles.setMatrixAt(placed, dummy.matrix);

    pColor.setHex(palette[placed % palette.length]);
    if (d > 2) pColor.lerp(new THREE.Color(0x6e8c8a), clamp(d / 85, 0, 0.38));
    pebbles.setColorAt(placed, pColor);
    placed++;
  }
  pebbles.count = placed;
  pebbles.instanceMatrix.needsUpdate = true;
  if (pebbles.instanceColor) pebbles.instanceColor.needsUpdate = true;
  group.add(pebbles);

  return group;
}

// ============================================================================
// LAYER 03 · ANIMATED GLSL OCEAN WATER (Depth Gradient, Caustics, Foam, Sparkle)
// ============================================================================
function buildLayer03OceanWater(THREE) {
  const group = new THREE.Group();
  group.name = 'layer03_oceanWater';

  const minX = -110;
  const maxX = WORLD_W + 110;
  const cols = 170;
  const rows = 40;
  const stride = cols + 1;
  const vCount = (cols + 1) * (rows + 1);

  const positions = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);

  for (let ix = 0; ix <= cols; ix++) {
    const x = lerp(minX, maxX, ix / cols);
    const cZ = visualCoastZ(x);
    const zStart = cZ - 3.2; // Covers z >= coastZ(x) - 3 tucked neatly into beach slope
    const zEnd = Math.max(WORLD_H + 110, cZ + 115);

    for (let ir = 0; ir <= rows; ir++) {
      const idx = ir * stride + ix;
      const t = Math.pow(ir / rows, 1.25);
      const z = lerp(zStart, zEnd, t);

      positions[idx * 3] = x;
      positions[idx * 3 + 1] = -0.35;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = ix / cols;
      uvs[idx * 2 + 1] = ir / rows;
    }
  }

  const indices = [];
  for (let ir = 0; ir < rows; ir++) {
    for (let ix = 0; ix < cols; ix++) {
      const a = ir * stride + ix;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const uniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uRain: { value: 0 },
    uStorm: { value: 0 },
    uLightning: { value: 0 },
    uCausticsStrength: { value: 1.0 },
    uPlanarEnabled: { value: 0 },
    uPlanarTex: { value: null },
    uPlanarMatrix: { value: new THREE.Matrix4() },
    uSunColor: { value: new THREE.Color(0xfff2cc) },
    uSunDir: { value: new THREE.Vector3(0.42, 0.78, -0.46).normalize() },
    uPierA: { value: new THREE.Vector2(PIER_A.x, PIER_A.z) },
    uPierB: { value: new THREE.Vector2(PIER_B.x, PIER_B.z) },
    uPierHW: { value: PIER_HW },
  };

  const vertexShader = /* glsl */ `
    uniform float uTime;
    uniform float uStorm;
    uniform mat4 uPlanarMatrix;
    varying vec3 vWorldPos;
    varying float vWaveCrest;
    varying vec4 vReflectUv;

    float getCoastZ(float x) {
      if (x < 75.0) return 308.0;
      if (x < 185.0) {
        float t = (x - 75.0) / 110.0;
        float s = 0.5 - 0.5 * cos(3.14159265 * t);
        return 308.0 + (298.0 - 308.0) * s;
      }
      if (x < 310.0) {
        float t = (x - 185.0) / 125.0;
        float s = 0.5 - 0.5 * cos(3.14159265 * t);
        return 298.0 + (252.0 - 298.0) * s;
      }
      if (x < 430.0) {
        float t = (x - 310.0) / 120.0;
        float s = 0.5 - 0.5 * cos(3.14159265 * t);
        return 252.0 + (226.0 - 252.0) * s;
      }
      float t = clamp((x - 430.0) / 90.0, 0.0, 1.0);
      return 226.0 + (218.0 - 226.0) * t;
    }

    void main() {
      vec3 pos = position;
      float d = pos.z - getCoastZ(pos.x);
      float swellAmp = smoothstep(-0.5, 11.0, d) * (1.0 + uStorm * 2.85);
      // Multi-octave Gerstner-style wave displacement (Items 6, 7 & 9)
      float p1 = pos.x * 0.12 + pos.z * 0.18 - uTime * (1.55 + uStorm * 1.1);
      float p2 = pos.x * 0.25 - pos.z * 0.21 + uTime * (1.25 + uStorm * 0.9);
      float p3 = pos.x * 0.44 + pos.z * 0.38 - uTime * (2.35 + uStorm * 1.4);
      float wY = sin(p1) * 0.085 + cos(p2) * 0.052 + sin(p3) * 0.028 * (0.5 + uStorm);
      pos.x -= cos(p1) * 0.055 * swellAmp;
      pos.z -= cos(p1) * 0.075 * swellAmp;
      pos.y += wY * swellAmp;
      vWaveCrest = clamp((wY * 5.2 + 0.35) * smoothstep(0.0, 8.0, d), 0.0, 1.0);

      vec4 wp = modelMatrix * vec4(pos, 1.0);
      vWorldPos = wp.xyz;
      vReflectUv = uPlanarMatrix * wp;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform float uTime;
    uniform float uNight;
    uniform float uRain;
    uniform float uStorm;
    uniform float uLightning;
    uniform float uCausticsStrength;
    uniform float uPlanarEnabled;
    uniform sampler2D uPlanarTex;
    uniform vec3 uSunColor;
    uniform vec3 uSunDir;
    uniform vec2 uPierA;
    uniform vec2 uPierB;
    uniform float uPierHW;

    varying vec3 vWorldPos;
    varying float vWaveCrest;
    varying vec4 vReflectUv;

    // Exact analytic piecewise-cosine coastZ(x) matching 520x340 src/config.js (SW beach extension!)
    float getCoastZ(float x) {
      if (x < 75.0) return 308.0;
      if (x < 185.0) {
        float t = (x - 75.0) / 110.0;
        float s = 0.5 - 0.5 * cos(3.14159265 * t);
        return 308.0 + (298.0 - 308.0) * s;
      }
      if (x < 310.0) {
        float t = (x - 185.0) / 125.0;
        float s = 0.5 - 0.5 * cos(3.14159265 * t);
        return 298.0 + (252.0 - 298.0) * s;
      }
      if (x < 430.0) {
        float t = (x - 310.0) / 120.0;
        float s = 0.5 - 0.5 * cos(3.14159265 * t);
        return 252.0 + (226.0 - 252.0) * s;
      }
      float t = clamp((x - 430.0) / 90.0, 0.0, 1.0);
      return 226.0 + (218.0 - 226.0) * t;
    }

    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      float a = hash21(i);
      float b = hash21(i + vec2(1.0, 0.0));
      float c = hash21(i + vec2(0.0, 1.0));
      float d = hash21(i + vec2(1.0, 1.0));
      return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
    }

    // Dual-lattice dancing water caustics
    float causticsPattern(vec2 p, float t) {
      vec2 p1 = p * 0.42 + vec2(t * 0.16, -t * 0.12);
      vec2 p2 = p * 0.37 + vec2(-t * 0.14, t * 0.18);
      float c1 = abs(sin(p1.x * 3.1 + sin(p1.y * 2.7 + t)) + cos(p1.y * 3.3 + cos(p1.x * 2.5 - t)));
      float c2 = abs(sin(p2.x * 2.9 - cos(p2.y * 3.2 - t)) + cos(p2.y * 2.8 + sin(p2.x * 3.0 + t)));
      float net = pow(clamp(1.0 - min(c1, c2) * 0.52, 0.0, 1.0), 3.0);
      return net;
    }

    void main() {
      float x = vWorldPos.x;
      float z = vWorldPos.z;

      float cZ = getCoastZ(x);
      float slope = (getCoastZ(x + 0.6) - getCoastZ(x - 0.6)) / 1.2;
      float invGrad = 1.0 / sqrt(1.0 + slope * slope);

      // Gentle animated shoreline swash oscillation
      float swash = sin(x * 0.15 + uTime * 1.65) * 0.42 + sin(x * 0.34 - uTime * 2.15) * 0.20;
      float dist = (z - cZ) * invGrad + swash * 0.48;

      if (dist < -0.55) discard;

      // Depth-based Tiny Glade watercolor palette
      vec3 colSwash   = vec3(0.56, 0.90, 0.86); // shallow crystal aqua-mint
      vec3 colShallow = vec3(0.24, 0.77, 0.79); // bright turquoise shallows
      vec3 colMid     = vec3(0.13, 0.56, 0.69); // Mediterranean teal
      vec3 colDeep    = vec3(0.09, 0.36, 0.54); // serene offshore cerulean

      float t1 = smoothstep(0.0, 6.5, dist);
      float t2 = smoothstep(5.5, 28.0, dist);
      float t3 = smoothstep(24.0, 82.0, dist);

      vec3 waterCol = mix(colSwash, colShallow, t1);
      waterCol = mix(waterCol, colMid, t2);
      waterCol = mix(waterCol, colDeep, t3);

      // Soft hand-painted watercolor mottling
      float cloud = vnoise(vec2(x, z) * 0.065 + vec2(uTime * 0.04, 0.0));
      waterCol += (cloud - 0.5) * 0.045;

      // Nighttime moonlit shift
      vec3 nightCol = waterCol * vec3(0.26, 0.34, 0.52) + vec3(0.02, 0.05, 0.11);
      waterCol = mix(waterCol, nightCol, clamp(uNight, 0.0, 1.0));

      // Item 24: Chromatic Dual-Octave Water Caustics glowing over shallow & mid seabed!
      float caustMask = smoothstep(0.2, 3.0, dist) * (1.0 - smoothstep(26.0, 68.0, dist)) * uCausticsStrength;
      float caustR = causticsPattern(vec2(x + 0.14, z), uTime * 0.82);
      float caustG = causticsPattern(vec2(x, z), uTime * 0.82);
      float caustB = causticsPattern(vec2(x - 0.14, z + 0.10), uTime * 0.82);
      vec3 caustRgb = vec3(caustR * 0.62, caustG * 1.02, caustB * 0.96);
      vec3 caustTint = mix(vec3(0.75, 1.0, 0.95), vec3(0.24, 0.48, 0.74), uNight);
      waterCol += caustTint * caustRgb * caustMask * (0.38 * (1.0 - 0.50 * uNight));

      // Shore-lapping white foam bands pulsing toward coastZ(x)
      float edgeNoise = vnoise(vec2(x * 0.65 + uTime * 0.25, z * 0.65 - uTime * 0.2)) * 0.55;

      // 1) Frothy primary shoreline edge lip
      float shoreLip = (1.0 - smoothstep(-0.15, 1.45 + edgeNoise, dist)) * smoothstep(-0.55, -0.05, dist);

      // 2) Rhythmic incoming shore-parallel foam ribbons
      float waveSpace = dist * 0.22 + uTime * 0.44 + sin(x * 0.09) * 0.25 + edgeNoise * 0.35;
      float pulse = fract(waveSpace);
      float bandShape = smoothstep(0.04, 0.13, pulse) * (1.0 - smoothstep(0.16, 0.30, pulse));
      float bandEnvelope = smoothstep(0.4, 2.2, dist) * (1.0 - smoothstep(7.5, 16.5, dist));
      float waveBands = bandShape * bandEnvelope * (0.65 + 0.35 * edgeNoise);

      // 3) Subtle foam collars around wooden pier pilings / footprint in the water
      vec2 pd = uPierB - uPierA;
      float pLen2 = dot(pd, pd);
      float pLen = sqrt(pLen2);
      float pu = dot(vec2(x, z) - uPierA, pd) / pLen2;
      float pv = dot(vec2(x, z) - uPierA, vec2(-pd.y, pd.x)) / pLen;
      float pierFoam = 0.0;
      if (pu > 0.08 && pu < 1.05 && dist > 0.5) {
        float nearPilingU = abs(fract(pu * 5.0 + 0.5) - 0.5) / 5.0 * pLen;
        float nearPilingV = abs(abs(pv) - (uPierHW - 0.55));
        float pilingD = length(vec2(nearPilingU, nearPilingV));
        pierFoam = (1.0 - smoothstep(0.42, 1.25 + sin(uTime * 2.4 + pu * 9.0) * 0.15, pilingD)) * 0.55;
      }

      float totalFoam = clamp(shoreLip * 0.94 + waveBands * 0.82 + pierFoam, 0.0, 1.0);
      vec3 foamColor = mix(vec3(0.97, 0.99, 1.0), vec3(0.55, 0.66, 0.82), uNight * 0.78);

      // Multi-octave wave normal perturbation for sun/moon sparkle
      float nx =
        cos(x * 0.55 + z * 0.32 + uTime * 1.9) * 0.045 +
        cos(x * 1.25 - z * 0.88 - uTime * 2.6) * 0.028 +
        (vnoise(vec2(x * 1.6 + uTime * 0.9, z * 1.6 - uTime * 0.7)) - 0.5) * 0.05;
      float nz =
        sin(z * 0.62 - x * 0.28 + uTime * 1.7) * 0.045 +
        sin(z * 1.35 + x * 0.92 - uTime * 2.4) * 0.028;

      // Optional rain micro-ripples
      if (uRain > 0.01) {
        float rRip = sin(length(fract(vec2(x, z) * 0.45) - 0.5) * 26.0 - uTime * 9.0);
        nx += rRip * 0.035 * uRain;
        nz += rRip * 0.035 * uRain;
      }

      vec3 N = normalize(vec3(nx, 1.0, nz));
      vec3 V = normalize(cameraPosition - vWorldPos);
      vec3 L = normalize(uSunDir);
      vec3 H = normalize(L + V);

      float specBroad = pow(max(dot(N, H), 0.0), 42.0) * 0.32;
      float specGlint = pow(max(dot(N, H), 0.0), 220.0) * 1.35;
      float sparkleMask = smoothstep(0.8, 5.0, dist) * (1.0 - totalFoam * 0.85) * (1.0 - uRain * 0.35);
      vec3 sparkle = uSunColor * (specBroad + specGlint) * sparkleMask;

      // Item 22: Wave-crest emerald Subsurface Scattering when backlit by low sun/dusk!
      float waveSSS = pow(clamp(dot(-V, L) * 0.5 + 0.5, 0.0, 1.0), 3.0) * vWaveCrest;
      waterCol += vec3(0.18, 0.86, 0.74) * waveSSS * (0.34 * (1.0 - uNight * 0.65));

      // Item 23: Real Planar Water Reflection + Fresnel sky reflection sheen
      float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
      vec3 skySheen = mix(vec3(0.68, 0.90, 0.98), vec3(0.16, 0.25, 0.44), uNight);
      if (uPlanarEnabled > 0.5 && vReflectUv.w > 0.0) {
        vec2 rUv = vReflectUv.xy / vReflectUv.w + N.xz * 0.045;
        if (rUv.x > 0.005 && rUv.x < 0.995 && rUv.y > 0.005 && rUv.y < 0.995) {
          vec3 planarCol = texture2D(uPlanarTex, rUv).rgb;
          skySheen = mix(skySheen, planarCol, 0.78);
        }
      }
      waterCol = mix(waterCol, skySheen, clamp(fresnel * (0.34 + 0.18 * uPlanarEnabled), 0.0, 0.68));

      // Item 7: Storm whitecaps & lightning flash sheen across ocean waves
      float stormCaps = smoothstep(0.72, 0.98, vWaveCrest + edgeNoise * 0.25) * uStorm * 0.65;
      totalFoam = clamp(totalFoam + stormCaps, 0.0, 1.0);
      vec3 lightningFlashCol = vec3(0.78, 0.88, 1.0) * (uLightning * (0.28 + fresnel * 0.55));

      vec3 finalCol = mix(waterCol + sparkle + lightningFlashCol, foamColor, totalFoam);

      // Crystal transparency in shallows (revealing sculpted seabed & pebbles) -> richer offshore opacity
      float baseAlpha = mix(0.46, 0.86, smoothstep(0.0, 28.0, dist));
      float edgeFade = smoothstep(-0.55, 0.15, dist);
      float alpha = clamp(max(baseAlpha, totalFoam * 0.93) * edgeFade, 0.0, 0.95);

      gl_FragColor = vec4(finalCol, alpha);
    }
  `;

  const waterMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const oceanMesh = new THREE.Mesh(geo, waterMat);
  oceanMesh.name = 'oceanWaterSurface';
  oceanMesh.renderOrder = 2;
  group.add(oceanMesh);

  // Item 7 & 17: Coastal Wave-Crash Sea Spray GPU Particle System (along shoreline, pier pilings & offshore whitecaps!)
  const SPRAY_COUNT = 220;
  const sprayGeo = new THREE.BufferGeometry();
  const sprayPos = new Float32Array(SPRAY_COUNT * 3);
  const sprayMeta = [];
  let sSeed = 409211;
  const sRand = () => { sSeed = (sSeed * 16807) % 2147483647; return (sSeed - 1) / 2147483646; };
  for (let i = 0; i < SPRAY_COUNT; i++) {
    const onPier = i < 48;
    let bx, bz;
    if (onPier) {
      const u = 0.2 + sRand() * 0.85;
      const side = (i % 2 === 0 ? 1 : -1) * (PIER_HW - 0.3);
      const dx = PIER_B.x - PIER_A.x, dz = PIER_B.z - PIER_A.z;
      const len = Math.hypot(dx, dz);
      bx = PIER_A.x + dx * u + (-dz / len) * side;
      bz = PIER_A.z + dz * u + (dx / len) * side;
    } else {
      bx = 72 + sRand() * (WORLD_W - 86);
      bz = coastZ(bx) + 0.4 + sRand() * 3.8;
    }
    sprayPos[i * 3] = bx;
    sprayPos[i * 3 + 1] = 0.15;
    sprayPos[i * 3 + 2] = bz;
    sprayMeta.push({
      bx, bz,
      phase: sRand(),
      speed: 0.55 + sRand() * 0.75,
      lift: 0.9 + sRand() * 1.65,
      driftX: (sRand() - 0.35) * 1.8,
      driftZ: -0.6 - sRand() * 1.6,
    });
  }
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  const sprayMat = new THREE.PointsMaterial({
    color: 0xf4fbff,
    size: 1.15,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
  sprayPoints.name = 'coastal_sea_spray_particles';
  sprayPoints.frustumCulled = false;
  sprayPoints.renderOrder = 5;
  group.add(sprayPoints);

  // Item 6 & 25: Volumetric Drifting Sea & Horizon Mist Banks
  const seaMistBands = [];
  const mistMatBase = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0.18 },
      uMistCol: { value: new THREE.Color(0xdbeff8) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uOpacity;
      uniform vec3 uMistCol;
      varying vec2 vUv;
      void main() {
        float w1 = sin(vUv.x * 16.0 + uTime * 0.32) * 0.5 + 0.5;
        float w2 = cos(vUv.x * 27.0 - uTime * 0.24 + vUv.y * 4.0) * 0.5 + 0.5;
        float envY = smoothstep(0.0, 0.38, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
        float envX = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
        float alpha = envY * envX * (0.45 + 0.55 * w1 * w2) * uOpacity;
        gl_FragColor = vec4(uMistCol, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const [mz, my, mh, opScale] of [[318, 2.2, 6.5, 1.0], [336, 3.6, 10.5, 1.25]]) {
    const mMat = mistMatBase.clone();
    const mMesh = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_W + 90, mh, 16, 1), mMat);
    mMesh.position.set(WORLD_W * 0.5, my, mz);
    mMesh.renderOrder = 6;
    group.add(mMesh);
    seaMistBands.push({ mesh: mMesh, mat: mMat, opScale });
  }

  return { group, uniforms, oceanMesh, sprayPoints, sprayMeta, sprayMat, seaMistBands };
}

// ============================================================================
// LAYER 04 · ROADS, DIRT APRONS, CENTRAL PLAZA & FARM_PLOT (Smooth Watercolor Feather)
// ============================================================================
function buildLayer04RoadsPlaza(THREE, cobbleTex, dirtTex, stoneTex) {
  const group = new THREE.Group();
  group.name = 'layer04_roadsPlaza';

  const roadCobbleTex = cobbleTex.clone();
  roadCobbleTex.needsUpdate = true;
  roadCobbleTex.wrapS = THREE.RepeatWrapping;
  roadCobbleTex.wrapT = THREE.RepeatWrapping;

  const roadDirtTex = dirtTex.clone();
  roadDirtTex.needsUpdate = true;
  roadDirtTex.wrapS = THREE.RepeatWrapping;
  roadDirtTex.wrapT = THREE.RepeatWrapping;

  // Shared lighting uniforms kept synced in buildTerrainAndWater().update()
  const sharedAmbient = { value: new THREE.Color(0xfff8e7).multiplyScalar(0.95 / Math.PI) };
  const sharedSunColor = { value: new THREE.Color(0xfff2d2).multiplyScalar((1.55 * 0.761) / Math.PI) };
  const sharedNight = { value: 0 };
  const sharedPlazaCenter = { value: new THREE.Vector2(PLAZA.x, PLAZA.z) };
  const sharedPlazaR = { value: PLAZA.r };

  const glslNoiseLib = /* glsl */ `
    float hash21(vec2 p) {
      p = fract(p * vec2(123.34, 456.21));
      p += dot(p, p + 45.32);
      return fract(p.x * p.y);
    }

    float vnoise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      for (int i = 0; i < 4; i++) {
        v += a * vnoise(p);
        p = p * 2.03 + vec2(17.1, 31.7);
        a *= 0.5;
      }
      return v;
    }
  `;

  // --- 1. Raised Central Circular Cobblestone Plaza (Ultra-Soft Feathered Rim) ---
  const rings = 18;
  const segs = 72;
  const plazaOuterR = PLAZA.r + 3.2;
  const pPos = [];
  const pCol = [];
  const pAlpha = [];
  const pIdx = [];

  for (let ir = 0; ir <= rings; ir++) {
    const t = ir / rings;
    const rad = t * plazaOuterR;
    // Gentle crown (0.125) tapering to 0.098 at border, then flush to 0.058 under Layer 07 wall
    let y = 0.125 - Math.min(1.0, rad / PLAZA.r) * Math.min(1.0, rad / PLAZA.r) * 0.025;
    if (rad > PLAZA.r - 0.8) {
      y = lerp(0.10, 0.048, smoothstep(PLAZA.r - 0.8, plazaOuterR, rad));
    }

    // Subtle decorative pale-stone medallion rings around central fountain & outer perimeter
    const innerRing =
      smoothstep(8.7, 9.2, rad) * (1.0 - smoothstep(10.4, 10.9, rad)) +
      smoothstep(23.8, 24.3, rad) * (1.0 - smoothstep(25.4, 25.9, rad));
    const vAlpha = 1.0 - smoothstep(PLAZA.r - 1.6, plazaOuterR, rad);

    for (let is = 0; is <= segs; is++) {
      const ang = (is / segs) * Math.PI * 2;
      const cs = Math.cos(ang);
      const sn = Math.sin(ang);
      const wx = PLAZA.x + cs * rad;
      const wz = PLAZA.z + sn * rad;

      pPos.push(wx, y, wz);
      const tint = 0.99 + innerRing * 0.10;
      pCol.push(tint, tint * 0.99, tint * 0.96);
      pAlpha.push(vAlpha);
    }
  }

  const pStride = segs + 1;
  for (let ir = 0; ir < rings; ir++) {
    for (let is = 0; is < segs; is++) {
      const a = ir * pStride + is;
      const b = a + 1;
      const c = a + pStride;
      const d = c + 1;
      pIdx.push(a, b, c, b, d, c);
    }
  }

  const plazaGeo = new THREE.BufferGeometry();
  plazaGeo.setAttribute('position', new THREE.Float32BufferAttribute(pPos, 3));
  plazaGeo.setAttribute('color', new THREE.Float32BufferAttribute(pCol, 3));
  plazaGeo.setAttribute('aVertexAlpha', new THREE.Float32BufferAttribute(pAlpha, 1));
  plazaGeo.setIndex(pIdx);
  plazaGeo.computeVertexNormals();

  const plazaUniforms = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    uCobbleTex: { value: roadCobbleTex },
    uPlazaCenter: sharedPlazaCenter,
    uPlazaR: sharedPlazaR,
    uAmbient: sharedAmbient,
    uSunColor: sharedSunColor,
    uNight: sharedNight,
  };

  const plazaMat = new THREE.ShaderMaterial({
    uniforms: plazaUniforms,
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      attribute vec3 color;
      attribute float aVertexAlpha;
      varying vec2 vWorldXZ;
      varying vec3 vTint;
      varying float vVertexAlpha;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldXZ = wp.xz;
        vTint = color;
        vVertexAlpha = aVertexAlpha;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform sampler2D uCobbleTex;
      uniform vec2 uPlazaCenter;
      uniform float uPlazaR;
      uniform vec3 uAmbient;
      uniform vec3 uSunColor;
      uniform float uNight;
      varying vec2 vWorldXZ;
      varying vec3 vTint;
      varying float vVertexAlpha;

      ${glslNoiseLib}

      void main() {
        vec3 cobbleCol = texture2D(uCobbleTex, vWorldXZ * 0.14).rgb * vTint;
        float rad = length(vWorldXZ - uPlazaCenter);
        float edgeNoise = (fbm(vWorldXZ * 0.18) - 0.5) * 1.15;
        float fragAlpha = 1.0 - smoothstep(uPlazaR - 1.8, uPlazaR + 2.8, rad + edgeNoise);
        float alpha = fragAlpha * smoothstep(0.0, 0.35, vVertexAlpha);
        if (alpha <= 0.002) discard;

        vec3 litCol = cobbleCol * (uAmbient + uSunColor);
        gl_FragColor = vec4(litCol, alpha);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    fog: true,
  });

  const plazaMesh = new THREE.Mesh(plazaGeo, plazaMat);
  plazaMesh.name = 'centralPlaza';
  plazaMesh.renderOrder = 1;
  group.add(plazaMesh);

  // Decorative Flush Plaza Border Ring Blocks (72 dressed stone pavers + inner fountain ring pavers)
  const borderBlockGeo = new THREE.BoxGeometry(1.95, 0.16, 1.15);
  stoneTex.wrapS = THREE.RepeatWrapping;
  stoneTex.wrapT = THREE.RepeatWrapping;
  const borderMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.86,
    metalness: 0.02,
  });
  const outerCount = 72;
  const innerCount = 32;
  const ringBlocks = new THREE.InstancedMesh(borderBlockGeo, borderMat, outerCount + innerCount);
  ringBlocks.name = 'plazaBorderRing';
  ringBlocks.receiveShadow = true;
  ringBlocks.castShadow = false;

  const dummy = new THREE.Object3D();
  const bCol = new THREE.Color();
  const bRng = mulberry32(40404);
  let bi = 0;

  for (let i = 0; i < outerCount; i++) {
    const ang = (i / outerCount) * Math.PI * 2;
    const wx = PLAZA.x + Math.cos(ang) * (PLAZA.r - 0.35);
    const wz = PLAZA.z + Math.sin(ang) * (PLAZA.r - 0.35);
    // Flush threshold stones where roads pass through the ring wall openings
    let onRoad = false;
    for (const r of ROADS) {
      if (distToSegment(wx, wz, r.ax, r.az, r.bx, r.bz) < r.halfW + 0.2) {
        onRoad = true;
        break;
      }
    }
    dummy.position.set(wx, onRoad ? 0.04 : 0.08, wz);
    dummy.rotation.set(0, -ang + Math.PI * 0.5, 0);
    dummy.scale.set(1.06, onRoad ? 0.45 : 0.92, 1.0);
    dummy.updateMatrix();
    ringBlocks.setMatrixAt(bi, dummy.matrix);
    const warm = 0.90 + bRng() * 0.14;
    bCol.setRGB(warm, warm * 0.95, warm * 0.88);
    ringBlocks.setColorAt(bi, bCol);
    bi++;
  }

  for (let i = 0; i < innerCount; i++) {
    const ang = (i / innerCount) * Math.PI * 2;
    const rad = 9.4;
    dummy.position.set(PLAZA.x + Math.cos(ang) * rad, 0.08, PLAZA.z + Math.sin(ang) * rad);
    dummy.rotation.set(0, -ang + Math.PI * 0.5, 0);
    dummy.scale.set(0.92, 0.95, 0.82);
    dummy.updateMatrix();
    ringBlocks.setMatrixAt(bi, dummy.matrix);
    const warm = 0.94 + bRng() * 0.10;
    bCol.setRGB(warm, warm * 0.96, warm * 0.90);
    ringBlocks.setColorAt(bi, bCol);
    bi++;
  }
  ringBlocks.instanceMatrix.needsUpdate = true;
  if (ringBlocks.instanceColor) ringBlocks.instanceColor.needsUpdate = true;
  group.add(ringBlocks);

  // --- 2. Unified Ultra-Smooth Feathered SDF Road & Dirt-Apron Surface (GLSL + Vertex Alpha Blend) ---
  // Expanded to cover bottom-left Open-Air Cinema camp yard (68, 294, rx:31, rz:24 -> z up to ~324)
  // NOTE: `amphitheater` has no DIRT_APRONS entry so it stays lush meadow grass naturally.
  const rMinX = 24;
  const rMaxX = 460;
  const rMinZ = 34;
  const rMaxZ = 330;
  const rStep = 1.5;

  const rCols = Math.ceil((rMaxX - rMinX) / rStep);
  const rRows = Math.ceil((rMaxZ - rMinZ) / rStep);
  const rStride = rCols + 1;
  const rVCount = (rCols + 1) * (rRows + 1);

  const sdfGrid = new Float32Array(rVCount);
  const apronDirtGrid = new Float32Array(rVCount);
  const plazaDistGrid = new Float32Array(rVCount);
  const vertIndexMap = new Int32Array(rVCount).fill(-1);

  const roadPos = [];
  const roadSdfAttr = [];
  const roadApronAttr = [];
  const roadAlphaAttr = [];
  const roadIndices = [];

  function smin(a, b, k) {
    const h = clamp(0.5 + (0.5 * (b - a)) / k, 0.0, 1.0);
    return lerp(b, a, h) - k * h * (1.0 - h);
  }

  function ellipseSdf(px, pz, cx, cz, rx, rz) {
    const nx = (px - cx) / rx;
    const nz = (pz - cz) / rz;
    const k0 = Math.hypot(nx, nz);
    if (k0 < 1e-6) return -Math.min(rx, rz);
    const k1 = Math.hypot(nx / rx, nz / rz);
    return (k0 * (k0 - 1.0)) / (k1 || 1e-6);
  }

  function roadAndApronUnionSDF(x, z) {
    let best = 1e6;
    for (let i = 0; i < ROADS.length; i++) {
      const r = ROADS[i];
      const d = distToSegment(x, z, r.ax, r.az, r.bx, r.bz) - r.halfW;
      best = i === 0 ? d : smin(best, d, 2.8);
    }
    for (let i = 0; i < DIRT_APRONS.length; i++) {
      const a = DIRT_APRONS[i];
      const d = ellipseSdf(x, z, a.x, a.z, a.rx, a.rz);
      best = smin(best, d, 3.6);
    }
    return best;
  }

  function computeApronDirtMask(x, z) {
    let mask = 0;
    for (let i = 0; i < DIRT_APRONS.length; i++) {
      const a = DIRT_APRONS[i];
      const eDist = Math.hypot((x - a.x) / a.rx, (z - a.z) / a.rz);
      // 1.0 across full dirt yard, softly relaxing over outer halo so approach roads blend naturally
      const m = 1.0 - smoothstep(0.85, 1.95, eDist);
      if (m > mask) mask = m;
    }
    return mask;
  }

  for (let iz = 0; iz <= rRows; iz++) {
    const z = rMinZ + iz * rStep;
    for (let ix = 0; ix <= rCols; ix++) {
      const x = rMinX + ix * rStep;
      const gIdx = iz * rStride + ix;
      sdfGrid[gIdx] = roadAndApronUnionSDF(x, z);
      apronDirtGrid[gIdx] = computeApronDirtMask(x, z);
      plazaDistGrid[gIdx] = Math.hypot(x - PLAZA.x, z - PLAZA.z);
    }
  }

  function ensureRoadVertex(gIdx, ix, iz) {
    let vi = vertIndexMap[gIdx];
    if (vi !== -1) return vi;

    const x = rMinX + ix * rStep;
    const z = rMinZ + iz * rStep;
    const sdf = sdfGrid[gIdx];
    const apron = apronDirtGrid[gIdx];
    // Stay strictly above flat Layer 01 ground (y = 0) so watercolor alpha feather finishes cleanly
    const crown = (1.0 - smoothstep(-5.0, 0.8, sdf)) * 0.025;
    const y = 0.045 + crown;

    // Wide smooth vertex-alpha falloff: 4.8u on roads, 6.0u on DIRT_APRONS
    // Also fade road out smoothly where meandering rivers pass beneath the 4 arched footbridges!
    const featherInner = lerp(-2.6, -2.8, apron);
    const featherOuter = lerp(2.2, 3.2, apron);
    const rivClear = smoothstep(-0.2, 1.45, distToRiver(x, z).dist);
    const vAlpha = (1.0 - smoothstep(featherInner, featherOuter, sdf)) * rivClear;

    vi = roadPos.length / 3;
    vertIndexMap[gIdx] = vi;
    roadPos.push(x, y, z);
    roadSdfAttr.push(sdf);
    roadApronAttr.push(apron);
    roadAlphaAttr.push(vAlpha);
    return vi;
  }

  // Keep triangles well past featherOuter (3.2) + noise amplitude so ZERO harsh cut lines ever show
  const sdfCullCutoff = 5.4;
  for (let iz = 0; iz < rRows; iz++) {
    for (let ix = 0; ix < rCols; ix++) {
      const a = iz * rStride + ix;
      const b = a + 1;
      const c = a + rStride;
      const d = c + 1;

      const minSdf = Math.min(sdfGrid[a], sdfGrid[b], sdfGrid[c], sdfGrid[d]);
      if (minSdf > sdfCullCutoff) continue;

      // Tuck seamlessly underneath central plaza's feathered rim (carve only inside r = PLAZA.r - 4)
      if (
        plazaDistGrid[a] < PLAZA.r - 4.0 &&
        plazaDistGrid[b] < PLAZA.r - 4.0 &&
        plazaDistGrid[c] < PLAZA.r - 4.0 &&
        plazaDistGrid[d] < PLAZA.r - 4.0
      ) {
        continue;
      }

      if (Math.min(sdfGrid[a], sdfGrid[c], sdfGrid[b]) <= sdfCullCutoff) {
        roadIndices.push(
          ensureRoadVertex(a, ix, iz),
          ensureRoadVertex(c, ix, iz + 1),
          ensureRoadVertex(b, ix + 1, iz)
        );
      }
      if (Math.min(sdfGrid[b], sdfGrid[c], sdfGrid[d]) <= sdfCullCutoff) {
        roadIndices.push(
          ensureRoadVertex(b, ix + 1, iz),
          ensureRoadVertex(c, ix, iz + 1),
          ensureRoadVertex(d, ix + 1, iz + 1)
        );
      }
    }
  }

  const roadGeo = new THREE.BufferGeometry();
  roadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
  roadGeo.setAttribute('aRoadSdf', new THREE.Float32BufferAttribute(roadSdfAttr, 1));
  roadGeo.setAttribute('aApronDirt', new THREE.Float32BufferAttribute(roadApronAttr, 1));
  roadGeo.setAttribute('aVertexAlpha', new THREE.Float32BufferAttribute(roadAlphaAttr, 1));
  roadGeo.setIndex(roadIndices);
  roadGeo.computeVertexNormals();

  const roadUniforms = {
    ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    uCobbleTex: { value: roadCobbleTex },
    uDirtTex: { value: roadDirtTex },
    uPlazaCenter: sharedPlazaCenter,
    uPlazaR: sharedPlazaR,
    uAmbient: sharedAmbient,
    uSunColor: sharedSunColor,
    uNight: sharedNight,
  };

  const roadMat = new THREE.ShaderMaterial({
    uniforms: roadUniforms,
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      attribute float aRoadSdf;
      attribute float aApronDirt;
      attribute float aVertexAlpha;
      varying vec2 vWorldXZ;
      varying float vRoadSdf;
      varying float vApronDirt;
      varying float vVertexAlpha;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldXZ = wp.xz;
        vRoadSdf = aRoadSdf;
        vApronDirt = aApronDirt;
        vVertexAlpha = aVertexAlpha;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform sampler2D uCobbleTex;
      uniform sampler2D uDirtTex;
      uniform vec2 uPlazaCenter;
      uniform float uPlazaR;
      uniform vec3 uAmbient;
      uniform vec3 uSunColor;
      uniform float uNight;

      varying vec2 vWorldXZ;
      varying float vRoadSdf;
      varying float vApronDirt;
      varying float vVertexAlpha;

      ${glslNoiseLib}

      void main() {
        // Ultra-smooth 4.5u..6.0u feathered watercolor dissolve into meadow grass underneath
        float apronBlend = clamp(vApronDirt, 0.0, 1.0);
        float innerEdge = mix(-2.6, -2.8, apronBlend);
        float outerEdge = mix(2.2, 3.2, apronBlend);
        float edgeNoise = (fbm(vWorldXZ * 0.14) - 0.35) * 1.55;
        float sdfAlpha = 1.0 - smoothstep(innerEdge, outerEdge, vRoadSdf + edgeNoise);
        // Multiply by smooth vertex-alpha envelope so outer mesh boundary is guaranteed invisible
        float edgeAlpha = sdfAlpha * smoothstep(0.0, 0.32, vVertexAlpha);
        edgeAlpha = smoothstep(0.0, 1.0, edgeAlpha);
        if (edgeAlpha <= 0.002) discard;

        vec2 worldUV = vWorldXZ * 0.14;
        vec3 cobbleCol = texture2D(uCobbleTex, worldUV).rgb;
        vec3 dirtCol = texture2D(uDirtTex, worldUV).rgb;

        // Subtle broad watercolor wash on dirt roads/yards to avoid visible tiling
        float macroWash = (fbm(vWorldXZ * 0.035 + vec2(11.4, 7.2)) - 0.47) * 0.14;
        vec3 warmDirt = dirtCol * (1.0 + macroWash) * vec3(1.03, 0.99, 0.94);

        // Gradual organic cobblestone -> dirt transition over ~32 world units,
        // suppressed smoothly across DIRT_APRONS so Blacksmith/Camp/Farm yards stay pure warm dirt
        float plazaDist = length(vWorldXZ - uPlazaCenter);
        float cobbleMix = smoothstep(58.0, 26.0, plazaDist + fbm(vWorldXZ * 0.09) * 8.5);
        cobbleMix *= (1.0 - apronBlend);

        vec3 surfaceCol = mix(warmDirt, cobbleCol, cobbleMix);

        // Very gentle worn-edge grounding tint where path melts into meadow grass
        float edgeTint = smoothstep(innerEdge, outerEdge * 0.85, vRoadSdf);
        surfaceCol *= mix(1.0, 0.93, edgeTint * 0.45);

        vec3 litCol = surfaceCol * (uAmbient + uSunColor);
        gl_FragColor = vec4(litCol, edgeAlpha);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    fog: true,
  });

  const roadsMesh = new THREE.Mesh(roadGeo, roadMat);
  roadsMesh.name = 'roadsUnifiedMesh';
  roadsMesh.renderOrder = 0;
  group.add(roadsMesh);

  // --- 2B. Bottom-Exit L-Shaped Mechanic Workshop Driveway (GARAGE_RACE_ROAD) ---
  const raceGroup = new THREE.Group();
  raceGroup.name = 'garageRaceRoad';

  const rrHalfW = GARAGE_RACE_ROAD.halfW; // 5.4
  const rrMinX = GARAGE_RACE_ROAD.southAx - rrHalfW - 4.0; // ~452.6
  const rrMaxX = GARAGE_RACE_ROAD.bx + 2.0;                // 528.0
  const rrMinZ = GARAGE_RACE_ROAD.southAz - 2.0;           // 124.0
  const rrMaxZ = GARAGE_RACE_ROAD.az + rrHalfW + 4.0;      // ~153.4
  const rrW = rrMaxX - rrMinX;
  const rrD = rrMaxZ - rrMinZ;

  const raceGeo = new THREE.PlaneGeometry(rrW, rrD, 36, 20);
  raceGeo.rotateX(-Math.PI * 0.5);

  const raceMat = new THREE.ShaderMaterial({
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uSouthX: { value: GARAGE_RACE_ROAD.southAx },
      uSouthZ0: { value: GARAGE_RACE_ROAD.southAz },
      uEastZ: { value: GARAGE_RACE_ROAD.az },
      uEastX1: { value: GARAGE_RACE_ROAD.bx },
      uHalfW: { value: rrHalfW },
      uTurnR: { value: 8.0 },
      uAmbient: sharedAmbient,
      uSunColor: sharedSunColor,
      uNight: sharedNight,
    },
    vertexShader: /* glsl */ `
      #include <fog_pars_vertex>
      varying vec2 vWorldXZ;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldXZ = wp.xz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      #include <fog_pars_fragment>
      uniform float uSouthX;
      uniform float uSouthZ0;
      uniform float uEastZ;
      uniform float uEastX1;
      uniform float uHalfW;
      uniform float uTurnR;
      uniform vec3 uAmbient;
      uniform vec3 uSunColor;
      uniform float uNight;
      varying vec2 vWorldXZ;

      ${glslNoiseLib}

      // Smooth L-shaped centerline distance & arc length (South exit -> quarter-arc -> East)
      vec2 evalGarageRoad(vec2 p) {
        float cx = uSouthX + uTurnR;
        float cz = uEastZ - uTurnR;
        float arcLen = 1.5707963 * uTurnR;
        float seg1Len = cz - uSouthZ0;

        if (p.x <= cx && p.y <= cz) {
          float s = clamp(p.y - uSouthZ0, 0.0, seg1Len);
          return vec2(length(p - vec2(uSouthX, uSouthZ0 + s)), s);
        }
        if (p.x >= cx && p.y >= cz) {
          float s = clamp(p.x - cx, 0.0, uEastX1 - cx);
          return vec2(length(p - vec2(cx + s, uEastZ)), seg1Len + arcLen + s);
        }
        if (p.x < cx && p.y > cz) {
          vec2 d = p - vec2(cx, cz);
          float rad = length(d);
          float ang = atan(d.y, d.x);
          if (ang < 0.0) ang += 6.2831853;
          float u = clamp((3.14159265 - ang) / 1.5707963, 0.0, 1.0);
          return vec2(abs(rad - uTurnR), seg1Len + u * arcLen);
        }
        float dA = length(p - vec2(uSouthX, cz));
        float dB = length(p - vec2(cx, uEastZ));
        return dA < dB ? vec2(dA, seg1Len) : vec2(dB, seg1Len + arcLen);
      }

      void main() {
        vec2 gr = evalGarageRoad(vWorldXZ);
        float d = gr.x;
        float sArc = gr.y;

        // Soft feathered meadow shoulders outside the clean stone curbs
        float shoulderNoise = (fbm(vWorldXZ * 0.25) - 0.5) * 0.45;
        float edgeAlpha = 1.0 - smoothstep(uHalfW - 0.05, uHalfW + 2.35, d + shoulderNoise);
        float northFade = smoothstep(uSouthZ0 - 0.5, uSouthZ0 + 2.2, vWorldXZ.y);
        float alpha = edgeAlpha * northFade;
        if (alpha <= 0.002) discard;

        // Clean dark slate stone-asphalt with fine aggregate grit
        float grit = vnoise(vWorldXZ * 4.5) * 0.05 + vnoise(vWorldXZ * 13.0) * 0.028;
        float macro = (fbm(vWorldXZ * 0.11) - 0.5) * 0.055;
        vec3 asphalt = vec3(0.28, 0.30, 0.33) + grit + macro;

        // Subtle dual tire wear bands
        float wear = exp(-pow((d - 1.95) / 0.85, 2.0));
        asphalt *= mix(1.0, 0.88, wear * 0.45 * smoothstep(2.0, 10.0, sArc));

        // Soft warm gravel shoulder band transitioning smoothly outside stone curbs
        float gravelMask = smoothstep(uHalfW - 0.30, uHalfW + 0.55, d);
        vec3 gravel = vec3(0.58, 0.54, 0.47) + grit * 0.75;
        vec3 col = mix(asphalt, gravel, gravelMask);

        // Subtle pale shoulder edge lines & dashed cream-white center lane line
        float paintFade = 0.84 - 0.12 * vnoise(vWorldXZ * 2.1);
        float edgeLine = (1.0 - smoothstep(0.10, 0.19, abs(d - (uHalfW - 0.72)))) * smoothstep(2.8, 5.2, sArc) * 0.65;
        float dashPhase = fract(sArc * 0.125); // 8u period -> ~3.8u dash, ~4.2u gap
        float dashOn = smoothstep(4.0, 6.0, sArc) * smoothstep(0.04, 0.08, dashPhase) * (1.0 - smoothstep(0.46, 0.50, dashPhase));
        float centerLine = (1.0 - smoothstep(0.10, 0.18, d)) * dashOn * 0.78;

        vec3 paintCol = vec3(0.93, 0.91, 0.86);
        float totalPaint = clamp(max(edgeLine, centerLine), 0.0, 1.0) * paintFade;
        col = mix(col, paintCol, totalPaint);

        vec3 litCol = col * (uAmbient + uSunColor * 1.04);
        gl_FragColor = vec4(litCol, alpha);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    fog: true,
  });

  const raceRoadMesh = new THREE.Mesh(raceGeo, raceMat);
  raceRoadMesh.position.set(rrMinX + rrW * 0.5, 0.056, rrMinZ + rrD * 0.5);
  raceRoadMesh.name = 'garageRaceAsphalt';
  raceRoadMesh.renderOrder = 1;
  raceGroup.add(raceRoadMesh);

  // Clean dressed stone curbing running smoothly along both sides of the L-shaped driveway (no F1 red/white curbs!)
  const curbSamples = [];
  const sxRoad = GARAGE_RACE_ROAD.southAx; // 462
  const ezRoad = GARAGE_RACE_ROAD.az;      // 144
  const turnR = 8.0;
  const arcCx = sxRoad + turnR;            // 470
  const arcCz = ezRoad - turnR;            // 136
  // South straight exit just outside garage south wall (z: 129.4 .. 136)
  for (let z = 129.4; z <= arcCz; z += 1.65) {
    curbSamples.push({ x: sxRoad, z, nx: 1, nz: 0, tx: 0, tz: 1 });
  }
  // Smooth quarter-circle bend from South (+Z) to East (+X)
  const arcSegs = 9;
  for (let i = 1; i <= arcSegs; i++) {
    const u = i / arcSegs;
    const ang = Math.PI - u * (Math.PI * 0.5); // PI -> PI/2
    const cx = arcCx + Math.cos(ang) * turnR;
    const cz = arcCz + Math.sin(ang) * turnR;
    curbSamples.push({
      x: cx,
      z: cz,
      nx: -Math.cos(ang), // inward toward (arcCx, arcCz)
      nz: -Math.sin(ang),
      tx: -Math.sin(ang),
      tz: Math.cos(ang),
    });
  }
  // East straight run (x: 472 .. 524)
  for (let x = arcCx + 1.9; x <= 524.0; x += 1.95) {
    curbSamples.push({ x, z: ezRoad, nx: 0, nz: -1, tx: 1, tz: 0 });
  }

  const curbBlockGeo = new THREE.BoxGeometry(1.75, 0.17, 0.68);
  const stoneCurbMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    roughness: 0.86,
    metalness: 0.02,
  });
  const curbBlocks = [];
  const curbRng = mulberry32(462144);
  for (const side of [-1, 1]) {
    for (let i = 0; i < curbSamples.length; i++) {
      const sp = curbSamples[i];
      const offset = side * (rrHalfW + 0.06);
      const bx = sp.x + sp.nx * offset;
      const bz = sp.z + sp.nz * offset;
      // Check tight inner curve spacing so blocks don't stack
      if (side > 0 && i > 0) {
        const prev = curbSamples[i - 1];
        const px = prev.x + prev.nx * offset;
        const pz = prev.z + prev.nz * offset;
        if (Math.hypot(bx - px, bz - pz) < 0.85) continue;
      }
      const lenScale = side > 0 && sp.x < arcCx + 1 && sp.z > arcCz ? 0.56 : 1.05;
      curbBlocks.push({
        x: bx,
        z: bz,
        ry: -Math.atan2(sp.tz, sp.tx),
        lenScale,
        shade: 0.88 + curbRng() * 0.14,
      });
    }
  }
  const curbsInst = new THREE.InstancedMesh(curbBlockGeo, stoneCurbMat, curbBlocks.length);
  curbsInst.name = 'garageStoneCurbs';
  curbsInst.receiveShadow = true;
  curbsInst.castShadow = true;
  const cDummy = new THREE.Object3D();
  const cTone = new THREE.Color();
  for (let i = 0; i < curbBlocks.length; i++) {
    const cb = curbBlocks[i];
    cDummy.position.set(cb.x, 0.08, cb.z);
    cDummy.rotation.set(0, cb.ry, 0);
    cDummy.scale.set(cb.lenScale, 0.92 + (i % 3) * 0.06, 1.0);
    cDummy.updateMatrix();
    curbsInst.setMatrixAt(i, cDummy.matrix);
    cTone.setRGB(cb.shade, cb.shade * 0.97, cb.shade * 0.92);
    curbsInst.setColorAt(i, cTone);
  }
  curbsInst.instanceMatrix.needsUpdate = true;
  if (curbsInst.instanceColor) curbsInst.instanceColor.needsUpdate = true;
  raceGroup.add(curbsInst);

  group.add(raceGroup);

  // --- 3. 4 Arched Cobblestone-and-Timber Tiny Glade Footbridges (BRIDGES) ---
  // Matches exact elevation `getTownWalkHeight(x, z) = 0.06 + archH * cos(u * PI / 2)`!
  const bridgesGroup = new THREE.Group();
  bridgesGroup.name = 'tinyGladeFootbridges';

  const brCobbleMat = new THREE.MeshStandardMaterial({
    map: roadCobbleTex,
    roughness: 0.88,
    metalness: 0.02,
  });
  const brStoneMat = new THREE.MeshStandardMaterial({
    map: stoneTex,
    color: 0xd8d0c2,
    roughness: 0.86,
    metalness: 0.02,
  });
  const brCapMat = new THREE.MeshStandardMaterial({
    color: 0xe2dacb,
    roughness: 0.82,
    metalness: 0.02,
  });
  const brWoodTex = makeWoodPlankTex('#7a593a');
  const brWoodMat = new THREE.MeshStandardMaterial({
    map: brWoodTex,
    roughness: 0.86,
    metalness: 0.02,
  });
  const brIronMat = new THREE.MeshStandardMaterial({
    color: 0x3b3835,
    roughness: 0.58,
    metalness: 0.62,
  });
  const bridgeLanternMats = [];

  for (const br of BRIDGES) {
    const bg = new THREE.Group();
    bg.name = br.id;
    bg.position.set(br.x, 0, br.z);
    // Exact inverse of config.js getBridgeAt (cos(-angle), sin(-angle))
    bg.rotation.y = -br.angle;

    const halfL = br.len * 0.5;
    const hw = br.halfW;
    const deckSegs = 16;
    const deckThick = 0.34;

    const archTopY = (lx) => {
      const u = clamp(lx / halfL, -1, 1);
      return 0.06 + br.archH * Math.cos(u * Math.PI * 0.5);
    };

    // Walkable curved deck strip + arched underside vault (one solid continuous mesh)
    const dPos = [];
    const dUv = [];
    const dIdx = [];
    const vaultBottom = (lx) => {
      const u = clamp(lx / halfL, -1, 1);
      const abutmentDrop = Math.pow(Math.abs(u), 2.2) * 0.92;
      return archTopY(lx) - deckThick - abutmentDrop;
    };

    // Build top surface (0..deckSegs) & bottom arch soffit
    for (let i = 0; i <= deckSegs; i++) {
      const u = i / deckSegs;
      const lx = lerp(-halfL, halfL, u);
      const ty = archTopY(lx);
      const by = vaultBottom(lx);
      // 0: top -hw, 1: top +hw, 2: bot -hw, 3: bot +hw
      dPos.push(
        lx, ty, -hw,
        lx, ty,  hw,
        lx, by, -hw,
        lx, by,  hw
      );
      dUv.push(
        u * 2.4, 0,
        u * 2.4, 2.0,
        u * 2.4, 0,
        u * 2.4, 0.55
      );
    }
    for (let i = 0; i < deckSegs; i++) {
      const o = i * 4;
      const n = o + 4;
      // Top deck face (+Y)
      dIdx.push(o + 0, o + 1, n + 0, o + 1, n + 1, n + 0);
      // Bottom soffit face (-Y)
      dIdx.push(o + 2, n + 2, o + 3, o + 3, n + 2, n + 3);
      // Front side wall (-hw)
      dIdx.push(o + 0, n + 0, o + 2, o + 2, n + 0, n + 2);
      // Back side wall (+hw)
      dIdx.push(o + 1, o + 3, n + 1, o + 3, n + 3, n + 1);
    }
    // End abutment caps
    dIdx.push(0, 2, 1, 1, 2, 3);
    const eOff = deckSegs * 4;
    dIdx.push(eOff + 0, eOff + 1, eOff + 2, eOff + 1, eOff + 3, eOff + 2);

    const bridgeBodyGeo = new THREE.BufferGeometry();
    bridgeBodyGeo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
    bridgeBodyGeo.setAttribute('uv', new THREE.Float32BufferAttribute(dUv, 2));
    bridgeBodyGeo.setIndex(dIdx);
    bridgeBodyGeo.computeVertexNormals();

    const deckMesh = new THREE.Mesh(bridgeBodyGeo, brCobbleMat);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    bg.add(deckMesh);

    // Subtle timber cross-slat runners flush atop the cobblestone arch for handcrafted warmth
    for (let i = 1; i < 8; i++) {
      const u = (i / 8) * 2 - 1;
      const lx = u * (halfL - 0.5);
      const y = archTopY(lx);
      const slope = -br.archH * (Math.PI * 0.5 / halfL) * Math.sin(u * Math.PI * 0.5);
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, hw * 1.82), brWoodMat);
      slat.position.set(lx, y + 0.015, 0);
      slat.rotation.z = Math.atan(slope);
      slat.receiveShadow = true;
      bg.add(slat);
    }

    // Center stone keystone arch ornaments on both exterior sides + low stone parapets
    const keystone = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.44, 0.24), brCapMat);
    for (const side of [-1, 1]) {
      const ks = keystone.clone();
      ks.position.set(0, archTopY(0) - 0.14, side * (hw + 0.04));
      ks.castShadow = true;
      bg.add(ks);

      // Curved low stone parapet wall hugging both edges
      const railZ = side * (hw - 0.30);
      const parSegs = 10;
      for (let i = 0; i < parSegs; i++) {
        const lx0 = lerp(-halfL + 0.35, halfL - 0.35, i / parSegs);
        const lx1 = lerp(-halfL + 0.35, halfL - 0.35, (i + 1) / parSegs);
        const midX = (lx0 + lx1) * 0.5;
        const y0 = archTopY(lx0);
        const y1 = archTopY(lx1);
        const segLen = Math.hypot(lx1 - lx0, y1 - y0) + 0.08;
        const tilt = Math.atan2(y1 - y0, lx1 - lx0);

        const wallBlk = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.56, 0.54), brStoneMat);
        wallBlk.position.set(midX, (y0 + y1) * 0.5 + 0.26, railZ);
        wallBlk.rotation.z = tilt;
        wallBlk.castShadow = true;
        wallBlk.receiveShadow = true;
        bg.add(wallBlk);

        const capBlk = new THREE.Mesh(new THREE.BoxGeometry(segLen + 0.04, 0.13, 0.66), brCapMat);
        capBlk.position.set(midX, (y0 + y1) * 0.5 + 0.59, railZ);
        capBlk.rotation.z = tilt;
        capBlk.castShadow = true;
        capBlk.receiveShadow = true;
        bg.add(capBlk);
      }

      // Warm timber handrail beam hovering slightly above the low stone parapet for Tiny Glade charm
      const railPts = [];
      for (let i = 0; i <= 10; i++) {
        const lx = lerp(-halfL + 0.32, halfL - 0.32, i / 10);
        railPts.push(new THREE.Vector3(lx, archTopY(lx) + 0.88, railZ));
      }
      const railTube = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 16, 0.085, 6, false),
        brWoodMat
      );
      railTube.castShadow = true;
      bg.add(railTube);

      // Corner stone-and-timber end posts (+ subtle glowing lantern finials!)
      for (const endSide of [-1, 1]) {
        const px = endSide * (halfL - 0.28);
        const py = archTopY(px);
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.16, 0.76), brStoneMat);
        post.position.set(px, py + 0.52, railZ);
        post.castShadow = true;
        post.receiveShadow = true;
        bg.add(post);

        const postCap = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.92), brCapMat);
        postCap.position.set(px, py + 1.16, railZ);
        postCap.castShadow = true;
        bg.add(postCap);

        // Mini iron-capped lantern finial on the south-facing front posts for cozy night glow
        if (side > 0) {
          const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.16, 6), brIronMat);
          base.position.set(px, py + 1.32, railZ);
          bg.add(base);
          const bulbMat = new THREE.MeshStandardMaterial({
            color: 0xffebb8,
            emissive: new THREE.Color(0xffb44a),
            emissiveIntensity: 0.48,
            roughness: 0.32,
          });
          bridgeLanternMats.push(bulbMat);
          const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.22, 6), bulbMat);
          bulb.position.set(px, py + 1.50, railZ);
          bg.add(bulb);
          const hat = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.16, 6), brIronMat);
          hat.position.set(px, py + 1.67, railZ);
          bg.add(hat);
        }
      }

      // 2 short vertical timber rail pegs resting along parapet coping
      for (const pegX of [-halfL * 0.36, halfL * 0.36]) {
        const peg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), brWoodMat);
        peg.position.set(pegX, archTopY(pegX) + 0.72, railZ);
        bg.add(peg);
      }
    }

    bridgesGroup.add(bg);
  }
  mergeStaticGroupByMaterial(THREE, bridgesGroup);
  group.add(bridgesGroup);

  return { group, uniforms: roadUniforms, bridgeLanternMats };
}

// ============================================================================
// LAYER 05A · PUSHED-BACK WATERFALL CLIFF & 3-LOBED STONE BASIN (100% Dry!)
// ============================================================================
function sampleLagoonRimPoints(step = 0.85, minSpacing = 3.2) {
  const raw = [];
  for (let x = 98; x <= 206; x += step) {
    for (let z = 20; z <= 62; z += step) {
      const f = lagoonSignedField(x, z);
      const fx = lagoonSignedField(x + step, z);
      const fz = lagoonSignedField(x, z + step);
      if ((f <= 0) !== (fx <= 0)) {
        const t = f / (f - fx || 1e-6);
        raw.push({ x: x + t * step, z });
      }
      if ((f <= 0) !== (fz <= 0)) {
        const t = f / (f - fz || 1e-6);
        raw.push({ x, z: z + t * step });
      }
    }
  }
  // Spatial blue-noise thinning along the exact lagoonSignedField == 0 contour
  const eps = 0.35;
  const chosen = [];
  for (const p of raw) {
    let ok = true;
    for (const q of chosen) {
      if (Math.hypot(p.x - q.x, p.z - q.z) < minSpacing) {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    const gx = lagoonSignedField(p.x + eps, p.z) - lagoonSignedField(p.x - eps, p.z);
    const gz = lagoonSignedField(p.x, p.z + eps) - lagoonSignedField(p.x, p.z - eps);
    const gl = Math.hypot(gx, gz) || 1;
    chosen.push({ x: p.x, z: p.z, nx: gx / gl, nz: gz / gl });
  }
  return chosen;
}

function buildLayer05aWaterfallDry(THREE) {
  const group = new THREE.Group();
  group.name = 'layer05a_waterfallDry';

  const cx = WATERFALL.x;                // 166
  const cz = WATERFALL.z;                // 11 (pushed tightly behind north cove shoreline z ~ 25)
  const entryX = WATERFALL.swimEntryX;   // 166
  const entryZ = WATERFALL.swimEntryZ;   // 58 (shoreline z ~ 53.7)
  const benchX = 184.0;
  const benchZ = 60.0;

  const rockMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.89,
    metalness: 0.02,
  });

  // --- 1. Dry Recessed Asymmetric 4-Lobed Basin sculpted by lagoonSignedField(x, z) ---
  const bMinX = 96;
  const bMaxX = 206;
  const bMinZ = 18;
  const bMaxZ = 64;
  const bStep = 1.05;
  const bCols = Math.ceil((bMaxX - bMinX) / bStep);
  const bRows = Math.ceil((bMaxZ - bMinZ) / bStep);
  const bStride = bCols + 1;
  const bVCount = (bCols + 1) * (bRows + 1);

  const bField = new Float32Array(bVCount);
  const bVertMap = new Int32Array(bVCount).fill(-1);
  const bPos = [];
  const bCol = [];
  const bIdx = [];

  for (let iz = 0; iz <= bRows; iz++) {
    const z = bMinZ + iz * bStep;
    for (let ix = 0; ix <= bCols; ix++) {
      const x = bMinX + ix * bStep;
      bField[iz * bStride + ix] = lagoonSignedField(x, z);
    }
  }

  function ensureBasinVert(gIdx, ix, iz) {
    let vi = bVertMap[gIdx];
    if (vi !== -1) return vi;

    const x = bMinX + ix * bStep;
    const z = bMinZ + iz * bStep;
    const f = bField[gIdx];

    // Welcoming gentle sandy-pebble entry ramp at (swimEntryX, swimEntryZ)
    const entryDist = Math.hypot((x - entryX) / 5.4, (z - (entryZ - 3.6)) / 5.0);
    const entryRamp = 1.0 - smoothstep(0.25, 1.15, entryDist);
    // Keep view low right in front of bench_lagoon (188, 66)
    const benchDist = Math.hypot((x - (benchX - 2.0)) / 5.8, (z - (benchZ - 3.5)) / 4.2);
    const benchSoft = 1.0 - smoothstep(0.3, 1.1, benchDist);

    let y;
    if (f < -0.34) {
      const floorRipple = Math.sin(x * 0.34 + z * 0.17) * Math.cos(z * 0.37 - x * 0.12) * 0.09;
      y = -1.24 + floorRipple + smoothstep(-0.62, -0.34, f) * 0.34;
    } else if (f <= 0.03) {
      // Shallow pebble cove shelf sloping gently up toward natural bank
      const shelfT = smoothstep(-0.34, -0.10, f);
      const bankT = smoothstep(-0.10, 0.03, f);
      y = lerp(-0.90, -0.22, shelfT);
      y = lerp(y, 0.34, bankT);
    } else {
      // Raised mossy shoreline lip tucking smoothly down under meadow grass
      y = lerp(0.34, -0.20, smoothstep(0.03, 0.28, f));
    }

    if (entryRamp > 0.01 && f >= -0.28) {
      const rampFloor = lerp(-0.56, 0.02, smoothstep(-0.28, 0.16, f));
      y = lerp(y, rampFloor, entryRamp * 0.90);
    }
    if (benchSoft > 0.01 && f > -0.05) {
      y = lerp(y, Math.min(y, 0.16), benchSoft * 0.65);
    }

    // Carve smooth underwater channel cuts at BOTH river headwater mouths (eliminates stone rim dam!)
    const eastHead = 1.0 - smoothstep(1.8, 6.8, Math.hypot(x - 195.0, z - 40.8));
    const westHead = 1.0 - smoothstep(1.6, 6.2, Math.hypot(x - 132.0, z - 43.0));
    const headCut = Math.max(eastHead, westHead);
    if (headCut > 0.01 && f >= -0.36) {
      y = lerp(y, -0.58, headCut * 0.96);
    }

    vi = bPos.length / 3;
    bVertMap[gIdx] = vi;
    bPos.push(x, y, z);

    // Rich Tiny Glade watercolor floor grading: emerald-slate depth -> warm pebble shallows -> mossy bank
    const deepMask = 1.0 - smoothstep(-0.58, -0.16, f);
    const pebbleBand = smoothstep(-0.28, -0.08, f) * (1.0 - smoothstep(0.0, 0.12, f));
    const mossRim = smoothstep(-0.02, 0.10, f) * (1.0 - entryRamp * 0.85);
    const speckle = (Math.sin(x * 1.9 + z * 1.4) * 0.5 + 0.5) * 0.06;

    let cr = lerp(0.62, 0.34, deepMask) + speckle;
    let cg = lerp(0.58, 0.49, deepMask) + speckle * 0.9;
    let cb = lerp(0.50, 0.48, deepMask) + speckle * 0.7;

    // Brighten shallow cove pebbles warm tan/sand
    cr = lerp(cr, 0.74 + speckle, pebbleBand * 0.55);
    cg = lerp(cg, 0.68 + speckle * 0.8, pebbleBand * 0.55);
    cb = lerp(cb, 0.56 + speckle * 0.6, pebbleBand * 0.55);

    // Sandy welcoming swim entry
    cr = lerp(cr, 0.78, entryRamp * 0.45);
    cg = lerp(cg, 0.72, entryRamp * 0.45);
    cb = lerp(cb, 0.59, entryRamp * 0.45);

    // Velvety mossy lip where stone meets meadow
    cr = lerp(cr, 0.41, mossRim * 0.68);
    cg = lerp(cg, 0.60, mossRim * 0.68);
    cb = lerp(cb, 0.31, mossRim * 0.68);

    bCol.push(clamp(cr, 0, 1), clamp(cg, 0, 1), clamp(cb, 0, 1));
    return vi;
  }

  const bCutoff = 0.28;
  for (let iz = 0; iz < bRows; iz++) {
    for (let ix = 0; ix < bCols; ix++) {
      const a = iz * bStride + ix;
      const b = a + 1;
      const c = a + bStride;
      const d = c + 1;
      if (Math.min(bField[a], bField[c], bField[b]) <= bCutoff) {
        bIdx.push(ensureBasinVert(a, ix, iz), ensureBasinVert(c, ix, iz + 1), ensureBasinVert(b, ix + 1, iz));
      }
      if (Math.min(bField[b], bField[c], bField[d]) <= bCutoff) {
        bIdx.push(ensureBasinVert(b, ix + 1, iz), ensureBasinVert(c, ix, iz + 1), ensureBasinVert(d, ix + 1, iz + 1));
      }
    }
  }

  const basinGeo = new THREE.BufferGeometry();
  basinGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
  basinGeo.setAttribute('color', new THREE.Float32BufferAttribute(bCol, 3));
  basinGeo.setIndex(bIdx);
  basinGeo.computeVertexNormals();

  const basinMesh = new THREE.Mesh(basinGeo, rockMat);
  basinMesh.name = 'dryPoolBasin';
  basinMesh.receiveShadow = true;
  group.add(basinMesh);

  // --- 2. Mossy Shoreline Boulders hugging the EXACT lagoonSignedField ~ 0 contour ---
  const rng = mulberry32(60505);
  const rimRockGeo = createSculptedRockGeo(THREE, 1.0, 2, 71717, 0.68, true);
  const dryCobbleGeo = createSculptedRockGeo(THREE, 1.0, 1, 82828, 0.46, false);

  const rimPts = sampleLagoonRimPoints(0.85, 3.3);
  const rimInst = new THREE.InstancedMesh(rimRockGeo, rockMat, rimPts.length + 14);
  rimInst.name = 'basinRimBoulders';
  rimInst.castShadow = true;
  rimInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let rPlaced = 0;
  for (const pt of rimPts) {
    // Keep waterfall plunge mouth open & dramatic
    if (pt.z < 27.5 && Math.abs(pt.x - cx) < 10.5) continue;
    // Keep flat stepping stone swim entry cove completely clear
    if (Math.hypot(pt.x - entryX, pt.z - (entryZ - 3.6)) < 6.0) continue;
    // Keep scenic overlook sightline from bench_lagoon open
    if (Math.hypot(pt.x - (benchX - 2.0), pt.z - (benchZ - 3.6)) < 4.2) continue;

    // Slight natural scatter along the bank normal
    const outPush = 0.55 + rng() * 1.15;
    const wx = pt.x + pt.nx * outPush;
    const wz = pt.z + pt.nz * outPush;

    // Keep BOTH river headwaters (east & west) completely wide open — zero rock blocking river exit!
    if (
      Math.hypot(pt.x - 192.5, pt.z - 41.5) < 8.8 || Math.hypot(wx - 192.5, wz - 41.5) < 8.8 ||
      Math.hypot(pt.x - 198.0, pt.z - 40.0) < 8.8 || Math.hypot(wx - 198.0, wz - 40.0) < 8.8 ||
      Math.hypot(pt.x - 132.0, pt.z - 43.0) < 8.0 || Math.hypot(wx - 132.0, wz - 43.0) < 8.0
    ) continue;
    // Slightly larger anchor boulders near northern cliff shoulders & outer lobe tips
    const northBoost = smoothstep(42, 31, wz) * 0.65;
    const sx = 1.25 + rng() * 1.25 + northBoost;
    const sy = 0.62 + rng() * 0.56 + northBoost * 0.45;
    const sz = 1.12 + rng() * 0.95 + northBoost * 0.5;

    dummy.position.set(wx, 0.22 + sy * 0.14, wz);
    dummy.rotation.set((rng() - 0.5) * 0.18, rng() * Math.PI * 2, (rng() - 0.5) * 0.18);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rimInst.setMatrixAt(rPlaced++, dummy.matrix);
  }
  rimInst.count = rPlaced;
  rimInst.instanceMatrix.needsUpdate = true;
  group.add(rimInst);

  // --- 3. Flat Stepping Stones at (WATERFALL.swimEntryX, WATERFALL.swimEntryZ) ---
  const slabGroup = new THREE.Group();
  slabGroup.name = 'healingPoolSteppingSlabs';
  const slabGeo = createSculptedRockGeo(THREE, 1.0, 2, 91234, 0.18, false);
  const slabMat = new THREE.MeshStandardMaterial({
    color: 0xd9d2c4,
    roughness: 0.87,
    metalness: 0.02,
  });
  const slabSpecs = [
    { dx: 0.0,   dz: 1.8,   y: 0.06,  sx: 2.65, sz: 1.42, ry: 0.04 },
    { dx: -0.25, dz: 0.0,   y: 0.04,  sx: 2.45, sz: 1.32, ry: -0.06 },
    { dx: 0.22,  dz: -1.75, y: 0.01,  sx: 2.30, sz: 1.26, ry: 0.08 },
    { dx: -0.18, dz: -3.45, y: -0.06, sx: 2.10, sz: 1.18, ry: -0.05 },
    { dx: 0.12,  dz: -5.15, y: -0.16, sx: 1.95, sz: 1.12, ry: 0.06 },
    { dx: -0.10, dz: -6.80, y: -0.32, sx: 1.82, sz: 1.08, ry: -0.04 },
    // Flanking natural flat guide stones
    { dx: -3.4,  dz: 0.8,   y: 0.11,  sx: 1.42, sz: 1.10, ry: 0.38 },
    { dx: 3.35,  dz: 0.7,   y: 0.10,  sx: 1.48, sz: 1.12, ry: -0.32 },
    { dx: -3.1,  dz: -2.0,  y: 0.05,  sx: 1.22, sz: 0.96, ry: 0.20 },
    { dx: 3.15,  dz: -1.9,  y: 0.06,  sx: 1.24, sz: 0.94, ry: -0.24 },
  ];
  for (const sl of slabSpecs) {
    const slab = new THREE.Mesh(slabGeo, slabMat);
    slab.position.set(entryX + sl.dx, sl.y, entryZ + sl.dz);
    slab.rotation.y = sl.ry;
    slab.scale.set(sl.sx, 1.0, sl.sz);
    slab.receiveShadow = true;
    slab.castShadow = true;
    slabGroup.add(slab);
  }
  group.add(slabGroup);

  // --- 4. Underwater Cobbles & Shallow Pebble Cove Stones across all 3 Lobes ---
  const floorCobbles = new THREE.InstancedMesh(dryCobbleGeo, rockMat, 110);
  floorCobbles.name = 'dryPoolFloorCobbles';
  floorCobbles.receiveShadow = true;
  let cPlaced = 0;
  let cGuard = 0;
  const cColor = new THREE.Color();
  const cobblePalette = [0xc9bba1, 0xb1a898, 0x8e9691, 0xd4c7ae, 0x7e8a88];
  while (cPlaced < 110 && cGuard < 900) {
    cGuard++;
    const wx = 104 + rng() * 98;
    const wz = 24 + rng() * 34;
    if (Math.hypot(wx - 195.0, wz - 41.0) < 6.5 || Math.hypot(wx - 132.0, wz - 43.0) < 6.5) continue;
    const f = lagoonSignedField(wx, wz);
    if (f > -0.05) continue;

    const isShallow = f > -0.30;
    const sc = isShallow ? (0.28 + rng() * 0.56) : (0.48 + rng() * 0.78);
    const baseY = isShallow ? lerp(-0.82, -0.18, smoothstep(-0.30, -0.05, f)) : -1.16;
    dummy.position.set(wx, baseY + sc * 0.14, wz);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(sc * (1.1 + rng() * 0.4), sc * 0.48, sc * (0.9 + rng() * 0.35));
    dummy.updateMatrix();
    floorCobbles.setMatrixAt(cPlaced, dummy.matrix);
    cColor.setHex(cobblePalette[cPlaced % cobblePalette.length]);
    floorCobbles.setColorAt(cPlaced, cColor);
    cPlaced++;
  }
  floorCobbles.count = cPlaced;
  floorCobbles.instanceMatrix.needsUpdate = true;
  if (floorCobbles.instanceColor) floorCobbles.instanceColor.needsUpdate = true;
  group.add(floorCobbles);

  // --- 5. Shoreline Cattail Reeds (SINGLE InstancedMesh — replaces ~700 draw calls with 1!) ---
  const cattailGroups = [];
  const reedMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: THREE.DoubleSide });
  const pushGeoPart = (target, g, colorHex) => {
    const ni = g.index ? g.toNonIndexed() : g.clone();
    const c = new THREE.Color(colorHex);
    const vc = ni.attributes.position.count;
    const colArr = new Float32Array(vc * 3);
    for (let i = 0; i < vc; i++) {
      colArr[i * 3] = c.r;
      colArr[i * 3 + 1] = c.g;
      colArr[i * 3 + 2] = c.b;
    }
    ni.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
    if (!ni.attributes.normal) ni.computeVertexNormals();
    target.push(ni);
  };
  const reedParts = [];
  const rRng = mulberry32(314159);
  for (let k = 0; k < 5; k++) {
    const ang = (k / 5) * Math.PI * 2 + rRng() * 0.5;
    const dist = 0.25 + rRng() * 0.95;
    const ox = Math.cos(ang) * dist;
    const oz = Math.sin(ang) * dist;
    const h = 1.65 + rRng() * 0.85;
    const tiltX = (rRng() - 0.5) * 0.14;
    const tiltZ = (rRng() - 0.5) * 0.14;

    const stem = new THREE.CylinderGeometry(0.035, 0.055, h, 5);
    stem.translate(0, h * 0.5, 0);
    stem.rotateX(tiltX); stem.rotateZ(tiltZ);
    stem.translate(ox, 0, oz);
    pushGeoPart(reedParts, stem, 0x4f783b);

    if (k % 4 !== 3) {
      const head = new THREE.CylinderGeometry(0.11, 0.11, 0.44, 6);
      head.translate(0, h * 0.8, 0);
      head.rotateX(tiltX); head.rotateZ(tiltZ);
      head.translate(ox, 0, oz);
      pushGeoPart(reedParts, head, 0x5a341e);

      const tip = new THREE.ConeGeometry(0.025, 0.26, 4);
      tip.translate(0, h * 0.8 + 0.34, 0);
      tip.rotateX(tiltX); tip.rotateZ(tiltZ);
      tip.translate(ox, 0, oz);
      pushGeoPart(reedParts, tip, 0x4f783b);
    }
    for (let b = 0; b < 2; b++) {
      const blade = new THREE.BoxGeometry(0.10, 1.05, 0.02);
      blade.rotateZ(b === 0 ? -0.26 : 0.28);
      blade.rotateY(b * 1.4 + rRng() * 0.5);
      blade.translate(ox + (b === 0 ? 0.1 : -0.1), 0.52, oz);
      pushGeoPart(reedParts, blade, 0x5c8c42);
    }
  }
  let rTotV = 0;
  for (const p of reedParts) rTotV += p.attributes.position.count;
  const rPos = new Float32Array(rTotV * 3);
  const rNorm = new Float32Array(rTotV * 3);
  const rCol = new Float32Array(rTotV * 3);
  let rOff = 0;
  for (const p of reedParts) {
    const vc = p.attributes.position.count;
    rPos.set(p.attributes.position.array, rOff * 3);
    rNorm.set(p.attributes.normal.array, rOff * 3);
    rCol.set(p.attributes.color.array, rOff * 3);
    rOff += vc;
    p.dispose();
  }
  const mergedReedGeo = new THREE.BufferGeometry();
  mergedReedGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  mergedReedGeo.setAttribute('normal', new THREE.BufferAttribute(rNorm, 3));
  mergedReedGeo.setAttribute('color', new THREE.BufferAttribute(rCol, 3));

  const reedSeeds = [
    // Healing Lagoon shoreline including extended western kennel cove (avoiding river mouths & bridges)
    { x: 109.5, z: 39.2 }, { x: 120.5, z: 42.2 }, { x: 137.5, z: 48.0 },
    { x: 150.2, z: 50.0 }, { x: 175.4, z: 55.2 }, { x: 193.0, z: 52.2 },
    { x: 179.0, z: 27.6 }, { x: 145.0, z: 27.2 },
    // East River banks behind Townhall & east of Pier/Cafe (clear of bridges & lagoon mouth)
    { x: 214.0, z: 41.2 }, { x: 244.0, z: 41.5 }, { x: 278.0, z: 43.2 },
    { x: 330.0, z: 45.0 }, { x: 382.0, z: 68.0 }, { x: 405.5, z: 162.0 },
    { x: 410.0, z: 204.0 },
    // West River banks extending toward new SW beach mouth (176, 314)
    { x: 123.5, z: 96.0 }, { x: 129.0, z: 128.0 }, { x: 138.0, z: 184.0 },
    { x: 149.5, z: 224.0 }, { x: 165.0, z: 278.0 },
  ].filter((rs) => !getBridgeAt(rs.x, rs.z, 2.8) && rs.z < visualCoastZ(rs.x) - 5.0);

  const reedInst = new THREE.InstancedMesh(mergedReedGeo, reedMat, reedSeeds.length);
  reedInst.name = 'instancedCattailReeds';
  reedInst.castShadow = false;
  reedInst.receiveShadow = true;
  for (let i = 0; i < reedSeeds.length; i++) {
    const rs = reedSeeds[i];
    dummy.position.set(rs.x, -0.06, rs.z);
    dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
    const sc = 0.88 + (i % 3) * 0.14;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    reedInst.setMatrixAt(i, dummy.matrix);
  }
  reedInst.instanceMatrix.needsUpdate = true;
  group.add(reedInst);

  // --- 6. Pushed-Back Tight Mountain Waterfall Cliff at (WATERFALL.x=166, WATERFALL.z=11, z: 2..22) ---
  // Stepped wet sunlit limestone ledges across all 3 tiers (NO dark alcove shadow voids!)
  const cliffSpecs = [
    // Main twin flank buttresses embracing the cascade (z ~ 9..13)
    { x: cx - 12.6, y: 7.6,  z: cz - 1.5, sx: 9.8,  sy: 10.6, sz: 7.2, seed: 101, moss: true },
    { x: cx + 12.6, y: 7.9,  z: cz - 1.2, sx: 10.0, sy: 10.9, sz: 7.4, seed: 102, moss: true },
    // Tall central peak massif (pushed tight behind crest at z ~ 5..9)
    { x: cx,        y: 11.4, z: cz - 4.0, sx: 11.8, sy: 8.6,  sz: 6.4, seed: 103, moss: true },
    { x: cx - 7.8,  y: 13.0, z: cz - 2.6, sx: 7.0,  sy: 5.6,  sz: 5.4, seed: 104, moss: true },
    { x: cx + 7.8,  y: 13.3, z: cz - 2.4, sx: 7.2,  sy: 5.9,  sz: 5.6, seed: 105, moss: true },
    { x: cx,        y: 15.0, z: cz - 5.2, sx: 8.8,  sy: 4.9,  sz: 5.2, seed: 120, moss: true },
    // Compact side wings curving gently onto the north cove shoulders (z ~ 16..20)
    { x: cx - 18.8, y: 4.3,  z: cz + 5.2, sx: 7.2,  sy: 5.4,  sz: 5.4, seed: 106, moss: true },
    { x: cx + 19.0, y: 4.5,  z: cz + 5.6, sx: 7.4,  sy: 5.6,  sz: 5.5, seed: 107, moss: true },
    { x: cx - 10.4, y: 5.8,  z: cz + 5.0, sx: 5.6,  sy: 6.0,  sz: 4.8, seed: 108, moss: true },
    { x: cx + 10.4, y: 6.0,  z: cz + 5.2, sx: 5.8,  sy: 6.2,  sz: 4.9, seed: 109, moss: true },
    // Low mossy shoulder outcrops tucked tightly at z ~ 21..22
    { x: cx - 22.0, y: 2.3,  z: cz + 10.0, sx: 5.0, sy: 3.0,  sz: 4.2, seed: 121, moss: true },
    { x: cx + 22.2, y: 2.4,  z: cz + 10.4, sx: 5.2, sy: 3.2,  sz: 4.3, seed: 122, moss: true },
    // Natural wet sunlit limestone ledges & continuous backing faces under all 3 waterfall tiers
    { x: cx,        y: 12.6, z: cz - 0.4, sx: 5.8,  sy: 1.8,  sz: 3.8, seed: 110, moss: false },
    { x: cx,        y: 9.6,  z: cz + 1.8, sx: 7.2,  sy: 4.2,  sz: 3.4, seed: 117, moss: false },
    { x: cx,        y: 7.1,  z: cz + 5.0, sx: 6.2,  sy: 1.7,  sz: 3.8, seed: 111, moss: false },
    { x: cx,        y: 5.2,  z: cz + 6.2, sx: 7.6,  sy: 4.8,  sz: 3.4, seed: 118, moss: false },
    { x: cx,        y: 2.7,  z: cz + 9.4, sx: 6.5,  sy: 1.7,  sz: 3.8, seed: 112, moss: false },
    { x: cx,        y: 1.9,  z: cz + 9.8, sx: 7.8,  sy: 2.8,  sz: 3.4, seed: 119, moss: false },
    // Plunge-flank wet framing rocks hugging the north cliff edge (z ~ 20..22)
    { x: cx - 6.6,  y: 2.8,  z: cz + 9.8, sx: 4.3,  sy: 3.7,  sz: 3.8, seed: 113, moss: true },
    { x: cx + 6.6,  y: 2.9,  z: cz + 9.8, sx: 4.4,  sy: 3.9,  sz: 3.8, seed: 114, moss: true },
    { x: cx - 13.6, y: 2.0,  z: cz + 10.6, sx: 4.8, sy: 2.7,  sz: 3.9, seed: 115, moss: true },
    { x: cx + 13.8, y: 2.1,  z: cz + 10.8, sx: 4.9, sy: 2.8,  sz: 3.9, seed: 116, moss: true },
    // Low mossy cove boulders hugging the lagoon north bank (giant grey cliff blobs removed!)
    { x: 108, y: 1.2,  z: 21, sx: 4.2, sy: 1.8, sz: 3.4, seed: 201, moss: true },
    { x: 117, y: 1.5,  z: 19, sx: 4.6, sy: 2.2, sz: 3.6, seed: 202, moss: true },
    { x: 127, y: 1.7,  z: 18, sx: 5.0, sy: 2.6, sz: 3.8, seed: 203, moss: true },
    { x: 136, y: 1.9,  z: 19, sx: 5.2, sy: 2.8, sz: 4.0, seed: 204, moss: true },
    { x: 145, y: 1.8,  z: 20, sx: 4.8, sy: 2.5, sz: 3.6, seed: 205, moss: true },
    { x: 122, y: 1.1,  z: 22, sx: 3.6, sy: 1.6, sz: 2.8, seed: 206, moss: true },
    { x: 132, y: 1.3,  z: 22, sx: 4.0, sy: 1.8, sz: 3.0, seed: 207, moss: true },
    { x: 141, y: 1.2,  z: 23, sx: 3.8, sy: 1.7, sz: 3.0, seed: 208, moss: true },
  ];

  for (const sp of cliffSpecs) {
    const g = createSculptedRockGeo(THREE, 1.0, 2, sp.seed, 0.82, sp.moss);
    const m = new THREE.Mesh(g, rockMat);
    m.position.set(sp.x, sp.y, sp.z);
    m.scale.set(sp.sx, sp.sy, sp.sz);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }

  // Sunlit limestone brow ledge rock above middle cascade (replaces removed dark caveAlcoveShadow)
  const archGeo = createSculptedRockGeo(THREE, 1.0, 2, 1199, 0.58, false);
  const archMesh = new THREE.Mesh(archGeo, rockMat);
  archMesh.position.set(cx, 7.8, cz + 4.8);
  archMesh.scale.set(6.4, 1.35, 2.8);
  archMesh.castShadow = true;
  archMesh.receiveShadow = true;
  group.add(archMesh);

  // --- 7. Dry Sculpted Riverbeds, Natural Pebble Banks & West River Mossy Stone Pool (134, 206) ---
  const riverCurves = RIVERS.map((r) => ({
    def: r,
    samples: sampleRoundedRiverPath(r.points, 8.0, 10),
  }));

  for (const rc of riverCurves) {
    const pts = rc.samples;
    const hw = rc.def.halfW;
    const outerW = hw + 1.85;
    const crossProf = [
      { o: -outerW, y: 0.14, c: [0.43, 0.61, 0.33] }, // outer mossy bank rim
      { o: -(hw + 0.55), y: -0.05, c: [0.70, 0.64, 0.52] }, // warm sunlit pebble lip
      { o: -(hw * 0.58), y: -0.48, c: [0.56, 0.56, 0.49] }, // shallow stone slope
      { o: 0, y: -0.78, c: [0.36, 0.48, 0.47] },            // cool slate center bed
      { o: hw * 0.58, y: -0.48, c: [0.56, 0.56, 0.49] },
      { o: hw + 0.55, y: -0.05, c: [0.70, 0.64, 0.52] },
      { o: outerW, y: 0.14, c: [0.43, 0.61, 0.33] },
    ];
    const rPos = [];
    const rCol = [];
    const rIdx = [];
    const cLen = crossProf.length;

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      // Gentle natural downstream bed slope matching river surface to sea level (-0.36)
      // Tuck outer mossy rim cleanly under golden beach sand near coastZ!
      const slopeY = lerp(0.0, -0.36, p.t);
      const jitter = Math.sin(p.s * 0.31) * 0.04;
      for (let j = 0; j < cLen; j++) {
        const cp = crossProf[j];
        const wx = p.x + p.nx * cp.o;
        const wz = p.z + p.nz * cp.o;
        const cZ = visualCoastZ(wx);
        const beachTuck = smoothstep(cZ - 11.5, cZ - 1.5, wz);
        const rimDrop = cp.y > -0.1 ? beachTuck * 0.42 : 0;
        rPos.push(wx, cp.y + slopeY + (j === 3 ? jitter : 0) - rimDrop, wz);
        const spk = (Math.sin(p.x * 1.4 + j * 1.9) * 0.5 + 0.5) * 0.05;
        rCol.push(clamp(cp.c[0] + spk, 0, 1), clamp(cp.c[1] + spk, 0, 1), clamp(cp.c[2] + spk * 0.8, 0, 1));
      }
    }
    for (let i = 0; i < pts.length - 1; i++) {
      for (let j = 0; j < cLen - 1; j++) {
        const a = i * cLen + j;
        const b = a + 1;
        const c = a + cLen;
        const d = c + 1;
        rIdx.push(a, b, c, b, d, c);
      }
    }
    const rbGeo = new THREE.BufferGeometry();
    rbGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
    rbGeo.setAttribute('color', new THREE.Float32BufferAttribute(rCol, 3));
    rbGeo.setIndex(rIdx);
    rbGeo.computeVertexNormals();
    const rbMesh = new THREE.Mesh(rbGeo, rockMat);
    rbMesh.name = `dryBed_${rc.def.id}`;
    rbMesh.receiveShadow = true;
    group.add(rbMesh);
  }

  // Scattered riverbank pebbles & mossy edge boulders along both meandering rivers down to the sea
  const bankPebbleRng = mulberry32(819273);
  const bankRocks = [];
  for (const rc of riverCurves) {
    const hw = rc.def.halfW;
    for (let i = 2; i < rc.samples.length - 1; i++) {
      const p = rc.samples[i];
      if (p.t < 0.08) continue;
      for (const side of [-1, 1]) {
        const push = hw + 0.15 + bankPebbleRng() * 1.45;
        const bx = p.x + p.nx * side * push + (bankPebbleRng() - 0.5) * 0.9;
        const bz = p.z + p.nz * side * push + (bankPebbleRng() - 0.5) * 0.9;
        if (lagoonSignedField(bx, bz) < 0.08) continue;
        if (Math.hypot(bx - 192.5, bz - 41.5) < 6.0 || Math.hypot(bx - 132.0, bz - 43.0) < 5.5) continue;
        if (bz > visualCoastZ(bx) - 5.5) continue;
        if (getBridgeAt(bx, bz, 1.35)) continue;
        const slopeY = lerp(0.0, -0.35, p.t);
        const sc = 0.28 + Math.pow(bankPebbleRng(), 1.8) * 0.78;
        bankRocks.push({
          x: bx,
          y: slopeY + sc * 0.18 + (push > hw + 0.5 ? 0.04 : -0.14),
          z: bz,
          sx: sc * (0.9 + bankPebbleRng() * 0.5),
          sy: sc * (0.45 + bankPebbleRng() * 0.35),
          sz: sc * (0.85 + bankPebbleRng() * 0.45),
          ry: bankPebbleRng() * Math.PI * 2,
          colHex: cobblePalette[bankRocks.length % cobblePalette.length],
        });
      }
    }
  }
  const bankRockInst = new THREE.InstancedMesh(dryCobbleGeo, rockMat, bankRocks.length);
  bankRockInst.name = 'riverBankPebbles';
  bankRockInst.receiveShadow = true;
  bankRockInst.castShadow = true;
  for (let i = 0; i < bankRocks.length; i++) {
    const br = bankRocks[i];
    dummy.position.set(br.x, br.y, br.z);
    dummy.rotation.set(0, br.ry, 0);
    dummy.scale.set(br.sx, br.sy, br.sz);
    dummy.updateMatrix();
    bankRockInst.setMatrixAt(i, dummy.matrix);
    cColor.setHex(br.colHex);
    bankRockInst.setColorAt(i, cColor);
  }
  bankRockInst.instanceMatrix.needsUpdate = true;
  if (bankRockInst.instanceColor) bankRockInst.instanceColor.needsUpdate = true;
  group.add(bankRockInst);

  return { group, cattailGroups, riverCurves };
}

// ============================================================================
// LAYER 05B · WATERFALL ANIMATED WATER (Curtain, 3-Lobed Lagoon, Lilies & Mist)
// ============================================================================
function buildLayer05bWaterfallWater(THREE, puffTex, glowTex, riverCurves = []) {
  const group = new THREE.Group();
  group.name = 'layer05b_waterfallWater';

  const cx = WATERFALL.x;      // 166
  const cz = WATERFALL.z;      // 11
  const px = WATERFALL.poolX;  // 166
  const pz = WATERFALL.poolZ;  // 41
  const plungeZ = 29.0;        // lagoonSignedField(166, 29.0) = -0.278 (inside north cove!)

  const wfUniforms = {
    uTime: { value: 0 },
    uNight: { value: 0 },
    uSunColor: { value: new THREE.Color(0xfff2cc) },
  };

  // --- 1. Multi-Stage Stepped Cascading Waterfall Curtain (continuous across all 3 tiers!) ---
  const spine = [
    { y: 13.85, z: cz - 1.2,  w: 6.8, foam: 0.38 },
    { y: 13.30, z: cz + 1.4,  w: 7.4, foam: 0.80 },
    { y: 10.50, z: cz + 3.8,  w: 7.8, foam: 0.32 },
    { y: 8.00,  z: cz + 6.4,  w: 8.2, foam: 0.84 },
    { y: 7.40,  z: cz + 8.6,  w: 8.6, foam: 0.68 },
    { y: 5.30,  z: cz + 10.8, w: 8.9, foam: 0.32 },
    { y: 3.30,  z: cz + 12.6, w: 9.2, foam: 0.86 },
    { y: 2.75,  z: cz + 14.5, w: 9.4, foam: 0.64 },
    { y: 1.30,  z: cz + 16.3, w: 9.7, foam: 0.48 },
    { y: 0.06,  z: plungeZ,   w: 10.2, foam: 0.98 },
  ];

  // Subdivide spine smoothly so curtain flows gracefully
  const cCols = 22;
  const cRows = 36;
  const cPos = [];
  const cUv = [];
  const cFoamAttr = [];
  const cIdx = [];

  function sampleSpine(t) {
    const f = t * (spine.length - 1);
    const i0 = Math.min(spine.length - 2, Math.floor(f));
    const lt = f - i0;
    const s = lt * lt * (3 - 2 * lt);
    const a = spine[i0];
    const b = spine[i0 + 1];
    return {
      y: lerp(a.y, b.y, lt),
      z: lerp(a.z, b.z, s),
      w: lerp(a.w, b.w, s),
      foam: lerp(a.foam, b.foam, s),
    };
  }

  for (let ir = 0; ir <= cRows; ir++) {
    const v = ir / cRows; // 0 = top crest, 1 = plunge base
    const sp = sampleSpine(v);
    for (let ic = 0; ic <= cCols; ic++) {
      const u = ic / cCols;
      const xOff = (u - 0.5) * sp.w;
      // Slight forward bow in center of water curtain
      const bowZ = Math.sin(u * Math.PI) * 0.48;
      cPos.push(cx + xOff, sp.y, sp.z + bowZ);
      cUv.push(u, v);
      cFoamAttr.push(sp.foam);
    }
  }

  const cStride = cCols + 1;
  for (let ir = 0; ir < cRows; ir++) {
    for (let ic = 0; ic < cCols; ic++) {
      const a = ir * cStride + ic;
      const b = a + 1;
      const c = a + cStride;
      const d = c + 1;
      cIdx.push(a, c, b, b, c, d);
    }
  }

  const curtainGeo = new THREE.BufferGeometry();
  curtainGeo.setAttribute('position', new THREE.Float32BufferAttribute(cPos, 3));
  curtainGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cUv, 2));
  curtainGeo.setAttribute('aLedgeFoam', new THREE.Float32BufferAttribute(cFoamAttr, 1));
  curtainGeo.setIndex(cIdx);
  curtainGeo.computeVertexNormals();

  const curtainMat = new THREE.ShaderMaterial({
    uniforms: wfUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aLedgeFoam;
      uniform float uTime;
      varying vec2 vUv;
      varying float vLedgeFoam;

      void main() {
        vUv = uv;
        vLedgeFoam = aLedgeFoam;
        vec3 pos = position;
        // Subtle living water flutter
        pos.z += sin(uv.y * 18.0 - uTime * 7.5 + uv.x * 6.0) * 0.08 * sin(uv.x * 3.14159);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNight;
      varying vec2 vUv;
      varying float vLedgeFoam;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        // Silky vertical scrolling streaks (uv.y increases downward 0 -> 1)
        float flow1 = noise(vec2(vUv.x * 16.0, vUv.y * 7.0 - uTime * 2.5));
        float flow2 = noise(vec2(vUv.x * 30.0 + 4.2, vUv.y * 12.0 - uTime * 3.6));
        float fine  = noise(vec2(vUv.x * 48.0, vUv.y * 20.0 - uTime * 4.8));

        float streaks = smoothstep(0.36, 0.78, flow1 * 0.55 + flow2 * 0.35 + fine * 0.22);
        float foamAmt = clamp(streaks * 0.78 + vLedgeFoam * 0.55, 0.0, 1.0);

        vec3 cyanBase = vec3(0.20, 0.88, 0.82);
        vec3 silkyWhite = vec3(0.95, 1.0, 0.99);
        vec3 col = mix(cyanBase, silkyWhite, foamAmt);

        // Nighttime moonlit dimming
        col = mix(col, col * vec3(0.34, 0.44, 0.64), clamp(uNight, 0.0, 1.0));

        // Feathered side & top crest edges so curtain blends organically into rock
        float sideFade = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
        float topFade = smoothstep(0.0, 0.08, vUv.y);
        float alpha = clamp((0.68 + foamAmt * 0.28) * sideFade * topFade, 0.0, 0.96);

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const curtainMesh = new THREE.Mesh(curtainGeo, curtainMat);
  curtainMesh.name = 'waterfallCurtain';
  curtainMesh.renderOrder = 4;
  group.add(curtainMesh);

  // --- 2. Asymmetric 4-Lobed Healing Lagoon Water Surface (exact lagoonSignedField in GLSL!) ---
  const wMinX = 96;
  const wMaxX = 206;
  const wMinZ = 22;
  const wMaxZ = 60;
  const wStep = 0.9;
  const wCols = Math.ceil((wMaxX - wMinX) / wStep);
  const wRows = Math.ceil((wMaxZ - wMinZ) / wStep);
  const wStride = wCols + 1;
  const wVCount = (wCols + 1) * (wRows + 1);

  const wField = new Float32Array(wVCount);
  const wVertMap = new Int32Array(wVCount).fill(-1);
  const pwPos = [];
  const pwFieldAttr = [];
  const pwIdx = [];

  for (let iz = 0; iz <= wRows; iz++) {
    const z = wMinZ + iz * wStep;
    for (let ix = 0; ix <= wCols; ix++) {
      const x = wMinX + ix * wStep;
      wField[iz * wStride + ix] = lagoonSignedField(x, z);
    }
  }

  function ensureWaterVert(gIdx, ix, iz) {
    let vi = wVertMap[gIdx];
    if (vi !== -1) return vi;
    const x = wMinX + ix * wStep;
    const z = wMinZ + iz * wStep;
    vi = pwPos.length / 3;
    wVertMap[gIdx] = vi;
    pwPos.push(x, 0.06, z);
    pwFieldAttr.push(wField[gIdx]);
    return vi;
  }

  const wCutoff = 0.14;
  for (let iz = 0; iz < wRows; iz++) {
    for (let ix = 0; ix < wCols; ix++) {
      const a = iz * wStride + ix;
      const b = a + 1;
      const c = a + wStride;
      const d = c + 1;
      if (Math.min(wField[a], wField[c], wField[b]) <= wCutoff) {
        pwIdx.push(ensureWaterVert(a, ix, iz), ensureWaterVert(c, ix, iz + 1), ensureWaterVert(b, ix + 1, iz));
      }
      if (Math.min(wField[b], wField[c], wField[d]) <= wCutoff) {
        pwIdx.push(ensureWaterVert(b, ix + 1, iz), ensureWaterVert(c, ix, iz + 1), ensureWaterVert(d, ix + 1, iz + 1));
      }
    }
  }

  const poolGeo = new THREE.BufferGeometry();
  poolGeo.setAttribute('position', new THREE.Float32BufferAttribute(pwPos, 3));
  poolGeo.setAttribute('aLagoonField', new THREE.Float32BufferAttribute(pwFieldAttr, 1));
  poolGeo.setIndex(pwIdx);
  poolGeo.computeVertexNormals();

  const l0 = WATERFALL.lobes[0];
  const l1 = WATERFALL.lobes[1];
  const l2 = WATERFALL.lobes[2];
  const l3 = WATERFALL.lobes[3];

  const poolMat = new THREE.ShaderMaterial({
    uniforms: {
      ...wfUniforms,
      uImpact: { value: new THREE.Vector2(cx, plungeZ) },
      uCenter: { value: new THREE.Vector2(px, pz) },
      uLobe0: { value: new THREE.Vector4(l0.x, l0.z, l0.rx, l0.rz) },
      uLobe1: { value: new THREE.Vector4(l1.x, l1.z, l1.rx, l1.rz) },
      uLobe2: { value: new THREE.Vector4(l2.x, l2.z, l2.rx, l2.rz) },
      uLobe3: { value: new THREE.Vector4(l3.x, l3.z, l3.rx, l3.rz) },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      attribute float aLagoonField;
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vLagoonField;
      void main() {
        vec3 pos = position;
        // Very subtle living ripple undulation in the open interior
        float interior = smoothstep(-0.02, -0.35, aLagoonField);
        pos.y += sin(pos.x * 0.42 + uTime * 1.9) * cos(pos.z * 0.38 - uTime * 1.5) * 0.022 * interior;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        vLagoonField = aLagoonField;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNight;
      uniform vec3 uSunColor;
      uniform vec2 uImpact;
      uniform vec2 uCenter;
      uniform vec4 uLobe0;
      uniform vec4 uLobe1;
      uniform vec4 uLobe2;
      uniform vec4 uLobe3;
      varying vec3 vWorldPos;
      varying float vLagoonField;

      // Exact parity with config.js lagoonSignedField(x, z, 0) (4 lobes!)
      float evalLagoonField(vec2 p) {
        float v0 = length((p - uLobe0.xy) / uLobe0.zw) - 1.0;
        float v1 = length((p - uLobe1.xy) / uLobe1.zw) - 1.0;
        float v2 = length((p - uLobe2.xy) / uLobe2.zw) - 1.0;
        float v3 = length((p - uLobe3.xy) / uLobe3.zw) - 1.0;
        float dMin = min(min(v0, v1), min(v2, v3));
        const float k = 0.28;
        float hSum = exp(-(v0 - dMin) / k) + exp(-(v1 - dMin) / k) + exp(-(v2 - dMin) / k) + exp(-(v3 - dMin) / k);
        float smin = dMin - k * log(max(1e-6, hSum));
        float ang = atan(p.y - uCenter.y, p.x - uCenter.x);
        smin += 0.065 * sin(ang * 3.0 + 0.6) + 0.038 * cos(ang * 5.0 - 0.4);
        return smin;
      }

      void main() {
        vec2 wp = vWorldPos.xz;
        float f = evalLagoonField(wp);
        if (f > 0.035) discard;

        float dImpact = length(wp - uImpact);
        float dCenter = length((wp - uCenter) * vec2(0.55, 1.0));

        float rip1 = sin(dImpact * 1.95 - uTime * 3.6);
        float healRip = sin(dCenter * 1.35 - uTime * 1.75);
        float rippleRing = smoothstep(0.66, 0.96, rip1) * (1.0 - smoothstep(2.5, 24.0, dImpact));
        float healingAura = smoothstep(0.79, 0.99, healRip) * (1.0 - smoothstep(1.5, 14.0, dCenter));

        // Crystal shallow cove aqua -> bright luminous turquoise -> deep emerald center
        vec3 shallowAqua = vec3(0.46, 0.95, 0.89);
        vec3 brightTurq  = vec3(0.20, 0.86, 0.80);
        vec3 deepEmerald = vec3(0.07, 0.64, 0.64);
        vec3 healCore    = vec3(0.56, 1.00, 0.92);

        float midT = smoothstep(-0.04, -0.34, f);
        float deepT = smoothstep(-0.34, -0.78, f);
        vec3 col = mix(shallowAqua, brightTurq, midT);
        col = mix(col, deepEmerald, deepT);
        col = mix(col, healCore, exp(-dCenter * dCenter * 0.025) * 0.28);

        // Dancing underwater caustics
        float caust1 = sin(wp.x * 0.85 + uTime * 1.4) * cos(wp.y * 0.92 - uTime * 1.2);
        float caust2 = cos(wp.x * 0.62 - uTime * 1.1) * sin(wp.y * 0.74 + uTime * 1.5);
        col += vec3(0.30, 0.90, 0.82) * smoothstep(0.30, 0.95, max(caust1, caust2)) * 0.17;

        // Animated shoreline foam hugging the EXACT 3-lobed lagoon contour
        float edgeWave = sin(wp.x * 0.8 + wp.y * 0.9 + uTime * 2.1) * 0.022;
        float rimFoam = smoothstep(-0.11, -0.015, f + edgeWave) * (1.0 - smoothstep(0.0, 0.032, f)) * 0.68;
        float impactFoam = 1.0 - smoothstep(1.6, 6.2, dImpact);
        float foam = clamp(impactFoam * 0.86 + rippleRing * 0.40 + healingAura * 0.28 + rimFoam, 0.0, 1.0);

        // Soft, continuous multi-octave watercolor sheen (replaces dotted sin*cos grid!)
        float sheen1 = sin(wp.x * 0.48 + sin(wp.y * 0.36 + uTime * 0.95) * 1.8 + uTime * 0.72);
        float sheen2 = cos(wp.y * 0.52 - cos(wp.x * 0.38 - uTime * 0.80) * 1.6 - uTime * 0.64);
        float softSheen = smoothstep(0.58, 0.98, (sheen1 * sheen2) * 0.5 + 0.5) * 0.16;

        vec3 nightCol = col * vec3(0.42, 0.66, 0.78) + vec3(0.03, 0.14, 0.15);
        col = mix(col, nightCol, clamp(uNight, 0.0, 1.0));
        vec3 foamCol = mix(vec3(0.95, 1.0, 0.99), vec3(0.56, 0.82, 0.88), uNight * 0.65);
        col = mix(col + uSunColor * softSheen * (1.0 - foam), foamCol, foam);

        // Crystal transparency in shallow pebble coves -> richer emerald depth offshore
        float baseAlpha = mix(0.48, 0.82, smoothstep(-0.02, -0.50, f));
        float edgeFade = 1.0 - smoothstep(-0.01, 0.035, f);
        float alpha = clamp(max(baseAlpha, foam * 0.90) * edgeFade, 0.0, 0.93);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const poolWaterMesh = new THREE.Mesh(poolGeo, poolMat);
  poolWaterMesh.name = 'waterfallPoolWater';
  poolWaterMesh.renderOrder = 3;
  group.add(poolWaterMesh);

  // --- 3. Plunging Splash Ring Foam at Pool Surface ---
  const splashGeo = new THREE.RingGeometry(0.6, 4.5, 36, 2);
  splashGeo.rotateX(-Math.PI * 0.5);
  const splashMat = new THREE.ShaderMaterial({
    uniforms: wfUniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocal;
      void main() {
        vUv = uv;
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNight;
      varying vec3 vLocal;
      void main() {
        float r = length(vLocal.xz);
        float ang = atan(vLocal.z, vLocal.x);
        float rays = 0.5 + 0.5 * sin(ang * 9.0 + uTime * 3.0) * cos(ang * 5.0 - uTime * 4.2);
        float ring1 = 1.0 - smoothstep(0.0, 1.15, abs(r - (1.4 + fract(uTime * 0.85) * 2.4)));
        float core = 1.0 - smoothstep(0.7, 2.8 + rays * 0.9, r);
        float alpha = clamp((core * 0.82 + ring1 * 0.55 * (1.0 - r / 4.5)) * (0.72 + 0.28 * rays), 0.0, 0.92);
        vec3 col = mix(vec3(0.96, 1.0, 1.0), vec3(0.55, 0.67, 0.84), clamp(uNight, 0.0, 1.0) * 0.75);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const splashRing = new THREE.Mesh(splashGeo, splashMat);
  splashRing.name = 'plungeSplashRing';
  splashRing.position.set(cx, 0.14, plungeZ);
  splashRing.scale.set(1.52, 1.0, 0.88);
  splashRing.renderOrder = 5;
  group.add(splashRing);

  // --- 4. Floating Water Lilies & Lotus Flowers in the Calm West & East Coves ---
  const lilyGroup = new THREE.Group();
  lilyGroup.name = 'lagoonWaterLilies';
  const lilyItems = [];

  const padGeo = new THREE.CircleGeometry(1.0, 16, 0.22, Math.PI * 1.84);
  padGeo.rotateX(-Math.PI * 0.5);
  const padMatA = new THREE.MeshStandardMaterial({ color: 0x3f8f4d, roughness: 0.68 });
  const padMatB = new THREE.MeshStandardMaterial({ color: 0x55a858, roughness: 0.66 });
  const petalGeo = new THREE.ConeGeometry(0.18, 0.42, 5);
  const lotusPink = new THREE.MeshStandardMaterial({ color: 0xf6b8cc, emissive: 0x451a26, emissiveIntensity: 0.18, roughness: 0.52 });
  const lotusIvory = new THREE.MeshStandardMaterial({ color: 0xfff7e6, emissive: 0x383220, emissiveIntensity: 0.15, roughness: 0.50 });
  const lotusCenterMat = new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.6 });
  const centerGeo = new THREE.SphereGeometry(0.13, 8, 6);

  const lilySpecs = [
    // West calm cove & extended kennel lagoon cove
    { x: 112.5, z: 34.0, s: 0.92, flower: 'pink' },
    { x: 116.8, z: 37.2, s: 0.78, flower: null },
    { x: 122.4, z: 34.8, s: 0.88, flower: 'ivory' },
    { x: 126.0, z: 38.4, s: 0.74, flower: null },
    { x: 132.5, z: 42.5, s: 1.02, flower: 'pink' },
    { x: 135.4, z: 46.2, s: 0.82, flower: null },
    { x: 134.2, z: 39.2, s: 0.78, flower: null },
    { x: 139.0, z: 49.4, s: 0.94, flower: 'ivory' },
    { x: 141.6, z: 50.6, s: 0.72, flower: null },
    { x: 140.0, z: 38.0, s: 0.88, flower: 'pink' },
    { x: 146.5, z: 48.6, s: 0.82, flower: null },
    // East calm cove
    { x: 185.0, z: 38.0, s: 1.00, flower: 'ivory' },
    { x: 188.0, z: 41.0, s: 0.82, flower: null },
    { x: 190.2, z: 46.2, s: 0.96, flower: 'pink' },
    { x: 187.2, z: 48.8, s: 0.78, flower: null },
    { x: 182.0, z: 51.8, s: 0.92, flower: 'pink' },
    { x: 179.4, z: 52.8, s: 0.74, flower: null },
    { x: 178.5, z: 34.0, s: 0.86, flower: 'ivory' },
    { x: 183.0, z: 35.4, s: 0.72, flower: null },
  ];

  const lRng = mulberry32(99331);
  for (let i = 0; i < lilySpecs.length; i++) {
    const sp = lilySpecs[i];
    if (!isInsideLagoon(sp.x, sp.z, -1.2)) continue;
    const item = new THREE.Group();
    const pad = new THREE.Mesh(padGeo, i % 2 === 0 ? padMatA : padMatB);
    pad.scale.set(sp.s, 1.0, sp.s * (0.92 + lRng() * 0.14));
    pad.rotation.y = lRng() * Math.PI * 2;
    pad.receiveShadow = true;
    item.add(pad);

    if (sp.flower) {
      const fMat = sp.flower === 'pink' ? lotusPink : lotusIvory;
      const flower = new THREE.Group();
      flower.position.y = 0.05;
      for (let p = 0; p < 6; p++) {
        const ang = (p / 6) * Math.PI * 2;
        const pet = new THREE.Mesh(petalGeo, fMat);
        pet.position.set(Math.cos(ang) * 0.22, 0.12, Math.sin(ang) * 0.22);
        pet.rotation.z = -Math.cos(ang) * 0.65;
        pet.rotation.x = Math.sin(ang) * 0.65;
        flower.add(pet);
      }
      const core = new THREE.Mesh(centerGeo, lotusCenterMat);
      core.position.y = 0.10;
      flower.add(core);
      item.add(flower);
    }

    const lilyY = 0.10;
    item.position.set(sp.x, lilyY, sp.z);
    item.userData.noFreeze = true;
    lilyGroup.add(item);
    lilyItems.push({ obj: item, baseX: sp.x, baseZ: sp.z, baseY: lilyY, baseRot: item.rotation.y, phase: lRng() * Math.PI * 2 });
  }
  group.add(lilyGroup);

  // --- 4B. Animated Flowing Clear Turquoise River Streams (RIVERS) with Smooth Flared Sea Mouths ---
  const riverWaterMat = new THREE.ShaderMaterial({
    uniforms: wfUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aSeaBlend;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vSeaBlend;
      void main() {
        vUv = uv;
        vSeaBlend = aSeaBlend;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uNight;
      uniform vec3 uSunColor;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vSeaBlend;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        float bankDist = abs(vUv.x - 0.5) * 2.0;
        if (bankDist > 1.0) discard;

        float f1 = noise(vec2(vUv.x * 6.5, vUv.y * 1.4 - uTime * 2.2));
        float f2 = noise(vec2(vUv.x * 11.0 + 3.1, vUv.y * 2.4 - uTime * 3.1));
        float streak = smoothstep(0.42, 0.84, f1 * 0.58 + f2 * 0.42);

        vec3 shallowEdge = vec3(0.48, 0.94, 0.90);
        vec3 clearTurq   = vec3(0.20, 0.83, 0.82);
        vec3 deeperTeal  = vec3(0.10, 0.65, 0.70);
        vec3 seaSwash    = vec3(0.54, 0.90, 0.86);

        vec3 col = mix(deeperTeal, clearTurq, smoothstep(0.0, 0.68, bankDist));
        col = mix(col, shallowEdge, smoothstep(0.60, 0.96, bankDist));
        col = mix(col, seaSwash, smoothstep(0.0, 0.85, vSeaBlend));

        // Sunlit dancing caustics
        float caust = pow(max(0.0, f1 * f2 * 2.1), 2.2) * (1.0 - bankDist * 0.5) * (1.0 - vSeaBlend * 0.65);
        col += vec3(0.45, 0.98, 0.95) * caust * 0.25;

        // Soft shoreline bank foam (fades smoothly at estuary mouth!)
        float edgeRipple = (noise(vec2(vUv.y * 2.0 - uTime * 1.6, vUv.x * 4.0)) - 0.5) * 0.14;
        float bankFoam = smoothstep(0.70, 0.92, bankDist + edgeRipple) * (1.0 - smoothstep(0.95, 1.0, bankDist)) * 0.62 * (1.0 - vSeaBlend);
        float foam = clamp(bankFoam + streak * 0.26 * (1.0 - bankDist * 0.4) * (1.0 - vSeaBlend * 0.65), 0.0, 1.0);

        float softSheen = smoothstep(0.62, 0.96, f1 * 0.55 + f2 * 0.45) * 0.16 * (1.0 - vSeaBlend * 0.5);
        vec3 nightCol = col * vec3(0.36, 0.58, 0.74) + vec3(0.02, 0.10, 0.14);
        col = mix(col, nightCol, clamp(uNight, 0.0, 1.0));
        vec3 foamCol = mix(vec3(0.95, 1.0, 0.99), vec3(0.55, 0.76, 0.86), uNight * 0.72);
        col = mix(col + uSunColor * softSheen * (1.0 - foam), foamCol, foam);

        float edgeFade = 1.0 - smoothstep(0.80, 1.0, bankDist);
        float mouthFade = 1.0 - smoothstep(0.42, 1.0, vSeaBlend);
        float alpha = clamp(max(mix(0.74, 0.48, bankDist), foam * 0.86) * edgeFade * mouthFade, 0.0, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  for (const rc of riverCurves) {
    const pts = rc.samples;
    const swPos = [];
    const swUv = [];
    const swSea = [];
    const swIdx = [];

    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const cZ = visualCoastZ(p.x);
      const flare = smoothstep(cZ - 14.0, cZ + 5.0, p.z);
      const seaBlend = smoothstep(cZ - 9.0, cZ + 3.0, p.z);
      const wHalfLocal = (rc.def.halfW + 0.42) * (1.0 + flare * 1.45);
      const ySurf = lerp(lerp(0.055, -0.34, p.t), -0.345, flare);
      const uvV = p.s * 0.14;
      swPos.push(
        p.x - p.nx * wHalfLocal, ySurf, p.z - p.nz * wHalfLocal,
        p.x,                     ySurf + 0.012 * (1.0 - flare), p.z,
        p.x + p.nx * wHalfLocal, ySurf, p.z + p.nz * wHalfLocal
      );
      swUv.push(0, uvV, 0.5, uvV, 1, uvV);
      swSea.push(seaBlend, seaBlend, seaBlend);
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const a = i * 3;
      const b = a + 3;
      swIdx.push(a, b, a + 1, a + 1, b, b + 1, a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
    }
    const streamGeo = new THREE.BufferGeometry();
    streamGeo.setAttribute('position', new THREE.Float32BufferAttribute(swPos, 3));
    streamGeo.setAttribute('uv', new THREE.Float32BufferAttribute(swUv, 2));
    streamGeo.setAttribute('aSeaBlend', new THREE.Float32BufferAttribute(swSea, 1));
    streamGeo.setIndex(swIdx);
    streamGeo.computeVertexNormals();

    const streamMesh = new THREE.Mesh(streamGeo, riverWaterMat);
    streamMesh.name = `waterStream_${rc.def.id}`;
    streamMesh.renderOrder = 3;
    group.add(streamMesh);
  }

  // --- 5. Subtle Drifting Aqua Healing Sparkle Motes (strictly inside the 3-lobed lagoon!) ---
  const MOTE_COUNT = 52;
  const mPos = new Float32Array(MOTE_COUNT * 3);
  const mData = [];
  const aRng = mulberry32(449911);
  let mPlaced = 0;
  let mGuard = 0;
  while (mPlaced < MOTE_COUNT && mGuard < 800) {
    mGuard++;
    const bx = 106 + aRng() * 94;
    const bz = 26 + aRng() * 30;
    if (!isInsideLagoon(bx, bz, -2.0)) continue;
    const by = 0.25 + aRng() * 2.6;
    mPos[mPlaced * 3] = bx;
    mPos[mPlaced * 3 + 1] = by;
    mPos[mPlaced * 3 + 2] = bz;
    mData.push({ bx, bz, phase: aRng(), speed: 0.14 + aRng() * 0.16, drift: 0.6 + aRng() * 1.1, rise: 2.2 + aRng() * 2.2 });
    mPlaced++;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  const moteMat = new THREE.PointsMaterial({
    map: glowTex,
    color: 0x7fffe8,
    size: 1.55,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const aquaMotes = new THREE.Points(moteGeo, moteMat);
  aquaMotes.name = 'healingAquaSparkles';
  aquaMotes.renderOrder = 6;
  aquaMotes.visible = false; // Removed visible white polka-dots over the Healing Lagoon!
  moteMat.opacity = 0;

  // --- 6. Rising Translucent Mist Puffs ---
  const mistPuffs = [];
  const mRng = mulberry32(774411);
  for (let i = 0; i < 24; i++) {
    const smat = new THREE.SpriteMaterial({
      map: puffTex,
      color: 0xe6fffc,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(smat);
    sp.renderOrder = 6;
    group.add(sp);
    mistPuffs.push({
      sprite: sp,
      mat: smat,
      phase: i / 24,
      speed: 0.24 + mRng() * 0.16,
      baseX: cx + (mRng() - 0.5) * 8.8,
      baseZ: plungeZ + (mRng() - 0.35) * 3.4,
      driftX: (mRng() - 0.5) * 3.8,
      driftZ: 0.8 + mRng() * 2.8,
      riseH: 2.4 + mRng() * 2.6,
      baseScale: 2.2 + mRng() * 1.5,
    });
  }

  return { group, wfUniforms, mistPuffs, aquaMotes, mData, moteMat, lilyItems };
}

// ============================================================================
// LAYER 06 · EXACT DIAGONAL WOODEN PIER & BOBBING ROWBOAT (boatMesh)
// ============================================================================
function createCurvedRowboat(THREE, woodTex, darkWoodTex, glowTex) {
  const boat = new THREE.Group();
  boat.name = 'rowboatMesh';

  // Lofted curved wooden Sandal hull along local X (-3.2 stern .. +3.55 bow)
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
      const cr = lerp(0.95, 0.86, trimBand);
      const cg = lerp(0.90, 0.46, trimBand);
      const cb = lerp(0.83, 0.36, trimBand);
      hullCol.push(cr, cg, cb);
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

  const hullTex = woodTex.clone();
  hullTex.needsUpdate = true;
  hullTex.wrapS = THREE.RepeatWrapping;
  hullTex.wrapT = THREE.RepeatWrapping;

  const hullMat = new THREE.MeshStandardMaterial({
    map: hullTex,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  boat.add(hullMesh);

  const trimMat = new THREE.MeshStandardMaterial({
    map: darkWoodTex,
    roughness: 0.85,
    metalness: 0.04,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9b166,
    roughness: 0.35,
    metalness: 0.78,
  });

  // Curved wooden gunwale cap rails running along port & starboard edges
  for (const side of [-1, 1]) {
    const railPts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      railPts.push(new THREE.Vector3(lerp(-3.2, 3.55, u), sandalSheerY(u) + 0.03, side * sandalHalfBeam(u)));
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const rail = new THREE.Mesh(new THREE.TubeGeometry(railCurve, 22, 0.075, 7, false), trimMat);
    rail.castShadow = true;
    boat.add(rail);
  }

  // Stern transom closing board
  const transom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.82, 0.96), trimMat);
  transom.position.set(-3.16, 0.44, 0);
  transom.rotation.z = -0.18;
  transom.castShadow = true;
  boat.add(transom);

  // 7 curved inner structural wooden hull ribs
  const ribUs = [0.16, 0.27, 0.38, 0.50, 0.62, 0.73, 0.84];
  for (const u of ribUs) {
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
    const ribCurve = new THREE.CatmullRomCurve3(ribPts);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 12, 0.048, 5, false), trimMat);
    boat.add(rib);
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
  const bilgeFloor = new THREE.Mesh(bilgeGeo, trimMat);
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
  const seatSpecs = [
    { x: -1.15, y: 0.55, w: 0.62 },
    { x: 1.05,  y: 0.55, w: 0.62 },
  ];
  for (const st of seatSpecs) {
    const u = clamp((st.x + 3.2) / 6.75, 0.05, 0.95);
    const benchD = sandalInnerHB(u, st.y) * 1.94;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(st.w, 0.11, benchD), trimMat);
    bench.position.set(st.x, st.y, 0);
    bench.castShadow = true;
    bench.receiveShadow = true;
    boat.add(bench);
  }

  // Coiled rope + bow mooring ring mounted on bow stem post (+X)
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0xc9ae7e, roughness: 0.94 });
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.065, 8, 18), ropeMat);
  coil.rotation.x = Math.PI * 0.5;
  coil.position.set(2.48, 0.62, 0);
  boat.add(coil);

  const bowStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.62, 8), trimMat);
  bowStem.position.set(3.48, 0.92, 0);
  bowStem.rotation.z = -0.25;
  boat.add(bowStem);

  const mooringRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.036, 8, 16), brassMat);
  mooringRing.position.set(3.64, 0.86, 0);
  mooringRing.rotation.y = Math.PI * 0.5;
  boat.add(mooringRing);

  // 2 pivoted wooden oars mounted in brass oarlocks for animated rowing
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

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 3.1, 8), trimMat);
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

  // Warm stern lantern (-X)
  const sternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.065, 1.15, 8), trimMat);
  sternPost.position.set(-3.08, 1.16, 0);
  sternPost.rotation.z = 0.20;
  boat.add(sternPost);

  const lanternArm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.07), brassMat);
  lanternArm.position.set(-3.26, 1.66, 0);
  boat.add(lanternArm);

  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 6), brassMat);
  lanternCap.position.set(-3.36, 1.54, 0);
  boat.add(lanternCap);

  const boatLanternMat = new THREE.MeshStandardMaterial({
    color: 0xffdf9a,
    emissive: new THREE.Color(0xffb44c),
    emissiveIntensity: 0.85,
    roughness: 0.32,
  });
  const lanternBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.10, 0.24, 8), boatLanternMat);
  lanternBulb.position.set(-3.36, 1.38, 0);
  boat.add(lanternBulb);

  const boatGlowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd28a,
    transparent: true,
    opacity: 0.50,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const boatGlow = new THREE.Sprite(boatGlowMat);
  boatGlow.position.set(-3.36, 1.38, 0);
  boatGlow.scale.set(2.2, 2.2, 2.2);
  boat.add(boatGlow);

  boat.scale.setScalar(1.36);
  boat.position.set(BOAT_DOCK.x, -0.31, BOAT_DOCK.z);
  boat.userData.lanternMat = boatLanternMat;
  boat.userData.glowMat = boatGlowMat;
  boat.userData.oarPivots = oarPivots;
  boat.userData.rowBlend = 0;

  return boat;
}

function buildLayer06Pier(THREE, woodTex, glowTex) {
  const group = new THREE.Group();
  group.name = 'layer06_pier';

  // Exact OBB basis from 520x340 config.js: PIER_A (326,244) -> PIER_B (360,276), PIER_HW = 5.6
  const dx = PIER_B.x - PIER_A.x;
  const dz = PIER_B.z - PIER_A.z;
  const pierLen = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);

  // Oriented pier root positioned directly at PIER_A
  const pierRoot = new THREE.Group();
  pierRoot.name = 'diagonalPierOBB';
  pierRoot.position.set(PIER_A.x, 0, PIER_A.z);
  pierRoot.rotation.y = yaw;
  group.add(pierRoot);

  //Note: In pierRoot local coords (with rotation.y = atan2(dx, dz)):
  // local (lx, ly, lz) maps to world:
  //   wx = PIER_A.x + lx * cos(yaw) + lz * sin(yaw) = PIER_A.x + lx * (dz/len) + lz * (dx/len)
  //   wz = PIER_A.z - lx * sin(yaw) + lz * cos(yaw) = PIER_A.z - lx * (dx/len) + lz * (dz/len)
  // Compare with config.js pierUV:
  //   u * len = lz  (lz in [-0.15*len .. 1.0*len])
  //   v = -lx       (lx in [-PIER_HW .. +PIER_HW], where +lx is East/+X boat-dock side!)

  const deckTex = woodTex.clone();
  deckTex.needsUpdate = true;
  deckTex.wrapS = THREE.RepeatWrapping;
  deckTex.wrapT = THREE.RepeatWrapping;
  deckTex.repeat.set(3, 11);

  const darkWoodTex = makeWoodPlankTex('#6e4e32');
  darkWoodTex.wrapS = THREE.RepeatWrapping;
  darkWoodTex.wrapT = THREE.RepeatWrapping;

  const deckMat = new THREE.MeshStandardMaterial({
    map: deckTex,
    roughness: 0.87,
    metalness: 0.02,
  });

  const beamMat = new THREE.MeshStandardMaterial({
    map: darkWoodTex,
    roughness: 0.90,
    metalness: 0.02,
  });

  const deckW = PIER_HW * 2; // 10.8 exact width
  const deckThick = 0.24;
  const deckTopY = 1.05;

  // 1. Main Flat Plank Deck from PIER_A (lz = 0) to PIER_B (lz = pierLen) at y = 1.05
  const mainDeck = new THREE.Mesh(
    new THREE.BoxGeometry(deckW, deckThick, pierLen),
    deckMat
  );
  mainDeck.position.set(0, deckTopY - deckThick * 0.5, pierLen * 0.5);
  mainDeck.receiveShadow = true;
  mainDeck.castShadow = true;
  pierRoot.add(mainDeck);

  // Edge guard curb timbers along lx = ±(PIER_HW - 0.18)
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.32, pierLen),
      beamMat
    );
    curb.position.set(side * (PIER_HW - 0.17), deckTopY - 0.04, pierLen * 0.5);
    curb.castShadow = true;
    curb.receiveShadow = true;
    pierRoot.add(curb);
  }

  // Front tip header beam at PIER_B
  const tipBeam = new THREE.Mesh(new THREE.BoxGeometry(deckW + 0.12, 0.34, 0.36), beamMat);
  tipBeam.position.set(0, deckTopY - 0.05, pierLen - 0.12);
  tipBeam.castShadow = true;
  pierRoot.add(tipBeam);

  // 2. Sloped Entrance Ramp at PIER_A (u = -0.15 .. 0.0 -> lz = -5.73 .. 0) so player steps up seamlessly
  const rampHoriz = 0.15 * pierLen; // 5.731m exact match to isOnPier u >= -0.15
  const rampRise = deckTopY - 0.05; // 1.00m rise from road/ground y=0.05 to y=1.05
  const rampHypot = Math.hypot(rampHoriz, rampRise);
  const rampPitch = Math.atan2(rampRise, rampHoriz);

  const rampTex = woodTex.clone();
  rampTex.needsUpdate = true;
  rampTex.repeat.set(3, 2);
  const rampMat = new THREE.MeshStandardMaterial({
    map: rampTex,
    roughness: 0.88,
    metalness: 0.02,
  });

  const rampMesh = new THREE.Mesh(
    new THREE.BoxGeometry(deckW, deckThick, rampHypot + 0.16),
    rampMat
  );
  rampMesh.position.set(0, 0.05 + rampRise * 0.5 - deckThick * 0.45, -rampHoriz * 0.5);
  rampMesh.rotation.x = -rampPitch;
  rampMesh.receiveShadow = true;
  rampMesh.castShadow = true;
  pierRoot.add(rampMesh);

  // Under-deck transverse cross-joists
  const pilingU = [0.0, 0.2, 0.4, 0.6, 0.8, 1.0];
  for (const u of pilingU) {
    const lz = u * pierLen;
    const joist = new THREE.Mesh(new THREE.BoxGeometry(deckW - 0.2, 0.30, 0.42), beamMat);
    joist.position.set(0, deckTopY - deckThick - 0.14, lz);
    joist.castShadow = true;
    pierRoot.add(joist);
  }

  // 3. Thick Wooden Pilings extending all the way down into the seabed (y = -6.0) up to bollard tops
  const pilingTopY = 1.68;
  const pilingBotY = -6.0;
  const pilingH = pilingTopY - pilingBotY; // 7.68m
  const pilingGeo = new THREE.CylinderGeometry(0.42, 0.47, pilingH, 12);

  // Add subtle wet-wood / marine algae darkening near water & seabed via vertex colors
  const pPos = pilingGeo.attributes.position;
  const pCols = new Float32Array(pPos.count * 3);
  for (let i = 0; i < pPos.count; i++) {
    const wy = pPos.getY(i) + (pilingTopY + pilingBotY) * 0.5;
    const dryT = smoothstep(-0.5, 0.55, wy);
    const algae = smoothstep(-1.4, -0.35, wy) * (1.0 - smoothstep(-0.2, 0.35, wy));
    let r = lerp(0.50, 1.0, dryT) - algae * 0.12;
    let g = lerp(0.54, 0.98, dryT) + algae * 0.06;
    let b = lerp(0.48, 0.94, dryT) - algae * 0.10;
    pCols[i * 3] = clamp(r, 0.3, 1.05);
    pCols[i * 3 + 1] = clamp(g, 0.3, 1.05);
    pCols[i * 3 + 2] = clamp(b, 0.3, 1.05);
  }
  pilingGeo.setAttribute('color', new THREE.BufferAttribute(pCols, 3));

  const pilingMat = new THREE.MeshStandardMaterial({
    map: darkWoodTex,
    vertexColors: true,
    roughness: 0.91,
    metalness: 0.02,
  });

  const capGeo = new THREE.CylinderGeometry(0.36, 0.44, 0.12, 12);
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x3b3835,
    roughness: 0.62,
    metalness: 0.55,
  });
  const bandGeo = new THREE.CylinderGeometry(0.445, 0.445, 0.09, 12);
  const ropeMat = new THREE.MeshStandardMaterial({
    color: 0xcab082,
    roughness: 0.95,
    metalness: 0.0,
  });

  const sideX = PIER_HW - 0.52; // ±4.88
  const bollardTops = { left: [], right: [] };

  for (let i = 0; i < pilingU.length; i++) {
    const lz = pilingU[i] * pierLen;
    for (const side of [-1, 1]) {
      const lx = side * sideX;
      const post = new THREE.Mesh(pilingGeo, pilingMat);
      post.position.set(lx, (pilingTopY + pilingBotY) * 0.5, lz);
      post.castShadow = true;
      post.receiveShadow = true;
      pierRoot.add(post);

      const cap = new THREE.Mesh(capGeo, beamMat);
      cap.position.set(lx, pilingTopY + 0.05, lz);
      cap.castShadow = true;
      pierRoot.add(cap);

      const band = new THREE.Mesh(bandGeo, ironMat);
      band.position.set(lx, pilingTopY - 0.16, lz);
      pierRoot.add(band);

      // Coiled rope collar wrapped around bollard post
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.06, 7, 16), ropeMat);
      collar.rotation.x = Math.PI * 0.5;
      collar.position.set(lx, pilingTopY - 0.28, lz);
      pierRoot.add(collar);

      if (side < 0) bollardTops.left.push(new THREE.Vector3(lx, pilingTopY - 0.22, lz));
      else bollardTops.right.push(new THREE.Vector3(lx, pilingTopY - 0.22, lz));
    }
  }

  // Slack catenary nautical rope swags between bollards (leave last East bay open for boat boarding!)
  function addRopeSwag(p0, p1) {
    const mid = p0.clone().lerp(p1, 0.5);
    mid.y -= 0.34;
    const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
    const rGeo = new THREE.TubeGeometry(curve, 14, 0.055, 7, false);
    const rMesh = new THREE.Mesh(rGeo, ropeMat);
    rMesh.castShadow = true;
    pierRoot.add(rMesh);
  }

  for (let i = 0; i < bollardTops.left.length - 1; i++) {
    addRopeSwag(bollardTops.left[i], bollardTops.left[i + 1]);
  }
  for (let i = 0; i < bollardTops.right.length - 2; i++) {
    // Leave last span (u = 0.8..1.0 on +lx East side) open for stepping down to BOAT_DOCK!
    addRopeSwag(bollardTops.right[i], bollardTops.right[i + 1]);
  }

  // Small wooden boat-boarding side step & coiled mooring rope on the East docking bay (u ~ 0.90, +lx)
  const dockStep = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.20, 2.8), deckMat);
  dockStep.position.set(PIER_HW + 0.32, 0.48, pierLen * 0.90);
  dockStep.castShadow = true;
  dockStep.receiveShadow = true;
  pierRoot.add(dockStep);

  const deckCoil = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 8, 18), ropeMat);
  deckCoil.rotation.x = Math.PI * 0.5;
  deckCoil.position.set(PIER_HW - 1.15, deckTopY + 0.06, pierLen * 0.93);
  pierRoot.add(deckCoil);

  // 4. Warm Timber & Wrought-Iron Lantern Post at Pier Tip (West/South tip corner)
  const lxPost = -(PIER_HW - 0.95);
  const lzPost = pierLen - 0.95;

  const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 3.35, 10), beamMat);
  lampPost.position.set(lxPost, deckTopY + 1.65, lzPost);
  lampPost.castShadow = true;
  pierRoot.add(lampPost);

  const lampArm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.13, 0.13), ironMat);
  lampArm.position.set(lxPost + 0.38, deckTopY + 3.18, lzPost);
  lampArm.castShadow = true;
  pierRoot.add(lampArm);

  const lampBrace = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.09, 0.09), ironMat);
  lampBrace.position.set(lxPost + 0.22, deckTopY + 2.94, lzPost);
  lampBrace.rotation.z = 0.68;
  pierRoot.add(lampBrace);

  const lanternX = lxPost + 0.78;
  const lanternY = deckTopY + 2.86;

  const lampCap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 6), ironMat);
  lampCap.position.set(lanternX, lanternY + 0.24, lzPost);
  pierRoot.add(lampCap);

  const pierLanternMat = new THREE.MeshStandardMaterial({
    color: 0xffe6ad,
    emissive: new THREE.Color(0xffb84d),
    emissiveIntensity: 0.85,
    roughness: 0.3,
  });
  const lampGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.16, 0.34, 6), pierLanternMat);
  lampGlass.position.set(lanternX, lanternY, lzPost);
  pierRoot.add(lampGlass);

  const pierGlowMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffd591,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pierGlow = new THREE.Sprite(pierGlowMat);
  pierGlow.position.set(lanternX, lanternY, lzPost);
  pierGlow.scale.set(3.8, 3.8, 3.8);
  pierRoot.add(pierGlow);

  mergeStaticGroupByMaterial(THREE, pierRoot);

  // 5. Charming Oared Wooden Sandal (boatMesh) moored in world coords at BOAT_DOCK ({ x: 368, z: 278 })
  const boatMesh = createCurvedRowboat(THREE, woodTex, darkWoodTex, glowTex);
  boatMesh.userData.noFreeze = true;
  if (boatMesh.userData.oarPivots) {
    for (const { pivot } of boatMesh.userData.oarPivots) pivot.userData.noFreeze = true;
  }
  group.add(boatMesh);

  return { group, boatMesh, pierLanternMat, pierGlowMat };
}

// ============================================================================
// MAIN BUILDER EXPORT
// ============================================================================
export function buildTerrainAndWater(THREE = THREE_MOD, textures = null) {
  const T = THREE || THREE_MOD;

  const grassTex = resolveTex(textures, 'makeWatercolorGrassTex', ['grass', 'watercolorGrass'], makeWatercolorGrassTex);
  const sandTex  = resolveTex(textures, 'makeSandSeabedTex',      ['sand', 'sandSeabed'],       makeSandSeabedTex);
  const cobbleTex = resolveTex(textures, 'makeCobbleTex',         ['cobble'],                   makeCobbleTex);
  const dirtTex  = resolveTex(textures, 'makeDirtPathTex',        ['dirt', 'dirtPath'],         makeDirtPathTex);
  const stoneTex = resolveTex(textures, 'makeStoneWallTex',       ['stoneWall', 'stone'],       makeStoneWallTex);
  const woodTex  = resolveTex(textures, 'makeWoodPlankTex',       ['wood', 'woodPlank'],        makeWoodPlankTex);
  const puffTex  = resolveTex(textures, 'makeSmokePuffTex',       ['smokePuff', 'smoke'],       makeSmokePuffTex);
  const glowTex  = resolveTex(textures, 'makeLightGlowTex',       ['lightGlow', 'glow'],        makeLightGlowTex);

  const layer01_baseTerrain   = buildLayer01BaseTerrain(T, grassTex);
  const layer02_beachSeabed   = buildLayer02BeachSeabed(T, sandTex);
  const oceanBuilt            = buildLayer03OceanWater(T);
  const layer03_oceanWater    = oceanBuilt.group;
  const roadsBuilt              = buildLayer04RoadsPlaza(T, cobbleTex, dirtTex, stoneTex);
  const layer04_roadsPlaza      = roadsBuilt.group;
  const wfDryBuilt              = buildLayer05aWaterfallDry(T);
  const layer05a_waterfallDry   = wfDryBuilt.group;
  const wfBuilt                 = buildLayer05bWaterfallWater(T, puffTex, glowTex, wfDryBuilt.riverCurves);
  const layer05b_waterfallWater = wfBuilt.group;
  const pierBuilt             = buildLayer06Pier(T, woodTex, glowTex);
  const layer06_pier          = pierBuilt.group;
  const boatMesh              = pierBuilt.boatMesh;

  const daySunColor = new T.Color(0xfff2cc);
  const nightMoonColor = new T.Color(0x9bb8eb);
  const tmpColor = new T.Color();
  const roadAmbSunny  = new T.Color(0xfff8e7).multiplyScalar(0.95 / Math.PI);
  const roadSunSunny  = new T.Color(0xfff2d2).multiplyScalar((1.55 * 0.761) / Math.PI);
  const roadAmbSunset = new T.Color(0xffd0a6).multiplyScalar(0.80 / Math.PI);
  const roadSunSunset = new T.Color(0xff9a5c).multiplyScalar((1.65 * 0.383) / Math.PI);
  const roadAmbRain   = new T.Color(0xbfd0d9).multiplyScalar(0.72 / Math.PI);
  const roadSunRain   = new T.Color(0xd0e2eb).multiplyScalar((0.80 * 0.816) / Math.PI);
  const roadAmbNight  = new T.Color(0x45608a).multiplyScalar(0.52 / Math.PI);
  const roadSunNight  = new T.Color(0x9ec0f5).multiplyScalar((0.65 * 0.785) / Math.PI);

  // Lazy cache for seasonal terrain/sand/snow tinting
  let seasonCacheReady = false;
  let grassBaseMat = null;
  let grassBaseColor = null;
  const autumnGrassTint = new T.Color(0xd1b37c);
  const winterSnowTint = new T.Color(0xf2f7fc);
  let lastSnowMix = -1;
  let lastAutumnMix = -1;

  function update(time = 0, dt = 0.016, opts = {}) {
    const night = clamp(
      Number(opts?.night ?? opts?.uNight ?? opts?.nightFactor ?? (opts?.isNight ? 1 : 0)) || 0,
      0,
      1
    );
    const rain = clamp(
      Number(opts?.rain ?? opts?.uRain ?? opts?.rainFactor ?? (opts?.isRaining || opts?.isRain ? 1 : 0)) || 0,
      0,
      1
    );
    const sunset = clamp(
      Number(opts?.sunset ?? (opts?.isSunset || opts?.weather === 'sunset' ? 1 : 0)) || 0,
      0,
      1
    );
    const snowMix = clamp(Number(opts?.snowMix ?? (opts?.season === 'winter' ? 1 : 0)) || 0, 0, 1);
    const autumnMix = clamp(Number(opts?.autumnMix ?? (opts?.season === 'autumn' ? 1 : 0)) || 0, 0, 1);

    if (!seasonCacheReady) {
      seasonCacheReady = true;
      const gMesh = layer01_baseTerrain.getObjectByName('baseGrassTerrain');
      if (gMesh && gMesh.material && gMesh.material.color) {
        grassBaseMat = gMesh.material;
        grassBaseColor = gMesh.material.color.clone();
      }
    }
    if (grassBaseMat && (Math.abs(snowMix - lastSnowMix) > 0.004 || Math.abs(autumnMix - lastAutumnMix) > 0.004)) {
      lastSnowMix = snowMix;
      lastAutumnMix = autumnMix;
      grassBaseMat.color.copy(grassBaseColor).lerp(autumnGrassTint, autumnMix * 0.72).lerp(winterSnowTint, snowMix * 0.92);
      if (grassBaseMat.map && snowMix > 0.55) grassBaseMat.roughness = 0.96;
    }

    if (opts?.sunColor) {
      tmpColor.set(opts.sunColor);
    } else {
      tmpColor.copy(daySunColor).lerp(nightMoonColor, night);
    }

    // 0. Update Feathered Roads & Central Plaza lighting uniforms (matches MeshStandardMaterial presets)
    const ru = roadsBuilt.uniforms;
    ru.uAmbient.value.copy(roadAmbSunny)
      .lerp(roadAmbRain, rain)
      .lerp(roadAmbSunset, sunset)
      .lerp(roadAmbNight, night);
    ru.uSunColor.value.copy(roadSunSunny)
      .lerp(roadSunRain, rain)
      .lerp(roadSunSunset, sunset)
      .lerp(roadSunNight, night);
    ru.uNight.value = night;

    // 1. Update Ocean ShaderMaterial uniforms + Sea Spray Particles + Volumetric Sea Mist
    const storm = clamp(Number(opts?.storm ?? (opts?.isStorm || opts?.weather === 'storm' ? 1 : 0)) || 0, 0, 1);
    const lightning = clamp(Number(opts?.lightning) || 0, 0, 1.5);
    const ou = oceanBuilt.uniforms;
    ou.uTime.value = time;
    ou.uNight.value = night;
    ou.uRain.value = Math.max(rain, storm);
    ou.uStorm.value = storm;
    ou.uLightning.value = lightning;
    ou.uSunColor.value.copy(tmpColor);
    if (opts?.sunDir && opts.sunDir.isVector3) {
      ou.uSunDir.value.copy(opts.sunDir).normalize();
    }

    // Animate Coastal Wave-Crash Sea Spray Particles (Item 7 & 17)
    if (oceanBuilt.sprayPoints) {
      const spArr = oceanBuilt.sprayPoints.geometry.attributes.position.array;
      const stormMult = 1.0 + storm * 2.1 + rain * 0.85;
      oceanBuilt.sprayMat.size = 1.05 + storm * 0.85;
      oceanBuilt.sprayMat.opacity = clamp((0.36 + storm * 0.44 + rain * 0.18) * lerp(1.0, 0.58, night), 0.1, 0.92);
      for (let i = 0; i < oceanBuilt.sprayMeta.length; i++) {
        const sm = oceanBuilt.sprayMeta[i];
        const life = (time * sm.speed * (1.0 + storm * 0.65) + sm.phase) % 1.0;
        const arc = Math.sin(life * Math.PI);
        spArr[i * 3]     = sm.bx + sm.driftX * life * stormMult;
        spArr[i * 3 + 1] = 0.08 + arc * sm.lift * stormMult;
        spArr[i * 3 + 2] = sm.bz + sm.driftZ * life * stormMult;
      }
      oceanBuilt.sprayPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Animate Volumetric Sea Horizon Mist Banks (Item 6 & 25)
    if (oceanBuilt.seaMistBands) {
      for (const mb of oceanBuilt.seaMistBands) {
        mb.mat.uniforms.uTime.value = time;
        mb.mat.uniforms.uOpacity.value = (0.14 + rain * 0.16 + storm * 0.24 + sunset * 0.08) * mb.opScale;
        mb.mat.uniforms.uMistCol.value.setRGB(
          lerp(0.84, 0.22, night) + sunset * 0.12 + lightning * 0.25,
          lerp(0.93, 0.30, night) - sunset * 0.08 + lightning * 0.28,
          lerp(0.98, 0.46, night) - sunset * 0.16 + lightning * 0.32
        );
      }
    }

    // 2. Update Waterfall Curtain, Pool Ripples, Splash & Stream uniforms
    const wu = wfBuilt.wfUniforms;
    wu.uTime.value = time;
    wu.uNight.value = night;
    wu.uSunColor.value.copy(tmpColor);

    // 3. Animate Rising Translucent Waterfall Mist Puffs, Aqua Motes & Lilies (distance-culled when >145u from Lagoon!)
    const px = opts?.playerPos?.x ?? 260;
    const pz = opts?.playerPos?.z ?? 164;
    const nearLagoon = Math.hypot(px - WATERFALL.poolX, pz - WATERFALL.poolZ) < 145;
    if (nearLagoon) {
      const nightMistFade = lerp(1.0, 0.52, night);
      for (let i = 0; i < wfBuilt.mistPuffs.length; i++) {
        const m = wfBuilt.mistPuffs[i];
        const life = (time * m.speed + m.phase) % 1.0;
        const easeOut = 1.0 - Math.pow(1.0 - life, 2.0);

        m.sprite.position.set(
          m.baseX + m.driftX * easeOut + Math.sin(time * 1.4 + i) * 0.25,
          0.32 + m.riseH * easeOut,
          m.baseZ + m.driftZ * easeOut
        );

        const sc = m.baseScale * (0.55 + life * 1.05);
        m.sprite.scale.set(sc, sc * 0.86, sc);

        const fadeIn = smoothstep(0.0, 0.22, life);
        const fadeOut = 1.0 - smoothstep(0.48, 1.0, life);
        m.mat.opacity = 0.34 * fadeIn * fadeOut * nightMistFade;
      }

      if (wfBuilt.aquaMotes && wfBuilt.mData) {
        const ap = wfBuilt.aquaMotes.geometry.attributes.position;
        for (let i = 0; i < wfBuilt.mData.length; i++) {
          const md = wfBuilt.mData[i];
          const life = (time * md.speed + md.phase) % 1.0;
          ap.setXYZ(
            i,
            md.bx + Math.sin(time * 1.3 + i * 2.1) * md.drift,
            0.18 + life * md.rise,
            md.bz + Math.cos(time * 1.1 + i * 1.7) * md.drift * 0.7
          );
        }
        ap.needsUpdate = true;
        wfBuilt.moteMat.opacity = lerp(0.68, 0.92, night) * (0.85 + 0.15 * Math.sin(time * 2.4));
      }

      // Gentle living bob on floating water lilies
      if (wfBuilt.lilyItems) {
        for (let i = 0; i < wfBuilt.lilyItems.length; i++) {
          const li = wfBuilt.lilyItems[i];
          li.obj.position.y = (li.baseY ?? 0.095) + Math.sin(time * 1.55 + li.phase) * 0.018;
          li.obj.position.x = li.baseX + Math.sin(time * 0.55 + li.phase) * 0.10;
          li.obj.position.z = li.baseZ + Math.cos(time * 0.48 + li.phase) * 0.08;
          li.obj.rotation.y = li.baseRot + Math.sin(time * 0.35 + li.phase) * 0.05;
        }
      }
    }
    if (wfDryBuilt.cattailGroups) {
      const breeze = 1.0 + rain * 0.85;
      for (let i = 0; i < wfDryBuilt.cattailGroups.length; i++) {
        const cg = wfDryBuilt.cattailGroups[i];
        cg.group.rotation.z = Math.sin(time * 1.45 + cg.phase) * 0.055 * breeze;
        cg.group.rotation.x = Math.cos(time * 1.15 + cg.phase * 1.3) * 0.032 * breeze;
      }
    }

    // 4. Gently Bob Wooden Sandal on Waves + Animate Rowing Oars (preserving x/z controlled by main.js)
    const bx = boatMesh.position.x;
    const bz = boatMesh.position.z;
    const wave1 = Math.sin(bx * 0.13 + bz * 0.17 - time * 1.45) * 0.055;
    const wave2 = Math.cos(bx * 0.24 - bz * 0.19 + time * 1.15) * 0.035;
    const stormBoost = 1.0 + rain * 0.45;

    boatMesh.position.y = -0.31 + (wave1 + wave2) * stormBoost;
    boatMesh.rotation.z = Math.cos(bx * 0.13 - time * 1.45) * 0.038 * stormBoost;
    boatMesh.rotation.x = Math.sin(time * 1.25 + bx * 0.07) * 0.045 * stormBoost;

    if (boatMesh.userData.oarPivots) {
      const rowing = Boolean(opts?.inBoat && opts?.boatMoving);
      const targetBlend = rowing ? 1.0 : 0.0;
      const safeDt = Math.min(0.05, Math.max(0.001, dt || 0.016));
      boatMesh.userData.rowBlend = lerp(boatMesh.userData.rowBlend || 0, targetBlend, Math.min(1, safeDt * 6.0));
      const rb = boatMesh.userData.rowBlend;
      const rowPhase = time * 4.8;
      // Smooth forward-dip-pull-lift stroke cycle
      const activeSweep = Math.cos(rowPhase) * 0.56;
      const activeDip = 0.08 + Math.sin(rowPhase) * 0.24;
      for (const { pivot, side } of boatMesh.userData.oarPivots) {
        pivot.rotation.y = side * lerp(-1.16, activeSweep, rb);
        pivot.rotation.x = side * lerp(-0.14, activeDip, rb);
      }
    }

    // 5. Warm Pier, Boat & Bridge Lantern Glow Intensifies Smoothly at Dusk/Night
    const flicker = 1.0 + Math.sin(time * 5.7) * 0.035 + Math.cos(time * 9.3) * 0.02;
    const lampGlow = lerp(0.28, 1.0, night) * flicker;
    pierBuilt.pierLanternMat.emissiveIntensity = lerp(0.45, 1.65, night) * flicker;
    pierBuilt.pierGlowMat.opacity = 0.72 * lampGlow;
    if (roadsBuilt.bridgeLanternMats) {
      const bEm = lerp(0.42, 1.55, night) * flicker;
      for (const bm of roadsBuilt.bridgeLanternMats) bm.emissiveIntensity = bEm;
    }

    if (boatMesh.userData.lanternMat) {
      boatMesh.userData.lanternMat.emissiveIntensity = lerp(0.38, 1.45, night) * flicker;
      boatMesh.userData.glowMat.opacity = 0.58 * lampGlow;
    }
  }

  return {
    layer01_baseTerrain,
    layer02_beachSeabed,
    layer03_oceanWater,
    layer04_roadsPlaza,
    layer05a_waterfallDry,
    layer05b_waterfallWater,
    layer06_pier,
    boatMesh,
    oceanMesh: oceanBuilt.oceanMesh,
    setPlanarReflection(tex, matrix, enabled = true) {
      oceanBuilt.uniforms.uPlanarTex.value = tex || null;
      if (matrix) oceanBuilt.uniforms.uPlanarMatrix.value.copy(matrix);
      oceanBuilt.uniforms.uPlanarEnabled.value = enabled && tex ? 1.0 : 0.0;
    },
    setCausticsEnabled(enabled = true) {
      oceanBuilt.uniforms.uCausticsStrength.value = enabled ? 1.0 : 0.0;
    },
    update,
  };
}
