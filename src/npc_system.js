// 1 Dedicated Roaming NPC per Venue + Phone-Call Summon ("Çok beklettim mi?") for SCI Glade 2.5D
// Zero extra/generic filler NPCs anywhere in town.
import { BUILDINGS, ROADS, PLAZA, getTownWalkHeight } from './config.js?v=3d11';
import { buildCustomizableCharacter } from './character.js?v=3d11';

export const VENUE_NPCS = [
  {
    id: 'blacksmith',
    name: 'Demirci Kadir',
    roleLabel: '🔨 Demirci',
    indoor: true,
    homeX: 166,
    homeZ: 168,
    counterPos: { x: 17, z: 3.4 },
    counterWaitPos: { x: 17, z: 8.6 },
    appearance: {
      gender: 'male', skinColor: '#d9a47f', faceShape: 'square',
      eyeStyle: 'hunter', eyeColor: '#4a3122', noseStyle: 'roman', mouthStyle: 'goatee',
      hairStyle: 'modern_short', hairColor: '#2c221d',
      topStyle: 'tank', topColor: '#5c4636', bottomStyle: 'cargo', bottomColor: '#2f323a',
      shoeStyle: 'boots', shoeColor: '#3b281c',
    },
    initialState: 'on_duty',
  },
  {
    id: 'market',
    name: 'Pazarcı Leyla',
    roleLabel: '🛒 Pazarcı',
    indoor: true,
    homeX: 356,
    homeZ: 98,
    counterPos: { x: 17, z: 3.6 },
    counterWaitPos: { x: 17, z: 8.8 },
    appearance: {
      gender: 'female', skinColor: '#f0c4a0', faceShape: 'oval',
      eyeStyle: 'happy', eyeColor: '#5e4328', noseStyle: 'small', mouthStyle: 'smile',
      hairStyle: 'ponytail', hairColor: '#6b3e26',
      topStyle: 'tunic', topColor: '#3a8668', bottomStyle: 'pants', bottomColor: '#6e5038',
      shoeStyle: 'boots', shoeColor: '#4d3320',
    },
    initialState: 'roaming', // Starts roaming so players can see roaming NPCs & test Phone Call right away!
  },
  {
    id: 'cafe',
    name: 'Kafeci Mert',
    roleLabel: '☕ Kafeci',
    indoor: true,
    homeX: 356,
    homeZ: 223.2,
    counterPos: { x: 17, z: 3.0 },
    counterWaitPos: { x: 17, z: 8.0 },
    appearance: {
      gender: 'male', skinColor: '#ecc09c', faceShape: 'oval',
      eyeStyle: 'normal', eyeColor: '#4f6d4a', noseStyle: 'classic', mouthStyle: 'smile',
      hairStyle: 'messy', hairColor: '#4a3222',
      topStyle: 'flannel', topColor: '#b86c48', bottomStyle: 'pants', bottomColor: '#2e3744',
      shoeStyle: 'sneakers', shoeColor: '#4f3a2b',
    },
    initialState: 'on_duty',
  },
  {
    id: 'arcade',
    name: 'Görevli Nova',
    roleLabel: '🕹️ Oyun Salonu',
    indoor: true,
    homeX: 349,
    homeZ: 150,
    counterPos: { x: 16.4, z: 2.3 },
    counterWaitPos: { x: 16.4, z: 7.4 },
    appearance: {
      gender: 'female', skinColor: '#f5d2b8', faceShape: 'heart',
      eyeStyle: 'starry', eyeColor: '#a855f7', noseStyle: 'button', mouthStyle: 'grin',
      hairStyle: 'twin_buns', hairColor: '#ec4899',
      topStyle: 'cyber_jacket', topColor: '#6d28d9', bottomStyle: 'shorts', bottomColor: '#1e1b4b',
      shoeStyle: 'sneakers', shoeColor: '#06b6d4',
    },
    initialState: 'on_duty',
  },
  {
    id: 'garage',
    name: 'Tamirci Bora',
    roleLabel: '🔧 Tamirci',
    indoor: true,
    homeX: 444,
    homeZ: 122,
    counterPos: { x: 11.2, z: 3.6 },
    counterWaitPos: { x: 11.2, z: 8.2 },
    appearance: {
      gender: 'male', skinColor: '#e2b08c', faceShape: 'chiseled',
      eyeStyle: 'cool', eyeColor: '#3b4a5e', noseStyle: 'sharp', mouthStyle: 'smirk',
      hairStyle: 'spiky', hairColor: '#232024',
      topStyle: 'jacket', topColor: '#1f4e79', bottomStyle: 'cargo', bottomColor: '#2b303a',
      shoeStyle: 'boots', shoeColor: '#1e1f24',
    },
    initialState: 'roaming', // Starts roaming on east town roads
  },
  {
    id: 'townhall',
    name: 'Başkan Selim',
    roleLabel: '🏛️ Belediye Başkanı',
    indoor: true,
    homeX: 260,
    homeZ: 79,
    counterPos: { x: 17, z: 3.0 },
    counterWaitPos: { x: 17, z: 9.4 },
    appearance: {
      gender: 'male', skinColor: '#e8bc9a', faceShape: 'oval',
      eyeStyle: 'normal', eyeColor: '#3d4f5c', noseStyle: 'classic', mouthStyle: 'calm',
      hairStyle: 'side_part', hairColor: '#9ca3af',
      topStyle: 'blazer', topColor: '#4a3556', bottomStyle: 'pants', bottomColor: '#27242c',
      shoeStyle: 'boots', shoeColor: '#231b16',
    },
    initialState: 'on_duty',
  },
  {
    id: 'cabin',
    name: 'Bakıcı Elif',
    roleLabel: '🐾 Kulübe Bakıcısı',
    indoor: false,
    homeX: 91.5,
    homeZ: 42.5,
    counterPos: { x: 17, z: 4.0 },
    counterWaitPos: { x: 17, z: 8.0 },
    appearance: {
      gender: 'female', skinColor: '#f3cbb0', faceShape: 'round',
      eyeStyle: 'happy', eyeColor: '#5c3f28', noseStyle: 'upturned', mouthStyle: 'smile',
      hairStyle: 'long_wave', hairColor: '#8f5430',
      topStyle: 'hoodie', topColor: '#6d9b62', bottomStyle: 'joggers', bottomColor: '#4b3f35',
      shoeStyle: 'sneakers', shoeColor: '#f2e8d5',
    },
    initialState: 'on_duty',
  },
  {
    id: 'ranch',
    name: 'Çiftçi Hasan',
    roleLabel: '🐄 Hayvan Çiftliği',
    indoor: false,
    homeX: 48.5,
    homeZ: 171.5,
    counterPos: { x: 17, z: 4.0 },
    counterWaitPos: { x: 17, z: 8.0 },
    appearance: {
      gender: 'male', skinColor: '#d9a47f', faceShape: 'oval',
      eyeStyle: 'normal', eyeColor: '#4e3524', noseStyle: 'roman', mouthStyle: 'goatee',
      hairStyle: 'modern_short', hairColor: '#5c402c',
      topStyle: 'flannel', topColor: '#b84b3e', bottomStyle: 'cargo', bottomColor: '#2c4a75',
      shoeStyle: 'boots', shoeColor: '#4a311f',
    },
    initialState: 'on_duty',
  },
];

