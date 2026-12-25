// Tiny Glade-Inspired Foliage, Forest & Weather (Layers 10, 11, 12) — 520×340 Edition
// Procedural hand-painted alpha leaf-cluster trees, forked curved trunks, blossom oaks,
// drooping painted pine-bough trees, feathery blossom bushes, lupine flower spires,
// fallen petals, 20k velvet watercolor grass ribbon carpet, dense border forest & weather.
import * as THREE_MOD from '../vendor/three.module.min.js';
import {
  isRoadOrPlaza,
  isBuildingFootprint,
  isWallFootprint,
  isBeachOrSea,
  isPlazaWallGap,
  isInsideLagoon,
  WORLD_W,
  WORLD_H,
  PLAZA,
  PLAZA_WALL_R,
  GARAGE_RACE_ROAD,
  coastZ,
  BUILDINGS,
  WALLS,
  WATERFALL,
  FARM_PLOT,
} from './config.js';

const CHUNK_COLS = 6;
const CHUNK_ROWS = 4;
const CHUNK_COUNT = CHUNK_COLS * CHUNK_ROWS;
const CHUNK_W = WORLD_W / CHUNK_COLS;
const CHUNK_H = WORLD_H / CHUNK_ROWS;

function getChunkIndex(x, z) {
  const cx = clamp(Math.floor(x / CHUNK_W), 0, CHUNK_COLS - 1);
  const cz = clamp(Math.floor(z / CHUNK_H), 0, CHUNK_ROWS - 1);
  return cz * CHUNK_COLS + cx;
}

function addChunkedInstancedMeshes(
  T,
  parentGroup,
  items,
  geo,
  mat,
  namePrefix,
  {
    castShadow = false,
    receiveShadow = true,
    getMatrix,
    getColor = null,
    windPad = 0.75,
    buildGeoForChunk = null,
  } = {}
) {
  if (!items || !items.length || !geo) return [];
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  const baseSphere = geo.boundingSphere;
  const buckets = Array.from({ length: CHUNK_COUNT }, () => []);
  for (let i = 0; i < items.length; i++) {
    buckets[getChunkIndex(items[i].x, items[i].z)].push(items[i]);
  }

  const meshes = [];
  const d = new T.Object3D();
  const cTmp = new T.Color();
  const worldCenter = new T.Vector3();

  for (let ci = 0; ci < CHUNK_COUNT; ci++) {
    const chunkItems = buckets[ci];
    if (!chunkItems.length) continue;

    const chunkGeo = buildGeoForChunk ? buildGeoForChunk(chunkItems) : geo;
    const im = new T.InstancedMesh(chunkGeo, mat, chunkItems.length);
    im.name = `${namePrefix}_c${ci}`;
    im.castShadow = castShadow;
    im.receiveShadow = receiveShadow;
    im.frustumCulled = true;

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    const centers = new Float32Array(chunkItems.length * 3);
    const radii = new Float32Array(chunkItems.length);

    for (let i = 0; i < chunkItems.length; i++) {
      const it = chunkItems[i];
      getMatrix(it, d, i);
      d.updateMatrix();
      im.setMatrixAt(i, d.matrix);
      if (getColor) {
        getColor(it, cTmp, i);
        im.setColorAt(i, cTmp);
      }

      worldCenter.copy(baseSphere.center).applyMatrix4(d.matrix);
      const maxS = Math.max(Math.abs(d.scale.x), Math.abs(d.scale.y), Math.abs(d.scale.z));
      centers[i * 3] = worldCenter.x;
      centers[i * 3 + 1] = worldCenter.y;
      centers[i * 3 + 2] = worldCenter.z;
      radii[i] = baseSphere.radius * maxS;

      if (worldCenter.x < minX) minX = worldCenter.x;
      if (worldCenter.y < minY) minY = worldCenter.y;
      if (worldCenter.z < minZ) minZ = worldCenter.z;
      if (worldCenter.x > maxX) maxX = worldCenter.x;
      if (worldCenter.y > maxY) maxY = worldCenter.y;
      if (worldCenter.z > maxZ) maxZ = worldCenter.z;
    }

    const bx = (minX + maxX) * 0.5;
    const by = (minY + maxY) * 0.5;
    const bz = (minZ + maxZ) * 0.5;
    let maxR = 0.01;
    for (let i = 0; i < chunkItems.length; i++) {
      const dx = centers[i * 3] - bx;
      const dy = centers[i * 3 + 1] - by;
      const dz = centers[i * 3 + 2] - bz;
      const r = Math.hypot(dx, dy, dz) + radii[i];
      if (r > maxR) maxR = r;
    }

    im.boundingSphere = new T.Sphere(new T.Vector3(bx, by, bz), maxR + windPad);
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    parentGroup.add(im);
    meshes.push(im);
  }
  return meshes;
}

// ---------------------------------------------------------------------------
// Deterministic Seeded PRNG, Smooth 2D Noise & Spatial Hash Grid
// ---------------------------------------------------------------------------
function createRng(seed = 0x5c191ade) {
  let s = seed >>> 0;
  return function rng() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iz, seed = 1337) {
  let n = Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise2D(x, z, scale = 0.04, seed = 1337) {
  const sx = x * scale;
  const sz = z * scale;
  const ix = Math.floor(sx);
  const iz = Math.floor(sz);
  const fx = sx - ix;
  const fz = sz - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz, seed);
  const b = hash2D(ix + 1, iz, seed);
  const c = hash2D(ix, iz + 1, seed);
  const d = hash2D(ix + 1, iz + 1, seed);
  return (a * (1 - ux) + b * ux) * (1 - uz) + (c * (1 - ux) + d * ux) * uz;
}

function fbm2D(x, z, scale = 0.035, seed = 1337) {
  return (
    noise2D(x, z, scale, seed) * 0.62 +
    noise2D(x, z, scale * 2.13, seed + 97) * 0.26 +
    noise2D(x, z, scale * 4.37, seed + 251) * 0.12
  );
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0 || 1e-6)));
  return t * t * (3 - 2 * t);
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function createSpatialHash(cellSize = 8) {
  const buckets = new Map();
  const key = (cx, cz) => `${cx},${cz}`;

  return {
    add(x, z) {
      const cx = Math.floor(x / cellSize);
      const cz = Math.floor(z / cellSize);
      const k = key(cx, cz);
      let list = buckets.get(k);
      if (!list) {
        list = [];
        buckets.set(k, list);
      }
      list.push(x, z);
    },
    hasNeighborWithin(x, z, minDist) {
      const cx0 = Math.floor((x - minDist) / cellSize);
      const cx1 = Math.floor((x + minDist) / cellSize);
      const cz0 = Math.floor((z - minDist) / cellSize);
      const cz1 = Math.floor((z + minDist) / cellSize);
      const minD2 = minDist * minDist;
      for (let cz = cz0; cz <= cz1; cz++) {
        for (let cx = cx0; cx <= cx1; cx++) {
          const list = buckets.get(key(cx, cz));
          if (!list) continue;
          for (let i = 0; i < list.length; i += 2) {
            const dx = x - list[i];
            const dz = z - list[i + 1];
            if (dx * dx + dz * dz < minD2) return true;
          }
        }
      }
      return false;
    },
  };
}

