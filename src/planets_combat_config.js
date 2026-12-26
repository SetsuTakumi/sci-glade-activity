// Shared configuration for SCI Glade 2.5D Draft — 20 Planets, LoL Combat, Weapons, Ores & Layer Lists

export const EXP_W = 400;
export const EXP_H = 260;

export const MINE_W = 220;
export const MINE_H = 150;

export const EXP_ARENA = { x: 200, z: 96, r: 20 };
export const EXP_CAVE = { x: 200, z: 34, doorX: 200, doorZ: 46 };
export const EXP_PIER = { x: 198, z: 158, w: 12, d: 18 };
export const EXP_PORTAL_HOME = { x: 36, z: 204 };
export const EXP_PORTAL_NEXT = { x: 364, z: 204 };

export function expCoastZ(x) {
  // Generous wide navigable sea across the southern ~40% (z: 156..256)
  const t = Math.max(0, Math.min(1, x / EXP_W));
  return 156 + Math.sin(t * Math.PI * 2.0) * 5.0 + Math.cos(t * Math.PI * 3.0) * 2.5;
}

export function isExpSeaWater(x, z) {
  return z > expCoastZ(x);
}

export function isOnExpPier(x, z) {
  return (
    Math.abs(x - EXP_PIER.x) <= EXP_PIER.w * 0.5 &&
    z >= EXP_PIER.z - EXP_PIER.d * 0.5 &&
    z <= EXP_PIER.z + EXP_PIER.d * 0.5
  );
}

export const MINE_EXIT = { x: 110, z: 134 };
export const MINE_LADDER = { x: 110, z: 22 };