// Connected road-junction patrol graph so roaming NPCs stay on roads/plaza/bridges (zero river/building clipping!)
const PATROL_NODES = [
  { x: PLAZA.x, z: 118,       next: [1, 2, 3, 4] },   // 0: Plaza North
  { x: 260,     z: 82,        next: [0] },            // 1: Townhall door
  { x: 288,     z: 149,       next: [0, 5, 6] },      // 2: Plaza East
  { x: 232,     z: 152,       next: [0, 7, 8] },      // 3: Plaza West
  { x: 240,     z: 130,       next: [0, 9] },         // 4: Plaza NW
  { x: 352,     z: 100,       next: [2, 6] },         // 5: Market
  { x: 348,     z: 150,       next: [2, 5, 10] },     // 6: Arcade
  { x: 166,     z: 170,       next: [3, 11] },        // 7: Blacksmith
  { x: 208,     z: 234,       next: [3, 7] },         // 8: Amphitheater approach
  { x: 170,     z: 62,        next: [4] },            // 9: Lagoon shore
  { x: 356,     z: 224,       next: [6, 12] },        // 10: Sahil Kafesi
  { x: 196,     z: 158,       next: [7] },            // 11: Blacksmith east lane
  { x: 328,     z: 242,       next: [10] },           // 12: Pier entrance
  { x: 76,      z: 174,       next: [7, 8] },         // 13: Hayvan Çiftliği gate
];