// ---------------------------------------------------------------------------
// Alpha RGB Edge-Bleed Dilation (Eliminates Black Mipmap Fringes on Cards!)
// ---------------------------------------------------------------------------
function dilateAlphaRGB(ctx, w, h, fallbackR, fallbackG, fallbackB, passes = 3, verticalFn = null) {
  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const total = w * h;
  const srcRGB = new Uint8ClampedArray(total * 3);
  const solid = new Uint8Array(total);
  const nextSolid = new Uint8Array(total);

  for (let i = 0; i < total; i++) {
    const p = i * 4;
    if (data[p + 3] > 28) {
      solid[i] = 1;
      srcRGB[i * 3] = data[p];
      srcRGB[i * 3 + 1] = data[p + 1];
      srcRGB[i * 3 + 2] = data[p + 2];
    }
  }

  for (let pass = 0; pass < passes; pass++) {
    nextSolid.set(solid);
    for (let y = 0; y < h; y++) {
      const y0 = y > 0 ? y - 1 : 0;
      const y1 = y < h - 1 ? y + 1 : h - 1;
      for (let x = 0; x < w; x++) {
        const idx = y * w + x;
        if (solid[idx]) continue;
        const x0 = x > 0 ? x - 1 : 0;
        const x1 = x < w - 1 ? x + 1 : w - 1;
        let sr = 0;
        let sg = 0;
        let sb = 0;
        let cnt = 0;
        for (let ny = y0; ny <= y1; ny++) {
          for (let nx = x0; nx <= x1; nx++) {
            const ni = ny * w + nx;
            if (solid[ni]) {
              sr += srcRGB[ni * 3];
              sg += srcRGB[ni * 3 + 1];
              sb += srcRGB[ni * 3 + 2];
              cnt++;
            }
          }
        }
        if (cnt > 0) {
          srcRGB[idx * 3] = Math.round(sr / cnt);
          srcRGB[idx * 3 + 1] = Math.round(sg / cnt);
          srcRGB[idx * 3 + 2] = Math.round(sb / cnt);
          nextSolid[idx] = 1;
        }
      }
    }
    solid.set(nextSolid);
  }

  for (let y = 0; y < h; y++) {
    const vCol = verticalFn ? verticalFn(y / Math.max(1, h - 1)) : null;
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      if (data[p + 3] <= 28) {
        if (solid[idx]) {
          data[p] = srcRGB[idx * 3];
          data[p + 1] = srcRGB[idx * 3 + 1];
          data[p + 2] = srcRGB[idx * 3 + 2];
        } else if (vCol) {
          data[p] = vCol[0];
          data[p + 1] = vCol[1];
          data[p + 2] = vCol[2];
        } else {
          data[p] = fallbackR;
          data[p + 1] = fallbackG;
          data[p + 2] = fallbackB;
        }
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function finalizeAlphaCanvasTex(T, canvas, wrapS = 'clamp', wrapT = 'clamp', anisotropy = 8) {
  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = wrapS === 'repeat' ? T.RepeatWrapping : T.ClampToEdgeWrapping;
  tex.wrapT = wrapT === 'repeat' ? T.RepeatWrapping : T.ClampToEdgeWrapping;
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  if ('SRGBColorSpace' in T) {
    tex.colorSpace = T.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

function makeFallbackSolidTex(T, r, g, b, a = 255) {
  const tex = new T.DataTexture(new Uint8Array([r, g, b, a]), 1, 1);
  tex.needsUpdate = true;
  return tex;
}

function makeFallbackRadialTex(T, innerCss, outerCss) {
  if (typeof document === 'undefined') {
    return makeFallbackSolidTex(T, 255, 255, 255, 220);
  }
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  g.addColorStop(0, innerCss);
  g.addColorStop(0.45, outerCss);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new T.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function makeCloudShadowTex(T, baseSmokeTex) {
  if (typeof document === 'undefined') {
    return baseSmokeTex || makeFallbackRadialTex(T, 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0.3)');
  }
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 128, 128);
  const lobes = [
    { x: 64, y: 66, r: 48, a: 0.72 },
    { x: 42, y: 62, r: 36, a: 0.58 },
    { x: 88, y: 64, r: 38, a: 0.58 },
    { x: 58, y: 48, r: 34, a: 0.48 },
    { x: 76, y: 76, r: 32, a: 0.45 },
  ];
  for (let i = 0; i < lobes.length; i++) {
    const l = lobes[i];
    const g = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r);
    g.addColorStop(0, `rgba(255,255,255,${l.a})`);
    g.addColorStop(0.55, `rgba(255,255,255,${(l.a * 0.48).toFixed(3)})`);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new T.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Hand-Painted Tiny Glade Alpha Foliage Textures (CanvasTexture!)
// ---------------------------------------------------------------------------
function drawWatercolorLeaf(ctx, x, y, angle, len, wid, fillHex, tipHex, veinRgba, softEdgeRgba) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(len * 0.24, -wid * 0.92, len * 0.72, -wid * 0.78, len, 0);
  ctx.bezierCurveTo(len * 0.72, wid * 0.78, len * 0.24, wid * 0.92, 0, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, -wid * 0.2, len, wid * 0.15);
  grad.addColorStop(0, fillHex);
  grad.addColorStop(1, tipHex);
  ctx.fillStyle = grad;
  ctx.fill();

  if (softEdgeRgba) {
    ctx.strokeStyle = softEdgeRgba;
    ctx.lineWidth = Math.max(0.8, wid * 0.08);
    ctx.stroke();
  }

  if (veinRgba) {
    ctx.strokeStyle = veinRgba;
    ctx.lineWidth = Math.max(0.9, wid * 0.075);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(len * 0.12, 0);
    ctx.lineTo(len * 0.76, 0);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlossomCluster(ctx, cx, cy, count, radius, rng) {
  const petalCols = ['#fffdf7', '#faf3e4', '#f8eae7', '#fffaf0'];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.7;
    const d = (i === 0 ? 0.1 : 0.45 + rng() * 0.58) * radius;
    const fx = cx + Math.cos(a) * d;
    const fy = cy + Math.sin(a) * d;
    const pr = 5.2 + rng() * 4.4;
    const col = petalCols[Math.floor(rng() * petalCols.length)];
    const petals = rng() > 0.35 ? 5 : 4;
    const rot = rng() * Math.PI * 2;

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(rot);
    // Soft pale halo beneath blossom for airy painterly lift
    ctx.fillStyle = 'rgba(244, 240, 224, 0.35)';
    ctx.beginPath();
    ctx.arc(0, 0, pr * 1.38, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = col;
    for (let p = 0; p < petals; p++) {
      const pa = (p / petals) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(pa) * pr * 0.56,
        Math.sin(pa) * pr * 0.56,
        pr * 0.52,
        pr * 0.38,
        pa,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
    ctx.fillStyle = rng() > 0.5 ? '#eed178' : '#e6bc66';
    ctx.beginPath();
    ctx.arc(0, 0, pr * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function makeLeafClusterTex(T, withBlossoms = false) {
  if (typeof document === 'undefined') {
    return makeFallbackSolidTex(T, 128, 168, 96, 255);
  }
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const rng = createRng(withBlossoms ? 0x4b1055a : 0x4eaf1c3);
  const cx = size * 0.5;
  const cy = size * 0.5;

  // Delicate organic twigs tucked inside leaf spray
  const subClusters = [
    { x: cx, y: cy, r: 92 },
    { x: cx - 104, y: cy - 66, r: 78 },
    { x: cx + 108, y: cy - 58, r: 76 },
    { x: cx - 116, y: cy + 54, r: 74 },
    { x: cx + 104, y: cy + 62, r: 74 },
    { x: cx - 8, y: cy - 122, r: 72 },
    { x: cx + 16, y: cy + 114, r: 66 },
  ];

  ctx.strokeStyle = 'rgba(92, 76, 56, 0.72)';
  ctx.lineCap = 'round';
  for (let i = 1; i < subClusters.length; i++) {
    const sc = subClusters[i];
    ctx.lineWidth = 4.5 + rng() * 2.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 16);
    ctx.quadraticCurveTo(
      (cx + sc.x) * 0.5 + (rng() - 0.5) * 32,
      (cy + sc.y) * 0.5 + (rng() - 0.5) * 26,
      sc.x,
      sc.y
    );
    ctx.stroke();
  }

  // Neutral-bright watercolor leaf shades so vertex colors + instance tint sculpt warm cream-sage vs cool moss!
  const deepLeaves = withBlossoms
    ? ['#6f8c66', '#79996d', '#688662']
    : ['#74925c', '#7c9c62', '#6e8c58'];
  const midLeaves = withBlossoms
    ? ['#96b482', '#a2bf8c', '#8daa79']
    : ['#9eba72', '#a9c478', '#96b46b'];
  const tipLeaves = withBlossoms
    ? ['#cde0a8', '#d7e6b6', '#c2d89f']
    : ['#d2e096', '#dce6a2', '#c8d98b'];
  const brightTips = withBlossoms
    ? ['#eaf0cd', '#f2f3d8']
    : ['#e8ecae', '#eef0bc'];

  // Layer 1: Inner shaded rounded leaves filling cluster core softly
  for (let s = 0; s < subClusters.length; s++) {
    const sc = subClusters[s];
    const n = s === 0 ? 30 : 20;
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * sc.r * 0.78;
      const lx = sc.x + Math.cos(a) * d;
      const ly = sc.y + Math.sin(a) * d;
      if (Math.hypot(lx - cx, ly - cy) > size * 0.43) continue;
      const outAng = Math.atan2(ly - sc.y, lx - sc.x) + (rng() - 0.5) * 0.9;
      const len = 34 + rng() * 24;
      const wid = len * (0.40 + rng() * 0.14);
      const base = deepLeaves[Math.floor(rng() * deepLeaves.length)];
      const tip = midLeaves[Math.floor(rng() * midLeaves.length)];
      drawWatercolorLeaf(ctx, lx, ly, outAng, len, wid, base, tip, 'rgba(62,84,48,0.22)', 'rgba(54,74,42,0.16)');
    }
  }

  // Layer 2: Lush mid-outer rounded overlapping watercolor leaves creating scalloped silhouette
  for (let s = 0; s < subClusters.length; s++) {
    const sc = subClusters[s];
    const n = s === 0 ? 22 : 17;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const d = (0.34 + rng() * 0.58) * sc.r;
      const lx = sc.x + Math.cos(a) * d;
      const ly = sc.y + Math.sin(a) * d;
      if (Math.hypot(lx - cx, ly - cy) > size * 0.44) continue;
      const outAng = a + (rng() - 0.5) * 0.65;
      const len = 30 + rng() * 22;
      const wid = len * (0.42 + rng() * 0.14);
      const base = midLeaves[Math.floor(rng() * midLeaves.length)];
      const tip = tipLeaves[Math.floor(rng() * tipLeaves.length)];
      drawWatercolorLeaf(ctx, lx, ly, outAng, len, wid, base, tip, 'rgba(232,240,185,0.28)', 'rgba(72,96,52,0.12)');
    }
  }

  // Layer 3: Sunlit top-accent individual leaves catching warm cream light
  for (let i = 0; i < 42; i++) {
    const sc = subClusters[Math.floor(rng() * subClusters.length)];
    const a = rng() * Math.PI * 2;
    const d = rng() * sc.r * 0.82;
    const lx = sc.x + Math.cos(a) * d;
    const ly = sc.y + Math.sin(a) * d;
    if (Math.hypot(lx - cx, ly - cy) > size * 0.42) continue;
    const len = 24 + rng() * 18;
    const wid = len * (0.42 + rng() * 0.14);
    const base = tipLeaves[Math.floor(rng() * tipLeaves.length)];
    const tip = brightTips[Math.floor(rng() * brightTips.length)];
    drawWatercolorLeaf(ctx, lx, ly, a + (rng() - 0.5) * 0.8, len, wid, base, tip, 'rgba(255,255,228,0.34)', null);
  }

  // Flowering variant: sprinkle delicate cream/ivory/blush-white blossom speckles!
  if (withBlossoms) {
    for (let s = 0; s < subClusters.length; s++) {
      const sc = subClusters[s];
      drawBlossomCluster(ctx, sc.x + (rng() - 0.5) * 28, sc.y + (rng() - 0.5) * 28, 3 + Math.floor(rng() * 3), 24 + rng() * 16, rng);
      drawBlossomCluster(ctx, sc.x + (rng() - 0.5) * 58, sc.y + (rng() - 0.5) * 54, 2 + Math.floor(rng() * 2), 18 + rng() * 12, rng);
    }
    for (let k = 0; k < 16; k++) {
      const a = rng() * Math.PI * 2;
      const d = 32 + rng() * 165;
      drawBlossomCluster(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + Math.floor(rng() * 2), 12 + rng() * 10, rng);
    }
  }

  dilateAlphaRGB(ctx, size, size, withBlossoms ? 140 : 146, withBlossoms ? 172 : 176, withBlossoms ? 120 : 108, 4);
  return finalizeAlphaCanvasTex(T, c, 'clamp', 'clamp', 8);
}

function makePineBoughTex(T) {
  if (typeof document === 'undefined') {
    return makeFallbackSolidTex(T, 72, 118, 76, 255);
  }
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const rng = createRng(0x91e8074);
  const rootX = size * 0.5;
  const rootY = 34;

  // Soft arched branchlets fanning outward & drooping gracefully downward
  const boughs = [
    { angle: Math.PI * 0.5, len: 430, curve: 0, width: 10 },
    { angle: Math.PI * 0.5 - 0.44, len: 365, curve: -24, width: 8 },
    { angle: Math.PI * 0.5 + 0.44, len: 365, curve: 24, width: 8 },
    { angle: Math.PI * 0.5 - 0.80, len: 295, curve: -32, width: 7 },
    { angle: Math.PI * 0.5 + 0.80, len: 295, curve: 32, width: 7 },
    { angle: Math.PI * 0.5 - 1.08, len: 215, curve: -20, width: 6 },
    { angle: Math.PI * 0.5 + 1.08, len: 215, curve: 20, width: 6 },
  ];

  // Draw woody brown twig spines first
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(84, 62, 46, 0.82)';
  for (let b = 0; b < boughs.length; b++) {
    const bg = boughs[b];
    const ex = rootX + Math.cos(bg.angle) * bg.len;
    const ey = rootY + Math.sin(bg.angle) * bg.len;
    const mx = (rootX + ex) * 0.5 + bg.curve;
    const my = (rootY + ey) * 0.5 - 12;
    ctx.lineWidth = bg.width;
    ctx.beginPath();
    ctx.moveTo(rootX, rootY);
    ctx.quadraticCurveTo(mx, my, ex, ey);
    ctx.stroke();
  }

  const deepNeedles = ['#325946', '#3d684f', '#2f5342'];
  const midNeedles = ['#508056', '#5c8f5e', '#497650'];
  const tipNeedles = ['#7fa968', '#90b972', '#a6c782'];

  const drawNeedle = (x, y, ang, len, wid, col) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, -wid * 0.55);
    ctx.quadraticCurveTo(len * 0.65, -wid * 0.48, len, 0);
    ctx.quadraticCurveTo(len * 0.65, wid * 0.48, 0, wid * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  // Pass 1: Cool deep spruce underside needles filling silhouette softly
  for (let b = 0; b < boughs.length; b++) {
    const bg = boughs[b];
    const ex = rootX + Math.cos(bg.angle) * bg.len;
    const ey = rootY + Math.sin(bg.angle) * bg.len;
    const mx = (rootX + ex) * 0.5 + bg.curve;
    const my = (rootY + ey) * 0.5 - 12;
    const steps = 42;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const omt = 1 - t;
      const px = omt * omt * rootX + 2 * omt * t * mx + t * t * ex;
      const py = omt * omt * rootY + 2 * omt * t * my + t * t * ey;
      const tx = 2 * omt * (mx - rootX) + 2 * t * (ex - mx);
      const ty = 2 * omt * (my - rootY) + 2 * t * (ey - my);
      const tang = Math.atan2(ty, tx);
      const taper = 1.0 - t * 0.58;
      for (const side of [-1, 1]) {
        const len = (36 + rng() * 34) * taper;
        const nAng = tang + side * (0.48 + rng() * 0.52);
        const col = deepNeedles[Math.floor(rng() * deepNeedles.length)];
        drawNeedle(px, py, nAng, len, 7.5 + rng() * 5.0, col);
      }
    }
  }

  // Pass 2: Lush mid-evergreen feathered needle clumps
  for (let b = 0; b < boughs.length; b++) {
    const bg = boughs[b];
    const ex = rootX + Math.cos(bg.angle) * bg.len;
    const ey = rootY + Math.sin(bg.angle) * bg.len;
    const mx = (rootX + ex) * 0.5 + bg.curve;
    const my = (rootY + ey) * 0.5 - 12;
    const steps = 36;
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      const omt = 1 - t;
      const px = omt * omt * rootX + 2 * omt * t * mx + t * t * ex;
      const py = omt * omt * rootY + 2 * omt * t * my + t * t * ey;
      const tx = 2 * omt * (mx - rootX) + 2 * t * (ex - mx);
      const ty = 2 * omt * (my - rootY) + 2 * t * (ey - my);
      const tang = Math.atan2(ty, tx);
      const taper = 1.0 - t * 0.52;
      for (const side of [-1, 0, 1]) {
        const len = (28 + rng() * 28) * taper;
        const nAng = tang + side * (0.38 + rng() * 0.42) + (rng() - 0.5) * 0.25;
        const col = t > 0.62 ? tipNeedles[Math.floor(rng() * tipNeedles.length)] : midNeedles[Math.floor(rng() * midNeedles.length)];
        drawNeedle(px, py - 2, nAng, len, 6.2 + rng() * 4.4, col);
      }
    }
  }

  // Pass 3: Soft sunlit lime-sage tips crowning outer needles
  for (let b = 0; b < boughs.length; b++) {
    const bg = boughs[b];
    const ex = rootX + Math.cos(bg.angle) * bg.len;
    const ey = rootY + Math.sin(bg.angle) * bg.len;
    const mx = (rootX + ex) * 0.5 + bg.curve;
    const my = (rootY + ey) * 0.5 - 12;
    for (let s = 10; s <= 26; s++) {
      const t = s / 26;
      const omt = 1 - t;
      const px = omt * omt * rootX + 2 * omt * t * mx + t * t * ex;
      const py = omt * omt * rootY + 2 * omt * t * my + t * t * ey;
      const tx = 2 * omt * (mx - rootX) + 2 * t * (ex - mx);
      const ty = 2 * omt * (my - rootY) + 2 * t * (ey - my);
      const tang = Math.atan2(ty, tx);
      const len = (18 + rng() * 20) * (1.0 - t * 0.35);
      drawNeedle(px, py - 3, tang + (rng() - 0.5) * 0.72, len, 5.2 + rng() * 3.8, tipNeedles[Math.floor(rng() * tipNeedles.length)]);
    }
  }

  dilateAlphaRGB(ctx, size, size, 68, 108, 72, 4);
  return finalizeAlphaCanvasTex(T, c, 'clamp', 'clamp', 8);
}

function makeStrandSprigTex(T, withBlossoms = false) {
  if (typeof document === 'undefined') {
    return makeFallbackSolidTex(T, withBlossoms ? 148 : 112, withBlossoms ? 168 : 148, withBlossoms ? 104 : 84, 255);
  }
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const rng = createRng(withBlossoms ? 0x8b44c91 : 0x8a54f21);
  const cx = w * 0.5;

  // Solid mossy base strip (v = 0.0..0.075) used by both ribbon roots AND mossy core mound UVs!
  const baseGrad = ctx.createLinearGradient(0, h, 0, h - 42);
  baseGrad.addColorStop(0.0, '#446834');
  baseGrad.addColorStop(0.65, '#598242');
  baseGrad.addColorStop(1.0, 'rgba(96, 138, 68, 0.96)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, h - 42, w, 44);

  // Subtle organic central blade body so every slender ribbon reads full & gapless ("tane tane yaprak tutamı")
  const coreGrad = ctx.createLinearGradient(cx, h - 10, cx, 24);
  coreGrad.addColorStop(0.0, '#4f733b');
  coreGrad.addColorStop(0.32, '#739a54');
  coreGrad.addColorStop(0.72, '#9ec274');
  coreGrad.addColorStop(1.0, '#d2e2a0');
  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  ctx.moveTo(cx - 58, h + 2);
  ctx.bezierCurveTo(cx - 88, h * 0.68, cx - 64, h * 0.28, cx, 18);
  ctx.bezierCurveTo(cx + 64, h * 0.28, cx + 88, h * 0.68, cx + 58, h + 2);
  ctx.closePath();
  ctx.fill();

  // Delicate sinuous stem spine tucked through leaves
  ctx.strokeStyle = 'rgba(72, 64, 42, 0.55)';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, h - 6);
  ctx.bezierCurveTo(cx - 10, h * 0.68, cx + 12, h * 0.36, cx + (rng() - 0.5) * 14, 34);
  ctx.stroke();

  // Neutral-bright watercolor leaf shades so olive / sage / emerald / warm-blossom tints stay vivid
  const deepCols = ['#52753d', '#5c8244', '#4d6f3b'];
  const midCols = ['#7ca25c', '#8ab066', '#729955'];
  const tipCols = ['#b8d486', '#c8de96', '#dce8b0'];

  // Layer 1: Inner upright overlapping tapered blades filling ribbon softly
  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const py = lerp(h - 26, 62, t);
    const widthScale = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.92 + 0.16);
    const side = i % 2 === 0 ? -1 : 1;
    const px = cx + side * (8 + rng() * 14) * widthScale;
    const ang = -Math.PI * 0.5 + side * (0.28 + rng() * 0.36) * (1.1 - t * 0.4);
    const len = (56 + rng() * 34) * (0.85 + 0.25 * widthScale);
    const wid = len * (0.34 + rng() * 0.10);
    const c0 = t < 0.38 ? deepCols[i % deepCols.length] : midCols[i % midCols.length];
    const c1 = t < 0.35 ? midCols[(i + 1) % midCols.length] : tipCols[i % tipCols.length];
    drawWatercolorLeaf(ctx, px, py, ang, len, wid, c0, c1, 'rgba(232,244,196,0.22)', 'rgba(46,68,36,0.14)');
  }

  // Layer 2: Scalloped outer leaf-sprig silhouette pairs hugging both sides
  for (let s = 0; s < 14; s++) {
    const t = (s + 0.4) / 14.4;
    const py = lerp(h - 32, 40, t);
    const taper = clamp(1.06 - t * 0.58, 0.42, 1.0);
    for (const side of [-1, 1]) {
      const px = cx + side * (16 + rng() * 12) * taper;
      const ang = -Math.PI * 0.5 + side * (0.36 + rng() * 0.34);
      const len = (62 + rng() * 28) * taper;
      const wid = len * (0.32 + rng() * 0.11);
      const c0 = t < 0.30 ? deepCols[Math.floor(rng() * deepCols.length)] : midCols[Math.floor(rng() * midCols.length)];
      const c1 = t < 0.26 ? midCols[Math.floor(rng() * midCols.length)] : tipCols[Math.floor(rng() * tipCols.length)];
      drawWatercolorLeaf(ctx, px, py, ang, len, wid, c0, c1, 'rgba(242,248,210,0.28)', null);
    }
  }

  // Crown tip tuft blade
  drawWatercolorLeaf(ctx, cx, 92, -Math.PI * 0.5 + (rng() - 0.5) * 0.12, 82, 26, midCols[1], tipCols[2], 'rgba(255,255,228,0.38)', null);

  // Subtle highlight center strokes along blade length
  ctx.strokeStyle = 'rgba(246, 250, 218, 0.22)';
  ctx.lineWidth = 4.0;
  ctx.beginPath();
  ctx.moveTo(cx, h - 46);
  ctx.quadraticCurveTo(cx + 8, h * 0.48, cx, 42);
  ctx.stroke();

  if (withBlossoms) {
    // Tiny sunlit cream / peach / warm-ivory blossom buds along the upper sprig!
    const dotColors = ['#fffaf0', '#fde6c2', '#f7be86', '#f49c62', '#fffdf7', '#fae0cc'];
    for (let i = 0; i < 14; i++) {
      const t = 0.36 + rng() * 0.56;
      const py = lerp(h - 38, 34, t);
      const maxOff = lerp(66, 20, t);
      const px = cx + (rng() - 0.5) * 2.0 * maxOff;
      const r = 7.5 + rng() * 6.5;
      const col = dotColors[Math.floor(rng() * dotColors.length)];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 254, 245, 0.72)';
      ctx.beginPath();
      ctx.arc(px - r * 0.28, py - r * 0.28, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  dilateAlphaRGB(ctx, w, h, 102, 142, 74, 4);
  return finalizeAlphaCanvasTex(T, c, 'clamp', 'clamp', 8);
}

function makeGrassRibbonTex(T) {
  if (typeof document === 'undefined') {
    return makeFallbackSolidTex(T, 136, 176, 88, 255);
  }
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const rng = createRng(0x64a5512);

  // Seamless wide root skirt matching meadow ground #5e8c48 identically!
  const skirtGrad = ctx.createLinearGradient(0, size, 0, size - 54);
  skirtGrad.addColorStop(0, 'rgba(94, 140, 72, 1.0)');
  skirtGrad.addColorStop(0.55, 'rgba(94, 140, 72, 0.92)');
  skirtGrad.addColorStop(1, 'rgba(116, 160, 80, 0.0)');
  ctx.fillStyle = skirtGrad;
  ctx.beginPath();
  ctx.moveTo(0, size);
  ctx.lineTo(size, size);
  ctx.lineTo(size - 16, size - 36);
  ctx.quadraticCurveTo(size * 0.5, size - 54, 16, size - 36);
  ctx.closePath();
  ctx.fill();

  // 9 lush wide overlapping curved watercolor grass blades fanning softly
  const blades = [
    { x0: 26,  tipX: 8,   tipY: 96,  wBase: 36, curve: -10, tone: -0.05 },
    { x0: 54,  tipX: 34,  tipY: 48,  wBase: 40, curve: -14, tone: 0.03 },
    { x0: 82,  tipX: 70,  tipY: 22,  wBase: 42, curve: -8,  tone: 0.06 },
    { x0: 112, tipX: 108, tipY: 10,  wBase: 44, curve: 4,   tone: 0.01 },
    { x0: 138, tipX: 146, tipY: 16,  wBase: 44, curve: 8,   tone: 0.07 },
    { x0: 166, tipX: 184, tipY: 32,  wBase: 42, curve: 14,  tone: -0.02 },
    { x0: 194, tipX: 218, tipY: 56,  wBase: 39, curve: 14,  tone: 0.05 },
    { x0: 224, tipX: 248, tipY: 104, wBase: 35, curve: 10,  tone: -0.04 },
    { x0: 126, tipX: 126, tipY: 42,  wBase: 38, curve: -3,  tone: 0.08 },
  ];

  const cRoot = [94, 140, 72];    // #5e8c48 exact meadow ground match!
  const cMid  = [136, 176, 88];   // #88b058 warm sunlit mid
  const cTip  = [216, 224, 142];  // #d8e08e golden sunlit wheat-green tips

  const tintRgb = (rgb, shift) => {
    const r = clamp(Math.round(rgb[0] * (1 + shift * 0.8)), 0, 255);
    const g = clamp(Math.round(rgb[1] * (1 + shift * 0.55)), 0, 255);
    const b = clamp(Math.round(rgb[2] * (1 - shift * 0.35)), 0, 255);
    return `rgb(${r},${g},${b})`;
  };

  for (let i = 0; i < blades.length; i++) {
    const bl = blades[i];
    const hw = bl.wBase * 0.5;
    const midX = (bl.x0 + bl.tipX) * 0.5 + bl.curve;
    const midY = (size + bl.tipY) * 0.5;
    const shift = bl.tone + (rng() - 0.5) * 0.03;

    const grad = ctx.createLinearGradient(bl.x0, size, bl.tipX, bl.tipY);
    grad.addColorStop(0.0, `rgb(${cRoot[0]},${cRoot[1]},${cRoot[2]})`);
    grad.addColorStop(0.18, `rgb(${cRoot[0]},${cRoot[1]},${cRoot[2]})`);
    grad.addColorStop(0.56, tintRgb(cMid, shift));
    grad.addColorStop(1.0, tintRgb(cTip, shift));

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bl.x0 - hw, size + 2);
    ctx.quadraticCurveTo(midX - hw * 0.62, midY, bl.tipX, bl.tipY);
    ctx.quadraticCurveTo(midX + hw * 0.62, midY, bl.x0 + hw, size + 2);
    ctx.closePath();
    ctx.fill();

    // Subtle soft sunlit brush ridge along center of wide blade
    ctx.strokeStyle = 'rgba(232, 238, 168, 0.22)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bl.x0, size - 28);
    ctx.quadraticCurveTo(midX, midY, (midX + bl.tipX) * 0.5, (midY + bl.tipY) * 0.5);
    ctx.stroke();
  }

  // Vertical-matched RGB dilation so edges blend softly at every distance & mip level
  dilateAlphaRGB(ctx, size, size, 136, 176, 88, 4, (vy) => {
    // vy = 0 (top tip) -> 1 (bottom root)
    const t = clamp(1.0 - vy, 0, 1);
    if (t < 0.5) {
      const k = t * 2.0;
      return [
        Math.round(lerp(cRoot[0], cMid[0], k)),
        Math.round(lerp(cRoot[1], cMid[1], k)),
        Math.round(lerp(cRoot[2], cMid[2], k)),
      ];
    }
    const k = (t - 0.5) * 2.0;
    return [
      Math.round(lerp(cMid[0], cTip[0], k)),
      Math.round(lerp(cMid[1], cTip[1], k)),
      Math.round(lerp(cMid[2], cTip[2], k)),
    ];
  });

  return finalizeAlphaCanvasTex(T, c, 'clamp', 'clamp', 8);
}

// ---------------------------------------------------------------------------
// Strict Exclusion & Sightline Helpers (520×340 World!)
// ---------------------------------------------------------------------------
function isEastRaceRoad(x, z, pad = 0) {
  return x > 450 - pad && Math.abs(z - GARAGE_RACE_ROAD.az) < 10.5 + pad;
}

function isInsidePlayableMeadow(x, z) {
  if (x < 24 || x > WORLD_W - 24 || z < 24 || z > 332) return false;
  if (x < 46 && z > 310) return false; // SW rock cliff corner
  return true;
}

function isAllowedGrassSpot(x, z) {
  if (!isInsidePlayableMeadow(x, z)) return false;
  if (isEastRaceRoad(x, z, 0)) return false;
  if (isInsideLagoon(x, z, 3.2)) return false;
  return (
    !isRoadOrPlaza(x, z, 1.4) &&
    !isBuildingFootprint(x, z, 2.0) &&
    !isWallFootprint(x, z, 1.2) &&
    !isBeachOrSea(x, z, 6.5)
  );
}

function isClearOfDoors(x, z, minDist) {
  for (let i = 0; i < BUILDINGS.length; i++) {
    const b = BUILDINGS[i];
    if (Math.hypot(x - b.doorX, z - b.doorZ) < minDist) return false;
  }
  return true;
}

function nearWallOrFenceDist(x, z) {
  let best = 999;
  for (let i = 0; i < WALLS.length; i++) {
    const w = WALLS[i];
    const dx = Math.max(0, Math.abs(x - w.x) - w.w * 0.5);
    const dz = Math.max(0, Math.abs(z - w.z) - w.d * 0.5);
    const d = Math.hypot(dx, dz);
    if (d < best) best = d;
  }
  // Distance to circular plaza outer stone ring wall
  const pd = Math.abs(Math.hypot(x - PLAZA.x, z - PLAZA.z) - PLAZA_WALL_R);
  if (pd < best) best = pd;
  return best;
}

function isValidBushSpot(x, z) {
  if (!isInsidePlayableMeadow(x, z)) return false;
  if (isEastRaceRoad(x, z, 0.4)) return false;
  if (isInsideLagoon(x, z, 3.6)) return false;
  if (!isAllowedGrassSpot(x, z)) return false;
  if (isRoadOrPlaza(x, z, 2.2) || isBuildingFootprint(x, z, 2.4) || isBeachOrSea(x, z, 8.2)) {
    return false;
  }
  if (isWallFootprint(x, z, 1.35)) return false;
  return isClearOfDoors(x, z, 6.4);
}

function isValidInteriorTreeSpot(x, z) {
  if (x < 34 || x > WORLD_W - 34 || z < 34 || z > 312) return false;
  if (z >= coastZ(x) - 16.0) return false;
  if (isEastRaceRoad(x, z, 2.5)) return false;
  if (isInsideLagoon(x, z, 6.5)) return false;
  if (
    isRoadOrPlaza(x, z, 6.0) ||
    isBuildingFootprint(x, z, 7.2) ||
    isWallFootprint(x, z, 4.2) ||
    isBeachOrSea(x, z, 14.0)
  ) {
    return false;
  }
  if (
    Math.abs(x - FARM_PLOT.x) < FARM_PLOT.w * 0.5 + 9 &&
    Math.abs(z - FARM_PLOT.z) < FARM_PLOT.d * 0.5 + 9
  ) {
    return false;
  }
  if (!isClearOfDoors(x, z, 14.5)) return false;

  // Keep camera sightlines open South of buildings, especially relocated cinema & amphitheater
  for (let i = 0; i < BUILDINGS.length; i++) {
    const b = BUILDINGS[i];
    const extraSouth = b.id === 'camp' || b.id === 'amphitheater' ? 14.0 : 21.0;
    if (
      Math.abs(x - b.x) < b.w * 0.62 + 5.0 &&
      z > b.z - 2.0 &&
      z < b.z + b.d * 0.5 + extraSouth
    ) {
      return false;
    }
  }
  // Keep relocated bottom-left cinema (68, 294) & screen corridor completely clear
  if (x > 20 && x < 120 && z > 246 && z < 334) return false;
  // Keep top-left homestead, cabin & farm compound clear of stray canopy occlusion
  if (x < 104 && z < 92) return false;
  return true;
}

// ---------------------------------------------------------------------------
// Geometry Merge Utility (Supports UV + Normal + Color + Extra Attrs!)
// ---------------------------------------------------------------------------
function mergeIndexedGeometries(T, geometries, { withUv = false, extraAttrDefs = [] } = {}) {
  let totalVerts = 0;
  let totalIndices = 0;

  const prepared = geometries.map((raw) => {
    const vCount = raw.attributes.position.count;
    const iCount = raw.index ? raw.index.count : vCount;
    totalVerts += vCount;
    totalIndices += iCount;
    return { g: raw, vCount, iCount };
  });

  const posArr = new Float32Array(totalVerts * 3);
  const normArr = new Float32Array(totalVerts * 3);
  const colArr = new Float32Array(totalVerts * 3);
  const uvArr = withUv ? new Float32Array(totalVerts * 2) : null;
  const extraArrays = extraAttrDefs.map((def) => ({
    name: def.name,
    itemSize: def.itemSize,
    array: new Float32Array(totalVerts * def.itemSize),
  }));
  const indexArr = totalVerts > 65535 ? new Uint32Array(totalIndices) : new Uint16Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;

  for (let k = 0; k < prepared.length; k++) {
    const { g, vCount, iCount } = prepared[k];
    posArr.set(g.attributes.position.array, vOffset * 3);

    if (g.attributes.normal) {
      normArr.set(g.attributes.normal.array, vOffset * 3);
    } else {
      for (let i = 0; i < vCount; i++) normArr[(vOffset + i) * 3 + 1] = 1;
    }

    if (g.attributes.color) {
      colArr.set(g.attributes.color.array, vOffset * 3);
    } else {
      colArr.fill(1, vOffset * 3, (vOffset + vCount) * 3);
    }

    if (uvArr && g.attributes.uv) {
      uvArr.set(g.attributes.uv.array, vOffset * 2);
    }

    for (let e = 0; e < extraArrays.length; e++) {
      const ea = extraArrays[e];
      const attr = g.attributes[ea.name];
      if (attr) ea.array.set(attr.array, vOffset * ea.itemSize);
    }

    if (g.index) {
      const srcIdx = g.index.array;
      for (let i = 0; i < iCount; i++) indexArr[iOffset + i] = srcIdx[i] + vOffset;
    } else {
      for (let i = 0; i < vCount; i++) indexArr[iOffset + i] = vOffset + i;
    }

    vOffset += vCount;
    iOffset += iCount;
    g.dispose();
  }

  const merged = new T.BufferGeometry();
  merged.setAttribute('position', new T.BufferAttribute(posArr, 3));
  merged.setAttribute('normal', new T.BufferAttribute(normArr, 3));
  merged.setAttribute('color', new T.BufferAttribute(colArr, 3));
  if (uvArr) merged.setAttribute('uv', new T.BufferAttribute(uvArr, 2));
  for (let e = 0; e < extraArrays.length; e++) {
    const ea = extraArrays[e];
    merged.setAttribute(ea.name, new T.BufferAttribute(ea.array, ea.itemSize));
  }
  merged.setIndex(new T.BufferAttribute(indexArr, 1));
  merged.computeBoundingSphere();
  return merged;
}

function paintGeometryGradient(T, geo, botHex, midHex, topHex, minY, maxY) {
  const cBot = new T.Color(botHex);
  const cMid = new T.Color(midHex);
  const cTop = new T.Color(topHex);
  const tmp = new T.Color();
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const span = Math.max(0.001, maxY - minY);
  for (let i = 0; i < pos.count; i++) {
    const t = clamp((pos.getY(i) - minY) / span, 0, 1);
    if (t < 0.5) tmp.copy(cBot).lerp(cMid, t * 2.0);
    else tmp.copy(cMid).lerp(cTop, (t - 0.5) * 2.0);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new T.BufferAttribute(colors, 3));
  return geo;
}

// ---------------------------------------------------------------------------
// Curved Tapering Trunk + Visible Forked Branch Tube Builder
// ---------------------------------------------------------------------------
function createTaperingTubeGeo(T, points, rStart, rEnd, tubularSegs, radialSegs, flareBase = false) {
  const curve = new T.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegs, false);

  const vCount = (tubularSegs + 1) * (radialSegs + 1);
  const pos = new Float32Array(vCount * 3);
  const norm = new Float32Array(vCount * 3);
  const idx = [];
  const p = new T.Vector3();
  const n = new T.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, p);
    let r = lerp(rStart, rEnd, Math.pow(t, 0.85));
    if (flareBase) {
      r *= 1.0 + Math.pow(Math.max(0, 1.0 - t * 3.1), 2.0) * 0.42;
    }
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const ang = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      n.set(ca * N.x + sa * B.x, ca * N.y + sa * B.y, ca * N.z + sa * B.z).normalize();
      const vIdx = i * (radialSegs + 1) + j;
      pos[vIdx * 3] = p.x + n.x * r;
      pos[vIdx * 3 + 1] = p.y + n.y * r;
      pos[vIdx * 3 + 2] = p.z + n.z * r;
      norm[vIdx * 3] = n.x;
      norm[vIdx * 3 + 1] = n.y;
      norm[vIdx * 3 + 2] = n.z;
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + (j + 1);
      const d = i * (radialSegs + 1) + (j + 1);
      idx.push(a, b, d, b, c, d);
    }
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(norm, 3));
  g.setIndex(idx);
  return g;
}

function createForkedOakSkeleton(T, seed, detail = 'hero') {
  const rng = createRng(seed);
  const parts = [];
  const tSeg = detail === 'hero' ? 10 : detail === 'inner' ? 6 : 4;
  const rSeg = detail === 'hero' ? 8 : detail === 'inner' ? 6 : 5;

  const bendX = (rng() - 0.5) * 0.65;
  const bendZ = (rng() - 0.5) * 0.65;
  const trunkH = 4.35 + (rng() - 0.5) * 0.55;

  const mainPts = [
    new T.Vector3(0, -0.15, 0),
    new T.Vector3(bendX * 0.25, trunkH * 0.34, bendZ * 0.25),
    new T.Vector3(bendX * 0.72, trunkH * 0.68, bendZ * 0.65),
    new T.Vector3(bendX, trunkH, bendZ),
  ];
  const trunk = createTaperingTubeGeo(T, mainPts, 0.52, 0.19, tSeg, rSeg, true);
  paintGeometryGradient(T, trunk, '#45352c', '#6e5848', '#8d735f', -0.15, trunkH);
  parts.push(trunk);

  // 4 visible forked branches spreading organically into the crown
  const branchCount = detail === 'outer' ? 3 : 4;
  const branchTips = [new T.Vector3(bendX, trunkH + 1.25, bendZ)];

  for (let b = 0; b < branchCount; b++) {
    const az = (b / branchCount) * Math.PI * 2 + (rng() - 0.5) * 0.55;
    const startT = 0.52 + (b / branchCount) * 0.26 + (rng() - 0.5) * 0.06;
    const sx = bendX * (startT * 0.9);
    const sy = trunkH * startT;
    const sz = bendZ * (startT * 0.9);
    const reach = 1.65 + rng() * 0.75;
    const lift = 1.25 + rng() * 0.85;

    const midPt = new T.Vector3(
      sx + Math.cos(az) * reach * 0.52,
      sy + lift * 0.45,
      sz + Math.sin(az) * reach * 0.52
    );
    const tipPt = new T.Vector3(
      sx + Math.cos(az) * reach,
      sy + lift,
      sz + Math.sin(az) * reach
    );
    branchTips.push(tipPt.clone().add(new T.Vector3(0, 0.35, 0)));

    const bGeo = createTaperingTubeGeo(
      T,
      [new T.Vector3(sx, sy, sz), midPt, tipPt],
      0.21,
      0.065,
      detail === 'hero' ? 5 : 3,
      detail === 'hero' ? 6 : 4,
      false
    );
    paintGeometryGradient(T, bGeo, '#534035', '#765e4e', '#937862', sy, tipPt.y);
    parts.push(bGeo);

    // Subtle secondary fork twig on hero trees for realistic Tiny Glade interior silhouette
    if (detail === 'hero' && b % 2 === 0) {
      const subAz = az + (rng() > 0.5 ? 0.65 : -0.65);
      const subTip = midPt.clone().add(new T.Vector3(Math.cos(subAz) * 0.95, 0.72 + rng() * 0.4, Math.sin(subAz) * 0.95));
      const sGeo = createTaperingTubeGeo(T, [midPt.clone(), subTip], 0.11, 0.04, 3, 4, false);
      paintGeometryGradient(T, sGeo, '#624e40', '#816856', '#9b816b', midPt.y, subTip.y);
      parts.push(sGeo);
    }
  }

  return {
    trunkGeo: mergeIndexedGeometries(T, parts),
    branchTips,
    crownCenter: new T.Vector3(bendX * 0.7, trunkH + 0.55, bendZ * 0.7),
  };
}

// ---------------------------------------------------------------------------
// Gently Cupped / Folded Alpha Leaf Card Builder (Zero Knife-Edge Profiles!)
// ---------------------------------------------------------------------------
function createCuppedLeafCard(T, width, height, cupDepth = 0.24, segs = 2) {
  const g = new T.PlaneGeometry(width, height, segs, segs);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) / (width * 0.5);
    const y = pos.getY(i) / (height * 0.5);
    // Gentle saucer dome curving softly backward at edges so card looks puffy from every angle
    const r2 = x * x + y * y;
    pos.setZ(i, -r2 * cupDepth);
  }
  return g;
}