// 20 Galactic Planets matching live activity/index.html + 3D sky/fog colors
export const GALACTIC_ZONES = [
  { id: 'earth',     tier: 0,  planet: 'Dünya',       name: 'Zümrüt Kıyı',        ico: '🌍', minLevel: 1,    mult: 1.00,  grassA: '#659160', grassB: '#4f7a4d', sand: '#e6d3aa', seaTop: '#4da8b8', seaBot: '#1d4d5e', skyHex: 0xcbe4ee, fogHex: 0xcbe4ee, oreTint: '#9ee8ff', mineWall: '#2b2622', mineFloor: '#3d3731', mobTint: '#22a055', bossTint: '#1d8cf8', portalA: '#22c55e', portalB: '#38bdf8', mobKind: 'golem', mobName: 'Kıyı Muhafızı',      bossName: 'Dünya Ejder Muhafızı' },
  { id: 'mercury',   tier: 1,  planet: 'Merkür',      name: 'Krater Vadisi',      ico: '🪨', minLevel: 500,  mult: 1.20,  grassA: '#8b867e', grassB: '#66625b', sand: '#c2bdb4', seaTop: '#646970', seaBot: '#292c30', skyHex: 0xbab6b0, fogHex: 0xbab6b0, oreTint: '#fcd34d', mineWall: '#2a2826', mineFloor: '#3f3c38', mobTint: '#9ca3af', bossTint: '#f59e0b', portalA: '#a8a29e', portalB: '#fbbf24', mobKind: 'golem', mobName: 'Demir Krater Golemi', bossName: 'Merkür Titanı' },
  { id: 'venus',     tier: 2,  planet: 'Venüs',       name: 'Altın Asit Denizi',  ico: '☁️', minLevel: 1000, mult: 1.44,  grassA: '#b88b3a', grassB: '#8a6525', sand: '#e5c67e', seaTop: '#c4a62f', seaBot: '#574312', skyHex: 0xe6cf92, fogHex: 0xdec480, oreTint: '#fde047', mineWall: '#332914', mineFloor: '#4d3e1e', mobTint: '#eab308', bossTint: '#f97316', portalA: '#facc15', portalB: '#f97316', mobKind: 'wisp',  mobName: 'Sülfür Ruhu',        bossName: 'Venüs Fırtına Hükümdarı' },
  { id: 'mars',      tier: 3,  planet: 'Mars',        name: 'Kızıl Kanyon',       ico: '🔴', minLevel: 1500, mult: 1.73,  grassA: '#9a4e3b', grassB: '#733628', sand: '#cc7d62', seaTop: '#b84f39', seaBot: '#591e14', skyHex: 0xdba088, fogHex: 0xd19177, oreTint: '#f87171', mineWall: '#351c17', mineFloor: '#4f2c24', mobTint: '#dc2626', bossTint: '#fb923c', portalA: '#ef4444', portalB: '#fb923c', mobKind: 'golem', mobName: 'Kızıl Kaya Golemi',  bossName: 'Mars Kızıl Beyi' },
  { id: 'ceres',     tier: 4,  planet: 'Ceres',       name: 'Buzul Kraterleri',   ico: '⚪', minLevel: 2000, mult: 2.07,  grassA: '#7a8796', grassB: '#596470', sand: '#cbd5e1', seaTop: '#5b728c', seaBot: '#212b38', skyHex: 0xc2ccd6, fogHex: 0xb6c2cf, oreTint: '#e2e8f0', mineWall: '#1f262e', mineFloor: '#313c47', mobTint: '#94a3b8', bossTint: '#60a5fa', portalA: '#94a3b8', portalB: '#e2e8f0', mobKind: 'golem', mobName: 'Buz Parça Golemi',   bossName: 'Ceres Kristal Lordu' },
  { id: 'jupiter',   tier: 5,  planet: 'Jüpiter',     name: 'Fırtına Denizi',     ico: '🟤', minLevel: 2500, mult: 2.49,  grassA: '#a36b43', grassB: '#7a4d2e', sand: '#d6a57c', seaTop: '#b56e35', seaBot: '#4a260e', skyHex: 0xd4a984, fogHex: 0xc99c75, oreTint: '#fdba74', mineWall: '#2e1d11', mineFloor: '#472e1b', mobTint: '#d97706', bossTint: '#f59e0b', portalA: '#f59e0b', portalB: '#b45309', mobKind: 'wisp',  mobName: 'Şimşek Elementali',  bossName: 'Jüpiter Fırtına Ejderi' },
  { id: 'saturn',    tier: 6,  planet: 'Satürn',      name: 'Halka Plajı',        ico: '🪐', minLevel: 3000, mult: 2.99,  grassA: '#ab8e54', grassB: '#826a3a', sand: '#e3cc96', seaTop: '#a6823c', seaBot: '#423110', skyHex: 0xe3d2aa, fogHex: 0xdac79c, oreTint: '#fef08a', mineWall: '#2e2514', mineFloor: '#4a3b20', mobTint: '#eab308', bossTint: '#fde047', portalA: '#facc15', portalB: '#fef08a', mobKind: 'drake', mobName: 'Halka Kanatlısı',    bossName: 'Satürn Altın Muhafızı' },
  { id: 'uranus',    tier: 7,  planet: 'Uranüs',      name: 'Buzul Aurora',       ico: '💠', minLevel: 3500, mult: 3.58,  grassA: '#4c99aa', grassB: '#347180', sand: '#b8ecf5', seaTop: '#22a6bd', seaBot: '#0f3d4a', skyHex: 0x9ed9e6, fogHex: 0x90cfde, oreTint: '#67e8f9', mineWall: '#122b33', mineFloor: '#1f4552', mobTint: '#22d3ee', bossTint: '#7dd3fc', portalA: '#06b6d4', portalB: '#a5f3fc', mobKind: 'wisp',  mobName: 'Aurora Hayaleti',    bossName: 'Uranüs Buzul Hükümdarı' },
  { id: 'neptune',   tier: 8,  planet: 'Neptün',      name: 'Elmas Yağmuru',      ico: '🌀', minLevel: 4000, mult: 4.30,  grassA: '#355aa3', grassB: '#233f78', sand: '#92b4f2', seaTop: '#2563eb', seaBot: '#121f4a', skyHex: 0x7aa0e0, fogHex: 0x6b92d4, oreTint: '#60a5fa', mineWall: '#111a36', mineFloor: '#1c2a54', mobTint: '#3b82f6', bossTint: '#38bdf8', portalA: '#2563eb', portalB: '#67e8f9', mobKind: 'wisp',  mobName: 'Elmas Girdabı',      bossName: 'Neptün Derinlik Kralı' },
  { id: 'pluto',     tier: 9,  planet: 'Plüton',      name: 'Alacakaranlık Buz',  ico: '❄️', minLevel: 4500, mult: 5.16,  grassA: '#4d4869', grassB: '#34304a', sand: '#9894b8', seaTop: '#3d3478', seaBot: '#15112b', skyHex: 0x5c577d, fogHex: 0x524c73, oreTint: '#a5b4fc', mineWall: '#191726', mineFloor: '#2a2640', mobTint: '#818cf8', bossTint: '#c084fc', portalA: '#6366f1', portalB: '#c4b5fd', mobKind: 'golem', mobName: 'Ayaz Nöbetçisi',     bossName: 'Plüton Gölge Lordu' },
  { id: 'kepler',    tier: 10, planet: 'Kepler',      name: 'Zümrüt Biyom',       ico: '🟢', minLevel: 5000, mult: 6.19,  grassA: '#1d8a68', grassB: '#126148', sand: '#86e3c2', seaTop: '#109c72', seaBot: '#063d2c', skyHex: 0x8fd6be, fogHex: 0x7ec9af, oreTint: '#6ee7b7', mineWall: '#0b2b20', mineFloor: '#144736', mobTint: '#10b981', bossTint: '#34d399', portalA: '#10b981', portalB: '#6ee7b7', mobKind: 'drake', mobName: 'Zümrüt Spor Avcısı', bossName: 'Kepler Doğa Ejderi' },
  { id: 'gliese',    tier: 11, planet: 'Gliese',      name: 'Alaca Mercanlar',    ico: '🌆', minLevel: 5500, mult: 7.43,  grassA: '#a34873', grassB: '#783052', sand: '#ed9ec2', seaTop: '#c43e7d', seaBot: '#4a122e', skyHex: 0xdba0bd, fogHex: 0xcf91b0, oreTint: '#f9a8d4', mineWall: '#2e1320', mineFloor: '#471e32', mobTint: '#ec4899', bossTint: '#fb923c', portalA: '#ec4899', portalB: '#fdba74', mobKind: 'drake', mobName: 'Mercan Kanat',       bossName: 'Gliese Alaca Sultanı' },
  { id: 'trappist',  tier: 12, planet: 'Trappist',    name: 'Yakut Vadisi',       ico: '🍷', minLevel: 6000, mult: 8.92,  grassA: '#8f2c44', grassB: '#661c2e', sand: '#e08297', seaTop: '#b81d46', seaBot: '#420817', skyHex: 0xc47e8f, fogHex: 0xb56d7f, oreTint: '#fda4af', mineWall: '#2e0e16', mineFloor: '#471622', mobTint: '#f43f5e', bossTint: '#fb7185', portalA: '#e11d48', portalB: '#fda4af', mobKind: 'drake', mobName: 'Yakut Gölge',        bossName: 'Trappist Kızıl İmparator' },
  { id: 'asteroid',  tier: 13, planet: 'Asteroit',    name: 'Meteor Kuşağı',      ico: '☄️', minLevel: 6500, mult: 10.70, grassA: '#5c5854', grassB: '#3d3a37', sand: '#a3998c', seaTop: '#755032', seaBot: '#291b10', skyHex: 0x80766c, fogHex: 0x73695f, oreTint: '#fbbf24', mineWall: '#24211e', mineFloor: '#38332e', mobTint: '#f59e0b', bossTint: '#ea580c', portalA: '#f59e0b', portalB: '#a8a29e', mobKind: 'golem', mobName: 'Meteor Kırıcı',      bossName: 'Asteroit Kolosusu' },
  { id: 'nebula',    tier: 14, planet: 'Nebula',      name: 'Prizma Okyanusu',    ico: '✨', minLevel: 7000, mult: 12.84, grassA: '#703e99', grassB: '#4c266b', sand: '#cf9cf2', seaTop: '#9333ea', seaBot: '#2e0d4d', skyHex: 0x9b72bf, fogHex: 0x8c62b0, oreTint: '#e879f9', mineWall: '#211130', mineFloor: '#351c4d', mobTint: '#c084fc', bossTint: '#38bdf8', portalA: '#c084fc', portalB: '#38bdf8', mobKind: 'wisp',  mobName: 'Nebula Yıldız Ruhu', bossName: 'Nebula Prizma Efendisi' },
  { id: 'quasar',    tier: 15, planet: 'Kuasar',      name: 'Işık Kıyısı',        ico: '🔆', minLevel: 7500, mult: 15.41, grassA: '#2a70a8', grassB: '#1b4b73', sand: '#9ee0ff', seaTop: '#0ea5e9', seaBot: '#092b47', skyHex: 0x82c2e8, fogHex: 0x73b6de, oreTint: '#bae6fd', mineWall: '#0c2133', mineFloor: '#143552', mobTint: '#38bdf8', bossTint: '#ffffff', portalA: '#38bdf8', portalB: '#ffffff', mobKind: 'wisp',  mobName: 'Plazma Küresi',      bossName: 'Kuasar Işık Meleği' },
  { id: 'sun',       tier: 16, planet: 'Güneş',       name: 'Alev Taç Havuzu',    ico: '☀️', minLevel: 8000, mult: 18.49, grassA: '#b5561b', grassB: '#853c0e', sand: '#fcbe68', seaTop: '#ea580c', seaBot: '#5c1b04', skyHex: 0xe69f6c, fogHex: 0xd9905b, oreTint: '#fde047', mineWall: '#331808', mineFloor: '#52260c', mobTint: '#f97316', bossTint: '#fde047', portalA: '#facc15', portalB: '#ef4444', mobKind: 'drake', mobName: 'Güneş Alev Kanadı',  bossName: 'Güneş Anka Ejderi' },
  { id: 'blackhole', tier: 17, planet: 'Kara Delik',  name: 'Olay Ufku',          ico: '🕳️', minLevel: 8500, mult: 22.19, grassA: '#2c203d', grassB: '#181124', sand: '#785094', seaTop: '#4c1d95', seaBot: '#08040f', skyHex: 0x261a36, fogHex: 0x1f142e, oreTint: '#fb923c', mineWall: '#120c1a', mineFloor: '#221633', mobTint: '#9333ea', bossTint: '#fb923c', portalA: '#9333ea', portalB: '#fb923c', mobKind: 'drake', mobName: 'Hiçlik Avcısı',      bossName: 'Olay Ufku Hükümdarı' },
  { id: 'galaxy',    tier: 18, planet: 'Galaksi',     name: 'Sarmal Deniz',       ico: '🌌', minLevel: 9000, mult: 26.62, grassA: '#4e2f87', grassB: '#331d5c', sand: '#c4a8f5', seaTop: '#6d28d9', seaBot: '#140b2e', skyHex: 0x452d70, fogHex: 0x3b2563, oreTint: '#fde047', mineWall: '#180f2e', mineFloor: '#28194d', mobTint: '#a855f7', bossTint: '#fde047', portalA: '#a855f7', portalB: '#fde047', mobKind: 'wisp',  mobName: 'Yıldız Sarmalı',     bossName: 'Galaksi İmparatoru' },
  { id: 'lunar',     tier: 19, planet: 'Efsanevi Ay', name: 'Sonsuz Ay Krallığı', ico: '🌙', minLevel: 9500, mult: 38.18, grassA: '#5f6f91', grassB: '#3e4a66', sand: '#dce8fc', seaTop: '#647aa8', seaBot: '#171d2e', skyHex: 0x5c6e91, fogHex: 0x506285, oreTint: '#fef08a', mineWall: '#1a2030', mineFloor: '#29334d', mobTint: '#e2e8f0', bossTint: '#fde047', portalA: '#c084fc', portalB: '#fef08a', mobKind: 'wisp',  mobName: 'Ay Işığı Ruhu',      bossName: 'Efsanevi Ay Ejderi' },
];

