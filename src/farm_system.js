import * as THREE_DEFAULT from '../vendor/three.module.min.js?v=3d10';
import { FARM_PLOT } from './config.js?v=3d10';

export const SEEDS = [
  { id: 'havuc',     name: 'Havuç',     ico: '🥕', price: 150, sell: 420,  growSec: 16 },
  { id: 'domates',   name: 'Domates',   ico: '🍅', price: 260, sell: 720,  growSec: 22 },
  { id: 'patates',   name: 'Patates',   ico: '🥔', price: 340, sell: 920,  growSec: 26 },
  { id: 'cilek',     name: 'Çilek',     ico: '🍓', price: 480, sell: 1350, growSec: 32 },
  { id: 'balkabagi', name: 'Balkabağı', ico: '🎃', price: 750, sell: 2150, growSec: 40 },
];

const SEED_MAP = Object.fromEntries(SEEDS.map((s) => [s.id, s]));

/**
 * Interactive 50-plot furrowed Tiny Glade farm (10 cols × 5 rows).
 * Returns: { group, getPlotMeshes, interactAtWorld, update, getStats, SEEDS }
 */
export function buildInteractiveFarm(THREE = THREE_DEFAULT, callbacks = {}) {
  const onCoins = typeof callbacks.onCoins === 'function' ? callbacks.onCoins : null;
  const onToast = typeof callbacks.onToast === 'function' ? callbacks.onToast : null;

  const group = new THREE.Group();
  group.name = 'interactive_farm_system';

  // Deterministic PRNG for organic soil pebbles, plank tilt & crop variations
  let rngState = 904217;
  function rand() {
    rngState = (rngState * 16807) % 2147483647;
    return (rngState - 1) / 2147483646;
  }
  function randRange(min, max) {
    return min + rand() * (max - min);
  }

  // ---------------------------------------------------------------------------
  // Procedural Soil & Timber Canvas Textures
  // ---------------------------------------------------------------------------
  function makeSoilTex(baseHex, ridgeHex, speckHex) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 128, 128);

    // Subtle furrow rake lines along X
    for (let y = 0; y < 128; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? ridgeHex : 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, y, 128, 4);
    }
    // Organic crumbs / pebbles
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = i % 3 === 0 ? speckHex : 'rgba(0,0,0,0.12)';
      const rx = (i * 53 + 17) % 128;
      const ry = (i * 97 + 11) % 128;
      const rs = (i % 4 === 0) ? 2.4 : 1.5;
      ctx.fillRect(rx, ry, rs, rs);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeWoodTex() {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#8b6442';
    ctx.fillRect(0, 0, 128, 64);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(62,38,20,0.22)' : 'rgba(186,142,96,0.15)';
      ctx.fillRect(0, i * 2.8, 128, 1.8);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeSparkleTex() {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, '#fffbe0');
    g.addColorStop(0.38, 'rgba(255,214,84,0.85)');
    g.addColorStop(1, 'rgba(255,190,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  const drySoilTex = makeSoilTex('#916e4d', 'rgba(122,89,60,0.45)', 'rgba(188,154,116,0.25)');
  const wetSoilTex = makeSoilTex('#4d331f', 'rgba(54,35,20,0.52)', 'rgba(104,74,48,0.22)');
  const woodTex = makeWoodTex();
  const sparkleTex = makeSparkleTex();

  // Shared Materials
  const drySoilMat = new THREE.MeshStandardMaterial({
    color: drySoilTex ? 0xffffff : 0x916e4d,
    map: drySoilTex || null,
    roughness: 0.96,
    metalness: 0.0,
  });
  const wetSoilMat = new THREE.MeshStandardMaterial({
    color: wetSoilTex ? 0xffffff : 0x4d331f,
    map: wetSoilTex || null,
    roughness: 0.72,
    metalness: 0.04,
  });
  const edgeWoodMat = new THREE.MeshStandardMaterial({
    color: woodTex ? 0xffffff : 0x8b6442,
    map: woodTex || null,
    roughness: 0.85,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3e26,
    roughness: 0.88,
  });
  const yardGroundMat = new THREE.MeshStandardMaterial({
    color: 0x857050,
    roughness: 0.98,
  });
  const pathPlankMat = new THREE.MeshStandardMaterial({
    color: 0x9c7f5a,
    roughness: 0.92,
  });

  // Foliage & Crop Materials
  const sproutMat = new THREE.MeshStandardMaterial({ color: 0x76d64b, roughness: 0.68 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x4ea33c, roughness: 0.74 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3f8f3b, roughness: 0.76 });
  const leafDarkMat = new THREE.MeshStandardMaterial({ color: 0x2f7531, roughness: 0.78 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf2731e, roughness: 0.45 });
  const tomatoMat = new THREE.MeshStandardMaterial({ color: 0xe3302b, roughness: 0.28, metalness: 0.04 });
  const potatoMat = new THREE.MeshStandardMaterial({ color: 0xc99a5d, roughness: 0.82 });
  const strawberryMat = new THREE.MeshStandardMaterial({ color: 0xe82c4b, roughness: 0.34, metalness: 0.03 });
  const pumpkinMat = new THREE.MeshStandardMaterial({ color: 0xee7a1d, roughness: 0.52 });
  const pumpkinDarkMat = new THREE.MeshStandardMaterial({ color: 0xd96614, roughness: 0.58 });
  const flowerYellowMat = new THREE.MeshStandardMaterial({ color: 0xffe04a, roughness: 0.55 });
  const flowerWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfff8f0, roughness: 0.6 });
  const flowerPinkMat = new THREE.MeshStandardMaterial({ color: 0xffa8c8, roughness: 0.58 });
  const flowerLavMat = new THREE.MeshStandardMaterial({ color: 0xd7baff, roughness: 0.6 });
  const goldRingMat = new THREE.MeshBasicMaterial({
    color: 0xffdf61,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });
  const sparkleMat = new THREE.MeshBasicMaterial({
    color: 0xfff2a6,
    transparent: true,
    opacity: 0.92,
  });
  const stakeMat = new THREE.MeshStandardMaterial({ color: 0xb08a5d, roughness: 0.85 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9b9488, roughness: 0.92 });

  // ---------------------------------------------------------------------------
  // Grounded Farm Apron & Stepping Aisle Accents
  // ---------------------------------------------------------------------------
  const farmPad = new THREE.Mesh(
    new THREE.BoxGeometry(FARM_PLOT.w + 2.2, 0.14, FARM_PLOT.d + 1.8),
    yardGroundMat
  );
  farmPad.position.set(FARM_PLOT.x, 0.01, FARM_PLOT.z);
  farmPad.receiveShadow = true;
  group.add(farmPad);

  // Subtle flat stepping stones down the 4 horizontal row aisles so walking paths feel tactile
  const cols = FARM_PLOT.cols || 10;
  const rows = FARM_PLOT.rows || 5;
  const usableW = FARM_PLOT.w - 1.6;
  const usableD = FARM_PLOT.d - 1.4;
  const stepX = usableW / cols;
  const stepZ = usableD / rows;
  const bedW = 3.52;
  const bedD = 2.98;

  const pebbleGeo = new THREE.CylinderGeometry(0.45, 0.5, 0.07, 7);
  const pebbleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const pebbleCount = (rows - 1) * 14;
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
  pebbleInst.receiveShadow = true;
  const pDummy = new THREE.Object3D();
  const pColor = new THREE.Color();
  let pIdx = 0;
  for (let r = 0; r < rows - 1; r++) {
    const aisleZ = FARM_PLOT.z - usableD * 0.5 + (r + 1) * stepZ;
    for (let s = 0; s < 14; s++) {
      const px = FARM_PLOT.x - usableW * 0.46 + (s / 13) * usableW * 0.92 + randRange(-0.25, 0.25);
      const pz = aisleZ + randRange(-0.18, 0.18);
      pDummy.position.set(px, 0.07, pz);
      pDummy.rotation.set(0, rand() * Math.PI, 0);
      pDummy.scale.set(randRange(0.75, 1.25), 1, randRange(0.55, 0.85));
      pDummy.updateMatrix();
      pebbleInst.setMatrixAt(pIdx, pDummy.matrix);
      pColor.setHex(s % 3 === 0 ? 0x9c7f5a : 0x9b9488);
      pebbleInst.setColorAt(pIdx, pColor);
      pIdx++;
    }
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  group.add(pebbleInst);

  // Small wooden water bucket / barrel & seed crate tucked cleanly by farm NW corner
  function addCornerProps() {
    const waterBarrel = new THREE.Group();
    waterBarrel.position.set(FARM_PLOT.x - FARM_PLOT.w * 0.5 - 0.65, 0, FARM_PLOT.z - FARM_PLOT.d * 0.5 - 0.15);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.5, 1.15, 10), edgeWoodMat);
    body.position.y = 0.58;
    body.castShadow = true;
    waterBarrel.add(body);
    const waterDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 0.06, 10),
      new THREE.MeshStandardMaterial({ color: 0x5cc4de, roughness: 0.18, transparent: true, opacity: 0.85 })
    );
    waterDisc.position.y = 1.08;
    waterBarrel.add(waterDisc);
    const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 10), darkWoodMat);
    hoop.position.y = 0.86;
    waterBarrel.add(hoop);
    group.add(waterBarrel);

    // Small wooden sign post reading as a farm marker on NE edge
    const sign = new THREE.Group();
    sign.position.set(FARM_PLOT.x + FARM_PLOT.w * 0.5 + 0.5, 0, FARM_PLOT.z - FARM_PLOT.d * 0.5 - 0.25);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.9, 0.22), darkWoodMat);
    post.position.y = 0.95;
    post.castShadow = true;
    sign.add(post);
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.68, 0.14), edgeWoodMat);
    board.position.set(0, 1.62, 0.08);
    board.rotation.y = -0.25;
    board.castShadow = true;
    sign.add(board);
    group.add(sign);
  }
  addCornerProps();

  // ---------------------------------------------------------------------------
  // Shared Geometries for Crisp Fast Rendering Across All 50 Plots
  // ---------------------------------------------------------------------------
  const ridgeGeo = new THREE.CylinderGeometry(0.32, 0.4, bedW - 0.36, 7);
  ridgeGeo.rotateZ(Math.PI * 0.5);

  const sproutLeafGeo = new THREE.SphereGeometry(0.18, 6, 5);
  const bushSphereGeo = new THREE.SphereGeometry(0.36, 7, 6);
  const flowerDotGeo = new THREE.SphereGeometry(0.1, 6, 5);
  const carrotConeGeo = new THREE.ConeGeometry(0.19, 0.52, 8);
  const tomatoSphereGeo = new THREE.SphereGeometry(0.18, 8, 7);
  const potatoSphereGeo = new THREE.SphereGeometry(0.22, 7, 6);
  const berryConeGeo = new THREE.ConeGeometry(0.14, 0.28, 7);
  const pumpkinSphereGeo = new THREE.SphereGeometry(0.34, 10, 8);
  const goldTorusGeo = new THREE.TorusGeometry(0.92, 0.065, 8, 24);
  goldTorusGeo.rotateX(Math.PI * 0.5);
  const diamondGeo = new THREE.OctahedronGeometry(0.14, 0);

  // Build reusable 3D stage meshes for a given plot & seed species
  function createStageGroup(stage, seedId) {
    const sg = new THREE.Group();
    const rowOffsets = [-0.72, 0, 0.72];

    if (stage === 1) {
      // Stage 1 (0-30%): Tiny bright green sprout pairs emerging from dark damp soil ridges
      for (const rz of rowOffsets) {
        for (let i = -1; i <= 1; i++) {
          const sx = i * 0.92 + randRange(-0.1, 0.1);
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.32, 5), stemMat);
          stem.position.set(sx, 0.16, rz);
          sg.add(stem);

          const l1 = new THREE.Mesh(sproutLeafGeo, sproutMat);
          l1.scale.set(1.15, 0.42, 0.72);
          l1.position.set(sx - 0.14, 0.31, rz);
          l1.rotation.z = 0.55;
          sg.add(l1);

          const l2 = new THREE.Mesh(sproutLeafGeo, sproutMat);
          l2.scale.set(1.15, 0.42, 0.72);
          l2.position.set(sx + 0.14, 0.33, rz);
          l2.rotation.z = -0.5;
          sg.add(l2);
        }
      }
    } else if (stage === 2) {
      // Stage 2 (30-65%): Leafy young bushes / taller stems swaying gently
      for (let ri = 0; ri < rowOffsets.length; ri++) {
        const rz = rowOffsets[ri];
        const count = seedId === 'balkabagi' ? 2 : 3;
        for (let i = 0; i < count; i++) {
          const sx = count === 2 ? (i === 0 ? -0.78 : 0.78) : (i - 1) * 0.95;
          if (seedId === 'domates') {
            const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.35, 6), stakeMat);
            stake.position.set(sx, 0.68, rz);
            sg.add(stake);
            const mid = new THREE.Mesh(bushSphereGeo, leafMat);
            mid.scale.set(0.95, 1.25, 0.95);
            mid.position.set(sx, 0.54, rz);
            sg.add(mid);
            const top = new THREE.Mesh(bushSphereGeo, sproutMat);
            top.scale.set(0.68, 0.78, 0.68);
            top.position.set(sx + 0.05, 0.95, rz);
            sg.add(top);
          } else if (seedId === 'balkabagi') {
            const pad = new THREE.Mesh(bushSphereGeo, leafMat);
            pad.scale.set(1.6, 0.58, 1.35);
            pad.position.set(sx, 0.25, rz);
            sg.add(pad);
            const shoot = new THREE.Mesh(sproutLeafGeo, sproutMat);
            shoot.scale.set(1.6, 0.5, 1.2);
            shoot.position.set(sx + 0.35, 0.38, rz + 0.2);
            sg.add(shoot);
          } else if (seedId === 'havuc') {
            for (let k = 0; k < 4; k++) {
              const a = (k / 4) * Math.PI * 2;
              const frond = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.78, 5), sproutMat);
              frond.position.set(sx + Math.cos(a) * 0.1, 0.38, rz + Math.sin(a) * 0.1);
              frond.rotation.z = Math.cos(a) * 0.42;
              frond.rotation.x = Math.sin(a) * 0.42;
              sg.add(frond);
            }
          } else {
            const mound = new THREE.Mesh(bushSphereGeo, ri % 2 === 0 ? leafMat : sproutMat);
            mound.scale.set(1.18, 0.85, 1.05);
            mound.position.set(sx, 0.34, rz);
            sg.add(mound);
          }
        }
      }
    } else if (stage === 3) {
      // Stage 3 (65-99%): Full lush flowering foliage plant
      const bloomMat =
        seedId === 'domates' ? flowerYellowMat :
        seedId === 'balkabagi' ? flowerYellowMat :
        seedId === 'cilek' ? flowerPinkMat :
        seedId === 'patates' ? flowerLavMat :
        flowerWhiteMat;

      for (let ri = 0; ri < rowOffsets.length; ri++) {
        const rz = rowOffsets[ri];
        const count = seedId === 'balkabagi' ? 2 : 3;
        for (let i = 0; i < count; i++) {
          const sx = count === 2 ? (i === 0 ? -0.82 : 0.82) : (i - 1) * 0.96;
          if (seedId === 'domates') {
            const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.65, 6), stakeMat);
            stake.position.set(sx, 0.82, rz);
            sg.add(stake);
            const body = new THREE.Mesh(bushSphereGeo, leafDarkMat);
            body.scale.set(1.22, 1.75, 1.18);
            body.position.set(sx, 0.78, rz);
            sg.add(body);
          } else if (seedId === 'havuc') {
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * Math.PI * 2;
              const frond = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.05, 5), k % 2 === 0 ? leafMat : sproutMat);
              frond.position.set(sx + Math.cos(a) * 0.14, 0.5, rz + Math.sin(a) * 0.14);
              frond.rotation.z = Math.cos(a) * 0.45;
              frond.rotation.x = Math.sin(a) * 0.45;
              sg.add(frond);
            }
          } else if (seedId === 'balkabagi') {
            const bush = new THREE.Mesh(bushSphereGeo, leafDarkMat);
            bush.scale.set(1.95, 0.85, 1.6);
            bush.position.set(sx, 0.36, rz);
            sg.add(bush);
          } else {
            const bush = new THREE.Mesh(bushSphereGeo, ri % 2 === 0 ? leafMat : leafDarkMat);
            bush.scale.set(1.38, 1.08, 1.25);
            bush.position.set(sx, 0.45, rz);
            sg.add(bush);
          }

          // Vivid blossom clusters on foliage
          for (let f = 0; f < 3; f++) {
            const fa = f * 2.1 + i * 0.7;
            const fy = seedId === 'domates' ? (0.85 + f * 0.24) : (seedId === 'havuc' ? 0.88 : 0.72);
            const fl = new THREE.Mesh(flowerDotGeo, bloomMat);
            fl.position.set(sx + Math.cos(fa) * 0.34, fy, rz + Math.sin(fa) * 0.26);
            sg.add(fl);
          }
        }
      }
    } else if (stage === 4) {
      // Stage 4 (100%): BIG VIVID RIPE HARVESTABLE CROP!
      if (seedId === 'havuc') {
        const spots = [[-1.05, -0.62], [-0.28, 0.45], [0.35, -0.58], [1.02, 0.52], [0.0, -0.05]];
        for (const [cx, cz] of spots) {
          // Plump orange carrot emerging out of soil ridge
          const root = new THREE.Mesh(carrotConeGeo, carrotMat);
          root.rotation.x = Math.PI;
          root.position.set(cx, 0.22, cz);
          sg.add(root);
          const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), carrotMat);
          shoulder.scale.set(1.05, 0.72, 1.05);
          shoulder.position.set(cx, 0.42, cz);
          sg.add(shoulder);
          // Feathery lush green carrot top fronds
          for (let k = 0; k < 4; k++) {
            const a = (k / 4) * Math.PI * 2;
            const frond = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.92, 5), k % 2 === 0 ? leafMat : sproutMat);
            frond.position.set(cx + Math.cos(a) * 0.14, 0.82, cz + Math.sin(a) * 0.14);
            frond.rotation.z = Math.cos(a) * 0.42;
            frond.rotation.x = Math.sin(a) * 0.42;
            sg.add(frond);
          }
        }
      } else if (seedId === 'domates') {
        const plants = [[-0.96, -0.45], [0, 0.42], [0.96, -0.42], [-0.45, 0.52], [0.52, -0.52]];
        for (let pi = 0; pi < 3; pi++) {
          const [px, pz] = plants[pi];
          const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.85, 6), stakeMat);
          stake.position.set(px, 0.92, pz);
          sg.add(stake);
          const bush = new THREE.Mesh(bushSphereGeo, leafDarkMat);
          bush.scale.set(1.42, 1.9, 1.32);
          bush.position.set(px, 0.92, pz);
          sg.add(bush);
          for (let t = 0; t < 4; t++) {
            const a = t * 1.57 + pi * 0.8;
            const tom = new THREE.Mesh(tomatoSphereGeo, tomatoMat);
            tom.scale.set(1.15, 0.96, 1.15);
            tom.position.set(px + Math.cos(a) * 0.42, 0.65 + (t % 3) * 0.34, pz + Math.sin(a) * 0.38);
            sg.add(tom);
          }
        }
      } else if (seedId === 'patates') {
        for (const rz of [-0.62, 0.58]) {
          for (let i = -1; i <= 1; i++) {
            const sx = i * 0.92;
            const bush = new THREE.Mesh(bushSphereGeo, i === 0 ? leafDarkMat : leafMat);
            bush.scale.set(1.38, 1.02, 1.25);
            bush.position.set(sx, 0.52, rz);
            sg.add(bush);
            const pot = new THREE.Mesh(potatoSphereGeo, potatoMat);
            pot.scale.set(1.35, 0.85, 1.02);
            pot.position.set(sx + 0.14, 0.22, rz + (rz < 0 ? 0.34 : -0.34));
            sg.add(pot);
          }
        }
      } else if (seedId === 'cilek') {
        const clusters = [[-1.02, -0.58], [0, -0.62], [1.02, -0.56], [-0.88, 0.56], [0.05, 0.6], [0.95, 0.54]];
        for (const [cx, cz] of clusters) {
          const rosette = new THREE.Mesh(bushSphereGeo, leafMat);
          rosette.scale.set(1.35, 0.72, 1.22);
          rosette.position.set(cx, 0.34, cz);
          sg.add(rosette);
          for (let k = 0; k < 2; k++) {
            const b = new THREE.Mesh(berryConeGeo, strawberryMat);
            b.rotation.x = Math.PI + (k === 0 ? 0.22 : -0.18);
            b.position.set(cx + (k === 0 ? -0.22 : 0.24), 0.44, cz + 0.32);
            sg.add(b);
          }
        }
      } else {
        // balkabagi: Big plump ribbed orange pumpkins with curled vines & green stems!
        const pumpkins = [[-0.84, -0.28, 1.08], [0.8, 0.3, 0.98], [0.04, -0.45, 0.8]];
        for (const [px, pz, sc] of pumpkins) {
          const body = new THREE.Mesh(pumpkinSphereGeo, pumpkinMat);
          body.scale.set(1.32 * sc, 0.88 * sc, 1.28 * sc);
          body.position.set(px, 0.36 * sc, pz);
          sg.add(body);
          // Cross ribs for unmistakable pumpkin silhouette
          const rib = new THREE.Mesh(pumpkinSphereGeo, pumpkinDarkMat);
          rib.scale.set(0.95 * sc, 0.9 * sc, 1.38 * sc);
          rib.position.set(px, 0.36 * sc, pz);
          sg.add(rib);
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.085, 0.32, 6), leafDarkMat);
          stem.position.set(px, 0.74 * sc, pz);
          stem.rotation.z = 0.24;
          sg.add(stem);
        }
        // Broad trailing pumpkin leaves
        for (let i = 0; i < 4; i++) {
          const lf = new THREE.Mesh(bushSphereGeo, i % 2 === 0 ? leafDarkMat : leafMat);
          lf.scale.set(1.45, 0.45, 1.2);
          lf.position.set(-1.1 + i * 0.74, 0.22, i % 2 === 0 ? 0.75 : -0.78);
          sg.add(lf);
        }
      }
    }

    sg.traverse((ch) => {
      if (ch.isMesh) {
        ch.castShadow = true;
        ch.receiveShadow = true;
      }
    });
    return sg;
  }

  function createReadyRing() {
    const rg = new THREE.Group();
    const ring = new THREE.Mesh(goldTorusGeo, goldRingMat);
    rg.add(ring);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const gem = new THREE.Mesh(diamondGeo, sparkleMat);
      gem.position.set(Math.cos(a) * 0.92, 0.16, Math.sin(a) * 0.92);
      rg.add(gem);
    }
    if (sparkleTex) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: sparkleTex,
          color: 0xffe47a,
          transparent: true,
          opacity: 0.52,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      sp.scale.set(2.4, 2.4, 1);
      rg.add(sp);
    }
    rg.position.y = 1.68;
    return rg;
  }

  // ---------------------------------------------------------------------------
  // Shared Geometries & Static Instanced Frame/Soil Meshes (52 draw calls total!)
  // ---------------------------------------------------------------------------
  // Merge base soil box + 3 furrow ridges into 1 BufferGeometry per plot (50 instead of 200 draw calls!)
  function mergeLocalGeos(geos) {
    let totalV = 0, totalI = 0;
    const prepped = geos.map((raw) => {
      const g = raw.index ? raw.toNonIndexed() : raw.clone();
      totalV += g.attributes.position.count;
      return g;
    });
    const pos = new Float32Array(totalV * 3);
    const norm = new Float32Array(totalV * 3);
    const uv = new Float32Array(totalV * 2);
    let off = 0;
    for (const g of prepped) {
      const vc = g.attributes.position.count;
      pos.set(g.attributes.position.array, off * 3);
      norm.set(g.attributes.normal.array, off * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, off * 2);
      off += vc;
      g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
  }
  const baseSoilTemplate = new THREE.BoxGeometry(bedW - 0.16, 0.26, bedD - 0.16);
  baseSoilTemplate.translate(0, 0.14, 0);
  const ridgeTemplates = [-0.72, 0, 0.72].map((rz) => {
    const r = ridgeGeo.clone();
    r.scale(1, 0.56, 1.0);
    r.translate(0, 0.24, rz);
    return r;
  });
  const mergedSoilBedGeo = mergeLocalGeos([baseSoilTemplate, ...ridgeTemplates]);
  baseSoilTemplate.dispose();
  ridgeTemplates.forEach((r) => r.dispose());

  // ---------------------------------------------------------------------------
  // Build 50 Individual Raised Soil Furrow Beds (Instanced borders/pegs = 2 draw calls!)
  // ---------------------------------------------------------------------------
  const plots = [];
  const plotMeshes = [];
  const wallH = 0.36;
  const wallT = 0.16;

  const borderEdgeInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), edgeWoodMat, rows * cols * 4);
  borderEdgeInst.receiveShadow = true;
  borderEdgeInst.castShadow = false;
  const cornerPegInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, wallH + 0.14, 0.22), darkWoodMat, rows * cols * 4);
  cornerPegInst.receiveShadow = true;
  cornerPegInst.castShadow = false;
  const fDummy = new THREE.Object3D();
  let bEdgeIdx = 0;
  let cPegIdx = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      const wx = FARM_PLOT.x - usableW * 0.5 + (c + 0.5) * stepX;
      const wz = FARM_PLOT.z - usableD * 0.5 + (r + 0.5) * stepZ;

      const pg = new THREE.Group();
      pg.name = `farm_plot_${idx}`;
      pg.position.set(wx, 0, wz);

      // Instanced raised timber edging frame
      const edgeDefs = [
        [0, wallH * 0.5 - 0.04, -bedD * 0.5, bedW + wallT, wallH, wallT],
        [0, wallH * 0.5 - 0.04,  bedD * 0.5, bedW + wallT, wallH, wallT],
        [-bedW * 0.5, wallH * 0.5 - 0.04, 0, wallT, wallH, bedD],
        [ bedW * 0.5, wallH * 0.5 - 0.04, 0, wallT, wallH, bedD],
      ];
      for (const [ex, ey, ez, sx, sy, sz] of edgeDefs) {
        fDummy.position.set(wx + ex, ey, wz + ez);
        fDummy.rotation.set(0, 0, 0);
        fDummy.scale.set(sx, sy, sz);
        fDummy.updateMatrix();
        borderEdgeInst.setMatrixAt(bEdgeIdx++, fDummy.matrix);
      }
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          fDummy.position.set(wx + sx * bedW * 0.5, (wallH + 0.06) * 0.5, wz + sz * bedD * 0.5);
          fDummy.rotation.set(0, 0, 0);
          fDummy.scale.set(1, 1, 1);
          fDummy.updateMatrix();
          cornerPegInst.setMatrixAt(cPegIdx++, fDummy.matrix);
        }
      }

      // Single merged soil bed + 3 furrow ridges mesh
      const soilMesh = new THREE.Mesh(mergedSoilBedGeo, drySoilMat);
      soilMesh.receiveShadow = true;
      soilMesh.castShadow = false;
      pg.add(soilMesh);
      const soilParts = [soilMesh];

      // Invisible enlarged raycast hit slab so clicking any furrow feels crisp & forgiving
      const hitMesh = new THREE.Mesh(
        new THREE.BoxGeometry(bedW + 0.2, 1.2, bedD + 0.2),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.set(0, 0.55, 0);
      hitMesh.userData = {
        plotIndex: idx,
        isFarmPlot: true,
        state: 'empty',
        seedId: null,
        x: wx,
        z: wz,
      };
      pg.add(hitMesh);
      plotMeshes.push(hitMesh);

      const cropAnchor = new THREE.Group();
      cropAnchor.position.set(0, 0.29, 0);
      cropAnchor.visible = false;
      pg.add(cropAnchor);

      const readyRing = createReadyRing();
      readyRing.visible = false;
      pg.add(readyRing);

      group.add(pg);
      plots.push({
        idx,
        row: r,
        col: c,
        x: wx,
        z: wz,
        group: pg,
        hitMesh,
        soilParts,
        cropAnchor,
        readyRing,
        seedId: null,
        elapsed: 0,
        stage: 0, // 0 = empty, 1..4 = growth stage
        bounce: 0,
        swayPhase: rand() * Math.PI * 2,
      });
    }
  }
  borderEdgeInst.instanceMatrix.needsUpdate = true;
  cornerPegInst.instanceMatrix.needsUpdate = true;
  group.add(borderEdgeInst, cornerPegInst);

  function applyPlotStage(plot, stage) {
    if (plot.stage === stage && plot.cropAnchor.children.length > 0 && stage > 0) return;
    while (plot.cropAnchor.children.length > 0) {
      plot.cropAnchor.remove(plot.cropAnchor.children[0]);
    }
    plot.stage = stage;
    const isPlanted = stage > 0 && Boolean(plot.seedId);
    const mat = isPlanted ? wetSoilMat : drySoilMat;
    for (const sp of plot.soilParts) sp.material = mat;

    plot.hitMesh.userData.state = stage === 0 ? 'empty' : stage === 4 ? 'ready' : 'growing';
    plot.hitMesh.userData.seedId = plot.seedId;

    plot.cropAnchor.visible = isPlanted;
    if (isPlanted) {
      plot.cropAnchor.add(createStageGroup(stage, plot.seedId));
    }
    plot.readyRing.visible = stage === 4;
  }

  function computeStage(elapsed, growSec) {
    const pct = elapsed / Math.max(1, growSec);
    if (pct >= 1.0) return 4;
    if (pct >= 0.65) return 3;
    if (pct >= 0.30) return 2;
    return 1;
  }

  // ---------------------------------------------------------------------------
  // Pre-seed 6 Demo Plots across Stages 1, 2, 3, 4 (44 remain empty!)
  // ---------------------------------------------------------------------------
  const demoSeeds = [
    { idx: 2,  seedId: 'havuc',     pct: 1.0  }, // Stage 4 ripe orange carrots
    { idx: 14, seedId: 'domates',   pct: 0.78 }, // Stage 3 flowering tomato vines
    { idx: 22, seedId: 'cilek',     pct: 1.0  }, // Stage 4 ripe red strawberries
    { idx: 26, seedId: 'balkabagi', pct: 0.48 }, // Stage 2 leafy pumpkin patch
    { idx: 33, seedId: 'patates',   pct: 0.18 }, // Stage 1 fresh potato sprouts
    { idx: 37, seedId: 'domates',   pct: 0.42 }, // Stage 2 staked young tomatoes
  ];
  for (const ds of demoSeeds) {
    const p = plots[ds.idx];
    const seed = SEED_MAP[ds.seedId];
    if (!p || !seed) continue;
    p.seedId = seed.id;
    p.elapsed = seed.growSec * ds.pct;
    applyPlotStage(p, computeStage(p.elapsed, seed.growSec));
  }

  // ---------------------------------------------------------------------------
  // Burst Particle Pool (Golden Harvest Burst & Moist Soil Plant Puff)
  // ---------------------------------------------------------------------------
  const particlePool = [];
  const partGeo = new THREE.OctahedronGeometry(0.16, 0);
  for (let i = 0; i < 64; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffdd57, transparent: true, opacity: 1 });
    const m = new THREE.Mesh(partGeo, mat);
    m.visible = false;
    group.add(m);
    particlePool.push({ mesh: m, mat, active: false, age: 0, life: 0.8, vx: 0, vy: 0, vz: 0 });
  }

  function spawnBurst(wx, wy, wz, hexColors, count = 14, speed = 3.8) {
    let spawned = 0;
    for (const pt of particlePool) {
      if (pt.active) continue;
      pt.active = true;
      pt.age = 0;
      pt.life = randRange(0.55, 0.95);
      const a = rand() * Math.PI * 2;
      const spd = speed * randRange(0.45, 1.1);
      pt.vx = Math.cos(a) * spd;
      pt.vy = randRange(2.4, 5.2);
      pt.vz = Math.sin(a) * spd;
      pt.mat.color.setHex(hexColors[spawned % hexColors.length]);
      pt.mat.opacity = 1;
      pt.mesh.position.set(wx + randRange(-0.4, 0.4), wy, wz + randRange(-0.3, 0.3));
      pt.mesh.scale.setScalar(randRange(0.85, 1.45));
      pt.mesh.visible = true;
      spawned++;
      if (spawned >= count) break;
    }
  }

  // ---------------------------------------------------------------------------
  // Public Interaction API
  // ---------------------------------------------------------------------------
  function interactAtWorld(x, z, seedId = 'havuc') {
    // Pick nearest plot whose footprint covers (x, z)
    let best = null;
    let bestDist = Infinity;
    for (const p of plots) {
      const dx = Math.abs(x - p.x);
      const dz = Math.abs(z - p.z);
      if (dx <= bedW * 0.56 + 0.35 && dz <= bedD * 0.56 + 0.35) {
        const d = Math.hypot(dx, dz);
        if (d < bestDist) {
          bestDist = d;
          best = p;
        }
      }
    }
    if (!best) return null;

    if (best.stage === 0) {
      // Plant active seed!
      const seed = SEED_MAP[seedId] || SEEDS[0];
      const chargeRes = onCoins ? onCoins(-seed.price, `plant:${seed.id}`) : true;
      if (chargeRes === false) {
        if (onToast) onToast(`💰 ${seed.name} için ${seed.price}₺ gerekiyor!`);
        return { ok: false, action: 'insufficient_funds', plotIndex: best.idx, seed };
      }
      best.seedId = seed.id;
      best.elapsed = 0;
      best.bounce = 1.0;
      applyPlotStage(best, 1);
      spawnBurst(best.x, 0.45, best.z, [0x6e472b, 0x8ad957, 0x61b8e8], 9, 2.2);
      if (onToast) onToast(`${seed.ico} ${seed.name} ekildi! (${seed.growSec} sn)`);
      return { ok: true, action: 'plant', plotIndex: best.idx, seed, coinsDelta: -seed.price };
    }

    const seed = SEED_MAP[best.seedId] || SEEDS[0];
    if (best.stage === 4) {
      // Harvest ripe crop!
      if (onCoins) onCoins(seed.sell, `harvest:${seed.id}`);
      spawnBurst(best.x, 0.95, best.z, [0xffe054, 0xffc13b, 0xfff5b0, 0x84e35f], 16, 4.1);
      best.seedId = null;
      best.elapsed = 0;
      best.bounce = 0.8;
      applyPlotStage(best, 0);
      if (onToast) onToast(`${seed.ico} ${seed.name} hasat edildi! +${seed.sell}₺`);
      return { ok: true, action: 'harvest', plotIndex: best.idx, seed, coinsDelta: seed.sell };
    }

    // Growing plot feedback
    const pct = Math.min(99, Math.round((best.elapsed / Math.max(1, seed.growSec)) * 100));
    const remSec = Math.max(1, Math.ceil(seed.growSec - best.elapsed));
    best.bounce = 0.65;
    if (onToast) onToast(`${seed.ico} ${seed.name}: %${pct} (${remSec} sn kaldı)`);
    return { ok: true, action: 'inspect', plotIndex: best.idx, seed, pct, remSec };
  }

  function update(time = 0, dt = 0.016) {
    const safeDt = Math.min(0.1, Math.max(0.001, dt || 0.016));

    for (const p of plots) {
      if (p.bounce > 0) {
        p.bounce = Math.max(0, p.bounce - safeDt * 3.8);
      }
      const squash = 1 + Math.sin(p.bounce * Math.PI) * 0.16;

      if (p.stage > 0 && p.seedId) {
        const seed = SEED_MAP[p.seedId] || SEEDS[0];
        if (p.stage < 4) {
          p.elapsed += safeDt;
          const nextStage = computeStage(p.elapsed, seed.growSec);
          if (nextStage !== p.stage) {
            applyPlotStage(p, nextStage);
            p.bounce = 0.85;
            if (nextStage === 4) {
              spawnBurst(p.x, 1.0, p.z, [0xffe46b, 0xfff5bd], 8, 2.5);
            }
          }
        }
        // Gentle living wind sway across planted furrows
        const swayAmp = p.stage === 1 ? 0.06 : p.stage === 2 ? 0.05 : 0.032;
        p.cropAnchor.rotation.z = Math.sin(time * 2.1 + p.swayPhase) * swayAmp;
        p.cropAnchor.scale.set(1 / Math.sqrt(squash), squash, 1 / Math.sqrt(squash));

        if (p.stage === 4) {
          p.readyRing.rotation.y = time * 1.4 + p.swayPhase;
          p.readyRing.position.y = 1.66 + Math.sin(time * 3.2 + p.swayPhase) * 0.16;
        }
      }
    }

    // Update burst particles
    for (const pt of particlePool) {
      if (!pt.active) continue;
      pt.age += safeDt;
      const t = pt.age / pt.life;
      if (t >= 1) {
        pt.active = false;
        pt.mesh.visible = false;
        continue;
      }
      pt.vy -= 9.8 * safeDt;
      pt.mesh.position.x += pt.vx * safeDt;
      pt.mesh.position.y = Math.max(0.12, pt.mesh.position.y + pt.vy * safeDt);
      pt.mesh.position.z += pt.vz * safeDt;
      pt.mesh.rotation.x += safeDt * 5.0;
      pt.mesh.rotation.y += safeDt * 4.2;
      pt.mat.opacity = 1 - t * t;
    }
  }

  function getPlotMeshes() {
    return plotMeshes;
  }

  function getStats() {
    let empty = 0;
    let growing = 0;
    let ready = 0;
    for (const p of plots) {
      if (p.stage === 0) empty++;
      else if (p.stage === 4) ready++;
      else growing++;
    }
    return {
      total: plots.length,
      empty,
      growing,
      ready,
      planted: growing + ready,
    };
  }

  function serializePlots() {
    return plots.map((p) => ({
      seedId: p.seedId,
      elapsed: Number(p.elapsed || 0),
      stage: p.stage,
    }));
  }

  function restorePlots(data) {
    if (!Array.isArray(data)) return;
    for (let i = 0; i < plots.length; i++) {
      const p = plots[i];
      const item = data[i];
      if (!item || !item.seedId || !SEED_MAP[item.seedId]) {
        p.seedId = null;
        p.elapsed = 0;
        applyPlotStage(p, 0);
      } else {
        p.seedId = item.seedId;
        const seed = SEED_MAP[item.seedId];
        p.elapsed = Math.max(0, Number(item.elapsed) || 0);
        const st = computeStage(p.elapsed, seed.growSec);
        applyPlotStage(p, st);
      }
    }
  }

  function fillAllPlots(seedId = 'havuc') {
    const seed = SEED_MAP[seedId] || SEEDS[0];
    for (let i = 0; i < plots.length; i++) {
      const p = plots[i];
      p.seedId = seed.id;
      p.elapsed = (i % 4) * (seed.growSec * 0.28);
      applyPlotStage(p, computeStage(p.elapsed, seed.growSec));
      p.bounce = 0.6;
    }
  }

  function ripenAllPlots() {
    for (const p of plots) {
      if (!p.seedId) continue;
      const seed = SEED_MAP[p.seedId] || SEEDS[0];
      p.elapsed = seed.growSec;
      applyPlotStage(p, 4);
      p.bounce = 0.85;
    }
  }

  function resetAllPlots(withDemo = false) {
    const demoSpecs = {
      0:  { seedId: 'havuc',     frac: 1.0 },
      1:  { seedId: 'domates',   frac: 0.72 },
      2:  { seedId: 'cilek',     frac: 0.42 },
      10: { seedId: 'balkabagi', frac: 1.0 },
      11: { seedId: 'patates',   frac: 0.68 },
      12: { seedId: 'havuc',     frac: 0.12 },
    };
    for (let i = 0; i < plots.length; i++) {
      const p = plots[i];
      const spec = withDemo ? demoSpecs[i] : null;
      if (spec && SEED_MAP[spec.seedId]) {
        const seed = SEED_MAP[spec.seedId];
        p.seedId = seed.id;
        p.elapsed = spec.frac * seed.growSec;
        applyPlotStage(p, computeStage(p.elapsed, seed.growSec));
      } else {
        p.seedId = null;
        p.elapsed = 0;
        applyPlotStage(p, 0);
      }
      p.bounce = 0;
    }
  }

  return {
    group,
    getPlotMeshes,
    interactAtWorld,
    update,
    getStats,
    serializePlots,
    restorePlots,
    fillAllPlots,
    ripenAllPlots,
    resetAllPlots,
    SEEDS,
  };
}