function createCrossedLeafCardPair(T, width, height, cupDepth = 0.18) {
  const a = createCuppedLeafCard(T, width, height, cupDepth, 1);
  const b = createCuppedLeafCard(T, width * 0.92, height * 0.92, cupDepth, 1);
  b.rotateY(Math.PI * 0.5 + 0.18);
  b.rotateX(0.18);
  return [a, b];
}

// Build airy fluffy leaf-cluster crown from 84 layered crossed/angled cards (hero),
// 48 cards (inner border), or 28 larger overlapping cards (outer forest)!
function createLeafClusterCrownGeo(T, skeleton, seed, detail = 'hero', paletteKind = 'sage') {
  const rng = createRng(seed);
  const cardCount = detail === 'hero' ? 84 : detail === 'inner' ? 48 : 28;
  const cardSizeBase = detail === 'hero' ? 2.08 : detail === 'inner' ? 2.52 : 3.28;
  const cardSegs = detail === 'hero' ? 2 : 1;

  const { branchTips, crownCenter } = skeleton;
  const parts = [];
  const tmpEuler = new T.Euler();
  const tmpQuat = new T.Quaternion();
  const tmpPos = new T.Vector3();
  const tmpLocal = new T.Vector3();
  const cShadow =
    paletteKind === 'blossom'
      ? new T.Color('#355641')
      : new T.Color('#2c4e36'); // deep cool moss shadow inside/underneath
  const cMid =
    paletteKind === 'blossom'
      ? new T.Color('#7ca36b')
      : new T.Color('#6f9c54');
  const cSun =
    paletteKind === 'blossom'
      ? new T.Color('#f7f7e4') // clean sunlit cream-white so blossoms sparkle!
      : new T.Color('#e6ebb0'); // warm sunlit cream-sage top puffs!
  const workC = new T.Color();

  // First pass: generate organic puff cluster centers around actual branch tips
  const maxR = 3.25;
  const minY = crownCenter.y - 2.35;
  const maxY = crownCenter.y + 2.55;

  for (let i = 0; i < cardCount; i++) {
    const tip = branchTips[i % branchTips.length];
    const shellT = Math.pow(rng(), 0.48); // bias slightly outward for fluffy scalloped silhouette
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(clamp(1.0 - rng() * 1.72, -1, 1)); // slightly fuller upper dome
    const puffRad = 0.65 + rng() * 1.15;

    const px = tip.x + Math.sin(phi) * Math.cos(theta) * puffRad * shellT;
    const py = tip.y + Math.cos(phi) * puffRad * 0.78 * shellT + (i < branchTips.length * 2 ? 0.12 : -0.10);
    const pz = tip.z + Math.sin(phi) * Math.sin(theta) * puffRad * shellT;
    tmpPos.set(px, py, pz);

    const sizeMul = 0.82 + rng() * 0.44;
    const w = cardSizeBase * sizeMul;
    const h = cardSizeBase * sizeMul * (0.86 + rng() * 0.24);
    const card = createCuppedLeafCard(T, w, h, w * 0.13, cardSegs);

    // Orient card mostly tangent-ish outward around crown + strong random crossed tilt
    const outDir = tmpPos.clone().sub(crownCenter).normalize();
    tmpEuler.set(
      (rng() - 0.5) * 1.65 + Math.asin(clamp(outDir.y, -0.8, 0.8)) * -0.35,
      Math.atan2(outDir.x, outDir.z) + (rng() - 0.5) * 2.4,
      (rng() - 0.5) * Math.PI * 2
    );
    tmpQuat.setFromEuler(tmpEuler);

    const posAttr = card.attributes.position;
    const normAttr = card.attributes.normal;
    const colAttr = new Float32Array(posAttr.count * 3);

    for (let v = 0; v < posAttr.count; v++) {
      tmpLocal.set(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
      tmpLocal.applyQuaternion(tmpQuat).add(tmpPos);
      posAttr.setXYZ(v, tmpLocal.x, tmpLocal.y, tmpLocal.z);

      // SPHERICALIZED VOLUME NORMALS:
      // 76% radial outward from crownCenter + 12% local branch-tip puff + 12% straight UP (0,1,0)
      let cx = tmpLocal.x - crownCenter.x;
      let cy = tmpLocal.y - crownCenter.y;
      let cz = tmpLocal.z - crownCenter.z;
      const cl = Math.hypot(cx, cy, cz) || 1;
      cx /= cl;
      cy /= cl;
      cz /= cl;

      let lx = tmpLocal.x - tip.x;
      let ly = tmpLocal.y - tip.y;
      let lz = tmpLocal.z - tip.z;
      const ll = Math.hypot(lx, ly, lz) || 1;
      lx /= ll;
      ly /= ll;
      lz /= ll;

      const nx = cx * 0.76 + lx * 0.12;
      const ny = cy * 0.76 + ly * 0.12 + 0.12;
      const nz = cz * 0.76 + lz * 0.12;
      const nl = Math.hypot(nx, ny, nz) || 1;
      normAttr.setXYZ(v, nx / nl, ny / nl, nz / nl);

      // Volumetric AO + warm top-left sunlight gradient
      const distNorm = clamp(cl / maxR, 0, 1);
      const hNorm = clamp((tmpLocal.y - minY) / (maxY - minY), 0, 1);
      const sunDot = clamp((nx / nl) * -0.22 + (ny / nl) * 0.68 + (nz / nl) * 0.24, 0, 1);
      const ao = lerp(0.32, 1.0, smoothstep(0.12, 0.88, distNorm));
      const litT = clamp(hNorm * 0.44 + sunDot * 0.36 + ao * 0.36 - 0.18, 0, 1);

      if (litT < 0.48) {
        workC.copy(cShadow).lerp(cMid, litT / 0.48);
      } else {
        workC.copy(cMid).lerp(cSun, (litT - 0.48) / 0.52);
      }
      // Subtle dark inner leaf occlusion right around center trunk
      const innerDim = lerp(0.76, 1.0, ao);
      colAttr[v * 3] = workC.r * innerDim;
      colAttr[v * 3 + 1] = workC.g * innerDim;
      colAttr[v * 3 + 2] = workC.b * innerDim;
    }

    card.setAttribute('color', new T.BufferAttribute(colAttr, 3));
    parts.push(card);
  }

  return mergeIndexedGeometries(T, parts, { withUv: true });
}

// ---------------------------------------------------------------------------
// Lush Painted Pine-Bough Needle-Card Tree (ZERO CONES!)
// ---------------------------------------------------------------------------
function createPineTrunkGeo(T, seed, detail = 'hero') {
  const rng = createRng(seed);
  const h = 7.45 + (rng() - 0.5) * 0.7;
  const bendX = (rng() - 0.5) * 0.52;
  const bendZ = (rng() - 0.5) * 0.52;
  const pts = [
    new T.Vector3(0, -0.15, 0),
    new T.Vector3(bendX * 0.35, h * 0.38, bendZ * 0.35),
    new T.Vector3(bendX * 0.85, h * 0.74, bendZ * 0.85),
    new T.Vector3(bendX, h, bendZ),
  ];
  const g = createTaperingTubeGeo(
    T,
    pts,
    0.38,
    0.055,
    detail === 'hero' ? 9 : 5,
    detail === 'hero' ? 8 : 5,
    true
  );
  paintGeometryGradient(T, g, '#463329', '#6a4e3d', '#866550', -0.15, h);
  return { trunkGeo: g, height: h, bendX, bendZ };
}

function createPineBoughCrownGeo(T, pineSkel, seed, detail = 'hero') {
  const rng = createRng(seed);
  const { height, bendX, bendZ } = pineSkel;
  const parts = [];

  // Tiers of softly drooping overlapping painted needle-bough cards
  const tiers =
    detail === 'hero'
      ? [
          { yFrac: 0.25, count: 9, boughW: 3.15, boughL: 3.35, droop: 0.58 },
          { yFrac: 0.38, count: 9, boughW: 2.85, boughL: 3.05, droop: 0.50 },
          { yFrac: 0.51, count: 8, boughW: 2.52, boughL: 2.75, droop: 0.44 },
          { yFrac: 0.64, count: 7, boughW: 2.15, boughL: 2.38, droop: 0.36 },
          { yFrac: 0.76, count: 6, boughW: 1.72, boughL: 1.96, droop: 0.28 },
          { yFrac: 0.87, count: 5, boughW: 1.28, boughL: 1.52, droop: 0.20 },
        ]
      : detail === 'inner'
      ? [
          { yFrac: 0.26, count: 7, boughW: 3.55, boughL: 3.50, droop: 0.56 },
          { yFrac: 0.43, count: 6, boughW: 3.05, boughL: 3.05, droop: 0.46 },
          { yFrac: 0.60, count: 5, boughW: 2.48, boughL: 2.56, droop: 0.36 },
          { yFrac: 0.76, count: 5, boughW: 1.88, boughL: 2.02, droop: 0.26 },
          { yFrac: 0.89, count: 4, boughW: 1.35, boughL: 1.52, droop: 0.16 },
        ]
      : [
          { yFrac: 0.29, count: 5, boughW: 4.10, boughL: 3.70, droop: 0.55 },
          { yFrac: 0.50, count: 5, boughW: 3.40, boughL: 3.15, droop: 0.42 },
          { yFrac: 0.71, count: 4, boughW: 2.55, boughL: 2.45, droop: 0.30 },
          { yFrac: 0.88, count: 3, boughW: 1.72, boughL: 1.75, droop: 0.16 },
        ];

  const crownCX = bendX * 0.65;
  const crownCY = height * 0.56;
  const crownCZ = bendZ * 0.65;

  const cShadow = new T.Color('#2d4d3e');
  const cMid = new T.Color('#5f8c60');
  const cTop = new T.Color('#b8d68d');
  const workC = new T.Color();
  const tmpEuler = new T.Euler();
  const tmpQuat = new T.Quaternion();
  const tmpLocal = new T.Vector3();

  for (let ti = 0; ti < tiers.length; ti++) {
    const tr = tiers[ti];
    const baseY = height * tr.yFrac;
    const baseX = bendX * tr.yFrac;
    const baseZ = bendZ * tr.yFrac;
    const tierOffset = ti * 0.71 + rng() * 0.4;

    for (let k = 0; k < tr.count; k++) {
      const az = tierOffset + (k / tr.count) * Math.PI * 2 + (rng() - 0.5) * 0.28;
      // Plane UV top (y = +h/2, v = 1) is the twig root; bottom (v = 0) droops softly outward!
      const g = new T.PlaneGeometry(tr.boughW, tr.boughL, 1, detail === 'hero' ? 2 : 1);
      const pos = g.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const px = pos.getX(v);
        const py = pos.getY(v); // +boughL/2 (stem) -> -boughL/2 (drooping tip)
        const distFromRoot = (tr.boughL * 0.5 - py) / tr.boughL; // 0 at stem -> 1 at outer tip
        const archDroop = -distFromRoot * distFromRoot * tr.boughL * 0.22;
        const sideCurve = -Math.pow(px / (tr.boughW * 0.5), 2.0) * 0.16;
        // Shift so root pivots right at trunk (0, 0, 0) and extends along +Z!
        pos.setXYZ(v, px, archDroop + sideCurve, distFromRoot * tr.boughL);
      }

      // Tilt bough downward along X (`+droop`) and sweep around trunk `az`
      tmpEuler.set(tr.droop + (rng() - 0.5) * 0.14, az, (rng() - 0.5) * 0.16, 'YXZ');
      tmpQuat.setFromEuler(tmpEuler);

      const norm = g.attributes.normal;
      const colAttr = new Float32Array(pos.count * 3);

      for (let v = 0; v < pos.count; v++) {
        tmpLocal.set(pos.getX(v), pos.getY(v), pos.getZ(v));
        tmpLocal.applyQuaternion(tmpQuat);
        tmpLocal.x += baseX;
        tmpLocal.y += baseY + (rng() - 0.5) * 0.06;
        tmpLocal.z += baseZ;
        pos.setXYZ(v, tmpLocal.x, tmpLocal.y, tmpLocal.z);

        // Sphericalized upward-biased volume normal
        const dx = tmpLocal.x - crownCX;
        const dy = tmpLocal.y - crownCY;
        const dz = tmpLocal.z - crownCZ;
        const dl = Math.hypot(dx, dy, dz) || 1;
        const nx = (dx / dl) * 0.72;
        const ny = (dy / dl) * 0.72 + 0.28;
        const nz = (dz / dl) * 0.72;
        const nl = Math.hypot(nx, ny, nz) || 1;
        norm.setXYZ(v, nx / nl, ny / nl, nz / nl);

        const hNorm = clamp((tmpLocal.y - height * 0.14) / (height * 0.88), 0, 1);
        const rNorm = clamp(Math.hypot(tmpLocal.x - baseX, tmpLocal.z - baseZ) / 3.2, 0, 1);
        const litT = clamp(hNorm * 0.58 + rNorm * 0.32 + (ny / nl) * 0.25 - 0.16, 0, 1);
        if (litT < 0.5) workC.copy(cShadow).lerp(cMid, litT * 2.0);
        else workC.copy(cMid).lerp(cTop, (litT - 0.5) * 2.0);

        colAttr[v * 3] = workC.r;
        colAttr[v * 3 + 1] = workC.g;
        colAttr[v * 3 + 2] = workC.b;
      }

      g.setAttribute('color', new T.BufferAttribute(colAttr, 3));
      parts.push(g);
    }
  }

  // Upright feathery apex tuft so top never looks blunt
  for (let a = 0; a < 3; a++) {
    const g = new T.PlaneGeometry(1.15, 1.45, 1, 1);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const colAttr = new Float32Array(pos.count * 3);
    const ang = (a / 3) * Math.PI + 0.2;
    for (let v = 0; v < pos.count; v++) {
      const px = pos.getX(v);
      const py = -pos.getY(v) + 0.65; // flip v so root sits at base!
      const lx = Math.cos(ang) * px + bendX;
      const ly = py + height * 0.88;
      const lz = Math.sin(ang) * px + bendZ;
      pos.setXYZ(v, lx, ly, lz);
      norm.setXYZ(v, 0, 1, 0);
      colAttr[v * 3] = cTop.r;
      colAttr[v * 3 + 1] = cTop.g;
      colAttr[v * 3 + 2] = cTop.b;
    }
    g.setAttribute('color', new T.BufferAttribute(colAttr, 3));
    parts.push(g);
  }

  return mergeIndexedGeometries(T, parts, { withUv: true });
}