export function getZoneById(id) {
  return GALACTIC_ZONES.find((z) => z.id === id) || GALACTIC_ZONES[0];
}

// Modular Ezreal-Q style gun definitions (ready for future weapon patterns!)
export const GUN_DEFS = [
  { level: 0, name: 'Silah Yok',            pattern: 'none',         dmg: 0,   cd: 0.60, cdRefund: 0,    castTime: 0.08, speed: 0,   range: 0,  width: 0,    pierce: 0, aoeSplash: 0,   color: '#64748b' },
  { level: 1, name: 'Mistik Tabanca',       pattern: 'mystic_bolt',  dmg: 26,  cd: 0.23, cdRefund: 0.09, castTime: 0.03,  speed: 98,  range: 40, width: 1.1,  pierce: 1, aoeSplash: 0,   color: '#60a5fa' },
  { level: 2, name: 'Çift Atış Karabin',    pattern: 'twin_bolt',    dmg: 36,  cd: 0.25, cdRefund: 0.10, castTime: 0.035, speed: 100, range: 38, width: 1.15, pierce: 1, aoeSplash: 0,   color: '#fb923c' },
  { level: 3, name: 'Rün İğnesi (SMG)',     pattern: 'mystic_bolt',  dmg: 52,  cd: 0.17, cdRefund: 0.07, castTime: 0.025, speed: 108, range: 42, width: 1.05, pierce: 1, aoeSplash: 0,   color: '#38bdf8' },
  { level: 4, name: 'Güneş Mızrağı Tüfeği', pattern: 'pierce_lance', dmg: 78,  cd: 0.21, cdRefund: 0.09, castTime: 0.03,  speed: 114, range: 46, width: 1.2,  pierce: 2, aoeSplash: 0,   color: '#facc15' },
  { level: 5, name: 'Hiçlik Plazma Topu',   pattern: 'arcane_orb',   dmg: 115, cd: 0.20, cdRefund: 0.09, castTime: 0.03,  speed: 106, range: 45, width: 1.45, pierce: 2, aoeSplash: 2.8, color: '#c084fc' },
];

