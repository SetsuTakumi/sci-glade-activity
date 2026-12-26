import * as DefaultTHREE from '../vendor/three.module.min.js?v=3d10';

export const CHARACTER_CATALOG = {
  genders: [
    { id: 'male', label: 'Erkek' },
    { id: 'female', label: 'Kadın' },
  ],
  faceShapes: [
    { id: 'oval', label: 'Oval' },
    { id: 'chiseled', label: 'Keskin' },
    { id: 'round', label: 'Yuvarlak' },
    { id: 'heart', label: 'Kalp' },
    { id: 'square', label: 'Kare' },
    { id: 'athletic', label: 'Atletik' },
    { id: 'diamond', label: 'Elmas' },
    { id: 'soft', label: 'Yumuşak' },
  ],
  eyeStyles: [
    { id: 'normal', label: 'Normal' },
    { id: 'almond', label: 'Badem' },
    { id: 'hunter', label: 'Avcı' },
    { id: 'anime', label: 'Anime' },
    { id: 'cool', label: 'Havalı' },
    { id: 'happy', label: 'Mutlu' },
    { id: 'lashed', label: 'Kirpikli' },
    { id: 'starry', label: 'Yıldızlı' },
    { id: 'scar', label: 'Yara İzli' },
    { id: 'cyber', label: 'Siber' },
  ],
  noseStyles: [
    { id: 'small', label: 'Küçük' },
    { id: 'classic', label: 'Klasik' },
    { id: 'upturned', label: 'Kalkık' },
    { id: 'sharp', label: 'Keskin' },
    { id: 'roman', label: 'Kemerli' },
    { id: 'button', label: 'Düğme' },
    { id: 'slim', label: 'İnce' },
    { id: 'bandaid', label: 'Yara Bantlı' },
  ],
  mouthStyles: [
    { id: 'smile', label: 'Gülümseme' },
    { id: 'grin', label: 'Geniş Gülüş' },
    { id: 'smirk', label: 'Alaycı' },
    { id: 'calm', label: 'Sakin' },
    { id: 'serious', label: 'Ciddi' },
    { id: 'laugh', label: 'Kahkaha' },
    { id: 'surprised', label: 'Şaşkın' },
    { id: 'pout', label: 'Büzük' },
    { id: 'fang', label: 'Sivri Diş' },
    { id: 'goatee', label: 'Keçi Sakal' },
  ],
  hairStyles: [
    { id: 'none', label: 'Kel' },
    { id: 'messy', label: 'Dağınık' },
    { id: 'modern_short', label: 'Modern Kısa' },
    { id: 'side_part', label: 'Yan Ayrık' },
    { id: 'spiky', label: 'Dikenli' },
    { id: 'wolf_cut', label: 'Kurt Kesim' },
    { id: 'fade_quiff', label: 'Fade & Kabarık' },
    { id: 'samurai_bun', label: 'Samuray Topuz' },
    { id: 'mohawk', label: 'Mohawk' },
    { id: 'afro', label: 'Afro' },
    { id: 'bob', label: 'Küt (Bob)' },
    { id: 'long_straight', label: 'Uzun Düz' },
    { id: 'long_wave', label: 'Uzun Dalgalı' },
    { id: 'ponytail', label: 'At Kuyruğu' },
    { id: 'twin_buns', label: 'Çift Topuz' },
    { id: 'braids', label: 'Örgülü' },
  ],
  topStyles: [
    { id: 'none', label: 'Üstsüz' },
    { id: 'tshirt', label: 'Tişört' },
    { id: 'tank', label: 'Atlet' },
    { id: 'crop', label: 'Crop Top' },
    { id: 'hoodie', label: 'Kapüşonlu' },
    { id: 'jacket', label: 'Ceket' },
    { id: 'flannel', label: 'Oduncu Gömlek' },
    { id: 'jersey', label: 'Forma' },
    { id: 'blazer', label: 'Blazer' },
    { id: 'trench', label: 'Trençkot' },
    { id: 'tunic', label: 'Tunik' },
    { id: 'kimono', label: 'Kimono' },
    { id: 'armor', label: 'Zırh' },
    { id: 'cyber_jacket', label: 'Siber Ceket' },
  ],
  bottomStyles: [
    { id: 'shorts', label: 'Şort' },
    { id: 'pants', label: 'Pantolon' },
    { id: 'cargo', label: 'Kargo' },
    { id: 'joggers', label: 'Eşofman' },
    { id: 'slacks', label: 'Kumaş Pantolon' },
    { id: 'leather_pants', label: 'Deri Pantolon' },
    { id: 'beach_shorts', label: 'Deniz Şortu' },
    { id: 'mini_skirt', label: 'Mini Etek' },
    { id: 'pleated_skirt', label: 'Pileli Etek' },
    { id: 'long_skirt', label: 'Uzun Etek' },
    { id: 'armor_greaves', label: 'Zırh Bacak' },
    { id: 'hakama', label: 'Hakama' },
  ],
  shoeStyles: [
    { id: 'boots', label: 'Bot' },
    { id: 'sneakers', label: 'Spor Ayakkabı' },
    { id: 'high_tops', label: 'Boğazlı Spor' },
    { id: 'dress_shoes', label: 'Klasik Ayakkabı' },
    { id: 'tall_boots', label: 'Uzun Çizme' },
    { id: 'heeled_boots', label: 'Topuklu Bot' },
    { id: 'sandals', label: 'Sandalet' },
    { id: 'barefoot', label: 'Yalınayak' },
    { id: 'armor_boots', label: 'Zırh Botu' },
    { id: 'neon_kicks', label: 'Neon Spor' },
  ],
};

const DEFAULT_APPEARANCE = {
  gender: 'male',
  skinColor: '#f0c9a5',
  faceShape: 'oval',
  eyeStyle: 'normal',
  eyeColor: '#2d241f',
  noseStyle: 'small',
  mouthStyle: 'smile',
  hairStyle: 'messy',
  hairColor: '#4e3524',
  topStyle: 'none',
  topColor: '#3b82f6',
  bottomStyle: 'shorts',
  bottomColor: '#4b647d',
  shoeStyle: 'boots',
  shoeColor: '#5c402c',
};

const VALID_GENDERS = new Set(CHARACTER_CATALOG.genders.map((x) => x.id));
const VALID_FACE_SHAPES = new Set(CHARACTER_CATALOG.faceShapes.map((x) => x.id));
const VALID_EYE_STYLES = new Set(CHARACTER_CATALOG.eyeStyles.map((x) => x.id));
const VALID_NOSE_STYLES = new Set(CHARACTER_CATALOG.noseStyles.map((x) => x.id));
const VALID_MOUTH_STYLES = new Set(CHARACTER_CATALOG.mouthStyles.map((x) => x.id));
const VALID_HAIR_STYLES = new Set(CHARACTER_CATALOG.hairStyles.map((x) => x.id));
const VALID_TOP_STYLES = new Set(CHARACTER_CATALOG.topStyles.map((x) => x.id));
const VALID_BOTTOM_STYLES = new Set(CHARACTER_CATALOG.bottomStyles.map((x) => x.id));
const VALID_SHOE_STYLES = new Set(CHARACTER_CATALOG.shoeStyles.map((x) => x.id));

const ACTION_DURATIONS = {
  sword: 0.34,
  pickaxe: 0.44,
  q_cast: 0.32,
};

const TORSO_Y_MIN = -0.08;
const TORSO_Y_MAX = 1.44;
const TORSO_HEIGHT = TORSO_Y_MAX - TORSO_Y_MIN;

function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function damp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

function gaussian(x, mu, sigma) {
  const d = (x - mu) / sigma;
  return Math.exp(-d * d);
}

function superGaussian(x, mu, sigma, power = 2.6) {
  const d = Math.abs((x - mu) / sigma);
  return Math.exp(-Math.pow(d, power));
}

function setShadowFlags(obj, cast = true, receive = true) {
  obj.castShadow = cast;
  obj.receiveShadow = receive;
  return obj;
}

function trackExtraMat(container, mat) {
  if (!container.userData.extraMats) container.userData.extraMats = [];
  container.userData.extraMats.push(mat);
  return mat;
}

function disposeExtraMats(container) {
  if (!container.userData.extraMats) return;
  for (const m of container.userData.extraMats) {
    if (m && typeof m.dispose === 'function') m.dispose();
  }
  container.userData.extraMats.length = 0;
}

function disposeGroupGeometries(group) {
  const seen = new Set();
  group.traverse((obj) => {
    if (obj.isMesh && obj.geometry && !seen.has(obj.geometry)) {
      seen.add(obj.geometry);
      obj.geometry.dispose();
    }
  });
}