// ---------------------------------------------------------------------------
// Strand-Clustered Gapless Bush Geometries (3 Variants, ZERO 90° X-Planes!)
// Subtle mossy core mound + 24–32 slender curved golden-angle leaf-sprig ribbons
// ---------------------------------------------------------------------------
function createStrandTuftBushGeo(T, seed, variant = 0) {
  const rng = createRng(seed + variant * 0x1b37);
  const GOLDEN_ANGLE = 2.39996323;
  const parts = [];
  const tmpEuler = new T.Euler();
  const tmpQuat = new T.Quaternion();
  const tmpV = new T.Vector3();

  // Variant silhouettes: 0 = tall fountain tuft (28), 1 = broad mound (32), 2 = compact arched tuft (24)
  const spec =
    variant === 1
      ? { count: 32, maxR: 0.95, hMin: 0.58, hMax: 1.28, wMin: 0.24, wMax: 0.38, coreRx: 0.72, coreRy: 0.28, coreRz: 0.68, archMul: 0.32 }
      : variant === 2
      ? { count: 24, maxR: 0.86, hMin: 0.55, hMax: 1.38, wMin: 0.20, wMax: 0.34, coreRx: 0.60, coreRy: 0.26, coreRz: 0.58, archMul: 0.36 }
      : { count: 28, maxR: 0.82, hMin: 0.62, hMax: 1.50, wMin: 0.21, wMax: 0.35, coreRx: 0.58, coreRy: 0.30, coreRz: 0.54, archMul: 0.26 };

  const cBase = new T.Color('#426634');
  const cMid = new T.Color('#7ca258');
  const cTop = new T.Color('#fefdf4');
  const workC = new T.Color();

  // Subtle low mossy core mound inside the base so no hollow void shows underneath
  {
    const core = new T.SphereGeometry(1.0, 9, 5, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const pos = core.attributes.position;
    const norm = core.attributes.normal;
    const uv = core.attributes.uv;
    const colArr = new Float32Array(pos.count * 3);

    for (let v = 0; v < pos.count; v++) {
      let x = pos.getX(v);
      let y = pos.getY(v);
      let z = pos.getZ(v);
      const lump = 1.0 + 0.09 * Math.sin(x * 3.1 + variant) * Math.cos(z * 2.9 - variant * 0.7);
      x *= spec.coreRx * lump;
      y = Math.max(-0.05, y * spec.coreRy * lump - 0.02);
      z *= spec.coreRz * lump;
      pos.setXYZ(v, x, y, z);

      // Map strictly inside solid mossy base strip of strandSprigTex (v = 0.015..0.055)
      uv.setXY(v, 0.20 + uv.getX(v) * 0.60, 0.015 + uv.getY(v) * 0.040);

      // Hemispherical (0,1,0)-blended normal
      const dl = Math.hypot(x, y + 0.22, z) || 1;
      const nx = (x / dl) * 0.38;
      const ny = ((y + 0.22) / dl) * 0.38 + 0.62;
      const nz = (z / dl) * 0.38;
      const m = Math.hypot(nx, ny, nz) || 1;
      norm.setXYZ(v, nx / m, ny / m, nz / m);

      const ht = clamp((y + 0.04) / (spec.coreRy + 0.06), 0, 1);
      workC.copy(cBase).lerp(cMid, ht * 0.82);
      colArr[v * 3] = workC.r;
      colArr[v * 3 + 1] = workC.g;
      colArr[v * 3 + 2] = workC.b;
    }
    core.setAttribute('color', new T.BufferAttribute(colArr, 3));
    parts.push(core);
  }

  // 24–32 individual slender curved upright & fanning blade/leaf-sprig ribbons
  const seedPhase = rng() * Math.PI * 2;
  for (let i = 0; i < spec.count; i++) {
    const tIdx = (i + 0.5) / spec.count;
    const ringFrac = Math.sqrt(tIdx); // even radial distribution across 0.08..maxR
    const r = clamp(lerp(0.08, spec.maxR, ringFrac) + (rng() - 0.5) * 0.06, 0.08, 0.95);
    const az = i * GOLDEN_ANGLE + seedPhase + (rng() - 0.5) * 0.22;

    const w = lerp(spec.wMin, spec.wMax, rng());
    // Taller sprigs inside center, gently stepping down around outer rim
    const domeH = lerp(spec.hMax, spec.hMin, Math.pow(ringFrac, 1.15));
    const h = clamp(domeH * (0.86 + rng() * 0.24), 0.55, 1.50);

    const card = new T.PlaneGeometry(w, h, 1, 3);
    const pos = card.attributes.position;
    const norm = card.attributes.normal;
    const colArr = new Float32Array(pos.count * 3);

    const archOut = h * (0.12 + ringFrac * spec.archMul) * (0.82 + rng() * 0.36);
    const twistAmt = (rng() - 0.5) * 0.28;

    for (let v = 0; v < pos.count; v++) {
      const lx = pos.getX(v);
      const ly = pos.getY(v) + h * 0.5; // 0..h
      const u = clamp(ly / h, 0, 1);
      // Slight graceful taper near top tip & soft parabolic outward curve
      const taper = u > 0.7 ? lerp(1.0, 0.72, (u - 0.7) / 0.3) : 1.0;
      const sx = lx * taper;
      const sz = u * u * archOut;
      const tw = twistAmt * u;
      const ct = Math.cos(tw);
      const st = Math.sin(tw);
      pos.setXYZ(v, sx * ct - sz * st, ly, sx * st + sz * ct);
    }

    // Face ribbon tangentially/outward with gentle organic yaw & tilt jitter (NO 90° X-planes!)
    const tiltOut = lerp(0.06, 0.58, ringFrac) + (rng() - 0.5) * 0.14;
    const yaw = az + Math.PI * 0.5 + (rng() - 0.5) * 0.90;
    tmpEuler.set(tiltOut, yaw, (rng() - 0.5) * 0.16, 'YXZ');
    tmpQuat.setFromEuler(tmpEuler);

    const ox = Math.cos(az) * r;
    const oz = Math.sin(az) * r;

    for (let v = 0; v < pos.count; v++) {
      tmpV.set(pos.getX(v), pos.getY(v), pos.getZ(v));
      tmpV.applyQuaternion(tmpQuat);
      tmpV.x += ox;
      tmpV.y = Math.max(-0.04, tmpV.y - 0.04);
      tmpV.z += oz;
      pos.setXYZ(v, tmpV.x, tmpV.y, tmpV.z);

      // Hemispherical (0,1,0)-blended normals for velvety Tiny Glade shading
      const nl = Math.hypot(tmpV.x, tmpV.y + 0.32, tmpV.z) || 1;
      const nx = (tmpV.x / nl) * 0.40;
      const ny = ((tmpV.y + 0.32) / nl) * 0.40 + 0.60;
      const nz = (tmpV.z / nl) * 0.40;
      const m = Math.hypot(nx, ny, nz) || 1;
      norm.setXYZ(v, nx / m, ny / m, nz / m);

      const ht = clamp(tmpV.y / spec.hMax, 0, 1);
      const outAo = lerp(0.84, 1.0, smoothstep(0.0, 0.72, ringFrac));
      if (ht < 0.42) workC.copy(cBase).lerp(cMid, ht / 0.42);
      else workC.copy(cMid).lerp(cTop, smoothstep(0.42, 0.96, ht));
      colArr[v * 3] = workC.r * outAo;
      colArr[v * 3 + 1] = workC.g * outAo;
      colArr[v * 3 + 2] = workC.b * outAo;
    }

    card.setAttribute('color', new T.BufferAttribute(colArr, 3));
    parts.push(card);
  }

  return mergeIndexedGeometries(T, parts, { withUv: true });
}

// ---------------------------------------------------------------------------
// Tall Purple / Lavender / Lilac Lupine Flower Spires (5–8 Stacked Florets!)
// ---------------------------------------------------------------------------
function createLupineClumpGeo(T) {
  const rng = createRng(0x10914e5);
  const parts = [];

  const markFloret = (g, maskVal) => {
    const arr = new Float32Array(g.attributes.position.count);
    arr.fill(maskVal);
    g.setAttribute('aPetalMask', new T.BufferAttribute(arr, 1));
  };

  // 3 graceful slightly-splayed lupine flower spires per clump
  const spires = [
    { ox: 0.0,   oz: 0.0,   h: 1.82, leanX: 0.06,  leanZ: 0.04,  tiers: 7 },
    { ox: -0.26, oz: 0.16,  h: 1.46, leanX: -0.14, leanZ: 0.10,  tiers: 6 },
    { ox: 0.24,  oz: -0.14, h: 1.24, leanX: 0.15,  leanZ: -0.10, tiers: 5 },
  ];

  for (let s = 0; s < spires.length; s++) {
    const sp = spires[s];
    // Slender green tapering stalk
    const stem = new T.CylinderGeometry(0.015, 0.032, sp.h * 0.94, 4, 1);
    stem.translate(0, sp.h * 0.47, 0);
    stem.rotateZ(-sp.leanX);
    stem.rotateX(sp.leanZ);
    stem.translate(sp.ox, 0, sp.oz);
    paintGeometryGradient(T, stem, '#568042', '#6f9e4c', '#88b45c', 0, sp.h);
    markFloret(stem, 0.0);
    parts.push(stem);

    // 2 soft basal leaves near stalk root
    for (let l = 0; l < 2; l++) {
      const ang = s * 2.1 + l * 2.8 + rng() * 0.5;
      const leaf = new T.BufferGeometry();
      const lPos = new Float32Array([
        0, 0, 0,
       -0.065, 0.22, 0.09,
        0.065, 0.22, 0.09,
        0, 0.46, 0.24,
      ]);
      leaf.setAttribute('position', new T.BufferAttribute(lPos, 3));
      leaf.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 0.95, 0.3, 0, 0.95, 0.3, 0, 0.9, 0.43]), 3));
      leaf.setIndex([0, 2, 1, 1, 2, 3]);
      leaf.rotateY(ang);
      leaf.translate(sp.ox, 0.02, sp.oz);
      paintGeometryGradient(T, leaf, '#5e8c48', '#78a652', '#9ac468', 0, 0.48);
      markFloret(leaf, 0.0);
      parts.push(leaf);
    }

    // 5–7 stacked whorled blossom floret tiers tapering gently toward sunlit pale tip
    const baseFlowerY = sp.h * 0.34;
    const flowerSpan = sp.h * 0.64;
    for (let t = 0; t < sp.tiers; t++) {
      const frac = t / Math.max(1, sp.tiers - 1);
      const y = baseFlowerY + frac * flowerSpan;
      const ringR = lerp(0.165, 0.058, Math.pow(frac, 0.85));
      const whorlCount = frac > 0.78 ? 3 : 4;
      const tipBright = lerp(0.78, 1.0, frac);

      // Compute center along leaning stalk
      const cx = sp.ox + Math.sin(sp.leanX) * y;
      const cz = sp.oz + Math.sin(sp.leanZ) * y;

      for (let w = 0; w < whorlCount; w++) {
        const wa = (w / whorlCount) * Math.PI * 2 + t * 0.95 + s * 0.6;
        const floret = new T.OctahedronGeometry(ringR * 0.56, 0);
        floret.scale(0.88, 1.15, 0.96);
        floret.translate(
          cx + Math.cos(wa) * ringR * 0.58,
          y,
          cz + Math.sin(wa) * ringR * 0.58
        );
        const col = new Float32Array(floret.attributes.position.count * 3);
        const norm = floret.attributes.normal;
        for (let vi = 0; vi < floret.attributes.position.count; vi++) {
          col[vi * 3] = tipBright;
          col[vi * 3 + 1] = tipBright * lerp(0.92, 1.0, frac);
          col[vi * 3 + 2] = Math.min(1.0, tipBright + 0.06);
          // Soft upward-biased floral lighting
          const nx = norm.getX(vi) * 0.4;
          const ny = norm.getY(vi) * 0.4 + 0.6;
          const nz = norm.getZ(vi) * 0.4;
          const nl = Math.hypot(nx, ny, nz) || 1;
          norm.setXYZ(vi, nx / nl, ny / nl, nz / nl);
        }
        floret.setAttribute('color', new T.BufferAttribute(col, 3));
        markFloret(floret, 1.0);
        parts.push(floret);
      }
    }
  }

  return mergeIndexedGeometries(T, parts, {
    extraAttrDefs: [{ name: 'aPetalMask', itemSize: 1 }],
  });
}

// ---------------------------------------------------------------------------
// Wide Curved Watercolor Grass Ribbon Card Pair (ALL Normals Strictly UP!)
// ---------------------------------------------------------------------------
function createGrassRibbonCardPairGeo(T) {
  const parts = [];

  const addRibbon = (width, height, rotY, zShift, segsY, leanZ) => {
    const g = new T.PlaneGeometry(width, height, 1, segsY);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const localY = pos.getY(i) + height * 0.5; // 0..height
      const t = localY / height;
      const curve = t * t * leanZ;
      pos.setXYZ(i, pos.getX(i), localY - 0.03, curve + zShift);
      // STRICT upward normal (0, 1, 0) so grass merges seamlessly into meadow ground!
      norm.setXYZ(i, 0, 1, 0);
    }
    g.rotateY(rotY);
    // Re-lock normals strictly (0, 1, 0)
    for (let i = 0; i < norm.count; i++) norm.setXYZ(i, 0, 1, 0);
    parts.push(g);
  };

  // Wide primary arched card (2 vertical segs = 4 tris) + crossed secondary card (1 seg = 2 tris) = 6 tris total
  addRibbon(2.15, 1.24, 0.0, -0.05, 2, 0.24);
  addRibbon(1.78, 1.08, Math.PI * 0.48, 0.04, 1, 0.16);

  return mergeIndexedGeometries(T, parts, { withUv: true });
}

// ---------------------------------------------------------------------------
// Tiny Flat Fallen Petal Geometry
// ---------------------------------------------------------------------------
function createFallenPetalGeo(T) {
  const g = new T.CircleGeometry(0.16, 5);
  g.rotateX(-Math.PI * 0.5);
  g.scale(1.25, 1.0, 0.85);
  const norm = g.attributes.normal;
  for (let i = 0; i < norm.count; i++) norm.setXYZ(i, 0, 1, 0);
  return g;
}

// ---------------------------------------------------------------------------
// Smooth Mossy Boulder Geometry (Low-Poly Organic Sculpted Rock)
// ---------------------------------------------------------------------------
function createMossyBoulderGeo(T) {
  const g = new T.SphereGeometry(1.0, 14, 10);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const warp =
      1.0 +
      0.14 * Math.sin(vx * 2.7 + 0.5) * Math.cos(vz * 2.4 - 0.3) +
      0.06 * Math.sin(vy * 3.8 + vx * 1.9);
    const ny = vy < 0 ? vy * 0.45 : vy * 0.72;
    pos.setXYZ(i, vx * 1.18 * warp, ny * warp + 0.32, vz * 1.05 * warp);
  }
  g.computeVertexNormals();

  const norm = g.attributes.normal;
  const colors = new Float32Array(pos.count * 3);
  const cRockDark = new T.Color('#6a6a62');
  const cRockLight = new T.Color('#a4a092');
  const cMoss = new T.Color('#5e8c48');
  const cMossSun = new T.Color('#9fc462');
  const tmp = new T.Color();
  const mossTmp = new T.Color();

  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const ny = norm.getY(i);
    tmp.copy(cRockDark).lerp(cRockLight, clamp(y / 1.1, 0, 1));
    const mossMask = clamp((ny - 0.24) / 0.45, 0, 1);
    if (mossMask > 0) {
      mossTmp.copy(cMoss).lerp(cMossSun, clamp((y - 0.35) / 0.72, 0, 1));
      tmp.lerp(mossTmp, mossMask * 0.9);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  g.setAttribute('color', new T.BufferAttribute(colors, 3));
  g.computeBoundingSphere();
  return g;
}

// ---------------------------------------------------------------------------
// Distant Rolling Meadow Hills Height Function (520×340 Perimeter!)
// ---------------------------------------------------------------------------
function distOutsidePlayableRect(x, z) {
  let d = 0;
  // North flank (z < 24)
  if (z < 24) d = Math.max(d, 24 - z);
  // West flank (x < 24)
  if (x < 24 && z < 358) {
    d = Math.max(d, 24 - x);
  }
  // East flank (x > 496) strictly down to shoreline z <= 216
  if (x > 496 && z < 216) {
    const eFade = 1.0 - smoothstep(182, 216, z);
    d = Math.max(d, (x - 496) * eFade);
  }
  // SW south rim (x < 180 && z > 328)
  if (x < 180 && z > 328) {
    const swFade = 1.0 - smoothstep(145, 180, x);
    d = Math.max(d, (z - 328) * swFade * 0.35);
  }
  return d;
}

function backdropHillHeight(x, z) {
  const outDist = distOutsidePlayableRect(x, z);
  if (outDist <= 0.1) return -1.8;

  // Leave waterfall basin at (148, 34) framed cleanly
  let wfMask = 1.0;
  const wfR = Math.hypot((x - WATERFALL.x) / 34.0, (z - (WATERFALL.z - 10)) / 30.0);
  if (wfR < 1.35) {
    wfMask = smoothstep(0.55, 1.35, wfR);
  }

  // Never poke into open SE sea!
  let seaMask = 1.0;
  if (x > 175 && z > coastZ(x) - 14) {
    seaMask *= 1.0 - smoothstep(coastZ(x) - 14, coastZ(x) + 6, z);
  }
  if (x > 460 && z > 184) {
    seaMask *= 1.0 - smoothstep(184, 216, z);
  }

  // Leave East race road exit tunnel completely flat through the border hills
  let raceMask = 1.0;
  if (x > 480) {
    const rd = Math.abs(z - GARAGE_RACE_ROAD.az);
    if (rd < 24.0) {
      raceMask = smoothstep(10.5, 24.0, rd);
    }
  }

  const ramp = smoothstep(2.0, 68.0, outDist);
  const swellA = 0.5 + 0.5 * Math.sin(x * 0.015 + z * 0.010 + 0.8);
  const swellB = 0.5 + 0.5 * Math.cos(x * 0.025 - z * 0.018 - 0.5);
  const roll = fbm2D(x + 41, z - 29, 0.015, 2203);
  return -0.35 + ramp * (9.5 + swellA * 11.5 + swellB * 6.5 + roll * 10.5) * wfMask * seaMask * raceMask;
}

