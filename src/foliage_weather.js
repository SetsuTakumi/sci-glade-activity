// Tiny Glade-Inspired Foliage, Forest & Weather (Layers 10, 11, 12) — 520×340 Edition
// Procedural hand-painted alpha leaf-cluster trees, forked curved trunks, blossom oaks,
// drooping painted pine-bough trees, feathery blossom bushes, lupine flower spires,
// fallen petals, 20k velvet watercolor grass ribbon carpet, dense border forest & weather.
import * as THREE_MOD from '../vendor/three.module.min.js?v=3d13';
import {
  isRoadOrPlaza,
  isBuildingFootprint,
  isWallFootprint,
  isBeachOrSea,
  isPlazaWallGap,
  isInsideLagoon,
  isInsideRiver,
  distToSegment,
  WORLD_W,
  WORLD_H,
  PLAZA,
  PLAZA_WALL_R,
  GARAGE_RACE_ROAD,
  coastZ,
  BUILDINGS,
  WALLS,
  CUSTOM_FENCES,
  WATERFALL,
  FARM_PLOT,
} from './config.js?v=3d13';

const CHUNK_COLS = 10;
const CHUNK_ROWS = 7;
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
    return makeFallbackSolidTex(T, 224, 236, 214, 255);
  }
  const size = 512;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.scale(0.5, 0.5);

  const rng = createRng(withBlossoms ? 0x4b1055a : 0x4eaf1c3);
  const cx = size * 0.5;
  const cy = size * 0.5;

  // Solid opaque soft-painted inner leaf cushion (r <= 126px) so spherical puff cores map cleanly with zero holes!
  const coreDiscGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 132);
  coreDiscGrad.addColorStop(0.0, '#d8e3d2');
  coreDiscGrad.addColorStop(0.75, '#cad8c3');
  coreDiscGrad.addColorStop(1.0, 'rgba(202, 216, 195, 0.98)');
  ctx.fillStyle = coreDiscGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 132, 0, Math.PI * 2);
  ctx.fill();

  const subClusters = [
    { x: cx, y: cy, r: 108 },
    { x: cx - 102, y: cy - 66, r: 86 },
    { x: cx + 106, y: cy - 60, r: 84 },
    { x: cx - 114, y: cy + 56, r: 82 },
    { x: cx + 106, y: cy + 62, r: 82 },
    { x: cx - 6, y: cy - 118, r: 80 },
    { x: cx + 14, y: cy + 114, r: 74 },
  ];

  // Very delicate sunlit warm-taupe twigs tucked gently beneath leaves
  ctx.strokeStyle = 'rgba(164, 152, 132, 0.42)';
  ctx.lineCap = 'round';
  for (let i = 1; i < subClusters.length; i++) {
    const sc = subClusters[i];
    ctx.lineWidth = 3.5 + rng() * 2.0;
    ctx.beginPath();
    ctx.moveTo(cx, cy + 10);
    ctx.quadraticCurveTo(
      (cx + sc.x) * 0.5 + (rng() - 0.5) * 26,
      (cy + sc.y) * 0.5 + (rng() - 0.5) * 22,
      sc.x,
      sc.y
    );
    ctx.stroke();
  }

  // Bright near-white neutral watercolor leaf values so vertex colors + wrapped shader render exact Photo 4 pastels!
  const deepLeaves = withBlossoms
    ? ['#c2d0be', '#ccd8c8', '#bacab7']
    : ['#bfd0b4', '#c7d7bc', '#b6c9ab'];
  const midLeaves = withBlossoms
    ? ['#dde8d8', '#e4eee0', '#d6e3d1']
    : ['#dae6ce', '#e2ecd6', '#d3e0c6'];
  const tipLeaves = withBlossoms
    ? ['#f0f6ea', '#f5f9ef', '#ebf2e4']
    : ['#edf4e2', '#f3f7e8', '#e7efda'];
  const brightTips = withBlossoms
    ? ['#fafdf4', '#ffffff']
    : ['#f7fbf0', '#fcfef6'];

  // Layer 1: Inner shaded rounded leaves filling cluster core softly
  for (let s = 0; s < subClusters.length; s++) {
    const sc = subClusters[s];
    const n = s === 0 ? 34 : 22;
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * sc.r * 0.80;
      const lx = sc.x + Math.cos(a) * d;
      const ly = sc.y + Math.sin(a) * d;
      if (Math.hypot(lx - cx, ly - cy) > size * 0.44) continue;
      const outAng = Math.atan2(ly - sc.y, lx - sc.x) + (rng() - 0.5) * 0.85;
      const len = 38 + rng() * 24;
      const wid = len * (0.48 + rng() * 0.14);
      const base = deepLeaves[Math.floor(rng() * deepLeaves.length)];
      const tip = midLeaves[Math.floor(rng() * midLeaves.length)];
      drawWatercolorLeaf(ctx, lx, ly, outAng, len, wid, base, tip, 'rgba(130,152,118,0.18)', 'rgba(116,142,108,0.10)');
    }
  }

  // Layer 2: Lush mid-outer rounded overlapping watercolor leaves creating puffy scalloped silhouette
  for (let s = 0; s < subClusters.length; s++) {
    const sc = subClusters[s];
    const n = s === 0 ? 24 : 18;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (rng() - 0.5) * 0.42;
      const d = (0.34 + rng() * 0.58) * sc.r;
      const lx = sc.x + Math.cos(a) * d;
      const ly = sc.y + Math.sin(a) * d;
      if (Math.hypot(lx - cx, ly - cy) > size * 0.45) continue;
      const outAng = a + (rng() - 0.5) * 0.62;
      const len = 34 + rng() * 22;
      const wid = len * (0.50 + rng() * 0.15);
      const base = midLeaves[Math.floor(rng() * midLeaves.length)];
      const tip = tipLeaves[Math.floor(rng() * tipLeaves.length)];
      drawWatercolorLeaf(ctx, lx, ly, outAng, len, wid, base, tip, 'rgba(250,254,240,0.34)', 'rgba(128,154,116,0.08)');
    }
  }

  // Layer 3: Sunlit top-accent individual plump oval leaves
  for (let i = 0; i < 48; i++) {
    const sc = subClusters[Math.floor(rng() * subClusters.length)];
    const a = rng() * Math.PI * 2;
    const d = rng() * sc.r * 0.84;
    const lx = sc.x + Math.cos(a) * d;
    const ly = sc.y + Math.sin(a) * d;
    if (Math.hypot(lx - cx, ly - cy) > size * 0.43) continue;
    const len = 26 + rng() * 18;
    const wid = len * (0.48 + rng() * 0.14);
    const base = tipLeaves[Math.floor(rng() * tipLeaves.length)];
    const tip = brightTips[Math.floor(rng() * brightTips.length)];
    drawWatercolorLeaf(ctx, lx, ly, a + (rng() - 0.5) * 0.8, len, wid, base, tip, 'rgba(255,255,244,0.38)', null);
  }

  // Flowering variant: generous frosted creamy-ivory blossom clusters matching Photo 4!
  if (withBlossoms) {
    for (let s = 0; s < subClusters.length; s++) {
      const sc = subClusters[s];
      drawBlossomCluster(ctx, sc.x + (rng() - 0.5) * 26, sc.y + (rng() - 0.5) * 26, 4 + Math.floor(rng() * 3), 28 + rng() * 18, rng);
      drawBlossomCluster(ctx, sc.x + (rng() - 0.5) * 58, sc.y + (rng() - 0.5) * 54, 3 + Math.floor(rng() * 2), 20 + rng() * 14, rng);
    }
    for (let k = 0; k < 22; k++) {
      const a = rng() * Math.PI * 2;
      const d = 24 + rng() * 172;
      drawBlossomCluster(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, 2 + Math.floor(rng() * 2), 14 + rng() * 12, rng);
    }
  }

  dilateAlphaRGB(ctx, 256, 256, withBlossoms ? 228 : 220, withBlossoms ? 236 : 234, withBlossoms ? 218 : 206, 2);
  return finalizeAlphaCanvasTex(T, c, 'clamp', 'clamp', 4);
}

function makePineBoughTex(T) {
  if (typeof document === 'undefined') {
    return makeFallbackSolidTex(T, 72, 118, 76, 255);
  }
  const size = 512;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.scale(0.5, 0.5);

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

  const deepNeedles = ['#a4c2b0', '#adc9b6', '#9cbca8'];
  const midNeedles = ['#c6dcc4', '#cee2cb', '#bdd6be'];
  const tipNeedles = ['#e4f1d4', '#ebf5dc', '#f1f9e6'];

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

  dilateAlphaRGB(ctx, 256, 256, 198, 222, 196, 2);
  return finalizeAlphaCanvasTex(T, c, 'clamp', 'clamp', 4);
}

