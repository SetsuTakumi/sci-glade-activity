import * as THREE from '../vendor/three.module.min.js?v=3d13';
import {
  WORLD_W,
  WORLD_H,
  INTERACT_RADIUS,
  BOAT_DOCK,
  TOWN_SEA_PORTAL,
  WATERFALL,
  FARM_PLOT,
  GARAGE_RACE_ROAD,
  BUILDINGS,
  CAMP_SEATS,
  LAYER_DEFS,
  coastZ,
  ROADS,
  PLAZA,
  RIVERS,
  getTownWalkHeight,
  isBlockedForPlayer,
  isTownBoatBlocked,
  isOnPier,
  isOnHalisahaPitch,
  getBuildingApproachInfo,
} from './config.js?v=3d13';
import {
  EXP_W,
  EXP_H,
  EXP_PIER,
  EXP_LAYER_DEFS,
  MINE_W,
  MINE_H,
  MINE_EXIT,
  MINE_LAYER_DEFS,
  GALACTIC_ZONES,
  GUN_DEFS,
  SWORD_DEFS,
  PICKAXE_DEFS,
  ORES,
  getZoneById,
} from './planets_combat_config.js?v=3d13';
import * as textures from './textures.js?v=3d13';
import { buildTerrainAndWater } from './terrain_water.js?v=3d13';
import { buildStructuresAndLights } from './buildings.js?v=3d13';
import { buildFoliageAndWeather } from './foliage_weather.js?v=3d13';
import { buildInteractiveFarm } from './farm_system.js?v=3d13';
import { createRenderPipeline } from './render_pipeline.js?v=3d13';
import { buildCustomizableCharacter, CHARACTER_CATALOG } from './character.js?v=3d13';
import { buildExpeditionScene } from './expedition_scene.js?v=3d13';
import { buildMineScene } from './mine_scene.js?v=3d13';
import { buildInteriorScene } from './interior_scene.js?v=3d13';
import { createLoLCombat } from './lol_combat.js?v=3d13';
import { createInteriorsAndMinigames } from './interiors_minigames.js?v=3d13';
import { createNpcSystem, attachNpcProfessionProps } from './npc_system.js?v=3d13';
import { createLiveBridge } from './live_bridge.js?v=3d13';

const SAVE_KEY = 'sci_glade_3d_state_v1';

const canvas = document.getElementById('scene');
const loadingEl = document.getElementById('loading');
const toastEl = document.getElementById('toast');
const coinEl = document.getElementById('coin-val');
const townHpValEl = document.getElementById('town-hp-val');
const townHpFillEl = document.getElementById('town-hp-fill');
const seasonIcoEl = document.getElementById('season-ico');
const seasonValEl = document.getElementById('season-val');
const clockValEl = document.getElementById('clock-val');
const minimapCardEl = document.getElementById('minimap-card');
const minimapCanvasEl = document.getElementById('minimap-canvas');
const minimapCtx = minimapCanvasEl ? minimapCanvasEl.getContext('2d') : null;
const minimapLocEl = document.getElementById('minimap-loc');
const mpStatusPillEl = document.getElementById('mp-status-pill');
const btnAdminPanelEl = document.getElementById('btn-admin-panel');
const btnExitInteriorEl = document.getElementById('btn-exit-interior');
const promptEl = document.getElementById('interact-prompt');
const promptKeyEl = document.getElementById('prompt-key');
const promptTextEl = document.getElementById('prompt-text');
const layerListEl = document.getElementById('layer-list');
const layerPanelEl = document.getElementById('layer-panel');
const layerPanelTitleEl = document.getElementById('layer-panel-title');
const layerNoteEl = document.getElementById('layer-note');
const layerCaretEl = document.getElementById('layer-caret');
const jumpBarEl = document.getElementById('jump-bar');
const labelsLayerEl = document.getElementById('labels-layer');
const labelsCheckbox = document.getElementById('chk-building-labels');
const labelsToggleRow = document.getElementById('labels-toggle-row');
const weatherRowEl = document.getElementById('weather-row');
const combatOverlayEl = document.getElementById('combat-overlay');
const lolHudEl = document.getElementById('lol-hud');
const controlsHintEl = document.getElementById('controls-hint');
const planetSelectEl = document.getElementById('planet-select');
const lolCursorEl = document.getElementById('lol-cursor');
const seedBarEl = document.getElementById('seed-bar');
const seedListEl = document.getElementById('seed-list');
const seedStatsEl = document.getElementById('seed-stats');
const healBadgeEl = document.getElementById('heal-badge');
const healHpValEl = document.getElementById('heal-hp-val');

const hpTextEl = document.getElementById('hp-text');
const hpFillEl = document.getElementById('hp-fill');
const qCdOverlayEl = document.getElementById('q-cd-overlay');
const statZoneLabelEl = document.getElementById('stat-zone-label');
const statZoneValEl = document.getElementById('stat-zone-val');
const statDodgeValEl = document.getElementById('stat-dodge-val');
const slotSwordEl = document.getElementById('slot-sword');
const slotPickaxeEl = document.getElementById('slot-pickaxe');
const slotQEl = document.getElementById('slot-q');
const selGunEl = document.getElementById('sel-gun');
const selSwordEl = document.getElementById('sel-sword');
const selPickEl = document.getElementById('sel-pick');

// Admin test flags (freeBuyMode is strictly OFF by default!)
const adminFlags = {
  freeBuyMode: false,
  godMode: false,
  zeroQCd: false,
  fastMove: false,
};

let coins = 12500;
let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}
function renderCoins() {
  coinEl.textContent = Math.round(coins).toLocaleString('tr-TR');
}
function addCoins(delta) {
  const num = Math.round(Number(delta) || 0);
  if (!Number.isFinite(num) || num === 0) return false;
  if (num < 0 && adminFlags.freeBuyMode) {
    showToast('🆓 Test Modu: Ücretsiz alındı (0 ₺ harcandı)');
    return true;
  }
  if (num < 0 && coins + num < 0) {
    showToast('💸 Yetersiz bakiye!');
    return false;
  }
  const safeDelta = num > 0 ? Math.min(25000, num) : num;
  coins = Math.max(0, Math.round(coins + safeDelta));
  renderCoins();
  liveBridge?.sendBalanceDelta(safeDelta);
  persistLocalState();
  return true;
}

// Renderer (optimized pixel ratio & fast PCF shadow map for smooth 60 FPS inside Discord Electron)
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
let lastShadowX = -9999;
let lastShadowZ = -9999;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xcde6ef);
scene.fog = new THREE.FogExp2(0xcde6ef, 0.0017);

const camera = new THREE.PerspectiveCamera(27, window.innerWidth / window.innerHeight, 1.2, 960);
const BASE_CAM_OFFSET = new THREE.Vector3(0, 74, 146);
const EXP_CAM_OFFSET = new THREE.Vector3(0, 70, 132);
const MINE_CAM_OFFSET = new THREE.Vector3(0, 62, 114);
const STUDIO_CAM_OFFSET = new THREE.Vector3(10, 6.2, 18.5);
let zoom = 1.0;

// Cinema YouTube projection refs
const cinemaYtWrapEl = document.getElementById('cinema-yt-wrap');
const cinemaYtIframeEl = document.getElementById('cinema-yt-iframe');
const cinemaBarEl = document.getElementById('cinema-bar');
const cinemaYtInputEl = document.getElementById('cinema-yt-input');
const cinemaYtPlayEl = document.getElementById('cinema-yt-play');
const cinemaYtStopEl = document.getElementById('cinema-yt-stop');
const cinemaCenterBtnEl = document.getElementById('cinema-center-btn');
const cinemaStandBtnEl = document.getElementById('cinema-stand-btn');

let cinemaLookYaw = 0;
let cinemaLookPitch = 0;
let cinemaZoom = 1.0;
let cinemaDragging = false;
let cinemaDragX = 0;
let cinemaDragY = 0;
let uiTick = 0;

let activeSeat = null;
let inHealingPool = false;
let isDjing = false;
let characterStudioOpen = false;
let adminOpen = false;
let cinemaPlaying = false;
let actionAnimType = null;
let actionAnimTimer = 0;
let activeSeedId = 'havuc';
let healTickAccum = 0;

// Car-only south-then-east garage exit driving sequence state
let garageDrive = { active: false, t: 0, dur: 2.35, onDone: null };
// Walkable 3D building interior return state
let activeInteriorId = null;
let interiorReturnPos = { x: 260, z: 164 };
let targetFov = 27;

function extractYouTubeId(input) {
  const s = String(input || '').trim();
  if (!s) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function setCinemaFocusMode(on) {
  document.body.classList.toggle('cinema-focus', Boolean(on));
  cinemaBarEl.classList.toggle('show', Boolean(on));
}

function stopCinemaVideo() {
  cinemaPlaying = false;
  musicPlaying = false;
  cinemaYtIframeEl.src = '';
  cinemaYtWrapEl.style.display = 'none';
  cinemaYtStopEl.style.display = 'none';
  structures.setCinemaScreenPlaying?.(false);
}

cinemaYtPlayEl.addEventListener('click', () => {
  const id = extractYouTubeId(cinemaYtInputEl.value);
  if (!id) {
    showToast('🎬 Geçerli bir YouTube linki veya 11 haneli Video ID gir.');
    return;
  }
  cinemaYtIframeEl.src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;
  cinemaPlaying = true;
  musicPlaying = true;
  cinemaYtStopEl.style.display = 'inline-block';
  structures.setCinemaScreenPlaying?.(true);
});
cinemaYtStopEl.addEventListener('click', stopCinemaVideo);

function standFromSeat() {
  if (!activeSeat) return;
  if (activeSeat.kind === 'bench') {
    const dx = activeSeat.lookX - activeSeat.x;
    const dz = activeSeat.lookZ - activeSeat.z;
    const len = Math.hypot(dx, dz) || 1;
    player.x = activeSeat.x + (dx / len) * 2.4;
    player.z = activeSeat.z + (dz / len) * 2.4;
  } else if (activeSeat.kind === 'cinema') {
    player.x = Math.min(65, activeSeat.x + 2.4);
    player.z = activeSeat.z;
    playerMesh.visible = true;
    cinemaDragging = false;
    if (camera.view) {
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
    }
    renderer.shadowMap.needsUpdate = true;
  } else {
    player.z += 2.8;
  }
  activeSeat = null;
  setCinemaFocusMode(false);
}
cinemaCenterBtnEl?.addEventListener('click', () => {
  cinemaLookYaw = 0;
  cinemaLookPitch = 0;
  cinemaZoom = 1.0;
});
cinemaStandBtnEl.addEventListener('click', standFromSeat);

const cProjVec = new THREE.Vector3();
const cCamVec = new THREE.Vector3();

// Exact 3×3 projective homography mapping (0,0),(W,0),(0,H),(W,H) -> quad corners via CSS matrix3d
function solveLinear8(A, b) {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
    }
    if (Math.abs(M[pivot][col]) < 1e-10) return null;
    if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const div = M[col][col];
    for (let j = col; j <= n; j++) M[col][j] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col];
      for (let j = col; j <= n; j++) M[r][j] -= factor * M[col][j];
    }
  }
  return M.map((row) => row[n]);
}

function computeQuadMatrix3d(srcW, srcH, dst) {
  const src = [[0, 0], [srcW, 0], [0, srcH], [srcW, srcH]];
  const A = [];
  const b = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i];
    const [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
    b.push(v);
  }
  const h = solveLinear8(A, b);
  if (!h) return null;
  const [h0, h1, h2, h3, h4, h5, h6, h7] = h;
  return `matrix3d(${h0.toFixed(6)},${h3.toFixed(6)},0,${h6.toFixed(6)},${h1.toFixed(6)},${h4.toFixed(6)},0,${h7.toFixed(6)},0,0,1,0,${h2.toFixed(2)},${h5.toFixed(2)},0,1)`;
}