function buildBackdropHills(T) {
  const group = new T.Group();
  group.name = 'distant_backdrop_hills';
  const mat = new T.MeshLambertMaterial({ vertexColors: true });

  // Layer A: Near rolling meadow hills wrapping 520×340 N, W, E, and SW flanks
  {
    const xMin = -140;
    const xMax = 660;
    const zMin = -140;
    const zMax = 358;
    const segX = 84;
    const segZ = 60;
    const dx = (xMax - xMin) / segX;
    const dz = (zMax - zMin) / segZ;

    const positions = new Float32Array((segX + 1) * (segZ + 1) * 3);
    const colors = new Float32Array((segX + 1) * (segZ + 1) * 3);
    const cLow = new T.Color('#5a8845');
    const cMid = new T.Color('#709d4c');
    const cHigh = new T.Color('#a4c668');
    const tmp = new T.Color();

    for (let iz = 0; iz <= segZ; iz++) {
      const z = zMin + iz * dz;
      for (let ix = 0; ix <= segX; ix++) {
        const x = xMin + ix * dx;
        const vIdx = iz * (segX + 1) + ix;
        const y = backdropHillHeight(x, z);
        positions[vIdx * 3] = x;
        positions[vIdx * 3 + 1] = y;
        positions[vIdx * 3 + 2] = z;

        const ht = clamp(smoothstep(0.0, 28.0, y) + (fbm2D(x, z, 0.024, 311) - 0.5) * 0.25, 0, 1);
        if (ht < 0.5) tmp.copy(cLow).lerp(cMid, ht * 2.0);
        else tmp.copy(cMid).lerp(cHigh, (ht - 0.5) * 2.0);
        colors[vIdx * 3] = tmp.r;
        colors[vIdx * 3 + 1] = tmp.g;
        colors[vIdx * 3 + 2] = tmp.b;
      }
    }

    const indices = [];
    for (let iz = 0; iz < segZ; iz++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iz * (segX + 1) + ix;
        const b = a + 1;
        const c = a + (segX + 1);
        const d = c + 1;
        const cx = xMin + (ix + 0.5) * dx;
        const cz = zMin + (iz + 0.5) * dz;

        if (cx > 18 && cx < WORLD_W - 18 && cz > 18 && cz < 332) continue;
        if (cx > 170 && cz > coastZ(cx) - 16) continue;
        if (cx > 490 && cz > 208) continue;
        if (Math.hypot((cx - WATERFALL.x) / 28, (cz - WATERFALL.z) / 26) < 1.0 && cz > 4) continue;
        indices.push(a, c, b, b, c, d);
      }
    }

    const nearGeo = new T.BufferGeometry();
    nearGeo.setAttribute('position', new T.BufferAttribute(positions, 3));
    nearGeo.setAttribute('color', new T.BufferAttribute(colors, 3));
    nearGeo.setIndex(indices);
    nearGeo.computeVertexNormals();
    const nearMesh = new T.Mesh(nearGeo, mat);
    nearMesh.name = 'backdrop_near_meadow_hills';
    nearMesh.castShadow = false;
    nearMesh.receiveShadow = false;
    group.add(nearMesh);
  }

  // Layer B: Soft mid-distant rolling horizon hill range behind North side
  {
    const xMin = -220;
    const xMax = 740;
    const zMin = -245;
    const zMax = -52;
    const segX = 74;
    const segZ = 24;
    const dx = (xMax - xMin) / segX;
    const dz = (zMax - zMin) / segZ;

    const geo = new T.BufferGeometry();
    const pos = new Float32Array((segX + 1) * (segZ + 1) * 3);
    const col = new Float32Array((segX + 1) * (segZ + 1) * 3);
    const cBase = new T.Color('#669160');
    const cCrest = new T.Color('#9fc17d');
    const tmp = new T.Color();

    for (let iz = 0; iz <= segZ; iz++) {
      const z = zMin + iz * dz;
      const depthT = smoothstep(-54, -205, z);
      for (let ix = 0; ix <= segX; ix++) {
        const x = xMin + ix * dx;
        const vIdx = iz * (segX + 1) + ix;
        const m1 = 0.5 + 0.5 * Math.sin(x * 0.011 + 0.4);
        const m2 = 0.5 + 0.5 * Math.cos(x * 0.022 - z * 0.012 + 1.9);
        const y = -2.0 + depthT * (30.0 + m1 * 20.0 + m2 * 12.0);
        pos[vIdx * 3] = x;
        pos[vIdx * 3 + 1] = y;
        pos[vIdx * 3 + 2] = z;

        tmp.copy(cBase).lerp(cCrest, Math.min(1, smoothstep(6, 52, y)));
        col[vIdx * 3] = tmp.r;
        col[vIdx * 3 + 1] = tmp.g;
        col[vIdx * 3 + 2] = tmp.b;
      }
    }

    const indices = [];
    for (let iz = 0; iz < segZ; iz++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = iz * (segX + 1) + ix;
        const b = a + 1;
        const c = a + (segX + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    geo.setAttribute('position', new T.BufferAttribute(pos, 3));
    geo.setAttribute('color', new T.BufferAttribute(col, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const midMesh = new T.Mesh(geo, mat);
    midMesh.name = 'backdrop_mid_rolling_hills';
    midMesh.castShadow = false;
    midMesh.receiveShadow = false;
    group.add(midMesh);
  }

  // Layer C: Dreamy misty horizon hills enclosing far diagonal edges
  const farMounds = [
    { x: -175, z: -150, rx: 165, ry: 52, rz: 100, cBot: '#6e9a78', cTop: '#a9c59d' },
    { x: 40,   z: -210, rx: 210, ry: 62, rz: 112, cBot: '#739d82', cTop: '#b4cea8' },
    { x: 260,  z: -225, rx: 235, ry: 70, rz: 118, cBot: '#769f88', cTop: '#bad1ae' },
    { x: 485,  z: -205, rx: 210, ry: 60, rz: 110, cBot: '#729c80', cTop: '#b0cba4' },
    { x: 675,  z: -135, rx: 170, ry: 48, rz: 102, cBot: '#6d9874', cTop: '#a4c193' },
    { x: -152, z: 76,   rx: 105, ry: 34, rz: 155, cBot: '#618f54', cTop: '#96bc70' },
    { x: 655,  z: 48,   rx: 105, ry: 32, rz: 135, cBot: '#628f56', cTop: '#98bd72' },
  ];

  for (let i = 0; i < farMounds.length; i++) {
    const m = farMounds[i];
    const g = new T.SphereGeometry(1.0, 20, 11, 0, Math.PI * 2, 0, Math.PI * 0.56);
    g.scale(m.rx, m.ry, m.rz);
    g.computeVertexNormals();
    paintGeometryGradient(T, g, m.cBot, m.cBot, m.cTop, -4, m.ry);
    const mesh = new T.Mesh(g, mat);
    mesh.position.set(m.x, -4.5, m.z);
    mesh.name = `backdrop_far_mound_${i}`;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    group.add(mesh);
  }

  return group;
}

// ---------------------------------------------------------------------------
// Custom GPU Wind, Player Parting & Locked View-Space Normal Shaders
// ---------------------------------------------------------------------------
function applyGrassWindShader(material, sharedUniforms) {
  material.customProgramCacheKey = () => 'sci_glade_velvet_grass_v3';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedUniforms.uTime;
    shader.uniforms.uWindStrength = sharedUniforms.uWindStrength;
    shader.uniforms.uPlayerPos = sharedUniforms.uPlayerPos;
    shader.uniforms.uSunShimmer = sharedUniforms.uSunShimmer;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        uniform vec2 uPlayerPos;
        varying float vGustShimmer;
        varying float vMeadowPatch;
        varying vec3 vLockedViewNormal;`
      )
      .replace(
        '#include <defaultnormal_vertex>',
        `#include <defaultnormal_vertex>
        vLockedViewNormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vGustShimmer = 0.0;
        vMeadowPatch = 0.0;
        #ifdef USE_INSTANCING
          vec3 baseWorld = instanceMatrix[3].xyz;
          float hNorm = clamp(position.y / 1.18, 0.0, 1.35);
          float bendMask = hNorm * hNorm;

          // Continuous rolling Tiny Glade wind waves flowing West -> East (+X)
          float wavePhase = baseWorld.x * 0.042 - uTime * (1.85 + uWindStrength * 0.85)
                          + sin(baseWorld.z * 0.056 + uTime * 0.54) * 1.6;
          float gust = sin(wavePhase) * 0.54
                     + sin(wavePhase * 2.15 + baseWorld.z * 0.095) * 0.24
                     + 0.28;
          float windX = gust * (0.42 + 0.48 * uWindStrength) * bendMask;
          float windZ = cos(wavePhase * 0.78 + baseWorld.x * 0.075) * (0.16 * uWindStrength) * bendMask;

          // Smooth radial player parting around uPlayerPos
          vec2 toTuft = baseWorld.xz - uPlayerPos;
          float pDist = length(toTuft);
          float pushAmt = smoothstep(4.6, 0.38, pDist);
          pushAmt *= pushAmt;
          vec2 pushDir = pDist > 0.001 ? (toTuft / pDist) : vec2(1.0, 0.0);
          vec2 pushXZ = pushDir * (pushAmt * 1.50 * hNorm);

          vec2 deltaXZ = vec2(windX, windZ) + pushXZ;
          float bendMag = length(deltaXZ);
          float deltaY = -min(position.y * 0.50, bendMag * 0.28 * hNorm);
          vec3 worldDelta = vec3(deltaXZ.x, deltaY, deltaXZ.y);

          vec3 axX = instanceMatrix[0].xyz;
          vec3 axY = instanceMatrix[1].xyz;
          vec3 axZ = instanceMatrix[2].xyz;
          transformed.x += dot(worldDelta, axX) / max(dot(axX, axX), 0.0001);
          transformed.y += dot(worldDelta, axY) / max(dot(axY, axY), 0.0001);
          transformed.z += dot(worldDelta, axZ) / max(dot(axZ, axZ), 0.0001);

          vGustShimmer = clamp((gust - 0.14) * 0.56 * bendMask, 0.0, 0.46);
          // Subtle sunlit meadow patch noise ONLY on upper blades (roots stay 100% locked to #5e8c48!)
          float macroA = sin(baseWorld.x * 0.025 + cos(baseWorld.z * 0.022) * 1.6);
          float macroB = cos(baseWorld.z * 0.031 - baseWorld.x * 0.018);
          vMeadowPatch = (macroA * 0.6 + macroB * 0.4) * smoothstep(0.16, 0.88, hNorm);
        #endif`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uSunShimmer;
        varying float vGustShimmer;
        varying float vMeadowPatch;
        varying vec3 vLockedViewNormal;`
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        if (length(vLockedViewNormal) > 0.001) {
          normal = normalize(vLockedViewNormal);
          nonPerturbedNormal = normal;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        diffuseColor.rgb += vec3(0.055, 0.068, -0.018) * vMeadowPatch;
        diffuseColor.rgb += vec3(0.22, 0.21, 0.06) * (vGustShimmer * uSunShimmer);`
      );
  };
}

function applyLupineWindShader(material, sharedUniforms) {
  material.customProgramCacheKey = () => 'sci_glade_lupine_wind_v3';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedUniforms.uTime;
    shader.uniforms.uWindStrength = sharedUniforms.uWindStrength;
    shader.uniforms.uPlayerPos = sharedUniforms.uPlayerPos;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        uniform vec2 uPlayerPos;
        attribute vec3 aFloretColor;
        attribute float aPetalMask;`
      )
      .replace(
        '#include <color_vertex>',
        `#include <color_vertex>
        #if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
          vColor.xyz = mix(vColor.xyz, vColor.xyz * aFloretColor, aPetalMask);
        #endif`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 baseWorld = instanceMatrix[3].xyz;
          float hNorm = clamp(position.y / 1.85, 0.0, 1.35);
          float bendMask = hNorm * hNorm;

          float wavePhase = baseWorld.x * 0.042 - uTime * (1.85 + uWindStrength * 0.8)
                          + sin(baseWorld.z * 0.056 + uTime * 0.54) * 1.6;
          float gust = sin(wavePhase) * 0.52 + sin(wavePhase * 2.1 + baseWorld.z * 0.12) * 0.22 + 0.26;
          float windX = gust * (0.28 + 0.34 * uWindStrength) * bendMask;
          float windZ = cos(wavePhase * 0.82 + baseWorld.x * 0.09) * (0.12 * uWindStrength) * bendMask;

          vec2 toFl = baseWorld.xz - uPlayerPos;
          float pDist = length(toFl);
          float pushAmt = smoothstep(3.8, 0.35, pDist);
          pushAmt *= pushAmt;
          vec2 pushDir = pDist > 0.001 ? (toFl / pDist) : vec2(1.0, 0.0);
          vec2 pushXZ = pushDir * (pushAmt * 0.95 * hNorm);

          vec3 worldDelta = vec3(windX + pushXZ.x, -min(position.y * 0.32, length(vec2(windX, windZ) + pushXZ) * 0.2), windZ + pushXZ.y);
          vec3 axX = instanceMatrix[0].xyz;
          vec3 axY = instanceMatrix[1].xyz;
          vec3 axZ = instanceMatrix[2].xyz;
          transformed.x += dot(worldDelta, axX) / max(dot(axX, axX), 0.0001);
          transformed.y += dot(worldDelta, axY) / max(dot(axY, axY), 0.0001);
          transformed.z += dot(worldDelta, axZ) / max(dot(axZ, axZ), 0.0001);
        #endif`
      );
  };
}

// Locked sphericalized volume normals + gentle leaf flutter for trees & feathery bushes!
function applyLeafCanopyWindShader(material, sharedUniforms, cacheKey, heightStart = 2.0, heightSpan = 5.4, swayScale = 1.0, playerPush = false) {
  material.customProgramCacheKey = () => cacheKey;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedUniforms.uTime;
    shader.uniforms.uWindStrength = sharedUniforms.uWindStrength;
    shader.uniforms.uSunShimmer = sharedUniforms.uSunShimmer;
    shader.uniforms.uPlayerPos = sharedUniforms.uPlayerPos;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        uniform vec2 uPlayerPos;
        varying float vCrownGust;
        varying vec3 vLockedViewNormal;`
      )
      .replace(
        '#include <defaultnormal_vertex>',
        `#include <defaultnormal_vertex>
        vLockedViewNormal = normalize(transformedNormal);`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vCrownGust = 0.0;
        #ifdef USE_INSTANCING
          vec3 baseWorld = instanceMatrix[3].xyz;
          float hNorm = clamp((position.y - ${heightStart.toFixed(2)}) / ${heightSpan.toFixed(2)}, 0.0, 1.25);
          float swayMask = hNorm * hNorm;

          float wavePhase = baseWorld.x * 0.042 - uTime * (1.65 + uWindStrength * 0.68)
                          + sin(baseWorld.z * 0.046 + uTime * 0.45) * 1.3;
          float gust = sin(wavePhase) * 0.55 + sin(wavePhase * 1.9 + baseWorld.z * 0.09) * 0.24 + 0.24;
          float flutter = sin(uTime * 3.1 + position.x * 1.9 + position.z * 1.7 + baseWorld.x * 0.26)
                        * 0.055 * uWindStrength * hNorm * ${swayScale.toFixed(2)};

          vec2 pushXZ = vec2(0.0);
          ${playerPush ? `
            vec2 toB = baseWorld.xz - uPlayerPos;
            float pd = length(toB);
            float pAmt = smoothstep(3.2, 0.4, pd);
            pushXZ = (pd > 0.001 ? toB / pd : vec2(1.0, 0.0)) * (pAmt * pAmt * 0.65 * hNorm);
          ` : ''}

          vec3 worldDelta = vec3(
            gust * (0.20 + 0.24 * uWindStrength) * swayMask * ${swayScale.toFixed(2)} + flutter + pushXZ.x,
            flutter * 0.28,
            cos(wavePhase * 0.72 + baseWorld.x * 0.06) * (0.09 * uWindStrength) * swayMask * ${swayScale.toFixed(2)} + flutter * 0.5 + pushXZ.y
          );

          vec3 axX = instanceMatrix[0].xyz;
          vec3 axY = instanceMatrix[1].xyz;
          vec3 axZ = instanceMatrix[2].xyz;
          transformed.x += dot(worldDelta, axX) / max(dot(axX, axX), 0.0001);
          transformed.y += dot(worldDelta, axY) / max(dot(axY, axY), 0.0001);
          transformed.z += dot(worldDelta, axZ) / max(dot(axZ, axZ), 0.0001);

          vCrownGust = clamp((gust - 0.14) * 0.36 * swayMask, 0.0, 0.32);
        #endif`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uSunShimmer;
        varying float vCrownGust;
        varying vec3 vLockedViewNormal;`
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
        if (length(vLockedViewNormal) > 0.001) {
          normal = normalize(vLockedViewNormal);
          nonPerturbedNormal = normal;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        diffuseColor.rgb += vec3(0.14, 0.14, 0.045) * (vCrownGust * uSunShimmer);`
      );
  };
}

