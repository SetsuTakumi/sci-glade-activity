import * as THREE_MODULE from '../vendor/three.module.min.js?v=3d11';
import {
  EXP_ARENA,
  EXP_W,
  EXP_H,
  GUN_DEFS,
  SWORD_DEFS,
  PICKAXE_DEFS,
  ORES,
} from './planets_combat_config.js?v=3d11';

const DEFAULT_FONT = "'Inter', 'Segoe UI', system-ui, sans-serif";

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function randRange(lo, hi) {
  return lo + Math.random() * (hi - lo);
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function hexToInt(hex, fallback = 0xffffff) {
  if (typeof hex === 'number' && Number.isFinite(hex)) return hex;
  if (typeof hex !== 'string') return fallback;
  const cleaned = hex.trim().replace(/^#/, '');
  const parsed = parseInt(cleaned, 16);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function adjustColorHex(THREE, hex, lightnessShift = 0, satShift = 0) {
  const c = new THREE.Color(hexToInt(hex, 0x38bdf8));
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  hsl.s = clamp(hsl.s + satShift, 0, 1);
  hsl.l = clamp(hsl.l + lightnessShift, 0.04, 0.96);
  c.setHSL(hsl.h, hsl.s, hsl.l);
  return c;
}

function formatCoins(amount) {
  const n = Math.round(Number(amount) || 0);
  try {
    return n.toLocaleString('tr-TR');
  } catch {
    return String(n);
  }
}

function pointToSegmentDistSq(px, pz, ax, az, bx, bz) {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-8) {
    const dx = px - ax;
    const dz = pz - az;
    return dx * dx + dz * dz;
  }
  const t = clamp(((px - ax) * abx + (pz - az) * abz) / lenSq, 0, 1);
  const cx = ax + abx * t;
  const cz = az + abz * t;
  const dx = px - cx;
  const dz = pz - cz;
  return dx * dx + dz * dz;
}

function pointInOrientedRect(px, pz, ox, oz, dirX, dirZ, length, halfWidth) {
  const rx = px - ox;
  const rz = pz - oz;
  const along = rx * dirX + rz * dirZ;
  if (along < -0.5 || along > length + 0.5) return { inside: false, edgeDist: Infinity };
  const perp = Math.abs(-rx * dirZ + rz * dirX);
  if (perp <= halfWidth) return { inside: true, edgeDist: 0 };
  return { inside: false, edgeDist: perp - halfWidth };
}

function getPlayerPos(player, fallback) {
  if (!player) return fallback;
  const x = typeof player.x === 'number' ? player.x : player.position?.x ?? fallback.x;
  const z = typeof player.z === 'number' ? player.z : player.position?.z ?? fallback.z;
  const vx = typeof player.vx === 'number' ? player.vx : player.velocity?.x ?? 0;
  const vz = typeof player.vz === 'number' ? player.vz : player.velocity?.z ?? 0;
  const yaw = typeof player.yaw === 'number' ? player.yaw : player.rotation?.y ?? 0;
  return { x, z, vx, vz, yaw };
}

function getBounds(sceneBounds) {
  if (!sceneBounds) {
    return { minX: 5, maxX: EXP_W - 5, minZ: 5, maxZ: EXP_H - 5 };
  }
  if (typeof sceneBounds.minX === 'number') {
    return {
      minX: sceneBounds.minX,
      maxX: sceneBounds.maxX ?? EXP_W - 5,
      minZ: sceneBounds.minZ ?? 5,
      maxZ: sceneBounds.maxZ ?? EXP_H - 5,
    };
  }
  return {
    minX: 5,
    maxX: (sceneBounds.w ?? EXP_W) - 5,
    minZ: 5,
    maxZ: (sceneBounds.h ?? EXP_H) - 5,
  };
}

function ensureOverlayStyles() {
  if (typeof document === 'undefined') return;
  if (document.getElementById('lol-combat-overlay-styles')) return;
  const style = document.createElement('style');
  style.id = 'lol-combat-overlay-styles';
  style.textContent = `
    .lc-layer {
      position: absolute;
      inset: 0;
      pointer-events: none;
      overflow: hidden;
      font-family: ${DEFAULT_FONT};
      user-select: none;
    }
    .lc-bar-wrap {
      position: absolute;
      transform: translate(-50%, -100%);
      will-change: transform, opacity;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
    }
    .lc-boss-name {
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #fef08a;
      text-shadow: 0 1px 3px rgba(0,0,0,0.95), 0 0 8px rgba(245,158,11,0.55);
      white-space: nowrap;
      line-height: 1.1;
    }
    .lc-hp-track {
      position: relative;
      height: 7px;
      border-radius: 3px;
      background: rgba(8, 12, 20, 0.88);
      border: 1px solid rgba(255, 255, 255, 0.28);
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.65);
      overflow: hidden;
    }
    .lc-hp-track.boss {
      height: 11px;
      border-radius: 4px;
      border: 1.5px solid rgba(253, 224, 71, 0.82);
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.82), 0 0 10px rgba(250, 204, 21, 0.25);
    }
    .lc-hp-track.ore {
      height: 5px;
      border-radius: 2px;
      border: 1px solid rgba(255, 255, 255, 0.35);
    }
    .lc-hp-lag {
      position: absolute;
      inset: 0 auto 0 0;
      background: rgba(254, 249, 195, 0.85);
      transition: width 0.18s linear;
    }
    .lc-hp-fill {
      position: absolute;
      inset: 0 auto 0 0;
    }
    .lc-hp-ticks {
      position: absolute;
      inset: 0;
      background: repeating-linear-gradient(
        to right,
        transparent 0,
        transparent 24%,
        rgba(0,0,0,0.42) 24%,
        rgba(0,0,0,0.42) 25%
      );
    }
    .lc-cast-wrap {
      position: absolute;
      transform: translate(-50%, 0);
      will-change: transform, opacity;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      min-width: 112px;
    }
    .lc-cast-label {
      font-size: 9.5px;
      font-weight: 800;
      letter-spacing: 0.05em;
      color: #e0f2fe;
      text-shadow: 0 1px 3px rgba(0,0,0,0.95);
      text-transform: uppercase;
      white-space: nowrap;
    }
    .lc-cast-track {
      width: 108px;
      height: 7px;
      border-radius: 4px;
      background: rgba(10, 15, 28, 0.9);
      border: 1px solid rgba(125, 211, 252, 0.85);
      box-shadow: 0 0 10px rgba(56, 189, 248, 0.45);
      overflow: hidden;
    }
    .lc-cast-fill {
      height: 100%;
      background: linear-gradient(90deg, #38bdf8, #e0f2fe);
      box-shadow: 0 0 8px rgba(186, 230, 253, 0.9);
    }
    .lc-float {
      position: absolute;
      font-weight: 900;
      white-space: nowrap;
      will-change: transform, opacity;
      text-shadow:
        -1px -1px 0 rgba(0,0,0,0.92),
         1px -1px 0 rgba(0,0,0,0.92),
        -1px  1px 0 rgba(0,0,0,0.92),
         1px  1px 0 rgba(0,0,0,0.92),
         0 2px 6px rgba(0,0,0,0.75);
      letter-spacing: 0.01em;
    }
    .lc-dodge {
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 900;
      letter-spacing: 0.06em;
      color: #fef08a;
      background: linear-gradient(90deg, rgba(8,47,73,0.9), rgba(14,116,144,0.88));
      border: 1.5px solid #67e8f9;
      box-shadow: 0 0 14px rgba(103,232,249,0.75), 0 2px 8px rgba(0,0,0,0.7);
      text-shadow: 0 1px 2px rgba(0,0,0,0.95);
    }
    .lc-gold {
      font-size: 15px;
      color: #fde047;
      text-shadow:
        -1px -1px 0 rgba(66,32,6,0.95),
         1px -1px 0 rgba(66,32,6,0.95),
        -1px  1px 0 rgba(66,32,6,0.95),
         1px  1px 0 rgba(66,32,6,0.95),
         0 0 10px rgba(250,204,21,0.65);
    }
    .lc-cd-refund {
      font-size: 10.5px;
      font-weight: 800;
      color: #7dd3fc;
    }
  `;
  document.head.appendChild(style);
}

function disposeObjectTree(root, sharedGeoms, sharedMats) {
  if (!root) return;
  root.traverse((obj) => {
    if (obj.geometry && !sharedGeoms.has(obj.geometry)) {
      obj.geometry.dispose();
    }
    if (obj.material) {
      if (Array.isArray(obj.material)) {
        for (const m of obj.material) {
          if (m && !sharedMats.has(m)) m.dispose();
        }
      } else if (!sharedMats.has(obj.material)) {
        obj.material.dispose();
      }
    }
  });
}

export function createLoLCombat(THREE_ARG, options = {}) {
  const THREE = THREE_ARG || THREE_MODULE;
  const {
    parentGroup = null,
    overlayEl = null,
    onCoins = null,
    onPlayerDamage = null,
    onToast = null,
    onWaveChange = null,
  } = options;

  const combatGroup = new THREE.Group();
  combatGroup.name = 'lolCombatGroup';

  const aimIndicatorGroup = new THREE.Group();
  aimIndicatorGroup.name = 'lolAimIndicatorGroup';
  aimIndicatorGroup.visible = false;

  if (parentGroup && typeof parentGroup.add === 'function') {
    parentGroup.add(combatGroup);
    parentGroup.add(aimIndicatorGroup);
  }

  // Dedicated sub-groups for clean sorting/clearing
  const mobLayer = new THREE.Group();
  const telegraphLayer = new THREE.Group();
  const projLayer = new THREE.Group();
  const indicatorLayer = new THREE.Group();
  const vfxLayer = new THREE.Group();
  combatGroup.add(telegraphLayer, indicatorLayer, mobLayer, projLayer, vfxLayer);

  // Shared geometry/material registries so we dispose safely without touching shared assets
  const sharedGeoms = new Set();
  const sharedMats = new Set();
  const regG = (g) => { sharedGeoms.add(g); return g; };
  const regM = (m) => { sharedMats.add(m); return m; };

  // Prebuilt shared geometries
  const geoUnitPlane = regG(new THREE.PlaneGeometry(1, 1));
  geoUnitPlane.rotateX(-Math.PI / 2);

  const geoUnitCircle = regG(new THREE.CircleGeometry(1, 32));
  geoUnitCircle.rotateX(-Math.PI / 2);

  const geoThinRing = regG(new THREE.RingGeometry(0.86, 1.0, 40));
  geoThinRing.rotateX(-Math.PI / 2);

  const geoThickRing = regG(new THREE.RingGeometry(0.76, 1.0, 40));
  geoThickRing.rotateX(-Math.PI / 2);

  const geoUnitBox = regG(new THREE.BoxGeometry(1, 1, 1));
  const geoChunkOct = regG(new THREE.OctahedronGeometry(0.32, 0));
  const geoSphereSm = regG(new THREE.SphereGeometry(0.36, 10, 8));
  const geoConeBolt = regG(new THREE.ConeGeometry(0.5, 2.2, 8));
  geoConeBolt.rotateX(Math.PI / 2);

  const geoCylinderBeam = regG(new THREE.CylinderGeometry(1, 1, 18, 20, 1, true));
  const geoCrownSpike = regG(new THREE.OctahedronGeometry(0.38, 0));

  // LoL move-click inward-pointing chevron geometry (flat in XZ, pointing toward +X)
  const chevronShape = new THREE.Shape();
  chevronShape.moveTo(0.45, 0);
  chevronShape.lineTo(-0.34, 0.36);
  chevronShape.lineTo(-0.14, 0);
  chevronShape.lineTo(-0.34, -0.36);
  chevronShape.closePath();
  const geoMoveChevron = regG(new THREE.ShapeGeometry(chevronShape));
  geoMoveChevron.rotateX(-Math.PI / 2);

  // Aim indicator arrowhead (flat in XZ, pointing along +Z)
  const aimArrowShape = new THREE.Shape();
  aimArrowShape.moveTo(0, 1.0);
  aimArrowShape.lineTo(0.62, 0);
  aimArrowShape.lineTo(0, 0.24);
  aimArrowShape.lineTo(-0.62, 0);
  aimArrowShape.closePath();
  const geoAimArrow = regG(new THREE.ShapeGeometry(aimArrowShape));
  geoAimArrow.rotateX(Math.PI / 2);

  // Shared dark shadow material
  const matShadowDisc = regM(new THREE.MeshBasicMaterial({
    color: 0x05070c,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }));

  // ── Aim Preview Group (Range Circle + Directional Skillshot Corridor) ──
  const aimRangeFillMat = regM(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const aimRangeFill = new THREE.Mesh(geoUnitCircle, aimRangeFillMat);
  aimRangeFill.position.y = 0.13;

  const aimRangeRingMat = regM(new THREE.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const aimRangeRingGeo = regG(new THREE.RingGeometry(0.985, 1.0, 64));
  aimRangeRingGeo.rotateX(-Math.PI / 2);
  const aimRangeRing = new THREE.Mesh(aimRangeRingGeo, aimRangeRingMat);
  aimRangeRing.position.y = 0.14;

  const aimCorridorPivot = new THREE.Group();
  aimCorridorPivot.position.y = 0.145;

  const aimCorridorFillMat = regM(new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const aimCorridorFill = new THREE.Mesh(geoUnitPlane, aimCorridorFillMat);

  const aimEdgeMat = regM(new THREE.MeshBasicMaterial({
    color: 0xbae6fd,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  const aimEdgeL = new THREE.Mesh(geoUnitPlane, aimEdgeMat);
  const aimEdgeR = new THREE.Mesh(geoUnitPlane, aimEdgeMat);
  const aimArrowMesh = new THREE.Mesh(geoAimArrow, aimEdgeMat);
  aimCorridorPivot.add(aimCorridorFill, aimEdgeL, aimEdgeR, aimArrowMesh);

  aimIndicatorGroup.add(aimRangeFill, aimRangeRing, aimCorridorPivot);

  const aimState = {
    enabled: false,
    aimX: EXP_ARENA.x,
    aimZ: EXP_ARENA.z + 10,
    gunLevel: 0,
  };

  // ── Runtime State ──
  let currentZone = {
    id: 'earth',
    tier: 0,
    mult: 1,
    mobKind: 'golem',
    mobTint: '#22a055',
    bossTint: '#1d8cf8',
    mobName: 'Kıyı Muhafızı',
    bossName: 'Dünya Ejder Muhafızı',
  };

  let lastPlayer = { x: EXP_ARENA.x, z: EXP_ARENA.z + 8, vx: 0, vz: 0, yaw: 0 };
  let lastTime = 0;

  let mobs = [];
  let oreNodes = [];
  let moveIndicators = [];
  let projectiles = []; // both player & enemy projectiles
  let telegraphs = [];
  let vfxList = [];
  let particles = [];

  let qCooldown = 0;
  let qMaxCooldown = 1.45;
  let attackCooldown = 0;
  let castingQ = false;
  let castTimer = 0;
  let castDuration = 0.11;
  let castProgress = 0;
  let castPayload = null;
  let castGatherMesh = null;

  let playerIFrame = 0;
  let dodges = 0;
  let kills = 0;
  let nextEntityId = 1;

  // Raid wave state
  let raidActive = false;
  let raidWave = 0;
  let raidMaxWaves = 3;
  let raidPendingTimer = 0;
  let raidCenter = { x: EXP_ARENA.x, z: EXP_ARENA.z };

  // ── Screen-Space Overlay DOM Setup ──
  ensureOverlayStyles();
  let lcLayer = null;
  let barContainer = null;
  let floatContainer = null;
  let castBarEl = null;
  let castBarLabelEl = null;
  let castBarFillEl = null;
  const barEls = new Map(); // entityKey -> { wrap, fill, lag, nameEl }
  const floats = []; // { el, x, y, z, vx, vy, age, life, kind }
  const projVec = new THREE.Vector3();

  function ensureOverlayContainers() {
    if (typeof document === 'undefined' || !overlayEl) return false;
    if (lcLayer && lcLayer.parentNode === overlayEl) return true;
    overlayEl.innerHTML = '';
    lcLayer = document.createElement('div');
    lcLayer.className = 'lc-layer';

    barContainer = document.createElement('div');
    floatContainer = document.createElement('div');

    castBarEl = document.createElement('div');
    castBarEl.className = 'lc-cast-wrap';
    castBarEl.style.display = 'none';
    castBarLabelEl = document.createElement('div');
    castBarLabelEl.className = 'lc-cast-label';
    const castTrack = document.createElement('div');
    castTrack.className = 'lc-cast-track';
    castBarFillEl = document.createElement('div');
    castBarFillEl.className = 'lc-cast-fill';
    castTrack.appendChild(castBarFillEl);
    castBarEl.append(castBarLabelEl, castTrack);

    lcLayer.append(barContainer, floatContainer, castBarEl);
    overlayEl.appendChild(lcLayer);
    return true;
  }

  function spawnFloatingText(text, x, y, z, opts = {}) {
    if (!ensureOverlayContainers()) return;
    const el = document.createElement('div');
    el.className = 'lc-float';
    if (opts.kind === 'dodge') el.classList.add('lc-dodge');
    else if (opts.kind === 'gold') el.classList.add('lc-gold');
    else if (opts.kind === 'refund') el.classList.add('lc-cd-refund');

    el.textContent = text;
    if (opts.color) el.style.color = opts.color;
    if (opts.size) el.style.fontSize = `${opts.size}px`;
    el.style.left = '0px';
    el.style.top = '0px';
    floatContainer.appendChild(el);

    floats.push({
      el,
      x: x + randRange(-0.55, 0.55),
      y,
      z: z + randRange(-0.35, 0.35),
      driftX: opts.driftX ?? randRange(-14, 14),
      riseY: opts.riseY ?? (opts.kind === 'dodge' ? 58 : 44),
      age: 0,
      life: opts.life ?? (opts.kind === 'dodge' ? 0.98 : 0.76),
      kind: opts.kind || 'dmg',
    });
  }

  function removeBarEl(key) {
    const entry = barEls.get(key);
    if (!entry) return;
    entry.wrap.remove();
    barEls.delete(key);
  }

  function projectToScreen(x, y, z, camera, width, height) {
    projVec.set(x, y, z).project(camera);
    if (projVec.z < -1 || projVec.z > 1) return null;
    const sx = (projVec.x * 0.5 + 0.5) * width;
    const sy = (-projVec.y * 0.5 + 0.5) * height;
    if (sx < -120 || sx > width + 120 || sy < -80 || sy > height + 80) return null;
    return { sx, sy };
  }

  function updateOverlay(ctx) {
    if (!ensureOverlayContainers()) return;
    const { camera, width, height } = ctx;
    if (!camera || !width || !height) return;

    const seenKeys = new Set();

    // Mob & Boss HP bars
    for (const mob of mobs) {
      if (!mob.alive) continue;
      if (!mob.isBoss && mob.hp >= mob.maxHp && mob.hitFlash <= 0) continue;

      const key = `mob_${mob.id}`;
      seenKeys.add(key);
      let entry = barEls.get(key);
      if (!entry) {
        const wrap = document.createElement('div');
        wrap.className = 'lc-bar-wrap';
        let nameEl = null;
        if (mob.isBoss) {
          nameEl = document.createElement('div');
          nameEl.className = 'lc-boss-name';
          nameEl.textContent = `👑 ${mob.name}`;
          wrap.appendChild(nameEl);
        }
        const track = document.createElement('div');
        track.className = mob.isBoss ? 'lc-hp-track boss' : 'lc-hp-track';
        track.style.width = mob.isBoss ? '118px' : '54px';
        const lag = document.createElement('div');
        lag.className = 'lc-hp-lag';
        lag.style.width = '100%';
        const fill = document.createElement('div');
        fill.className = 'lc-hp-fill';
        fill.style.background = mob.isBoss
          ? 'linear-gradient(90deg, #ef4444, #f97316, #facc15)'
          : 'linear-gradient(90deg, #dc2626, #f87171)';
        const ticks = document.createElement('div');
        ticks.className = 'lc-hp-ticks';
        track.append(lag, fill, ticks);
        wrap.appendChild(track);
        barContainer.appendChild(wrap);
        entry = { wrap, fill, lag, nameEl };
        barEls.set(key, entry);
      }

      const pos = projectToScreen(mob.x, mob.barY, mob.z, camera, width, height);
      if (!pos) {
        entry.wrap.style.opacity = '0';
        continue;
      }
      const pct = clamp((mob.hp / Math.max(1, mob.maxHp)) * 100, 0, 100);
      entry.wrap.style.opacity = '1';
      entry.wrap.style.left = `${pos.sx.toFixed(1)}px`;
      entry.wrap.style.top = `${pos.sy.toFixed(1)}px`;
      entry.fill.style.width = `${pct.toFixed(1)}%`;
      entry.lag.style.width = `${pct.toFixed(1)}%`;
    }

    // Damaged ore HP bars
    for (const ore of oreNodes) {
      if (ore.mined || ore.hp >= ore.maxHp) continue;
      const key = `ore_${ore.id}`;
      seenKeys.add(key);
      let entry = barEls.get(key);
      if (!entry) {
        const wrap = document.createElement('div');
        wrap.className = 'lc-bar-wrap';
        const track = document.createElement('div');
        track.className = 'lc-hp-track ore';
        track.style.width = '40px';
        const lag = document.createElement('div');
        lag.className = 'lc-hp-lag';
        const fill = document.createElement('div');
        fill.className = 'lc-hp-fill';
        fill.style.background = ore.color || '#67e8f9';
        track.append(lag, fill);
        wrap.appendChild(track);
        barContainer.appendChild(wrap);
        entry = { wrap, fill, lag };
        barEls.set(key, entry);
      }
      const pos = projectToScreen(ore.x, ore.barY || 3.2, ore.z, camera, width, height);
      if (!pos) {
        entry.wrap.style.opacity = '0';
        continue;
      }
      const pct = clamp((ore.hp / Math.max(1, ore.maxHp)) * 100, 0, 100);
      entry.wrap.style.opacity = '1';
      entry.wrap.style.left = `${pos.sx.toFixed(1)}px`;
      entry.wrap.style.top = `${pos.sy.toFixed(1)}px`;
      entry.fill.style.width = `${pct.toFixed(1)}%`;
      entry.lag.style.width = `${pct.toFixed(1)}%`;
    }

    // Prune stale bar DOM nodes
    for (const key of barEls.keys()) {
      if (!seenKeys.has(key)) removeBarEl(key);
    }

    // Player LoL Q Cast Bar
    if (castingQ && castPayload) {
      const pPos = projectToScreen(lastPlayer.x, 0.4, lastPlayer.z, camera, width, height);
      if (pPos) {
        castBarEl.style.display = 'flex';
        castBarEl.style.left = `${pPos.sx.toFixed(1)}px`;
        castBarEl.style.top = `${(pPos.sy + 18).toFixed(1)}px`;
        castBarLabelEl.textContent = castPayload.def.name;
        const color = castPayload.def.color || '#38bdf8';
        castBarFillEl.style.width = `${clamp(castProgress * 100, 0, 100).toFixed(1)}%`;
        castBarFillEl.style.background = `linear-gradient(90deg, ${color}, #f8fafc)`;
      } else {
        castBarEl.style.display = 'none';
      }
    } else if (castBarEl) {
      castBarEl.style.display = 'none';
    }

    // Floating combat texts
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i];
      const pos = projectToScreen(f.x, f.y, f.z, camera, width, height);
      if (!pos) {
        f.el.style.opacity = '0';
        continue;
      }
      const t = clamp(f.age / f.life, 0, 1);
      const easeOut = 1 - Math.pow(1 - t, 3);
      const pop = f.kind === 'dodge'
        ? (t < 0.16 ? 0.65 + (t / 0.16) * 0.55 : 1.2 - 0.15 * Math.min(1, (t - 0.16) / 0.25))
        : (t < 0.14 ? 0.72 + (t / 0.14) * 0.46 : 1.18 - 0.26 * easeOut);
      const alpha = t < 0.62 ? 1 : clamp(1 - (t - 0.62) / 0.38, 0, 1);
      const tx = pos.sx + f.driftX * easeOut;
      const ty = pos.sy - f.riseY * easeOut;
      f.el.style.opacity = alpha.toFixed(3);
      f.el.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) translate(-50%, -50%) scale(${pop.toFixed(3)})`;
    }
  }

  // ── 1. LoL Move-Click Indicator (4 green converging chevrons + ring at y=0.22) ──
  function spawnMoveClickIndicator(x, z) {
    const group = new THREE.Group();
    group.position.set(x, 0.22, z);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(geoThinRing, ringMat);
    ring.position.y = -0.005;
    ring.scale.setScalar(0.35);
    group.add(ring);

    const centerMat = new THREE.MeshBasicMaterial({
      color: 0xbbf7d0,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const centerDot = new THREE.Mesh(geoUnitCircle, centerMat);
    centerDot.position.y = 0.005;
    centerDot.scale.setScalar(0.24);
    group.add(centerDot);

    const chevMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const chevrons = [];
    for (let i = 0; i < 4; i++) {
      const angle = Math.PI * 0.25 + (i * Math.PI) / 2;
      const c = new THREE.Mesh(geoMoveChevron, chevMat);
      // Orient inward toward center from angle
      c.rotation.y = -(angle + Math.PI);
      const rStart = 1.65;
      c.position.set(Math.cos(angle) * rStart, 0, Math.sin(angle) * rStart);
      c.scale.setScalar(0.82);
      group.add(c);
      chevrons.push({ mesh: c, angle });
    }

    indicatorLayer.add(group);
    moveIndicators.push({
      group,
      ring,
      ringMat,
      centerDot,
      centerMat,
      chevrons,
      chevMat,
      age: 0,
      life: 0.42,
    });
  }

  // ── Helper Particles & VFX ──
  function spawnBurstParticles(x, y, z, colorHex, count = 8, speed = 10, gravity = 28, scale = 0.75) {
    const baseColor = new THREE.Color(hexToInt(colorHex, 0x9ee8ff));
    for (let i = 0; i < count; i++) {
      const angle = randRange(0, Math.PI * 2);
      const spd = speed * randRange(0.45, 1.15);
      const mat = new THREE.MeshBasicMaterial({
        color: baseColor.clone().offsetHSL(randRange(-0.03, 0.03), 0, randRange(-0.08, 0.14)),
        transparent: true,
        opacity: 0.96,
      });
      const mesh = new THREE.Mesh(i % 2 === 0 ? geoChunkOct : geoUnitBox, mat);
      const s = scale * randRange(0.55, 1.25);
      mesh.position.set(x + randRange(-0.35, 0.35), y + randRange(0, 0.6), z + randRange(-0.35, 0.35));
      mesh.scale.set(s, s, s);
      mesh.rotation.set(randRange(0, 6), randRange(0, 6), randRange(0, 6));
      vfxLayer.add(mesh);

      particles.push({
        mesh,
        mat,
        vx: Math.cos(angle) * spd,
        vy: randRange(4.5, 12.5),
        vz: Math.sin(angle) * spd,
        rx: randRange(-10, 10),
        ry: randRange(-10, 10),
        gravity,
        age: 0,
        life: randRange(0.32, 0.68),
        floorY: 0.18,
      });
    }
  }

  function spawnExpandingRingVfx(x, z, colorHex, startR, endR, life = 0.32, y = 0.25, additive = true) {
    const mat = new THREE.MeshBasicMaterial({
      color: hexToInt(colorHex, 0x38bdf8),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const mesh = new THREE.Mesh(geoThickRing, mat);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(Math.max(0.1, startR));
    vfxLayer.add(mesh);

    vfxList.push({
      mesh,
      update(t) {
        const ease = 1 - Math.pow(1 - t, 3);
        const r = startR + (endR - startR) * ease;
        mesh.scale.setScalar(r);
        mat.opacity = (1 - t) * 0.9;
      },
      age: 0,
      life,
    });
  }

  function spawnVerticalBeamBurst(x, z, radius, colorHex, life = 0.4) {
    const group = new THREE.Group();
    group.position.set(x, 0.18, z);

    const outerMat = new THREE.MeshBasicMaterial({
      color: hexToInt(colorHex, 0xf97316),
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const outer = new THREE.Mesh(geoCylinderBeam, outerMat);
    outer.position.y = 9;
    outer.scale.set(radius * 0.92, 1, radius * 0.92);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const core = new THREE.Mesh(geoCylinderBeam, coreMat);
    core.position.y = 9;
    core.scale.set(radius * 0.42, 1, radius * 0.42);

    const flashMat = new THREE.MeshBasicMaterial({
      color: hexToInt(colorHex, 0xfef08a),
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const flash = new THREE.Mesh(geoUnitCircle, flashMat);
    flash.position.y = 0.05;
    flash.scale.setScalar(radius);

    group.add(outer, core, flash);
    vfxLayer.add(group);
    spawnExpandingRingVfx(x, z, colorHex, radius * 0.6, radius * 1.48, life * 0.9, 0.24, true);

    vfxList.push({
      mesh: group,
      update(t) {
        const shrink = 1 - Math.pow(t, 1.5);
        outer.scale.set(radius * (0.95 + t * 0.28) * shrink, 1, radius * (0.95 + t * 0.28) * shrink);
        core.scale.set(radius * 0.48 * shrink, 1, radius * 0.48 * shrink);
        outerMat.opacity = (1 - t) * 0.72;
        coreMat.opacity = (1 - t) * 0.95;
        flashMat.opacity = (1 - t) * 0.82;
        flash.scale.setScalar(radius * (1 + t * 0.35));
      },
      age: 0,
      life,
    });
  }

  function spawnSwordSlashArc(px, pz, angle, range, arcDeg, colorHex) {
    const arcRad = (arcDeg * Math.PI) / 180;
    const outerR = Math.max(2.6, range);
    const innerR = outerR * 0.48;
    const group = new THREE.Group();
    group.position.set(px, 1.35, pz);
    group.rotation.y = -angle; // map XZ angle where +X = 0, +Z = PI/2

    const arcGeo = new THREE.RingGeometry(innerR, outerR, 28, 1, -arcRad * 0.5, arcRad);
    arcGeo.rotateX(-Math.PI / 2);
    const rimGeo = new THREE.RingGeometry(outerR * 0.84, outerR * 1.03, 28, 1, -arcRad * 0.5, arcRad);
    rimGeo.rotateX(-Math.PI / 2);

    const slashMat = new THREE.MeshBasicMaterial({
      color: hexToInt(colorHex, 0xf8fafc),
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    const arcMesh = new THREE.Mesh(arcGeo, slashMat);
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    rimMesh.position.y = 0.04;
    group.add(arcMesh, rimMesh);
    vfxLayer.add(group);

    // Quick angled sweep + fade
    const startRot = -angle - arcRad * 0.2;
    const endRot = -angle + arcRad * 0.2;
    vfxList.push({
      mesh: group,
      update(t) {
        const ease = 1 - Math.pow(1 - t, 3);
        group.rotation.y = startRot + (endRot - startRot) * ease;
        const s = 0.78 + ease * 0.28;
        group.scale.set(s, 1, s);
        slashMat.opacity = (1 - t) * 0.58;
        rimMat.opacity = Math.pow(1 - t, 1.3) * 0.95;
      },
      age: 0,
      life: 0.24,
    });

    // Edge sparks along arc
    const sparkX = px + Math.cos(angle) * (range * 0.72);
    const sparkZ = pz + Math.sin(angle) * (range * 0.72);
    spawnBurstParticles(sparkX, 1.3, sparkZ, colorHex, 5, 9, 18, 0.42);
  }

  function spawnPickaxeSwingVfx(ix, iz, angle, colorHex) {
    const group = new THREE.Group();
    group.position.set(ix, 0.95, iz);
    group.rotation.y = -angle;

    // Overhead vertical impact streak
    const streakMat = new THREE.MeshBasicMaterial({
      color: hexToInt(colorHex, 0xfacc15),
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const streak = new THREE.Mesh(geoUnitPlane, streakMat);
    streak.rotation.x = Math.PI * 0.5;
    streak.scale.set(0.55, 1, 3.2);
    streak.position.set(0, 0.9, 0);
    group.add(streak);
    vfxLayer.add(group);

    spawnExpandingRingVfx(ix, iz, '#e5e7eb', 0.4, 2.3, 0.28, 0.24, false);
    spawnBurstParticles(ix, 1.1, iz, colorHex, 7, 8, 22, 0.42);

    vfxList.push({
      mesh: group,
      update(t) {
        streak.position.y = 1.4 - t * 1.1;
        streak.scale.set(0.55 * (1 - t * 0.5), 1, 3.0 * (1 - t * 0.6));
        streakMat.opacity = (1 - t) * 0.92;
      },
      age: 0,
      life: 0.2,
    });
  }

  // ── 2. Aim Preview (`setAimPreview`) ──
  function refreshAimVisual() {
    if (!aimState.enabled || aimState.gunLevel <= 0) {
      aimIndicatorGroup.visible = false;
      return;
    }
    const def = GUN_DEFS[clamp(aimState.gunLevel, 0, GUN_DEFS.length - 1)];
    if (!def || def.level === 0 || def.range <= 0) {
      aimIndicatorGroup.visible = false;
      return;
    }

    aimIndicatorGroup.visible = true;
    aimIndicatorGroup.position.set(lastPlayer.x, 0, lastPlayer.z);

    const tint = hexToInt(def.color, 0x38bdf8);
    aimRangeRingMat.color.setHex(tint);
    aimRangeFillMat.color.setHex(tint);
    aimCorridorFillMat.color.setHex(tint);

    aimRangeFill.scale.setScalar(def.range);
    aimRangeRing.scale.setScalar(def.range);

    let dx = aimState.aimX - lastPlayer.x;
    let dz = aimState.aimZ - lastPlayer.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) {
      dx = Math.cos(lastPlayer.yaw || 0);
      dz = Math.sin(lastPlayer.yaw || 0);
    } else {
      dx /= len;
      dz /= len;
    }
    const angle = Math.atan2(dz, dx);
    aimCorridorPivot.rotation.y = Math.PI * 0.5 - angle;

    const w = Math.max(1.2, (def.width || 1.1) * 1.45);
    const L = def.range;
    aimCorridorFill.scale.set(w, 1, L - 1.2);
    aimCorridorFill.position.set(0, 0, (L - 1.2) * 0.5);

    const edgeT = 0.16;
    aimEdgeL.scale.set(edgeT, 1, L - 1.2);
    aimEdgeL.position.set(-w * 0.5, 0.004, (L - 1.2) * 0.5);
    aimEdgeR.scale.set(edgeT, 1, L - 1.2);
    aimEdgeR.position.set(w * 0.5, 0.004, (L - 1.2) * 0.5);

    aimArrowMesh.position.set(0, 0.006, L - 1.5);
    aimArrowMesh.scale.set(w * 0.85, 1.5, 1.5);
  }

  function setAimPreview(enabled, aimX, aimZ, gunLevel) {
    aimState.enabled = !!enabled;
    if (typeof aimX === 'number') aimState.aimX = aimX;
    if (typeof aimZ === 'number') aimState.aimZ = aimZ;
    if (typeof gunLevel === 'number') aimState.gunLevel = gunLevel;
    refreshAimVisual();
  }

  // ── 3. Ezreal Q (`castQ`) & Modular Projectile Patterns ──
  function createPlayerProjectileMesh(def) {
    const group = new THREE.Group();
    const primary = hexToInt(def.color, 0x60a5fa);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailMat = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    let extraSpinner = null;
    if (def.pattern === 'arcane_orb') {
      const orbCore = new THREE.Mesh(geoSphereSm, coreMat);
      orbCore.scale.setScalar(2.0);
      const orbShell = new THREE.Mesh(geoSphereSm, glowMat);
      orbShell.scale.setScalar(3.3);
      const ring = new THREE.Mesh(geoThickRing, glowMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.scale.setScalar(1.9);
      extraSpinner = ring;
      const trail = new THREE.Mesh(geoUnitPlane, trailMat);
      trail.scale.set(1.9, 1, 6.2);
      trail.position.z = -3.1;
      group.add(orbShell, orbCore, ring, trail);
    } else if (def.pattern === 'pierce_lance') {
      const spear = new THREE.Mesh(geoConeBolt, coreMat);
      spear.scale.set(0.95, 0.95, 3.6);
      const sheath = new THREE.Mesh(geoConeBolt, glowMat);
      sheath.scale.set(1.65, 1.65, 4.1);
      const fin = new THREE.Mesh(geoUnitPlane, glowMat);
      fin.scale.set(2.8, 1, 1.4);
      fin.position.z = -0.8;
      const trail = new THREE.Mesh(geoUnitPlane, trailMat);
      trail.scale.set(1.2, 1, 9.0);
      trail.position.z = -4.6;
      group.add(sheath, spear, fin, trail);
    } else {
      // mystic_bolt & twin_bolt
      const scaleW = def.pattern === 'twin_bolt' ? 0.78 : 1.0;
      const bolt = new THREE.Mesh(geoConeBolt, coreMat);
      bolt.scale.set(0.85 * scaleW, 0.85 * scaleW, 2.2);
      const sheath = new THREE.Mesh(geoConeBolt, glowMat);
      sheath.scale.set(1.55 * scaleW, 1.55 * scaleW, 2.8);
      const trail = new THREE.Mesh(geoUnitPlane, trailMat);
      trail.scale.set(1.2 * scaleW, 1, 7.2);
      trail.position.z = -3.8;
      group.add(sheath, bolt, trail);
    }

    return { group, extraSpinner };
  }

  function spawnPlayerProjectiles(originX, originZ, dirX, dirZ, def) {
    const baseAngle = Math.atan2(dirZ, dirX);
    const sharedCastHits = new Set(); // ensures twin_bolt refunds once per distinct mob hit
    const perpX = -dirZ;
    const perpZ = dirX;

    const specs = def.pattern === 'twin_bolt'
      ? [
          { off: -0.56, dmg: Math.round(def.dmg * 0.65) },
          { off: 0.56, dmg: Math.round(def.dmg * 0.65) },
        ]
      : [{ off: 0, dmg: def.dmg }];

    // Muzzle flash ring
    spawnExpandingRingVfx(originX + dirX * 1.4, originZ + dirZ * 1.4, def.color, 0.3, 1.9, 0.22, 1.15, true);

    for (const spec of specs) {
      const sx = originX + dirX * 1.4 + perpX * spec.off;
      const sz = originZ + dirZ * 1.4 + perpZ * spec.off;
      const { group, extraSpinner } = createPlayerProjectileMesh(def);
      group.position.set(sx, 1.35, sz);
      group.rotation.y = Math.PI * 0.5 - baseAngle;
      projLayer.add(group);

      projectiles.push({
        owner: 'player',
        def,
        pattern: def.pattern,
        group,
        extraSpinner,
        x: sx,
        z: sz,
        prevX: sx,
        prevZ: sz,
        dirX,
        dirZ,
        speed: def.speed || 90,
        range: def.range || 40,
        traveled: 0,
        radius: Math.max(0.85, (def.width || 1.1) * 0.8),
        dmg: spec.dmg,
        pierceLeft: Math.max(1, def.pierce || 1),
        aoeSplash: def.aoeSplash || 0,
        color: def.color || '#60a5fa',
        hitMobs: new Set(),
        castRefundSet: sharedCastHits,
        cdRefund: def.cdRefund || 0,
      });
    }
  }

  function castQ(aimX, aimZ, gunLevel = 0) {
    const lvl = clamp(Math.floor(Number(gunLevel) || 0), 0, GUN_DEFS.length - 1);
    const def = GUN_DEFS[lvl] || GUN_DEFS[0];
    if (!def || def.level === 0 || def.pattern === 'none') {
      onToast?.('🔫 Silah yok — alt bardan silah seviyesi seç!');
      return false;
    }
    if (castingQ || qCooldown > 0.001) return false;

    let dx = aimX - lastPlayer.x;
    let dz = aimZ - lastPlayer.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) {
      dx = Math.cos(lastPlayer.yaw || 0);
      dz = Math.sin(lastPlayer.yaw || 0);
    } else {
      dx /= len;
      dz /= len;
    }

    castingQ = true;
    castTimer = 0;
    castDuration = def.castTime || 0.11;
    castProgress = 0;
    castPayload = {
      def,
      dirX: dx,
      dirZ: dz,
    };

    // Glowing muzzle windup gather ring
    if (castGatherMesh) {
      vfxLayer.remove(castGatherMesh);
      disposeObjectTree(castGatherMesh, sharedGeoms, sharedMats);
      castGatherMesh = null;
    }
    const gMat = new THREE.MeshBasicMaterial({
      color: hexToInt(def.color, 0x60a5fa),
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    castGatherMesh = new THREE.Mesh(geoThinRing, gMat);
    castGatherMesh.position.set(lastPlayer.x + dx * 1.15, 1.35, lastPlayer.z + dz * 1.15);
    castGatherMesh.scale.setScalar(1.8);
    vfxLayer.add(castGatherMesh);
    return true;
  }

  // ── 4. Procedural 3D Multi-Part Mob Models (`golem`, `wisp`, `drake` + Boss) ──
  function buildMobVisual(kind, primaryHex, isBoss) {
    const root = new THREE.Group();
    const scale = isBoss ? 1.65 : 1.0;

    const baseColor = new THREE.Color(hexToInt(primaryHex, 0x22a055));
    const darkColor = adjustColorHex(THREE, primaryHex, -0.22, -0.08);
    const brightColor = adjustColorHex(THREE, primaryHex, 0.24, 0.15);
    const eyeColor = isBoss ? 0xfef08a : 0xfff7ed;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: kind === 'wisp' ? 0.28 : 0.62,
      metalness: kind === 'golem' ? 0.25 : 0.18,
      emissive: baseColor.clone().multiplyScalar(isBoss ? 0.22 : 0.08),
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: darkColor,
      roughness: 0.78,
      metalness: 0.22,
    });
    const glowMat = new THREE.MeshBasicMaterial({
      color: brightColor,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeColor });

    const hitMaterials = [bodyMat, darkMat];
    const parts = {
      body: null,
      leftLimb: null,
      rightLimb: null,
      leftWing: null,
      rightWing: null,
      tail: null,
      halo: null,
      shards: [],
      crown: null,
      aura: null,
    };

    // Contact shadow
    const shadow = new THREE.Mesh(geoUnitCircle, matShadowDisc);
    shadow.position.y = 0.09;
    shadow.scale.setScalar(kind === 'drake' ? 2.15 : kind === 'wisp' ? 1.35 : 1.9);
    root.add(shadow);

    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    parts.body = bodyPivot;

    if (kind === 'golem') {
      // Heavy armored guardian
      const legL = new THREE.Mesh(geoUnitBox, darkMat);
      legL.scale.set(0.75, 1.35, 0.85);
      legL.position.set(-0.62, 0.68, 0);
      const legR = new THREE.Mesh(geoUnitBox, darkMat);
      legR.scale.set(0.75, 1.35, 0.85);
      legR.position.set(0.62, 0.68, 0);
      bodyPivot.add(legL, legR);

      const torso = new THREE.Mesh(geoUnitBox, bodyMat);
      torso.scale.set(2.15, 2.0, 1.45);
      torso.position.set(0, 2.15, 0);
      bodyPivot.add(torso);

      // Glowing chest core rune
      const core = new THREE.Mesh(geoChunkOct, glowMat);
      core.scale.set(1.35, 1.55, 0.65);
      core.position.set(0, 2.25, 0.78);
      bodyPivot.add(core);

      // Pauldrons + forearm gauntlets
      const armLPivot = new THREE.Group();
      armLPivot.position.set(-1.45, 2.65, 0);
      const shoulderL = new THREE.Mesh(geoUnitBox, darkMat);
      shoulderL.scale.set(1.05, 0.92, 1.15);
      const fistL = new THREE.Mesh(geoUnitBox, bodyMat);
      fistL.scale.set(0.85, 1.65, 0.95);
      fistL.position.set(-0.08, -1.15, 0.15);
      const spikeL = new THREE.Mesh(geoChunkOct, glowMat);
      spikeL.scale.set(0.7, 1.1, 0.7);
      spikeL.position.set(-0.1, 0.65, 0);
      armLPivot.add(shoulderL, fistL, spikeL);

      const armRPivot = new THREE.Group();
      armRPivot.position.set(1.45, 2.65, 0);
      const shoulderR = new THREE.Mesh(geoUnitBox, darkMat);
      shoulderR.scale.set(1.05, 0.92, 1.15);
      const fistR = new THREE.Mesh(geoUnitBox, bodyMat);
      fistR.scale.set(0.85, 1.65, 0.95);
      fistR.position.set(0.08, -1.15, 0.15);
      const spikeR = new THREE.Mesh(geoChunkOct, glowMat);
      spikeR.scale.set(0.7, 1.1, 0.7);
      spikeR.position.set(0.1, 0.65, 0);
      armRPivot.add(shoulderR, fistR, spikeR);

      bodyPivot.add(armLPivot, armRPivot);
      parts.leftLimb = armLPivot;
      parts.rightLimb = armRPivot;

      // Head + glowing visor eyes
      const head = new THREE.Mesh(geoUnitBox, darkMat);
      head.scale.set(1.18, 0.88, 1.08);
      head.position.set(0, 3.45, 0.12);
      const eyeL = new THREE.Mesh(geoUnitBox, eyeMat);
      eyeL.scale.set(0.24, 0.15, 0.1);
      eyeL.position.set(-0.28, 3.48, 0.68);
      const eyeR = new THREE.Mesh(geoUnitBox, eyeMat);
      eyeR.scale.set(0.24, 0.15, 0.1);
      eyeR.position.set(0.28, 3.48, 0.68);
      bodyPivot.add(head, eyeL, eyeR);
    } else if (kind === 'wisp') {
      // Floating elemental crystal spirit
      const coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.18, 0), bodyMat);
      coreMesh.scale.set(1.0, 1.38, 1.0);
      coreMesh.position.y = 2.6;
      bodyPivot.add(coreMesh);

      const innerCore = new THREE.Mesh(geoSphereSm, glowMat);
      innerCore.scale.setScalar(1.7);
      innerCore.position.y = 2.6;
      bodyPivot.add(innerCore);

      // Mask eyes
      const eyeL = new THREE.Mesh(geoUnitBox, eyeMat);
      eyeL.scale.set(0.26, 0.16, 0.14);
      eyeL.position.set(-0.34, 2.8, 0.82);
      const eyeR = new THREE.Mesh(geoUnitBox, eyeMat);
      eyeR.scale.set(0.26, 0.16, 0.14);
      eyeR.position.set(0.34, 2.8, 0.82);
      bodyPivot.add(eyeL, eyeR);

      // Floating tendrils underneath
      for (let i = 0; i < 3; i++) {
        const tend = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 5), darkMat);
        tend.rotation.x = Math.PI;
        const ang = (i * Math.PI * 2) / 3;
        tend.position.set(Math.cos(ang) * 0.45, 1.15, Math.sin(ang) * 0.45);
        bodyPivot.add(tend);
      }

      // Rotating arcane halo
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.62, 0.09, 6, 28),
        glowMat,
      );
      halo.position.y = 2.65;
      halo.rotation.x = Math.PI * 0.36;
      bodyPivot.add(halo);
      parts.halo = halo;

      // 2 orbiting shards
      for (let i = 0; i < 2; i++) {
        const shard = new THREE.Mesh(geoChunkOct, glowMat);
        shard.scale.set(0.8, 1.35, 0.8);
        bodyPivot.add(shard);
        parts.shards.push(shard);
      }
    } else {
      // 'drake' — sleek winged wyvern predator
      const chest = new THREE.Mesh(geoUnitBox, bodyMat);
      chest.scale.set(1.38, 1.15, 2.35);
      chest.position.set(0, 2.05, 0.1);
      bodyPivot.add(chest);

      const belly = new THREE.Mesh(geoUnitBox, darkMat);
      belly.scale.set(1.06, 0.42, 2.0);
      belly.position.set(0, 1.48, 0.12);
      bodyPivot.add(belly);

      // Neck & horned head
      const neck = new THREE.Mesh(geoUnitBox, bodyMat);
      neck.scale.set(0.76, 1.1, 0.82);
      neck.position.set(0, 2.65, 1.05);
      neck.rotation.x = 0.42;
      const head = new THREE.Mesh(geoUnitBox, darkMat);
      head.scale.set(0.92, 0.68, 1.35);
      head.position.set(0, 3.05, 1.65);
      const hornL = new THREE.Mesh(geoChunkOct, glowMat);
      hornL.scale.set(0.35, 0.95, 0.35);
      hornL.position.set(-0.38, 3.55, 1.35);
      hornL.rotation.x = -0.5;
      const hornR = new THREE.Mesh(hornL.geometry, glowMat);
      hornR.scale.copy(hornL.scale);
      hornR.position.set(0.38, 3.55, 1.35);
      hornR.rotation.x = -0.5;
      const eyeL = new THREE.Mesh(geoUnitBox, eyeMat);
      eyeL.scale.set(0.22, 0.14, 0.12);
      eyeL.position.set(-0.46, 3.12, 1.98);
      const eyeR = new THREE.Mesh(geoUnitBox, eyeMat);
      eyeR.scale.set(0.22, 0.14, 0.12);
      eyeR.position.set(0.46, 3.12, 1.98);
      bodyPivot.add(neck, head, hornL, hornR, eyeL, eyeR);

      // Articulated wings
      const wingMat = new THREE.MeshBasicMaterial({
        color: brightColor,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      });
      const wingLPivot = new THREE.Group();
      wingLPivot.position.set(-0.7, 2.45, 0.18);
      const sparL = new THREE.Mesh(geoUnitBox, darkMat);
      sparL.scale.set(2.4, 0.18, 0.24);
      sparL.position.set(-1.2, 0.1, -0.1);
      const flapL = new THREE.Mesh(geoUnitPlane, wingMat);
      flapL.scale.set(2.6, 1, 1.75);
      flapL.position.set(-1.35, 0, -0.65);
      wingLPivot.add(sparL, flapL);

      const wingRPivot = new THREE.Group();
      wingRPivot.position.set(0.7, 2.45, 0.18);
      const sparR = new THREE.Mesh(geoUnitBox, darkMat);
      sparR.scale.set(2.4, 0.18, 0.24);
      sparR.position.set(1.2, 0.1, -0.1);
      const flapR = new THREE.Mesh(geoUnitPlane, wingMat);
      flapR.scale.set(2.6, 1, 1.75);
      flapR.position.set(1.35, 0, -0.65);
      wingRPivot.add(sparR, flapR);

      bodyPivot.add(wingLPivot, wingRPivot);
      parts.leftWing = wingLPivot;
      parts.rightWing = wingRPivot;

      // Tail
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 1.9, -1.05);
      const tailA = new THREE.Mesh(geoUnitBox, darkMat);
      tailA.scale.set(0.55, 0.45, 1.75);
      tailA.position.set(0, -0.1, -0.82);
      const tailTip = new THREE.Mesh(geoChunkOct, glowMat);
      tailTip.scale.set(0.65, 0.55, 1.15);
      tailTip.position.set(0, -0.1, -1.78);
      tailPivot.add(tailA, tailTip);
      bodyPivot.add(tailPivot);
      parts.tail = tailPivot;
    }

    // Boss floating golden crown & ground aura ring
    if (isBoss) {
      const crown = new THREE.Group();
      crown.position.y = kind === 'wisp' ? 4.9 : 4.55;
      const crownMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 6, 20), crownMat);
      crownRing.rotation.x = Math.PI * 0.5;
      crown.add(crownRing);
      for (let i = 0; i < 5; i++) {
        const ang = (i * Math.PI * 2) / 5;
        const sp = new THREE.Mesh(geoCrownSpike, crownMat);
        sp.scale.set(0.55, 1.15, 0.55);
        sp.position.set(Math.cos(ang) * 0.92, 0.34, Math.sin(ang) * 0.92);
        crown.add(sp);
      }
      root.add(crown);
      parts.crown = crown;

      const auraMat = new THREE.MeshBasicMaterial({
        color: hexToInt(primaryHex, 0xfacc15),
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const aura = new THREE.Mesh(geoThinRing, auraMat);
      aura.position.y = 0.12;
      aura.scale.setScalar(2.65);
      root.add(aura);
      parts.aura = aura;
    }

    root.scale.setScalar(scale);
    return { root, parts, hitMaterials, baseColor, darkColor };
  }

  function createMob(zone, opts = {}) {
    const isBoss = !!opts.isBoss;
    const kind = opts.kind || zone.mobKind || 'golem';
    const tint = isBoss ? (zone.bossTint || '#1d8cf8') : (zone.mobTint || '#22a055');
    const visual = buildMobVisual(kind, tint, isBoss);
    const id = nextEntityId++;

    const tier = zone.tier || 0;
    const baseHp = isBoss
      ? Math.round(440 + tier * 68)
      : Math.round(92 + tier * 17);

    // LoL champion movement speeds (21.5 – 26.8 u/s)
    const speed = isBoss
      ? (kind === 'drake' ? 25.0 : kind === 'wisp' ? 23.6 : 22.2)
      : (kind === 'drake'
          ? randRange(24.4, 26.8)
          : kind === 'wisp'
            ? randRange(23.0, 25.0)
            : randRange(21.5, 23.4));

    const mob = {
      id,
      kind,
      isBoss,
      name: isBoss ? (zone.bossName || 'Boss') : (zone.mobName || 'Yaratık'),
      tint,
      x: opts.x ?? EXP_ARENA.x,
      z: opts.z ?? EXP_ARENA.z,
      yaw: 0,
      radius: isBoss ? 2.75 : (kind === 'wisp' ? 1.55 : 1.75),
      barY: isBoss ? 9.2 : (kind === 'wisp' ? 5.2 : 4.8),
      hp: baseHp,
      maxHp: baseHp,
      speed,
      alive: true,
      hitFlash: 0,
      knockVx: 0,
      knockVz: 0,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeTimer: randRange(1.5, 2.8),
      animPhase: randRange(0, Math.PI * 2),
      attackCd: randRange(isBoss ? 1.0 : 1.1, isBoss ? 1.8 : 2.6),
      dodgeStepCd: randRange(0, 1.5),
      dodgeStepTimer: 0,
      dodgeStepVx: 0,
      dodgeStepVz: 0,
      casting: false,
      castLockTimer: 0,
      dashing: null, // { dirX, dirZ, speed, timer, duration, halfWidth, dmg, hitPlayer, dodgeGiven }
      bossSkillIdx: 0,
      coinReward: Math.round((isBoss ? 1850 : 165) * (zone.mult || 1)),
      root: visual.root,
      parts: visual.parts,
      hitMaterials: visual.hitMaterials,
      baseColors: [visual.baseColor.clone(), visual.darkColor.clone()],
    };

    mob.root.position.set(mob.x, 0, mob.z);
    mobLayer.add(mob.root);
    mobs.push(mob);
    return mob;
  }

  function clearMobsOnly() {
    for (const mob of mobs) {
      mobLayer.remove(mob.root);
      disposeObjectTree(mob.root, sharedGeoms, sharedMats);
      removeBarEl(`mob_${mob.id}`);
    }
    mobs = [];
  }

  function clearCombatEntities() {
    clearMobsOnly();
    for (const t of telegraphs) {
      telegraphLayer.remove(t.group);
      disposeObjectTree(t.group, sharedGeoms, sharedMats);
    }
    telegraphs = [];
    for (const p of projectiles) {
      projLayer.remove(p.group);
      disposeObjectTree(p.group, sharedGeoms, sharedMats);
    }
    projectiles = [];
    for (const m of moveIndicators) {
      indicatorLayer.remove(m.group);
      disposeObjectTree(m.group, sharedGeoms, sharedMats);
    }
    moveIndicators = [];
    for (const v of vfxList) {
      vfxLayer.remove(v.mesh);
      disposeObjectTree(v.mesh, sharedGeoms, sharedMats);
    }
    vfxList = [];
    for (const pt of particles) {
      vfxLayer.remove(pt.mesh);
      pt.mat.dispose();
    }
    particles = [];
    if (castGatherMesh) {
      vfxLayer.remove(castGatherMesh);
      disposeObjectTree(castGatherMesh, sharedGeoms, sharedMats);
      castGatherMesh = null;
    }
    castingQ = false;
    castPayload = null;
    castProgress = 0;

    for (const f of floats) {
      f.el.remove();
    }
    floats.length = 0;
  }

  function spawnMobsForZone(zone, opts = {}) {
    if (zone) currentZone = zone;
    if (!opts.append) {
      clearMobsOnly();
      for (const t of telegraphs) {
        telegraphLayer.remove(t.group);
        disposeObjectTree(t.group, sharedGeoms, sharedMats);
      }
      telegraphs = [];
      projectiles = projectiles.filter((p) => {
        if (p.owner === 'enemy') {
          projLayer.remove(p.group);
          disposeObjectTree(p.group, sharedGeoms, sharedMats);
          return false;
        }
        return true;
      });
    }

    const center = opts.center || EXP_ARENA;
    const radius = opts.radius ?? (EXP_ARENA.r * 0.72);
    const count = opts.count ?? 4;
    const kinds = opts.mixedKinds ? ['golem', 'wisp', 'drake'] : null;

    for (let i = 0; i < count; i++) {
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + randRange(-0.22, 0.22);
      const r = radius * randRange(0.75, 1.02);
      const x = center.x + Math.cos(ang) * r;
      const z = center.z + Math.sin(ang) * r;
      const kind = kinds ? kinds[i % kinds.length] : (currentZone.mobKind || 'golem');
      createMob(currentZone, { x, z, kind, isBoss: false });
    }

    if (opts.includeBoss) {
      createMob(currentZone, {
        x: center.x,
        z: center.z - 5,
        kind: currentZone.mobKind || 'drake',
        isBoss: true,
      });
    }
    return mobs.filter((m) => m.alive);
  }

  function emitWaveChange() {
    onWaveChange?.(raidWave, raidMaxWaves, {
      active: raidActive,
      wave: raidWave,
      maxWaves: raidMaxWaves,
      remaining: mobs.filter((m) => m.alive).length,
      zoneId: currentZone?.id,
    });
  }

  function spawnRaidWave(waveNum) {
    raidWave = waveNum;
    if (waveNum === 1) {
      spawnMobsForZone(currentZone, { center: raidCenter, count: 4, includeBoss: false });
      onToast?.(`⚔️ Raid Dalga 1/${raidMaxWaves}: ${currentZone.mobName} sürüsü!`);
    } else if (waveNum === 2) {
      spawnMobsForZone(currentZone, { center: raidCenter, count: 6, mixedKinds: true, includeBoss: false });
      onToast?.(`⚔️ Raid Dalga 2/${raidMaxWaves}: Dikkat, yetenek atışları hızlandı!`);
    } else {
      spawnMobsForZone(currentZone, { center: raidCenter, count: 2, mixedKinds: true, includeBoss: true });
      onToast?.(`👑 BOSS DALGASI ${raidWave}/${raidMaxWaves}: ${currentZone.bossName}!`);
    }
    emitWaveChange();
  }

  function startRaid(zone) {
    if (zone) currentZone = zone;
    raidActive = true;
    raidPendingTimer = 0;
    raidCenter = { x: EXP_ARENA.x, z: EXP_ARENA.z };
    spawnRaidWave(1);
    return true;
  }

  // ── 5. Ground Skillshot Telegraphs & Enemy Skills (`y = 0.16..0.18`) ──
  function makeRectTelegraphVisual(length, width, borderHex = 0xff3b5c, fillHex = 0xff6b35) {
    const group = new THREE.Group();
    const bgMat = new THREE.MeshBasicMaterial({
      color: 0x18040b,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bg = new THREE.Mesh(geoUnitPlane, bgMat);
    bg.scale.set(width, 1, length);
    bg.position.set(0, 0.16, length * 0.5);

    const fillMat = new THREE.MeshBasicMaterial({
      color: fillHex,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const fill = new THREE.Mesh(geoUnitPlane, fillMat);
    fill.scale.set(width * 0.9, 1, 0.01);
    fill.position.set(0, 0.17, 0);

    const borderMat = new THREE.MeshBasicMaterial({
      color: borderHex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const edgeW = 0.22;
    const leftEdge = new THREE.Mesh(geoUnitPlane, borderMat);
    leftEdge.scale.set(edgeW, 1, length);
    leftEdge.position.set(-width * 0.5, 0.176, length * 0.5);

    const rightEdge = new THREE.Mesh(geoUnitPlane, borderMat);
    rightEdge.scale.set(edgeW, 1, length);
    rightEdge.position.set(width * 0.5, 0.176, length * 0.5);

    const endEdge = new THREE.Mesh(geoUnitPlane, borderMat);
    endEdge.scale.set(width + edgeW, 1, edgeW);
    endEdge.position.set(0, 0.176, length);

    const startEdge = new THREE.Mesh(geoUnitPlane, borderMat);
    startEdge.scale.set(width + edgeW, 1, edgeW);
    startEdge.position.set(0, 0.176, 0);

    group.add(bg, fill, leftEdge, rightEdge, endEdge, startEdge);
    return { group, fill, fillMat, borderMat };
  }

  function fireEnemyProjectile(ox, oz, dirX, dirZ, speed, length, radius, dmg, colorHex) {
    const angle = Math.atan2(dirZ, dirX);
    const group = new THREE.Group();
    group.position.set(ox, 1.35, oz);
    group.rotation.y = Math.PI * 0.5 - angle;

    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const glowMat = new THREE.MeshBasicMaterial({
      color: hexToInt(colorHex, 0xff3b5c),
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const trailMat = new THREE.MeshBasicMaterial({
      color: hexToInt(colorHex, 0xff6b35),
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const core = new THREE.Mesh(geoConeBolt, coreMat);
    core.scale.set(radius * 0.82, radius * 0.82, 1.9);
    const glow = new THREE.Mesh(geoConeBolt, glowMat);
    glow.scale.set(radius * 1.48, radius * 1.48, 2.5);
    const trail = new THREE.Mesh(geoUnitPlane, trailMat);
    trail.scale.set(radius * 1.2, 1, 5.8);
    trail.position.z = -3.0;
    group.add(glow, core, trail);

    projLayer.add(group);
    projectiles.push({
      owner: 'enemy',
      group,
      x: ox,
      z: oz,
      prevX: ox,
      prevZ: oz,
      dirX,
      dirZ,
      speed,
      range: length,
      traveled: 0,
      radius,
      dmg,
      color: colorHex,
      hitPlayer: false,
      dodgeGiven: false,
    });
  }

  function queueLineShot(mob, aimX, aimZ) {
    const dxRaw = aimX - mob.x;
    const dzRaw = aimZ - mob.z;
    const dist = Math.hypot(dxRaw, dzRaw) || 1;
    const dirX = dxRaw / dist;
    const dirZ = dzRaw / dist;
    const angle = Math.atan2(dirZ, dirX);

    const length = mob.isBoss ? 40 : 34;
    const width = mob.isBoss ? 3.2 : 2.8;
    const duration = 0.52;
    const vis = makeRectTelegraphVisual(length, width, 0xff3b5c, 0xfb923c);
    vis.group.position.set(mob.x, 0, mob.z);
    vis.group.rotation.y = Math.PI * 0.5 - angle;
    telegraphLayer.add(vis.group);

    mob.yaw = angle;
    mob.castLockTimer = duration + 0.1;

    telegraphs.push({
      kind: 'line_shot',
      mob,
      group: vis.group,
      fill: vis.fill,
      fillMat: vis.fillMat,
      borderMat: vis.borderMat,
      ox: mob.x,
      oz: mob.z,
      dirX,
      dirZ,
      length,
      width,
      age: 0,
      duration,
      dmg: (mob.isBoss ? 18 : 11) + (currentZone?.tier || 0) * 1.4,
      colorHex: mob.isBoss ? 0xfb923c : 0xff3b5c,
      updateProgress(t) {
        vis.fill.scale.z = Math.max(0.05, length * t);
        vis.fill.position.z = length * t * 0.5;
        if (t > 0.82) vis.borderMat.color.setHex(0xffffff);
      },
      fire() {
        fireEnemyProjectile(this.ox, this.oz, this.dirX, this.dirZ, 56, this.length, this.width * 0.48, this.dmg, this.colorHex);
      },
    });
  }

  function queueCircleAoe(mob, player) {
    // Predictive offset ahead of player movement
    const predLen = Math.min(7.5, Math.hypot(player.vx, player.vz) * 0.42);
    const vLen = Math.hypot(player.vx, player.vz);
    const tx = player.x + (vLen > 0.5 ? (player.vx / vLen) * predLen : 0);
    const tz = player.z + (vLen > 0.5 ? (player.vz / vLen) * predLen : 0);

    const r = mob.isBoss ? 5.0 : 4.4;
    const duration = 0.78;
    const group = new THREE.Group();
    group.position.set(tx, 0, tz);

    const bgMat = new THREE.MeshBasicMaterial({
      color: 0x18040b,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bg = new THREE.Mesh(geoUnitCircle, bgMat);
    bg.position.y = 0.16;
    bg.scale.setScalar(r);

    const fillMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const fill = new THREE.Mesh(geoUnitCircle, fillMat);
    fill.position.y = 0.17;
    fill.scale.setScalar(0.05);

    const borderGeo = new THREE.RingGeometry(r - 0.28, r, 48);
    borderGeo.rotateX(-Math.PI / 2);
    const borderMat = new THREE.MeshBasicMaterial({
      color: 0xff3b5c,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const border = new THREE.Mesh(borderGeo, borderMat);
    border.position.y = 0.18;

    // Inner rune cross ticks
    const tickMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const tickA = new THREE.Mesh(geoUnitPlane, tickMat);
    tickA.position.y = 0.175;
    tickA.scale.set(r * 1.6, 1, 0.14);
    const tickB = new THREE.Mesh(geoUnitPlane, tickMat);
    tickB.position.y = 0.175;
    tickB.scale.set(0.14, 1, r * 1.6);

    group.add(bg, fill, border, tickA, tickB);
    telegraphLayer.add(group);
    mob.castLockTimer = 0.35;

    telegraphs.push({
      kind: 'circle_aoe',
      mob,
      group,
      tx,
      tz,
      r,
      age: 0,
      duration,
      dmg: (mob.isBoss ? 22 : 14) + (currentZone?.tier || 0) * 1.6,
      updateProgress(t) {
        fill.scale.setScalar(Math.max(0.05, r * t));
        tickA.rotation.y = t * 1.4;
        tickB.rotation.y = t * 1.4;
        if (t > 0.84) {
          borderMat.color.setHex(0xffffff);
          fillMat.color.setHex(0xfef08a);
        }
      },
      fire() {
        spawnVerticalBeamBurst(this.tx, this.tz, this.r, mob.isBoss ? '#facc15' : '#f97316', 0.42);
        const dist = Math.hypot(lastPlayer.x - this.tx, lastPlayer.z - this.tz);
        if (dist <= this.r - 0.12) {
          damagePlayer(this.dmg, 'circle_aoe');
        } else if (dist <= this.r + 2.4) {
          triggerNearMissDodge();
        }
      },
    });
  }

  function queueDashLine(mob, aimX, aimZ) {
    const dxRaw = aimX - mob.x;
    const dzRaw = aimZ - mob.z;
    const dist = Math.hypot(dxRaw, dzRaw) || 1;
    const dirX = dxRaw / dist;
    const dirZ = dzRaw / dist;
    const angle = Math.atan2(dirZ, dirX);

    const length = mob.isBoss ? 25 : 20;
    const width = mob.isBoss ? 4.8 : 4.0;
    const duration = 0.65;
    const vis = makeRectTelegraphVisual(length, width, 0xf43f5e, 0xe11d48);
    vis.group.position.set(mob.x, 0, mob.z);
    vis.group.rotation.y = Math.PI * 0.5 - angle;
    telegraphLayer.add(vis.group);

    // Extra slam circle preview at end of dash
    const endRingMat = new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const endRing = new THREE.Mesh(geoThinRing, endRingMat);
    endRing.position.set(0, 0.18, length);
    endRing.scale.setScalar(width * 0.78);
    vis.group.add(endRing);

    mob.yaw = angle;
    mob.castLockTimer = duration + 0.34;

    telegraphs.push({
      kind: 'dash_line',
      mob,
      group: vis.group,
      dirX,
      dirZ,
      length,
      width,
      age: 0,
      duration,
      dmg: (mob.isBoss ? 24 : 15) + (currentZone?.tier || 0) * 1.5,
      updateProgress(t) {
        vis.fill.scale.z = Math.max(0.05, length * t);
        vis.fill.position.z = length * t * 0.5;
        endRing.scale.setScalar(width * (0.48 + 0.34 * t));
        if (t > 0.85) vis.borderMat.color.setHex(0xffffff);
      },
      fire() {
        if (!mob.alive) return;
        const dashDuration = 0.31;
        mob.dashing = {
          dirX: this.dirX,
          dirZ: this.dirZ,
          speed: this.length / dashDuration,
          timer: 0,
          duration: dashDuration,
          halfWidth: this.width * 0.52,
          dmg: this.dmg,
          hitPlayer: false,
          dodgeGiven: false,
          slamR: this.width * 0.84,
        };
      },
    });
  }

  function queueBossFanVolley(mob, aimX, aimZ) {
    const baseAngle = Math.atan2(aimZ - mob.z, aimX - mob.x);
    const spread = [-0.36, 0, 0.36]; // ~20.6 deg 3-way Ashe/Kha'Zix W fan
    const length = 36;
    const width = 2.4;
    const duration = 0.68;

    const group = new THREE.Group();
    group.position.set(mob.x, 0, mob.z);
    const lanes = [];
    for (const offset of spread) {
      const vis = makeRectTelegraphVisual(length, width, 0xfacc15, 0xf97316);
      vis.group.rotation.y = Math.PI * 0.5 - (baseAngle + offset);
      group.add(vis.group);
      lanes.push({ angle: baseAngle + offset, ...vis });
    }
    telegraphLayer.add(group);
    mob.yaw = baseAngle;
    mob.castLockTimer = duration + 0.16;

    telegraphs.push({
      kind: 'fan_volley',
      mob,
      group,
      ox: mob.x,
      oz: mob.z,
      lanes,
      length,
      width,
      age: 0,
      duration,
      dmg: 17 + (currentZone?.tier || 0) * 1.5,
      updateProgress(t) {
        for (const lane of this.lanes) {
          lane.fill.scale.z = Math.max(0.05, this.length * t);
          lane.fill.position.z = this.length * t * 0.5;
          if (t > 0.84) lane.borderMat.color.setHex(0xffffff);
        }
      },
      fire() {
        for (const lane of this.lanes) {
          fireEnemyProjectile(
            this.ox,
            this.oz,
            Math.cos(lane.angle),
            Math.sin(lane.angle),
            52,
            this.length,
            this.width * 0.45,
            this.dmg,
            0xfacc15,
          );
        }
      },
    });
  }

  function queueBossDonutRing(mob) {
    const cx = mob.x;
    const cz = mob.z;
    const innerR = 5.4;
    const outerR = 14.0;
    const duration = 1.05;

    const group = new THREE.Group();
    group.position.set(cx, 0, cz);

    const safeGeo = new THREE.RingGeometry(innerR - 0.25, innerR, 48);
    safeGeo.rotateX(-Math.PI / 2);
    const safeMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const safeRing = new THREE.Mesh(safeGeo, safeMat);
    safeRing.position.y = 0.18;

    const outerGeo = new THREE.RingGeometry(innerR, outerR, 56);
    outerGeo.rotateX(-Math.PI / 2);
    const bgMat = new THREE.MeshBasicMaterial({
      color: 0x20050d,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const bg = new THREE.Mesh(outerGeo, bgMat);
    bg.position.y = 0.16;

    const outerBorderGeo = new THREE.RingGeometry(outerR - 0.32, outerR, 56);
    outerBorderGeo.rotateX(-Math.PI / 2);
    const borderMat = new THREE.MeshBasicMaterial({
      color: 0xff3b5c,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const border = new THREE.Mesh(outerBorderGeo, borderMat);
    border.position.y = 0.18;

    const fillMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const fill = new THREE.Mesh(outerGeo, fillMat);
    fill.position.y = 0.168;

    const sweepMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const sweepRing = new THREE.Mesh(geoThinRing, sweepMat);
    sweepRing.position.y = 0.176;
    sweepRing.scale.setScalar(innerR);

    group.add(bg, fill, sweepRing, border, safeRing);
    telegraphLayer.add(group);
    mob.castLockTimer = duration + 0.25;

    telegraphs.push({
      kind: 'donut_ring',
      mob,
      group,
      cx,
      cz,
      innerR,
      outerR,
      age: 0,
      duration,
      dmg: 26 + (currentZone?.tier || 0) * 1.8,
      updateProgress(t) {
        sweepRing.scale.setScalar(this.innerR + (this.outerR - this.innerR) * t);
        fillMat.opacity = 0.14 + t * 0.56;
        if (t > 0.85) {
          borderMat.color.setHex(0xffffff);
          fillMat.color.setHex(0xfb7185);
        }
      },
      fire() {
        spawnExpandingRingVfx(this.cx, this.cz, '#fb7185', this.innerR, this.outerR, 0.38, 0.65, true);
        spawnExpandingRingVfx(this.cx, this.cz, '#fef08a', this.innerR * 0.95, this.outerR * 1.04, 0.28, 1.35, true);
        const d = Math.hypot(lastPlayer.x - this.cx, lastPlayer.z - this.cz);
        if (d >= this.innerR && d <= this.outerR) {
          damagePlayer(this.dmg, 'donut_ring');
        } else if (d < this.innerR && d >= this.innerR - 2.4) {
          triggerNearMissDodge();
        } else if (d > this.outerR && d <= this.outerR + 2.4) {
          triggerNearMissDodge();
        }
      },
    });
  }

  function queueBossCrossBeam(mob) {
    const cx = mob.x;
    const cz = mob.z;
    const halfLen = 28;
    const width = 3.1;
    const duration = 0.95;
    const fireDur = 0.45;
    const rotSpeed = 0.42;
    const startAngle = Math.atan2(lastPlayer.z - cz, lastPlayer.x - cx) + Math.PI * 0.25;

    const group = new THREE.Group();
    group.position.set(cx, 0, cz);
    group.rotation.y = -startAngle;

    const arms = [];
    for (let i = 0; i < 4; i++) {
      const vis = makeRectTelegraphVisual(halfLen, width, 0xf43f5e, 0xfacc15);
      vis.group.rotation.y = (i * Math.PI) / 2;
      group.add(vis.group);
      arms.push(vis);
    }
    telegraphLayer.add(group);
    mob.castLockTimer = duration + fireDur;

    telegraphs.push({
      kind: 'cross_beam',
      mob,
      group,
      cx,
      cz,
      halfLen,
      width,
      angle: startAngle,
      rotSpeed,
      age: 0,
      duration,
      activeDur: fireDur,
      firing: false,
      activeAge: 0,
      beamMeshes: null,
      hitPlayer: false,
      dodgeGiven: false,
      dmg: 24 + (currentZone?.tier || 0) * 1.8,
      updateProgress(t, dt) {
        if (!this.firing) {
          this.angle += this.rotSpeed * 0.55 * dt;
          this.group.rotation.y = -this.angle;
          for (const arm of arms) {
            arm.fill.scale.z = Math.max(0.05, this.halfLen * t);
            arm.fill.position.z = this.halfLen * t * 0.5;
            if (t > 0.85) arm.borderMat.color.setHex(0xffffff);
          }
        }
      },
      fire() {
        // Transitions into active rotating laser phase
        this.firing = true;
        this.activeAge = 0;
        for (const arm of arms) {
          arm.fillMat.opacity = 0.22;
          arm.borderMat.opacity = 0.45;
        }
        const laserGroup = new THREE.Group();
        const beamOuterMat = new THREE.MeshBasicMaterial({
          color: 0xf97316,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const beamCoreMat = new THREE.MeshBasicMaterial({
          color: 0xffffff,
          transparent: true,
          opacity: 0.96,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        for (let i = 0; i < 2; i++) {
          const outer = new THREE.Mesh(geoUnitBox, beamOuterMat);
          outer.scale.set(this.width * 0.92, 1.5, this.halfLen * 2);
          outer.position.y = 1.25;
          outer.rotation.y = (i * Math.PI) / 2;

          const core = new THREE.Mesh(geoUnitBox, beamCoreMat);
          core.scale.set(this.width * 0.38, 1.0, this.halfLen * 2);
          core.position.y = 1.3;
          core.rotation.y = (i * Math.PI) / 2;
          laserGroup.add(outer, core);
        }
        this.group.add(laserGroup);
        this.beamMeshes = { laserGroup, beamOuterMat, beamCoreMat };
      },
      updateActive(dt) {
        this.activeAge += dt;
        this.angle += this.rotSpeed * dt;
        this.group.rotation.y = -this.angle;
        const fade = clamp(1 - this.activeAge / this.activeDur, 0, 1);
        if (this.beamMeshes) {
          this.beamMeshes.beamOuterMat.opacity = fade * 0.85;
          this.beamMeshes.beamCoreMat.opacity = fade * 0.98;
        }
        // Check player against both perpendicular beam axes
        const c = Math.cos(this.angle);
        const s = Math.sin(this.angle);
        const axes = [
          { dx: c, dz: s },
          { dx: -s, dz: c },
        ];
        let minEdge = Infinity;
        let hit = false;
        for (const ax of axes) {
          const a = pointInOrientedRect(lastPlayer.x, lastPlayer.z, this.cx, this.cz, ax.dx, ax.dz, this.halfLen, this.width * 0.45);
          const b = pointInOrientedRect(lastPlayer.x, lastPlayer.z, this.cx, this.cz, -ax.dx, -ax.dz, this.halfLen, this.width * 0.45);
          if (a.inside || b.inside) {
            hit = true;
            break;
          }
          minEdge = Math.min(minEdge, a.edgeDist, b.edgeDist);
        }
        if (hit && !this.hitPlayer) {
          this.hitPlayer = true;
          damagePlayer(this.dmg, 'cross_beam');
        } else if (!hit && !this.hitPlayer && !this.dodgeGiven && minEdge <= 2.4) {
          this.dodgeGiven = true;
          triggerNearMissDodge();
        }
        return this.activeAge >= this.activeDur;
      },
    });
  }

  function damagePlayer(amount, sourceKind) {
    if (playerIFrame > 0) return;
    playerIFrame = 0.28;
    const dmg = Math.max(1, Math.round(amount));
    onPlayerDamage?.(dmg, { source: sourceKind });
    spawnFloatingText(`-${dmg}`, lastPlayer.x, 3.1, lastPlayer.z, {
      color: '#ff5d73',
      size: 16,
      riseY: 46,
      life: 0.72,
    });
    spawnBurstParticles(lastPlayer.x, 1.4, lastPlayer.z, '#ff3b5c', 6, 8, 20, 0.38);
  }

  function triggerNearMissDodge() {
    dodges += 1;
    spawnFloatingText('⚡ DODGE!', lastPlayer.x, 4.1, lastPlayer.z, {
      kind: 'dodge',
      riseY: 56,
      driftX: randRange(-8, 8),
      life: 0.96,
    });
    spawnExpandingRingVfx(lastPlayer.x, lastPlayer.z, '#67e8f9', 0.8, 2.8, 0.32, 0.28, true);
  }

  function damageMob(mob, amount, colorHex = '#ffffff', knockDirX = 0, knockDirZ = 0, knockForce = 0) {
    if (!mob || !mob.alive) return;
    const dmg = Math.max(1, Math.round(amount));
    mob.hp = Math.max(0, mob.hp - dmg);
    mob.hitFlash = 0.14;
    if (knockForce > 0 && !mob.isBoss) {
      mob.knockVx += knockDirX * knockForce;
      mob.knockVz += knockDirZ * knockForce;
    }

    spawnFloatingText(String(dmg), mob.x, mob.barY - 0.8, mob.z, {
      color: colorHex,
      size: mob.isBoss ? 17 : 15,
      life: 0.72,
    });
    spawnBurstParticles(mob.x, 1.6, mob.z, colorHex, 5, 9, 24, mob.isBoss ? 0.65 : 0.48);

    if (mob.hp <= 0) {
      mob.alive = false;
      kills += 1;
      mobLayer.remove(mob.root);
      disposeObjectTree(mob.root, sharedGeoms, sharedMats);
      removeBarEl(`mob_${mob.id}`);

      spawnBurstParticles(mob.x, 1.8, mob.z, mob.tint, mob.isBoss ? 22 : 12, mob.isBoss ? 16 : 12, 26, mob.isBoss ? 1.1 : 0.72);
      spawnExpandingRingVfx(mob.x, mob.z, mob.tint, 0.6, mob.isBoss ? 6.8 : 3.6, 0.44, 0.25, true);

      onCoins?.(mob.coinReward, 'mob', mob);
      spawnFloatingText(`+₺${formatCoins(mob.coinReward)}`, mob.x, mob.isBoss ? 5.2 : 3.2, mob.z, {
        kind: 'gold',
        riseY: 54,
        life: 1.0,
      });

      if (mob.isBoss) {
        onToast?.(`👑 ${mob.name} yenildi! +₺${formatCoins(mob.coinReward)}`);
      }
      if (raidActive) {
        emitWaveChange();
      }
    }
  }

  // ── 6. Ore Registration & Strict LMB Tool Separation ──
  function registerOreNodes(nodes = []) {
    // Clean old ore HP bars only
    for (const old of oreNodes) removeBarEl(`ore_${old.id}`);
    oreNodes = (Array.isArray(nodes) ? nodes : []).map((raw, idx) => {
      const oreMeta = raw.ore || ORES.find((o) => o.id === raw.id) || null;
      const x = typeof raw.x === 'number' ? raw.x : raw.mesh?.position?.x ?? 0;
      const z = typeof raw.z === 'number' ? raw.z : raw.mesh?.position?.z ?? 0;
      const maxHp = raw.maxHp ?? raw.hp ?? oreMeta?.hp ?? 3;
      return {
        ...raw,
        id: raw.id ?? `ore_${idx}_${nextEntityId++}`,
        x,
        z,
        hp: raw.hp ?? maxHp,
        maxHp,
        price: raw.price ?? oreMeta?.price ?? 520,
        color: raw.color ?? oreMeta?.color ?? '#9ee8ff',
        name: raw.name ?? oreMeta?.name ?? 'Maden',
        radius: raw.radius ?? raw.r ?? 2.35,
        barY: raw.barY ?? 3.4,
        mined: !!raw.mined,
        baseX: raw.mesh?.position?.x ?? x,
        baseZ: raw.mesh?.position?.z ?? z,
        shakeTimer: 0,
      };
    });
  }

  function findMobAt(worldX, worldZ, extraTol = 2.0) {
    let best = null;
    let bestD = Infinity;
    for (const mob of mobs) {
      if (!mob.alive) continue;
      const d = Math.hypot(worldX - mob.x, worldZ - mob.z);
      if (d <= mob.radius + extraTol && d < bestD) {
        bestD = d;
        best = mob;
      }
    }
    return best;
  }

  function findOreAt(worldX, worldZ, extraTol = 2.0) {
    let best = null;
    let bestD = Infinity;
    for (const ore of oreNodes) {
      if (ore.mined) continue;
      const d = Math.hypot(worldX - ore.x, worldZ - ore.z);
      if (d <= ore.radius + extraTol && d < bestD) {
        bestD = d;
        best = ore;
      }
    }
    return best;
  }

  function setTargetMobOrOreAt(worldX, worldZ, activeHand) {
    if (activeHand === 'sword') {
      const mob = findMobAt(worldX, worldZ, 2.2);
      return mob ? { type: 'mob', target: mob, x: mob.x, z: mob.z } : null;
    }
    if (activeHand === 'pickaxe') {
      const ore = findOreAt(worldX, worldZ, 2.2);
      if (ore) return { type: 'ore', target: ore, x: ore.x, z: ore.z };
      const mob = findMobAt(worldX, worldZ, 2.1);
      if (mob) {
        onToast?.('⛏️ Kazma sadece madenlere vurur! Yaratıklar için [1] Kılıç veya [Q] Silah.');
      }
      return null;
    }
    return null;
  }

  function swingPrimary(aimX, aimZ, activeHand, swordLevel = 1, pickaxeLevel = 1) {
    const px = lastPlayer.x;
    const pz = lastPlayer.z;
    let dx = aimX - px;
    let dz = aimZ - pz;
    const aimLen = Math.hypot(dx, dz);
    if (aimLen < 0.05) {
      dx = Math.cos(lastPlayer.yaw || 0);
      dz = Math.sin(lastPlayer.yaw || 0);
    } else {
      dx /= aimLen;
      dz /= aimLen;
    }
    const aimAngle = Math.atan2(dz, dx);

    // ── Sword: ONLY hits mobs, NEVER damages ores ──
    if (activeHand === 'sword') {
      const sIdx = clamp(Math.floor((swordLevel || 1) - 1), 0, SWORD_DEFS.length - 1);
      const def = SWORD_DEFS[sIdx] || SWORD_DEFS[0];

      // If clicking directly on a distant mob, return chase target without wasting CD
      const clickedMob = findMobAt(aimX, aimZ, 2.6);
      if (clickedMob) {
        const distToMob = Math.hypot(clickedMob.x - px, clickedMob.z - pz);
        if (distToMob > def.range + clickedMob.radius * 0.72) {
          return { chase: { type: 'mob', target: clickedMob } };
        }
      }

      if (attackCooldown > 0.001) return { hit: false, onCooldown: true, type: 'sword' };
      attackCooldown = def.cd;

      spawnSwordSlashArc(px, pz, aimAngle, def.range, def.arcDeg, def.color);

      const halfArc = ((def.arcDeg * 0.5) * Math.PI) / 180;
      let hitCount = 0;
      for (let i = mobs.length - 1; i >= 0; i--) {
        const mob = mobs[i];
        if (!mob.alive) continue;
        const mx = mob.x - px;
        const mz = mob.z - pz;
        const d = Math.hypot(mx, mz);
        if (d > def.range + mob.radius) continue;
        const delta = Math.abs(wrapAngle(Math.atan2(mz, mx) - aimAngle));
        if (delta <= halfArc || d < 2.8) {
          const nd = d > 0.05 ? d : 1;
          damageMob(mob, def.dmg, def.color, mx / nd, mz / nd, 10.5);
          hitCount += 1;
        }
      }
      return { hit: hitCount > 0, count: hitCount, type: 'sword' };
    }

    // ── Pickaxe: ONLY mines oreNodes, NEVER damages mobs ──
    if (activeHand === 'pickaxe') {
      const pIdx = clamp(Math.floor((pickaxeLevel || 1) - 1), 0, PICKAXE_DEFS.length - 1);
      const def = PICKAXE_DEFS[pIdx] || PICKAXE_DEFS[0];

      const clickedOre = findOreAt(aimX, aimZ, 2.7);
      const clickedMob = findMobAt(aimX, aimZ, 2.2);

      // Clicking a mob with pickaxe warns clearly and NEVER damages it
      if (clickedMob && !clickedOre) {
        onToast?.('⛏️ Kazma sadece madenlere vurur! Yaratıklar için [Sol Tık] Silah veya [E] Kılıç.');
        return { hit: false, blockedByTool: true, type: 'pickaxe' };
      }

      // Clicking a distant ore returns chase instruction
      if (clickedOre) {
        const distToOre = Math.hypot(clickedOre.x - px, clickedOre.z - pz);
        if (distToOre > def.range + clickedOre.radius * 0.72) {
          return { chase: { type: 'ore', target: clickedOre } };
        }
      }

      if (attackCooldown > 0.001) return { hit: false, onCooldown: true, type: 'pickaxe' };
      attackCooldown = def.cd;

      // Pick best unmined ore within range biased along aim
      let targetOre = null;
      let bestScore = Infinity;
      for (const ore of oreNodes) {
        if (ore.mined) continue;
        const ox = ore.x - px;
        const oz = ore.z - pz;
        const d = Math.hypot(ox, oz);
        if (d > def.range + ore.radius) continue;
        const delta = Math.abs(wrapAngle(Math.atan2(oz, ox) - aimAngle));
        const score = d + delta * 2.2;
        if (score < bestScore) {
          bestScore = score;
          targetOre = ore;
        }
      }

      const swingX = targetOre ? targetOre.x : px + dx * Math.min(aimLen || 4.0, def.range * 0.65);
      const swingZ = targetOre ? targetOre.z : pz + dz * Math.min(aimLen || 4.0, def.range * 0.65);
      spawnPickaxeSwingVfx(swingX, swingZ, aimAngle, def.color);

      if (!targetOre) {
        return { hit: false, type: 'pickaxe' };
      }

      targetOre.hp = Math.max(0, targetOre.hp - def.power);
      targetOre.shakeTimer = 0.22;
      spawnBurstParticles(targetOre.x, 1.35, targetOre.z, targetOre.color, 6, 8, 25, 0.48);
      spawnFloatingText(`-${def.power}`, targetOre.x, targetOre.barY - 0.5, targetOre.z, {
        color: '#e2e8f0',
        size: 14,
        life: 0.62,
      });

      if (targetOre.hp <= 0) {
        targetOre.mined = true;
        if (targetOre.mesh) targetOre.mesh.visible = false;
        if (targetOre.group && targetOre.group !== targetOre.mesh) targetOre.group.visible = false;
        removeBarEl(`ore_${targetOre.id}`);

        // Shatter rock chips + coin reward
        spawnBurstParticles(targetOre.x, 1.5, targetOre.z, targetOre.color, 13, 13, 30, 0.72);
        spawnBurstParticles(targetOre.x, 1.1, targetOre.z, '#9ca3af', 6, 9, 28, 0.56);
        spawnExpandingRingVfx(targetOre.x, targetOre.z, targetOre.color, 0.5, 3.6, 0.36, 0.24, true);

        const reward = Math.round((targetOre.price || 520) * (currentZone?.mult || 1));
        onCoins?.(reward, 'mine', targetOre);
        spawnFloatingText(`+₺${formatCoins(reward)}`, targetOre.x, targetOre.barY + 0.2, targetOre.z, {
          kind: 'gold',
          riseY: 54,
          life: 1.05,
        });
        return { hit: true, mined: true, ore: targetOre, reward, type: 'pickaxe' };
      }

      return { hit: true, mined: false, ore: targetOre, type: 'pickaxe' };
    }

    return { hit: false };
  }

  // ── 7. Main Simulation Loop (`update`) ──
  function chooseAndCastMobSkill(mob, player) {
    const dist = Math.hypot(player.x - mob.x, player.z - mob.z);
    if (mob.isBoss) {
      const idx = mob.bossSkillIdx % 5;
      mob.bossSkillIdx += 1;
      if (idx === 0) {
        queueBossFanVolley(mob, player.x, player.z);
      } else if (idx === 1) {
        queueBossDonutRing(mob);
      } else if (idx === 2) {
        queueBossCrossBeam(mob);
      } else if (idx === 3) {
        queueCircleAoe(mob, player);
        queueLineShot(mob, player.x, player.z);
      } else {
        queueDashLine(mob, player.x, player.z);
      }
      mob.attackCd = randRange(1.65, 2.25);
      return;
    }

    // Normal mob skill variety
    const roll = Math.random();
    if (mob.kind === 'wisp') {
      if (roll < 0.56) queueLineShot(mob, player.x, player.z);
      else queueCircleAoe(mob, player);
    } else if (mob.kind === 'drake') {
      if (roll < 0.48) queueDashLine(mob, player.x, player.z);
      else if (roll < 0.84) queueLineShot(mob, player.x, player.z);
      else queueCircleAoe(mob, player);
    } else {
      // golem
      if (roll < 0.42 && dist < 24) queueDashLine(mob, player.x, player.z);
      else if (roll < 0.78) queueCircleAoe(mob, player);
      else queueLineShot(mob, player.x, player.z);
    }
    mob.attackCd = randRange(1.75, 2.75);
  }

  function update(time, rawDt, ctx = {}) {
    lastTime = time || lastTime + (rawDt || 0.016);
    const dt = clamp(rawDt || 0.016, 0.001, 0.05);
    if (ctx.zone) currentZone = ctx.zone;
    lastPlayer = getPlayerPos(ctx.player, lastPlayer);
    const bounds = getBounds(ctx.sceneBounds);
    const isBlocked = typeof ctx.isBlocked === 'function' ? ctx.isBlocked : null;

    // Cooldowns & windup cast bar
    qCooldown = Math.max(0, qCooldown - dt);
    attackCooldown = Math.max(0, attackCooldown - dt);
    playerIFrame = Math.max(0, playerIFrame - dt);

    if (castingQ && castPayload) {
      castTimer += dt;
      castProgress = clamp(castTimer / Math.max(0.02, castDuration), 0, 1);
      if (castGatherMesh) {
        castGatherMesh.position.set(
          lastPlayer.x + castPayload.dirX * 1.15,
          1.35,
          lastPlayer.z + castPayload.dirZ * 1.15,
        );
        castGatherMesh.scale.setScalar(1.85 - castProgress * 1.35);
      }
      if (castTimer >= castDuration) {
        const { def, dirX, dirZ } = castPayload;
        castingQ = false;
        castPayload = null;
        castProgress = 0;
        if (castGatherMesh) {
          vfxLayer.remove(castGatherMesh);
          disposeObjectTree(castGatherMesh, sharedGeoms, sharedMats);
          castGatherMesh = null;
        }
        qMaxCooldown = def.cd;
        qCooldown = def.cd;
        spawnPlayerProjectiles(lastPlayer.x, lastPlayer.z, dirX, dirZ, def);
      }
    }

    // Keep aim indicator locked to player smoothly
    if (aimState.enabled) {
      aimIndicatorGroup.position.set(lastPlayer.x, 0, lastPlayer.z);
    }

    // Update LoL Move-Click Indicators (0.42s crisp convergence)
    for (let i = moveIndicators.length - 1; i >= 0; i--) {
      const ind = moveIndicators[i];
      ind.age += dt;
      const t = clamp(ind.age / ind.life, 0, 1);
      const easeOut = 1 - Math.pow(1 - t, 3);
      const alpha = Math.pow(1 - t, 1.35);

      ind.ring.scale.setScalar(0.35 + easeOut * 1.55);
      ind.ringMat.opacity = alpha * 0.92;
      ind.centerDot.scale.setScalar(Math.max(0.02, 0.28 * (1 - t)));
      ind.centerMat.opacity = clamp(1 - t * 1.4, 0, 1);

      const r = 1.65 - easeOut * 1.24;
      for (const ch of ind.chevrons) {
        ch.mesh.position.set(Math.cos(ch.angle) * r, 0, Math.sin(ch.angle) * r);
        ch.mesh.scale.setScalar(0.84 - t * 0.22);
      }
      ind.chevMat.opacity = alpha;

      if (ind.age >= ind.life) {
        indicatorLayer.remove(ind.group);
        ind.ringMat.dispose();
        ind.centerMat.dispose();
        ind.chevMat.dispose();
        moveIndicators.splice(i, 1);
      }
    }

    // Update mobs (LoL-speed movement, smart kiting/spacing, dash slam, animations)
    const aliveMobs = mobs.filter((m) => m.alive);
    for (let i = 0; i < aliveMobs.length; i++) {
      const mob = aliveMobs[i];
      mob.animPhase += dt * (mob.isBoss ? 5.2 : 6.4);
      mob.hitFlash = Math.max(0, mob.hitFlash - dt);
      mob.castLockTimer = Math.max(0, mob.castLockTimer - dt);
      mob.dodgeStepCd = Math.max(0, mob.dodgeStepCd - dt);
      mob.dodgeStepTimer = Math.max(0, mob.dodgeStepTimer - dt);

      // Hit flash visual
      for (let m = 0; m < mob.hitMaterials.length; m++) {
        const mat = mob.hitMaterials[m];
        if (mob.hitFlash > 0) {
          mat.color.setHex(0xffffff);
        } else {
          mat.color.copy(mob.baseColors[m]);
        }
      }

      // Active Dash / Slam overrides standard AI motion
      if (mob.dashing) {
        const d = mob.dashing;
        d.timer += dt;
        const stepX = d.dirX * d.speed * dt;
        const stepZ = d.dirZ * d.speed * dt;
        const prevX = mob.x;
        const prevZ = mob.z;
        const nx = clamp(mob.x + stepX, bounds.minX, bounds.maxX);
        const nz = clamp(mob.z + stepZ, bounds.minZ, bounds.maxZ);
        if (!isBlocked || !isBlocked(nx, nz, 0.9)) {
          mob.x = nx;
          mob.z = nz;
        }
        // Subtle trail afterimage burst
        if (Math.random() < 0.65) {
          spawnExpandingRingVfx(mob.x, mob.z, mob.tint, 0.5, 1.8, 0.18, 0.3, true);
        }
        // Check dash collision against player
        const dSq = pointToSegmentDistSq(lastPlayer.x, lastPlayer.z, prevX, prevZ, mob.x, mob.z);
        if (dSq <= Math.pow(d.halfWidth, 2)) {
          if (!d.hitPlayer) {
            d.hitPlayer = true;
            damagePlayer(d.dmg, 'dash_line');
          }
        } else if (!d.hitPlayer && !d.dodgeGiven && dSq <= Math.pow(d.halfWidth + 2.4, 2)) {
          d.dodgeGiven = true;
          triggerNearMissDodge();
        }
        if (d.timer >= d.duration) {
          // End slam shockwave
          spawnVerticalBeamBurst(mob.x, mob.z, d.slamR, '#f43f5e', 0.32);
          const slamDist = Math.hypot(lastPlayer.x - mob.x, lastPlayer.z - mob.z);
          if (!d.hitPlayer && slamDist <= d.slamR) {
            damagePlayer(d.dmg, 'dash_slam');
          } else if (!d.hitPlayer && !d.dodgeGiven && slamDist <= d.slamR + 2.4) {
            triggerNearMissDodge();
          }
          mob.dashing = null;
        }
      } else {
        // Knockback decay
        if (Math.abs(mob.knockVx) > 0.1 || Math.abs(mob.knockVz) > 0.1) {
          const kx = clamp(mob.x + mob.knockVx * dt, bounds.minX, bounds.maxX);
          const kz = clamp(mob.z + mob.knockVz * dt, bounds.minZ, bounds.maxZ);
          if (!isBlocked || !isBlocked(kx, kz, 0.8)) {
            mob.x = kx;
            mob.z = kz;
          }
          mob.knockVx *= Math.pow(0.06, dt);
          mob.knockVz *= Math.pow(0.06, dt);
        }

        const toPx = lastPlayer.x - mob.x;
        const toPz = lastPlayer.z - mob.z;
        const dist = Math.hypot(toPx, toPz) || 0.001;
        const dirX = toPx / dist;
        const dirZ = toPz / dist;

        // Smart spacing & lateral strafing AI
        mob.strafeTimer -= dt;
        if (mob.strafeTimer <= 0) {
          mob.strafeDir *= -1;
          mob.strafeTimer = randRange(1.4, 2.7);
        }

        if (mob.castLockTimer <= 0) {
          mob.yaw = Math.atan2(dirZ, dirX);
          const minR = mob.isBoss ? 14 : (mob.kind === 'wisp' ? 18 : 13);
          const maxR = mob.isBoss ? 25 : (mob.kind === 'wisp' ? 27 : 22);

          let moveX = 0;
          let moveZ = 0;
          if (dist < minR) {
            // Kite back while strafing
            moveX -= dirX * 0.72;
            moveZ -= dirZ * 0.72;
            moveX += -dirZ * mob.strafeDir * 0.78;
            moveZ += dirX * mob.strafeDir * 0.78;
          } else if (dist > maxR) {
            // Close in at a smart diagonal angle
            moveX += dirX * 0.92;
            moveZ += dirZ * 0.92;
            moveX += -dirZ * mob.strafeDir * 0.36;
            moveZ += dirX * mob.strafeDir * 0.36;
          } else {
            // Orbit-strafe smoothly inside optimal band
            moveX += -dirZ * mob.strafeDir * 0.88;
            moveZ += dirX * mob.strafeDir * 0.88;
          }

          // Mob-to-mob soft separation so they never blob together
          for (let j = 0; j < aliveMobs.length; j++) {
            if (i === j) continue;
            const other = aliveMobs[j];
            const sx = mob.x - other.x;
            const sz = mob.z - other.z;
            const sd = Math.hypot(sx, sz);
            const minSep = mob.radius + other.radius + 3.2;
            if (sd > 0.01 && sd < minSep) {
              const push = ((minSep - sd) / minSep) * 1.45;
              moveX += (sx / sd) * push;
              moveZ += (sz / sd) * push;
            }
          }

          // Apply micro dodge-step impulse when busy avoiding player Q
          if (mob.dodgeStepTimer > 0) {
            moveX += mob.dodgeStepVx;
            moveZ += mob.dodgeStepVz;
          }

          const mLen = Math.hypot(moveX, moveZ);
          if (mLen > 0.05) {
            const spd = mob.speed * (dist < maxR && dist > minR ? 0.88 : 1.0);
            const nx = clamp(mob.x + (moveX / mLen) * spd * dt, bounds.minX, bounds.maxX);
            const nz = clamp(mob.z + (moveZ / mLen) * spd * dt, bounds.minZ, bounds.maxZ);
            if (!isBlocked || !isBlocked(nx, nz, 1.0)) {
              mob.x = nx;
              mob.z = nz;
            }
          }

          // Trigger skillshots when in engagement distance
          mob.attackCd -= dt;
          if (mob.attackCd <= 0 && dist < 44) {
            chooseAndCastMobSkill(mob, lastPlayer);
          }
        }
      }

      // Sync visual transform & lively procedural animation
      mob.root.position.set(mob.x, 0, mob.z);
      mob.root.rotation.y = Math.PI * 0.5 - mob.yaw;

      const p = mob.parts;
      if (mob.kind === 'wisp') {
        p.body.position.y = Math.sin(mob.animPhase * 0.7) * 0.35;
        if (p.halo) p.halo.rotation.z += dt * 1.8;
        p.shards.forEach((sh, idx) => {
          const ang = mob.animPhase * 0.65 + idx * Math.PI;
          sh.position.set(Math.cos(ang) * 1.75, 2.55 + Math.sin(ang * 2) * 0.25, Math.sin(ang) * 1.75);
          sh.rotation.y = ang * 1.5;
        });
      } else if (mob.kind === 'drake') {
        p.body.position.y = Math.sin(mob.animPhase * 1.1) * 0.28 + 0.12;
        const flap = Math.sin(mob.animPhase * 1.9) * 0.42;
        if (p.leftWing) p.leftWing.rotation.z = flap;
        if (p.rightWing) p.rightWing.rotation.z = -flap;
        if (p.tail) p.tail.rotation.y = Math.sin(mob.animPhase * 1.3) * 0.28;
      } else {
        // golem lumbering stride
        const stride = Math.sin(mob.animPhase * 1.15);
        p.body.position.y = Math.abs(stride) * 0.16;
        if (p.leftLimb) p.leftLimb.rotation.x = stride * 0.35;
        if (p.rightLimb) p.rightLimb.rotation.x = -stride * 0.35;
      }

      if (p.crown) {
        p.crown.rotation.y += dt * 1.35;
        p.crown.position.y = (mob.kind === 'wisp' ? 4.9 : 4.55) + Math.sin(lastTime * 3.0) * 0.16;
      }
      if (p.aura) {
        p.aura.scale.setScalar(2.6 + Math.sin(lastTime * 4.2) * 0.18);
      }
    }

    // Update ore shake animations
    for (const ore of oreNodes) {
      if (ore.mined || ore.shakeTimer <= 0) continue;
      ore.shakeTimer = Math.max(0, ore.shakeTimer - dt);
      if (ore.mesh) {
        if (ore.shakeTimer > 0) {
          const s = (ore.shakeTimer / 0.22) * 0.22;
          ore.mesh.position.x = ore.baseX + Math.sin(lastTime * 75) * s;
          ore.mesh.position.z = ore.baseZ + Math.cos(lastTime * 68) * s;
        } else {
          ore.mesh.position.x = ore.baseX;
          ore.mesh.position.z = ore.baseZ;
        }
      }
    }

    // Update skillshot telegraphs
    for (let i = telegraphs.length - 1; i >= 0; i--) {
      const tg = telegraphs[i];
      // Cancel unfinished cast if caster dies (except already detonated/firing beams)
      if (!tg.firing && tg.mob && !tg.mob.alive && tg.kind !== 'circle_aoe') {
        telegraphLayer.remove(tg.group);
        disposeObjectTree(tg.group, sharedGeoms, sharedMats);
        telegraphs.splice(i, 1);
        continue;
      }

      if (tg.firing && typeof tg.updateActive === 'function') {
        const done = tg.updateActive(dt);
        if (done) {
          telegraphLayer.remove(tg.group);
          disposeObjectTree(tg.group, sharedGeoms, sharedMats);
          telegraphs.splice(i, 1);
        }
        continue;
      }

      tg.age += dt;
      const t = clamp(tg.age / Math.max(0.05, tg.duration), 0, 1);
      tg.updateProgress?.(t, dt);

      if (tg.age >= tg.duration) {
        tg.fire?.();
        if (!tg.firing) {
          telegraphLayer.remove(tg.group);
          disposeObjectTree(tg.group, sharedGeoms, sharedMats);
          telegraphs.splice(i, 1);
        }
      }
    }

    // Update projectiles (swept segment collision for fast LoL skillshots!)
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.prevX = p.x;
      p.prevZ = p.z;
      const step = p.speed * dt;
      p.x += p.dirX * step;
      p.z += p.dirZ * step;
      p.traveled += step;
      p.group.position.set(p.x, 1.35, p.z);
      if (p.extraSpinner) p.extraSpinner.rotation.z += dt * 10;

      let remove = p.traveled >= p.range;

      if (p.owner === 'player') {
        for (const mob of mobs) {
          if (!mob.alive || p.hitMobs.has(mob.id)) continue;

          // Smart mob micro dodge-step when player Q is heading straight at them
          if (!mob.isBoss && mob.dodgeStepCd <= 0 && mob.castLockTimer <= 0 && Math.random() < 0.34) {
            const distToMob = Math.hypot(mob.x - p.x, mob.z - p.z);
            if (distToMob < 16 && distToMob > 5) {
              const along = (mob.x - p.x) * p.dirX + (mob.z - p.z) * p.dirZ;
              if (along > 0) {
                mob.dodgeStepCd = randRange(3.2, 5.2);
                mob.dodgeStepTimer = 0.16;
                const side = Math.random() < 0.5 ? 1 : -1;
                mob.dodgeStepVx = -p.dirZ * side * 1.15;
                mob.dodgeStepVz = p.dirX * side * 1.15;
              }
            }
          }

          const hitR = mob.radius + p.radius;
          const dSq = pointToSegmentDistSq(mob.x, mob.z, p.prevX, p.prevZ, p.x, p.z);
          if (dSq <= hitR * hitR) {
            p.hitMobs.add(mob.id);
            p.pierceLeft -= 1;

            damageMob(mob, p.dmg, p.color, p.dirX, p.dirZ, 7.2);

            // Signature Ezreal Q CD refund per distinct enemy hit per cast
            if (p.cdRefund > 0 && !p.castRefundSet.has(mob.id)) {
              p.castRefundSet.add(mob.id);
              qCooldown = Math.max(0, qCooldown - p.cdRefund);
              spawnFloatingText(`-${p.cdRefund.toFixed(2)}s Q`, mob.x, mob.barY - 0.1, mob.z, {
                kind: 'refund',
                riseY: 36,
                driftX: 16,
                life: 0.65,
              });
            }

            // Arcane orb AoE splash
            if (p.aoeSplash > 0) {
              spawnExpandingRingVfx(p.x, p.z, p.color, 0.4, p.aoeSplash, 0.28, 0.28, true);
              for (const other of mobs) {
                if (!other.alive || other.id === mob.id) continue;
                const sd = Math.hypot(other.x - p.x, other.z - p.z);
                if (sd <= p.aoeSplash + other.radius * 0.5) {
                  damageMob(other, Math.round(p.dmg * 0.6), '#e879f9', 0, 0, 0);
                }
              }
            }

            spawnExpandingRingVfx(p.x, p.z, p.color, 0.3, 2.2, 0.22, 1.1, true);
            if (p.pierceLeft <= 0) {
              remove = true;
              break;
            }
          }
        }
      } else {
        // Enemy skillshot vs player + near-miss dodge reward
        const playerR = 0.95;
        const hitR = p.radius + playerR;
        const dSq = pointToSegmentDistSq(lastPlayer.x, lastPlayer.z, p.prevX, p.prevZ, p.x, p.z);
        if (dSq <= hitR * hitR) {
          p.hitPlayer = true;
          damagePlayer(p.dmg, 'line_shot');
          spawnExpandingRingVfx(p.x, p.z, p.color, 0.3, 2.4, 0.24, 1.1, true);
          remove = true;
        } else if (!p.hitPlayer && !p.dodgeGiven && dSq <= Math.pow(p.radius + 2.4, 2)) {
          p.dodgeGiven = true;
          triggerNearMissDodge();
        }
      }

      if (remove) {
        projLayer.remove(p.group);
        disposeObjectTree(p.group, sharedGeoms, sharedMats);
        projectiles.splice(i, 1);
      }
    }

    // Update transient VFX meshes
    for (let i = vfxList.length - 1; i >= 0; i--) {
      const v = vfxList[i];
      v.age += dt;
      const t = clamp(v.age / v.life, 0, 1);
      v.update?.(t);
      if (v.age >= v.life) {
        vfxLayer.remove(v.mesh);
        disposeObjectTree(v.mesh, sharedGeoms, sharedMats);
        vfxList.splice(i, 1);
      }
    }

    // Update tumbling chip particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.age += dt;
      pt.vy -= pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      if (pt.mesh.position.y < pt.floorY) {
        pt.mesh.position.y = pt.floorY;
        pt.vy = Math.abs(pt.vy) * 0.34;
        pt.vx *= 0.65;
        pt.vz *= 0.65;
      }
      pt.mesh.rotation.x += pt.rx * dt;
      pt.mesh.rotation.y += pt.ry * dt;
      pt.mat.opacity = clamp(1 - Math.pow(pt.age / pt.life, 1.6), 0, 1);
      if (pt.age >= pt.life) {
        vfxLayer.remove(pt.mesh);
        pt.mat.dispose();
        particles.splice(i, 1);
      }
    }

    // Update floating text lifetimes
    for (let i = floats.length - 1; i >= 0; i--) {
      floats[i].age += dt;
      if (floats[i].age >= floats[i].life) {
        floats[i].el.remove();
        floats.splice(i, 1);
      }
    }

    // Raid Wave progression
    if (raidActive) {
      const remaining = mobs.filter((m) => m.alive).length;
      if (remaining === 0) {
        if (raidWave < raidMaxWaves) {
          raidPendingTimer += dt;
          if (raidPendingTimer >= 1.2) {
            raidPendingTimer = 0;
            spawnRaidWave(raidWave + 1);
          }
        } else {
          raidActive = false;
          const clearBonus = Math.round(2500 * (currentZone?.mult || 1));
          onCoins?.(clearBonus, 'raid_clear', currentZone);
          onToast?.(`🏆 Raid Tamamlandı! Bonus: +₺${formatCoins(clearBonus)}`);
          spawnFloatingText(`+₺${formatCoins(clearBonus)}`, lastPlayer.x, 4.4, lastPlayer.z, {
            kind: 'gold',
            riseY: 62,
            life: 1.35,
          });
          emitWaveChange();
        }
      }
    }

    // Project 3D world entities onto HTML screen-space overlay
    updateOverlay(ctx);
  }

  function stopAndClear() {
    raidActive = false;
    raidWave = 0;
    raidPendingTimer = 0;
    aimState.enabled = false;
    aimIndicatorGroup.visible = false;
    clearCombatEntities();
    for (const key of Array.from(barEls.keys())) removeBarEl(key);
    if (castBarEl) castBarEl.style.display = 'none';
    emitWaveChange();
  }

  function getState() {
    const aliveList = mobs.filter((m) => m.alive);
    const boss = aliveList.find((m) => m.isBoss) || null;
    return {
      mobsAlive: aliveList.length,
      bossAlive: !!boss,
      bossHp: boss ? boss.hp : 0,
      bossMaxHp: boss ? boss.maxHp : 0,
      raidActive,
      raidWave,
      raidMaxWaves,
      qCooldown,
      qMaxCooldown,
      attackCooldown,
      castingQ,
      castProgress,
      dodges,
      kills,
      activeTelegraphs: telegraphs.length,
      activeProjectiles: projectiles.length,
      oresRemaining: oreNodes.filter((o) => !o.mined).length,
    };
  }

  function resetQCooldown() {
    qCooldown = 0;
  }

  return {
    combatGroup,
    aimIndicatorGroup,
    spawnMoveClickIndicator,
    setTargetMobOrOreAt,
    castQ,
    resetQCooldown,
    swingPrimary,
    spawnMobsForZone,
    registerOreNodes,
    startRaid,
    stopAndClear,
    update,
    getState,
    setAimPreview,
  };
}
