// 27-Stage Tiny Glade PBR, Atmospheric Scattering, Planar Reflection, Storm Lightning,
// Depth SSAO, Volumetric Fog, Aerial Perspective, Emissive Bloom & Filmic Color Grading Pipeline
import { WORLD_W, WORLD_H, PLAZA } from './config.js?v=3d13';

export function createRenderPipeline(THREE, renderer, scene, {
  sunLight,
  hemiLight,
  terrain,
  buildProceduralEnvMap,
} = {}) {
  // Quality & individual feature flags (all toggleable live from Settings / Admin Panel!)
  const settings = {
    quality: 'ultra',        // 'ultra' | 'balanced' | 'performance'
    breakdownStage: 0,       // 0 = Full 27-Stage Final, 1 = Piece-by-Piece Clay, 2 = Flat Base Color, 3 = Dirt & Wear
    ssao: true,
    bloom: true,
    planarReflection: true,
    caustics: true,
    volumetricFog: true,
    aerialPerspective: true,
    colorGrading: true,
    contrast: 1.07,
    gain: 1.03,
    bloomStrength: 0.42,
  };

  // ---------------------------------------------------------------------------
  // 1. Procedural PBR Environment Maps (Day / Sunset / Night) for Wet & Metallic Reflections
  // ---------------------------------------------------------------------------
  const envMaps = {
    day: buildProceduralEnvMap ? buildProceduralEnvMap(renderer, 'day') : null,
    sunset: buildProceduralEnvMap ? buildProceduralEnvMap(renderer, 'sunset') : null,
    night: buildProceduralEnvMap ? buildProceduralEnvMap(renderer, 'night') : null,
  };
  if (envMaps.day) scene.environment = envMaps.day;

  // ---------------------------------------------------------------------------
  // 2. Rayleigh + Mie Atmospheric Scattering Sky Dome & Storm Lightning Bolt (Items 7 & 14)
  // ---------------------------------------------------------------------------
  const skyUniforms = {
    uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.38).normalize() },
    uNight: { value: 0 },
    uSunset: { value: 0 },
    uStorm: { value: 0 },
    uLightning: { value: 0 },
    uTime: { value: 0 },
  };

  const skyGeo = new THREE.SphereGeometry(760, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform float uNight;
      uniform float uSunset;
      uniform float uStorm;
      uniform float uLightning;
      uniform float uTime;
      varying vec3 vWorldDir;

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.15, 1.0);
        float horizon = pow(1.0 - clamp(h, 0.0, 1.0), 3.0);

        // Rayleigh zenith-to-horizon scattering
        vec3 dayZenith  = vec3(0.30, 0.62, 0.88);
        vec3 dayHorizon = vec3(0.80, 0.91, 0.96);
        vec3 duskZenith = vec3(0.22, 0.20, 0.42);
        vec3 duskHoriz  = vec3(0.96, 0.62, 0.42);
        vec3 nightZen   = vec3(0.04, 0.07, 0.14);
        vec3 nightHoriz = vec3(0.10, 0.16, 0.28);
        vec3 stormZen   = vec3(0.22, 0.27, 0.33);
        vec3 stormHoriz = vec3(0.45, 0.52, 0.58);

        vec3 zen = mix(dayZenith, duskZenith, uSunset);
        zen = mix(zen, stormZen, uStorm * 0.85);
        zen = mix(zen, nightZen, uNight);

        vec3 hor = mix(dayHorizon, duskHoriz, uSunset);
        hor = mix(hor, stormHoriz, uStorm * 0.85);
        hor = mix(hor, nightHoriz, uNight);

        vec3 col = mix(zen, hor, horizon);

        // Mie forward solar corona scattering
        float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
        float mieHalo = pow(sunCos, 9.0) * 0.28 + pow(sunCos, 120.0) * 0.85;
        vec3 mieCol = mix(vec3(1.0, 0.95, 0.82), vec3(1.0, 0.55, 0.28), uSunset);
        mieCol = mix(mieCol, vec3(0.68, 0.82, 1.0), uNight);
        col += mieCol * mieHalo * (1.0 - uStorm * 0.78);

        // Storm cloud turbulence & dramatic sheet-lightning illumination
        if (uStorm > 0.01) {
          float cld = sin(dir.x * 7.0 + uTime * 0.15) * cos(dir.z * 6.0 - uTime * 0.12) * 0.5 + 0.5;
          col = mix(col, stormZen * (0.75 + 0.4 * cld), uStorm * 0.45 * smoothstep(0.02, 0.45, h));
        }
        col += vec3(0.75, 0.86, 1.0) * (uLightning * (0.45 + 0.55 * horizon));

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.name = 'atmospheric_scattering_skydome';
  skyDome.position.set(WORLD_W * 0.5, 0, WORLD_H * 0.5);
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -10;
  scene.add(skyDome);

  // Visible jagged 3D Storm Lightning Bolt in northern/coastal sky
  const boltMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const boltGroup = new THREE.Group();
  boltGroup.visible = false;
  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(1.4 - i * 0.14, 18), boltMat);
    seg.position.set((i % 2 === 0 ? 1 : -1) * (1.8 + i * 0.5), 88 - i * 14, 0);
    seg.rotation.z = (i % 2 === 0 ? 0.24 : -0.28);
    boltGroup.add(seg);
  }
  boltGroup.position.set(260, 0, -45);
  scene.add(boltGroup);

  let lightningFlash = 0.0;
  let nextLightningTimer = 5.5;
  function triggerLightning(x = 140 + Math.random() * 260, z = -42) {
    lightningFlash = 1.35;
    boltGroup.position.set(x, 0, z);
    boltGroup.visible = true;
  }

  // ---------------------------------------------------------------------------
  // 3. Quarter-Res Planar Water Reflection RenderTarget & Camera (Item 23)
  // ---------------------------------------------------------------------------
  let planarRT = new THREE.WebGLRenderTarget(320, 180, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
  });
  const reflectCam = new THREE.PerspectiveCamera(27, 16 / 9, 1.5, 860);
  const planarBias = new THREE.Matrix4().set(
    0.5, 0.0, 0.0, 0.5,
    0.0, 0.5, 0.0, 0.5,
    0.0, 0.0, 0.5, 0.5,
    0.0, 0.0, 0.0, 1.0
  );
  const planarMatrix = new THREE.Matrix4();
  const _camLook = new THREE.Vector3();
  const _camDir = new THREE.Vector3();
  let planarFrame = 0;

  function updatePlanarReflection(camera, isTown) {
    if (!terrain?.setPlanarReflection) return;
    const usePlanar = Boolean(
      isTown &&
      settings.planarReflection &&
      settings.quality !== 'performance' &&
      settings.breakdownStage === 0
    );
    if (!usePlanar) {
      terrain.setPlanarReflection(null, null, false);
      return;
    }
    planarFrame++;
    // Render planar reflection every 2nd frame for ultra-smooth 60 FPS!
    if ((planarFrame & 1) === 1 && planarRT.texture) {
      terrain.setPlanarReflection(planarRT.texture, planarMatrix, true);
      return;
    }

    const waterY = 0.0;
    camera.getWorldDirection(_camDir);
    _camLook.copy(camera.position).addScaledVector(_camDir, 120);

    reflectCam.fov = camera.fov;
    reflectCam.aspect = camera.aspect;
    reflectCam.near = camera.near;
    reflectCam.far = camera.far;
    reflectCam.position.set(camera.position.x, 2 * waterY - camera.position.y, camera.position.z);
    reflectCam.up.set(0, 1, 0);
    reflectCam.lookAt(_camLook.x, 2 * waterY - _camLook.y, _camLook.z);
    reflectCam.updateMatrixWorld(true);
    reflectCam.updateProjectionMatrix();

    planarMatrix.copy(planarBias)
      .multiply(reflectCam.projectionMatrix)
      .multiply(reflectCam.matrixWorldInverse);

    const oceanMesh = terrain.oceanMesh;
    const prevOceanVis = oceanMesh ? oceanMesh.visible : true;
    if (oceanMesh) oceanMesh.visible = false;

    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(planarRT);
    renderer.clear();
    renderer.render(scene, reflectCam);
    renderer.setRenderTarget(prevTarget);

    if (oceanMesh) oceanMesh.visible = prevOceanVis;
    terrain.setPlanarReflection(planarRT.texture, planarMatrix, true);
  }

  // ---------------------------------------------------------------------------
  // 4. Multi-Pass HDR Post-Processing: Depth SSAO + Volumetric Fog + Emissive Bloom + Color Grading
  // ---------------------------------------------------------------------------
  let postSupported = true;
  let sceneRT = null;
  let bloomRT_A = null;
  let bloomRT_B = null;

  function allocTargets(w, h) {
    const pw = Math.max(2, Math.floor(w));
    const ph = Math.max(2, Math.floor(h));
    const bw = Math.max(2, Math.floor(pw * 0.45));
    const bh = Math.max(2, Math.floor(ph * 0.45));

    try {
      sceneRT?.dispose();
      bloomRT_A?.dispose();
      bloomRT_B?.dispose();

      const depthTex = new THREE.DepthTexture(pw, ph);
      depthTex.type = THREE.UnsignedIntType;

      const rtType = THREE.HalfFloatType || THREE.UnsignedByteType;
      sceneRT = new THREE.WebGLRenderTarget(pw, ph, {
        type: rtType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthTexture: depthTex,
        depthBuffer: true,
      });
      bloomRT_A = new THREE.WebGLRenderTarget(bw, bh, {
        type: rtType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
      });
      bloomRT_B = new THREE.WebGLRenderTarget(bw, bh, {
        type: rtType,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        depthBuffer: false,
      });
    } catch (err) {
      console.warn('[RenderPipeline] Falling back to direct render:', err?.message || err);
      postSupported = false;
    }
  }

  const fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fsGeo = new THREE.PlaneGeometry(2, 2);

  // Bright-Pass + Separable Dual-Blur Shader for Emissive Bloom & Glow (Items 8, 18, 26)
  const bloomMat = new THREE.ShaderMaterial({
    uniforms: {
      tInput: { value: null },
      uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) },
      uDir: { value: new THREE.Vector2(1, 0) },
      uExtract: { value: 1.0 },
      uThreshold: { value: 0.86 },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tInput;
      uniform vec2 uTexel;
      uniform vec2 uDir;
      uniform float uExtract;
      uniform float uThreshold;
      varying vec2 vUv;

      vec3 extractBright(vec3 c) {
        float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float knee = smoothstep(uThreshold - 0.22, uThreshold + 0.38, lum);
        return c * knee;
      }

      void main() {
        vec2 off1 = uDir * uTexel * 1.3846;
        vec2 off2 = uDir * uTexel * 3.2308;
        vec3 c0 = texture2D(tInput, vUv).rgb;
        vec3 c1 = texture2D(tInput, vUv + off1).rgb + texture2D(tInput, vUv - off1).rgb;
        vec3 c2 = texture2D(tInput, vUv + off2).rgb + texture2D(tInput, vUv - off2).rgb;
        if (uExtract > 0.5) {
          c0 = extractBright(c0);
          c1 = extractBright(c1 * 0.5) * 2.0;
          c2 = extractBright(c2 * 0.5) * 2.0;
        }
        vec3 sum = c0 * 0.227027 + c1 * 0.316216 + c2 * 0.070270;
        gl_FragColor = vec4(sum, 1.0);
      }
    `,
  });
  const bloomScene = new THREE.Scene();
  bloomScene.add(new THREE.Mesh(fsGeo, bloomMat));

  // Final Mastering Composite: Depth SSAO + Aerial Perspective + Volumetric Fog + Emissive Bloom + Color Grading
  const compositeMat = new THREE.ShaderMaterial({
    uniforms: {
      tColor: { value: null },
      tDepth: { value: null },
      tBloom: { value: null },
      uTexel: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
      uNear: { value: 1.2 },
      uFar: { value: 960.0 },
      uInvViewProj: { value: new THREE.Matrix4() },
      uCamPos: { value: new THREE.Vector3() },
      uTime: { value: 0 },
      uSsaoStrength: { value: 0.38 },
      uBloomStrength: { value: 0.42 },
      uAerialStrength: { value: 0.34 },
      uVolFogStrength: { value: 0.26 },
      uAerialColor: { value: new THREE.Color(0xc5e3f2) },
      uContrast: { value: 1.07 },
      uGain: { value: 1.03 },
      uColorGrade: { value: 1.0 },
      uWarmth: { value: 0.0 },
      uNight: { value: 0.0 },
      uLightning: { value: 0.0 },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tColor;
      uniform sampler2D tDepth;
      uniform sampler2D tBloom;
      uniform vec2 uTexel;
      uniform float uNear;
      uniform float uFar;
      uniform mat4 uInvViewProj;
      uniform vec3 uCamPos;
      uniform float uTime;
      uniform float uSsaoStrength;
      uniform float uBloomStrength;
      uniform float uAerialStrength;
      uniform float uVolFogStrength;
      uniform vec3 uAerialColor;
      uniform float uContrast;
      uniform float uGain;
      uniform float uColorGrade;
      uniform float uWarmth;
      uniform float uNight;
      uniform float uLightning;
      varying vec2 vUv;

      float linearizeDepth(float d) {
        float z = d * 2.0 - 1.0;
        return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
      }

      vec3 reconstructWorldPos(vec2 uv, float depth) {
        vec4 clip = vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
        vec4 world = uInvViewProj * clip;
        return world.xyz / max(world.w, 0.00001);
      }

      void main() {
        vec3 col = texture2D(tColor, vUv).rgb;
        float rawDepth = texture2D(tDepth, vUv).x;
        bool isGeo = rawDepth < 0.9996;

        // 1. Screen-Space Ambient Occlusion (Item 13 — grounds buildings, fences, trees & characters!)
        if (isGeo && uSsaoStrength > 0.01) {
          float cLin = linearizeDepth(rawDepth);
          float occ = 0.0;
          float rad = clamp(4.2 / max(cLin * 0.015, 0.45), 1.2, 5.5);
          for (int i = 0; i < 8; i++) {
            float ang = float(i) * 0.785398 + fract(sin(dot(vUv, vec2(12.9898, 78.233))) * 43758.5453) * 0.6;
            vec2 off = vec2(cos(ang), sin(ang)) * uTexel * rad * (1.0 + float(i) * 0.22);
            float sLin = linearizeDepth(texture2D(tDepth, vUv + off).x);
            float diff = cLin - sLin;
            float rangeCheck = smoothstep(0.0, 1.0, 2.6 / (abs(diff) + 0.35));
            occ += (diff > 0.10 ? 1.0 : 0.0) * rangeCheck;
          }
          float ao = 1.0 - clamp((occ / 8.0) * uSsaoStrength * 1.45, 0.0, 0.52);
          col *= ao;
        }

        // 2. World-Space Aerial Perspective & Low-Lying Volumetric Valley Fog (Items 14, 15, 25)
        if (isGeo && (uAerialStrength > 0.01 || uVolFogStrength > 0.01)) {
          vec3 wp = reconstructWorldPos(vUv, rawDepth);
          float dist = length(wp - uCamPos);
          // Rayleigh distance aerial perspective over distant hills & alpine range
          float aerial = smoothstep(145.0, 460.0, dist) * uAerialStrength * 0.62;
          // Height-attenuated swirling volumetric valley mist hugging low ground/water (y < 14)
          float mistNoise = 0.5 + 0.5 * sin(wp.x * 0.032 + uTime * 0.24) * cos(wp.z * 0.028 - uTime * 0.18);
          float lowHeight = 1.0 - smoothstep(0.5, 14.0, wp.y);
          float volMist = lowHeight * smoothstep(75.0, 290.0, dist) * (0.65 + 0.35 * mistNoise) * uVolFogStrength * 0.55;
          col = mix(col, uAerialColor, clamp(aerial + volMist, 0.0, 0.72));
        }

        // 3. HDR Emissive Bloom & Soft Lantern/Neon/Sun Glow (Items 8, 18, 26)
        if (uBloomStrength > 0.005) {
          vec3 bloom = texture2D(tBloom, vUv).rgb;
          col += bloom * uBloomStrength;
        }

        // Storm lightning camera exposure flash
        col *= (1.0 + uLightning * 0.38);

        // 4. Gain, Contrast & Filmic Split-Tone Color Grading (Items 8, 27)
        col *= uGain;
        if (uColorGrade > 0.5) {
          float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
          // Cozy Tiny Glade split-toning: cool teal/azure shadows + golden sunlit highlights
          vec3 shadowTint = mix(vec3(0.95, 0.98, 1.04), vec3(0.90, 0.95, 1.08), uNight);
          vec3 highTint   = mix(vec3(1.04, 1.01, 0.95), vec3(1.09, 0.99, 0.89), clamp(uWarmth, 0.0, 1.0));
          col *= mix(shadowTint, highTint, smoothstep(0.08, 0.72, lum));
          // Soft S-curve contrast around mid-grey
          col = max(vec3(0.0), (col - 0.18) * uContrast + 0.18);
          // Subtle vibrance boost preserving natural skin & pastel tones
          float satBoost = 1.08;
          col = mix(vec3(dot(col, vec3(0.2126, 0.7152, 0.0722))), col, satBoost);
        }

        // Subtle optical lens vignette
        vec2 vigUv = vUv - 0.5;
        float vig = 1.0 - dot(vigUv, vigUv) * 0.24;
        col *= clamp(vig, 0.78, 1.0);

        gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const compositeScene = new THREE.Scene();
  compositeScene.add(new THREE.Mesh(fsGeo, compositeMat));

  const sizeVec = new THREE.Vector2();
  renderer.getSize(sizeVec);
  const dpr = renderer.getPixelRatio();
  allocTargets(sizeVec.x * dpr, sizeVec.y * dpr);

  function setSize(w, h) {
    const pr = renderer.getPixelRatio();
    allocTargets(w * pr, h * pr);
  }

  // ---------------------------------------------------------------------------
  // 5. Cinematic Catmull-Rom 3D Spline Camera Flyover Tour (Item 16)
  // ---------------------------------------------------------------------------
  const tourPosCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(260, 48, 224), // Plaza & Townhall vista
    new THREE.Vector3(368, 34, 304), // Harbor, Pier & Planar Sea Reflection
    new THREE.Vector3(228, 36, 298), // Diagonal Amfi DJ & Coastline
    new THREE.Vector3(114, 42, 312), // Tokyo Arcade, Halısaha & Dev Sinema
    new THREE.Vector3(58,  40, 148), // Hayvan Çiftliği, Silo & 50-Plot Farm
    new THREE.Vector3(166, 36, 96),  // Healing Waterfall Lagoon & Alpine Horizon
    new THREE.Vector3(388, 42, 148), // Market & Mechanic Garage
  ], true);

  const tourLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(260, 5, 118),
    new THREE.Vector3(326, 2, 248),
    new THREE.Vector3(218, 3, 254),
    new THREE.Vector3(112, 5, 242),
    new THREE.Vector3(38,  4, 128),
    new THREE.Vector3(166, 6, 32),
    new THREE.Vector3(410, 4, 110),
  ], true);

  let splineTourActive = false;
  let splineTourT = 0;
  const _tourP = new THREE.Vector3();
  const _tourL = new THREE.Vector3();

  function startSplineTour() {
    splineTourActive = true;
    splineTourT = 0;
  }
  function stopSplineTour() {
    splineTourActive = false;
  }

  // ---------------------------------------------------------------------------
  // 6. Per-Frame Update & Render Entry
  // ---------------------------------------------------------------------------
  const _sunDir = new THREE.Vector3(0.45, 0.72, 0.38).normalize();
  const _viewProj = new THREE.Matrix4();

  function update(time, dt, {
    camera,
    currentSceneName = 'town',
    weather = 'sunny',
    isNight = false,
    isSunset = false,
    isRain = false,
    isStorm = false,
  } = {}) {
    const safeDt = Math.min(0.1, Math.max(0.001, dt || 0.016));
    const isTown = currentSceneName === 'town';

    skyDome.visible = isTown && settings.breakdownStage === 0;
    if (sunLight) {
      _sunDir.copy(sunLight.position).sub(sunLight.target.position).normalize();
    }
    skyUniforms.uSunDir.value.copy(_sunDir);
    skyUniforms.uTime.value = time;

    const blend = 1.0 - Math.exp(-safeDt * 2.5);
    skyUniforms.uNight.value += ((isNight ? 1 : 0) - skyUniforms.uNight.value) * blend;
    skyUniforms.uSunset.value += ((isSunset ? 1 : 0) - skyUniforms.uSunset.value) * blend;
    skyUniforms.uStorm.value += ((isStorm ? 1 : 0) - skyUniforms.uStorm.value) * blend;

    // Select matching PMREM reflection environment map
    const targetEnv = settings.breakdownStage > 0
      ? null
      : (isNight ? envMaps.night : isSunset ? envMaps.sunset : envMaps.day);
    if (scene.environment !== targetEnv) scene.environment = targetEnv;

    // Stochastic Storm Lightning Flashes (Item 7)
    if (isStorm && isTown) {
      nextLightningTimer -= safeDt;
      if (nextLightningTimer <= 0) {
        triggerLightning();
        nextLightningTimer = 4.2 + Math.random() * 7.5;
      }
    }
    if (lightningFlash > 0.005) {
      lightningFlash = Math.max(0, lightningFlash - safeDt * 4.4);
      const pulse = lightningFlash * (0.65 + 0.35 * Math.sin(time * 54.0));
      skyUniforms.uLightning.value = pulse;
      boltMat.opacity = Math.min(0.95, pulse * 0.9);
      if (lightningFlash <= 0.02) boltGroup.visible = false;
    } else {
      skyUniforms.uLightning.value = 0;
      boltGroup.visible = false;
    }

    // Spline camera flyover override when active
    if (splineTourActive && camera && isTown) {
      splineTourT = (splineTourT + safeDt * 0.036) % 1.0;
      tourPosCurve.getPointAt(splineTourT, _tourP);
      tourLookCurve.getPointAt(splineTourT, _tourL);
      camera.position.copy(_tourP);
      camera.lookAt(_tourL);
    }

    if (terrain?.setCausticsEnabled) {
      terrain.setCausticsEnabled(Boolean(settings.caustics && settings.breakdownStage === 0));
    }

    return {
      sunDir: _sunDir,
      lightning: skyUniforms.uLightning.value,
      breakdownStage: settings.breakdownStage,
      isStorm,
    };
  }

  function render(camera, currentSceneName = 'town') {
    const isTown = currentSceneName === 'town';
    updatePlanarReflection(camera, isTown);

    const usePost = Boolean(
      postSupported &&
      sceneRT &&
      settings.quality !== 'performance' &&
      settings.breakdownStage === 0
    );
    if (!usePost) {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
      return;
    }

    // 1. Render main scene + hardware depth into HDR sceneRT
    renderer.setRenderTarget(sceneRT);
    renderer.clear();
    renderer.render(scene, camera);

    // 2. Half-Res Emissive Bloom Extract + Horizontal/Vertical Blur
    const doBloom = Boolean(settings.bloom && settings.bloomStrength > 0.005);
    if (doBloom) {
      bloomMat.uniforms.uTexel.value.set(1 / bloomRT_A.width, 1 / bloomRT_A.height);
      bloomMat.uniforms.tInput.value = sceneRT.texture;
      bloomMat.uniforms.uDir.value.set(1, 0);
      bloomMat.uniforms.uExtract.value = 1.0;
      renderer.setRenderTarget(bloomRT_A);
      renderer.render(bloomScene, fsCam);

      bloomMat.uniforms.tInput.value = bloomRT_A.texture;
      bloomMat.uniforms.uDir.value.set(0, 1);
      bloomMat.uniforms.uExtract.value = 0.0;
      renderer.setRenderTarget(bloomRT_B);
      renderer.render(bloomScene, fsCam);
    }

    // 3. Final Screen-Space Composite (SSAO + Aerial Perspective + Volumetric Fog + Emissive Bloom + Color Grading)
    camera.updateMatrixWorld();
    _viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).invert();

    const cu = compositeMat.uniforms;
    cu.tColor.value = sceneRT.texture;
    cu.tDepth.value = sceneRT.depthTexture;
    cu.tBloom.value = doBloom ? bloomRT_B.texture : sceneRT.texture;
    cu.uTexel.value.set(1 / sceneRT.width, 1 / sceneRT.height);
    cu.uNear.value = camera.near;
    cu.uFar.value = camera.far;
    cu.uInvViewProj.value.copy(_viewProj);
    cu.uCamPos.value.copy(camera.position);
    cu.uTime.value = skyUniforms.uTime.value;
    cu.uSsaoStrength.value = (settings.ssao && settings.quality === 'ultra') ? 0.36 : (settings.ssao ? 0.22 : 0.0);
    cu.uBloomStrength.value = doBloom ? settings.bloomStrength : 0.0;
    cu.uAerialStrength.value = (isTown && settings.aerialPerspective) ? 0.34 : 0.0;
    cu.uVolFogStrength.value = (isTown && settings.volumetricFog) ? (0.24 + skyUniforms.uStorm.value * 0.25) : 0.0;
    if (scene.fog?.color) cu.uAerialColor.value.copy(scene.fog.color);
    cu.uContrast.value = settings.contrast;
    cu.uGain.value = settings.gain;
    cu.uColorGrade.value = settings.colorGrading ? 1.0 : 0.0;
    cu.uWarmth.value = skyUniforms.uSunset.value;
    cu.uNight.value = skyUniforms.uNight.value;
    cu.uLightning.value = skyUniforms.uLightning.value;

    renderer.setRenderTarget(null);
    renderer.render(compositeScene, fsCam);
  }

  return {
    settings,
    setSize,
    update,
    render,
    triggerLightning,
    startSplineTour,
    stopSplineTour,
    isSplineTourActive: () => splineTourActive,
  };
}