// ---------------------------------------------------------------------------
// Main Builder: Layer 10 (Foliage), Layer 11 (Border Forest), Layer 12 (Weather & Wind)
// ---------------------------------------------------------------------------
export function buildFoliageAndWeather(THREE, textures = {}) {
  const T = THREE || THREE_MOD;

  const layer10_foliage = new T.Group();
  layer10_foliage.name = 'layer10_foliage';

  const layer11_borderForest = new T.Group();
  layer11_borderForest.name = 'layer11_borderForest';

  const layer12_weatherWind = new T.Group();
  layer12_weatherWind.name = 'layer12_weatherWind';

  // Procedural hand-painted alpha CanvasTextures!
  const leafClusterTex = makeLeafClusterTex(T, false);
  const leafClusterBlossomTex = makeLeafClusterTex(T, true);
  const pineBoughTex = makePineBoughTex(T);
  const strandSprigTex = makeStrandSprigTex(T, false);
  const strandSprigBlossomTex = makeStrandSprigTex(T, true);
  const grassRibbonTex = makeGrassRibbonTex(T);

  const smokeTex =
    typeof textures?.makeSmokePuffTex === 'function'
      ? textures.makeSmokePuffTex()
      : textures?.smokePuffTex || makeFallbackRadialTex(T, 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0.3)');

  const glowTexWhite =
    typeof textures?.makeLightGlowTex === 'function'
      ? textures.makeLightGlowTex('#ffffff')
      : makeFallbackRadialTex(T, 'rgba(255,255,255,0.95)', 'rgba(255,248,215,0.38)');

  const sharedUniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 1.0 },
    uPlayerPos: { value: new T.Vector2(-999, -999) },
    uSunShimmer: { value: 1.0 },
  };

  const dummy = new T.Object3D();
  const tmpColor = new T.Color();

  // Shared Materials (Silky WebGL Draw Calls!)
  const trunkMat = new T.MeshLambertMaterial({ vertexColors: true });
  const boulderMat = new T.MeshLambertMaterial({ vertexColors: true });

  const oakLeafMat = new T.MeshLambertMaterial({
    map: leafClusterTex,
    alphaTest: 0.42,
    side: T.DoubleSide,
    vertexColors: true,
  });
  applyLeafCanopyWindShader(oakLeafMat, sharedUniforms, 'sci_glade_leaf_oak_v3', 2.2, 5.4, 1.0);

  const blossomLeafMat = new T.MeshLambertMaterial({
    map: leafClusterBlossomTex,
    alphaTest: 0.42,
    side: T.DoubleSide,
    vertexColors: true,
  });
  applyLeafCanopyWindShader(blossomLeafMat, sharedUniforms, 'sci_glade_leaf_blossom_v3', 2.2, 5.4, 1.04);

  const pineBoughMat = new T.MeshLambertMaterial({
    map: pineBoughTex,
    alphaTest: 0.40,
    side: T.DoubleSide,
    vertexColors: true,
  });
  applyLeafCanopyWindShader(pineBoughMat, sharedUniforms, 'sci_glade_pine_bough_v3', 1.8, 6.4, 0.82);

  const strandBushMat = new T.MeshLambertMaterial({
    map: strandSprigTex,
    alphaTest: 0.36,
    side: T.DoubleSide,
    vertexColors: true,
  });
  applyLeafCanopyWindShader(strandBushMat, sharedUniforms, 'sci_glade_strand_bush_v4', 0.05, 1.48, 0.62, true);

  const strandBushBlossomMat = new T.MeshLambertMaterial({
    map: strandSprigBlossomTex,
    alphaTest: 0.36,
    side: T.DoubleSide,
    vertexColors: true,
  });
  applyLeafCanopyWindShader(strandBushBlossomMat, sharedUniforms, 'sci_glade_strand_bush_blossom_v4', 0.05, 1.48, 0.62, true);

  // Palettes (Sunlit Sage-Green Oaks, Warm Golden-Olive Oaks, White-Blossom-Speckled Trees!)
  const sageOakTints = ['#e6f2cf', '#dcebc2', '#eef5d8', '#d4e6bc'];
  const goldenOliveTints = ['#efe4a4', '#e5da94', '#f4e8ac', '#d8d68c'];
  const blossomTints = ['#ffffff', '#f8faec', '#fff8ee', '#f2f7e8'];
  const pineTints = ['#f2f8ec', '#e5f1e2', '#daeadd', '#eef4e0'];

  // Shared tree geometry prototypes (ZERO spheres, ZERO cones anywhere!)
  const heroOakSkelA = createForkedOakSkeleton(T, 0x1a201, 'hero');
  const heroOakSkelB = createForkedOakSkeleton(T, 0x1a202, 'hero');
  const heroOakCrownA = createLeafClusterCrownGeo(T, heroOakSkelA, 0x2b301, 'hero', 'sage');
  const heroOakCrownB = createLeafClusterCrownGeo(T, heroOakSkelB, 0x2b302, 'hero', 'sage');
  const heroBlossomCrown = createLeafClusterCrownGeo(T, heroOakSkelA, 0x2b309, 'hero', 'blossom');
  const heroPineSkel = createPineTrunkGeo(T, 0x3c401, 'hero');
  const heroPineCrown = createPineBoughCrownGeo(T, heroPineSkel, 0x3c409, 'hero');

  const innerOakSkel = createForkedOakSkeleton(T, 0x4a501, 'inner');
  const innerOakCrown = createLeafClusterCrownGeo(T, innerOakSkel, 0x4b502, 'inner', 'sage');
  const innerBlossomCrown = createLeafClusterCrownGeo(T, innerOakSkel, 0x4b509, 'inner', 'blossom');
  const innerPineSkel = createPineTrunkGeo(T, 0x5c601, 'inner');
  const innerPineCrown = createPineBoughCrownGeo(T, innerPineSkel, 0x5c609, 'inner');

  const outerOakSkel = createForkedOakSkeleton(T, 0x6a701, 'outer');
  const outerOakCrown = createLeafClusterCrownGeo(T, outerOakSkel, 0x6b702, 'outer', 'sage');
  const outerBlossomCrown = createLeafClusterCrownGeo(T, outerOakSkel, 0x6b709, 'outer', 'blossom');
  const outerPineSkel = createPineTrunkGeo(T, 0x7c801, 'outer');
  const outerPineCrown = createPineBoughCrownGeo(T, outerPineSkel, 0x7c809, 'outer');

  const buildTreeInstancedSet = (parentGroup, treeList, geos, namePrefix, castShadow = true, chunked = false) => {
    const oaksA = treeList.filter((t) => t.kind === 'oakSage' || t.kind === 'oakOlive');
    const blossoms = treeList.filter((t) => t.kind === 'blossom');
    const pines = treeList.filter((t) => t.kind === 'pine');

    const oaksSplitA = geos.oakCrownB ? oaksA.filter((_, i) => i % 2 === 0) : oaksA;
    const oaksSplitB = geos.oakCrownB ? oaksA.filter((_, i) => i % 2 === 1) : [];

    const addInstanced = (geo, mat, items, tinted, label) => {
      if (!items.length || !geo) return null;
      if (chunked) {
        return addChunkedInstancedMeshes(T, parentGroup, items, geo, mat, `${namePrefix}_${label}`, {
          castShadow,
          receiveShadow: true,
          windPad: 2.2,
          getMatrix(it, d) {
            d.position.set(it.x, it.y || 0, it.z);
            d.rotation.set(it.tiltX || 0, it.rotY, it.tiltZ || 0);
            d.scale.set(it.sx, it.sy, it.sz);
          },
          getColor: tinted ? (it, col) => col.set(it.tint) : null,
        });
      }
      const im = new T.InstancedMesh(geo, mat, items.length);
      im.name = `${namePrefix}_${label}`;
      im.castShadow = castShadow;
      im.receiveShadow = true;
      im.frustumCulled = false;

      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(it.x, it.y || 0, it.z);
        dummy.rotation.set(it.tiltX || 0, it.rotY, it.tiltZ || 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        im.setMatrixAt(i, dummy.matrix);
        if (tinted) {
          tmpColor.set(it.tint);
          im.setColorAt(i, tmpColor);
        }
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      parentGroup.add(im);
      return im;
    };

    const deciduous = [...oaksA, ...blossoms];
    if (geos.oakTrunkB) {
      addInstanced(geos.oakTrunk, trunkMat, oaksSplitA, false, 'oak_trunks_a');
      addInstanced(geos.oakTrunkB, trunkMat, oaksSplitB, false, 'oak_trunks_b');
      addInstanced(geos.oakTrunk, trunkMat, blossoms, false, 'blossom_trunks');
    } else {
      addInstanced(geos.oakTrunk, trunkMat, deciduous, false, 'deciduous_trunks');
    }

    addInstanced(geos.oakCrown, oakLeafMat, oaksSplitA, true, 'oak_leaves_a');
    if (geos.oakCrownB) addInstanced(geos.oakCrownB, oakLeafMat, oaksSplitB, true, 'oak_leaves_b');
    addInstanced(geos.blossomCrown, blossomLeafMat, blossoms, true, 'blossom_leaves');
    addInstanced(geos.pineTrunk, trunkMat, pines, false, 'pine_trunks');
    addInstanced(geos.pineCrown, pineBoughMat, pines, true, 'pine_boughs');
  };

  // =========================================================================
  // LAYER 10 · 20K VELVET GRASS CARPET, FEATHERY BUSHES, LUPINES, PETALS & 14 TREES
  // =========================================================================
  const rng10 = createRng(0x10f011a6);

  // 10A. ~20,000 Overlapping Painted Wide Watercolor Grass Ribbon Cards!
  const grassCandidates = [];
  const grassStep = 1.92;
  for (let z = 24.4; z <= 330.0; z += grassStep) {
    for (let x = 24.4; x <= WORLD_W - 24.4; x += grassStep) {
      const jx = x + (rng10() - 0.5) * 1.72;
      const jz = z + (rng10() - 0.5) * 1.72;
      if (!isAllowedGrassSpot(jx, jz)) continue;

      const patch = fbm2D(jx, jz, 0.030, 701);
      const wallDist = nearWallOrFenceDist(jx, jz);
      const nearWall = wallDist < 4.5;
      const nearEdge =
        isRoadOrPlaza(jx, jz, 3.0) || isBuildingFootprint(jx, jz, 3.4) || isBeachOrSea(jx, jz, 8.8);
      const score = patch * 0.65 + rng10() * 0.45 + (nearWall ? 0.32 : 0) + (nearEdge ? 0.12 : 0);
      grassCandidates.push({ x: jx, z: jz, score, patch, nearWall, nearEdge, wallDist });
    }
  }

  grassCandidates.sort((a, b) => b.score - a.score);
  const TARGET_GRASS = 20000;
  const grassSpots = grassCandidates.slice(0, Math.min(TARGET_GRASS, grassCandidates.length));

  const grassGeo = createGrassRibbonCardPairGeo(T);
  const grassMat = new T.MeshLambertMaterial({
    map: grassRibbonTex,
    alphaTest: 0.34,
    side: T.DoubleSide,
  });
  applyGrassWindShader(grassMat, sharedUniforms);

  const grassTints = ['#ffffff', '#fcfef6', '#f7fbf0', '#fefdf4', '#f5faee'];
  const grassItems = grassSpots.map((sp) => {
    const baseXZ = 1.04 + rng10() * 0.56;
    const wallBoost = sp.nearWall ? lerp(1.38, 1.0, clamp(sp.wallDist / 4.5, 0, 1)) : 1.0;
    const edgeTaper = sp.nearEdge && !sp.nearWall ? 0.72 + rng10() * 0.16 : 1.0;
    const scaleY = (0.76 + sp.patch * 0.52) * (0.85 + rng10() * 0.30) * wallBoost * edgeTaper;
    return {
      x: sp.x,
      z: sp.z,
      sx: baseXZ,
      sy: scaleY,
      rotY: rng10() * Math.PI * 2,
      tint: grassTints[Math.floor(rng10() * grassTints.length)],
    };
  });

  addChunkedInstancedMeshes(T, layer10_foliage, grassItems, grassGeo, grassMat, 'meadow_velvet_grass_ribbons', {
    castShadow: false,
    receiveShadow: true,
    windPad: 1.5,
    getMatrix(it, d) {
      d.position.set(it.x, 0.0, it.z);
      d.rotation.set(0, it.rotY, 0);
      d.scale.set(it.sx, it.sy, it.sx);
    },
    getColor(it, col) {
      col.set(it.tint);
    },
  });

  // 10B. Dense Strand-Clustered Gapless Bushes (3–6 sub-bushes per organic clump, 3 variants, ZERO X-planes!)
  const bushSeeds = [];
  for (let i = 0; i < BUILDINGS.length; i++) {
    const b = BUILDINGS[i];
    const ox = b.w * 0.5 + 3.4;
    const oz = b.d * 0.5 + 3.4;
    bushSeeds.push(
      { x: b.x - ox, z: b.z - oz, prio: 1.0 },
      { x: b.x + ox, z: b.z - oz, prio: 1.0 },
      { x: b.x - ox, z: b.z + oz, prio: 0.94 },
      { x: b.x + ox, z: b.z + oz, prio: 0.94 },
      { x: b.x - ox - 1.0, z: b.z, prio: 0.85 },
      { x: b.x + ox + 1.0, z: b.z, prio: 0.85 }
    );
  }
  for (let i = 0; i < WALLS.length; i++) {
    const w = WALLS[i];
    const ox = w.w * 0.5 + 2.3;
    const oz = w.d * 0.5 + 2.3;
    bushSeeds.push(
      { x: w.x - ox, z: w.z, prio: 0.96 },
      { x: w.x + ox, z: w.z, prio: 0.96 },
      { x: w.x, z: w.z - oz, prio: 0.92 },
      { x: w.x, z: w.z + oz, prio: 0.92 }
    );
  }
  // Along circular plaza outer ring wall (respecting road openings!)
  for (let k = 0; k < 20; k++) {
    const ang = (k / 20) * Math.PI * 2;
    if (isPlazaWallGap(ang)) continue;
    bushSeeds.push({
      x: PLAZA.x + Math.cos(ang) * (PLAZA_WALL_R + 2.9),
      z: PLAZA.z + Math.sin(ang) * (PLAZA_WALL_R + 2.9),
      prio: 0.93,
    });
  }
  for (let k = 0; k < 260; k++) {
    bushSeeds.push({
      x: 30 + rng10() * (WORLD_W - 60),
      z: 30 + rng10() * 290,
      prio: 0.35 + rng10() * 0.4,
    });
  }
  for (let i = 0; i < bushSeeds.length; i++) {
    bushSeeds[i].x += (rng10() - 0.5) * 1.4;
    bushSeeds[i].z += (rng10() - 0.5) * 1.4;
    bushSeeds[i].prio += rng10() * 0.14;
  }
  bushSeeds.sort((a, b) => b.prio - a.prio);

  const chosenBushes = [];
  for (let i = 0; i < bushSeeds.length && chosenBushes.length < 76; i++) {
    const cand = bushSeeds[i];
    if (!isValidBushSpot(cand.x, cand.z)) continue;
    let tooClose = false;
    for (let j = 0; j < chosenBushes.length; j++) {
      if (Math.hypot(cand.x - chosenBushes[j].x, cand.z - chosenBushes[j].z) < 4.2) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) chosenBushes.push(cand);
  }

  const strandBushGeos = [
    createStrandTuftBushGeo(T, 0xb05401, 0),
    createStrandTuftBushGeo(T, 0xb05402, 1),
    createStrandTuftBushGeo(T, 0xb05403, 2),
  ];

  // Cohesive olive / sage / emerald / warm-blossom shrub palettes
  const bushPaletteGroups = [
    { name: 'olive',   blossom: false, tints: ['#c8ca82', '#bcc176', '#d2cf8a'] },
    { name: 'sage',    blossom: false, tints: ['#d2e4ba', '#c3d9ad', '#dce9c8'] },
    { name: 'emerald', blossom: false, tints: ['#a4d49a', '#92c88c', '#b4dca8'] },
    { name: 'blossom', blossom: true,  tints: ['#fff2e0', '#fbe4cc', '#fff7eb'] },
  ];

  // Tight multi-bush organic clusters (3–6 sub-bushes per clump at 0.55..1.05u offsets!)
  const bushBuckets = [
    [[], [], []], // plain leaf variants 0,1,2
    [[], [], []], // warm-blossom variants 0,1,2
  ];
  for (let i = 0; i < chosenBushes.length; i++) {
    const cb = chosenBushes[i];
    const subCount = 3 + Math.floor(rng10() * 4); // 3..6 sub-bushes per clump
    const clumpAngle0 = rng10() * Math.PI * 2;
    const baseGroupIdx = Math.floor(rng10() * bushPaletteGroups.length);
    for (let k = 0; k < subCount; k++) {
      let sx = cb.x;
      let sz = cb.z;
      if (k > 0) {
        const ang = clumpAngle0 + (k - 1) * (Math.PI * 2 / Math.max(1, subCount - 1)) + (rng10() - 0.5) * 0.55;
        const off = 0.55 + rng10() * 0.50; // strictly 0.55..1.05u tight organic cluster offset
        sx = cb.x + Math.cos(ang) * off;
        sz = cb.z + Math.sin(ang) * off;
      }
      if (!isValidBushSpot(sx, sz)) continue;
      // Mix all 3 variants + gently mix palettes within each clump
      const variant = (i + k) % 3;
      const gIdx = rng10() < 0.65 ? baseGroupIdx : Math.floor(rng10() * bushPaletteGroups.length);
      const pal = bushPaletteGroups[gIdx];
      const baseS = k === 0 ? 0.96 + rng10() * 0.34 : 0.72 + rng10() * 0.42;
      const entry = {
        x: sx,
        z: sz,
        y: 0.0,
        sx: baseS * (0.92 + rng10() * 0.18),
        sy: baseS * (0.78 + rng10() * 0.42), // varied heights within clump
        sz: baseS * (0.92 + rng10() * 0.18),
        rotY: rng10() * Math.PI * 2,
        tint: pal.tints[Math.floor(rng10() * pal.tints.length)],
      };
      bushBuckets[pal.blossom ? 1 : 0][variant].push(entry);
    }
  }

  for (let bIdx = 0; bIdx < 2; bIdx++) {
    const mat = bIdx === 1 ? strandBushBlossomMat : strandBushMat;
    const tag = bIdx === 1 ? 'strand_bushes_blossom' : 'strand_bushes_leaf';
    for (let v = 0; v < 3; v++) {
      addChunkedInstancedMeshes(T, layer10_foliage, bushBuckets[bIdx][v], strandBushGeos[v], mat, `${tag}_v${v}`, {
        castShadow: true,
        receiveShadow: true,
        windPad: 0.95,
        getMatrix(it, d) {
          d.position.set(it.x, it.y, it.z);
          d.rotation.set(0, it.rotY, 0);
          d.scale.set(it.sx, it.sy, it.sz);
        },
        getColor(it, col) {
          col.set(it.tint);
        },
      });
    }
  }

  // 10C. Tall Purple / Lavender / Lilac Lupine Flower Spires (~240 clumps rising from bushes & walls!)
  const lupinePalettes = [
    new T.Color('#805cc9'), // rich purple lupine
    new T.Color('#a486e4'), // soft lavender
    new T.Color('#c2a8f2'), // pastel lilac
    new T.Color('#9274dc'), // periwinkle violet
    new T.Color('#d2bbf0'), // blush cream-lilac
  ];
  const lupineSpots = [];
  const lupineHash = createSpatialHash(2.4);

  const tryAddLupine = (lx, lz, scaleMin = 0.82, scaleMax = 1.24) => {
    if (!isAllowedGrassSpot(lx, lz)) return false;
    if (isEastRaceRoad(lx, lz, 0) || isInsideLagoon(lx, lz, 3.0)) return false;
    if (isRoadOrPlaza(lx, lz, 1.4) || isBuildingFootprint(lx, lz, 1.9) || isWallFootprint(lx, lz, 1.0)) {
      return false;
    }
    if (lupineHash.hasNeighborWithin(lx, lz, 1.15)) return false;
    lupineHash.add(lx, lz);
    const s = scaleMin + rng10() * (scaleMax - scaleMin);
    lupineSpots.push({
      x: lx,
      z: lz,
      s,
      sy: s * (0.94 + rng10() * 0.22),
      rotY: rng10() * Math.PI * 2,
      colIdx: Math.floor(rng10() * lupinePalettes.length),
    });
    return true;
  };

  // Rising right out of every feathery bush!
  for (let i = 0; i < chosenBushes.length; i++) {
    const cb = chosenBushes[i];
    for (let k = 0; k < 2; k++) {
      const ang = rng10() * Math.PI * 2;
      const dist = 0.45 + rng10() * 1.15;
      tryAddLupine(cb.x + Math.cos(ang) * dist, cb.z + Math.sin(ang) * dist, 0.90, 1.32);
    }
  }
  // Along ALL stone walls, fences & outcrops
  for (let i = 0; i < WALLS.length; i++) {
    const w = WALLS[i];
    const perimCount = Math.max(4, Math.round((w.w + w.d) * 0.42));
    for (let k = 0; k < perimCount; k++) {
      const side = k % 4;
      let lx = w.x;
      let lz = w.z;
      if (side === 0) { lx += (rng10() - 0.5) * (w.w + 2); lz -= w.d * 0.5 + 1.5 + rng10() * 1.2; }
      else if (side === 1) { lx += (rng10() - 0.5) * (w.w + 2); lz += w.d * 0.5 + 1.5 + rng10() * 1.2; }
      else if (side === 2) { lx -= w.w * 0.5 + 1.5 + rng10() * 1.2; lz += (rng10() - 0.5) * (w.d + 2); }
      else { lx += w.w * 0.5 + 1.5 + rng10() * 1.2; lz += (rng10() - 0.5) * (w.d + 2); }
      tryAddLupine(lx, lz, 0.85, 1.25);
    }
  }
  // Around circular plaza stone ring wall
  for (let k = 0; k < 30; k++) {
    const ang = (k / 30) * Math.PI * 2 + (rng10() - 0.5) * 0.1;
    if (isPlazaWallGap(ang)) continue;
    tryAddLupine(
      PLAZA.x + Math.cos(ang) * (PLAZA_WALL_R + 1.8 + rng10() * 1.4),
      PLAZA.z + Math.sin(ang) * (PLAZA_WALL_R + 1.8 + rng10() * 1.4),
      0.86,
      1.24
    );
  }

  // 10D. 14 Thoughtfully Placed Hero Interior Accent Trees (Zero Door / Sightline / Race-Road Blocking!)
  const curatedAccentHints = [
    { x: 112, z: 114, kind: 'blossom' },
    { x: 204, z: 46,  kind: 'oakSage' },
    { x: 318, z: 48,  kind: 'pine' },
    { x: 416, z: 48,  kind: 'oakOlive' },
    { x: 472, z: 68,  kind: 'blossom' },
    { x: 42,  z: 118, kind: 'pine' },
    { x: 188, z: 108, kind: 'blossom' },
    { x: 322, z: 106, kind: 'oakSage' },
    { x: 412, z: 162, kind: 'oakOlive' },
    { x: 472, z: 174, kind: 'pine' },
    { x: 44,  z: 198, kind: 'oakSage' },
    { x: 146, z: 196, kind: 'blossom' },
    { x: 308, z: 186, kind: 'oakOlive' },
    { x: 132, z: 294, kind: 'blossom' },
    { x: 248, z: 222, kind: 'oakSage' },
    { x: 176, z: 296, kind: 'pine' },
    { x: 432, z: 76,  kind: 'oakSage' },
    { x: 288, z: 206, kind: 'blossom' },
  ];

  const interiorTreeSpots = [];
  const tryAcceptInteriorTree = (x, z, kind) => {
    if (!isValidInteriorTreeSpot(x, z)) return false;
    for (let i = 0; i < interiorTreeSpots.length; i++) {
      if (Math.hypot(x - interiorTreeSpots[i].x, z - interiorTreeSpots[i].z) < 20.0) return false;
    }
    interiorTreeSpots.push({ x, z, kind });
    return true;
  };

  for (let i = 0; i < curatedAccentHints.length && interiorTreeSpots.length < 14; i++) {
    const h = curatedAccentHints[i];
    if (!tryAcceptInteriorTree(h.x, h.z, h.kind)) {
      for (let step = 1; step <= 20 && interiorTreeSpots.length < 14; step++) {
        const ang = step * 1.15;
        const rad = 2.8 + step * 1.25;
        if (tryAcceptInteriorTree(h.x + Math.cos(ang) * rad, h.z + Math.sin(ang) * rad, h.kind)) {
          break;
        }
      }
    }
  }
  const fbKinds = ['blossom', 'oakSage', 'oakOlive', 'pine'];
  for (let attempt = 0; attempt < 500 && interiorTreeSpots.length < 14; attempt++) {
    tryAcceptInteriorTree(
      36 + rng10() * (WORLD_W - 72),
      36 + rng10() * 265,
      fbKinds[attempt % fbKinds.length]
    );
  }

  const pickTreeTint = (kind, r) => {
    if (kind === 'blossom') return blossomTints[Math.floor(r() * blossomTints.length)];
    if (kind === 'oakOlive') return goldenOliveTints[Math.floor(r() * goldenOliveTints.length)];
    if (kind === 'pine') return pineTints[Math.floor(r() * pineTints.length)];
    return sageOakTints[Math.floor(r() * sageOakTints.length)];
  };

  const layer10Trees = interiorTreeSpots.map((sp) => {
    const s = 0.96 + rng10() * 0.28;
    return {
      x: sp.x,
      y: 0,
      z: sp.z,
      kind: sp.kind,
      sx: s,
      sy: s * (0.95 + rng10() * 0.16),
      sz: s,
      rotY: rng10() * Math.PI * 2,
      tiltX: (rng10() - 0.5) * 0.035,
      tiltZ: (rng10() - 0.5) * 0.035,
      tint: pickTreeTint(sp.kind, rng10),
    };
  });

  buildTreeInstancedSet(
    layer10_foliage,
    layer10Trees,
    {
      oakTrunk: heroOakSkelA.trunkGeo,
      oakTrunkB: heroOakSkelB.trunkGeo,
      oakCrown: heroOakCrownA,
      oakCrownB: heroOakCrownB,
      blossomCrown: heroBlossomCrown,
      pineTrunk: heroPineSkel.trunkGeo,
      pineCrown: heroPineCrown,
    },
    'layer10_hero',
    true
  );

  // 10E. Scattered Tiny Flat Fallen Petals / Blossoms Around Bushes, Walls & Blossom Trees!
  const petalPalettes = ['#fffdf5', '#f8ece2', '#f6c298', '#e5d4f8', '#fdebd4', '#f7dce0'];
  const petalPositions = [];
  const pushPetalsAround = (cx, cz, count, minR, maxR) => {
    for (let k = 0; k < count; k++) {
      const a = rng10() * Math.PI * 2;
      const d = minR + Math.sqrt(rng10()) * (maxR - minR);
      const px = cx + Math.cos(a) * d;
      const pz = cz + Math.sin(a) * d;
      if (!isInsidePlayableMeadow(px, pz)) continue;
      if (isEastRaceRoad(px, pz, 0) || isInsideLagoon(px, pz, 2.5)) continue;
      if (isBuildingFootprint(px, pz, 0.8) || isBeachOrSea(px, pz, 5.5)) continue;
      petalPositions.push({
        x: px,
        z: pz,
        y: 0.06 + (petalPositions.length % 4) * 0.008,
        s: 0.72 + rng10() * 0.82,
        rotY: rng10() * Math.PI * 2,
        col: petalPalettes[Math.floor(rng10() * petalPalettes.length)],
      });
    }
  };

  for (let i = 0; i < chosenBushes.length; i++) {
    pushPetalsAround(chosenBushes[i].x, chosenBushes[i].z, 6, 0.7, 3.6);
  }
  for (let i = 0; i < layer10Trees.length; i++) {
    if (layer10Trees[i].kind === 'blossom') {
      pushPetalsAround(layer10Trees[i].x, layer10Trees[i].z, 18, 1.4, 5.8);
    }
  }
  for (let i = 0; i < lupineSpots.length; i += 2) {
    pushPetalsAround(lupineSpots[i].x, lupineSpots[i].z, 3, 0.3, 1.9);
  }
  for (let k = 0; k < 20; k++) {
    const ang = (k / 20) * Math.PI * 2;
    if (!isPlazaWallGap(ang)) {
      pushPetalsAround(PLAZA.x + Math.cos(ang) * (PLAZA_WALL_R + 2.2), PLAZA.z + Math.sin(ang) * (PLAZA_WALL_R + 2.2), 5, 0.5, 2.8);
    }
  }

  if (petalPositions.length > 0) {
    const petalGeo = createFallenPetalGeo(T);
    const petalMat = new T.MeshLambertMaterial({ side: T.DoubleSide });
    addChunkedInstancedMeshes(T, layer10_foliage, petalPositions, petalGeo, petalMat, 'fallen_ground_petals', {
      castShadow: false,
      receiveShadow: true,
      windPad: 0.25,
      getMatrix(it, d) {
        d.position.set(it.x, it.y, it.z);
        d.rotation.set(0, it.rotY, 0);
        d.scale.set(it.s, 1.0, it.s);
      },
      getColor(it, col) {
        col.set(it.col);
      },
    });
  }

  // =========================================================================
  // LAYER 11 · DENSE BORDER FOREST (~1,260+ TREES), SHRUBS, BOULDERS & HILLS
  // =========================================================================
  const rng11 = createRng(0x11b04de4);
  layer11_borderForest.add(buildBackdropHills(T));

  const innerBorderTrees = [];
  const outerBorderTrees = [];
  const borderHash = createSpatialHash(8.5);
  const MAX_BORDER_TREES = 1320;

  function isWaterfallFrameOpen(x, z) {
    if (Math.hypot((x - WATERFALL.x) / 28.0, (z - WATERFALL.z) / 26.0) < 1.0) return true;
    if (Math.abs(x - WATERFALL.x) < 23.0 && z > -8 && z < 52) return true;
    return false;
  }

  function isInnerForestBelt(x, z) {
    if (isWaterfallFrameOpen(x, z)) return false;
    if (isEastRaceRoad(x, z, 2.0)) return false; // clean tunnel gap through border trees for East race road!
    if (isInsideLagoon(x, z, 4.0)) return false;
    if (x > 492 && z > 216) return false;
    if (x > 180 && z >= coastZ(x) - 4.0) return false;
    if (isWallFootprint(x, z, 1.5) || isRoadOrPlaza(x, z, 2.0) || isBuildingFootprint(x, z, 2.4)) {
      return false;
    }

    const inNorth = z >= -6.0 && z < 24.0 && x >= -8.0 && x <= 526.0;
    const inWest = x >= -8.0 && x < 24.0 && z >= -6.0 && z <= 346.0;
    const inEast = x > 496.0 && x <= 528.0 && z >= -6.0 && z <= 216.0;
    const inSW = x >= -8.0 && x < 180.0 && z > 328.0 && z <= 350.0;
    return inNorth || inWest || inEast || inSW;
  }

  function isOuterForestBelt(x, z) {
    if (isWaterfallFrameOpen(x, z)) return false;
    if (isEastRaceRoad(x, z, 2.0)) return false; // keep East race road tunnel open past border trees!
    if (isInsideLagoon(x, z, 4.0)) return false;
    if (x > 480 && z > 212) return false;
    if (x >= 180 && z > 224) return false;
    if (x < 180 && z > 350) return false;

    const outsideInner =
      z < -6.0 ||
      x < -8.0 ||
      (x > 528.0 && z <= 212.0);
    return outsideInner && x >= -90 && x <= 610 && z >= -96 && z <= 350;
  }

  function makeForestTree(x, y, z, scaleMin, scaleMax) {
    const forestMix = fbm2D(x, z, 0.028, 441);
    const pineBias = (z < 24 ? 0.14 : 0) + (x < 180 && z > 326 ? 0.10 : 0);
    const r = rng11();
    let kind = 'oakSage';
    if (forestMix + pineBias + (rng11() - 0.5) * 0.24 > 0.62) {
      kind = 'pine';
    } else if (r < 0.35) {
      kind = 'blossom'; // ~35% white-blossom-speckled trees!
    } else if (r < 0.62) {
      kind = 'oakOlive';
    } else {
      kind = 'oakSage';
    }

    const baseS = scaleMin + rng11() * (scaleMax - scaleMin);
    return {
      x,
      y,
      z,
      kind,
      sx: baseS * (0.94 + rng11() * 0.16),
      sy: baseS * (0.90 + rng11() * 0.26),
      sz: baseS * (0.94 + rng11() * 0.16),
      rotY: rng11() * Math.PI * 2,
      tiltX: (rng11() - 0.5) * 0.048,
      tiltZ: (rng11() - 0.5) * 0.048,
      tint: pickTreeTint(kind, rng11),
    };
  }

  const totalBorder = () => innerBorderTrees.length + outerBorderTrees.length;

  // Tier 1: Tight lush inner leaf-cluster wall around 520×340 perimeter (~5.2 spacing)
  for (let z = -5.0; z <= 348.0; z += 5.4) {
    for (let x = -7.0; x <= 527.0; x += 5.4) {
      if (x >= 24 && x <= 496 && z >= 24 && !(x < 180 && z > 328)) continue;
      if (totalBorder() >= MAX_BORDER_TREES) break;
      const jx = x + (rng11() - 0.5) * 3.4;
      const jz = z + (rng11() - 0.5) * 3.4;
      if (!isInnerForestBelt(jx, jz)) continue;
      if (borderHash.hasNeighborWithin(jx, jz, 4.4)) continue;
      borderHash.add(jx, jz);
      const hy = Math.max(0, backdropHillHeight(jx, jz) - 0.2);
      innerBorderTrees.push(makeForestTree(jx, hy, jz, 0.94, 1.38));
    }
  }

  // Tier 2: Dense mid forest ring wrapping behind inner border (~7.2 spacing)
  for (let z = -50.0; z <= 348.0; z += 7.2) {
    for (let x = -52.0; x <= 572.0; x += 7.2) {
      if (x >= -8.0 && x <= 528.0 && z >= -6.0 && z <= 350.0) continue;
      if (totalBorder() >= MAX_BORDER_TREES - 220) break;
      const jx = x + (rng11() - 0.5) * 4.4;
      const jz = z + (rng11() - 0.5) * 4.4;
      if (!isOuterForestBelt(jx, jz)) continue;
      if (borderHash.hasNeighborWithin(jx, jz, 5.9)) continue;
      borderHash.add(jx, jz);
      const hy = Math.max(0, backdropHillHeight(jx, jz) - 0.35);
      outerBorderTrees.push(makeForestTree(jx, hy, jz, 1.12, 1.56));
    }
  }

  // Tier 3: Distant rolling-hill woodland crowns framing horizon
  for (let z = -94.0; z <= 204.0; z += 11.0) {
    for (let x = -88.0; x <= 606.0; x += 11.0) {
      if (x >= -48.0 && x <= 568.0 && z >= -48.0) continue;
      if (totalBorder() >= MAX_BORDER_TREES) break;
      const jx = x + (rng11() - 0.5) * 6.5;
      const jz = z + (rng11() - 0.5) * 6.5;
      if (!isOuterForestBelt(jx, jz)) continue;
      if (borderHash.hasNeighborWithin(jx, jz, 7.8)) continue;
      borderHash.add(jx, jz);
      const hy = Math.max(0, backdropHillHeight(jx, jz) - 0.45);
      outerBorderTrees.push(makeForestTree(jx, hy, jz, 1.32, 1.88));
    }
  }

  // Guarantee lush 1,240+ density along all flanks!
  for (let attempt = 0; attempt < 2400 && totalBorder() < 1260; attempt++) {
    const band = attempt % 4;
    let bx = 0;
    let bz = 0;
    if (band === 0) { bx = -58 + rng11() * 636; bz = -58 + rng11() * 82; }
    else if (band === 1) { bx = -56 + rng11() * 80; bz = 20 + rng11() * 324; }
    else if (band === 2) { bx = 496 + rng11() * 82; bz = 20 + rng11() * 194; }
    else { bx = 0 + rng11() * 178; bz = 328 + rng11() * 20; }
    if (!isInnerForestBelt(bx, bz) && !isOuterForestBelt(bx, bz)) continue;
    if (borderHash.hasNeighborWithin(bx, bz, 3.8)) continue;
    borderHash.add(bx, bz);
    const hy = Math.max(0, backdropHillHeight(bx, bz) - 0.28);
    if (isInnerForestBelt(bx, bz)) innerBorderTrees.push(makeForestTree(bx, hy, bz, 0.94, 1.36));
    else outerBorderTrees.push(makeForestTree(bx, hy, bz, 1.08, 1.54));
  }

  buildTreeInstancedSet(
    layer11_borderForest,
    innerBorderTrees,
    {
      oakTrunk: innerOakSkel.trunkGeo,
      oakCrown: innerOakCrown,
      blossomCrown: innerBlossomCrown,
      pineTrunk: innerPineSkel.trunkGeo,
      pineCrown: innerPineCrown,
    },
    'layer11_inner',
    true,
    true
  );

  buildTreeInstancedSet(
    layer11_borderForest,
    outerBorderTrees,
    {
      oakTrunk: outerOakSkel.trunkGeo,
      oakCrown: outerOakCrown,
      blossomCrown: outerBlossomCrown,
      pineTrunk: outerPineSkel.trunkGeo,
      pineCrown: outerPineCrown,
    },
    'layer11_outer',
    false,
    true
  );

  // Lush Border Strand-Tuft Shrubs (~420 across all 3 variants, chunked 6×4, zero X-cards!)
  const borderShrubBuckets = [
    [[], [], []],
    [[], [], []],
  ];
  const shrubHash = createSpatialHash(4.5);
  let borderShrubCount = 0;
  for (let i = 0; i < 2400 && borderShrubCount < 420; i++) {
    const band = i % 4;
    let sx = 0;
    let sz = 0;
    if (band === 0) { sx = 4 + rng11() * 512; sz = 12 + rng11() * 13.5; }
    else if (band === 1) { sx = 12 + rng11() * 13.5; sz = 16 + rng11() * 326; }
    else if (band === 2) { sx = 494 + rng11() * 16; sz = 16 + rng11() * 198; }
    else { sx = 12 + rng11() * 166; sz = 326 + rng11() * 14; }
    if (isWaterfallFrameOpen(sx, sz)) continue;
    if (isEastRaceRoad(sx, sz, 0.8)) continue;
    if (isInsideLagoon(sx, sz, 3.6)) continue;
    if (sx > 494 && sz > 214) continue;
    if (sx > 180 && sz >= coastZ(sx) - 3.5) continue;
    if (isRoadOrPlaza(sx, sz, 1.8) || isBuildingFootprint(sx, sz, 2.2) || isWallFootprint(sx, sz, 1.1)) continue;
    if (shrubHash.hasNeighborWithin(sx, sz, 2.6)) continue;
    shrubHash.add(sx, sz);

    const variant = borderShrubCount % 3;
    const pal = bushPaletteGroups[Math.floor(rng11() * bushPaletteGroups.length)];
    borderShrubBuckets[pal.blossom ? 1 : 0][variant].push({
      x: sx,
      y: Math.max(0, backdropHillHeight(sx, sz) - 0.1),
      z: sz,
      sx: 1.05 + rng11() * 0.85,
      sy: 0.90 + rng11() * 0.72,
      rotY: rng11() * Math.PI * 2,
      tint: pal.tints[Math.floor(rng11() * pal.tints.length)],
    });
    borderShrubCount++;
  }

  for (let bIdx = 0; bIdx < 2; bIdx++) {
    const mat = bIdx === 1 ? strandBushBlossomMat : strandBushMat;
    const tag = bIdx === 1 ? 'layer11_border_strand_blossom' : 'layer11_border_strand_leaf';
    for (let v = 0; v < 3; v++) {
      addChunkedInstancedMeshes(T, layer11_borderForest, borderShrubBuckets[bIdx][v], strandBushGeos[v], mat, `${tag}_v${v}`, {
        castShadow: false,
        receiveShadow: true,
        windPad: 1.2,
        getMatrix(it, d) {
          d.position.set(it.x, it.y, it.z);
          d.rotation.set(0, it.rotY, 0);
          d.scale.set(it.sx, it.sy, it.sx);
        },
        getColor(it, col) {
          col.set(it.tint);
        },
      });
    }
  }

  // Mossy Boulders framing waterfall flanks & perimeter rim (+ lupine flower spires beside boulders!)
  const boulderGeo = createMossyBoulderGeo(T);
  const borderBoulders = [];
  const addBoulder = (x, z, sMin = 0.88, sMax = 1.78) => {
    if (x > 494 && z > 214) return;
    if (isEastRaceRoad(x, z, 1.0)) return;
    if (isInsideLagoon(x, z, 3.8)) return;
    if (x > 180 && z >= coastZ(x) - 3.0) return;
    if (isRoadOrPlaza(x, z, 2.2) || isBuildingFootprint(x, z, 2.0)) return;
    for (let i = 0; i < borderBoulders.length; i++) {
      if (Math.hypot(x - borderBoulders[i].x, z - borderBoulders[i].z) < 2.9) return;
    }
    const s = sMin + rng11() * (sMax - sMin);
    borderBoulders.push({
      x,
      z,
      sx: s * (0.85 + rng11() * 0.42),
      sy: s * (0.68 + rng11() * 0.42),
      sz: s * (0.85 + rng11() * 0.42),
      rotY: rng11() * Math.PI * 2,
    });
    // Tuck tall lupines right beside select boulders!
    if (rng11() < 0.72) {
      const a = rng11() * Math.PI * 2;
      tryAddLupine(x + Math.cos(a) * (s * 1.15 + 0.7), z + Math.sin(a) * (s * 1.15 + 0.7), 0.92, 1.32);
    }
  };

  // Flank waterfall & enlarged lagoon at (162, 18) / (164, 47)
  const wfFlanks = [
    [118, 26], [122, 32], [116, 18], [198, 24], [202, 30], [204, 18],
  ];
  for (let i = 0; i < wfFlanks.length; i++) addBoulder(wfFlanks[i][0], wfFlanks[i][1], 1.3, 2.1);

  for (let i = 0; i < 300 && borderBoulders.length < 104; i++) {
    const band = i % 4;
    let bx = 0;
    let bz = 0;
    if (band === 0) { bx = 8 + rng11() * 504; bz = 14 + rng11() * 11.5; }
    else if (band === 1) { bx = 14 + rng11() * 11.5; bz = 18 + rng11() * 320; }
    else if (band === 2) { bx = 496 + rng11() * 12; bz = 18 + rng11() * 194; }
    else { bx = 14 + rng11() * 162; bz = 324 + rng11() * 14; }
    if (isWaterfallFrameOpen(bx, bz)) continue;
    addBoulder(bx, bz, 0.85, 1.82);
  }

  if (borderBoulders.length > 0) {
    const boulderIM = new T.InstancedMesh(boulderGeo, boulderMat, borderBoulders.length);
    boulderIM.name = 'layer11_mossy_boulders';
    boulderIM.castShadow = true;
    boulderIM.receiveShadow = true;
    boulderIM.frustumCulled = false;

    for (let i = 0; i < borderBoulders.length; i++) {
      const b = borderBoulders[i];
      dummy.position.set(b.x, -0.08, b.z);
      dummy.rotation.set(0, b.rotY, 0);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      boulderIM.setMatrixAt(i, dummy.matrix);
    }
    boulderIM.instanceMatrix.needsUpdate = true;
    layer11_borderForest.add(boulderIM);
  }

  // Build final Lupine Flower Spires across 6×4 frustum-culled spatial chunks!
  if (lupineSpots.length > 0) {
    const lupineGeo = createLupineClumpGeo(T);
    const lupineMat = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
    applyLupineWindShader(lupineMat, sharedUniforms);

    addChunkedInstancedMeshes(T, layer10_foliage, lupineSpots, lupineGeo, lupineMat, 'lupine_flower_spires', {
      castShadow: false,
      receiveShadow: true,
      windPad: 0.9,
      buildGeoForChunk(chunkItems) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', lupineGeo.attributes.position);
        g.setAttribute('normal', lupineGeo.attributes.normal);
        g.setAttribute('color', lupineGeo.attributes.color);
        g.setAttribute('aPetalMask', lupineGeo.attributes.aPetalMask);
        if (lupineGeo.index) g.setIndex(lupineGeo.index);
        const fColors = new Float32Array(chunkItems.length * 3);
        for (let i = 0; i < chunkItems.length; i++) {
          const c = lupinePalettes[chunkItems[i].colIdx];
          fColors[i * 3] = c.r;
          fColors[i * 3 + 1] = c.g;
          fColors[i * 3 + 2] = c.b;
        }
        g.setAttribute('aFloretColor', new T.InstancedBufferAttribute(fColors, 3));
        if (lupineGeo.boundingSphere) g.boundingSphere = lupineGeo.boundingSphere.clone();
        else g.computeBoundingSphere();
        return g;
      },
      getMatrix(it, d) {
        d.position.set(it.x, 0.0, it.z);
        d.rotation.set(0, it.rotY, 0);
        d.scale.set(it.s, it.sy, it.s);
      },
    });
  }

  // =========================================================================
  // LAYER 12 · WIND RIBBONS, POLLEN/FIREFLIES, CLOUD SHADOWS & RAIN SYSTEM
  // =========================================================================
  const rng12 = createRng(0x12ae77e4);

  // 12A. Tiny Glade Sweeping Wind Ribbons (12 streams spanning 520×340!)
  const RIBBON_COUNT = 12;
  const RIBBON_SEGS = 34;
  const windRibbons = [];

  for (let r = 0; r < RIBBON_COUNT; r++) {
    const vertCount = (RIBBON_SEGS + 1) * 2;
    const posArr = new Float32Array(vertCount * 3);
    const colArr = new Float32Array(vertCount * 3);
    const indices = [];

    for (let s = 0; s <= RIBBON_SEGS; s++) {
      const u = s / RIBBON_SEGS;
      const edgeFade = Math.sin(Math.PI * u);
      const bright = 0.86 + 0.14 * edgeFade;
      colArr[s * 6] = bright;
      colArr[s * 6 + 1] = bright;
      colArr[s * 6 + 2] = 1.0;
      colArr[s * 6 + 3] = bright;
      colArr[s * 6 + 4] = bright;
      colArr[s * 6 + 5] = 1.0;
      if (s < RIBBON_SEGS) {
        const i0 = s * 2;
        indices.push(i0, i0 + 1, i0 + 2, i0 + 1, i0 + 3, i0 + 2);
      }
    }

    const rGeo = new T.BufferGeometry();
    rGeo.setAttribute('position', new T.BufferAttribute(posArr, 3));
    rGeo.setAttribute('color', new T.BufferAttribute(colArr, 3));
    rGeo.setIndex(indices);

    const rMat = new T.MeshBasicMaterial({
      color: '#ffffff',
      vertexColors: true,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: T.DoubleSide,
    });

    const rMesh = new T.Mesh(rGeo, rMat);
    rMesh.name = `wind_ribbon_${r}`;
    rMesh.frustumCulled = false;
    rMesh.renderOrder = 14;
    layer12_weatherWind.add(rMesh);

    windRibbons.push({
      mesh: rMesh,
      geo: rGeo,
      mat: rMat,
      startX: 12 + rng12() * (WORLD_W - 80),
      baseZ: 28 + rng12() * (WORLD_H - 56),
      baseY: 4.2 + rng12() * 8.4,
      speed: 15.0 + rng12() * 8.5,
      length: 22 + rng12() * 14,
      ampZ: 2.2 + rng12() * 3.0,
      ampY: 0.65 + rng12() * 0.95,
      freq: 0.10 + rng12() * 0.07,
      width: 0.16 + rng12() * 0.12,
      cycle: 5.5 + rng12() * 3.5,
      offset: (r / RIBBON_COUNT) * 8.0 + rng12() * 1.5,
      maxOpacity: 0.20 + rng12() * 0.14,
    });
  }

  // 12B. Drifting Pollen / Blossom Petals -> Twinkling Golden Fireflies at Night
  const PARTICLE_COUNT = 185;
  const pPositions = new Float32Array(PARTICLE_COUNT * 3);
  const pColors = new Float32Array(PARTICLE_COUNT * 3);
  const particleMeta = [];

  const dayParticleColors = [
    new T.Color('#fff5c8'),
    new T.Color('#ffd3df'),
    new T.Color('#d7ebb0'),
    new T.Color('#fff9e6'),
  ];
  const sunsetParticleColors = [
    new T.Color('#ffd188'),
    new T.Color('#ffb184'),
    new T.Color('#ffe7a8'),
  ];
  const fireflyColors = [
    new T.Color('#ffe359'),
    new T.Color('#cbff66'),
    new T.Color('#ffc442'),
  ];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const px = 16 + rng12() * (WORLD_W - 32);
    const py = 1.1 + rng12() * 8.6;
    const pz = 18 + rng12() * (WORLD_H - 36);
    pPositions[i * 3] = px;
    pPositions[i * 3 + 1] = py;
    pPositions[i * 3 + 2] = pz;

    const cDay = dayParticleColors[i % dayParticleColors.length];
    pColors[i * 3] = cDay.r;
    pColors[i * 3 + 1] = cDay.g;
    pColors[i * 3 + 2] = cDay.b;

    particleMeta.push({
      x: px,
      y: py,
      baseY: py,
      z: pz,
      vx: 2.2 + rng12() * 2.8,
      vz: 0.45 + (rng12() - 0.35) * 1.3,
      phase: rng12() * Math.PI * 2,
      pulseSpeed: 1.8 + rng12() * 2.6,
      dayColor: cDay,
      sunsetColor: sunsetParticleColors[i % sunsetParticleColors.length],
      nightColor: fireflyColors[i % fireflyColors.length],
    });
  }

  const particleGeo = new T.BufferGeometry();
  particleGeo.setAttribute('position', new T.BufferAttribute(pPositions, 3));
  particleGeo.setAttribute('color', new T.BufferAttribute(pColors, 3));

  const particleMat = new T.PointsMaterial({
    size: 1.3,
    map: glowTexWhite,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    sizeAttenuation: true,
    blending: T.NormalBlending,
  });

  const driftingParticles = new T.Points(particleGeo, particleMat);
  driftingParticles.name = 'drifting_pollen_fireflies';
  driftingParticles.frustumCulled = false;
  driftingParticles.renderOrder = 15;
  layer12_weatherWind.add(driftingParticles);

  // 12C. Soft Drifting Cloud Shadows across 520×340 world (y = 0.25)
  const cloudShadowTex = makeCloudShadowTex(T, smokeTex);
  const cloudShadows = [];
  const cloudSpecs = [
    { x: 70,  z: 86,  w: 145, d: 92, speed: 2.8, baseOp: 0.080 },
    { x: 245, z: 162, w: 168, d: 102, speed: 2.3, baseOp: 0.075 },
    { x: 405, z: 98,  w: 142, d: 88, speed: 3.1, baseOp: 0.078 },
    { x: 145, z: 268, w: 155, d: 95, speed: 2.6, baseOp: 0.072 },
    { x: 350, z: 220, w: 138, d: 84, speed: 2.4, baseOp: 0.070 },
  ];
  const cloudPlaneGeo = new T.PlaneGeometry(1, 1);
  cloudPlaneGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < cloudSpecs.length; i++) {
    const cs = cloudSpecs[i];
    const cMat = new T.MeshBasicMaterial({
      map: cloudShadowTex,
      color: '#11211b',
      transparent: true,
      opacity: cs.baseOp,
      depthWrite: false,
    });
    const cMesh = new T.Mesh(cloudPlaneGeo, cMat);
    cMesh.name = `cloud_shadow_${i}`;
    cMesh.position.set(cs.x, 0.25 + i * 0.003, cs.z);
    cMesh.scale.set(cs.w, 1, cs.d);
    cMesh.rotation.y = (i - 2.0) * 0.16;
    cMesh.renderOrder = 3;
    cMesh.frustumCulled = false;
    layer12_weatherWind.add(cMesh);

    cloudShadows.push({ mesh: cMesh, mat: cMat, x: cs.x, z: cs.z, speed: cs.speed, baseOp: cs.baseOp });
  }

  // 12D. Rain System (~540 slanted rain streaks + 140 ground ripple rings)
  const RAIN_COUNT = 540;
  const rainStreakGeo = new T.PlaneGeometry(0.07, 2.5, 1, 2);
  {
    const rPos = rainStreakGeo.attributes.position;
    const rCols = new Float32Array(rPos.count * 3);
    for (let i = 0; i < rPos.count; i++) {
      const ny = Math.abs(rPos.getY(i)) / 1.25;
      const fade = 1.0 - ny * 0.62;
      rCols[i * 3] = 0.84 * fade;
      rCols[i * 3 + 1] = 0.92 * fade;
      rCols[i * 3 + 2] = 1.0 * fade;
    }
    rainStreakGeo.setAttribute('color', new T.BufferAttribute(rCols, 3));
  }

  const rainMat = new T.MeshBasicMaterial({
    color: '#d9ecff',
    vertexColors: true,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: T.DoubleSide,
  });

  const rainMesh = new T.InstancedMesh(rainStreakGeo, rainMat, RAIN_COUNT);
  rainMesh.name = 'rain_streaks';
  rainMesh.visible = false;
  rainMesh.frustumCulled = false;
  rainMesh.renderOrder = 18;
  layer12_weatherWind.add(rainMesh);

  const rainDrops = [];
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainDrops.push({
      x: rng12() * WORLD_W,
      y: 0.5 + rng12() * 40.0,
      z: rng12() * WORLD_H,
      speed: 36.0 + rng12() * 12.0,
      lenScale: 0.82 + rng12() * 0.45,
    });
  }

  const RIPPLE_COUNT = 140;
  const rippleGeo = new T.RingGeometry(0.19, 0.27, 14);
  rippleGeo.rotateX(-Math.PI * 0.5);
  const rippleMat = new T.MeshBasicMaterial({
    color: '#dceeff',
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: T.DoubleSide,
  });

  const rippleMesh = new T.InstancedMesh(rippleGeo, rippleMat, RIPPLE_COUNT);
  rippleMesh.name = 'rain_ground_ripples';
  rippleMesh.visible = false;
  rippleMesh.frustumCulled = false;
  rippleMesh.renderOrder = 12;
  layer12_weatherWind.add(rippleMesh);

  const ripples = [];
  for (let i = 0; i < RIPPLE_COUNT; i++) {
    let rx = 20 + rng12() * (WORLD_W - 40);
    let rz = 20 + rng12() * (WORLD_H - 32);
    for (let tries = 0; tries < 5 && isBuildingFootprint(rx, rz, 0.5); tries++) {
      rx = 20 + rng12() * (WORLD_W - 40);
      rz = 20 + rng12() * (WORLD_H - 32);
    }
    ripples.push({
      x: rx,
      z: rz,
      phase: rng12(),
      rate: 1.35 + rng12() * 0.75,
      maxScale: 0.85 + rng12() * 0.65,
    });
  }

  // =========================================================================
  // FRAME UPDATE LOOP
  // =========================================================================
  let smoothWind = 1.0;
  let rainMix = 0.0;
  let nightMix = 0.0;
  let sunsetMix = 0.0;

  const ribbonTintSunny = new T.Color('#ffffff');
  const ribbonTintSunset = new T.Color('#ffe2be');
  const ribbonTintNight = new T.Color('#c8deff');
  const ribbonTintRain = new T.Color('#d4e4f4');
  const workColor = new T.Color();

  function update(time = 0, dt = 0.016, opts = {}) {
    const safeDt = Math.min(0.1, Math.max(0.0001, dt || 0.016));
    const weather = opts.weather || 'sunny';
    const isRain = Boolean(opts.isRain || weather === 'rain');
    const isNight = Boolean(opts.isNight || weather === 'night');
    const isSunset = Boolean(opts.isSunset || weather === 'sunset');
    const rawWind = typeof opts.windStrength === 'number' ? opts.windStrength : 1.0;
    const px = typeof opts.playerPos?.x === 'number' ? opts.playerPos.x : -999;
    const pz = typeof opts.playerPos?.z === 'number' ? opts.playerPos.z : -999;

    const weatherWindMult = isRain ? 1.35 : isNight ? 0.76 : 1.0;
    const targetWind = Math.max(0.15, rawWind * weatherWindMult);
    const blendRate = 1.0 - Math.exp(-safeDt * 2.8);

    smoothWind += (targetWind - smoothWind) * blendRate;
    rainMix += ((isRain ? 1.0 : 0.0) - rainMix) * blendRate;
    nightMix += ((isNight ? 1.0 : 0.0) - nightMix) * blendRate;
    sunsetMix += ((isSunset ? 1.0 : 0.0) - sunsetMix) * blendRate;

    sharedUniforms.uTime.value = time;
    sharedUniforms.uWindStrength.value = smoothWind;
    sharedUniforms.uPlayerPos.value.set(px, pz);
    sharedUniforms.uSunShimmer.value =
      1.0 * (1.0 - rainMix * 0.68 - nightMix * 0.8) + sunsetMix * 0.28;

    // 12A. Animate sweeping Tiny Glade wind ribbons
    workColor
      .copy(ribbonTintSunny)
      .lerp(ribbonTintSunset, sunsetMix)
      .lerp(ribbonTintNight, nightMix)
      .lerp(ribbonTintRain, rainMix);

    for (let r = 0; r < windRibbons.length; r++) {
      const rb = windRibbons[r];
      const localT = (time + rb.offset) % rb.cycle;
      const progress = localT / rb.cycle;
      const fade = Math.sin(Math.PI * progress);

      rb.mat.color.copy(workColor);
      rb.mat.opacity =
        fade * rb.maxOpacity * Math.min(1.45, 0.55 + 0.5 * smoothWind) * (1.0 - nightMix * 0.35);

      const headX =
        ((rb.startX + progress * rb.speed * rb.cycle * (0.75 + 0.3 * smoothWind)) % (WORLD_W - 24)) + 12;
      const posAttr = rb.geo.attributes.position;
      const arr = posAttr.array;

      for (let s = 0; s <= RIBBON_SEGS; s++) {
        const u = s / RIBBON_SEGS;
        const sx = headX - (1.0 - u) * rb.length;
        const waveArg = sx * rb.freq - time * 1.65 + r * 1.1;
        const sz = rb.baseZ + Math.sin(waveArg) * rb.ampZ + Math.cos(waveArg * 0.55) * 1.1;
        const sy = rb.baseY + Math.cos(waveArg * 0.85 + u * 2.1) * rb.ampY;

        const halfW = Math.sin(Math.PI * u) * rb.width;
        const tiltZ = Math.cos(waveArg) * halfW * 0.45;
        const idx = s * 6;
        arr[idx] = sx;
        arr[idx + 1] = sy + halfW;
        arr[idx + 2] = sz - tiltZ;
        arr[idx + 3] = sx;
        arr[idx + 4] = sy - halfW;
        arr[idx + 5] = sz + tiltZ;
      }
      posAttr.needsUpdate = true;
    }

    // 12B. Drifting Pollen / Petals -> Golden Fireflies at night
    const wantAdditive = nightMix > 0.45;
    const targetBlending = wantAdditive ? T.AdditiveBlending : T.NormalBlending;
    if (particleMat.blending !== targetBlending) {
      particleMat.blending = targetBlending;
      particleMat.needsUpdate = true;
    }
    particleMat.size = 1.25 + nightMix * 0.65;
    particleMat.opacity = (0.76 + nightMix * 0.2) * (1.0 - rainMix * 0.72);

    const pPosAttr = particleGeo.attributes.position;
    const pColAttr = particleGeo.attributes.color;
    const driftScale = (1.0 - nightMix * 0.68) * (0.65 + 0.45 * smoothWind);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const pm = particleMeta[i];
      pm.x += pm.vx * driftScale * safeDt + Math.sin(time * 1.3 + pm.phase) * 0.35 * nightMix * safeDt;
      pm.z += pm.vz * driftScale * safeDt + Math.cos(time * 1.1 + pm.phase) * 0.45 * smoothWind * safeDt;

      if (pm.x > WORLD_W - 10) pm.x -= WORLD_W - 20;
      if (pm.x < 10) pm.x += WORLD_W - 20;
      if (pm.z > WORLD_H - 12) pm.z -= WORLD_H - 24;
      if (pm.z < 12) pm.z += WORLD_H - 24;

      const bob = Math.sin(time * (1.25 + nightMix * 0.6) + pm.phase + pm.x * 0.04) * (0.45 + nightMix * 0.25);
      const curY = Math.max(0.8, pm.baseY * (1.0 - nightMix * 0.32) + bob);
      pPosAttr.array[i * 3] = pm.x;
      pPosAttr.array[i * 3 + 1] = curY;
      pPosAttr.array[i * 3 + 2] = pm.z;

      workColor.copy(pm.dayColor).lerp(pm.sunsetColor, sunsetMix).lerp(pm.nightColor, nightMix);
      if (nightMix > 0.02) {
        const twinkle = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(time * pm.pulseSpeed + pm.phase), 2.0);
        workColor.multiplyScalar(1.0 * (1.0 - nightMix) + twinkle * 1.15 * nightMix);
      }
      pColAttr.array[i * 3] = workColor.r;
      pColAttr.array[i * 3 + 1] = workColor.g;
      pColAttr.array[i * 3 + 2] = workColor.b;
    }
    pPosAttr.needsUpdate = true;
    pColAttr.needsUpdate = true;

    // 12C. Lazy Cloud Shadows drifting across y = 0.25
    const cloudWeatherVis = 1.0 - rainMix * 0.62 - nightMix * 0.72 - sunsetMix * 0.12;
    const minCloudX = -95;
    const maxCloudX = WORLD_W + 95;
    const cloudSpan = maxCloudX - minCloudX;
    for (let i = 0; i < cloudShadows.length; i++) {
      const cs = cloudShadows[i];
      cs.x += cs.speed * (0.65 + 0.35 * smoothWind) * safeDt;
      if (cs.x > maxCloudX) cs.x -= cloudSpan;
      const edgeL = Math.min(1.0, Math.max(0.0, (cs.x - minCloudX) / 55.0));
      const edgeR = Math.min(1.0, Math.max(0.0, (maxCloudX - cs.x) / 55.0));
      cs.mesh.position.x = cs.x;
      cs.mesh.position.z = cs.z + Math.sin(time * 0.08 + i * 1.7) * 4.5;
      cs.mat.opacity = cs.baseOp * cloudWeatherVis * edgeL * edgeR;
    }

    // 12D. Rain streaks + ground ripples
    const showRain = rainMix > 0.005;
    rainMesh.visible = showRain;
    rippleMesh.visible = showRain;
    if (showRain) {
      rainMat.opacity = 0.56 * rainMix;
      rippleMat.opacity = 0.44 * rainMix;

      const slantAngle = -(0.16 + 0.08 * smoothWind);
      const slantTan = Math.tan(-slantAngle);
      for (let i = 0; i < RAIN_COUNT; i++) {
        const rd = rainDrops[i];
        const dy = rd.speed * safeDt;
        rd.y -= dy;
        rd.x += dy * slantTan;
        if (rd.y < 0.35) {
          rd.y += 40.0;
          rd.x = (rd.x + WORLD_W * 0.37) % WORLD_W;
        }
        if (rd.x > WORLD_W) rd.x -= WORLD_W;
        if (rd.x < 0) rd.x += WORLD_W;
        dummy.position.set(rd.x, rd.y, rd.z);
        dummy.rotation.set(0, 0, slantAngle);
        dummy.scale.set(1.0, rd.lenScale, 1.0);
        dummy.updateMatrix();
        rainMesh.setMatrixAt(i, dummy.matrix);
      }
      rainMesh.instanceMatrix.needsUpdate = true;

      for (let i = 0; i < RIPPLE_COUNT; i++) {
        const rp = ripples[i];
        rp.phase = (rp.phase + safeDt * rp.rate) % 1.0;
        const p = rp.phase;
        const env = Math.sin(Math.PI * p);
        const s = (0.22 + p * rp.maxScale) * (p > 0.9 ? (1.0 - p) * 10.0 : 1.0);
        dummy.position.set(rp.x, 0.22, rp.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s, 1.0, s * (0.85 + 0.15 * env));
        dummy.updateMatrix();
        rippleMesh.setMatrixAt(i, dummy.matrix);
      }
      rippleMesh.instanceMatrix.needsUpdate = true;
    }
  }

  // Prime first frame deterministically
  update(0, 0.016, { weather: 'sunny', windStrength: 1.0 });

  return {
    layer10_foliage,
    layer11_borderForest,
    layer12_weatherWind,
    update,
  };
}