// Attach crisp 3D profession-tailored hats, aprons, sashes & held tools to each venue NPC!
export function attachNpcProfessionProps(THREE, charObj, venueId) {
  if (!charObj || !charObj.slots) return;
  const { headSlot, torsoSlot, handRightSlot, handLeftSlot } = charObj.slots;
  const std = (color, roughness = 0.55, metalness = 0.1) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const glow = (color) => new THREE.MeshBasicMaterial({ color });
  const addBox = (parent, w, h, d, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };
  const addCyl = (parent, rt, rb, h, seg, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  };

  if (venueId === 'blacksmith') {
    // Leather forge apron + headband/goggles + 3D Forged Iron Hammer
    if (torsoSlot) {
      const leather = std(0x4a2f1d, 0.85);
      const brass = std(0xd9a84e, 0.35, 0.7);
      addBox(torsoSlot, 0.92, 1.38, 0.12, leather, 0, -0.35, 0.44);
      addBox(torsoSlot, 1.02, 0.14, 0.68, leather, 0, -0.28, 0.12);
      addBox(torsoSlot, 0.24, 0.2, 0.14, brass, 0, -0.28, 0.48);
    }
    if (headSlot) {
      const band = std(0x5c3621, 0.8);
      const lens = std(0x2d3748, 0.25, 0.6);
      addCyl(headSlot, 0.62, 0.62, 0.16, 14, band, 0, 0.22, 0);
      addCyl(headSlot, 0.14, 0.14, 0.12, 10, lens, -0.2, 0.25, 0.56, Math.PI * 0.5);
      addCyl(headSlot, 0.14, 0.14, 0.12, 10, lens, 0.2, 0.25, 0.56, Math.PI * 0.5);
    }
    if (handRightSlot) {
      const hWood = std(0x6e4729, 0.8);
      const hIron = std(0x3f464e, 0.35, 0.82);
      addCyl(handRightSlot, 0.06, 0.07, 1.35, 8, hWood, 0, 0.36, 0.15, 0.25);
      addBox(handRightSlot, 0.36, 0.34, 0.62, hIron, 0, 0.96, 0.30, 0.25);
    }
  } else if (venueId === 'market') {
    // Wide woven straw sun-hat + crimson ribbon + merchant apron + 3D Fruit Basket
    if (headSlot) {
      const straw = std(0xe5c47b, 0.9);
      const ribbon = std(0xc93b4b, 0.6);
      addCyl(headSlot, 1.05, 1.12, 0.08, 18, straw, 0, 0.44, 0);
      addCyl(headSlot, 0.46, 0.60, 0.36, 16, straw, 0, 0.64, 0);
      addCyl(headSlot, 0.60, 0.62, 0.10, 16, ribbon, 0, 0.52, 0);
    }
    if (torsoSlot) {
      addBox(torsoSlot, 0.88, 1.12, 0.10, std(0xf2e4c9, 0.82), 0, -0.45, 0.42);
      addBox(torsoSlot, 0.30, 0.28, 0.16, std(0x8c5a32, 0.78), 0.34, -0.42, 0.46);
    }
    if (handLeftSlot) {
      const wicker = std(0xb07d48, 0.88);
      addCyl(handLeftSlot, 0.38, 0.26, 0.36, 12, wicker, 0, 0.02, 0.28);
      const apple = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), std(0xd93838, 0.4));
      apple.position.set(-0.12, 0.22, 0.24);
      const orange = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), std(0xf28c28, 0.45));
      orange.position.set(0.12, 0.22, 0.30);
      const pear = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 6), std(0x7cb846, 0.45));
      pear.position.set(0, 0.26, 0.36);
      handLeftSlot.add(apple, orange, pear);
    }
  } else if (venueId === 'cafe') {
    // Barista flat-cap + striped apron + bow-tie + 3D Silver Tray with Coffee Cup
    if (headSlot) {
      const cap = std(0x3a2a24, 0.72);
      addCyl(headSlot, 0.56, 0.62, 0.26, 14, cap, 0, 0.52, -0.02);
      addBox(headSlot, 0.78, 0.08, 0.42, cap, 0, 0.42, 0.44);
    }
    if (torsoSlot) {
      addBox(torsoSlot, 0.86, 1.15, 0.10, std(0x3f2e25, 0.8), 0, -0.45, 0.42);
      addBox(torsoSlot, 0.24, 0.12, 0.08, std(0xa83232, 0.6), 0, 0.34, 0.42);
    }
    if (handRightSlot) {
      const silver = std(0xdce3eb, 0.22, 0.85);
      addCyl(handRightSlot, 0.48, 0.44, 0.05, 16, silver, 0, 0.16, 0.32);
      addCyl(handRightSlot, 0.14, 0.11, 0.20, 10, std(0xfaf7f2, 0.3), -0.06, 0.28, 0.32);
    }
  } else if (venueId === 'arcade') {
    // Glowing Neon Visor + Cyber Headphones + 3D Retro Gamepad
    if (headSlot) {
      const cyan = glow(0x22d3ee);
      const pink = glow(0xf472b6);
      const band = std(0x1f2937, 0.35, 0.6);
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.06, 8, 18, Math.PI), band);
      arc.position.set(0, 0.28, 0);
      headSlot.add(arc);
      addCyl(headSlot, 0.18, 0.18, 0.16, 10, pink, -0.64, 0.16, 0, 0, 0, Math.PI * 0.5);
      addCyl(headSlot, 0.18, 0.18, 0.16, 10, cyan, 0.64, 0.16, 0, 0, 0, Math.PI * 0.5);
      addBox(headSlot, 0.94, 0.18, 0.24, new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.72 }), 0, 0.08, 0.50);
    }
    if (torsoSlot) {
      addBox(torsoSlot, 0.28, 0.28, 0.08, glow(0xfacc15), 0.24, 0.14, 0.44);
    }
    if (handRightSlot) {
      addBox(handRightSlot, 0.46, 0.22, 0.14, std(0x1e1b4b, 0.4), 0, 0.08, 0.24);
      addBox(handRightSlot, 0.09, 0.09, 0.06, glow(0xf43f5e), 0.13, 0.10, 0.31);
      addBox(handRightSlot, 0.09, 0.09, 0.06, glow(0x22d3ee), -0.13, 0.10, 0.31);
    }
  } else if (venueId === 'garage') {
    // Blue Mechanic Cap + Forehead Safety Goggles + Tool Bib + 3D Chrome Wrench
    if (headSlot) {
      const blue = std(0x1d4ed8, 0.7);
      addCyl(headSlot, 0.56, 0.60, 0.30, 14, blue, 0, 0.50, -0.02);
      addBox(headSlot, 0.76, 0.08, 0.46, blue, 0, 0.38, 0.44);
      const lens = std(0xfbbf24, 0.2, 0.5);
      addCyl(headSlot, 0.12, 0.12, 0.10, 10, lens, -0.18, 0.46, 0.52, Math.PI * 0.5);
      addCyl(headSlot, 0.12, 0.12, 0.10, 10, lens, 0.18, 0.46, 0.52, Math.PI * 0.5);
    }
    if (torsoSlot) {
      addBox(torsoSlot, 0.90, 1.24, 0.10, std(0x1e3a5f, 0.78), 0, -0.34, 0.42);
      addBox(torsoSlot, 0.36, 0.24, 0.14, std(0x3b82f6, 0.7), 0, 0.08, 0.45);
    }
    if (handRightSlot) {
      const chrome = std(0xdce3eb, 0.22, 0.88);
      addBox(handRightSlot, 0.14, 1.18, 0.08, chrome, 0, 0.32, 0.12, 0.2);
      const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 6, 12, Math.PI * 1.4), chrome);
      jaw.position.set(0, 0.92, 0.22);
      jaw.rotation.z = 0.8;
      handRightSlot.add(jaw);
    }
  } else if (venueId === 'townhall') {
    // Tall Ceremonial Mayor Top Hat + Gold/Crimson Sash + Rolled Charter Scroll
    if (headSlot) {
      const silk = std(0x18181b, 0.4);
      const gold = std(0xf59e0b, 0.3, 0.8);
      addCyl(headSlot, 0.86, 0.86, 0.08, 16, silk, 0, 0.42, 0);
      addCyl(headSlot, 0.56, 0.52, 0.86, 16, silk, 0, 0.88, 0);
      addCyl(headSlot, 0.55, 0.55, 0.14, 16, gold, 0, 0.52, 0);
    }
    if (torsoSlot) {
      const sash = addBox(torsoSlot, 0.24, 1.38, 0.10, std(0xb91c1c, 0.55), 0, -0.04, 0.42, 0, 0, 0.56);
      sash.scale.set(1, 1, 1);
      addCyl(torsoSlot, 0.16, 0.16, 0.08, 12, std(0xfbbf24, 0.25, 0.85), -0.18, 0.06, 0.48, Math.PI * 0.5);
    }
    if (handLeftSlot) {
      addCyl(handLeftSlot, 0.09, 0.09, 0.72, 10, std(0xf5ecd6, 0.8), 0, 0.12, 0.18, 0.55, 0, 0.4);
      addCyl(handLeftSlot, 0.10, 0.10, 0.10, 8, std(0xdc2626, 0.5), 0, 0.12, 0.18, 0.55, 0, 0.4);
    }
  } else if (venueId === 'ranch') {
    // Wide Rancher Straw Hat + Denim Overalls Bib + Red Bandana + 3D Hay Pitchfork
    if (headSlot) {
      const straw = std(0xdfbe72, 0.9);
      const band = std(0x9b2c2c, 0.65);
      addCyl(headSlot, 1.02, 1.12, 0.08, 18, straw, 0, 0.44, 0);
      addCyl(headSlot, 0.48, 0.62, 0.36, 16, straw, 0, 0.64, 0);
      addCyl(headSlot, 0.62, 0.64, 0.10, 16, band, 0, 0.52, 0);
    }
    if (torsoSlot) {
      addBox(torsoSlot, 0.88, 1.24, 0.10, std(0x284d7a, 0.82), 0, -0.34, 0.42);
      addBox(torsoSlot, 0.42, 0.18, 0.12, std(0xc93b3b, 0.62), 0, 0.34, 0.42);
    }
    if (handRightSlot) {
      const wood = std(0x7c5332, 0.85);
      const iron = std(0x64748b, 0.3, 0.82);
      addCyl(handRightSlot, 0.05, 0.06, 2.0, 8, wood, 0, 0.45, 0.14);
      addBox(handRightSlot, 0.48, 0.08, 0.08, iron, 0, 1.44, 0.14);
      for (const px of [-0.2, 0, 0.2]) {
        addBox(handRightSlot, 0.06, 0.44, 0.06, iron, px, 1.66, 0.14);
      }
    }
  } else if (venueId === 'cabin') {
    // Ranger Straw Hat + Leaf Plume + Crossbody Treat Satchel + Wooden Lantern Staff
    if (headSlot) {
      const straw = std(0xd4b06a, 0.88);
      addCyl(headSlot, 0.88, 0.96, 0.08, 16, straw, 0, 0.42, 0);
      addCyl(headSlot, 0.44, 0.56, 0.34, 14, straw, 0, 0.62, 0);
      addBox(headSlot, 0.12, 0.44, 0.06, std(0x4ade80, 0.5), 0.42, 0.74, -0.05, 0, 0, -0.42);
    }
    if (torsoSlot) {
      addBox(torsoSlot, 0.36, 0.32, 0.18, std(0x7c4f2b, 0.8), -0.34, -0.36, 0.44);
    }
    if (handRightSlot) {
      addCyl(handRightSlot, 0.05, 0.06, 2.0, 8, std(0x6e4729, 0.85), 0, 0.55, 0.12);
      addBox(handRightSlot, 0.24, 0.30, 0.24, glow(0xffe082), 0, 1.56, 0.12);
    }
  }
}