// Sword definitions (Left Click when Sword is active — never hits ore veins)
export const SWORD_DEFS = [
  { level: 1, name: 'Tahta Kılıç',        dmg: 22,  range: 6.2, arcDeg: 105, cd: 0.48, color: '#c49a6c' },
  { level: 2, name: 'Demir Kılıç',        dmg: 36,  range: 6.6, arcDeg: 112, cd: 0.44, color: '#cbd5e1' },
  { level: 3, name: 'Altın Kılıç',        dmg: 54,  range: 7.0, arcDeg: 118, cd: 0.40, color: '#facc15' },
  { level: 4, name: 'Zümrüt Kılıç',       dmg: 78,  range: 7.5, arcDeg: 126, cd: 0.37, color: '#34d399' },
  { level: 5, name: 'Efsane Alev Kılıcı', dmg: 105, range: 8.0, arcDeg: 135, cd: 0.34, color: '#fb7185' },
];

// Pickaxe definitions (Left Click ONLY mines ores — never damages mobs!)
export const PICKAXE_DEFS = [
  { level: 1, name: 'Tahta Kazma',   power: 1, range: 6.4, cd: 0.44, color: '#b5895a' },
  { level: 2, name: 'Bakır Kazma',   power: 2, range: 6.5, cd: 0.42, color: '#d97742' },
  { level: 3, name: 'Gümüş Kazma',   power: 3, range: 6.6, cd: 0.40, color: '#cbd5e1' },
  { level: 4, name: 'Altın Kazma',   power: 4, range: 6.8, cd: 0.38, color: '#facc15' },
  { level: 5, name: 'Kristal Kazma', power: 6, range: 7.0, cd: 0.35, color: '#67e8f9' },
];