function updateProjectedCinemaScreen() {
  const show = Boolean(cinemaPlaying && currentSceneName === 'town' && townLayers.layer08_buildings?.visible && !ui.isOpen() && !adminOpen);
  if (!show) {
    cinemaYtWrapEl.style.display = 'none';
    return;
  }
  const corners = structures.getCinemaScreenCorners?.();
  if (!corners) {
    cinemaYtWrapEl.style.display = 'none';
    return;
  }
  const pts3 = [corners.tl, corners.tr, corners.bl, corners.br];
  for (let i = 0; i < 4; i++) {
    cCamVec.copy(pts3[i]).applyMatrix4(camera.matrixWorldInverse);
    if (cCamVec.z > -0.75) {
      cinemaYtWrapEl.style.display = 'none';
      return;
    }
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  const proj = (v) => {
    cProjVec.copy(v).project(camera);
    return [(cProjVec.x * 0.5 + 0.5) * w, (-cProjVec.y * 0.5 + 0.5) * h];
  };
  const tl = proj(corners.tl);
  const tr = proj(corners.tr);
  const bl = proj(corners.bl);
  const br = proj(corners.br);
  const minX = Math.min(tl[0], tr[0], bl[0], br[0]);
  const maxX = Math.max(tl[0], tr[0], bl[0], br[0]);
  const minY = Math.min(tl[1], tr[1], bl[1], br[1]);
  const maxY = Math.max(tl[1], tr[1], bl[1], br[1]);
  if (maxX - minX < 40 || maxY - minY < 24 || maxX < 0 || minX > w || maxY < 0 || minY > h) {
    cinemaYtWrapEl.style.display = 'none';
    return;
  }
  const matStr = computeQuadMatrix3d(960, 540, [tl, tr, bl, br]);
  if (!matStr) {
    cinemaYtWrapEl.style.display = 'none';
    return;
  }
  cinemaYtWrapEl.style.display = 'block';
  cinemaYtWrapEl.style.transform = matStr;
}

// Weather presets
const WEATHER_PRESETS = {
  sunny:   { sky: 0xcde6ef, fog: 0xcde6ef, fogDensity: 0.0014, hemiSky: 0xfff8e7, hemiGround: 0x6f8f5f, hemiInt: 0.96, sunColor: 0xfff2d2, sunInt: 1.55, sunPos: [145, 195, 115], exposure: 1.05, isNight: false, isSunset: false, isRain: false, isStorm: false, isSingleLantern: false, wind: 1.0 },
  sunset:  { sky: 0xf2b591, fog: 0xe6a887, fogDensity: 0.0018, hemiSky: 0xffd0a6, hemiGround: 0x5c4b47, hemiInt: 0.84, sunColor: 0xff9a5c, sunInt: 1.68, sunPos: [-165, 72, 102], exposure: 1.03, isNight: false, isSunset: true,  isRain: false, isStorm: false, isSingleLantern: false, wind: 1.25 },
  lantern: { sky: 0x222038, fog: 0x242138, fogDensity: 0.0025, hemiSky: 0x4d466e, hemiGround: 0x221c24, hemiInt: 0.42, sunColor: 0xc084fc, sunInt: 0.34, sunPos: [-140, 62, 90],  exposure: 0.96, isNight: true,  isSunset: true,  isRain: false, isStorm: false, isSingleLantern: true,  wind: 0.78 },
  night:   { sky: 0x162238, fog: 0x162238, fogDensity: 0.0023, hemiSky: 0x45608a, hemiGround: 0x1a2628, hemiInt: 0.56, sunColor: 0x9ec0f5, sunInt: 0.68, sunPos: [-100, 150, 80], exposure: 0.97, isNight: true,  isSunset: false, isRain: false, isStorm: false, isSingleLantern: false, wind: 0.85 },
  rain:    { sky: 0x8ea0ab, fog: 0x8a9ca6, fogDensity: 0.0026, hemiSky: 0xbfd0d9, hemiGround: 0x4b5c50, hemiInt: 0.74, sunColor: 0xd0e2eb, sunInt: 0.82, sunPos: [95, 165, 95],   exposure: 0.96, isNight: false, isSunset: false, isRain: true,  isStorm: false, isSingleLantern: false, wind: 1.65 },
  storm:   { sky: 0x445261, fog: 0x42505e, fogDensity: 0.0032, hemiSky: 0x74889c, hemiGround: 0x2b3636, hemiInt: 0.58, sunColor: 0x9cb6cc, sunInt: 0.56, sunPos: [80, 155, 88],   exposure: 0.94, isNight: false, isSunset: false, isRain: true,  isStorm: true,  isSingleLantern: false, wind: 2.35 },
};

let currentWeather = 'sunny';
let currentSceneName = 'town';
let currentZoneId = 'earth';
let mineFloor = 1;
let musicPlaying = false;

const hemiLight = new THREE.HemisphereLight(0xfff8e7, 0x6f8f5f, 0.96);
scene.add(hemiLight);

// Tight camera-tracking Soft PCF shadow frustum (2048×2048 -> realistic grounded contact shadows, Items 12 & 20!)
const sunLight = new THREE.DirectionalLight(0xfff2d2, 1.55);
sunLight.position.set(145, 195, 115);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 20;
sunLight.shadow.camera.far = 380;
const sd = 86;
sunLight.shadow.camera.left = -sd;
sunLight.shadow.camera.right = sd;
sunLight.shadow.camera.top = sd * 0.85;
sunLight.shadow.camera.bottom = -sd * 0.85;
sunLight.shadow.bias = -0.00035;
sunLight.shadow.normalBias = 0.034;
sunLight.target.position.set(260, 0, 148);
scene.add(sunLight);
scene.add(sunLight.target);

// ---------- SCENE 1: TOWN (520×340, 13 layers + 50-plot Farm + 27-Stage Render Pipeline) ----------
const townRoot = new THREE.Group();
townRoot.name = 'townRoot';
const terrain = buildTerrainAndWater(THREE, textures);
const structures = buildStructuresAndLights(THREE, textures);
const foliage = buildFoliageAndWeather(THREE, textures);
const farm = buildInteractiveFarm(THREE, { onCoins: addCoins, onToast: showToast });
const renderPipeline = createRenderPipeline(THREE, renderer, scene, {
  sunLight,
  hemiLight,
  terrain,
  buildProceduralEnvMap: textures.buildProceduralEnvMap,
});

const townLayers = {
  layer01_baseTerrain: terrain.layer01_baseTerrain,
  layer02_beachSeabed: terrain.layer02_beachSeabed,
  layer03_oceanWater: terrain.layer03_oceanWater,
  layer04_roadsPlaza: terrain.layer04_roadsPlaza,
  layer05a_waterfallDry: terrain.layer05a_waterfallDry,
  layer05b_waterfallWater: terrain.layer05b_waterfallWater,
  layer06_pier: terrain.layer06_pier,
  layer07_wallsDecor: structures.layer07_wallsDecor,
  layer08_buildings: structures.layer08_buildings,
  layer09_lights: structures.layer09_lights,
  layer10_foliage: foliage.layer10_foliage,
  layer11_borderForest: foliage.layer11_borderForest,
  layer12_weatherWind: foliage.layer12_weatherWind,
};
for (const def of LAYER_DEFS) {
  if (townLayers[def.key]) {
    townLayers[def.key].name = def.key;
    townRoot.add(townLayers[def.key]);
  }
}
townRoot.add(farm.group);

// Eastern open-sea Expedition Portal in Town
const townPortal = new THREE.Group();
const tpRing = new THREE.Mesh(
  new THREE.TorusGeometry(6.5, 0.65, 12, 36),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })
);
tpRing.position.y = 6.8;
const tpInner = new THREE.Mesh(
  new THREE.CircleGeometry(5.9, 32),
  new THREE.MeshBasicMaterial({ color: 0x818cf8, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
);
tpInner.position.y = 6.8;
townPortal.add(tpRing, tpInner);
townPortal.position.set(TOWN_SEA_PORTAL.x, 0, TOWN_SEA_PORTAL.z);
townPortal.rotation.y = Math.PI / 2;
townRoot.add(townPortal);
scene.add(townRoot);

// 1 Dedicated Roaming NPC per Venue + Phone-Call Summon ("Çok beklettim mi?")
const npcSystem = createNpcSystem(THREE, townRoot, (msg) => showToast(msg));

const INTERIOR_NPC_SPOTS = {
  cafe:       { x: 23.0, y: 0.04, z: 2.8,  aisleX: 23.0 },
  arcade:     { x: 22.2, y: 0.04, z: 2.3,  aisleX: 18.0 },
  townhall:   { x: 23.0, y: 0.54, z: 2.9,  aisleX: 23.0 },
  market:     { x: 23.0, y: 0.04, z: 4.8,  aisleX: 23.0 },
  blacksmith: { x: 29.5, y: 0.04, z: 7.4,  aisleX: 26.5 },
  garage:     { x: 13.8, y: 0.04, z: 8.6,  aisleX: 11.2 },
};

const intNpcBadgeEl = document.createElement('div');
intNpcBadgeEl.id = 'sci-int-npc-badge';
intNpcBadgeEl.style.cssText = 'position:fixed;transform:translate(-50%,-100%);padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:700;color:#fff8e8;background:rgba(28,22,18,0.86);border:1px solid rgba(242,201,125,0.65);pointer-events:none;z-index:19;white-space:nowrap;display:none;text-shadow:0 1px 2px rgba(0,0,0,0.8);';
document.body.appendChild(intNpcBadgeEl);

let interiorNpcActor = null; // { id, char, group, spot, walkingIn, walkT, greetTimer, name, roleLabel }
const intNpcProjVec = new THREE.Vector3();

function setupInteriorNpc(buildingId) {
  interiorNpcActor = null;
  intNpcBadgeEl.style.display = 'none';
  if (!interior) return;
  const spot = INTERIOR_NPC_SPOTS[buildingId];
  const st = spot ? npcSystem.getNpcStatus(buildingId) : null;
  if (!spot || !st) {
    interior.setNpcActor(null);
    return;
  }
  const ch = buildCustomizableCharacter(THREE, st.appearance);
  attachNpcProfessionProps(THREE, ch, buildingId);
  ch.group.scale.setScalar(1.0);
  const walkingIn = st.state === 'summoned';
  if (walkingIn) {
    ch.group.position.set(interior.EXIT_POS.x, 0.04, interior.EXIT_POS.z);
    ch.group.rotation.y = Math.PI;
    ch.group.visible = true;
  } else {
    ch.group.position.set(spot.x, spot.y, spot.z);
    ch.group.rotation.y = 0;
    ch.group.visible = st.state === 'on_duty';
  }
  interior.setNpcActor({ group: ch.group });
  interiorNpcActor = {
    id: buildingId,
    name: st.name,
    roleLabel: st.roleLabel,
    char: ch,
    group: ch.group,
    spot,
    walkingIn,
    walkT: 0,
    walkDur: 3.2,
    greetTimer: st.greetingText ? 3.8 : 0,
  };
}

function startInteriorNpcWalkIn(venueId) {
  if (!interiorNpcActor || interiorNpcActor.id !== venueId || !interior) return;
  interiorNpcActor.walkingIn = true;
  interiorNpcActor.walkT = 0;
  interiorNpcActor.group.visible = true;
  interiorNpcActor.group.position.set(interior.EXIT_POS.x, 0.04, interior.EXIT_POS.z);
  interiorNpcActor.group.rotation.y = Math.PI;
}

function openVenueWithNpcCheck(venueId, openFn) {
  const st = npcSystem.getNpcStatus(venueId);
  if (!st || st.state === 'on_duty') {
    openFn();
    return;
  }
  if (st.state === 'summoned') {
    showToast(`⏳ ${st.name} yolda, birazdan gelecek...`);
    return;
  }
  ui.openNpcCallPrompt(st, () => {
    startInteriorNpcWalkIn(venueId);
    npcSystem.summonNpc(venueId, () => {
      if (interiorNpcActor && interiorNpcActor.id === venueId) {
        interiorNpcActor.greetTimer = 4.5;
      }
      showToast(`💬 ${st.name}: "Çok beklettim mi?"`);
      openFn();
    });
  });
}

function updateInteriorNpc(simTime, dt) {
  if (currentSceneName !== 'interior' || !interiorNpcActor || !interior) {
    intNpcBadgeEl.style.display = 'none';
    return;
  }
  const act = interiorNpcActor;
  const st = npcSystem.getNpcStatus(act.id);
  if (act.greetTimer > 0) act.greetTimer = Math.max(0, act.greetTimer - dt);

  if (act.walkingIn) {
    act.walkT = Math.min(act.walkDur, act.walkT + dt);
    const p = act.walkT / act.walkDur;
    const p0x = interior.EXIT_POS.x, p0z = interior.EXIT_POS.z;
    const p1x = act.spot.aisleX,     p1z = 16.0;
    const p2x = act.spot.x,          p2z = act.spot.z;
    let nx, nz, tx, tz;
    if (p < 0.52) {
      const u = p / 0.52;
      nx = p0x + (p1x - p0x) * u; nz = p0z + (p1z - p0z) * u;
      tx = p1x - p0x; tz = p1z - p0z;
    } else {
      const u = (p - 0.52) / 0.48;
      nx = p1x + (p2x - p1x) * u; nz = p1z + (p2z - p1z) * u;
      tx = p2x - p1x; tz = p2z - p1z;
    }
    act.group.position.set(nx, act.spot.y, nz);
    act.group.rotation.y = Math.atan2(tx, tz);
    act.group.visible = true;
    act.char.update(simTime, dt, { moving: true, speedRatio: 0.95 });
    if (p >= 1) {
      act.walkingIn = false;
      act.group.rotation.y = 0;
      act.greetTimer = 4.5;
    }
  } else if (st && st.state === 'on_duty') {
    act.group.visible = true;
    act.group.position.set(act.spot.x, act.spot.y, act.spot.z);
    act.group.rotation.y = 0;
    act.char.update(simTime, dt, { moving: false, speedRatio: 0 });
  } else {
    act.group.visible = false;
  }

  if (!act.group.visible || ui.isOpen() || adminOpen) {
    intNpcBadgeEl.style.display = 'none';
  } else {
    intNpcProjVec.set(act.group.position.x, act.group.position.y + 5.1, act.group.position.z).project(camera);
    if (intNpcProjVec.z >= -1 && intNpcProjVec.z <= 1) {
      intNpcBadgeEl.style.display = 'block';
      intNpcBadgeEl.style.left = `${(intNpcProjVec.x * 0.5 + 0.5) * window.innerWidth}px`;
      intNpcBadgeEl.style.top = `${(-intNpcProjVec.y * 0.5 + 0.5) * window.innerHeight}px`;
      intNpcBadgeEl.textContent = act.greetTimer > 0
        ? `💬 ${act.name}: "Çok beklettim mi?"`
        : `${act.roleLabel} · ${act.name}`;
    } else {
      intNpcBadgeEl.style.display = 'none';
    }
  }
}

// ---------- LAZY-LOADED SUB-SCENES (Built on first visit for instant Town boot!) ----------
let expedition = null;
let mine = null;
let interior = null;

function getExpedition() {
  if (!expedition) {
    expedition = buildExpeditionScene(THREE, textures);
    expedition.root.visible = false;
    scene.add(expedition.root);
  }
  return expedition;
}
function getMine() {
  if (!mine) {
    mine = buildMineScene(THREE, textures);
    mine.root.visible = false;
    scene.add(mine.root);
  }
  return mine;
}
function getInterior() {
  if (!interior) {
    interior = buildInteriorScene(THREE, textures);
    interior.root.visible = false;
    scene.add(interior.root);
  }
  return interior;
}

// ---------- SHARED LoL COMBAT ENGINE ----------
const combatRoot = new THREE.Group();
scene.add(combatRoot);

let playerHp = 100;
const playerMaxHp = 100;
let activeHand = 'gun';
let lmbHeld = false;
let gunLevel = 1;
let swordLevel = 1;
let pickaxeLevel = 1;
let mouseSens = 1.0;
let camFollowSpeed = 1.0;
let showAimLine = true;
let pointerLockEnabled = false;
let virtMouseX = window.innerWidth * 0.5;
let virtMouseY = window.innerHeight * 0.5;
let chaseTarget = null;

function updateHpUi() {
  const v = Math.max(0, Math.round(playerHp));
  const pct = Math.max(0, Math.min(100, (v / playerMaxHp) * 100));
  hpTextEl.textContent = `${v} / ${playerMaxHp}`;
  hpFillEl.style.width = `${pct}%`;
  townHpValEl.textContent = `${v}/${playerMaxHp}`;
  if (townHpFillEl) townHpFillEl.style.width = `${pct}%`;
  healHpValEl.textContent = `${v} / ${playerMaxHp}`;
}

const lolCombat = createLoLCombat(THREE, {
  parentGroup: combatRoot,
  overlayEl: combatOverlayEl,
  onCoins: addCoins,
  onPlayerDamage: (dmg) => {
    if (adminFlags.godMode) return;
    playerHp = Math.max(0, playerHp - dmg);
    updateHpUi();
    if (playerHp <= 0) {
      playerHp = playerMaxHp;
      updateHpUi();
      showToast('💀 Canın tükendi! Güvenli noktaya döndün.');
      if (currentSceneName === 'mine') switchScene('expedition');
      else if (currentSceneName === 'expedition') {
        player.x = 198; player.z = 148; player.target = null; chaseTarget = null;
      }
    }
  },
  onToast: showToast,
  onWaveChange: (wave, total) => {
    if (currentSceneName === 'expedition') {
      statZoneLabelEl.textContent = 'RAID';
      statZoneValEl.textContent = wave > 0 ? `${wave}/${total}` : 'HAZIR';
    }
  },
});

// Populate dropdowns & seed chips
for (let i = 0; i < GALACTIC_ZONES.length; i++) {
  const z = GALACTIC_ZONES[i];
  const opt = document.createElement('option');
  opt.value = z.id;
  opt.textContent = `${z.ico} ${i + 1}. ${z.planet} (${z.mult.toFixed(1)}x)`;
  planetSelectEl.appendChild(opt);
}
for (const g of GUN_DEFS) {
  const o = document.createElement('option');
  o.value = String(g.level);
  o.textContent = `Sol: ${g.level === 0 ? 'Yok' : `Lv.${g.level} ${g.name}`}`;
  if (g.level === gunLevel) o.selected = true;
  selGunEl.appendChild(o);
}
for (const s of SWORD_DEFS) {
  const o = document.createElement('option');
  o.value = String(s.level);
  o.textContent = `1: Lv.${s.level} ${s.name}`;
  selSwordEl.appendChild(o);
}
for (const p of PICKAXE_DEFS) {
  const o = document.createElement('option');
  o.value = String(p.level);
  o.textContent = `2: Lv.${p.level} ${p.name}`;
  selPickEl.appendChild(o);
}
for (const sdItem of farm.SEEDS) {
  const chip = document.createElement('button');
  chip.className = 'seed-chip' + (sdItem.id === activeSeedId ? ' active' : '');
  chip.textContent = `${sdItem.ico} ${sdItem.name} (${sdItem.price}₺)`;
  chip.dataset.seed = sdItem.id;
  chip.addEventListener('click', () => {
    activeSeedId = sdItem.id;
    seedListEl.querySelectorAll('.seed-chip').forEach((c) => c.classList.toggle('active', c.dataset.seed === activeSeedId));
  });
  seedListEl.appendChild(chip);
}

function syncGearDropdowns() {
  selGunEl.value = String(gunLevel);
  selSwordEl.value = String(swordLevel);
  selPickEl.value = String(pickaxeLevel);
}
selGunEl.addEventListener('change', () => { gunLevel = Number(selGunEl.value); persistLocalState(); });
selSwordEl.addEventListener('change', () => { swordLevel = Number(selSwordEl.value); persistLocalState(); });
selPickEl.addEventListener('change', () => { pickaxeLevel = Number(selPickEl.value); persistLocalState(); });

function setActiveHand(hand) {
  activeHand = hand === 'pickaxe' ? 'pickaxe' : 'gun';
  slotQEl.classList.toggle('active', activeHand === 'gun');
  slotPickaxeEl.classList.toggle('active', activeHand === 'pickaxe');
  slotSwordEl.classList.remove('active');
}
function fireGunAt(wx, wz) {
  if (adminFlags.zeroQCd) lolCombat.resetQCooldown?.();
  if (lolCombat.castQ(wx, wz, gunLevel)) {
    actionAnimType = 'q_cast';
    actionAnimTimer = 0.18;
  }
}
function slashSwordAt(wx, wz) {
  const res = lolCombat.swingPrimary(wx, wz, 'sword', swordLevel, pickaxeLevel);
  if (res?.chase) chaseTarget = res.chase;
  else if (res?.chaseTarget) chaseTarget = res;
  actionAnimType = 'sword';
  actionAnimTimer = 0.24;
}
slotQEl.addEventListener('click', () => setActiveHand('gun'));
slotPickaxeEl.addEventListener('click', () => setActiveHand('pickaxe'));
slotSwordEl.addEventListener('click', () => {
  if (currentSceneName === 'expedition' || currentSceneName === 'mine') {
    const pt = getAimWorldPoint();
    if (pt) slashSwordAt(pt.x, pt.z);
  }
});
document.getElementById('btn-respawn-mobs').addEventListener('click', () => {
  const zone = getZoneById(currentZoneId);
  if (currentSceneName === 'expedition') {
    lolCombat.spawnMobsForZone(zone, { count: 5, isMine: false, floorDepth: 1 });
    showToast(`⚔️ ${zone.planet} yaratıkları yenilendi!`);
  } else if (currentSceneName === 'mine') {
    const m = getMine();
    m.configureMineFloor(zone, mineFloor);
    lolCombat.registerOreNodes(m.oreNodes);
    lolCombat.spawnMobsForZone(zone, { count: 4 + (mineFloor % 3), isMine: true, floorDepth: mineFloor });
    showToast(`⛏️ Kat ${mineFloor} yenilendi!`);
  }
});

// Sens controls
const sensPanelEl = document.getElementById('sens-panel');
const rngSensEl = document.getElementById('rng-sens');
const sensValEl = document.getElementById('sens-val');
const rngCamSpeedEl = document.getElementById('rng-cam-speed');
const camSpeedValEl = document.getElementById('cam-speed-val');
const chkAimLineEl = document.getElementById('chk-aim-line');
const chkPointerLockEl = document.getElementById('chk-pointer-lock');
const btnLockNowEl = document.getElementById('btn-lock-now');

document.getElementById('btn-sens').addEventListener('click', () => sensPanelEl.classList.toggle('show'));
document.getElementById('btn-close-sens').addEventListener('click', () => sensPanelEl.classList.remove('show'));
rngSensEl.addEventListener('input', () => { mouseSens = Number(rngSensEl.value); sensValEl.textContent = `${mouseSens.toFixed(2)}x`; });
rngCamSpeedEl.addEventListener('input', () => { camFollowSpeed = Number(rngCamSpeedEl.value); camSpeedValEl.textContent = `${camFollowSpeed.toFixed(1)}x`; });
chkAimLineEl.addEventListener('change', () => { showAimLine = chkAimLineEl.checked; });
chkPointerLockEl.addEventListener('change', () => {
  pointerLockEnabled = chkPointerLockEl.checked;
  btnLockNowEl.style.display = pointerLockEnabled ? 'block' : 'none';
  if (!pointerLockEnabled && document.pointerLockElement === canvas) document.exitPointerLock?.();
  lolCursorEl.style.display = pointerLockEnabled && document.pointerLockElement === canvas ? 'block' : 'none';
});
btnLockNowEl.addEventListener('click', () => { sensPanelEl.classList.remove('show'); canvas.requestPointerLock?.(); });
document.addEventListener('pointerlockchange', () => { lolCursorEl.style.display = document.pointerLockElement === canvas ? 'block' : 'none'; });

// Customizable 3D Humanoid Character
const character = buildCustomizableCharacter(THREE);
const playerMesh = character.group;
let cachedAppearance = character.getAppearance();
const player = { x: 260, z: 164, facing: 0, moving: false, inBoat: false, target: null };
playerMesh.position.set(player.x, 0.06, player.z);
scene.add(playerMesh);

const camTarget = new THREE.Vector3(player.x, 0, player.z);

// Live Discord Activity Multiplayer & Wallet Sync Bridge
const liveBridge = createLiveBridge(THREE, {
  scene,
  buildRemoteCharacter: buildCustomizableCharacter,
  onToast: showToast,
  onBalanceSync: (bal) => {
    coins = Math.max(0, Math.round(bal));
    renderCoins();
  },
  onIdentityChange: ({ isAdmin }) => {
    const allowed = Boolean(isAdmin);
    document.body.classList.toggle('is-admin-user', allowed);
    if (!allowed) {
      document.body.classList.remove('dev-ui-open');
      adminFlags.freeBuyMode = false;
      adminFlags.godMode = false;
      adminFlags.zeroQCd = false;
      adminFlags.fastMove = false;
      if (adminOpen) closeAdminPanel();
    }
  },
  onStatusChange: ({ label }) => {
    mpStatusPillEl.textContent = label;
  },
});

// Floating Town Building Labels
const buildingLabels = BUILDINGS.map((b) => {
  const el = document.createElement('div');
  el.className = 'b-label';
  el.textContent = `${b.icon} ${b.name}`;
  labelsLayerEl.appendChild(el);
  return { b, el };
});
const labelProjVec = new THREE.Vector3();

function updateBuildingLabels() {
  const show = Boolean(
    currentSceneName === 'town' &&
    townLayers.layer08_buildings?.visible &&
    labelsCheckbox?.checked &&
    !ui.isOpen() &&
    !adminOpen &&
    !garageDrive.active &&
    activeSeat?.kind !== 'cinema'
  );
  labelsLayerEl.style.display = show ? 'block' : 'none';
  if (!show) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (const item of buildingLabels) {
    labelProjVec.set(item.b.x, 12.0, item.b.z).project(camera);
    const inFront = labelProjVec.z >= -1 && labelProjVec.z <= 1;
    const sx = (labelProjVec.x * 0.5 + 0.5) * w;
    const sy = (-labelProjVec.y * 0.5 + 0.5) * h;
    if (inFront && sx > -40 && sx < w + 40 && sy > -30 && sy < h + 30) {
      item.el.style.display = 'block';
      item.el.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) translate(-50%,-100%)`;
    } else {
      item.el.style.display = 'none';
    }
  }
}

// Dynamic Layer Inspector
let activeLayerDefs = LAYER_DEFS;
let activeLayerMap = townLayers;
let layerCheckboxes = {};
let stepBuildTimer = null;

function rebuildLayerPanel() {
  clearInterval(stepBuildTimer);
  if (currentSceneName === 'town') {
    activeLayerDefs = LAYER_DEFS;
    activeLayerMap = townLayers;
    layerNoteEl.textContent = 'Şelale 05A (susuz) / 05B (3 loblu şifa gölü)';
    labelsToggleRow.style.display = 'flex';
    weatherRowEl.style.display = 'grid';
  } else if (currentSceneName === 'expedition') {
    const exp = getExpedition();
    activeLayerDefs = EXP_LAYER_DEFS;
    activeLayerMap = exp.layers;
    layerNoteEl.textContent = 'Az ağaç (4 köşe) · Geniş deniz · Raid & Mağara';
    labelsToggleRow.style.display = 'none';
    weatherRowEl.style.display = 'grid';
  } else {
    const m = getMine();
    activeLayerDefs = MINE_LAYER_DEFS;
    activeLayerMap = m.layers;
    layerNoteEl.textContent = '04 Maden damarı (Kazma) · 06 Işıklar ayrı';
    labelsToggleRow.style.display = 'none';
    weatherRowEl.style.display = 'none';
  }
  layerPanelTitleEl.textContent = `🧱 Katmanlar (${activeLayerDefs.length})`;
  layerListEl.innerHTML = '';
  layerCheckboxes = {};
  for (const def of activeLayerDefs) {
    const row = document.createElement('label');
    row.className = 'layer-item';
    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = activeLayerMap[def.key] ? activeLayerMap[def.key].visible : true;
    cb.addEventListener('change', () => {
      if (activeLayerMap[def.key]) activeLayerMap[def.key].visible = cb.checked;
    });
    layerCheckboxes[def.key] = cb;
    const span = document.createElement('span');
    span.textContent = def.label;
    row.append(cb, span);
    layerListEl.appendChild(row);
  }
}

function setAllLayers(visible) {
  for (const def of activeLayerDefs) {
    if (activeLayerMap[def.key]) activeLayerMap[def.key].visible = visible;
    if (layerCheckboxes[def.key]) layerCheckboxes[def.key].checked = visible;
  }
}

document.getElementById('btn-all-on').addEventListener('click', () => setAllLayers(true));
document.getElementById('btn-all-off').addEventListener('click', () => setAllLayers(false));
document.getElementById('layer-toggle-hdr').addEventListener('click', () => {
  layerPanelEl.classList.toggle('collapsed');
  layerCaretEl.textContent = layerPanelEl.classList.contains('collapsed') ? '▸' : '▾';
});
document.getElementById('btn-step-build').addEventListener('click', () => {
  clearInterval(stepBuildTimer);
  setAllLayers(false);
  let idx = 0;
  showToast('🎬 Katmanlar sırayla inşa ediliyor...');
  stepBuildTimer = setInterval(() => {
    if (idx >= activeLayerDefs.length) {
      clearInterval(stepBuildTimer);
      showToast(`✅ ${activeLayerDefs.length} katman tamamlandı!`);
      return;
    }
    const def = activeLayerDefs[idx++];
    if (activeLayerMap[def.key]) activeLayerMap[def.key].visible = true;
    if (layerCheckboxes[def.key]) layerCheckboxes[def.key].checked = true;
  }, 500);
});

function rebuildJumpBar() {
  if (!jumpBarEl) return;
  jumpBarEl.innerHTML = '';
  if (currentSceneName === 'town') {
    const jumps = [
      { label: '🏡 Köşk & Tarla', x: 38,  z: 50  },
      { label: '🐾 Kulübe',       x: 96,  z: 46  },
      { label: '💧 Şifa Gölü',    x: 166, z: 62  },
      { label: '⛲ Meydan',       x: 260, z: 164 },
      { label: '🎡 Çarkıfelek',   x: 282, z: 124 },
      { label: '🛒 Pazar',        x: 356, z: 103 },
      { label: '🕹️ Oyun',         x: 345, z: 150 },
      { label: '⚽ Halısaha',     x: 116, z: 264 },
      { label: '🎬 Sinema',       x: 64,  z: 264 },
      { label: '🎵 Amfi DJ',      x: 206, z: 235 },
      { label: '☕ Kafe',         x: 356, z: 228 },
      { label: '🔧 Garaj',        x: 444, z: 126 },
      { label: '🌉 İskele',       x: 344, z: 262 },
    ];
    for (const j of jumps) {
      const chip = document.createElement('button');
      chip.className = 'jump-chip';
      chip.textContent = j.label;
      chip.addEventListener('click', () => {
        if (player.inBoat) exitTownBoat();
        if (activeSeat) standFromSeat();
        inHealingPool = false;
        isDjing = false;
        player.x = j.x; player.z = j.z; player.target = null;
      });
      jumpBarEl.appendChild(chip);
    }
  }
}

function applyAtmosphere() {
  const p = WEATHER_PRESETS[currentWeather] || WEATHER_PRESETS.sunny;
  const zone = getZoneById(currentZoneId);
  if (currentSceneName === 'town') {
    scene.background.setHex(p.sky);
    scene.fog.color.setHex(p.fog);
    scene.fog.density = p.fogDensity;
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiInt;
    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunInt;
    renderer.toneMappingExposure = p.exposure;
  } else if (currentSceneName === 'expedition') {
    const skyHex = p.isNight ? 0x101829 : (p.isSunset ? 0xe69f7a : zone.skyHex);
    const fogHex = p.isNight ? 0x101829 : (p.isSunset ? 0xd9926e : zone.fogHex);
    scene.background.setHex(skyHex);
    scene.fog.color.setHex(fogHex);
    scene.fog.density = p.isNight ? 0.0024 : 0.0017;
    hemiLight.color.setHex(p.isNight ? 0x5670a0 : 0xffffff);
    hemiLight.groundColor.setHex(p.isNight ? 0x18202c : 0x5e6e58);
    hemiLight.intensity = p.isNight ? 0.62 : 0.96;
    sunLight.color.setHex(p.isNight ? 0xa3c2f5 : p.isSunset ? 0xff9b63 : 0xfff4d9);
    sunLight.intensity = p.isNight ? 0.7 : 1.48;
    renderer.toneMappingExposure = p.isNight ? 0.95 : 1.05;
  } else {
    scene.background.setHex(0x0c0e12);
    scene.fog.color.setHex(0x0e1016);
    scene.fog.density = 0.0034;
    hemiLight.color.setHex(0x8899aa);
    hemiLight.groundColor.setHex(0x282420);
    hemiLight.intensity = 0.68;
    sunLight.color.setHex(0xffeed6);
    sunLight.intensity = 0.9;
    renderer.toneMappingExposure = 1.08;
  }
  document.body.classList.toggle('night-mode', Boolean(p.isNight));
  document.querySelectorAll('.weather-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.weather === currentWeather));
  renderer.shadowMap.needsUpdate = true;
}
document.querySelectorAll('.weather-btn').forEach((btn) => {
  btn.addEventListener('click', () => { currentWeather = btn.dataset.weather; applyAtmosphere(); });
});

function switchScene(targetName, opts = {}) {
  if (ui.isOpen()) ui.closeAll();
  characterStudioOpen = false;
  if (activeSeat) standFromSeat();
  inHealingPool = false;
  isDjing = false;
  garageDrive.active = false;
  playerMesh.visible = true;
  structures.setGarageCarDrivePose?.({ active: false });
  lolCombat.stopAndClear();
  chaseTarget = null;
  player.target = null;
  player.inBoat = false;
  currentSceneName = targetName;

  townRoot.visible = targetName === 'town';
  if (targetName === 'expedition') getExpedition();
  if (targetName === 'mine') getMine();
  if (targetName === 'interior') getInterior();
  if (expedition) expedition.root.visible = targetName === 'expedition';
  if (mine) mine.root.visible = targetName === 'mine';
  if (interior) interior.root.visible = targetName === 'interior';
  lolHudEl.classList.toggle('show', targetName === 'expedition' || targetName === 'mine');
  document.body.classList.toggle('in-town', targetName === 'town');
  document.body.classList.toggle('in-interior', targetName === 'interior');
  btnExitInteriorEl.style.display = targetName === 'interior' ? 'inline-flex' : 'none';
  if (targetName === 'town' || targetName === 'interior') sensPanelEl.classList.remove('show');
  if (targetName !== 'interior') activeInteriorId = null;
  document.querySelectorAll('.scene-tab').forEach((t) => t.classList.toggle('active', t.dataset.scene === targetName || (targetName === 'interior' && t.dataset.scene === 'town')));

  const zone = getZoneById(currentZoneId);
  if (targetName === 'town') {
    player.x = 260; player.z = 164; zoom = 1.0;
    camTarget.set(player.x, 0, player.z);
    if (controlsHintEl) controlsHintEl.innerHTML = '<strong>Sağ Tık / WASD:</strong> Yürü · <strong>Sol Tık:</strong> Tarla Ek/Hasat<br><strong>E:</strong> Etkileşim / Banka Otur / Sandal / Göl';
  } else if (targetName === 'expedition') {
    expedition.setPlanet(zone);
    player.x = opts.fromMine ? 200 : 198;
    player.z = opts.fromMine ? 52 : 146;
    playerHp = playerMaxHp; updateHpUi();
    lolCombat.registerOreNodes(expedition.oreNodes);
    lolCombat.spawnMobsForZone(zone, { count: 5, isMine: false, floorDepth: 1 });
    statZoneLabelEl.textContent = 'DALGA'; statZoneValEl.textContent = 'HAZIR';
    zoom = 1.0; camTarget.set(player.x, 0, player.z);
    if (controlsHintEl) controlsHintEl.innerHTML = '<strong>Sağ Tık:</strong> Hareket · <strong>S:</strong> Dur · <strong>Sol Tık [1]:</strong> Hızlı Silah<br><strong>E:</strong> Kılıç · <strong>[2]:</strong> Kazma · <strong>F:</strong> Etkileşim';
    showToast(`${zone.ico} ${zone.planet} · ${zone.name} (${zone.mult.toFixed(1)}x)`);
  } else if (targetName === 'interior') {
    const bId = opts.buildingId || 'homestead';
    activeInteriorId = bId;
    interior.configureInterior(bId, { garageStyle: ui.getState().garage });
    setupInteriorNpc(bId);
    if (bId === 'garage' && opts.usedAltDoor) {
      player.x = 25.0;
      player.z = 18.2;
      player.facing = -Math.PI * 0.5;
    } else {
      player.x = interior.EXIT_POS.x;
      player.z = interior.EXIT_POS.z - 2.2;
      player.facing = Math.PI;
    }
    camTarget.set(interior.INT_W * 0.5, 1.5, interior.INT_H * 0.48);
    scene.background.setHex(0x161920);
    scene.fog.color.setHex(0x161920);
    scene.fog.density = 0.002;
    hemiLight.color.setHex(0xfff1dc);
    hemiLight.groundColor.setHex(0x3a2e24);
    hemiLight.intensity = 1.05;
    sunLight.color.setHex(0xffe9c8);
    sunLight.intensity = 1.15;
    const bMeta = BUILDINGS.find((b) => b.id === bId);
    if (controlsHintEl) controlsHintEl.innerHTML = '<strong>Sağ Tık / WASD:</strong> İçeride Gez · <strong>E:</strong> Masa / Eşya / Çıkış';
    showToast(`${bMeta?.icon || '🏠'} ${bMeta?.name || bId} içine girdin!`);
    return;
  } else {
    mineFloor = opts.floor || 1;
    mine.configureMineFloor(zone, mineFloor);
    player.x = MINE_EXIT.x; player.z = MINE_EXIT.z - 12;
    playerHp = playerMaxHp; updateHpUi();
    lolCombat.registerOreNodes(mine.oreNodes);
    lolCombat.spawnMobsForZone(zone, { count: 4 + (mineFloor % 3), isMine: true, floorDepth: mineFloor });
    statZoneLabelEl.textContent = 'MADEN'; statZoneValEl.textContent = `KAT ${mineFloor}`;
    zoom = 0.96; camTarget.set(player.x, 0, player.z);
    if (controlsHintEl) controlsHintEl.innerHTML = '<strong>Sağ Tık:</strong> Hareket · <strong>Sol Tık [1]:</strong> Hızlı Silah · <strong>E:</strong> Kılıç<br><strong>[2]:</strong> Kazma (Maden) · <strong>F:</strong> Çıkış / Alt Kat';
    showToast(`⛏️ ${zone.planet} Madeni — Kat ${mineFloor}`);
  }
  applyAtmosphere();
  rebuildLayerPanel();
  rebuildJumpBar();
  lastShadowX = -9999;
  lastShadowZ = -9999;
  renderer.shadowMap.needsUpdate = true;
}

document.querySelectorAll('.scene-tab').forEach((btn) => btn.addEventListener('click', () => switchScene(btn.dataset.scene)));
planetSelectEl.addEventListener('change', () => {
  currentZoneId = planetSelectEl.value;
  const zone = getZoneById(currentZoneId);
  if (currentSceneName === 'expedition') {
    expedition.setPlanet(zone);
    lolCombat.registerOreNodes(expedition.oreNodes);
    lolCombat.spawnMobsForZone(zone, { count: 5, isMine: false, floorDepth: 1 });
    applyAtmosphere();
    showToast(`${zone.ico} ${zone.planet} · ${zone.name} (${zone.mult.toFixed(1)}x)`);
  } else if (currentSceneName === 'mine') {
    mineFloor = 1;
    mine.configureMineFloor(zone, 1);
    lolCombat.registerOreNodes(mine.oreNodes);
    lolCombat.spawnMobsForZone(zone, { count: 4, isMine: true, floorDepth: 1 });
    statZoneValEl.textContent = 'KAT 1';
    applyAtmosphere();
  }
});

function enterInterior(buildingId, usedAltDoor = false) {
  const b = BUILDINGS.find((item) => item.id === buildingId);
  if (b && usedAltDoor && b.altDoorX !== undefined) {
    interiorReturnPos = { x: b.altDoorX, z: b.altDoorZ + 2.2 };
  } else {
    interiorReturnPos = b ? { x: b.doorX, z: b.doorZ } : { x: player.x, z: player.z };
  }
  switchScene('interior', { buildingId, usedAltDoor });
}
function exitInterior() {
  const ret = { ...interiorReturnPos };
  switchScene('town');
  player.x = ret.x;
  player.z = ret.z;
  camTarget.set(player.x, 0, player.z);
}
btnExitInteriorEl.addEventListener('click', exitInterior);

// Start 3D car driving animation: pulls SOUTH out of Garage bay (462,120 -> 462,144), curves EAST through Exit Arch (498,144)!
function startGarageDriveSequence(style, onDone) {
  if (currentSceneName !== 'town') switchScene('town');
  if (activeSeat) standFromSeat();
  inHealingPool = false;
  isDjing = false;
  structures.setGarageCarStyle?.(style);
  playerMesh.visible = false;
  garageDrive = { active: true, t: 0, dur: 2.35, onDone };
  showToast('🏎️ Araca bindin! Atölyeden çıkıp doğu yoluna sürülüyor...');
}

// Interiors, Mini-Games & Right-Docked Live 3D Character Studio
const ui = createInteriorsAndMinigames({
  onToast: showToast,
  onGarageStyleChange: (style) => {
    structures.setGarageCarStyle?.(style);
    interior?.setGarageCarStyle?.(style);
    showToast('🚗 Garajdaki 3B araba güncellendi!');
    persistLocalState();
  },
  onCoinsChange: addCoins,
  onMusicStateChange: (playing) => { musicPlaying = Boolean(playing); },
  onStartGarageDrive: startGarageDriveSequence,
  onSyncCombatGear: (patch) => {
    if (typeof patch.swordLevel === 'number') swordLevel = patch.swordLevel;
    if (typeof patch.gunLevel === 'number') gunLevel = patch.gunLevel;
    if (typeof patch.pickaxeLevel === 'number') pickaxeLevel = patch.pickaxeLevel;
    syncGearDropdowns();
    persistLocalState();
  },
  getCombatGear: () => ({ swordLevel, gunLevel, pickaxeLevel }),
  onFetchLeaderboard: (scope) => liveBridge.fetchLeaderboard(scope),
  liveBridge,
  characterCatalog: CHARACTER_CATALOG,
});

// Local persistence (saves appearance, gear, farm plots & interior state)
function persistLocalState() {
  try {
    const data = {
      coins,
      gunLevel,
      swordLevel,
      pickaxeLevel,
      appearance: cachedAppearance,
      uiState: ui.getState(),
      farmPlots: farm.serializePlots(),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {}
}
function loadLocalState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object') return;
    if (typeof data.coins === 'number' && Number.isFinite(data.coins)) coins = Math.max(0, Math.round(data.coins));
    if (typeof data.gunLevel === 'number' && Number.isFinite(data.gunLevel)) gunLevel = Math.max(0, Math.min(5, Math.round(data.gunLevel)));
    if (typeof data.swordLevel === 'number' && Number.isFinite(data.swordLevel)) swordLevel = Math.max(1, Math.min(5, Math.round(data.swordLevel)));
    if (typeof data.pickaxeLevel === 'number' && Number.isFinite(data.pickaxeLevel)) pickaxeLevel = Math.max(1, Math.min(5, Math.round(data.pickaxeLevel)));
    if (data.appearance && typeof data.appearance === 'object') {
      character.setAppearance(data.appearance);
      cachedAppearance = character.getAppearance();
    }
    if (data.uiState && typeof data.uiState === 'object') ui.setState(data.uiState);
    if (Array.isArray(data.farmPlots)) farm.restorePlots(data.farmPlots);
    renderCoins();
    syncGearDropdowns();
  } catch {}
}

document.getElementById('btn-character-studio').addEventListener('click', () => {
  if (characterStudioOpen) {
    ui.closeAll();
    characterStudioOpen = false;
    return;
  }
  characterStudioOpen = true;
  player.target = null;
  player.facing = 0.25;
  ui.openCharacterCreator(cachedAppearance, (nextCfg) => {
    character.setAppearance(nextCfg);
    cachedAppearance = character.getAppearance();
    persistLocalState();
  });
});

// ==================== NORMAL USER SETTINGS MODAL (+ 1-BUTTON ADMIN TOGGLE) ====================
const settingsBackdropEl = document.getElementById('settings-backdrop');
const setRngSensEl = document.getElementById('set-rng-sens');
const setSensValEl = document.getElementById('set-sens-val');
const setRngCamSpeedEl = document.getElementById('set-rng-cam-speed');
const setCamSpeedValEl = document.getElementById('set-cam-speed-val');
const setChkLabelsEl = document.getElementById('set-chk-labels');
const setChkMinimapEl = document.getElementById('set-chk-minimap');
const btnToggleDevUiEl = document.getElementById('btn-toggle-dev-ui');
let settingsOpen = false;

function openSettingsModal() {
  if (ui.isOpen()) ui.closeAll();
  characterStudioOpen = false;
  if (adminOpen) closeAdminPanel();
  setRngSensEl.value = String(mouseSens);
  setSensValEl.textContent = `${mouseSens.toFixed(2)}x`;
  setRngCamSpeedEl.value = String(camFollowSpeed);
  setCamSpeedValEl.textContent = `${camFollowSpeed.toFixed(1)}x`;
  setChkLabelsEl.checked = labelsCheckbox ? labelsCheckbox.checked : true;
  setChkMinimapEl.checked = !minimapCardEl?.classList.contains('hidden');
  btnToggleDevUiEl.textContent = document.body.classList.contains('dev-ui-open')
    ? '🔒 Admin & Katman Araçlarını Gizle'
    : '🛠️ Admin & Katman Araçlarını Göster';
  settingsOpen = true;
  settingsBackdropEl?.classList.add('open');
}
function closeSettingsModal() {
  settingsOpen = false;
  settingsBackdropEl?.classList.remove('open');
}
document.getElementById('btn-settings')?.addEventListener('click', () => (settingsOpen ? closeSettingsModal() : openSettingsModal()));
document.getElementById('btn-close-settings')?.addEventListener('click', closeSettingsModal);
settingsBackdropEl?.addEventListener('click', (e) => { if (e.target === settingsBackdropEl) closeSettingsModal(); });
setRngSensEl?.addEventListener('input', () => {
  mouseSens = Number(setRngSensEl.value);
  setSensValEl.textContent = `${mouseSens.toFixed(2)}x`;
  if (rngSensEl) { rngSensEl.value = String(mouseSens); sensValEl.textContent = `${mouseSens.toFixed(2)}x`; }
});
setRngCamSpeedEl?.addEventListener('input', () => {
  camFollowSpeed = Number(setRngCamSpeedEl.value);
  setCamSpeedValEl.textContent = `${camFollowSpeed.toFixed(1)}x`;
  if (rngCamSpeedEl) { rngCamSpeedEl.value = String(camFollowSpeed); camSpeedValEl.textContent = `${camFollowSpeed.toFixed(1)}x`; }
});
setChkLabelsEl?.addEventListener('change', () => {
  if (labelsCheckbox) labelsCheckbox.checked = setChkLabelsEl.checked;
});
setChkMinimapEl?.addEventListener('change', () => {
  minimapCardEl?.classList.toggle('hidden', !setChkMinimapEl.checked);
});
btnToggleDevUiEl?.addEventListener('click', () => {
  if (!liveBridge.getIdentity().isAdmin) return;
  const on = document.body.classList.toggle('dev-ui-open');
  btnToggleDevUiEl.textContent = on
    ? '🔒 Admin & Katman Araçlarını Gizle'
    : '🛠️ Admin & Katman Araçlarını Göster';
  showToast(on ? '🛠️ Admin & Katman araçları açıldı!' : '🔒 Normal kullanıcı görünümüne dönüldü.');
});
document.getElementById('btn-settings-open-admin')?.addEventListener('click', () => {
  closeSettingsModal();
  openAdminPanel();
});

// ==================== IN-GAME SEASON, CLOCK & LIVE MINIMAP ====================
const SEASONS = [
  { name: 'İlkbahar', ico: '🌸' },
  { name: 'Yaz',      ico: '☀️' },
  { name: 'Sonbahar', ico: '🍂' },
  { name: 'Kış',      ico: '❄️' },
];
let gameMinutes = 14 * 60 + 30; // Start at pleasant 14:30 afternoon
let gameDay = 1;
let lastClockText = '';
let seasonOverride = 'auto'; // 'auto' | 'spring' | 'summer' | 'autumn' | 'winter'
let auroraMode = 'auto';     // 'auto' | 'on' | 'off'
let seasonSnowMix = 0;
let seasonAutumnMix = 0;
function getActiveSeasonKey() {
  if (seasonOverride !== 'auto') return seasonOverride;
  const keys = ['spring', 'summer', 'autumn', 'winter'];
  return keys[Math.floor((gameDay - 1) / 3) % 4];
}
function isAuroraCurrentlyActive(isNight) {
  if (auroraMode === 'on') return true;
  if (auroraMode === 'off') return false;
  return Boolean(isNight && getActiveSeasonKey() === 'winter' && (gameDay % 3 === 0));
}
function updateGameClock(dt) {
  gameMinutes += dt * 0.5; // ~1 game-minute every 2 real seconds
  if (gameMinutes >= 24 * 60) {
    gameMinutes -= 24 * 60;
    gameDay += 1;
  }
  const hh = Math.floor(gameMinutes / 60);
  const mm = Math.floor(gameMinutes % 60);
  const txt = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const sk = getActiveSeasonKey();
  const sIdx = ['spring', 'summer', 'autumn', 'winter'].indexOf(sk);
  const s = SEASONS[sIdx >= 0 ? sIdx : 0];
  if (seasonIcoEl) seasonIcoEl.textContent = s.ico;
  if (seasonValEl) seasonValEl.textContent = s.name;
  if (txt !== lastClockText) {
    lastClockText = txt;
    if (clockValEl) clockValEl.textContent = txt;
  }
}

function drawMinimap() {
  if (!minimapCtx || minimapCardEl?.classList.contains('hidden')) return;
  const ctx = minimapCtx;
  const mw = minimapCanvasEl.width;
  const mh = minimapCanvasEl.height;
  const r = Math.min(mw, mh) * 0.5;
  ctx.clearRect(0, 0, mw, mh);

  ctx.save();
  ctx.beginPath();
  ctx.arc(r, r, r - 2, 0, Math.PI * 2);
  ctx.clip();

  if (currentSceneName === 'town') {
    const sk = getActiveSeasonKey();
    const zoomScale = 1.45; // Local zoomed radar centered on player!
    const toMX = (wx) => r + (wx - player.x) * zoomScale;
    const toMZ = (wz) => r + (wz - player.z) * zoomScale;
    ctx.fillStyle = sk === 'winter' ? '#dce8f2' : sk === 'autumn' ? '#8c7648' : '#4a7a44';
    ctx.fillRect(0, 0, mw, mh);
    // Beach & sea
    ctx.fillStyle = sk === 'winter' ? '#cfdbe6' : '#e5cf93';
    ctx.beginPath();
    ctx.moveTo(toMX(0), mh + 40);
    for (let x = 0; x <= WORLD_W; x += 16) ctx.lineTo(toMX(x), toMZ(coastZ(x) - 6));
    ctx.lineTo(toMX(WORLD_W), mh + 40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = sk === 'winter' ? '#3f7696' : '#2d9ab8';
    ctx.beginPath();
    ctx.moveTo(toMX(0), mh + 40);
    for (let x = 0; x <= WORLD_W; x += 16) ctx.lineTo(toMX(x), toMZ(coastZ(x)));
    ctx.lineTo(toMX(WORLD_W), mh + 40);
    ctx.closePath();
    ctx.fill();
    // Rivers
    ctx.strokeStyle = sk === 'winter' ? '#7ec3e6' : '#38bdf8';
    ctx.lineWidth = 4;
    for (const rv of RIVERS) {
      ctx.beginPath();
      rv.points.forEach(([px, pz], i) => (i === 0 ? ctx.moveTo(toMX(px), toMZ(pz)) : ctx.lineTo(toMX(px), toMZ(pz))));
      ctx.stroke();
    }
    // Lagoon
    ctx.fillStyle = sk === 'winter' ? '#7ec3e6' : '#38bdf8';
    ctx.beginPath();
    ctx.ellipse(toMX(WATERFALL.poolX), toMZ(WATERFALL.poolZ), 28 * zoomScale, 14 * zoomScale, 0, 0, Math.PI * 2);
    ctx.fill();
    // Roads & plaza
    ctx.strokeStyle = sk === 'winter' ? 'rgba(205, 214, 224, 0.85)' : 'rgba(218, 198, 162, 0.78)';
    ctx.lineWidth = 5;
    for (const rd of ROADS) {
      ctx.beginPath();
      ctx.moveTo(toMX(rd.ax), toMZ(rd.az));
      ctx.lineTo(toMX(rd.bx), toMZ(rd.bz));
      ctx.stroke();
    }
    ctx.fillStyle = sk === 'winter' ? 'rgba(220, 228, 236, 0.92)' : 'rgba(232, 224, 207, 0.88)';
    ctx.beginPath();
    ctx.arc(toMX(PLAZA.x), toMZ(PLAZA.z), PLAZA.r * zoomScale, 0, Math.PI * 2);
    ctx.fill();
    // Buildings
    for (const b of BUILDINGS) {
      if (b.id === 'fountain') continue;
      ctx.save();
      ctx.translate(toMX(b.x), toMZ(b.z));
      if (b.rotY) ctx.rotate(-b.rotY);
      ctx.fillStyle = b.roof || '#8f6b47';
      ctx.fillRect(-b.w * 0.42 * zoomScale, -b.d * 0.42 * zoomScale, b.w * 0.84 * zoomScale, b.d * 0.84 * zoomScale);
      ctx.restore();
    }
    // Center player arrow
    ctx.save();
    ctx.translate(r, r);
    ctx.rotate(-player.facing + Math.PI);
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5.5);
    ctx.lineTo(0, 3);
    ctx.lineTo(-5, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (minimapLocEl) {
      let locName = 'Ana Kasaba';
      let minD = 32;
      for (const b of BUILDINGS) {
        const d = Math.hypot(player.x - b.x, player.z - b.z);
        if (d < minD) { minD = d; locName = `${b.icon} ${b.name}`; }
      }
      minimapLocEl.textContent = player.inBoat ? '🚣 Açık Deniz' : locName;
    }
  } else if (currentSceneName === 'interior' && interior) {
    ctx.fillStyle = '#25211f';
    ctx.fillRect(0, 0, mw, mh);
    ctx.strokeStyle = 'rgba(246, 201, 112, 0.5)';
    ctx.strokeRect(22, 30, mw - 44, mh - 60);
    const px = 22 + (player.x / interior.INT_W) * (mw - 44);
    const pz = 30 + (player.z / interior.INT_H) * (mh - 60);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(px, pz, 5, 0, Math.PI * 2);
    ctx.fill();
    if (minimapLocEl) {
      const bm = BUILDINGS.find((b) => b.id === activeInteriorId);
      minimapLocEl.textContent = `${bm?.icon || '🏠'} ${bm?.name || 'İç Mekan'}`;
    }
  } else {
    const bw = currentSceneName === 'expedition' ? EXP_W : MINE_W;
    const bh = currentSceneName === 'expedition' ? EXP_H : MINE_H;
    ctx.fillStyle = currentSceneName === 'expedition' ? '#1c2a3a' : '#1f1c1e';
    ctx.fillRect(0, 0, mw, mh);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc((player.x / bw) * mw, (player.z / bh) * mh, 5, 0, Math.PI * 2);
    ctx.fill();
    if (minimapLocEl) {
      const z = getZoneById(currentZoneId);
      minimapLocEl.textContent = currentSceneName === 'expedition' ? `${z.ico} ${z.planet}` : `⛏️ Maden Kat ${mineFloor}`;
    }
  }
  ctx.restore();

  // Subtle North compass badge ("K")
  ctx.fillStyle = '#f8d078';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('K', r, 13);
}

// ==================== OWNER-EXCLUSIVE ADMIN PANEL ====================
const adminBackdropEl = document.getElementById('admin-backdrop');
const admFreeBuyEl = document.getElementById('adm-free-buy');
const admGodEl = document.getElementById('adm-god');
const admNoCdEl = document.getElementById('adm-no-cd');
const admFastEl = document.getElementById('adm-fast');
const admCoinInputEl = document.getElementById('adm-coin-input');
const admSwordEl = document.getElementById('adm-sword');
const admGunEl = document.getElementById('adm-gun');
const admPickEl = document.getElementById('adm-pick');
const admRodEl = document.getElementById('adm-rod');
const admHoeEl = document.getElementById('adm-hoe');
const admBoatEl = document.getElementById('adm-boat');
const admEngineEl = document.getElementById('adm-engine');
const admTurboEl = document.getElementById('adm-turbo');
const admTiresEl = document.getElementById('adm-tires');
const admSelfResetBtn = document.getElementById('adm-self-reset');

function fillRangeSelect(el, min, max, prefix = 'Sv.') {
  el.innerHTML = '';
  for (let i = min; i <= max; i++) {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = i === 0 ? 'Yok (0)' : `${prefix} ${i}`;
    el.appendChild(o);
  }
}
fillRangeSelect(admSwordEl, 1, 5);
fillRangeSelect(admGunEl, 0, 5);
fillRangeSelect(admPickEl, 1, 5);
fillRangeSelect(admRodEl, 1, 5);
fillRangeSelect(admHoeEl, 1, 5);
fillRangeSelect(admEngineEl, 1, 5);
fillRangeSelect(admTurboEl, 1, 5);
fillRangeSelect(admTiresEl, 1, 5);

let resetArmedTimer = null;
let resetArmed = false;

function syncAdminInputsFromGame() {
  const st = ui.getState();
  admFreeBuyEl.checked = adminFlags.freeBuyMode;
  admGodEl.checked = adminFlags.godMode;
  admNoCdEl.checked = adminFlags.zeroQCd;
  admFastEl.checked = adminFlags.fastMove;
  admCoinInputEl.value = String(Math.round(coins));
  admSwordEl.value = String(swordLevel);
  admGunEl.value = String(gunLevel);
  admPickEl.value = String(pickaxeLevel);
  admRodEl.value = String(st.blacksmith?.rodLv || 1);
  admHoeEl.value = String(st.blacksmith?.hoeLv || 1);
  admBoatEl.value = String(st.boatTier || 0);
  admEngineEl.value = String(st.garage?.engineLv || 1);
  admTurboEl.value = String(st.garage?.turboLv || 1);
  admTiresEl.value = String(st.garage?.tiresLv || 1);
  btnAdminPanelEl.classList.toggle('free-on', adminFlags.freeBuyMode);
}

function openAdminPanel() {
  if (!liveBridge.getIdentity().isAdmin) return;
  if (ui.isOpen()) ui.closeAll();
  characterStudioOpen = false;
  syncAdminInputsFromGame();
  adminOpen = true;
  adminBackdropEl.classList.add('open');
}
function closeAdminPanel() {
  adminOpen = false;
  adminBackdropEl.classList.remove('open');
  resetArmed = false;
  clearTimeout(resetArmedTimer);
  admSelfResetBtn.textContent = '🔄 Kendime Reset At';
}
btnAdminPanelEl.addEventListener('click', () => (adminOpen ? closeAdminPanel() : openAdminPanel()));
document.getElementById('btn-close-admin').addEventListener('click', closeAdminPanel);
adminBackdropEl.addEventListener('click', (e) => { if (e.target === adminBackdropEl) closeAdminPanel(); });

admFreeBuyEl.addEventListener('change', () => {
  adminFlags.freeBuyMode = admFreeBuyEl.checked;
  btnAdminPanelEl.classList.toggle('free-on', adminFlags.freeBuyMode);
  showToast(adminFlags.freeBuyMode ? '🆓 Ücretsiz Alım / Test Modu AÇILDI!' : '💰 Normal bakiye kesintisi aktif.');
});
admGodEl.addEventListener('change', () => { adminFlags.godMode = admGodEl.checked; });
admNoCdEl.addEventListener('change', () => { adminFlags.zeroQCd = admNoCdEl.checked; });
admFastEl.addEventListener('change', () => { adminFlags.fastMove = admFastEl.checked; });

async function setExactCoins(val) {
  const next = Math.max(0, Math.min(999_999_999, Math.round(Number(val) || 0)));
  coins = next;
  renderCoins();
  admCoinInputEl.value = String(next);
  persistLocalState();
  await liveBridge.adminSetWalletBalance(next);
  showToast(`💰 Bakiye ayarlandı: ${next.toLocaleString('tr-TR')} ₺`);
}
document.getElementById('adm-coin-set').addEventListener('click', () => setExactCoins(admCoinInputEl.value));
document.getElementById('adm-coin-add10k').addEventListener('click', () => setExactCoins(coins + 10000));
document.getElementById('adm-coin-add1m').addEventListener('click', () => setExactCoins(coins + 1000000));
document.getElementById('adm-coin-zero').addEventListener('click', () => setExactCoins(0));

admSwordEl.addEventListener('change', () => { swordLevel = Number(admSwordEl.value); syncGearDropdowns(); persistLocalState(); showToast(`⚔️ Kılıç Lv.${swordLevel}`); });
admGunEl.addEventListener('change', () => { gunLevel = Number(admGunEl.value); syncGearDropdowns(); persistLocalState(); showToast(`🔫 Q Silah Lv.${gunLevel}`); });
admPickEl.addEventListener('change', () => { pickaxeLevel = Number(admPickEl.value); syncGearDropdowns(); ui.setState({ blacksmith: { pickLv: pickaxeLevel } }); persistLocalState(); showToast(`⛏️ Kazma Lv.${pickaxeLevel}`); });
admRodEl.addEventListener('change', () => { ui.setState({ blacksmith: { rodLv: Number(admRodEl.value) } }); persistLocalState(); showToast(`🎣 Olta Lv.${admRodEl.value}`); });
admHoeEl.addEventListener('change', () => { ui.setState({ blacksmith: { hoeLv: Number(admHoeEl.value) } }); persistLocalState(); showToast(`🌾 Çapa Lv.${admHoeEl.value}`); });
admBoatEl.addEventListener('change', () => { ui.setState({ boatTier: Number(admBoatEl.value) }); persistLocalState(); showToast(`🚤 Deniz aracı güncellendi`); });
admEngineEl.addEventListener('change', () => { ui.setState({ garage: { ...ui.getState().garage, engineLv: Number(admEngineEl.value) } }); persistLocalState(); });
admTurboEl.addEventListener('change', () => { ui.setState({ garage: { ...ui.getState().garage, turboLv: Number(admTurboEl.value) } }); persistLocalState(); });
admTiresEl.addEventListener('change', () => { ui.setState({ garage: { ...ui.getState().garage, tiresLv: Number(admTiresEl.value) } }); persistLocalState(); });

document.getElementById('adm-max-all').addEventListener('click', () => {
  swordLevel = 5; gunLevel = 5; pickaxeLevel = 5;
  syncGearDropdowns();
  const st = ui.getState();
  ui.setState({
    blacksmith: { rodLv: 5, hoeLv: 5, pickLv: 5 },
    boatTier: 2,
    garage: { ...st.garage, engineLv: 5, turboLv: 5, tiresLv: 5 },
  });
  syncAdminInputsFromGame();
  persistLocalState();
  showToast('✨ Tüm eşyalar ve garaj parçaları MAX yapıldı!');
});
document.getElementById('adm-add-supplies').addEventListener('click', () => {
  const st = ui.getState();
  const m = { ...(st.marketOwned || {}) };
  for (const k of ['worm', 'lure', 'seed', 'charm']) m[k] = (m[k] || 0) + 10;
  ui.setState({ marketOwned: m });
  persistLocalState();
  showToast('📦 Tüm yem, tohum ve tılsımlardan +10 eklendi!');
});
document.getElementById('adm-add-ores').addEventListener('click', () => {
  const st = ui.getState();
  const o = { ...(st.oresOwned || {}) };
  for (const ore of ORES) o[ore.id] = (o[ore.id] || 0) + 10;
  ui.setState({ oresOwned: o });
  persistLocalState();
  showToast('💎 8 cevher türünden +10 eklendi!');
});
document.getElementById('adm-farm-fill').addEventListener('click', () => { farm.fillAllPlots(activeSeedId); persistLocalState(); showToast('🌱 50 parselin tamamı ekildi!'); });
document.getElementById('adm-farm-ripen').addEventListener('click', () => { farm.ripenAllPlots(); persistLocalState(); showToast('✨ Ekili tüm ürünler olgunlaştırıldı!'); });
document.getElementById('adm-farm-clear').addEventListener('click', () => { farm.resetAllPlots(false); persistLocalState(); showToast('🧹 Tarla tamamen temizlendi!'); });
document.getElementById('adm-heal').addEventListener('click', () => { playerHp = playerMaxHp; updateHpUi(); showToast('❤️ Can 100/100 dolduruldu!'); });
document.getElementById('adm-reset-daily').addEventListener('click', () => {
  const st = ui.getState();
  ui.setState({
    wheel: { dailyUsed: false, lastReward: null },
    quests: (st.quests || []).map((q) => ({ ...q, progress: 0, claimed: false })),
  });
  persistLocalState();
  showToast('🎡 Çarkıfelek & günlük görev hakları yenilendi!');
});
const admSeasonEl = document.getElementById('adm-season');
const admAuroraEl = document.getElementById('adm-aurora');
admSeasonEl?.addEventListener('change', () => {
  seasonOverride = admSeasonEl.value || 'auto';
  showToast(`🍂 Mevsim: ${admSeasonEl.options[admSeasonEl.selectedIndex]?.text || seasonOverride}`);
});
admAuroraEl?.addEventListener('change', () => {
  auroraMode = admAuroraEl.value || 'auto';
  showToast(`🌌 Aurora: ${admAuroraEl.options[admAuroraEl.selectedIndex]?.text || auroraMode}`);
});
document.getElementById('adm-test-winter-aurora')?.addEventListener('click', () => {
  seasonOverride = 'winter';
  auroraMode = 'on';
  if (admSeasonEl) admSeasonEl.value = 'winter';
  if (admAuroraEl) admAuroraEl.value = 'on';
  currentWeather = 'night';
  applyAtmosphere();
  showToast('🌌 Kış Gecesi + Karlı Harita + Kuzey Işıkları açıldı!');
});
document.getElementById('adm-test-spring')?.addEventListener('click', () => {
  seasonOverride = 'spring';
  auroraMode = 'auto';
  if (admSeasonEl) admSeasonEl.value = 'spring';
  if (admAuroraEl) admAuroraEl.value = 'auto';
  currentWeather = 'sunny';
  applyAtmosphere();
  showToast('🌸 İlkbahar Gündüz görünümüne dönüldü!');
});

// ==================== 27-STAGE GRAPHICS & RENDER PIPELINE UI CONTROLS ====================
document.getElementById('set-gfx-quality')?.addEventListener('change', (e) => {
  const q = e.target.value || 'ultra';
  renderPipeline.settings.quality = q;
  if (q === 'performance') {
    sunLight.shadow.mapSize.set(1024, 1024);
  } else {
    sunLight.shadow.mapSize.set(2048, 2048);
  }
  if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
  renderer.shadowMap.needsUpdate = true;
  showToast(`✨ Grafik Kalitesi: ${e.target.options[e.target.selectedIndex]?.text || q}`);
});
document.getElementById('adm-breakdown-stage')?.addEventListener('change', (e) => {
  renderPipeline.settings.breakdownStage = Number(e.target.value) || 0;
  showToast(`🧱 Render Evresi: ${e.target.options[e.target.selectedIndex]?.text}`);
});
document.getElementById('adm-grade-preset')?.addEventListener('change', (e) => {
  const v = e.target.value;
  if (v === 'vivid') { renderPipeline.settings.contrast = 1.14; renderPipeline.settings.gain = 1.06; renderPipeline.settings.colorGrading = true; }
  else if (v === 'neutral') { renderPipeline.settings.contrast = 1.0; renderPipeline.settings.gain = 1.0; renderPipeline.settings.colorGrading = false; }
  else { renderPipeline.settings.contrast = 1.07; renderPipeline.settings.gain = 1.03; renderPipeline.settings.colorGrading = true; }
});
const bindFxCheck = (id, key) => {
  const el = document.getElementById(id);
  el?.addEventListener('change', () => { renderPipeline.settings[key] = Boolean(el.checked); });
};
bindFxCheck('adm-fx-ssao', 'ssao');
bindFxCheck('adm-fx-bloom', 'bloom');
bindFxCheck('adm-fx-planar', 'planarReflection');
bindFxCheck('adm-fx-caustics', 'caustics');
bindFxCheck('adm-fx-grade', 'colorGrading');
document.getElementById('adm-fx-volfog')?.addEventListener('change', (e) => {
  renderPipeline.settings.volumetricFog = Boolean(e.target.checked);
  renderPipeline.settings.aerialPerspective = Boolean(e.target.checked);
});
document.getElementById('adm-trigger-lightning')?.addEventListener('click', () => {
  currentWeather = 'storm';
  applyAtmosphere();
  renderPipeline.triggerLightning();
  showToast('⛈️ Fırtına & Şimşek tetiklendi! (Islak PBR çatı/taş + Deniz spreyi)');
});
document.getElementById('adm-test-lantern')?.addEventListener('click', () => {
  currentWeather = 'lantern';
  applyAtmosphere();
  showToast('🏮 Alacakaranlık & Tek Fener aydınlatması aktif!');
});
document.getElementById('adm-spline-tour')?.addEventListener('click', () => {
  if (renderPipeline.isSplineTourActive()) {
    renderPipeline.stopSplineTour();
    showToast('🎥 Spline kamera turu durduruldu.');
  } else {
    if (currentSceneName !== 'town') switchScene('town');
    closeAdminPanel();
    renderPipeline.startSplineTour();
    showToast('🦅 Sinematik Spline Kamera Turu başladı! (WASD veya Sağ Tık ile çıkabilirsin)');
  }
});
admSelfResetBtn.addEventListener('click', async () => {
  if (!resetArmed) {
    resetArmed = true;
    admSelfResetBtn.textContent = '⚠️ Emin misin? Tekrar Tıkla (Sıfırla)';
    resetArmedTimer = setTimeout(() => {
      resetArmed = false;
      admSelfResetBtn.textContent = '🔄 Kendime Reset At';
    }, 4500);
    return;
  }
  resetArmed = false;
  clearTimeout(resetArmedTimer);
  admSelfResetBtn.textContent = '🔄 Kendime Reset At';

  swordLevel = 1; gunLevel = 1; pickaxeLevel = 1;
  adminFlags.freeBuyMode = false;
  adminFlags.godMode = false;
  adminFlags.zeroQCd = false;
  adminFlags.fastMove = false;
  playerHp = playerMaxHp;
  syncGearDropdowns();
  updateHpUi();
  ui.resetState();
  farm.resetAllPlots(true);
  if (document.getElementById('adm-reset-char').checked) {
    character.setAppearance({ gender: 'male', topStyle: 'none', bottomStyle: 'shorts', shoeStyle: 'boots' });
    cachedAppearance = character.getAppearance();
  }
  if (document.getElementById('adm-reset-coins').checked) {
    await setExactCoins(12500);
  }
  localStorage.removeItem(SAVE_KEY);
  syncAdminInputsFromGame();
  showToast('🔄 Hesap test verileri sıfırlandı!');
});

// Input & Aiming (RMB moves everywhere; LMB only farms in Town or attacks/mines in Combat!)
const keys = {};
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const pointer = new THREE.Vector2();
let pendingBuilding = null;

function pickBuildingAtClientPos(clientX, clientY, ptFallback) {
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const bMeshes = structures.getBuildingMeshes?.() || [];
  if (bMeshes.length > 0) {
    const hits = raycaster.intersectObjects(bMeshes, false);
    for (const h of hits) {
      const b = h.object?.userData?.building;
      if (b && b.id !== 'camp' && b.id !== 'amphitheater' && b.id !== 'halisaha') return b;
    }
  }
  if (ptFallback) {
    for (const b of BUILDINGS) {
      if (b.id === 'camp' || b.id === 'amphitheater' || b.id === 'halisaha') continue;
      const ap = getBuildingApproachInfo(b, ptFallback.x, ptFallback.z);
      if (ap.edgeDist <= 2.4) return b;
    }
  }
  return null;
}

function getAimWorldPoint(clientX = virtMouseX, clientY = virtMouseY) {
  pointer.x = (clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = new THREE.Vector3();
  return raycaster.ray.intersectPlane(groundPlane, hit) ? hit : null;
}

window.addEventListener('mousemove', (e) => {
  if (cinemaDragging && activeSeat?.kind === 'cinema') {
    cinemaLookYaw = Math.max(-2.95, Math.min(2.95, cinemaLookYaw + (e.clientX - cinemaDragX) * 0.0045));
    cinemaLookPitch = Math.max(-0.62, Math.min(0.62, cinemaLookPitch - (e.clientY - cinemaDragY) * 0.0038));
    cinemaDragX = e.clientX;
    cinemaDragY = e.clientY;
    return;
  }
  if (document.pointerLockElement === canvas && pointerLockEnabled) {
    virtMouseX = Math.max(0, Math.min(window.innerWidth, virtMouseX + e.movementX * mouseSens));
    virtMouseY = Math.max(0, Math.min(window.innerHeight, virtMouseY + e.movementY * mouseSens));
  } else {
    virtMouseX = e.clientX;
    virtMouseY = e.clientY;
  }
  lolCursorEl.style.left = `${virtMouseX}px`;
  lolCursorEl.style.top = `${virtMouseY}px`;
});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) lmbHeld = false;
  cinemaDragging = false;
});
window.addEventListener('blur', () => {
  lmbHeld = false;
  cinemaDragging = false;
});
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('mousedown', (e) => {
  if ((ui.isOpen() && !characterStudioOpen) || adminOpen || garageDrive.active) return;
  if (activeSeat?.kind === 'cinema') {
    cinemaDragging = true;
    cinemaDragX = e.clientX;
    cinemaDragY = e.clientY;
    return;
  }
  const pt = getAimWorldPoint(e.clientX, e.clientY);
  if (!pt) return;

  if (e.button === 2) {
    renderPipeline.stopSplineTour();
    if (activeSeat) standFromSeat();
    if (inHealingPool) inHealingPool = false;
    if (isDjing) isDjing = false;
    chaseTarget = null;
    pendingBuilding = null;
    player.target = { x: pt.x, z: pt.z };
    if (currentSceneName !== 'town') lolCombat.showMoveClickRing?.(pt.x, pt.z);
    return;
  }

  if (e.button === 0 && currentSceneName === 'town' && !player.inBoat) {
    // 1. Check 50-plot Farm first
    const res = farm.interactAtWorld(pt.x, pt.z, activeSeedId);
    if (res) {
      persistLocalState();
      return;
    }
    // 2. Click-to-enter ANY building from ANY side (360° approach — no [E] prompt required!)
    const hitB = pickBuildingAtClientPos(e.clientX, e.clientY, pt);
    if (hitB) {
      if (activeSeat) standFromSeat();
      const ap = getBuildingApproachInfo(hitB, player.x, player.z);
      if (ap.edgeDist <= 10.5) {
        pendingBuilding = null;
        if (hitB.hasInterior) enterInterior(hitB.id, false);
        else ui.openBuilding(hitB.id);
      } else {
        pendingBuilding = hitB;
        player.target = { x: ap.targetX, z: ap.targetZ };
        showToast(`${hitB.icon} ${hitB.name} binasına doğru yürünülüyor...`);
      }
      return;
    }
  } else if (e.button === 0 && currentSceneName !== 'town' && !player.inBoat) {
    lmbHeld = true;
    if (activeHand === 'pickaxe') {
      const res = lolCombat.swingPrimary(pt.x, pt.z, 'pickaxe', swordLevel, pickaxeLevel);
      if (res?.chase) chaseTarget = res.chase;
      else if (res?.chaseTarget) chaseTarget = res;
      actionAnimType = 'pickaxe';
      actionAnimTimer = 0.24;
    } else {
      fireGunAt(pt.x, pt.z);
    }
  }
});

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT')) return;
  keys[e.code] = true;
  if (e.code === 'Escape' && adminOpen) { closeAdminPanel(); return; }
  if (e.code === 'Escape' && characterStudioOpen) characterStudioOpen = false;
  if ((ui.isOpen() && !characterStudioOpen) || adminOpen) return;

  if (currentSceneName === 'expedition' || currentSceneName === 'mine') {
    if (e.code === 'Digit1') setActiveHand('gun');
    if (e.code === 'Digit2') setActiveHand('pickaxe');
    if (e.code === 'KeyS' && !keys.KeyW && !keys.KeyA && !keys.KeyD) { player.target = null; chaseTarget = null; }
    if (e.code === 'KeyQ') {
      const pt = getAimWorldPoint();
      if (pt && !player.inBoat) fireGunAt(pt.x, pt.z);
    }
    if (e.code === 'KeyE') {
      if (player.inBoat && activeInteract) activeInteract.action();
      else if (!player.inBoat) {
        const pt = getAimWorldPoint();
        if (pt) slashSwordAt(pt.x, pt.z);
      }
    }
    if (e.code === 'KeyF' && activeInteract) activeInteract.action();
  } else {
    if ((e.code === 'KeyE' || e.code === 'KeyF') && activeInteract) activeInteract.action();
  }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('wheel', (e) => {
  if ((ui.isOpen() && !characterStudioOpen) || adminOpen) return;
  if (activeSeat?.kind === 'cinema') {
    cinemaZoom = Math.max(0.76, Math.min(1.32, cinemaZoom - e.deltaY * 0.0006));
    return;
  }
  zoom = Math.max(0.55, Math.min(1.6, zoom + e.deltaY * 0.0007));
}, { passive: true });

// Boat helpers
function enterTownBoat() {
  player.inBoat = true;
  player.target = null;
  player.x = terrain.boatMesh ? terrain.boatMesh.position.x : BOAT_DOCK.x;
  player.z = terrain.boatMesh ? terrain.boatMesh.position.z : BOAT_DOCK.z;
  showToast('🚣 Sandala bindin! Denizde Sağ Tık / WASD ile özgürce dolaş.');
}
function exitTownBoat() {
  player.inBoat = false;
  player.x = 354; player.z = 270;
  if (terrain.boatMesh) {
    terrain.boatMesh.position.x = BOAT_DOCK.x;
    terrain.boatMesh.position.z = BOAT_DOCK.z;
  }
  showToast('🌉 İskeleye çıktın.');
}

// Strict Close-Range Interaction Prompt
let activeInteract = null;
function updateInteractionPrompt() {
  if ((ui.isOpen() && !characterStudioOpen) || adminOpen || garageDrive.active) {
    promptEl.classList.remove('show');
    activeInteract = null;
    return;
  }
  if (currentSceneName === 'town') {
    if (activeSeat) {
      activeInteract = { text: activeSeat.kind === 'bench' ? 'Banktan Kalk' : 'Koltuktan Kalk', action: standFromSeat };
    } else if (inHealingPool) {
      activeInteract = {
        text: '💧 Şifa Gölünden Çık',
        action: () => { inHealingPool = false; player.x = WATERFALL.swimEntryX; player.z = WATERFALL.swimEntryZ + 2.5; },
      };
    } else if (isDjing) {
      activeInteract = {
        text: '🎧 DJ Kabininden İn',
        action: () => { isDjing = false; musicPlaying = false; player.z = 231; },
      };
    } else if (player.inBoat) {
      if (Math.hypot(player.x - TOWN_SEA_PORTAL.x, player.z - TOWN_SEA_PORTAL.z) < 16) {
        activeInteract = { text: '🌀 Keşif Bölgesine Geç (20 Gezegen)', action: () => switchScene('expedition') };
      } else if (Math.hypot(player.x - BOAT_DOCK.x, player.z - BOAT_DOCK.z) < 13) {
        activeInteract = { text: '🌉 İskeleye Çık', action: exitTownBoat };
      } else {
        activeInteract = null;
      }
    } else if (Math.hypot(player.x - 356, player.z - 272) < 9.5) {
      activeInteract = { text: '🚣 Sandala Bin (Özgür Deniz)', action: enterTownBoat };
    } else if (Math.hypot(player.x - WATERFALL.swimEntryX, player.z - WATERFALL.swimEntryZ) < 9.5) {
      activeInteract = {
        text: '💧 Şelale Gölüne Gir (Can Yeniler)',
        action: () => {
          inHealingPool = true;
          player.target = null;
          player.x = WATERFALL.poolX;
          player.z = WATERFALL.poolZ + 2.0;
          showToast('💧 Şifalı suya girdin! Canın yenileniyor...');
        },
      };
    } else {
      const amfi = BUILDINGS.find((b) => b.id === 'amphitheater');
      if (amfi && Math.hypot(player.x - amfi.djSpotX, player.z - amfi.djSpotZ) < 6.8) {
        activeInteract = {
          text: '🎧 DJ Kabinine Geç (Müzik Çal)',
          action: () => {
            isDjing = true;
            musicPlaying = true;
            player.x = amfi.djSpotX;
            player.z = amfi.djSpotZ;
            player.facing = 0;
            showToast('🎧 DJ kabinindesin! [E] ile inebilirsin.');
          },
        };
      } else {
        // Cinema, DJ Amphitheater & Enlarged Town Bench seats
        let nearSeat = null; let seatDist = 6.2;
        for (const s of CAMP_SEATS) {
          const d = Math.hypot(player.x - s.x, player.z - s.z);
          if (d < seatDist) { seatDist = d; nearSeat = s; }
        }
        if (nearSeat) {
          activeInteract = {
            text: nearSeat.kind === 'cinema'
              ? '🪑 Otur & Dev Sinema İzle'
              : nearSeat.kind === 'bench'
                ? '🪑 Banka Otur'
                : '🪑 Otur & DJ Sahnesini İzle',
            action: () => {
              activeSeat = nearSeat;
              player.x = nearSeat.x; player.z = nearSeat.z; player.target = null;
              player.facing = Math.atan2(nearSeat.lookX - nearSeat.x, nearSeat.lookZ - nearSeat.z);
              if (nearSeat.kind === 'cinema') {
                cinemaLookYaw = 0;
                cinemaLookPitch = 0;
                cinemaZoom = 1.0;
                playerMesh.visible = false;
                renderer.shadowMap.needsUpdate = true;
                setCinemaFocusMode(true);
              }
            },
          };
        } else if (isOnHalisahaPitch(player.x, player.z, 1.5)) {
          activeInteract = {
            text: '⚽ Halısaha (1v1) — Maça Gir (Kafa Topu)',
            action: () => ui.openBuilding('halisaha'),
          };
        } else {
          // Buildings are now entered by clicking directly from ANY side (no [E] prompt clutter!)
          activeInteract = null;
        }
      }
    }
  } else if (currentSceneName === 'interior') {
    if (activeSeat) {
      activeInteract = { text: 'Koltuktan Kalk', action: standFromSeat };
    } else {
      const it = interior.getInteractable(player.x, player.z);
      if (!it) activeInteract = null;
      else if (it.type === 'exit') activeInteract = { text: it.label || '🚪 Kasabaya Çık', action: exitInterior };
      else if (it.type === 'seat') {
        activeInteract = {
          text: '🪑 Otur',
          action: () => {
            activeSeat = { ...it.seat, kind: 'interior_seat' };
            player.x = it.seat.x; player.z = it.seat.z; player.target = null;
            player.facing = Math.atan2(it.seat.lookX - it.seat.x, it.seat.lookZ - it.seat.z);
          },
        };
      } else if (it.type === 'wardrobe') {
        activeInteract = {
          text: it.label || '👤 Karakter Stüdyosu',
          action: () => {
            characterStudioOpen = true;
            player.target = null;
            player.facing = 0.25;
            ui.openCharacterCreator(cachedAppearance, (nextCfg) => {
              character.setAppearance(nextCfg);
              cachedAppearance = character.getAppearance();
              persistLocalState();
            });
          },
        };
      } else if (it.type === 'arcade_game') {
        const arcNpc = npcSystem.getNpcStatus('arcade');
        activeInteract = {
          text: arcNpc && arcNpc.state === 'roaming' ? `📞 ${arcNpc.name} Geziyor — Telefon Et` : (it.label || '🕹️ Oyna'),
          action: () => openVenueWithNpcCheck('arcade', () => ui.openBuilding('arcade', { initialGame: it.game })),
        };
      } else if (it.type === 'drive_race') {
        activeInteract = {
          text: it.label || '🏎️ Araca Bin & Dışarı Sür',
          action: () => startGarageDriveSequence(ui.getState().garage, () => {
            ui.openBuilding('garage');
            setTimeout(() => {
              const b = document.querySelector('[data-instant-race]');
              if (b) b.click();
            }, 80);
          }),
        };
      } else {
        const vId = activeInteriorId || 'homestead';
        const vNpc = npcSystem.getNpcStatus(vId);
        activeInteract = {
          text: vNpc && vNpc.state === 'roaming' ? `📞 ${vNpc.name} Geziyor — Telefon Et` : (it.label || 'Kullan'),
          action: () => openVenueWithNpcCheck(vId, () => ui.openBuilding(vId)),
        };
      }
    }
  } else if (currentSceneName === 'expedition') {
    const it = expedition.getInteractable(player.x, player.z);
    if (it?.type === 'raid') activeInteract = { text: it.label || '🗿 Raid Başlat', action: () => lolCombat.startRaid(getZoneById(currentZoneId)) };
    else if (it?.type === 'cave') activeInteract = { text: it.label || '🕳️ Madene Gir', action: () => switchScene('mine', { floor: 1 }) };
    else if (it?.type === 'boat') {
      activeInteract = {
        text: player.inBoat ? '🌉 İskeleye Çık' : '🚣 Sandala Bin',
        action: () => {
          player.inBoat = !player.inBoat;
          if (!player.inBoat) { player.x = EXP_PIER.x; player.z = EXP_PIER.z; }
          else { player.x = expedition.boatMesh.position.x; player.z = expedition.boatMesh.position.z; }
          player.target = null;
        },
      };
    } else if (it?.type === 'home') activeInteract = { text: '🏡 Ana Kasabaya Dön', action: () => switchScene('town') };
    else if (it?.type === 'next') {
      const idx = GALACTIC_ZONES.findIndex((z) => z.id === currentZoneId);
      const nextZone = GALACTIC_ZONES[(idx + 1) % GALACTIC_ZONES.length];
      activeInteract = {
        text: `🌀 ${nextZone.ico} ${nextZone.planet} Gezegenine Geç`,
        action: () => { currentZoneId = nextZone.id; planetSelectEl.value = nextZone.id; switchScene('expedition'); },
      };
    } else activeInteract = null;
  } else {
    const it = mine.getInteractable(player.x, player.z);
    if (it?.type === 'exit') activeInteract = { text: '🚪 Keşif Bölgesine Çık', action: () => switchScene('expedition', { fromMine: true }) };
    else if (it?.type === 'ladder') activeInteract = { text: `🪜 ${mineFloor + 1}. Kata İn`, action: () => switchScene('mine', { floor: mineFloor + 1 }) };
    else activeInteract = null;
  }

  if (promptKeyEl) {
    promptKeyEl.textContent = (currentSceneName === 'expedition' || currentSceneName === 'mine') && !player.inBoat ? 'F' : 'E';
  }
  if (activeInteract && activeSeat?.kind !== 'cinema') {
    promptTextEl.textContent = activeInteract.text;
    promptEl.classList.add('show');
  } else {
    promptEl.classList.remove('show');
  }
}
promptEl.addEventListener('click', () => activeInteract && activeInteract.action());

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  if (activeSeat?.kind !== 'cinema' && camera.view) camera.clearViewOffset();
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderPipeline.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
let simTime = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  simTime += dt;

  // Toggle body modal-open class to hide tilt-shift horizon blur when UI overlays are open
  document.body.classList.toggle('modal-open', Boolean(ui.isOpen() || adminOpen || settingsOpen));
  updateGameClock(dt);

  // Keep Character Studio camera state synced when closed via drawer buttons
  if (characterStudioOpen && !ui.isOpen()) characterStudioOpen = false;

  // Garage 3D Car Drive Animation: SOUTH out of Garage bay (462,120 -> 462,144), curve EAST through Exit Arch (498,144)!
  if (garageDrive.active) {
    garageDrive.t += dt;
    const u = Math.min(1, garageDrive.t / garageDrive.dur);
    let carX = 462;
    let carZ = 120;
    let rotY = 0;
    if (u < 0.36) {
      const k = u / 0.36;
      carZ = 120 + k * 16; // 120 -> 136 straight South
      rotY = 0;
    } else if (u < 0.62) {
      const k = (u - 0.36) / 0.26;
      const ang = k * Math.PI * 0.5;
      carX = 470 - Math.cos(ang) * 8;
      carZ = 136 + Math.sin(ang) * 8;
      rotY = ang;
    } else {
      const k = (u - 0.62) / 0.38;
      const ease = k * k * (3 - 2 * k);
      carX = 470 + ease * 38; // 470 -> 508 East through exit arch (498)
      carZ = 144;
      rotY = Math.PI * 0.5;
    }
    structures.setGarageCarDrivePose?.({
      active: true,
      x: carX,
      z: carZ,
      rotY,
      wheelSpin: garageDrive.t * 16,
    });
    camTarget.lerp(new THREE.Vector3(carX + 6, 2.0, carZ), Math.min(1, dt * 8));
    camera.position.lerp(new THREE.Vector3(carX - 20, 20, carZ + 44), Math.min(1, dt * 7));
    camera.lookAt(camTarget);
    if (u >= 1) {
      const done = garageDrive.onDone;
      garageDrive.active = false;
      garageDrive.onDone = null;
      playerMesh.visible = true;
      player.x = 444; player.z = 126;
      structures.setGarageCarDrivePose?.({ active: false });
      if (typeof done === 'function') done();
    }
    renderer.render(scene, camera);
    updateBuildingLabels();
    return;
  }

  // Healing waterfall lagoon regeneration
  healBadgeEl.classList.toggle('show', Boolean(inHealingPool && currentSceneName === 'town'));
  if (inHealingPool && currentSceneName === 'town' && playerHp < playerMaxHp) {
    healTickAccum += dt;
    if (healTickAccum >= 0.25) {
      playerHp = Math.min(playerMaxHp, playerHp + healTickAccum * 12);
      healTickAccum = 0;
      updateHpUi();
    }
  }

  // Farm seed picker auto-shows near the 50-plot Farm (throttled every 3rd frame)
  uiTick++;
  if ((uiTick % 3) === 0) {
    if (currentSceneName === 'town' && activeSeat?.kind !== 'cinema') {
      const nearFarm = Math.hypot(player.x - FARM_PLOT.x, player.z - FARM_PLOT.z) < 34;
      seedBarEl.classList.toggle('show', nearFarm);
      if (nearFarm) {
        const fs = farm.getStats();
        seedStatsEl.textContent = `${fs.planted}/${fs.total} (${fs.ready} hazır)`;
      }
    } else {
      seedBarEl.classList.remove('show');
    }
  }

  // Player movement
  const speedMult = adminFlags.fastMove ? 2.5 : 1.0;
  if ((!ui.isOpen() || characterStudioOpen) && !adminOpen) {
    let ix = 0, iz = 0;
    if (activeSeat?.kind === 'cinema') {
      // Arrow keys turn head freely without standing up; only WASD stands & walks away!
      if (keys.ArrowLeft) cinemaLookYaw = Math.max(-2.95, cinemaLookYaw - 1.65 * dt);
      if (keys.ArrowRight) cinemaLookYaw = Math.min(2.95, cinemaLookYaw + 1.65 * dt);
      if (keys.ArrowUp) cinemaLookPitch = Math.min(0.62, cinemaLookPitch + 1.25 * dt);
      if (keys.ArrowDown) cinemaLookPitch = Math.max(-0.62, cinemaLookPitch - 1.25 * dt);
      if (keys.KeyW) iz -= 1;
      if (keys.KeyS) iz += 1;
      if (keys.KeyA) ix -= 1;
      if (keys.KeyD) ix += 1;
    } else {
      if (keys.KeyW || keys.ArrowUp) iz -= 1;
      if (keys.KeyS || keys.ArrowDown) iz += 1;
      if (keys.KeyA || keys.ArrowLeft) ix -= 1;
      if (keys.KeyD || keys.ArrowRight) ix += 1;
    }

    if (ix !== 0 || iz !== 0) {
      renderPipeline.stopSplineTour();
      if (activeSeat) standFromSeat();
      if (inHealingPool) inHealingPool = false;
      if (isDjing) isDjing = false;
      player.target = null; chaseTarget = null; pendingBuilding = null;
      const len = Math.hypot(ix, iz);
      ix /= len; iz /= len;
    } else if (chaseTarget && currentSceneName !== 'town') {
      const tgt = chaseTarget.target;
      if (!tgt || tgt.alive === false || (tgt.hp !== undefined && tgt.hp <= 0)) {
        chaseTarget = null;
      } else {
        const range = chaseTarget.type === 'ore' ? 6.0 : (SWORD_DEFS[swordLevel - 1]?.range || 6.2) - 0.6;
        const dx = tgt.x - player.x, dz = tgt.z - player.z;
        const d = Math.hypot(dx, dz);
        if (d <= range) {
          lolCombat.swingPrimary(tgt.x, tgt.z, activeHand, swordLevel, pickaxeLevel);
          if (chaseTarget.type === 'mob') chaseTarget = null;
        } else { ix = dx / d; iz = dz / d; }
      }
    } else if (player.target) {
      if (pendingBuilding && currentSceneName === 'town') {
        const ap = getBuildingApproachInfo(pendingBuilding, player.x, player.z);
        if (ap.edgeDist <= 7.2) {
          const targetB = pendingBuilding;
          pendingBuilding = null;
          player.target = null;
          if (targetB.hasInterior) enterInterior(targetB.id, false);
          else ui.openBuilding(targetB.id);
        }
      }
      if (player.target) {
        const dx = player.target.x - player.x, dz = player.target.z - player.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.2) {
          player.target = null;
          if (pendingBuilding && currentSceneName === 'town') {
            const targetB = pendingBuilding;
            pendingBuilding = null;
            if (targetB.hasInterior) enterInterior(targetB.id, false);
            else ui.openBuilding(targetB.id);
          }
        } else { ix = dx / dist; iz = dz / dist; }
      }
    }

    const activeIsBlocked = currentSceneName === 'town'
      ? isBlockedForPlayer
      : currentSceneName === 'interior'
        ? (x, z) => interior.isBlocked(x, z, 1.2)
        : currentSceneName === 'expedition'
          ? (x, z) => expedition.isBlocked(x, z, 1.5)
          : (x, z) => mine.isBlocked(x, z, 1.5);

    if (currentSceneName === 'town' && player.inBoat) {
      const speed = 38 * speedMult;
      const nx = player.x + ix * speed * dt;
      const nz = player.z + iz * speed * dt;
      if (!isTownBoatBlocked(nx, player.z)) player.x = nx;
      if (!isTownBoatBlocked(player.x, nz)) player.z = nz;
      player.moving = ix !== 0 || iz !== 0;
      if (terrain.boatMesh) {
        terrain.boatMesh.position.x = player.x;
        terrain.boatMesh.position.z = player.z;
        if (player.moving) terrain.boatMesh.rotation.y = Math.atan2(-iz, ix);
      }
      playerMesh.position.set(player.x, 0.72 + Math.sin(simTime * 2.4) * 0.14, player.z);
    } else if (currentSceneName === 'expedition' && player.inBoat) {
      const boatSpeed = 38 * speedMult;
      const nx = player.x + ix * boatSpeed * dt;
      const nz = player.z + iz * boatSpeed * dt;
      if (!expedition.isBoatBlocked(nx, player.z, 3.2)) player.x = nx;
      if (!expedition.isBoatBlocked(player.x, nz, 3.2)) player.z = nz;
      player.moving = ix !== 0 || iz !== 0;
      if (expedition.boatMesh) {
        expedition.boatMesh.position.x = player.x;
        expedition.boatMesh.position.z = player.z;
        if (player.moving) expedition.boatMesh.rotation.y = Math.atan2(-iz, ix);
      }
      playerMesh.position.set(player.x, 0.78 + Math.sin(simTime * 2.4) * 0.14, player.z);
    } else if (inHealingPool) {
      player.moving = false;
      playerMesh.position.set(player.x, -1.75 + Math.sin(simTime * 2.2) * 0.12, player.z);
    } else if (isDjing) {
      player.moving = false;
      const amfi = BUILDINGS.find((b) => b.id === 'amphitheater');
      playerMesh.position.set(amfi.djSpotX, amfi.djSpotY, amfi.djSpotZ);
    } else {
      const speed = (currentSceneName === 'town' ? 34 : currentSceneName === 'interior' ? 16 : 27.5) * speedMult;
      const nx = player.x + ix * speed * dt;
      const nz = player.z + iz * speed * dt;
      player.moving = ix !== 0 || iz !== 0;
      const canX = !activeIsBlocked(nx, player.z);
      const canZ = !activeIsBlocked(player.x, nz);
      if (canX) player.x = nx;
      if (canZ) player.z = nz;
      // Smooth tangential slide around circular obstacles (e.g. Merkez Çeşme) during click-to-move
      if (!canX && !canZ && player.target && player.moving) {
        const sx1 = player.x - iz * speed * dt, sz1 = player.z + ix * speed * dt;
        const sx2 = player.x + iz * speed * dt, sz2 = player.z - ix * speed * dt;
        if (!activeIsBlocked(sx1, sz1)) { player.x = sx1; player.z = sz1; }
        else if (!activeIsBlocked(sx2, sz2)) { player.x = sx2; player.z = sz2; }
      }
      const py = currentSceneName === 'town' ? getTownWalkHeight(player.x, player.z) : 0.06;
      playerMesh.position.set(player.x, activeSeat ? activeSeat.y : py, player.z);
    }

    if (activeSeat) {
      player.moving = false;
      player.facing = Math.atan2(activeSeat.lookX - activeSeat.x, activeSeat.lookZ - activeSeat.z);
    } else if (player.moving && (ix !== 0 || iz !== 0)) {
      player.facing = Math.atan2(ix, iz);
    }
    let dRot = player.facing - playerMesh.rotation.y;
    while (dRot > Math.PI) dRot -= Math.PI * 2;
    while (dRot < -Math.PI) dRot += Math.PI * 2;
    playerMesh.rotation.y += dRot * Math.min(1, dt * 16);

    if (actionAnimTimer > 0) {
      actionAnimTimer = Math.max(0, actionAnimTimer - dt);
      if (actionAnimTimer === 0) actionAnimType = null;
    }
    character.update(simTime, dt, {
      moving: player.moving,
      speedRatio: player.moving ? 1.0 : 0.0,
      sitting: Boolean(activeSeat),
      inBoat: player.inBoat,
      rowing: player.inBoat && player.moving,
      swimming: inHealingPool,
      djing: isDjing,
      actionType: actionAnimType,
      actionTimer: actionAnimTimer,
    });

    liveBridge.sendMove({
      x: player.x,
      z: player.z,
      sceneName: currentSceneName,
      facing: playerMesh.rotation.y,
      moving: player.moving,
      inBoat: player.inBoat,
      look: cachedAppearance,
    });
  }

  const maxW = currentSceneName === 'town' ? WORLD_W : currentSceneName === 'expedition' ? EXP_W : MINE_W;
  const maxH = currentSceneName === 'town' ? WORLD_H : currentSceneName === 'expedition' ? EXP_H : MINE_H;

  // First-person zero-keystone Cinema camera OR standard camera framing
  if (activeSeat?.kind === 'cinema') {
    const eyeX = activeSeat.x;
    const eyeY = activeSeat.y + 1.78;
    const eyeZ = activeSeat.z;
    const screenFrontX = 23.86;
    const screenCenterY = 13.525;
    const campB = BUILDINGS.find((b) => b.id === 'camp');
    const screenCenterZ = campB?.screenZ ?? 264.0;
    const distD = Math.max(12, eyeX - screenFrontX);
    const halfFrustumH = (24.75 / (0.84 * cinemaZoom)) * 0.5;
    targetFov = Math.max(28, Math.min(84, (2 * Math.atan(halfFrustumH / distD) * 180) / Math.PI));
    if (Math.abs(camera.fov - targetFov) > 0.02) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 10);
    }

    const fwdWeight = Math.max(0, Math.cos(cinemaLookYaw)) * Math.max(0, Math.cos(cinemaLookPitch));
    const w = window.innerWidth;
    const h = window.innerHeight;
    const frustumH = 2 * halfFrustumH;
    const frustumW = frustumH * (w / Math.max(1, h));
    const shiftX = ((eyeZ - screenCenterZ) / frustumW) * w * fwdWeight;
    const shiftY = -((screenCenterY - 0.35 - eyeY) / frustumH) * h * fwdWeight;
    camera.setViewOffset(w, h, shiftX, shiftY, w, h);

    const cp = Math.cos(cinemaLookPitch);
    const dirX = -cp * Math.cos(cinemaLookYaw);
    const dirY = Math.sin(cinemaLookPitch);
    const dirZ = -cp * Math.sin(cinemaLookYaw);
    camera.position.set(eyeX, eyeY, eyeZ);
    camTarget.set(eyeX + dirX * 20, eyeY + dirY * 20, eyeZ + dirZ * 20);
    camera.lookAt(camTarget);
  } else {
    if (camera.view) {
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
    }
    if (!garageDrive.active && !playerMesh.visible) playerMesh.visible = true;

    targetFov = 27;
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
    }

    if (characterStudioOpen) {
      const tPos = new THREE.Vector3(player.x + 2.8, playerMesh.position.y + 3.0, player.z);
      camTarget.lerp(tPos, Math.min(1, dt * 8));
      camera.position.lerp(new THREE.Vector3(player.x + STUDIO_CAM_OFFSET.x, playerMesh.position.y + STUDIO_CAM_OFFSET.y, player.z + STUDIO_CAM_OFFSET.z), Math.min(1, dt * 8));
      camera.lookAt(camTarget);
    } else if (currentSceneName === 'interior') {
      const ix = interior.INT_W * 0.5 + (player.x - interior.INT_W * 0.5) * 0.28;
      const iz = interior.INT_H * 0.48 + (player.z - interior.INT_H * 0.5) * 0.24;
      camTarget.lerp(new THREE.Vector3(ix, 1.8, iz), Math.min(1, dt * 7));
      camera.position.lerp(new THREE.Vector3(ix, 31.5, iz + 42.5), Math.min(1, dt * 7));
      camera.lookAt(camTarget);
    } else {
      const off = currentSceneName === 'town' ? BASE_CAM_OFFSET : currentSceneName === 'expedition' ? EXP_CAM_OFFSET : MINE_CAM_OFFSET;
      const padX = currentSceneName === 'mine' ? 34 : 74;
      const padZ = currentSceneName === 'mine' ? 28 : 54;
      const desiredX = Math.max(padX * zoom * 0.7, Math.min(maxW - padX * zoom * 0.7, player.x));
      const desiredZ = Math.max(padZ * zoom * 0.7, Math.min(maxH - padZ * 0.55 * zoom, player.z));
      const lerpK = Math.min(1, dt * 7 * camFollowSpeed);
      camTarget.x += (desiredX - camTarget.x) * lerpK;
      camTarget.y += (0 - camTarget.y) * lerpK;
      camTarget.z += (desiredZ - camTarget.z) * lerpK;
      camera.position.set(camTarget.x + off.x * zoom, camTarget.y + off.y * zoom, camTarget.z + off.z * zoom);
      camera.lookAt(camTarget);
    }
  }

  // Snap shadow frustum to 3.5u steps & skip moving while looking around in Cinema (0 shadow re-renders!)
  const p = WEATHER_PRESETS[currentWeather] || WEATHER_PRESETS.sunny;
  if (activeSeat?.kind !== 'cinema') {
    const sx = Math.round(camTarget.x / 3.5) * 3.5;
    const sz = Math.round(camTarget.z / 3.5) * 3.5;
    if (sx !== lastShadowX || sz !== lastShadowZ) {
      lastShadowX = sx;
      lastShadowZ = sz;
      sunLight.target.position.set(sx, 0, sz);
      sunLight.position.set(sx + p.sunPos[0] * 0.55, p.sunPos[1] * 0.65, sz + p.sunPos[2] * 0.55);
      renderer.shadowMap.needsUpdate = true;
    }
  }

  if ((uiTick % 3) === 0) updateInteractionPrompt();
  if ((uiTick % 4) === 0) drawMinimap();

  const beat = musicPlaying ? (0.5 + 0.5 * Math.sin(simTime * 6.8)) : 0;
  const activeSeason = getActiveSeasonKey();
  const targetSnow = activeSeason === 'winter' ? 1.0 : 0.0;
  const targetAutumn = activeSeason === 'autumn' ? 1.0 : 0.0;
  seasonSnowMix += (targetSnow - seasonSnowMix) * Math.min(1, dt * 1.8);
  seasonAutumnMix += (targetAutumn - seasonAutumnMix) * Math.min(1, dt * 1.8);
  const auroraActive = isAuroraCurrentlyActive(p.isNight);
  const pipeState = renderPipeline.update(simTime, dt, {
    camera,
    currentSceneName,
    weather: currentWeather,
    isNight: p.isNight,
    isSunset: p.isSunset,
    isRain: p.isRain,
    isStorm: Boolean(p.isStorm),
  });
  const opts = {
    isNight: p.isNight, isSunset: p.isSunset, isRain: p.isRain,
    isStorm: Boolean(p.isStorm), isSingleLantern: Boolean(p.isSingleLantern),
    lightning: pipeState.lightning, sunDir: pipeState.sunDir, breakdownStage: pipeState.breakdownStage,
    weather: currentWeather, windStrength: p.wind, musicBeat: beat,
    season: activeSeason, snowMix: seasonSnowMix, autumnMix: seasonAutumnMix, auroraActive,
    playerPos: { x: player.x, z: player.z }, inBoat: player.inBoat, boatMoving: player.inBoat && player.moving,
    inCinema: activeSeat?.kind === 'cinema',
  };

  if (currentSceneName === 'town') {
    tpRing.rotation.z = simTime * 1.4;
    terrain.update(simTime, dt, opts);
    structures.update(simTime, dt, opts);
    foliage.update(simTime, dt, opts);
    farm.update(simTime, dt);
    lolCombat.setAimPreview(false, 0, 0, 0);
  } else if (currentSceneName === 'interior') {
    interior.update(simTime, dt);
    lolCombat.setAimPreview(false, 0, 0, 0);
  } else {
    const zone = getZoneById(currentZoneId);
    if (currentSceneName === 'expedition') expedition.update(simTime, dt, opts);
    else mine.update(simTime, dt, opts);
    const aimPt = getAimWorldPoint();
    if (lmbHeld && activeHand === 'gun' && !ui.isOpen() && !adminOpen && !player.inBoat && aimPt) {
      fireGunAt(aimPt.x, aimPt.z);
    }
    lolCombat.setAimPreview(showAimLine && !ui.isOpen() && !adminOpen && !player.inBoat, aimPt?.x || player.x, aimPt?.z || player.z, gunLevel);
    lolCombat.update(simTime, dt, {
      camera, player, zone, width: window.innerWidth, height: window.innerHeight,
      sceneBounds: { minX: 16, maxX: maxW - 16, minZ: 18, maxZ: currentSceneName === 'expedition' ? 152 : maxH - 14 },
      isBlocked: currentSceneName === 'expedition' ? (x, z) => expedition.isBlocked(x, z, 1.4) : (x, z) => mine.isBlocked(x, z, 1.4),
    });
    const st = lolCombat.getState();
    statDodgeValEl.textContent = String(st.dodges || 0);
    if (st.qCooldown > 0.05) { qCdOverlayEl.style.display = 'flex'; qCdOverlayEl.textContent = st.qCooldown.toFixed(1); }
    else qCdOverlayEl.style.display = 'none';
  }

  liveBridge.updateRemotes(simTime, dt, camera, currentSceneName, ui.isOpen() || adminOpen);
  npcSystem.update(simTime, dt, camera, currentSceneName, (ui.isOpen() && !characterStudioOpen) || adminOpen || activeSeat?.kind === 'cinema');
  updateInteriorNpc(simTime, dt);

  renderPipeline.render(camera, currentSceneName);
  updateBuildingLabels();
  updateProjectedCinemaScreen();
}

function freezeStaticTownMatrices() {
  townRoot.updateMatrixWorld(true);
  const staticLayers = [
    townLayers.layer01_baseTerrain,
    townLayers.layer02_beachSeabed,
    townLayers.layer04_roadsPlaza,
    townLayers.layer05a_waterfallDry,
    townLayers.layer06_pier,
    townLayers.layer07_wallsDecor,
    townLayers.layer08_buildings,
    townLayers.layer09_lights,
    townLayers.layer10_foliage,
    townLayers.layer11_borderForest,
  ];
  const hasNoFreezeAncestor = (node, root) => {
    let cur = node;
    while (cur && cur !== root) {
      if (cur === terrain.boatMesh || cur === townPortal || cur.userData?.noBatch || cur.userData?.noFreeze) {
        return true;
      }
      cur = cur.parent;
    }
    return false;
  };
  for (const grp of staticLayers) {
    if (!grp) continue;
    grp.traverse((obj) => {
      if (obj === grp) return;
      if (hasNoFreezeAncestor(obj, grp)) return;
      if (obj.isMesh || obj.isInstancedMesh) {
        obj.updateMatrix();
        obj.matrixAutoUpdate = false;
      }
    });
  }
}

document.body.classList.add('in-town');
freezeStaticTownMatrices();
loadLocalState();
applyAtmosphere();
rebuildLayerPanel();
rebuildJumpBar();
updateHpUi();
liveBridge.init();
window.__SCI_BOOT_OK = true;
loadingEl.style.display = 'none';
animate();