function clearGroup(group, dispose = true) {
  if (dispose) {
    disposeGroupGeometries(group);
    disposeExtraMats(group);
  }
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

function createShadowTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.06, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0.0, 'rgba(18, 14, 12, 0.44)');
  grad.addColorStop(0.45, 'rgba(18, 14, 12, 0.24)');
  grad.addColorStop(0.78, 'rgba(18, 14, 12, 0.08)');
  grad.addColorStop(1.0, 'rgba(18, 14, 12, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

// ------------------------------------------------------------------
// ANATOMICAL TORSO & DIMORPHISM MATH (Shared by bare body + garments!)
// ------------------------------------------------------------------

/**
 * Male: Lean athletic V-taper (broad toned shoulders/lats -> trim 0.520 waist -> 0.580 hips).
 * Female: Slender hourglass (~0.83x shoulders, ~0.68x cinched waist 0.354, ~1.07x hip flare 0.625).
 */
function torsoProfileAt(t, isFemale = false) {
  let rx;
  let rz;
  if (t < 0.28) {
    const k = smoothstep(0.0, 0.28, t);
    if (isFemale) {
      // Dramatic smooth hourglass curve from flared hips into cinched waist
      rx = lerp(0.628, 0.356, Math.pow(k, 0.78));
      rz = lerp(0.460, 0.292, Math.pow(k, 0.85));
    } else {
      rx = lerp(0.582, 0.520, k);
      rz = lerp(0.418, 0.376, k);
    }
  } else if (t < 0.72) {
    const k = smoothstep(0.28, 0.72, t);
    if (isFemale) {
      rx = lerp(0.356, 0.602, Math.pow(k, 0.90));
      rz = lerp(0.292, 0.402, Math.pow(k, 0.92));
    } else {
      // Wide upper lats V-taper
      rx = lerp(0.520, 0.782, Math.pow(k, 0.82));
      rz = lerp(0.376, 0.478, Math.pow(k, 0.90));
    }
  } else if (t < 0.88) {
    const k = smoothstep(0.72, 0.88, t);
    if (isFemale) {
      // Narrower sloped feminine shoulders
      rx = lerp(0.602, 0.532, Math.pow(k, 1.35));
      rz = lerp(0.402, 0.322, k);
    } else {
      rx = lerp(0.782, 0.726, k * k);
      rz = lerp(0.478, 0.388, k);
    }
  } else {
    const k = smoothstep(0.88, 1.0, t);
    if (isFemale) {
      rx = lerp(0.532, 0.194, Math.pow(k, 0.66));
      rz = lerp(0.322, 0.186, Math.pow(k, 0.74));
    } else {
      rx = lerp(0.726, 0.258, Math.pow(k, 0.72));
      rz = lerp(0.388, 0.236, Math.pow(k, 0.78));
    }
  }

  const zCenter =
    gaussian(t, 0.65, 0.22) * (isFemale ? 0.032 : 0.036) -
    gaussian(t, 0.28, 0.15) * (isFemale ? 0.044 : 0.022) +
    gaussian(t, 0.02, 0.12) * (isFemale ? -0.028 : -0.008) +
    smoothstep(0.82, 1.0, t) * 0.022;
  return { rx, rz, zCenter };
}

function evaluateTorsoSurface(t, theta, isFemale, reliefScale = 1.0) {
  const { rx, rz, zCenter } = torsoProfileAt(t, isFemale);
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  const absS = Math.abs(s);

  const superFactor = lerp(0.10, isFemale ? 0.14 : 0.20, gaussian(t, 0.68, 0.22));
  const shapeBoost = 1 + superFactor * Math.sin(2 * theta) * Math.sin(2 * theta) * 0.26;

  let x = s * rx * shapeBoost;
  let z = c * rz * shapeBoost + zCenter;

  const frontMask = smoothstep(-0.08, 0.52, c);
  const backMask = smoothstep(0.08, -0.52, c);

  // Chest / Pectorals (male: sculpted athletic pec plates; female: graceful contoured bust)
  const pecH = isFemale
    ? gaussian(t, 0.642, 0.112)
    : superGaussian(t, 0.692, 0.108, 2.5);
  const pecSide = isFemale
    ? gaussian(absS, 0.36, 0.245)
    : superGaussian(absS, 0.42, 0.265, 2.4);
  const pecBump = frontMask * pecH * pecSide * (isFemale ? 0.215 : 0.095);

  const sternumDip =
    frontMask *
    gaussian(absS, 0.0, isFemale ? 0.105 : 0.095) *
    gaussian(t, isFemale ? 0.64 : 0.68, 0.145) *
    (isFemale ? 0.056 : 0.042);

  const underPec =
    frontMask *
    gaussian(t, isFemale ? 0.512 : 0.558, isFemale ? 0.036 : 0.032) *
    gaussian(absS, isFemale ? 0.35 : 0.38, 0.27) *
    (isFemale ? 0.054 : 0.046);

  // Clavicle / collarbones & suprasternal notch
  const clavLine =
    frontMask *
    gaussian(t, 0.858, 0.025) *
    smoothstep(0.11, 0.28, absS) *
    (1 - smoothstep(0.54, 0.82, absS));
  const clavRidge = clavLine * (isFemale ? 0.024 : 0.022);
  const clavHollow = frontMask * gaussian(t, 0.892, 0.022) * gaussian(absS, 0.31, 0.20) * 0.015;
  const throatNotch = frontMask * gaussian(t, 0.872, 0.028) * gaussian(absS, 0.0, 0.10) * 0.020;

  // Male 6-pack abdominal reliefs (3 rows × 2 sculpted abs + linea alba + obliques + V-line + serratus)
  let abRelief = 0;
  let abGrooveAO = 0;
  let oblique = 0;
  let vLineAO = 0;

  if (!isFemale) {
    const abMask = frontMask * smoothstep(0.54, 0.78, c);
    const colPad = superGaussian(absS, 0.168, 0.088, 2.5);
    const row1 = superGaussian(t, 0.478, 0.046, 2.6);
    const row2 = superGaussian(t, 0.366, 0.046, 2.6);
    const row3 = superGaussian(t, 0.252, 0.048, 2.6);
    const lowerCore = superGaussian(t, 0.132, 0.052, 2.2) * superGaussian(absS, 0.135, 0.11, 2.2);

    const sixPackPads = abMask * colPad * (row1 * 0.044 + row2 * 0.046 + row3 * 0.041);
    const lineaAlba = abMask * gaussian(absS, 0.0, 0.042) * smoothstep(0.08, 0.16, t) * (1 - smoothstep(0.51, 0.57, t)) * 0.036;
    const hCut1 = abMask * gaussian(t, 0.532, 0.017) * smoothstep(0.32, 0.02, absS) * 0.022;
    const hCut2 = abMask * gaussian(t, 0.422, 0.018) * smoothstep(0.32, 0.04, absS) * 0.030;
    const hCut3 = abMask * gaussian(t, 0.308, 0.018) * smoothstep(0.32, 0.04, absS) * 0.030;
    const hCut4 = abMask * gaussian(t, 0.194, 0.018) * smoothstep(0.28, 0.04, absS) * 0.024;
    const semilunaris =
      abMask *
      gaussian(absS, 0.305, 0.042) *
      smoothstep(0.11, 0.22, t) *
      (1 - smoothstep(0.49, 0.56, t)) *
      0.026;

    // Sculpted side obliques & athletic V-line
    oblique = gaussian(absS, 0.78, 0.20) * gaussian(t, 0.24, 0.13) * 0.032;
    const vLine = frontMask * gaussian(t - (0.09 + absS * 0.28), 0.0, 0.028) * smoothstep(0.16, 0.30, absS) * (1 - smoothstep(0.58, 0.78, absS));
    const serratus =
      gaussian(absS, 0.68, 0.16) *
      gaussian(t, 0.51, 0.085) *
      (0.5 + 0.5 * Math.sin((t - absS * 0.25) * 90)) *
      0.012;

    abRelief = sixPackPads + lowerCore * 0.022 - lineaAlba - hCut1 - hCut2 - hCut3 - hCut4 - semilunaris + serratus - vLine * 0.016;
    abGrooveAO = clamp(
      (lineaAlba + hCut1 + hCut2 + hCut3 + hCut4 + semilunaris) * 16.5,
      0,
      1
    );
    vLineAO = vLine * 0.65;
  } else {
    // Graceful smooth feminine midriff with subtle toned midline
    const softMid = frontMask * gaussian(t, 0.33, 0.16) * gaussian(absS, 0.16, 0.22) * 0.012;
    const softLine = frontMask * gaussian(t, 0.33, 0.14) * gaussian(absS, 0.0, 0.065) * 0.010;
    const softHip = gaussian(absS, 0.85, 0.22) * gaussian(t, 0.05, 0.10) * 0.028;
    abRelief = softMid - softLine;
    oblique = softHip;
    abGrooveAO = clamp(softLine * 16, 0, 1);
  }

  // Navel dimple
  const navel = frontMask * gaussian(t, isFemale ? 0.210 : 0.194, 0.024) * gaussian(absS, 0.0, 0.052);
  const navelDip = navel * 0.028;

  // Back: shoulder blades (scapulae), spinal groove, feminine lower-back arch / glute rounding
  const scapula = backMask * gaussian(t, 0.72, 0.13) * gaussian(absS, 0.44, 0.24) * (isFemale ? 0.024 : 0.052);
  const spineGroove = backMask * gaussian(t, 0.48, 0.34) * gaussian(absS, 0.0, 0.11) * (isFemale ? 0.032 : 0.036);
  const lowerBackFill = backMask * gaussian(t, 0.42, 0.14) * gaussian(absS, 0.34, 0.24) * (isFemale ? 0.015 : 0.024);
  const hipBackRound = isFemale ? backMask * gaussian(t, 0.04, 0.13) * gaussian(absS, 0.34, 0.32) * 0.048 : 0;

  // Outer deltoid/lat shelf
  const shoulderShelf = gaussian(absS, 0.95, 0.15) * gaussian(t, 0.785, 0.088) * (isFemale ? 0.010 : 0.042);

  // Full radial offset (clothing softens micro-grooves like abs/navel via reliefScale)
  const macroPush = (pecBump - (isFemale ? sternumDip * 0.45 : 0) + hipBackRound + oblique + shoulderShelf) * lerp(0.75, 1.0, reliefScale);
  const microPush = (-(isFemale ? sternumDip * 0.55 : sternumDip) - underPec + clavRidge - clavHollow - throatNotch + abRelief - navelDip + scapula - spineGroove + lowerBackFill) * reliefScale;
  const radialPush = macroPush + microPush;

  x += s * radialPush * (isFemale ? 0.70 : 0.84);
  z += c * radialPush * 1.06;

  // Gentle vertical shaping (female slight natural bust gravity drop + sloped shoulders)
  const yLift =
    shoulderShelf * (isFemale ? -0.10 : 0.24) -
    (isFemale ? pecH * pecSide * frontMask * 0.032 * reliefScale : 0);

  return {
    x,
    y: TORSO_Y_MIN + t * TORSO_HEIGHT + yLift,
    z,
    s,
    c,
    absS,
    frontMask,
    backMask,
    pecH,
    pecSide,
    underPec,
    sternumDip,
    clavLine,
    clavHollow,
    throatNotch,
    navel,
    abRelief,
    abGrooveAO,
    vLineAO,
    oblique,
    spineGroove,
    shoulderShelf,
    zCenter,
    rx,
    rz,
  };
}

/**
 * High-segment parametric upper torso with vertex-colored anatomical AO.
 */
function buildBareTorsoGeometry(THREE, isFemale = false) {
  const rings = 56;
  const segs = 64;

  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    for (let j = 0; j <= segs; j++) {
      const u = j / segs;
      const theta = u * Math.PI * 2;
      const p = evaluateTorsoSurface(t, theta, isFemale, 1.0);

      positions.push(p.x, p.y, p.z);
      uvs.push(u, t);

      let shadeR = 0.99;
      let shadeG = 0.976;
      let shadeB = 0.966;

      // Subtle warm highlights on pecs / bust, abs crests, clavicles, shoulders
      const highlight = clamp(
        p.pecH * p.pecSide * p.frontMask * (isFemale ? 0.95 : 0.85) +
          Math.max(0, p.abRelief) * (isFemale ? 4.0 : 9.5) +
          p.clavLine * 0.65 +
          p.shoulderShelf * 1.6 +
          smoothstep(0.60, 0.86, t) * 0.28,
        0,
        1
      );
      shadeR += highlight * 0.052;
      shadeG += highlight * 0.036;
      shadeB += highlight * 0.025;

      // Anatomical AO shadows (clearly brings out 6-pack & pec separation!)
      const warmAO = clamp(
        smoothstep(0.11, 0.0, t) * 0.44 +
          p.underPec * (isFemale ? 6.5 : 8.2) +
          p.sternumDip * 6.0 +
          p.abGrooveAO * (isFemale ? 0.42 : 0.72) +
          p.vLineAO +
          p.navel * 0.95 +
          p.spineGroove * 5.2 +
          p.clavHollow * 6.5 +
          p.throatNotch * 5.4 +
          gaussian(t, 0.985, 0.035) * 0.22,
        0,
        1
      );
      shadeR -= warmAO * 0.165;
      shadeG -= warmAO * 0.245;
      shadeB -= warmAO * 0.268;

      // Subtle warm skin blush across upper chest & waist sides
      const chestWarmth = p.frontMask * gaussian(t, 0.70, 0.13) * 0.34 + p.shoulderShelf * 1.6;
      shadeG -= chestWarmth * 0.032;
      shadeB -= chestWarmth * 0.042;

      const waistShade = gaussian(p.absS, 0.90, 0.20) * gaussian(t, 0.29, 0.14) * (isFemale ? 0.34 : 0.30);
      shadeR -= waistShade * 0.068;
      shadeG -= waistShade * 0.095;
      shadeB -= waistShade * 0.105;

      colors.push(clamp(shadeR, 0.50, 1.06), clamp(shadeG, 0.43, 1.04), clamp(shadeB, 0.41, 1.03));
    }
  }

  const stride = segs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Weld seam normals for seamless 360-degree lighting
  const norm = geo.attributes.normal;
  for (let i = 0; i <= rings; i++) {
    const first = i * stride;
    const last = first + segs;
    const nx = norm.getX(first) + norm.getX(last);
    const ny = norm.getY(first) + norm.getY(last);
    const nz = norm.getZ(first) + norm.getZ(last);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(first, nx / len, ny / len, nz / len);
    norm.setXYZ(last, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;
  return geo;
}

/**
 * Conforming garment shell sampled directly from evaluateTorsoSurface (zero clipping!).
 */
function buildGarmentShellGeometry(THREE, isFemale, opts = {}) {
  const {
    yMin = -0.06,
    yMax = 1.24,
    offset = 0.056,
    flareBottom = 0,
    flareCurve = 1.5,
    openFrontAngle = 0,
    reliefScale = 0.35,
    wrapBackOnly = false,
    rings = 24,
    segs = 44,
    collarDip = 0,
    hemWave = 0,
  } = opts;

  const positions = [];
  const uvs = [];
  const indices = [];

  const thetaStart = openFrontAngle;
  const thetaSpan = Math.PI * 2 - openFrontAngle * 2;

  for (let i = 0; i <= rings; i++) {
    const v = i / rings;
    const yBase = lerp(yMin, yMax, v);
    const tTorso = clamp((yBase - TORSO_Y_MIN) / TORSO_HEIGHT, 0, 1);
    const flare = Math.pow(1 - v, flareCurve) * flareBottom;

    for (let j = 0; j <= segs; j++) {
      const u = j / segs;
      const theta = thetaStart + u * thetaSpan;
      const p = evaluateTorsoSurface(tTorso, theta, isFemale, reliefScale);

      const s = Math.sin(theta);
      const c = Math.cos(theta);
      const frontFactor = smoothstep(0.15, 0.95, c);
      let dy = 0;
      if (collarDip > 0 && v > 0.72) {
        dy -= smoothstep(0.72, 1.0, v) * frontFactor * collarDip;
      }
      if (hemWave > 0 && v < 0.25) {
        dy += (1 - v / 0.25) * Math.cos(theta * 8) * hemWave;
      }
      // Subtle neck-scoop trim avoids hovering above neck base
      const effOffset = wrapBackOnly ? offset * (1 - frontFactor * 0.4) : offset;
      const x = p.x + s * (effOffset + flare);
      const z = p.z + c * (effOffset + flare * 0.85);
      positions.push(x, yBase + dy, z);
      uvs.push(u, v);
    }
  }

  const stride = segs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a conforming ring TubeGeometry around the torso at y (fits hourglass & V-taper!).
 */
function buildTorsoRingGeometry(THREE, y, isFemale, offset = 0.056, tubeRadius = 0.032, segs = 38, reliefScale = 0.35, openFrontAngle = 0) {
  const tTorso = clamp((y - TORSO_Y_MIN) / TORSO_HEIGHT, 0, 1);
  const closed = openFrontAngle <= 0.001;
  const pts = [];
  const start = openFrontAngle;
  const span = Math.PI * 2 - openFrontAngle * 2;
  const count = closed ? segs : segs + 1;
  for (let j = 0; j < count; j++) {
    const theta = start + (j / segs) * span;
    const p = evaluateTorsoSurface(tTorso, theta, isFemale, reliefScale);
    pts.push(new THREE.Vector3(p.x + Math.sin(theta) * offset, y, p.z + Math.cos(theta) * offset));
  }
  const curve = new THREE.CatmullRomCurve3(pts, closed);
  return new THREE.TubeGeometry(curve, segs, tubeRadius, 8, closed);
}

// ------------------------------------------------------------------
// HEAD GEOMETRY (8 Face Shapes + Male/Female Jaw Refinement)
// ------------------------------------------------------------------
const FACE_PARAMS = {
  oval:     { w: 1.00, h: 1.035, jaw: 0.80, cheek: 0.08, cheekY: -0.14, chin: 0.048, chinW: 0.64, foreW: 1.00, jawCorner: 0.00, dropY: 0.00 },
  chiseled: { w: 0.96, h: 1.055, jaw: 0.72, cheek: 0.11, cheekY: -0.02, chin: 0.082, chinW: 0.45, foreW: 1.02, jawCorner: 0.10, dropY: -0.028 },
  round:    { w: 1.09, h: 0.955, jaw: 0.95, cheek: 0.15, cheekY: -0.16, chin: 0.020, chinW: 0.78, foreW: 1.02, jawCorner: 0.00, dropY: 0.00 },
  heart:    { w: 1.03, h: 1.030, jaw: 0.63, cheek: 0.11, cheekY: -0.06, chin: 0.085, chinW: 0.34, foreW: 1.09, jawCorner: 0.00, dropY: -0.032 },
  square:   { w: 1.05, h: 1.000, jaw: 0.93, cheek: 0.06, cheekY: -0.12, chin: 0.052, chinW: 0.92, foreW: 1.04, jawCorner: 0.18, dropY: -0.014 },
  athletic: { w: 0.99, h: 1.045, jaw: 0.78, cheek: 0.07, cheekY: -0.06, chin: 0.068, chinW: 0.62, foreW: 1.01, jawCorner: 0.09, dropY: -0.022 },
  diamond:  { w: 1.01, h: 1.055, jaw: 0.66, cheek: 0.18, cheekY: -0.02, chin: 0.078, chinW: 0.38, foreW: 0.91, jawCorner: 0.04, dropY: -0.028 },
  soft:     { w: 1.04, h: 1.010, jaw: 0.87, cheek: 0.14, cheekY: -0.22, chin: 0.035, chinW: 0.72, foreW: 0.99, jawCorner: 0.00, dropY: 0.00 },
};

function buildSculptedHeadGeometry(THREE, faceShape = 'oval', isFemale = false) {
  const geo = new THREE.SphereGeometry(0.56, 38, 30);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const fp = FACE_PARAMS[faceShape] || FACE_PARAMS.oval;

  const femJawScale = isFemale ? 0.92 : 1.02;
  const femWidthScale = isFemale ? 0.97 : 1.01;
  const jawTaper = clamp(fp.jaw * femJawScale, 0.56, 0.99);
  const widthMul = fp.w * femWidthScale;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const nx = x / 0.56;
    const ny = y / 0.56;
    const nz = z / 0.56;
    const absNx = Math.abs(nx);
    const frontMask = smoothstep(-0.15, 0.65, nz);

    x *= widthMul;
    y *= fp.h;
    if (z < 0) z *= 1.06;

    // Forehead width variation (heart / diamond / square)
    if (ny > 0.15) {
      const fK = smoothstep(0.15, 0.75, ny);
      x *= lerp(1.0, fp.foreW, fK);
    }

    // Cheekbone / cheek softness
    const cheek = gaussian(ny, fp.cheekY, 0.30) * smoothstep(0.18, 0.80, absNx) * frontMask;
    x *= 1 + cheek * fp.cheek;
    z += cheek * (0.018 + fp.cheek * 0.07);

    // Subtle brow ridge for chiseled/athletic/male
    if (!isFemale && (faceShape === 'chiseled' || faceShape === 'athletic' || faceShape === 'square')) {
      z += frontMask * gaussian(ny, 0.30, 0.12) * smoothstep(0.75, 0.15, absNx) * 0.016;
    }

    // Chin & jaw taper + square/chiseled jaw corners
    if (ny < -0.10) {
      const k = smoothstep(-0.10, -1.0, ny);
      x *= lerp(1.0, jawTaper, k * k);
      if (fp.jawCorner > 0) {
        const corner = gaussian(ny, -0.52, 0.22) * smoothstep(0.32, 0.84, absNx) * (isFemale ? 0.45 : 1.0);
        x += Math.sign(x) * corner * fp.jawCorner * 0.22;
      }
      if (z > 0) {
        z += gaussian(ny, -0.72, 0.26) * gaussian(absNx, 0.0, fp.chinW) * (fp.chin * (isFemale ? 0.88 : 1.04));
      }
      y += k * fp.dropY * (isFemale ? 0.78 : 1.0);
    }

    // Gentle rounded forehead plane
    const forehead = smoothstep(0.10, 0.60, ny) * (1 - smoothstep(0.75, 1.0, ny)) * frontMask;
    z += forehead * 0.012;

    // Keep central front eye/nose/mouth surface anchored near z≈0.555 so 3D features always seat cleanly!
    if (z > 0 && absNx < 0.56 && ny > -0.45 && ny < 0.22) {
      const anchorMask = smoothstep(0.56, 0.18, absNx) * gaussian(ny, -0.10, 0.36);
      z = lerp(z, clamp(z, 0.535, 0.578), anchorMask * 0.55);
    }

    pos.setXYZ(i, x, y + 0.50, z);

    let r = 0.99;
    let g = 0.978;
    let b = 0.968;

    const blush = gaussian(ny, -0.10, 0.20) * gaussian(absNx, 0.48, 0.26) * smoothstep(0.25, 0.85, nz);
    g -= blush * (isFemale ? 0.088 : 0.056);
    b -= blush * (isFemale ? 0.095 : 0.062);

    const chinAO = smoothstep(-0.42, -0.96, ny) * 0.48;
    r -= chinAO * 0.14;
    g -= chinAO * 0.20;
    b -= chinAO * 0.22;

    const crownAO = smoothstep(0.55, 0.98, ny) * 0.18;
    r -= crownAO * 0.08;
    g -= crownAO * 0.10;
    b -= crownAO * 0.11;

    colors[i * 3 + 0] = clamp(r, 0.6, 1.05);
    colors[i * 3 + 1] = clamp(g, 0.52, 1.04);
    colors[i * 3 + 2] = clamp(b, 0.50, 1.03);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

// ------------------------------------------------------------------
// LIMB LATHE HELPER & HANDS
// ------------------------------------------------------------------
function buildLimbLatheGeometry(THREE, profilePoints, radialSegs = 24, shadeFn = null) {
  const pts = profilePoints.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  const pos = geo.attributes.position;
  const yMin = profilePoints[0][1];
  const yMax = profilePoints[profilePoints.length - 1][1];
  const span = Math.max(0.0001, yMax - yMin);
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = clamp((y - yMin) / span, 0, 1);
    const [r, g, b] = shadeFn ? shadeFn(t, x, y, z) : [0.99, 0.98, 0.97];
    colors[i * 3 + 0] = clamp(r, 0.5, 1.05);
    colors[i * 3 + 1] = clamp(g, 0.45, 1.04);
    colors[i * 3 + 2] = clamp(b, 0.44, 1.03);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function buildHandGroup(THREE, skinMat, sideSign) {
  const hand = new THREE.Group();

  const palmGeo = new THREE.SphereGeometry(0.145, 18, 14);
  palmGeo.scale(0.66, 1.05, 0.94);
  const palm = setShadowFlags(new THREE.Mesh(palmGeo, skinMat));
  palm.position.set(0, -0.105, 0.015);
  hand.add(palm);

  const fingerSpecs = [
    { z: 0.082, len: 0.11, r: 0.036, curl: 0.36 },
    { z: 0.028, len: 0.125, r: 0.037, curl: 0.42 },
    { z: -0.026, len: 0.115, r: 0.035, curl: 0.48 },
    { z: -0.076, len: 0.092, r: 0.031, curl: 0.55 },
  ];

  for (const spec of fingerSpecs) {
    const fPivot = new THREE.Group();
    fPivot.position.set(-sideSign * 0.01, -0.205, spec.z);
    fPivot.rotation.z = -sideSign * spec.curl;
    const fMesh = setShadowFlags(new THREE.Mesh(new THREE.CapsuleGeometry(spec.r, spec.len * 0.72, 6, 10), skinMat));
    fMesh.position.y = -spec.len * 0.5;
    fPivot.add(fMesh);
    hand.add(fPivot);
  }

  const thumbPivot = new THREE.Group();
  thumbPivot.position.set(-sideSign * 0.045, -0.095, 0.115);
  thumbPivot.rotation.x = -0.52;
  thumbPivot.rotation.z = -sideSign * 0.34;
  const thumbMesh = setShadowFlags(new THREE.Mesh(new THREE.CapsuleGeometry(0.039, 0.09, 6, 10), skinMat));
  thumbMesh.position.y = -0.055;
  thumbPivot.add(thumbMesh);
  hand.add(thumbPivot);

  return hand;
}

// ------------------------------------------------------------------
// HAIR LOCK BUILDER + 16 HAIRSTYLES
// ------------------------------------------------------------------
function createHairLockGeometry(THREE, points, maxRadius, tipScale = 0.22, tubularSegs = 14, radialSegs = 10, flatten = 1.12) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  const frames = curve.computeFrenetFrames(tubularSegs, false);

  const positions = [];
  const colors = [];
  const indices = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    const rootPinch = smoothstep(0.0, 0.16, t);
    const tipPinch = 1 - Math.pow(smoothstep(0.32, 1.0, t), 1.65);
    const r = Math.max(0.004, maxRadius * lerp(0.55, 1.0, rootPinch) * lerp(tipScale, 1.0, tipPinch));
    const shade = lerp(0.76, 1.06, Math.sin(t * Math.PI * 0.85));

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const vx = p.x + r * (ca * N.x * flatten + sa * B.x * (2 - flatten));
      const vy = p.y + r * (ca * N.y * flatten + sa * B.y * (2 - flatten));
      const vz = p.z + r * (ca * N.z * flatten + sa * B.z * (2 - flatten));
      positions.push(vx, vy, vz);
      colors.push(clamp(shade, 0.65, 1.08), clamp(shade * 0.985, 0.62, 1.06), clamp(shade * 0.96, 0.58, 1.04));
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildHairCapMesh(THREE, hairMat, scaleX = 1.0, scaleY = 1.045, liftFront = 0.42, baseR = 0.605, yOffset = 0.555) {
  const capGeo = new THREE.SphereGeometry(baseR, 32, 24);
  const pos = capGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i) * scaleX;
    let y = pos.getY(i);
    let z = pos.getZ(i);

    const ny = y / baseR;
    const nz = z / baseR;

    if (nz > 0.32 && ny < 0.28) {
      const lift = smoothstep(0.32, 0.92, nz) * smoothstep(0.28, -0.35, ny);
      y += lift * liftFront;
      z -= lift * 0.08;
    }
    if (nz < -0.15 && ny < 0.05) {
      const nape = smoothstep(-0.15, -0.85, nz) * smoothstep(0.05, -0.65, ny);
      y *= 1 - nape * 0.08;
      z -= nape * 0.035;
    }
    if (ny > 0.25) y *= scaleY;

    pos.setXYZ(i, x, y + yOffset, z - 0.038);
    const sheen = lerp(0.76, 1.04, smoothstep(-0.4, 0.78, ny));
    colors[i * 3 + 0] = sheen;
    colors[i * 3 + 1] = sheen * 0.98;
    colors[i * 3 + 2] = sheen * 0.955;
  }
  capGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  capGeo.computeVertexNormals();
  return setShadowFlags(new THREE.Mesh(capGeo, hairMat));
}

function addLockList(THREE, group, locks, hairMat) {
  for (const lock of locks) {
    const geo = createHairLockGeometry(THREE, lock.pts, lock.r, lock.tip ?? 0.22, lock.tSegs ?? 14, lock.rSegs ?? 10, lock.flat ?? 1.12);
    group.add(setShadowFlags(new THREE.Mesh(geo, hairMat)));
  }
}

function populateHairStyle(THREE, hairGroup, hairStyle, hairMat, hairSolidMat, accentMat) {
  clearGroup(hairGroup);
  if (hairStyle === 'none') return;

  if (hairStyle === 'messy') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 1.0, 1.045, 0.42));
    addLockList(THREE, hairGroup, [
      { pts: [[-0.08, 1.15, 0.16], [0.10, 1.06, 0.49], [0.30, 0.89, 0.55], [0.42, 0.74, 0.47]], r: 0.155 },
      { pts: [[-0.14, 1.14, 0.18], [-0.28, 1.02, 0.49], [-0.42, 0.85, 0.50], [-0.47, 0.72, 0.40]], r: 0.145 },
      { pts: [[0.02, 1.16, 0.22], [-0.04, 1.04, 0.54], [-0.14, 0.88, 0.58], [-0.20, 0.78, 0.54]], r: 0.125 },
      { pts: [[0.14, 1.12, 0.25], [0.24, 0.98, 0.53], [0.36, 0.80, 0.52]], r: 0.115 },
      { pts: [[0.46, 0.92, 0.18], [0.56, 0.72, 0.24], [0.56, 0.52, 0.19]], r: 0.11 },
      { pts: [[-0.46, 0.92, 0.18], [-0.56, 0.72, 0.24], [-0.56, 0.52, 0.19]], r: 0.11 },
      { pts: [[0.05, 1.08, 0.04], [-0.02, 1.32, 0.10], [-0.12, 1.44, -0.04]], r: 0.175 },
      { pts: [[-0.10, 1.08, -0.04], [-0.26, 1.29, -0.02], [-0.42, 1.34, -0.18]], r: 0.16 },
      { pts: [[0.12, 1.09, -0.02], [0.28, 1.27, 0.02], [0.44, 1.28, -0.14]], r: 0.155 },
      { pts: [[0.0, 1.06, -0.26], [0.02, 0.80, -0.60], [0.0, 0.44, -0.63], [0.0, 0.20, -0.56]], r: 0.175 },
      { pts: [[0.22, 1.02, -0.24], [0.34, 0.76, -0.54], [0.38, 0.44, -0.55], [0.32, 0.24, -0.49]], r: 0.155 },
      { pts: [[-0.22, 1.02, -0.24], [-0.34, 0.76, -0.54], [-0.38, 0.44, -0.55], [-0.32, 0.24, -0.49]], r: 0.155 },
      { pts: [[0.38, 0.90, -0.10], [0.54, 0.64, -0.34], [0.53, 0.36, -0.34]], r: 0.135 },
      { pts: [[-0.38, 0.90, -0.10], [-0.54, 0.64, -0.34], [-0.53, 0.36, -0.34]], r: 0.135 },
    ], hairMat);
    return;
  }

  if (hairStyle === 'modern_short') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 0.985, 1.04, 0.48, 0.596, 0.555));
    addLockList(THREE, hairGroup, [
      { pts: [[-0.20, 1.13, 0.20], [-0.14, 1.08, 0.50], [0.0, 0.94, 0.56]], r: 0.13, tip: 0.32 },
      { pts: [[0.0, 1.14, 0.22], [0.10, 1.07, 0.52], [0.24, 0.92, 0.55]], r: 0.135, tip: 0.32 },
      { pts: [[-0.34, 1.08, 0.18], [-0.34, 0.98, 0.48], [-0.26, 0.85, 0.52]], r: 0.12, tip: 0.34 },
      { pts: [[0.20, 1.12, 0.20], [0.30, 1.02, 0.48], [0.38, 0.84, 0.50]], r: 0.12, tip: 0.32 },
      { pts: [[0.0, 1.14, -0.02], [0.0, 1.24, 0.18], [0.04, 1.14, 0.44]], r: 0.18, tip: 0.45 },
      { pts: [[-0.18, 1.12, -0.06], [-0.18, 1.22, 0.14], [-0.14, 1.12, 0.42]], r: 0.16, tip: 0.44 },
      { pts: [[0.18, 1.12, -0.06], [0.20, 1.22, 0.14], [0.16, 1.12, 0.42]], r: 0.16, tip: 0.44 },
      { pts: [[0.48, 0.86, 0.16], [0.55, 0.68, 0.22], [0.55, 0.54, 0.16]], r: 0.085, tip: 0.4 },
      { pts: [[-0.48, 0.86, 0.16], [-0.55, 0.68, 0.22], [-0.55, 0.54, 0.16]], r: 0.085, tip: 0.4 },
    ], hairMat);
    return;
  }

  if (hairStyle === 'side_part') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 0.995, 1.03, 0.49, 0.598, 0.555));
    addLockList(THREE, hairGroup, [
      // Sleek left-to-right swept executive wave
      { pts: [[-0.24, 1.12, 0.10], [-0.04, 1.20, 0.28], [0.24, 1.10, 0.44], [0.46, 0.86, 0.40]], r: 0.185, tip: 0.38 },
      { pts: [[-0.22, 1.14, -0.10], [0.02, 1.22, 0.06], [0.30, 1.10, 0.20], [0.50, 0.84, 0.12]], r: 0.175, tip: 0.42 },
      { pts: [[-0.24, 1.08, 0.22], [-0.40, 0.96, 0.40], [-0.50, 0.72, 0.34]], r: 0.135, tip: 0.36 },
      { pts: [[-0.28, 1.02, -0.18], [-0.46, 0.84, -0.34], [-0.48, 0.54, -0.36]], r: 0.145, tip: 0.4 },
      { pts: [[0.48, 0.86, 0.10], [0.56, 0.66, 0.16], [0.54, 0.50, 0.10]], r: 0.095 },
      { pts: [[-0.48, 0.86, 0.10], [-0.56, 0.66, 0.16], [-0.54, 0.50, 0.10]], r: 0.095 },
    ], hairMat);
    return;
  }

  if (hairStyle === 'spiky') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 1.0, 1.06, 0.44));
    addLockList(THREE, hairGroup, [
      { pts: [[0.0, 1.08, 0.08], [0.0, 1.44, 0.24], [0.0, 1.66, 0.06]], r: 0.19, tip: 0.09 },
      { pts: [[-0.20, 1.06, 0.14], [-0.36, 1.38, 0.28], [-0.44, 1.56, 0.10]], r: 0.165, tip: 0.09 },
      { pts: [[0.20, 1.06, 0.14], [0.36, 1.38, 0.28], [0.44, 1.56, 0.10]], r: 0.165, tip: 0.09 },
      { pts: [[0.0, 1.06, 0.22], [0.06, 1.08, 0.58], [0.10, 0.80, 0.72]], r: 0.145, tip: 0.11 },
      { pts: [[-0.22, 1.02, 0.22], [-0.34, 0.98, 0.56], [-0.40, 0.76, 0.62]], r: 0.135, tip: 0.11 },
      { pts: [[0.22, 1.02, 0.22], [0.34, 0.98, 0.56], [0.40, 0.76, 0.62]], r: 0.135, tip: 0.11 },
      { pts: [[0.44, 0.88, 0.04], [0.76, 0.96, 0.02], [0.92, 0.84, -0.14]], r: 0.155, tip: 0.1 },
      { pts: [[-0.44, 0.88, 0.04], [-0.76, 0.96, 0.02], [-0.92, 0.84, -0.14]], r: 0.155, tip: 0.1 },
      { pts: [[0.46, 0.66, -0.06], [0.74, 0.64, -0.22], [0.84, 0.50, -0.34]], r: 0.145, tip: 0.11 },
      { pts: [[-0.46, 0.66, -0.06], [-0.74, 0.64, -0.22], [-0.84, 0.50, -0.34]], r: 0.145, tip: 0.11 },
      { pts: [[0.0, 1.08, -0.16], [0.0, 1.38, -0.52], [0.0, 1.44, -0.82]], r: 0.195, tip: 0.09 },
      { pts: [[0.26, 1.00, -0.22], [0.38, 1.18, -0.58], [0.44, 1.14, -0.84]], r: 0.165, tip: 0.1 },
      { pts: [[-0.26, 1.00, -0.22], [-0.38, 1.18, -0.58], [-0.44, 1.14, -0.84]], r: 0.165, tip: 0.1 },
      { pts: [[0.0, 0.72, -0.44], [0.0, 0.62, -0.78], [0.0, 0.44, -0.92]], r: 0.175, tip: 0.12 },
    ], hairMat);
    return;
  }

  if (hairStyle === 'wolf_cut') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 1.02, 1.05, 0.40));
    addLockList(THREE, hairGroup, [
      // Shaggy choppy curtain bangs
      { pts: [[0.0, 1.14, 0.22], [0.16, 1.02, 0.52], [0.32, 0.80, 0.54], [0.44, 0.56, 0.44]], r: 0.14, tip: 0.18 },
      { pts: [[0.0, 1.14, 0.22], [-0.16, 1.02, 0.52], [-0.32, 0.80, 0.54], [-0.44, 0.56, 0.44]], r: 0.14, tip: 0.18 },
      // Wispy layered cheek flicks
      { pts: [[0.42, 0.94, 0.14], [0.64, 0.58, 0.24], [0.60, 0.22, 0.28], [0.46, 0.02, 0.22]], r: 0.155, tip: 0.18 },
      { pts: [[-0.42, 0.94, 0.14], [-0.64, 0.58, 0.24], [-0.60, 0.22, 0.28], [-0.46, 0.02, 0.22]], r: 0.155, tip: 0.18 },
      // Choppy crown tufts
      { pts: [[-0.08, 1.12, -0.02], [-0.24, 1.32, 0.02], [-0.42, 1.32, -0.18]], r: 0.16, tip: 0.18 },
      { pts: [[0.08, 1.12, -0.02], [0.24, 1.32, 0.02], [0.42, 1.32, -0.18]], r: 0.16, tip: 0.18 },
      // Flipped shaggy mullet-inspired nape tails
      { pts: [[0.0, 1.04, -0.26], [0.0, 0.56, -0.64], [0.0, 0.08, -0.62], [0.0, -0.32, -0.78]], r: 0.20, tip: 0.18 },
      { pts: [[0.24, 0.96, -0.26], [0.34, 0.50, -0.58], [0.38, 0.04, -0.56], [0.46, -0.28, -0.68]], r: 0.165, tip: 0.18 },
      { pts: [[-0.24, 0.96, -0.26], [-0.34, 0.50, -0.58], [-0.38, 0.04, -0.56], [-0.46, -0.28, -0.68]], r: 0.165, tip: 0.18 },
    ], hairMat);
    return;
  }

  if (hairStyle === 'fade_quiff') {
    // Ultra-close faded sides/back cap
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 0.972, 1.02, 0.54, 0.586, 0.555));
    // Tall swept-up sculpted pompadour/quiff wave
    addLockList(THREE, hairGroup, [
      { pts: [[0.0, 1.12, -0.16], [0.0, 1.34, 0.12], [0.02, 1.48, 0.44], [0.04, 1.24, 0.58]], r: 0.245, tip: 0.52 },
      { pts: [[-0.18, 1.10, -0.10], [-0.20, 1.28, 0.16], [-0.14, 1.38, 0.42], [-0.08, 1.20, 0.54]], r: 0.185, tip: 0.48 },
      { pts: [[0.18, 1.10, -0.10], [0.22, 1.28, 0.16], [0.18, 1.38, 0.42], [0.14, 1.20, 0.54]], r: 0.185, tip: 0.48 },
      { pts: [[0.0, 1.08, -0.34], [0.0, 1.18, -0.12], [0.0, 1.26, 0.10]], r: 0.21, tip: 0.58 },
    ], hairMat);
    return;
  }

  if (hairStyle === 'samurai_bun') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 0.988, 1.02, 0.52, 0.594, 0.555));
    // Swept-back tensioned crown strands pulling into high back bun
    addLockList(THREE, hairGroup, [
      { pts: [[0.0, 1.04, 0.36], [0.0, 1.22, 0.04], [0.0, 1.26, -0.34]], r: 0.17, tip: 0.55 },
      { pts: [[-0.24, 1.00, 0.28], [-0.22, 1.16, -0.02], [-0.06, 1.22, -0.34]], r: 0.145, tip: 0.5 },
      { pts: [[0.24, 1.00, 0.28], [0.22, 1.16, -0.02], [0.06, 1.22, -0.34]], r: 0.145, tip: 0.5 },
      // Loose trailing side ribbons framing temples
      { pts: [[0.46, 0.88, 0.20], [0.56, 0.62, 0.28], [0.52, 0.36, 0.24]], r: 0.085, tip: 0.18 },
      { pts: [[-0.46, 0.88, 0.20], [-0.56, 0.62, 0.28], [-0.52, 0.36, 0.24]], r: 0.085, tip: 0.18 },
    ], hairMat);
    // High samurai topknot/bun + wrap tie + hair pin stick
    const bun = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.245, 20, 16), hairSolidMat));
    bun.scale.set(0.95, 1.05, 1.18);
    bun.position.set(0, 1.32, -0.36);
    hairGroup.add(bun);

    const tie = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.042, 8, 20), accentMat));
    tie.position.set(0, 1.20, -0.34);
    tie.rotation.x = Math.PI / 2 - 0.32;
    hairGroup.add(tie);

    const tail = setShadowFlags(new THREE.Mesh(createHairLockGeometry(THREE, [
      [0.0, 1.26, -0.48], [0.0, 1.12, -0.78], [0.0, 0.82, -0.84],
    ], 0.135, 0.20), hairMat));
    hairGroup.add(tail);

    const stick = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.012, 0.72, 8), accentMat));
    stick.rotation.z = Math.PI * 0.46;
    stick.position.set(0, 1.28, -0.36);
    hairGroup.add(stick);
    return;
  }

  if (hairStyle === 'mohawk') {
    // Tight buzzed base hairline shadow cap
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 0.96, 1.00, 0.56, 0.576, 0.555));
    // Tall dramatic center fin spikes from forehead to nape
    const finSpecs = [
      { z0: 0.36, y0: 1.04, z1: 0.52, y1: 1.56, r: 0.17 },
      { z0: 0.14, y0: 1.10, z1: 0.22, y1: 1.72, r: 0.20 },
      { z0: -0.08, y0: 1.08, z1: -0.14, y1: 1.70, r: 0.20 },
      { z0: -0.30, y0: 0.96, z1: -0.52, y1: 1.50, r: 0.185 },
      { z0: -0.46, y0: 0.72, z1: -0.76, y1: 1.16, r: 0.165 },
      { z0: -0.52, y0: 0.44, z1: -0.82, y1: 0.72, r: 0.145 },
    ];
    addLockList(THREE, hairGroup, finSpecs.map((f) => ({
      pts: [[0, f.y0, f.z0], [0, lerp(f.y0, f.y1, 0.55), lerp(f.z0, f.z1, 0.45)], [0, f.y1, f.z1]],
      r: f.r,
      tip: 0.14,
      flat: 0.78,
    })), hairMat);
    return;
  }

  if (hairStyle === 'afro') {
    // Voluminous richly sculpted rounded halo afro cloud
    const puffMat = hairSolidMat;
    const core = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.84, 28, 22), puffMat));
    core.scale.set(1.06, 0.96, 1.02);
    core.position.set(0, 0.80, -0.10);
    hairGroup.add(core);

    const puffs = [
      [0.0, 1.38, -0.08, 0.38], [-0.46, 1.24, -0.08, 0.36], [0.46, 1.24, -0.08, 0.36],
      [-0.72, 0.90, -0.06, 0.34], [0.72, 0.90, -0.06, 0.34],
      [-0.64, 0.56, -0.18, 0.32], [0.64, 0.56, -0.18, 0.32],
      [0.0, 1.22, -0.54, 0.37], [-0.40, 1.02, -0.56, 0.35], [0.40, 1.02, -0.56, 0.35],
      [0.0, 0.68, -0.68, 0.36], [-0.36, 0.52, -0.58, 0.32], [0.36, 0.52, -0.58, 0.32],
      [0.0, 1.24, 0.28, 0.30], [-0.38, 1.12, 0.24, 0.28], [0.38, 1.12, 0.24, 0.28],
    ];
    for (const [px, py, pz, pr] of puffs) {
      const m = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(pr, 16, 12), puffMat));
      m.position.set(px, py, pz);
      hairGroup.add(m);
    }
    return;
  }

  if (hairStyle === 'bob') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 1.0, 1.03, 0.44));
    addLockList(THREE, hairGroup, [
      { pts: [[-0.22, 1.12, 0.26], [-0.24, 0.96, 0.54], [-0.24, 0.78, 0.56]], r: 0.145, tip: 0.55 },
      { pts: [[0.0, 1.13, 0.28], [0.0, 0.96, 0.57], [0.0, 0.78, 0.59]], r: 0.15, tip: 0.55 },
      { pts: [[0.22, 1.12, 0.26], [0.24, 0.96, 0.54], [0.24, 0.78, 0.56]], r: 0.145, tip: 0.55 },
      { pts: [[0.44, 0.98, 0.16], [0.64, 0.62, 0.20], [0.62, 0.24, 0.18], [0.46, 0.04, 0.16]], r: 0.215, tip: 0.46 },
      { pts: [[-0.44, 0.98, 0.16], [-0.64, 0.62, 0.20], [-0.62, 0.24, 0.18], [-0.46, 0.04, 0.16]], r: 0.215, tip: 0.46 },
      { pts: [[0.42, 0.94, -0.14], [0.60, 0.56, -0.26], [0.56, 0.18, -0.24], [0.42, 0.04, -0.16]], r: 0.21, tip: 0.48 },
      { pts: [[-0.42, 0.94, -0.14], [-0.60, 0.56, -0.26], [-0.56, 0.18, -0.24], [-0.42, 0.04, -0.16]], r: 0.21, tip: 0.48 },
      { pts: [[0.0, 1.02, -0.28], [0.0, 0.60, -0.66], [0.0, 0.20, -0.62], [0.0, 0.04, -0.46]], r: 0.25, tip: 0.54 },
      { pts: [[0.24, 0.98, -0.26], [0.32, 0.58, -0.58], [0.30, 0.20, -0.54], [0.22, 0.04, -0.40]], r: 0.215, tip: 0.5 },
      { pts: [[-0.24, 0.98, -0.26], [-0.32, 0.58, -0.58], [-0.30, 0.20, -0.54], [-0.22, 0.04, -0.40]], r: 0.215, tip: 0.5 },
    ], hairMat);
    return;
  }

  if (hairStyle === 'long_straight') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 1.0, 1.03, 0.44));
    addLockList(THREE, hairGroup, [
      // Sleek silky curtain bangs
      { pts: [[0.0, 1.15, 0.22], [0.20, 1.00, 0.50], [0.38, 0.78, 0.49], [0.48, 0.48, 0.34]], r: 0.135, tip: 0.36 },
      { pts: [[0.0, 1.15, 0.22], [-0.20, 1.00, 0.50], [-0.38, 0.78, 0.49], [-0.48, 0.48, 0.34]], r: 0.135, tip: 0.36 },
      // Sleek straight front-shoulder panels
      { pts: [[0.44, 0.94, 0.08], [0.60, 0.42, 0.14], [0.62, -0.22, 0.18], [0.60, -0.96, 0.18]], r: 0.175, tip: 0.62 },
      { pts: [[-0.44, 0.94, 0.08], [-0.60, 0.42, 0.14], [-0.62, -0.22, 0.18], [-0.60, -0.96, 0.18]], r: 0.175, tip: 0.62 },
      // Full straight back curtain reaching lower mid-back
      { pts: [[0.0, 1.06, -0.26], [0.0, 0.42, -0.60], [0.0, -0.32, -0.58], [0.0, -1.16, -0.56]], r: 0.255, tip: 0.72 },
      { pts: [[0.24, 1.02, -0.26], [0.28, 0.40, -0.56], [0.30, -0.30, -0.54], [0.30, -1.12, -0.52]], r: 0.215, tip: 0.68 },
      { pts: [[-0.24, 1.02, -0.26], [-0.28, 0.40, -0.56], [-0.30, -0.30, -0.54], [-0.30, -1.12, -0.52]], r: 0.215, tip: 0.68 },
      { pts: [[0.40, 0.92, -0.14], [0.52, 0.34, -0.36], [0.52, -0.34, -0.38], [0.48, -1.04, -0.36]], r: 0.185, tip: 0.62 },
      { pts: [[-0.40, 0.92, -0.14], [-0.52, 0.34, -0.36], [-0.52, -0.34, -0.38], [-0.48, -1.04, -0.36]], r: 0.185, tip: 0.62 },
    ], hairMat);
    return;
  }

  if (hairStyle === 'long_wave') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 1.0, 1.03, 0.44));
    addLockList(THREE, hairGroup, [
      { pts: [[0.0, 1.15, 0.20], [0.22, 1.00, 0.48], [0.40, 0.76, 0.48], [0.50, 0.46, 0.32]], r: 0.14 },
      { pts: [[0.0, 1.15, 0.20], [-0.22, 1.00, 0.48], [-0.40, 0.76, 0.48], [-0.50, 0.46, 0.32]], r: 0.14 },
      { pts: [[0.44, 0.92, 0.06], [0.64, 0.50, 0.12], [0.56, 0.02, 0.22], [0.64, -0.44, 0.16], [0.56, -0.78, 0.08]], r: 0.175, tip: 0.34 },
      { pts: [[-0.44, 0.92, 0.06], [-0.64, 0.50, 0.12], [-0.56, 0.02, 0.22], [-0.64, -0.44, 0.16], [-0.56, -0.78, 0.08]], r: 0.175, tip: 0.34 },
      { pts: [[0.38, 0.88, -0.18], [0.56, 0.40, -0.34], [0.48, -0.12, -0.26], [0.52, -0.62, -0.36], [0.44, -0.92, -0.28]], r: 0.185, tip: 0.38 },
      { pts: [[-0.38, 0.88, -0.18], [-0.56, 0.40, -0.34], [-0.48, -0.12, -0.26], [-0.52, -0.62, -0.36], [-0.44, -0.92, -0.28]], r: 0.185, tip: 0.38 },
      { pts: [[0.0, 1.04, -0.28], [0.04, 0.58, -0.64], [-0.04, 0.04, -0.58], [0.05, -0.48, -0.66], [0.0, -0.94, -0.54]], r: 0.24, tip: 0.42 },
      { pts: [[0.24, 1.00, -0.26], [0.30, 0.52, -0.60], [0.22, -0.02, -0.54], [0.28, -0.52, -0.60], [0.22, -0.90, -0.48]], r: 0.20, tip: 0.38 },
      { pts: [[-0.24, 1.00, -0.26], [-0.30, 0.52, -0.60], [-0.22, -0.02, -0.54], [-0.28, -0.52, -0.60], [-0.22, -0.90, -0.48]], r: 0.20, tip: 0.38 },
    ], hairMat);
    return;
  }

  if (hairStyle === 'ponytail') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 1.0, 1.03, 0.44));
    addLockList(THREE, hairGroup, [
      { pts: [[-0.08, 1.12, 0.22], [0.16, 1.00, 0.50], [0.38, 0.78, 0.48]], r: 0.135 },
      { pts: [[-0.12, 1.11, 0.22], [-0.32, 0.96, 0.48], [-0.46, 0.70, 0.38]], r: 0.125 },
      { pts: [[0.48, 0.86, 0.20], [0.58, 0.58, 0.28], [0.52, 0.32, 0.24]], r: 0.085, tip: 0.2 },
      { pts: [[-0.48, 0.86, 0.20], [-0.58, 0.58, 0.28], [-0.52, 0.32, 0.24]], r: 0.085, tip: 0.2 },
      { pts: [[0.0, 0.86, -0.58], [0.0, 0.96, -0.82], [0.0, 0.58, -1.04], [0.0, 0.04, -0.98], [0.0, -0.44, -0.82]], r: 0.23, tip: 0.24 },
      { pts: [[0.08, 0.85, -0.58], [0.15, 0.88, -0.80], [0.18, 0.48, -0.96], [0.14, 0.02, -0.90]], r: 0.15, tip: 0.22 },
      { pts: [[-0.08, 0.85, -0.58], [-0.15, 0.88, -0.80], [-0.18, 0.48, -0.96], [-0.14, 0.02, -0.90]], r: 0.15, tip: 0.22 },
    ], hairMat);
    const tie = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.052, 10, 20), accentMat));
    tie.position.set(0, 0.86, -0.60);
    tie.rotation.x = 0.22;
    hairGroup.add(tie);
    return;
  }

  if (hairStyle === 'twin_buns') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 1.0, 1.03, 0.44));
    addLockList(THREE, hairGroup, [
      { pts: [[0.0, 1.13, 0.24], [0.18, 0.98, 0.50], [0.34, 0.78, 0.49]], r: 0.125 },
      { pts: [[0.0, 1.13, 0.24], [-0.18, 0.98, 0.50], [-0.34, 0.78, 0.49]], r: 0.125 },
      { pts: [[0.48, 0.86, 0.18], [0.58, 0.58, 0.26], [0.50, 0.30, 0.24]], r: 0.088, tip: 0.22 },
      { pts: [[-0.48, 0.86, 0.18], [-0.58, 0.58, 0.26], [-0.50, 0.30, 0.24]], r: 0.088, tip: 0.22 },
    ], hairMat);
    for (const side of [-1, 1]) {
      const bun = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.285, 20, 16), hairSolidMat));
      bun.position.set(side * 0.54, 1.24, -0.10);
      hairGroup.add(bun);

      const band = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.044, 8, 22), accentMat));
      band.position.set(side * 0.46, 1.10, -0.10);
      band.rotation.z = side * 0.52;
      band.rotation.x = Math.PI * 0.48;
      hairGroup.add(band);
    }
    return;
  }

  if (hairStyle === 'braids') {
    hairGroup.add(buildHairCapMesh(THREE, hairMat, 1.0, 1.03, 0.44));
    addLockList(THREE, hairGroup, [
      { pts: [[0.0, 1.15, 0.22], [0.22, 1.00, 0.50], [0.40, 0.76, 0.46]], r: 0.135 },
      { pts: [[0.0, 1.15, 0.22], [-0.22, 1.00, 0.50], [-0.40, 0.76, 0.46]], r: 0.135 },
    ], hairMat);
    // Twin segmented sculpted braided ropes draping down over front shoulders
    for (const side of [-1, 1]) {
      const segs = 8;
      for (let i = 0; i < segs; i++) {
        const k = i / (segs - 1);
        const bx = side * lerp(0.50, 0.56, Math.sin(k * Math.PI * 0.65));
        const by = lerp(0.58, -0.78, k);
        const bz = lerp(-0.08, 0.36, Math.pow(k, 0.72));
        const bead = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(lerp(0.142, 0.095, k), 12, 10), hairSolidMat));
        bead.scale.set(0.95, 1.15, 0.88);
        bead.position.set(bx + side * (i % 2 === 0 ? 0.018 : -0.018), by, bz);
        hairGroup.add(bead);
      }
      const tie = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.030, 8, 16), accentMat));
      tie.position.set(side * 0.55, -0.76, 0.36);
      tie.rotation.x = Math.PI / 2;
      hairGroup.add(tie);
      const tassel = setShadowFlags(new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 10), hairSolidMat));
      tassel.rotation.x = Math.PI;
      tassel.position.set(side * 0.55, -0.90, 0.36);
      hairGroup.add(tassel);
    }
  }
}

