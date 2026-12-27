import * as THREE_DEFAULT from '../vendor/three.module.min.js?v=3d13';
import { BUILDINGS, WALLS, CUSTOM_FENCES, PLAZA, PLAZA_WALL_R, isPlazaWallGap, PLAYER_BOUNDS, CAMP_SEATS, coastZ, WATERFALL, GARAGE_RACE_ROAD } from './config.js?v=3d13';

/**
 * Tiny Glade-inspired 2.5D Three.js Town Structures, Walls, Props & Lights
 * Layers:
 *  - layer07_wallsDecor : Irregular stone walls, wooden fences, mossy boulders & street props
 *  - layer08_buildings  : All 14 town buildings/landmarks, waving flags/awnings/tents/nets & chimney smoke
 *  - layer09_lights     : Strictly separated window glows, lamp pools, forge embers, campfire, spotlights & key PointLights
 */
export function buildStructuresAndLights(THREE = THREE_DEFAULT, textures = {}) {
  const layer07_wallsDecor = new THREE.Group();
  layer07_wallsDecor.name = 'layer07_wallsDecor';

  const layer08_buildings = new THREE.Group();
  layer08_buildings.name = 'layer08_buildings';

  const layer09_lights = new THREE.Group();
  layer09_lights.name = 'layer09_lights';

  // ---------------------------------------------------------------------------
  // Deterministic PRNG for organic Tiny Glade stone/plank jitter
  // ---------------------------------------------------------------------------
  let seed = 133742;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  }
  function randRange(min, max) {
    return min + rand() * (max - min);
  }

  // ---------------------------------------------------------------------------
  // Safe Texture Helpers & Procedural Striped / Checkered Canvas Textures
  // ---------------------------------------------------------------------------
  function makeFallbackGlowTex(hex = '#ffcc66') {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, hex);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    return tex;
  }

  function makeFallbackSmokeTex() {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 4, 32, 30, 30);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.55, 'rgba(242,238,232,0.55)');
    g.addColorStop(1, 'rgba(230,225,220,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function makeStripeCanvasTex(colorA, colorB, stripes = 8) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d');
    const sw = c.width / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? colorA : colorB;
      ctx.fillRect(i * sw, 0, sw + 0.5, c.height);
    }
    // Subtle cloth weave shading at front edge
    const grad = ctx.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, 'rgba(0,0,0,0.10)');
    grad.addColorStop(0.8, 'rgba(255,255,255,0.04)');
    grad.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeCheckerCanvasTex(colorA = '#1d1c24', colorB = '#f7f3e8', cols = 8, rows = 4) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 64;
    const ctx = c.getContext('2d');
    const cw = c.width / cols;
    const ch = c.height / rows;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? colorA : colorB;
        ctx.fillRect(x * cw, y * ch, cw + 0.5, ch + 0.5);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const getRoofTex = (hex) => (textures.makeRoofTileTex ? textures.makeRoofTileTex(hex) : null);
  const getPlasterTex = (hex) => (textures.makePlasterWallTex ? textures.makePlasterWallTex(hex) : null);
  const getStoneTex = () => (textures.makeStoneWallTex ? textures.makeStoneWallTex() : null);
  const getWoodTex = (hex) => (textures.makeWoodPlankTex ? textures.makeWoodPlankTex(hex) : null);
  const getPitchTex = () => (textures.makePitchTex ? textures.makePitchTex() : null);
  const smokePuffTex = (textures.makeSmokePuffTex ? textures.makeSmokePuffTex() : null) || makeFallbackSmokeTex();
  const warmGlowTex = (textures.makeLightGlowTex ? textures.makeLightGlowTex('#ffcf78') : null) || makeFallbackGlowTex('#ffcf78');
  const fireGlowTex = (textures.makeLightGlowTex ? textures.makeLightGlowTex('#ff7b33') : null) || makeFallbackGlowTex('#ff7b33');
  const coolGlowTex = (textures.makeLightGlowTex ? textures.makeLightGlowTex('#8ee8ff') : null) || makeFallbackGlowTex('#8ee8ff');
  const neonPinkGlowTex = (textures.makeLightGlowTex ? textures.makeLightGlowTex('#df7aff') : null) || makeFallbackGlowTex('#df7aff');

  // ---------------------------------------------------------------------------
  // Shared PBR Materials Palette (Normal Maps, Roughness Maps, Dirt/Wear Contact AO & Dynamic Moisture!)
  // ---------------------------------------------------------------------------
  const pbrStone = textures.makePbrSurfacePack ? textures.makePbrSurfacePack('stone') : null;
  const pbrRoof = textures.makePbrSurfacePack ? textures.makePbrSurfacePack('roof') : null;
  const pbrWood = textures.makePbrSurfacePack ? textures.makePbrSurfacePack('wood') : null;
  const pbrPlaster = textures.makePbrSurfacePack ? textures.makePbrSurfacePack('plaster') : null;

  const pbrUniforms = {
    uWetness: { value: 0.0 },
    uSnowRoof: { value: 0.0 },
    uBreakdownStage: { value: 0.0 }, // 0=Full 27-Stage PBR, 1=Clay Piece-by-Piece, 2=Flat Base Color, 3=Dirt & Wear
  };

  let pbrMatCounter = 0;
  function enhancePbrMaterial(mat, kind = 'stone', normalScaleVal = 0.65) {
    const pack = kind === 'roof' ? pbrRoof : kind === 'wood' ? pbrWood : kind === 'plaster' ? pbrPlaster : pbrStone;
    if (pack) {
      mat.normalMap = pack.normalMap;
      mat.normalScale = new THREE.Vector2(normalScaleVal, normalScaleVal);
      mat.roughnessMap = pack.roughnessMap;
    }
    const baseHexVec = mat.color ? mat.color.clone() : new THREE.Color(0xd8cbb4);
    const isRoof = kind === 'roof' ? 1.0 : 0.0;
    const cacheTag = `sci_pbr_${kind}_${++pbrMatCounter}`;
    mat.customProgramCacheKey = () => cacheTag;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWetness = pbrUniforms.uWetness;
      shader.uniforms.uSnowRoof = pbrUniforms.uSnowRoof;
      shader.uniforms.uBreakdownStage = pbrUniforms.uBreakdownStage;
      shader.uniforms.uFlatColor = { value: baseHexVec };
      shader.uniforms.uIsRoof = { value: isRoof };

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vSciWorldPos;
          varying vec3 vSciWorldNormal;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
          vec4 sciWp = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            sciWp = instanceMatrix * sciWp;
          #endif
          sciWp = modelMatrix * sciWp;
          vSciWorldPos = sciWp.xyz;
          vec3 sciWn = objectNormal;
          #ifdef USE_INSTANCING
            sciWn = mat3(instanceMatrix) * sciWn;
          #endif
          vSciWorldNormal = normalize(mat3(modelMatrix) * sciWn);`
        );

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uWetness;
          uniform float uSnowRoof;
          uniform float uBreakdownStage;
          uniform vec3 uFlatColor;
          uniform float uIsRoof;
          varying vec3 vSciWorldPos;
          varying vec3 vSciWorldNormal;`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          // Stage 1: Clay Piece-by-Piece Geometry; Stage 2: Flat Base Color per Piece
          if (uBreakdownStage > 0.5 && uBreakdownStage < 1.5) {
            float pieceHash = fract(sin(dot(floor(vSciWorldPos * 1.35), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
            diffuseColor.rgb = vec3(0.82, 0.80, 0.77) * (0.88 + 0.18 * pieceHash);
          } else if (uBreakdownStage >= 1.5 && uBreakdownStage < 2.5) {
            diffuseColor.rgb = uFlatColor;
          } else {
            // Stage 3 & Full PBR: World-space ground contact AO + basal damp soil/moss wear + edge weathering!
            float groundAO = smoothstep(0.0, 1.65, max(0.0, vSciWorldPos.y));
            float wearNoise = sin(vSciWorldPos.x * 1.7 + cos(vSciWorldPos.z * 1.9) * 1.5) * 0.5 + 0.5;
            float basalDirt = (1.0 - smoothstep(0.0, 1.35 + wearNoise * 0.55, max(0.0, vSciWorldPos.y)));
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.60, 0.50), basalDirt * 0.52);
            diffuseColor.rgb *= mix(0.72, 1.0, groundAO);
            // Winter snow accumulation on upward-facing roofs & masonry caps
            if (uSnowRoof > 0.01) {
              float upMask = smoothstep(0.32, 0.72, vSciWorldNormal.y + uIsRoof * 0.22 + (wearNoise - 0.5) * 0.18);
              diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.94, 0.97, 1.0), uSnowRoof * upMask * 0.88);
            }
            // Moisture darkening when wet (rain/storm or near shoreline/river spray)
            if (uBreakdownStage < 0.5) {
              float shoreWet = 1.0 - smoothstep(0.0, 0.65, max(0.0, vSciWorldPos.y));
              float wetAmt = clamp(max(uWetness, shoreWet * 0.28), 0.0, 1.0);
              diffuseColor.rgb *= mix(1.0, 0.79, wetAmt);
            }
          }`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
          if (uBreakdownStage > 0.5 && uBreakdownStage < 2.5) {
            roughnessFactor = 0.92;
          } else if (uBreakdownStage < 0.5) {
            float upWet = smoothstep(-0.1, 0.8, vSciWorldNormal.y);
            float wetGloss = clamp(uWetness * (0.55 + 0.45 * upWet), 0.0, 0.95);
            roughnessFactor = mix(roughnessFactor, 0.16, wetGloss * 0.78);
          }`
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
          if (uBreakdownStage > 0.5 && uBreakdownStage < 2.5) {
            normal = normalize(vNormal);
          }`
        );
    };
    return mat;
  }

  const stoneTex = getStoneTex();
  const sharedStoneMat = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: stoneTex ? 0xffffff : 0x9c968c,
    map: stoneTex || null,
    roughness: 0.88,
    metalness: 0.04,
    envMapIntensity: 0.85,
  }), 'stone', 0.72);
  const darkStoneMat = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: 0x7b756d,
    map: stoneTex || null,
    roughness: 0.90,
    metalness: 0.05,
    envMapIntensity: 0.85,
  }), 'stone', 0.75);
  const capStoneMat = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: 0xc8b99e,
    roughness: 0.84,
    metalness: 0.03,
    envMapIntensity: 0.8,
  }), 'stone', 0.58);
  // Tiny Glade warm limestone & sandstone brick palette (Screenshots 1 & 2)
  const limestoneA = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: 0xdccdb3,
    roughness: 0.86,
    metalness: 0.02,
    envMapIntensity: 0.75,
  }), 'stone', 0.62);
  const limestoneB = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: 0xcbb99b,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.75,
  }), 'stone', 0.62);
  const limestoneC = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: 0xbfb097,
    roughness: 0.89,
    metalness: 0.02,
    envMapIntensity: 0.75,
  }), 'stone', 0.62);
  const sandstoneWarm = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: 0xd8c19e,
    roughness: 0.85,
    metalness: 0.02,
    envMapIntensity: 0.75,
  }), 'stone', 0.60);
  const mortarCoreMat = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: 0x948775,
    roughness: 0.95,
    metalness: 0.01,
  }), 'stone', 0.45);
  const brickPalette = [limestoneA, limestoneB, limestoneC, sandstoneWarm];
  const ivyDarkMat = new THREE.MeshStandardMaterial({ color: 0x3b6e35, roughness: 0.88 });
  const ivyMidMat = new THREE.MeshStandardMaterial({ color: 0x528f42, roughness: 0.86 });
  const ivyLightMat = new THREE.MeshStandardMaterial({ color: 0x6ea850, roughness: 0.84 });
  const blossomMats = [
    new THREE.MeshStandardMaterial({ color: 0xe87b94, roughness: 0.68 }),
    new THREE.MeshStandardMaterial({ color: 0xf29cb0, roughness: 0.66 }),
    new THREE.MeshStandardMaterial({ color: 0xd95f7c, roughness: 0.7 }),
    new THREE.MeshStandardMaterial({ color: 0xf7b9c8, roughness: 0.65 }),
  ];
  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x6f9954,
    roughness: 0.92,
  });
  const darkWoodTex = getWoodTex('#6e4e35');
  const timberMat = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: darkWoodTex ? 0xffffff : 0x6e4e35,
    map: darkWoodTex || null,
    roughness: 0.83,
    envMapIntensity: 0.8,
  }), 'wood', 0.64);
  const warmWoodTex = getWoodTex('#946b47');
  const warmWoodMat = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: warmWoodTex ? 0xffffff : 0x946b47,
    map: warmWoodTex || null,
    roughness: 0.80,
    envMapIntensity: 0.82,
  }), 'wood', 0.60);
  const lightWoodMat = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: 0xc49c6e,
    roughness: 0.78,
    envMapIntensity: 0.8,
  }), 'wood', 0.52);
  const doorWoodMat = enhancePbrMaterial(new THREE.MeshStandardMaterial({
    color: 0x5c3d26,
    roughness: 0.80,
    envMapIntensity: 0.8,
  }), 'wood', 0.58);
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x33363d,
    roughness: 0.42,
    metalness: 0.68,
    envMapIntensity: 1.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe3b44c,
    roughness: 0.28,
    metalness: 0.82,
    envMapIntensity: 1.45,
  });
  const darkGlassMat = new THREE.MeshStandardMaterial({
    color: 0x262936,
    roughness: 0.18,
    metalness: 0.25,
    envMapIntensity: 1.35,
  });
  const clearWaterMat = new THREE.MeshStandardMaterial({
    color: 0x5fc4dc,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.84,
    envMapIntensity: 1.4,
  });

  const wallMatCache = new Map();
  function makeWallMat(hex) {
    const key = String(hex).toLowerCase();
    if (wallMatCache.has(key)) return wallMatCache.get(key);
    const tex = getPlasterTex(hex);
    const mat = enhancePbrMaterial(new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : new THREE.Color(hex),
      map: tex || null,
      roughness: 0.86,
      envMapIntensity: 0.75,
    }), 'plaster', 0.52);
    wallMatCache.set(key, mat);
    return mat;
  }

  const roofMatCache = new Map();
  function makeRoofMat(hex) {
    const key = String(hex).toLowerCase();
    if (roofMatCache.has(key)) return roofMatCache.get(key);
    const tex = getRoofTex(hex);
    const mat = enhancePbrMaterial(new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : new THREE.Color(hex),
      map: tex || null,
      roughness: 0.74,
      envMapIntensity: 1.05,
    }), 'roof', 0.76);
    roofMatCache.set(key, mat);
    return mat;
  }

  function enableShadows(obj, cast = true, receive = true) {
    obj.traverse((child) => {
      if (child.isMesh) {
        child.castShadow = cast;
        child.receiveShadow = receive;
      }
    });
    return obj;
  }

  // ---------------------------------------------------------------------------
  // Registries for Animations, Raycasting & Layer09 Sync
  // ---------------------------------------------------------------------------
  const clickableBuildingMeshes = [];
  const windowAnchors = [];     // { mesh, w, h, color, dayOpacity, nightOpacity }
  const streetLampAnchors = []; // { x, bulbY, z, groundY, color, radius, swingObj }
  const clothAnimations = [];   // { geo, basePos, mode, amp, speed, phase, freq }
  const smokeEmitters = [];     // { x, y, z, rate, color, scaleMax, timer, heavy }
  const smokePuffs = [];
  const fountainJets = [];
  const fountainRipples = [];
  const fountainStreams = [];
  let fountainStreamMat = null;
  let fountainStreamCoreMat = null;
  let fountainJetsInst = null;
  const fountainDummy = new THREE.Object3D();
  let fountainFlowTex = null;
  let fountainBellTex = null;
  let fountainBellMesh = null;
  const smallBulbAnchors = [];  // { x, y, z, color, size, haloScale, followObj, haloOp }
  const djEqAnchors = [];       // { mesh, col, row, rows, color }

  // Dynamic Building References
  let wheelRotor = null;
  let wheelClapper = null;
  let clockHourHand = null;
  let clockMinuteHand = null;
  let swingingLanternPivot = null;
  let swingingLanternLightTarget = null;
  let carBodyMat = null;
  let carNeonPoolMat = null;
  let carNeonStripMat = null;
  let garageCarGroup = null;
  let garageCarNeonHolder = null;
  const garageCarWheels = [];
  let garageCarHome = { localX: 4.0, localY: 0.33, localZ: 2.0, worldX: 454, worldZ: 128, rotY: Math.PI * 0.5 };
  let garageCarDriveActive = false;
  let clothOriginsReady = false;
  const ambientSpectators = []; // { group, head, phase, x, z }
  const kennelAnimals = [];     // { kind, group, tail, head, phase, baseX, baseY, baseZ, wx, wz }
  let cinemaScreenMesh = null;
  let cinemaScreenCanvas = null;
  let cinemaScreenCtx = null;
  let cinemaScreenTex = null;
  let cinemaScreenPlaying = false;
  let cinemaScreenMat = null;
  const djTurntables = [];
  const djSpeakerCones = [];
  const djEqBarMeshes = [];     // { mat, col, row, rows, baseColor }

  // ---------------------------------------------------------------------------
  // Geometry Helper Builders (Tiny Glade Architecture)
  // ---------------------------------------------------------------------------
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const unitCylGeo = new THREE.CylinderGeometry(1, 1, 1, 12);

  function makeBox(w, h, d, mat, x = 0, y = 0, z = 0) {
    if (!mat || !mat.map) {
      const m = new THREE.Mesh(unitBoxGeo, mat);
      m.position.set(x, y, z);
      m.scale.set(w, h, d);
      return m;
    }
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    return m;
  }

  /**
   * Builds a pitched gable roof with thick overhanging eaves, ridge beam, and gable bargeboards.
   * ridgeAxis = 'x' means ridge runs East-West (gable triangles on West/East, slopes face North/South).
   * ridgeAxis = 'z' means ridge runs North-South (gable triangles on North/South, slopes face West/East).
   */
  function createPitchedRoof({
    w,
    d,
    h,
    overhang = 1.05,
    roofMat,
    wallMat,
    trimMat = timberMat,
    ridgeAxis = 'x',
  }) {
    const g = new THREE.Group();
    const totalW = w + overhang * 2;
    const totalD = d + overhang * 2;

    if (ridgeAxis === 'x') {
      const halfSpan = totalD * 0.5;
      const slopeLen = Math.hypot(halfSpan, h);
      const slopeAngle = Math.atan2(h, halfSpan);

      // Front (+Z) and Back (-Z) roof slabs
      for (const side of [-1, 1]) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(totalW, 0.34, slopeLen + 0.2), roofMat);
        slab.position.set(0, h * 0.5, side * halfSpan * 0.5);
        slab.rotation.x = side * slopeAngle;
        g.add(slab);
      }

      // Gable infill triangles (West & East)
      const triShape = new THREE.Shape();
      triShape.moveTo(-d * 0.5, 0);
      triShape.lineTo(d * 0.5, 0);
      triShape.lineTo(0, h - 0.1);
      triShape.closePath();
      const gableGeo = new THREE.ExtrudeGeometry(triShape, { depth: w, bevelEnabled: false });
      gableGeo.center();
      const gableMesh = new THREE.Mesh(gableGeo, wallMat || roofMat);
      gableMesh.rotation.y = Math.PI * 0.5;
      gableMesh.position.y = (h - 0.1) * 0.5;
      g.add(gableMesh);

      // Timber ridge beam + finial posts
      const ridge = makeBox(totalW + 0.35, 0.38, 0.42, trimMat, 0, h + 0.12, 0);
      g.add(ridge);
      for (const sx of [-1, 1]) {
        const finial = makeBox(0.28, 0.85, 0.28, trimMat, sx * (totalW * 0.5 + 0.05), h + 0.34, 0);
        g.add(finial);
        // Bargeboard rafters
        for (const sz of [-1, 1]) {
          const rafter = makeBox(0.24, 0.36, slopeLen + 0.25, trimMat, sx * (totalW * 0.5 - 0.08), h * 0.5, sz * halfSpan * 0.5);
          rafter.rotation.x = sz * slopeAngle;
          g.add(rafter);
        }
      }
    } else {
      const halfSpan = totalW * 0.5;
      const slopeLen = Math.hypot(halfSpan, h);
      const slopeAngle = Math.atan2(h, halfSpan);

      for (const side of [-1, 1]) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.2, 0.34, totalD), roofMat);
        slab.position.set(side * halfSpan * 0.5, h * 0.5, 0);
        slab.rotation.z = -side * slopeAngle;
        g.add(slab);
      }

      const triShape = new THREE.Shape();
      triShape.moveTo(-w * 0.5, 0);
      triShape.lineTo(w * 0.5, 0);
      triShape.lineTo(0, h - 0.1);
      triShape.closePath();
      const gableGeo = new THREE.ExtrudeGeometry(triShape, { depth: d, bevelEnabled: false });
      gableGeo.center();
      const gableMesh = new THREE.Mesh(gableGeo, wallMat || roofMat);
      gableMesh.position.y = (h - 0.1) * 0.5;
      g.add(gableMesh);

      const ridge = makeBox(0.42, 0.38, totalD + 0.35, trimMat, 0, h + 0.12, 0);
      g.add(ridge);
      for (const sz of [-1, 1]) {
        const finial = makeBox(0.28, 0.85, 0.28, trimMat, 0, h + 0.34, sz * (totalD * 0.5 + 0.05));
        g.add(finial);
        for (const sx of [-1, 1]) {
          const rafter = makeBox(slopeLen + 0.25, 0.36, 0.24, trimMat, sx * halfSpan * 0.5, h * 0.5, sz * (totalD * 0.5 - 0.08));
          rafter.rotation.z = -sx * slopeAngle;
          g.add(rafter);
        }
      }
    }
    return g;
  }

  /**
   * Builds a grounded Tiny Glade cottage body sitting solidly at y = 0 (with -0.25 underground skirt)
   * complete with stone plinth, plaster upper body, corner timber posts, and horizontal belt beams.
   */
  function createTimberHall({ w, h, d, wallMat, plinthH = 0.95 }) {
    const g = new THREE.Group();
    // Stone plinth extending slightly below y=0 so terrain never shows a gap
    const plinth = makeBox(w + 0.36, plinthH + 0.25, d + 0.36, sharedStoneMat, 0, (plinthH - 0.25) * 0.5, 0);
    g.add(plinth);

    const upperH = Math.max(0.5, h - plinthH);
    const body = makeBox(w, upperH, d, wallMat, 0, plinthH + upperH * 0.5, 0);
    g.add(body);

    // Corner vertical timber beams
    const postT = 0.34;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const post = makeBox(
          postT,
          upperH + 0.12,
          postT,
          timberMat,
          sx * (w * 0.5 + 0.02),
          plinthH + upperH * 0.5,
          sz * (d * 0.5 + 0.02)
        );
        g.add(post);
      }
    }

    // Top & mid timber belt beams
    g.add(makeBox(w + 0.24, 0.26, d + 0.24, timberMat, 0, h - 0.1, 0));
    if (upperH > 3.4) {
      g.add(makeBox(w + 0.18, 0.22, d + 0.18, timberMat, 0, plinthH + upperH * 0.48, 0));
    }

    return g;
  }

  /**
   * Adds a recessed window frame (+ optional shutters & flower box) and registers an anchor
   * so layer09_lights creates a matching warm emissive window plane offset +0.08 in front!
   */
  function addWindow(parent, {
    x = 0,
    y = 2.5,
    z = 0,
    rotY = 0,
    w = 1.5,
    h = 1.85,
    shutterHex = null,
    flowerBox = false,
    glowColor = 0xffcf75,
    dayOpacity = 0.2,
    nightOpacity = 0.94,
  }) {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    // Outer frame & stone/wood sill
    wg.add(makeBox(w + 0.28, h + 0.26, 0.22, timberMat, 0, 0, 0.04));
    wg.add(makeBox(w + 0.46, 0.18, 0.36, capStoneMat, 0, -h * 0.5 - 0.1, 0.12));

    // Dark interior glass recess (local +Z faces outward)
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), darkGlassMat);
    pane.position.set(0, 0, 0.16);
    wg.add(pane);

    // Mullion crossbars
    wg.add(makeBox(0.1, h, 0.08, timberMat, 0, 0, 0.18));
    wg.add(makeBox(w, 0.1, 0.08, timberMat, 0, 0.08, 0.18));

    if (shutterHex) {
      const sMat = new THREE.MeshStandardMaterial({ color: shutterHex, roughness: 0.82 });
      const sw = w * 0.44;
      const sL = makeBox(sw, h - 0.06, 0.1, sMat, -w * 0.5 - sw * 0.5 - 0.08, 0, 0.15);
      sL.rotation.y = 0.18;
      const sR = makeBox(sw, h - 0.06, 0.1, sMat, w * 0.5 + sw * 0.5 + 0.08, 0, 0.15);
      sR.rotation.y = -0.18;
      wg.add(sL, sR);
    }

    if (flowerBox) {
      const box = makeBox(w + 0.34, 0.36, 0.42, warmWoodMat, 0, -h * 0.5 - 0.26, 0.24);
      wg.add(box);
      const flowerColors = [0xe85d6b, 0xf5c84c, 0xf28bb2, 0xffffff];
      for (let i = 0; i < 5; i++) {
        const fx = -w * 0.42 + (i / 4) * (w * 0.84);
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.19, 7, 6), mossMat);
        tuft.position.set(fx, -h * 0.5 - 0.02, 0.25);
        wg.add(tuft);
        const bloom = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 6, 5),
          new THREE.MeshStandardMaterial({ color: flowerColors[i % flowerColors.length], roughness: 0.7 })
        );
        bloom.position.set(fx + 0.03, -h * 0.5 + 0.1, 0.3);
        wg.add(bloom);
      }
    }

    parent.add(wg);
    windowAnchors.push({ mesh: pane, w, h, color: glowColor, dayOpacity, nightOpacity });
    return wg;
  }

  function addWoodenDoor(parent, { x = 0, y = 0, z = 0, rotY = 0, w = 1.9, h = 2.9, arched = true }) {
    const dg = new THREE.Group();
    dg.position.set(x, y, z);
    dg.rotation.y = rotY;

    // Stone threshold step
    dg.add(makeBox(w + 0.9, 0.26, 0.85, capStoneMat, 0, 0.13, 0.32));
    // Timber doorframe
    dg.add(makeBox(w + 0.36, h + 0.2, 0.28, timberMat, 0, h * 0.5 + 0.1, 0.05));
    // Oak door leaf
    dg.add(makeBox(w, h, 0.16, doorWoodMat, 0, h * 0.5 + 0.12, 0.12));
    // Iron hinges & brass ring handle
    dg.add(makeBox(w * 0.65, 0.1, 0.06, ironMat, -w * 0.12, h * 0.76, 0.22));
    dg.add(makeBox(w * 0.65, 0.1, 0.06, ironMat, -w * 0.12, h * 0.32, 0.22));
    const knob = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 6, 12), brassMat);
    knob.position.set(w * 0.3, h * 0.52, 0.24);
    dg.add(knob);

    if (arched) {
      const lintel = makeBox(w + 0.66, 0.26, 0.52, timberMat, 0, h + 0.26, 0.2);
      dg.add(lintel);
    }

    parent.add(dg);
    return dg;
  }

  function addDormer(parent, { x = 0, y = 5.4, z = 2.2, rotY = 0, roofMat, wallMat }) {
    const dg = new THREE.Group();
    dg.position.set(x, y, z);
    dg.rotation.y = rotY;

    dg.add(makeBox(2.1, 1.85, 2.2, wallMat, 0, 0.9, 0));
    const roof = createPitchedRoof({ w: 2.1, d: 2.3, h: 1.15, overhang: 0.35, roofMat, wallMat, ridgeAxis: 'z' });
    roof.position.y = 1.8;
    dg.add(roof);
    addWindow(dg, { x: 0, y: 0.95, z: 1.11, w: 1.1, h: 1.15, glowColor: 0xffd584 });

    parent.add(dg);
    return dg;
  }

  function addChimney(buildingGroup, worldBaseX, worldBaseZ, {
    x = 0,
    y = 4.5,
    z = 0,
    w = 1.45,
    h = 4.0,
    d = 1.45,
    smoke = true,
    heavy = false,
  }) {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.add(makeBox(w, h, d, sharedStoneMat, 0, h * 0.5, 0));
    cg.add(makeBox(w + 0.3, 0.3, d + 0.3, capStoneMat, 0, h + 0.1, 0));
    cg.add(makeBox(w * 0.62, 0.45, d * 0.62, darkStoneMat, 0, h + 0.38, 0));
    buildingGroup.add(cg);

    if (smoke) {
      smokeEmitters.push({
        x: worldBaseX + x,
        y: y + h + 0.7,
        z: worldBaseZ + z,
        rate: heavy ? 0.24 : 0.48,
        color: heavy ? 0xd0cac4 : 0xf4f1ec,
        scaleMax: heavy ? 3.2 : 2.15,
        timer: rand() * 0.4,
        heavy,
      });
    }
    return cg;
  }

  // ---------------------------------------------------------------------------
  // Subdivided Vertex-Animated Cloth Builders (Flags, Awnings, Tents, Nets)
  // ---------------------------------------------------------------------------
  function createWavingFlag({
    w = 2.6,
    h = 1.15,
    color = 0x8d5bb0,
    tex = null,
    pennant = true,
    amp = 0.28,
    speed = 3.6,
  }) {
    const segX = 14;
    const segY = 4;
    const geo = new THREE.PlaneGeometry(w, h, segX, segY);
    // Shift so x goes from 0 (pole) to +w (free tip), and optionally taper to a pennant point
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i) + w * 0.5;
      const u = px / w;
      let py = pos.getY(i);
      if (pennant) {
        py *= 1 - u * 0.82;
      }
      pos.setX(i, px);
      pos.setY(i, py);
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : color,
      map: tex || null,
      roughness: 0.75,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    clothAnimations.push({
      geo,
      basePos: new Float32Array(pos.array),
      span: w,
      mode: 'flag',
      amp,
      speed,
      phase: rand() * Math.PI * 2,
    });
    return mesh;
  }

  function createBillowingAwning({
    w = 5.4,
    d = 2.4,
    drop = 0.85,
    colorA = '#d95b5b',
    colorB = '#faf3e3',
    stripes = 8,
  }) {
    const group = new THREE.Group();
    const tex = makeStripeCanvasTex(colorA, colorB, stripes);
    const geo = new THREE.PlaneGeometry(w, d, 14, 7);
    // Rotate & slope so z=0 is pinned to building wall, z=+d projects outward and drops by `drop`
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const v = ( -pos.getY(i) + d * 0.5 ) / d; // 0 at wall, 1 at front valance
      const pz = v * d;
      const sag = Math.sin(v * Math.PI) * 0.14;
      const py = -v * drop - sag;
      pos.setXYZ(i, px, py, pz);
    }
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: tex ? 0xffffff : new THREE.Color(colorA),
      map: tex || null,
      roughness: 0.8,
      side: THREE.DoubleSide,
    });
    const cloth = new THREE.Mesh(geo, mat);
    group.add(cloth);

    // Front scalloped valance strip
    const valGeo = new THREE.PlaneGeometry(w, 0.36, 14, 2);
    const vPos = valGeo.attributes.position;
    for (let i = 0; i < vPos.count; i++) {
      vPos.setY(i, vPos.getY(i) - drop - 0.16);
      vPos.setZ(i, d);
    }
    valGeo.computeVertexNormals();
    const valance = new THREE.Mesh(valGeo, mat);
    group.add(valance);

    // Side timber support struts
    for (const sx of [-1, 1]) {
      const strut = makeBox(0.12, 0.12, d * 1.04, ironMat, sx * (w * 0.5 - 0.12), -drop * 0.55 - 0.2, d * 0.48);
      strut.rotation.x = Math.atan2(drop * 0.7, d);
      group.add(strut);
    }

    const phase = rand() * Math.PI * 2;
    clothAnimations.push({
      geo,
      basePos: new Float32Array(pos.array),
      span: d,
      mode: 'awning',
      amp: 0.11,
      speed: 2.6,
      phase,
    });
    clothAnimations.push({
      geo: valGeo,
      basePos: new Float32Array(vPos.array),
      span: d,
      mode: 'valance',
      amp: 0.09,
      speed: 3.1,
      phase,
    });

    return group;
  }

  // Reusable small props (barrels, crates, benches, flower barrels)
  function createBarrel(scale = 1) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 1.05, 10), warmWoodMat);
    body.position.y = 0.52;
    g.add(body);
    for (const hy of [0.24, 0.8]) {
      const hoop = new THREE.Mesh(new THREE.CylinderGeometry(0.475, 0.475, 0.08, 10), ironMat);
      hoop.position.y = hy;
      g.add(hoop);
    }
    g.scale.setScalar(scale);
    return g;
  }

  function createFlowerBarrel() {
    const g = createBarrel(0.95);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 9), doorWoodMat);
    soil.position.y = 0.98;
    g.add(soil);
    const foliage = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), mossMat);
    foliage.position.y = 1.15;
    foliage.scale.set(1.1, 0.72, 1.1);
    g.add(foliage);
    const palette = [0xf26b7a, 0xffd15c, 0xa87ef0, 0xff9b54];
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 6, 5),
        new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: 0.7 })
      );
      fl.position.set(Math.cos(ang) * 0.24, 1.32 + (i % 2) * 0.06, Math.sin(ang) * 0.24);
      g.add(fl);
    }
    return g;
  }

  function createWoodenBench(rotY = 0) {
    // Enlarged ~1.48x sittable town park bench (width 5.4u, seat top y = 0.78u, planked backrest & armrests)
    const g = new THREE.Group();
    g.rotation.y = rotY;
    const seatW = 5.4;
    const seatTopY = 0.78;

    // 3 thick warm-wood seat slats (total depth ~1.12u, top surface cleanly at y = 0.78)
    for (const sz of [-0.36, 0.0, 0.36]) {
      g.add(makeBox(seatW, 0.14, 0.31, warmWoodMat, 0, seatTopY - 0.07, sz));
    }

    // 3 tilted planked backrest slats matching angled wrought-iron spine posts
    const backTilt = -0.18;
    for (let i = 0; i < 3; i++) {
      const by = seatTopY + 0.34 + i * 0.30;
      const bz = -0.56 - i * 0.055;
      const slat = makeBox(seatW, 0.24, 0.13, i === 1 ? lightWoodMat : warmWoodMat, 0, by, bz);
      slat.rotation.x = backTilt;
      g.add(slat);
    }

    // Sturdy wrought-iron legs & support frames (left, center, right) sunk slightly into earth
    for (const sx of [-2.42, 0, 2.42]) {
      // Front & rear legs + bottom cross-bar
      g.add(makeBox(0.22, seatTopY + 0.04, 0.22, ironMat, sx, (seatTopY - 0.04) * 0.5, 0.38));
      g.add(makeBox(0.22, seatTopY + 0.04, 0.22, ironMat, sx, (seatTopY - 0.04) * 0.5, -0.44));
      g.add(makeBox(0.18, 0.14, 0.96, ironMat, sx, 0.34, -0.03));
      g.add(makeBox(0.20, 0.14, 1.06, ironMat, sx, seatTopY - 0.16, -0.04));

      // Ground foot pads
      g.add(makeBox(0.32, 0.08, 0.32, darkStoneMat, sx, 0.02, 0.38));
      g.add(makeBox(0.32, 0.08, 0.32, darkStoneMat, sx, 0.02, -0.44));

      // Angled backrest spine post
      const spine = makeBox(0.18, 1.12, 0.18, ironMat, sx, seatTopY + 0.50, -0.59);
      spine.rotation.x = backTilt;
      g.add(spine);
    }

    // Sculpted armrests at outer ends (leaves ~4.8u wide comfortable seating space!)
    for (const sx of [-2.62, 2.62]) {
      const armPost = makeBox(0.16, 0.44, 0.16, ironMat, sx, seatTopY + 0.20, 0.34);
      g.add(armPost);
      const armRear = makeBox(0.16, 0.44, 0.16, ironMat, sx, seatTopY + 0.20, -0.44);
      g.add(armRear);
      const armWood = makeBox(0.24, 0.13, 1.08, timberMat, sx, seatTopY + 0.45, -0.04);
      g.add(armWood);
    }

    // Subtle brass end bolts along front slats for close-up craft
    for (const sx of [-2.42, 0, 2.42]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 6), brassMat);
      bolt.position.set(sx, seatTopY + 0.01, 0.36);
      g.add(bolt);
    }
    return g;
  }

  function createProduceCrate(fruitHex = 0xd9433b) {
    const g = new THREE.Group();
    g.add(makeBox(1.25, 0.68, 0.95, lightWoodMat, 0, 0.34, 0));
    const fMat = new THREE.MeshStandardMaterial({ color: fruitHex, roughness: 0.55 });
    for (let ix = -1; ix <= 1; ix++) {
      for (let iz = -0.5; iz <= 0.5; iz += 1) {
        const fr = new THREE.Mesh(new THREE.SphereGeometry(0.19, 7, 6), fMat);
        fr.position.set(ix * 0.32 + randRange(-0.04, 0.04), 0.72 + randRange(0, 0.08), iz * 0.28);
        g.add(fr);
      }
    }
    return g;
  }

  /**
   * Adds trailing Tiny Glade climbing ivy vines with tiny leafy sprigs & subtle rose/pink blossoms
   * draped across a wall face (normal along local +Z or -Z by default, or X via rotY).
   */
  const ivyLeafGeo = new THREE.SphereGeometry(0.18, 6, 5);
  const blossomGeo = new THREE.SphereGeometry(0.095, 5, 4);
  function makeUnitBox(w, h, d, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(unitBoxGeo, mat);
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    return m;
  }

  /**
   * Batches static unit-box bricks, ivy leaves, and blossoms under `root` into InstancedMeshes
   * so Tiny Glade brick masonry renders identically in ~15 draw calls instead of 2,500+!
   */
  function batchInstancedMeshes(root, targetGeos) {
    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const buckets = new Map();
    const targetSet = new Set(targetGeos);

    const hasNoBatchAncestor = (node) => {
      let cur = node;
      while (cur && cur !== root) {
        if (cur.userData && cur.userData.noBatch) return true;
        cur = cur.parent;
      }
      return false;
    };

    root.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh || !targetSet.has(obj.geometry)) return;
      if (hasNoBatchAncestor(obj)) return;
      const wp = new THREE.Vector3();
      obj.getWorldPosition(wp);
      const cellX = Math.min(3, Math.max(0, Math.floor(wp.x / 130)));
      const cellZ = Math.min(2, Math.max(0, Math.floor(wp.z / 115)));
      const cellIdx = cellZ * 4 + cellX;
      const key = `${cellIdx}:${obj.geometry.uuid}:${obj.material.uuid}`;
      let b = buckets.get(key);
      if (!b) {
        b = { geo: obj.geometry, mat: obj.material, items: [] };
        buckets.set(key, b);
      }
      const m = new THREE.Matrix4().multiplyMatrices(invRoot, obj.matrixWorld);
      b.items.push({ obj, m });
    });

    const bCenter = new THREE.Vector3();
    const bScale = new THREE.Vector3();
    const bQuat = new THREE.Quaternion();
    for (const b of buckets.values()) {
      // CRITICAL: Never remove singleton buckets (leave them for mergeStaticMeshesByMaterial)!
      if (b.items.length < 2) continue;
      for (const it of b.items) {
        if (it.obj.parent) it.obj.parent.remove(it.obj);
      }
      const inst = new THREE.InstancedMesh(b.geo, b.mat, b.items.length);
      const isTinyDecor = b.geo === ivyLeafGeo || b.geo === blossomGeo;
      inst.castShadow = !isTinyDecor;
      inst.receiveShadow = !isTinyDecor;
      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      let maxScale = 1.0;
      for (let i = 0; i < b.items.length; i++) {
        const m = b.items[i].m;
        inst.setMatrixAt(i, m);
        m.decompose(bCenter, bQuat, bScale);
        const s = Math.max(Math.abs(bScale.x), Math.abs(bScale.y), Math.abs(bScale.z));
        if (s > maxScale) maxScale = s;
        if (bCenter.x < minX) minX = bCenter.x;
        if (bCenter.y < minY) minY = bCenter.y;
        if (bCenter.z < minZ) minZ = bCenter.z;
        if (bCenter.x > maxX) maxX = bCenter.x;
        if (bCenter.y > maxY) maxY = bCenter.y;
        if (bCenter.z > maxZ) maxZ = bCenter.z;
      }
      const cx = (minX + maxX) * 0.5;
      const cy = (minY + maxY) * 0.5;
      const cz = (minZ + maxZ) * 0.5;
      const rad = Math.hypot(maxX - cx, maxY - cy, maxZ - cz) + maxScale + 8.0;
      inst.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), rad);
      inst.frustumCulled = true;
      inst.instanceMatrix.needsUpdate = true;
      inst.matrixAutoUpdate = false;
      inst.updateMatrix();
      root.add(inst);
    }
  }

  function addClimbingIvy(parent, { x = 0, y = 0.2, z = 0, width = 1.6, height = 2.0, side = 1, rotY = 0, blossoms = true }) {
    const ig = new THREE.Group();
    ig.position.set(x, y, z);
    ig.rotation.y = rotY;

    const strands = Math.max(2, Math.round(width / 0.58));
    for (let s = 0; s < strands; s++) {
      const sx = -width * 0.42 + (strands > 1 ? (s / (strands - 1)) * width * 0.84 : 0);
      const strandH = height * randRange(0.55, 1.0);
      const steps = Math.max(4, Math.round(strandH / 0.34));
      for (let k = 0; k < steps; k++) {
        const t = k / Math.max(1, steps - 1);
        const lx = sx + Math.sin(t * 4.5 + s * 1.9) * 0.16 + randRange(-0.08, 0.08);
        const ly = t * strandH;
        const lz = side * (0.06 + randRange(0.0, 0.08));
        const mat = k % 3 === 0 ? ivyLightMat : k % 2 === 0 ? ivyMidMat : ivyDarkMat;
        const leaf = new THREE.Mesh(ivyLeafGeo, mat);
        leaf.scale.set(randRange(1.05, 1.45), randRange(0.75, 1.05), randRange(0.45, 0.72));
        leaf.position.set(lx, ly, lz);
        leaf.rotation.set(randRange(-0.2, 0.2), randRange(-0.3, 0.3), randRange(-0.5, 0.5));
        leaf.userData.noRaycast = true;
        ig.add(leaf);

        if (blossoms && t > 0.22 && rand() < 0.24) {
          const bMat = blossomMats[Math.floor(rand() * blossomMats.length)];
          const bloom = new THREE.Mesh(blossomGeo, bMat);
          bloom.position.set(lx + randRange(-0.09, 0.09), ly + 0.06, lz + side * 0.08);
          bloom.userData.noRaycast = true;
          ig.add(bloom);
        }
      }
    }
    parent.add(ig);
    return ig;
  }

  /**
   * Builds a Tiny Glade staggered 3D limestone/sandstone brick wall segment with
   * individual protruding bricks, stepped merlon/crenellation cap stones, moss, and climbing ivy.
   */
  function addMasonryCourse(parent, { length, height, thick, crenellated = true, ivyChance = 0.45 }) {
    // Solid recessed mortar core sunk slightly underground (-0.25) so zero daylight leaks between bricks
    parent.add(makeUnitBox(length - 0.1, height + 0.25, thick * 0.76, mortarCoreMat, 0, (height - 0.25) * 0.5, 0));

    const courses = Math.max(3, Math.round(height / 0.54));
    const courseH = height / courses;
    const brickWBase = 0.88;

    for (let r = 0; r < courses; r++) {
      const cy = (r + 0.5) * courseH;
      const stagger = (r % 2 === 1) ? brickWBase * 0.5 : 0;
      const count = Math.max(2, Math.floor((length - 0.1) / brickWBase));
      const actualBW = (length - 0.04) / count;

      for (let i = 0; i < count; i++) {
        let bx = -length * 0.5 + (i + 0.5) * actualBW + (r % 2 === 1 ? actualBW * 0.22 : -actualBW * 0.08);
        bx = Math.max(-length * 0.5 + actualBW * 0.42, Math.min(length * 0.5 - actualBW * 0.42, bx));
        const bw = actualBW * randRange(0.84, 0.96);
        const bh = courseH * randRange(0.84, 0.95);
        const bd = thick * randRange(0.92, 1.12);
        const bMat = brickPalette[(r * 3 + i + Math.floor(rand() * 2)) % brickPalette.length];
        const brick = makeUnitBox(bw, bh, bd, bMat, bx, cy + randRange(-0.02, 0.02), randRange(-0.045, 0.045));
        brick.rotation.y = randRange(-0.03, 0.03);
        parent.add(brick);
      }
      // Small end filler brick on staggered rows so ends stay flush
      if (stagger > 0) {
        parent.add(makeUnitBox(brickWBase * 0.44, courseH * 0.9, thick * 0.98, limestoneC, -length * 0.5 + 0.22, cy, 0));
      }
    }

    // Flat coping slab + stepped merlon / crenellation cap stones along top rim (Screenshots 1 & 2!)
    const capCount = Math.max(2, Math.round(length / 1.15));
    const capStep = length / capCount;
    for (let i = 0; i < capCount; i++) {
      const cx = -length * 0.5 + (i + 0.5) * capStep;
      const isMerlon = crenellated && (i % 2 === 0);
      const cw = capStep * (isMerlon ? 0.88 : 0.96);
      const ch = isMerlon ? randRange(0.46, 0.62) : randRange(0.18, 0.26);
      const cd = thick * (isMerlon ? 1.12 : 1.04);
      const cMat = isMerlon ? limestoneA : capStoneMat;
      parent.add(makeUnitBox(cw, ch, cd, cMat, cx, height + ch * 0.45 - 0.02, 0));
      if (isMerlon) {
        parent.add(makeUnitBox(cw + 0.1, 0.1, cd + 0.1, sandstoneWarm, cx, height + ch - 0.01, 0));
      }
      if (rand() < 0.34) {
        const moss = new THREE.Mesh(ivyLeafGeo, mossMat);
        moss.scale.set(2.1, 0.6, 1.5);
        moss.position.set(cx + randRange(-0.18, 0.18), height + ch * 0.9, randRange(-thick * 0.2, thick * 0.2));
        parent.add(moss);
      }
    }

    // Draped ivy vines & tiny pink rose blossoms along front & back faces
    if (rand() < ivyChance) {
      const count = Math.max(1, Math.round(length / 4.2));
      for (let v = 0; v < count; v++) {
        const ix = randRange(-length * 0.38, length * 0.38);
        const side = v % 2 === 0 ? 1 : -1;
        addClimbingIvy(parent, {
          x: ix,
          y: randRange(0.05, height * 0.25),
          z: side * (thick * 0.52),
          width: randRange(0.95, 1.9),
          height: height * randRange(0.75, 1.05),
          side,
          blossoms: true,
        });
      }
    }
  }

  // ===========================================================================
  // LAYER 07 — TINY GLADE BRICK MASONRY WALLS, IVY, ORGANIC FENCES & PLAZA BENCHES
  // ===========================================================================
  function buildLayer07() {
    for (const w of WALLS) {
      const wg = new THREE.Group();
      wg.position.set(w.x, 0, w.z);

      const alongX = w.w >= w.d;
      const length = alongX ? w.w : w.d;
      const thick = alongX ? w.d : w.w;

      if (w.style === 'stone') {
        const inner = new THREE.Group();
        if (!alongX) inner.rotation.y = Math.PI * 0.5;

        addMasonryCourse(inner, {
          length: length - 0.6,
          height: w.h * 0.88,
          thick,
          crenellated: true,
          ivyChance: 0.95,
        });

        // Stepped masonry end pillars with limestone quoins & pyramidal finials
        for (const s of [-1, 1]) {
          const px = s * (length * 0.5 - 0.45);
          inner.add(makeBox(thick * 1.24, 0.55, thick * 1.24, limestoneC, px, 0.22, 0));
          inner.add(makeBox(thick * 1.12, w.h + 0.35, thick * 1.12, limestoneA, px, (w.h + 0.35) * 0.5, 0));
          inner.add(makeBox(thick * 1.28, 0.2, thick * 1.28, sandstoneWarm, px, w.h + 0.4, 0));
          const pCap = new THREE.Mesh(new THREE.ConeGeometry(thick * 0.88, 0.72, 4), capStoneMat);
          pCap.rotation.y = Math.PI * 0.25;
          pCap.position.set(px, w.h + 0.82, 0);
          inner.add(pCap);
        }

        wg.add(inner);
      } else if (w.style === 'fence') {
        const inner = new THREE.Group();
        if (!alongX) inner.rotation.y = Math.PI * 0.5;

        const postSpacing = 3.1;
        const numPosts = Math.max(2, Math.round(length / postSpacing) + 1);
        const pts = [];
        for (let i = 0; i < numPosts; i++) {
          const px = -length * 0.5 + (i / (numPosts - 1)) * length;
          const pz = randRange(-0.08, 0.08);
          const ph = w.h * randRange(0.94, 1.08);
          pts.push({ x: px, z: pz, h: ph });
          const post = makeBox(0.32, ph + 0.24, 0.32, i % 2 === 0 ? timberMat : warmWoodMat, px, (ph - 0.1) * 0.5, pz);
          post.rotation.z = randRange(-0.065, 0.065);
          post.rotation.x = randRange(-0.04, 0.04);
          inner.add(post);
          const cap = makeBox(0.4, 0.12, 0.4, warmWoodMat, px, ph + 0.06, pz);
          cap.rotation.z = post.rotation.z;
          inner.add(cap);
        }
        // Organic slightly angled double split rails spanning post-to-post
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const bPt = pts[i + 1];
          const segLen = Math.hypot(bPt.x - a.x, bPt.z - a.z) + 0.18;
          const yaw = Math.atan2(bPt.z - a.z, bPt.x - a.x);
          for (const ry of [0.38, 0.76]) {
            const rail = makeBox(segLen, 0.19, 0.15, warmWoodMat, (a.x + bPt.x) * 0.5, (a.h + bPt.h) * 0.5 * ry + randRange(-0.03, 0.03), (a.z + bPt.z) * 0.5);
            rail.rotation.y = -yaw;
            rail.rotation.z = randRange(-0.035, 0.035);
            inner.add(rail);
          }
        }
        wg.add(inner);
      } else if (w.style === 'rock') {
        const rockGeo = new THREE.DodecahedronGeometry(1, 1);
        const clusterCount = 7;
        for (let i = 0; i < clusterCount; i++) {
          const t = clusterCount > 1 ? i / (clusterCount - 1) - 0.5 : 0;
          const rx = t * w.w * 0.72 + randRange(-1.1, 1.1);
          const rz = randRange(-w.d * 0.28, w.d * 0.28);
          const radX = randRange(2.0, 3.6);
          const radY = w.h * randRange(0.55, 1.02);
          const radZ = randRange(1.8, 3.2);
          const rock = new THREE.Mesh(rockGeo, i % 2 === 0 ? darkStoneMat : limestoneC);
          rock.position.set(rx, radY * 0.55 - 0.4, rz);
          rock.scale.set(radX, radY, radZ);
          rock.rotation.set(randRange(-0.3, 0.3), rand() * Math.PI, randRange(-0.25, 0.25));
          wg.add(rock);

          if (i % 2 === 0) {
            const moss = new THREE.Mesh(rockGeo, mossMat);
            moss.position.set(rx, radY * 0.92 - 0.25, rz);
            moss.scale.set(radX * 0.72, radY * 0.26, radZ * 0.72);
            wg.add(moss);
          }
        }
      }

      enableShadows(wg, true, true);
      layer07_wallsDecor.add(wg);
    }

    // --- 1. Circular Plaza Tiny Glade Individual 3D Masonry Brick Ring Wall (open at every road gap!) ---
    function buildPlazaRingWall() {
      const ringGroup = new THREE.Group();
      ringGroup.name = 'plaza_ring_wall';

      const steps = 216;
      const dAng = (Math.PI * 2) / steps;
      const isSolid = new Array(steps);
      for (let i = 0; i < steps; i++) {
        isSolid[i] = !isPlazaWallGap(i * dAng);
      }

      const spans = [];
      const firstGap = isSolid.indexOf(false);
      if (firstGap === -1) {
        spans.push({ start: 0, end: Math.PI * 2 });
      } else {
        let inSpan = false;
        let startIdx = 0;
        for (let k = 1; k <= steps; k++) {
          const idx = (firstGap + k) % steps;
          if (isSolid[idx] && !inSpan) {
            inSpan = true;
            startIdx = k;
          } else if (!isSolid[idx] && inSpan) {
            inSpan = false;
            spans.push({
              start: (firstGap + startIdx - 0.3) * dAng,
              end: (firstGap + k - 0.7) * dAng,
            });
          }
        }
        if (inSpan) {
          spans.push({
            start: (firstGap + startIdx - 0.3) * dAng,
            end: (firstGap + steps - 0.7) * dAng,
          });
        }
      }

      function addGatePillar(angle) {
        const px = PLAZA.x + Math.cos(angle) * PLAZA_WALL_R;
        const pz = PLAZA.z + Math.sin(angle) * PLAZA_WALL_R;
        const pg = new THREE.Group();
        pg.position.set(px, 0, pz);
        pg.rotation.y = -angle + Math.PI * 0.5;

        const ph = 3.1 + randRange(-0.06, 0.14);
        // Stepped limestone plinth sunk underground
        pg.add(makeBox(2.2, 0.76, 2.2, limestoneC, 0, 0.14, 0));
        // Individual stacked pillar brick bands (alternating quoin sizing!)
        const pCourses = 5;
        const pCH = ph / pCourses;
        for (let r = 0; r < pCourses; r++) {
          const bw = r % 2 === 0 ? 1.84 : 1.7;
          const bMat = brickPalette[r % brickPalette.length];
          pg.add(makeBox(bw, pCH * 0.94, bw, bMat, 0, 0.32 + (r + 0.5) * pCH, 0));
        }
        // Stepped crenellated cap stones & subtle dome finial
        pg.add(makeBox(2.1, 0.24, 2.1, sandstoneWarm, 0, ph + 0.44, 0));
        pg.add(makeBox(1.62, 0.28, 1.62, limestoneA, 0, ph + 0.68, 0));
        const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 10, 8), capStoneMat);
        capDome.scale.set(1.0, 0.5, 1.0);
        capDome.position.y = ph + 0.86;
        pg.add(capDome);

        if (rand() < 0.58) {
          addClimbingIvy(pg, {
            x: randRange(-0.35, 0.35),
            y: 0.2,
            z: 0.96,
            width: 1.0,
            height: ph * randRange(0.65, 0.92),
            side: 1,
            blossoms: true,
          });
        }
        ringGroup.add(pg);
      }

      for (const sp of spans) {
        const arcLen = Math.max(0.8, (sp.end - sp.start) * PLAZA_WALL_R);
        addGatePillar(sp.start);
        addGatePillar(sp.end);

        const segCount = Math.max(2, Math.round(arcLen / 1.45));
        const stepAng = (sp.end - sp.start) / segCount;
        const segW = Math.max(0.95, stepAng * PLAZA_WALL_R * 1.1);

        for (let i = 0; i < segCount; i++) {
          const a = sp.start + (i + 0.5) * stepAng;
          const rx = PLAZA.x + Math.cos(a) * PLAZA_WALL_R;
          const rz = PLAZA.z + Math.sin(a) * PLAZA_WALL_R;

          const sg = new THREE.Group();
          sg.position.set(rx, 0, rz);
          sg.rotation.y = -a + Math.PI * 0.5;

          const wallH = 1.82 + randRange(-0.08, 0.14);
          const wallD = 1.28;

          // Recessed mortar core sunk into grass (-0.25)
          sg.add(makeUnitBox(segW * 1.04, wallH + 0.25, wallD * 0.72, mortarCoreMat, 0, (wallH - 0.25) * 0.5, 0));

          // 3–4 individual staggered warm limestone/sandstone brick courses per arc segment!
          const courses = 4;
          const ch = wallH / courses;
          for (let r = 0; r < courses; r++) {
            const cy = (r + 0.5) * ch;
            const bricksInSeg = r % 2 === 0 ? 2 : 3;
            const bwBase = segW / bricksInSeg;
            for (let k = 0; k < bricksInSeg; k++) {
              const bx = -segW * 0.5 + (k + 0.5) * bwBase;
              const bw = bwBase * randRange(0.84, 0.96);
              const bh = ch * randRange(0.82, 0.95);
              const bd = wallD * randRange(0.9, 1.12);
              const bMat = brickPalette[(i + r * 2 + k) % brickPalette.length];
              const brick = makeUnitBox(bw, bh, bd, bMat, bx, cy + randRange(-0.015, 0.015), randRange(-0.05, 0.05));
              brick.rotation.y = randRange(-0.035, 0.035);
              sg.add(brick);
            }
          }

          // Stepped merlon / crenellation cap stones alternating around the plaza ring!
          const isMerlon = (i % 2 === 0);
          const capH = isMerlon ? randRange(0.46, 0.6) : 0.22;
          const capW = isMerlon ? segW * 0.82 : segW * 0.98;
          sg.add(makeUnitBox(capW, capH, wallD * (isMerlon ? 1.14 : 1.05), isMerlon ? limestoneA : capStoneMat, 0, wallH + capH * 0.45, 0));
          if (isMerlon) {
            sg.add(makeUnitBox(capW + 0.1, 0.1, wallD * 1.2, sandstoneWarm, 0, wallH + capH * 0.94, 0));
          }

          if (rand() < 0.34) {
            const moss = new THREE.Mesh(ivyLeafGeo, mossMat);
            moss.scale.set(2.1, 0.6, 1.5);
            moss.position.set(randRange(-0.22, 0.22), wallH + capH * 0.92, randRange(-0.18, 0.18));
            sg.add(moss);
          }

          // Climbing ivy vines & tiny rose blossoms draped across both inner & outer masonry faces
          if (i % 3 === 1 && rand() < 0.68) {
            const side = rand() < 0.5 ? 1 : -1;
            addClimbingIvy(sg, {
              x: randRange(-0.2, 0.2),
              y: 0.12,
              z: side * (wallD * 0.56),
              width: segW * 0.88,
              height: wallH * randRange(0.75, 1.08),
              side,
              blossoms: true,
            });
          }

          ringGroup.add(sg);
        }
      }

      enableShadows(ringGroup, true, true);
      layer07_wallsDecor.add(ringGroup);
      return spans;
    }
    const plazaWallSpans = buildPlazaRingWall();

    // --- 2. Outer Border Rustic Organic Hand-Placed Timber Perimeter Fence (520×340!) ---
    function buildOuterPerimeterFence() {
      const fg = new THREE.Group();
      fg.name = 'outer_perimeter_fence';

      const minX = 17.0;
      const maxX = 497.0;
      const minZ = 17.0;
      const eastSeaLimit = coastZ(maxX) - 5.5; // stops cleanly before the sea (~212.5)
      const swZ = 298.5; // West fence ends right at the golden SW sandy beach & palms!
      const wfGapHalf = 26;

      const spans = [
        // North edge stops cleanly behind Hayvan Kulübesi where the grey rocky cliff ridge begins (x = 102.5)
        [minX, minZ, 102.5, minZ],
        [WATERFALL.x + wfGapHalf, minZ, maxX, minZ],
        // West edge all the way along cinema down to golden SW sandy beach
        [minX, minZ, minX, swZ],
        // East edge split cleanly around Workshop Exit road gap (z: 135..153)
        [maxX, minZ, maxX, 135],
        [maxX, 153, maxX, eastSeaLimit],
        // Custom user-drawn fences around shifted 50-plot Farm & Hayvan Kulübesi / bridge_nw_lagoon
        ...CUSTOM_FENCES.map((f) => [f.ax, f.az, f.bx, f.bz]),
      ];

      const postPositions = [];
      const postSpacing = 4.6;

      for (const [ax, az, bx, bz] of spans) {
        const dx = bx - ax;
        const dz = bz - az;
        const len = Math.hypot(dx, dz);
        const count = Math.max(2, Math.round(len / postSpacing) + 1);
        const segPosts = [];

        for (let i = 0; i < count; i++) {
          const t = i / (count - 1);
          const isEnd = i === 0 || i === count - 1;
          const jitterAmt = isEnd ? 0 : 0.24;
          const nx = -dz / len;
          const nz = dx / len;
          const px = ax + dx * t + nx * randRange(-jitterAmt, jitterAmt);
          const pz = az + dz * t + nz * randRange(-jitterAmt, jitterAmt);
          const pInfo = {
            x: px,
            z: pz,
            isEnd,
            tiltX: isEnd ? 0 : randRange(-0.085, 0.085),
            tiltZ: isEnd ? 0 : randRange(-0.085, 0.085),
            yaw: randRange(-0.18, 0.18),
            hScale: isEnd ? 1.15 : randRange(0.88, 1.12),
            wScale: isEnd ? 1.24 : randRange(0.92, 1.08),
          };
          postPositions.push(pInfo);
          segPosts.push(pInfo);
        }

        // Organic slightly crooked split-rail spans connecting consecutive posts (Screenshot 1 foreground fence!)
        for (let i = 0; i < segPosts.length - 1; i++) {
          const pA = segPosts[i];
          const pB = segPosts[i + 1];
          const sLen = Math.hypot(pB.x - pA.x, pB.z - pA.z) + 0.32;
          const sAng = Math.atan2(pB.z - pA.z, pB.x - pA.x);
          const mx = (pA.x + pB.x) * 0.5;
          const mz = (pA.z + pB.z) * 0.5;

          const topRail = makeBox(sLen, randRange(0.18, 0.24), 0.15, warmWoodMat, mx, randRange(1.48, 1.66), mz);
          topRail.rotation.y = -sAng;
          topRail.rotation.z = randRange(-0.045, 0.045);
          fg.add(topRail);

          const lowRail = makeBox(sLen, randRange(0.17, 0.22), 0.14, i % 3 === 0 ? timberMat : warmWoodMat, mx, randRange(0.72, 0.86), mz);
          lowRail.rotation.y = -sAng;
          lowRail.rotation.z = randRange(-0.045, 0.045);
          fg.add(lowRail);
        }
      }

      // Instanced rustic oak posts & chamfered weathered caps
      const postGeo = new THREE.BoxGeometry(0.36, 2.38, 0.36);
      const capGeo = new THREE.BoxGeometry(0.45, 0.13, 0.45);
      const postInst = new THREE.InstancedMesh(postGeo, timberMat, postPositions.length);
      const capInst = new THREE.InstancedMesh(capGeo, warmWoodMat, postPositions.length);
      postInst.castShadow = true;
      postInst.receiveShadow = true;
      capInst.castShadow = true;
      capInst.receiveShadow = true;

      const dummy = new THREE.Object3D();
      for (let i = 0; i < postPositions.length; i++) {
        const p = postPositions[i];
        const postH = 2.38 * p.hScale;
        dummy.position.set(p.x, postH * 0.5 - 0.26, p.z);
        dummy.rotation.set(p.tiltX, p.yaw, p.tiltZ);
        dummy.scale.set(p.wScale, p.hScale, p.wScale);
        dummy.updateMatrix();
        postInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(
          p.x - Math.sin(p.tiltZ) * postH * 0.48,
          postH - 0.22,
          p.z + Math.sin(p.tiltX) * postH * 0.48
        );
        dummy.scale.set(p.wScale, 1, p.wScale);
        dummy.updateMatrix();
        capInst.setMatrixAt(i, dummy.matrix);
      }
      postInst.instanceMatrix.needsUpdate = true;
      capInst.instanceMatrix.needsUpdate = true;
      fg.add(postInst, capInst);

      enableShadows(fg, true, true);
      layer07_wallsDecor.add(fg);
    }
    buildOuterPerimeterFence();

    // --- Cozy Iron Streetlamps (physical post/lantern frame ONLY; glow lives in layer09_lights!) ---
    function addStreetLamp(x, z, armAngle = 0) {
      const lg = new THREE.Group();
      lg.position.set(x, 0, z);
      lg.rotation.y = armAngle;

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.9, 8), darkStoneMat);
      base.position.y = 0.45;
      lg.add(base);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 4.9, 8), ironMat);
      pole.position.y = 3.25;
      lg.add(pole);

      const arm = makeBox(0.95, 0.12, 0.12, ironMat, 0.44, 5.65, 0);
      lg.add(arm);
      const brace = makeBox(0.65, 0.09, 0.09, ironMat, 0.28, 5.36, 0);
      brace.rotation.z = 0.65;
      lg.add(brace);

      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.36, 6), ironMat);
      cap.position.set(0.85, 5.42, 0);
      lg.add(cap);
      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.54, 6), darkGlassMat);
      cage.position.set(0.85, 5.02, 0);
      lg.add(cage);
      const bottomFinial = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 6), ironMat);
      bottomFinial.rotation.x = Math.PI;
      bottomFinial.position.set(0.85, 4.65, 0);
      lg.add(bottomFinial);

      enableShadows(lg, true, true);
      layer07_wallsDecor.add(lg);

      const wx = x + Math.cos(armAngle) * 0.85;
      const wz = z - Math.sin(armAngle) * 0.85;
      streetLampAnchors.push({ x: wx, bulbY: 5.02, z: wz, groundY: 0.04, color: 0xffc970, radius: 6.8 });
    }

    // Repositioned for the spacious 520×340 world (strictly clear of roads & doors!)
    const lampSpots = [
      [250.5, 118.0, 0],            // Plaza N entry West
      [269.5, 118.0, Math.PI],      // Plaza N entry East
      [250.5, 86.0, 0],             // Townhall approach West
      [269.5, 86.0, Math.PI],       // Townhall approach East
      [246.0, 179.0, -Math.PI / 2], // Plaza S wall West side
      [274.0, 179.0, -Math.PI / 2], // Plaza S wall East side
      [141.0, 88.5, -Math.PI / 2],  // Cabin / Waterfall fork
      [104.0, 91.5, -Math.PI / 2],  // Homestead / Farm entry
      [149.0, 169.0, 0],            // Blacksmith yard West edge
      [168.0, 232.0, -Math.PI / 2], // Amphitheater / Camp road fork
      [338.0, 102.0, Math.PI / 2],  // Market approach
      [395.0, 134.0, -Math.PI / 2], // Arcade / Garage road edge
      [360.0, 214.0, Math.PI],            // Cafe / Pier fork
      [333.5, 237.5, -Math.PI * 0.75],    // Pier entrance corner
    ];
    for (const [lx, lz, rot] of lampSpots) {
      addStreetLamp(lx, lz, rot);
    }

    // --- Enlarged Sittable Benches aligned EXACTLY with CAMP_SEATS (kind === 'bench') ---
    for (const seat of CAMP_SEATS) {
      if (seat.kind !== 'bench') continue;
      const faceY = Math.atan2(seat.lookX - seat.x, seat.lookZ - seat.z);
      const bench = createWoodenBench(faceY);
      bench.position.set(seat.x, 0, seat.z);
      layer07_wallsDecor.add(enableShadows(bench));

      // For the 4 centered plaza ring benches, add a cozy accent flower barrel safely along the wall beside the bench
      if (seat.id.startsWith('bench_plaza_')) {
        const ang = Math.atan2(seat.z - PLAZA.z, seat.x - PLAZA.x);
        const barrelAngle = ang + 0.17;
        if (!isPlazaWallGap(barrelAngle)) {
          const fb = createFlowerBarrel();
          fb.position.set(
            PLAZA.x + Math.cos(barrelAngle) * (PLAZA_WALL_R - 2.0),
            0,
            PLAZA.z + Math.sin(barrelAngle) * (PLAZA_WALL_R - 2.0)
          );
          layer07_wallsDecor.add(enableShadows(fb));
        }
      }
    }

    const flowerBarrelSpots = [
      [249.0, 77.5],
      [271.0, 77.5],
      [344.0, 96.5],
      [135.0, 79.0],
      [371.5, 213.0],
    ];
    for (const [fx, fz] of flowerBarrelSpots) {
      const fb = createFlowerBarrel();
      fb.position.set(fx, 0, fz);
      layer07_wallsDecor.add(enableShadows(fb));
    }

    // Rustic crate & barrel clusters tucked safely beside walls
    const crateSpots = [
      [372.5, 89.5, 0.2],
      [453.0, 128.0, -0.3],
      [152.0, 162.0, 0.15],
    ];
    for (const [cx, cz, crot] of crateSpots) {
      const cluster = new THREE.Group();
      cluster.position.set(cx, 0, cz);
      cluster.rotation.y = crot;
      cluster.add(makeBox(1.2, 1.1, 1.2, warmWoodMat, 0, 0.55, 0));
      cluster.add(makeBox(0.9, 0.85, 0.9, lightWoodMat, 0.95, 0.42, 0.35));
      const br = createBarrel(0.9);
      br.position.set(-0.85, 0, 0.45);
      cluster.add(br);
      layer07_wallsDecor.add(enableShadows(cluster));
    }

    // Directional Signpost at Plaza NW junction (clear of roads & questboard)
    const signGroup = new THREE.Group();
    signGroup.position.set(241.0, 0, 124.5);
    const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.1, 8), timberMat);
    signPost.position.y = 2.05;
    signGroup.add(signPost);
    const signBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.35, 8), limestoneC);
    signBase.position.y = 0.17;
    signGroup.add(signBase);

    const arrows = [
      { y: 3.65, rot: Math.PI * 0.5, color: 0xd9c29c },   // North -> Belediye
      { y: 3.22, rot: -0.25, color: 0xcbb089 },           // East -> Pazar & Garaj
      { y: 2.78, rot: -0.95, color: 0xd9c29c },           // SE -> Sahil & İskele
      { y: 2.35, rot: Math.PI + 0.55, color: 0xcbb089 },  // SW -> Halısaha & Kamp
    ];
    for (const ar of arrows) {
      const plank = new THREE.Group();
      plank.position.y = ar.y;
      plank.rotation.y = ar.rot;
      const pMat = new THREE.MeshStandardMaterial({ color: ar.color, roughness: 0.8 });
      plank.add(makeBox(1.55, 0.32, 0.1, pMat, 0.65, 0, 0));
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 4), pMat);
      tip.rotation.z = -Math.PI * 0.5;
      tip.rotation.x = Math.PI * 0.25;
      tip.position.set(1.58, 0, 0);
      plank.add(tip);
      signGroup.add(plank);
    }
    layer07_wallsDecor.add(enableShadows(signGroup));
  }

  // ===========================================================================
  // LAYER 08 — ALL 14 TOWN BUILDINGS & LANDMARKS
  // ===========================================================================
  function findBuilding(id) {
    return BUILDINGS.find((b) => b.id === id);
  }

  function registerBuildingGroup(b, group, { clickable = true } = {}) {
    group.name = `building_${b.id}`;
    group.userData = { buildingId: b.id, id: b.id, building: b };
    group.traverse((child) => {
      if (child.isMesh) {
        child.userData.buildingId = b.id;
        child.userData.id = b.id;
        child.userData.building = b;
        if (clickable && !child.userData.noRaycast) {
          clickableBuildingMeshes.push(child);
        }
      }
    });
    layer08_buildings.add(group);
  }

  // 1. TOWNHALL — Grand lilac-slate roof, clock tower with golden clock face, columns, royal pennant
  function buildTownhall(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    const wallMat = makeWallMat(b.wall);
    const roofMat = makeRoofMat(b.roof);

    // Raised stone podium & grand South steps toward doorZ=68 (local z = +14)
    g.add(makeBox(27.5, 1.3, 15.5, sharedStoneMat, 0, 0.45, 0.8));
    for (let s = 0; s < 3; s++) {
      g.add(makeBox(10.5 + s * 1.4, 0.36, 1.4, capStoneMat, 0, 0.9 - s * 0.34, 8.8 + s * 1.05));
    }

    // Main hall body
    const hall = createTimberHall({ w: 25.0, h: 7.4, d: 12.6, wallMat, plinthH: 1.2 });
    hall.position.set(0, 0.9, 0.4);
    g.add(hall);

    const mainRoof = createPitchedRoof({ w: 25.0, d: 12.6, h: 5.2, overhang: 1.3, roofMat, wallMat, ridgeAxis: 'x' });
    mainRoof.position.set(0, 8.2, 0.4);
    g.add(mainRoof);

    // Twin dormer windows on main roof
    addDormer(g, { x: -7.8, y: 9.2, z: 4.5, roofMat, wallMat });
    addDormer(g, { x: 7.8, y: 9.2, z: 4.5, roofMat, wallMat });

    // Front projecting portico wing & 4 classical stone columns
    const wing = createTimberHall({ w: 9.6, h: 7.8, d: 4.2, wallMat, plinthH: 1.2 });
    wing.position.set(0, 0.9, 5.8);
    g.add(wing);

    const porticoRoof = createPitchedRoof({ w: 9.8, d: 5.8, h: 3.4, overhang: 0.95, roofMat, wallMat, ridgeAxis: 'z' });
    porticoRoof.position.set(0, 8.6, 6.9);
    g.add(porticoRoof);

    for (const cx of [-3.9, -1.55, 1.55, 3.9]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 6.6, 12), capStoneMat);
      col.position.set(cx, 4.4, 9.2);
      g.add(col);
      g.add(makeBox(1.0, 0.35, 1.0, sharedStoneMat, cx, 1.18, 9.2));
      g.add(makeBox(1.0, 0.35, 1.0, sharedStoneMat, cx, 7.82, 9.2));
    }

    // Grand double oak doors & symmetric windows
    addWoodenDoor(g, { x: 0, y: 1.05, z: 7.9, w: 2.8, h: 3.7, arched: true });
    for (const wx of [-9.2, -5.8, 5.8, 9.2]) {
      addWindow(g, { x: wx, y: 4.5, z: 6.72, w: 1.75, h: 2.4, shutterHex: 0x6b5178, flowerBox: true });
    }
    // Side windows
    for (const sx of [-1, 1]) {
      addWindow(g, { x: sx * 12.52, y: 4.5, z: 0.4, rotY: sx * Math.PI * 0.5, w: 1.7, h: 2.2 });
    }

    // Central Clock Tower rising above roof ridge
    const tower = new THREE.Group();
    tower.position.set(0, 10.5, -0.4);
    tower.add(makeBox(5.6, 7.6, 5.6, wallMat, 0, 3.8, 0));
    // Corner stone quoins on tower
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        tower.add(makeBox(0.55, 7.7, 0.55, sharedStoneMat, sx * 2.65, 3.85, sz * 2.65));
      }
    }
    tower.add(makeBox(6.3, 0.45, 6.3, timberMat, 0, 7.65, 0));

    // Steep witch-hat lilac spire
    const spire = new THREE.Mesh(new THREE.ConeGeometry(4.4, 7.2, 8), roofMat);
    spire.position.y = 11.35;
    spire.rotation.y = Math.PI / 8;
    tower.add(spire);

    // Golden spire pole & waving royal pennant flag
    const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.4, 8), brassMat);
    flagPole.position.y = 16.2;
    tower.add(flagPole);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), brassMat);
    orb.position.y = 17.95;
    tower.add(orb);

    const royalTex = makeStripeCanvasTex('#7c4d9c', '#f5c64c', 6);
    const royalFlag = createWavingFlag({ w: 3.4, h: 1.35, tex: royalTex, pennant: true, amp: 0.34, speed: 3.8 });
    royalFlag.position.set(0.08, 17.15, 0);
    tower.add(royalFlag);

    // Golden Clock Face on South (+Z) side of tower
    const clockGroup = new THREE.Group();
    clockGroup.position.set(0, 4.4, 2.86);
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.2, 10, 24), brassMat);
    clockGroup.add(bezel);
    const dialMat = new THREE.MeshStandardMaterial({ color: 0xfdf5dc, roughness: 0.5 });
    const dial = new THREE.Mesh(new THREE.CircleGeometry(1.58, 24), dialMat);
    dial.position.z = 0.03;
    clockGroup.add(dial);
    // Register soft golden clock glow for layer09
    windowAnchors.push({ mesh: dial, w: 2.5, h: 2.5, color: 0xffe08a, dayOpacity: 0.15, nightOpacity: 0.78, isCircle: true });

    // 12 golden hour ticks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const tick = makeBox(0.11, 0.26, 0.08, brassMat, Math.sin(a) * 1.26, Math.cos(a) * 1.26, 0.08);
      tick.rotation.z = -a;
      clockGroup.add(tick);
    }

    clockHourHand = new THREE.Group();
    clockHourHand.position.z = 0.12;
    clockHourHand.add(makeBox(0.14, 0.9, 0.06, ironMat, 0, 0.36, 0));
    clockGroup.add(clockHourHand);

    clockMinuteHand = new THREE.Group();
    clockMinuteHand.position.z = 0.15;
    clockMinuteHand.add(makeBox(0.1, 1.28, 0.06, ironMat, 0, 0.54, 0));
    clockGroup.add(clockMinuteHand);

    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), brassMat);
    pin.position.z = 0.18;
    clockGroup.add(pin);

    tower.add(clockGroup);
    g.add(tower);

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 2. FOUNTAIN — Realistic tiered carved fountain with smooth parabolic TubeGeometry streams, shimmering bell overflow sheet, 64 mist droplets & concentric basin ripples
  function buildFountain(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);

    // Procedural flowing water & overflow bell textures
    function makeWaterStreamTex() {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 64;
      const ctx = c.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0, 'rgba(130, 226, 250, 0.72)');
      grad.addColorStop(0.5, 'rgba(235, 252, 255, 0.96)');
      grad.addColorStop(1, 'rgba(120, 218, 246, 0.72)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 64);
      for (let i = 0; i < 28; i++) {
        const sx = (i * 19) % 128;
        const sy = (i * 23) % 58;
        const sw = 10 + (i % 4) * 7;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.68)' : 'rgba(92,198,232,0.38)';
        ctx.fillRect(sx, sy, sw, 4);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 1);
      return tex;
    }

    function makeOverflowBellTex() {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');
      const bg = ctx.createLinearGradient(0, 0, 0, 128);
      bg.addColorStop(0.0, 'rgba(232,252,255,0.92)');
      bg.addColorStop(0.22, 'rgba(120,218,244,0.68)');
      bg.addColorStop(0.75, 'rgba(96,204,236,0.52)');
      bg.addColorStop(1.0, 'rgba(242,253,255,0.95)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 256, 128);
      for (let i = 0; i < 40; i++) {
        const vx = (i * 17) % 256;
        const vy = (i * 31) % 128;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.48)' : 'rgba(175,242,255,0.30)';
        ctx.fillRect(vx, vy, 3, 28 + (i % 3) * 14);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2, 1);
      return tex;
    }

    fountainFlowTex = makeWaterStreamTex();
    fountainBellTex = makeOverflowBellTex();

    // Outer stepped cobble rim & coping ring
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.45, 0.45, 24), sharedStoneMat);
    plinth.position.y = 0.15;
    g.add(plinth);

    const basinFloor = new THREE.Mesh(new THREE.CylinderGeometry(5.32, 5.42, 0.55, 24), darkStoneMat);
    basinFloor.position.y = 0.35;
    g.add(basinFloor);

    // Outer stone wall ring built from 16 curved coping segments
    const segs = 16;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const rx = Math.cos(a) * 5.45;
      const rz = Math.sin(a) * 5.45;
      const seg = makeBox(2.28, 1.15, 0.72, i % 2 === 0 ? sharedStoneMat : capStoneMat, rx, 0.65, rz);
      seg.rotation.y = -a + Math.PI * 0.5;
      g.add(seg);
      const cap = makeBox(2.34, 0.22, 0.88, capStoneMat, rx, 1.28, rz);
      cap.rotation.y = -a + Math.PI * 0.5;
      g.add(cap);
    }

    // Lower shimmering crystal turquoise water disc
    const lowerWaterMat = new THREE.MeshStandardMaterial({
      color: 0x52bee0,
      roughness: 0.12,
      metalness: 0.18,
      transparent: true,
      opacity: 0.86,
    });
    const lowerWater = new THREE.Mesh(new THREE.CylinderGeometry(5.12, 5.12, 0.14, 28), lowerWaterMat);
    lowerWater.position.y = 1.02;
    g.add(lowerWater);

    // Tiered central carved stone pedestal
    const col1 = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.48, 2.2, 16), capStoneMat);
    col1.position.y = 1.6;
    g.add(col1);

    const midBowl = new THREE.Mesh(new THREE.CylinderGeometry(2.48, 1.18, 0.74, 20), sharedStoneMat);
    midBowl.position.y = 2.75;
    g.add(midBowl);
    const midLip = new THREE.Mesh(new THREE.TorusGeometry(2.42, 0.14, 8, 28), capStoneMat);
    midLip.rotation.x = Math.PI * 0.5;
    midLip.position.y = 3.06;
    g.add(midLip);

    const midWater = new THREE.Mesh(new THREE.CylinderGeometry(2.26, 2.26, 0.1, 20), lowerWaterMat);
    midWater.position.y = 3.08;
    g.add(midWater);

    const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.78, 1.5, 12), capStoneMat);
    col2.position.y = 3.75;
    g.add(col2);

    const topSpout = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), sharedStoneMat);
    topSpout.position.y = 4.62;
    g.add(topSpout);
    const brassFinial = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 8), brassMat);
    brassFinial.position.y = 5.18;
    g.add(brassFinial);

    // 1. Shimmering Bell-Shaped Overflow Water Sheet spilling gracefully from mid-bowl rim to lower basin
    const bellPts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const r = 2.34 + 0.78 * Math.pow(t, 0.72);
      const y = 3.06 - 2.02 * (t * t * 0.65 + t * 0.35);
      bellPts.push(new THREE.Vector2(r, y));
    }
    const bellGeo = new THREE.LatheGeometry(bellPts, 32);
    const bellMat = new THREE.MeshStandardMaterial({
      color: 0xc2f2ff,
      map: fountainBellTex || null,
      roughness: 0.08,
      metalness: 0.12,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    fountainBellMesh = new THREE.Mesh(bellGeo, bellMat);
    fountainBellMesh.userData.noRaycast = true;
    g.add(fountainBellMesh);

    // 2. Smooth Curved Parabolic Water-Jet Streams (TubeGeometry with animated flowing foam/opacity!)
    const streamMat = new THREE.MeshStandardMaterial({
      color: 0xe2fbff,
      map: fountainFlowTex || null,
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    });
    const streamCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    fountainStreamMat = streamMat;
    fountainStreamCoreMat = streamCoreMat;

    const numArcs = 8;
    for (let i = 0; i < numArcs; i++) {
      const aTop = (i / numArcs) * Math.PI * 2;
      const aMid = aTop + Math.PI / numArcs;

      // Upper spout -> mid bowl smooth parabola
      const p0t = new THREE.Vector3(Math.cos(aTop) * 0.24, 4.78, Math.sin(aTop) * 0.24);
      const pMt = new THREE.Vector3(Math.cos(aTop) * 1.12, 6.28, Math.sin(aTop) * 1.12);
      const p1t = new THREE.Vector3(Math.cos(aTop) * 1.92, 3.06, Math.sin(aTop) * 1.92);
      const topCurve = new THREE.QuadraticBezierCurve3(p0t, pMt, p1t);
      const topTube = new THREE.Mesh(new THREE.TubeGeometry(topCurve, 18, 0.085, 7, false), streamMat);
      topTube.userData.noRaycast = true;
      g.add(topTube);
      const topCore = new THREE.Mesh(new THREE.TubeGeometry(topCurve, 16, 0.036, 5, false), streamCoreMat);
      topCore.userData.noRaycast = true;
      g.add(topCore);
      fountainStreams.push({ mesh: topTube, core: topCore, phase: i * 0.78 });

      // Mid bowl rim -> lower basin smooth parabolic jet
      const p0m = new THREE.Vector3(Math.cos(aMid) * 2.24, 3.06, Math.sin(aMid) * 2.24);
      const pMm = new THREE.Vector3(Math.cos(aMid) * 3.45, 4.22, Math.sin(aMid) * 3.45);
      const p1m = new THREE.Vector3(Math.cos(aMid) * 4.46, 1.06, Math.sin(aMid) * 4.46);
      const midCurve = new THREE.QuadraticBezierCurve3(p0m, pMm, p1m);
      const midTube = new THREE.Mesh(new THREE.TubeGeometry(midCurve, 18, 0.095, 7, false), streamMat);
      midTube.userData.noRaycast = true;
      g.add(midTube);
      const midCore = new THREE.Mesh(new THREE.TubeGeometry(midCurve, 16, 0.04, 5, false), streamCoreMat);
      midCore.userData.noRaycast = true;
      g.add(midCore);
      fountainStreams.push({ mesh: midTube, core: midCore, phase: i * 0.78 + 0.35 });
    }

    // 3. 64 Fine Mist / Droplet Particles sparkling along arcs & splashing at impact rims!
    const dropMat = new THREE.MeshBasicMaterial({
      color: 0xeefcff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const dropGeo = new THREE.SphereGeometry(0.082, 5, 4);

    // 32 arc-following fine mist droplets (2 per jet × 16 jets) + 32 splash/mist droplets -> 1 InstancedMesh!
    for (let i = 0; i < numArcs; i++) {
      const aTop = (i / numArcs) * Math.PI * 2;
      const aMid = aTop + Math.PI / numArcs;
      for (let k = 0; k < 2; k++) {
        fountainJets.push({
          kind: 'arc',
          angle: aTop,
          r0: 0.24, r1: 1.92,
          y0: 4.78, yPeak: 5.75, y1: 3.08,
          phase: k * 0.5 + i * 0.11,
          speed: 1.45,
          jitter: (k === 0 ? 0.08 : -0.08),
        });
      }
      for (let k = 0; k < 2; k++) {
        fountainJets.push({
          kind: 'arc',
          angle: aMid,
          r0: 2.24, r1: 4.46,
          y0: 3.06, yPeak: 3.75, y1: 1.08,
          phase: k * 0.5 + i * 0.13,
          speed: 1.28,
          jitter: (k === 0 ? -0.1 : 0.1),
        });
      }
    }
    // 32 rising/fading fine splash & mist droplets around overflow bell & basin impacts!
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2 + randRange(-0.08, 0.08);
      const isOuter = i % 2 === 0;
      fountainJets.push({
        kind: 'mist',
        angle: ang,
        baseR: isOuter ? 4.42 : 3.08,
        driftR: randRange(0.18, 0.55),
        baseY: 1.08,
        hopH: randRange(0.32, 0.88),
        phase: rand(),
        speed: randRange(1.1, 1.9),
      });
    }
    fountainJetsInst = new THREE.InstancedMesh(dropGeo, dropMat, fountainJets.length);
    fountainJetsInst.castShadow = false;
    fountainJetsInst.receiveShadow = false;
    fountainJetsInst.userData.noRaycast = true;
    fountainJetsInst.userData.noBatch = true;
    fountainJetsInst.userData.noFreeze = true;
    fountainJetsInst.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 3.0, 0), 6.5);
    fountainJetsInst.frustumCulled = true;
    g.add(fountainJetsInst);

    // 4. Animated Concentric Basin Ripple Rings (lower basin & mid bowl!)
    const rippleGeo = new THREE.RingGeometry(0.92, 1.0, 28);
    rippleGeo.rotateX(-Math.PI * 0.5);
    for (let i = 0; i < 4; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xeafcff,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const rm = new THREE.Mesh(rippleGeo, rMat);
      rm.position.y = 1.115;
      rm.userData.noRaycast = true;
      g.add(rm);
      fountainRipples.push({ mesh: rm, mat: rMat, minR: 3.05, maxR: 5.05, phase: i * 0.25, speed: 0.36 });
    }
    for (let i = 0; i < 2; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      });
      const rm = new THREE.Mesh(rippleGeo, rMat);
      rm.position.y = 3.165;
      rm.userData.noRaycast = true;
      g.add(rm);
      fountainRipples.push({ mesh: rm, mat: rMat, minR: 1.0, maxR: 2.24, phase: i * 0.5, speed: 0.48 });
    }

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 3. WHEEL — Compact proportional (0.50x) standalone Prize Wheel on octagonal stone-and-timber dais (facing +Z)
  function buildWheel(b) {
    const S = 0.50;
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    const wheelAssembly = new THREE.Group();
    wheelAssembly.scale.setScalar(S);
    g.add(wheelAssembly);

    // Low octagonal stone-and-timber dais grounded below y=0
    const stoneStep = new THREE.Mesh(new THREE.CylinderGeometry(4.15, 4.45, 0.56, 8), sharedStoneMat);
    stoneStep.rotation.y = Math.PI / 8;
    stoneStep.position.y = 0.08;
    wheelAssembly.add(stoneStep);

    const timberDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.65, 0.28, 8), warmWoodMat);
    timberDeck.rotation.y = Math.PI / 8;
    timberDeck.position.y = 0.5;
    wheelAssembly.add(timberDeck);

    const brassTrimRing = new THREE.Mesh(new THREE.CylinderGeometry(3.52, 3.52, 0.08, 8), brassMat);
    brassTrimRing.rotation.y = Math.PI / 8;
    brassTrimRing.position.y = 0.62;
    wheelAssembly.add(brassTrimRing);

    const wheelY = 4.35;
    const wheelRadius = 3.05;

    // Carved side-straddling A-frame oak stanchions (leaves front +Z face 100% unobstructed!)
    for (const sx of [-1, 1]) {
      const sideX = sx * 3.55;
      wheelAssembly.add(makeBox(0.75, 0.36, 0.75, darkStoneMat, sideX, 0.7, -1.55));
      wheelAssembly.add(makeBox(0.75, 0.36, 0.75, darkStoneMat, sideX, 0.7, 1.55));

      const legLen = Math.hypot(wheelY - 0.68, 1.55);
      const legTilt = Math.atan2(1.55, wheelY - 0.68);

      const frontLeg = makeBox(0.32, legLen, 0.32, timberMat, sideX, (wheelY + 0.68) * 0.5, 0.775);
      frontLeg.rotation.x = -legTilt;
      wheelAssembly.add(frontLeg);

      const backLeg = makeBox(0.32, legLen, 0.32, timberMat, sideX, (wheelY + 0.68) * 0.5, -0.775);
      backLeg.rotation.x = legTilt;
      wheelAssembly.add(backLeg);

      wheelAssembly.add(makeBox(0.24, 0.24, 1.9, warmWoodMat, sideX, 2.05, 0));

      wheelAssembly.add(makeBox(0.54, 0.68, 0.62, timberMat, sideX, wheelY, 0));
      const bearing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 12), brassMat);
      bearing.rotation.z = Math.PI * 0.5;
      bearing.position.set(sideX, wheelY, 0);
      wheelAssembly.add(bearing);
    }

    wheelAssembly.add(makeBox(7.2, 0.26, 0.26, timberMat, 0, 1.65, -1.25));
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 7.6, 12), ironMat);
    axle.rotation.z = Math.PI * 0.5;
    axle.position.set(0, wheelY, 0);
    wheelAssembly.add(axle);

    const clapperArch = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius + 0.52, 0.095, 10, 36, Math.PI), brassMat);
    clapperArch.position.set(0, wheelY, 0.06);
    wheelAssembly.add(clapperArch);

    const bulbSocketMat = new THREE.MeshStandardMaterial({ color: 0xdfd8c8, roughness: 0.4, metalness: 0.2 });
    const archBulbCount = 11;
    for (let i = 1; i < archBulbCount; i++) {
      const a = (i / archBulbCount) * Math.PI;
      const bx = Math.cos(a) * (wheelRadius + 0.52);
      const by = wheelY + Math.sin(a) * (wheelRadius + 0.52);
      const bulbMesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), bulbSocketMat);
      bulbMesh.position.set(bx, by, 0.22);
      wheelAssembly.add(bulbMesh);
      smallBulbAnchors.push({
        x: b.x + bx * S,
        y: by * S,
        z: b.z + 0.22 * S,
        color: 0xffd778,
        size: 0.145 * S,
        haloScale: 1.05 * S,
        haloOp: 0.72,
      });
    }

    // Crisp 8-wedge colorful painted wooden wheel (r = 3.05, scaled 0.68x) facing +Z!
    wheelRotor = new THREE.Group();
    wheelRotor.position.set(0, wheelY, 0.06);

    const segments = 8;
    const sliceColors = [
      0xe05252, // Crimson Red
      0xf4c145, // Warm Gold
      0x4cb583, // Emerald Green
      0x4fa3e3, // Sky Blue
      0x9a64d1, // Royal Violet
      0xf08543, // Tangerine
      0xe86f95, // Rose Coral
      0x39b0b8, // Teal Mint
    ];
    const dTheta = (Math.PI * 2) / segments;

    for (let i = 0; i < segments; i++) {
      const a0 = i * dTheta;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      shape.absarc(0, 0, wheelRadius, a0, a0 + dTheta, false);
      shape.closePath();
      const segGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.26, bevelEnabled: false });
      const segMat = new THREE.MeshStandardMaterial({ color: sliceColors[i], roughness: 0.55 });
      const segMesh = new THREE.Mesh(segGeo, segMat);
      segMesh.position.z = -0.13;
      wheelRotor.add(segMesh);

      const spoke = makeBox(wheelRadius, 0.09, 0.08, brassMat, Math.cos(a0) * wheelRadius * 0.5, Math.sin(a0) * wheelRadius * 0.5, 0.15);
      spoke.rotation.z = a0;
      wheelRotor.add(spoke);
    }

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const pegR = wheelRadius - 0.14;
      const px = Math.cos(a) * pegR;
      const py = Math.sin(a) * pegR;
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.42, 8), brassMat);
      peg.rotation.x = Math.PI * 0.5;
      peg.position.set(px, py, 0.15);
      wheelRotor.add(peg);

      if (i % 2 === 0) {
        const rimBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), bulbSocketMat);
        rimBulb.position.set(Math.cos(a) * (wheelRadius + 0.02), Math.sin(a) * (wheelRadius + 0.02), 0.24);
        wheelRotor.add(rimBulb);
        smallBulbAnchors.push({
          x: b.x,
          y: wheelY * S,
          z: b.z + 0.3 * S,
          color: 0xffe49c,
          size: 0.125 * S,
          haloScale: 0.85 * S,
          haloOp: 0.65,
          followObj: rimBulb,
        });
      }
    }

    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius - 0.06, 0.12, 10, 36), timberMat);
    innerRim.position.z = 0.06;
    wheelRotor.add(innerRim);
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius + 0.04, 0.21, 12, 36), brassMat);
    wheelRotor.add(outerRim);

    const hubBacking = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.42, 16), timberMat);
    hubBacking.rotation.x = Math.PI * 0.5;
    hubBacking.position.z = 0.05;
    wheelRotor.add(hubBacking);

    const hubMedallion = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.48, 16), brassMat);
    hubMedallion.rotation.x = Math.PI * 0.5;
    hubMedallion.position.z = 0.08;
    wheelRotor.add(hubMedallion);

    const starShape = new THREE.Shape();
    const starPts = 8;
    for (let i = 0; i < starPts * 2; i++) {
      const r = i % 2 === 0 ? 0.5 : 0.23;
      const a = (i / (starPts * 2)) * Math.PI * 2;
      if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    starShape.closePath();
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: false });
    const starMat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, roughness: 0.28, metalness: 0.65 });
    const starMesh = new THREE.Mesh(starGeo, starMat);
    starMesh.position.z = 0.3;
    wheelRotor.add(starMesh);

    wheelAssembly.add(wheelRotor);

    wheelAssembly.add(makeBox(0.56, 0.58, 0.42, brassMat, 0, wheelY + wheelRadius + 0.58, 0.18));
    wheelClapper = new THREE.Group();
    wheelClapper.position.set(0, wheelY + wheelRadius + 0.42, 0.32);
    const pointerMat = new THREE.MeshStandardMaterial({ color: 0xd93f3f, roughness: 0.45, metalness: 0.18 });
    const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 4), pointerMat);
    pointer.rotation.x = Math.PI;
    pointer.position.y = -0.32;
    wheelClapper.add(pointer);
    const ptrCap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), brassMat);
    wheelClapper.add(ptrCap);
    wheelAssembly.add(wheelClapper);

    // One clean warm ground pool centered under the compact prize wheel
    streetLampAnchors.push({ x: b.x, bulbY: wheelY * S, z: b.z + 1.2 * S, groundY: 0.06, color: 0xffd175, radius: 6.2 * S });

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 4. QUESTBOARD — Wooden gabled Günlük Görevler notice board with pinned notes & swinging lantern
  function buildQuestboard(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    const roofMat = makeRoofMat(b.roof);

    // Stone footings & heavy twin oak posts
    for (const sx of [-2.85, 2.85]) {
      g.add(makeBox(0.95, 0.55, 0.95, sharedStoneMat, sx, 0.2, 0));
      g.add(makeBox(0.46, 5.2, 0.46, timberMat, sx, 2.75, 0));
      // Angled knee braces
      const brace = makeBox(0.24, 1.35, 0.24, timberMat, sx * 0.76, 4.45, 0);
      brace.rotation.z = sx > 0 ? 0.65 : -0.65;
      g.add(brace);
    }

    // Pitched shingle canopy overhang
    const canopy = createPitchedRoof({
      w: 6.8,
      d: 2.6,
      h: 1.55,
      overhang: 0.65,
      roofMat,
      wallMat: warmWoodMat,
      ridgeAxis: 'x',
    });
    canopy.position.set(0, 5.15, 0);
    g.add(canopy);

    // Framed cork/wood notice board
    g.add(makeBox(5.4, 3.1, 0.32, warmWoodMat, 0, 3.1, 0));
    g.add(makeBox(5.7, 0.24, 0.44, timberMat, 0, 4.68, 0));
    g.add(makeBox(5.7, 0.24, 0.44, timberMat, 0, 1.52, 0));

    // Pinned parchment notes, scrolls & wax seals on South (+Z) face (and a couple on back)
    const parchmentPalette = [0xfbf2dc, 0xf5e5c4, 0xfff8ea, 0xeed9b3, 0xe3eef5];
    const pinColors = [0xd94545, 0xe3b44c, 0x4b87c7];
    const notes = [
      [-1.85, 3.65, 0.85, 1.05, 0.08],
      [-0.75, 3.8, 0.95, 0.78, -0.06],
      [0.45, 3.6, 1.05, 1.15, 0.04],
      [1.75, 3.75, 0.88, 0.96, -0.11],
      [-1.55, 2.35, 1.1, 0.85, -0.05],
      [-0.2, 2.4, 0.82, 0.95, 0.09],
      [1.15, 2.3, 1.15, 0.82, -0.04],
      [2.1, 2.5, 0.65, 0.75, 0.12],
    ];
    notes.forEach(([nx, ny, nw, nh, rot], idx) => {
      const pMat = new THREE.MeshStandardMaterial({ color: parchmentPalette[idx % parchmentPalette.length], roughness: 0.88 });
      const note = makeBox(nw, nh, 0.04, pMat, nx, ny, 0.19);
      note.rotation.z = rot;
      g.add(note);

      const pinMat = new THREE.MeshStandardMaterial({ color: pinColors[idx % pinColors.length], roughness: 0.4 });
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), pinMat);
      pin.position.set(nx, ny + nh * 0.36, 0.23);
      g.add(pin);
    });

    // Small wooden step stool & scroll basket at base
    g.add(makeBox(1.5, 0.42, 0.8, warmWoodMat, -1.3, 0.21, 0.95));
    const basket = createBarrel(0.68);
    basket.position.set(2.15, 0, 0.78);
    g.add(basket);
    const scrollMat = new THREE.MeshStandardMaterial({ color: 0xf9efd8, roughness: 0.8 });
    for (const off of [-0.1, 0.12]) {
      const scr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.95, 8), scrollMat);
      scr.position.set(2.15 + off, 0.72, 0.78);
      scr.rotation.z = off * 1.4;
      g.add(scr);
    }

    // Iron bracket & Swinging Hanging Lantern on right post
    g.add(makeBox(0.95, 0.1, 0.1, ironMat, 3.35, 4.45, 0.35));
    swingingLanternPivot = new THREE.Group();
    swingingLanternPivot.position.set(3.75, 4.42, 0.35);

    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.45, 6), ironMat);
    chain.position.y = -0.22;
    swingingLanternPivot.add(chain);

    const lCap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 6), ironMat);
    lCap.position.y = -0.5;
    swingingLanternPivot.add(lCap);

    const lBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.38, 6), darkGlassMat);
    lBody.position.y = -0.74;
    swingingLanternPivot.add(lBody);
    g.add(swingingLanternPivot);

    // Register lantern glow in layer09 (we also store reference so its glow sways with the lantern!)
    swingingLanternLightTarget = lBody;
    streetLampAnchors.push({
      x: b.x + 3.75,
      bulbY: 3.68,
      z: b.z + 0.35,
      groundY: 0.04,
      color: 0xffc668,
      radius: 4.8,
      followObj: lBody,
    });

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 5. HOMESTEAD — Merged L-Shaped Tiny Glade Manor & Farmhouse (Stepped-gable golden-cream wing + half-timbered cottage wing!)
  function buildHomestead(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    const wallMat = makeWallMat(b.wall);
    const warmCreamMat = new THREE.MeshStandardMaterial({ color: 0xf0deb6, roughness: 0.88 });
    const roofMat = makeRoofMat(b.roof);
    const mossyRoofMat = new THREE.MeshStandardMaterial({ color: 0x9c5b4c, roughness: 0.82 });

    // --- Wing A (West): Widened Stepped-Gable Manor Wing (spans x: 20.0..68.0 flush with 48.2u Farm Pad!) ---
    const wingAW = 17.6;
    const wingAD = 16.6;
    const wingAX = -15.2;
    const wingAZ = 1.4;
    const wingAH = 7.6;

    const wingA = new THREE.Group();
    wingA.position.set(wingAX, 0, wingAZ);

    // Tall textured limestone/sandstone plinth sunk underground
    wingA.add(makeBox(wingAW + 0.55, 2.35, wingAD + 0.55, limestoneC, 0, 0.92, 0));
    wingA.add(makeBox(wingAW, wingAH - 1.8, wingAD, warmCreamMat, 0, 2.0 + (wingAH - 1.8) * 0.5, 0));

    // Individual protruding limestone corner quoins up both front corners!
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        for (let q = 0; q < 7; q++) {
          const qw = q % 2 === 0 ? 1.15 : 0.78;
          const qd = q % 2 === 0 ? 0.78 : 1.15;
          wingA.add(makeBox(qw, 0.92, qd, brickPalette[q % 3], sx * (wingAW * 0.5 - 0.14), 0.5 + q * 1.0, sz * (wingAD * 0.5 - 0.14)));
        }
      }
    }

    // Steep pitched mossy terracotta roof along Z-axis (gable faces South +Z toward camera & farm!)
    const wingARoof = createPitchedRoof({
      w: wingAW,
      d: wingAD,
      h: 5.4,
      overhang: 0.5,
      roofMat: mossyRoofMat,
      wallMat: warmCreamMat,
      ridgeAxis: 'z',
    });
    wingARoof.position.set(0, wingAH - 0.05, 0);
    wingA.add(wingARoof);

    // Iconic Tiny Glade Crow-Stepped Gable Parapet Wall crowning the South (+Z) facade (Screenshot 1!)
    const stepBaseY = wingAH - 0.1;
    const stepsCount = 5;
    const frontZ = wingAD * 0.5 + 0.15;
    for (let s = 0; s < stepsCount; s++) {
      const frac = s / (stepsCount - 1);
      const sw = wingAW + 0.5 - frac * (wingAW - 1.6);
      const sh = 1.25;
      const sy = stepBaseY + s * 1.12;
      wingA.add(makeBox(sw, sh, 0.76, s % 2 === 0 ? warmCreamMat : limestoneA, 0, sy + sh * 0.45, frontZ));
      // Warm sandstone coping cap on every stair step
      wingA.add(makeBox(sw + 0.34, 0.22, 0.98, sandstoneWarm, 0, sy + sh, frontZ));
    }
    // Cute tiny limestone finial crowning the top step
    wingA.add(makeBox(1.15, 0.75, 1.05, limestoneA, 0, stepBaseY + stepsCount * 1.12 + 0.25, frontZ));
    const finialCap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.9, 4), sandstoneWarm);
    finialCap.rotation.y = Math.PI * 0.25;
    finialCap.position.set(0, stepBaseY + stepsCount * 1.12 + 1.05, frontZ);
    wingA.add(finialCap);

    // Arched Studded Wooden Oak Door with carved limestone voussoir arch surround!
    const archDoor = new THREE.Group();
    archDoor.position.set(0, 0, wingAD * 0.5 + 0.28);
    // Stone threshold step
    archDoor.add(makeBox(4.0, 0.36, 1.2, limestoneC, 0, 0.18, 0.42));
    // Lower door jambs
    for (const sx of [-1.45, 1.45]) {
      archDoor.add(makeBox(0.68, 2.7, 0.65, limestoneA, sx, 1.5, 0.1));
    }
    // Curved limestone voussoir arch stones around top
    for (let v = 0; v < 7; v++) {
      const a = (v / 6) * Math.PI;
      const vx = Math.cos(a) * 1.45;
      const vy = 2.75 + Math.sin(a) * 1.35;
      const vous = makeBox(0.62, 0.48, 0.7, v % 2 === 0 ? sandstoneWarm : limestoneA, vx, vy, 0.12);
      vous.rotation.z = a - Math.PI * 0.5;
      archDoor.add(vous);
    }
    // Deep recessed studded oak arched door panel
    const doorRec = makeBox(2.3, 2.65, 0.22, doorWoodMat, 0, 1.55, 0.04);
    const doorTop = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.22, 16, 1, false, 0, Math.PI), doorWoodMat);
    doorTop.rotation.x = Math.PI * 0.5;
    doorTop.rotation.z = Math.PI * 0.5;
    doorTop.position.set(0, 2.84, 0.04);
    archDoor.add(doorRec, doorTop);
    // Iron hinge straps & metallic door studs!
    for (const hy of [1.1, 2.25]) {
      archDoor.add(makeBox(2.15, 0.12, 0.08, ironMat, 0, hy, 0.18));
    }
    for (const sy of [0.85, 1.65, 2.5]) {
      for (const sx of [-0.72, 0, 0.72]) {
        const stud = new THREE.Mesh(new THREE.SphereGeometry(0.065, 6, 5), ironMat);
        stud.position.set(sx, sy, 0.18);
        archDoor.add(stud);
      }
    }
    const ringHandle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.04, 6, 12), brassMat);
    ringHandle.position.set(0.62, 1.55, 0.24);
    archDoor.add(ringHandle);
    wingA.add(archDoor);

    // Hanging Green & Gold Woven Banner Flag suspended on stepped-gable wing!
    const bannerMount = new THREE.Group();
    bannerMount.position.set(3.45, 7.6, wingAD * 0.5 + 0.65);
    bannerMount.add(makeBox(0.16, 0.16, 1.15, ironMat, 0, 0, -0.45));
    bannerMount.add(makeBox(1.9, 0.12, 0.12, brassMat, 0, 0, 0.08));
    const greenGoldTex = makeStripeCanvasTex('#2e6f45', '#d9b44a', 5);
    const bGeo = new THREE.PlaneGeometry(1.65, 3.6, 6, 14);
    const bPos = bGeo.attributes.position;
    for (let i = 0; i < bPos.count; i++) {
      const py = bPos.getY(i);
      const px = bPos.getX(i);
      // Swallowtail notch at bottom
      const v = (1.8 - py) / 3.6;
      if (v > 0.78) {
        const notch = (1 - Math.abs(px) / 0.825) * 0.58 * ((v - 0.78) / 0.22);
        bPos.setY(i, py + notch);
      }
    }
    bGeo.computeVertexNormals();
    const hBanner = new THREE.Mesh(
      bGeo,
      new THREE.MeshStandardMaterial({ map: greenGoldTex, roughness: 0.78, side: THREE.DoubleSide })
    );
    hBanner.position.set(0, -1.82, 0.08);
    bannerMount.add(hBanner);
    clothAnimations.push({
      geo: bGeo,
      basePos: new Float32Array(bPos.array),
      span: 3.6,
      mode: 'hangingBanner',
      amp: 0.22,
      speed: 2.5,
      phase: rand() * 6.28,
    });
    wingA.add(bannerMount);

    // Tiny leaded gable windows & flower boxes
    addWindow(wingA, { x: -3.2, y: 5.1, z: wingAD * 0.5 + 0.04, w: 1.45, h: 1.85, shutterHex: 0x3b6e49, flowerBox: true });
    addWindow(wingA, { x: 0, y: 8.85, z: frontZ + 0.38, w: 1.25, h: 1.55, glowColor: 0xffd584 });
    // Tiny leaded dormer window peeking out of East roof slope
    addDormer(wingA, { x: 4.1, y: 8.3, z: 2.8, rotY: Math.PI * 0.5, roofMat: mossyRoofMat, wallMat: warmCreamMat });
    addWindow(wingA, { x: -wingAW * 0.5 - 0.04, y: 4.8, z: 1.4, rotY: -Math.PI * 0.5, w: 1.55, h: 1.8, shutterHex: 0x3b6e49, flowerBox: true });

    // Rich climbing ivy vines with subtle rose/pink blossoms draped across stone base & gable!
    addClimbingIvy(wingA, { x: -4.2, y: 0.15, z: wingAD * 0.5 + 0.36, width: 2.4, height: 6.2, side: 1, blossoms: true });
    addClimbingIvy(wingA, { x: 4.5, y: 0.15, z: wingAD * 0.5 + 0.34, width: 1.8, height: 3.8, side: 1, blossoms: true });
    addClimbingIvy(wingA, { x: -wingAW * 0.5 - 0.32, y: 0.2, z: -2.2, width: 3.2, height: 5.5, rotY: -Math.PI * 0.5, side: 1, blossoms: true });
    g.add(wingA);

    // --- Wing B (East): Widened Half-Timbered Upper Cottage Wing flush with Farm's right edge (x = 68.0)! ---
    const wingBW = 29.2;
    const wingBD = 11.4;
    const wingB = createTimberHall({ w: wingBW, h: 6.4, d: wingBD, wallMat, plinthH: 1.15 });
    wingB.position.set(9.2, 0, -2.4);
    g.add(wingB);

    // Slightly overhanging half-timbered jetty upper floor with diagonal oak X-braces
    const jetty = makeBox(wingBW + 0.65, 3.2, wingBD + 0.65, warmCreamMat, 9.2, 4.8, -2.4);
    g.add(jetty);
    for (let bx = -4.6; bx <= 22.8; bx += 3.4) {
      g.add(makeBox(0.24, 3.2, 0.22, timberMat, bx, 4.8, 3.62));
      if (bx < 20.0) {
        const brace = makeBox(0.18, 3.6, 0.18, timberMat, bx + 1.7, 4.8, 3.64);
        brace.rotation.z = 0.72;
        g.add(brace);
      }
    }
    const wingBRoof = createPitchedRoof({ w: wingBW + 0.6, d: wingBD + 0.6, h: 4.8, overhang: 1.2, roofMat, wallMat: warmCreamMat, ridgeAxis: 'x' });
    wingBRoof.position.set(9.2, 6.4, -2.4);
    g.add(wingBRoof);

    // Leaded dormers & flower-box windows facing the L-courtyard & shifted 50-plot farm!
    addDormer(g, { x: 4.2, y: 7.4, z: 0.8, roofMat, wallMat: warmCreamMat });
    addDormer(g, { x: 15.8, y: 7.4, z: 0.8, roofMat, wallMat: warmCreamMat });
    addWindow(g, { x: 1.8, y: 4.8, z: 3.68, w: 1.6, h: 1.65, shutterHex: 0x5c7d4d, flowerBox: true });
    addWindow(g, { x: 9.8, y: 4.8, z: 3.68, w: 1.6, h: 1.65, shutterHex: 0x5c7d4d, flowerBox: true });
    addWindow(g, { x: 18.2, y: 4.8, z: 3.68, w: 1.6, h: 1.65, shutterHex: 0x5c7d4d, flowerBox: true });
    addWoodenDoor(g, { x: 6.2, y: 0, z: 3.35, w: 1.9, h: 2.8 });
    addWindow(g, { x: 23.85, y: 4.7, z: -2.4, rotY: Math.PI * 0.5, w: 1.5, h: 1.65 });

    // Tall smoking stone chimney anchoring the L-junction!
    addChimney(g, b.x, b.z, { x: -1.8, y: 6.5, z: -4.2, w: 1.85, h: 5.2, d: 1.85, smoke: true });

    // Cozy courtyard stepping stones from door toward doorZ = 85 (local z = +13)
    const courtyardSteps = [
      [-7.6, 10.6, 2.3, 1.15, 0.04],
      [-5.6, 11.4, 1.9, 1.0, 0.14],
      [-3.1, 12.1, 1.8, 0.95, 0.06],
      [-0.4, 12.7, 1.8, 0.95, 0.0],
    ];
    for (const [sx, sz, sw, sd, rot] of courtyardSteps) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(sw * 0.5, sw * 0.55, 0.16, 10), capStoneMat);
      st.scale.set(1, 1, sd / sw);
      st.position.set(sx, 0.08, sz);
      st.rotation.y = rot;
      g.add(st);
    }

    // Inner L-courtyard rustic details: hay bale, oak barrels, stacked woodpile
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xdfc165, roughness: 0.92 });
    g.add(makeBox(1.85, 1.15, 1.3, hayMat, 11.4, 0.57, 3.8));
    const barrel1 = createBarrel(1.0);
    barrel1.position.set(1.6, 0, 3.6);
    const barrel2 = createBarrel(0.84);
    barrel2.position.set(2.7, 0, 3.85);
    g.add(barrel1, barrel2);
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4 - (row % 2); i++) {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 1.4, 7), warmWoodMat);
        log.rotation.z = Math.PI * 0.5;
        log.position.set(8.6 + (row % 2) * 0.08, 0.19 + row * 0.29, 3.55 + i * 0.28);
        g.add(log);
      }
    }

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 6. CABIN — Majestic Open-Interior Dragon-Sized Companion Sanctuary (köpek kulübesi tarzında, içi gözüken) + Large Open-Gated Walkable Grassy Yard!
  function buildCabin(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    const wallMat = makeWallMat(b.wall);
    const roofMat = makeRoofMat(b.roof);

    // Helper: Rustic carved wooden Dragon-Wing & Paw sanctuary crest sign
    function makeSanctuarySignTex() {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 320;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#4e3521';
      ctx.fillRect(0, 0, 320, 128);
      ctx.strokeStyle = '#e3b44c';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 304, 112);
      // Warm cream banner center
      ctx.fillStyle = '#f2dfb8';
      ctx.fillRect(18, 18, 284, 92);
      // Left paw emblem
      ctx.fillStyle = '#6e4a2b';
      ctx.beginPath();
      ctx.ellipse(58, 70, 16, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [px, py] of [[40, 50], [52, 40], [66, 40], [78, 50]]) {
        ctx.beginPath();
        ctx.ellipse(px, py, 6.5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Right mini golden wing icon
      ctx.fillStyle = '#c88c28';
      ctx.beginPath();
      ctx.moveTo(238, 78);
      ctx.quadraticCurveTo(252, 34, 286, 38);
      ctx.quadraticCurveTo(272, 58, 280, 68);
      ctx.quadraticCurveTo(260, 68, 252, 82);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#4a2e18';
      ctx.font = 'bold 26px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('YOLDAŞLAR', 158, 66);
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    // --- A. MAJESTIC WIDE-OPEN DOGHOUSE-STYLE COMPANION SANCTUARY (w: 11.5, d: 10.5, h: 7.2) ---
    // NO human cottage windows, NO chimney, NO closed door, NO hay bales!
    const kw = 11.5;
    const kd = 10.5;
    const eavesH = 4.1;
    const peakH = 7.2; // Total ridge height 7.2u!
    const archHalfW = 3.5; // 7.0u wide clear opening!
    const archSpringY = 1.5; // Semicircle r=3.5 above 1.5 -> peak EXACTLY 5.0u tall!
    const kZ = -0.9; // Front facade sits around local z = +4.35, opening cleanly into yard!

    const kennel = new THREE.Group();
    kennel.name = 'companion_sanctuary';
    kennel.position.set(0, 0, kZ);

    // Flared stepped stone foundation plinth under Left, Right & Rear walls (front arch floor stays open!)
    const warmFloorMat = new THREE.MeshStandardMaterial({ color: 0xb08456, roughness: 0.86 });
    const interiorWoodMat = new THREE.MeshStandardMaterial({ color: 0x7a5436, roughness: 0.88 });
    kennel.add(makeBox(kw + 1.1, 0.42, kd + 0.8, warmFloorMat, 0, 0.04, 0));
    kennel.add(makeBox(kw - 0.8, 0.14, kd - 0.6, warmWoodMat, 0, 0.22, -0.1));
    // Broad sloped stone threshold ramp inviting companions right inside!
    kennel.add(makeBox(archHalfW * 2 + 1.4, 0.28, 1.8, capStoneMat, 0, 0.1, kd * 0.5 + 0.65));

    // Flared exterior stone side/rear buttresses widening gently at ground level
    for (const sx of [-1, 1]) {
      // Side wall solid timber+plaster panel (thickness 0.85, leaving wide interior completely hollow!)
      kennel.add(makeBox(0.85, eavesH, kd - 0.4, wallMat, sx * (kw * 0.5 - 0.42), eavesH * 0.5, 0));
      kennel.add(makeBox(0.24, eavesH - 0.2, kd - 1.2, interiorWoodMat, sx * (kw * 0.5 - 0.86), eavesH * 0.5, 0));
      // Stone flared base skirt + sturdy tapered masonry corner buttresses
      kennel.add(makeBox(1.45, 1.15, kd + 0.75, limestoneC, sx * (kw * 0.5 - 0.1), 0.46, 0));
      for (const sz of [-1, 1]) {
        const buttress = makeBox(1.45, 2.5, 1.45, limestoneB, sx * (kw * 0.5 + 0.18), 1.15, sz * (kd * 0.5 - 0.15));
        buttress.rotation.z = sx * 0.12;
        kennel.add(buttress);
        // Dark oak vertical corner column rising up to flared eaves
        kennel.add(makeBox(0.55, eavesH + 0.25, 0.55, timberMat, sx * (kw * 0.5 + 0.08), eavesH * 0.5 + 0.1, sz * (kd * 0.5 + 0.08)));
        // Lower stone cap collar
        kennel.add(makeBox(1.65, 0.24, 1.65, sandstoneWarm, sx * (kw * 0.5 + 0.18), 2.38, sz * (kd * 0.5 - 0.15)));
      }
      // Subtle exterior diagonal timber X-brace on closed solid flank (no windows!)
      const b1 = makeBox(0.18, 2.8, 0.22, timberMat, sx * (kw * 0.5 + 0.08), 2.55, 0);
      b1.rotation.x = 0.72;
      const b2 = makeBox(0.18, 2.8, 0.22, timberMat, sx * (kw * 0.5 + 0.08), 2.55, 0);
      b2.rotation.x = -0.72;
      kennel.add(b1, b2);
    }

    // Solid rear stone-and-timber gable wall (back -Z)
    const rearShape = new THREE.Shape();
    rearShape.moveTo(-kw * 0.5, 0);
    rearShape.lineTo(kw * 0.5, 0);
    rearShape.lineTo(kw * 0.5, eavesH);
    rearShape.lineTo(0, peakH);
    rearShape.lineTo(-kw * 0.5, eavesH);
    rearShape.closePath();
    const rearWall = new THREE.Mesh(new THREE.ExtrudeGeometry(rearShape, { depth: 0.9, bevelEnabled: false }), wallMat);
    rearWall.position.set(0, 0, -kd * 0.5);
    kennel.add(rearWall);
    kennel.add(makeBox(kw + 1.0, 1.25, 1.45, limestoneC, 0, 0.52, -kd * 0.5 + 0.15));

    // FRONT GABLE FACADE with a TRUE 3D HOLLOW WIDE-OPEN ARCH (7.0u wide × 5.0u tall, single continuous contour for flawless triangulation!)
    const frontShape = new THREE.Shape();
    frontShape.moveTo(-kw * 0.5, 0);
    frontShape.lineTo(-archHalfW, 0);
    frontShape.lineTo(-archHalfW, archSpringY);
    frontShape.absarc(0, archSpringY, archHalfW, Math.PI, 0, true);
    frontShape.lineTo(archHalfW, 0);
    frontShape.lineTo(kw * 0.5, 0);
    frontShape.lineTo(kw * 0.5, eavesH);
    frontShape.lineTo(0, peakH);
    frontShape.lineTo(-kw * 0.5, eavesH);
    frontShape.closePath();

    const frontWall = new THREE.Mesh(
      new THREE.ExtrudeGeometry(frontShape, { depth: 0.95, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 2 }),
      wallMat
    );
    frontWall.position.set(0, 0, kd * 0.5 - 0.95);
    kennel.add(frontWall);

    // Carved limestone & golden-sandstone voussoir arch stones framing the soaring 7×5 opening!
    for (const sx of [-1, 1]) {
      kennel.add(makeBox(0.92, archSpringY + 0.2, 1.28, limestoneA, sx * (archHalfW + 0.36), archSpringY * 0.5, kd * 0.5 - 0.48));
      kennel.add(makeBox(1.18, 0.34, 1.48, sandstoneWarm, sx * (archHalfW + 0.36), 0.14, kd * 0.5 - 0.48));
    }
    const vousCount = 13;
    for (let i = 0; i < vousCount; i++) {
      const a = Math.PI - (i / (vousCount - 1)) * Math.PI;
      const isKey = i === Math.floor(vousCount / 2);
      const vx = Math.cos(a) * (archHalfW + 0.38);
      const vy = archSpringY + Math.sin(a) * (archHalfW + 0.38);
      const vMat = isKey ? brassMat : (i % 2 === 0 ? limestoneA : sandstoneWarm);
      const vw = isKey ? 0.72 : 0.68;
      const vh = isKey ? 0.96 : 0.74;
      const vd = isKey ? 1.46 : 1.32;
      const stone = makeBox(vw, vh, vd, vMat, vx, vy, kd * 0.5 - 0.48);
      stone.rotation.z = a - Math.PI * 0.5;
      kennel.add(stone);
    }

    // Flared Sweeping Shingled Pitched Roof (overhangs warmly past sides & front arch!)
    const roofW = kw + 2.7;
    const roofD = kd + 2.5;
    const roofH = peakH - eavesH + 0.35;
    const halfSpan = roofW * 0.5;
    const slopeLen = Math.hypot(halfSpan, roofH);
    const slopeAngle = Math.atan2(roofH, halfSpan);

    for (const side of [-1, 1]) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.25, 0.42, roofD), roofMat);
      slab.position.set(side * halfSpan * 0.5, eavesH + roofH * 0.5 - 0.15, 0);
      slab.rotation.z = -side * slopeAngle;
      kennel.add(slab);

      // Gentle flared eave kick skirt at bottom edge of roof
      const flare = makeBox(1.55, 0.3, roofD + 0.2, roofMat, side * (halfSpan + 0.35), eavesH - 0.34, 0);
      flare.rotation.z = -side * 0.22;
      kennel.add(flare);

      // Timber bargeboard framing front & rear gable eaves
      for (const sz of [-1, 1]) {
        const barge = makeBox(slopeLen + 0.65, 0.46, 0.32, timberMat, side * halfSpan * 0.5, eavesH + roofH * 0.5 - 0.12, sz * (roofD * 0.5 - 0.12));
        barge.rotation.z = -side * slopeAngle;
        kennel.add(barge);
      }
    }
    // Thick ridge beam & ornate brass dragon-spire finials front & back!
    kennel.add(makeBox(0.58, 0.48, roofD + 0.65, timberMat, 0, peakH + 0.24, 0));
    for (const sz of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.05, 6), brassMat);
      fin.position.set(0, peakH + 0.85, sz * (roofD * 0.5 + 0.18));
      kennel.add(fin);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), brassMat);
      orb.position.set(0, peakH + 0.34, sz * (roofD * 0.5 + 0.18));
      kennel.add(orb);
    }

    // --- CARVED GOLDEN DRAGON-WING & PAW GABLE CREST ---
    const crest = new THREE.Group();
    crest.position.set(0, 5.95, kd * 0.5 + 0.24);
    const shieldBack = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.22, 16), timberMat);
    shieldBack.rotation.x = Math.PI * 0.5;
    crest.add(shieldBack);
    const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.1, 8, 22), brassMat);
    shieldRing.position.z = 0.08;
    crest.add(shieldRing);

    // Sculpted Left & Right Golden Dragon Wings sweeping out along the gable!
    for (const sx of [-1, 1]) {
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, -0.15);
      wingShape.lineTo(sx * 0.4, 0.42);
      wingShape.quadraticCurveTo(sx * 1.45, 0.92, sx * 2.55, 0.55);
      wingShape.quadraticCurveTo(sx * 1.85, 0.28, sx * 2.18, -0.02);
      wingShape.quadraticCurveTo(sx * 1.52, -0.04, sx * 1.65, -0.36);
      wingShape.quadraticCurveTo(sx * 0.95, -0.22, sx * 0.92, -0.48);
      wingShape.closePath();
      const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
      const wing = new THREE.Mesh(wingGeo, brassMat);
      wing.position.set(sx * 0.58, 0.08, -0.04);
      crest.add(wing);
    }
    // Raised Golden Paw Print in center of crest shield
    const padMain = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), brassMat);
    padMain.scale.set(1.15, 0.9, 0.45);
    padMain.position.set(0, -0.12, 0.14);
    crest.add(padMain);
    for (const [tx, ty] of [[-0.36, 0.24], [-0.14, 0.42], [0.14, 0.42], [0.36, 0.24]]) {
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), brassMat);
      toe.scale.set(0.95, 1.15, 0.45);
      toe.position.set(tx, ty, 0.14);
      crest.add(toe);
    }
    kennel.add(crest);

    // --- VISIBLE COZY ROYAL INTERIOR (seen clearly through the giant 7×5 arch!) ---
    // Interior woven royal rug extending slightly toward entrance
    const rugMat = new THREE.MeshStandardMaterial({ color: 0x3b6e5c, roughness: 0.92 });
    const rugTrimMat = new THREE.MeshStandardMaterial({ color: 0xe3b44c, roughness: 0.72 });
    kennel.add(makeBox(6.6, 0.06, 6.2, rugTrimMat, 0, 0.29, 0.8));
    kennel.add(makeBox(6.1, 0.07, 5.7, rugMat, 0, 0.30, 0.8));

    // Grand Plush Royal Cushion Bed (wide enough for a baby dragon!)
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0x9c2e3e, roughness: 0.84 });
    const cushionBase = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.95, 0.46, 20), cushionMat);
    cushionBase.position.set(0, 0.52, -0.55);
    kennel.add(cushionBase);
    // Golden braided piping rim + raised crescent bolster pillow around back
    const cordRim = new THREE.Mesh(new THREE.TorusGeometry(2.72, 0.11, 8, 28), brassMat);
    cordRim.rotation.x = Math.PI * 0.5;
    cordRim.position.set(0, 0.72, -0.55);
    kennel.add(cordRim);
    const bolster = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.42, 10, 20, Math.PI * 1.15), cushionMat);
    bolster.rotation.x = Math.PI * 0.5;
    bolster.rotation.z = Math.PI * 0.925;
    bolster.position.set(0, 0.92, -0.55);
    kennel.add(bolster);

    // Warm Glowing Interior Lantern hanging from ridge rafter inside arch
    const inLanternPivot = new THREE.Group();
    inLanternPivot.position.set(0, 5.1, 0.4);
    inLanternPivot.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.35, 6), ironMat));
    const ilCap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.32, 6), brassMat);
    ilCap.position.y = -0.68;
    inLanternPivot.add(ilCap);
    const ilGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.48, 6), new THREE.MeshBasicMaterial({ color: 0xffeba8 }));
    ilGlass.position.y = -1.0;
    inLanternPivot.add(ilGlass);
    kennel.add(inLanternPivot);
    streetLampAnchors.push({
      x: b.x,
      bulbY: 4.1,
      z: b.z + kZ + 0.4,
      groundY: 0.32,
      color: 0xffcc70,
      radius: 7.4,
    });

    // Hanging Carved Ivory Bone (left) & Glowing Dragon-Orb Charm (right) inside open arch!
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xfff3d8, roughness: 0.55 });
    const boneHang = new THREE.Group();
    boneHang.position.set(-1.95, 3.65, kd * 0.5 - 1.35);
    boneHang.add(makeBox(0.04, 0.85, 0.04, ironMat, 0, 0.42, 0));
    boneHang.add(makeBox(0.95, 0.2, 0.18, boneMat, 0, 0, 0));
    for (const [bx, by] of [[-0.48, 0.11], [-0.48, -0.11], [0.48, 0.11], [0.48, -0.11]]) {
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 6), boneMat);
      k.position.set(bx, by, 0);
      boneHang.add(k);
    }
    boneHang.rotation.z = 0.16;
    kennel.add(boneHang);

    const orbHang = new THREE.Group();
    orbHang.position.set(1.95, 3.72, kd * 0.5 - 1.35);
    orbHang.add(makeBox(0.04, 0.78, 0.04, ironMat, 0, 0.39, 0));
    const orbCage = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.04, 6, 12), brassMat);
    orbHang.add(orbCage);
    const orbCore = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0x72f0ff }));
    orbHang.add(orbCore);
    kennel.add(orbHang);
    smallBulbAnchors.push({
      x: b.x + 1.95,
      y: 3.72,
      z: b.z + kZ + kd * 0.5 - 1.35,
      color: 0x72f0ff,
      size: 0.22,
      haloScale: 1.45,
      haloOp: 0.78,
    });

    // Trailing blossom ivy framing outer side buttresses (keeps open arch unobstructed!)
    addClimbingIvy(kennel, { x: -kw * 0.5 - 0.18, y: 0.18, z: kd * 0.5 - 0.1, width: 1.3, height: 3.1, side: 1, blossoms: true });
    addClimbingIvy(kennel, { x: kw * 0.5 + 0.18, y: 0.18, z: kd * 0.5 - 0.1, width: 1.3, height: 2.9, side: 1, blossoms: true });
    g.add(kennel);

    // --- Open-Access Companion Meadow (no tight fence — animals roam freely to the river fence!) ---
    // Gentle flat natural stepping stones leading from open kennel entrance toward bowls & meadow
    const parkSteps = [
      [0.0, 6.2, 1.35, 0.08],
      [1.2, 8.2, 1.15, -0.1],
      [3.0, 10.0, 1.15, 0.14],
      [0.2, 12.6, 1.25, 0.02],
      [0.8, 16.0, 1.2, -0.06],
      [1.5, 19.2, 1.25, 0.1],
    ];
    for (const [sx, sz, rad, rot] of parkSteps) {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 1.08, 0.12, 9), capStoneMat);
      st.position.set(sx, 0.04, sz);
      st.rotation.y = rot;
      g.add(st);
    }

    // Rustic YOLDAŞLAR signpost placed cleanly beside the left side of the open kennel approach
    const signTex = makeSanctuarySignTex();
    const sMat = new THREE.MeshStandardMaterial({ color: signTex ? 0xffffff : 0xe8d0a4, map: signTex || null, roughness: 0.7 });
    const sPost = new THREE.Group();
    sPost.position.set(-7.6, 0, 5.8);
    sPost.add(makeBox(0.24, 1.85, 0.24, timberMat, 0, 0.9, 0));
    sPost.add(makeBox(2.65, 1.08, 0.16, sMat, 0, 1.45, 0.18));
    g.add(sPost);

    // Low sculpted mossy lounging boulder for the ginger cat (zero hay bales!)
    const catRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), limestoneB);
    catRock.scale.set(1.35, 0.45, 1.05);
    catRock.position.set(-4.2, 0.24, 8.2);
    g.add(catRock);
    const catMatPad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.12, 12), new THREE.MeshStandardMaterial({ color: 0x7a9e6e, roughness: 0.92 }));
    catMatPad.position.set(-4.2, 0.72, 8.2);
    g.add(catMatPad);

    // --- C. SCULPTED STONE-RIMMED BLUE WATER BOWL (`su kabı`) & TIMBER/BRASS FOOD/MEAT BOWL (`yemek/yem kabı`) ---
    const waterBowl = new THREE.Group();
    waterBowl.name = 'companion_water_bowl';
    waterBowl.position.set(5.8, 0, 10.2);
    const wbOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.95, 0.56, 16), sharedStoneMat);
    wbOuter.position.y = 0.22;
    waterBowl.add(wbOuter);
    const wbRim = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.24, 8, 20), capStoneMat);
    wbRim.rotation.x = Math.PI * 0.5;
    wbRim.position.y = 0.5;
    waterBowl.add(wbRim);
    const wbWater = new THREE.Mesh(
      new THREE.CylinderGeometry(1.42, 1.42, 0.12, 18),
      new THREE.MeshStandardMaterial({ color: 0x3ba8e8, roughness: 0.1, metalness: 0.18, transparent: true, opacity: 0.88 })
    );
    wbWater.position.y = 0.49;
    waterBowl.add(wbWater);
    g.add(waterBowl);

    const foodBowl = new THREE.Group();
    foodBowl.name = 'companion_food_bowl';
    foodBowl.position.set(2.2, 0, 10.8);
    const fbBody = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.72, 0.52, 16), timberMat);
    fbBody.position.y = 0.22;
    foodBowl.add(fbBody);
    const fbBrassHoop = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.08, 7, 22), brassMat);
    fbBrassHoop.rotation.x = Math.PI * 0.5;
    fbBrassHoop.position.y = 0.34;
    foodBowl.add(fbBrassHoop);
    const kibbleMat = new THREE.MeshStandardMaterial({ color: 0x6e4422, roughness: 0.9 });
    const kibbleHeap = new THREE.Mesh(new THREE.SphereGeometry(1.26, 12, 8), kibbleMat);
    kibbleHeap.scale.set(1, 0.36, 1);
    kibbleHeap.position.y = 0.38;
    foodBowl.add(kibbleHeap);
    // Two stylized juicy roasted meat-on-bone treats perched atop the food bowl!
    const meatMat = new THREE.MeshStandardMaterial({ color: 0xb54434, roughness: 0.65 });
    for (const [mx, mz, mr] of [[-0.42, 0.15, 0.42], [0.46, -0.22, -0.58]]) {
      const meat = new THREE.Group();
      meat.position.set(mx, 0.66, mz);
      meat.rotation.y = mr;
      meat.rotation.z = 0.18;
      const bone = makeBox(1.15, 0.14, 0.14, boneMat, 0, 0, 0);
      meat.add(bone);
      for (const sx of [-0.58, 0.58]) {
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), boneMat);
        k.position.set(sx, 0, 0);
        meat.add(k);
      }
      const roast = new THREE.Mesh(new THREE.SphereGeometry(0.32, 9, 7), meatMat);
      roast.scale.set(1.3, 0.82, 0.92);
      meat.add(roast);
      foodBowl.add(meat);
    }
    g.add(foodBowl);

    // --- D. 4 ANIMATED 3D COMPANIONS (Baby Dragon, Golden Dog, Ginger Cat, Hopping Bunny) ---
    const dogDark = new THREE.MeshStandardMaterial({ color: 0x261f1c, roughness: 0.45 });

    // 1. BABY DRAGON resting proudly inside the wide open arch atop the royal cushion!
    const dragon = new THREE.Group();
    dragon.position.set(0.0, 0.78, kZ - 0.15);
    dragon.rotation.y = 0.12;
    const dScaleMat = new THREE.MeshStandardMaterial({ color: 0x2f8f7b, roughness: 0.55, metalness: 0.12 });
    const dBellyMat = new THREE.MeshStandardMaterial({ color: 0xf2cb6c, roughness: 0.65 });
    const dWingMat = new THREE.MeshStandardMaterial({ color: 0x4db59a, roughness: 0.55, side: THREE.DoubleSide });
    const dEyeMat = new THREE.MeshBasicMaterial({ color: 0xffd24c });

    const dBody = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), dScaleMat);
    dBody.scale.set(1.05, 0.85, 1.38);
    dBody.position.set(0, 0.72, 0);
    dragon.add(dBody);
    const dChest = new THREE.Mesh(new THREE.SphereGeometry(0.68, 10, 8), dBellyMat);
    dChest.scale.set(0.9, 0.9, 0.72);
    dChest.position.set(0, 0.64, 0.88);
    dragon.add(dChest);
    // Cute sturdy clawed legs
    for (const [lx, lz] of [[-0.68, 0.78], [0.68, 0.78], [-0.72, -0.72], [0.72, -0.72]]) {
      dragon.add(makeBox(0.42, 0.58, 0.48, dScaleMat, lx, 0.3, lz));
      dragon.add(makeBox(0.44, 0.18, 0.58, dBellyMat, lx, 0.09, lz + 0.12));
    }
    // Dragon Head with curved golden horns, snout & bright glowing eyes
    const dHead = new THREE.Group();
    dHead.position.set(0, 1.48, 1.15);
    dHead.add(makeBox(1.05, 0.78, 0.98, dScaleMat, 0, 0.18, 0));
    dHead.add(makeBox(0.66, 0.44, 0.72, dScaleMat, 0, 0.06, 0.72));
    dHead.add(makeBox(0.62, 0.16, 0.65, dBellyMat, 0, -0.1, 0.68));
    for (const ex of [-0.36, 0.36]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 6), dEyeMat);
      eye.position.set(ex, 0.3, 0.52);
      dHead.add(eye);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.72, 6), dBellyMat);
      horn.position.set(ex * 1.15, 0.76, -0.28);
      horn.rotation.x = -0.58;
      horn.rotation.z = ex < 0 ? 0.22 : -0.22;
      dHead.add(horn);
    }
    // Tiny golden ridge spikes down the head & back
    for (let s = 0; s < 4; s++) {
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 4), dBellyMat);
      sp.position.set(0, 1.25 - s * 0.16, 0.25 - s * 0.46);
      sp.rotation.x = -0.35;
      dragon.add(sp);
    }
    dragon.add(dHead);

    // Flapping Baby Dragon Wings!
    const dWingShape = new THREE.Shape();
    dWingShape.moveTo(0, 0);
    dWingShape.lineTo(1.15, 0.95);
    dWingShape.quadraticCurveTo(1.85, 0.75, 2.05, 0.1);
    dWingShape.quadraticCurveTo(1.35, 0.08, 1.15, -0.38);
    dWingShape.quadraticCurveTo(0.65, -0.1, 0, -0.25);
    dWingShape.closePath();
    const dWingGeo = new THREE.ShapeGeometry(dWingShape);
    const wingL = new THREE.Group();
    wingL.position.set(-0.75, 1.02, -0.05);
    const wmL = new THREE.Mesh(dWingGeo, dWingMat);
    wmL.scale.x = -1;
    wmL.rotation.x = -0.22;
    wingL.add(wmL);
    const wingR = new THREE.Group();
    wingR.position.set(0.75, 1.02, -0.05);
    const wmR = new THREE.Mesh(dWingGeo, dWingMat);
    wmR.rotation.x = -0.22;
    wingR.add(wmR);
    dragon.add(wingL, wingR);

    // Curving Animated Dragon Tail
    const dTail = new THREE.Group();
    dTail.position.set(0, 0.56, -1.18);
    const tSeg = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.75, 8), dScaleMat);
    tSeg.rotation.x = -Math.PI * 0.46;
    tSeg.position.set(0, 0.05, -0.78);
    dTail.add(tSeg);
    const tSpade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 4), dBellyMat);
    tSpade.rotation.x = -Math.PI * 0.5;
    tSpade.position.set(0, 0.08, -1.72);
    dTail.add(tSpade);
    dragon.add(dTail);
    g.add(dragon);
    kennelAnimals.push({
      kind: 'dragon',
      group: dragon,
      head: dHead,
      tail: dTail,
      wingL,
      wingR,
      phase: 0.2,
      baseX: 0,
      baseY: 0.78,
      baseZ: kZ - 0.15,
      wx: b.x,
      wz: b.z + kZ,
    });

    // 2. Tail-wagging Golden Dog roaming beside the bowls in the open grassy yard!
    const dog = new THREE.Group();
    dog.position.set(3.8, 0.08, 7.8);
    dog.rotation.y = 0.45;
    const dogFur = new THREE.MeshStandardMaterial({ color: 0xd9a059, roughness: 0.8 });
    const dogCollar = new THREE.MeshStandardMaterial({ color: 0xc93b3b, roughness: 0.5 });
    dog.add(makeBox(0.68, 0.58, 1.15, dogFur, 0, 0.6, 0));
    for (const [lx, lz] of [[-0.22, 0.4], [0.22, 0.4], [-0.22, -0.4], [0.22, -0.4]]) {
      dog.add(makeBox(0.2, 0.42, 0.2, dogFur, lx, 0.21, lz));
    }
    const dogHead = new THREE.Group();
    dogHead.position.set(0, 0.94, 0.58);
    dogHead.add(makeBox(0.6, 0.52, 0.56, dogFur, 0, 0.14, 0.08));
    dogHead.add(makeBox(0.32, 0.26, 0.36, dogFur, 0, 0.04, 0.42));
    dogHead.add(makeBox(0.13, 0.09, 0.09, dogDark, 0, 0.12, 0.6));
    for (const ex of [-0.15, 0.15]) {
      dogHead.add(makeBox(0.08, 0.08, 0.06, dogDark, ex, 0.22, 0.36));
      const ear = makeBox(0.15, 0.34, 0.2, timberMat, ex * 2.2, 0.12, -0.02);
      ear.rotation.z = ex < 0 ? 0.28 : -0.28;
      dogHead.add(ear);
    }
    dog.add(dogHead);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 12), dogCollar);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(0, 0.82, 0.42);
    dog.add(collar);
    const dogTail = new THREE.Group();
    dogTail.position.set(0, 0.78, -0.55);
    const tMesh = makeBox(0.15, 0.56, 0.15, dogFur, 0, 0.26, -0.1);
    tMesh.rotation.x = -0.45;
    dogTail.add(tMesh);
    dog.add(dogTail);
    g.add(dog);
    kennelAnimals.push({ kind: 'dog', group: dog, tail: dogTail, head: dogHead, phase: 0.4, baseX: 3.8, baseY: 0.08, baseZ: 7.8, wx: b.x + 3.8, wz: b.z + 7.8 });

    // 3. Curled Ginger Cat Resting on the Sun-Warmed Mossy Boulder Cushion!
    const cat = new THREE.Group();
    cat.position.set(-4.2, 0.78, 8.2);
    cat.rotation.y = 0.65;
    const catFur = new THREE.MeshStandardMaterial({ color: 0xe08948, roughness: 0.85 });
    const catBelly = new THREE.MeshStandardMaterial({ color: 0xf7e6cf, roughness: 0.85 });
    const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), catFur);
    catBody.scale.set(1.22, 0.64, 0.96);
    catBody.position.y = 0.22;
    cat.add(catBody);
    const catHead = new THREE.Group();
    catHead.position.set(0.34, 0.4, 0.12);
    catHead.add(new THREE.Mesh(new THREE.SphereGeometry(0.26, 9, 8), catFur));
    catHead.add(makeBox(0.2, 0.13, 0.15, catBelly, 0.08, -0.04, 0.17));
    for (const ex of [-0.14, 0.14]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 4), catFur);
      ear.position.set(ex, 0.24, 0);
      catHead.add(ear);
    }
    cat.add(catHead);
    const catTail = new THREE.Group();
    catTail.position.set(-0.46, 0.18, 0.1);
    const ct = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.68, 7), catFur);
    ct.rotation.z = Math.PI * 0.45;
    ct.position.set(-0.28, 0.05, 0.08);
    catTail.add(ct);
    cat.add(catTail);
    g.add(cat);
    kennelAnimals.push({ kind: 'cat', group: cat, tail: catTail, head: catHead, phase: 1.7, baseX: -4.2, baseY: 0.78, baseZ: 8.2, wx: b.x - 4.2, wz: b.z + 8.2 });

    // 4. Hopping Cream-White Bunny bounding happily across the open meadow south-west of the extended lagoon!
    const bunny = new THREE.Group();
    bunny.position.set(10.5, 0.08, 15.5);
    bunny.rotation.y = -0.95;
    const bunnyFur = new THREE.MeshStandardMaterial({ color: 0xf7f2ea, roughness: 0.9 });
    const bunnyPink = new THREE.MeshStandardMaterial({ color: 0xf0a6b5, roughness: 0.75 });
    const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.36, 9, 8), bunnyFur);
    bBody.scale.set(0.95, 0.88, 1.2);
    bBody.position.y = 0.3;
    bunny.add(bBody);
    const bHead = new THREE.Group();
    bHead.position.set(0, 0.52, 0.32);
    bHead.add(new THREE.Mesh(new THREE.SphereGeometry(0.24, 9, 8), bunnyFur));
    bHead.add(makeBox(0.09, 0.065, 0.065, bunnyPink, 0, -0.02, 0.23));
    for (const ex of [-0.1, 0.1]) {
      const ear = makeBox(0.09, 0.48, 0.12, bunnyFur, ex, 0.36, -0.03);
      ear.rotation.x = -0.15;
      ear.rotation.z = ex < 0 ? 0.12 : -0.12;
      bHead.add(ear);
      bHead.add(makeBox(0.048, 0.32, 0.04, bunnyPink, ex, 0.36, 0.03));
      bHead.add(makeBox(0.06, 0.06, 0.045, dogDark, ex * 1.15, 0.05, 0.2));
    }
    bunny.add(bHead);
    const cottonTail = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), bunnyFur);
    cottonTail.position.set(0, 0.28, -0.4);
    bunny.add(cottonTail);
    g.add(bunny);
    kennelAnimals.push({ kind: 'bunny', group: bunny, tail: cottonTail, head: bHead, phase: 2.9, baseX: 10.5, baseY: 0.08, baseZ: 15.5, wx: b.x + 10.5, wz: b.z + 15.5 });

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 7. BLACKSMITH — Stone & slate workshop, open forge canopy, anvil on stump, coal pit, trough, heavy smoke
  function buildBlacksmith(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    const wallMat = makeWallMat(b.wall);
    const roofMat = makeRoofMat(b.roof);

    // West enclosed stone-and-timber smithy workshop
    const hall = createTimberHall({ w: 12.6, h: 5.8, d: 11.0, wallMat, plinthH: 2.1 });
    hall.position.set(-4.2, 0, 0.2);
    g.add(hall);

    const mainRoof = createPitchedRoof({ w: 12.6, d: 11.0, h: 4.3, overhang: 1.05, roofMat, wallMat, ridgeAxis: 'x' });
    mainRoof.position.set(-4.2, 5.7, 0.2);
    g.add(mainRoof);

    addWoodenDoor(g, { x: -2.2, y: 0, z: 5.72, w: 2.0, h: 3.0 });
    addWindow(g, { x: -7.4, y: 3.4, z: 5.72, w: 1.65, h: 1.75, glowColor: 0xff9d4d });

    // East Open Forge Canopy facing doorX=122, doorZ=145 (local x=+4, z=+13)
    g.add(makeBox(10.8, 0.38, 10.6, darkStoneMat, 5.0, 0.14, 0.8)); // cobbled forge floor
    const canopyRoof = createPitchedRoof({
      w: 10.4,
      d: 10.0,
      h: 2.6,
      overhang: 0.8,
      roofMat,
      wallMat: warmWoodMat,
      ridgeAxis: 'x',
    });
    canopyRoof.position.set(5.1, 4.4, 0.8);
    g.add(canopyRoof);

    // Sturdy timber pillars holding forge canopy
    for (const [px, pz] of [[9.6, 5.2], [9.6, -3.5], [2.4, 5.2]]) {
      g.add(makeBox(0.45, 4.4, 0.45, timberMat, px, 2.2, pz));
      g.add(makeBox(0.72, 0.45, 0.72, sharedStoneMat, px, 0.22, pz));
    }

    // Massive Stone Forge Hearth & Non-Emissive Charcoal Pit (ember glow goes strictly in layer09!)
    const forgeX = 4.6;
    const forgeZ = -1.2;
    g.add(makeBox(4.4, 1.45, 3.4, sharedStoneMat, forgeX, 0.72, forgeZ));
    g.add(makeBox(3.4, 0.3, 2.5, ironMat, forgeX, 1.5, forgeZ + 0.15)); // dark coal basin
    // Dark unlit coal lumps in layer08
    const coalMat = new THREE.MeshStandardMaterial({ color: 0x221f1e, roughness: 0.95 });
    for (let i = 0; i < 12; i++) {
      const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), coalMat);
      lump.position.set(forgeX + randRange(-1.1, 1.1), 1.7 + randRange(0, 0.16), forgeZ + 0.15 + randRange(-0.7, 0.7));
      g.add(lump);
    }
    // Stone forge hood & tall chimney billowing heavy curling smoke!
    const hood = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.4, 4), darkStoneMat);
    hood.rotation.y = Math.PI * 0.25;
    hood.position.set(forgeX, 4.1, forgeZ);
    g.add(hood);
    addChimney(g, b.x, b.z, { x: forgeX, y: 5.0, z: forgeZ, w: 2.1, h: 6.2, d: 2.1, smoke: true, heavy: true });

    // Forged Iron Anvil on Oak Tree Stump (x=+4.8, z=+3.2, clearly visible from camera!)
    const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 1.1, 10), warmWoodMat);
    stump.position.set(4.8, 0.65, 3.2);
    g.add(stump);
    const anvilGroup = new THREE.Group();
    anvilGroup.position.set(4.8, 1.2, 3.2);
    anvilGroup.rotation.y = 0.25;
    anvilGroup.add(makeBox(1.1, 0.28, 0.62, ironMat, 0, 0.14, 0));
    anvilGroup.add(makeBox(0.75, 0.36, 0.44, ironMat, 0, 0.44, 0));
    anvilGroup.add(makeBox(1.35, 0.32, 0.56, ironMat, -0.05, 0.74, 0));
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.72, 8), ironMat);
    horn.rotation.z = -Math.PI * 0.5;
    horn.position.set(0.92, 0.74, 0);
    anvilGroup.add(horn);
    g.add(anvilGroup);

    // Water Quenching Trough beside forge
    const trough = new THREE.Group();
    trough.position.set(1.2, 0.25, 3.6);
    trough.add(makeBox(2.5, 0.85, 1.15, timberMat, 0, 0.42, 0));
    const qWater = makeBox(2.2, 0.15, 0.88, clearWaterMat, 0, 0.78, 0);
    trough.add(qWater);
    g.add(trough);

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 8. HALISAHA — 2D-ready 1v1 Head Soccer mini-stadium: mowed pitch, lines, rippling nets, east gate, 4 floodlights
  function buildHalisaha(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    g.rotation.y = b.rotY || 0;

    const outerW = b.w; // 38
    const outerD = b.d; // 24
    const pitchW = 31.0;
    const pitchD = 18.4;
    const pxOff = 0;

    // Classic lush green lawn border around the striped turf (NO stone apron!)
    const lawnBorderMat = new THREE.MeshStandardMaterial({ color: 0x4ca657, roughness: 0.94 });
    g.add(makeBox(outerW + 0.6, 0.10, outerD + 0.6, lawnBorderMat, 0, 0.01, 0));

    // Striped mowed turf pitch using makePitchTex()
    const pitchTex = getPitchTex();
    const turfMat = new THREE.MeshStandardMaterial({
      color: pitchTex ? 0xffffff : 0x3f9654,
      map: pitchTex || null,
      roughness: 0.88,
    });
    const turf = makeBox(pitchW + 1.8, 0.10, pitchD + 1.6, turfMat, pxOff, 0.07, 0);
    g.add(turf);

    // Crisp white pitch lines (flush right above turf)
    const lineMat = new THREE.MeshStandardMaterial({
      color: 0xf7faf7,
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const lw = 0.2;
    const ly = 0.135;
    // Outer touchlines & goal lines
    g.add(makeBox(pitchW, 0.02, lw, lineMat, pxOff, ly, -pitchD * 0.5));
    g.add(makeBox(pitchW, 0.02, lw, lineMat, pxOff, ly, pitchD * 0.5));
    g.add(makeBox(lw, 0.02, pitchD, lineMat, pxOff - pitchW * 0.5, ly, 0));
    g.add(makeBox(lw, 0.02, pitchD, lineMat, pxOff + pitchW * 0.5, ly, 0));
    // Halfway line, center circle & kickoff spot
    g.add(makeBox(lw, 0.02, pitchD, lineMat, pxOff, ly, 0));
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.85, 3.05, 28), lineMat);
    ring.rotation.x = -Math.PI * 0.5;
    ring.position.set(pxOff, ly + 0.005, 0);
    g.add(ring);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), lineMat);
    spot.rotation.x = -Math.PI * 0.5;
    spot.position.set(pxOff, ly + 0.006, 0);
    g.add(spot);

    // West & East penalty boxes
    const boxD = 9.2;
    const boxW = 4.2;
    for (const dir of [-1, 1]) {
      const gx = pxOff + dir * (pitchW * 0.5);
      g.add(makeBox(lw, 0.02, boxD, lineMat, gx - dir * boxW, ly, 0));
      g.add(makeBox(boxW, 0.02, lw, lineMat, gx - dir * boxW * 0.5, ly, -boxD * 0.5));
      g.add(makeBox(boxW, 0.02, lw, lineMat, gx - dir * boxW * 0.5, ly, boxD * 0.5));
    }

    // Two 3D Goal Frames with gently rippling subdivided net meshes!
    const postMat = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.35, metalness: 0.25 });
    const netMat = new THREE.MeshStandardMaterial({
      color: 0xeef5f0,
      roughness: 0.6,
      wireframe: true,
      transparent: true,
      opacity: 0.65,
    });

    function createGoal(dir) {
      // dir = -1 (West goal opening faces +X), dir = +1 (East goal opening faces -X)
      const gg = new THREE.Group();
      const goalW = 6.2; // along Z
      const goalH = 3.25;
      const goalDepth = 1.85;
      gg.position.set(pxOff + dir * (pitchW * 0.5), 0.12, 0);

      const pRad = 0.11;
      for (const sz of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(pRad, pRad, goalH, 10), postMat);
        post.position.set(0, goalH * 0.5, sz * goalW * 0.5);
        gg.add(post);

        const backStanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, goalH, 8), postMat);
        backStanchion.position.set(dir * goalDepth, goalH * 0.5, sz * goalW * 0.5);
        gg.add(backStanchion);

        const topBarSide = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, goalDepth, 8), postMat);
        topBarSide.rotation.z = Math.PI * 0.5;
        topBarSide.position.set(dir * goalDepth * 0.5, goalH, sz * goalW * 0.5);
        gg.add(topBarSide);
      }

      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(pRad, pRad, goalW + pRad * 2, 10), postMat);
      crossbar.rotation.x = Math.PI * 0.5;
      crossbar.position.set(0, goalH, 0);
      gg.add(crossbar);

      // Subdivided rippling back net + top net + side nets
      const backNetGeo = new THREE.PlaneGeometry(goalW, goalH, 10, 6);
      backNetGeo.rotateY(Math.PI * 0.5);
      const backNet = new THREE.Mesh(backNetGeo, netMat);
      backNet.position.set(dir * goalDepth, goalH * 0.5, 0);
      backNet.userData.noRaycast = true;
      gg.add(backNet);
      clothAnimations.push({
        geo: backNetGeo,
        basePos: new Float32Array(backNetGeo.attributes.position.array),
        span: goalH,
        mode: 'netX',
        amp: 0.14,
        speed: 2.8,
        phase: dir * 1.4,
      });

      const topNetGeo = new THREE.PlaneGeometry(goalDepth, goalW, 4, 8);
      topNetGeo.rotateX(Math.PI * 0.5);
      const topNet = new THREE.Mesh(topNetGeo, netMat);
      topNet.position.set(dir * goalDepth * 0.5, goalH, 0);
      topNet.userData.noRaycast = true;
      gg.add(topNet);

      for (const sz of [-1, 1]) {
        const sideGeo = new THREE.PlaneGeometry(goalDepth, goalH, 4, 5);
        const sideNet = new THREE.Mesh(sideGeo, netMat);
        sideNet.position.set(dir * goalDepth * 0.5, goalH * 0.5, sz * goalW * 0.5);
        sideNet.userData.noRaycast = true;
        gg.add(sideNet);
      }

      return gg;
    }

    g.add(createGoal(-1));
    g.add(createGoal(1));

    // OPEN WALKABLE HALISAHA — No enclosing walls or cage gate! Players walk straight onto the pitch.
    const hw = outerW * 0.5 - 0.3;
    const hd = outerD * 0.5 - 0.3;

    // Sideline mini soccer ball & match marker pedestal on North touchline
    const ballMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), ballMat);
    ballMesh.position.set(0, 0.52, 0);
    g.add(ballMesh);
    const ballRing = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.05, 6, 12), ironMat);
    ballRing.position.set(0, 0.52, 0);
    g.add(ballRing);

    // 4 Tall Corner Floodlight Poles!
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const fx = sx * (hw - 0.15);
        const fz = sz * (hd - 0.15);
        const poleG = new THREE.Group();
        poleG.position.set(fx, 0, fz);

        poleG.add(makeBox(0.75, 0.8, 0.75, darkStoneMat, 0, 0.4, 0));
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 10.6, 8), ironMat);
        mast.position.y = 5.6;
        poleG.add(mast);

        // Lamp head rack angled inward toward center of pitch
        const headAngle = Math.atan2(-fz, -fx);
        const head = new THREE.Group();
        head.position.y = 10.95;
        head.rotation.y = -headAngle;
        head.add(makeBox(0.28, 0.65, 1.75, ironMat, 0.25, 0, 0));
        head.rotation.z = -0.45;
        poleG.add(head);

        g.add(poleG);

        // Register bright cool-warm stadium floodlight pool for layer09_lights! (rotated by b.rotY)
        const _cr = Math.cos(b.rotY || 0);
        const _sr = Math.sin(b.rotY || 0);
        const rotPt = (lx, lz) => ({ x: b.x + lx * _cr + lz * _sr, z: b.z - lx * _sr + lz * _cr });
        const poolP = rotPt(fx * 0.62, fz * 0.58);
        const bulbP = rotPt(fx, fz);
        streetLampAnchors.push({
          x: poolP.x,
          bulbY: 10.8,
          z: poolP.z,
          groundY: 0.35,
          bulbX: bulbP.x,
          bulbZ: bulbP.z,
          color: 0xfff3d1,
          radius: 11.5,
          isFloodlight: true,
        });
      }
    }

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 9. CAMP — Expanded Giant Camp & Huge 32u×18u (16:9) Outdoor Cinema Screen, 4 tents, festoon lights & 32 CAMP_SEATS benches
  function drawCinemaScreenGraphic(playing = false) {
    if (!cinemaScreenCtx || !cinemaScreenCanvas) return;
    const ctx = cinemaScreenCtx;
    const W = cinemaScreenCanvas.width;
    const H = cinemaScreenCanvas.height;

    // Deep cozy twilight sky gradient
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, playing ? '#090b12' : '#181c36');
    bg.addColorStop(0.58, playing ? '#0e111a' : '#2e2954');
    bg.addColorStop(1, playing ? '#080a0f' : '#4a3552');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle warm radial cinema screen glow
    const glow = ctx.createRadialGradient(W * 0.5, H * 0.45, 30, W * 0.5, H * 0.48, W * 0.52);
    glow.addColorStop(0, playing ? 'rgba(255,190,115,0.08)' : 'rgba(255,214,148,0.28)');
    glow.addColorStop(0.55, playing ? 'rgba(130,115,210,0.05)' : 'rgba(138,118,225,0.14)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Delicate starry specks
    ctx.fillStyle = playing ? 'rgba(255,244,214,0.22)' : 'rgba(255,246,214,0.72)';
    for (let i = 0; i < 48; i++) {
      const sx = ((i * 197 + 43) % (W - 140)) + 70;
      const sy = ((i * 89 + 29) % (H * 0.55)) + 28;
      const sr = (i % 3 === 0) ? 2.4 : 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant pine hills silhouette along bottom edge
    ctx.fillStyle = playing ? 'rgba(16,18,28,0.75)' : 'rgba(22,19,38,0.52)';
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H - 72);
    ctx.quadraticCurveTo(W * 0.2, H - 118, W * 0.42, H - 68);
    ctx.quadraticCurveTo(W * 0.68, H - 126, W, H - 64);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Cozy painted burgundy cinema curtains framing left & right
    const cGradL = ctx.createLinearGradient(0, 0, 92, 0);
    cGradL.addColorStop(0, playing ? '#2b1218' : '#632333');
    cGradL.addColorStop(0.65, playing ? '#200c11' : '#4a1824');
    cGradL.addColorStop(1, 'rgba(60,18,30,0)');
    ctx.fillStyle = cGradL;
    ctx.fillRect(0, 0, 96, H);

    const cGradR = ctx.createLinearGradient(W, 0, W - 92, 0);
    cGradR.addColorStop(0, playing ? '#2b1218' : '#632333');
    cGradR.addColorStop(0.65, playing ? '#200c11' : '#4a1824');
    cGradR.addColorStop(1, 'rgba(60,18,30,0)');
    ctx.fillStyle = cGradR;
    ctx.fillRect(W - 96, 0, 96, H);

    // Inner warm gold decorative marquee border
    ctx.strokeStyle = playing ? 'rgba(227,180,76,0.34)' : 'rgba(244,200,98,0.78)';
    ctx.lineWidth = 5;
    ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = playing ? 'rgba(227,180,76,0.16)' : 'rgba(244,200,98,0.32)';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Play emblem medallion in center
    ctx.save();
    ctx.translate(W * 0.5, H * 0.34);
    ctx.fillStyle = playing ? 'rgba(235,88,88,0.28)' : 'rgba(244,195,90,0.2)';
    ctx.beginPath();
    ctx.arc(0, 0, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = playing ? 'rgba(255,105,105,0.65)' : 'rgba(255,214,118,0.92)';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = playing ? 'rgba(255,235,235,0.55)' : '#fff3d1';
    ctx.beginPath();
    ctx.moveTo(-18, -26);
    ctx.lineTo(28, 0);
    ctx.lineTo(-18, 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Main Turkish cinema heading & instructions
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = playing ? 'rgba(245,236,214,0.42)' : '#fff6de';
    ctx.font = 'bold 54px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SCI AÇIK HAVA SİNEMASI', W * 0.5, H * 0.59);

    ctx.fillStyle = playing ? 'rgba(230,210,175,0.3)' : '#f7d894';
    ctx.font = '600 30px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Koltuğa Otur [E] & YouTube Linki Yapıştır', W * 0.5, H * 0.71);

    // Crisp status badge ("NOW PLAYING" when playing)
    const badgeText = playing ? '● NOW PLAYING' : '● AÇIK HAVA GÖSTERİMİ';
    const bw = playing ? 310 : 390;
    const bh = 48;
    const bx = W * 0.5 - bw * 0.5;
    const by = H * 0.81;
    ctx.fillStyle = playing ? 'rgba(220,56,64,0.88)' : 'rgba(24,22,42,0.72)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bw, bh, 24);
    else ctx.rect(bx, by, bw, bh);
    ctx.fill();
    ctx.strokeStyle = playing ? '#ff9d9d' : 'rgba(245,204,108,0.65)';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = playing ? '#ffffff' : '#ffe6a3';
    ctx.font = 'bold 23px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(badgeText, W * 0.5, by + bh * 0.5 + 1);

    if (cinemaScreenTex) cinemaScreenTex.needsUpdate = true;
  }

  function buildCamp(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);

    const scrWX = b.screenX !== undefined ? b.screenX : 23.5;
    const scrWZ = b.screenZ !== undefined ? b.screenZ : 290;
    const scrRotY = b.screenRotY !== undefined ? b.screenRotY : Math.PI * 0.5;
    const fireWX = b.fireX !== undefined ? b.fireX : 74;
    const fireWZ = b.fireZ !== undefined ? b.fireZ : 290;

    // Compact flat dirt clearing around cinema seats & campfire (corners stay lush 3D grass!)
    const earthMat = new THREE.MeshStandardMaterial({ color: 0xa68e6d, roughness: 0.96 });
    const mainClearing = new THREE.Mesh(new THREE.CylinderGeometry(20.5, 22.0, 0.12, 32), earthMat);
    mainClearing.scale.set(1.0, 1, 1.0);
    mainClearing.position.set(2.0, 0.02, 0);
    g.add(mainClearing);

    const screenPad = new THREE.Mesh(new THREE.CylinderGeometry(20.5, 21.8, 0.12, 26), earthMat);
    screenPad.scale.set(0.45, 1, 1.75);
    screenPad.position.set(scrWX - b.x, 0.02, scrWZ - b.z);
    g.add(screenPad);

    // Helper: Flapping Pastel Canvas A-Frame Tent
    function createCanvasTent(colorHex, trimHex) {
      const tg = new THREE.Group();
      const tw = 4.5;
      const td = 5.4;
      const th = 3.3;

      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, td + 0.7, 8), warmWoodMat);
      ridge.rotation.x = Math.PI * 0.5;
      ridge.position.set(0, th, 0);
      tg.add(ridge);

      for (const sz of [-1, 1]) {
        const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, th + 0.25, 8), timberMat);
        upright.position.set(0, th * 0.5, sz * td * 0.5);
        tg.add(upright);
      }

      const canvasMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.85,
        side: THREE.DoubleSide,
      });

      for (const sx of [-1, 1]) {
        const slopeGeo = new THREE.PlaneGeometry(td, Math.hypot(tw * 0.5, th), 9, 8);
        const pos = slopeGeo.attributes.position;
        const slopeLen = Math.hypot(tw * 0.5, th);
        for (let i = 0; i < pos.count; i++) {
          const lz = pos.getX(i);
          const v = (-pos.getY(i) + slopeLen * 0.5) / slopeLen;
          const sag = Math.sin(v * Math.PI) * 0.18;
          const lx = sx * (v * tw * 0.5 - sag * 0.55);
          const ly = th * (1 - v) - sag * 0.45 + 0.06;
          pos.setXYZ(i, lx, ly, lz);
        }
        slopeGeo.computeVertexNormals();
        const mesh = new THREE.Mesh(slopeGeo, canvasMat);
        tg.add(mesh);

        clothAnimations.push({
          geo: slopeGeo,
          basePos: new Float32Array(pos.array),
          span: th,
          mode: 'tent',
          amp: 0.09,
          speed: 2.9,
          phase: rand() * Math.PI * 2,
          mesh,
        });

        for (const sz of [-2.0, 0, 2.0]) {
          const stake = makeBox(0.12, 0.42, 0.12, timberMat, sx * (tw * 0.5 + 0.18), 0.18, sz);
          stake.rotation.z = -sx * 0.35;
          tg.add(stake);
        }
      }

      const floorMat = new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.9 });
      tg.add(makeBox(tw * 0.86, 0.14, td * 0.92, floorMat, 0, 0.08, 0));

      const tri = new THREE.Shape();
      tri.moveTo(-tw * 0.48, 0.06);
      tri.lineTo(tw * 0.48, 0.06);
      tri.lineTo(0, th - 0.05);
      tri.closePath();
      const backPanel = new THREE.Mesh(new THREE.ShapeGeometry(tri), canvasMat);
      backPanel.position.z = -td * 0.49;
      tg.add(backPanel);

      const innerDark = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.65), darkGlassMat);
      innerDark.position.set(0, 1.02, 0.4);
      tg.add(innerDark);
      windowAnchors.push({ mesh: innerDark, w: 1.7, h: 1.6, color: 0xffc873, dayOpacity: 0.08, nightOpacity: 0.68 });

      return tg;
    }

    // 4 flapping pastel canvas tents nestled neatly outside the relocated cinema (z: 235..292)
    const tentPlacements = [
      { wx: 36, wz: 236, rotY: 0.35,  color: 0xa5ccb6, trim: 0x6f8f7d }, // Sage-mint (NW)
      { wx: 36, wz: 292, rotY: 2.75,  color: 0xebb68d, trim: 0x9c6d4e }, // Peach-apricot (SW)
      { wx: 69, wz: 240, rotY: -0.55, color: 0xc2b2e0, trim: 0x7d6da1 }, // Soft lavender (NE)
      { wx: 69, wz: 288, rotY: -2.45, color: 0x9ecbe0, trim: 0x5c89a1 }, // Sky-cream (SE)
    ];
    for (const tp of tentPlacements) {
      const tent = createCanvasTent(tp.color, tp.trim);
      tent.position.set(tp.wx - b.x, 0, tp.wz - b.z);
      tent.rotation.y = tp.rotY;
      g.add(tent);
    }

    // --- GIANT 16:9 (44.0u × 24.75u) Rotated Timber-Framed Outdoor Cinema Screen on West Border facing East (+X) ---
    const screenW = 44.0;
    const screenH = 24.75;
    const screenCenterY = 1.15 + screenH * 0.5; // 13.525 (bottom 1.15, top 25.9)

    const screenGroup = new THREE.Group();
    screenGroup.position.set(scrWX - b.x, 0, scrWZ - b.z);
    screenGroup.rotation.y = scrRotY;

    // Wide sturdy timber stage deck grounded below y=0
    screenGroup.add(makeBox(50.0, 1.2, 6.2, warmWoodMat, 0, 0.35, -0.35));
    screenGroup.add(makeBox(51.0, 0.24, 6.6, timberMat, 0, 0.96, -0.35));
    screenGroup.add(makeBox(49.0, 0.78, 5.4, limestoneC, 0, 0.08, -0.35));

    // Heavy twin log uprights & rear diagonal braces anchored in limestone footings
    for (const sx of [-23.1, 23.1]) {
      screenGroup.add(makeBox(2.25, 0.78, 2.25, limestoneC, sx, 1.0, 0));
      const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.92, 27.4, 12), timberMat);
      upright.position.set(sx, 14.0, 0);
      screenGroup.add(upright);
      for (const cy of [3.8, 13.8, 23.8]) {
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.88, 0.88, 0.34, 12), ironMat);
        band.position.set(sx, cy, 0);
        screenGroup.add(band);
      }
      screenGroup.add(makeBox(1.65, 0.72, 1.65, limestoneC, sx, 1.0, -3.4));
      const brace = makeBox(0.62, 16.0, 0.62, timberMat, sx, 8.2, -1.9);
      brace.rotation.x = 0.28;
      screenGroup.add(brace);
    }

    screenGroup.add(makeBox(48.8, 1.15, 1.15, timberMat, 0, 26.55, 0));
    screenGroup.add(makeBox(46.2, 0.75, 0.92, timberMat, 0, 0.85, 0));
    screenGroup.add(makeBox(49.8, 0.36, 2.4, warmWoodMat, 0, 27.15, 0.3));

    screenGroup.add(makeBox(screenW + 1.3, screenH + 1.1, 0.5, timberMat, 0, screenCenterY, -0.02));
    screenGroup.add(makeBox(screenW + 0.44, screenH + 0.34, 0.16, darkStoneMat, 0, screenCenterY, 0.22));

    if (typeof document !== 'undefined') {
      cinemaScreenCanvas = document.createElement('canvas');
      cinemaScreenCanvas.width = 1024;
      cinemaScreenCanvas.height = 576;
      cinemaScreenCtx = cinemaScreenCanvas.getContext('2d');
      cinemaScreenTex = new THREE.CanvasTexture(cinemaScreenCanvas);
      if ('colorSpace' in cinemaScreenTex && THREE.SRGBColorSpace) {
        cinemaScreenTex.colorSpace = THREE.SRGBColorSpace;
      }
      drawCinemaScreenGraphic(false);
    }

    cinemaScreenMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cinemaScreenTex || null,
      emissive: 0xffffff,
      emissiveMap: cinemaScreenTex || null,
      emissiveIntensity: 0.48,
      roughness: 0.62,
      metalness: 0.04,
    });
    cinemaScreenMesh = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), cinemaScreenMat);
    cinemaScreenMesh.name = 'cinema_screen_plane';
    cinemaScreenMesh.userData.noBatch = true;
    cinemaScreenMesh.position.set(0, screenCenterY, 0.36);
    screenGroup.add(cinemaScreenMesh);

    const cosR = Math.cos(scrRotY);
    const sinR = Math.sin(scrRotY);
    const socketMat = new THREE.MeshStandardMaterial({ color: 0xf0e8d4, roughness: 0.45 });
    for (let i = 0; i <= 22; i++) {
      const lx = -22.1 + (i / 22) * 44.2;
      const ly = 26.25;
      const lz = 0.72;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 7, 6), socketMat);
      bulb.position.set(lx, ly, lz);
      screenGroup.add(bulb);
      smallBulbAnchors.push({
        x: scrWX + lx * cosR + lz * sinR,
        y: ly,
        z: scrWZ - lx * sinR + lz * cosR,
        color: 0xffd57c,
        size: 0.2,
        haloScale: 1.45,
        haloOp: 0.72,
      });
    }
    for (const sx of [-22.6, 22.6]) {
      for (let j = 0; j < 8; j++) {
        const ly = 2.6 + j * 3.2;
        const lz = 0.72;
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.17, 7, 6), socketMat);
        bulb.position.set(sx, ly, lz);
        screenGroup.add(bulb);
        smallBulbAnchors.push({
          x: scrWX + sx * cosR + lz * sinR,
          y: ly,
          z: scrWZ - sx * sinR + lz * cosR,
          color: 0xffd57c,
          size: 0.19,
          haloScale: 1.3,
          haloOp: 0.66,
        });
      }
    }

    for (const sx of [-23.3, 23.3]) {
      screenGroup.add(makeBox(0.56, 1.55, 0.56, timberMat, sx, 1.75, 2.0));
    }

    g.add(screenGroup);

    // --- Cozy Stone Campfire Ring at EXACT WORLD (b.fireX, 0, b.fireZ) ---
    const fireX = fireWX - b.x;
    const fireZ = fireWZ - b.z;
    const numStones = 13;
    for (let i = 0; i < numStones; i++) {
      const a = (i / numStones) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), i % 2 === 0 ? limestoneB : darkStoneMat);
      st.position.set(fireX + Math.cos(a) * 1.72, 0.28, fireZ + Math.sin(a) * 1.72);
      st.scale.set(1.18, 0.76, 1.0);
      g.add(st);
    }
    const ashBed = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.56, 0.16, 14), darkStoneMat);
    ashBed.position.set(fireX, 0.1, fireZ);
    g.add(ashBed);

    const charredMat = new THREE.MeshStandardMaterial({ color: 0x3b291d, roughness: 0.92 });
    for (let i = 0; i < 5; i++) {
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 2.05, 7), charredMat);
      lg.position.set(fireX, 0.38, fireZ);
      lg.rotation.y = (i / 5) * Math.PI;
      lg.rotation.z = 1.16;
      g.add(lg);
    }
    smokeEmitters.push({
      x: fireWX,
      y: 1.55,
      z: fireWZ,
      rate: 0.52,
      color: 0xe8e2da,
      scaleMax: 1.95,
      timer: 0.1,
      heavy: false,
    });

    // --- 32 Cushioned Split-Log Benches / Seats placed accurately at ALL CAMP_SEATS cinema slots ---
    const cushionPalette = [0xc96f5b, 0x6f9e85, 0x7b8ec4, 0xd4a45a, 0xa8749e, 0x5da1ad];
    function createCinemaLoungeSeat(seatY, cushionHex) {
      const sg = new THREE.Group();
      const seatW = 3.2;
      const seatTopY = seatY;
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, seatW, 10), warmWoodMat);
      log.rotation.z = Math.PI * 0.5;
      log.position.set(0, seatTopY - 0.32, 0);
      sg.add(log);
      for (const sx of [-1.15, 1.15]) {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, seatTopY - 0.24, 8), timberMat);
        foot.position.set(sx, (seatTopY - 0.24) * 0.5, 0);
        sg.add(foot);
        const post = makeBox(0.16, 0.95, 0.16, timberMat, sx, seatTopY + 0.22, -0.45);
        post.rotation.x = -0.18;
        sg.add(post);
      }
      const backrest = makeBox(seatW - 0.2, 0.56, 0.14, warmWoodMat, 0, seatTopY + 0.44, -0.5);
      backrest.rotation.x = -0.18;
      sg.add(backrest);

      const cMat = new THREE.MeshStandardMaterial({ color: cushionHex, roughness: 0.9 });
      sg.add(makeBox(seatW - 0.4, 0.18, 0.78, cMat, 0, seatTopY - 0.04, 0.02));
      return sg;
    }

    // Helper: Charming Stylized Seated Ambient Spectator facing local +Z (toward cinema screen!)
    function createSeatedSpectator({ seatY, shirtHex, pantsHex, hairHex, skinHex, beanieHex = null, hasPopcorn = false, scarfHex = null }) {
      const pg = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.65 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.85 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.88 });
      const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.82 });
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x222029, roughness: 0.4 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0x3b2c22, roughness: 0.85 });

      // Pelvis resting on cushion top
      pg.add(makeBox(0.76, 0.30, 0.54, pantsMat, 0, seatY + 0.18, -0.02));
      // Bent thighs & shins + cozy shoes
      for (const sx of [-0.21, 0.21]) {
        pg.add(makeBox(0.26, 0.24, 0.58, pantsMat, sx, seatY + 0.14, 0.32));
        pg.add(makeBox(0.24, Math.max(0.45, seatY - 0.02), 0.24, pantsMat, sx, seatY * 0.52, 0.56));
        pg.add(makeBox(0.26, 0.16, 0.38, shoeMat, sx, 0.08, 0.65));
      }

      // Cozy sweater torso leaning back subtly
      const torso = makeBox(0.80, 0.88, 0.48, shirtMat, 0, seatY + 0.72, -0.08);
      torso.rotation.x = -0.07;
      pg.add(torso);
      if (scarfHex) {
        const scMat = new THREE.MeshStandardMaterial({ color: scarfHex, roughness: 0.9 });
        const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.09, 6, 12), scMat);
        scarf.rotation.x = Math.PI * 0.5;
        scarf.position.set(0, seatY + 1.14, -0.05);
        pg.add(scarf);
      }

      // Bent arms resting on lap
      for (const sx of [-0.46, 0.46]) {
        const arm = makeBox(0.22, 0.58, 0.22, shirtMat, sx, seatY + 0.78, 0.02);
        arm.rotation.x = 0.55;
        pg.add(arm);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), skinMat);
        hand.position.set(sx * 0.78, seatY + 0.48, 0.34);
        pg.add(hand);
      }

      // Optional cute popcorn bucket on front-left spectator's lap!
      if (hasPopcorn) {
        const bucketTex = makeStripeCanvasTex('#d9433b', '#fff6e8', 6);
        const bucketMat = new THREE.MeshStandardMaterial({ color: bucketTex ? 0xffffff : 0xd9433b, map: bucketTex || null, roughness: 0.65 });
        const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.38, 10), bucketMat);
        bucket.position.set(0, seatY + 0.48, 0.36);
        pg.add(bucket);
        const puffMat = new THREE.MeshStandardMaterial({ color: 0xffe89e, roughness: 0.9 });
        for (const [kx, ky, kz] of [[0, 0.22, 0], [-0.09, 0.19, 0.05], [0.09, 0.2, -0.04]]) {
          const kp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 5), puffMat);
          kp.position.set(kx, seatY + 0.48 + ky, 0.36 + kz);
          pg.add(kp);
        }
      }

      // Animated head group (slight subtle nod/sway toward screen in update()!)
      const head = new THREE.Group();
      head.position.set(0, seatY + 1.24, -0.06);
      const skull = new THREE.Mesh(new THREE.SphereGeometry(0.35, 11, 9), skinMat);
      skull.position.y = 0.24;
      head.add(skull);

      // Cozy hair dome & eyes facing +Z
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.37, 11, 9, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
      hairCap.position.set(0, 0.26, -0.03);
      hairCap.rotation.x = -0.18;
      head.add(hairCap);
      if (beanieHex) {
        const bMat = new THREE.MeshStandardMaterial({ color: beanieHex, roughness: 0.9 });
        const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.39, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), bMat);
        beanie.position.set(0, 0.31, -0.02);
        head.add(beanie);
        const pom = new THREE.Mesh(new THREE.SphereGeometry(0.11, 7, 6), bMat);
        pom.position.set(0, 0.72, -0.08);
        head.add(pom);
      } else {
        // Cozy bun / rear hair tuft
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 6), hairMat);
        bun.position.set(0, 0.24, -0.34);
        head.add(bun);
      }
      for (const ex of [-0.12, 0.12]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 6, 5), eyeMat);
        eye.position.set(ex, 0.24, 0.32);
        head.add(eye);
      }
      pg.add(head);
      pg.traverse((ch) => { if (ch.isMesh) ch.userData.noRaycast = true; });
      return { group: pg, head };
    }

    // 32 Cinema seats directly on flat dirt ground (NO green terrace blocks & NO filler NPCs!)
    CAMP_SEATS.filter((s) => s.kind === 'cinema').forEach((seat, idx) => {
      const seatRotY = Math.atan2(seat.lookX - seat.x, seat.lookZ - seat.z);
      const bench = createCinemaLoungeSeat(0.72, cushionPalette[idx % cushionPalette.length]);
      bench.position.set(seat.x - b.x, 0.04, seat.z - b.z);
      bench.rotation.y = seatRotY;
      g.add(bench);
    });

    // --- Festoon String Lights Framing Compact Flat-Dirt Cinema Clearing ---
    const poleCoords = [
      [-22, -21], [-6, -22], [12, -21], [18, -15], [18, 15], [12, 21], [-6, 22], [-22, 21],
    ];
    for (const [px, pz] of poleCoords) {
      g.add(makeBox(0.75, 0.38, 0.75, limestoneC, px, 0.14, pz));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 6.8, 8), timberMat);
      pole.position.set(px, 3.35, pz);
      g.add(pole);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 6), brassMat);
      cap.position.set(px, 6.8, pz);
      g.add(cap);
    }

    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x2a2522, roughness: 0.85 });
    const stringLinks = [
      [0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7],
    ];
    for (const [ia, ib] of stringLinks) {
      const [ax, az] = poleCoords[ia];
      const [bx, bz] = poleCoords[ib];
      const p0 = new THREE.Vector3(ax, 6.55, az);
      const p2 = new THREE.Vector3(bx, 6.55, bz);
      const mid = new THREE.Vector3((ax + bx) * 0.5, 5.15, (az + bz) * 0.5);
      const curve = new THREE.QuadraticBezierCurve3(p0, mid, p2);
      const cableGeo = new THREE.TubeGeometry(curve, 14, 0.045, 5, false);
      const cable = new THREE.Mesh(cableGeo, ropeMat);
      cable.userData.noRaycast = true;
      g.add(cable);

      const bulbsOnSpan = 6;
      for (let k = 1; k <= bulbsOnSpan; k++) {
        const pt = curve.getPoint(k / (bulbsOnSpan + 1));
        const bMesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 5), socketMat);
        bMesh.position.set(pt.x, pt.y - 0.12, pt.z);
        g.add(bMesh);
        smallBulbAnchors.push({
          x: b.x + pt.x,
          y: pt.y - 0.12,
          z: b.z + pt.z,
          color: 0xffd278,
          size: 0.135,
          haloScale: 1.08,
          haloOp: 0.68,
        });
      }
    }

    // Small firewood rack beside the campfire (in front of West screen)
    const woodRack = new THREE.Group();
    woodRack.position.set(-11.5, 0, 5.2);
    woodRack.rotation.y = 0.4;
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 4; i++) {
        const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.18, 1.5, 7), warmWoodMat);
        lg.rotation.z = Math.PI * 0.5;
        lg.position.set(0, 0.2 + row * 0.3, -0.5 + i * 0.34);
        woodRack.add(lg);
      }
    }
    g.add(woodRack);

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 10. AMPHITHEATER — Diagonal Grass-Grounded Open-Air DJ Amphitheater facing SE toward the sea!
  function buildAmphitheater(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    g.rotation.y = b.rotY || 0;
    const roofMat = makeRoofMat(b.roof);

    // Elevated 26u-wide OPEN-SKY Stone & Timber DJ Stage at local (0, 0, -16.5)
    const stageZ = -16.5;
    const stageW = 26.0;
    const stageD = 8.4;
    const deckH = b.djSpotY !== undefined ? b.djSpotY : 1.38;
    const stage = new THREE.Group();
    stage.position.set(0, 0, stageZ);

    // Solid grounded stone masonry stage base sunk into grass (-0.3 to deckH)
    stage.add(makeBox(stageW + 0.8, deckH + 0.25, stageD + 0.6, limestoneC, 0, (deckH - 0.25) * 0.5, 0));
    stage.add(makeBox(stageW + 0.1, 0.22, stageD + 0.1, warmWoodMat, 0, deckH - 0.09, 0));
    stage.add(makeBox(stageW + 0.2, 0.12, 0.18, brassMat, 0, deckH + 0.02, stageD * 0.5));

    // Outer speaker plinths matching config.js collision boxes EXACTLY:
    // world x: 171..176 (center 173.5 -> local -18.5) & 208..213 (center 210.5 -> local +18.5), z: 232..239 (local z = stageZ ± 3.5)
    for (const sx of [-18.5, 18.5]) {
      stage.add(makeBox(4.8, deckH + 0.2, 6.4, limestoneB, sx, (deckH - 0.2) * 0.5, 0));
      stage.add(makeBox(4.4, 0.18, 6.0, warmWoodMat, sx, deckH - 0.08, 0));
    }

    // Grand 9u-wide front South staircase (world z: 239.5..243.0 -> local z: +4.0..+7.5) matching getTownWalkHeight!
    const stairSteps = 6;
    const stairW = 9.0;
    const stairRun = 3.5;
    const treadD = stairRun / stairSteps;
    for (let s = 0; s < stairSteps; s++) {
      const frac = 1 - (s + 0.5) / stairSteps;
      const topY = 0.06 + (deckH - 0.06) * frac;
      const stepMat = s % 2 === 0 ? limestoneA : capStoneMat;
      // Front South stair descending +Z
      const zF = 4.0 + (s + 0.5) * treadD;
      stage.add(makeBox(stairW, topY + 0.14, treadD + 0.08, stepMat, 0, (topY - 0.14) * 0.5, zF));
      // Rear North stair descending -Z (world z: 228.0..231.5 -> local z: -7.5..-4.0)
      const zR = -4.0 - (s + 0.5) * treadD;
      stage.add(makeBox(stairW, topY + 0.14, treadD + 0.08, stepMat, 0, (topY - 0.14) * 0.5, zR));
    }
    // Subtle sloped stone stair cheek curbs framing the 9u staircases cleanly
    for (const sx of [-4.68, 4.68]) {
      const fCurb = makeBox(0.32, 0.55, 3.65, limestoneB, sx, 0.56, 5.75);
      fCurb.rotation.x = 0.36;
      stage.add(fCurb);
      const rCurb = makeBox(0.32, 0.55, 3.65, limestoneB, sx, 0.56, -5.75);
      rCurb.rotation.x = -0.36;
      stage.add(rCurb);
    }

    // Luminous DJ Booth Desk in front of walkable djSpot (local z = +1.9 on stage, plenty of space behind for DJ!)
    const boothZ = 1.9;
    const boothBody = makeBox(6.2, 1.3, 1.45, timberMat, 0, deckH + 0.66, boothZ);
    stage.add(boothBody);
    stage.add(makeBox(6.45, 0.14, 1.64, brassMat, 0, deckH + 1.34, boothZ));
    const boothFront = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 0.94), darkGlassMat);
    boothFront.position.set(0, deckH + 0.66, boothZ + 0.74);
    stage.add(boothFront);
    windowAnchors.push({ mesh: boothFront, w: 5.7, h: 0.94, color: 0xb77cff, dayOpacity: 0.36, nightOpacity: 0.96 });

    for (const dx of [-1.8, 1.8]) {
      const ttGroup = new THREE.Group();
      ttGroup.position.set(dx, deckH + 1.45, boothZ);
      const platter = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 18), ironMat);
      ttGroup.add(platter);
      const discLabel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 12), roofMat);
      ttGroup.add(discLabel);
      ttGroup.add(makeBox(0.32, 0.11, 0.06, brassMat, 0.28, 0, 0));
      stage.add(ttGroup);
      djTurntables.push(ttGroup);
    }
    stage.add(makeBox(1.45, 0.12, 0.92, ironMat, 0, deckH + 1.45, boothZ));
    for (let f = -1; f <= 1; f++) {
      stage.add(makeBox(0.08, 0.16, 0.5, brassMat, f * 0.28, deckH + 1.48, boothZ + 0.03));
    }

    // Flanking Curved Low LED Equalizer Wings spaced wide to leave a huge clear 10u rear approach!
    const eqCols = 8;
    const eqRows = 6;
    const eqBackingMat = new THREE.MeshStandardMaterial({ color: 0x1e1d29, roughness: 0.58, metalness: 0.35 });
    const eqColors = [0x4de8ff, 0x7b8fff, 0xc76bff, 0xff62b8, 0xff9f45];
    for (let c = 0; c < eqCols; c++) {
      const side = c < 4 ? -1 : 1;
      const localIdx = c < 4 ? (3 - c) : (c - 4);
      const ex = side * (5.8 + localIdx * 1.6);
      const ez = -3.15 + localIdx * 0.22;
      const ang = -side * (0.1 + localIdx * 0.12);
      const colH = 2.6 + (3 - localIdx) * 0.32;

      const panel = new THREE.Group();
      panel.position.set(ex, deckH, ez);
      panel.rotation.y = ang;
      panel.add(makeBox(1.06, colH, 0.28, eqBackingMat, 0, colH * 0.5, 0));

      for (let r = 0; r < eqRows; r++) {
        const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.26), darkGlassMat);
        slot.position.set(0, 0.45 + r * ((colH - 0.72) / (eqRows - 1)), 0.16);
        panel.add(slot);
        djEqAnchors.push({
          mesh: slot,
          col: c,
          row: r,
          rows: eqRows,
          color: eqColors[(c + Math.floor(r / 2)) % eqColors.length],
        });
      }
      stage.add(panel);
    }

    // Outer Speaker Towers matching config.js collision boxes EXACTLY (local x = ±18.5!)
    for (const sx of [-18.5, 18.5]) {
      const spk = new THREE.Group();
      spk.position.set(sx, deckH + 0.02, 0);
      spk.rotation.y = sx < 0 ? 0.26 : -0.26;
      spk.add(makeBox(2.85, 3.05, 2.25, ironMat, 0, 1.525, 0));
      spk.add(makeBox(2.45, 2.45, 1.95, ironMat, 0, 4.25, 0));
      spk.add(makeBox(2.96, 0.12, 2.35, brassMat, 0, 3.06, 0));
      for (const cy of [0.95, 2.2, 3.85, 4.9]) {
        const coneR = cy < 2.8 ? 0.65 : 0.5;
        const trim = new THREE.Mesh(new THREE.TorusGeometry(coneR, 0.05, 8, 16), brassMat);
        trim.position.set(0, cy, 1.15);
        spk.add(trim);
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(coneR, coneR * 0.62, 0.14, 14), darkGlassMat);
        cone.rotation.x = Math.PI * 0.5;
        cone.position.set(0, cy, cy < 2.8 ? 1.1 : 1.0);
        spk.add(cone);
        djSpeakerCones.push(cone);
      }
      stage.add(spk);
    }

    // Low sleek stage-edge spotlight fixtures kept clear of the central 9u staircases
    for (const lx of [-10.2, -5.4, 5.4, 10.2]) {
      stage.add(makeBox(0.55, 0.32, 0.55, ironMat, lx, deckH + 0.18, stageD * 0.5 - 0.55));
    }

    g.add(stage);

    // 4 Tall Slender Side Poles Flying Long Waving Colorful Festival Flags
    const festivalPoles = [
      { x: -23.5, z: stageZ - 0.5, h: 12.2, cA: '#ff5f7e', cB: '#ffd15c' },
      { x: 23.5,  z: stageZ - 0.5, h: 12.2, cA: '#4fe0ff', cB: '#a46bff' },
      { x: -29.0, z: 4.5,          h: 10.8, cA: '#48d69a', cB: '#ffe066' },
      { x: 29.0,  z: 4.5,          h: 10.8, cA: '#ff8a4d', cB: '#ff5ca8' },
    ];
    for (const fp of festivalPoles) {
      g.add(makeBox(0.82, 0.48, 0.82, limestoneC, fp.x, 0.16, fp.z));
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.15, fp.h, 8), ironMat);
      pole.position.set(fp.x, fp.h * 0.5, fp.z);
      g.add(pole);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), brassMat);
      finial.position.set(fp.x, fp.h + 0.08, fp.z);
      g.add(finial);

      const flagTex = makeStripeCanvasTex(fp.cA, fp.cB, 5);
      const flag = createWavingFlag({
        w: 4.6,
        h: 1.5,
        tex: flagTex,
        pennant: true,
        amp: 0.42,
        speed: 3.7,
      });
      flag.position.set(fp.x + 0.08, fp.h - 0.9, fp.z);
      flag.rotation.y = fp.x < 0 ? 0.18 : Math.PI - 0.18;
      g.add(flag);
    }

    // --- 2 Curved Grass-Grounded Stone-and-Timber Seating Tiers aligned cleanly with ALL 10 dj seats! ---
    // Circle center local (0, -69.0):
    //   Tier 1 (R = 74.0, h = 0.78) passes EXACTLY through dj_1..dj_5 (168..216, 253..257)!
    //   Tier 2 (R = 82.25, h = 1.24) passes cleanly through dj_6..dj_10 (165..219, 261..265)!
    const arcCenterZ = -69.0;
    const tiers = [
      { r: 74.0,  h: 0.78, depth: 2.65, segs: 19, sweep: 0.78 },
      { r: 82.25, h: 1.24, depth: 2.95, segs: 21, sweep: 0.80 },
    ];
    for (let ti = 0; ti < tiers.length; ti++) {
      const tier = tiers[ti];
      const dAng = tier.sweep / Math.max(1, tier.segs - 1);
      const segW = tier.r * dAng + 0.55;

      for (let i = 0; i < tier.segs; i++) {
        const ang = (i - (tier.segs - 1) * 0.5) * dAng;
        const sx = Math.sin(ang) * tier.r;
        const sz = arcCenterZ + Math.cos(ang) * tier.r;

        const block = new THREE.Group();
        block.position.set(sx, 0, sz);
        block.rotation.y = ang;

        // Solid masonry stone riser grounded straight into the lush meadow grass (-0.35 to seat cap)
        const riserH = tier.h + 0.35 - 0.14;
        const riserMat = (i + ti) % 3 === 0 ? limestoneA : (i % 2 === 0 ? limestoneB : limestoneC);
        block.add(makeBox(segW, riserH, tier.depth, riserMat, 0, -0.35 + riserH * 0.5, 0));
        block.add(makeBox(segW * 0.96, 0.22, tier.depth + 0.22, sandstoneWarm, 0, Math.max(0.06, tier.h * 0.25), 0));
        // Wooden plank seat cap at EXACT seat height tier.h!
        block.add(makeBox(segW + 0.12, 0.14, tier.depth * 0.84, warmWoodMat, 0, tier.h - 0.07, -0.06));

        if (i === 0 || i === tier.segs - 1) {
          addClimbingIvy(block, {
            x: i === 0 ? -segW * 0.3 : segW * 0.3,
            y: 0.05,
            z: tier.depth * 0.54,
            width: 1.0,
            height: tier.h * 0.95,
            side: 1,
            blossoms: true,
          });
        }
        g.add(block);
      }
    }

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 11. MARKET — Blue-slate roof market hall, 3 gently billowing striped awnings, crates of apples/oranges/veggies
  function buildMarket(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    const wallMat = makeWallMat(b.wall);
    const roofMat = makeRoofMat(b.roof);

    // Cobble market platform
    g.add(makeBox(26.8, 0.45, 16.2, sharedStoneMat, 0, 0.12, 0.8));

    // Main blue-slate market hall
    const hall = createTimberHall({ w: 24.4, h: 6.0, d: 10.6, wallMat, plinthH: 1.1 });
    hall.position.set(0, 0.3, -0.8);
    g.add(hall);

    const roof = createPitchedRoof({ w: 24.4, d: 10.6, h: 4.5, overhang: 1.2, roofMat, wallMat, ridgeAxis: 'x' });
    roof.position.set(0, 6.2, -0.8);
    g.add(roof);

    // Charming roof cupola lantern turret at center ridge
    const cupola = new THREE.Group();
    cupola.position.set(0, 10.2, -0.8);
    cupola.add(makeBox(2.8, 1.8, 2.8, wallMat, 0, 0.9, 0));
    const cupSpire = new THREE.Mesh(new THREE.ConeGeometry(2.35, 2.3, 4), roofMat);
    cupSpire.rotation.y = Math.PI * 0.25;
    cupSpire.position.y = 2.95;
    cupola.add(cupSpire);
    addWindow(cupola, { x: 0, y: 0.95, z: 1.41, w: 1.1, h: 0.95 });
    g.add(cupola);

    // 3 Open Market Arch Bays, 3 Billowing Striped Fabric Awnings & Overflowing Produce Stalls!
    const stalls = [
      { x: -7.6, colorA: '#cf4e4e', colorB: '#faf2e1', fruits: [0xd93838, 0xc42b2b] }, // Apples
      { x: 0.0,  colorA: '#e09b36', colorB: '#faf2e1', fruits: [0xf28729, 0xf7a831] }, // Oranges
      { x: 7.6,  colorA: '#4a8c62', colorB: '#faf2e1', fruits: [0x59a84a, 0x7bc255] }, // Veggies
    ];

    for (const st of stalls) {
      // Dark arched market interior recess + upper transom window
      const bayRecess = makeBox(5.4, 3.6, 0.3, darkGlassMat, st.x, 2.15, 4.45);
      g.add(bayRecess);
      g.add(makeBox(5.9, 0.3, 0.45, timberMat, st.x, 4.02, 4.5));
      addWindow(g, { x: st.x, y: 5.05, z: 4.52, w: 2.2, h: 1.05, glowColor: 0xffd584 });

      // Billowing striped fabric awning!
      const awning = createBillowingAwning({
        w: 6.4,
        d: 3.1,
        drop: 0.95,
        colorA: st.colorA,
        colorB: st.colorB,
        stripes: 8,
      });
      awning.position.set(st.x, 4.35, 4.58);
      g.add(awning);

      // Wooden market stall counter & tilted produce crates of apples/oranges/veggies
      g.add(makeBox(5.4, 1.15, 1.45, warmWoodMat, st.x, 0.92, 5.75));
      const c1 = createProduceCrate(st.fruits[0]);
      c1.position.set(st.x - 1.55, 1.5, 5.72);
      c1.rotation.x = 0.22;
      const c2 = createProduceCrate(st.fruits[1]);
      c2.position.set(st.x, 1.5, 5.72);
      c2.rotation.x = 0.22;
      const c3 = createProduceCrate(st.fruits[0]);
      c3.position.set(st.x + 1.55, 1.5, 5.72);
      c3.rotation.x = 0.22;
      g.add(c1, c2, c3);

      // Ground crates & grain sack beside stall
      const floorCrate = createProduceCrate(st.fruits[1]);
      floorCrate.position.set(st.x + 2.1, 0.34, 7.05);
      floorCrate.rotation.y = 0.25;
      g.add(floorCrate);
    }

    const b1 = createBarrel(1.0);
    b1.position.set(-11.2, 0.34, 5.8);
    const b2 = createBarrel(0.88);
    b2.position.set(11.3, 0.34, 5.9);
    g.add(b1, b2);

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 12. ARCADE — Vibrant 3D Retro Arcade & Game Hall Pavilion (Giant rooftop Red-Ball Joystick, 777 Slot Reel, Twin 3D Dice, Fanned Ace Cards, Neon Trim & Visible Glowing Cabinets!)
  // 12. TOKYO / AKIHABARA MULTI-STORY GAME CENTER (`ゲーム • ARCADE`)
  function buildArcade(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    const bodyDark = new THREE.MeshStandardMaterial({ color: 0x1e1936, roughness: 0.5, metalness: 0.3 });
    const facadeSlate = new THREE.MeshStandardMaterial({ color: 0x2c244d, roughness: 0.48, metalness: 0.28 });
    const trimBlack = new THREE.MeshStandardMaterial({ color: 0x110e21, roughness: 0.42, metalness: 0.45 });
    const neonCyan = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const neonPink = new THREE.MeshBasicMaterial({ color: 0xff2e88 });
    const neonGold = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const neonMint = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    const paperRed = new THREE.MeshStandardMaterial({ color: 0xd92638, emissive: 0x991b1b, emissiveIntensity: 0.6, roughness: 0.72 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x93f5ff, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.20 });
    const plazaTile = new THREE.MeshStandardMaterial({ color: 0x30294a, roughness: 0.7 });

    function makeTex(w, h, drawFn) {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      drawFn(c.getContext('2d'), w, h);
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    const marqueeTex = makeTex(512, 160, (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#140c36'); bg.addColorStop(0.5, '#6b114d'); bg.addColorStop(1, '#0c2747');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ff2e88'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3; ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.fillStyle = '#fef08a'; ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('ゲーム • OYUN SALONU', w / 2, 64);
      ctx.fillStyle = '#67e8f9'; ctx.font = 'bold 21px monospace';
      ctx.fillText('AKIHABARA ARCADE ★ 777 ★ UFO ★ TAIKO', w / 2, 118);
    });

    const bladeTexL = makeTex(128, 384, (ctx, w, h) => {
      ctx.fillStyle = '#140b29'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ff2e88'; ctx.lineWidth = 7; ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#fef08a'; ctx.font = 'bold 64px "Segoe UI", sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ['ゲ', 'ー', 'ム', '★'].forEach((ch, i) => ctx.fillText(ch, w / 2, 56 + i * 86));
    });

    const bladeTexR = makeTex(128, 384, (ctx, w, h) => {
      ctx.fillStyle = '#091f36'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 7; ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 54px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ['7', '7', '7', '★'].forEach((ch, i) => ctx.fillText(ch, w / 2, 56 + i * 86));
    });

    const tickerTex = makeTex(512, 64, (ctx, w, h) => {
      ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#34d399'; ctx.font = 'bold 28px monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('★ JACKPOT 777  •  BLACKJACK  •  RULET  •  SLOT ★', w / 2, h / 2);
    });

    // 1. Sleek Tokyo Sidewalk Plinth & Glowing Entrance Steps
    g.add(makeBox(26.6, 0.44, 20.4, trimBlack, 0, 0.14, 0.2));
    g.add(makeBox(25.8, 0.16, 19.6, plazaTile, 0, 0.40, 0.2));
    g.add(makeBox(7.2, 0.22, 1.8, neonCyan, 0, 0.14, 10.2));
    g.add(makeBox(6.8, 0.20, 1.5, sharedStoneMat, 0, 0.20, 10.1));

    // 2. Three-Tiered Akihabara Tower Core (Ground 1F, Mid 2F, Crown 3F)
    const hw = 22.8, hd = 15.2;
    g.add(makeBox(hw, 5.2, hd, bodyDark, 0, 3.05, -0.6));              // 1F Floor
    g.add(makeBox(hw - 1.6, 4.4, hd - 1.4, facadeSlate, 0, 7.85, -0.8)); // 2F Floor
    g.add(makeBox(hw - 4.2, 3.2, hd - 3.6, bodyDark, 0, 11.65, -1.0));   // 3F Penthouse
    // Crisp horizontal glowing neon floor bands
    g.add(makeBox(hw + 0.8, 0.22, hd + 0.8, neonCyan, 0, 5.65, -0.6));
    g.add(makeBox(hw - 0.8, 0.22, hd - 0.6, neonPink, 0, 10.05, -0.8));
    g.add(makeBox(hw - 3.4, 0.22, hd - 2.8, neonGold, 0, 13.30, -1.0));

    // 3. Curved Corner Steel Piers & Glowing Vertical Blade Signs (Left & Right!)
    for (const sx of [-1, 1]) {
      const px = sx * (hw * 0.5 + 0.15);
      g.add(makeBox(0.9, 10.2, 0.9, trimBlack, px, 5.5, 6.8));
      g.add(makeBox(0.24, 9.8, 0.24, sx < 0 ? neonPink : neonCyan, px + sx * 0.36, 5.5, 7.18));
      // Projecting Tokyo Vertical Neon Blade Tower Sign
      const blade = new THREE.Group();
      blade.position.set(sx * (hw * 0.5 + 1.55), 8.2, 6.4);
      blade.add(makeBox(1.85, 6.8, 0.45, trimBlack, 0, 0, 0));
      const bFace = new THREE.Mesh(
        new THREE.PlaneGeometry(1.55, 6.4),
        new THREE.MeshBasicMaterial({ map: sx < 0 ? bladeTexL : bladeTexR, side: THREE.DoubleSide })
      );
      bFace.position.z = 0.25;
      const bFaceBack = bFace.clone(); bFaceBack.position.z = -0.25; bFaceBack.rotation.y = Math.PI;
      blade.add(bFace, bFaceBack);
      g.add(blade);
    }

    // 4. Glass 1F Showcase Gallery: UFO Claw Catchers, Taiko Drums & Candy Cabinets!
    g.add(makeBox(16.8, 3.8, 0.2, trimBlack, 0, 2.5, 6.2));
    // 2 Bright UFO Claw Catcher Machines (Left side)
    for (const cx of [-6.4, -3.6]) {
      const ufo = new THREE.Group();
      ufo.position.set(cx, 0.5, 6.8);
      ufo.add(makeBox(1.8, 1.3, 1.3, new THREE.MeshStandardMaterial({ color: cx < -5 ? 0xf43f8e : 0x38bdf8, roughness: 0.35 }), 0, 0.65, 0));
      ufo.add(makeBox(1.72, 1.65, 1.2, glassMat, 0, 2.1, 0));
      ufo.add(makeBox(1.84, 0.35, 1.32, neonGold, 0, 3.05, 0));
      // Tiny plushie prizes inside claw box
      for (const [px, col] of [[-0.4, 0xfde047], [0.1, 0xff9ec7], [0.45, 0x86efac]]) {
        const plush = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 6), new THREE.MeshStandardMaterial({ color: col, roughness: 0.9 }));
        plush.position.set(px, 1.5, 0.1);
        ufo.add(plush);
      }
      g.add(ufo);
    }
    // 2 Taiko-Style Rhythm Drums & Glowing Candy Cabinets (Right side)
    for (const tx of [3.6, 6.4]) {
      const cab = new THREE.Group();
      cab.position.set(tx, 0.5, 6.8);
      cab.add(makeBox(1.6, 3.1, 1.25, new THREE.MeshStandardMaterial({ color: tx < 5 ? 0xef4444 : 0x6366f1, roughness: 0.4 }), 0, 1.55, 0));
      cab.add(makeBox(1.36, 1.1, 0.12, tx < 5 ? neonGold : neonMint, 0, 2.25, 0.62));
      if (tx < 5) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.36, 12), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }));
        drum.rotation.x = Math.PI * 0.35;
        drum.position.set(0, 1.25, 0.72);
        cab.add(drum);
      }
      g.add(cab);
    }
    // Front Glass Pane
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 3.8), glassMat);
    frontGlass.position.set(0, 2.5, 7.62);
    g.add(frontGlass);

    // 5. South Entrance Canopy, Warm Red Cho-Chin Paper Lanterns & Glowing LED Ticker!
    addWoodenDoor(g, { x: 0, y: 0.45, z: 7.05, rotY: 0, w: 3.2, h: 3.5 });
    g.add(makeBox(6.6, 0.36, 2.6, trimBlack, 0, 4.35, 8.2));
    g.add(makeBox(6.8, 0.16, 2.75, neonPink, 0, 4.55, 8.2));
    // Red Japanese Cho-Chin Paper Lanterns hanging cleanly along the canopy!
    for (const lx of [-2.8, -1.6, 1.6, 2.8]) {
      const lnt = new THREE.Mesh(new THREE.SphereGeometry(0.40, 10, 8), paperRed);
      lnt.scale.set(0.85, 1.15, 0.85);
      lnt.position.set(lx, 3.72, 9.2);
      g.add(lnt);
      smallBulbAnchors.push({ x: b.x + lx, y: 3.72, z: b.z + 9.2, color: 0xff9b7a, size: 0.18, haloScale: 1.8, haloOp: 0.82 });
    }
    // Main Glowing Marquee Signboard on 2F
    const mFace = new THREE.Mesh(
      new THREE.PlaneGeometry(15.2, 3.4),
      new THREE.MeshBasicMaterial({ map: marqueeTex || null, color: marqueeTex ? 0xffffff : 0xfde047 })
    );
    mFace.position.set(0, 7.85, 6.42);
    g.add(makeBox(15.8, 3.85, 0.42, trimBlack, 0, 7.85, 6.18));
    g.add(mFace);
    // Horizontal LED Ticker Strip under marquee
    if (tickerTex) {
      const tFace = new THREE.Mesh(new THREE.PlaneGeometry(14.8, 1.1), new THREE.MeshBasicMaterial({ map: tickerTex }));
      tFace.position.set(0, 5.15, 7.66);
      g.add(tFace);
    }

    // 6. Rooftop Mecha-Joystick & Giant Gachapon Capsule Crown!
    const joy = new THREE.Group();
    joy.position.set(-2.6, 13.4, -0.6);
    joy.add(makeBox(6.2, 1.1, 4.0, trimBlack, 0, 0.55, 0));
    joy.add(makeBox(6.4, 0.16, 4.2, neonCyan, 0, 1.12, 0));
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.3, 12), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 }));
    shaft.position.set(-1.3, 2.3, 0);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1.08, 16, 12), new THREE.MeshStandardMaterial({ color: 0xff2e88, roughness: 0.16 }));
    ball.position.set(-1.3, 3.7, 0);
    joy.add(shaft, ball);
    for (const [bx, bz, mat] of [[0.9, 0.55, neonGold], [2.1, -0.35, neonCyan], [1.1, -0.85, neonMint]]) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.26, 12), mat);
      btn.position.set(bx, 1.32, bz);
      joy.add(btn);
    }
    g.add(joy);

    // Giant Glowing Gachapon Capsule Dome beside Joystick!
    const gacha = new THREE.Group();
    gacha.position.set(4.6, 13.4, -1.0);
    gacha.add(makeBox(3.4, 2.2, 3.4, neonPink, 0, 1.1, 0));
    const domeTop = new THREE.Mesh(new THREE.SphereGeometry(1.9, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), glassMat);
    domeTop.position.y = 2.2;
    gacha.add(domeTop);
    for (const [gx, gz, col] of [[-0.7, 0.4, 0xfde047], [0.6, -0.4, 0x38bdf8], [0.1, 0.7, 0x4ade80], [-0.4, -0.7, 0xf43f8e]]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.25 }));
      cap.position.set(gx, 2.65, gz);
      gacha.add(cap);
    }
    g.add(gacha);

    // Exterior warm cyan street light glow at front entrance plaza
    streetLampAnchors.push({ x: b.x, bulbY: 4.5, z: b.z + 10.6, groundY: 0.04, color: 0x67e8f9, radius: 9.2 });

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 13. GARAGE — Mechanic & Tuning Workshop (462, 118): wrench-and-gear rooftop sign, 2-post hydraulic lift, pegboards, red tool chests, engine hoist, diagnostic cart, tires, oil drums, South (+Z) vehicle exit bay (rotY = 0), West pedestrian door (444, 122), clean wooden/iron Workshop Exit Arch at (498, 144)!
  function buildGarage(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    const wallMat = makeWallMat(b.wall);
    const roofMat = makeRoofMat(b.roof);

    const carLocalX = (b.carStartX !== undefined ? b.carStartX : 462) - b.x;
    const carLocalZ = (b.carStartZ !== undefined ? b.carStartZ : 120) - b.z;
    garageCarHome = {
      localX: carLocalX,
      localY: 0.33,
      localZ: carLocalZ,
      worldX: b.x + carLocalX,
      worldZ: b.z + carLocalZ,
      rotY: 0, // Front hood (+Z local) points straight South (+Z world) out of the wide bay toward (462, 129..144)!
    };

    // Procedural canvas textures for Vintage Wrench-Gear Sign, Tool Pegboard, Diagnostic Screen & Exit Arch
    function makeWorkshopSignTex() {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 160;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#253340';
      ctx.fillRect(0, 0, 512, 160);
      ctx.strokeStyle = '#e8aa42';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 496, 144);
      ctx.fillStyle = '#f5ead3';
      ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TAMİR & MODİFİYE', 256, 68);
      ctx.fillStyle = '#e8aa42';
      ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('MEKANİK ATÖLYESİ • 7/24 SERVİS', 256, 118);
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function makePegboardTex() {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#4a5560';
      ctx.fillRect(0, 0, 256, 128);
      ctx.fillStyle = '#2d343b';
      for (let y = 10; y < 128; y += 12) {
        for (let x = 10; x < 256; x += 12) {
          ctx.fillRect(x, y, 3, 3);
        }
      }
      // Painted silhouettes of hanging wrenches & screwdrivers
      ctx.fillStyle = '#cfd8e3';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(22 + i * 24, 22, 6, 44 + (i % 3) * 14);
        ctx.beginPath();
        ctx.arc(25 + i * 24, 22, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#d9483b';
      ctx.fillRect(182, 26, 14, 34);
      ctx.fillStyle = '#f0be3e';
      ctx.fillRect(208, 26, 14, 34);
      ctx.fillStyle = '#cfd8e3';
      ctx.fillRect(187, 60, 4, 48);
      ctx.fillRect(213, 60, 4, 48);
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function makeDiagScreenTex() {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 160;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#0e1f26';
      ctx.fillRect(0, 0, 256, 160);
      ctx.strokeStyle = '#38d9a9';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, 240, 144);
      ctx.beginPath();
      for (let x = 20; x < 236; x += 6) {
        const y = 78 + Math.sin(x * 0.14) * 28 + Math.cos(x * 0.35) * 10;
        if (x === 20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = '#6cf2ff';
      ctx.font = 'bold 18px monospace';
      ctx.fillText('RPM: 3420  OBD: OK', 20, 34);
      ctx.fillStyle = '#ffd166';
      ctx.fillText('TEMP: 89°C  TURBO', 20, 136);
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    function makeExitArchSignTex() {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#4a3524';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = '#e3b44c';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 496, 112);
      ctx.fillStyle = '#f5ebd6';
      ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚙ ATÖLYE ÇIKIŞI →', 256, 66);
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    // Concrete workshop & driveway slab + checkerboard bay floor centered under the 2-post lift
    const checkerFloorTex = makeCheckerCanvasTex('#4e545c', '#c8cdd4', 12, 10);
    const bayFloorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: checkerFloorTex, roughness: 0.78 });
    g.add(makeBox(31.2, 0.35, 20.6, sharedStoneMat, 0, 0.08, 0.2));
    g.add(makeBox(24.0, 0.08, 15.8, bayFloorMat, 0, 0.28, 0.6));

    // Solid North rear wall (local z = -9.2) & solid East side wall (local x = +14.6)
    g.add(makeBox(30.4, 7.2, 1.1, wallMat, 0, 3.6, -9.2));
    g.add(makeBox(30.8, 1.2, 1.3, sharedStoneMat, 0, 0.6, -9.2));
    g.add(makeBox(1.1, 7.2, 19.6, wallMat, 14.6, 3.6, 0.2));
    g.add(makeBox(1.3, 1.2, 19.8, sharedStoneMat, 14.6, 0.6, 0.2));

    // West side wall with pedestrian door aligned cleanly toward doorX = 444, doorZ = 122 (local z = +4.0)!
    g.add(makeBox(1.1, 7.2, 19.6, wallMat, -14.6, 3.6, 0.2));
    g.add(makeBox(1.3, 1.2, 19.8, sharedStoneMat, -14.6, 0.6, 0.2));
    addWoodenDoor(g, { x: -15.16, y: 0.25, z: 4.0, rotY: -Math.PI * 0.5, w: 2.1, h: 3.0 });
    const westAwning = createBillowingAwning({ w: 4.6, d: 1.9, drop: 0.65, colorA: '#3d6378', colorB: '#f2ece1', stripes: 6 });
    westAwning.position.set(-15.15, 3.85, 4.0);
    westAwning.rotation.y = -Math.PI * 0.5;
    g.add(westAwning);
    addWindow(g, { x: -15.16, y: 3.4, z: -2.4, rotY: -Math.PI * 0.5, w: 2.4, h: 1.9, glowColor: 0xffd584 });

    // South / Bottom (+Z) Wall split wide open around the 14.8u vehicle bay (local x: -7.4..+7.4, facing (462, 129..144)!)
    const rollMat = new THREE.MeshStandardMaterial({ color: 0x87929e, roughness: 0.45, metalness: 0.55 });
    for (const sx of [-1, 1]) {
      // Flanking workshop wing walls
      g.add(makeBox(7.2, 7.2, 1.1, wallMat, sx * 11.0, 3.6, 9.6));
      g.add(makeBox(7.4, 1.2, 1.3, sharedStoneMat, sx * 11.0, 0.6, 9.6));
      addWindow(g, { x: sx * 11.0, y: 3.55, z: 10.18, w: 2.6, h: 2.0, glowColor: 0xffd584 });
      // Corner & bay stone piers
      g.add(makeBox(1.4, 7.2, 1.4, sharedStoneMat, sx * 14.6, 3.6, 9.6));
      g.add(makeBox(1.4, 7.2, 1.4, sharedStoneMat, sx * 7.4, 3.6, 9.6));
      g.add(makeBox(1.56, 0.35, 1.56, ironMat, sx * 7.4, 7.05, 9.6));
    }
    // Overhead rolled-up corrugated shutter bay header across South (+Z) exit!
    g.add(makeBox(15.6, 1.4, 1.15, wallMat, 0, 6.5, 9.6));
    for (let s = 0; s < 4; s++) {
      g.add(makeBox(14.2, 0.28, 0.26, s % 2 === 0 ? rollMat : ironMat, 0, 5.72 - s * 0.26, 9.68));
    }
    // Yellow/black safety bollards framing South vehicle exit bay (clear ~14.4u)
    const hazardYel = new THREE.MeshStandardMaterial({ color: 0xf0be3e, roughness: 0.45 });
    for (const bx of [-7.9, 7.9]) {
      const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, 1.35, 10), hazardYel);
      bol.position.set(bx, 0.68, 10.6);
      g.add(bol);
      g.add(makeBox(0.56, 0.16, 0.56, ironMat, bx, 1.12, 10.6));
    }

    // --- MECHANIC & TUNING INTERIOR EQUIPMENT (clearly visible through the wide South bay!) ---
    // 1. 2-Post Hydraulic Mechanic Lift framing the sports car (clear width 7.6u -> car drives straight South!)
    const liftBlueMat = new THREE.MeshStandardMaterial({ color: 0x2f6ba8, roughness: 0.42, metalness: 0.45 });
    const liftArmMat = new THREE.MeshStandardMaterial({ color: 0xe3a834, roughness: 0.48, metalness: 0.4 });
    for (const sx of [-3.9, 3.9]) {
      g.add(makeBox(0.92, 0.22, 1.1, ironMat, sx, 0.36, 1.4));
      g.add(makeBox(0.46, 5.9, 0.48, liftBlueMat, sx, 3.3, 1.4));
      // Articulated lift arms folded parallel along floor outside car path
      g.add(makeBox(0.2, 0.16, 1.9, liftArmMat, sx - Math.sign(sx) * 0.45, 0.46, 0.45));
      g.add(makeBox(0.2, 0.16, 1.9, liftArmMat, sx - Math.sign(sx) * 0.45, 0.46, 2.35));
    }
    // Overhead hydraulic cross-beam arch high above car
    g.add(makeBox(8.4, 0.38, 0.48, liftBlueMat, 0, 6.2, 1.4));
    g.add(makeBox(0.32, 0.55, 0.26, hazardYel, -3.9, 2.55, 1.72)); // Hydraulic control switch box

    // 2. Tool Pegboards along North rear wall & East wall + Heavy Workbenches
    const pegTex = makePegboardTex();
    const pegMat = new THREE.MeshStandardMaterial({ color: pegTex ? 0xffffff : 0x4a5560, map: pegTex || null, roughness: 0.72 });
    g.add(makeBox(7.2, 2.45, 0.12, pegMat, -4.2, 3.2, -8.52));
    g.add(makeBox(6.8, 2.45, 0.12, pegMat, 4.8, 3.2, -8.52));
    g.add(makeBox(0.12, 2.45, 6.4, pegMat, 13.95, 3.2, -3.2));
    // North workbenches under pegboards
    g.add(makeBox(15.2, 1.15, 1.65, ironMat, 0.2, 0.85, -7.8));
    g.add(makeBox(15.6, 0.16, 1.85, warmWoodMat, 0.2, 1.48, -7.8));

    // 3. Rolling Red Tool Chests (with silver drawer pulls)
    const toolRedMat = new THREE.MeshStandardMaterial({ color: 0xc93b3b, roughness: 0.42, metalness: 0.35 });
    for (const [cx, cz, rot] of [[-9.6, -6.2, 0.08], [10.4, -5.8, -0.32]]) {
      const chest = new THREE.Group();
      chest.position.set(cx, 0.32, cz);
      chest.rotation.y = rot;
      chest.add(makeBox(3.1, 1.85, 1.35, toolRedMat, 0, 1.02, 0));
      for (let d = 0; d < 4; d++) {
        chest.add(makeBox(2.65, 0.08, 0.08, capStoneMat, 0, 0.55 + d * 0.38, 0.7));
      }
      for (const [wx, wz] of [[-1.2, 0.48], [1.2, 0.48], [-1.2, -0.48], [1.2, -0.48]]) {
        const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.14, 8), ironMat);
        caster.rotation.z = Math.PI * 0.5;
        caster.position.set(wx, 0.1, wz);
        chest.add(caster);
      }
      g.add(chest);
    }

    // 4. Chain Engine Hoist (Giraffe Crane) holding a miniature V8 block on East side clear of exit path!
    const hoist = new THREE.Group();
    hoist.position.set(9.8, 0.32, 2.2);
    hoist.rotation.y = -0.65;
    hoist.add(makeBox(0.24, 0.2, 3.2, toolRedMat, -0.95, 0.18, 0));
    hoist.add(makeBox(0.24, 0.2, 3.2, toolRedMat, 0.95, 0.18, 0));
    hoist.add(makeBox(2.2, 0.24, 0.34, toolRedMat, 0, 0.24, -1.4));
    hoist.add(makeBox(0.28, 3.2, 0.28, toolRedMat, 0, 1.8, -1.35));
    const boom = makeBox(0.24, 0.26, 3.2, toolRedMat, 0, 3.65, -0.1);
    boom.rotation.x = -0.25;
    hoist.add(boom);
    // Steel hoist chain + suspended miniature engine block
    const hoistChain = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.65, 6), ironMat);
    hoistChain.position.set(0, 3.15, 1.25);
    hoist.add(hoistChain);
    const engMat = new THREE.MeshStandardMaterial({ color: 0xaab2bd, roughness: 0.38, metalness: 0.65 });
    hoist.add(makeBox(1.15, 0.92, 1.05, engMat, 0, 2.05, 1.25));
    hoist.add(makeBox(1.38, 0.22, 0.85, toolRedMat, 0, 2.55, 1.25));
    g.add(hoist);

    // 5. Rolling Diagnostic Screen Cart beside car (-7.6, 1.2)
    const diagTex = makeDiagScreenTex();
    const diagCart = new THREE.Group();
    diagCart.position.set(-7.6, 0.32, 1.2);
    diagCart.rotation.y = 0.42;
    diagCart.add(makeBox(1.65, 1.75, 1.25, ironMat, 0, 0.95, 0));
    const monHead = new THREE.Group();
    monHead.position.set(0, 2.45, -0.1);
    monHead.rotation.x = -0.24;
    monHead.add(makeBox(1.9, 1.25, 0.22, ironMat, 0, 0, 0));
    const monScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.68, 1.02),
      new THREE.MeshBasicMaterial({ color: 0xffffff, map: diagTex || null })
    );
    monScreen.position.z = 0.13;
    monHead.add(monScreen);
    diagCart.add(monHead);
    g.add(diagCart);
    smallBulbAnchors.push({ x: b.x - 7.6, y: 2.7, z: b.z + 1.4, color: 0x4de8c8, size: 0.14, haloScale: 1.5, haloOp: 0.45 });

    // 6. Warm Overhead Workshop Pendant Lamps suspended along garage interior beams!
    for (const [lx, lz] of [[-4.8, 3.6], [4.8, 3.6], [-4.8, -3.2], [4.8, -3.2]]) {
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.42, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0x3b4d42, roughness: 0.45, metalness: 0.5, side: THREE.DoubleSide }));
      shade.position.set(lx, 6.25, lz);
      g.add(shade);
      smallBulbAnchors.push({ x: b.x + lx, y: 6.02, z: b.z + lz, color: 0xffd78c, size: 0.16, haloScale: 1.85, haloOp: 0.72 });
    }

    // Industrial-Cozy Pitched Roof + Clerestory Skylight Monitor (NO F1 checkered flags!)
    const roof = createPitchedRoof({ w: 31.2, d: 20.6, h: 4.5, overhang: 1.25, roofMat, wallMat, ridgeAxis: 'x' });
    roof.position.set(0, 7.1, 0.2);
    g.add(roof);

    g.add(makeBox(12.2, 1.25, 3.2, wallMat, 0, 11.1, 0.2));
    g.add(makeBox(13.0, 0.28, 3.8, roofMat, 0, 11.82, 0.2));
    const skyGlass = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 0.78), darkGlassMat);
    skyGlass.position.set(0, 11.15, 1.82);
    g.add(skyGlass);
    windowAnchors.push({ mesh: skyGlass, w: 10.8, h: 0.78, color: 0xffdf96, dayOpacity: 0.24, nightOpacity: 0.88 });

    // --- VINTAGE WRENCH-AND-GEAR ROOFTOP SIGN (replaces F1 checkered flags!) ---
    const wsSign = new THREE.Group();
    wsSign.position.set(0, 9.65, 10.55);
    for (const bx of [-4.6, 4.6]) {
      wsSign.add(makeBox(0.24, 2.5, 0.24, ironMat, bx, -1.2, -0.5));
    }
    wsSign.add(makeBox(12.4, 2.65, 0.36, ironMat, 0, 0, 0));
    const wsTex = makeWorkshopSignTex();
    const wsFace = new THREE.Mesh(
      new THREE.PlaneGeometry(11.8, 2.3),
      new THREE.MeshStandardMaterial({
        color: wsTex ? 0xffffff : 0xf5ead3,
        map: wsTex || null,
        emissive: 0xffe099,
        emissiveMap: wsTex || null,
        emissiveIntensity: 0.22,
        roughness: 0.5,
      })
    );
    wsFace.position.z = 0.2;
    wsSign.add(wsFace);
    // 3D Metallic Toothed Gear & Bold Crossed Wrench emblem crowning the rooftop sign!
    const gearG = new THREE.Group();
    gearG.position.set(0, 2.25, 0.1);
    const gearRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.26, 8, 20), brassMat);
    gearG.add(gearRing);
    for (let t = 0; t < 10; t++) {
      const a = (t / 10) * Math.PI * 2;
      const tooth = makeBox(0.32, 0.44, 0.28, brassMat, Math.cos(a) * 1.18, Math.sin(a) * 1.18, 0);
      tooth.rotation.z = a + Math.PI * 0.5;
      gearG.add(tooth);
    }
    const wrenchMat = new THREE.MeshStandardMaterial({ color: 0xdce3eb, roughness: 0.25, metalness: 0.78 });
    const wrHandle = makeBox(0.34, 3.0, 0.22, wrenchMat, 0, 0, 0.22);
    wrHandle.rotation.z = 0.72;
    gearG.add(wrHandle);
    for (const wy of [-1.42, 1.42]) {
      const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.12, 6, 12, Math.PI * 1.35), wrenchMat);
      jaw.position.set(-Math.sin(0.72) * wy, Math.cos(0.72) * wy, 0.24);
      jaw.rotation.z = 0.72 + (wy > 0 ? 1.1 : -2.0);
      gearG.add(jaw);
    }
    wsSign.add(gearG);
    g.add(wsSign);

    // --- 3D DRIVABLE CUSTOMIZABLE SPORTS CAR facing South (+Z, rotY = 0) straight out of the bay! ---
    garageCarGroup = new THREE.Group();
    garageCarGroup.position.set(garageCarHome.localX, garageCarHome.localY, garageCarHome.localZ);
    garageCarGroup.rotation.y = garageCarHome.rotY;

    carBodyMat = new THREE.MeshStandardMaterial({
      color: 0xe84855,
      roughness: 0.26,
      metalness: 0.45,
    });
    const carTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e2129, roughness: 0.5, metalness: 0.4 });
    const cabinGlassMat = new THREE.MeshStandardMaterial({ color: 0x222c3a, roughness: 0.18, metalness: 0.65 });
    const rimAlloyMat = new THREE.MeshStandardMaterial({ color: 0xdfe5ed, roughness: 0.25, metalness: 0.8 });

    garageCarGroup.add(makeBox(2.95, 0.24, 6.05, carTrimMat, 0, 0.42, 0));
    garageCarGroup.add(makeBox(2.82, 0.68, 5.75, carBodyMat, 0, 0.78, 0));
    const hood = makeBox(2.68, 0.36, 1.95, carBodyMat, 0, 0.96, 1.85);
    hood.rotation.x = 0.16;
    garageCarGroup.add(hood);

    const cabin = makeBox(2.32, 0.68, 2.55, cabinGlassMat, 0, 1.38, -0.25);
    garageCarGroup.add(cabin);
    const roofCap = makeBox(2.18, 0.14, 1.85, carBodyMat, 0, 1.74, -0.35);
    garageCarGroup.add(roofCap);

    for (const sx of [-0.88, 0.88]) {
      garageCarGroup.add(makeBox(0.1, 0.52, 0.32, carTrimMat, sx, 1.34, -2.55));
    }
    const wingBlade = makeBox(2.86, 0.12, 0.62, carBodyMat, 0, 1.62, -2.62);
    wingBlade.rotation.x = -0.14;
    garageCarGroup.add(wingBlade);

    // Bright emissive headlight/taillight lenses mounted on car (move smoothly with the car!)
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xff3b4e });
    for (const sx of [-0.95, 0.95]) {
      const hl = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.22), hlMat);
      hl.position.set(sx, 0.82, 2.89);
      garageCarGroup.add(hl);

      const tl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), tlMat);
      tl.rotation.y = Math.PI;
      tl.position.set(sx, 0.88, -2.89);
      garageCarGroup.add(tl);
    }

    // 4 Wide Spinning Sports Wheels with Alloy Spokes
    const tireGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.44, 16);
    tireGeo.rotateZ(Math.PI * 0.5);
    const hubGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.46, 12);
    hubGeo.rotateZ(Math.PI * 0.5);
    const tireRubberMat = new THREE.MeshStandardMaterial({ color: 0x1c1d21, roughness: 0.88 });

    garageCarWheels.length = 0;
    for (const sx of [-1.38, 1.38]) {
      for (const sz of [-1.78, 1.82]) {
        const wPivot = new THREE.Group();
        wPivot.position.set(sx, 0.54, sz);
        wPivot.add(new THREE.Mesh(tireGeo, tireRubberMat));
        wPivot.add(new THREE.Mesh(hubGeo, rimAlloyMat));
        wPivot.add(makeBox(0.49, 0.58, 0.08, ironMat, 0, 0, 0));
        wPivot.add(makeBox(0.49, 0.08, 0.58, ironMat, 0, 0, 0));
        garageCarGroup.add(wPivot);
        garageCarWheels.push(wPivot);
      }
    }
    g.add(garageCarGroup);

    // Stacked Rubber Tires & Painted Oil Drums safely clear of both doors & South vehicle exit bay
    const flatTireGeo = new THREE.TorusGeometry(0.46, 0.2, 8, 16);
    flatTireGeo.rotateX(Math.PI * 0.5);
    const tireStacks = [
      [-11.8, 11.4, 4],
      [-10.4, 11.6, 2],
      [11.2, 11.4, 3],
      [12.4, -3.5, 4],
    ];
    for (const [tx, tz, count] of tireStacks) {
      for (let k = 0; k < count; k++) {
        const tr = new THREE.Mesh(flatTireGeo, tireRubberMat);
        tr.position.set(tx + (k % 2) * 0.06, 0.42 + k * 0.37, tz);
        g.add(tr);
      }
    }

    const drumColors = [0xd6493e, 0x3b78b8, 0xe3b13b, 0x2c3238];
    const drumPositions = [
      [-16.0, -5.2, 0],
      [-16.1, -3.7, 1],
      [12.8, 11.4, 2],
      [12.8, 7.6, 3],
    ];
    for (const [dx, dz, ci] of drumPositions) {
      const dMat = new THREE.MeshStandardMaterial({ color: drumColors[ci], roughness: 0.48, metalness: 0.35 });
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 1.45, 12), dMat);
      drum.position.set(dx, 0.95, dz);
      g.add(drum);
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.04, 6, 12), ironMat);
      rib.rotation.x = Math.PI * 0.5;
      rib.position.set(dx, 1.0, dz);
      g.add(rib);
    }

    // --- CLEAN WOODEN / IRON WORKSHOP EXIT ARCH at (GARAGE_RACE_ROAD.gateX, GARAGE_RACE_ROAD.gateZ) = (498, 144)! ---
    const gate = new THREE.Group();
    gate.name = 'garage_workshop_exit_arch';
    gate.position.set(GARAGE_RACE_ROAD.gateX - b.x, 0, GARAGE_RACE_ROAD.gateZ - b.z);
    const roadHalfSpan = GARAGE_RACE_ROAD.halfW + 1.85; // wide clear opening inside fence gap z: 135..153!

    for (const sz of [-roadHalfSpan, roadHalfSpan]) {
      // Limestone footing pier + sturdy dark-oak column + iron collar bands
      gate.add(makeBox(1.9, 1.1, 1.9, limestoneB, 0, 0.42, sz));
      gate.add(makeBox(1.05, 8.6, 1.05, timberMat, 0, 5.1, sz));
      for (const hy of [2.5, 5.8, 8.8]) {
        gate.add(makeBox(1.22, 0.24, 1.22, ironMat, 0, hy, sz));
      }
      // Subtle iron diagonal knee brace
      const brace = makeBox(0.24, 2.3, 0.24, ironMat, 0, 7.6, sz - Math.sign(sz) * 1.15);
      brace.rotation.x = Math.sign(sz) * 0.72;
      gate.add(brace);

      // Warm hanging iron coach lantern mounted toward road
      const lArm = makeBox(0.14, 0.14, 1.25, ironMat, 0, 6.2, sz - Math.sign(sz) * 0.9);
      gate.add(lArm);
      const lGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.44, 6), new THREE.MeshBasicMaterial({ color: 0xffe49c }));
      lGlass.position.set(0, 5.75, sz - Math.sign(sz) * 1.35);
      gate.add(lGlass);
      smallBulbAnchors.push({
        x: GARAGE_RACE_ROAD.gateX,
        y: 5.75,
        z: GARAGE_RACE_ROAD.gateZ + sz - Math.sign(sz) * 1.35,
        color: 0xffcf70,
        size: 0.22,
        haloScale: 1.5,
        haloOp: 0.75,
      });
    }

    // Overhead dark timber crossbeam & subtle wrought-iron arch truss
    const spanLen = roadHalfSpan * 2 + 1.8;
    gate.add(makeBox(1.15, 0.65, spanLen, timberMat, 0, 9.2, 0));
    gate.add(makeBox(1.28, 0.22, spanLen + 0.4, ironMat, 0, 9.58, 0));
    const archIron = new THREE.Mesh(new THREE.TorusGeometry(roadHalfSpan - 0.2, 0.16, 8, 28, Math.PI), ironMat);
    archIron.rotation.y = Math.PI * 0.5;
    archIron.scale.set(1, 0.22, 1);
    archIron.position.set(0, 8.15, 0);
    gate.add(archIron);

    // Vintage wooden Workshop Exit signboard reading "ATÖLYE ÇIKIŞI →"
    const exitTex = makeExitArchSignTex();
    const exitBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(spanLen - 3.0, 2.15),
      new THREE.MeshStandardMaterial({
        color: exitTex ? 0xffffff : 0xf5ebd6,
        map: exitTex || null,
        roughness: 0.6,
        side: THREE.DoubleSide,
      })
    );
    exitBoard.position.set(-0.62, 8.6, 0);
    exitBoard.rotation.y = -Math.PI * 0.5;
    gate.add(exitBoard);
    gate.add(makeBox(0.24, 2.35, spanLen - 2.7, timberMat, -0.46, 8.6, 0));

    gate.traverse((ch) => { if (ch.isMesh) ch.userData.noRaycast = true; });
    g.add(gate);

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 14. CAFE — Sahil Kafesi aligned EXACTLY with getTownWalkHeight (deck y=0.86 at z: 209.5..213.5, wide wooden veranda stairs z: 213.5..216.5), striped awning, terrace tables & chimney smoke!
  function buildCafe(b) {
    const g = new THREE.Group();
    g.position.set(b.x, 0, b.z);
    g.rotation.y = b.rotY || 0;
    const wallMat = makeWallMat(b.wall);
    const roofMat = makeRoofMat(b.roof);

    const deckH = 0.86; // Matches getTownWalkHeight(x, z) exactly!
    // Raised Coastal Timber Deck spanning local z: -8.0..+9.5 (front edge world z = 213.5!)
    g.add(makeBox(26.4, 0.28, 17.5, warmWoodMat, 0, deckH - 0.14, 0.75));
    for (const px of [-12.4, -6.2, 0, 6.2, 12.4]) {
      for (const pz of [-7.6, 0.8, 9.1]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, deckH + 0.35, 8), timberMat);
        piling.position.set(px, (deckH - 0.35) * 0.5, pz);
        g.add(piling);
      }
    }

    // Full-Width Walkable Front Wooden Veranda Stairs (world z: 213.5..216.5 -> local z: +9.5..+12.5, x: -11.5..+11.5!)
    const cafeSteps = 5;
    const cafeStairRun = 3.0;
    const treadD = cafeStairRun / cafeSteps;
    for (let s = 0; s < cafeSteps; s++) {
      const frac = 1 - (s + 0.5) / cafeSteps;
      const topY = 0.06 + (deckH - 0.06) * frac;
      const zS = 9.5 + (s + 0.5) * treadD;
      g.add(makeBox(23.0, topY + 0.1, treadD + 0.08, s % 2 === 0 ? warmWoodMat : lightWoodMat, 0, (topY - 0.1) * 0.5, zS));
    }
    // Low side stair curb stringers framing the 23u coastal veranda steps
    for (const sx of [-11.68, 11.68]) {
      const curb = makeBox(0.32, 0.38, 3.15, timberMat, sx, 0.36, 11.0);
      curb.rotation.x = 0.26;
      g.add(curb);
    }

    // Cozy Timber Deck Railings along West & East outer wings (front stairs remain 100% unobstructed!)
    const railH = 0.98;
    for (const sx of [-13.0, 13.0]) {
      g.add(makeBox(0.16, 0.14, 17.5, warmWoodMat, sx, deckH + railH, 0.75));
      g.add(makeBox(0.12, 0.1, 17.5, lightWoodMat, sx, deckH + railH * 0.52, 0.75));
      for (let rz = -7.8; rz <= 9.2; rz += 4.25) {
        g.add(makeBox(0.22, railH + 0.15, 0.22, timberMat, sx, deckH + railH * 0.5, rz));
      }
    }

    // Classic Red-and-White Coastal Life Preserver Ring mounted cleanly on East veranda wing railing!
    const ringGroup = new THREE.Group();
    ringGroup.position.set(13.22, deckH + 0.62, 6.4);
    ringGroup.rotation.y = Math.PI * 0.5;
    const whiteRingMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.6 });
    const redBandMat = new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.55 });
    ringGroup.add(new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.16, 10, 20), whiteRingMat));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.22, 10), redBandMat);
      band.position.set(Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0);
      band.rotation.z = a;
      ringGroup.add(band);
    }
    g.add(ringGroup);

    // Cozy Half-Timbered Café Cottage positioned so front wall sits right at local z = +5.5 (world z = 209.5!), door centered at (0, 0.86, 5.5)!
    const cottage = createTimberHall({ w: 16.0, h: 5.4, d: 9.8, wallMat, plinthH: 0.85 });
    cottage.position.set(-3.4, deckH, 0.6);
    g.add(cottage);

    const roof = createPitchedRoof({ w: 16.0, d: 9.8, h: 4.3, overhang: 1.15, roofMat, wallMat, ridgeAxis: 'x' });
    roof.position.set(-3.4, deckH + 5.3, 0.6);
    g.add(roof);

    addDormer(g, { x: -3.4, y: deckH + 6.1, z: 3.5, roofMat, wallMat });

    // Stone chimney billowing warm espresso/bakery smoke!
    addChimney(g, b.x, b.z, { x: -9.6, y: deckH + 6.0, z: -1.8, w: 1.4, h: 4.0, d: 1.4, smoke: true });

    // Café door centered right at doorX = 392 (local x = 0, z = +5.52) leading straight down the wide veranda stairs!
    addWoodenDoor(g, { x: 0.0, y: deckH, z: 5.52, w: 2.0, h: 2.95 });
    addWindow(g, { x: -4.8, y: deckH + 2.6, z: 5.52, w: 2.4, h: 1.95, flowerBox: true });
    addWindow(g, { x: -8.6, y: deckH + 2.6, z: 5.52, w: 1.9, h: 1.95, flowerBox: true });
    addWindow(g, { x: 4.62, y: deckH + 2.7, z: 0.6, rotY: Math.PI * 0.5, w: 2.1, h: 1.85 });

    // Wide Billowing Striped Coastal Awning over café veranda!
    const cafeAwning = createBillowingAwning({
      w: 15.2,
      d: 3.0,
      drop: 0.85,
      colorA: '#d97354',
      colorB: '#fdf6e7',
      stripes: 12,
    });
    cafeAwning.position.set(-3.4, deckH + 4.35, 5.58);
    g.add(cafeAwning);

    // 3 Outdoor Café Tables with Tiny Umbrellas & Chairs on the sunny East terrace & West veranda corner (leaves central door path clear!)
    const tableConfigs = [
      { x: 8.2, z: -1.6, cA: '#5ba4cf', cB: '#fff9eb' },
      { x: 9.0, z: 3.8,  cA: '#e07a5f', cB: '#fff9eb' },
      { x: -8.2, z: 7.5, cA: '#7bb58a', cB: '#fff9eb' },
    ];
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });

    for (const tc of tableConfigs) {
      const tg = new THREE.Group();
      tg.position.set(tc.x, deckH, tc.z);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.05, 8), ironMat);
      leg.position.y = 0.52;
      tg.add(leg);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.1, 14), lightWoodMat);
      top.position.y = 1.08;
      tg.add(top);

      // Tiny coffee cups on table
      for (const cx of [-0.42, 0.45]) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.18, 8), cupMat);
        cup.position.set(cx, 1.22, 0.18);
        tg.add(cup);
      }

      // Two cozy wooden café chairs
      for (const cs of [-1, 1]) {
        const chair = new THREE.Group();
        chair.position.set(cs * 1.48, 0, 0);
        chair.rotation.y = cs < 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        chair.add(makeBox(0.68, 0.09, 0.68, warmWoodMat, 0, 0.62, 0));
        chair.add(makeBox(0.68, 0.68, 0.08, warmWoodMat, 0, 0.98, -0.3));
        chair.add(makeBox(0.1, 0.62, 0.1, ironMat, -0.26, 0.31, -0.26));
        chair.add(makeBox(0.1, 0.62, 0.1, ironMat, 0.26, 0.31, -0.26));
        chair.add(makeBox(0.1, 0.62, 0.1, ironMat, -0.26, 0.31, 0.26));
        chair.add(makeBox(0.1, 0.62, 0.1, ironMat, 0.26, 0.31, 0.26));
        tg.add(chair);
      }

      // Tiny striped café umbrella!
      const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.15, 8), warmWoodMat);
      uPole.position.y = 1.6;
      tg.add(uPole);

      const uTex = makeStripeCanvasTex(tc.cA, tc.cB, 8);
      const uMat = new THREE.MeshStandardMaterial({
        color: uTex ? 0xffffff : new THREE.Color(tc.cA),
        map: uTex || null,
        roughness: 0.76,
        side: THREE.DoubleSide,
      });
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.95, 0.85, 10, 1, true), uMat);
      canopy.position.y = 2.95;
      tg.add(canopy);

      g.add(tg);
    }

    // Register warm coastal cafe deck lantern glow for layer09_lights! (rotated by b.rotY)
    {
      const _cc = Math.cos(b.rotY || 0);
      const _cs = Math.sin(b.rotY || 0);
      const lx = 5.2, lz = 3.2;
      streetLampAnchors.push({
        x: b.x + lx * _cc + lz * _cs,
        bulbY: deckH + 3.6,
        z: b.z - lx * _cs + lz * _cc,
        groundY: deckH + 0.04,
        color: 0xffcf7c,
        radius: 9.2,
      });
    }

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // 15. RANCH — Elongated North-to-South Hayvan Çiftliği (Open Northern Pasture z:93..147, Long Barn z:150..204, Feed Silo at z:212)
  function buildRanch(b) {
    if (!b) return;
    const g = new THREE.Group();
    g.name = 'ranch_root';
    // Build directly in world coordinates (0, 0, 0) so every zone aligns 1:1 with config.js footprints!

    const barnRedMat = new THREE.MeshStandardMaterial({ color: 0xa8463b, roughness: 0.82 });
    const barnDarkRedMat = new THREE.MeshStandardMaterial({ color: 0x8a372e, roughness: 0.86 });
    const creamTrimMat = new THREE.MeshStandardMaterial({ color: 0xf5ead4, roughness: 0.78 });
    const slateRoofMat = new THREE.MeshStandardMaterial({ color: 0x4b464a, roughness: 0.84 });
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xe3c261, roughness: 0.94 });
    const siloMetalMat = new THREE.MeshStandardMaterial({ color: 0x9aa4ae, roughness: 0.36, metalness: 0.62 });
    const siloCopperMat = new THREE.MeshStandardMaterial({ color: 0xb8764c, roughness: 0.34, metalness: 0.66 });
    const milkSilverMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe8, roughness: 0.25, metalness: 0.82 });
    const waterBlueMat = new THREE.MeshStandardMaterial({ color: 0x3eaee6, roughness: 0.12, metalness: 0.18, transparent: true, opacity: 0.88 });
    const burlapMat = new THREE.MeshStandardMaterial({ color: 0xb99765, roughness: 0.94 });

    function makeRanchSignTex(title, sub, bgHex = '#4a3121', borderHex = '#e3b44c') {
      if (typeof document === 'undefined') return null;
      const c = document.createElement('canvas');
      c.width = 512; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = borderHex;
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, 496, 112);
      ctx.fillStyle = '#fff3d6';
      ctx.font = 'bold 42px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, 256, sub ? 50 : 66);
      if (sub) {
        ctx.fillStyle = '#f7d894';
        ctx.font = '600 21px "Segoe UI", system-ui, sans-serif';
        ctx.fillText(sub, 256, 94);
      }
      const tex = new THREE.CanvasTexture(c);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    }

    // --- ZONE A: OPEN SIGHTLINE-SAFE NORTHERN GRAZING PASTURE (z: 93..147, MAX HEIGHT <= 1.4u!) ---
    // Low rustic split-log Water Trough (`Su Yalağı`) at (34, 112)
    {
      const wt = new THREE.Group();
      wt.position.set(34, 0, 112);
      wt.add(makeBox(4.8, 0.72, 2.2, timberMat, 0, 0.36, 0));
      wt.add(makeBox(4.3, 0.14, 1.7, waterBlueMat, 0, 0.66, 0));
      wt.add(makeBox(5.1, 0.14, 0.24, warmWoodMat, 0, 0.74, 1.05));
      wt.add(makeBox(5.1, 0.14, 0.24, warmWoodMat, 0, 0.74, -1.05));
      g.add(wt);
    }
    // Low wooden Clover & Hay Manger Troughs (`Açık Yemlik`) at (54, 128) and (31, 135)
    for (const [tx, tz, ry] of [[54, 128, 0.18], [31, 135, -0.22]]) {
      const m = new THREE.Group();
      m.position.set(tx, 0, tz);
      m.rotation.y = ry;
      for (const lx of [-1.5, 1.5]) {
        m.add(makeBox(0.22, 0.9, 1.6, timberMat, lx, 0.45, 0));
      }
      m.add(makeBox(3.8, 0.42, 1.5, warmWoodMat, 0, 0.56, 0));
      m.add(makeBox(3.4, 0.45, 1.2, hayMat, 0, 0.84, 0));
      g.add(m);
    }
    // Low chicken nest coop & grain dish tucked low at (57, 105)
    {
      const coop = new THREE.Group();
      coop.position.set(57, 0, 105);
      coop.rotation.y = -0.3;
      coop.add(makeBox(3.4, 1.15, 2.2, warmWoodMat, 0, 0.58, 0));
      const cRoof = makeBox(3.8, 0.22, 2.6, barnRedMat, 0, 1.24, 0);
      cRoof.rotation.x = 0.12;
      coop.add(cRoof);
      coop.add(makeBox(1.1, 0.16, 1.1, hayMat, -2.4, 0.08, 0.9));
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.55, 0.24, 12), milkSilverMat);
      dish.position.set(-2.3, 0.12, -0.5);
      coop.add(dish);
      g.add(coop);
    }

    // --- ZONE B: SHORTER NORTH-TO-SOUTH BARN (`Hayvan Ahırlığı`, x: 31.2, z: 176.0, w: 17.5, d: 32.0) ---
    const barnX = 31.2;
    const barnZ = 176.0;
    const barnW = 17.5;
    const barnD = 32.0;
    const barnH = 7.4;

    const barn = new THREE.Group();
    barn.position.set(barnX, 0, barnZ);

    // Stepped limestone foundation plinth
    barn.add(makeBox(barnW + 0.9, 0.65, barnD + 0.9, limestoneC, 0, 0.24, 0));
    barn.add(makeBox(barnW + 0.4, 0.35, barnD + 0.4, capStoneMat, 0, 0.62, 0));

    // Main Barn-Red timber hall body
    barn.add(makeBox(barnW, barnH, barnD, barnRedMat, 0, 0.72 + barnH * 0.5, 0));
    // Subtle vertical barn board ribs along East & West walls
    for (let rz = -barnD * 0.5 + 2.0; rz <= barnD * 0.5 - 2.0; rz += 3.2) {
      barn.add(makeBox(0.18, barnH, 0.22, barnDarkRedMat, barnW * 0.5 + 0.06, 0.72 + barnH * 0.5, rz));
      barn.add(makeBox(0.18, barnH, 0.22, barnDarkRedMat, -barnW * 0.5 - 0.06, 0.72 + barnH * 0.5, rz));
    }
    // Crisp cream-white corner trim & horizontal fascia belt
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        barn.add(makeBox(0.55, barnH + 0.2, 0.55, creamTrimMat, sx * (barnW * 0.5), 0.72 + barnH * 0.5, sz * (barnD * 0.5)));
      }
      barn.add(makeBox(0.28, 0.34, barnD + 0.3, creamTrimMat, sx * (barnW * 0.5 + 0.05), barnH + 0.56, 0));
    }

    // Elongated N-S Pitched Barn Roof (ridgeAxis: 'z', length 56u)
    const barnRoof = createPitchedRoof({
      w: barnW + 0.8,
      d: barnD + 0.8,
      h: 5.2,
      overhang: 1.25,
      roofMat: slateRoofMat,
      wallMat: barnRedMat,
      ridgeAxis: 'z',
    });
    barnRoof.position.set(0, 0.72 + barnH, 0);
    barn.add(barnRoof);
    // Cream gable bargeboard framing & North hayloft loading beam + pulley hook
    barn.add(makeBox(0.45, 0.42, barnD + 3.0, creamTrimMat, 0, 0.72 + barnH + 5.25, 0));
    barn.add(makeBox(0.36, 0.36, 2.4, timberMat, 0, 0.72 + barnH + 3.3, -barnD * 0.5 - 1.1));
    barn.add(makeBox(3.4, 3.0, 0.24, barnDarkRedMat, 0, 0.72 + barnH + 1.2, -barnD * 0.5 - 0.08));
    barn.add(makeBox(3.7, 0.22, 0.32, creamTrimMat, 0, 0.72 + barnH + 2.7, -barnD * 0.5 - 0.1));
    barn.add(makeBox(3.7, 0.22, 0.32, creamTrimMat, 0, 0.72 + barnH - 0.3, -barnD * 0.5 - 0.1));

    // 1 Charming Rooftop Ventilation Cupola with brass finial along the ridge
    for (const cz of [0.0]) {
      const cup = new THREE.Group();
      cup.position.set(0, 0.72 + barnH + 4.9, cz);
      cup.add(makeBox(2.9, 2.2, 2.9, creamTrimMat, 0, 1.1, 0));
      cup.add(makeBox(2.4, 1.2, 3.05, barnDarkRedMat, 0, 1.2, 0));
      cup.add(makeBox(3.05, 1.2, 2.4, barnDarkRedMat, 0, 1.2, 0));
      const cCap = new THREE.Mesh(new THREE.ConeGeometry(2.45, 1.75, 4), slateRoofMat);
      cCap.rotation.y = Math.PI * 0.25;
      cCap.position.y = 3.05;
      cup.add(cCap);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.05, 6), brassMat);
      finial.position.y = 4.35;
      cup.add(finial);
      barn.add(cup);
    }

    // X-Braced Cream-Trimmed Dutch Double Barn Doors on North & East faces
    const addDutchBarnDoor = (lx, lz, rotY) => {
      const dg = new THREE.Group();
      dg.position.set(lx, 0.72, lz);
      dg.rotation.y = rotY;
      dg.add(makeBox(4.8, 4.4, 0.24, barnDarkRedMat, 0, 2.2, 0));
      dg.add(makeBox(5.1, 0.24, 0.32, creamTrimMat, 0, 4.4, 0.04));
      dg.add(makeBox(0.24, 4.5, 0.32, creamTrimMat, -2.45, 2.25, 0.04));
      dg.add(makeBox(0.24, 4.5, 0.32, creamTrimMat, 2.45, 2.25, 0.04));
      dg.add(makeBox(0.18, 4.3, 0.32, creamTrimMat, 0, 2.2, 0.05));
      for (const sx of [-1.2, 1.2]) {
        const b1 = makeBox(0.16, 4.1, 0.14, creamTrimMat, sx, 2.15, 0.12);
        b1.rotation.z = 0.52;
        const b2 = makeBox(0.16, 4.1, 0.14, creamTrimMat, sx, 2.15, 0.12);
        b2.rotation.z = -0.52;
        dg.add(b1, b2);
      }
      barn.add(dg);
    };
    addDutchBarnDoor(0, -barnD * 0.5 - 0.12, Math.PI);
    addDutchBarnDoor(barnW * 0.5 + 0.12, -1.0, Math.PI * 0.5);

    // Warm hayloft & side barn windows
    for (const wz of [-10, 0, 10]) {
      addWindow(barn, { x: barnW * 0.5 + 0.14, y: 5.4, z: wz, rotY: Math.PI * 0.5, w: 1.9, h: 1.5, glowColor: 0xffd584 });
      addWindow(barn, { x: -barnW * 0.5 - 0.14, y: 4.5, z: wz, rotY: -Math.PI * 0.5, w: 1.9, h: 1.5, glowColor: 0xffd584 });
    }

    // --- East-Facing Open Covered Stall Veranda (`Sundurma`, x: 40.0..44.8, z: 153..201) ---
    const porchD = barnD - 6.0;
    const vRoof = makeBox(5.8, 0.28, porchD, slateRoofMat, barnW * 0.5 + 2.65, 4.25, 0);
    vRoof.rotation.z = -0.20;
    barn.add(vRoof);
    // Veranda wooden stall deck & 5 open animal stall bays
    barn.add(makeBox(5.2, 0.16, porchD - 0.4, warmWoodMat, barnW * 0.5 + 2.55, 0.08, 0));
    const postCount = 5;
    for (let i = 0; i < postCount; i++) {
      const pz = -porchD * 0.5 + 1.0 + (i / (postCount - 1)) * (porchD - 2.0);
      barn.add(makeBox(0.32, 3.85, 0.32, timberMat, barnW * 0.5 + 5.1, 1.92, pz));
      barn.add(makeBox(0.56, 0.36, 0.56, limestoneB, barnW * 0.5 + 5.1, 0.2, pz));
      if (i > 0 && i < postCount - 1) {
        // Low wooden stall divider rail
        barn.add(makeBox(4.8, 1.1, 0.18, warmWoodMat, barnW * 0.5 + 2.5, 0.68, pz));
      }
      if (i < postCount - 1) {
        // Golden hay bed inside each open stall
        const midZ = pz + (porchD - 2.0) / (postCount - 1) * 0.5;
        barn.add(makeBox(3.4, 0.22, 4.8, hayMat, barnW * 0.5 + 2.2, 0.22, midZ));
      }
    }
    // 3 Metallic Silver Milk Churns (`Süt Güğümleri`) standing neatly outside center stall
    for (const [mx, mz] of [[barnW * 0.5 + 5.8, -5.2], [barnW * 0.5 + 6.4, -4.3], [barnW * 0.5 + 5.6, -3.5]]) {
      const churn = new THREE.Group();
      churn.position.set(mx, 0, mz);
      const cb = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.95, 10), milkSilverMat);
      cb.position.y = 0.48;
      const cn = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.25, 10), milkSilverMat);
      cn.position.y = 1.06;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.08, 10), brassMat);
      lid.position.y = 1.2;
      churn.add(cb, cn, lid);
      barn.add(churn);
    }
    // Stacked hay bales neatly tucked at South end of veranda
    barn.add(makeBox(2.0, 1.15, 1.4, hayMat, barnW * 0.5 + 2.8, 0.65, 10.2));
    barn.add(makeBox(2.0, 1.15, 1.4, hayMat, barnW * 0.5 + 2.8, 0.65, 11.8));
    barn.add(makeBox(2.0, 1.15, 1.4, hayMat, barnW * 0.5 + 2.8, 1.80, 11.0));

    // Warm wall lanterns glowing under the stall veranda
    for (const lz of [-9, 0, 9]) {
      smallBulbAnchors.push({ x: barnX + barnW * 0.5 + 5.1, y: 3.45, z: barnZ + lz, color: 0xffd27a, size: 0.16, haloScale: 1.7, haloOp: 0.8 });
    }
    g.add(barn);

    // --- ZONE C: TALL CYLINDRICAL FEED SILO (`Yem Kulesi`, world x: 33.0, z: 200.5) ---
    {
      const siloX = 33.0;
      const siloZ = 200.5;
      const silo = new THREE.Group();
      silo.position.set(siloX, 0, siloZ);

      // Stepped circular limestone base
      const sBase = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.85, 0.85, 20), limestoneC);
      sBase.position.y = 0.35;
      silo.add(sBase);

      // Main cylindrical tower (r: 3.95, h: 13.8)
      const sBody = new THREE.Mesh(new THREE.CylinderGeometry(3.95, 4.02, 13.8, 22), siloMetalMat);
      sBody.position.y = 7.4;
      silo.add(sBody);

      // 6 dark wrought-iron tension hoops wrapping the silo tower
      for (let i = 0; i < 6; i++) {
        const hoop = new THREE.Mesh(new THREE.TorusGeometry(4.02, 0.11, 7, 26), ironMat);
        hoop.rotation.x = Math.PI * 0.5;
        hoop.position.y = 2.0 + i * 2.15;
        silo.add(hoop);
      }

      // Gleaming copper-domed conical silo roof cap + finial
      const sRoof = new THREE.Mesh(new THREE.ConeGeometry(4.35, 3.6, 22), siloCopperMat);
      sRoof.position.y = 16.05;
      silo.add(sRoof);
      const sFinial = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.15, 8), brassMat);
      sFinial.position.y = 18.2;
      silo.add(sFinial);

      // Overhead enclosed wooden grain chute bridge connecting Silo into Barn south gable!
      const chute = makeBox(2.2, 2.0, 9.6, warmWoodMat, -0.6, 10.6, -5.6);
      chute.rotation.x = 0.12;
      silo.add(chute);
      silo.add(makeBox(2.5, 0.24, 9.8, slateRoofMat, -0.6, 11.7, -5.6));

      // Exterior iron climbing ladder running up the East face (+X)
      for (const lz of [-0.45, 0.45]) {
        silo.add(makeBox(0.12, 13.2, 0.12, ironMat, 4.28, 7.2, lz));
      }
      for (let ry = 1.4; ry <= 13.4; ry += 0.92) {
        silo.add(makeBox(0.1, 0.1, 0.95, ironMat, 4.28, ry, 0));
      }

      // Painted "YEM KULESİ" signboard mounted on East face
      const siloTex = makeRanchSignTex('YEM KULESİ', '🌾 KARMA SİLO', '#3b281c', '#eab308');
      if (siloTex) {
        const sSign = new THREE.Mesh(
          new THREE.PlaneGeometry(4.6, 1.18),
          new THREE.MeshBasicMaterial({ map: siloTex, side: THREE.DoubleSide })
        );
        sSign.position.set(4.18, 9.2, 0);
        sSign.rotation.y = Math.PI * 0.5;
        silo.add(sSign);
      }

      // Bottom grain dispenser hopper & 4 plump tied burlap grain sacks
      silo.add(makeBox(2.2, 2.6, 2.0, timberMat, 4.25, 1.6, 0));
      silo.add(makeBox(2.4, 0.35, 2.2, ironMat, 4.25, 2.95, 0));
      for (const [sx, sz, sry] of [[5.6, 1.1, 0.3], [5.8, -0.4, -0.2], [5.2, -1.6, 0.6], [6.4, 0.3, 0.1]]) {
        const sack = new THREE.Mesh(new THREE.SphereGeometry(0.62, 9, 7), burlapMat);
        sack.scale.set(0.95, 1.15, 0.85);
        sack.position.set(sx, 0.62, sz);
        sack.rotation.y = sry;
        silo.add(sack);
      }
      g.add(silo);
    }

    // --- ZONE D: SINGLE EAST MAIN RANCH ARCHWAY GATE (world x: 68.8, z: 176.0) ---
    {
      const gate = new THREE.Group();
      gate.position.set(68.8, 0, 176.0);
      for (const gz of [-5.0, 5.0]) {
        gate.add(makeBox(0.75, 5.8, 0.75, timberMat, 0, 2.9, gz));
        gate.add(makeBox(1.1, 0.55, 1.1, limestoneB, 0, 0.25, gz));
      }
      gate.add(makeBox(0.85, 0.65, 11.4, timberMat, 0, 5.85, 0));
      const gTex = makeRanchSignTex('🐄 HAYVAN ÇİFTLİĞİ', 'AHIR • OTLAK • YEM KULESİ', '#4d2b1c', '#f2c868');
      if (gTex) {
        const gFace = new THREE.Mesh(
          new THREE.PlaneGeometry(8.2, 1.85),
          new THREE.MeshBasicMaterial({ map: gTex, side: THREE.DoubleSide })
        );
        gFace.position.set(0.45, 5.85, 0);
        gFace.rotation.y = Math.PI * 0.5;
        gate.add(gFace);
      }
      smallBulbAnchors.push({ x: 69.2, y: 4.9, z: 171.4, color: 0xffd27a, size: 0.16, haloScale: 1.5, haloOp: 0.78 });
      smallBulbAnchors.push({ x: 69.2, y: 4.9, z: 180.6, color: 0xffd27a, size: 0.16, haloScale: 1.5, haloOp: 0.78 });
      g.add(gate);
    }

    // --- ZONE E: ANIMATED 3D GRAZING LIVESTOCK (Cows, Sheep & Chickens — dynamic, noBatch/noFreeze!) ---
    const markDyn = (obj) => {
      obj.userData.noBatch = true;
      obj.userData.noFreeze = true;
      obj.traverse((ch) => { ch.userData.noBatch = true; ch.userData.noFreeze = true; });
      return obj;
    };

    const cowWhite = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.85 });
    const cowBrown = new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.88 });
    const muzzlePink = new THREE.MeshStandardMaterial({ color: 0xeeb0a6, roughness: 0.72 });
    const hoofDark = new THREE.MeshStandardMaterial({ color: 0x2a2422, roughness: 0.8 });

    const spawnCow = (wx, wz, rotY, phase, patchMat = cowBrown) => {
      const cow = new THREE.Group();
      cow.position.set(wx, 0, wz);
      cow.rotation.y = rotY;
      cow.add(makeBox(1.55, 1.38, 2.75, cowWhite, 0, 1.52, 0));
      cow.add(makeBox(1.62, 0.78, 1.05, patchMat, 0.02, 1.66, 0.25));
      cow.add(makeBox(1.6, 0.62, 0.82, patchMat, -0.02, 1.35, -0.82));
      for (const [lx, lz] of [[-0.52, 0.96], [0.52, 0.96], [-0.52, -0.96], [0.52, -0.96]]) {
        cow.add(makeBox(0.32, 0.92, 0.34, cowWhite, lx, 0.46, lz));
        cow.add(makeBox(0.34, 0.16, 0.36, hoofDark, lx, 0.08, lz));
      }
      const udder = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), muzzlePink);
      udder.position.set(0, 0.82, -0.68);
      cow.add(udder);
      const head = new THREE.Group();
      head.position.set(0, 1.85, 1.42);
      head.add(makeBox(0.88, 0.84, 0.95, cowWhite, 0, 0.12, 0.36));
      head.add(makeBox(0.76, 0.42, 0.42, muzzlePink, 0, -0.08, 0.88));
      for (const ex of [-0.36, 0.36]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 6), creamTrimMat);
        horn.position.set(ex, 0.62, 0.24);
        horn.rotation.x = -0.35;
        head.add(horn);
      }
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.2, 8), brassMat);
      bell.position.set(0, -0.34, 0.18);
      head.add(bell);
      cow.add(head);
      const tail = new THREE.Group();
      tail.position.set(0, 1.92, -1.38);
      tail.add(makeBox(0.1, 1.0, 0.1, cowBrown, 0, -0.45, -0.08));
      cow.add(tail);
      enableShadows(cow);
      markDyn(cow);
      g.add(cow);
      kennelAnimals.push({ kind: 'cow', wx, wz, group: cow, head, tail, phase });
    };

    const sheepWool = new THREE.MeshStandardMaterial({ color: 0xf4eee0, roughness: 0.96 });
    const sheepFace = new THREE.MeshStandardMaterial({ color: 0x3b3532, roughness: 0.84 });
    const spawnSheep = (wx, wz, rotY, phase) => {
      const sh = new THREE.Group();
      sh.position.set(wx, 0, wz);
      sh.rotation.y = rotY;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.86, 10, 8), sheepWool);
      body.scale.set(0.96, 0.86, 1.24);
      body.position.set(0, 1.02, 0);
      sh.add(body);
      for (const [lx, lz] of [[-0.4, 0.56], [0.4, 0.56], [-0.4, -0.56], [0.4, -0.56]]) {
        sh.add(makeBox(0.22, 0.62, 0.22, sheepFace, lx, 0.31, lz));
      }
      const head = new THREE.Group();
      head.position.set(0, 1.22, 1.0);
      head.add(makeBox(0.54, 0.52, 0.62, sheepFace, 0, 0.04, 0.2));
      for (const ex of [-0.34, 0.34]) {
        const ear = makeBox(0.26, 0.12, 0.14, sheepFace, ex, 0.14, 0.08);
        ear.rotation.z = ex < 0 ? 0.35 : -0.35;
        head.add(ear);
      }
      sh.add(head);
      enableShadows(sh);
      markDyn(sh);
      g.add(sh);
      kennelAnimals.push({ kind: 'sheep', wx, wz, group: sh, head, phase });
    };

    const chickWhite = new THREE.MeshStandardMaterial({ color: 0xfbf7ee, roughness: 0.86 });
    const chickBrown = new THREE.MeshStandardMaterial({ color: 0xb97a49, roughness: 0.88 });
    const combRed = new THREE.MeshStandardMaterial({ color: 0xd93838, roughness: 0.5 });
    const beakGold = new THREE.MeshStandardMaterial({ color: 0xf0ad38, roughness: 0.5 });
    const spawnChicken = (wx, wz, rotY, phase, brown = false) => {
      const ck = new THREE.Group();
      ck.position.set(wx, 0, wz);
      ck.rotation.y = rotY;
      const mat = brown ? chickBrown : chickWhite;
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 7), mat);
      body.scale.set(0.88, 0.82, 1.18);
      body.position.set(0, 0.44, 0);
      ck.add(body);
      for (const lx of [-0.14, 0.14]) {
        ck.add(makeBox(0.06, 0.26, 0.06, beakGold, lx, 0.13, 0.04));
      }
      const head = new THREE.Group();
      head.position.set(0, 0.68, 0.36);
      head.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), mat));
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 5), beakGold);
      beak.rotation.x = Math.PI * 0.5;
      beak.position.set(0, -0.02, 0.24);
      head.add(beak);
      head.add(makeBox(0.08, 0.16, 0.24, combRed, 0, 0.2, 0.04));
      ck.add(head);
      enableShadows(ck);
      markDyn(ck);
      g.add(ck);
      kennelAnimals.push({ kind: 'chicken', wx, wz, group: ck, head, phase });
    };

    // Place cows & sheep across the open northern pasture + barn veranda (ZERO tall structures near Farm!)
    spawnCow(29, 104, 0.72, 0.2, cowBrown);
    spawnCow(48, 116, -1.2, 1.4, new THREE.MeshStandardMaterial({ color: 0xa66a3f, roughness: 0.86 }));
    spawnCow(38, 130, 2.2,  2.7, cowBrown);
    spawnCow(46, 164, 1.55, 4.1, cowBrown);

    spawnSheep(26, 121, 0.4,  0.5);
    spawnSheep(43, 102, 2.1,  1.8);
    spawnSheep(56, 120, -0.9, 3.0);
    spawnSheep(51, 141, 1.1,  4.3);
    spawnSheep(34, 144, -2.2, 5.2);

    spawnChicken(56, 107, 0.8,  0.3, false);
    spawnChicken(58, 109, -1.4, 1.1, true);
    spawnChicken(55, 111, 2.5,  2.2, false);
    spawnChicken(47, 185, 0.2,  3.5, true);
    spawnChicken(49, 187, -2.1, 4.8, false);

    enableShadows(g);
    registerBuildingGroup(b, g);
  }

  // Build all 15 structures + initialize chimney smoke puff pool
  function buildLayer08() {
    buildTownhall(findBuilding('townhall'));
    buildFountain(findBuilding('fountain'));
    buildWheel(findBuilding('wheel'));
    buildQuestboard(findBuilding('questboard'));
    buildHomestead(findBuilding('homestead'));
    buildCabin(findBuilding('cabin'));
    buildRanch(findBuilding('ranch'));
    buildBlacksmith(findBuilding('blacksmith'));
    buildHalisaha(findBuilding('halisaha'));
    buildCamp(findBuilding('camp'));
    buildAmphitheater(findBuilding('amphitheater'));
    buildMarket(findBuilding('market'));
    buildArcade(findBuilding('arcade'));
    buildGarage(findBuilding('garage'));
    buildCafe(findBuilding('cafe'));

    // Initialize reusable Chimney Smoke Puff Sprite Pool inside layer08_buildings
    const puffPoolSize = 68;
    for (let i = 0; i < puffPoolSize; i++) {
      const mat = new THREE.SpriteMaterial({
        map: smokePuffTex,
        color: 0xf4f1ec,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      sp.visible = false;
      sp.userData.noRaycast = true;
      layer08_buildings.add(sp);
      smokePuffs.push({
        sprite: sp,
        active: false,
        age: 0,
        life: 4.5,
        x0: 0,
        y0: 0,
        z0: 0,
        vx: 0,
        vy: 1.5,
        vz: 0,
        swirlPhase: rand() * Math.PI * 2,
        scaleMax: 2.2,
      });
    }
  }

  // ===========================================================================
  // LAYER 09 — STRICTLY SEPARATE LIGHTS, WINDOW GLOWS, FIRES, POOLS & SPOTLIGHTS
  // ===========================================================================
  const dynamicWindowMaterials = []; // { mat, dayOp, nightOp }
  const dynamicGlowPools = [];       // { mesh, mat, baseOp, followObj, haloSprite }
  const campfireFlames = [];
  const forgeEmbers = [];
  const djSpotlights = [];
  let forgeGlowHalo = null;
  let forgeCoalGlowMat = null;
  let campfirePoolMat = null;
  let keyPointLights = [];

  function makeRadialPool(x, y, z, radius, hexColor, tex = warmGlowTex, baseOp = 0.55) {
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: hexColor,
      transparent: true,
      opacity: baseOp,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
    plane.rotation.x = -Math.PI * 0.5;
    plane.position.set(x, y, z);
    layer09_lights.add(plane);
    return { plane, mat };
  }

  function makeGlowSprite(x, y, z, scale, hexColor, tex = warmGlowTex, baseOp = 0.72) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      color: hexColor,
      transparent: true,
      opacity: baseOp,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(x, y, z);
    sp.scale.set(scale, scale, 1);
    layer09_lights.add(sp);
    return { sprite: sp, mat };
  }

  function buildLayer09() {
    // Ensure world matrices of layer08 are up-to-date so window glow planes match +0.08 outward offset!
    layer08_buildings.updateMatrixWorld(true);

    const wp = new THREE.Vector3();
    const wq = new THREE.Quaternion();
    const normalOffset = new THREE.Vector3();

    // 1. Batched Warm Emissive Window Panes (merged by color/opacity bucket -> ~4 draw calls instead of 85!)
    const winBuckets = new Map();
    for (const wa of windowAnchors) {
      wa.mesh.getWorldPosition(wp);
      wa.mesh.getWorldQuaternion(wq);
      normalOffset.set(0, 0, 0.08).applyQuaternion(wq);

      const key = `${wa.color}|${wa.dayOpacity}|${wa.nightOpacity}`;
      let b = winBuckets.get(key);
      if (!b) {
        b = { color: wa.color, dayOp: wa.dayOpacity, nightOp: wa.nightOpacity, geos: [] };
        winBuckets.set(key, b);
      }
      const rawGeo = wa.isCircle
        ? new THREE.CircleGeometry(wa.w * 0.5, 16)
        : new THREE.PlaneGeometry(wa.w * 0.96, wa.h * 0.96);
      const g = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
      if (rawGeo.index) rawGeo.dispose();
      const wm = new THREE.Matrix4().compose(
        wp.clone().add(normalOffset),
        wq.clone(),
        new THREE.Vector3(1, 1, 1)
      );
      g.applyMatrix4(wm);
      b.geos.push(g);
    }
    for (const b of winBuckets.values()) {
      let totalV = 0;
      for (const g of b.geos) totalV += g.attributes.position.count;
      const pos = new Float32Array(totalV * 3);
      let off = 0;
      for (const g of b.geos) {
        pos.set(g.attributes.position.array, off * 3);
        off += g.attributes.position.count;
        g.dispose();
      }
      const merged = new THREE.BufferGeometry();
      merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      merged.computeBoundingSphere();
      const mat = new THREE.MeshBasicMaterial({
        color: b.color,
        transparent: true,
        opacity: b.dayOp,
        side: THREE.FrontSide,
        depthWrite: false,
      });
      const glowMesh = new THREE.Mesh(merged, mat);
      glowMesh.frustumCulled = true;
      glowMesh.matrixAutoUpdate = false;
      glowMesh.updateMatrix();
      layer09_lights.add(glowMesh);
      dynamicWindowMaterials.push({ mat, dayOp: b.dayOp, nightOp: b.nightOp });
    }

    // 2. Streetlamp, Cafe Deck, Arcade Marquee, Wheel & Halısaha Floodlight Ground Pools + Bulb Halos
    // Static warm ground pools merged into 2 draw calls; static bulb cores/halos folded into smallBulbAnchors!
    const staticLampPoolGeos = [];
    const staticFloodPoolGeos = [];
    const pushMergedPoolGeo = (arr, x, y, z, radius) => {
      const raw = new THREE.PlaneGeometry(radius * 2, radius * 2);
      raw.rotateX(-Math.PI * 0.5);
      raw.translate(x, y, z);
      const g = raw.index ? raw.toNonIndexed() : raw;
      if (raw.index) raw.dispose();
      arr.push(g);
    };
    const finalizeMergedPool = (arr, baseOp) => {
      if (!arr.length) return;
      let totalV = 0;
      for (const g of arr) totalV += g.attributes.position.count;
      const pos = new Float32Array(totalV * 3);
      const uv = new Float32Array(totalV * 2);
      let off = 0;
      for (const g of arr) {
        const vc = g.attributes.position.count;
        pos.set(g.attributes.position.array, off * 3);
        if (g.attributes.uv) uv.set(g.attributes.uv.array, off * 2);
        off += vc;
        g.dispose();
      }
      const merged = new THREE.BufferGeometry();
      merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      merged.computeBoundingSphere();
      const mat = new THREE.MeshBasicMaterial({
        map: warmGlowTex,
        color: 0xffcf78,
        transparent: true,
        opacity: baseOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -3,
        polygonOffsetUnits: -3,
      });
      const mesh = new THREE.Mesh(merged, mat);
      mesh.frustumCulled = true;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      layer09_lights.add(mesh);
      dynamicGlowPools.push({
        poolMesh: mesh,
        poolMat: mat,
        haloSprite: null,
        haloMat: null,
        bulbCore: null,
        basePoolOp: baseOp,
        baseHaloOp: 0,
        followObj: null,
      });
    };

    for (const la of streetLampAnchors) {
      const bx = la.bulbX !== undefined ? la.bulbX : la.x;
      const bz = la.bulbZ !== undefined ? la.bulbZ : la.z;
      if (!la.isNeon && !la.followObj) {
        pushMergedPoolGeo(la.isFloodlight ? staticFloodPoolGeos : staticLampPoolGeos, la.x, la.groundY, la.z, la.radius);
        smallBulbAnchors.push({
          x: bx,
          y: la.bulbY,
          z: bz,
          color: la.color || 0xfff0c2,
          size: la.isFloodlight ? 0.16 : 0.13,
          haloScale: la.isFloodlight ? 3.2 : 1.75,
          haloOp: 0.80,
        });
        continue;
      }

      const tex = la.isNeon ? neonPinkGlowTex : warmGlowTex;
      const pool = makeRadialPool(la.x, la.groundY, la.z, la.radius, la.color, tex, la.isFloodlight ? 0.36 : 0.52);
      const halo = makeGlowSprite(bx, la.bulbY, bz, la.isFloodlight ? 3.2 : 1.75, la.color, tex, 0.8);
      let bulbCore = null;
      if (!la.isFloodlight && !la.isNeon) {
        const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
        bulbCore = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), coreMat);
        bulbCore.position.set(bx, la.bulbY, bz);
        bulbCore.userData.noFreeze = true;
        layer09_lights.add(bulbCore);
      }
      if (la.followObj) {
        pool.plane.userData.noFreeze = true;
        halo.sprite.userData.noFreeze = true;
      }
      dynamicGlowPools.push({
        poolMesh: pool.plane,
        poolMat: pool.mat,
        haloSprite: halo.sprite,
        haloMat: halo.mat,
        bulbCore,
        basePoolOp: la.isFloodlight ? 0.36 : 0.54,
        baseHaloOp: 0.82,
        followObj: la.followObj || null,
      });
    }
    finalizeMergedPool(staticLampPoolGeos, 0.52);
    finalizeMergedPool(staticFloodPoolGeos, 0.36);

    // Fountain subtle shimmering water glow pool
    const fntB = findBuilding('fountain');
    const fntPool = makeRadialPool(fntB.x, 1.1, fntB.z, 5.4, 0x7be8ff, coolGlowTex, 0.28);
    dynamicGlowPools.push({
      poolMesh: fntPool.plane,
      poolMat: fntPool.mat,
      haloSprite: null,
      haloMat: null,
      bulbCore: null,
      basePoolOp: 0.32,
      baseHaloOp: 0,
      followObj: null,
    });

    // Garage Bay Warm Pool + Customizable Car Neon Underglow (synced via garageCarNeonHolder!)
    const garB = findBuilding('garage');
    const garBayPool = makeRadialPool(garB.x + 1.0, 0.38, garB.z + 1.8, 9.5, 0xffd794, warmGlowTex, 0.44);
    dynamicGlowPools.push({
      poolMesh: garBayPool.plane,
      poolMat: garBayPool.mat,
      haloSprite: null,
      haloMat: null,
      bulbCore: null,
      basePoolOp: 0.44,
      baseHaloOp: 0,
      followObj: null,
    });

    // Customizable Sports Car Neon Underglow Holder (follows car smoothly when driving!)
    garageCarNeonHolder = new THREE.Group();
    garageCarNeonHolder.position.set(garageCarHome.worldX, 0, garageCarHome.worldZ);
    garageCarNeonHolder.rotation.y = garageCarHome.rotY;

    carNeonPoolMat = new THREE.MeshBasicMaterial({
      map: coolGlowTex,
      color: 0x3bf0ff,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    const neonPlane = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 8.0), carNeonPoolMat);
    neonPlane.rotation.x = -Math.PI * 0.5;
    neonPlane.position.y = 0.39;
    garageCarNeonHolder.add(neonPlane);

    carNeonStripMat = new THREE.MeshBasicMaterial({
      color: 0x3bf0ff,
      transparent: true,
      opacity: 0.9,
    });
    for (const sx of [-1.38, 1.38]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.4), carNeonStripMat);
      strip.position.set(sx, 0.56, 0);
      garageCarNeonHolder.add(strip);
    }
    layer09_lights.add(garageCarNeonHolder);

    // 3. Flickering Blacksmith Forge Ember Glow & Rising Sparks
    const smB = findBuilding('blacksmith');
    const fx = smB.x + 4.6;
    const fz = smB.z - 1.05;
    forgeCoalGlowMat = new THREE.MeshBasicMaterial({
      color: 0xff5e1a,
      transparent: true,
      opacity: 0.92,
    });
    const coalBedGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 2.0), forgeCoalGlowMat);
    coalBedGlow.rotation.x = -Math.PI * 0.5;
    coalBedGlow.position.set(fx, 1.72, fz);
    layer09_lights.add(coalBedGlow);

    forgeGlowHalo = makeGlowSprite(fx, 2.15, fz + 0.3, 4.6, 0xff6b24, fireGlowTex, 0.85);
    const forgeGroundPool = makeRadialPool(fx + 0.4, 0.42, fz + 2.4, 6.8, 0xff772e, fireGlowTex, 0.46);
    dynamicGlowPools.push({
      poolMesh: forgeGroundPool.plane,
      poolMat: forgeGroundPool.mat,
      haloSprite: null,
      haloMat: null,
      bulbCore: null,
      basePoolOp: 0.46,
      baseHaloOp: 0,
      followObj: null,
    });

    for (let i = 0; i < 8; i++) {
      const eSp = makeGlowSprite(fx, 1.9, fz, 0.28, 0xffb84d, fireGlowTex, 0.9);
      forgeEmbers.push({ sprite: eSp.sprite, mat: eSp.mat, phase: rand(), ox: randRange(-0.9, 0.9), oz: randRange(-0.6, 0.6) });
    }

    // 2b. Small Decorative Bulbs: static bulbs batched into 1 InstancedMesh + 1 Points (huge FPS win!)
    const staticBulbs = [];
    const dynamicBulbs = [];
    for (const sb of smallBulbAnchors) {
      if (sb.followObj) dynamicBulbs.push(sb);
      else staticBulbs.push(sb);
    }
    if (staticBulbs.length > 0) {
      const bulbCoreGeo = new THREE.SphereGeometry(1, 5, 4);
      const bulbCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff5d1 });
      const bulbCoresInst = new THREE.InstancedMesh(bulbCoreGeo, bulbCoreMat, staticBulbs.length);
      bulbCoresInst.frustumCulled = false;
      const bDummy = new THREE.Object3D();
      const hPos = new Float32Array(staticBulbs.length * 3);
      const hCol = new Float32Array(staticBulbs.length * 3);
      const hc = new THREE.Color();
      for (let i = 0; i < staticBulbs.length; i++) {
        const sb = staticBulbs[i];
        const sz = sb.size || 0.13;
        bDummy.position.set(sb.x, sb.y, sb.z);
        bDummy.scale.setScalar(sz);
        bDummy.updateMatrix();
        bulbCoresInst.setMatrixAt(i, bDummy.matrix);
        hPos[i * 3] = sb.x;
        hPos[i * 3 + 1] = sb.y;
        hPos[i * 3 + 2] = sb.z;
        hc.setHex(sb.color || 0xffd57c);
        hCol[i * 3] = hc.r;
        hCol[i * 3 + 1] = hc.g;
        hCol[i * 3 + 2] = hc.b;
      }
      bulbCoresInst.instanceMatrix.needsUpdate = true;
      layer09_lights.add(bulbCoresInst);

      const hGeo = new THREE.BufferGeometry();
      hGeo.setAttribute('position', new THREE.BufferAttribute(hPos, 3));
      hGeo.setAttribute('color', new THREE.BufferAttribute(hCol, 3));
      const hMat = new THREE.PointsMaterial({
        map: warmGlowTex,
        size: 1.45,
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const bulbHalosPts = new THREE.Points(hGeo, hMat);
      bulbHalosPts.frustumCulled = false;
      layer09_lights.add(bulbHalosPts);

      dynamicGlowPools.push({
        poolMesh: null,
        poolMat: null,
        haloSprite: bulbHalosPts,
        haloMat: hMat,
        bulbCore: bulbCoresInst,
        basePoolOp: 0,
        baseHaloOp: 0.72,
        followObj: null,
      });
    }
    for (const sb of dynamicBulbs) {
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff5d1 });
      const core = new THREE.Mesh(new THREE.SphereGeometry(sb.size || 0.13, 6, 5), coreMat);
      core.position.set(sb.x, sb.y, sb.z);
      layer09_lights.add(core);
      const halo = makeGlowSprite(sb.x, sb.y, sb.z, sb.haloScale || 0.95, sb.color, warmGlowTex, sb.haloOp || 0.68);
      dynamicGlowPools.push({
        poolMesh: null,
        poolMat: null,
        haloSprite: halo.sprite,
        haloMat: halo.mat,
        bulbCore: core,
        basePoolOp: 0,
        baseHaloOp: sb.haloOp || 0.68,
        followObj: sb.followObj,
      });
    }

    // 4. Dancing Campfire Flames & Warm Clearing Light Pool at (campB.fireX, campB.fireZ)
    const campB = findBuilding('camp');
    const cfx = campB && campB.fireX !== undefined ? campB.fireX : 68;
    const cfz = campB && campB.fireZ !== undefined ? campB.fireZ : 288;
    const cfPool = makeRadialPool(cfx, 0.16, cfz, 13.5, 0xff8c3b, fireGlowTex, 0.64);
    campfirePoolMat = cfPool.mat;

    const flameDefs = [
      { ox: 0.0,   oz: 0.0,   r: 0.54, h: 1.95, color: 0xff7324, speed: 7.5 },
      { ox: -0.25, oz: 0.16,  r: 0.4,  h: 1.52, color: 0xffa62b, speed: 9.1 },
      { ox: 0.27,  oz: -0.14, r: 0.38, h: 1.46, color: 0xff9429, speed: 8.4 },
      { ox: 0.02,  oz: 0.06,  r: 0.28, h: 1.18, color: 0xfff078, speed: 11.2 },
    ];
    for (const fd of flameDefs) {
      const fMat = new THREE.MeshBasicMaterial({
        color: fd.color,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(fd.r, fd.h, 7), fMat);
      cone.position.set(cfx + fd.ox, 0.36 + fd.h * 0.45, cfz + fd.oz);
      layer09_lights.add(cone);
      campfireFlames.push({ mesh: cone, baseH: fd.h, baseY: 0.36 + fd.h * 0.45, ox: fd.ox, oz: fd.oz, speed: fd.speed, phase: rand() * 6.28 });
    }
    makeGlowSprite(cfx, 1.25, cfz, 4.4, 0xff8c38, fireGlowTex, 0.74);

    // 5. Open-Air DJ Amphitheater LED Equalizer Bars & Stage-Edge Upward Beam Spotlights (rotated with AMFI_POSE!)
    const ampB = findBuilding('amphitheater');
    const ampRot = ampB.rotY || 0;
    const ampCos = Math.cos(ampRot);
    const ampSin = Math.sin(ampRot);
    const ampToWorld = (lx, lz) => ({
      x: ampB.x + lx * ampCos + lz * ampSin,
      z: ampB.z - lx * ampSin + lz * ampCos,
    });
    const ampStageLocalZ = -16.5;
    for (const eq of djEqAnchors) {
      eq.mesh.getWorldPosition(wp);
      eq.mesh.getWorldQuaternion(wq);
      normalOffset.set(0, 0, 0.05).applyQuaternion(wq);
      const eMat = new THREE.MeshBasicMaterial({
        color: eq.color,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const eBar = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.24), eMat);
      eBar.position.copy(wp).add(normalOffset);
      eBar.quaternion.copy(wq);
      layer09_lights.add(eBar);
      djEqBarMeshes.push({ mat: eMat, col: eq.col, row: eq.row, rows: eq.rows, baseColor: eq.color });
    }

    const spotConfigs = [
      { x: -10.2, color: 0x61e2ff, phase: 0.0 },
      { x: -5.4,  color: 0xd57aff, phase: 1.55 },
      { x: 5.4,   color: 0xffb85c, phase: 3.1 },
      { x: 10.2,  color: 0x5effb8, phase: 4.65 },
    ];
    const beamHeight = 12.2;
    const spotConeGeo = new THREE.CylinderGeometry(2.0, 0.16, beamHeight, 14, 1, true);
    spotConeGeo.translate(0, beamHeight * 0.5, 0);

    for (const sc of spotConfigs) {
      const sMat = new THREE.MeshBasicMaterial({
        color: sc.color,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const pivot = new THREE.Group();
      const sw = ampToWorld(sc.x, ampStageLocalZ + 3.65);
      pivot.position.set(sw.x, 1.7, sw.z);
      const coneMesh = new THREE.Mesh(spotConeGeo, sMat);
      pivot.add(coneMesh);
      layer09_lights.add(pivot);

      const fw = ampToWorld(sc.x, ampStageLocalZ + 6.85);
      const floorSpot = makeRadialPool(fw.x, 0.24, fw.z, 4.2, sc.color, coolGlowTex, 0.34);
      djSpotlights.push({ pivot, mat: sMat, floorMesh: floorSpot.plane, floorMat: floorSpot.mat, baseX: fw.x, baseZ: fw.z, phase: sc.phase });
    }

    // DJ stage warm ambient wash pool
    const washW = ampToWorld(0, ampStageLocalZ + 1.5);
    const djStageWash = makeRadialPool(washW.x, 0.24, washW.z, 16.5, 0xb77cff, neonPinkGlowTex, 0.28);
    dynamicGlowPools.push({
      poolMesh: djStageWash.plane,
      poolMat: djStageWash.mat,
      haloSprite: null,
      haloMat: null,
      bulbCore: null,
      basePoolOp: 0.32,
      baseHaloOp: 0,
      followObj: null,
    });

    // 6. Removed dynamic PointLights (eliminates mid-walk GLSL shader recompilation stutter across 68k grass + 2.7k trees!)
    // Warm glow pools, emissive windows, bulb halos, campfire flames & DJ spotlights provide full atmospheric lighting at 0 PBR loop cost.
    keyPointLights = [];
  }

  // Spatially chunked (4×3) static mesh merger by material (enables crisp frustum culling & ~60% fewer rendered building tris!)
  function mergeStaticMeshesByMaterial(root, skipGeos = new Set()) {
    root.updateMatrixWorld(true);
    const invRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const hasNoBatchAncestor = (node) => {
      let cur = node;
      while (cur && cur !== root) {
        if (cur.userData && cur.userData.noBatch) return true;
        cur = cur.parent;
      }
      return false;
    };
    const buckets = new Map();
    const toRemove = [];
    const wpTmp = new THREE.Vector3();
    root.traverse((obj) => {
      if (!obj.isMesh || obj.isInstancedMesh || obj.isSprite || obj.isPoints) return;
      if (hasNoBatchAncestor(obj)) return;
      if (!obj.geometry || skipGeos.has(obj.geometry) || !obj.geometry.attributes?.position) return;
      const mat = Array.isArray(obj.material) ? null : obj.material;
      if (!mat) return;
      obj.getWorldPosition(wpTmp);
      const cellX = Math.min(3, Math.max(0, Math.floor(wpTmp.x / 130)));
      const cellZ = Math.min(2, Math.max(0, Math.floor(wpTmp.z / 115)));
      const cellIdx = cellZ * 4 + cellX;
      const hasUv = Boolean(obj.geometry.attributes.uv);
      const hasCol = Boolean(obj.geometry.attributes.color);
      const key = `${cellIdx}|${mat.uuid}|${hasUv ? 1 : 0}|${hasCol ? 1 : 0}`;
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
      if (!b.geos.length) continue;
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
      merged.computeBoundingSphere();
      const mesh = new THREE.Mesh(merged, b.mat);
      mesh.castShadow = b.castShadow;
      mesh.receiveShadow = b.receiveShadow;
      mesh.frustumCulled = true;
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      root.add(mesh);
    }
  }

  // Execute all 3 layer builds, then batch static unit-box/ivy/blossom geometry & merge all static building meshes!
  buildLayer07();
  buildLayer08();
  buildLayer09();

  // Protect animated/dynamic hierarchies before instancing/merging static geometry
  for (const obj of [wheelRotor, wheelClapper, clockHourHand, clockMinuteHand, swingingLanternPivot, garageCarGroup, garageCarNeonHolder, cinemaScreenMesh, fountainBellMesh, fountainJetsInst]) {
    if (obj) {
      obj.userData.noBatch = true;
      obj.userData.noFreeze = true;
    }
  }
  for (const an of kennelAnimals) if (an.group) { an.group.userData.noBatch = true; an.group.userData.noFreeze = true; }
  for (const sp of ambientSpectators) if (sp.group) { sp.group.userData.noBatch = true; sp.group.userData.noFreeze = true; }
  for (const tt of djTurntables) { tt.userData.noBatch = true; tt.userData.noFreeze = true; }
  for (const sc of djSpeakerCones) { sc.userData.noBatch = true; sc.userData.noFreeze = true; }
  for (const fr of fountainRipples) if (fr.mesh) { fr.mesh.userData.noBatch = true; fr.mesh.userData.noFreeze = true; }
  for (const fl of campfireFlames) if (fl.mesh) fl.mesh.userData.noFreeze = true;
  for (const em of forgeEmbers) if (em.sprite) em.sprite.userData.noFreeze = true;
  for (const p of smokePuffs) if (p.sprite) p.sprite.userData.noFreeze = true;
  for (const sp of djSpotlights) {
    if (sp.pivot) sp.pivot.userData.noFreeze = true;
    if (sp.floorMesh) sp.floorMesh.userData.noFreeze = true;
  }

  const clothGeoSet = new Set(clothAnimations.map((c) => c.geo).filter(Boolean));
  batchInstancedMeshes(layer07_wallsDecor, [unitBoxGeo, ivyLeafGeo, blossomGeo]);
  batchInstancedMeshes(layer08_buildings, [unitBoxGeo, ivyLeafGeo, blossomGeo]);
  mergeStaticMeshesByMaterial(layer07_wallsDecor, clothGeoSet);
  mergeStaticMeshesByMaterial(layer08_buildings, clothGeoSet);

  // ===========================================================================
  // REAL-TIME UPDATE LOOP & PUBLIC API
  // ===========================================================================
  const tmpFollowPos = new THREE.Vector3();
  let frameCounter = 0;

  function spawnSmokePuff(em, windStrength) {
    const puff = smokePuffs.find((p) => !p.active);
    if (!puff) return;
    puff.active = true;
    puff.age = 0;
    puff.life = em.heavy ? randRange(4.8, 6.2) : randRange(3.8, 5.0);
    puff.x0 = em.x + randRange(-0.18, 0.18);
    puff.y0 = em.y;
    puff.z0 = em.z + randRange(-0.18, 0.18);
    puff.vx = (0.55 + windStrength * 1.65) * randRange(0.85, 1.15);
    puff.vy = (em.heavy ? 1.85 : 1.45) * randRange(0.88, 1.12);
    puff.vz = randRange(-0.22, 0.18);
    puff.swirlPhase = rand() * Math.PI * 2;
    puff.scaleMax = em.scaleMax * randRange(0.88, 1.15);
    puff.sprite.material.color.setHex(em.color);
    puff.sprite.material.opacity = 0.0;
    puff.sprite.position.set(puff.x0, puff.y0, puff.z0);
    puff.sprite.scale.set(0.45, 0.45, 1);
    puff.sprite.visible = true;
  }

  // Dynamic Hero Lantern PointLight for Item 5 (Dusk & Single-Lantern warm normal-mapped masonry illumination!)
  const heroSingleLanternLight = new THREE.PointLight(0xffb85c, 0, 28, 1.7);
  heroSingleLanternLight.castShadow = false;
  heroSingleLanternLight.userData.noFreeze = true;
  layer09_lights.add(heroSingleLanternLight);

  let smoothWetness = 0.0;
  function update(time = 0, dt = 0.016, opts = {}) {
    const safeDt = Math.min(0.1, Math.max(0.001, dt || 0.016));
    const isNight = Boolean(opts.isNight);
    const isSunset = Boolean(opts.isSunset);
    const isRain = Boolean(opts.isRain);
    const isStorm = Boolean(opts.isStorm || opts.weather === 'storm');
    const isSingleLantern = Boolean(opts.isSingleLantern || opts.weather === 'lantern');
    const windStrength = opts.windStrength !== undefined ? opts.windStrength : 0.5;
    const targetWet = (isRain || isStorm) ? 1.0 : (opts.wetness !== undefined ? opts.wetness : 0.0);
    smoothWetness += (targetWet - smoothWetness) * (1.0 - Math.exp(-safeDt * 1.8));
    pbrUniforms.uWetness.value = smoothWetness;
    pbrUniforms.uSnowRoof.value = Math.max(0, Math.min(1, Number(opts.snowMix) || 0));
    pbrUniforms.uBreakdownStage.value = Number(opts.breakdownStage) || 0;
    const musicBeat = opts.musicBeat !== undefined ? opts.musicBeat : (0.5 + 0.5 * Math.sin(time * 5.2));
    const windFactor = 0.55 + windStrength * 1.15;

    // Player distance reference (fallback to plaza center if omitted)
    const playerPos = opts.playerPos || PLAZA;
    const px = playerPos.x !== undefined ? playerPos.x : PLAZA.x;
    const pz = playerPos.z !== undefined ? playerPos.z : PLAZA.z;
    const campInfo = findBuilding('camp');
    const campFireX = campInfo && campInfo.fireX !== undefined ? campInfo.fireX : 68;
    const campFireZ = campInfo && campInfo.fireZ !== undefined ? campInfo.fireZ : 288;
    const inCinema = cinemaScreenPlaying || Math.hypot(px - campFireX, pz - campFireZ) < 88;
    const MAX_ANIM_DIST = 145;
    const MAX_LIGHT_DIST = 135;

    // Cache cloth world positions once lazily for fast distance culling
    if (!clothOriginsReady) {
      clothOriginsReady = true;
      layer08_buildings.updateMatrixWorld(true);
      const geoOwner = new Map();
      layer08_buildings.traverse((obj) => {
        if (obj.isMesh && obj.geometry) geoOwner.set(obj.geometry.uuid, obj);
      });
      const vTmp = new THREE.Vector3();
      for (const item of clothAnimations) {
        const owner = item.mesh || (item.geo && geoOwner.get(item.geo.uuid));
        if (owner) {
          owner.getWorldPosition(vTmp);
          item.wx = vTmp.x;
          item.wz = vTmp.z;
        }
      }
    }

    frameCounter++;
    // 1. Subdivided Vertex Cloth Animations (throttled to 30Hz & distance <= 95u for crisp FPS!)
    if ((frameCounter & 1) === 0) for (const item of clothAnimations) {
      if (item.wx !== undefined && Math.hypot(item.wx - px, item.wz - pz) > 95) {
        continue;
      }
      const pos = item.geo.attributes.position;
      const base = item.basePos;
      const count = pos.count;

      if (item.mode === 'flag') {
        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          const bx = base[idx];
          const by = base[idx + 1];
          const u = Math.max(0, bx / item.span);
          const wave = Math.sin(u * 4.6 - time * item.speed * windFactor + item.phase);
          const flutter = Math.cos(u * 7.2 - time * item.speed * 1.35 + item.phase) * 0.25;
          pos.array[idx + 2] = (wave + flutter) * item.amp * u * windFactor;
          pos.array[idx + 1] = by + wave * item.amp * 0.22 * u;
        }
      } else if (item.mode === 'awning' || item.mode === 'valance') {
        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          const bx = base[idx];
          const by = base[idx + 1];
          const bz = base[idx + 2];
          const v = Math.max(0, bz / item.span);
          const billow = Math.sin(bx * 1.15 + time * item.speed + item.phase) * item.amp * v * windFactor;
          pos.array[idx + 1] = by + billow;
        }
      } else if (item.mode === 'tent') {
        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          const bx = base[idx];
          const by = base[idx + 1];
          const bz = base[idx + 2];
          // Pin ridge (high y) & ground edge (low y); flap mid-belly gently
          const midWeight = Math.sin(Math.max(0, Math.min(1, by / item.span)) * Math.PI);
          const flap = Math.sin(bz * 1.6 - time * item.speed + item.phase) * item.amp * midWeight * windFactor;
          pos.array[idx] = bx + (bx >= 0 ? flap : -flap);
        }
      } else if (item.mode === 'bunting') {
        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          const bx = base[idx];
          const by = base[idx + 1];
          const sagWeight = Math.min(1.2, Math.abs(by) + 0.15);
          const sway = Math.sin(bx * 0.65 - time * item.speed + item.phase) * item.amp * sagWeight * windFactor;
          pos.array[idx + 2] = sway;
          pos.array[idx + 1] = by + Math.cos(bx * 0.9 + time * 2.2 + item.phase) * 0.03 * sagWeight;
        }
      } else if (item.mode === 'netX') {
        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          const bx = base[idx];
          const by = base[idx + 1];
          const bz = base[idx + 2];
          const freeWeight = Math.sin(Math.max(0, Math.min(1, (by + item.span * 0.5) / item.span)) * Math.PI);
          pos.array[idx] = bx + Math.sin(bz * 1.4 - time * item.speed + item.phase) * item.amp * freeWeight * windFactor;
        }
      } else if (item.mode === 'banner') {
        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          const bx = base[idx];
          pos.array[idx + 2] = Math.sin(bx * 0.8 - time * item.speed + item.phase) * item.amp * windFactor;
        }
      } else if (item.mode === 'hangingBanner') {
        for (let i = 0; i < count; i++) {
          const idx = i * 3;
          const by = base[idx + 1];
          // Pin top edge (by = +span/2); bottom edge swings softly in the breeze!
          const v = Math.max(0, Math.min(1, (item.span * 0.5 - by) / item.span));
          pos.array[idx + 2] = Math.sin(v * 3.8 - time * item.speed + item.phase) * item.amp * v * windFactor;
        }
      }
      pos.needsUpdate = true;
    }

    // 2. Chimney & Campfire Smoke Puffs (distance-culled beyond 145u; keep cinema campfire smoke alive in cinema!)
    if (layer08_buildings.visible) {
      for (const em of smokeEmitters) {
        const eDist = Math.hypot(em.x - px, em.z - pz);
        if (eDist > MAX_ANIM_DIST && !(inCinema && Math.hypot(em.x - campFireX, em.z - campFireZ) < 10)) {
          continue;
        }
        em.timer -= safeDt;
        if (em.timer <= 0) {
          em.timer = em.rate * (isRain ? 1.35 : 1.0);
          spawnSmokePuff(em, windStrength);
        }
      }

      for (const p of smokePuffs) {
        if (!p.active) continue;
        p.age += safeDt;
        const t = p.age / p.life;
        if (t >= 1) {
          p.active = false;
          p.sprite.visible = false;
          continue;
        }
        const swirlR = 0.25 + t * 0.95;
        const swirlA = p.swirlPhase + t * 3.8;
        const driftCurve = t * t * (1.2 + windStrength * 2.2);
        p.sprite.position.set(
          p.x0 + p.vx * p.age + driftCurve + Math.cos(swirlA) * swirlR * 0.35,
          p.y0 + p.vy * p.age * (1 - t * 0.22),
          p.z0 + p.vz * p.age + Math.sin(swirlA) * swirlR * 0.45
        );
        const sc = 0.48 + (p.scaleMax - 0.48) * Math.pow(t, 0.72);
        p.sprite.scale.set(sc, sc, 1);

        // Smooth fade-in then soft fade-out
        const fadeIn = Math.min(1, t / 0.16);
        const fadeOut = Math.pow(1 - t, 1.45);
        p.sprite.material.opacity = fadeIn * fadeOut * (isRain ? 0.45 : 0.62);
      }
    }

    // 2b. Animated Hayvan Kulübesi Animals (Baby Dragon, Dog, Cat, Bunny) & Cinema Seated Ambient Spectators (skip beyond 145u!)
    for (const an of kennelAnimals) {
      if (Math.hypot(an.wx - px, an.wz - pz) > MAX_ANIM_DIST) continue;
      if (an.kind === 'dragon') {
        const breathe = 1 + Math.sin(time * 1.9 + an.phase) * 0.04;
        an.group.scale.set(1, breathe, 1);
        const flap = Math.sin(time * 2.6 + an.phase) * 0.24;
        if (an.wingL) an.wingL.rotation.z = flap;
        if (an.wingR) an.wingR.rotation.z = -flap;
        an.tail.rotation.y = Math.sin(time * 1.7 + an.phase) * 0.28;
        an.head.rotation.y = Math.sin(time * 1.1 + an.phase) * 0.16;
        an.head.rotation.x = Math.cos(time * 1.5 + an.phase) * 0.07;
      } else if (an.kind === 'dog') {
        an.tail.rotation.z = Math.sin(time * 10.5 + an.phase) * 0.62;
        an.head.rotation.z = Math.sin(time * 2.2 + an.phase) * 0.1;
        an.head.rotation.x = Math.sin(time * 3.1 + an.phase) * 0.06;
      } else if (an.kind === 'cat') {
        an.tail.rotation.y = Math.sin(time * 1.8 + an.phase) * 0.35;
        const breathe = 1 + Math.sin(time * 2.1 + an.phase) * 0.035;
        an.group.scale.set(1, breathe, 1);
      } else if (an.kind === 'cow') {
        an.head.rotation.x = 0.24 + Math.sin(time * 0.9 + an.phase) * 0.22;
        an.head.rotation.y = Math.sin(time * 0.55 + an.phase) * 0.16;
        if (an.tail) an.tail.rotation.z = Math.sin(time * 2.8 + an.phase) * 0.34;
      } else if (an.kind === 'sheep') {
        an.head.rotation.x = 0.22 + Math.sin(time * 1.15 + an.phase) * 0.24;
        an.head.rotation.y = Math.cos(time * 0.6 + an.phase) * 0.18;
      } else if (an.kind === 'chicken') {
        const peck = (time * 1.9 + an.phase) % 1;
        an.head.rotation.x = peck < 0.28 ? Math.sin((peck / 0.28) * Math.PI) * 0.72 : 0;
        an.group.rotation.y += Math.sin(time * 0.7 + an.phase) * 0.002;
      } else if (an.kind === 'bunny') {
        const hopCycle = (time * 1.35 + an.phase) % 1;
        const hop = hopCycle < 0.45 ? Math.sin((hopCycle / 0.45) * Math.PI) : 0;
        an.group.position.y = an.baseY + hop * 0.48;
        an.group.position.x = an.baseX + Math.sin(time * 0.55 + an.phase) * 2.4;
        an.group.position.z = an.baseZ + Math.cos(time * 0.48 + an.phase) * 2.1;
        an.group.rotation.y = Math.atan2(
          Math.cos(time * 0.55 + an.phase) * 2.4,
          -Math.sin(time * 0.48 + an.phase) * 2.1
        );
        an.head.rotation.x = hop * -0.14;
      }
    }

    for (const sp of ambientSpectators) {
      if (!inCinema && Math.hypot(sp.x - px, sp.z - pz) > MAX_ANIM_DIST) continue;
      sp.head.rotation.x = Math.sin(time * 1.45 + sp.phase) * 0.065;
      sp.head.rotation.y = Math.sin(time * 0.65 + sp.phase * 1.3) * 0.11;
      sp.head.rotation.z = Math.cos(time * 0.9 + sp.phase) * 0.035;
    }

    // 3. Realistic Fountain (distance-culled when >125u from Plaza!)
    const nearPlaza = Math.hypot(px - PLAZA.x, pz - PLAZA.z) < 125;
    if (nearPlaza) {
      if (fountainFlowTex) fountainFlowTex.offset.x = -(time * 2.4) % 1;
      if (fountainBellTex) fountainBellTex.offset.y = (time * 1.15) % 1;
      if (fountainBellMesh) fountainBellMesh.material.opacity = 0.50 + 0.08 * Math.sin(time * 3.8);
      if (fountainStreamMat) fountainStreamMat.opacity = 0.68 + 0.14 * Math.sin(time * 4.8);
      if (fountainStreamCoreMat) fountainStreamCoreMat.opacity = 0.34 + 0.16 * Math.sin(time * 6.9);
      if (fountainJetsInst) {
        for (let i = 0; i < fountainJets.length; i++) {
          const jet = fountainJets[i];
          if (jet.kind === 'mist') {
            const u = (time * jet.speed + jet.phase) % 1;
            const r = jet.baseR + jet.driftR * u;
            const y = jet.baseY + Math.sin(u * Math.PI) * jet.hopH;
            fountainDummy.position.set(Math.cos(jet.angle) * r, y, Math.sin(jet.angle) * r);
            fountainDummy.scale.setScalar(0.48 + 0.55 * Math.sin(u * Math.PI));
          } else {
            const u = (time * jet.speed + jet.phase) % 1;
            const r = jet.r0 + (jet.r1 - jet.r0) * u;
            const linY = jet.y0 + (jet.y1 - jet.y0) * u;
            const arcBoost = Math.sin(u * Math.PI) * (jet.yPeak - (jet.y0 + jet.y1) * 0.5);
            const ang = jet.angle + Math.sin(u * 6.0) * (jet.jitter || 0) * 0.12;
            fountainDummy.position.set(Math.cos(ang) * r, linY + arcBoost, Math.sin(ang) * r);
            fountainDummy.scale.setScalar(0.55 + 0.5 * Math.sin(u * Math.PI));
          }
          fountainDummy.updateMatrix();
          fountainJetsInst.setMatrixAt(i, fountainDummy.matrix);
        }
        fountainJetsInst.instanceMatrix.needsUpdate = true;
      }
      for (const rp of fountainRipples) {
        const u = (time * rp.speed + rp.phase) % 1;
        const r = rp.minR + (rp.maxR - rp.minR) * u;
        rp.mesh.scale.set(r, 1, r);
        rp.mat.opacity = Math.sin(u * Math.PI) * 0.46;
      }
    }

    // 4. Spinning Wheel of Fortune (distance-culled when >125u) + DJ Turntables (distance-culled when >130u)
    const nearWheel = Math.hypot(px - 282, pz - 116) < 125;
    if (wheelRotor && nearWheel) {
      const wheelHovered =
        opts.hoveredId === 'wheel' ||
        opts.hoveredBuildingId === 'wheel' ||
        Boolean(opts.wheelFast);
      const spinSpeed = wheelHovered ? 2.85 : 0.52;
      wheelRotor.rotation.z -= safeDt * spinSpeed;
      if (wheelClapper) {
        const pegPhase = ((Math.abs(wheelRotor.rotation.z) / ((Math.PI * 2) / 16)) % 1);
        const flick = pegPhase < 0.24 ? Math.sin((pegPhase / 0.24) * Math.PI) * 0.42 : 0;
        wheelClapper.rotation.z = flick;
      }
      wheelRotor.updateMatrixWorld(true);
    }

    const nearDj = Math.hypot(px - 192, pz - 245) < 130;
    if (nearDj) {
      for (const tt of djTurntables) {
        tt.rotation.y += safeDt * 2.1;
      }
      const bassPulse = 1 + Math.max(0, Math.min(1.4, musicBeat)) * 0.09;
      for (const cone of djSpeakerCones) {
        cone.scale.set(bassPulse, 1, bassPulse);
      }
    }

    if (clockMinuteHand && clockHourHand) {
      clockMinuteHand.rotation.z = -time * 0.08;
      clockHourHand.rotation.z = -time * 0.08 / 12 - 0.8;
    }

    if (swingingLanternPivot) {
      swingingLanternPivot.rotation.z = Math.sin(time * 2.15) * (0.08 + windStrength * 0.18);
      swingingLanternPivot.rotation.x = Math.cos(time * 1.65) * (0.04 + windStrength * 0.09);
      swingingLanternPivot.updateMatrixWorld(true);
    }

    // 5. Layer 09 Lights: Smooth Day / Sunset / Night / Rain Glow Transitions & Flickers
    if (layer09_lights.visible) {
      const targetGlow = isNight ? 1.0 : isSunset ? 0.68 : isRain ? 0.45 : 0.0;

      for (const wm of dynamicWindowMaterials) {
        const flicker = 0.97 + 0.03 * Math.sin(time * 3.1 + wm.nightOp * 10);
        wm.mat.opacity = (wm.dayOp + (wm.nightOp - wm.dayOp) * targetGlow) * flicker;
      }

      const poolScale = isNight ? 1.0 : isSunset ? 0.65 : isRain ? 0.35 : 0.08;
      const showDayGlow = poolScale >= 0.10;
      for (const gp of dynamicGlowPools) {
        if (gp.poolMesh) {
          gp.poolMesh.visible = showDayGlow;
          if (showDayGlow) gp.poolMat.opacity = gp.basePoolOp * poolScale;
        }
        if (gp.haloSprite) {
          gp.haloSprite.visible = showDayGlow;
          if (showDayGlow) gp.haloMat.opacity = gp.baseHaloOp * (0.14 + 0.86 * poolScale);
        }
        if (gp.bulbCore) {
          gp.bulbCore.visible = poolScale > 0.14;
        }
        if (gp.followObj) {
          gp.followObj.updateMatrixWorld();
          gp.followObj.getWorldPosition(tmpFollowPos);
          if (gp.haloSprite) gp.haloSprite.position.copy(tmpFollowPos);
          if (gp.bulbCore) gp.bulbCore.position.copy(tmpFollowPos);
          if (gp.poolMesh) {
            gp.poolMesh.position.x = tmpFollowPos.x;
            gp.poolMesh.position.z = tmpFollowPos.z;
          }
        }
      }

      // Cinema screen emissive balance for crisp day readability & cozy night glow
      if (cinemaScreenMat) {
        cinemaScreenMat.emissiveIntensity = cinemaScreenPlaying
          ? (0.16 + 0.12 * targetGlow)
          : (0.42 + 0.38 * targetGlow);
      }

      // Garage customizable neon pulse
      if (carNeonPoolMat && carNeonStripMat) {
        const neonPulse = (0.38 + 0.58 * Math.max(0.35, targetGlow)) * (0.92 + 0.08 * Math.sin(time * 4.0));
        carNeonPoolMat.opacity = neonPulse;
        carNeonStripMat.opacity = Math.min(1, neonPulse + 0.25);
      }

      // Blacksmith Forge Ember Flicker & Rising Sparks (distance-culled when >115u!)
      const smithB = findBuilding('blacksmith');
      const nearForge = smithB && Math.hypot(px - smithB.x, pz - smithB.z) < 115;
      if (nearForge) {
        const forgeFlicker = 0.82 + 0.18 * Math.sin(time * 11.3) * Math.cos(time * 7.7);
        if (forgeCoalGlowMat) forgeCoalGlowMat.opacity = 0.85 * forgeFlicker;
        if (forgeGlowHalo) forgeGlowHalo.mat.opacity = (0.45 + 0.45 * targetGlow) * forgeFlicker;
        for (const em of forgeEmbers) {
          const u = (time * 0.75 + em.phase) % 1;
          em.sprite.position.y = 1.8 + u * 2.3;
          em.sprite.position.x += Math.sin(time * 5 + em.phase * 9) * 0.004;
          em.mat.opacity = (1 - u) * 0.85;
        }
      }

      // Dancing Campfire Flames (distance-culled when >125u & not in cinema)
      if (inCinema || Math.hypot(px - campFireX, pz - campFireZ) < 125) {
        const fireFlicker = 0.85 + 0.15 * Math.sin(time * 13.5 + Math.cos(time * 8.1));
        if (campfirePoolMat) {
          campfirePoolMat.opacity = (0.32 + 0.48 * Math.max(0.3, targetGlow)) * fireFlicker;
        }
        for (const fl of campfireFlames) {
          const sY = 0.82 + 0.34 * Math.sin(time * fl.speed + fl.phase);
          const sXZ = 0.88 + 0.16 * Math.cos(time * fl.speed * 0.8 + fl.phase);
          fl.mesh.scale.set(sXZ, sY, sXZ);
          fl.mesh.position.y = 0.32 + (fl.baseH * sY) * 0.45;
          fl.mesh.rotation.z = Math.sin(time * 6.2 + fl.phase) * (0.12 + windStrength * 0.14);
        }
      }

      // Open-Air DJ Amphitheater LED Equalizer Bars & Stage-Edge Sweeping Upward Beams (distance-culled when >130u)
      if (nearDj) {
        const beatBoost = 0.65 + Math.max(0, Math.min(1.4, musicBeat)) * 0.75;
        for (const eq of djEqBarMeshes) {
          const wave = 0.5 + 0.5 * Math.sin(time * 4.4 + eq.col * 0.85);
          const colLevel = Math.min(1.0, (0.25 + wave * 0.55) * (0.6 + musicBeat * 0.65));
          const activeThreshold = (eq.row + 0.35) / eq.rows;
          eq.mat.opacity = colLevel >= activeThreshold
            ? (0.55 + 0.42 * Math.max(0.35, targetGlow))
            : 0.1;
        }

        for (const sp of djSpotlights) {
          const swingX = Math.sin(time * 1.45 + sp.phase) * 0.42;
          const tiltZ = 0.24 + Math.cos(time * 1.1 + sp.phase) * 0.18;
          sp.pivot.rotation.z = swingX;
          sp.pivot.rotation.x = tiltZ;

          const coneVis = (0.09 + 0.25 * Math.max(0.28, targetGlow)) * beatBoost;
          sp.mat.opacity = Math.min(0.52, coneVis);
          sp.floorMat.opacity = Math.min(0.7, coneVis * 1.45);
          sp.floorMesh.position.x = sp.baseX - Math.sin(swingX) * 4.5;
          sp.floorMesh.position.z = sp.baseZ + Math.sin(tiltZ) * 3.8;
        }
      }

      // Distance-Culled Key PointLights (toggle visible = dist < 135; keep cinema/campfire active in cinema!)
      for (const kl of keyPointLights) {
        const dist = Math.hypot(kl.x - px, kl.z - pz);
        const keep = kl.keepInCinema && inCinema;
        kl.light.visible = keep || dist < MAX_LIGHT_DIST;
        if (!kl.light.visible) continue;
        const flk = kl.flicker ? (0.88 + 0.12 * Math.sin(time * 12.1 + kl.nightInt)) : 1.0;
        const lanternDim = isSingleLantern ? 0.18 : 1.0;
        kl.light.intensity = (kl.dayInt + (kl.nightInt - kl.dayInt) * targetGlow) * flk * lanternDim;
      }

      // Item 5: Dusk & Single-Lantern warm PointLight tracking nearest streetlamp (or handheld warm lantern in Single-Lantern mode)
      if (isSingleLantern || isSunset || isNight) {
        let lx = px + 1.4, ly = 3.2, lz = pz + 1.2;
        if (!isSingleLantern && streetLampAnchors.length > 0) {
          let bestD = Infinity;
          for (const la of streetLampAnchors) {
            if (la.isFloodlight) continue;
            const d = Math.hypot(la.x - px, la.z - pz);
            if (d < bestD) { bestD = d; lx = la.x; ly = la.bulbY; lz = la.z; }
          }
        }
        const breath = 0.92 + 0.08 * Math.sin(time * 7.4) * Math.cos(time * 4.3);
        heroSingleLanternLight.visible = true;
        heroSingleLanternLight.position.set(lx, ly, lz);
        heroSingleLanternLight.distance = isSingleLantern ? 36 : 26;
        heroSingleLanternLight.intensity = (isSingleLantern ? 3.8 : isSunset ? 1.85 : 2.1) * breath;
      } else {
        heroSingleLanternLight.visible = false;
      }
    }
  }

  function getBuildingMeshes() {
    return clickableBuildingMeshes;
  }

  function setGarageCarStyle(style = {}) {
    if (style.bodyColor && carBodyMat) {
      carBodyMat.color.set(style.bodyColor);
    }
    if (style.neonColor) {
      if (carNeonPoolMat) carNeonPoolMat.color.set(style.neonColor);
      if (carNeonStripMat) carNeonStripMat.color.set(style.neonColor);
    }
  }

  function getGarageCarWorldPose() {
    const garB = findBuilding('garage');
    if (!garageCarGroup || !garB) {
      return { x: garageCarHome.worldX, z: garageCarHome.worldZ, rotY: garageCarHome.rotY };
    }
    return {
      x: garB.x + garageCarGroup.position.x,
      z: garB.z + garageCarGroup.position.z,
      rotY: garageCarGroup.rotation.y,
    };
  }

  function setGarageCarDrivePose({ active = false, x, z, rotY, wheelSpin = 0 } = {}) {
    const garB = findBuilding('garage');
    if (!garageCarGroup || !garB) return;
    garageCarDriveActive = Boolean(active);

    if (!garageCarDriveActive) {
      garageCarGroup.position.set(garageCarHome.localX, garageCarHome.localY, garageCarHome.localZ);
      garageCarGroup.rotation.y = garageCarHome.rotY;
      for (const wp of garageCarWheels) {
        wp.rotation.x = 0;
      }
      if (garageCarNeonHolder) {
        garageCarNeonHolder.position.set(garageCarHome.worldX, 0, garageCarHome.worldZ);
        garageCarNeonHolder.rotation.y = garageCarHome.rotY;
      }
      return;
    }

    const wx = x !== undefined ? x : garageCarHome.worldX;
    const wz = z !== undefined ? z : garageCarHome.worldZ;
    const ry = rotY !== undefined ? rotY : garageCarHome.rotY;
    garageCarGroup.position.set(wx - garB.x, garageCarHome.localY, wz - garB.z);
    garageCarGroup.rotation.y = ry;
    for (const wp of garageCarWheels) {
      wp.rotation.x = wheelSpin;
    }
    if (garageCarNeonHolder) {
      garageCarNeonHolder.position.set(wx, 0, wz);
      garageCarNeonHolder.rotation.y = ry;
    }
  }

  function getCinemaScreenCorners() {
    if (!cinemaScreenMesh) return null;
    cinemaScreenMesh.updateWorldMatrix(true, false);
    const hw = 44.0 * 0.5;
    const hh = 24.75 * 0.5;
    return {
      tl: cinemaScreenMesh.localToWorld(new THREE.Vector3(-hw, hh, 0)),
      tr: cinemaScreenMesh.localToWorld(new THREE.Vector3(hw, hh, 0)),
      bl: cinemaScreenMesh.localToWorld(new THREE.Vector3(-hw, -hh, 0)),
      br: cinemaScreenMesh.localToWorld(new THREE.Vector3(hw, -hh, 0)),
    };
  }

  function setCinemaScreenPlaying(playing = false) {
    const next = Boolean(playing);
    if (next === cinemaScreenPlaying) return;
    cinemaScreenPlaying = next;
    drawCinemaScreenGraphic(cinemaScreenPlaying);
  }

  return {
    layer07_wallsDecor,
    layer08_buildings,
    layer09_lights,
    update,
    getBuildingMeshes,
    setGarageCarStyle,
    getGarageCarWorldPose,
    setGarageCarDrivePose,
    getCinemaScreenCorners,
    setCinemaScreenPlaying,
  };
}