export function createNpcSystem(THREE, parentGroup, onToast = () => {}) {
  const npcMap = new Map();
  const labelLayer = typeof document !== 'undefined' ? document.createElement('div') : null;
  if (labelLayer) {
    labelLayer.id = 'sci-npc-labels';
    labelLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:18;overflow:hidden;';
    document.body.appendChild(labelLayer);
  }

  const rand = (min, max) => min + Math.random() * (max - min);
  const pickNextNode = (idx) => {
    const cur = PATROL_NODES[idx] || PATROL_NODES[0];
    return cur.next[Math.floor(Math.random() * cur.next.length)];
  };
  const nearestNodeIdx = (x, z) => {
    let best = 0;
    let bestD = Infinity;
    for (let i = 0; i < PATROL_NODES.length; i++) {
      const d = Math.hypot(PATROL_NODES[i].x - x, PATROL_NODES[i].z - z);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  };

  for (const def of VENUE_NPCS) {
    const ch = buildCustomizableCharacter(THREE, def.appearance);
    attachNpcProfessionProps(THREE, ch, def.id);
    const mesh = ch.group;
    mesh.scale.setScalar(1.0);
    mesh.position.set(def.homeX, getTownWalkHeight(def.homeX, def.homeZ), def.homeZ);
    mesh.userData.noBatch = true;
    mesh.userData.noFreeze = true;
    parentGroup.add(mesh);

    let badge = null;
    if (labelLayer) {
      badge = document.createElement('div');
      badge.style.cssText = [
        'position:absolute',
        'transform:translate(-50%,-100%)',
        'padding:2px 8px',
        'border-radius:999px',
        'font-size:11px',
        'font-weight:700',
        'color:#fff8e8',
        'background:rgba(28,22,18,0.78)',
        'border:1px solid rgba(242,201,125,0.55)',
        'white-space:nowrap',
        'text-shadow:0 1px 2px rgba(0,0,0,0.8)',
        'display:none',
      ].join(';');
      badge.textContent = `${def.roleLabel} · ${def.name}`;
      labelLayer.appendChild(badge);
    }

    const startNodeIdx = Math.floor(Math.random() * PATROL_NODES.length);
    const startPt = def.initialState === 'roaming' ? PATROL_NODES[startNodeIdx] : { x: def.homeX, z: def.homeZ };
    const nextIdx = def.initialState === 'roaming' ? pickNextNode(startNodeIdx) : nearestNodeIdx(def.homeX, def.homeZ);
    const st = {
      def,
      char: ch,
      mesh,
      badge,
      state: def.initialState, // 'on_duty' | 'roaming' | 'summoned'
      x: startPt.x,
      z: startPt.z,
      facing: 0,
      nodeIdx: nextIdx,
      target: def.initialState === 'roaming' ? { x: PATROL_NODES[nextIdx].x, z: PATROL_NODES[nextIdx].z } : null,
      stateTimer: def.initialState === 'roaming' ? rand(38, 65) : rand(50, 95),
      greetTimer: 0,
      greetingText: '',
      summonCallbacks: [],
      summonEta: 0,
    };
    mesh.position.set(st.x, getTownWalkHeight(st.x, st.z), st.z);
    mesh.visible = !def.indoor || st.state === 'roaming';
    npcMap.set(def.id, st);
  }

  function getNpcStatus(venueId) {
    const st = npcMap.get(venueId);
    if (!st) return null;
    return {
      id: st.def.id,
      name: st.def.name,
      roleLabel: st.def.roleLabel,
      state: st.state,
      etaSeconds: Math.max(0, st.summonEta),
      greetingText: st.greetingText,
      appearance: st.def.appearance,
      counterPos: st.def.counterPos,
      counterWaitPos: st.def.counterWaitPos,
    };
  }

  function summonNpc(venueId, onArrived = null) {
    const st = npcMap.get(venueId);
    if (!st) {
      if (onArrived) onArrived();
      return null;
    }
    if (st.state === 'on_duty') {
      if (onArrived) onArrived();
      return getNpcStatus(venueId);
    }
    st.state = 'summoned';
    st.summonEta = st.def.indoor ? 3.2 : 2.6;
    st.target = { x: st.def.homeX, z: st.def.homeZ };
    st.greetingText = 'Çok beklettim mi?';
    if (typeof onArrived === 'function') st.summonCallbacks.push(onArrived);
    onToast(`📞 ${st.def.name} çağrıldı — hemen dükkana dönüyor...`);
    return getNpcStatus(venueId);
  }

  function markNpcArrived(venueId) {
    const st = npcMap.get(venueId);
    if (!st) return;
    st.state = 'on_duty';
    st.summonEta = 0;
    st.x = st.def.homeX;
    st.z = st.def.homeZ;
    st.target = null;
    st.stateTimer = 95; // Keep on-duty for >= 95s after being summoned!
    st.greetTimer = 4.2;
    st.greetingText = 'Çok beklettim mi?';
    st.mesh.visible = !st.def.indoor;
    st.mesh.position.set(st.x, getTownWalkHeight(st.x, st.z), st.z);
    const cbs = st.summonCallbacks.splice(0, st.summonCallbacks.length);
    for (const cb of cbs) {
      try { cb(getNpcStatus(venueId)); } catch {}
    }
  }

  const projVec = new THREE.Vector3();

  function update(simTime, dt, camera, currentSceneName, hideLabels = false) {
    const isTown = currentSceneName === 'town';
    for (const st of npcMap.values()) {
      if (st.greetTimer > 0) {
        st.greetTimer = Math.max(0, st.greetTimer - dt);
        if (st.greetTimer === 0) st.greetingText = '';
      }

      if (st.state === 'summoned') {
        st.summonEta = Math.max(0, st.summonEta - dt);
        const dx = st.def.homeX - st.x;
        const dz = st.def.homeZ - st.z;
        const d = Math.hypot(dx, dz);
        const step = 16.0 * dt;
        if (d > step && st.summonEta > 0.1) {
          st.x += (dx / d) * step;
          st.z += (dz / d) * step;
          st.facing = Math.atan2(dx, dz);
        } else {
          st.x = st.def.homeX;
          st.z = st.def.homeZ;
        }
        st.mesh.position.set(st.x, getTownWalkHeight(st.x, st.z), st.z);
        st.mesh.rotation.y = st.facing;
        st.char.update(simTime, dt, { moving: true, speedRatio: 0.95 });
        if (st.summonEta <= 0) {
          markNpcArrived(st.def.id);
        }
      } else if (st.state === 'roaming') {
        st.stateTimer -= dt;
        if (!st.target) {
          st.nodeIdx = nearestNodeIdx(st.x, st.z);
          st.target = { x: PATROL_NODES[st.nodeIdx].x, z: PATROL_NODES[st.nodeIdx].z };
        }
        const dx = st.target.x - st.x;
        const dz = st.target.z - st.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.2) {
          if (st.stateTimer <= 0) {
            st.state = 'on_duty';
            st.stateTimer = rand(55, 100);
            st.x = st.def.homeX;
            st.z = st.def.homeZ;
            st.target = null;
          } else {
            st.nodeIdx = pickNextNode(st.nodeIdx);
            st.target = { x: PATROL_NODES[st.nodeIdx].x, z: PATROL_NODES[st.nodeIdx].z };
          }
        } else {
          const spd = 9.2;
          st.x += (dx / d) * spd * dt;
          st.z += (dz / d) * spd * dt;
          st.facing = Math.atan2(dx, dz);
        }
        st.mesh.visible = isTown;
        st.mesh.position.set(st.x, getTownWalkHeight(st.x, st.z), st.z);
        st.mesh.rotation.y = st.facing;
        st.char.update(simTime, dt, { moving: true, speedRatio: 0.72 });
      } else {
        // on_duty
        st.stateTimer -= dt;
        if (st.stateTimer <= 0 && st.def.id !== 'homestead') {
          let roamingCount = 0;
          for (const other of npcMap.values()) {
            if (other.state === 'roaming' || other.state === 'summoned') roamingCount++;
          }
          if (roamingCount < 3) {
            st.state = 'roaming';
            st.stateTimer = rand(40, 75);
            st.nodeIdx = nearestNodeIdx(st.x, st.z);
            st.target = { x: PATROL_NODES[st.nodeIdx].x, z: PATROL_NODES[st.nodeIdx].z };
          } else {
            st.stateTimer = rand(30, 55);
          }
        }
        st.mesh.visible = isTown && !st.def.indoor;
        st.mesh.position.set(st.x, getTownWalkHeight(st.x, st.z), st.z);
        st.char.update(simTime, dt, { moving: false, speedRatio: 0 });
      }

      // Floating name/speech badge when visible in Town
      if (st.badge) {
        if (!isTown || hideLabels || !st.mesh.visible) {
          st.badge.style.display = 'none';
        } else {
          projVec.set(st.x, 5.1, st.z).project(camera);
          if (projVec.z >= -1 && projVec.z <= 1) {
            const sx = (projVec.x * 0.5 + 0.5) * window.innerWidth;
            const sy = (-projVec.y * 0.5 + 0.5) * window.innerHeight;
            st.badge.style.display = 'block';
            st.badge.style.left = `${sx}px`;
            st.badge.style.top = `${sy}px`;
            st.badge.textContent = st.greetTimer > 0
              ? `💬 "${st.greetingText}"`
              : st.state === 'roaming'
                ? `${st.def.roleLabel} · ${st.def.name} (Geziyor)`
                : `${st.def.roleLabel} · ${st.def.name}`;
          } else {
            st.badge.style.display = 'none';
          }
        }
      }
    }
  }

  return {
    getNpcStatus,
    summonNpc,
    markNpcArrived,
    update,
    getAll: () => Array.from(npcMap.values()).map((s) => getNpcStatus(s.def.id)),
  };
}