// ------------------------------------------------------------------
// TOP GARMENTS (14 Styles + Female Fitted Bandeau when topStyle='none')
// ------------------------------------------------------------------
function populateTopGarment(THREE, topGroup, topStyle, isFemale, mats) {
  clearGroup(topGroup);
  const { topMat, topTrimMat, innerShirtMat, drawstringMat, leatherBeltMat, buckleMat } = mats;
  const collarY = 1.24;
  const neckInfo = torsoProfileAt(clamp((collarY - TORSO_Y_MIN) / TORSO_HEIGHT, 0, 1), isFemale);

  // Tasteful color-coordinated fitted bandeau/wrap when female + topStyle === 'none'
  if (topStyle === 'none') {
    if (!isFemale) return;
    const bandeau = setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, true, { yMin: 0.72, yMax: 1.02, offset: 0.042, reliefScale: 0.90, rings: 14, segs: 42 }),
      topMat
    ));
    topGroup.add(bandeau);

    const topEdge = setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.02, true, 0.044, 0.018, 38, 0.90), topTrimMat));
    const botEdge = setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 0.72, true, 0.044, 0.020, 38, 0.90), topTrimMat));
    topGroup.add(topEdge, botEdge);

    // Subtle twisted center gather knot
    const pCenter = evaluateTorsoSurface(clamp((0.87 - TORSO_Y_MIN) / TORSO_HEIGHT, 0, 1), 0, true, 0.90);
    const knot = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), topTrimMat));
    knot.scale.set(0.9, 1.55, 0.72);
    knot.position.set(0, 0.87, pCenter.z + 0.044);
    topGroup.add(knot);
    return;
  }

  if (topStyle === 'tshirt') {
    const rScale = isFemale ? 0.80 : 0.42;
    const off = isFemale ? 0.056 : 0.050;
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.04, yMax: 1.24, offset: off, reliefScale: rScale }),
      topMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, -0.03, isFemale, off + 0.002, 0.038, 38, rScale), topTrimMat)));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.24, isFemale, off - 0.002, 0.042, 38, rScale), topTrimMat)));
    return;
  }

  if (topStyle === 'tank') {
    // Athletic fitted tank top showing bare deltoids & sculpted upper chest/collarbones
    const rScale = isFemale ? 0.88 : 0.62;
    const off = isFemale ? 0.048 : 0.040;
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.02, yMax: 1.00, offset: off, reliefScale: rScale, collarDip: 0.14 }),
      topMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, -0.02, isFemale, off + 0.002, 0.032, 38, rScale), topTrimMat)));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 0.99, isFemale, off + 0.002, 0.026, 38, rScale), topTrimMat)));
    // Shoulder straps
    for (const side of [-1, 1]) {
      const xStr = isFemale ? 0.30 : 0.39;
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * xStr, 0.96, torsoProfileAt(0.70, isFemale).rz + (isFemale ? 0.18 : 0.09)),
        new THREE.Vector3(side * (xStr + 0.02), 1.29, 0.04),
        new THREE.Vector3(side * xStr, 0.98, -torsoProfileAt(0.70, isFemale).rz - 0.04),
      ]);
      topGroup.add(setShadowFlags(new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 12, isFemale ? 0.036 : 0.056, 8, false), topMat)));
    }
    return;
  }

  if (topStyle === 'crop') {
    // Stylish cropped top showing trim midriff above waist!
    const yBot = isFemale ? 0.56 : 0.52;
    const rScale = isFemale ? 0.88 : 0.55;
    const off = isFemale ? 0.052 : 0.046;
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: yBot, yMax: 1.20, offset: off, reliefScale: rScale, collarDip: 0.12 }),
      topMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, yBot, isFemale, off + 0.002, 0.032, 38, rScale), topTrimMat)));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.20, isFemale, off + 0.002, 0.036, 38, rScale * 0.6), topTrimMat)));
    return;
  }

  if (topStyle === 'hoodie') {
    const rScale = isFemale ? 0.62 : 0.22;
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.08, yMax: 1.26, offset: 0.074, flareBottom: 0.015, reliefScale: rScale }),
      topMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, -0.06, isFemale, 0.076, 0.056, 38, rScale), topTrimMat)));

    const pocketGeo = new THREE.BoxGeometry(isFemale ? 0.54 : 0.68, 0.32, 0.14);
    const pocket = setShadowFlags(new THREE.Mesh(pocketGeo, topTrimMat));
    pocket.position.set(0, 0.24, torsoProfileAt(0.22, isFemale).rz + 0.055);
    topGroup.add(pocket);

    const hoodGeo = new THREE.SphereGeometry(isFemale ? 0.42 : 0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.65);
    hoodGeo.scale(1.08, 0.72, 0.92);
    const hood = setShadowFlags(new THREE.Mesh(hoodGeo, topTrimMat));
    hood.position.set(0, 1.25, -0.22);
    hood.rotation.x = -0.68;
    topGroup.add(hood);

    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.24, isFemale, 0.065, 0.058, 30, 0.25), topTrimMat)));

    for (const dir of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dir * 0.11, 1.18, neckInfo.rz + 0.09),
        new THREE.Vector3(dir * 0.12, 0.96, torsoProfileAt(0.66, isFemale).rz + (isFemale ? 0.19 : 0.13)),
        new THREE.Vector3(dir * 0.11, 0.72, torsoProfileAt(0.54, isFemale).rz + 0.11),
      ]);
      topGroup.add(setShadowFlags(new THREE.Mesh(new THREE.TubeGeometry(c, 10, 0.017, 6, false), drawstringMat), false, true));
    }
    return;
  }

  if (topStyle === 'jacket') {
    const outerMat = trackExtraMat(topGroup, topMat.clone());
    outerMat.side = THREE.DoubleSide;

    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.04, yMax: 1.24, offset: 0.032, reliefScale: 0.35 }),
      innerShirtMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.06, yMax: 1.25, offset: 0.082, flareBottom: 0.02, openFrontAngle: 0.28, reliefScale: 0.24 }),
      outerMat
    )));

    const chestP = evaluateTorsoSurface(0.56, 0.30, isFemale, 0.24);
    for (const dir of [-1, 1]) {
      const lapel = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.14, 0.072), topTrimMat));
      lapel.position.set(dir * Math.abs(chestP.x) + dir * 0.02, 0.56, chestP.z + 0.06);
      lapel.rotation.y = dir * 0.24;
      topGroup.add(lapel);

      const pocket = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.06), topTrimMat));
      pocket.position.set(dir * (isFemale ? 0.31 : 0.38), 0.22, torsoProfileAt(0.22, isFemale).rz + 0.062);
      pocket.rotation.y = dir * 0.30;
      topGroup.add(pocket);
    }

    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.245, isFemale, 0.065, 0.052, 28, 0.24, 0.34), topTrimMat)));
    return;
  }

  if (topStyle === 'flannel') {
    // Buttoned checkered lumberjack shirt with rolled collar & vertical placket + chest pockets
    const rScale = isFemale ? 0.72 : 0.28;
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.10, yMax: 1.25, offset: 0.058, flareBottom: 0.02, reliefScale: rScale }),
      topMat
    )));
    // Dark horizontal & vertical plaid bands
    for (const py of [0.22, 0.62, 0.98]) {
      topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, py, isFemale, 0.061, 0.022, 34, rScale), topTrimMat), false, true));
    }
    const pMid = evaluateTorsoSurface(0.55, 0, isFemale, rScale);
    const placket = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.24, 0.04), topTrimMat), false, true);
    placket.position.set(0, 0.54, pMid.z + 0.054);
    topGroup.add(placket);
    for (let i = 0; i < 4; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), drawstringMat);
      const py = 0.14 + i * 0.28;
      const pb = evaluateTorsoSurface(clamp((py - TORSO_Y_MIN) / TORSO_HEIGHT, 0, 1), 0, isFemale, rScale);
      btn.position.set(0, py, pb.z + 0.074);
      topGroup.add(btn);
    }
    for (const dir of [-1, 1]) {
      const pocket = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.04), topTrimMat), false, true);
      const pp = evaluateTorsoSurface(0.68, dir * 0.44, isFemale, rScale);
      pocket.position.set(pp.x + dir * 0.02, 0.90, pp.z + 0.050);
      pocket.rotation.y = dir * 0.28;
      topGroup.add(pocket);
    }
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.25, isFemale, 0.058, 0.048, 28, rScale * 0.5), topTrimMat)));
    return;
  }

  if (topStyle === 'jersey') {
    // Athletic sports jersey with crisp chest stripe, V-collar & number badge
    const rScale = isFemale ? 0.78 : 0.40;
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.08, yMax: 1.24, offset: 0.056, reliefScale: rScale }),
      topMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 0.72, isFemale, 0.060, 0.042, 36, rScale), innerShirtMat), false, true));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.23, isFemale, 0.054, 0.040, 32, rScale * 0.5), innerShirtMat)));
    const pFront = evaluateTorsoSurface(0.45, 0, isFemale, rScale);
    const numBadge = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.04), innerShirtMat), false, true);
    numBadge.position.set(0, 0.60, pFront.z + 0.058);
    topGroup.add(numBadge);
    const pBack = evaluateTorsoSurface(0.50, Math.PI, isFemale, rScale);
    const backBadge = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.38, 0.04), innerShirtMat), false, true);
    backBadge.position.set(0, 0.68, pBack.z - 0.058);
    topGroup.add(backBadge);
    return;
  }

  if (topStyle === 'blazer') {
    // Tailored double-lapel smart blazer over crisp white dress shirt & tie
    const rScaleIn = isFemale ? 0.68 : 0.32;
    const rScaleOut = isFemale ? 0.62 : 0.22;
    const outerMat = trackExtraMat(topGroup, topMat.clone());
    outerMat.side = THREE.DoubleSide;
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.10, yMax: 1.24, offset: 0.042, reliefScale: rScaleIn }),
      innerShirtMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.16, yMax: 1.25, offset: 0.072, flareBottom: 0.04, openFrontAngle: 0.24, reliefScale: rScaleOut }),
      outerMat
    )));
    // Subtle crisp necktie on front shirt
    const pChest = evaluateTorsoSurface(0.60, 0, isFemale, 0.32);
    const tie = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.56, 0.035), topTrimMat), false, true);
    tie.position.set(0, 0.86, pChest.z + 0.045);
    topGroup.add(tie);
    for (const dir of [-1, 1]) {
      const lapel = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.86, 0.06), topTrimMat));
      lapel.position.set(dir * (isFemale ? 0.17 : 0.21), 0.78, pChest.z + 0.072);
      lapel.rotation.z = -dir * 0.18;
      lapel.rotation.y = dir * 0.24;
      topGroup.add(lapel);
    }
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.030, 8, 6), buckleMat);
    btn.position.set(0.06, 0.30, evaluateTorsoSurface(0.25, 0, isFemale, 0.22).z + 0.078);
    topGroup.add(btn);
    return;
  }

  if (topStyle === 'trench') {
    // Long flowing detective/explorer trenchcoat with belted waist & dramatic wide lapels
    const outerMat = trackExtraMat(topGroup, topMat.clone());
    outerMat.side = THREE.DoubleSide;
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.04, yMax: 1.24, offset: 0.030, reliefScale: 0.32 }),
      innerShirtMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.58, yMax: 1.26, offset: 0.082, flareBottom: 0.22, openFrontAngle: 0.26, reliefScale: 0.20 }),
      outerMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 0.28, isFemale, 0.088, 0.048, 36, 0.20), leatherBeltMat)));
    const pBelt = evaluateTorsoSurface(0.24, 0, isFemale, 0.20);
    const buckle = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.05), buckleMat));
    buckle.position.set(0, 0.28, pBelt.z + 0.105);
    topGroup.add(buckle);
    // Raised storm collar
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.28, isFemale, 0.082, 0.056, 28, 0.2, 0.42), topTrimMat)));
    // Shoulder epaulets
    for (const dir of [-1, 1]) {
      const ep = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.045, 0.18), topTrimMat));
      ep.position.set(dir * (isFemale ? 0.46 : 0.60), 1.22, 0.02);
      ep.rotation.z = -dir * 0.24;
      topGroup.add(ep);
    }
    return;
  }

  if (topStyle === 'tunic') {
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.34, yMax: 1.26, offset: 0.058, flareBottom: 0.24, reliefScale: 0.26 }),
      topMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, -0.32, isFemale, 0.28, 0.042, 38, 0.20), topTrimMat)));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 0.28, isFemale, 0.068, 0.055, 36, 0.26), leatherBeltMat)));
    const pBelt = evaluateTorsoSurface(0.24, 0, isFemale, 0.26);
    const buckle = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.14, 0.06), buckleMat));
    buckle.position.set(0, 0.28, pBelt.z + 0.095);
    topGroup.add(buckle);
    for (const dir of [-1, 1]) {
      const strip = setShadowFlags(new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.34, 6, 10), topTrimMat));
      strip.position.set(dir * 0.11, 1.12, neckInfo.rz + 0.085);
      strip.rotation.z = dir * 0.56;
      strip.rotation.x = 0.24;
      topGroup.add(strip);
    }
    return;
  }

  if (topStyle === 'kimono') {
    // Draped crossed-collar Japanese kimono jacket + wide obi sash
    const rScale = isFemale ? 0.62 : 0.22;
    const outerMat = trackExtraMat(topGroup, topMat.clone());
    outerMat.side = THREE.DoubleSide;
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.22, yMax: 1.24, offset: 0.068, flareBottom: 0.14, reliefScale: rScale }),
      outerMat
    )));
    // Broad obi waist sash with back knot bow
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 0.26, isFemale, 0.082, 0.095, 36, 0.22), topTrimMat)));
    const obiKnot = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.14), topTrimMat));
    obiKnot.position.set(0, 0.28, evaluateTorsoSurface(0.22, Math.PI, isFemale, 0.22).z - 0.11);
    topGroup.add(obiKnot);
    // Crossed V-collar bands
    for (const dir of [-1, 1]) {
      const band = setShadowFlags(new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.54, 6, 10), innerShirtMat));
      band.position.set(dir * 0.10, 0.94, evaluateTorsoSurface(0.68, 0, isFemale, 0.22).z + 0.065);
      band.rotation.z = dir * 0.44;
      band.rotation.x = 0.20;
      topGroup.add(band);
    }
    return;
  }

  if (topStyle === 'armor') {
    // Sculpted medieval/fantasy cuirass chestplate with gold trim & dark undersuit
    const plateMat = trackExtraMat(topGroup, new THREE.MeshStandardMaterial({
      color: topMat.color.clone().lerp(new THREE.Color(0xc8cfd8), 0.35),
      roughness: 0.30,
      metalness: 0.72,
    }));
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.04, yMax: 1.24, offset: 0.036, reliefScale: 0.38 }),
      leatherBeltMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: 0.12, yMax: 1.18, offset: 0.088, reliefScale: 0.70 }),
      plateMat
    )));
    // Raised gold chest trim + belt tassets
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.16, isFemale, 0.095, 0.038, 34, 0.65), buckleMat)));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 0.14, isFemale, 0.094, 0.042, 34, 0.65), buckleMat)));
    const pCrest = evaluateTorsoSurface(0.64, 0, isFemale, 0.70);
    const crest = setShadowFlags(new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), buckleMat));
    crest.scale.set(0.85, 1.35, 0.45);
    crest.position.set(0, 0.90, pCrest.z + 0.105);
    topGroup.add(crest);
    return;
  }

  if (topStyle === 'cyber_jacket') {
    // Sleek futuristic tech-jacket with high neon-lit collar, armored chest strips & glowing trims
    const neonMat = trackExtraMat(topGroup, new THREE.MeshStandardMaterial({
      color: 0x38f2ff,
      emissive: new THREE.Color(0x00d9ff),
      emissiveIntensity: 1.35,
      roughness: 0.25,
      metalness: 0.1,
    }));
    const outerMat = trackExtraMat(topGroup, topMat.clone());
    outerMat.side = THREE.DoubleSide;
    outerMat.roughness = 0.42;
    outerMat.metalness = 0.28;

    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: -0.02, yMax: 1.24, offset: 0.034, reliefScale: 0.35 }),
      topTrimMat
    )));
    topGroup.add(setShadowFlags(new THREE.Mesh(
      buildGarmentShellGeometry(THREE, isFemale, { yMin: 0.02, yMax: 1.26, offset: 0.086, flareBottom: 0.04, openFrontAngle: 0.24, reliefScale: 0.28 }),
      outerMat
    )));
    // High standing tech collar with glowing inner rim
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.29, isFemale, 0.092, 0.068, 28, 0.2, 0.38), outerMat)));
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 1.33, isFemale, 0.086, 0.016, 28, 0.2, 0.38), neonMat), false, false));
    // Glowing chest seam tubes
    const pC = evaluateTorsoSurface(0.58, 0.24, isFemale, 0.28);
    for (const dir of [-1, 1]) {
      const strip = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.92, 4, 8), neonMat);
      strip.position.set(dir * Math.abs(pC.x) + dir * 0.04, 0.62, pC.z + 0.092);
      strip.rotation.y = dir * 0.26;
      topGroup.add(strip);
    }
    topGroup.add(setShadowFlags(new THREE.Mesh(buildTorsoRingGeometry(THREE, 0.04, isFemale, 0.090, 0.018, 36, 0.25, 0.24), neonMat), false, false));
  }
}