export const ORES = [
  { id: 'bronze',  name: 'Bronz',        emoji: '🟤', color: '#c4834b', price: 520,  hp: 2, weight: 28 },
  { id: 'iron',    name: 'Demir',        emoji: '⚪', color: '#cbd5e1', price: 780,  hp: 3, weight: 24 },
  { id: 'gold',    name: 'Altın',        emoji: '🟡', color: '#f2c97d', price: 1850, hp: 4, weight: 16 },
  { id: 'plat',    name: 'Platin',       emoji: '🔘', color: '#d8e2eb', price: 3400, hp: 5, weight: 10 },
  { id: 'emerald', name: 'Zümrüt',       emoji: '🟢', color: '#52c47c', price: 4800, hp: 5, weight: 7 },
  { id: 'ruby',    name: 'Yakut',        emoji: '🔴', color: '#e05860', price: 6500, hp: 6, weight: 5 },
  { id: 'diamond', name: 'Elmas',        emoji: '💎', color: '#9ee8ff', price: 9500, hp: 7, weight: 3 },
  { id: 'geode',   name: 'Gizemli Jeot', emoji: '🔮', color: '#c4a7e7', price: 1200, hp: 4, weight: 7, mystery: true },
];

export const EXP_LAYER_DEFS = [
  { key: 'exp01_baseTerrain',   label: '01 · Gezegen Düz Zemin' },
  { key: 'exp02_beachSeabed',   label: '02 · Sahil & Deniz Dibi' },
  { key: 'exp03_wideOcean',     label: '03 · Geniş Deniz, İskele & Portal' },
  { key: 'exp04_arenaPaths',    label: '04 · Patikalar & Raid Arena' },
  { key: 'exp05_caveAndPillar', label: '05 · Mağara Girişi & Raid Sütunu' },
  { key: 'exp06_rocksAndOres',  label: '06 · Kayalar & Maden Damarları' },
  { key: 'exp07_lights',        label: '07 · Rün, Fener & Portal Işıkları' },
  { key: 'exp08_foliage',       label: '08 · Çimen/Çalı/Çiçek (Az Ağaç)' },
  { key: 'exp09_borderAtmos',   label: '09 · Dış Kayalık & Atmosfer' },
];

export const MINE_LAYER_DEFS = [
  { key: 'mine01_cavernFloor',    label: '01 · Mağara Taş Zemin' },
  { key: 'mine02_subStream',      label: '02 · Yeraltı Kristal Deresi' },
  { key: 'mine03_railsPaths',     label: '03 · Vagon Rayları & Patika' },
  { key: 'mine04_oreVeins',       label: '04 · Maden & Kristal Damarları' },
  { key: 'mine05_propsPillars',   label: '05 · Kemer, Vagon, Çıkış & Merdiven' },
  { key: 'mine06_lights',         label: '06 · Meşale & Kristal Işıkları' },
  { key: 'mine07_caveWallsAtmos', label: '07 · Mağara Duvarları & Toz' },
];