function makeStrandSprigTex(T, withBlossoms = false) {
  if (typeof document === 'undefined') {
    return makeFallbackSolidTex(T, 220, 238, 196, 255);
  }
  const size = 512;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  ctx.scale(0.5, 0.5);

  const rng = createRng(withBlossoms ? 0x8b44c91 : 0x8a54f21);
  const cx = size * 0.5;

  // Solid opaque rounded leafy cushion base (bottom 36% of canvas -> UV v: 0.04..0.30) for plush shrub core!
  const baseGrad = ctx.createLinearGradient(0, size, 0, size * 0.62);
  baseGrad.addColorStop(0.0, '#c0d4b6');
  baseGrad.addColorStop(0.65, '#d4e6c6');
  baseGrad.addColorStop(1.0, 'rgba(218, 236, 200, 0.96)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, size * 0.64, size, size * 0.36);

  // Neutral-bright pastel oval-leaf palette so AO vertex colors (#4e824c base -> #b5e078 top) stay luminous!
  const deepLeaves = ['#bfd4b2', '#c8dcba', '#b6cca9'];
  const midLeaves = ['#d8e8c8', '#e0eed0', '#d0e2bf'];
  const tipLeaves = ['#eef6dc', '#f4fae4', '#e8f3d2'];

  // Paint dense overlapping rounded oval leaves across base strip so shrub core looks truly leafy!
  for (let i = 0; i < 64; i++) {
    const lx = rng() * size;
    const ly = size * (0.67 + rng() * 0.32);
    const len = 34 + rng() * 24;
    const wid = len * (0.54 + rng() * 0.14);
    const ang = -Math.PI * 0.5 + (rng() - 0.5) * 1.1;
    drawWatercolorLeaf(ctx, lx, ly, ang, len, wid, deepLeaves[i % 3], midLeaves[i % 3], 'rgba(255,255,244,0.22)', 'rgba(118,148,104,0.12)');
  }

  // Lush rounded fanned oval-leaf sprig bouquet filling upper 72% of card!
  const sprigs = [
    { x0: cx,       x1: cx,       y1: 58,  spread: 112, count: 14 },
    { x0: cx - 36,  x1: cx - 134, y1: 118, spread: 86,  count: 11 },
    { x0: cx + 36,  x1: cx + 134, y1: 118, spread: 86,  count: 11 },
    { x0: cx - 64,  x1: cx - 178, y1: 210, spread: 68,  count: 9 },
    { x0: cx + 64,  x1: cx + 178, y1: 210, spread: 68,  count: 9 },
  ];

  // Delicate leafy stem spines
  ctx.strokeStyle = 'rgba(146, 168, 122, 0.52)';
  ctx.lineCap = 'round';
  for (let i = 0; i < sprigs.length; i++) {
    const sp = sprigs[i];
    ctx.lineWidth = 6.0;
    ctx.beginPath();
    ctx.moveTo(sp.x0, size - 24);
    ctx.quadraticCurveTo((sp.x0 + sp.x1) * 0.5, (size + sp.y1) * 0.46, sp.x1, sp.y1 + 26);
    ctx.stroke();
  }

  // Layer 1: Plump soft inner oval leaves
  for (let i = 0; i < sprigs.length; i++) {
    const sp = sprigs[i];
    for (let k = 0; k < sp.count; k++) {
      const t = k / Math.max(1, sp.count - 1);
      const px = lerp(sp.x0, sp.x1, t) + (rng() - 0.5) * sp.spread * (1.0 - t * 0.45);
      const py = lerp(size - 96, sp.y1 + 18, t) + (rng() - 0.5) * 28;
      if (px < 36 || px > size - 36 || py < 28) continue;
      const side = (px < sp.x0 ? -1 : 1) * (0.25 + rng() * 0.45);
      const ang = -Math.PI * 0.5 + side + (rng() - 0.5) * 0.45;
      const len = (48 + rng() * 28) * (1.05 - t * 0.25);
      const wid = len * (0.52 + rng() * 0.14);
      const c0 = t < 0.35 ? deepLeaves[k % 3] : midLeaves[k % 3];
      const c1 = t < 0.30 ? midLeaves[(k + 1) % 3] : tipLeaves[k % 3];
      drawWatercolorLeaf(ctx, px, py, ang, len, wid, c0, c1, 'rgba(255,255,244,0.32)', 'rgba(116,148,104,0.10)');
    }
  }

  // Layer 2: Sunlit outer scalloped oval-leaf crown tips
  for (let i = 0; i < 38; i++) {
    const sp = sprigs[i % sprigs.length];
    const t = 0.42 + rng() * 0.58;
    const px = lerp(sp.x0, sp.x1, t) + (rng() - 0.5) * 58;
    const py = lerp(size - 120, sp.y1 - 8, t) + (rng() - 0.5) * 22;
    if (px < 34 || px > size - 34 || py < 26) continue;
    const ang = -Math.PI * 0.5 + (rng() - 0.5) * 1.1;
    const len = 36 + rng() * 22;
    const wid = len * (0.50 + rng() * 0.15);
    drawWatercolorLeaf(ctx, px, py, ang, len, wid, midLeaves[i % 3], tipLeaves[i % 3], 'rgba(255,255,246,0.40)', null);
  }

  if (withBlossoms) {
    // Crisp white daisy blossoms & soft coral/salmon wildflowers nestled across the upper oval leaves!
    const drawMiniFlower = (fx, fy, pr, petalCols, centerCol) => {
      const petals = rng() > 0.35 ? 5 : 6;
      const rot = rng() * Math.PI * 2;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(255, 252, 240, 0.35)';
      ctx.beginPath();
      ctx.arc(0, 0, pr * 1.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = petalCols[Math.floor(rng() * petalCols.length)];
      for (let p = 0; p < petals; p++) {
        const pa = (p / petals) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(pa) * pr * 0.55, Math.sin(pa) * pr * 0.55, pr * 0.54, pr * 0.40, pa, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = centerCol;
      ctx.beginPath();
      ctx.arc(0, 0, pr * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };
    const whites = ['#ffffff', '#fafcf4', '#fffaf0'];
    const corals = ['#f27b68', '#f6967c', '#f8b296'];
    for (let i = 0; i < 16; i++) {
      const fx = cx + (rng() - 0.5) * 300;
      const fy = 78 + rng() * 255;
      const pr = 11 + rng() * 9;
      if (i % 3 === 0) drawMiniFlower(fx, fy, pr, corals, '#fbe384');
      else drawMiniFlower(fx, fy, pr, whites, '#f3d268');
    }
  }

  dilateAlphaRGB(ctx, 256, 256, 212, 232, 192, 2);
  return finalizeAlphaCanvasTex(T, c, 'clamp', 'clamp', 4);
}

// ---------------------------------------------------------------------------
// Strict Exclusion & Sightline Helpers (520×340 World!)
// ---------------------------------------------------------------------------
function isGarageRaceRoad(x, z, pad = 0) {
  const r = GARAGE_RACE_ROAD;
  const clear = r.halfW + pad + 2.0;
  if (distToSegment(x, z, r.southAx, r.southAz, r.southBx, r.southBz) <= clear) return true;
  if (distToSegment(x, z, r.ax, r.az, r.bx, r.bz) <= clear) return true;
  return false;
}

function isCabinPaddock(x, z, pad = 0) {
  // Open grassy companion meadow around Hayvan Kulübesi: exclude only bowls, cat boulder & stepping stone spots!
  if (Math.hypot(x - 104.6, z - 42.6) < 2.6 + pad) return true; // water bowl
  if (Math.hypot(x - 100.5, z - 43.4) < 2.5 + pad) return true; // food/meat bowl
  if (Math.hypot(x - 91.8, z - 40.2) < 2.2 + pad) return true;  // cat lounging rock
  if (Math.hypot(x - 96.0, z - 38.2) < 2.0 + pad) return true;  // open arch threshold
  return false;
}

function isHomesteadFarmLane(x, z, pad = 0) {
  // Walkable top-left lane between widened Homestead (z<=42) & shifted 50-plot Farm (z>=66), reaching paddock
  if (x >= 19 - pad && x <= 90 + pad && z >= 42 - pad && z <= 67 + pad) return true;
  // Side farm corridor heading south
  if (x >= 66 - pad && x <= 82 + pad && z >= 52 - pad && z <= 140 + pad) return true;
  return false;
}

function isInsidePlayableMeadow(x, z) {
  if (x < 15.2 || x > WORLD_W - 23.2 || z < 15.6 || z > Math.min(334, coastZ(x) - 4.6)) return false;
  if (x < 74 && z > coastZ(x) - 4.6) return false; // SW beach shoreline
  if (x >= 102 && x <= 190 && z < 23) return false; // northern waterfall rock cliff
  return true;
}

function isAllowedGrassSpot(x, z) {
  if (!isInsidePlayableMeadow(x, z)) return false;
  if (isGarageRaceRoad(x, z, 0.2)) return false;
  if (isInsideRiver(x, z, 1.5)) return false;
  if (isInsideLagoon(x, z, 2.8)) return false;
  if (isCabinPaddock(x, z, 0.0)) return false;
  return (
    !isRoadOrPlaza(x, z, 0.48) &&
    !isBuildingFootprint(x, z, 0.45) &&
    !isWallFootprint(x, z, 0.55) &&
    !isBeachOrSea(x, z, 4.6)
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
  if (isGarageRaceRoad(x, z, 0.8)) return false;
  if (isInsideRiver(x, z, 1.8)) return false;
  if (isInsideLagoon(x, z, 3.6)) return false;
  if (isCabinPaddock(x, z, 1.2)) return false;
  if (isHomesteadFarmLane(x, z, 1.2)) return false;
  if (x >= 18.2 && x <= 69.2 && z >= 91.0 && z <= 220.5) return false; // Keep grazing pasture clear for animals
  if (!isAllowedGrassSpot(x, z)) return false;
  if (isRoadOrPlaza(x, z, 2.2) || isBuildingFootprint(x, z, 2.4) || isBeachOrSea(x, z, 8.2)) {
    return false;
  }
  if (isWallFootprint(x, z, 1.35)) return false;
  return isClearOfDoors(x, z, 6.4);
}

function isValidInteriorTreeSpot(x, z) {
  // Keep town interior hero trees clear of perimeter fences & all 4 map corners!
  if (x < 46 || x > WORLD_W - 46 || z < 46 || z > 304) return false;
  if (Math.hypot(x - 18, z - 18) < 54 || Math.hypot(x - 496, z - 18) < 54) return false;
  if (Math.hypot(x - 18, z - 332) < 54 || Math.hypot(x - 496, z - 216) < 54) return false;
  if (z >= coastZ(x) - 16.0) return false;
  if (isGarageRaceRoad(x, z, 3.2)) return false;
  if (isInsideRiver(x, z, 3.8)) return false;
  if (isInsideLagoon(x, z, 6.5)) return false;
  if (isCabinPaddock(x, z, 4.5)) return false;
  if (isHomesteadFarmLane(x, z, 4.2)) return false;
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
  // Keep relocated cinema (48, 264) & Halısaha (116, 282) beach sightlines completely clear
  if (x > 18 && x < 142 && z > 230 && z < 322) return false;
  // Keep top-left homestead, cabin paddock, shifted farm & elongated Hayvan Çiftliği clear of stray canopy occlusion
  if (x < 126 && z < 102) return false;
  if (x < 75 && z >= 88 && z <= 226) return false;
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

// Build bright fluffy volumetric crowns from 7–9 plump spherical sub-canopy puffs
// wrapped in outward-cupped painted multi-leaf clusters oriented along each puff's normal!
function createLeafClusterCrownGeo(T, skeleton, seed, detail = 'hero', paletteKind = 'sage') {
  const rng = createRng(seed);
  const { branchTips, crownCenter } = skeleton;
  const parts = [];
  const GOLDEN_ANGLE = 2.39996323;
  const zAxis = new T.Vector3(0, 0, 1);

  const puffCount = detail === 'hero' ? 9 : detail === 'inner' ? 7 : 4;
  const cardsPerPuff = detail === 'hero' ? 10 : detail === 'inner' ? 6 : 3;
  const cardSegs = detail === 'hero' ? 2 : 1;
  const coreSegW = detail === 'hero' ? 8 : 6;
  const coreSegH = detail === 'hero' ? 5 : detail === 'inner' ? 4 : 3;

  // Exact Tiny Glade Photo 4 palette!
  const cUnder = new T.Color('#55875e'); // soft cool-sage underside bounce
  const cMid = new T.Color('#85bc68');   // vibrant pastel sage-green midtones
  const cSun =
    paletteKind === 'blossom'
      ? new T.Color('#f7fae8')           // bright creamy-white/pale-mint blossom crown!
      : new T.Color('#d4ec9f');          // sunlit pale chartreuse-mint sage/emerald crown!
  const cMidBlossom = new T.Color('#b6d89c');
  const workC = new T.Color();

  // Construct 7–9 asymmetric flattened cloud-tier puffs so warm wooden boughs peek beneath!
  const puffSY = detail === 'outer' ? 0.68 : 0.72;
  const puffs = [];
  // Apex dome puff
  puffs.push({
    cx: crownCenter.x + (rng() - 0.5) * 0.25,
    cy: crownCenter.y + 1.02 + (rng() - 0.5) * 0.18,
    cz: crownCenter.z + (rng() - 0.5) * 0.25,
    r: detail === 'hero' ? 2.12 : 2.22,
    sy: puffSY,
  });
  // Main forked branch-tip puffs
  for (let b = 1; b < branchTips.length && puffs.length < puffCount; b++) {
    const bt = branchTips[b];
    puffs.push({
      cx: bt.x * 1.06,
      cy: bt.y + 0.16 + (rng() - 0.5) * 0.22,
      cz: bt.z * 1.06,
      r: (1.76 + rng() * 0.36) * (detail === 'outer' ? 1.12 : 1.0),
      sy: 0.68 + rng() * 0.08,
    });
  }
  // Mid-shoulder & lower-accent puffs filling the crown into an organic layered cloud
  while (puffs.length < puffCount) {
    const idx = puffs.length - branchTips.length;
    const az = idx * 1.98 + rng() * 0.45 + 0.6;
    const dist = idx < 3 ? 1.72 + rng() * 0.56 : 1.44 + rng() * 0.48;
    const yOff = idx < 3 ? 0.22 + (rng() - 0.5) * 0.34 : -0.44 + (rng() - 0.5) * 0.22;
    puffs.push({
      cx: crownCenter.x + Math.cos(az) * dist,
      cy: crownCenter.y + yOff,
      cz: crownCenter.z + Math.sin(az) * dist,
      r: (1.46 + rng() * 0.36) * (detail === 'outer' ? 1.14 : 1.0),
      sy: 0.68 + rng() * 0.08,
    });
  }

  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < puffs.length; i++) {
    const p = puffs[i];
    if (p.cy - p.r * p.sy < minY) minY = p.cy - p.r * p.sy;
    if (p.cy + p.r * p.sy > maxY) maxY = p.cy + p.r * p.sy;
  }
  const ySpan = Math.max(0.5, maxY - minY);

  const outDir = new T.Vector3();
  const qAlign = new T.Quaternion();
  const qRoll = new T.Quaternion();
  const qTilt = new T.Quaternion();
  const tmpAxis = new T.Vector3();
  const tmpLocal = new T.Vector3();
  const tmpPos = new T.Vector3();

  const applyPuffShading = (geo, puff, aoBase) => {
    const posAttr = geo.attributes.position;
    const normAttr = geo.attributes.normal;
    const colAttr = new Float32Array(posAttr.count * 3);
    const aoAttr = new Float32Array(posAttr.count);

    for (let v = 0; v < posAttr.count; v++) {
      const vx = posAttr.getX(v);
      const vy = posAttr.getY(v);
      const vz = posAttr.getZ(v);

      // Blend local puff normal (56%) + global crown normal (32%) + gentle UP lift (12%)
      let lx = vx - puff.cx;
      let ly = (vy - puff.cy) / Math.max(0.2, puff.sy);
      let lz = vz - puff.cz;
      const ll = Math.hypot(lx, ly, lz) || 1;
      lx /= ll; ly /= ll; lz /= ll;

      let gx = vx - crownCenter.x;
      let gy = vy - crownCenter.y;
      let gz = vz - crownCenter.z;
      const gl = Math.hypot(gx, gy, gz) || 1;
      gx /= gl; gy /= gl; gz /= gl;

      const nx = lx * 0.56 + gx * 0.32;
      const ny = ly * 0.56 + gy * 0.32 + 0.12;
      const nz = lz * 0.56 + gz * 0.32;
      const nl = Math.hypot(nx, ny, nz) || 1;
      const snx = nx / nl;
      const sny = ny / nl;
      const snz = nz / nl;
      normAttr.setXYZ(v, snx, sny, snz);

      const hNorm = clamp((vy - minY) / ySpan, 0, 1);
      const sunDot = clamp(snx * -0.26 + sny * 0.74 + snz * 0.28, 0, 1);
      const puffTop = clamp(ly * 0.5 + 0.5, 0, 1);
      const ao = clamp(aoBase + puffTop * 0.18 + hNorm * 0.14, 0.38, 1.0);
      aoAttr[v] = ao;

      const litT = clamp(hNorm * 0.42 + sunDot * 0.42 + puffTop * 0.24 - 0.10, 0, 1);
      if (paletteKind === 'blossom') {
        if (litT < 0.36) workC.copy(cUnder).lerp(cMid, litT / 0.36);
        else if (litT < 0.64) workC.copy(cMid).lerp(cMidBlossom, (litT - 0.36) / 0.28);
        else workC.copy(cMidBlossom).lerp(cSun, (litT - 0.64) / 0.36);
      } else {
        if (litT < 0.44) workC.copy(cUnder).lerp(cMid, litT / 0.44);
        else workC.copy(cMid).lerp(cSun, (litT - 0.44) / 0.56);
      }
      // Subtle gentle cool-sage bounce lift on cores (never muddy!)
      const lift = lerp(0.84, 1.0, ao);
      colAttr[v * 3] = workC.r * lift;
      colAttr[v * 3 + 1] = workC.g * lift;
      colAttr[v * 3 + 2] = workC.b * lift;
    }
    geo.setAttribute('color', new T.BufferAttribute(colAttr, 3));
    geo.setAttribute('aPuffAO', new T.BufferAttribute(aoAttr, 1));
  };

  for (let pi = 0; pi < puffs.length; pi++) {
    const puff = puffs[pi];

    // 1) Plump inset solid-leaf core sphere (UVs inside opaque center disc [0.36..0.64] of makeLeafClusterTex!)
    const core = new T.SphereGeometry(puff.r * 0.66, coreSegW, coreSegH);
    core.scale(1.0, puff.sy, 1.0);
    core.translate(puff.cx, puff.cy, puff.cz);
    const uvAttr = core.attributes.uv;
    for (let u = 0; u < uvAttr.count; u++) {
      uvAttr.setXY(u, 0.36 + uvAttr.getX(u) * 0.28, 0.36 + uvAttr.getY(u) * 0.28);
    }
    applyPuffShading(core, puff, 0.52);
    parts.push(core);

    // 2) Crisp outward-cupped painted multi-leaf clusters wrapping the puff surface along puffNormal!
    const phase = pi * 1.37 + rng() * Math.PI * 2;
    for (let ci = 0; ci < cardsPerPuff; ci++) {
      const f = (ci + 0.5) / cardsPerPuff;
      // Bias gently toward upper/side visible hemisphere while wrapping lower rim softly
      const yUnit = clamp(lerp(0.96, -0.46, f) + (rng() - 0.5) * 0.14, -0.65, 0.99);
      const rRing = Math.sqrt(Math.max(0.0, 1.0 - yUnit * yUnit));
      const az = ci * GOLDEN_ANGLE + phase + (rng() - 0.5) * 0.25;

      outDir.set(Math.cos(az) * rRing, yUnit, Math.sin(az) * rRing).normalize();
      const shellR = puff.r * (0.76 + rng() * 0.16);
      tmpPos.set(
        puff.cx + outDir.x * shellR,
        puff.cy + outDir.y * shellR * puff.sy,
        puff.cz + outDir.z * shellR
      );

      // Size generously so overlapping scalloped leaf sprays hide flat rims completely!
      const sizeScale = detail === 'hero' ? (1.08 + rng() * 0.26) : detail === 'inner' ? (1.26 + rng() * 0.28) : (1.48 + rng() * 0.30);
      const w = puff.r * sizeScale;
      const h = w * (0.90 + rng() * 0.20);
      const card = createCuppedLeafCard(T, w, h, w * 0.18, cardSegs);

      // Orient card +Z strictly outward along puff normal -> zero knife-edge paper profiles!
      qAlign.setFromUnitVectors(zAxis, outDir);
      qRoll.setFromAxisAngle(zAxis, rng() * Math.PI * 2);
      tmpAxis.set(rng() - 0.5, rng() - 0.5, 0).normalize();
      qTilt.setFromAxisAngle(tmpAxis, (rng() - 0.5) * 0.24);
      qAlign.multiply(qTilt).multiply(qRoll);

      const posAttr = card.attributes.position;
      for (let v = 0; v < posAttr.count; v++) {
        tmpLocal.set(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
        tmpLocal.applyQuaternion(qAlign).add(tmpPos);
        posAttr.setXYZ(v, tmpLocal.x, tmpLocal.y, tmpLocal.z);
      }
      applyPuffShading(card, puff, 0.78);
      parts.push(card);
    }
  }

  return mergeIndexedGeometries(T, parts, {
    withUv: true,
    extraAttrDefs: [{ name: 'aPuffAO', itemSize: 1 }],
  });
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

  const cShadow = new T.Color('#4d7d5e');
  const cMid = new T.Color('#7ab472');
  const cTop = new T.Color('#c8e49c');
  const workC = new T.Color();
  const tmpEuler = new T.Euler();
  const tmpQuat = new T.Quaternion();
  const tmpLocal = new T.Vector3();

  // Plump dark-evergreen inner cushion tiers so spruce/pines look lush & full (never thin ribs!)
  for (let ti = 0; ti < tiers.length; ti++) {
    const tr = tiers[ti];
    const baseY = height * tr.yFrac;
    const baseX = bendX * tr.yFrac;
    const baseZ = bendZ * tr.yFrac;
    const cush = new T.SphereGeometry(tr.boughL * 0.46, 7, 4);
    cush.scale(1.0, 0.52, 1.0);
    cush.translate(baseX, baseY + 0.08, baseZ);
    const uvAttr = cush.attributes.uv;
    for (let u = 0; u < uvAttr.count; u++) uvAttr.setXY(u, 0.38 + uvAttr.getX(u) * 0.24, 0.38 + uvAttr.getY(u) * 0.24);
    const cArr = new Float32Array(cush.attributes.position.count * 3);
    const aArr = new Float32Array(cush.attributes.position.count);
    for (let v = 0; v < cush.attributes.position.count; v++) {
      cArr[v * 3] = cShadow.r * 0.92;
      cArr[v * 3 + 1] = cShadow.g * 0.98;
      cArr[v * 3 + 2] = cShadow.b * 0.92;
      aArr[v] = 0.55;
    }
    cush.setAttribute('color', new T.BufferAttribute(cArr, 3));
    cush.setAttribute('aPuffAO', new T.BufferAttribute(aArr, 1));
    parts.push(cush);
  }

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
      const aoAttr = new Float32Array(pos.count);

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
        const nx = (dx / dl) * 0.68;
        const ny = (dy / dl) * 0.68 + 0.32;
        const nz = (dz / dl) * 0.68;
        const nl = Math.hypot(nx, ny, nz) || 1;
        norm.setXYZ(v, nx / nl, ny / nl, nz / nl);

        const hNorm = clamp((tmpLocal.y - height * 0.14) / (height * 0.88), 0, 1);
        const rNorm = clamp(Math.hypot(tmpLocal.x - baseX, tmpLocal.z - baseZ) / 3.2, 0, 1);
        aoAttr[v] = clamp(0.48 + rNorm * 0.36 + hNorm * 0.20, 0.44, 1.0);
        const litT = clamp(hNorm * 0.56 + rNorm * 0.34 + (ny / nl) * 0.22 - 0.10, 0, 1);
        if (litT < 0.5) workC.copy(cShadow).lerp(cMid, litT * 2.0);
        else workC.copy(cMid).lerp(cTop, (litT - 0.5) * 2.0);

        colAttr[v * 3] = workC.r;
        colAttr[v * 3 + 1] = workC.g;
        colAttr[v * 3 + 2] = workC.b;
      }

      g.setAttribute('color', new T.BufferAttribute(colAttr, 3));
      g.setAttribute('aPuffAO', new T.BufferAttribute(aoAttr, 1));
      parts.push(g);
    }
  }

  // Upright feathery apex tuft so top never looks blunt
  for (let a = 0; a < 3; a++) {
    const g = new T.PlaneGeometry(1.15, 1.45, 1, 1);
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const colAttr = new Float32Array(pos.count * 3);
    const aoAttr = new Float32Array(pos.count);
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
      aoAttr[v] = 0.96;
    }
    g.setAttribute('color', new T.BufferAttribute(colAttr, 3));
    g.setAttribute('aPuffAO', new T.BufferAttribute(aoAttr, 1));
    parts.push(g);
  }

  return mergeIndexedGeometries(T, parts, {
    withUv: true,
    extraAttrDefs: [{ name: 'aPuffAO', itemSize: 1 }],
  });
}

// ---------------------------------------------------------------------------
// Harmonious Tiny Glade Leaf-Cluster Shrubs (Exact same foliage texture,
// cupped puff cards, sphericalized normals & AO shader as our trees!)
// ---------------------------------------------------------------------------
function createStrandTuftBushGeo(T, seed, variant = 0, withBlossoms = false) {
  const rng = createRng(seed + variant * 0x1b37 + (withBlossoms ? 0x99 : 0));
  const GOLDEN_ANGLE = 2.39996323;
  const zAxis = new T.Vector3(0, 0, 1);
  const parts = [];

  const domes =
    variant === 1
      ? [
          { cx: -0.42, cy: 0.44, cz: 0.06, r: 0.62, sy: 0.72 },
          { cx: 0.42,  cy: 0.40, cz: -0.08, r: 0.58, sy: 0.70 },
          { cx: 0.0,   cy: 0.58, cz: 0.02, r: 0.68, sy: 0.76 },
        ]
      : variant === 2
      ? [
          { cx: 0.0,   cy: 0.68, cz: 0.0, r: 0.68, sy: 0.86 },
          { cx: 0.34,  cy: 0.44, cz: 0.20, r: 0.50, sy: 0.74 },
          { cx: -0.32, cy: 0.46, cz: -0.18, r: 0.52, sy: 0.76 },
        ]
      : [
          { cx: 0.0,   cy: 0.52, cz: 0.0, r: 0.72, sy: 0.74 },
          { cx: -0.36, cy: 0.36, cz: 0.24, r: 0.52, sy: 0.68 },
          { cx: 0.38,  cy: 0.38, cz: -0.22, r: 0.50, sy: 0.68 },
        ];

  const cUnder = new T.Color('#4d8254');
  const cMid   = new T.Color('#82be64');
  const cTop   = withBlossoms ? new T.Color('#f7fae8') : new T.Color('#d4ec9f');
  const cMidBlos = new T.Color('#b6d89c');
  const workC  = new T.Color();

  const outDir = new T.Vector3();
  const qAlign = new T.Quaternion();
  const qRoll  = new T.Quaternion();
  const tmpLocal = new T.Vector3();
  const tmpPos = new T.Vector3();

  const shadePuff = (geo, dome, aoBase) => {
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const colArr = new Float32Array(pos.count * 3);
    const aoArr = new Float32Array(pos.count);
    for (let v = 0; v < pos.count; v++) {
      const wx = pos.getX(v);
      const wy = pos.getY(v);
      const wz = pos.getZ(v);
      const dx = wx - dome.cx;
      const dy = (wy - dome.cy) / Math.max(0.25, dome.sy);
      const dz = wz - dome.cz;
      const dl = Math.hypot(dx, dy, dz) || 1;
      const nx = (dx / dl) * 0.58;
      const ny = (dy / dl) * 0.58 + 0.42;
      const nz = (dz / dl) * 0.58;
      const nl = Math.hypot(nx, ny, nz) || 1;
      norm.setXYZ(v, nx / nl, ny / nl, nz / nl);

      const hNorm = clamp(wy / 1.35, 0, 1);
      const ao = clamp(aoBase + hNorm * 0.28, 0.46, 1.0);
      aoArr[v] = ao;
      const litT = clamp(hNorm * 0.58 + (ny / nl) * 0.34 - 0.08, 0, 1);
      if (withBlossoms) {
        if (litT < 0.38) workC.copy(cUnder).lerp(cMid, litT / 0.38);
        else if (litT < 0.66) workC.copy(cMid).lerp(cMidBlos, (litT - 0.38) / 0.28);
        else workC.copy(cMidBlos).lerp(cTop, (litT - 0.66) / 0.34);
      } else {
        if (litT < 0.46) workC.copy(cUnder).lerp(cMid, litT / 0.46);
        else workC.copy(cMid).lerp(cTop, (litT - 0.46) / 0.54);
      }
      const lift = lerp(0.84, 1.0, ao);
      colArr[v * 3] = workC.r * lift;
      colArr[v * 3 + 1] = workC.g * lift;
      colArr[v * 3 + 2] = workC.b * lift;
    }
    geo.setAttribute('color', new T.BufferAttribute(colArr, 3));
    geo.setAttribute('aPuffAO', new T.BufferAttribute(aoArr, 1));
  };

  for (let di = 0; di < domes.length; di++) {
    const dome = domes[di];
    // Soft inset opaque leaf cushion core (never faceted!)
    const core = new T.SphereGeometry(dome.r * 0.62, 7, 5);
    core.scale(1.0, dome.sy, 1.0);
    core.translate(dome.cx, dome.cy, dome.cz);
    const uvAttr = core.attributes.uv;
    for (let u = 0; u < uvAttr.count; u++) {
      uvAttr.setXY(u, 0.36 + uvAttr.getX(u) * 0.28, 0.36 + uvAttr.getY(u) * 0.28);
    }
    shadePuff(core, dome, 0.54);
    parts.push(core);

    // Outward-cupped scalloped leaf-cluster puff cards matching tree crowns identically!
    const cardCount = di === 0 ? 8 : 6;
    const phase = di * 1.41 + rng() * Math.PI * 2;
    for (let ci = 0; ci < cardCount; ci++) {
      const f = (ci + 0.5) / cardCount;
      const yUnit = clamp(lerp(0.92, -0.22, f) + (rng() - 0.5) * 0.14, -0.35, 0.98);
      const rRing = Math.sqrt(Math.max(0.0, 1.0 - yUnit * yUnit));
      const az = ci * GOLDEN_ANGLE + phase + (rng() - 0.5) * 0.26;
      outDir.set(Math.cos(az) * rRing, yUnit, Math.sin(az) * rRing).normalize();
      const shellR = dome.r * (0.70 + rng() * 0.14);
      tmpPos.set(
        dome.cx + outDir.x * shellR,
        Math.max(0.18, dome.cy + outDir.y * shellR * dome.sy),
        dome.cz + outDir.z * shellR
      );
      const w = dome.r * (1.26 + rng() * 0.24);
      const h = w * (0.90 + rng() * 0.18);
      const card = createCuppedLeafCard(T, w, h, w * 0.16, 1);
      qAlign.setFromUnitVectors(zAxis, outDir);
      qRoll.setFromAxisAngle(zAxis, rng() * Math.PI * 2);
      qAlign.multiply(qRoll);
      const posAttr = card.attributes.position;
      for (let v = 0; v < posAttr.count; v++) {
        tmpLocal.set(posAttr.getX(v), posAttr.getY(v), posAttr.getZ(v));
        tmpLocal.applyQuaternion(qAlign).add(tmpPos);
        tmpLocal.y = Math.max(0.01, tmpLocal.y);
        posAttr.setXYZ(v, tmpLocal.x, tmpLocal.y, tmpLocal.z);
      }
      shadePuff(card, dome, 0.78);
      parts.push(card);
    }
  }

  return mergeIndexedGeometries(T, parts, {
    withUv: true,
    extraAttrDefs: [{ name: 'aPuffAO', itemSize: 1 }],
  });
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
// Nestled White & Coral Wildflower Blossom Clusters (Tiny Glade Photo 4!)
// ---------------------------------------------------------------------------
function createWildflowerBlossomClumpGeo(T) {
  const rng = createRng(0x55b1055);
  const parts = [];

  const markPetal = (g, maskVal) => {
    const arr = new Float32Array(g.attributes.position.count);
    arr.fill(maskVal);
    g.setAttribute('aPetalMask', new T.BufferAttribute(arr, 1));
  };

  // 4 charming blooms per clump perched at varied cozy heights
  const blooms = [
    { ox: 0.0,   oz: 0.0,   h: 0.86, r: 0.24, lx: 0.08,  lz: 0.06 },
    { ox: -0.28, oz: 0.22,  h: 0.68, r: 0.20, lx: -0.20, lz: 0.16 },
    { ox: 0.26,  oz: 0.18,  h: 0.60, r: 0.19, lx: 0.18,  lz: 0.14 },
    { ox: 0.04,  oz: -0.26, h: 0.74, r: 0.21, lx: 0.04,  lz: -0.18 },
  ];

  for (let i = 0; i < blooms.length; i++) {
    const bl = blooms[i];
    const stem = new T.CylinderGeometry(0.014, 0.024, bl.h, 4, 1);
    stem.translate(0, bl.h * 0.5, 0);
    stem.rotateZ(-bl.lx);
    stem.rotateX(bl.lz);
    stem.translate(bl.ox, 0, bl.oz);
    paintGeometryGradient(T, stem, '#4e824c', '#74b05c', '#9cd46c', 0, bl.h);
    markPetal(stem, 0.0);
    parts.push(stem);

    const headX = bl.ox + Math.sin(bl.lx) * bl.h;
    const headZ = bl.oz + Math.sin(bl.lz) * bl.h;

    // 5 crisp rounded overlapping petals tinted via aFloretColor
    for (let p = 0; p < 5; p++) {
      const pa = (p / 5) * Math.PI * 2 + rng() * 0.2;
      const petal = new T.CircleGeometry(bl.r * 0.62, 5);
      petal.rotateX(-Math.PI * 0.5 + 0.30);
      petal.scale(0.86, 1.0, 1.12);
      petal.rotateY(pa);
      petal.translate(headX + Math.cos(pa) * bl.r * 0.52, bl.h + 0.02, headZ + Math.sin(pa) * bl.r * 0.52);
      const col = new Float32Array(petal.attributes.position.count * 3);
      const norm = petal.attributes.normal;
      for (let v = 0; v < petal.attributes.position.count; v++) {
        col[v * 3] = 1.0;
        col[v * 3 + 1] = 1.0;
        col[v * 3 + 2] = 1.0;
        norm.setXYZ(v, 0, 1, 0);
      }
      petal.setAttribute('color', new T.BufferAttribute(col, 3));
      markPetal(petal, 1.0);
      parts.push(petal);
    }

    // Sunny warm gold center bud
    const center = new T.OctahedronGeometry(bl.r * 0.28, 0);
    center.scale(1.0, 0.65, 1.0);
    center.translate(headX, bl.h + 0.06, headZ);
    paintGeometryGradient(T, center, '#ebb646', '#f7d568', '#fff0a4', bl.h, bl.h + 0.14);
    markPetal(center, 0.0);
    parts.push(center);
  }

  return mergeIndexedGeometries(T, parts, {
    extraAttrDefs: [{ name: 'aPetalMask', itemSize: 1 }],
  });
}

// ---------------------------------------------------------------------------
// Minecraft "Grassier Grass" High-Contrast Dense 3D Meadow Tufts (4 Species!)
// Deep emerald roots -> lush mid-emerald -> bright sunlit chartreuse/mint tips!
// ---------------------------------------------------------------------------
function makeGrassArchetypeGeo(T, seed, kind) {
  const rng = createRng(seed);
  const cRoot = new T.Color('#1d4718');
  const cMidA = new T.Color('#4e9b32');
  const cMidB = new T.Color('#6cb842');
  const cTipA = new T.Color('#daf686');
  const cTipB = new T.Color('#ecfb9c');
  const cDryTip = new T.Color('#dde472');
  const tmpC = new T.Color();
  const GOLDEN = 2.39996323;

  const posList = [];
  const normList = [];
  const colList = [];
  const idxList = [];
  let vCursor = 0;

  const pushVert = (x, y, z, cObj, nx = 0, ny = 1, nz = 0) => {
    posList.push(x, y, z);
    normList.push(nx, ny, nz);
    colList.push(cObj.r, cObj.g, cObj.b);
    return vCursor++;
  };

  const addThinBlade = (bx, bz, h, hw, arch, yaw, sideCurl, twoSeg, dryMix = 0) => {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const fwdX = cy, fwdZ = sy;
    const rX = -sy, rZ = cy;
    const tipMix = clamp(rng(), 0, 1);
    tmpC.copy(cMidA).lerp(cMidB, tipMix);
    const midCol = tmpC.clone();
    tmpC.copy(cTipA).lerp(cTipB, tipMix);
    if (dryMix > 0) tmpC.lerp(cDryTip, dryMix);
    const tipCol = tmpC.clone();
    // Slight 3D normal splay (0.26 outward + 0.74 up) so blades pop crisply against the meadow!
    const nx = fwdX * 0.26, ny = 0.74, nz = fwdZ * 0.26;
    const nl = Math.hypot(nx, ny, nz) || 1;
    const snx = nx / nl, sny = ny / nl, snz = nz / nl;

    const v0 = pushVert(bx - rX * hw, -0.02, bz - rZ * hw, cRoot, 0, 1, 0);
    const v1 = pushVert(bx + rX * hw, -0.02, bz + rZ * hw, cRoot, 0, 1, 0);
    if (!twoSeg) {
      const v2 = pushVert(bx + fwdX * arch + rX * sideCurl, h, bz + fwdZ * arch + rZ * sideCurl, tipCol, snx, sny, snz);
      idxList.push(v0, v1, v2);
    } else {
      const hwMid = hw * 0.56;
      const midOff = arch * 0.36;
      const v2 = pushVert(bx + fwdX * midOff + rX * (sideCurl * 0.3 - hwMid), h * 0.56, bz + fwdZ * midOff + rZ * (sideCurl * 0.3 - hwMid), midCol, snx, sny, snz);
      const v3 = pushVert(bx + fwdX * midOff + rX * (sideCurl * 0.3 + hwMid), h * 0.56, bz + fwdZ * midOff + rZ * (sideCurl * 0.3 + hwMid), midCol, snx, sny, snz);
      const v4 = pushVert(bx + fwdX * arch + rX * sideCurl, h * 0.96, bz + fwdZ * arch + rZ * sideCurl, tipCol, snx, sny, snz);
      idxList.push(v0, v1, v2, v1, v3, v2, v2, v3, v4);
    }
  };

  if (kind === 'short') {
    for (let b = 0; b < 9; b++) {
      const az = b * GOLDEN + (rng() - 0.5) * 0.55;
      const rad = 0.08 + rng() * 0.44;
      addThinBlade(
        Math.cos(az) * rad, Math.sin(az) * rad,
        0.58 + rng() * 0.48,
        0.058 + rng() * 0.026,
        0.16 + rng() * 0.22,
        az + (rng() - 0.5) * 0.9,
        (rng() - 0.5) * 0.14,
        false, 0
      );
    }
  } else if (kind === 'med') {
    for (let b = 0; b < 8; b++) {
      const az = b * GOLDEN + (rng() - 0.5) * 0.48;
      const rad = 0.06 + rng() * 0.36;
      addThinBlade(
        Math.cos(az) * rad, Math.sin(az) * rad,
        1.08 + rng() * 0.74,
        0.068 + rng() * 0.030,
        0.30 + rng() * 0.36,
        az + (rng() - 0.5) * 0.75,
        (rng() - 0.5) * 0.20,
        b < 4, rng() < 0.25 ? 0.35 : 0
      );
    }
  } else if (kind === 'tall') {
    for (let b = 0; b < 7; b++) {
      const az = b * GOLDEN + (rng() - 0.5) * 0.45;
      const rad = 0.05 + rng() * 0.32;
      const isHero = b < 3;
      addThinBlade(
        Math.cos(az) * rad, Math.sin(az) * rad,
        isHero ? (1.72 + rng() * 1.10) : (1.18 + rng() * 0.62),
        0.074 + rng() * 0.032,
        isHero ? (0.46 + rng() * 0.48) : (0.30 + rng() * 0.34),
        az + (rng() - 0.5) * 0.6,
        (rng() - 0.5) * 0.28,
        true, isHero ? 0.55 : 0.18
      );
    }
  } else {
    for (let b = 0; b < 5; b++) {
      const az = b * GOLDEN + (rng() - 0.5) * 0.6;
      const rad = 0.08 + rng() * 0.36;
      addThinBlade(
        Math.cos(az) * rad, Math.sin(az) * rad,
        0.52 + rng() * 0.52,
        0.060 + rng() * 0.024,
        0.12 + rng() * 0.16,
        az + (rng() - 0.5) * 0.8,
        (rng() - 0.5) * 0.12,
        false, 0
      );
    }
    const cloverCol = new T.Color('#4d8e38');
    const cloverTip = new T.Color('#9cd662');
    for (let l = 0; l < 3; l++) {
      const ang = (l / 3) * Math.PI * 2 + rng() * 0.5;
      const cx = Math.cos(ang) * (0.18 + rng() * 0.14);
      const cz = Math.sin(ang) * (0.18 + rng() * 0.14);
      const cy = 0.28 + rng() * 0.18;
      const rX = -Math.sin(ang), rZ = Math.cos(ang);
      const fX = Math.cos(ang), fZ = Math.sin(ang);
      const v0 = pushVert(cx, cy - 0.03, cz, cloverCol, 0, 1, 0);
      const v1 = pushVert(cx + rX * 0.22 + fX * 0.13, cy + 0.06, cz + rZ * 0.22 + fZ * 0.13, cloverTip, 0, 1, 0);
      const v2 = pushVert(cx - rX * 0.22 + fX * 0.13, cy + 0.06, cz - rZ * 0.22 + fZ * 0.13, cloverTip, 0, 1, 0);
      const v3 = pushVert(cx + fX * 0.36, cy + 0.02, cz + fZ * 0.36, cloverTip, 0, 1, 0);
      idxList.push(v0, v1, v3, v0, v3, v2);
    }
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(posList), 3));
  g.setAttribute('normal', new T.BufferAttribute(new Float32Array(normList), 3));
  g.setAttribute('color', new T.BufferAttribute(new Float32Array(colList), 3));
  g.setIndex(new T.BufferAttribute(new Uint16Array(idxList), 1));
  g.computeBoundingSphere();
  return g;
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
  // West flank (x < 24) sloping smoothly down before SW beach
  if (x < 24 && z < 296) {
    const wFade = 1.0 - smoothstep(268, 296, z);
    d = Math.max(d, (24 - x) * wFade);
  }
  // East flank (x > 496) strictly down to shoreline z <= 216
  if (x > 496 && z < 216) {
    const eFade = 1.0 - smoothstep(182, 216, z);
    d = Math.max(d, (x - 496) * eFade);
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

  // Never poke into open SW/SE sandy beach & sea!
  let seaMask = 1.0;
  if (x >= -20 && z > coastZ(x) - 14) {
    seaMask *= 1.0 - smoothstep(coastZ(x) - 14, coastZ(x) + 2, z);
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

  // Layer A: Seamless continuous near rolling meadow hills wrapping 520×340 N, W, E, and SW flanks (zero holes along z=18!)
  {
    const xMin = -160;
    const xMax = 680;
    const zMin = -140;
    const zMax = 358;
    const segX = 136;
    const segZ = 88;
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

        if (cx > 19.5 && cx < WORLD_W - 19.5 && cz > 19.5 && cz < 332) continue;
        if (cx >= -20 && cz > coastZ(cx) - 16) continue;
        if (cx > 490 && cz > 208) continue;
        if (Math.hypot((cx - WATERFALL.x) / 22, (cz - WATERFALL.z) / 18) < 1.0 && cz > 9) continue;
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

  // Layer B: Continuous smooth ridged-FBM panoramic Alpine Mountain Range behind North horizon (NO pointy cone spikes!)
  {
    const xMin = -260;
    const xMax = 780;
    const zMin = -220;
    const zMax = -52;
    const segX = 160;
    const segZ = 36;
    const dx = (xMax - xMin) / segX;
    const dz = (zMax - zMin) / segZ;

    const geo = new T.BufferGeometry();
    const pos = new Float32Array((segX + 1) * (segZ + 1) * 3);
    const col = new Float32Array((segX + 1) * (segZ + 1) * 3);
    const cFoot = new T.Color('#5a8058');
    const cMid = new T.Color('#7a898c');
    const cSnow = new T.Color('#edf4f8');
    const tmp = new T.Color();

    for (let iz = 0; iz <= segZ; iz++) {
      const z = zMin + iz * dz;
      const depthT = smoothstep(-52, -165, z);
      const backFade = 1.0 - smoothstep(-195, -220, z) * 0.25;
      for (let ix = 0; ix <= segX; ix++) {
        const x = xMin + ix * dx;
        const vIdx = iz * (segX + 1) + ix;
        const n1 = fbm2D(x, z, 0.0095, 501);
        const n2 = fbm2D(x, z, 0.022, 811);
        const ridge = Math.pow(1.0 - Math.abs(n1 * 2.0 - 1.0), 1.65);
        const broad = 0.5 + 0.5 * Math.sin(x * 0.0075 + 0.5) * 0.6;
        const y = -2.5 + depthT * backFade * (28.0 + ridge * 62.0 + n2 * 18.0 + broad * 16.0);
        pos[vIdx * 3] = x;
        pos[vIdx * 3 + 1] = y;
        pos[vIdx * 3 + 2] = z;

        const ht = clamp((y - 8) / 86, 0, 1);
        if (ht < 0.45) tmp.copy(cFoot).lerp(cMid, ht / 0.45);
        else tmp.copy(cMid).lerp(cSnow, smoothstep(0.45, 0.78, ht));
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
    const alpineMesh = new T.Mesh(geo, mat);
    alpineMesh.name = 'backdrop_panoramic_alpine_range';
    alpineMesh.castShadow = false;
    alpineMesh.receiveShadow = false;
    group.add(alpineMesh);
  }

  // Layer C: Soft misty horizon shoulders framing far diagonal flanks
  const farMounds = [
    { x: -175, z: -150, rx: 165, ry: 52, rz: 100, cBot: '#6e9a78', cTop: '#a9c59d' },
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
// Custom GPU Wind, Player Parting, Canopy AO Wrap & Locked Normal Shaders
// ---------------------------------------------------------------------------
function applyGrassWindShader(material, sharedUniforms) {
  material.customProgramCacheKey = () => 'sci_glade_3d_blades_v6_sss';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedUniforms.uTime;
    shader.uniforms.uWindStrength = sharedUniforms.uWindStrength;
    shader.uniforms.uPlayerPos = sharedUniforms.uPlayerPos;
    shader.uniforms.uSunShimmer = sharedUniforms.uSunShimmer;
    shader.uniforms.uSeasonSnow = sharedUniforms.uSeasonSnow;
    shader.uniforms.uSeasonAutumn = sharedUniforms.uSeasonAutumn;
    shader.uniforms.uSunDir = sharedUniforms.uSunDir;
    shader.uniforms.uSssCol = sharedUniforms.uSssCol;
    shader.uniforms.uBreakdownStage = sharedUniforms.uBreakdownStage;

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
        vLockedViewNormal = normalize((viewMatrix * vec4(normalize(objectNormal * 0.48 + vec3(0.0, 0.78, 0.0)), 0.0)).xyz);`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vGustShimmer = 0.0;
        vMeadowPatch = 0.0;
        #ifdef USE_INSTANCING
          vec3 baseWorld = instanceMatrix[3].xyz;
          float hNorm = clamp(max(0.0, position.y) / 0.96, 0.0, 1.25);
          float bendMask = hNorm * hNorm;

          // Traveling rolling Tiny Glade wind-gust waves West -> East (+X)
          float wavePhase = baseWorld.x * 0.040 - uTime * (1.85 + uWindStrength * 0.85)
                          + sin(baseWorld.z * 0.054 + uTime * 0.56) * 1.65;
          float gust = sin(wavePhase) * 0.52
                     + sin(wavePhase * 2.15 + baseWorld.z * 0.095) * 0.24
                     + 0.28;
          float windX = gust * (0.38 + 0.44 * uWindStrength) * bendMask;
          float windZ = cos(wavePhase * 0.78 + baseWorld.x * 0.075) * (0.15 * uWindStrength) * bendMask;

          // Smooth radial player parting around uPlayerPos
          vec2 toTuft = baseWorld.xz - uPlayerPos;
          float pDist = length(toTuft);
          float pushAmt = smoothstep(4.6, 0.38, pDist);
          pushAmt *= pushAmt;
          vec2 pushDir = pDist > 0.001 ? (toTuft / pDist) : vec2(1.0, 0.0);
          vec2 pushXZ = pushDir * (pushAmt * 1.45 * hNorm);

          vec2 deltaXZ = vec2(windX, windZ) + pushXZ;
          float bendMag = length(deltaXZ);
          float deltaY = -min(max(0.0, position.y) * 0.48, bendMag * 0.28 * hNorm);
          vec3 worldDelta = vec3(deltaXZ.x, deltaY, deltaXZ.y);

          vec3 axX = instanceMatrix[0].xyz;
          vec3 axY = instanceMatrix[1].xyz;
          vec3 axZ = instanceMatrix[2].xyz;
          transformed.x += dot(worldDelta, axX) / max(dot(axX, axX), 0.0001);
          transformed.y += dot(worldDelta, axY) / max(dot(axY, axY), 0.0001);
          transformed.z += dot(worldDelta, axZ) / max(dot(axZ, axZ), 0.0001);

          vGustShimmer = clamp((gust - 0.14) * 0.48 * bendMask, 0.0, 0.38);
          // Subtle sunlit meadow patch warmth ONLY on upper blades (roots stay locked to #66964b!)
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
        uniform float uSeasonSnow;
        uniform float uSeasonAutumn;
        uniform float uBreakdownStage;
        uniform vec3 uSunDir;
        uniform vec3 uSssCol;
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
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        // Item 22: Subsurface Scattering (warm translucent backlit glow through grass blade tips!)
        if (uBreakdownStage < 0.5) {
          vec3 gViewDir = normalize(vViewPosition);
          vec3 sunView = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
          float sssBack = pow(clamp(dot(-gViewDir, sunView) * 0.5 + 0.5, 0.0, 1.0), 3.2);
          totalEmissiveRadiance += diffuseColor.rgb * uSssCol * (sssBack * 0.28 * (1.0 - uSeasonSnow * 0.7));
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (uBreakdownStage > 0.5 && uBreakdownStage < 1.5) {
          diffuseColor.rgb = vec3(0.78, 0.79, 0.76);
        } else if (uBreakdownStage >= 1.5 && uBreakdownStage < 2.5) {
          diffuseColor.rgb = vec3(0.46, 0.68, 0.34);
        } else {
          diffuseColor.rgb += vec3(0.055, 0.072, -0.014) * vMeadowPatch;
          diffuseColor.rgb += vec3(0.16, 0.18, 0.05) * (vGustShimmer * uSunShimmer);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 0.62, 0.34), uSeasonAutumn * 0.72);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.96, 0.99), uSeasonSnow * 0.88);
        }`
      );
  };
}

function applyLupineWindShader(material, sharedUniforms, hSpan = 1.85, cacheKey = 'sci_glade_lupine_wind_v4') {
  material.customProgramCacheKey = () => cacheKey;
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
          float hNorm = clamp(max(0.0, position.y) / ${hSpan.toFixed(2)}, 0.0, 1.35);
          float bendMask = hNorm * hNorm;

          float wavePhase = baseWorld.x * 0.040 - uTime * (1.85 + uWindStrength * 0.8)
                          + sin(baseWorld.z * 0.054 + uTime * 0.54) * 1.6;
          float gust = sin(wavePhase) * 0.52 + sin(wavePhase * 2.1 + baseWorld.z * 0.12) * 0.22 + 0.26;
          float windX = gust * (0.24 + 0.28 * uWindStrength) * bendMask;
          float windZ = cos(wavePhase * 0.82 + baseWorld.x * 0.09) * (0.10 * uWindStrength) * bendMask;

          vec2 toFl = baseWorld.xz - uPlayerPos;
          float pDist = length(toFl);
          float pushAmt = smoothstep(3.8, 0.35, pDist);
          pushAmt *= pushAmt;
          vec2 pushDir = pDist > 0.001 ? (toFl / pDist) : vec2(1.0, 0.0);
          vec2 pushXZ = pushDir * (pushAmt * 0.85 * hNorm);

          vec3 worldDelta = vec3(windX + pushXZ.x, -min(max(0.0, position.y) * 0.30, length(vec2(windX, windZ) + pushXZ) * 0.18), windZ + pushXZ.y);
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

// Hemispherical canopy AO + warm sunlit top-rim wrap shader for luminous Tiny Glade puffs & bushes!
function applyLeafCanopyWindShader(
  material,
  sharedUniforms,
  cacheKey,
  heightStart = 2.0,
  heightSpan = 5.4,
  swayScale = 1.0,
  playerPush = false,
  sunTintUniform = null
) {
  material.customProgramCacheKey = () => cacheKey + '_s3_sss';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedUniforms.uTime;
    shader.uniforms.uWindStrength = sharedUniforms.uWindStrength;
    shader.uniforms.uSunShimmer = sharedUniforms.uSunShimmer;
    shader.uniforms.uPlayerPos = sharedUniforms.uPlayerPos;
    shader.uniforms.uCanopyBounceCol = sharedUniforms.uCanopyBounceCol;
    shader.uniforms.uCanopySunCol = sunTintUniform || sharedUniforms.uCanopySunSage;
    shader.uniforms.uSeasonSnow = sharedUniforms.uSeasonSnow;
    shader.uniforms.uSeasonAutumn = sharedUniforms.uSeasonAutumn;
    shader.uniforms.uSunDir = sharedUniforms.uSunDir;
    shader.uniforms.uSssCol = sharedUniforms.uSssCol;
    shader.uniforms.uBreakdownStage = sharedUniforms.uBreakdownStage;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uTime;
        uniform float uWindStrength;
        uniform vec2 uPlayerPos;
        attribute float aPuffAO;
        varying float vCrownGust;
        varying float vPuffAO;
        varying float vCanopyH;
        varying vec3 vCanopyWorldN;
        varying vec3 vLockedViewNormal;`
      )
      .replace(
        '#include <defaultnormal_vertex>',
        `#include <defaultnormal_vertex>
        vLockedViewNormal = normalize(transformedNormal);
        vec3 canopyWN = objectNormal;
        #ifdef USE_INSTANCING
          canopyWN = mat3(instanceMatrix) * canopyWN;
        #endif
        canopyWN = mat3(modelMatrix) * canopyWN;
        vCanopyWorldN = normalize(canopyWN);`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vCrownGust = 0.0;
        vPuffAO = aPuffAO;
        vCanopyH = clamp((position.y - ${heightStart.toFixed(2)}) / ${heightSpan.toFixed(2)}, 0.0, 1.0);
        #ifdef USE_INSTANCING
          vec3 baseWorld = instanceMatrix[3].xyz;
          float hNorm = clamp((position.y - ${heightStart.toFixed(2)}) / ${heightSpan.toFixed(2)}, 0.0, 1.25);
          float swayMask = hNorm * hNorm;

          float wavePhase = baseWorld.x * 0.040 - uTime * (1.60 + uWindStrength * 0.65)
                          + sin(baseWorld.z * 0.046 + uTime * 0.45) * 1.3;
          float gust = sin(wavePhase) * 0.55 + sin(wavePhase * 1.9 + baseWorld.z * 0.09) * 0.24 + 0.24;
          float flutter = sin(uTime * 3.0 + position.x * 1.8 + position.z * 1.7 + baseWorld.x * 0.25)
                        * 0.048 * uWindStrength * hNorm * ${swayScale.toFixed(2)};

          vec2 pushXZ = vec2(0.0);
          ${playerPush ? `
            vec2 toB = baseWorld.xz - uPlayerPos;
            float pd = length(toB);
            float pAmt = smoothstep(3.2, 0.4, pd);
            pushXZ = (pd > 0.001 ? toB / pd : vec2(1.0, 0.0)) * (pAmt * pAmt * 0.55 * hNorm);
          ` : ''}

          vec3 worldDelta = vec3(
            gust * (0.18 + 0.22 * uWindStrength) * swayMask * ${swayScale.toFixed(2)} + flutter + pushXZ.x,
            flutter * 0.24,
            cos(wavePhase * 0.72 + baseWorld.x * 0.06) * (0.08 * uWindStrength) * swayMask * ${swayScale.toFixed(2)} + flutter * 0.45 + pushXZ.y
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
        uniform float uSeasonSnow;
        uniform float uSeasonAutumn;
        uniform float uBreakdownStage;
        uniform vec3 uSunDir;
        uniform vec3 uSssCol;
        uniform vec3 uCanopyBounceCol;
        uniform vec3 uCanopySunCol;
        varying float vCrownGust;
        varying float vPuffAO;
        varying float vCanopyH;
        varying vec3 vCanopyWorldN;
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
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 cWN = length(vCanopyWorldN) > 0.001 ? normalize(vCanopyWorldN) : vec3(0.0, 1.0, 0.0);
        float hemiY = clamp(cWN.y * 0.5 + 0.5, 0.0, 1.0);
        float sunWrap = smoothstep(-0.28, 0.85, dot(cWN, normalize(uSunDir)));
        vec3 coolBounce = uCanopyBounceCol * (0.24 * (1.0 - hemiY * 0.55) * mix(0.72, 1.0, vPuffAO));
        float topRim = sunWrap * (0.36 + 0.64 * vCanopyH) * mix(0.62, 1.0, vPuffAO);
        vec3 warmRim = uCanopySunCol * (0.22 * topRim * (0.68 + 0.32 * uSunShimmer));
        // Item 22: Subsurface Scattering through back-lit tree & bush leaf canopies!
        vec3 cViewDir = normalize(vViewPosition);
        vec3 sunViewC = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
        float leafSSS = pow(clamp(dot(-cViewDir, sunViewC) * 0.5 + 0.5, 0.0, 1.0), 2.8) * (0.35 + 0.65 * vCanopyH);
        vec3 sssGlow = uSssCol * (leafSSS * 0.34 * (1.0 - uSeasonSnow * 0.65));
        if (uBreakdownStage < 0.5) {
          totalEmissiveRadiance += diffuseColor.rgb * (coolBounce + warmRim + sssGlow);
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (uBreakdownStage > 0.5 && uBreakdownStage < 1.5) {
          diffuseColor.rgb = vec3(0.79, 0.80, 0.77);
        } else if (uBreakdownStage >= 1.5 && uBreakdownStage < 2.5) {
          diffuseColor.rgb = vec3(0.44, 0.66, 0.38);
        } else {
          diffuseColor.rgb += vec3(0.08, 0.09, 0.03) * (vCrownGust * uSunShimmer);
          vec3 autumnTint = mix(vec3(0.84, 0.48, 0.22), vec3(0.92, 0.72, 0.28), vCanopyH);
          diffuseColor.rgb = mix(diffuseColor.rgb, autumnTint, uSeasonAutumn * 0.78);
          float snowCap = smoothstep(0.18, 0.75, vCanopyH * 0.7 + (vCanopyWorldN.y * 0.5 + 0.5) * 0.5);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.96, 1.0), uSeasonSnow * (0.45 + 0.5 * snowCap));
        }`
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

  // Procedural hand-painted alpha CanvasTextures (NO grass sticker texture — grass is pure 3D blades!)
  const leafClusterTex = makeLeafClusterTex(T, false);
  const leafClusterBlossomTex = makeLeafClusterTex(T, true);
  const pineBoughTex = makePineBoughTex(T);
  const strandSprigTex = makeStrandSprigTex(T, false);
  const strandSprigBlossomTex = makeStrandSprigTex(T, true);

  const smokeTex =
    typeof textures?.makeSmokePuffTex === 'function'
      ? textures.makeSmokePuffTex()
      : textures?.smokePuffTex || makeFallbackRadialTex(T, 'rgba(255,255,255,0.85)', 'rgba(255,255,255,0.3)');

  const glowTexWhite =
    typeof textures?.makeLightGlowTex === 'function'
      ? textures.makeLightGlowTex('#ffffff')
      : makeFallbackRadialTex(T, 'rgba(255,255,255,0.95)', 'rgba(255,248,215,0.38)');

  const baseBounceCol = new T.Color('#6ea87e');
  const baseSunSageCol = new T.Color('#e0f2b0');
  const baseSunBlossomCol = new T.Color('#fbfdf0');
  const sunsetBounceCol = new T.Color('#6d6e68');
  const sunsetSunCol = new T.Color('#ffdfb0');
  const nightBounceCol = new T.Color('#284458');
  const nightSunCol = new T.Color('#4a6e8a');
  const rainBounceCol = new T.Color('#4a7268');
  const rainSunCol = new T.Color('#9abca8');

  const sharedUniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 1.0 },
    uPlayerPos: { value: new T.Vector2(-999, -999) },
    uSunShimmer: { value: 1.0 },
    uSeasonSnow: { value: 0.0 },
    uSeasonAutumn: { value: 0.0 },
    uBreakdownStage: { value: 0.0 },
    uSunDir: { value: new T.Vector3(0.45, 0.72, 0.38).normalize() },
    uSssCol: { value: new T.Color('#d8f57a') },
    uCanopyBounceCol: { value: baseBounceCol.clone() },
    uCanopySunSage: { value: baseSunSageCol.clone() },
    uCanopySunBlossom: { value: baseSunBlossomCol.clone() },
  };

  const dummy = new T.Object3D();
  const tmpColor = new T.Color();

  // Shared Materials (alphaTest: 0.38 + alphaToCoverage when supported on leaf crowns!)
  const trunkMat = new T.MeshLambertMaterial({ vertexColors: true });
  const boulderMat = new T.MeshLambertMaterial({ vertexColors: true });

  const enableA2C = (mat) => mat;

  const oakLeafMat = enableA2C(new T.MeshLambertMaterial({
    map: leafClusterTex,
    alphaTest: 0.42,
    side: T.DoubleSide,
    vertexColors: true,
  }));
  applyLeafCanopyWindShader(oakLeafMat, sharedUniforms, 'sci_glade_leaf_oak_v5', 2.2, 5.4, 1.0, false, sharedUniforms.uCanopySunSage);

  const blossomLeafMat = enableA2C(new T.MeshLambertMaterial({
    map: leafClusterBlossomTex,
    alphaTest: 0.42,
    side: T.DoubleSide,
    vertexColors: true,
  }));
  applyLeafCanopyWindShader(blossomLeafMat, sharedUniforms, 'sci_glade_leaf_blossom_v5', 2.2, 5.4, 1.04, false, sharedUniforms.uCanopySunBlossom);

  const pineBoughMat = enableA2C(new T.MeshLambertMaterial({
    map: pineBoughTex,
    alphaTest: 0.42,
    side: T.DoubleSide,
    vertexColors: true,
  }));
  applyLeafCanopyWindShader(pineBoughMat, sharedUniforms, 'sci_glade_pine_bough_v5', 1.8, 6.4, 0.82, false, sharedUniforms.uCanopySunSage);

  // Harmonious Tiny Glade leaf-cluster bush materials (EXACT same watercolor leaf textures & shader as our trees!)
  const strandBushMat = new T.MeshLambertMaterial({
    map: leafClusterTex,
    alphaTest: 0.42,
    vertexColors: true,
    side: T.DoubleSide,
  });
  applyLeafCanopyWindShader(strandBushMat, sharedUniforms, 'sci_glade_leaf_bush_v10', 0.05, 1.48, 0.56, true, sharedUniforms.uCanopySunSage);

  const strandBushBlossomMat = new T.MeshLambertMaterial({
    map: leafClusterBlossomTex,
    alphaTest: 0.42,
    vertexColors: true,
    side: T.DoubleSide,
  });
  applyLeafCanopyWindShader(strandBushBlossomMat, sharedUniforms, 'sci_glade_leaf_bush_blossom_v10', 0.05, 1.48, 0.56, true, sharedUniforms.uCanopySunBlossom);

  // Luminous pastel instance tints (multiply near-white leaf textures & exact Photo 4 vertex ramps!)
  const sageOakTints = ['#ffffff', '#f5fdec', '#edf9e6', '#fcfef4'];
  const goldenOliveTints = ['#fff8de', '#f9f2ca', '#fffbe6', '#f2f0ca'];
  const blossomTints = ['#ffffff', '#fcfef7', '#fffaf4', '#f8fcf4'];
  const pineTints = ['#f8fcf4', '#edf7ec', '#e5f2ea', '#f4faee'];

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

    const addInstanced = (geo, mat, items, tinted, label, receiveShadowFlag = false) => {
      if (!items.length || !geo) return null;
      if (chunked) {
        return addChunkedInstancedMeshes(T, parentGroup, items, geo, mat, `${namePrefix}_${label}`, {
          castShadow,
          receiveShadow: receiveShadowFlag,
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
      im.receiveShadow = receiveShadowFlag;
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
    const trunkReceiveShadow = castShadow;
    if (geos.oakTrunkB) {
      addInstanced(geos.oakTrunk, trunkMat, oaksSplitA, false, 'oak_trunks_a', trunkReceiveShadow);
      addInstanced(geos.oakTrunkB, trunkMat, oaksSplitB, false, 'oak_trunks_b', trunkReceiveShadow);
      addInstanced(geos.oakTrunk, trunkMat, blossoms, false, 'blossom_trunks', trunkReceiveShadow);
    } else {
      addInstanced(geos.oakTrunk, trunkMat, deciduous, false, 'deciduous_trunks', trunkReceiveShadow);
    }

    // receiveShadow = false on ALL tree leaf/bough crowns so dark muddy self-shadow stripes vanish!
    addInstanced(geos.oakCrown, oakLeafMat, oaksSplitA, true, 'oak_leaves_a', false);
    if (geos.oakCrownB) addInstanced(geos.oakCrownB, oakLeafMat, oaksSplitB, true, 'oak_leaves_b', false);
    addInstanced(geos.blossomCrown, blossomLeafMat, blossoms, true, 'blossom_leaves', false);
    addInstanced(geos.pineTrunk, trunkMat, pines, false, 'pine_trunks', trunkReceiveShadow);
    addInstanced(geos.pineCrown, pineBoughMat, pines, true, 'pine_boughs', false);
  };

  // =========================================================================
  // LAYER 10 · 28K 3D INDIVIDUAL GRASS BLADES (~168K BLADES!), BUSHES, LUPINES & BLOSSOMS
  // =========================================================================
  const rng10 = createRng(0x10f011a6);

  // 10A. Minecraft "Grassier Grass" High-Contrast Dense Multi-Species Meadow flush to all fences & cinema corners!
  const grassCandidates = [];
  const grassStep = 0.85;
  for (let z = 15.6; z <= 328.0; z += grassStep) {
    for (let x = 15.2; x <= WORLD_W - 23.2; x += grassStep) {
      const jx = x + (rng10() - 0.5) * 0.86;
      const jz = z + (rng10() - 0.5) * 0.86;
      if (!isAllowedGrassSpot(jx, jz)) continue;

      const patch = fbm2D(jx, jz, 0.032, 701);
      const heightPatch = fbm2D(jx + 19, jz - 31, 0.055, 913);
      const wallDist = nearWallOrFenceDist(jx, jz);
      const nearWall = wallDist < 4.5;
      const nearRiver = isInsideRiver(jx, jz, 4.6);
      const nearEdge =
        isRoadOrPlaza(jx, jz, 2.2) || isBuildingFootprint(jx, jz, 2.6) || isBeachOrSea(jx, jz, 8.2);
      const score = patch * 0.55 + rng10() * 0.55 + (nearWall ? 0.38 : 0) + (nearRiver ? 0.25 : 0) + (nearEdge ? 0.08 : 0);
      grassCandidates.push({ x: jx, z: jz, score, patch, heightPatch, nearWall, nearRiver, nearEdge, wallDist });
    }
  }

  grassCandidates.sort((a, b) => b.score - a.score);
  const TARGET_GRASS = 84000;
  const grassSpots = grassCandidates.slice(0, Math.min(TARGET_GRASS, grassCandidates.length));

  const grassMat = new T.MeshLambertMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  applyGrassWindShader(grassMat, sharedUniforms);

  const grassTints = ['#ffffff', '#f5fdea', '#edf8e0', '#fffef0', '#e8f5da', '#f7f8da', '#e4f3e2', '#fcfce6'];
  const grassBuckets = { short: [], med: [], tall: [], clover: [] };

  for (let i = 0; i < grassSpots.length; i++) {
    const sp = grassSpots[i];
    const r = rng10();
    let kind = 'short';
    if (sp.nearEdge && !sp.nearWall && !sp.nearRiver) {
      kind = r < 0.72 ? 'short' : r < 0.90 ? 'clover' : 'med';
    } else if (sp.nearWall || sp.nearRiver || sp.heightPatch > 0.62) {
      kind = r < 0.44 ? 'tall' : r < 0.78 ? 'med' : 'short';
    } else if (sp.heightPatch > 0.44) {
      kind = r < 0.42 ? 'med' : r < 0.72 ? 'short' : r < 0.88 ? 'clover' : 'tall';
    } else {
      kind = r < 0.52 ? 'short' : r < 0.74 ? 'clover' : r < 0.92 ? 'med' : 'tall';
    }

    const baseXZ = 0.88 + rng10() * 0.52;
    const wallBoost = sp.nearWall ? lerp(1.28, 1.0, clamp(sp.wallDist / 4.5, 0, 1)) : 1.0;
    const edgeTaper = sp.nearEdge && !sp.nearWall ? (0.48 + rng10() * 0.32) : 1.0;
    const scaleY = (0.76 + sp.patch * 0.46) * (0.82 + rng10() * 0.36) * wallBoost * edgeTaper;

    grassBuckets[kind].push({
      x: sp.x,
      z: sp.z,
      sx: baseXZ,
      sy: scaleY,
      rotY: rng10() * Math.PI * 2,
      tint: grassTints[Math.floor(rng10() * grassTints.length)],
    });
  }

  const grassGeos = {
    short:  makeGrassArchetypeGeo(T, 0x64a5501, 'short'),
    med:    makeGrassArchetypeGeo(T, 0x64a5502, 'med'),
    tall:   makeGrassArchetypeGeo(T, 0x64a5503, 'tall'),
    clover: makeGrassArchetypeGeo(T, 0x64a5504, 'clover'),
  };

  const detailCullList = [];
  const registerDetailCull = (meshes, maxDist) => {
    if (!meshes) return;
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      const bs = m.boundingSphere;
      if (bs) detailCullList.push({ mesh: m, cx: bs.center.x, cz: bs.center.z, maxDist: maxDist + bs.radius });
    }
  };

  for (const kind of ['short', 'med', 'tall', 'clover']) {
    if (!grassBuckets[kind].length) continue;
    const gMeshes = addChunkedInstancedMeshes(T, layer10_foliage, grassBuckets[kind], grassGeos[kind], grassMat, `meadow_grass_${kind}`, {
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
    registerDetailCull(gMeshes, 175);
  }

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
  // Extra bush seeds along CUSTOM_FENCES & perimeter fences for lush edge framing!
  for (let i = 0; i < CUSTOM_FENCES.length; i++) {
    const f = CUSTOM_FENCES[i];
    const len = Math.hypot(f.bx - f.ax, f.bz - f.az);
    const n = Math.max(3, Math.round(len / 8));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      bushSeeds.push({ x: lerp(f.ax, f.bx, t), z: lerp(f.az, f.bz, t) + 1.8, prio: 0.90 });
    }
  }
  for (let i = 0; i < 860; i++) {
    bushSeeds.push({
      x: 24 + rng10() * (WORLD_W - 48),
      z: 24 + rng10() * 296,
      prio: 0.42 + rng10() * 0.45,
    });
  }
  for (let i = 0; i < bushSeeds.length; i++) {
    bushSeeds[i].x += (rng10() - 0.5) * 1.4;
    bushSeeds[i].z += (rng10() - 0.5) * 1.4;
    bushSeeds[i].prio += rng10() * 0.14;
  }
  bushSeeds.sort((a, b) => b.prio - a.prio);

  const chosenBushes = [];
  for (let i = 0; i < bushSeeds.length && chosenBushes.length < 280; i++) {
    const cand = bushSeeds[i];
    if (!isValidBushSpot(cand.x, cand.z)) continue;
    let tooClose = false;
    for (let j = 0; j < chosenBushes.length; j++) {
      if (Math.hypot(cand.x - chosenBushes[j].x, cand.z - chosenBushes[j].z) < 2.65) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) chosenBushes.push(cand);
  }

  const strandBushGeos = [
    createStrandTuftBushGeo(T, 0xb05401, 0, false),
    createStrandTuftBushGeo(T, 0xb05402, 1, false),
    createStrandTuftBushGeo(T, 0xb05403, 2, false),
  ];
  const strandBushBlossomGeos = [
    createStrandTuftBushGeo(T, 0xb05401, 0, true),
    createStrandTuftBushGeo(T, 0xb05402, 1, true),
    createStrandTuftBushGeo(T, 0xb05403, 2, true),
  ];

  // Luminous pastel sunlit bush instance tints (keep vertex AO #4e824c -> #b5e078 vivid!)
  const bushPaletteGroups = [
    { name: 'sage',    blossom: false, tints: ['#ffffff', '#f4fded', '#edf8e6'] },
    { name: 'lime',    blossom: false, tints: ['#f8fde8', '#eef9e0', '#fcfeec'] },
    { name: 'mint',    blossom: false, tints: ['#edf9ee', '#e6f6e9', '#f2fbf2'] },
    { name: 'blossom', blossom: true,  tints: ['#ffffff', '#fffaf6', '#fafdf4'] },
  ];

  // Tight multi-bush organic clusters (3–6 sub-bushes per clump at 0.55..1.05u offsets!)
  const bushBuckets = [
    [[], [], []], // plain leaf variants 0,1,2
    [[], [], []], // white/coral blossom variants 0,1,2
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
        const off = 0.55 + rng10() * 0.50;
        sx = cb.x + Math.cos(ang) * off;
        sz = cb.z + Math.sin(ang) * off;
      }
      if (!isValidBushSpot(sx, sz)) continue;
      const variant = (i + k) % 3;
      const gIdx = rng10() < 0.60 ? baseGroupIdx : Math.floor(rng10() * bushPaletteGroups.length);
      const pal = bushPaletteGroups[gIdx];
      const baseS = k === 0 ? 1.42 + rng10() * 0.48 : 1.08 + rng10() * 0.52;
      const entry = {
        x: sx,
        z: sz,
        y: 0.0,
        sx: baseS * (0.94 + rng10() * 0.16),
        sy: baseS * (0.80 + rng10() * 0.36),
        sz: baseS * (0.94 + rng10() * 0.16),
        rotY: rng10() * Math.PI * 2,
        tint: pal.tints[Math.floor(rng10() * pal.tints.length)],
      };
      bushBuckets[pal.blossom ? 1 : 0][variant].push(entry);
    }
  }

  for (let bIdx = 0; bIdx < 2; bIdx++) {
    const mat = bIdx === 1 ? strandBushBlossomMat : strandBushMat;
    const geos = bIdx === 1 ? strandBushBlossomGeos : strandBushGeos;
    const tag = bIdx === 1 ? 'strand_bushes_blossom' : 'strand_bushes_leaf';
    for (let v = 0; v < 3; v++) {
      addChunkedInstancedMeshes(T, layer10_foliage, bushBuckets[bIdx][v], geos[v], mat, `${tag}_v${v}`, {
        castShadow: false,
        receiveShadow: false,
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

  // 10C. Tall Purple / Lilac Lupine Flower Spires & Nestled White / Coral Blossoms!
  const lupinePalettes = [
    new T.Color('#6f52d6'), // vivid iris-purple lupine (Photo 4!)
    new T.Color('#8c6be8'), // bright lilac-violet
    new T.Color('#b698f8'), // soft sunlit lavender
    new T.Color('#7f60e2'), // vibrant periwinkle
    new T.Color('#ccb6fa'), // creamy pastel lilac
  ];
  const blossomPalettes = [
    new T.Color('#fffdf8'), // crisp ivory-white blossom
    new T.Color('#f4f9f0'), // pale mint-white blossom
    new T.Color('#f27a66'), // vibrant coral wildflower
    new T.Color('#f69a7c'), // soft salmon-coral
    new T.Color('#f9b99c'), // warm peach-coral
  ];
  const lupineSpots = [];
  const lupineHash = createSpatialHash(2.4);
  const blossomSpots = [];
  const blossomHash = createSpatialHash(2.0);

  const tryAddLupine = (lx, lz, scaleMin = 0.84, scaleMax = 1.28) => {
    if (!isAllowedGrassSpot(lx, lz)) return false;
    if (isGarageRaceRoad(lx, lz, 0.4) || isInsideRiver(lx, lz, 1.8) || isInsideLagoon(lx, lz, 3.0)) return false;
    if (isCabinPaddock(lx, lz, 0.6) || isHomesteadFarmLane(lx, lz, 0.6)) return false;
    if (isRoadOrPlaza(lx, lz, 1.4) || isBuildingFootprint(lx, lz, 1.9) || isWallFootprint(lx, lz, 1.0)) {
      return false;
    }
    if (lupineHash.hasNeighborWithin(lx, lz, 1.05)) return false;
    lupineHash.add(lx, lz);
    const s = scaleMin + rng10() * (scaleMax - scaleMin);
    lupineSpots.push({
      x: lx,
      z: lz,
      s,
      sy: s * (0.94 + rng10() * 0.24),
      rotY: rng10() * Math.PI * 2,
      colIdx: Math.floor(rng10() * lupinePalettes.length),
    });
    return true;
  };

  const tryAddBlossom = (bx, bz, scaleMin = 0.82, scaleMax = 1.32) => {
    if (!isAllowedGrassSpot(bx, bz)) return false;
    if (isGarageRaceRoad(bx, bz, 0.4) || isInsideRiver(bx, bz, 1.8) || isInsideLagoon(bx, bz, 3.0)) return false;
    if (isCabinPaddock(bx, bz, 0.6) || isHomesteadFarmLane(bx, bz, 0.6)) return false;
    if (isRoadOrPlaza(bx, bz, 1.3) || isBuildingFootprint(bx, bz, 1.8) || isWallFootprint(bx, bz, 0.9)) {
      return false;
    }
    if (blossomHash.hasNeighborWithin(bx, bz, 0.95)) return false;
    blossomHash.add(bx, bz);
    const s = scaleMin + rng10() * (scaleMax - scaleMin);
    blossomSpots.push({
      x: bx,
      z: bz,
      s,
      sy: s * (0.88 + rng10() * 0.26),
      rotY: rng10() * Math.PI * 2,
      colIdx: Math.floor(rng10() * blossomPalettes.length),
    });
    return true;
  };

  // Nestled lupine spikes & white/coral blossoms hugging every leafy bush!
  for (let i = 0; i < chosenBushes.length; i++) {
    const cb = chosenBushes[i];
    for (let k = 0; k < 3; k++) {
      const ang = rng10() * Math.PI * 2;
      const dist = 0.42 + rng10() * 1.45;
      tryAddLupine(cb.x + Math.cos(ang) * dist, cb.z + Math.sin(ang) * dist, 0.92, 1.36);
    }
    for (let k = 0; k < 3; k++) {
      const ang = rng10() * Math.PI * 2;
      const dist = 0.65 + rng10() * 1.85;
      tryAddBlossom(cb.x + Math.cos(ang) * dist, cb.z + Math.sin(ang) * dist, 0.85, 1.34);
    }
  }
  // Along ALL stone walls, fences & outcrops
  for (let i = 0; i < WALLS.length; i++) {
    const w = WALLS[i];
    const perimCount = Math.max(4, Math.round((w.w + w.d) * 0.44));
    for (let k = 0; k < perimCount; k++) {
      const side = k % 4;
      let lx = w.x;
      let lz = w.z;
      if (side === 0) { lx += (rng10() - 0.5) * (w.w + 2); lz -= w.d * 0.5 + 1.5 + rng10() * 1.2; }
      else if (side === 1) { lx += (rng10() - 0.5) * (w.w + 2); lz += w.d * 0.5 + 1.5 + rng10() * 1.2; }
      else if (side === 2) { lx -= w.w * 0.5 + 1.5 + rng10() * 1.2; lz += (rng10() - 0.5) * (w.d + 2); }
      else { lx += w.w * 0.5 + 1.5 + rng10() * 1.2; lz += (rng10() - 0.5) * (w.d + 2); }
      tryAddLupine(lx, lz, 0.86, 1.28);
      tryAddBlossom(lx + (rng10() - 0.5) * 1.4, lz + (rng10() - 0.5) * 1.4, 0.82, 1.25);
    }
  }
  // Around circular plaza stone ring wall
  for (let k = 0; k < 30; k++) {
    const ang = (k / 30) * Math.PI * 2 + (rng10() - 0.5) * 0.1;
    if (isPlazaWallGap(ang)) continue;
    const px = PLAZA.x + Math.cos(ang) * (PLAZA_WALL_R + 1.8 + rng10() * 1.4);
    const pz = PLAZA.z + Math.sin(ang) * (PLAZA_WALL_R + 1.8 + rng10() * 1.4);
    tryAddLupine(px, pz, 0.88, 1.26);
    tryAddBlossom(px + (rng10() - 0.5) * 1.6, pz + (rng10() - 0.5) * 1.6, 0.82, 1.26);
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
  const petalPalettes = ['#fffdf5', '#f8ece2', '#f49a80', '#e5d4f8', '#f27c68', '#f7dce0'];
  const petalPositions = [];
  const pushPetalsAround = (cx, cz, count, minR, maxR) => {
    for (let k = 0; k < count; k++) {
      const a = rng10() * Math.PI * 2;
      const d = minR + Math.sqrt(rng10()) * (maxR - minR);
      const px = cx + Math.cos(a) * d;
      const pz = cz + Math.sin(a) * d;
      if (!isInsidePlayableMeadow(px, pz)) continue;
      if (isGarageRaceRoad(px, pz, 0.2) || isInsideRiver(px, pz, 1.8) || isInsideLagoon(px, pz, 2.5)) continue;
      if (isCabinPaddock(px, pz, 0.4) || isHomesteadFarmLane(px, pz, 0.4)) continue;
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
    const pMeshes = addChunkedInstancedMeshes(T, layer10_foliage, petalPositions, petalGeo, petalMat, 'fallen_ground_petals', {
      castShadow: false,
      receiveShadow: false,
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
    registerDetailCull(pMeshes, 140);
  }

  // =========================================================================
  // LAYER 11 · DENSE BORDER FOREST (~1,260+ TREES), SHRUBS, BOULDERS & HILLS
  // =========================================================================
  const rng11 = createRng(0x11b04de4);
  layer11_borderForest.add(buildBackdropHills(T));

  const innerBorderTrees = [];
  const outerBorderTrees = [];
  const borderHash = createSpatialHash(7.5);
  const MAX_BORDER_TREES = 2750;

  function isWaterfallFrameOpen(x, z) {
    // Keep extended Grey Cliff ridge + Waterfall + 4-lobe Lagoon open (x: 98..190, z: 7..52)
    // Dense forest & mountains fill directly behind the cliff (z < 7)!
    if (x >= 98 && x <= 190 && z >= 7 && z <= 52) return true;
    return false;
  }

  function isInnerForestBelt(x, z) {
    if (isWaterfallFrameOpen(x, z)) return false;
    if (isGarageRaceRoad(x, z, 2.5)) return false; // clean tunnel gap for South-then-East garage road!
    if (isInsideRiver(x, z, 2.2)) return false;
    if (isInsideLagoon(x, z, 4.0)) return false;
    if (x > 498 && z > 214) return false;
    if (x > 180 && z >= coastZ(x) - 4.0) return false;
    if (isWallFootprint(x, z, 1.5) || isRoadOrPlaza(x, z, 2.0) || isBuildingFootprint(x, z, 2.4)) {
      return false;
    }
    if (z >= coastZ(x) - 4.8) return false;

    // STRICT FENCE RULE: ZERO border trees INSIDE the perimeter fence; West forest connects directly down to SW beach!
    const inNorth = z >= -24.0 && z <= 14.6 && x >= -24.0 && x <= 536.0;
    const inWest  = x >= -24.0 && x <= 14.6 && z >= -24.0 && z <= coastZ(x) - 4.8;
    const inEast  = x >= 499.6 && x <= 536.0 && z >= -24.0 && z <= 214.0;
    return inNorth || inWest || inEast;
  }

  function isOuterForestBelt(x, z) {
    if (isWaterfallFrameOpen(x, z)) return false;
    if (isGarageRaceRoad(x, z, 2.5)) return false;
    if (isInsideRiver(x, z, 2.2)) return false;
    if (isInsideLagoon(x, z, 4.0)) return false;
    if (x > 480 && z > 212) return false;
    if (z > coastZ(x) - 7.5) return false;

    const outsideInner =
      z < -22.0 ||
      x < -22.0 ||
      (x > 534.0 && z <= 212.0);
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

  // Tier 1: Teeming tight wall of trees RIGHT OUTSIDE the fence (4.0u spacing, capped at 1550 so Tier 2 fills richly!)
  for (let z = -23.0; z <= 355.0; z += 4.0) {
    for (let x = -23.0; x <= 535.0; x += 4.0) {
      if (x > 14.6 && x < 499.6 && z > 14.6 && z < 335.6) continue;
      if (innerBorderTrees.length >= 1550) break;
      const jx = x + (rng11() - 0.5) * 2.6;
      const jz = z + (rng11() - 0.5) * 2.6;
      if (!isInnerForestBelt(jx, jz)) continue;
      if (borderHash.hasNeighborWithin(jx, jz, 3.7)) continue;
      borderHash.add(jx, jz);
      const hy = Math.max(0, backdropHillHeight(jx, jz) - 0.2);
      innerBorderTrees.push(makeForestTree(jx, hy, jz, 0.94, 1.38));
    }
  }

  // Tier 2: Dense mid forest ring wrapping behind inner border (~5.4 spacing -> continuous canopy sea!)
  for (let z = -62.0; z <= 350.0; z += 5.4) {
    for (let x = -64.0; x <= 576.0; x += 5.4) {
      if (x >= -22.0 && x <= 534.0 && z >= -22.0 && z <= 350.0) continue;
      if (totalBorder() >= MAX_BORDER_TREES - 250) break;
      const jx = x + (rng11() - 0.5) * 3.8;
      const jz = z + (rng11() - 0.5) * 3.8;
      if (!isOuterForestBelt(jx, jz)) continue;
      if (borderHash.hasNeighborWithin(jx, jz, 4.8)) continue;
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

  // Guarantee lush 1,240+ density along N/W/E flanks (ZERO trees in southern sea!)
  for (let attempt = 0; attempt < 2400 && totalBorder() < 1260; attempt++) {
    const band = attempt % 3;
    let bx = 0;
    let bz = 0;
    if (band === 0) { bx = -58 + rng11() * 636; bz = -58 + rng11() * 72; }
    else if (band === 1) { bx = -56 + rng11() * 70; bz = 20 + rng11() * 282; }
    else { bx = 496 + rng11() * 82; bz = 20 + rng11() * 190; }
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
    false,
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
    const band = i % 3;
    let sx = 0;
    let sz = 0;
    if (band === 0) { sx = 4 + rng11() * 512; sz = -4 + rng11() * 18.0; }
    else if (band === 1) { sx = -4 + rng11() * 18.0; sz = 16 + rng11() * 284; }
    else { sx = 500 + rng11() * 20; sz = 16 + rng11() * 194; }
    if (isWaterfallFrameOpen(sx, sz)) continue;
    if (isGarageRaceRoad(sx, sz, 1.0)) continue;
    if (isInsideRiver(sx, sz, 1.8)) continue;
    if (isInsideLagoon(sx, sz, 3.6)) continue;
    if (isCabinPaddock(sx, sz, 1.2)) continue;
    if (isHomesteadFarmLane(sx, sz, 1.2)) continue;
    if (sx > 494 && sz > 214) continue;
    if (sz >= coastZ(sx) - 6.0) continue;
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
    const geos = bIdx === 1 ? strandBushBlossomGeos : strandBushGeos;
    const tag = bIdx === 1 ? 'layer11_border_strand_blossom' : 'layer11_border_strand_leaf';
    for (let v = 0; v < 3; v++) {
      addChunkedInstancedMeshes(T, layer11_borderForest, borderShrubBuckets[bIdx][v], geos[v], mat, `${tag}_v${v}`, {
        castShadow: false,
        receiveShadow: false,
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

  // --- Left-Only Coastal Trees up to the End of Dev Sinema (x: -14 .. 68) in Our Exact Tiny Glade Tree Theme! ---
  {
    const leftCoastTrees = [];
    for (let px = -12; px <= 68; px += 9.2) {
      const jx = px + (rng11() - 0.5) * 3.0;
      if (jx > 68) continue;
      const cz = coastZ(jx);
      const jz = cz - (4.6 + rng11() * 3.8);
      if (isRoadOrPlaza(jx, jz, 3.2)) continue;
      if (isInsideRiver(jx, jz, 4.0)) continue;
      if (isBuildingFootprint(jx, jz, 2.2)) continue;
      const kind = rng11() < 0.32 ? 'blossom' : rng11() < 0.65 ? 'oakOlive' : 'oakSage';
      const s = 0.80 + rng11() * 0.28;
      leftCoastTrees.push({
        x: jx,
        y: 0,
        z: jz,
        kind,
        sx: s,
        sy: s * (0.94 + rng11() * 0.14),
        sz: s,
        rotY: rng11() * Math.PI * 2,
        tiltX: -0.04 + (rng11() - 0.5) * 0.04,
        tiltZ: -0.06 + (rng11() - 0.5) * 0.05,
        tint: pickTreeTint(kind, rng11),
      });
    }
    if (leftCoastTrees.length > 0) {
      buildTreeInstancedSet(
        layer11_borderForest,
        leftCoastTrees,
        {
          oakTrunk: heroOakSkelA.trunkGeo,
          oakTrunkB: heroOakSkelB.trunkGeo,
          oakCrown: heroOakCrownA,
          oakCrownB: heroOakCrownB,
          blossomCrown: heroBlossomCrown,
          pineTrunk: heroPineSkel.trunkGeo,
          pineCrown: heroPineCrown,
        },
        'layer11_left_coast_trees',
        true,
        false
      );
    }
  }

  // Mossy Boulders framing waterfall flanks & perimeter rim (+ lupine flower spires beside boulders!)
  const boulderGeo = createMossyBoulderGeo(T);
  const borderBoulders = [];
  const addBoulder = (x, z, sMin = 0.88, sMax = 1.78) => {
    if (x > 494 && z > 214) return;
    if (isGarageRaceRoad(x, z, 1.2)) return;
    if (isInsideRiver(x, z, 1.8)) return;
    if (isInsideLagoon(x, z, 3.8)) return;
    if (isCabinPaddock(x, z, 1.0)) return;
    if (isHomesteadFarmLane(x, z, 1.0)) return;
    if (z >= coastZ(x) - 6.0) return;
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
    const band = i % 3;
    let bx = 0;
    let bz = 0;
    if (band === 0) { bx = 8 + rng11() * 504; bz = 14 + rng11() * 11.5; }
    else if (band === 1) { bx = 14 + rng11() * 11.5; bz = 18 + rng11() * 280; }
    else { bx = 496 + rng11() * 12; bz = 18 + rng11() * 192; }
    if (isWaterfallFrameOpen(bx, bz)) continue;
    addBoulder(bx, bz, 0.85, 1.82);
  }

  if (borderBoulders.length > 0) {
    const boulderIM = new T.InstancedMesh(boulderGeo, boulderMat, borderBoulders.length);
    boulderIM.name = 'layer11_mossy_boulders';
    boulderIM.castShadow = false;
    boulderIM.receiveShadow = false;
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
    applyLupineWindShader(lupineMat, sharedUniforms, 1.85, 'sci_glade_lupine_wind_v4');

    const lupMeshes = addChunkedInstancedMeshes(T, layer10_foliage, lupineSpots, lupineGeo, lupineMat, 'lupine_flower_spires', {
      castShadow: false,
      receiveShadow: false,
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
    registerDetailCull(lupMeshes, 165);
  }

  // Build nestled White & Coral Wildflower Blossom Clumps across 6×4 chunks!
  if (blossomSpots.length > 0) {
    const blossomGeo = createWildflowerBlossomClumpGeo(T);
    const blossomMat = new T.MeshLambertMaterial({
      vertexColors: true,
      side: T.DoubleSide,
    });
    applyLupineWindShader(blossomMat, sharedUniforms, 0.85, 'sci_glade_blossom_wind_v4');

    const blosMeshes = addChunkedInstancedMeshes(T, layer10_foliage, blossomSpots, blossomGeo, blossomMat, 'wildflower_blossom_clumps', {
      castShadow: false,
      receiveShadow: false,
      windPad: 0.7,
      buildGeoForChunk(chunkItems) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', blossomGeo.attributes.position);
        g.setAttribute('normal', blossomGeo.attributes.normal);
        g.setAttribute('color', blossomGeo.attributes.color);
        g.setAttribute('aPetalMask', blossomGeo.attributes.aPetalMask);
        if (blossomGeo.index) g.setIndex(blossomGeo.index);
        const fColors = new Float32Array(chunkItems.length * 3);
        for (let i = 0; i < chunkItems.length; i++) {
          const c = blossomPalettes[chunkItems[i].colIdx];
          fColors[i * 3] = c.r;
          fColors[i * 3 + 1] = c.g;
          fColors[i * 3 + 2] = c.b;
        }
        g.setAttribute('aFloretColor', new T.InstancedBufferAttribute(fColors, 3));
        if (blossomGeo.boundingSphere) g.boundingSphere = blossomGeo.boundingSphere.clone();
        else g.computeBoundingSphere();
        return g;
      },
      getMatrix(it, d) {
        d.position.set(it.x, 0.0, it.z);
        d.rotation.set(0, it.rotY, 0);
        d.scale.set(it.s, it.sy, it.s);
      },
    });
    registerDetailCull(blosMeshes, 165);
  }

  // Build abundant single-stem 3D meadow flowers (daisy, poppy, bell — ~4,200 instanced blooms!)
  {
    const sRng = createRng(0x51a7f0e9);
    const stemGeo = new T.CylinderGeometry(0.025, 0.036, 0.62, 4);
    stemGeo.translate(0, 0.31, 0);
    const petalGeo = new T.OctahedronGeometry(0.18, 0);
    petalGeo.scale(1.15, 0.42, 1.15);
    petalGeo.translate(0, 0.66, 0);
    const stemCol = new T.Color('#4d8540');
    const sParts = [];
    const paintC = (g, col) => {
      const cnt = g.attributes.position.count;
      const arr = new Float32Array(cnt * 3);
      for (let i = 0; i < cnt; i++) { arr[i * 3] = col.r; arr[i * 3 + 1] = col.g; arr[i * 3 + 2] = col.b; }
      g.setAttribute('color', new T.BufferAttribute(arr, 3));
      return g;
    };
    const daisyHead = new T.Color('#ffffff');
    sParts.push(paintC(stemGeo.clone(), stemCol), paintC(petalGeo.clone(), daisyHead));
    const singleFlowerGeo = mergeIndexedGeometries(T, sParts);
    const singleFlowerMat = new T.MeshLambertMaterial({ vertexColors: true });

    const FLOWER_TARGET = 4200;
    const fSpots = [];
    for (let i = 0; i < FLOWER_TARGET * 3 && fSpots.length < FLOWER_TARGET; i++) {
      const fx = 19 + sRng() * (WORLD_W - 38);
      const fz = 22 + sRng() * (WORLD_H - 42);
      if (isBeachOrSea(fx, fz, 12)) continue;
      if (isRoadOrPlaza(fx, fz, 0.8)) continue;
      if (isBuildingFootprint(fx, fz, 0.6)) continue;
      fSpots.push({ x: fx, z: fz, s: 0.78 + sRng() * 0.65, rotY: sRng() * Math.PI * 2, ci: i % 5 });
    }
    const fPalette = [
      new T.Color('#fffdf4'), // white daisy
      new T.Color('#f45b69'), // crimson poppy
      new T.Color('#9f7aea'), // bellflower lavender
      new T.Color('#ffd166'), // sunny buttercup
      new T.Color('#ff9ebb'), // soft wild rose
    ];
    if (fSpots.length > 0) {
      const fInst = new T.InstancedMesh(singleFlowerGeo, singleFlowerMat, fSpots.length);
      fInst.name = 'single_stem_meadow_flowers';
      fInst.castShadow = false;
      fInst.receiveShadow = false;
      const fd = new T.Object3D();
      for (let i = 0; i < fSpots.length; i++) {
        const sp = fSpots[i];
        fd.position.set(sp.x, 0.02, sp.z);
        fd.rotation.set(0, sp.rotY, 0);
        fd.scale.set(sp.s, sp.s * (0.85 + (i % 3) * 0.14), sp.s);
        fd.updateMatrix();
        fInst.setMatrixAt(i, fd.matrix);
        fInst.setColorAt(i, fPalette[sp.ci]);
      }
      fInst.instanceMatrix.needsUpdate = true;
      if (fInst.instanceColor) fInst.instanceColor.needsUpdate = true;
      layer10_foliage.add(fInst);
    }
  }

  // =========================================================================
  // LAYER 12 · WIND RIBBONS, POLLEN/FIREFLIES, CLOUD SHADOWS, SNOW, AURORA & RAIN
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

  // 12C. Subtle Airy Cloud Shadows across 520×340 world (y = 0.03, opacity <= 0.035 — zero farm stripes!)
  const cloudShadowTex = makeCloudShadowTex(T, smokeTex);
  const cloudShadows = [];
  const cloudSpecs = [
    { x: 70,  z: 86,  w: 145, d: 92, speed: 2.8, baseOp: 0.032 },
    { x: 245, z: 162, w: 168, d: 102, speed: 2.3, baseOp: 0.029 },
    { x: 405, z: 98,  w: 142, d: 88, speed: 3.1, baseOp: 0.031 },
    { x: 145, z: 268, w: 155, d: 95, speed: 2.6, baseOp: 0.027 },
    { x: 350, z: 220, w: 138, d: 84, speed: 2.4, baseOp: 0.026 },
  ];
  const cloudPlaneGeo = new T.PlaneGeometry(1, 1);
  cloudPlaneGeo.rotateX(-Math.PI * 0.5);

  for (let i = 0; i < cloudSpecs.length; i++) {
    const cs = cloudSpecs[i];
    const cMat = new T.MeshBasicMaterial({
      map: cloudShadowTex,
      color: '#294a4a',
      transparent: true,
      opacity: cs.baseOp,
      depthWrite: false,
    });
    const cMesh = new T.Mesh(cloudPlaneGeo, cMat);
    cMesh.name = `cloud_shadow_${i}`;
    cMesh.position.set(cs.x, 0.03, cs.z);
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

  // 12E. Winter Swirling Snowflakes (420 soft floating 3D snow crystals!)
  const SNOW_COUNT = 420;
  const snowGeo = new T.OctahedronGeometry(0.24, 0);
  const snowMat = new T.MeshBasicMaterial({
    color: '#f4f9ff',
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const snowMesh = new T.InstancedMesh(snowGeo, snowMat, SNOW_COUNT);
  snowMesh.name = 'winter_snowflakes';
  snowMesh.visible = false;
  snowMesh.frustumCulled = false;
  snowMesh.renderOrder = 19;
  layer12_weatherWind.add(snowMesh);

  const snowDrops = [];
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowDrops.push({
      x: rng12() * WORLD_W,
      y: 0.8 + rng12() * 44.0,
      z: rng12() * WORLD_H,
      speed: 4.5 + rng12() * 4.2,
      sway: rng12() * Math.PI * 2,
      sc: 0.65 + rng12() * 0.85,
    });
  }

  // 12F. Rare Winter-Night Aurora Borealis (`🌌 Kuzey Işıkları`) — 3 luminous waving sky ribbons!
  const auroraGroup = new T.Group();
  auroraGroup.name = 'winter_aurora_borealis';
  auroraGroup.visible = false;
  const auroraRibbons = [];
  const auroraSpecs = [
    { z: -12, y: 24, w: 620, h: 32, cA: '#34d399', cB: '#38bdf8', phase: 0.0 },
    { z: -34, y: 36, w: 680, h: 42, cA: '#a78bfa', cB: '#2dd4bf', phase: 2.1 },
    { z: -64, y: 54, w: 720, h: 52, cA: '#5eead4', cB: '#c084fc', phase: 4.2 },
  ];
  for (const as of auroraSpecs) {
    const aGeo = new T.PlaneGeometry(as.w, as.h, 36, 1);
    const aMat = new T.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uColorA: { value: new T.Color(as.cA) },
        uColorB: { value: new T.Color(as.cB) },
        uPhase: { value: as.phase },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          float wave = sin(p.x * 0.016 + uTime * 0.65 + uPhase) * 14.0
                     + cos(p.x * 0.031 - uTime * 0.42 + uPhase) * 6.5;
          p.z += wave;
          p.y += sin(p.x * 0.011 + uTime * 0.35 + uPhase) * 5.0 * uv.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uOpacity;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uPhase;
        varying vec2 vUv;
        void main() {
          float vert = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.32, 1.0, vUv.y));
          float edge = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
          float shimmer = 0.65 + 0.35 * sin(vUv.x * 26.0 + uTime * 1.1 + uPhase);
          vec3 col = mix(uColorA, uColorB, smoothstep(0.1, 0.85, vUv.y) * 0.8 + 0.2 * sin(vUv.x * 6.0 + uTime * 0.4));
          gl_FragColor = vec4(col, vert * edge * shimmer * uOpacity);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
    });
    const rMesh = new T.Mesh(aGeo, aMat);
    rMesh.position.set(WORLD_W * 0.5, as.y, as.z);
    rMesh.frustumCulled = false;
    auroraGroup.add(rMesh);
    auroraRibbons.push({ mesh: rMesh, mat: aMat });
  }
  layer12_weatherWind.add(auroraGroup);

  // 12G. Item 16 — Catmull-Rom 3D Spline Animated Bird Flocks (Coastal Seagulls & Meadow Swallows!)
  const splineFlockGroup = new T.Group();
  splineFlockGroup.name = 'spline_animated_bird_flocks';
  const birdMatWhite = new T.MeshLambertMaterial({ color: '#f8fafc', side: T.DoubleSide });
  const birdMatTip = new T.MeshLambertMaterial({ color: '#475569', side: T.DoubleSide });
  const birdWingGeo = new T.PlaneGeometry(0.92, 0.34);
  birdWingGeo.translate(0.46, 0, 0);
  const birdBodyGeo = new T.ConeGeometry(0.14, 0.85, 5);
  birdBodyGeo.rotateX(Math.PI * 0.5);

  const birdSplines = [
    // Harbor & Pier coastal seagull loop
    new T.CatmullRomCurve3([
      new T.Vector3(295, 19, 255),
      new T.Vector3(352, 23, 282),
      new T.Vector3(410, 21, 260),
      new T.Vector3(382, 25, 224),
      new T.Vector3(325, 22, 228),
    ], true),
    // Central Plaza & Townhall Clocktower swallow loop
    new T.CatmullRomCurve3([
      new T.Vector3(228, 22, 118),
      new T.Vector3(264, 26, 72),
      new T.Vector3(296, 23, 116),
      new T.Vector3(276, 19, 166),
      new T.Vector3(236, 20, 156),
    ], true),
    // Healing Waterfall Lagoon & Homestead meadow loop
    new T.CatmullRomCurve3([
      new T.Vector3(128, 18, 48),
      new T.Vector3(168, 24, 28),
      new T.Vector3(204, 20, 56),
      new T.Vector3(166, 17, 82),
    ], true),
  ];

  const splineBirds = [];
  for (let sIdx = 0; sIdx < birdSplines.length; sIdx++) {
    const curve = birdSplines[sIdx];
    const count = sIdx === 0 ? 5 : 4;
    for (let b = 0; b < count; b++) {
      const bg = new T.Group();
      const body = new T.Mesh(birdBodyGeo, sIdx === 0 ? birdMatWhite : birdMatTip);
      const wingL = new T.Group();
      const wingR = new T.Group();
      const wMeshL = new T.Mesh(birdWingGeo, birdMatWhite);
      wMeshL.rotation.x = Math.PI * 0.5;
      wMeshL.scale.x = -1;
      const wMeshR = new T.Mesh(birdWingGeo, birdMatWhite);
      wMeshR.rotation.x = Math.PI * 0.5;
      wingL.add(wMeshL);
      wingR.add(wMeshR);
      bg.add(body, wingL, wingR);
      const sc = sIdx === 0 ? 1.15 : 0.85;
      bg.scale.setScalar(sc);
      splineFlockGroup.add(bg);
      splineBirds.push({
        group: bg,
        wingL,
        wingR,
        curve,
        uOffset: b / count + rng12() * 0.08,
        speed: (sIdx === 0 ? 0.028 : 0.036) * (0.9 + rng12() * 0.22),
        flapSpeed: (sIdx === 0 ? 6.8 : 9.4) + rng12() * 1.5,
        phase: rng12() * Math.PI * 2,
        radialOff: (b - count * 0.5) * 1.4,
      });
    }
  }
  layer12_weatherWind.add(splineFlockGroup);
  const _birdPt = new T.Vector3();
  const _birdTan = new T.Vector3();
  const _birdNextTan = new T.Vector3();

  // =========================================================================
  // FRAME UPDATE LOOP
  // =========================================================================
  let smoothWind = 1.0;
  let rainMix = 0.0;
  let nightMix = 0.0;
  let sunsetMix = 0.0;
  let snowMixVal = 0.0;
  let autumnMixVal = 0.0;
  let auroraMixVal = 0.0;

  const ribbonTintSunny = new T.Color('#ffffff');
  const ribbonTintSunset = new T.Color('#ffe2be');
  const ribbonTintNight = new T.Color('#c8deff');
  const ribbonTintRain = new T.Color('#d4e4f4');
  const workColor = new T.Color();

  let weatherFrame = 0;
  function update(time = 0, dt = 0.016, opts = {}) {
    weatherFrame++;
    const safeDt = Math.min(0.1, Math.max(0.0001, dt || 0.016));
    const weather = opts.weather || 'sunny';
    const isRain = Boolean(opts.isRain || weather === 'rain');
    const isNight = Boolean(opts.isNight || weather === 'night');
    const isSunset = Boolean(opts.isSunset || weather === 'sunset');
    const targetSnow = clamp(Number(opts.snowMix ?? (opts.season === 'winter' ? 1 : 0)) || 0, 0, 1);
    const targetAutumn = clamp(Number(opts.autumnMix ?? (opts.season === 'autumn' ? 1 : 0)) || 0, 0, 1);
    const targetAurora = Boolean(opts.auroraActive) ? 1.0 : 0.0;
    const rawWind = typeof opts.windStrength === 'number' ? opts.windStrength : 1.0;
    const px = typeof opts.playerPos?.x === 'number' ? opts.playerPos.x : -999;
    const pz = typeof opts.playerPos?.z === 'number' ? opts.playerPos.z : -999;

    // Fast distance-cull off-screen grass/flower/petal chunks every 4th frame (~70% fewer draw calls!)
    if (px > -500 && (weatherFrame & 3) === 0) {
      for (let i = 0; i < detailCullList.length; i++) {
        const dc = detailCullList[i];
        dc.mesh.visible = Math.hypot(dc.cx - px, dc.cz - pz) <= dc.maxDist;
      }
    }

    const weatherWindMult = isRain ? 1.35 : isNight ? 0.76 : 1.0;
    const targetWind = Math.max(0.15, rawWind * weatherWindMult);
    const blendRate = 1.0 - Math.exp(-safeDt * 2.8);

    smoothWind += (targetWind - smoothWind) * blendRate;
    rainMix += ((isRain ? 1.0 : 0.0) - rainMix) * blendRate;
    nightMix += ((isNight ? 1.0 : 0.0) - nightMix) * blendRate;
    sunsetMix += ((isSunset ? 1.0 : 0.0) - sunsetMix) * blendRate;
    snowMixVal += (targetSnow - snowMixVal) * blendRate;
    autumnMixVal += (targetAutumn - autumnMixVal) * blendRate;
    auroraMixVal += (targetAurora - auroraMixVal) * (1.0 - Math.exp(-safeDt * 1.4));

    sharedUniforms.uTime.value = time;
    sharedUniforms.uWindStrength.value = smoothWind;
    sharedUniforms.uPlayerPos.value.set(px, pz);
    sharedUniforms.uSeasonSnow.value = snowMixVal;
    sharedUniforms.uSeasonAutumn.value = autumnMixVal;
    sharedUniforms.uBreakdownStage.value = Number(opts.breakdownStage) || 0;
    if (opts.sunDir && opts.sunDir.isVector3) {
      sharedUniforms.uSunDir.value.copy(opts.sunDir).normalize();
    }
    // Warm golden-coral SSS at sunset, cool moonlight SSS at night, vibrant lime-gold SSS by day
    sharedUniforms.uSssCol.value.setRGB(
      0.82 + sunsetMix * 0.18 - nightMix * 0.55,
      0.95 - sunsetMix * 0.32 - nightMix * 0.52,
      0.45 - sunsetMix * 0.18 + nightMix * 0.25
    );
    sharedUniforms.uSunShimmer.value =
      1.0 * (1.0 - rainMix * 0.68 - nightMix * 0.8) + sunsetMix * 0.28;
    sharedUniforms.uCanopyBounceCol.value
      .copy(baseBounceCol)
      .lerp(sunsetBounceCol, sunsetMix)
      .lerp(rainBounceCol, rainMix)
      .lerp(nightBounceCol, nightMix);
    sharedUniforms.uCanopySunSage.value
      .copy(baseSunSageCol)
      .lerp(sunsetSunCol, sunsetMix)
      .lerp(rainSunCol, rainMix)
      .lerp(nightSunCol, nightMix);
    sharedUniforms.uCanopySunBlossom.value
      .copy(baseSunBlossomCol)
      .lerp(sunsetSunCol, sunsetMix)
      .lerp(rainSunCol, rainMix)
      .lerp(nightSunCol, nightMix);

    // 12A. Animate sweeping Tiny Glade wind ribbons (distance-culled & throttled to 30Hz!)
    if ((weatherFrame & 1) === 0) {
      workColor
        .copy(ribbonTintSunny)
        .lerp(ribbonTintSunset, sunsetMix)
        .lerp(ribbonTintNight, nightMix)
        .lerp(ribbonTintRain, rainMix);

      for (let r = 0; r < windRibbons.length; r++) {
        const rb = windRibbons[r];
        if (pz > -500 && Math.abs(rb.baseZ - pz) > 145) {
          rb.mesh.visible = false;
          continue;
        }
        rb.mesh.visible = true;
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
    }

    // 12B. Drifting Pollen / Petals -> Golden Fireflies at night (throttled to odd frames!)
    const wantAdditive = nightMix > 0.45;
    const targetBlending = wantAdditive ? T.AdditiveBlending : T.NormalBlending;
    if (particleMat.blending !== targetBlending) {
      particleMat.blending = targetBlending;
      particleMat.needsUpdate = true;
    }
    particleMat.size = 1.25 + nightMix * 0.65;
    particleMat.opacity = (0.76 + nightMix * 0.2) * (1.0 - rainMix * 0.72);

    if ((weatherFrame & 1) === 1) {
      const pDt = safeDt * 2.0;
      const pPosAttr = particleGeo.attributes.position;
      const pColAttr = particleGeo.attributes.color;
      const driftScale = (1.0 - nightMix * 0.68) * (0.65 + 0.45 * smoothWind);

      for (let i = 0; i < PARTICLE_COUNT; i++) {
        const pm = particleMeta[i];
        pm.x += pm.vx * driftScale * pDt + Math.sin(time * 1.3 + pm.phase) * 0.35 * nightMix * pDt;
        pm.z += pm.vz * driftScale * pDt + Math.cos(time * 1.1 + pm.phase) * 0.45 * smoothWind * pDt;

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
    }

    // 12C. Subtle Cloud Shadows drifting softly across y = 0.03 (capped <= 0.035)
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

    // 12E. Swirling Winter Snowflakes
    const showSnow = snowMixVal > 0.04;
    snowMesh.visible = showSnow;
    if (showSnow) {
      snowMat.opacity = 0.85 * snowMixVal;
      for (let i = 0; i < SNOW_COUNT; i++) {
        const sd = snowDrops[i];
        sd.y -= sd.speed * safeDt;
        sd.x += Math.sin(time * 1.1 + sd.sway) * 2.2 * safeDt * smoothWind;
        sd.z += Math.cos(time * 0.85 + sd.sway) * 1.5 * safeDt;
        if (sd.y < 0.25) {
          sd.y = 44.0;
          sd.x = (sd.x + WORLD_W * 0.41) % WORLD_W;
        }
        if (sd.x > WORLD_W) sd.x -= WORLD_W;
        if (sd.x < 0) sd.x += WORLD_W;
        dummy.position.set(sd.x, sd.y, sd.z);
        dummy.rotation.set(time + sd.sway, time * 0.7, 0);
        dummy.scale.setScalar(sd.sc);
        dummy.updateMatrix();
        snowMesh.setMatrixAt(i, dummy.matrix);
      }
      snowMesh.instanceMatrix.needsUpdate = true;
    }

    // 12F. Rare Winter-Night Aurora Borealis Ribbons
    const showAurora = auroraMixVal > 0.02;
    auroraGroup.visible = showAurora;
    if (showAurora) {
      for (let i = 0; i < auroraRibbons.length; i++) {
        const ar = auroraRibbons[i];
        ar.mat.uniforms.uTime.value = time;
        ar.mat.uniforms.uOpacity.value = 0.56 * auroraMixVal;
      }
    }

    // 12G. Item 16 — Animate Catmull-Rom 3D Spline Bird Flocks (banking turns + wing flap + glide cycles!)
    const showBirds = nightMix < 0.82 && rainMix < 0.85;
    splineFlockGroup.visible = showBirds;
    if (showBirds) {
      for (let i = 0; i < splineBirds.length; i++) {
        const sb = splineBirds[i];
        const u = (time * sb.speed + sb.uOffset) % 1.0;
        const uNext = (u + 0.015) % 1.0;
        sb.curve.getPointAt(u, _birdPt);
        sb.curve.getTangentAt(u, _birdTan);
        sb.curve.getTangentAt(uNext, _birdNextTan);
        const turnCrossY = _birdTan.z * _birdNextTan.x - _birdTan.x * _birdNextTan.z;
        const glideCycle = Math.sin(time * 0.9 + sb.phase);
        const flapAmp = glideCycle > 0.25 ? 0.12 : 0.62; // Periodic soaring glide vs active wingbeats!
        const flap = Math.sin(time * sb.flapSpeed + sb.phase) * flapAmp;
        sb.wingL.rotation.z = -flap;
        sb.wingR.rotation.z = flap;
        sb.group.position.set(
          _birdPt.x + _birdTan.z * sb.radialOff,
          _birdPt.y + Math.sin(time * 1.6 + sb.phase) * 0.55 - flap * 0.08,
          _birdPt.z - _birdTan.x * sb.radialOff
        );
        sb.group.rotation.set(
          -Math.asin(clamp(_birdTan.y, -0.6, 0.6)),
          Math.atan2(_birdTan.x, _birdTan.z),
          clamp(turnCrossY * 18.0, -0.55, 0.55)
        );
      }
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