/**
 * Sleeves adapt cleanly to male (athletic) vs female (~0.80x slender) arms!
 */
function populateArmSleeves(THREE, armObj, sideSign, topStyle, isFemale, mats) {
  clearGroup(armObj.sleeveUpperSlot);
  clearGroup(armObj.sleeveForearmSlot);
  if (topStyle === 'none' || topStyle === 'tank') return;

  const { topMat, topTrimMat, leatherBeltMat, buckleMat } = mats;
  const rScale = isFemale ? 0.81 : 1.04;
  const isShort = topStyle === 'tshirt' || topStyle === 'crop' || topStyle === 'jersey';
  const isThreeQuarter = topStyle === 'tunic' || topStyle === 'kimono';
  const isLong = !isShort && !isThreeQuarter;

  const capGeo = new THREE.SphereGeometry(0.265 * rScale, 18, 14);
  capGeo.scale(1.04, 1.04, 0.98);
  let sleeveMat = topMat;
  if (topStyle === 'armor') {
    sleeveMat = trackExtraMat(armObj.sleeveUpperSlot, new THREE.MeshStandardMaterial({
      color: topMat.color.clone().lerp(new THREE.Color(0xc8cfd8), 0.35),
      roughness: 0.28,
      metalness: 0.72,
    }));
  }
  const cap = setShadowFlags(new THREE.Mesh(capGeo, sleeveMat));
  cap.position.set(-sideSign * 0.02, -0.02, 0);
  armObj.sleeveUpperSlot.add(cap);

  if (topStyle === 'armor') {
    // Sculpted layered shoulder pauldron
    const pauldronGeo = new THREE.SphereGeometry(0.32 * rScale, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const pauldron = setShadowFlags(new THREE.Mesh(pauldronGeo, sleeveMat));
    pauldron.position.set(sideSign * 0.04, 0.06, 0);
    pauldron.rotation.z = -sideSign * 0.48;
    armObj.sleeveUpperSlot.add(pauldron);
    const rim = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.31 * rScale, 0.025, 6, 18), buckleMat));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(sideSign * 0.04, 0.04, 0);
    rim.rotation.y = sideSign * 0.48;
    armObj.sleeveUpperSlot.add(rim);
  }

  if (isShort) {
    const upper = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.242 * rScale, 0.220 * rScale, 0.36, 18), topMat));
    upper.position.set(0, -0.18, 0);
    armObj.sleeveUpperSlot.add(upper);

    const cuff = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.220 * rScale, 0.026, 8, 20), topStyle === 'jersey' ? mats.innerShirtMat : topTrimMat));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.355, 0);
    armObj.sleeveUpperSlot.add(cuff);
    return;
  }

  const upperLen = 0.64;
  const wide = topStyle === 'kimono' ? 1.24 : topStyle === 'hoodie' || topStyle === 'cyber_jacket' ? 1.08 : 1.0;
  const upperRTop = 0.248 * rScale * wide;
  const upperRBot = 0.194 * rScale * wide;
  const upper = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(upperRTop, upperRBot, upperLen, 18), topStyle === 'armor' ? leatherBeltMat : topMat));
  upper.position.set(0, -upperLen * 0.5, 0);
  armObj.sleeveUpperSlot.add(upper);

  armObj.sleeveForearmSlot.add(setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(upperRBot * 0.98, 14, 10), topStyle === 'armor' ? sleeveMat : topMat)));

  if (isThreeQuarter) {
    const foreRBot = topStyle === 'kimono' ? 0.24 * rScale : 0.172 * rScale;
    const fore = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(upperRBot * 0.98, foreRBot, 0.34, 18), topMat));
    fore.position.set(0, -0.17, 0);
    armObj.sleeveForearmSlot.add(fore);

    const cuff = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(foreRBot, 0.030, 8, 18), topStyle === 'kimono' ? topTrimMat : leatherBeltMat));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.335, 0);
    armObj.sleeveForearmSlot.add(cuff);
  } else if (isLong) {
    const fore = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.195 * rScale * wide, 0.150 * rScale, 0.52, 18), topStyle === 'armor' ? sleeveMat : topMat));
    fore.position.set(0, -0.26, 0);
    armObj.sleeveForearmSlot.add(fore);

    const cuff = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.148 * rScale, 0.032, 8, 20), topStyle === 'cyber_jacket' ? mats.buckleMat : topTrimMat));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, -0.52, 0);
    armObj.sleeveForearmSlot.add(cuff);
  }
}

// ------------------------------------------------------------------
// SKIRT GEOMETRY BUILDER (Mini, Pleated, Long)
// ------------------------------------------------------------------
function buildSkirtGeometry(THREE, yTop, yBot, topRx, topRz, botRx, botRz, pleatCount = 12, pleatAmp = 0.055) {
  const rings = 12;
  const segs = 44;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= rings; i++) {
    const t = i / rings;
    const y = lerp(yTop, yBot, t);
    const rx = lerp(topRx, botRx, Math.pow(t, 0.85));
    const rz = lerp(topRz, botRz, Math.pow(t, 0.85));
    const pAmp = lerp(0.005, pleatAmp, t);
    for (let j = 0; j <= segs; j++) {
      const u = j / segs;
      const theta = u * Math.PI * 2;
      const pleat = Math.cos(theta * pleatCount) * pAmp;
      positions.push(
        Math.sin(theta) * (rx + pleat),
        y,
        Math.cos(theta) * (rz + pleat * 0.82)
      );
      uvs.push(u, t);
    }
  }
  const stride = segs + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = (i + 1) * stride + j;
      const d = c + 1;
      indices.push(a, c, d, a, d, b);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// ------------------------------------------------------------------
// SHOE BUILDERS (All 10 styles grounded strictly at local y = -0.32!)
// ------------------------------------------------------------------
function makeExtrudedSole(THREE, soleMat, rx = 0.245, rz = 0.34, depth = 0.075, zOff = 0.09, bevel = 0.015) {
  const shape = new THREE.Shape();
  shape.absellipse(0, zOff, rx, rz, 0, Math.PI * 2, false, 0);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 22,
  });
  geo.rotateX(Math.PI / 2);
  geo.computeBoundingBox();
  geo.translate(0, -0.32 - geo.boundingBox.min.y, 0);
  return setShadowFlags(new THREE.Mesh(geo, soleMat));
}

function buildShoeGroup(THREE, style, isFemale, mats) {
  const { bootMat, bootSoleMat, bootCuffMat, sneakerSoleMat, sneakerTrimMat, sandalSoleMat, laceMat, skinSolidMat, buckleMat } = mats;
  const shoe = new THREE.Group();
  const sW = isFemale ? 0.88 : 1.0;

  if (style === 'sneakers' || style === 'high_tops' || style === 'neon_kicks') {
    const isHigh = style === 'high_tops';
    const isNeon = style === 'neon_kicks';
    const sole = makeExtrudedSole(THREE, sneakerSoleMat, 0.242 * sW, isNeon ? 0.37 : 0.345, isNeon ? 0.096 : 0.072, 0.09, 0.014);
    shoe.add(sole);

    if (isNeon) {
      const glowMat = trackExtraMat(shoe, new THREE.MeshStandardMaterial({
        color: 0x3ef0ff,
        emissive: new THREE.Color(0x00e5ff),
        emissiveIntensity: 1.5,
        roughness: 0.22,
      }));
      const neonRing = new THREE.Mesh(new THREE.TorusGeometry(0.24 * sW, 0.022, 8, 26), glowMat);
      neonRing.rotation.x = Math.PI / 2;
      neonRing.scale.set(1.0, 1.46, 1.0);
      neonRing.position.set(0, -0.255, 0.09);
      shoe.add(neonRing);
      const healGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16 * sW, 0.04, 0.04), glowMat);
      healGlow.position.set(0, -0.14, -0.22);
      shoe.add(healGlow);
    }

    const upperGeo = new THREE.SphereGeometry(0.236 * sW, 22, 16);
    upperGeo.scale(0.95, isNeon ? 0.72 : 0.62, 1.42 / sW);
    const upper = setShadowFlags(new THREE.Mesh(upperGeo, bootMat));
    upper.position.set(0, -0.155 + (isNeon ? 0.02 : 0), 0.11);
    shoe.add(upper);

    const toeGeo = new THREE.SphereGeometry(0.205 * sW, 18, 12);
    toeGeo.scale(0.95, 0.56, 0.92 / sW);
    const toe = setShadowFlags(new THREE.Mesh(toeGeo, isNeon ? bootMat : sneakerSoleMat));
    toe.position.set(0, -0.185 + (isNeon ? 0.02 : 0), 0.27);
    shoe.add(toe);

    const shaftH = isHigh ? 0.34 : 0.16;
    const collar = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.185 * sW, 0.210 * sW, shaftH, 20), bootMat));
    collar.position.set(0, -0.15 + shaftH * 0.5 + (isNeon ? 0.02 : 0), -0.02);
    shoe.add(collar);

    const rim = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.186 * sW, 0.034, 8, 22), isNeon ? bootCuffMat : sneakerTrimMat));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, -0.15 + shaftH + (isNeon ? 0.02 : 0), -0.02);
    shoe.add(rim);

    if (isHigh) {
      const strap = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.195 * sW, 0.022, 6, 20), sneakerTrimMat));
      strap.rotation.x = Math.PI / 2;
      strap.position.set(0, 0.10, 0.0);
      shoe.add(strap);
    }

    for (const side of [-1, 1]) {
      const stripeGeo = new THREE.CapsuleGeometry(0.018, 0.24, 4, 8);
      stripeGeo.rotateX(Math.PI / 2);
      const stripe = setShadowFlags(new THREE.Mesh(stripeGeo, sneakerTrimMat), false, true);
      stripe.position.set(side * 0.21 * sW, -0.145, 0.06);
      stripe.rotation.z = -side * 0.22;
      stripe.rotation.y = side * 0.12;
      shoe.add(stripe);
    }

    const laceCount = isHigh ? 4 : 3;
    const laceGeo = new THREE.CapsuleGeometry(0.015, 0.14 * sW, 4, 8);
    laceGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < laceCount; i++) {
      const lace = setShadowFlags(new THREE.Mesh(laceGeo, laceMat), false, true);
      lace.position.set(0, (isHigh ? 0.06 : -0.035) - i * 0.038, 0.15 + i * 0.048);
      lace.rotation.x = 0.52 + i * 0.10;
      shoe.add(lace);
    }
    return shoe;
  }

  if (style === 'dress_shoes') {
    const polishMat = trackExtraMat(shoe, bootMat.clone());
    polishMat.roughness = 0.24;
    polishMat.metalness = 0.18;
    shoe.add(makeExtrudedSole(THREE, bootSoleMat, 0.215 * sW, 0.34, 0.048, 0.09, 0.010));
    // Low stacked dress heel
    const heel = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.30 * sW, 0.075, 0.20), bootSoleMat));
    heel.position.set(0, -0.282, -0.11);
    shoe.add(heel);
    // Sleek almond dress upper
    const upperGeo = new THREE.SphereGeometry(0.222 * sW, 22, 16);
    upperGeo.scale(0.88, 0.52, 1.56 / sW);
    const upper = setShadowFlags(new THREE.Mesh(upperGeo, polishMat));
    upper.position.set(0, -0.165, 0.12);
    shoe.add(upper);
    const shaft = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.165 * sW, 0.186 * sW, 0.17, 18), polishMat));
    shaft.position.set(0, -0.09, -0.02);
    shoe.add(shaft);
    const buckle = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.12 * sW, 0.042, 0.04), buckleMat));
    buckle.position.set(0, -0.08, 0.17);
    shoe.add(buckle);
    return shoe;
  }

  if (style === 'tall_boots') {
    shoe.add(makeExtrudedSole(THREE, bootSoleMat, 0.240 * sW, 0.34, 0.072, 0.09, 0.014));
    const footGeo = new THREE.SphereGeometry(0.238 * sW, 22, 16);
    footGeo.scale(0.94, 0.64, 1.38 / sW);
    const foot = setShadowFlags(new THREE.Mesh(footGeo, bootMat));
    foot.position.set(0, -0.15, 0.11);
    shoe.add(foot);
    // Knee-high sculpted boot shaft reaching up the calf cleanly
    const shaft = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.232 * sW, 0.195 * sW, 0.80, 22), bootMat));
    shaft.position.set(0, 0.21, -0.01);
    shoe.add(shaft);
    const topCuff = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.235 * sW, 0.044, 10, 24), bootCuffMat));
    topCuff.rotation.x = Math.PI / 2;
    topCuff.position.set(0, 0.60, -0.01);
    shoe.add(topCuff);
    const strap = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.205 * sW, 0.020, 6, 22), bootCuffMat));
    strap.rotation.x = Math.PI / 2;
    strap.position.set(0, 0.06, -0.01);
    shoe.add(strap);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.03), buckleMat);
    buckle.position.set(0.20 * sW, 0.06, 0.04);
    shoe.add(buckle);
    return shoe;
  }

  if (style === 'heeled_boots') {
    const chicMat = trackExtraMat(shoe, bootMat.clone());
    chicMat.roughness = 0.34;
    chicMat.metalness = 0.12;
    // Elevated slim heel resting at exact y = -0.32
    const heel = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.044, 0.22, 12), bootSoleMat));
    heel.position.set(0, -0.21, -0.14);
    shoe.add(heel);
    // Front sole pad resting at exact y = -0.32
    shoe.add(makeExtrudedSole(THREE, bootSoleMat, 0.195 * sW, 0.18, 0.040, 0.22, 0.008));
    // Arched sculpted foot vamp angled upward toward heel
    const footGeo = new THREE.SphereGeometry(0.205 * sW, 20, 14);
    footGeo.scale(0.88, 0.56, 1.44 / sW);
    const foot = setShadowFlags(new THREE.Mesh(footGeo, chicMat));
    foot.position.set(0, -0.125, 0.10);
    foot.rotation.x = 0.30;
    shoe.add(foot);
    const shaft = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.178 * sW, 0.172 * sW, 0.28, 20), chicMat));
    shaft.position.set(0, 0.04, -0.01);
    shoe.add(shaft);
    const rim = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.178 * sW, 0.028, 8, 22), bootCuffMat));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.175, -0.01);
    shoe.add(rim);
    return shoe;
  }

  if (style === 'sandals') {
    shoe.add(makeExtrudedSole(THREE, sandalSoleMat, 0.228 * sW, 0.335, 0.046, 0.085, 0.010));
    const footGeo = new THREE.SphereGeometry(0.200 * sW, 18, 14);
    footGeo.scale(0.92, 0.50, 1.38 / sW);
    const foot = setShadowFlags(new THREE.Mesh(footGeo, skinSolidMat));
    foot.position.set(0, -0.195, 0.105);
    shoe.add(foot);
    const ankle = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.140 * sW, 0.158 * sW, 0.22, 18), skinSolidMat));
    ankle.position.set(0, -0.09, -0.01);
    shoe.add(ankle);
    for (let i = -2; i <= 2; i++) {
      const tR = (i === -2 ? 0.046 : 0.035 - Math.abs(i) * 0.003) * sW;
      const toe = new THREE.Mesh(new THREE.SphereGeometry(tR, 10, 8), skinSolidMat);
      toe.position.set(i * 0.064 * sW, -0.225, 0.32 - Math.abs(i + 0.5) * 0.018);
      shoe.add(toe);
    }
    const toeStrap = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.180 * sW, 0.022, 8, 20, Math.PI), bootMat));
    toeStrap.position.set(0, -0.245, 0.21);
    toeStrap.scale.set(1.06, 0.72, 1.0);
    shoe.add(toeStrap);
    for (const side of [-1, 1]) {
      const xStrap = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.19 * sW, 0.020, 8, 18, Math.PI * 1.04), bootMat));
      xStrap.position.set(0, -0.225, 0.075);
      xStrap.rotation.y = side * 0.34;
      xStrap.scale.set(1.05, 0.88, 1.0);
      shoe.add(xStrap);
    }
    const ankleStrap = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.156 * sW, 0.021, 8, 22), bootMat));
    ankleStrap.rotation.x = Math.PI / 2;
    ankleStrap.position.set(0, -0.045, -0.01);
    shoe.add(ankleStrap);
    return shoe;
  }

  if (style === 'barefoot') {
    const soleGeo = new THREE.SphereGeometry(0.206 * sW, 18, 14);
    soleGeo.scale(0.90, 0.44, 1.48 / sW);
    const foot = setShadowFlags(new THREE.Mesh(soleGeo, skinSolidMat));
    foot.position.set(0, -0.23, 0.095);
    shoe.add(foot);
    const ankle = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.136 * sW, 0.152 * sW, 0.28, 18), skinSolidMat));
    ankle.position.set(0, -0.10, -0.01);
    shoe.add(ankle);
    const heel = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.155 * sW, 14, 10), skinSolidMat));
    heel.scale.set(0.96, 0.65, 1.0);
    heel.position.set(0, -0.22, -0.08);
    shoe.add(heel);
    for (let i = -2; i <= 2; i++) {
      const tR = (i === -2 ? 0.048 : 0.036 - Math.abs(i) * 0.003) * sW;
      const toe = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(tR, 10, 8), skinSolidMat));
      toe.position.set(i * 0.062 * sW, -0.272, 0.34 - Math.abs(i + 0.5) * 0.018);
      shoe.add(toe);
    }
    return shoe;
  }

  if (style === 'armor_boots') {
    const steelMat = trackExtraMat(shoe, new THREE.MeshStandardMaterial({
      color: bootMat.color.clone().lerp(new THREE.Color(0xcbd3dc), 0.52),
      roughness: 0.28,
      metalness: 0.80,
    }));
    shoe.add(makeExtrudedSole(THREE, bootSoleMat, 0.258 * sW, 0.36, 0.082, 0.09, 0.016));
    const footGeo = new THREE.SphereGeometry(0.258 * sW, 16, 12);
    footGeo.scale(0.96, 0.72, 1.40 / sW);
    const foot = setShadowFlags(new THREE.Mesh(footGeo, steelMat));
    foot.position.set(0, -0.145, 0.11);
    shoe.add(foot);
    const shaft = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.242 * sW, 0.232 * sW, 0.44, 14), steelMat));
    shaft.position.set(0, 0.04, -0.01);
    shoe.add(shaft);
    // Gold sabaton toe lame & ankle ridge
    const lame = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.20 * sW, 0.025, 6, 16, Math.PI), buckleMat));
    lame.position.set(0, -0.16, 0.22);
    lame.rotation.x = -0.35;
    shoe.add(lame);
    const cuff = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.245 * sW, 0.036, 8, 18), buckleMat));
    cuff.rotation.x = Math.PI / 2;
    cuff.position.set(0, 0.25, -0.01);
    shoe.add(cuff);
    return shoe;
  }

  // Default 'boots'
  shoe.add(makeExtrudedSole(THREE, bootSoleMat, 0.245 * sW, 0.34, 0.075, 0.09, 0.015));
  const footGeo = new THREE.SphereGeometry(0.248 * sW, 22, 16);
  footGeo.scale(0.95, 0.68, 1.38 / sW);
  const foot = setShadowFlags(new THREE.Mesh(footGeo, bootMat));
  foot.position.set(0, -0.145, 0.11);
  shoe.add(foot);
  const toeGeo = new THREE.SphereGeometry(0.215 * sW, 20, 14);
  toeGeo.scale(0.96, 0.72, 1.05 / sW);
  const toe = setShadowFlags(new THREE.Mesh(toeGeo, bootMat));
  toe.position.set(0, -0.165, 0.235);
  shoe.add(toe);
  const shaft = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.205 * sW, 0.228 * sW, 0.27, 22), bootMat));
  shaft.position.set(0, -0.03, -0.01);
  shoe.add(shaft);
  const heelGeo = new THREE.SphereGeometry(0.205 * sW, 18, 12);
  heelGeo.scale(0.95, 0.85, 0.90);
  const heel = setShadowFlags(new THREE.Mesh(heelGeo, bootMat));
  heel.position.set(0, -0.13, -0.085);
  shoe.add(heel);
  const cuff = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.208 * sW, 0.048, 10, 24), bootCuffMat));
  cuff.rotation.x = Math.PI / 2;
  cuff.position.set(0, 0.095, -0.01);
  shoe.add(cuff);
  const laceGeo = new THREE.CapsuleGeometry(0.017, 0.16 * sW, 4, 8);
  laceGeo.rotateZ(Math.PI / 2);
  const lace1 = setShadowFlags(new THREE.Mesh(laceGeo, laceMat), false, true);
  lace1.position.set(0, 0.005, 0.19);
  lace1.rotation.x = 0.55;
  shoe.add(lace1);
  const lace2 = setShadowFlags(new THREE.Mesh(laceGeo, laceMat), false, true);
  lace2.position.set(0, -0.045, 0.255);
  lace2.rotation.x = 0.78;
  shoe.add(lace2);
  return shoe;
}

// ------------------------------------------------------------------
// MAIN CHARACTER FACTORY
// ------------------------------------------------------------------
export function buildCustomizableCharacter(PassedTHREE) {
  const THREE = PassedTHREE || DefaultTHREE;

  const group = new THREE.Group();
  group.name = 'customizableCharacter';

  // Soft contact shadow disc
  const shadowTex = createShadowTexture(THREE);
  const shadowMat = shadowTex
    ? new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity: 0.85, depthWrite: false })
    : new THREE.MeshBasicMaterial({ color: 0x100c0a, transparent: true, opacity: 0.28, depthWrite: false });
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(1.18, 32), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.025;
  shadowDisc.name = 'contactShadow';
  group.add(shadowDisc);

  // Shared materials
  const skinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.skinColor),
    roughness: 0.65,
    metalness: 0.02,
    vertexColors: true,
  });
  const skinSolidMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.skinColor),
    roughness: 0.65,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.hairColor),
    roughness: 0.78,
    metalness: 0.04,
    vertexColors: true,
  });
  const hairSolidMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.hairColor),
    roughness: 0.78,
    metalness: 0.04,
  });
  const browMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.hairColor).multiplyScalar(0.70),
    roughness: 0.82,
    metalness: 0.0,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.bottomColor),
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const shortsTrimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.bottomColor).multiplyScalar(0.78),
    roughness: 0.88,
    metalness: 0.02,
  });
  const leatherPantsMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.bottomColor).multiplyScalar(0.86),
    roughness: 0.28,
    metalness: 0.20,
    side: THREE.DoubleSide,
  });
  const greaveSteelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.bottomColor).lerp(new THREE.Color(0xcad2db), 0.48),
    roughness: 0.28,
    metalness: 0.78,
  });
  const topMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.topColor),
    roughness: 0.84,
    metalness: 0.02,
  });
  const topTrimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.topColor).multiplyScalar(0.76),
    roughness: 0.88,
    metalness: 0.02,
  });
  const innerShirtMat = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.86, metalness: 0.0 });
  const leatherBeltMat = new THREE.MeshStandardMaterial({ color: 0x5d3d28, roughness: 0.72, metalness: 0.08 });
  const buckleMat = new THREE.MeshStandardMaterial({ color: 0xd9b15e, roughness: 0.34, metalness: 0.78 });
  const sneakerSoleMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.78, metalness: 0.02 });
  const sneakerTrimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.04 });
  const sandalSoleMat = new THREE.MeshStandardMaterial({ color: 0xb68a5c, roughness: 0.88, metalness: 0.02 });
  const hairTieMat = new THREE.MeshStandardMaterial({ color: 0xe06b6b, roughness: 0.75, metalness: 0.04 });
  const drawstringMat = new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.90, metalness: 0.0 });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xede3d2, roughness: 0.92, metalness: 0.0 });
  const bootMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.shoeColor),
    roughness: 0.72,
    metalness: 0.06,
  });
  const bootSoleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.shoeColor).multiplyScalar(0.45),
    roughness: 0.88,
    metalness: 0.04,
  });
  const bootCuffMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.shoeColor).lerp(new THREE.Color(0xcfa87e), 0.28),
    roughness: 0.76,
    metalness: 0.02,
  });
  const laceMat = new THREE.MeshStandardMaterial({ color: 0xdccbb0, roughness: 0.86, metalness: 0.0 });
  const mouthInnerMat = new THREE.MeshStandardMaterial({ color: 0x5c2623, roughness: 0.85 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xd8706e, roughness: 0.72 });
  const teethMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f2, roughness: 0.35 });
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xfdfaf4, roughness: 0.28, metalness: 0.0 });
  const irisMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.eyeColor),
    roughness: 0.20,
    metalness: 0.05,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x100e12 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x261c17, roughness: 0.75 });
  const scarMat = new THREE.MeshStandardMaterial({ color: 0xb96a62, roughness: 0.75 });
  const bandaidMat = new THREE.MeshStandardMaterial({ color: 0xe6c9a2, roughness: 0.88 });
  const bandaidPadMat = new THREE.MeshStandardMaterial({ color: 0xf6e6cf, roughness: 0.90 });
  const cyberVisorMat = new THREE.MeshStandardMaterial({
    color: 0x162436,
    emissive: new THREE.Color(0x00e5ff),
    emissiveIntensity: 0.92,
    roughness: 0.14,
    metalness: 0.72,
  });
  const mouthMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.skinColor).lerp(new THREE.Color(0x7a3f34), 0.62),
    roughness: 0.72,
  });
  const blushMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(DEFAULT_APPEARANCE.skinColor).lerp(new THREE.Color(0xe87b6f), 0.55),
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });

  // ------------------------------------------------------------------
  // PELVIS / HIPS (base y = 2.08 -> soles grounded at y = 0.00)
  // ------------------------------------------------------------------
  const BASE_PELVIS_Y = 2.08;
  const pelvisGroup = new THREE.Group();
  pelvisGroup.name = 'pelvisGroup';
  pelvisGroup.position.set(0, BASE_PELVIS_Y, 0);
  group.add(pelvisGroup);

  const pelvisMesh = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.66, 28, 20), shortsMat));
  pelvisMesh.position.set(0, 0.08, 0.0);
  pelvisGroup.add(pelvisMesh);

  const waistWrap = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.635, 0.675, 0.28, 30), shortsMat));
  waistWrap.position.set(0, 0.21, 0.0);
  pelvisGroup.add(waistWrap);

  const waistbandGeo = new THREE.TorusGeometry(0.63, 0.052, 10, 32);
  waistbandGeo.rotateX(Math.PI / 2);
  const waistband = setShadowFlags(new THREE.Mesh(waistbandGeo, shortsTrimMat));
  waistband.position.set(0, 0.315, 0.0);
  pelvisGroup.add(waistband);

  // Drawstring & side seams (shorts / beach_shorts / joggers)
  const shortsDetails = new THREE.Group();
  const knot = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), drawstringMat), false, true);
  knot.position.set(0, 0.31, 0.505);
  shortsDetails.add(knot);
  for (const dir of [-1, 1]) {
    const cordCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.31, 0.505),
      new THREE.Vector3(dir * 0.055, 0.22, 0.525),
      new THREE.Vector3(dir * 0.08, 0.09, 0.515),
    ]);
    shortsDetails.add(setShadowFlags(new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 8, 0.015, 6, false), drawstringMat), false, true));
  }
  for (const side of [-1, 1]) {
    const seamCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.62, 0.28, 0.14),
      new THREE.Vector3(side * 0.66, 0.12, 0.18),
      new THREE.Vector3(side * 0.65, -0.02, 0.15),
    ]);
    shortsDetails.add(new THREE.Mesh(new THREE.TubeGeometry(seamCurve, 6, 0.012, 5, false), shortsTrimMat));
  }
  pelvisGroup.add(shortsDetails);

  // Belt/buckle detail for slacks, cargo, leather_pants, armor_greaves, hakama
  const waistBeltGroup = new THREE.Group();
  const wBeltGeo = new THREE.TorusGeometry(0.64, 0.044, 8, 32);
  wBeltGeo.rotateX(Math.PI / 2);
  const wBelt = setShadowFlags(new THREE.Mesh(wBeltGeo, leatherBeltMat));
  wBelt.position.set(0, 0.315, 0);
  const wBuckle = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.06), buckleMat));
  wBuckle.position.set(0, 0.315, 0.495);
  waistBeltGroup.add(wBelt, wBuckle);
  waistBeltGroup.visible = false;
  pelvisGroup.add(waistBeltGroup);

  // Armor hip tassets (shown with armor_greaves)
  const hipTassets = new THREE.Group();
  for (const side of [-1, 1]) {
    const plate = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.46), greaveSteelMat));
    plate.position.set(side * 0.68, -0.08, 0.02);
    plate.rotation.z = side * 0.14;
    hipTassets.add(plate);
  }
  hipTassets.visible = false;
  pelvisGroup.add(hipTassets);

  // Dynamic skirt container (mini_skirt / pleated_skirt / long_skirt)
  const skirtGroup = new THREE.Group();
  skirtGroup.name = 'skirtGroup';
  skirtGroup.visible = false;
  pelvisGroup.add(skirtGroup);

  const legsSlot = new THREE.Group();
  legsSlot.name = 'legsSlot';
  pelvisGroup.add(legsSlot);

  // ------------------------------------------------------------------
  // LEGS (left = +X, right = -X)
  // ------------------------------------------------------------------
  const calfGeoMale = buildLimbLatheGeometry(THREE, [
    [0.148, -0.78], [0.160, -0.64], [0.198, -0.44], [0.232, -0.26], [0.220, -0.10], [0.228, 0.02],
  ], 22, (t) => {
    const kneeWarm = gaussian(t, 0.94, 0.14) * 0.06;
    const ankleAO = smoothstep(0.18, 0.0, t) * 0.12;
    return [0.99 - ankleAO * 0.85, 0.975 - kneeWarm * 0.55 - ankleAO * 1.1, 0.962 - kneeWarm * 0.65 - ankleAO * 1.2];
  });

  const calfGeoFemale = buildLimbLatheGeometry(THREE, [
    [0.122, -0.78], [0.130, -0.64], [0.162, -0.44], [0.188, -0.26], [0.184, -0.10], [0.196, 0.02],
  ], 22, (t) => {
    const kneeWarm = gaussian(t, 0.94, 0.14) * 0.05;
    const ankleAO = smoothstep(0.18, 0.0, t) * 0.10;
    return [0.995 - ankleAO * 0.72, 0.980 - kneeWarm * 0.45 - ankleAO * 0.95, 0.968 - kneeWarm * 0.55 - ankleAO * 1.05];
  });

  function buildLeg(sideSign) {
    const hipPivot = new THREE.Group();
    hipPivot.name = sideSign > 0 ? 'hipPivotL' : 'hipPivotR';
    hipPivot.position.set(sideSign * 0.35, 0.0, 0.0);
    pelvisGroup.add(hipPivot);

    const shortsLeg = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.302, 0.90, 24), shortsMat));
    shortsLeg.position.set(0, -0.36, 0.0);
    hipPivot.add(shortsLeg);

    const shortsCap = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.345, 22, 16), shortsMat));
    hipPivot.add(shortsCap);

    const hemGeo = new THREE.TorusGeometry(0.302, 0.044, 10, 24);
    hemGeo.rotateX(Math.PI / 2);
    const hem = setShadowFlags(new THREE.Mesh(hemGeo, shortsTrimMat));
    hem.position.set(0, -0.805, 0.0);
    hipPivot.add(hem);

    const lowerThigh = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.228, 0.34, 20), skinSolidMat));
    lowerThigh.position.set(0, -0.82, 0.0);
    hipPivot.add(lowerThigh);

    const skirtUpperThigh = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.285, 0.228, 0.88, 20), skinSolidMat));
    skirtUpperThigh.position.set(0, -0.42, 0.0);
    skirtUpperThigh.visible = false;
    hipPivot.add(skirtUpperThigh);

    const pantsThigh = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.352, 0.268, 0.98, 22), shortsMat));
    pantsThigh.position.set(0, -0.49, 0.0);
    pantsThigh.visible = false;
    hipPivot.add(pantsThigh);

    // Extra thigh attachments (cargo pockets, beach stripes, armor plates, hakama flare)
    const thighExtraGroup = new THREE.Group();
    hipPivot.add(thighExtraGroup);

    const kneeCap = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.226, 20, 16), skinSolidMat));
    kneeCap.position.set(0, -0.98, 0.0);
    hipPivot.add(kneeCap);

    const pantsKneeCap = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.262, 18, 14), shortsMat));
    pantsKneeCap.position.set(0, -0.98, 0.0);
    pantsKneeCap.visible = false;
    hipPivot.add(pantsKneeCap);

    const kneePivot = new THREE.Group();
    kneePivot.name = sideSign > 0 ? 'kneePivotL' : 'kneePivotR';
    kneePivot.position.set(0, -0.98, 0.0);
    hipPivot.add(kneePivot);

    const calfMesh = setShadowFlags(new THREE.Mesh(calfGeoMale, skinMat));
    calfMesh.position.set(0, 0, -0.012);
    kneePivot.add(calfMesh);

    const pantsCalfGroup = new THREE.Group();
    const pantsCalfMesh = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.258, 0.198, 0.78, 22), shortsMat));
    pantsCalfMesh.position.set(0, -0.39, -0.008);
    pantsCalfGroup.add(pantsCalfMesh);
    const pantsCuff = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.202, 0.036, 8, 22), shortsTrimMat));
    pantsCuff.rotation.x = Math.PI / 2;
    pantsCuff.position.set(0, -0.76, -0.008);
    pantsCalfGroup.add(pantsCuff);
    pantsCalfGroup.visible = false;
    kneePivot.add(pantsCalfGroup);

    // Extra calf attachments (greaves, jogger cuffs, wide hakama hems)
    const calfExtraGroup = new THREE.Group();
    kneePivot.add(calfExtraGroup);

    const sockCuffGeo = new THREE.TorusGeometry(0.168, 0.034, 8, 20);
    sockCuffGeo.rotateX(Math.PI / 2);
    const sockCuff = setShadowFlags(new THREE.Mesh(sockCuffGeo, sockMat));
    sockCuff.position.set(0, -0.665, -0.01);
    kneePivot.add(sockCuff);

    const anklePivot = new THREE.Group();
    anklePivot.name = sideSign > 0 ? 'anklePivotL' : 'anklePivotR';
    anklePivot.position.set(0, -0.78, 0.0);
    kneePivot.add(anklePivot);

    const shoeContainer = new THREE.Group();
    shoeContainer.name = sideSign > 0 ? 'shoeContainerL' : 'shoeContainerR';
    anklePivot.add(shoeContainer);

    return {
      sideSign,
      hipPivot, kneePivot, anklePivot,
      shortsLeg, shortsCap, hem,
      lowerThigh, skirtUpperThigh,
      pantsThigh, pantsKneeCap, pantsCalfGroup, pantsCalfMesh, pantsCuff,
      thighExtraGroup, calfExtraGroup,
      kneeCap, calfMesh, sockCuff, shoeContainer,
    };
  }

  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  // ------------------------------------------------------------------
  // SPINE & BARE UPPER TORSO (Male V-Taper + 6-Pack / Female Hourglass)
  // ------------------------------------------------------------------
  const BASE_SPINE_Y = 0.28;
  const spinePivot = new THREE.Group();
  spinePivot.name = 'spinePivot';
  spinePivot.position.set(0, BASE_SPINE_Y, 0);
  pelvisGroup.add(spinePivot);

  const bareTorsoGeoMale = buildBareTorsoGeometry(THREE, false);
  const bareTorsoGeoFemale = buildBareTorsoGeometry(THREE, true);
  const torsoMesh = setShadowFlags(new THREE.Mesh(bareTorsoGeoMale, skinMat));
  torsoMesh.name = 'bareUpperTorso';
  spinePivot.add(torsoMesh);

  const BASE_CHEST_Y = 0.68;
  const chestPivot = new THREE.Group();
  chestPivot.name = 'chestPivot';
  chestPivot.position.set(0, BASE_CHEST_Y, 0);
  spinePivot.add(chestPivot);

  const torsoSlot = new THREE.Group();
  torsoSlot.name = 'torsoSlot';
  chestPivot.add(torsoSlot);

  const topGarmentGroup = new THREE.Group();
  topGarmentGroup.name = 'topGarmentGroup';
  topGarmentGroup.position.set(0, -BASE_CHEST_Y, 0);
  torsoSlot.add(topGarmentGroup);

  const neckGeo = buildLimbLatheGeometry(THREE, [
    [0.268, 0.56], [0.232, 0.68], [0.218, 0.86], [0.228, 1.04],
  ], 22, (t) => {
    const chinAO = smoothstep(0.65, 1.0, t) * 0.16;
    const baseAO = smoothstep(0.24, 0.0, t) * 0.09;
    const ao = chinAO + baseAO;
    return [0.99 - ao * 0.72, 0.975 - ao * 1.05, 0.962 - ao * 1.15];
  });
  const neckMesh = setShadowFlags(new THREE.Mesh(neckGeo, skinMat));
  neckMesh.position.set(0, 0.0, 0.015);
  neckMesh.rotation.x = 0.05;
  chestPivot.add(neckMesh);

  // ------------------------------------------------------------------
  // ARMS (Distinct athletic male vs slender ~0.80x female geometry!)
  // ------------------------------------------------------------------
  const armUpperMale = buildLimbLatheGeometry(THREE, [
    [0.164, -0.64], [0.178, -0.50], [0.216, -0.32], [0.228, -0.15], [0.234, 0.00],
  ], 20, (t) => {
    const hl = smoothstep(0.35, 0.95, t) * 0.045;
    return [0.985 + hl, 0.972 + hl * 0.7, 0.962 + hl * 0.5];
  });
  const armUpperFemale = buildLimbLatheGeometry(THREE, [
    [0.130, -0.64], [0.138, -0.50], [0.160, -0.30], [0.174, -0.14], [0.184, 0.00],
  ], 20, (t) => {
    const hl = smoothstep(0.35, 0.95, t) * 0.03;
    return [0.99 + hl, 0.976 + hl * 0.7, 0.966 + hl * 0.5];
  });
  const forearmMale = buildLimbLatheGeometry(THREE, [
    [0.122, -0.62], [0.138, -0.48], [0.174, -0.26], [0.180, -0.10], [0.166, 0.00],
  ], 20, (t) => {
    const wristAO = smoothstep(0.16, 0.0, t) * 0.07;
    return [0.985 - wristAO * 0.7, 0.972 - wristAO * 0.9, 0.962 - wristAO * 1.0];
  });
  const forearmFemale = buildLimbLatheGeometry(THREE, [
    [0.098, -0.62], [0.106, -0.48], [0.128, -0.26], [0.138, -0.10], [0.130, 0.00],
  ], 20, (t) => {
    const wristAO = smoothstep(0.16, 0.0, t) * 0.05;
    return [0.99 - wristAO * 0.65, 0.976 - wristAO * 0.85, 0.966 - wristAO * 0.95];
  });

  function buildArm(sideSign) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.name = sideSign > 0 ? 'shoulderPivotL' : 'shoulderPivotR';
    shoulderPivot.position.set(sideSign * 0.815, 0.45, 0.0);
    chestPivot.add(shoulderPivot);

    const deltoidGeo = new THREE.SphereGeometry(0.258, 22, 16);
    deltoidGeo.scale(1.04, 1.06, 0.96);
    const deltoid = setShadowFlags(new THREE.Mesh(deltoidGeo, skinSolidMat));
    deltoid.position.set(-sideSign * 0.02, -0.02, 0);
    shoulderPivot.add(deltoid);

    const upperArm = setShadowFlags(new THREE.Mesh(armUpperMale, skinMat));
    shoulderPivot.add(upperArm);

    const sleeveUpperSlot = new THREE.Group();
    sleeveUpperSlot.name = sideSign > 0 ? 'sleeveUpperL' : 'sleeveUpperR';
    shoulderPivot.add(sleeveUpperSlot);

    const elbowPivot = new THREE.Group();
    elbowPivot.name = sideSign > 0 ? 'elbowPivotL' : 'elbowPivotR';
    elbowPivot.position.set(0, -0.64, 0);
    shoulderPivot.add(elbowPivot);

    const elbowCap = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.166, 16, 12), skinSolidMat));
    elbowPivot.add(elbowCap);

    const sleeveForearmSlot = new THREE.Group();
    sleeveForearmSlot.name = sideSign > 0 ? 'sleeveForearmL' : 'sleeveForearmR';
    elbowPivot.add(sleeveForearmSlot);

    const forearm = setShadowFlags(new THREE.Mesh(forearmMale, skinMat));
    elbowPivot.add(forearm);

    const wristPivot = new THREE.Group();
    wristPivot.name = sideSign > 0 ? 'wristPivotL' : 'wristPivotR';
    wristPivot.position.set(0, -0.62, 0);
    elbowPivot.add(wristPivot);

    const hand = buildHandGroup(THREE, skinSolidMat, sideSign);
    wristPivot.add(hand);

    const handSlot = new THREE.Group();
    handSlot.name = sideSign > 0 ? 'handLeftSlot' : 'handRightSlot';
    handSlot.position.set(-sideSign * 0.04, -0.145, 0.065);
    wristPivot.add(handSlot);

    return {
      shoulderPivot, elbowPivot, wristPivot, handSlot,
      deltoid, upperArm, elbowCap, forearm, hand,
      sleeveUpperSlot, sleeveForearmSlot,
    };
  }

  const armL = buildArm(1);
  const armR = buildArm(-1);

  // ------------------------------------------------------------------
  // HEAD, FACE (8 Shapes, 10 Eyes, 8 Noses, 10 Mouths) & 16 HAIRSTYLES
  // ------------------------------------------------------------------
  const headPivot = new THREE.Group();
  headPivot.name = 'headPivot';
  headPivot.position.set(0, 0.86, 0.02);
  chestPivot.add(headPivot);

  const headGeoCache = {};
  headGeoCache.oval_m = buildSculptedHeadGeometry(THREE, 'oval', false);
  const headMesh = setShadowFlags(new THREE.Mesh(headGeoCache.oval_m, skinMat));
  headMesh.name = 'stylizedHead';
  headPivot.add(headMesh);

  const earMeshes = [];
  for (const side of [-1, 1]) {
    const earGeo = new THREE.SphereGeometry(0.125, 14, 12);
    earGeo.scale(0.56, 0.98, 0.72);
    const ear = setShadowFlags(new THREE.Mesh(earGeo, skinSolidMat));
    ear.position.set(side * 0.565, 0.48, -0.02);
    ear.rotation.z = -side * 0.14;
    ear.rotation.y = -side * 0.18;
    headPivot.add(ear);
    earMeshes.push({ mesh: ear, side });
  }

  // Dynamic eye extras overlay (scar / cyber visor)
  const faceOverlayGroup = new THREE.Group();
  faceOverlayGroup.name = 'faceOverlayGroup';
  headPivot.add(faceOverlayGroup);

  const eyelids = [];
  const eyeGroups = [];
  const browMeshes = [];
  const blushMeshes = [];
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.215, 0.515, 0.485);
    eyeGroup.rotation.y = side * 0.14;

    const openEyeParts = new THREE.Group();
    eyeGroup.add(openEyeParts);

    const scleraGeo = new THREE.SphereGeometry(0.112, 18, 14);
    scleraGeo.scale(0.92, 1.05, 0.48);
    openEyeParts.add(new THREE.Mesh(scleraGeo, scleraMat));

    const irisGeo = new THREE.SphereGeometry(0.072, 16, 12);
    irisGeo.scale(0.94, 1.04, 0.42);
    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(-side * 0.008, -0.006, 0.036);
    openEyeParts.add(iris);

    const pupilGeo = new THREE.SphereGeometry(0.040, 12, 10);
    pupilGeo.scale(0.94, 1.02, 0.36);
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(-side * 0.008, -0.006, 0.056);
    openEyeParts.add(pupil);

    const glintMain = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), shineMat);
    glintMain.position.set(0.024, 0.034, 0.068);
    openEyeParts.add(glintMain);

    const glintTiny = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), shineMat);
    glintTiny.position.set(-0.024, -0.028, 0.066);
    openEyeParts.add(glintTiny);

    // 4-point star glint (shown on eyeStyle === 'starry')
    const starGroup = new THREE.Group();
    const sBar1 = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.020, 0.014), shineMat);
    const sBar2 = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.088, 0.014), shineMat);
    starGroup.add(sBar1, sBar2);
    starGroup.position.set(-side * 0.008, -0.002, 0.072);
    starGroup.visible = false;
    openEyeParts.add(starGroup);

    const lashGeo = new THREE.TorusGeometry(0.106, 0.014, 6, 16, Math.PI * 0.92);
    const lash = new THREE.Mesh(lashGeo, lashMat);
    lash.rotation.z = Math.PI * 0.04;
    lash.position.set(0, 0.016, 0.042);
    openEyeParts.add(lash);

    // Winged lash accent (female or 'lashed' style)
    const wingGeo = new THREE.CapsuleGeometry(0.013, 0.060, 4, 8);
    const wingLash = new THREE.Mesh(wingGeo, lashMat);
    wingLash.position.set(side * 0.114, 0.068, 0.040);
    wingLash.rotation.z = side * -1.08;
    wingLash.visible = false;
    openEyeParts.add(wingLash);

    // Extra lower lash tuft for 'lashed'
    const lowLash = new THREE.Mesh(new THREE.CapsuleGeometry(0.010, 0.048, 4, 8), lashMat);
    lowLash.position.set(side * 0.095, -0.068, 0.040);
    lowLash.rotation.z = side * 1.15;
    lowLash.visible = false;
    openEyeParts.add(lowLash);

    // Joyful crescent arc ('happy')
    const happyArcGeo = new THREE.TorusGeometry(0.095, 0.018, 6, 18, Math.PI * 0.90);
    const happyArc = new THREE.Mesh(happyArcGeo, lashMat);
    happyArc.rotation.z = Math.PI * 0.05;
    happyArc.position.set(0, -0.022, 0.046);
    happyArc.visible = false;
    eyeGroup.add(happyArc);

    const lidPivot = new THREE.Group();
    lidPivot.position.set(0, 0.095, 0.012);
    const lidGeo = new THREE.SphereGeometry(0.118, 16, 12);
    lidGeo.scale(0.96, 1.08, 0.56);
    const lidMesh = new THREE.Mesh(lidGeo, skinSolidMat);
    lidMesh.position.set(0, -0.095, 0);
    lidPivot.add(lidMesh);
    lidPivot.scale.set(1, 0.01, 1);
    lidPivot.visible = false;
    openEyeParts.add(lidPivot);
    eyelids.push(lidPivot);

    headPivot.add(eyeGroup);
    eyeGroups.push({ eyeGroup, openEyeParts, iris, glintTiny, starGroup, lash, wingLash, lowLash, happyArc, side });

    const browGeo = new THREE.CapsuleGeometry(0.023, 0.145, 5, 10);
    browGeo.rotateZ(Math.PI / 2);
    const brow = new THREE.Mesh(browGeo, browMat);
    brow.position.set(side * 0.22, 0.69, 0.49);
    brow.rotation.y = side * 0.22;
    brow.rotation.z = -side * 0.09;
    headPivot.add(brow);
    browMeshes.push({ mesh: brow, side });

    const blushGeo = new THREE.CircleGeometry(0.095, 16);
    blushGeo.scale(1.22, 0.68, 1);
    const blush = new THREE.Mesh(blushGeo, blushMat);
    blush.position.set(side * 0.30, 0.38, 0.485);
    blush.rotation.y = side * 0.56;
    blush.rotation.x = 0.08;
    headPivot.add(blush);
    blushMeshes.push(blush);
  }

  // Dynamic Nose group (8 styles)
  const noseGroup = new THREE.Group();
  noseGroup.name = 'noseGroup';
  headPivot.add(noseGroup);

  function rebuildNose(style) {
    clearGroup(noseGroup);
    if (style === 'classic') {
      const bridge = setShadowFlags(new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.09, 6, 10), skinSolidMat), false, true);
      bridge.position.set(0, 0.435, 0.545);
      bridge.rotation.x = -0.34;
      const tip = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), skinSolidMat), false, true);
      tip.scale.set(0.95, 0.78, 1.08);
      tip.position.set(0, 0.39, 0.578);
      noseGroup.add(bridge, tip);
    } else if (style === 'upturned') {
      const bridge = setShadowFlags(new THREE.Mesh(new THREE.CapsuleGeometry(0.031, 0.075, 6, 10), skinSolidMat), false, true);
      bridge.position.set(0, 0.432, 0.542);
      bridge.rotation.x = -0.45;
      const tip = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.052, 14, 12), skinSolidMat), false, true);
      tip.scale.set(0.92, 0.75, 1.16);
      tip.position.set(0, 0.415, 0.585);
      tip.rotation.x = -0.25;
      noseGroup.add(bridge, tip);
    } else if (style === 'sharp') {
      const bridge = setShadowFlags(new THREE.Mesh(new THREE.ConeGeometry(0.054, 0.14, 14), skinSolidMat), false, true);
      bridge.position.set(0, 0.425, 0.562);
      bridge.rotation.x = 1.18;
      bridge.scale.set(0.76, 1.0, 0.85);
      const tip = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.036, 12, 10), skinSolidMat), false, true);
      tip.position.set(0, 0.398, 0.618);
      noseGroup.add(bridge, tip);
    } else if (style === 'roman') {
      // Distinct arched aquiline dorsal bridge
      const upper = setShadowFlags(new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.08, 6, 10), skinSolidMat), false, true);
      upper.position.set(0, 0.468, 0.556);
      upper.rotation.x = -0.58;
      const hump = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), skinSolidMat), false, true);
      hump.scale.set(0.84, 0.90, 1.18);
      hump.position.set(0, 0.440, 0.588);
      const tip = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.050, 12, 10), skinSolidMat), false, true);
      tip.scale.set(0.90, 0.78, 1.12);
      tip.position.set(0, 0.378, 0.592);
      noseGroup.add(upper, hump, tip);
    } else if (style === 'button') {
      // Petite cute perky round button nose
      const btn = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.050, 14, 12), skinSolidMat), false, true);
      btn.scale.set(1.06, 0.90, 1.08);
      btn.position.set(0, 0.408, 0.562);
      noseGroup.add(btn);
    } else if (style === 'slim') {
      // Narrow delicate straight bridge
      const bridge = setShadowFlags(new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.115, 6, 10), skinSolidMat), false, true);
      bridge.position.set(0, 0.432, 0.555);
      bridge.rotation.x = -0.26;
      const tip = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), skinSolidMat), false, true);
      tip.position.set(0, 0.388, 0.578);
      noseGroup.add(bridge, tip);
    } else if (style === 'bandaid') {
      // Classic nose + cute adhesive bandage strip across bridge
      const noseGeo = new THREE.SphereGeometry(0.060, 14, 12);
      noseGeo.scale(0.94, 0.78, 1.05);
      const nose = setShadowFlags(new THREE.Mesh(noseGeo, skinSolidMat), false, true);
      nose.position.set(0, 0.405, 0.565);
      const strip = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.068, 0.035), bandaidMat), false, true);
      strip.position.set(0, 0.448, 0.548);
      strip.rotation.z = -0.08;
      strip.rotation.x = -0.14;
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.056, 0.040), bandaidPadMat);
      pad.position.set(0, 0.448, 0.548);
      pad.rotation.z = -0.08;
      pad.rotation.x = -0.14;
      noseGroup.add(nose, strip, pad);
    } else {
      // 'small'
      const noseGeo = new THREE.SphereGeometry(0.064, 14, 12);
      noseGeo.scale(0.94, 0.78, 1.05);
      const nose = setShadowFlags(new THREE.Mesh(noseGeo, skinSolidMat), false, true);
      nose.position.set(0, 0.405, 0.565);
      noseGroup.add(nose);
    }
  }

  // Dynamic Mouth group (10 styles)
  const mouthGroup = new THREE.Group();
  mouthGroup.name = 'mouthGroup';
  headPivot.add(mouthGroup);

  function rebuildMouth(style) {
    clearGroup(mouthGroup);
    if (style === 'grin') {
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.115, 16, 12), mouthInnerMat);
      inner.scale.set(1.18, 0.58, 0.25);
      inner.position.set(0, 0.268, 0.522);
      const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.042, 0.04), teethMat);
      teeth.position.set(0, 0.292, 0.538);
      const lipCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.14, 0.305, 0.495),
        new THREE.Vector3(-0.07, 0.238, 0.528),
        new THREE.Vector3(0.0, 0.224, 0.535),
        new THREE.Vector3(0.07, 0.238, 0.528),
        new THREE.Vector3(0.14, 0.305, 0.495),
      ]);
      mouthGroup.add(inner, teeth, new THREE.Mesh(new THREE.TubeGeometry(lipCurve, 14, 0.014, 8, false), mouthMat));
    } else if (style === 'smirk') {
      const smirkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.105, 0.268, 0.508),
        new THREE.Vector3(-0.01, 0.262, 0.532),
        new THREE.Vector3(0.085, 0.285, 0.518),
        new THREE.Vector3(0.125, 0.312, 0.498),
      ]);
      mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(smirkCurve, 14, 0.015, 8, false), mouthMat));
    } else if (style === 'calm') {
      const calmCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.095, 0.275, 0.51),
        new THREE.Vector3(0.0, 0.268, 0.532),
        new THREE.Vector3(0.095, 0.275, 0.51),
      ]);
      mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(calmCurve, 12, 0.014, 8, false), mouthMat));
    } else if (style === 'serious') {
      const flatCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.105, 0.264, 0.510),
        new THREE.Vector3(0.0, 0.266, 0.534),
        new THREE.Vector3(0.105, 0.264, 0.510),
      ]);
      mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(flatCurve, 12, 0.015, 8, false), mouthMat));
    } else if (style === 'laugh') {
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.125, 16, 12), mouthInnerMat);
      inner.scale.set(1.16, 0.88, 0.28);
      inner.position.set(0, 0.256, 0.520);
      const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), tongueMat);
      tongue.scale.set(1.05, 0.58, 0.35);
      tongue.position.set(0, 0.205, 0.534);
      const teeth = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.044, 0.04), teethMat);
      teeth.position.set(0, 0.304, 0.538);
      mouthGroup.add(inner, tongue, teeth);
    } else if (style === 'surprised') {
      const oRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 8, 18), mouthMat);
      oRing.scale.set(0.85, 1.15, 0.65);
      oRing.position.set(0, 0.27, 0.532);
      const oInner = new THREE.Mesh(new THREE.CircleGeometry(0.044, 16), mouthInnerMat);
      oInner.scale.set(0.85, 1.15, 1.0);
      oInner.position.set(0, 0.27, 0.526);
      mouthGroup.add(oInner, oRing);
    } else if (style === 'pout') {
      const upLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.10, 5, 10), mouthMat);
      upLip.rotation.z = Math.PI / 2;
      upLip.position.set(0, 0.280, 0.536);
      const lowLip = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.088, 5, 10), mouthMat);
      lowLip.rotation.z = Math.PI / 2;
      lowLip.position.set(0, 0.244, 0.540);
      mouthGroup.add(upLip, lowLip);
    } else if (style === 'fang') {
      const smileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.115, 0.295, 0.50),
        new THREE.Vector3(-0.055, 0.258, 0.525),
        new THREE.Vector3(0.0, 0.250, 0.532),
        new THREE.Vector3(0.055, 0.258, 0.525),
        new THREE.Vector3(0.115, 0.295, 0.50),
      ]);
      const fang = new THREE.Mesh(new THREE.ConeGeometry(0.020, 0.048, 8), teethMat);
      fang.rotation.x = Math.PI;
      fang.position.set(0.068, 0.250, 0.540);
      mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 14, 0.015, 8, false), mouthMat), fang);
    } else if (style === 'goatee') {
      // Warm calm mouth framed with sculpted mustache & chin goatee
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.10, 0.276, 0.512),
        new THREE.Vector3(0.0, 0.272, 0.532),
        new THREE.Vector3(0.10, 0.276, 0.512),
      ]);
      mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.014, 8, false), mouthMat));
      for (const dir of [-1, 1]) {
        const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.088, 5, 8), hairSolidMat);
        stache.position.set(dir * 0.056, 0.312, 0.534);
        stache.rotation.z = Math.PI * 0.5 + dir * -0.22;
        mouthGroup.add(stache);
      }
      const chinBeard = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), hairSolidMat), false, true);
      chinBeard.scale.set(0.86, 1.15, 0.56);
      chinBeard.position.set(0, 0.145, 0.468);
      mouthGroup.add(chinBeard);
    } else {
      // 'smile'
      const smileCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.115, 0.295, 0.50),
        new THREE.Vector3(-0.055, 0.258, 0.525),
        new THREE.Vector3(0.0, 0.248, 0.532),
        new THREE.Vector3(0.055, 0.258, 0.525),
        new THREE.Vector3(0.115, 0.295, 0.50),
      ]);
      mouthGroup.add(new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 14, 0.0155, 8, false), mouthMat));
    }
  }

  const hairGroup = new THREE.Group();
  hairGroup.name = 'baseHairGroup';
  headPivot.add(hairGroup);

  const headSlot = new THREE.Group();
  headSlot.name = 'headSlot';
  headSlot.position.set(0, 0.50, 0);
  headPivot.add(headSlot);

  group.userData.hairGroup = hairGroup;
  group.userData.baseHeight = 5.38;

  // ------------------------------------------------------------------
  // APPEARANCE CUSTOMIZATION
  // ------------------------------------------------------------------
  const appearance = { ...DEFAULT_APPEARANCE };
  const tmpColor = new THREE.Color();
  const garmentMats = { topMat, topTrimMat, innerShirtMat, leatherBeltMat, buckleMat, drawstringMat };
  const shoeMats = { bootMat, bootSoleMat, bootCuffMat, sneakerSoleMat, sneakerTrimMat, sandalSoleMat, laceMat, skinSolidMat, buckleMat };

  function applyGenderGeometry(gender) {
    const isFemale = gender === 'female';
    torsoMesh.geometry = isFemale ? bareTorsoGeoFemale : bareTorsoGeoMale;

    // Narrower sloped female shoulders (~0.83x) vs broad toned athletic male shoulders
    armL.shoulderPivot.position.set(isFemale ? 0.676 : 0.815, isFemale ? 0.42 : 0.45, 0);
    armR.shoulderPivot.position.set(isFemale ? -0.676 : -0.815, isFemale ? 0.42 : 0.45, 0);

    // Slender neck on female, athletic sturdy neck on male
    neckMesh.scale.set(isFemale ? 0.80 : 1.04, isFemale ? 1.04 : 1.0, isFemale ? 0.82 : 1.02);

    // Slender toned female arms (~0.80x radius) vs sculpted toned male arms
    armL.upperArm.geometry = isFemale ? armUpperFemale : armUpperMale;
    armR.upperArm.geometry = isFemale ? armUpperFemale : armUpperMale;
    armL.forearm.geometry = isFemale ? forearmFemale : forearmMale;
    armR.forearm.geometry = isFemale ? forearmFemale : forearmMale;
    armL.deltoid.scale.set(isFemale ? 0.80 : 1.04, isFemale ? 0.84 : 1.06, isFemale ? 0.78 : 0.96);
    armR.deltoid.scale.set(isFemale ? 0.80 : 1.04, isFemale ? 0.84 : 1.06, isFemale ? 0.78 : 0.96);
    armL.elbowCap.scale.setScalar(isFemale ? 0.80 : 1.02);
    armR.elbowCap.scale.setScalar(isFemale ? 0.80 : 1.02);
    armL.hand.scale.set(isFemale ? 0.84 : 1.0, isFemale ? 0.92 : 1.0, isFemale ? 0.86 : 1.0);
    armR.hand.scale.set(isFemale ? 0.84 : 1.0, isFemale ? 0.92 : 1.0, isFemale ? 0.86 : 1.0);

    // Rounded female hip flare (~1.09x) vs lean athletic male pelvis — clears back hip/glute curve cleanly
    pelvisMesh.scale.set(isFemale ? 1.11 : 1.03, isFemale ? 0.59 : 0.56, isFemale ? 0.86 : 0.77);
    pelvisMesh.position.z = isFemale ? -0.026 : 0.0;
    waistWrap.scale.set(isFemale ? 1.03 : 0.94, 1.0, isFemale ? 0.82 : 0.70);
    waistWrap.position.z = isFemale ? -0.022 : 0.0;
    waistband.scale.set(isFemale ? 1.01 : 0.93, 1.0, isFemale ? 0.81 : 0.70);
    waistband.position.z = isFemale ? -0.022 : 0.0;
    wBelt.scale.set(isFemale ? 1.01 : 0.93, 1.0, isFemale ? 0.81 : 0.70);
    wBelt.position.z = isFemale ? -0.022 : 0.0;
    wBuckle.position.z = isFemale ? 0.525 : 0.465;

    // Sleek tapered female thighs/calves vs athletic male legs
    for (const leg of [legL, legR]) {
      leg.hipPivot.position.x = leg.sideSign * (isFemale ? 0.356 : 0.350);
      leg.calfMesh.geometry = isFemale ? calfGeoFemale : calfGeoMale;
      const tScale = isFemale ? 0.89 : 1.02;
      leg.lowerThigh.scale.set(tScale, 1.0, tScale);
      leg.skirtUpperThigh.scale.set(isFemale ? 0.94 : 1.02, 1.0, isFemale ? 0.96 : 1.0);
      leg.kneeCap.scale.setScalar(isFemale ? 0.86 : 1.0);
      leg.sockCuff.scale.setScalar(isFemale ? 0.84 : 1.02);
    }
  }

  function applyFaceShape(shape) {
    const isFemale = appearance.gender === 'female';
    const key = `${shape}_${isFemale ? 'f' : 'm'}`;
    if (!headGeoCache[key]) {
      headGeoCache[key] = buildSculptedHeadGeometry(THREE, shape, isFemale);
    }
    headMesh.geometry = headGeoCache[key];
    const fp = FACE_PARAMS[shape] || FACE_PARAMS.oval;
    const earX = fp.w * (isFemale ? 0.545 : 0.572);
    for (const e of earMeshes) {
      e.mesh.position.x = e.side * earX;
    }
  }

  function applyEyeStyle(style) {
    const isFemale = appearance.gender === 'female';
    clearGroup(faceOverlayGroup);

    if (style === 'cyber') {
      // Sleek curved futuristic emissive cyber visor spanning across eyes
      const visorGeo = new THREE.CylinderGeometry(0.568, 0.568, 0.19, 28, 1, true, -0.78, 1.56);
      const vMat = trackExtraMat(faceOverlayGroup, cyberVisorMat.clone());
      vMat.side = THREE.DoubleSide;
      const visor = new THREE.Mesh(visorGeo, vMat);
      visor.position.set(0, 0.515, 0.015);
      faceOverlayGroup.add(visor);
      const frameTop = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.018, 6, 26, 1.56), lashMat);
      frameTop.rotation.x = Math.PI / 2;
      frameTop.rotation.z = Math.PI * 0.5 - 0.78;
      frameTop.position.set(0, 0.61, 0.015);
      faceOverlayGroup.add(frameTop);
    } else if (style === 'scar') {
      // Crisp sculpted diagonal battle scar across left eye (+X)
      const scar = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.34, 4, 8), scarMat);
      scar.position.set(0.24, 0.505, 0.518);
      scar.rotation.z = 0.18;
      scar.rotation.x = 0.12;
      faceOverlayGroup.add(scar);
    }

    for (const e of eyeGroups) {
      const isHappy = style === 'happy';
      const isCyber = style === 'cyber';
      e.eyeGroup.visible = !isCyber;
      e.openEyeParts.visible = !isHappy && !isCyber;
      e.happyArc.visible = isHappy && !isCyber;
      e.wingLash.visible = !isHappy && !isCyber && (isFemale || style === 'lashed');
      e.lowLash.visible = !isHappy && !isCyber && style === 'lashed';
      e.starGroup.visible = !isHappy && !isCyber && style === 'starry';

      e.eyeGroup.rotation.z = 0;
      e.iris.scale.set(1.0, 1.0, 1.0);
      e.glintTiny.scale.set(1.0, 1.0, 1.0);

      if (style === 'anime') {
        e.eyeGroup.scale.set(1.16, 1.28, 1.0);
        e.iris.scale.set(1.14, 1.18, 1.0);
        e.glintTiny.scale.set(1.4, 1.4, 1.0);
      } else if (style === 'almond') {
        e.eyeGroup.scale.set(1.12, 0.88, 1.0);
        e.eyeGroup.rotation.z = e.side * 0.08;
      } else if (style === 'hunter') {
        e.eyeGroup.scale.set(1.16, 0.68, 1.0);
        e.iris.scale.set(0.92, 0.90, 1.0);
        e.eyeGroup.rotation.z = -e.side * 0.18;
      } else if (style === 'cool') {
        e.eyeGroup.scale.set(1.12, 0.72, 1.0);
        e.iris.scale.set(0.95, 0.92, 1.0);
        e.glintTiny.scale.set(0.85, 0.85, 1.0);
        e.eyeGroup.rotation.z = -e.side * 0.14;
      } else if (style === 'lashed') {
        e.eyeGroup.scale.set(1.06, 1.12, 1.0);
      } else if (style === 'starry') {
        e.eyeGroup.scale.set(1.14, 1.22, 1.0);
        e.iris.scale.set(1.12, 1.16, 1.0);
      } else if (style === 'scar') {
        e.eyeGroup.scale.set(1.04, 0.90, 1.0);
        e.eyeGroup.rotation.z = -e.side * 0.10;
      } else {
        e.eyeGroup.scale.set(1.0, 1.0, 1.0);
      }
    }

    for (const b of browMeshes) {
      if (style === 'hunter') {
        b.mesh.position.y = 0.635;
        b.mesh.rotation.z = -b.side * 0.28;
      } else if (style === 'cool' || style === 'scar') {
        b.mesh.position.y = 0.66;
        b.mesh.rotation.z = -b.side * 0.20;
      } else if (style === 'happy' || style === 'anime' || style === 'starry') {
        b.mesh.position.y = 0.72;
        b.mesh.rotation.z = -b.side * 0.05;
      } else {
        b.mesh.position.y = 0.69;
        b.mesh.rotation.z = -b.side * 0.09;
      }
    }
    blushMat.opacity = style === 'happy' || style === 'anime' || style === 'starry' ? 0.34 : isFemale ? 0.28 : 0.18;
  }

  function applyBottomStyle(style) {
    const isFemale = appearance.gender === 'female';
    const isShort = style === 'shorts' || style === 'beach_shorts';
    const isSkirt = style === 'mini_skirt' || style === 'pleated_skirt' || style === 'long_skirt';
    const isFull = !isShort && !isSkirt;

    clearGroup(skirtGroup);
    for (const leg of [legL, legR]) {
      clearGroup(leg.thighExtraGroup);
      clearGroup(leg.calfExtraGroup);
    }

    shortsDetails.visible = style === 'shorts' || style === 'beach_shorts' || style === 'joggers';
    waistBeltGroup.visible = style === 'slacks' || style === 'cargo' || style === 'leather_pants' || style === 'armor_greaves' || style === 'hakama';
    hipTassets.visible = style === 'armor_greaves';
    skirtGroup.visible = isSkirt;

    const legMat = style === 'leather_pants' ? leatherPantsMat : shortsMat;
    pelvisMesh.material = legMat;
    waistWrap.material = legMat;

    if (isSkirt) {
      const topRx = isFemale ? 0.655 : 0.635;
      const topRz = isFemale ? 0.495 : 0.465;
      let yBot = -0.58;
      let botRx = 0.96;
      let botRz = 0.78;
      let pleats = 12;
      let amp = 0.055;
      if (style === 'mini_skirt') {
        yBot = -0.28;
        botRx = 0.80;
        botRz = 0.63;
        pleats = 10;
        amp = 0.025;
      } else if (style === 'long_skirt') {
        yBot = -1.36;
        botRx = 1.06;
        botRz = 0.86;
        pleats = 14;
        amp = 0.068;
      }
      skirtGroup.add(setShadowFlags(new THREE.Mesh(
        buildSkirtGeometry(THREE, 0.25, yBot, topRx, topRz, botRx, botRz, pleats, amp),
        shortsMat
      )));
      const skirtHemGeo = new THREE.TorusGeometry(botRx, 0.032, 8, 38);
      skirtHemGeo.rotateX(Math.PI / 2);
      skirtHemGeo.scale(1.0, 1.0, botRz / botRx);
      const skirtHem = setShadowFlags(new THREE.Mesh(skirtHemGeo, shortsTrimMat));
      skirtHem.position.set(0, yBot + 0.015, 0);
      skirtGroup.add(skirtHem);
    }

    const rT = isFemale ? 0.91 : 1.02;
    const rC = isFemale ? 0.88 : 1.02;
    for (const leg of [legL, legR]) {
      const s = leg.sideSign;
      leg.shortsLeg.visible = isShort;
      leg.shortsLeg.material = legMat;
      leg.shortsLeg.scale.set(style === 'beach_shorts' ? rT * 1.12 : rT, style === 'beach_shorts' ? 1.06 : 1.0, style === 'beach_shorts' ? rT * 1.12 : rT);
      leg.hem.visible = isShort;
      leg.hem.scale.setScalar(style === 'beach_shorts' ? rT * 1.12 : rT);
      leg.lowerThigh.visible = isShort;
      leg.shortsCap.visible = true;
      leg.shortsCap.material = legMat;
      leg.skirtUpperThigh.visible = isSkirt;

      leg.pantsThigh.visible = isFull;
      leg.pantsThigh.material = legMat;
      leg.pantsKneeCap.visible = isFull;
      leg.pantsKneeCap.material = legMat;
      leg.pantsCalfGroup.visible = isFull;
      leg.pantsCalfMesh.material = legMat;

      const wideScale = style === 'hakama' ? 1.48 : style === 'cargo' ? 1.08 : style === 'joggers' ? 1.06 : style === 'slacks' ? 1.02 : 1.0;
      leg.pantsThigh.scale.set(rT * wideScale, 1.0, rT * (style === 'hakama' ? 1.38 : wideScale));
      leg.pantsKneeCap.scale.set(rT * (style === 'hakama' ? 1.28 : wideScale), 1.0, rT * (style === 'hakama' ? 1.28 : wideScale));
      leg.pantsCalfMesh.scale.set(rC * (style === 'hakama' ? 1.68 : style === 'joggers' ? 1.08 : wideScale), 1.0, rC * (style === 'hakama' ? 1.48 : wideScale));
      leg.pantsCuff.scale.set(rC * (style === 'hakama' ? 1.65 : style === 'joggers' ? 0.88 : wideScale), 1.0, rC * (style === 'hakama' ? 1.45 : wideScale));
      leg.pantsCuff.visible = style !== 'armor_greaves';

      if (style === 'beach_shorts') {
        const stripe = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.34), innerShirtMat), false, true);
        stripe.position.set(s * 0.33 * rT * 1.12, -0.36, 0.0);
        leg.thighExtraGroup.add(stripe);
      } else if (style === 'cargo') {
        const pocket = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.30), shortsTrimMat));
        pocket.position.set(s * 0.34 * rT, -0.46, 0.02);
        const flap = setShadowFlags(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.32), shortsMat));
        flap.position.set(s * 0.35 * rT, -0.28, 0.02);
        leg.thighExtraGroup.add(pocket, flap);
      } else if (style === 'slacks') {
        // Subtle crisp front center trouser crease strip
        const crease = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.72, 0.025), shortsTrimMat);
        crease.position.set(0, -0.38, 0.205 * rC);
        leg.calfExtraGroup.add(crease);
      } else if (style === 'leather_pants') {
        // Glossy metallic biker knee ribs
        const strap = new THREE.Mesh(new THREE.TorusGeometry(0.258 * rT, 0.018, 6, 18), buckleMat);
        strap.rotation.x = Math.PI / 2;
        strap.position.set(0, -0.92, 0);
        leg.thighExtraGroup.add(strap);
      } else if (style === 'armor_greaves') {
        // Sculpted steel thigh guard, knee cop & shin greave plates!
        const thighPlate = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.32 * rT, 0.26 * rT, 0.56, 14, 1, false, -1.1, 2.2), greaveSteelMat));
        thighPlate.position.set(0, -0.46, 0.04);
        leg.thighExtraGroup.add(thighPlate);

        const kneeCop = setShadowFlags(new THREE.Mesh(new THREE.SphereGeometry(0.25 * rT, 14, 10), greaveSteelMat));
        kneeCop.scale.set(0.95, 1.15, 0.90);
        kneeCop.position.set(0, -0.98, 0.08);
        leg.thighExtraGroup.add(kneeCop);

        const shinPlate = setShadowFlags(new THREE.Mesh(new THREE.CylinderGeometry(0.25 * rC, 0.20 * rC, 0.66, 14, 1, false, -1.1, 2.2), greaveSteelMat));
        shinPlate.position.set(0, -0.38, 0.04);
        const rim = setShadowFlags(new THREE.Mesh(new THREE.TorusGeometry(0.24 * rC, 0.025, 6, 18), buckleMat));
        rim.rotation.x = Math.PI / 2;
        rim.position.set(0, -0.06, 0.01);
        leg.calfExtraGroup.add(shinPlate, rim);
      }

      leg.sockCuff.visible = !isFull && appearance.shoeStyle !== 'sandals' && appearance.shoeStyle !== 'barefoot' && appearance.shoeStyle !== 'tall_boots';
    }
  }

  function applyShoeStyle(style) {
    const isFemale = appearance.gender === 'female';
    const isFull = !['shorts', 'beach_shorts', 'mini_skirt', 'pleated_skirt', 'long_skirt'].includes(appearance.bottomStyle);
    for (const leg of [legL, legR]) {
      clearGroup(leg.shoeContainer);
      leg.shoeContainer.add(buildShoeGroup(THREE, style, isFemale, shoeMats));
      leg.sockCuff.visible = !isFull && style !== 'sandals' && style !== 'barefoot' && style !== 'tall_boots';
    }
  }

  function rebuildTopAndSleeves() {
    const isFemale = appearance.gender === 'female';
    populateTopGarment(THREE, topGarmentGroup, appearance.topStyle, isFemale, garmentMats);
    populateArmSleeves(THREE, armL, 1, appearance.topStyle, isFemale, garmentMats);
    populateArmSleeves(THREE, armR, -1, appearance.topStyle, isFemale, garmentMats);
  }

  function setAppearance(opts = {}, forceAll = false) {
    if (!opts) return;

    const prevGender = appearance.gender;
    const prevFace = appearance.faceShape;
    const prevEyeStyle = appearance.eyeStyle;
    const prevNose = appearance.noseStyle;
    const prevMouth = appearance.mouthStyle;
    const prevHairStyle = appearance.hairStyle;
    const prevTopStyle = appearance.topStyle;
    const prevBottomStyle = appearance.bottomStyle;
    const prevShoeStyle = appearance.shoeStyle;

    // Gentle legacy alias compatibility
    const mappedMouth = opts.mouthStyle === 'cool' ? 'smirk' : opts.mouthStyle;
    const mappedBottom = opts.bottomStyle === 'skirt' ? 'pleated_skirt' : opts.bottomStyle;

    if (opts.gender !== undefined && VALID_GENDERS.has(opts.gender)) appearance.gender = opts.gender;
    if (opts.faceShape !== undefined && VALID_FACE_SHAPES.has(opts.faceShape)) appearance.faceShape = opts.faceShape;
    if (opts.eyeStyle !== undefined && VALID_EYE_STYLES.has(opts.eyeStyle)) appearance.eyeStyle = opts.eyeStyle;
    if (opts.noseStyle !== undefined && VALID_NOSE_STYLES.has(opts.noseStyle)) appearance.noseStyle = opts.noseStyle;
    if (mappedMouth !== undefined && VALID_MOUTH_STYLES.has(mappedMouth)) appearance.mouthStyle = mappedMouth;
    if (opts.hairStyle !== undefined && VALID_HAIR_STYLES.has(opts.hairStyle)) appearance.hairStyle = opts.hairStyle;
    if (opts.topStyle !== undefined && VALID_TOP_STYLES.has(opts.topStyle)) appearance.topStyle = opts.topStyle;
    if (mappedBottom !== undefined && VALID_BOTTOM_STYLES.has(mappedBottom)) appearance.bottomStyle = mappedBottom;
    if (opts.shoeStyle !== undefined && VALID_SHOE_STYLES.has(opts.shoeStyle)) appearance.shoeStyle = opts.shoeStyle;

    if (opts.skinColor !== undefined) {
      appearance.skinColor = opts.skinColor;
      tmpColor.set(opts.skinColor);
      skinMat.color.copy(tmpColor);
      skinSolidMat.color.copy(tmpColor);
      mouthMat.color.copy(tmpColor).lerp(new THREE.Color(0x7a3f34), 0.62);
      blushMat.color.copy(tmpColor).lerp(new THREE.Color(0xe87b6f), 0.55);
    }

    if (opts.hairColor !== undefined) {
      appearance.hairColor = opts.hairColor;
      tmpColor.set(opts.hairColor);
      hairMat.color.copy(tmpColor);
      hairSolidMat.color.copy(tmpColor);
      browMat.color.copy(tmpColor).multiplyScalar(0.70);
    }

    if (opts.topColor !== undefined) {
      appearance.topColor = opts.topColor;
      tmpColor.set(opts.topColor);
      topMat.color.copy(tmpColor);
      topTrimMat.color.copy(tmpColor).multiplyScalar(0.76);
      // Sync cloned outer shells (jacket, blazer, trench, kimono, cyber_jacket)
      if (topGarmentGroup.userData.extraMats) {
        for (const em of topGarmentGroup.userData.extraMats) {
          if (em && em.color && !em.emissiveIntensity) {
            em.color.copy(tmpColor);
          }
        }
      }
      hairTieMat.color.copy(tmpColor).lerp(new THREE.Color(0xff99a8), 0.35);
    }

    const nextBottomColor = opts.bottomColor !== undefined ? opts.bottomColor : opts.shortsColor;
    if (nextBottomColor !== undefined) {
      appearance.bottomColor = nextBottomColor;
      tmpColor.set(nextBottomColor);
      shortsMat.color.copy(tmpColor);
      shortsTrimMat.color.copy(tmpColor).multiplyScalar(0.78);
      leatherPantsMat.color.copy(tmpColor).multiplyScalar(0.86);
      greaveSteelMat.color.copy(tmpColor).lerp(new THREE.Color(0xcad2db), 0.48);
    }

    const nextShoeColor = opts.shoeColor !== undefined ? opts.shoeColor : opts.bootColor;
    if (nextShoeColor !== undefined) {
      appearance.shoeColor = nextShoeColor;
      tmpColor.set(nextShoeColor);
      bootMat.color.copy(tmpColor);
      bootSoleMat.color.copy(tmpColor).multiplyScalar(0.45);
      bootCuffMat.color.copy(tmpColor).lerp(new THREE.Color(0xcfa87e), 0.28);
    }

    if (opts.eyeColor !== undefined) {
      appearance.eyeColor = opts.eyeColor;
      irisMat.color.set(opts.eyeColor);
    }

    const genderChanged = prevGender !== appearance.gender;
    if (forceAll || genderChanged) applyGenderGeometry(appearance.gender);
    if (forceAll || prevFace !== appearance.faceShape || genderChanged) applyFaceShape(appearance.faceShape);
    if (forceAll || prevEyeStyle !== appearance.eyeStyle || genderChanged) applyEyeStyle(appearance.eyeStyle);
    if (forceAll || prevNose !== appearance.noseStyle) rebuildNose(appearance.noseStyle);
    if (forceAll || prevMouth !== appearance.mouthStyle) rebuildMouth(appearance.mouthStyle);
    if (forceAll || prevHairStyle !== appearance.hairStyle) {
      populateHairStyle(THREE, hairGroup, appearance.hairStyle, hairMat, hairSolidMat, hairTieMat);
    }
    if (forceAll || prevTopStyle !== appearance.topStyle || genderChanged) {
      rebuildTopAndSleeves();
    }
    if (forceAll || prevBottomStyle !== appearance.bottomStyle || genderChanged) applyBottomStyle(appearance.bottomStyle);
    if (forceAll || prevShoeStyle !== appearance.shoeStyle || genderChanged) applyShoeStyle(appearance.shoeStyle);
  }

  function getAppearance() {
    return { ...appearance };
  }

  setAppearance(DEFAULT_APPEARANCE, true);

  // ------------------------------------------------------------------
  // ANIMATION STATE MACHINE
  // ------------------------------------------------------------------
  let gaitPhase = 0;
  let walkBlend = 0;
  let sitBlend = 0;
  let boatBlend = 0;
  let swimBlend = 0;
  let djBlend = 0;
  let rowBlend = 0;
  let actionBlend = 0;
  let activeActionType = null;
  let activeActionDuration = ACTION_DURATIONS.sword;
  let blinkCountdown = 2.6;
  let blinkTime = -1;
  let doubleBlinkQueued = false;

  const pose = {
    pelvisY: BASE_PELVIS_Y, pelvisX: 0, pelvisRotX: 0, pelvisRotY: 0, pelvisRotZ: 0,
    spineRotX: 0, spineRotY: 0, spineRotZ: 0,
    torsoScaleX: 1, torsoScaleY: 1, torsoScaleZ: 1, chestY: BASE_CHEST_Y,
    headRotX: 0, headRotY: 0, headRotZ: 0,
    hipLX: 0, hipLZ: 0.02, kneeLX: 0, ankleLX: 0,
    hipRX: 0, hipRZ: -0.02, kneeRX: 0, ankleRX: 0,
    shoulderLX: 0, shoulderLY: 0, shoulderLZ: 0.14, elbowLX: -0.22, wristLX: 0,
    shoulderRX: 0, shoulderRY: 0, shoulderRZ: -0.14, elbowRX: -0.22, wristRX: 0,
  };

  function update(time = 0, dt = 0.016, state = {}) {
    const safeDt = clamp(Number.isFinite(dt) ? dt : 0.016, 0, 0.1);
    const moving = Boolean(state && state.moving);
    const sitting = Boolean(state && state.sitting);
    const inBoat = Boolean(state && state.inBoat);
    const swimming = Boolean(state && state.swimming);
    const djing = Boolean(state && state.djing);
    const rowing = Boolean(state && state.rowing);
    const speedRatio = clamp(state && Number.isFinite(state.speedRatio) ? state.speedRatio : 1.0, 0, 1.8);
    const actionType = state && state.actionType ? state.actionType : null;
    const actionTimer = state && Number.isFinite(state.actionTimer) ? state.actionTimer : 0;

    const targetSwim = swimming ? 1 : 0;
    const targetDj = djing && !swimming && !inBoat && !rowing ? 1 : 0;
    const targetRow = rowing && !swimming ? 1 : 0;
    const targetBoat = (inBoat || rowing) && !swimming ? 1 : 0;
    const targetSit = sitting && !inBoat && !rowing && !swimming ? 1 : 0;
    const targetWalk = moving && !sitting && !inBoat && !rowing && !swimming && !djing ? 1 : 0;

    swimBlend = damp(swimBlend, targetSwim, 7, safeDt);
    djBlend = damp(djBlend, targetDj, 8, safeDt);
    rowBlend = damp(rowBlend, targetRow, 8, safeDt);
    walkBlend = damp(walkBlend, targetWalk, 10, safeDt);
    sitBlend = damp(sitBlend, targetSit, 8, safeDt);
    boatBlend = damp(boatBlend, targetBoat, 8, safeDt);

    const gaitFreq = lerp(7.8, 12.6, clamp((speedRatio - 0.5) / 1.0, 0, 1));
    if (walkBlend > 0.01) {
      gaitPhase += safeDt * gaitFreq * lerp(0.55, 1.0, clamp(speedRatio, 0.2, 1.3));
    }

    let actionU = 0;
    const actionActive = Boolean(actionType && actionTimer > 0 && ACTION_DURATIONS[actionType]);
    if (actionActive) {
      if (actionType !== activeActionType) {
        activeActionType = actionType;
        activeActionDuration = Math.max(ACTION_DURATIONS[actionType], actionTimer);
      } else if (actionTimer > activeActionDuration) {
        activeActionDuration = actionTimer;
      }
      actionU = clamp(1 - actionTimer / Math.max(0.08, activeActionDuration), 0, 1);
      actionBlend = damp(actionBlend, 1, 22, safeDt);
    } else {
      actionBlend = damp(actionBlend, 0, 14, safeDt);
      if (actionBlend < 0.02) activeActionType = null;
    }

    // Blinking (skipped for happy arcs & cyber visor)
    if (appearance.eyeStyle === 'happy' || appearance.eyeStyle === 'cyber') {
      for (let i = 0; i < eyelids.length; i++) eyelids[i].visible = false;
    } else if (blinkTime >= 0) {
      blinkTime += safeDt;
      const blinkDur = 0.19;
      let lidClose = 0;
      if (blinkTime < 0.07) {
        lidClose = smoothstep(0.0, 0.07, blinkTime);
      } else if (blinkTime < 0.105) {
        lidClose = 1;
      } else if (blinkTime < blinkDur) {
        lidClose = 1 - smoothstep(0.105, blinkDur, blinkTime);
      } else {
        blinkTime = -1;
        if (doubleBlinkQueued) {
          doubleBlinkQueued = false;
          blinkCountdown = 0.14;
        } else {
          blinkCountdown = 3.1 + Math.abs(Math.sin(time * 1.73 + 0.5)) * 2.4;
          if (Math.sin(time * 3.17) > 0.82) doubleBlinkQueued = true;
        }
      }
      const visible = lidClose > 0.02;
      for (let i = 0; i < eyelids.length; i++) {
        eyelids[i].visible = visible;
        eyelids[i].scale.y = Math.max(0.01, lidClose * 1.04);
      }
    } else {
      blinkCountdown -= safeDt;
      if (blinkCountdown <= 0) blinkTime = 0;
    }

    // 1. IDLE BASE
    const breath = 0.5 + 0.5 * Math.sin(time * 2.15);
    const idleSway = Math.sin(time * 1.05);
    const headLookY = Math.sin(time * 0.58) * 0.11 + Math.sin(time * 0.27 + 1.1) * 0.06;
    const headLookX = Math.sin(time * 0.43 + 0.4) * 0.035;

    let pelvisY = BASE_PELVIS_Y + breath * 0.012;
    let pelvisX = idleSway * 0.024;
    let pelvisRotX = 0.0;
    let pelvisRotY = idleSway * 0.025;
    let pelvisRotZ = -idleSway * 0.016;

    let spineRotX = -0.015 * breath;
    let spineRotY = -idleSway * 0.022;
    let spineRotZ = idleSway * 0.012;
    let torsoScaleX = 1 + breath * 0.024;
    let torsoScaleY = 1 + breath * 0.012;
    let torsoScaleZ = 1 + breath * 0.034;
    let chestY = BASE_CHEST_Y + breath * 0.032;

    let headRotX = headLookX - breath * 0.016;
    let headRotY = headLookY;
    let headRotZ = Math.sin(time * 0.65) * 0.025;

    let hipLX = 0.0, hipLZ = 0.035, kneeLX = 0.03, ankleLX = -0.02;
    let hipRX = 0.0, hipRZ = -0.035, kneeRX = 0.03, ankleRX = -0.02;

    let shoulderLX = Math.sin(time * 1.8 + 0.4) * 0.032, shoulderLY = 0, shoulderLZ = 0.14 + breath * 0.028, elbowLX = -0.22 - breath * 0.03, wristLX = 0;
    let shoulderRX = -Math.sin(time * 1.8 + 0.4) * 0.028, shoulderRY = 0, shoulderRZ = -0.14 - breath * 0.028, elbowRX = -0.22 - breath * 0.03, wristRX = 0;

    // 2. WALKING / RUNNING
    if (walkBlend > 0.001) {
      const s = clamp(speedRatio, 0.25, 1.5);
      const stride = lerp(0.46, 0.84, clamp((s - 0.35) / 0.9, 0, 1));
      const maxKnee = lerp(0.62, 1.15, clamp((s - 0.35) / 0.9, 0, 1));
      const armSwing = lerp(0.48, 0.96, clamp((s - 0.35) / 0.9, 0, 1));
      const bobAmp = lerp(0.055, 0.135, clamp((s - 0.35) / 0.9, 0, 1));
      const twistAmp = lerp(0.085, 0.17, clamp((s - 0.35) / 0.9, 0, 1));

      const sinL = Math.sin(gaitPhase);
      const sinR = -sinL;
      const bob = (Math.abs(Math.sin(gaitPhase)) - 0.32) * bobAmp * 1.45;
      const wPelvisY = BASE_PELVIS_Y + bob;
      const wPelvisRotY = -sinL * twistAmp * 0.55;
      const wPelvisRotZ = sinL * 0.032;

      const wHipLX = -sinL * stride;
      const wHipRX = -sinR * stride;
      const liftL = Math.max(0, Math.sin(gaitPhase + 0.72));
      const liftR = Math.max(0, Math.sin(gaitPhase + Math.PI + 0.72));
      const wKneeLX = 0.06 + liftL * maxKnee;
      const wKneeRX = 0.06 + liftR * maxKnee;
      const wAnkleLX = Math.cos(gaitPhase) * 0.24 - liftL * 0.16;
      const wAnkleRX = -Math.cos(gaitPhase) * 0.24 - liftR * 0.16;

      const wShoulderLX = sinL * armSwing;
      const wShoulderRX = sinR * armSwing;
      const wElbowLX = -lerp(0.32, 0.72, clamp((s - 0.35) / 0.9, 0, 1)) - Math.max(0, -sinL) * 0.36;
      const wElbowRX = -lerp(0.32, 0.72, clamp((s - 0.35) / 0.9, 0, 1)) - Math.max(0, -sinR) * 0.36;

      const wSpineRotX = lerp(0.055, 0.16, clamp((s - 0.35) / 0.9, 0, 1));
      const wSpineRotY = sinL * twistAmp;
      const wSpineRotZ = -sinL * 0.025;
      const wHeadRotX = -wSpineRotX * 0.75 + Math.abs(sinL) * 0.025;
      const wHeadRotY = -wSpineRotY * 0.55;

      pelvisY = lerp(pelvisY, wPelvisY, walkBlend);
      pelvisX = lerp(pelvisX, sinL * 0.02, walkBlend);
      pelvisRotY = lerp(pelvisRotY, wPelvisRotY, walkBlend);
      pelvisRotZ = lerp(pelvisRotZ, wPelvisRotZ, walkBlend);
      spineRotX = lerp(spineRotX, wSpineRotX, walkBlend);
      spineRotY = lerp(spineRotY, wSpineRotY, walkBlend);
      spineRotZ = lerp(spineRotZ, wSpineRotZ, walkBlend);
      headRotX = lerp(headRotX, wHeadRotX, walkBlend);
      headRotY = lerp(headRotY, wHeadRotY, walkBlend);
      hipLX = lerp(hipLX, wHipLX, walkBlend);
      hipRX = lerp(hipRX, wHipRX, walkBlend);
      kneeLX = lerp(kneeLX, wKneeLX, walkBlend);
      kneeRX = lerp(kneeRX, wKneeRX, walkBlend);
      ankleLX = lerp(ankleLX, wAnkleLX, walkBlend);
      ankleRX = lerp(ankleRX, wAnkleRX, walkBlend);
      shoulderLX = lerp(shoulderLX, wShoulderLX, walkBlend);
      shoulderRX = lerp(shoulderRX, wShoulderRX, walkBlend);
      shoulderLZ = lerp(shoulderLZ, 0.16, walkBlend);
      shoulderRZ = lerp(shoulderRZ, -0.16, walkBlend);
      elbowLX = lerp(elbowLX, wElbowLX, walkBlend);
      elbowRX = lerp(elbowRX, wElbowRX, walkBlend);
    }

    // 3. SITTING
    if (sitBlend > 0.001) {
      const s = sitBlend;
      const sitGroove = Math.sin(time * 2.4) * 0.015;
      pelvisY = lerp(pelvisY, BASE_PELVIS_Y - 0.86, s);
      pelvisX = lerp(pelvisX, 0, s);
      pelvisRotX = lerp(pelvisRotX, -0.04, s);
      pelvisRotY = lerp(pelvisRotY, 0, s);
      pelvisRotZ = lerp(pelvisRotZ, 0, s);
      hipLX = lerp(hipLX, -1.48, s);
      hipRX = lerp(hipRX, -1.48, s);
      hipLZ = lerp(hipLZ, 0.09, s);
      hipRZ = lerp(hipRZ, -0.09, s);
      kneeLX = lerp(kneeLX, 1.44, s);
      kneeRX = lerp(kneeRX, 1.44, s);
      ankleLX = lerp(ankleLX, 0.04, s);
      ankleRX = lerp(ankleRX, 0.04, s);
      spineRotX = lerp(spineRotX, -0.06 + breath * 0.015, s);
      spineRotY = lerp(spineRotY, 0, s);
      spineRotZ = lerp(spineRotZ, sitGroove, s);
      headRotX = lerp(headRotX, -0.16 + Math.sin(time * 0.7) * 0.025, s);
      headRotY = lerp(headRotY, Math.sin(time * 0.5) * 0.08, s);
      shoulderLX = lerp(shoulderLX, -0.44, s);
      shoulderRX = lerp(shoulderRX, -0.44, s);
      shoulderLZ = lerp(shoulderLZ, -0.08, s);
      shoulderRZ = lerp(shoulderRZ, 0.08, s);
      elbowLX = lerp(elbowLX, -0.82, s);
      elbowRX = lerp(elbowRX, -0.82, s);
    }

    // 4. IN BOAT
    if (boatBlend > 0.001) {
      const b = boatBlend;
      const sway = Math.sin(time * 2.1);
      pelvisY = lerp(pelvisY, BASE_PELVIS_Y - 0.84, b);
      pelvisX = lerp(pelvisX, 0, b);
      pelvisRotX = lerp(pelvisRotX, 0.02, b);
      pelvisRotY = lerp(pelvisRotY, 0, b);
      pelvisRotZ = lerp(pelvisRotZ, -sway * 0.028, b);
      hipLX = lerp(hipLX, -1.42, b);
      hipRX = lerp(hipRX, -1.42, b);
      hipLZ = lerp(hipLZ, 0.16, b);
      hipRZ = lerp(hipRZ, -0.16, b);
      kneeLX = lerp(kneeLX, 1.36, b);
      kneeRX = lerp(kneeRX, 1.36, b);
      ankleLX = lerp(ankleLX, 0.06, b);
      ankleRX = lerp(ankleRX, 0.06, b);
      spineRotX = lerp(spineRotX, 0.04 + breath * 0.014, b);
      spineRotY = lerp(spineRotY, 0, b);
      spineRotZ = lerp(spineRotZ, sway * 0.032, b);
      headRotX = lerp(headRotX, -0.04, b);
      headRotY = lerp(headRotY, Math.sin(time * 0.55) * 0.10, b);
      shoulderLX = lerp(shoulderLX, -0.46, b);
      shoulderRX = lerp(shoulderRX, -0.46, b);
      shoulderLZ = lerp(shoulderLZ, 0.24, b);
      shoulderRZ = lerp(shoulderRZ, -0.24, b);
      elbowLX = lerp(elbowLX, -0.88, b);
      elbowRX = lerp(elbowRX, -0.88, b);
    }

    // 4B. ROWING
    if (rowBlend > 0.001) {
      const r = rowBlend;
      const stroke = Math.sin(time * 3.1);
      const lift = Math.max(0, Math.cos(time * 3.1));
      spineRotX = lerp(spineRotX, 0.06 - stroke * 0.22, r);
      headRotX = lerp(headRotX, stroke * 0.14 - 0.04, r);
      const reachArmX = lerp(-1.28, -0.44, (stroke + 1) * 0.5) - lift * 0.14;
      const reachElbowX = lerp(-0.18, -1.16, (stroke + 1) * 0.5);
      const reachZ = lerp(0.16, 0.34, (stroke + 1) * 0.5);
      shoulderLX = lerp(shoulderLX, reachArmX, r);
      shoulderRX = lerp(shoulderRX, reachArmX, r);
      shoulderLZ = lerp(shoulderLZ, reachZ, r);
      shoulderRZ = lerp(shoulderRZ, -reachZ, r);
      shoulderLY = lerp(shoulderLY, -0.14 * (1 - stroke) * 0.5, r);
      shoulderRY = lerp(shoulderRY, 0.14 * (1 - stroke) * 0.5, r);
      elbowLX = lerp(elbowLX, reachElbowX, r);
      elbowRX = lerp(elbowRX, reachElbowX, r);
      wristLX = lerp(wristLX, 0.18 * lift, r);
      wristRX = lerp(wristRX, 0.18 * lift, r);
    }

    // 4C. SWIMMING
    if (swimBlend > 0.001) {
      const w = swimBlend;
      const floatBob = Math.sin(time * 2.2);
      const paddle = Math.sin(time * 2.8);
      const flutter = Math.sin(time * 5.2);
      pelvisY = lerp(pelvisY, BASE_PELVIS_Y - 0.18 + floatBob * 0.09, w);
      pelvisRotX = lerp(pelvisRotX, 0.26 + Math.cos(time * 2.2) * 0.04, w);
      pelvisRotZ = lerp(pelvisRotZ, Math.sin(time * 1.4) * 0.06, w);
      spineRotX = lerp(spineRotX, 0.18, w);
      spineRotY = lerp(spineRotY, Math.sin(time * 1.4) * 0.08, w);
      headRotX = lerp(headRotX, -0.34 + floatBob * 0.04, w);
      headRotY = lerp(headRotY, Math.sin(time * 0.75) * 0.16, w);
      hipLX = lerp(hipLX, -0.22 + flutter * 0.30, w);
      hipRX = lerp(hipRX, -0.22 - flutter * 0.30, w);
      kneeLX = lerp(kneeLX, 0.36 + Math.max(0, -flutter) * 0.26, w);
      kneeRX = lerp(kneeRX, 0.36 + Math.max(0, flutter) * 0.26, w);
      ankleLX = lerp(ankleLX, 0.32, w);
      ankleRX = lerp(ankleRX, 0.32, w);
      shoulderLX = lerp(shoulderLX, -0.95 + paddle * 0.32, w);
      shoulderRX = lerp(shoulderRX, -0.95 + paddle * 0.32, w);
      shoulderLZ = lerp(shoulderLZ, 0.72 + Math.cos(time * 2.8) * 0.38, w);
      shoulderRZ = lerp(shoulderRZ, -0.72 - Math.cos(time * 2.8) * 0.38, w);
      elbowLX = lerp(elbowLX, -0.58 - Math.max(0, paddle) * 0.34, w);
      elbowRX = lerp(elbowRX, -0.58 - Math.max(0, paddle) * 0.34, w);
    }

    // 4D. DJING
    if (djBlend > 0.001) {
      const d = djBlend;
      const beat = Math.sin(time * 6.8);
      const bounce = Math.abs(Math.sin(time * 3.4));
      const groove = Math.sin(time * 3.4);
      pelvisY = lerp(pelvisY, BASE_PELVIS_Y - 0.06 - bounce * 0.10, d);
      pelvisRotZ = lerp(pelvisRotZ, groove * 0.045, d);
      kneeLX = lerp(kneeLX, 0.14 + bounce * 0.18, d);
      kneeRX = lerp(kneeRX, 0.14 + bounce * 0.18, d);
      hipLX = lerp(hipLX, -0.08 - bounce * 0.10, d);
      hipRX = lerp(hipRX, -0.08 - bounce * 0.10, d);
      spineRotX = lerp(spineRotX, 0.08 + bounce * 0.06, d);
      spineRotY = lerp(spineRotY, groove * 0.14, d);
      spineRotZ = lerp(spineRotZ, -groove * 0.05, d);
      headRotX = lerp(headRotX, 0.12 + beat * 0.20, d);
      headRotY = lerp(headRotY, groove * 0.18, d);
      headRotZ = lerp(headRotZ, -groove * 0.12, d);
      shoulderLX = lerp(shoulderLX, -1.35, d);
      shoulderLY = lerp(shoulderLY, 0.36, d);
      shoulderLZ = lerp(shoulderLZ, 0.18, d);
      elbowLX = lerp(elbowLX, -1.85, d);
      wristLX = lerp(wristLX, 0.20, d);
      shoulderRX = lerp(shoulderRX, -2.35 + beat * 0.28, d);
      shoulderRY = lerp(shoulderRY, 0.12 + groove * 0.18, d);
      shoulderRZ = lerp(shoulderRZ, -0.46 + groove * 0.12, d);
      elbowRX = lerp(elbowRX, -0.42 + beat * 0.22, d);
      wristRX = lerp(wristRX, Math.sin(time * 6.8) * 0.28, d);
    }

    // 5. ACTIONS
    if (actionBlend > 0.001 && activeActionType) {
      const a = actionBlend;
      if (activeActionType === 'sword') {
        let swingT;
        if (actionU < 0.26) swingT = -smoothstep(0.0, 0.26, actionU);
        else if (actionU < 0.62) {
          const k = (actionU - 0.26) / 0.36;
          swingT = lerp(-1, 1, 1 - Math.pow(1 - k, 3));
        } else swingT = lerp(1, 0, smoothstep(0.62, 1.0, actionU));
        const cSpineY = lerp(0.0, -0.42, swingT < 0 ? 0 : swingT) + (swingT < 0 ? -swingT * 0.34 : 0);
        const cSpineX = 0.08 + Math.max(0, swingT) * 0.12;
        const cShRX = lerp(-1.35, -1.05, (swingT + 1) * 0.5) - (swingT < 0 ? 0.55 * -swingT : 0);
        const cShRY = lerp(-0.92, 0.85, (swingT + 1) * 0.5);
        const cShRZ = lerp(-0.78, 0.28, (swingT + 1) * 0.5);
        const cElRX = lerp(-0.75, -0.22, Math.abs(swingT));
        const cWrRX = lerp(-0.25, 0.32, (swingT + 1) * 0.5);
        spineRotY = lerp(spineRotY, cSpineY, a);
        spineRotX = lerp(spineRotX, cSpineX, a);
        headRotY = lerp(headRotY, -cSpineY * 0.62, a);
        shoulderRX = lerp(shoulderRX, cShRX, a);
        shoulderRY = lerp(shoulderRY, cShRY, a);
        shoulderRZ = lerp(shoulderRZ, cShRZ, a);
        elbowRX = lerp(elbowRX, cElRX, a);
        wristRX = lerp(wristRX, cWrRX, a);
        shoulderLX = lerp(shoulderLX, 0.28, a);
        elbowLX = lerp(elbowLX, -0.68, a);
      } else if (activeActionType === 'pickaxe') {
        let chopT;
        if (actionU < 0.38) chopT = -smoothstep(0.0, 0.38, actionU);
        else if (actionU < 0.64) {
          const k = (actionU - 0.38) / 0.26;
          chopT = lerp(-1, 1, k * k);
        } else chopT = lerp(1, 0, smoothstep(0.64, 1.0, actionU));
        const raised = Math.max(0, -chopT);
        const struck = Math.max(0, chopT);
        spineRotX = lerp(spineRotX, -raised * 0.20 + struck * 0.34, a);
        spineRotY = lerp(spineRotY, raised * 0.14 - struck * 0.18, a);
        headRotX = lerp(headRotX, -raised * 0.12 + struck * 0.18, a);
        shoulderRX = lerp(shoulderRX, -1.15 - raised * 1.48 + struck * 0.72, a);
        shoulderRY = lerp(shoulderRY, -0.08, a);
        shoulderRZ = lerp(shoulderRZ, -0.18 + struck * 0.12, a);
        elbowRX = lerp(elbowRX, -0.58 + raised * 0.16 + struck * 0.28, a);
        wristRX = lerp(wristRX, -raised * 0.32 + struck * 0.35, a);
        shoulderLX = lerp(shoulderLX, -0.82 - raised * 1.15 + struck * 0.58, a * 0.78);
        shoulderLZ = lerp(shoulderLZ, -0.16, a * 0.78);
        elbowLX = lerp(elbowLX, -0.72, a * 0.78);
        if (!sitting && !inBoat) {
          pelvisY = lerp(pelvisY, BASE_PELVIS_Y - struck * 0.14, a * 0.7);
          kneeLX = lerp(kneeLX, 0.22 + struck * 0.28, a * 0.5);
          kneeRX = lerp(kneeRX, 0.18 + struck * 0.26, a * 0.5);
        }
      } else if (activeActionType === 'q_cast') {
        const pulse = actionU < 0.24 ? smoothstep(0.0, 0.24, actionU) : 1 - smoothstep(0.55, 1.0, actionU);
        const recoil = actionU > 0.24 && actionU < 0.58 ? Math.sin(((actionU - 0.24) / 0.34) * Math.PI) * 0.18 : 0;
        spineRotY = lerp(spineRotY, -0.44 * pulse, a);
        spineRotX = lerp(spineRotX, 0.10 * pulse, a);
        headRotY = lerp(headRotY, 0.42 * pulse, a);
        shoulderRX = lerp(shoulderRX, -Math.PI * 0.5 + recoil, a);
        shoulderRY = lerp(shoulderRY, 0.38 * pulse, a);
        shoulderRZ = lerp(shoulderRZ, -0.05, a);
        elbowRX = lerp(elbowRX, -0.08 - recoil * 0.8, a);
        wristRX = lerp(wristRX, -0.16, a);
        shoulderLX = lerp(shoulderLX, 0.42 * pulse, a);
        shoulderLZ = lerp(shoulderLZ, 0.38 * pulse, a);
        elbowLX = lerp(elbowLX, -0.48, a);
      }
    }

    const k = 20;
    pose.pelvisY = damp(pose.pelvisY, pelvisY, k, safeDt);
    pose.pelvisX = damp(pose.pelvisX, pelvisX, k, safeDt);
    pose.pelvisRotX = damp(pose.pelvisRotX, pelvisRotX, k, safeDt);
    pose.pelvisRotY = damp(pose.pelvisRotY, pelvisRotY, k, safeDt);
    pose.pelvisRotZ = damp(pose.pelvisRotZ, pelvisRotZ, k, safeDt);
    pose.spineRotX = damp(pose.spineRotX, spineRotX, k, safeDt);
    pose.spineRotY = damp(pose.spineRotY, spineRotY, k, safeDt);
    pose.spineRotZ = damp(pose.spineRotZ, spineRotZ, k, safeDt);
    pose.torsoScaleX = damp(pose.torsoScaleX, torsoScaleX, 14, safeDt);
    pose.torsoScaleY = damp(pose.torsoScaleY, torsoScaleY, 14, safeDt);
    pose.torsoScaleZ = damp(pose.torsoScaleZ, torsoScaleZ, 14, safeDt);
    pose.chestY = damp(pose.chestY, chestY, 14, safeDt);
    pose.headRotX = damp(pose.headRotX, headRotX, 14, safeDt);
    pose.headRotY = damp(pose.headRotY, headRotY, 14, safeDt);
    pose.headRotZ = damp(pose.headRotZ, headRotZ, 14, safeDt);
    pose.hipLX = damp(pose.hipLX, hipLX, k, safeDt);
    pose.hipLZ = damp(pose.hipLZ, hipLZ, k, safeDt);
    pose.kneeLX = damp(pose.kneeLX, kneeLX, k, safeDt);
    pose.ankleLX = damp(pose.ankleLX, ankleLX, k, safeDt);
    pose.hipRX = damp(pose.hipRX, hipRX, k, safeDt);
    pose.hipRZ = damp(pose.hipRZ, hipRZ, k, safeDt);
    pose.kneeRX = damp(pose.kneeRX, kneeRX, k, safeDt);
    pose.ankleRX = damp(pose.ankleRX, ankleRX, k, safeDt);
    pose.shoulderLX = damp(pose.shoulderLX, shoulderLX, k, safeDt);
    pose.shoulderLY = damp(pose.shoulderLY, shoulderLY, k, safeDt);
    pose.shoulderLZ = damp(pose.shoulderLZ, shoulderLZ, k, safeDt);
    pose.elbowLX = damp(pose.elbowLX, elbowLX, k, safeDt);
    pose.wristLX = damp(pose.wristLX, wristLX, k, safeDt);
    pose.shoulderRX = damp(pose.shoulderRX, shoulderRX, k, safeDt);
    pose.shoulderRY = damp(pose.shoulderRY, shoulderRY, k, safeDt);
    pose.shoulderRZ = damp(pose.shoulderRZ, shoulderRZ, k, safeDt);
    pose.elbowRX = damp(pose.elbowRX, elbowRX, k, safeDt);
    pose.wristRX = damp(pose.wristRX, wristRX, k, safeDt);

    pelvisGroup.position.set(pose.pelvisX, pose.pelvisY, 0);
    pelvisGroup.rotation.set(pose.pelvisRotX, pose.pelvisRotY, pose.pelvisRotZ);

    spinePivot.rotation.set(pose.spineRotX, pose.spineRotY, pose.spineRotZ);
    torsoMesh.scale.set(pose.torsoScaleX, pose.torsoScaleY, pose.torsoScaleZ);
    topGarmentGroup.scale.set(pose.torsoScaleX, pose.torsoScaleY, pose.torsoScaleZ);
    chestPivot.position.y = pose.chestY;

    if (skirtGroup.visible) {
      const hipAvg = Math.min(0, (pose.hipLX + pose.hipRX) * 0.5);
      const isLongSkirt = appearance.bottomStyle === 'long_skirt';
      skirtGroup.rotation.x = hipAvg * (isLongSkirt ? 0.52 : 0.36);
      const spread = 1 + Math.abs(pose.hipLX - pose.hipRX) * (isLongSkirt ? 0.24 : 0.18) + (sitBlend + boatBlend) * 0.14;
      skirtGroup.scale.set(1 + (sitBlend + boatBlend) * 0.08, isLongSkirt ? lerp(1, 0.72, sitBlend + boatBlend) : 1, spread);
    }

    headPivot.rotation.set(pose.headRotX, pose.headRotY, pose.headRotZ);

    legL.hipPivot.rotation.set(pose.hipLX, 0, pose.hipLZ);
    legL.kneePivot.rotation.set(pose.kneeLX, 0, 0);
    legL.anklePivot.rotation.set(pose.ankleLX, 0, 0);

    legR.hipPivot.rotation.set(pose.hipRX, 0, pose.hipRZ);
    legR.kneePivot.rotation.set(pose.kneeRX, 0, 0);
    legR.anklePivot.rotation.set(pose.ankleRX, 0, 0);

    armL.shoulderPivot.rotation.set(pose.shoulderLX, pose.shoulderLY, pose.shoulderLZ);
    armL.elbowPivot.rotation.set(pose.elbowLX, 0, 0);
    armL.wristPivot.rotation.set(pose.wristLX, 0, 0);

    armR.shoulderPivot.rotation.set(pose.shoulderRX, pose.shoulderRY, pose.shoulderRZ);
    armR.elbowPivot.rotation.set(pose.elbowRX, 0, 0);
    armR.wristPivot.rotation.set(pose.wristRX, 0, 0);

    const liftRatio = clamp((pose.pelvisY - BASE_PELVIS_Y) * 0.8, -0.2, 0.25);
    const sScale = 1 - liftRatio * 0.35 + (sitBlend + boatBlend) * 0.10;
    shadowDisc.scale.set(sScale, sScale, 1);
    shadowMat.opacity = (shadowTex ? 0.85 : 0.28) * clamp(1 - boatBlend * 0.45 - swimBlend * 0.9 - liftRatio * 0.4, 0.06, 1.0);
  }

  update(0, 0.016, {});

  return {
    group,
    slots: {
      torsoSlot,
      headSlot,
      legsSlot,
      handRightSlot: armR.handSlot,
      handLeftSlot: armL.handSlot,
    },
    setAppearance,
    getAppearance,
    update,
  };
}
