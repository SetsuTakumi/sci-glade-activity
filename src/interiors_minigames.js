// Self-contained Layered 2.5D Interiors & Interactive Minigames Overlay Module for SCI Glade
import { BUILDINGS } from './config.js?v=3d12';

const STYLE_TAG_ID = 'sci-glade-interiors-minigames-css';

const INTERIOR_LAYER_DEFS = [
  { key: 'l01_floor', label: 'Zemin' },
  { key: 'l02_rug',   label: 'Halı' },
  { key: 'l03_props', label: 'Eşyalar' },
  { key: 'l04_light', label: 'Işık' },
];

const CS_SKIN_SWATCHES = ['#fff0e3', '#fae0cc', '#f0c9a5', '#e3b289', '#d29a6c', '#b77d52', '#94613c', '#7c5134', '#6e4529', '#5a3721', '#4d2f1c', '#382216'];
const CS_HAIR_SWATCHES = ['#241c18', '#4e3524', '#7a5130', '#b88443', '#d9b56c', '#9e3a2b', '#4d5d73', '#d6dde6'];
const CS_EYE_SWATCHES = ['#2d241f', '#5c402c', '#2c6b4f', '#2d6fa8', '#6b4c9a', '#8c6d2f', '#52606d', '#a63a50'];
const CS_GARMENT_SWATCHES = ['#2b3445', '#4b647d', '#3b82f6', '#2a7b6f', '#c2414b', '#d97736', '#7c5ca8', '#e7e1d5'];
const CS_SHOE_SWATCHES = ['#2c2826', '#5c402c', '#8a5a36', '#465466', '#b8423e', '#2d6e5e', '#d6cec2', '#d9a441'];

const CS_DEFAULTS = {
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

const BODY_SWATCHES = [
  { name: 'Ateş Kırmızısı', hex: '#e63946' },
  { name: 'Zümrüt Turkuaz', hex: '#14b8a6' },
  { name: 'Elektrik Mavi',  hex: '#3b82f6' },
  { name: 'Gün Batımı',     hex: '#f97316' },
  { name: 'Gece Moru',      hex: '#8b5cf6' },
  { name: 'Altın Sarısı',   hex: '#eab308' },
  { name: 'Mat Karbon',     hex: '#334155' },
];

const NEON_OPTIONS = [
  { id: 'cyan',    name: 'Cyan',    hex: '#22d3ee' },
  { id: 'magenta', name: 'Magenta', hex: '#f43f5e' },
  { id: 'gold',    name: 'Altın',   hex: '#fbbf24' },
  { id: 'emerald', name: 'Zümrüt',  hex: '#10b981' },
  { id: 'off',     name: 'Kapalı',  hex: null },
];

const STICKER_OPTIONS = [
  { id: 'stripes', name: 'Yarış Şeridi' },
  { id: 'flame',   name: 'Alev Deseni' },
  { id: 'star',    name: 'SCI Yıldızı' },
  { id: 'num07',   name: 'Numara 07' },
  { id: 'none',    name: 'Yok' },
];

const WHEEL_WEDGES = [
  { label: '+500 ₺',          color: '#d97706', coins: 500,  desc: '500 ₺ kasana eklendi!' },
  { label: '+1500 ₺',         color: '#0d9488', coins: 1500, desc: 'Harika! 1.500 ₺ kazandın!' },
  { label: 'Altın Olta Yemi', color: '#2563eb', coins: 0,    desc: 'Envanterine 3x Altın Olta Yemi eklendi!' },
  { label: 'Nadir Sticker',   color: '#7c3aed', coins: 0,    desc: 'Garaj için Nadir SCI Yıldız Sticker açıldı!' },
  { label: '+200 XP',         color: '#059669', coins: 0,    desc: '+200 Kasaba Deneyim Puanı kazandın!' },
  { label: 'Garaj Nitro',     color: '#dc2626', coins: 0,    desc: 'Sokak yarışı için +1 Ücretsiz Nitro Tüpü!' },
  { label: '+5000 ₺ JACKPOT', color: '#ca8a04', coins: 5000, desc: 'BÜYÜK İKRAMİYE! Tam 5.000 ₺ kazandın!' },
  { label: 'Sürpriz Kutu',    color: '#db2777', coins: 750,  desc: 'Sürpriz Kutudan 750 ₺ ve Şans Tılsımı çıktı!' },
];

export function extractYouTubeId(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  try {
    const url = new URL(s.startsWith('http') ? s : `https://${s}`);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live' || p === 'v');
      if (idx !== -1 && parts[idx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    // Fallback regex
  }
  const m = s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function injectStylesOnce() {
  if (document.getElementById(STYLE_TAG_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_TAG_ID;
  style.textContent = `
    .sci-im-backdrop {
      position: fixed;
      inset: 0;
      z-index: 9500;
      background: radial-gradient(circle at 50% 40%, rgba(16, 22, 32, 0.56), rgba(7, 10, 16, 0.78));
      backdrop-filter: blur(10px) saturate(120%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.2s ease;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .sci-im-backdrop.is-open {
      opacity: 1;
      pointer-events: auto;
    }
    .sci-im-modal {
      width: min(900px, 95vw);
      max-height: 89vh;
      display: flex;
      flex-direction: column;
      background: rgba(16, 21, 30, 0.94);
      backdrop-filter: blur(22px) saturate(140%);
      border: 1px solid rgba(255, 255, 255, 0.1);
      border-radius: 18px;
      box-shadow: 0 28px 72px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      color: #eef1f5;
      overflow: hidden;
      transform: translateY(10px) scale(0.988);
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
    }
    .sci-im-backdrop.is-open .sci-im-modal {
      transform: translateY(0) scale(1);
    }
    .sci-im-modal.theme-parchment {
      background: #f7f4ee;
      color: #1f242c;
      border: 1px solid rgba(31, 36, 44, 0.12);
      box-shadow: 0 24px 64px rgba(15, 20, 28, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.9);
    }
    .sci-im-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 15px 20px;
      background: rgba(255, 255, 255, 0.025);
      border-bottom: 1px solid rgba(255, 255, 255, 0.075);
    }
    .sci-im-modal.theme-parchment .sci-im-header {
      background: rgba(255, 255, 255, 0.55);
      border-bottom: 1px solid rgba(31, 36, 44, 0.09);
    }
    .sci-im-title-wrap {
      display: flex;
      align-items: center;
      gap: 11px;
    }
    .sci-im-icon {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.08);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      line-height: 1;
    }
    .sci-im-modal.theme-parchment .sci-im-icon {
      background: rgba(31, 36, 44, 0.05);
      border-color: rgba(31, 36, 44, 0.08);
    }
    .sci-im-title {
      font-size: 15.5px;
      font-weight: 650;
      letter-spacing: -0.01em;
      margin: 0;
    }
    .sci-im-sub {
      font-size: 11.5px;
      opacity: 0.58;
      margin-top: 2px;
      font-weight: 450;
    }
    .sci-im-layer-bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
    }
    .sci-im-layer-chip {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 9px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 550;
      background: rgba(255, 255, 255, 0.045);
      border: 1px solid rgba(255, 255, 255, 0.09);
      cursor: pointer;
      user-select: none;
      transition: background 0.15s, border-color 0.15s;
    }
    .sci-im-layer-chip:hover {
      background: rgba(255, 255, 255, 0.09);
    }
    .sci-im-modal.theme-parchment .sci-im-layer-chip {
      background: rgba(31, 36, 44, 0.045);
      border-color: rgba(31, 36, 44, 0.11);
    }
    .sci-im-layer-chip input {
      accent-color: #e5b55e;
      margin: 0;
      cursor: pointer;
    }
    .sci-im-close {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      border: 1px solid rgba(255, 255, 255, 0.1);
      background: rgba(255, 255, 255, 0.05);
      color: inherit;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: background 0.15s, color 0.15s, border-color 0.15s;
    }
    .sci-im-modal.theme-parchment .sci-im-close {
      border-color: rgba(31, 36, 44, 0.12);
      background: rgba(31, 36, 44, 0.04);
    }
    .sci-im-close:hover {
      background: rgba(220, 68, 68, 0.85);
      border-color: transparent;
      color: #fff;
    }
    .sci-im-body {
      padding: 18px 20px 20px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .sci-im-body::-webkit-scrollbar,
    .sci-cs-scroll::-webkit-scrollbar {
      width: 6px;
    }
    .sci-im-body::-webkit-scrollbar-thumb,
    .sci-cs-scroll::-webkit-scrollbar-thumb {
      background: rgba(255, 255, 255, 0.14);
      border-radius: 999px;
    }
    .sci-im-modal.theme-parchment .sci-im-body::-webkit-scrollbar-thumb {
      background: rgba(31, 36, 44, 0.18);
    }
    .sci-im-canvas-shell {
      position: relative;
      border-radius: 13px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.09);
      background: #0d121b;
    }
    .sci-im-modal.theme-parchment .sci-im-canvas-shell {
      border-color: rgba(31, 36, 44, 0.14);
    }
    .sci-im-canvas-shell canvas {
      display: block;
      width: 100%;
      height: auto;
      cursor: crosshair;
    }
    .sci-im-canvas-hint {
      position: absolute;
      left: 10px;
      bottom: 8px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(11, 15, 22, 0.72);
      backdrop-filter: blur(8px);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: rgba(241, 244, 248, 0.9);
      font-size: 10.5px;
      pointer-events: none;
    }
    .sci-im-grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(270px, 1fr));
      gap: 12px;
    }
    .sci-im-card {
      background: rgba(255, 255, 255, 0.035);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 13px;
      padding: 14px 15px;
      font-variant-numeric: tabular-nums;
    }
    .sci-im-modal.theme-parchment .sci-im-card {
      background: rgba(255, 255, 255, 0.78);
      border: 1px solid rgba(31, 36, 44, 0.09);
      box-shadow: 0 2px 10px rgba(24, 30, 38, 0.04);
    }
    .sci-im-card h4 {
      margin: 0 0 11px;
      font-size: 13px;
      font-weight: 650;
      letter-spacing: -0.005em;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .sci-im-btn {
      padding: 7.5px 13px;
      border-radius: 9px;
      border: 1px solid transparent;
      background: #e5b55e;
      color: #17140e;
      font-weight: 650;
      font-size: 12px;
      cursor: pointer;
      transition: transform 0.1s, filter 0.15s, opacity 0.15s, background 0.15s;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      white-space: nowrap;
    }
    .sci-im-btn:hover:not(:disabled) {
      filter: brightness(1.06);
      transform: translateY(-0.5px);
    }
    .sci-im-btn:disabled {
      opacity: 0.42;
      cursor: not-allowed;
    }
    .sci-im-btn.secondary {
      background: rgba(255, 255, 255, 0.065);
      color: inherit;
      border-color: rgba(255, 255, 255, 0.11);
    }
    .sci-im-btn.secondary:hover:not(:disabled) {
      background: rgba(255, 255, 255, 0.11);
    }
    .sci-im-modal.theme-parchment .sci-im-btn.secondary {
      background: rgba(31, 36, 44, 0.055);
      border-color: rgba(31, 36, 44, 0.12);
    }
    .sci-im-btn.accent-race {
      background: linear-gradient(135deg, #ea580c 0%, #dc2626 100%);
      color: #fff;
    }
    .sci-im-btn.accent-emerald {
      background: #10b981;
      color: #072219;
    }
    .sci-im-seg {
      display: inline-flex;
      padding: 3px;
      border-radius: 10px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(255, 255, 255, 0.08);
      gap: 3px;
      width: fit-content;
    }
    .sci-im-modal.theme-parchment .sci-im-seg {
      background: rgba(31, 36, 44, 0.06);
      border-color: rgba(31, 36, 44, 0.08);
    }
    .sci-im-seg button {
      padding: 6px 14px;
      border: 0;
      border-radius: 7px;
      background: transparent;
      color: inherit;
      font-size: 12px;
      font-weight: 600;
      opacity: 0.7;
      cursor: pointer;
      transition: background 0.15s, opacity 0.15s;
    }
    .sci-im-seg button.active {
      background: rgba(255, 255, 255, 0.14);
      opacity: 1;
    }
    .sci-im-modal.theme-parchment .sci-im-seg button.active {
      background: #ffffff;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
      opacity: 1;
    }
    .sci-im-swatches {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 10px;
    }
    .sci-im-swatch {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      border: 2px solid rgba(255, 255, 255, 0.2);
      cursor: pointer;
      transition: transform 0.12s, box-shadow 0.12s, border-color 0.12s;
      padding: 0;
    }
    .sci-im-swatch.active {
      transform: scale(1.14);
      border-color: #ffffff;
      box-shadow: 0 0 0 2px #e5b55e;
    }
    .sci-im-pill-row {
      display: flex;
      flex-wrap: wrap;
      gap: 5px;
      margin-bottom: 9px;
    }
    .sci-im-pill {
      padding: 5px 10px;
      border-radius: 8px;
      font-size: 11.5px;
      font-weight: 550;
      border: 1px solid rgba(255, 255, 255, 0.09);
      background: rgba(255, 255, 255, 0.045);
      color: inherit;
      cursor: pointer;
      transition: background 0.14s, border-color 0.14s, color 0.14s;
    }
    .sci-im-pill:hover {
      background: rgba(255, 255, 255, 0.09);
    }
    .sci-im-pill.active {
      background: rgba(229, 181, 94, 0.18);
      border-color: rgba(229, 181, 94, 0.65);
      color: #f6d58f;
    }
    .sci-im-modal.theme-parchment .sci-im-pill {
      background: rgba(31, 36, 44, 0.04);
      border-color: rgba(31, 36, 44, 0.1);
    }
    .sci-im-modal.theme-parchment .sci-im-pill.active {
      background: #1f242c;
      border-color: #1f242c;
      color: #f7f4ee;
    }
    .sci-im-progress {
      height: 7px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.08);
      overflow: hidden;
    }
    .sci-im-modal.theme-parchment .sci-im-progress {
      background: rgba(31, 36, 44, 0.1);
    }
    .sci-im-progress > div {
      height: 100%;
      border-radius: 999px;
      background: linear-gradient(90deg, #e5b55e, #10b981);
      transition: width 0.25s ease;
    }
    .sci-im-input {
      flex: 1;
      min-width: 170px;
      padding: 8.5px 11px;
      border-radius: 9px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(9, 12, 18, 0.55);
      color: #eef1f5;
      font-size: 12.5px;
      outline: none;
      transition: border-color 0.15s;
    }
    .sci-im-modal.theme-parchment .sci-im-input {
      background: #fff;
      border-color: rgba(31, 36, 44, 0.14);
      color: #1f242c;
    }
    .sci-im-input:focus {
      border-color: #e5b55e;
    }
    .sci-im-eq {
      display: inline-flex;
      align-items: flex-end;
      gap: 3px;
      height: 20px;
    }
    .sci-im-eq span {
      width: 3.5px;
      border-radius: 2px;
      background: linear-gradient(180deg, #38bdf8, #818cf8);
      animation: sciEqPulse 0.85s ease-in-out infinite alternate;
    }
    .sci-im-eq.paused span {
      animation-play-state: paused;
      height: 3px !important;
    }
    @keyframes sciEqPulse {
      0% { height: 3px; }
      100% { height: 19px; }
    }
    .sci-im-yt-frame {
      width: 100%;
      aspect-ratio: 16 / 9;
      max-height: 290px;
      border-radius: 11px;
      overflow: hidden;
      background: #090c12;
      border: 1px solid rgba(255, 255, 255, 0.09);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .sci-im-yt-frame iframe {
      width: 100%;
      height: 100%;
      border: 0;
    }
    .sci-im-badge {
      padding: 3px 8px;
      border-radius: 999px;
      font-size: 10.5px;
      font-weight: 600;
      letter-spacing: 0.01em;
      background: rgba(229, 181, 94, 0.14);
      color: #f3d28e;
      border: 1px solid rgba(229, 181, 94, 0.28);
      white-space: nowrap;
    }
    .sci-im-modal.theme-parchment .sci-im-badge {
      background: rgba(31, 36, 44, 0.06);
      color: #363d48;
      border-color: rgba(31, 36, 44, 0.12);
    }

    /* Right-docked non-blocking Character Customization Studio */
    .sci-cs-layer {
      position: fixed;
      inset: 0;
      z-index: 9520;
      pointer-events: none;
      display: flex;
      justify-content: flex-end;
      padding: 14px;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .sci-cs-drawer {
      width: min(366px, 92vw);
      max-height: calc(100vh - 28px);
      display: flex;
      flex-direction: column;
      background: rgba(14, 19, 28, 0.90);
      backdrop-filter: blur(22px) saturate(145%);
      border: 1px solid rgba(255, 255, 255, 0.11);
      border-radius: 16px;
      box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.08);
      color: #eef1f5;
      overflow: hidden;
      pointer-events: none;
      transform: translateX(18px);
      opacity: 0;
      transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.18s ease;
    }
    .sci-cs-layer.is-open .sci-cs-drawer {
      pointer-events: auto;
      transform: translateX(0);
      opacity: 1;
    }
    .sci-cs-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 13px 15px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(255, 255, 255, 0.025);
    }
    .sci-cs-header h3 {
      margin: 0;
      font-size: 14px;
      font-weight: 650;
      letter-spacing: -0.01em;
    }
    .sci-cs-header span {
      display: block;
      font-size: 11px;
      opacity: 0.56;
      margin-top: 2px;
    }
    .sci-cs-scroll {
      flex: 1;
      overflow-y: auto;
      padding: 12px 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .sci-cs-group {
      padding: 9px 10px;
      border-radius: 11px;
      background: rgba(255, 255, 255, 0.032);
      border: 1px solid rgba(255, 255, 255, 0.065);
    }
    .sci-cs-label {
      font-size: 10.5px;
      font-weight: 650;
      text-transform: uppercase;
      letter-spacing: 0.055em;
      color: rgba(238, 241, 245, 0.62);
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .sci-cs-pair {
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 9px;
      align-items: start;
    }
    .sci-cs-select {
      width: 100%;
      padding: 6.5px 9px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(10, 14, 21, 0.72);
      color: #eef1f5;
      font-size: 12px;
      font-weight: 500;
      outline: none;
      cursor: pointer;
    }
    .sci-cs-select:focus {
      border-color: #e5b55e;
    }
    .sci-cs-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
    }
    .sci-cs-pill {
      padding: 5px 8.5px;
      border-radius: 7px;
      font-size: 11.2px;
      font-weight: 550;
      border: 1px solid rgba(255, 255, 255, 0.09);
      background: rgba(255, 255, 255, 0.045);
      color: rgba(238, 241, 245, 0.86);
      cursor: pointer;
      transition: background 0.12s, border-color 0.12s, color 0.12s;
    }
    .sci-cs-pill:hover {
      background: rgba(255, 255, 255, 0.09);
    }
    .sci-cs-pill.active {
      background: rgba(229, 181, 94, 0.2);
      border-color: rgba(229, 181, 94, 0.72);
      color: #f6d899;
    }
    .sci-cs-color-col {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 4px;
    }
    .sci-cs-swatches {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      align-items: center;
      max-width: 124px;
      justify-content: flex-end;
    }
    .sci-cs-swatches.wide {
      max-width: none;
      justify-content: flex-start;
      gap: 6px;
    }
    .sci-cs-dot {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      border: 1.5px solid rgba(255, 255, 255, 0.22);
      cursor: pointer;
      padding: 0;
      transition: transform 0.1s, box-shadow 0.1s;
    }
    .sci-cs-swatches.wide .sci-cs-dot {
      width: 22px;
      height: 22px;
    }
    .sci-cs-dot.active {
      transform: scale(1.16);
      border-color: #fff;
      box-shadow: 0 0 0 1.5px #e5b55e;
    }
    .sci-cs-picker {
      width: 20px;
      height: 20px;
      padding: 0;
      border: 1px solid rgba(255, 255, 255, 0.28);
      border-radius: 50%;
      background: transparent;
      cursor: pointer;
      overflow: hidden;
    }
    .sci-cs-picker::-webkit-color-swatch-wrapper {
      padding: 0;
    }
    .sci-cs-picker::-webkit-color-swatch {
      border: 0;
      border-radius: 50%;
    }
    .sci-cs-footer {
      padding: 11px 14px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
      background: rgba(10, 14, 21, 0.45);
      display: flex;
      gap: 7px;
      flex-wrap: wrap;
    }
  `;
  document.head.appendChild(style);
}

export function createInteriorsAndMinigames({
  onToast = () => {},
  onGarageStyleChange = () => {},
  onCoinsChange = () => {},
  onMusicStateChange = () => {},
  onStartGarageDrive = null,
  onSyncCombatGear = null,
  onFetchLeaderboard = null,
  getCombatGear = null,
  liveBridge = null,
  characterCatalog = null,
} = {}) {
  injectStylesOnce();

  const makeDefaultState = () => ({
    openId: null,
    walletEstimate: 12500,
    interiorLayers: {
      l01_floor: true,
      l02_rug: true,
      l03_props: true,
      l04_light: true,
    },
    garage: {
      bodyColor: '#e63946',
      neonColor: '#22d3ee',
      sticker: 'stripes',
      engineLv: 1,
      turboLv: 1,
      tiresLv: 1,
    },
    wheel: {
      dailyUsed: false,
      lastReward: null,
    },
    quests: [
      { id: 'fish3',   title: '🎣 3 Balık Tut',               progress: 1, goal: 3, reward: 400, claimed: false },
      { id: 'soccer1', title: '⚽ 1 Halısaha Maçı Kazan',     progress: 0, goal: 1, reward: 650, claimed: false },
      { id: 'modcar',  title: '🔧 Garajda Araba Modifiyele',  progress: 0, goal: 1, reward: 350, claimed: false },
      { id: 'spin1',   title: '🎡 Çarkıfeleği Çevir',         progress: 0, goal: 1, reward: 300, claimed: false },
      { id: 'music1',  title: '🎵 Kamp Ateşinde Şarkı Aç',    progress: 0, goal: 1, reward: 350, claimed: false },
    ],
    music: {
      playing: false,
      botTrack: 'SCI Glade — Sahil Esintisi (Lo-Fi Mix)',
      youtubeId: null,
      rawUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
    },
    house: {
      theme: 'Şömineli Dağ Evi',
      energy: 88,
    },
    blacksmith: {
      rodLv: 1,
      hoeLv: 1,
      pickLv: 1,
    },
    pets: {
      owned: ['dog', 'cat'],
      activeId: 'dog',
      happiness: 90,
    },
    ranch: {
      siloLv: 1,
      feed: 35,
      cows: 2,
      sheep: 3,
      chickens: 4,
      goats: 1,
      readyMilk: 2,
      readyWool: 2,
      readyEggs: 4,
      readyCheese: 1,
      lastTick: Date.now(),
    },
    boatTier: 0, // 0: Sandal, 1: Yelkenli, 2: Sürat Teknesi
    oresOwned: {},
    farmPlots: [
      { crop: '🌾 Buğday',   stage: 'Hasada Hazır', ready: true,  reward: 140 },
      { crop: '🍓 Çilek',    stage: 'Hasada Hazır', ready: true,  reward: 190 },
      { crop: '🌻 Ayçiçeği', stage: 'Büyüyor (%65)', ready: false, reward: 160 },
      { crop: '🎃 Bal Kabağı', stage: 'Hasada Hazır', ready: true, reward: 220 },
      { crop: '🥕 Havuç',    stage: 'Filizlendi',   ready: false, reward: 120 },
      { crop: '🍅 Domates',  stage: 'Büyüyor (%80)', ready: false, reward: 175 },
    ],
    marketOwned: {},
  });

  // Persistent session state across modal opens
  const state = makeDefaultState();

  function adjustCoins(delta, reasonToast) {
    let ok = true;
    try {
      const res = onCoinsChange(delta);
      if (res === false) ok = false;
    } catch {
      // Ignore callback error
    }
    if (!ok) return false;
    state.walletEstimate = Math.max(0, state.walletEstimate + delta);
    if (reasonToast) onToast(reasonToast);
    return true;
  }

  function advanceQuest(questId, amount = 1) {
    const q = state.quests.find((item) => item.id === questId);
    if (!q || q.claimed) return;
    q.progress = Math.min(q.goal, q.progress + amount);
  }

  // Root DOM mount
  const backdrop = document.createElement('div');
  backdrop.className = 'sci-im-backdrop';
  backdrop.innerHTML = `
    <div class="sci-im-modal" role="dialog" aria-modal="true">
      <div class="sci-im-header">
        <div class="sci-im-title-wrap">
          <span class="sci-im-icon" data-im-icon>🏠</span>
          <div>
            <h3 class="sci-im-title" data-im-title>Bina</h3>
            <div class="sci-im-sub" data-im-sub>SCI Glade Etkileşim Paneli</div>
          </div>
        </div>
        <div class="sci-im-layer-bar" data-im-layers></div>
        <button class="sci-im-close" data-im-close title="Kapat (ESC)">✕</button>
      </div>
      <div class="sci-im-body" data-im-body></div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const modalEl = backdrop.querySelector('.sci-im-modal');
  const iconEl = backdrop.querySelector('[data-im-icon]');
  const titleEl = backdrop.querySelector('[data-im-title]');
  const subEl = backdrop.querySelector('[data-im-sub]');
  const layersEl = backdrop.querySelector('[data-im-layers]');
  const bodyEl = backdrop.querySelector('[data-im-body]');
  const closeBtn = backdrop.querySelector('[data-im-close]');

  // Non-blocking right-docked Character Studio mount
  const csLayer = document.createElement('div');
  csLayer.className = 'sci-cs-layer';
  csLayer.innerHTML = `
    <aside class="sci-cs-drawer" role="dialog" aria-label="Karakter Stüdyosu">
      <div class="sci-cs-header">
        <div>
          <h3>Karakter Stüdyosu</h3>
          <span>Sol ekranda canlı 3B önizleme</span>
        </div>
        <button class="sci-im-close" data-cs-close title="Kapat (ESC)">✕</button>
      </div>
      <div class="sci-cs-scroll" data-cs-body></div>
      <div class="sci-cs-footer" data-cs-footer></div>
    </aside>
  `;
  document.body.appendChild(csLayer);
  const csBodyEl = csLayer.querySelector('[data-cs-body]');
  const csFooterEl = csLayer.querySelector('[data-cs-footer]');
  const csCloseBtn = csLayer.querySelector('[data-cs-close]');

  // Active lifecycle cleanup registry (stops RAF loops, timers & local listeners immediately)
  let activeCleanupFns = [];
  const heldKeys = new Set();

  function registerCleanup(fn) {
    activeCleanupFns.push(fn);
  }

  function runActiveCleanups() {
    while (activeCleanupFns.length > 0) {
      const fn = activeCleanupFns.pop();
      try {
        fn();
      } catch {
        // Safe cleanup
      }
    }
    heldKeys.clear();
  }

  function closeAll() {
    if (!state.openId) return;
    runActiveCleanups();
    state.openId = null;
    backdrop.classList.remove('is-open');
    csLayer.classList.remove('is-open');
    bodyEl.innerHTML = '';
    layersEl.innerHTML = '';
    csBodyEl.innerHTML = '';
    csFooterEl.innerHTML = '';
  }

  function isOpen() {
    return state.openId !== null;
  }

  closeBtn.addEventListener('click', closeAll);
  csCloseBtn.addEventListener('click', closeAll);
  backdrop.addEventListener('mousedown', (e) => {
    if (e.target === backdrop) closeAll();
  });

  // Global keyboard handler (isolates WASD/Space inside modal & handles ESC cleanly)
  window.addEventListener(
    'keydown',
    (e) => {
      if (!isOpen()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeAll();
        return;
      }
      if (state.openId === 'character_studio') return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const intercepted = [
        'KeyW', 'KeyA', 'KeyS', 'KeyD',
        'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
        'Space',
      ];
      if (intercepted.includes(e.code)) {
        if (e.code === 'Space') e.preventDefault();
        e.stopPropagation();
        heldKeys.add(e.code);
      }
    },
    true
  );

  window.addEventListener(
    'keyup',
    (e) => {
      heldKeys.delete(e.code);
    },
    true
  );

  // Header layer checkboxes builder for layered 2.5D interiors
  function mountInteriorLayerToggles() {
    layersEl.innerHTML = '';
    for (const def of INTERIOR_LAYER_DEFS) {
      const lbl = document.createElement('label');
      lbl.className = 'sci-im-layer-chip';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = Boolean(state.interiorLayers[def.key]);
      cb.addEventListener('change', () => {
        state.interiorLayers[def.key] = cb.checked;
      });
      const txt = document.createElement('span');
      txt.textContent = def.label;
      lbl.append(cb, txt);
      layersEl.appendChild(lbl);
    }
  }

  // ============================================================================
  // 1. SHARED LAYERED 2.5D INTERIOR ENGINE (garage, arcade, cafe, house)
  // ============================================================================
  function mountLayeredInteriorCanvas(container, roomType) {
    const W = 680;
    const H = 250;
    const shell = document.createElement('div');
    shell.className = 'sci-im-canvas-shell';
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const hint = document.createElement('div');
    hint.className = 'sci-im-canvas-hint';
    hint.textContent = 'WASD veya tıkla · Y-derinlik sıralaması aktif';
    shell.append(canvas, hint);
    container.appendChild(shell);

    const ctx = canvas.getContext('2d');
    const avatar = {
      x: 130,
      y: 205,
      targetX: null,
      targetY: null,
      facing: 1,
      walkPhase: 0,
    };

    const bounds = { minX: 46, maxX: W - 46, minY: 96, maxY: H - 18 };

    function onCanvasClick(e) {
      const rect = canvas.getBoundingClientRect();
      const sx = ((e.clientX - rect.left) / rect.width) * W;
      const sy = ((e.clientY - rect.top) / rect.height) * H;
      avatar.targetX = Math.max(bounds.minX, Math.min(bounds.maxX, sx));
      avatar.targetY = Math.max(bounds.minY, Math.min(bounds.maxY, sy));
    }
    canvas.addEventListener('click', onCanvasClick);

    // Room-specific 2.5D furniture/props with footY depth sorting + base-only collision so avatar can walk behind!
    function getRoomProps(now) {
      if (roomType === 'garage') {
        return [
          {
            // Rear workbench (walk in front or alongside)
            y: 118,
            block: { x1: 68, x2: 230, y1: 108, y2: 122 },
            draw() {
              // Workbench shadow & legs
              ctx.fillStyle = 'rgba(0,0,0,0.32)';
              ctx.fillRect(68, 114, 166, 10);
              ctx.fillStyle = '#3f4756';
              ctx.fillRect(72, 84, 158, 34);
              ctx.fillStyle = '#b45309';
              ctx.fillRect(68, 76, 166, 10);
              // Red tool chest on bench
              ctx.fillStyle = '#dc2626';
              ctx.fillRect(82, 54, 44, 22);
              ctx.fillStyle = '#fca5a5';
              ctx.fillRect(88, 60, 32, 3);
              ctx.fillRect(88, 67, 32, 3);
            },
          },
          {
            // Tire rack right rear
            y: 124,
            block: { x1: 525, x2: 632, y1: 112, y2: 128 },
            draw() {
              ctx.fillStyle = '#475569';
              ctx.fillRect(530, 62, 96, 62);
              ctx.fillStyle = '#1e293b';
              for (let i = 0; i < 4; i++) {
                ctx.beginPath();
                ctx.arc(546 + i * 21, 96, 11, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#94a3b8';
                ctx.beginPath();
                ctx.arc(546 + i * 21, 96, 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#1e293b';
              }
            },
          },
          {
            // Center-right Customizable 2.5D Sports Car! (Avatar walks cleanly BEHIND roof when y < 176, IN FRONT when y > 176)
            y: 176,
            block: { x1: 274, x2: 486, y1: 164, y2: 184 },
            draw() {
              drawCustomCar25D(ctx, 380, 172, state.garage, 1.0);
            },
          },
          {
            // Foreground diagnostic console (left front)
            y: 218,
            block: { x1: 58, x2: 122, y1: 208, y2: 224 },
            draw() {
              ctx.fillStyle = 'rgba(0,0,0,0.35)';
              ctx.beginPath();
              ctx.ellipse(90, 218, 34, 9, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#334155';
              ctx.fillRect(64, 168, 52, 50);
              ctx.fillStyle = '#0ea5e9';
              ctx.fillRect(70, 174, 40, 22);
              // Animated telemetry wave
              ctx.strokeStyle = '#67e8f9';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              for (let x = 0; x <= 36; x += 4) {
                const wy = 185 + Math.sin(now * 0.006 + x * 0.3) * 5;
                if (x === 0) ctx.moveTo(72 + x, wy);
                else ctx.lineTo(72 + x, wy);
              }
              ctx.stroke();
            },
          },
        ];
      }

      if (roomType === 'arcade') {
        return [
          {
            // Row of glowing retro arcade cabinets (walk behind or in front)
            y: 142,
            block: { x1: 86, x2: 334, y1: 132, y2: 148 },
            draw() {
              const colors = ['#ec4899', '#06b6d4', '#eab308', '#8b5cf6'];
              const titles = ['SLOT', '21 BJ', 'TURBO', 'RPS'];
              for (let i = 0; i < 4; i++) {
                const cx = 94 + i * 62;
                ctx.fillStyle = 'rgba(0,0,0,0.4)';
                ctx.fillRect(cx - 2, 136, 52, 10);
                ctx.fillStyle = '#1e1b4b';
                ctx.fillRect(cx, 72, 48, 68);
                ctx.fillStyle = colors[i];
                ctx.fillRect(cx + 3, 75, 42, 11);
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(cx + 6, 90, 36, 24);
                // Animated CRT screen glow
                ctx.fillStyle = colors[i];
                ctx.globalAlpha = 0.7 + 0.25 * Math.sin(now * 0.007 + i);
                ctx.fillRect(cx + 8, 92, 32, 20);
                ctx.globalAlpha = 1;
                ctx.fillStyle = '#fff';
                ctx.font = 'bold 8px sans-serif';
                ctx.fillText(titles[i], cx + 11, 83);
              }
            },
          },
          {
            // Center Neon Roulette Table (walk all around & behind it!)
            y: 192,
            block: { x1: 380, x2: 566, y1: 180, y2: 198 },
            draw() {
              ctx.fillStyle = 'rgba(0,0,0,0.42)';
              ctx.beginPath();
              ctx.ellipse(473, 194, 96, 20, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#581c87';
              ctx.fillRect(386, 156, 174, 38);
              ctx.fillStyle = '#065f46';
              ctx.fillRect(392, 146, 162, 24);
              ctx.strokeStyle = '#fbbf24';
              ctx.lineWidth = 2;
              ctx.strokeRect(392, 146, 162, 24);
              // Mini roulette wheel on table
              ctx.fillStyle = '#78350f';
              ctx.beginPath();
              ctx.ellipse(432, 158, 20, 9, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#fbbf24';
              ctx.beginPath();
              ctx.arc(432 + Math.cos(now * 0.005) * 8, 158 + Math.sin(now * 0.005) * 3, 2.5, 0, Math.PI * 2);
              ctx.fill();
            },
          },
        ];
      }

      if (roomType === 'cafe') {
        return [
          {
            // Long wooden espresso bar counter — avatar can walk behind the counter like a barista!
            y: 154,
            block: { x1: 110, x2: 430, y1: 144, y2: 158 },
            draw() {
              ctx.fillStyle = 'rgba(0,0,0,0.25)';
              ctx.fillRect(108, 148, 326, 10);
              ctx.fillStyle = '#784c2a';
              ctx.fillRect(112, 118, 318, 36);
              ctx.fillStyle = '#d6b287';
              ctx.fillRect(108, 110, 326, 11);
              // Espresso machine & pastry dome
              ctx.fillStyle = '#cbd5e1';
              ctx.fillRect(144, 86, 46, 26);
              ctx.fillStyle = '#dc2626';
              ctx.fillRect(148, 89, 38, 6);
              // Pastry glass case
              ctx.fillStyle = 'rgba(224, 242, 254, 0.55)';
              ctx.fillRect(320, 90, 74, 22);
              ctx.fillStyle = '#f59e0b';
              ctx.beginPath();
              ctx.arc(342, 104, 6, 0, Math.PI * 2);
              ctx.arc(368, 104, 6, 0, Math.PI * 2);
              ctx.fill();
            },
          },
          {
            // Foreground round bistro table
            y: 206,
            block: { x1: 486, x2: 574, y1: 196, y2: 210 },
            draw() {
              ctx.fillStyle = 'rgba(0,0,0,0.22)';
              ctx.beginPath();
              ctx.ellipse(530, 206, 42, 12, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = '#5c3a21';
              ctx.fillRect(526, 174, 8, 32);
              ctx.fillStyle = '#f3e5ab';
              ctx.beginPath();
              ctx.ellipse(530, 172, 42, 15, 0, 0, Math.PI * 2);
              ctx.fill();
              // Steaming coffee cup
              ctx.fillStyle = '#fff';
              ctx.fillRect(524, 163, 11, 8);
            },
          },
        ];
      }

      // Default: 'house' (Kişisel Ev)
      return [
        {
          // Cozy stone fireplace at rear center
          y: 114,
          block: { x1: 286, x2: 394, y1: 100, y2: 118 },
          draw() {
            ctx.fillStyle = '#78716c';
            ctx.fillRect(292, 46, 96, 68);
            ctx.fillStyle = '#292524';
            ctx.fillRect(312, 74, 56, 40);
            const flicker = Math.sin(now * 0.012) * 3;
            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.arc(340, 99, 15 + flicker * 0.4, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.arc(340, 101, 8 - flicker * 0.3, Math.PI, 0);
            ctx.fill();
          },
        },
        {
          // Warm wooden bed on left
          y: 168,
          block: { x1: 70, x2: 196, y1: 154, y2: 174 },
          draw() {
            ctx.fillStyle = 'rgba(0,0,0,0.22)';
            ctx.fillRect(68, 162, 132, 12);
            ctx.fillStyle = '#7c4a27';
            ctx.fillRect(72, 118, 16, 52);
            ctx.fillRect(72, 134, 124, 36);
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(88, 130, 34, 18);
            ctx.fillStyle = '#c2410c';
            ctx.fillRect(116, 130, 76, 26);
          },
        },
        {
          // Living room sofa in middle-right (walk behind sofa backrest or in front!)
          y: 188,
          block: { x1: 422, x2: 586, y1: 176, y2: 192 },
          draw() {
            ctx.fillStyle = 'rgba(0,0,0,0.24)';
            ctx.fillRect(420, 182, 168, 12);
            ctx.fillStyle = '#9a3412';
            ctx.fillRect(426, 142, 156, 44);
            ctx.fillStyle = '#c2410c';
            ctx.fillRect(434, 156, 140, 24);
          },
        },
      ];
    }

    function isBlockedInterior(nx, ny, props) {
      if (nx < bounds.minX || nx > bounds.maxX || ny < bounds.minY || ny > bounds.maxY) return true;
      for (const p of props) {
        const b = p.block;
        if (b && nx >= b.x1 && nx <= b.x2 && ny >= b.y1 && ny <= b.y2) {
          return true;
        }
      }
      return false;
    }

    let rafId = null;
    let lastTime = performance.now();

    function frame(now) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const props = getRoomProps(now);

      // Update avatar movement (WASD / Arrow keys or Click target)
      let vx = 0;
      let vy = 0;
      if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) vx -= 1;
      if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) vx += 1;
      if (heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) vy -= 1;
      if (heldKeys.has('KeyS') || heldKeys.has('ArrowDown')) vy += 1;

      if (vx !== 0 || vy !== 0) {
        avatar.targetX = null;
        avatar.targetY = null;
        const len = Math.hypot(vx, vy);
        vx /= len;
        vy /= len;
      } else if (avatar.targetX !== null && avatar.targetY !== null) {
        const dx = avatar.targetX - avatar.x;
        const dy = avatar.targetY - avatar.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) {
          avatar.targetX = null;
          avatar.targetY = null;
        } else {
          vx = dx / dist;
          vy = dy / dist;
        }
      }

      const speed = 135;
      if (vx !== 0 || vy !== 0) {
        if (Math.abs(vx) > 0.05) avatar.facing = vx > 0 ? 1 : -1;
        avatar.walkPhase += dt * 11;
        const tryX = avatar.x + vx * speed * dt;
        const tryY = avatar.y + vy * speed * dt;
        if (!isBlockedInterior(tryX, avatar.y, props)) avatar.x = tryX;
        if (!isBlockedInterior(avatar.x, tryY, props)) avatar.y = tryY;
      }

      // Clear stage
      ctx.fillStyle = '#0f131c';
      ctx.fillRect(0, 0, W, H);

      // LAYER 01: Zemin & Duvar (Floor & Back Wall)
      if (state.interiorLayers.l01_floor) {
        if (roomType === 'garage') {
          ctx.fillStyle = '#27303f';
          ctx.fillRect(0, 0, W, 94);
          ctx.fillStyle = '#364152';
          ctx.fillRect(0, 94, W, H - 94);
          ctx.strokeStyle = 'rgba(255,255,255,0.06)';
          ctx.lineWidth = 1;
          for (let x = 0; x < W; x += 44) {
            ctx.beginPath();
            ctx.moveTo(x, 94);
            ctx.lineTo(x - 28, H);
            ctx.stroke();
          }
        } else if (roomType === 'arcade') {
          ctx.fillStyle = '#140f2d';
          ctx.fillRect(0, 0, W, 94);
          ctx.fillStyle = '#1b1438';
          ctx.fillRect(0, 94, W, H - 94);
          ctx.strokeStyle = 'rgba(168, 85, 247, 0.14)';
          for (let y = 98; y < H; y += 22) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
          }
        } else {
          // Warm wooden planks for house & cafe
          ctx.fillStyle = roomType === 'cafe' ? '#efe2c8' : '#e5d1b0';
          ctx.fillRect(0, 0, W, 94);
          ctx.fillStyle = '#8c5e37';
          ctx.fillRect(0, 88, W, 6);
          ctx.fillStyle = roomType === 'cafe' ? '#9c6b43' : '#855834';
          ctx.fillRect(0, 94, W, H - 94);
          ctx.strokeStyle = 'rgba(48, 28, 12, 0.25)';
          for (let y = 108; y < H; y += 18) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(W, y);
            ctx.stroke();
          }
          // Cozy windows on back wall
          for (const wx of [145, 515]) {
            ctx.fillStyle = '#bae6fd';
            ctx.fillRect(wx, 24, 68, 46);
            ctx.strokeStyle = '#784c2a';
            ctx.lineWidth = 4;
            ctx.strokeRect(wx, 24, 68, 46);
          }
        }
      }

      // LAYER 02: Halı / Şerit (Rugs, Pit Stripes & Neon Floor Runners)
      if (state.interiorLayers.l02_rug) {
        if (roomType === 'garage') {
          // Pit bay hazard border & dark service mat under car
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(256, 138, 248, 66);
          ctx.strokeStyle = '#eab308';
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 6]);
          ctx.strokeRect(256, 138, 248, 66);
          ctx.setLineDash([]);
        } else if (roomType === 'arcade') {
          ctx.strokeStyle = '#ec4899';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(64, 152, 286, 68);
          ctx.fillStyle = 'rgba(236, 72, 153, 0.1)';
          ctx.fillRect(64, 152, 286, 68);
        } else {
          // Woven warm centerpiece rug
          ctx.fillStyle = roomType === 'cafe' ? '#b45309' : '#991b1b';
          ctx.fillRect(220, 148, 220, 66);
          ctx.strokeStyle = '#fde68a';
          ctx.lineWidth = 2;
          ctx.strokeRect(226, 154, 208, 54);
        }
      }

      // Walk click target ring
      if (avatar.targetX !== null && avatar.targetY !== null) {
        ctx.strokeStyle = 'rgba(250, 204, 21, 0.8)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(avatar.targetX, avatar.targetY, 10, 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // LAYER 03: Eşyalar & Derinlik (True Y-sorted Props + Player Avatar!)
      const renderables = [];
      if (state.interiorLayers.l03_props) {
        for (const p of props) renderables.push(p);
      }
      renderables.push({
        y: avatar.y,
        draw() {
          const bob = ( avatar.targetX !== null || heldKeys.size > 0 ) ? Math.abs(Math.sin(avatar.walkPhase)) * 3.5 : 0;
          // Shadow
          ctx.fillStyle = 'rgba(0,0,0,0.36)';
          ctx.beginPath();
          ctx.ellipse(avatar.x, avatar.y, 12, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          // Boots
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(avatar.x - 7, avatar.y - 6 - bob * 0.4, 5, 6);
          ctx.fillRect(avatar.x + 2, avatar.y - 6 + bob * 0.4, 5, 6);
          // Torso tunic
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.roundRect(avatar.x - 9, avatar.y - 25 - bob, 18, 20, 5);
          ctx.fill();
          // Head
          ctx.fillStyle = '#fde68a';
          ctx.beginPath();
          ctx.arc(avatar.x, avatar.y - 33 - bob, 9, 0, Math.PI * 2);
          ctx.fill();
          // Eyes facing direction
          ctx.fillStyle = '#1e293b';
          const ex = avatar.facing * 2.5;
          ctx.beginPath();
          ctx.arc(avatar.x - 2.5 + ex, avatar.y - 34 - bob, 1.4, 0, Math.PI * 2);
          ctx.arc(avatar.x + 2.5 + ex, avatar.y - 34 - bob, 1.4, 0, Math.PI * 2);
          ctx.fill();
        },
      });

      renderables.sort((a, b) => a.y - b.y);
      for (const item of renderables) item.draw();

      // LAYER 04: Işık Huzmeleri & Neon (Volumetric Light Shafts & Neon Tubes)
      if (state.interiorLayers.l04_light) {
        ctx.save();
        if (roomType === 'garage') {
          const grad = ctx.createRadialGradient(380, 30, 8, 380, 155, 195);
          grad.addColorStop(0, 'rgba(254, 249, 195, 0.26)');
          grad.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(160, 0, 440, H);
        } else if (roomType === 'arcade') {
          // Glowing neon ceiling tubes
          ctx.shadowColor = '#22d3ee';
          ctx.shadowBlur = 16;
          ctx.strokeStyle = '#67e8f9';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(60, 22);
          ctx.lineTo(310, 22);
          ctx.stroke();

          ctx.shadowColor = '#f43f5e';
          ctx.strokeStyle = '#fda4af';
          ctx.beginPath();
          ctx.moveTo(370, 22);
          ctx.lineTo(620, 22);
          ctx.stroke();
        } else {
          // Diagonal warm window sunbeams
          ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
          for (const wx of [145, 515]) {
            ctx.beginPath();
            ctx.moveTo(wx, 70);
            ctx.lineTo(wx + 68, 70);
            ctx.lineTo(wx + 125, H);
            ctx.lineTo(wx + 32, H);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(frame);
    }

    rafId = requestAnimationFrame(frame);
    registerCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
      canvas.removeEventListener('click', onCanvasClick);
    });
  }

  function drawCustomCar25D(ctx, cx, cy, garageState, scale = 1) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // Neon Underglow
    if (garageState.neonColor && state.interiorLayers.l04_light) {
      ctx.save();
      ctx.shadowColor = garageState.neonColor;
      ctx.shadowBlur = 22;
      ctx.fillStyle = garageState.neonColor;
      ctx.globalAlpha = 0.58;
      ctx.beginPath();
      ctx.ellipse(0, 6, 98, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(0, 6, 92, 14, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lower chassis body
    ctx.fillStyle = garageState.bodyColor;
    ctx.beginPath();
    ctx.roundRect(-88, -26, 176, 28, 9);
    ctx.fill();

    // Cabin roof
    ctx.beginPath();
    ctx.moveTo(-48, -26);
    ctx.lineTo(-24, -50);
    ctx.lineTo(36, -50);
    ctx.lineTo(58, -26);
    ctx.closePath();
    ctx.fill();

    // Tinted windows
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(-40, -27);
    ctx.lineTo(-20, -45);
    ctx.lineTo(32, -45);
    ctx.lineTo(49, -27);
    ctx.closePath();
    ctx.fill();

    // Sticker / Decal layer
    if (garageState.sticker === 'stripes') {
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.fillRect(-84, -15, 168, 5);
    } else if (garageState.sticker === 'flame') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(56, -18);
      ctx.lineTo(8, -22);
      ctx.lineTo(24, -14);
      ctx.lineTo(-10, -11);
      ctx.lineTo(56, -8);
      ctx.closePath();
      ctx.fill();
    } else if (garageState.sticker === 'star') {
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('★ SCI', -22, -9);
    } else if (garageState.sticker === 'num07') {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(4, -13, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 11px sans-serif';
      ctx.fillText('07', -3, -9);
    }

    // Headlight & Taillight
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(79, -21, 9, 7);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-88, -21, 7, 7);

    // Wheels
    for (const wx of [-54, 54]) {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(wx, 2, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(wx, 2, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // ============================================================================
  // 2. ARABA GARAJI + PLAYABLE DRAG / SOKAK YARIŞI
  // ============================================================================
  function renderGarage() {
    layersEl.innerHTML = '';

    const controlsWrap = document.createElement('div');
    controlsWrap.className = 'sci-im-grid-2';
    bodyEl.appendChild(controlsWrap);

    function getSpeedScore() {
      return 180 + state.garage.engineLv * 28 + state.garage.turboLv * 26 + state.garage.tiresLv * 20;
    }

    function emitStyleChange() {
      advanceQuest('modcar', 1);
      onGarageStyleChange({
        bodyColor: state.garage.bodyColor,
        neonColor: state.garage.neonColor,
        sticker: state.garage.sticker,
      });
    }

    // Left Card: Styling (Body, Neon, Sticker)
    const styleCard = document.createElement('div');
    styleCard.className = 'sci-im-card';

    // Right Card: Performance Upgrades & Drag Race Launcher
    const perfCard = document.createElement('div');
    perfCard.className = 'sci-im-card';
    controlsWrap.append(styleCard, perfCard);

    // Drag race container (toggled below cards)
    const raceArena = document.createElement('div');
    bodyEl.appendChild(raceArena);
    let stopRaceLoop = null;

    function rebuildCards() {
      styleCard.innerHTML = `<h4><span>🎨 Görünüm & Dış Modifiye</span><span class="sci-im-badge">Canlı 3D Senkron</span></h4>`;

      // Body Swatches
      const swLabel = document.createElement('div');
      swLabel.style.cssText = 'font-size:12px;margin-bottom:6px;opacity:0.85;';
      swLabel.textContent = 'Gövde Rengi:';
      const swRow = document.createElement('div');
      swRow.className = 'sci-im-swatches';
      for (const s of BODY_SWATCHES) {
        const b = document.createElement('button');
        b.className = `sci-im-swatch ${state.garage.bodyColor === s.hex ? 'active' : ''}`;
        b.style.background = s.hex;
        b.title = s.name;
        b.addEventListener('click', () => {
          state.garage.bodyColor = s.hex;
          emitStyleChange();
          rebuildCards();
        });
        swRow.appendChild(b);
      }

      // Neon Options
      const neonLabel = document.createElement('div');
      neonLabel.style.cssText = 'font-size:12px;margin-bottom:6px;opacity:0.85;';
      neonLabel.textContent = 'Neon Alt Işık:';
      const neonRow = document.createElement('div');
      neonRow.className = 'sci-im-pill-row';
      for (const n of NEON_OPTIONS) {
        const p = document.createElement('button');
        p.className = `sci-im-pill ${state.garage.neonColor === n.hex ? 'active' : ''}`;
        p.textContent = n.name;
        p.addEventListener('click', () => {
          state.garage.neonColor = n.hex;
          emitStyleChange();
          rebuildCards();
        });
        neonRow.appendChild(p);
      }

      // Sticker Options
      const stLabel = document.createElement('div');
      stLabel.style.cssText = 'font-size:12px;margin-bottom:6px;opacity:0.85;';
      stLabel.textContent = 'Sticker / Decal:';
      const stRow = document.createElement('div');
      stRow.className = 'sci-im-pill-row';
      for (const st of STICKER_OPTIONS) {
        const p = document.createElement('button');
        p.className = `sci-im-pill ${state.garage.sticker === st.id ? 'active' : ''}`;
        p.textContent = st.name;
        p.addEventListener('click', () => {
          state.garage.sticker = st.id;
          emitStyleChange();
          rebuildCards();
        });
        stRow.appendChild(p);
      }

      styleCard.append(swLabel, swRow, neonLabel, neonRow, stLabel, stRow);

      // Performance card
      perfCard.innerHTML = `
        <h4>
          <span>⚡ Performans & Sokak Yarışı</span>
          <span class="sci-im-badge">Hız Puanı: ${getSpeedScore()}</span>
        </h4>
      `;
      const parts = [
        { key: 'engineLv', name: '🔥 Motor Bloğu', costBase: 300 },
        { key: 'turboLv',  name: '🌀 Çift Turbo',  costBase: 350 },
        { key: 'tiresLv',  name: '🛞 Slick Lastik', costBase: 250 },
      ];
      for (const part of parts) {
        const lv = state.garage[part.key];
        const max = lv >= 5;
        const cost = lv * part.costBase;
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-size:12.5px;';
        row.innerHTML = `<span>${part.name} <strong>(Sv.${lv}/5)</strong></span>`;
        const btn = document.createElement('button');
        btn.className = 'sci-im-btn secondary';
        btn.style.padding = '5px 10px';
        btn.disabled = max;
        btn.textContent = max ? 'MAKS ✓' : `Yükselt (${cost} ₺)`;
        btn.addEventListener('click', () => {
          if (!adjustCoins(-cost, `${part.name} Sv.${state.garage[part.key] + 1} yapıldı! Hız puanı arttı.`)) return;
          state.garage[part.key] += 1;
          advanceQuest('modcar', 1);
          rebuildCards();
        });
        row.appendChild(btn);
        perfCard.appendChild(row);
      }

      const driveBtn = document.createElement('button');
      driveBtn.className = 'sci-im-btn accent-race';
      driveBtn.style.cssText = 'width:100%;margin-top:8px;padding:10px;';
      driveBtn.textContent = '🏎️ Araca Bin & Yarış Yoluna Sür';
      driveBtn.addEventListener('click', () => {
        if (typeof onStartGarageDrive === 'function') {
          closeAll();
          onStartGarageDrive({ ...state.garage }, () => {
            openBuilding('garage');
            setTimeout(() => {
              const b = bodyEl.querySelector('[data-instant-race]');
              if (b) b.click();
            }, 80);
          });
        } else {
          launchDragRace();
        }
      });
      perfCard.appendChild(driveBtn);

      const raceBtn = document.createElement('button');
      raceBtn.className = 'sci-im-btn secondary';
      raceBtn.dataset.instantRace = '1';
      raceBtn.style.cssText = 'width:100%;margin-top:6px;padding:8px;font-size:12px;';
      raceBtn.textContent = '🏁 Doğrudan Drag Yarışı Başlat';
      raceBtn.addEventListener('click', launchDragRace);
      perfCard.appendChild(raceBtn);
    }

    function launchDragRace(opts = {}) {
      if (stopRaceLoop) stopRaceLoop();

      const DIST_TARGET = 3000;
      const LANE_COUNT = 6; // 0,1,2 = Karşı Şerit (Oncoming x2 Bonus) | 3,4,5 = Bizim Şerit (Forward)
      const W = 720;
      const H = 310;
      const ROAD_TOP = 54;
      const ROAD_H = 216;
      const LANE_H = ROAD_H / LANE_COUNT;
      const TRAFFIC_COLORS = ['#94a3b8', '#475569', '#d97706', '#059669', '#2563eb', '#dc2626', '#7c3aed', '#f8fafc'];

      let seed = Number(opts.seed) || Math.floor(Math.random() * 1_000_000) + 1;
      function mulberry32(a) {
        return function () {
          let t = (a += 0x6d2b79f5);
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }
      const rng = mulberry32(seed);

      raceArena.innerHTML = `
        <div class="sci-im-card" style="border-color:rgba(249,115,22,0.55);">
          <h4 style="flex-wrap:wrap;gap:6px;">
            <span>🏎️ 6 Şeritli Otoban Yarışı (3 Karşı + 3 Bizim Şerit · ${DIST_TARGET}m)</span>
            <span class="sci-im-badge" data-race-status>W/S veya ↑/↓ Şerit · SPACE Nitro</span>
          </h4>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;margin-bottom:8px;padding:6px 8px;border-radius:10px;background:rgba(15,23,42,0.62);border:1px solid rgba(148,163,184,0.22);font-size:11.5px;">
            <div data-race-lobby-info>🟢 Solo + Botlar · Arkadaş çağırmak için lobi aç!</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              <button class="sci-im-btn secondary" data-race-lobby-btn style="padding:4px 9px;font-size:11px;">📢 Oda Arkadaşlarını Çağır</button>
              <button class="sci-im-btn accent-race" data-race-start-mp style="padding:4px 10px;font-size:11px;">🏁 Herkesle Başlat</button>
            </div>
          </div>
          <div class="sci-im-canvas-shell">
            <canvas width="${W}" height="${H}" data-race-canvas></canvas>
          </div>
          <div style="display:flex;gap:8px;margin-top:8px;align-items:center;justify-content:space-between;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;">
              <button class="sci-im-btn secondary" data-lane-up style="padding:8px 13px;">▲ Şerit</button>
              <button class="sci-im-btn secondary" data-lane-down style="padding:8px 13px;">▼ Şerit</button>
            </div>
            <button class="sci-im-btn accent-race" data-nitro-btn style="flex:1;padding:9px;min-width:140px;">🔥 NİTRO TURBO (SPACE / D)</button>
            <button class="sci-im-btn secondary" data-rematch-btn style="padding:8px 12px;">🔄 Tekrar</button>
          </div>
        </div>
      `;

      const rCanvas = raceArena.querySelector('[data-race-canvas]');
      const rCtx = rCanvas.getContext('2d');
      const statusBadge = raceArena.querySelector('[data-race-status]');
      const lobbyInfoEl = raceArena.querySelector('[data-race-lobby-info]');
      const lobbyBtn = raceArena.querySelector('[data-race-lobby-btn]');
      const startMpBtn = raceArena.querySelector('[data-race-start-mp]');
      const upBtn = raceArena.querySelector('[data-lane-up]');
      const downBtn = raceArena.querySelector('[data-lane-down]');
      const nitroBtn = raceArena.querySelector('[data-nitro-btn]');
      const rematchBtn = raceArena.querySelector('[data-rematch-btn]');

      const engineLv = state.garage.engineLv || 1;
      const turboLv = state.garage.turboLv || 1;
      const tiresLv = state.garage.tiresLv || 1;

      const myId = liveBridge?.getLocalPlayerId?.() || 'local';
      const myName = liveBridge?.getIdentity?.()?.user?.username || 'Sen';
      const maxSpeed = 122 + engineLv * 14 + turboLv * 6; // world units/sec (~km/h * 0.55)
      const nitroBonus = 58 + turboLv * 12;
      const steerSpeed = 5.4 + tiresLv * 0.9;

      const race = {
        dist: 0,
        lanePos: 4.0, // continuous 0..5 (starts in middle of OUR 3 lanes!)
        targetLane: 4,
        speed: 62,
        nitro: 100,
        nitroOn: false,
        nearMiss: 0,
        score: 0,
        crashTimer: 0,
        wrongWayTime: 0,
        finished: false,
        finishTime: 0,
        elapsed: 0,
        nextSpawnDist: 160,
        traffic: [],
        peers: new Map(), // id -> { id, username, dist, lanePos, speed, nitro, carStyle, finished, rank }
        bots: [
          { id: 'bot1', username: '🤖 Bora Bot', dist: 0, lanePos: 3.0, targetLane: 3, speed: 104 + engineLv * 5, carStyle: { bodyColor: '#64748b', neonColor: '#f43f5e', sticker: 'num07' } },
          { id: 'bot2', username: '🤖 Nova Bot', dist: 0, lanePos: 5.0, targetLane: 5, speed: 112 + engineLv * 6, carStyle: { bodyColor: '#3b82f6', neonColor: '#22d3ee', sticker: 'flame' } },
        ],
        lastNetSend: 0,
        popups: [], // { x, y, text, life, color }
      };

      function refreshLobbyUi(lobby) {
        if (!lobbyInfoEl) return;
        if (!lobby || !Array.isArray(lobby.racers) || lobby.racers.length === 0) {
          lobbyInfoEl.textContent = '🟢 Solo + Botlar · Arkadaşlarını çağırmak için lobi aç!';
          return;
        }
        const names = lobby.racers.map((r) => r.username).slice(0, 6).join(', ');
        lobbyInfoEl.textContent = `👥 Discord Lobi (${lobby.racers.length}): ${names}`;
        // Sync peer cars from lobby
        for (const r of lobby.racers) {
          if (r.id === myId) continue;
          if (!race.peers.has(r.id)) {
            race.peers.set(r.id, {
              id: r.id, username: r.username, dist: r.dist || 0, lanePos: r.lanePos ?? 3,
              speed: r.speed || 0, nitro: Boolean(r.nitro), carStyle: r.carStyle || { bodyColor: '#14b8a6', neonColor: '#fbbf24' },
              finished: Boolean(r.finished), rank: r.rank || 0,
            });
          }
        }
      }
      refreshLobbyUi(liveBridge?.getRaceLobby?.());

      function carStylePayload() {
        return {
          bodyColor: state.garage.bodyColor,
          neonColor: state.garage.neonColor,
          sticker: state.garage.sticker,
          engineLv, turboLv, tiresLv,
        };
      }

      lobbyBtn.addEventListener('click', () => {
        if (!liveBridge?.sendRace?.('race_open_lobby', { announce: true, carStyle: carStylePayload() })) {
          onToast('Tek oyunculu moddasın; botlarla 6 şeritli yarış aktif!');
          return;
        }
        onToast('📢 Discord odasına 6 şeritli yarış daveti gönderildi!');
      });
      startMpBtn.addEventListener('click', () => {
        if (liveBridge?.getRaceLobby?.()) {
          liveBridge.sendRace('race_start', {});
        } else {
          launchDragRace();
        }
      });

      const unsubRace = liveBridge?.onRaceEvent ? liveBridge.onRaceEvent((evt) => {
        if (evt.type === 'race_lobby_state') {
          refreshLobbyUi(evt.lobby);
        } else if (evt.type === 'race_started' && evt.lobby) {
          if (evt.lobby.seed && evt.lobby.seed !== seed) {
            launchDragRace({ seed: evt.lobby.seed });
            return;
          }
          refreshLobbyUi(evt.lobby);
        } else if (evt.type === 'race_peer_state' && evt.id !== myId) {
          const existing = race.peers.get(evt.id);
          if (existing) {
            existing.dist = evt.dist;
            existing.lanePos = evt.lanePos;
            existing.speed = evt.speed;
            existing.nitro = evt.nitro;
          } else {
            race.peers.set(evt.id, {
              id: evt.id, username: evt.username || 'Arkadaş', dist: evt.dist,
              lanePos: evt.lanePos, speed: evt.speed, nitro: evt.nitro,
              carStyle: { bodyColor: '#14b8a6', neonColor: '#22d3ee' },
            });
          }
        } else if (evt.type === 'race_player_finished') {
          const p = race.peers.get(evt.id);
          if (p) { p.finished = true; p.rank = evt.rank; }
        }
      }) : () => {};

      const raceKeys = new Set();
      function steerDelta(d) {
        race.targetLane = Math.max(0, Math.min(LANE_COUNT - 1, race.targetLane + d));
      }
      function onKeyDown(e) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
          e.preventDefault();
        }
        if (e.code === 'KeyW' || e.code === 'ArrowUp') { if (!raceKeys.has(e.code)) steerDelta(-1); }
        if (e.code === 'KeyS' || e.code === 'ArrowDown') { if (!raceKeys.has(e.code)) steerDelta(1); }
        raceKeys.add(e.code);
      }
      function onKeyUp(e) { raceKeys.delete(e.code); }
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      upBtn.addEventListener('click', () => steerDelta(-1));
      downBtn.addEventListener('click', () => steerDelta(1));
      nitroBtn.addEventListener('mousedown', () => raceKeys.add('Space'));
      nitroBtn.addEventListener('mouseup', () => raceKeys.delete('Space'));
      nitroBtn.addEventListener('mouseleave', () => raceKeys.delete('Space'));
      nitroBtn.addEventListener('touchstart', (e) => { e.preventDefault(); raceKeys.add('Space'); }, { passive: false });
      nitroBtn.addEventListener('touchend', () => raceKeys.delete('Space'));
      rematchBtn.addEventListener('click', () => launchDragRace());

      function laneCenterY(laneFloat) {
        return ROAD_TOP + (laneFloat + 0.5) * LANE_H;
      }

      function spawnTrafficWave(worldDist) {
        // Always leave at least 2 lanes clear for fair high-speed weaving!
        const blocked = new Set();
        const count = 2 + Math.floor(rng() * 3); // 2..4 cars per wave
        for (let i = 0; i < count; i++) {
          const lane = Math.floor(rng() * LANE_COUNT);
          if (blocked.has(lane)) continue;
          blocked.add(lane);
          const oncoming = lane < 3;
          race.traffic.push({
            lane,
            dist: worldDist + (rng() - 0.5) * 44,
            speed: oncoming ? -(52 + rng() * 26) : (48 + rng() * 24),
            color: TRAFFIC_COLORS[Math.floor(rng() * TRAFFIC_COLORS.length)],
            oncoming,
            passed: false,
            w: 44,
          });
        }
      }

      function drawTrafficCar(ctx, x, y, color, oncoming) {
        ctx.save();
        ctx.translate(x, y);
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(-23, -10, 48, 22);
        ctx.fillStyle = color;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(-22, -11, 44, 22, 6);
        else ctx.rect(-22, -11, 44, 22);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(oncoming ? -12 : -6, -8, 16, 16);
        if (oncoming) {
          // Bright oncoming headlights on LEFT face pointing LEFT (-X)!
          ctx.fillStyle = '#fef9c3';
          ctx.fillRect(-23, -9, 4, 5);
          ctx.fillRect(-23, 4, 4, 5);
          const g = ctx.createLinearGradient(-23, 0, -68, 0);
          g.addColorStop(0, 'rgba(254,249,195,0.45)');
          g.addColorStop(1, 'rgba(254,249,195,0)');
          ctx.fillStyle = g;
          ctx.fillRect(-68, -14, 45, 28);
        } else {
          // Red taillights on REAR/LEFT face
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-23, -9, 4, 5);
          ctx.fillRect(-23, 4, 4, 5);
          ctx.fillStyle = '#fef08a';
          ctx.fillRect(20, -9, 3, 5);
          ctx.fillRect(20, 4, 3, 5);
        }
        ctx.restore();
      }

      let raf = null;
      let prev = performance.now();

      function tick(now) {
        const dt = Math.min(0.05, (now - prev) / 1000);
        prev = now;

        if (!race.finished) {
          race.elapsed += dt;
          const braking = raceKeys.has('KeyA') || raceKeys.has('ArrowLeft');
          const wantNitro = raceKeys.has('Space') || raceKeys.has('KeyD') || raceKeys.has('ArrowRight');
          race.nitroOn = wantNitro && race.nitro > 4;

          const inOncoming = race.lanePos < 2.6;
          if (inOncoming) {
            race.wrongWayTime += dt;
            race.nitro = Math.min(100, race.nitro + dt * 11);
          }

          if (race.crashTimer > 0) {
            race.crashTimer = Math.max(0, race.crashTimer - dt);
          } else {
            const targetSpd = braking
              ? maxSpeed * 0.48
              : maxSpeed + (race.nitroOn ? nitroBonus : 0) + (inOncoming ? 12 : 0);
            const accel = race.nitroOn ? 115 : (braking ? 140 : 48 + engineLv * 6);
            race.speed += Math.sign(targetSpd - race.speed) * Math.min(Math.abs(targetSpd - race.speed), accel * dt);
            if (race.nitroOn) race.nitro = Math.max(0, race.nitro - dt * 28);
            else race.nitro = Math.min(100, race.nitro + dt * 5.5);
          }

          const diff = race.targetLane - race.lanePos;
          race.lanePos += Math.sign(diff) * Math.min(Math.abs(diff), steerSpeed * dt);
          race.dist += race.speed * dt;

          // Spawn deterministic traffic waves ahead
          while (race.nextSpawnDist < race.dist + 460) {
            spawnTrafficWave(race.nextSpawnDist);
            race.nextSpawnDist += 118 + rng() * 58;
          }

          // Update AI bots
          for (const bt of race.bots) {
            bt.dist += bt.speed * dt;
            if (Math.random() < dt * 0.6) bt.targetLane = Math.max(0, Math.min(5, bt.targetLane + (Math.random() < 0.5 ? -1 : 1)));
            const bd = bt.targetLane - bt.lanePos;
            bt.lanePos += Math.sign(bd) * Math.min(Math.abs(bd), 3.6 * dt);
          }

          // Update traffic cars & check near-miss / collisions
          const playerScreenX = 148;
          for (let i = race.traffic.length - 1; i >= 0; i--) {
            const t = race.traffic[i];
            t.dist += t.speed * dt;
            const relX = playerScreenX + (t.dist - race.dist) * 2.15;
            if (relX < -120) { race.traffic.splice(i, 1); continue; }

            const laneDist = Math.abs(race.lanePos - t.lane);
            if (Math.abs(t.dist - race.dist) < 20 && laneDist < 0.62 && race.crashTimer <= 0) {
              // Collision! Tires reduce penalty.
              race.crashTimer = Math.max(0.32, 0.72 - tiresLv * 0.06);
              race.speed = Math.max(38, race.speed * 0.45);
              race.popups.push({ x: playerScreenX, y: laneCenterY(race.lanePos) - 18, text: '💥 ÇARPMA!', life: 0.75, color: '#f87171' });
              t.passed = true;
            } else if (!t.passed && t.dist < race.dist - 16 && laneDist < 1.35) {
              t.passed = true;
              const mult = t.oncoming ? 2 : 1;
              race.nearMiss += 1;
              race.score += 50 * mult;
              race.nitro = Math.min(100, race.nitro + 8 * mult);
              race.popups.push({
                x: playerScreenX + 18,
                y: laneCenterY(race.lanePos) - 18,
                text: t.oncoming ? '⚡ MAKAS x2!' : '✨ +50 Makas',
                life: 0.75,
                color: t.oncoming ? '#38bdf8' : '#fde047',
              });
            }
          }

          for (let i = race.popups.length - 1; i >= 0; i--) {
            race.popups[i].life -= dt;
            race.popups[i].y -= dt * 28;
            if (race.popups[i].life <= 0) race.popups.splice(i, 1);
          }

          // Throttled live WebSocket sync to Discord friends
          if (liveBridge?.sendRace && now - race.lastNetSend > 95) {
            race.lastNetSend = now;
            liveBridge.sendRace('race_state', {
              dist: Math.round(race.dist),
              lanePos: Number(race.lanePos.toFixed(2)),
              speed: Math.round(race.speed),
              nitro: race.nitroOn,
            });
          }

          if (race.dist >= DIST_TARGET) {
            race.finished = true;
            race.finishTime = race.elapsed;
            const rivalsAhead = [...race.peers.values(), ...race.bots].filter((p) => p.dist > race.dist).length;
            const rank = rivalsAhead + 1;
            const basePrize = rank === 1 ? 1250 : rank === 2 ? 750 : 450;
            const bonus = Math.min(800, race.score);
            const totalPrize = basePrize + bonus;
            liveBridge?.sendRace?.('race_finish', {});
            statusBadge.textContent = `🏆 ${rank}. Oldun! (+${totalPrize} ₺)`;
            adjustCoins(totalPrize, `🏁 6 Şeritli Otoban: ${rank}. sıra! +${totalPrize} ₺ (Makas bonusu: +${bonus} ₺)`);
          } else {
            const kmh = Math.round(race.speed * 1.85);
            statusBadge.textContent = `${inOncoming ? '⬅️ KARŞI ŞERİT x2 · ' : ''}${kmh} km/s · Makas: ${race.nearMiss}`;
          }
        }

        // --- RENDER 6-LANE HIGHWAY ---
        rCtx.fillStyle = '#0f172a';
        rCtx.fillRect(0, 0, W, H);

        // Top Progress Minimap Bar (0..3000m)
        const barX = 24, barY = 16, barW = W - 48, barH = 14;
        rCtx.fillStyle = 'rgba(30,41,59,0.92)';
        rCtx.fillRect(barX, barY, barW, barH);
        rCtx.fillStyle = '#facc15';
        rCtx.fillRect(barX + barW - 4, barY - 2, 4, barH + 4);
        const plotDot = (d, col, label, isMe = false) => {
          const px = barX + Math.max(0, Math.min(1, d / DIST_TARGET)) * barW;
          rCtx.fillStyle = col;
          rCtx.beginPath();
          rCtx.arc(px, barY + barH * 0.5, isMe ? 6 : 4, 0, Math.PI * 2);
          rCtx.fill();
          if (label) {
            rCtx.fillStyle = isMe ? '#fde047' : '#e2e8f0';
            rCtx.font = isMe ? 'bold 10px sans-serif' : '9px sans-serif';
            rCtx.textAlign = 'center';
            rCtx.fillText(label.slice(0, 10), px, barY - 4);
          }
        };
        for (const bt of race.bots) plotDot(bt.dist, bt.carStyle.bodyColor, bt.username.replace('🤖 ', ''));
        for (const pr of race.peers.values()) plotDot(pr.dist, pr.carStyle?.bodyColor || '#22d3ee', pr.username);
        plotDot(race.dist, state.garage.bodyColor, myName, true);

        // Road shoulders & asphalt
        rCtx.fillStyle = '#334155';
        rCtx.fillRect(0, ROAD_TOP - 8, W, 8);
        rCtx.fillRect(0, ROAD_TOP + ROAD_H, W, 8);
        rCtx.fillStyle = '#1e242e';
        rCtx.fillRect(0, ROAD_TOP, W, ROAD_H);

        // Subtle oncoming lane tint (top 3 lanes)
        rCtx.fillStyle = 'rgba(239, 68, 68, 0.06)';
        rCtx.fillRect(0, ROAD_TOP, W, LANE_H * 3);

        // Dashed white lane dividers + double solid yellow center median!
        const scrollOff = -(race.dist * 3.8) % 52;
        for (let l = 1; l < LANE_COUNT; l++) {
          const ly = ROAD_TOP + l * LANE_H;
          if (l === 3) {
            rCtx.strokeStyle = '#facc15';
            rCtx.lineWidth = 2.5;
            rCtx.setLineDash([]);
            rCtx.beginPath();
            rCtx.moveTo(0, ly - 2.5); rCtx.lineTo(W, ly - 2.5);
            rCtx.moveTo(0, ly + 2.5); rCtx.lineTo(W, ly + 2.5);
            rCtx.stroke();
          } else {
            rCtx.strokeStyle = 'rgba(241,245,249,0.34)';
            rCtx.lineWidth = 2;
            rCtx.setLineDash([24, 28]);
            rCtx.lineDashOffset = -scrollOff;
            rCtx.beginPath();
            rCtx.moveTo(0, ly); rCtx.lineTo(W, ly);
            rCtx.stroke();
          }
        }
        rCtx.setLineDash([]);

        // Lane direction watermarks
        rCtx.fillStyle = 'rgba(255,255,255,0.14)';
        rCtx.font = 'bold 11px sans-serif';
        rCtx.textAlign = 'left';
        rCtx.fillText('⬅️ KARŞI ŞERİT (x2 MAKAS)', 10, ROAD_TOP + 13);
        rCtx.fillText('➡️ BİZİM ŞERİT', 10, ROAD_TOP + LANE_H * 3 + 15);

        // Checkered Finish Line when near
        const finScreenX = 148 + (DIST_TARGET - race.dist) * 2.15;
        if (finScreenX < W + 40 && finScreenX > -40) {
          for (let y = ROAD_TOP; y < ROAD_TOP + ROAD_H; y += 12) {
            rCtx.fillStyle = '#fff';
            rCtx.fillRect(finScreenX, y, 8, 6);
            rCtx.fillRect(finScreenX + 8, y + 6, 8, 6);
            rCtx.fillStyle = '#000';
            rCtx.fillRect(finScreenX + 8, y, 8, 6);
            rCtx.fillRect(finScreenX, y + 6, 8, 6);
          }
        }

        // Traffic cars
        for (const t of race.traffic) {
          const sx = 148 + (t.dist - race.dist) * 2.15;
          if (sx < -60 || sx > W + 80) continue;
          drawTrafficCar(rCtx, sx, laneCenterY(t.lane), t.color, t.oncoming);
        }

        // AI rival cars
        for (const bt of race.bots) {
          const sx = 148 + (bt.dist - race.dist) * 2.15;
          if (sx < -60 || sx > W + 80) continue;
          const by = laneCenterY(bt.lanePos);
          drawCustomCar25D(rCtx, sx, by, bt.carStyle, 0.34);
          rCtx.fillStyle = '#e2e8f0'; rCtx.font = 'bold 10px sans-serif'; rCtx.textAlign = 'center';
          rCtx.fillText(bt.username, sx, by - 16);
        }

        // Live Discord Friends' Custom Cars!
        for (const pr of race.peers.values()) {
          const sx = 148 + (pr.dist - race.dist) * 2.15;
          if (sx < -60 || sx > W + 80) continue;
          const py = laneCenterY(pr.lanePos);
          drawCustomCar25D(rCtx, sx, py, pr.carStyle || { bodyColor: '#14b8a6', neonColor: '#22d3ee' }, 0.36);
          rCtx.fillStyle = '#7dd3fc'; rCtx.font = 'bold 10.5px sans-serif'; rCtx.textAlign = 'center';
          rCtx.fillText(pr.username, sx, py - 18);
        }

        // Player Car
        const plY = laneCenterY(race.lanePos);
        if (race.nitroOn) {
          rCtx.fillStyle = '#38bdf8';
          rCtx.beginPath();
          rCtx.moveTo(118, plY - 5);
          rCtx.lineTo(86 - Math.random() * 18, plY);
          rCtx.lineTo(118, plY + 5);
          rCtx.fill();
        }
        drawCustomCar25D(rCtx, 148, plY, state.garage, 0.38);

        // Near-miss popups
        for (const pop of race.popups) {
          rCtx.fillStyle = pop.color;
          rCtx.font = 'bold 12px sans-serif';
          rCtx.textAlign = 'center';
          rCtx.fillText(pop.text, pop.x, pop.y);
        }

        // Bottom Nitro & Distance Bar
        rCtx.fillStyle = '#0b1120';
        rCtx.fillRect(0, ROAD_TOP + ROAD_H + 8, W, H - (ROAD_TOP + ROAD_H + 8));
        rCtx.fillStyle = '#e2e8f0';
        rCtx.font = 'bold 11.5px sans-serif';
        rCtx.textAlign = 'left';
        rCtx.fillText(`📏 ${Math.min(DIST_TARGET, Math.round(race.dist))} / ${DIST_TARGET}m`, 14, H - 10);
        rCtx.fillText(`🔥 NİTRO`, 180, H - 10);
        rCtx.fillStyle = '#1e293b';
        rCtx.fillRect(242, H - 20, 180, 11);
        rCtx.fillStyle = race.nitroOn ? '#38bdf8' : '#f97316';
        rCtx.fillRect(242, H - 20, (race.nitro / 100) * 180, 11);
        rCtx.textAlign = 'right';
        rCtx.fillStyle = '#fde047';
        rCtx.fillText(`⭐ Skor: ${race.score}`, W - 14, H - 10);

        raf = requestAnimationFrame(tick);
      }

      raf = requestAnimationFrame(tick);
      stopRaceLoop = () => {
        if (raf) cancelAnimationFrame(raf);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        if (typeof unsubRace === 'function') unsubRace();
      };
      registerCleanup(stopRaceLoop);
    }

    rebuildCards();
  }

  // ============================================================================
  // 3. HALISAHA — 2D 1v1 KAFA TOPU (HEAD SOCCER)
  // ============================================================================
  function renderHalisaha() {
    const W = 720;
    const H = 350;
    const GROUND_Y = 304;
    const GOAL_W = 52;
    const GOAL_H = 108;

    const topBar = document.createElement('div');
    topBar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;';
    topBar.innerHTML = `
      <div style="font-size:12.5px;opacity:0.9;">
        🎮 Kontroller: <strong>A / D</strong> veya <strong>← / →</strong> Hareket · <strong>W / ↑</strong> Zıpla · <strong>SPACE</strong> Şut / Kafa Vuruşu
      </div>
      <button class="sci-im-btn secondary" data-soccer-reset>🔄 Maçı Yeniden Başlat</button>
    `;

    const shell = document.createElement('div');
    shell.className = 'sci-im-canvas-shell';
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    shell.appendChild(canvas);
    bodyEl.append(topBar, shell);

    const ctx = canvas.getContext('2d');

    const match = {
      pScore: 0,
      aiScore: 0,
      timeLeft: 45,
      over: false,
      bannerText: '',
      bannerTimer: 0,
      leftNetWave: 0,
      rightNetWave: 0,
      player: { x: 170, y: GROUND_Y, vx: 0, vy: 0, r: 22, kickTimer: 0 },
      ai:     { x: W - 170, y: GROUND_Y, vx: 0, vy: 0, r: 22, kickTimer: 0 },
      ball:   { x: W / 2, y: 150, vx: 0, vy: 0, r: 14, angle: 0 },
    };

    function resetPositions(kickoffDir = 0) {
      match.player.x = 170;
      match.player.y = GROUND_Y;
      match.player.vx = 0;
      match.player.vy = 0;
      match.ai.x = W - 170;
      match.ai.y = GROUND_Y;
      match.ai.vx = 0;
      match.ai.vy = 0;
      match.ball.x = W / 2;
      match.ball.y = 145;
      match.ball.vx = kickoffDir * 95;
      match.ball.vy = -40;
    }

    function restartFullMatch() {
      match.pScore = 0;
      match.aiScore = 0;
      match.timeLeft = 45;
      match.over = false;
      match.bannerText = 'BAŞLAMA VURUŞU!';
      match.bannerTimer = 1.2;
      resetPositions(Math.random() < 0.5 ? -1 : 1);
    }

    topBar.querySelector('[data-soccer-reset]').addEventListener('click', restartFullMatch);
    restartFullMatch();

    function resolveCircleBall(actor, isPlayer) {
      const headY = actor.y - actor.r;
      const dx = match.ball.x - actor.x;
      const dy = match.ball.y - headY;
      const dist = Math.hypot(dx, dy);
      const minDist = actor.r + match.ball.r;
      if (dist < minDist && dist > 0.001) {
        const nx = dx / dist;
        const ny = dy / dist;
        match.ball.x = actor.x + nx * (minDist + 1);
        match.ball.y = headY + ny * (minDist + 1);
        const kickBoost = actor.kickTimer > 0 ? 430 : 285;
        match.ball.vx = nx * kickBoost + actor.vx * 0.45 + (isPlayer ? 55 : -55);
        match.ball.vy = Math.min(-135, ny * kickBoost - (actor.kickTimer > 0 ? 95 : 35));
      }
      // Power foot kick reach when SPACE / AI kick is active
      if (actor.kickTimer > 0) {
        const footX = actor.x + (isPlayer ? 24 : -24);
        const footY = actor.y - 10;
        if (Math.hypot(match.ball.x - footX, match.ball.y - footY) < 26) {
          match.ball.vx = isPlayer ? 520 : -520;
          match.ball.vy = -240;
        }
      }
    }

    let raf = null;
    let prev = performance.now();

    function loop(now) {
      const dt = Math.min(0.04, (now - prev) / 1000);
      prev = now;

      if (!match.over) {
        match.timeLeft = Math.max(0, match.timeLeft - dt);
        if (match.timeLeft <= 0) {
          match.over = true;
          if (match.pScore > match.aiScore) {
            match.bannerText = `🏆 MAÇ BİTTİ: ${match.pScore}-${match.aiScore} KAZANDIN! (+600 ₺)`;
            advanceQuest('soccer1', 1);
            adjustCoins(600, '⚽ Halısaha maçını kazandın! +600 ₺ ödül!');
          } else if (match.pScore === match.aiScore) {
            match.bannerText = `🤝 BERABERE (${match.pScore}-${match.aiScore}) (+150 ₺)`;
            adjustCoins(150, '⚽ Maç berabere bitti! +150 ₺ katılım ödülü.');
          } else {
            match.bannerText = `⏱️ MAÇ BİTTİ: ${match.pScore}-${match.aiScore}`;
          }
          match.bannerTimer = 99;
        }
      }

      if (match.bannerTimer > 0) match.bannerTimer -= dt;
      match.leftNetWave *= 0.92;
      match.rightNetWave *= 0.92;

      if (!match.over) {
        const p = match.player;
        const ai = match.ai;
        const b = match.ball;
        const GRAV = 920;

        // Player Controls
        p.vx = 0;
        if (heldKeys.has('KeyA') || heldKeys.has('ArrowLeft')) p.vx = -270;
        if (heldKeys.has('KeyD') || heldKeys.has('ArrowRight')) p.vx = 270;
        if ((heldKeys.has('KeyW') || heldKeys.has('ArrowUp')) && p.y >= GROUND_Y - 1) {
          p.vy = -440;
        }
        if (heldKeys.has('Space') && p.kickTimer <= 0) {
          p.kickTimer = 0.22;
        }
        if (p.kickTimer > 0) p.kickTimer -= dt;

        // Smart AI Opponent
        const targetX = b.x > W * 0.42 ? Math.min(W - GOAL_W - 22, b.x + 18) : W - 125;
        if (Math.abs(targetX - ai.x) > 8) {
          ai.vx = targetX > ai.x ? 235 : -235;
        } else {
          ai.vx = 0;
        }
        if (Math.abs(b.x - ai.x) < 68 && b.y < GROUND_Y - 55 && ai.y >= GROUND_Y - 1) {
          ai.vy = -430;
        }
        if (Math.hypot(b.x - ai.x, b.y - (ai.y - 18)) < 46 && ai.kickTimer <= 0) {
          ai.kickTimer = 0.22;
        }
        if (ai.kickTimer > 0) ai.kickTimer -= dt;

        // Integrate actors
        for (const actor of [p, ai]) {
          actor.vy += GRAV * dt;
          actor.x = Math.max(GOAL_W + actor.r, Math.min(W - GOAL_W - actor.r, actor.x + actor.vx * dt));
          actor.y += actor.vy * dt;
          if (actor.y > GROUND_Y) {
            actor.y = GROUND_Y;
            actor.vy = 0;
          }
        }

        // Ball Physics
        b.vy += 760 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.angle += b.vx * dt * 0.03;

        if (b.y + b.r > GROUND_Y) {
          b.y = GROUND_Y - b.r;
          b.vy = -b.vy * 0.76;
          b.vx *= 0.985;
        }
        if (b.y - b.r < 18) {
          b.y = 18 + b.r;
          b.vy = Math.abs(b.vy) * 0.75;
        }

        // Crossbar bounce
        const crossbarY = GROUND_Y - GOAL_H;
        if ((b.x - b.r < GOAL_W || b.x + b.r > W - GOAL_W) && Math.abs(b.y - crossbarY) < b.r + 4) {
          b.vy = -Math.abs(b.vy) - 80;
          b.vx = b.x < W / 2 ? Math.abs(b.vx) : -Math.abs(b.vx);
        }

        // Goal detection!
        if (b.x - b.r < GOAL_W - 8 && b.y > crossbarY) {
          match.aiScore += 1;
          match.leftNetWave = 14;
          match.bannerText = '⚽ RAKİP GOL ATTI!';
          match.bannerTimer = 1.4;
          resetPositions(1);
        } else if (b.x + b.r > W - GOAL_W + 8 && b.y > crossbarY) {
          match.pScore += 1;
          match.rightNetWave = 14;
          match.bannerText = '🔥 GOOOL! HARİKA KAFA!';
          match.bannerTimer = 1.4;
          resetPositions(-1);
        } else {
          // Upper side walls above goals
          if (b.x - b.r < 8) {
            b.x = 8 + b.r;
            b.vx = Math.abs(b.vx) * 0.8;
          }
          if (b.x + b.r > W - 8) {
            b.x = W - 8 - b.r;
            b.vx = -Math.abs(b.vx) * 0.8;
          }
        }

        resolveCircleBall(p, true);
        resolveCircleBall(ai, false);
      }

      // ---- RENDER STADIUM ----
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, '#0b132b');
      sky.addColorStop(1, '#1c2541');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, GROUND_Y);

      // Stadium Floodlights
      for (const lx of [105, W - 105]) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(lx - 4, 24, 8, GROUND_Y - 24);
        ctx.fillStyle = '#fef9c3';
        ctx.fillRect(lx - 18, 16, 36, 12);
        const cone = ctx.createLinearGradient(lx, 24, W / 2, GROUND_Y);
        cone.addColorStop(0, 'rgba(254, 249, 195, 0.20)');
        cone.addColorStop(1, 'rgba(254, 249, 195, 0)');
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(lx - 16, 28);
        ctx.lineTo(lx + 16, 28);
        ctx.lineTo(lx === 105 ? 430 : W - 430, GROUND_Y);
        ctx.lineTo(lx === 105 ? 30 : W - 30, GROUND_Y);
        ctx.closePath();
        ctx.fill();
      }

      // Striped Grass Pitch
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#16a34a';
        ctx.fillRect(i * (W / 12), GROUND_Y, W / 12 + 1, H - GROUND_Y);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      // Waving Goal Nets
      function drawGoal(isLeft, waveAmp) {
        const gx = isLeft ? 6 : W - GOAL_W;
        const gy = GROUND_Y - GOAL_H;
        ctx.strokeStyle = 'rgba(255,255,255,0.42)';
        ctx.lineWidth = 1.2;
        for (let ny = gy; ny <= GROUND_Y; ny += 12) {
          const wOff = Math.sin((ny - gy) * 0.08 + now * 0.02) * waveAmp * (isLeft ? -1 : 1);
          ctx.beginPath();
          ctx.moveTo(gx, ny);
          ctx.lineTo(gx + GOAL_W - 6 + wOff, ny);
          ctx.stroke();
        }
        for (let nx = 0; nx <= GOAL_W - 6; nx += 11) {
          ctx.beginPath();
          ctx.moveTo(gx + nx, gy);
          ctx.lineTo(gx + nx + Math.sin(now * 0.02) * waveAmp * 0.5, GROUND_Y);
          ctx.stroke();
        }
        // Goalposts
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 5;
        ctx.beginPath();
        if (isLeft) {
          ctx.moveTo(6, GROUND_Y);
          ctx.lineTo(6, gy);
          ctx.lineTo(GOAL_W, gy);
        } else {
          ctx.moveTo(W - 6, GROUND_Y);
          ctx.lineTo(W - 6, gy);
          ctx.lineTo(W - GOAL_W, gy);
        }
        ctx.stroke();
      }
      drawGoal(true, match.leftNetWave);
      drawGoal(false, match.rightNetWave);

      // Draw Head Soccer Athletes
      function drawAthlete(actor, shirtColor, headColor, facingRight, label) {
        const headY = actor.y - actor.r;
        // Boot (swings forward when kicking)
        const swing = actor.kickTimer > 0 ? (facingRight ? 18 : -18) : 0;
        ctx.fillStyle = '#111827';
        ctx.beginPath();
        ctx.ellipse(actor.x + swing + (facingRight ? 6 : -6), actor.y - 5 - Math.abs(swing) * 0.3, 12, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Big Head
        ctx.fillStyle = shirtColor;
        ctx.beginPath();
        ctx.arc(actor.x, headY + 8, 13, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = headColor;
        ctx.beginPath();
        ctx.arc(actor.x, headY - 2, actor.r - 3, 0, Math.PI * 2);
        ctx.fill();
        // Headband & Eye
        ctx.fillStyle = shirtColor;
        ctx.fillRect(actor.x - 18, headY - 12, 36, 5);
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(actor.x + (facingRight ? 7 : -7), headY - 3, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, actor.x, headY - 26);
      }

      drawAthlete(match.player, '#0ea5e9', '#fde68a', true, 'SEN');
      drawAthlete(match.ai, '#ef4444', '#fed7aa', false, 'RAKİP BOT');

      // Soccer Ball
      ctx.save();
      ctx.translate(match.ball.x, match.ball.y);
      ctx.rotate(match.ball.angle);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, match.ball.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      for (let a = 0; a < 5; a++) {
        const ang = (a * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * 10, Math.sin(ang) * 10, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Scoreboard HUD
      ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
      ctx.beginPath();
      ctx.roundRect(W / 2 - 115, 12, 230, 42, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(234, 179, 8, 0.5)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${match.pScore}`, W / 2 - 68, 39);
      ctx.fillStyle = '#f87171';
      ctx.fillText(`${match.aiScore}`, W / 2 + 68, 39);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 14px monospace';
      ctx.fillText(`${Math.ceil(match.timeLeft)} sn`, W / 2, 38);

      if (match.bannerTimer > 0 && match.bannerText) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.beginPath();
        ctx.roundRect(W / 2 - 190, 96, 380, 44, 12);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText(match.bannerText, W / 2, 124);
      }
      ctx.textAlign = 'start';

      raf = requestAnimationFrame(loop);
    }

    raf = requestAnimationFrame(loop);
    registerCleanup(() => {
      if (raf) cancelAnimationFrame(raf);
    });
  }

  // ============================================================================
  // 4. GÜNLÜK ÇARKIFELEK (WHEEL OF FORTUNE)
  // ============================================================================
  function renderWheel() {
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:center;padding:8px 0;';
    wrap.innerHTML = `
      <div style="position:relative;width:330px;height:330px;flex-shrink:0;">
        <canvas width="330" height="330" data-wheel-canvas></canvas>
      </div>
      <div class="sci-im-card" style="flex:1;min-width:260px;max-width:390px;">
        <h4><span>🎡 Kasaba Şans Çarkı</span><span class="sci-im-badge" data-wheel-state></span></h4>
        <p style="font-size:13px;opacity:0.86;line-height:1.5;margin:0 0 12px;">
          Her gün 1 ücretsiz çevirme hakkın var! Büyük Jackpot <strong>+5000 ₺</strong>, Nadir Garaj Stickerları ve Altın Yem kazanma şansı.
        </p>
        <div data-wheel-reward style="margin-bottom:12px;padding:10px 12px;border-radius:10px;background:rgba(234,179,8,0.14);border:1px solid rgba(234,179,8,0.35);font-size:13px;display:none;"></div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button class="sci-im-btn" data-spin-btn style="padding:11px;font-size:14px;">🎡 Çarkıfeleği Çevir!</button>
        </div>
      </div>
    `;
    bodyEl.appendChild(wrap);

    const canvas = wrap.querySelector('[data-wheel-canvas]');
    const ctx = canvas.getContext('2d');
    const spinBtn = wrap.querySelector('[data-spin-btn]');
    const stateBadge = wrap.querySelector('[data-wheel-state]');
    const rewardBox = wrap.querySelector('[data-wheel-reward]');

    let currentAngle = 0;
    let spinning = false;
    let raf = null;

    function syncUI() {
      stateBadge.textContent = state.wheel.dailyUsed ? 'Günlük Hak Kullanıldı ✓' : 'Ücretsiz Hak Hazır!';
      spinBtn.textContent = state.wheel.dailyUsed ? '🎡 Tekrar Çevir (250 ₺)' : '🎡 Ücretsiz Günlük Çevir!';
      if (state.wheel.lastReward) {
        rewardBox.style.display = 'block';
        rewardBox.innerHTML = `🎁 <strong>Son Ödülün:</strong> ${state.wheel.lastReward.label}<br><span style="opacity:0.85;font-size:12px;">${state.wheel.lastReward.desc}</span>`;
      }
    }

    function drawWheel(angle) {
      const cx = 165;
      const cy = 165;
      const R = 146;
      const n = WHEEL_WEDGES.length;
      const arc = (Math.PI * 2) / n;

      ctx.clearRect(0, 0, 330, 330);

      // Outer gold bezel
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.arc(cx, cy, R + 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.stroke();

      for (let i = 0; i < n; i++) {
        const a0 = angle + i * arc;
        const a1 = a0 + arc;
        ctx.fillStyle = WHEEL_WEDGES[i].color;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, R, a0, a1);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Text label
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a0 + arc / 2);
        ctx.textAlign = 'right';
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 12px sans-serif';
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 3;
        ctx.fillText(WHEEL_WEDGES[i].label, R - 14, 4);
        ctx.restore();
      }

      // Rim lights
      for (let i = 0; i < n * 2; i++) {
        const la = angle + (i * Math.PI) / n;
        ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#ffffff';
        ctx.beginPath();
        ctx.arc(cx + Math.cos(la) * (R + 6), cy + Math.sin(la) * (R + 6), 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Center cap
      ctx.fillStyle = '#1e293b';
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SCI', cx, cy + 5);

      // Top pointer arrow (at -PI/2)
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 13, 4);
      ctx.lineTo(cx + 13, 4);
      ctx.lineTo(cx, 28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    spinBtn.addEventListener('click', () => {
      if (spinning) return;
      if (state.wheel.dailyUsed) {
        adjustCoins(-250);
      } else {
        state.wheel.dailyUsed = true;
      }
      spinning = true;
      spinBtn.disabled = true;

      const startAngle = currentAngle;
      const extraSpins = (5 + Math.random() * 3) * Math.PI * 2;
      const targetAngle = startAngle + extraSpins;
      const duration = 3900;
      const t0 = performance.now();

      function anim(now) {
        const t = Math.min(1, (now - t0) / duration);
        const ease = 1 - Math.pow(1 - t, 3.4);
        currentAngle = startAngle + (targetAngle - startAngle) * ease;
        drawWheel(currentAngle);

        if (t < 1) {
          raf = requestAnimationFrame(anim);
        } else {
          spinning = false;
          spinBtn.disabled = false;
          const n = WHEEL_WEDGES.length;
          const arc = (Math.PI * 2) / n;
          // Pointer is at -Math.PI / 2 (top 12 o'clock)
          const norm = (((-Math.PI / 2 - currentAngle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const idx = Math.floor(norm / arc) % n;
          const prize = WHEEL_WEDGES[idx];
          state.wheel.lastReward = prize;
          advanceQuest('spin1', 1);
          if (prize.coins > 0) {
            adjustCoins(prize.coins, `🎡 Çarkıfelek: ${prize.label}! ${prize.desc}`);
          } else {
            onToast(`🎡 Çarkıfelek: ${prize.label}! ${prize.desc}`);
          }
          syncUI();
        }
      }
      raf = requestAnimationFrame(anim);
    });

    drawWheel(currentAngle);
    syncUI();
    registerCleanup(() => {
      if (raf) cancelAnimationFrame(raf);
    });
  }

  // ============================================================================
  // 5. GÜNLÜK GÖREV TABLOSU (PARCHMENT NOTICE BOARD)
  // ============================================================================
  function renderQuestboard() {
    const container = document.createElement('div');
    container.style.cssText = 'display:flex;flex-direction:column;gap:10px;';
    bodyEl.appendChild(container);

    function drawList() {
      container.innerHTML = '';
      for (const q of state.quests) {
        const pct = Math.round((q.progress / q.goal) * 100);
        const done = q.progress >= q.goal;
        const card = document.createElement('div');
        card.className = 'sci-im-card';
        card.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;';
        card.innerHTML = `
          <div style="flex:1;min-width:230px;">
            <div style="display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;margin-bottom:6px;">
              <span>📌 ${q.title}</span>
              <span class="sci-im-badge">+${q.reward} ₺</span>
            </div>
            <div class="sci-im-progress"><div style="width:${pct}%;"></div></div>
            <div style="font-size:11.5px;opacity:0.78;margin-top:4px;">İlerleme: ${q.progress} / ${q.goal}</div>
          </div>
        `;
        const actions = document.createElement('div');
        actions.style.cssText = 'display:flex;gap:6px;align-items:center;';

        if (!done && !q.claimed && q.id === 'fish3') {
          const simBtn = document.createElement('button');
          simBtn.className = 'sci-im-btn secondary';
          simBtn.textContent = '+1 Balık Simüle Et';
          simBtn.addEventListener('click', () => {
            advanceQuest('fish3', 1);
            drawList();
          });
          actions.appendChild(simBtn);
        }

        const claimBtn = document.createElement('button');
        claimBtn.className = q.claimed ? 'sci-im-btn secondary' : 'sci-im-btn accent-emerald';
        claimBtn.disabled = !done || q.claimed;
        claimBtn.textContent = q.claimed ? 'Ödül Alındı ✓' : done ? `🎁 Ödülü Al (+${q.reward} ₺)` : 'Devam Ediyor';
        claimBtn.addEventListener('click', () => {
          if (!done || q.claimed) return;
          q.claimed = true;
          adjustCoins(q.reward, `📜 Görev Tamamlandı: ${q.title} (+${q.reward} ₺)`);
          drawList();
        });
        actions.appendChild(claimBtn);
        card.appendChild(actions);
        container.appendChild(card);
      }
    }
    drawList();
  }

  // ============================================================================
  // 6. OYUN SALONU (LAYERED 2.5D ARCADE + 5 PLAYABLE QUICK GAMES)
  // ============================================================================
  function renderArcade(initialGame = null) {
    layersEl.innerHTML = '';

    const tabs = [
      { id: 'bj',   label: '🃏 Blackjack' },
      { id: 'roul', label: '🎡 Rulet' },
      { id: 'slot', label: '🎰 Slot Makinesi' },
      { id: 'coin', label: '🪙 Yazı-Tura' },
      { id: 'rps',  label: '✊ Taş-Kağıt-Makas' },
    ];
    const gameAlias = { blackjack: 'bj', bj: 'bj', roulette: 'roul', roul: 'roul', slots: 'slot', slot: 'slot', coinflip: 'coin', coin: 'coin', rps: 'rps' };
    let activeTab = gameAlias[String(initialGame || '').toLowerCase()] || 'bj';
    let bet = 100;

    const hubCard = document.createElement('div');
    hubCard.className = 'sci-im-card';
    bodyEl.appendChild(hubCard);

    const headerRow = document.createElement('div');
    headerRow.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;';
    const tabRow = document.createElement('div');
    tabRow.className = 'sci-im-pill-row';
    tabRow.style.marginBottom = '0';

    const betRow = document.createElement('div');
    betRow.className = 'sci-im-pill-row';
    betRow.style.marginBottom = '0';

    const stage = document.createElement('div');
    hubCard.append(headerRow, stage);
    headerRow.append(tabRow, betRow);

    function renderToolbar() {
      tabRow.innerHTML = '';
      for (const t of tabs) {
        const b = document.createElement('button');
        b.className = `sci-im-pill ${activeTab === t.id ? 'active' : ''}`;
        b.textContent = t.label;
        b.addEventListener('click', () => {
          activeTab = t.id;
          renderToolbar();
          renderActiveGame();
        });
        tabRow.appendChild(b);
      }
      betRow.innerHTML = '<span style="font-size:12px;opacity:0.8;align-self:center;margin-right:4px;">Bahis:</span>';
      for (const amt of [100, 250, 500]) {
        const b = document.createElement('button');
        b.className = `sci-im-pill ${bet === amt ? 'active' : ''}`;
        b.textContent = `${amt} ₺`;
        b.addEventListener('click', () => {
          bet = amt;
          renderToolbar();
        });
        betRow.appendChild(b);
      }
    }

    function renderActiveGame() {
      stage.innerHTML = '';

      // 1. BLACKJACK
      if (activeTab === 'bj') {
        const suits = ['♠', '♥', '♦', '♣'];
        const ranks = [
          { r: 'A', v: 11 }, { r: '2', v: 2 }, { r: '3', v: 3 }, { r: '4', v: 4 },
          { r: '5', v: 5 }, { r: '6', v: 6 }, { r: '7', v: 7 }, { r: '8', v: 8 },
          { r: '9', v: 9 }, { r: '10', v: 10 }, { r: 'J', v: 10 }, { r: 'Q', v: 10 }, { r: 'K', v: 10 },
        ];
        const drawCard = () => {
          const rk = ranks[Math.floor(Math.random() * ranks.length)];
          const st = suits[Math.floor(Math.random() * suits.length)];
          return { label: `${rk.r}${st}`, v: rk.v, red: st === '♥' || st === '♦' };
        };
        const scoreHand = (hand) => {
          let sum = hand.reduce((s, c) => s + c.v, 0);
          let aces = hand.filter((c) => c.v === 11).length;
          while (sum > 21 && aces > 0) {
            sum -= 10;
            aces -= 1;
          }
          return sum;
        };

        let playerHand = [drawCard(), drawCard()];
        let dealerHand = [drawCard(), drawCard()];
        let inRound = true;
        let msg = 'Kart Çek veya Kal seç!';
        adjustCoins(-bet);

        const renderBJ = () => {
          const pScore = scoreHand(playerHand);
          const dScore = inRound ? dealerHand[0].v : scoreHand(dealerHand);
          const cardBadge = (c, hidden = false) =>
            `<span style="display:inline-flex;align-items:center;justify-content:center;width:42px;height:56px;border-radius:8px;background:${hidden ? '#334155' : '#f8fafc'};color:${hidden ? '#cbd5e1' : c.red ? '#dc2626' : '#0f172a'};font-weight:800;font-size:15px;box-shadow:0 3px 8px rgba(0,0,0,0.35);">${hidden ? '?' : c.label}</span>`;

          stage.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:center;justify-content:space-between;">
              <div>
                <div style="font-size:12px;opacity:0.75;margin-bottom:5px;">Krupiye (${inRound ? `${dScore}+?` : dScore})</div>
                <div style="display:flex;gap:7px;">${dealerHand.map((c, idx) => cardBadge(c, inRound && idx === 1)).join('')}</div>
              </div>
              <div>
                <div style="font-size:12px;opacity:0.75;margin-bottom:5px;">Senin Elin (${pScore})</div>
                <div style="display:flex;gap:7px;">${playerHand.map((c) => cardBadge(c)).join('')}</div>
              </div>
              <div style="display:flex;flex-direction:column;gap:7px;min-width:190px;">
                <div style="font-size:13px;font-weight:700;color:#fde047;">${msg}</div>
                <div style="display:flex;gap:7px;">
                  ${inRound
                    ? `<button class="sci-im-btn" data-bj-hit>🃏 Kart Çek</button><button class="sci-im-btn secondary" data-bj-stand>✋ Kal</button>`
                    : `<button class="sci-im-btn accent-emerald" data-bj-new>🔄 Yeni El (${bet} ₺)</button>`}
                </div>
              </div>
            </div>
          `;

          stage.querySelector('[data-bj-hit]')?.addEventListener('click', () => {
            playerHand.push(drawCard());
            if (scoreHand(playerHand) > 21) {
              inRound = false;
              msg = '💥 21 Aşıldı (Bust)! Krupiye Kazandı.';
            }
            renderBJ();
          });

          stage.querySelector('[data-bj-stand]')?.addEventListener('click', () => {
            inRound = false;
            while (scoreHand(dealerHand) < 17) dealerHand.push(drawCard());
            const ps = scoreHand(playerHand);
            const ds = scoreHand(dealerHand);
            if (ds > 21 || ps > ds) {
              msg = `🏆 Kazandın! (+${bet * 2} ₺)`;
              adjustCoins(bet * 2, `🃏 Blackjack kazandın! +${bet * 2} ₺`);
            } else if (ps === ds) {
              msg = `🤝 Berabere! (${bet} ₺ İade)`;
              adjustCoins(bet);
            } else {
              msg = 'Krupiye Kazandı!';
            }
            renderBJ();
          });

          stage.querySelector('[data-bj-new]')?.addEventListener('click', renderActiveGame);
        };
        renderBJ();
        return;
      }

      // 2. ROULETTE
      if (activeTab === 'roul') {
        stage.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="sci-im-btn" style="background:#dc2626;color:#fff;border-color:#f87171;" data-roul="red">🔴 Kırmızı (2x)</button>
              <button class="sci-im-btn" style="background:#1e293b;color:#fff;border-color:#64748b;" data-roul="black">⚫ Siyah (2x)</button>
              <button class="sci-im-btn" style="background:#059669;color:#fff;border-color:#34d399;" data-roul="green">🟢 Yeşil 0 (14x)</button>
              <button class="sci-im-btn secondary" data-roul="even">Çift (2x)</button>
              <button class="sci-im-btn secondary" data-roul="odd">Tek (2x)</button>
            </div>
            <div data-roul-res style="font-size:14px;font-weight:700;color:#fde047;">Bahis rengini veya sayıyı seç!</div>
          </div>
        `;
        const resEl = stage.querySelector('[data-roul-res]');
        stage.querySelectorAll('[data-roul]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const pick = btn.getAttribute('data-roul');
            adjustCoins(-bet);
            const num = Math.floor(Math.random() * 37);
            const color = num === 0 ? 'green' : num % 2 === 1 ? 'red' : 'black';
            let mult = 0;
            if (pick === color) mult = color === 'green' ? 14 : 2;
            else if (pick === 'even' && num !== 0 && num % 2 === 0) mult = 2;
            else if (pick === 'odd' && num % 2 === 1) mult = 2;

            const badge = color === 'green' ? '🟢' : color === 'red' ? '🔴' : '⚫';
            if (mult > 0) {
              const win = bet * mult;
              resEl.textContent = `${badge} Top ${num} geldi! +${win} ₺ Kazandın!`;
              adjustCoins(win, `🎡 Rulet ${num} geldi! +${win} ₺`);
            } else {
              resEl.textContent = `${badge} Top ${num} geldi. Tekrar dene!`;
            }
          });
        });
        return;
      }

      // 3. SLOT MACHINE
      if (activeTab === 'slot') {
        const symbols = ['🍒', '🍋', '🔔', '💎', '7️⃣', '⭐'];
        stage.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;">
            <div style="display:flex;gap:10px;">
              <div data-reel="0" style="width:62px;height:66px;border-radius:12px;background:#090d16;border:2px solid #eab308;display:flex;align-items:center;justify-content:center;font-size:32px;">7️⃣</div>
              <div data-reel="1" style="width:62px;height:66px;border-radius:12px;background:#090d16;border:2px solid #eab308;display:flex;align-items:center;justify-content:center;font-size:32px;">💎</div>
              <div data-reel="2" style="width:62px;height:66px;border-radius:12px;background:#090d16;border:2px solid #eab308;display:flex;align-items:center;justify-content:center;font-size:32px;">⭐</div>
            </div>
            <div style="flex:1;min-width:200px;">
              <div data-slot-msg style="font-size:13.5px;font-weight:700;color:#fde047;margin-bottom:8px;">3 eşleşme 8x, 2 eşleşme 2x kazandırır!</div>
              <button class="sci-im-btn accent-race" data-slot-spin>🎰 Kolu Çek (${bet} ₺)</button>
            </div>
          </div>
        `;
        const reels = [0, 1, 2].map((i) => stage.querySelector(`[data-reel="${i}"]`));
        const msgEl = stage.querySelector('[data-slot-msg]');
        const spinBtn = stage.querySelector('[data-slot-spin]');
        let timer = null;

        spinBtn.addEventListener('click', () => {
          spinBtn.disabled = true;
          adjustCoins(-bet);
          let ticks = 0;
          timer = setInterval(() => {
            ticks += 1;
            const cur = reels.map((el) => {
              const sym = symbols[Math.floor(Math.random() * symbols.length)];
              el.textContent = sym;
              return sym;
            });
            if (ticks >= 10) {
              clearInterval(timer);
              spinBtn.disabled = false;
              if (cur[0] === cur[1] && cur[1] === cur[2]) {
                const win = bet * 8;
                msgEl.textContent = `🎉 SÜPER ÜÇLÜ (${cur[0]})! +${win} ₺!`;
                adjustCoins(win, `🎰 Slot Jackpot! +${win} ₺`);
              } else if (cur[0] === cur[1] || cur[1] === cur[2] || cur[0] === cur[2]) {
                const win = bet * 2;
                msgEl.textContent = `✨ İkili Eşleşme! +${win} ₺ Kazandın!`;
                adjustCoins(win, `🎰 Slot ikili eşleşme: +${win} ₺`);
              } else {
                msgEl.textContent = 'Eşleşme yok, şansını tekrar dene!';
              }
            }
          }, 65);
          registerCleanup(() => clearInterval(timer));
        });
        return;
      }

      // 4. COIN FLIP (YAZI-TURA)
      if (activeTab === 'coin') {
        stage.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;">
            <div style="display:flex;gap:10px;">
              <button class="sci-im-btn" data-cf="yazi">🪙 YAZI Seç (2x)</button>
              <button class="sci-im-btn secondary" data-cf="tura">🦅 TURA Seç (2x)</button>
            </div>
            <div data-cf-res style="font-size:14px;font-weight:700;color:#fde047;">Yazı mı Tura mı?</div>
          </div>
        `;
        const res = stage.querySelector('[data-cf-res]');
        stage.querySelectorAll('[data-cf]').forEach((b) => {
          b.addEventListener('click', () => {
            const pick = b.getAttribute('data-cf');
            adjustCoins(-bet);
            const outcome = Math.random() < 0.5 ? 'yazi' : 'tura';
            const label = outcome === 'yazi' ? 'YAZI' : 'TURA';
            if (pick === outcome) {
              res.textContent = `🪙 Para ${label} geldi! +${bet * 2} ₺ Kazandın!`;
              adjustCoins(bet * 2, `🪙 Yazı-Tura bildin! +${bet * 2} ₺`);
            } else {
              res.textContent = `🪙 Para ${label} geldi. Kaybettin.`;
            }
          });
        });
        return;
      }

      // 5. ROCK PAPER SCISSORS (TAŞ-KAĞIT-MAKAS)
      stage.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:14px;">
          <div style="display:flex;gap:8px;">
            <button class="sci-im-btn secondary" data-rps="tas">🪨 Taş</button>
            <button class="sci-im-btn secondary" data-rps="kagit">📄 Kağıt</button>
            <button class="sci-im-btn secondary" data-rps="makas">✂️ Makas</button>
          </div>
          <div data-rps-res style="font-size:14px;font-weight:700;color:#fde047;">Hamleni seç! (2x Ödül)</div>
        </div>
      `;
      const rpsRes = stage.querySelector('[data-rps-res]');
      const names = { tas: '🪨 Taş', kagit: '📄 Kağıt', makas: '✂️ Makas' };
      const beats = { tas: 'makas', kagit: 'tas', makas: 'kagit' };
      stage.querySelectorAll('[data-rps]').forEach((b) => {
        b.addEventListener('click', () => {
          const p = b.getAttribute('data-rps');
          const opts = ['tas', 'kagit', 'makas'];
          const ai = opts[Math.floor(Math.random() * 3)];
          adjustCoins(-bet);
          if (p === ai) {
            rpsRes.textContent = `Sen: ${names[p]} vs Bot: ${names[ai]} — Berabere (İade)`;
            adjustCoins(bet);
          } else if (beats[p] === ai) {
            rpsRes.textContent = `Sen: ${names[p]} vs Bot: ${names[ai]} — 🏆 +${bet * 2} ₺ Kazandın!`;
            adjustCoins(bet * 2, `✊ Taş-Kağıt-Makas kazandın! +${bet * 2} ₺`);
          } else {
            rpsRes.textContent = `Sen: ${names[p]} vs Bot: ${names[ai]} — Bot kazandı!`;
          }
        });
      });
    }

    renderToolbar();
    renderActiveGame();
  }

  // ============================================================================
  // 7. KAMP ALANI & AMFİ DJ SAHNESİ (SCI MUSIC BOT + YOUTUBE NOCOOOKIE EMBED)
  // ============================================================================
  function renderCampOrAmphitheater(buildingId) {
    const isAmp = buildingId === 'amphitheater';
    const presets = [
      { title: 'Lo-Fi Girl Radio', id: 'jfKfPfyJRdk' },
      { title: 'Synthwave Gece Sürüşü', id: '4xDzrJKXOOY' },
      { title: 'Kamp Ateşi Akustik', id: 'DWcJFNfaw9c' },
    ];

    const grid = document.createElement('div');
    grid.className = 'sci-im-grid-2';
    bodyEl.appendChild(grid);

    // Left: SCI Music Bot Live Sync + YouTube Input
    const botCard = document.createElement('div');
    botCard.className = 'sci-im-card';
    const barsHtml = Array.from({ length: 14 }, (_, i) =>
      `<span style="animation-delay:${(i * 0.09).toFixed(2)}s;height:${6 + (i % 4) * 4}px;"></span>`
    ).join('');

    botCard.innerHTML = `
      <h4>
        <span>🤖 SCI Müzik Botu Senkronu</span>
        <span class="sci-im-badge" data-music-badge>${state.music.playing ? 'CANLI YAYINDA' : 'HAZIR'}</span>
      </h4>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:10px;background:rgba(0,0,0,0.28);margin-bottom:12px;">
        <div>
          <div style="font-size:11px;opacity:0.7;">Ses Kanalı: #${isAmp ? 'amfi-dj-sahnesi' : 'kamp-atesi'}</div>
          <div style="font-size:13px;font-weight:700;margin-top:2px;" data-track-label>${state.music.botTrack}</div>
        </div>
        <div class="sci-im-eq ${state.music.playing ? '' : 'paused'}" data-eq>${barsHtml}</div>
      </div>

      <div style="font-size:12px;font-weight:600;margin-bottom:6px;">🎬 YouTube Linki veya Video ID:</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
        <input class="sci-im-input" type="text" data-yt-input placeholder="https://www.youtube.com/watch?v=... veya youtu.be/..." value="${state.music.rawUrl}" />
      </div>
      <div class="sci-im-pill-row" style="margin-bottom:12px;">
        ${presets.map((p) => `<button class="sci-im-pill" data-yt-preset="${p.id}">${p.title}</button>`).join('')}
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <button class="sci-im-btn accent-emerald" data-yt-open style="flex:1;">🎬 Sahne Perdesinde Aç</button>
        <button class="sci-im-btn secondary" data-yt-stop>⏹ Yayını Durdur</button>
      </div>
    `;

    // Right: Outdoor Cinema / DJ Stage Screen Card
    const stageCard = document.createElement('div');
    stageCard.className = 'sci-im-card';
    stageCard.innerHTML = `
      <h4>
        <span>${isAmp ? '🎵 Açıkhava Amfi DJ Dev Perdesi' : '🏕️ Kamp Sinema Perdesi'}</span>
        <span class="sci-im-badge">Spot Işıkları Senkron</span>
      </h4>
      <div class="sci-im-yt-frame" data-yt-mount></div>
    `;

    grid.append(botCard, stageCard);

    const inputEl = botCard.querySelector('[data-yt-input]');
    const eqEl = botCard.querySelector('[data-eq]');
    const badgeEl = botCard.querySelector('[data-music-badge]');
    const mountEl = stageCard.querySelector('[data-yt-mount]');

    function mountCurrentVideo() {
      if (state.music.youtubeId) {
        const src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(state.music.youtubeId)}?autoplay=1&rel=0`;
        mountEl.innerHTML = `<iframe src="${src}" title="SCI Glade Sahne Perdesi" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      } else {
        mountEl.innerHTML = `
          <div style="font-size:12px;opacity:0.78;padding:24px;text-align:center;">
            <div style="font-size:28px;margin-bottom:8px;">📽️</div>
            YouTube linki girip sahne perdesinde başlat.
          </div>
        `;
      }
      eqEl.classList.toggle('paused', !state.music.playing);
      badgeEl.textContent = state.music.playing ? 'CANLI YAYINDA' : 'HAZIR';
    }

    function launchVideoFromInput() {
      const raw = inputEl.value.trim();
      const vid = extractYouTubeId(raw);
      if (!vid) {
        onToast('⚠️ Geçerli bir YouTube linki veya 11 haneli Video ID girin.');
        return;
      }
      state.music.rawUrl = raw;
      state.music.youtubeId = vid;
      state.music.playing = true;
      advanceQuest('music1', 1);
      onMusicStateChange(true);
      onToast('🎵 Sahne perdesi açıldı! Dışarıdaki 3D amfi spot ışıkları aktif!');
      mountCurrentVideo();
    }

    botCard.querySelector('[data-yt-open]').addEventListener('click', launchVideoFromInput);
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') launchVideoFromInput();
    });

    botCard.querySelectorAll('[data-yt-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-yt-preset');
        inputEl.value = `https://www.youtube.com/watch?v=${id}`;
        state.music.botTrack = `SCI Sahne — ${btn.textContent}`;
        botCard.querySelector('[data-track-label]').textContent = state.music.botTrack;
        launchVideoFromInput();
      });
    });

    botCard.querySelector('[data-yt-stop]').addEventListener('click', () => {
      state.music.youtubeId = null;
      state.music.playing = false;
      onMusicStateChange(false);
      onToast('⏹ Sahne yayını ve dış spot ışıkları durduruldu.');
      mountCurrentVideo();
    });

    mountCurrentVideo();
  }

  // ============================================================================
  // 8. HOMESTEAD (MERGED HOUSE + FARM), CABIN (TOOLS/STORAGE), CAFE & TOWN PANELS
  // ============================================================================
  function renderHomestead(initialTab = 'house') {
    let tab = initialTab === 'farm' ? 'farm' : 'house';

    const topRow = document.createElement('div');
    topRow.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;';
    const seg = document.createElement('div');
    seg.className = 'sci-im-seg';
    const summaryBadge = document.createElement('span');
    summaryBadge.className = 'sci-im-badge';
    topRow.append(seg, summaryBadge);

    const content = document.createElement('div');
    content.style.cssText = 'display:flex;flex-direction:column;gap:12px;';
    bodyEl.append(topRow, content);

    let localCleanup = null;
    function clearLocal() {
      if (localCleanup) {
        try { localCleanup(); } catch {}
        localCleanup = null;
      }
      layersEl.innerHTML = '';
      content.innerHTML = '';
    }
    registerCleanup(clearLocal);

    function renderTab() {
      clearLocal();
      const readyCount = state.farmPlots.filter((p) => p.ready).length;
      summaryBadge.textContent = `Enerji %${state.house.energy} · ${readyCount} Ürün Hazır`;

      seg.innerHTML = `
        <button class="${tab === 'house' ? 'active' : ''}" data-ht="house">Evim</button>
        <button class="${tab === 'farm' ? 'active' : ''}" data-ht="farm">Çiftlik (${readyCount})</button>
      `;
      seg.querySelectorAll('[data-ht]').forEach((b) => {
        b.addEventListener('click', () => {
          const next = b.getAttribute('data-ht');
          if (next === tab) return;
          tab = next;
          renderTab();
        });
      });

      if (tab === 'house') {
        layersEl.innerHTML = '';

        const card = document.createElement('div');
        card.className = 'sci-im-card';
        card.innerHTML = `
          <h4><span>Ev Konforu</span><span class="sci-im-badge" data-house-en>Enerji %${state.house.energy}</span></h4>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
            <div style="font-size:12.5px;opacity:0.78;">${state.house.theme} · Şömine başında kısa mola ile enerjini yenile.</div>
            <button class="sci-im-btn accent-emerald" data-rest-btn>Dinlen (%100)</button>
          </div>
        `;
        card.querySelector('[data-rest-btn]').addEventListener('click', () => {
          state.house.energy = 100;
          card.querySelector('[data-house-en]').textContent = 'Enerji %100';
          summaryBadge.textContent = `Enerji %100 · ${readyCount} Ürün Hazır`;
          onToast('Enerjin %100 yenilendi.');
        });
        content.appendChild(card);
        return;
      }

      // Farm tab
      const grid = document.createElement('div');
      grid.className = 'sci-im-grid-2';
      content.appendChild(grid);

      function drawPlots() {
        grid.innerHTML = '';
        const nowReady = state.farmPlots.filter((p) => p.ready).length;
        summaryBadge.textContent = `Enerji %${state.house.energy} · ${nowReady} Ürün Hazır`;
        seg.querySelector('[data-ht="farm"]').textContent = `Çiftlik (${nowReady})`;
        state.farmPlots.forEach((p) => {
          const nowTs = Date.now();
          if (!p.ready && p.readyAt && nowTs >= p.readyAt) {
            p.ready = true;
            p.readyAt = 0;
            p.stage = 'Hasada Hazır';
          }
          const growing = !p.ready && p.readyAt && nowTs < p.readyAt;
          const remSec = growing ? Math.max(1, Math.ceil((p.readyAt - nowTs) / 1000)) : 0;
          const c = document.createElement('div');
          c.className = 'sci-im-card';
          c.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;';
          c.innerHTML = `
            <div>
              <div style="font-weight:600;font-size:13px;">${p.crop}</div>
              <div style="font-size:11.5px;opacity:0.65;margin-top:2px;">${growing ? `⏳ Büyüyor (${remSec} sn)` : p.stage}</div>
            </div>
          `;
          const b = document.createElement('button');
          b.className = p.ready ? 'sci-im-btn accent-emerald' : 'sci-im-btn secondary';
          b.disabled = Boolean(growing);
          b.textContent = p.ready ? `Hasat (+${p.reward} ₺)` : growing ? `⏳ ${remSec} sn` : 'Sula & Gübrele (40 ₺)';
          b.addEventListener('click', () => {
            if (p.ready) {
              p.ready = false;
              p.readyAt = 0;
              p.stage = 'Yeni Ekildi';
              adjustCoins(p.reward, `${p.crop} hasat edildi (+${p.reward} ₺).`);
            } else if (!p.readyAt || Date.now() >= p.readyAt) {
              if (!adjustCoins(-40, `${p.crop} sulandı — 45 sn sonra hasada hazır!`)) return;
              p.readyAt = Date.now() + 45000;
              p.stage = 'Sulandı · Büyüyor';
            }
            drawPlots();
          });
          c.appendChild(b);
          grid.appendChild(c);
        });
      }
      drawPlots();
    }

    renderTab();
  }

  function renderCabin() {
    const petCatalog = [
      { id: 'dog',    ico: '🐶', name: 'Sadık Köpek',   rarity: 'Yaygın',   buff: '+%5 XP',       price: 0 },
      { id: 'cat',    ico: '🐱', name: 'Tekir Kedi',    rarity: 'Yaygın',   buff: '+%4 ₺',        price: 0 },
      { id: 'bunny',  ico: '🐰', name: 'Pamuk Tavşan',  rarity: 'Yaygın',   buff: '+%4 Şans',     price: 350 },
      { id: 'fox',    ico: '🦊', name: 'Kızıl Tilki',   rarity: 'Nadir',    buff: '+%9 ₺',        price: 1200 },
      { id: 'owl',    ico: '🦉', name: 'Kar Baykuşu',   rarity: 'Nadir',    buff: '+%10 XP',      price: 1400 },
      { id: 'dragon', ico: '🐉', name: 'Ateş Ejderhası',rarity: 'Destansı', buff: '+%20 Hasar',   price: 4500 },
    ];
    if (!state.pets) state.pets = { owned: ['dog', 'cat'], activeId: 'dog', happiness: 90 };

    const grid = document.createElement('div');
    grid.className = 'sci-im-grid-2';

    const drawPets = () => {
      grid.innerHTML = '';
      for (const pet of petCatalog) {
        const owned = state.pets.owned.includes(pet.id);
        const active = state.pets.activeId === pet.id;
        const card = document.createElement('div');
        card.className = 'sci-im-card';
        card.innerHTML = `
          <h4><span>${pet.ico} ${pet.name}</span><span class="sci-im-badge">${active ? 'Aktif' : pet.rarity}</span></h4>
          <p style="font-size:12px;opacity:0.72;margin:0 0 10px;">Pasif Bonus: <strong>${pet.buff}</strong></p>
        `;
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:6px;';
        if (owned) {
          const btn = document.createElement('button');
          btn.className = active ? 'sci-im-btn secondary' : 'sci-im-btn';
          btn.style.flex = '1';
          btn.textContent = active ? '✓ Yanında Geziyor' : 'Seç & Çağır';
          btn.disabled = active;
          btn.addEventListener('click', () => {
            state.pets.activeId = pet.id;
            onToast(`${pet.ico} ${pet.name} artık seninle geziyor!`);
            drawPets();
          });
          row.appendChild(btn);
          const feedBtn = document.createElement('button');
          feedBtn.className = 'sci-im-btn secondary';
          feedBtn.textContent = '🦴 Besle (20₺)';
          feedBtn.addEventListener('click', () => {
            if (!adjustCoins(-20, `${pet.ico} ${pet.name} karnını doyurdu! Mutluluk arttı.`)) return;
            state.pets.happiness = Math.min(100, (state.pets.happiness || 80) + 10);
          });
          row.appendChild(feedBtn);
        } else {
          const buyBtn = document.createElement('button');
          buyBtn.className = 'sci-im-btn';
          buyBtn.style.flex = '1';
          buyBtn.textContent = `Sahiplen · ${pet.price.toLocaleString('tr-TR')} ₺`;
          buyBtn.addEventListener('click', () => {
            if (!adjustCoins(-pet.price, `${pet.ico} ${pet.name} barınağına eklendi!`)) return;
            state.pets.owned.push(pet.id);
            state.pets.activeId = pet.id;
            drawPets();
          });
          row.appendChild(buyBtn);
        }
        card.appendChild(row);
        grid.appendChild(card);
      }
    };
    drawPets();
    bodyEl.appendChild(grid);
  }

  function renderCafe() {
    layersEl.innerHTML = '';

    const items = [
      { name: 'Türk Kahvesi', price: 45, msg: 'Közde Türk kahvesi hazır.' },
      { name: 'Soğuk Latte', price: 65, msg: 'Karamel soğuk latte ferahlattı.' },
      { name: 'Cheesecake', price: 85, msg: 'Limonlu cheesecake enerji verdi.' },
    ];
    const grid = document.createElement('div');
    grid.className = 'sci-im-grid-2';
    for (const it of items) {
      const c = document.createElement('div');
      c.className = 'sci-im-card';
      c.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:10px;';
      c.innerHTML = `<div><strong style="font-size:13px;">${it.name}</strong><div style="font-size:11.5px;opacity:0.6;">Sahil Kafesi</div></div>`;
      const b = document.createElement('button');
      b.className = 'sci-im-btn';
      b.textContent = `${it.price} ₺`;
      b.addEventListener('click', () => adjustCoins(-it.price, it.msg));
      c.appendChild(b);
      grid.appendChild(c);
    }
    bodyEl.appendChild(grid);
  }

  function renderTownhall() {
    const card = document.createElement('div');
    card.className = 'sci-im-card';
    card.innerHTML = `
      <h4><span>Kasaba Sıralaması</span><span class="sci-im-badge" data-lb-tag>Sezon 1</span></h4>
      <div style="display:flex;flex-direction:column;gap:6px;" data-lb-rows>
        <div style="font-size:12px;opacity:0.65;padding:10px;text-align:center;">Yükleniyor...</div>
      </div>
    `;
    bodyEl.appendChild(card);
    const rowsEl = card.querySelector('[data-lb-rows]');
    const tagEl = card.querySelector('[data-lb-tag]');
    const renderRows = (leaders, badge) => {
      if (tagEl) tagEl.textContent = badge;
      rowsEl.innerHTML = leaders.map((l) => `
        <div style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:9px;background:rgba(31,36,44,0.045);font-size:12.5px;">
          <span><strong>#${l.rank} ${l.user}</strong>${l.title ? ` <span style="font-size:11.5px;opacity:0.6;">· ${l.title}</span>` : ''}</span>
          <strong>${l.coins}</strong>
        </div>
      `).join('');
    };
    const fallback = [
      { rank: '1', user: 'Scifeay',    title: 'Kasaba Kurucusu',   coins: '48.900 ₺' },
      { rank: '2', user: 'DenizciEfe', title: 'Usta Balıkçı',      coins: '31.450 ₺' },
      { rank: '3', user: 'DriftKrali', title: 'Garaj Şampiyonu',   coins: '27.800 ₺' },
      { rank: '4', user: 'MelodiDJ',   title: 'Amfi Organizatörü', coins: '19.200 ₺' },
    ];
    if (typeof onFetchLeaderboard === 'function') {
      Promise.resolve(onFetchLeaderboard('guild')).then((data) => {
        if (data && Array.isArray(data.rows) && data.rows.length > 0) {
          renderRows(data.rows.slice(0, 15).map((r, i) => ({
            rank: String(i + 1),
            user: r.username,
            title: '',
            coins: `${Math.round(r.balance || 0).toLocaleString('tr-TR')} ₺`,
          })), 'Canlı Discord');
        } else {
          renderRows(fallback, 'Önizleme');
        }
      }).catch(() => renderRows(fallback, 'Önizleme'));
    } else {
      renderRows(fallback, 'Önizleme');
    }
  }

  function renderMarket() {
    const goods = [
      { id: 'worm',   name: 'Solucan Yem',     desc: 'İskelede balık yakalama hızını artırır.', price: 90 },
      { id: 'lure',   name: 'Parlak Rapala',   desc: 'Nadir açık deniz balığı şansı.', price: 240 },
      { id: 'seed',   name: 'Bereketli Tohum', desc: 'Çiftlikte çift mahsul şansı.', price: 150 },
      { id: 'charm',  name: 'Şans Tılsımı',    desc: 'Oyun salonu ve çarkıfelek uğuru.', price: 420 },
    ];
    const grid = document.createElement('div');
    grid.className = 'sci-im-grid-2';
    bodyEl.appendChild(grid);

    function drawGoods() {
      grid.innerHTML = '';
      for (const g of goods) {
        const count = state.marketOwned[g.id] || 0;
        const c = document.createElement('div');
        c.className = 'sci-im-card';
        c.innerHTML = `
          <h4><span>${g.name}</span><span class="sci-im-badge">${count} adet</span></h4>
          <p style="font-size:12px;opacity:0.68;margin:0 0 11px;">${g.desc}</p>
        `;
        const b = document.createElement('button');
        b.className = 'sci-im-btn';
        b.textContent = `Al · ${g.price} ₺`;
        b.addEventListener('click', () => {
          if (!adjustCoins(-g.price, `${g.name} satın alındı.`)) return;
          state.marketOwned[g.id] = count + 1;
          drawGoods();
        });
        c.appendChild(b);
        grid.appendChild(c);
      }
    }
    drawGoods();
  }

  function renderBlacksmith() {
    const cg = typeof getCombatGear === 'function' ? (getCombatGear() || {}) : {};
    const tools = [
      { key: 'swordLv', name: '⚔️ Savaş Kılıcı',    desc: 'Keşif & zindan yakın dövüş hasarı.', base: 500, lv: cg.swordLevel ?? 1, max: 5, kind: 'combat', field: 'swordLevel' },
      { key: 'gunLv',   name: '🔫 Q Silahı',        desc: 'Hızlı Ezreal-Q skillshot atışı.',    base: 600, lv: cg.gunLevel ?? 1,   max: 5, kind: 'combat', field: 'gunLevel' },
      { key: 'pickLv',  name: '⛏️ Şelale Kazması',  desc: 'Maden & kristal damarı kazım gücü.', base: 350, lv: cg.pickaxeLevel ?? state.blacksmith.pickLv, max: 5, kind: 'both', field: 'pickaxeLevel' },
      { key: 'rodLv',   name: '🎣 Okyanus Oltası',  desc: 'Büyük balık çekme gücü.',            base: 320, lv: state.blacksmith.rodLv, max: 5, kind: 'tool' },
      { key: 'hoeLv',   name: '🌾 Çiftçi Çapası',   desc: 'Tarla hasat bereketi.',              base: 260, lv: state.blacksmith.hoeLv, max: 5, kind: 'tool' },
    ];
    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;gap:9px;';
    bodyEl.appendChild(wrap);

    function drawAnvil() {
      const liveCg = typeof getCombatGear === 'function' ? (getCombatGear() || {}) : {};
      wrap.innerHTML = '';
      for (const t of tools) {
        const lv = t.kind === 'combat' ? (liveCg[t.field] ?? 1) : (t.kind === 'both' ? (liveCg.pickaxeLevel ?? state.blacksmith.pickLv) : state.blacksmith[t.key]);
        const cost = Math.max(1, lv) * t.base;
        const c = document.createElement('div');
        c.className = 'sci-im-card';
        c.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;';
        c.innerHTML = `
          <div>
            <div style="font-weight:600;font-size:13.5px;display:flex;align-items:center;gap:8px;">${t.name} <span class="sci-im-badge">Sv. ${lv}/${t.max}</span></div>
            <div style="font-size:12px;opacity:0.65;margin-top:3px;">${t.desc}</div>
          </div>
        `;
        const b = document.createElement('button');
        b.className = 'sci-im-btn';
        b.disabled = lv >= t.max;
        b.textContent = lv >= t.max ? 'Maksimum' : `Geliştir · ${cost.toLocaleString('tr-TR')} ₺`;
        b.addEventListener('click', () => {
          const nextLv = lv + 1;
          if (!adjustCoins(-cost, `${t.name} Seviye ${nextLv} oldu.`)) return;
          if (t.kind === 'tool' || t.kind === 'both') state.blacksmith[t.key] = nextLv;
          if ((t.kind === 'combat' || t.kind === 'both') && typeof onSyncCombatGear === 'function') {
            onSyncCombatGear({ [t.field]: nextLv });
          }
          drawAnvil();
        });
        c.appendChild(b);
        wrap.appendChild(c);
      }
    }
    drawAnvil();
  }

  function clampRanchState(r) {
    if (!r || typeof r !== 'object') return;
    r.siloLv = Math.max(1, Math.min(5, Math.floor(Number(r.siloLv) || 1)));
    const maxPerType = 2 + r.siloLv * 2; // Max 4..12 per species — prevents hoarding exploit!
    r.cows = Math.max(0, Math.min(maxPerType, Math.floor(Number(r.cows) || 0)));
    r.sheep = Math.max(0, Math.min(maxPerType, Math.floor(Number(r.sheep) || 0)));
    r.chickens = Math.max(0, Math.min(maxPerType, Math.floor(Number(r.chickens) || 0)));
    r.goats = Math.max(0, Math.min(maxPerType, Math.floor(Number(r.goats) || 0)));
    r.feed = Math.max(0, Math.min(r.siloLv * 60, Math.floor(Number(r.feed) || 0)));
    r.readyMilk = Math.max(0, Math.min(r.cows * 2, Math.floor(Number(r.readyMilk) || 0)));
    r.readyWool = Math.max(0, Math.min(r.sheep * 2, Math.floor(Number(r.readyWool) || 0)));
    r.readyEggs = Math.max(0, Math.min(r.chickens * 2, Math.floor(Number(r.readyEggs) || 0)));
    r.readyCheese = Math.max(0, Math.min(r.goats * 2, Math.floor(Number(r.readyCheese) || 0)));
    r.producingUntil = Number(r.producingUntil) || 0;
    r.pendingBatch = Boolean(r.pendingBatch);
  }

  function renderRanch() {
    const r = state.ranch;
    clampRanchState(r);
    const RANCH_PROD_COOLDOWN_MS = 180_000; // 3 real minutes production cycle (zero spam exploit!)

    const checkFinishedBatch = () => {
      const now = Date.now();
      if (r.pendingBatch && now >= r.producingUntil) {
        r.pendingBatch = false;
        r.producingUntil = 0;
        r.readyMilk = Math.min(r.cows * 2, r.readyMilk + r.cows);
        r.readyWool = Math.min(r.sheep * 2, r.readyWool + r.sheep);
        r.readyEggs = Math.min(r.chickens * 2, r.readyEggs + r.chickens);
        r.readyCheese = Math.min(r.goats * 2, r.readyCheese + r.goats);
        r.lastTick = now;
        return true;
      }
      return false;
    };
    checkFinishedBatch();

    const wrap = document.createElement('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;gap:12px;';
    bodyEl.appendChild(wrap);

    function drawRanch() {
      checkFinishedBatch();
      clampRanchState(r);
      const now = Date.now();
      const cap = r.siloLv * 60;
      const maxPerType = 2 + r.siloLv * 2;
      const totalAnimals = r.cows + r.sheep + r.chickens + r.goats;
      const feedNeeded = Math.max(6, totalAnimals * 2);
      const pct = Math.min(100, Math.round((r.feed / cap) * 100));
      const siloUpgradeCost = r.siloLv * 650;
      const isProducing = r.pendingBatch && now < r.producingUntil;
      const remSec = isProducing ? Math.max(1, Math.ceil((r.producingUntil - now) / 1000)) : 0;
      const remTxt = `${Math.floor(remSec / 60)}:${String(remSec % 60).padStart(2, '0')}`;
      const storageFull =
        r.readyMilk >= r.cows * 2 &&
        r.readyWool >= r.sheep * 2 &&
        r.readyEggs >= r.chickens * 2 &&
        r.readyCheese >= r.goats * 2 &&
        totalAnimals > 0;
      const totalValue =
        r.readyMilk * 95 +
        r.readyWool * 85 +
        r.readyEggs * 45 +
        r.readyCheese * 130;

      wrap.innerHTML = '';

      // Top Card: Yem Kulesi (Feed Silo)
      const siloCard = document.createElement('div');
      siloCard.className = 'sci-im-card';
      siloCard.innerHTML = `
        <h4>
          <span>🌾 Yem Kulesi (Silo)</span>
          <span class="sci-im-badge">Sv. ${r.siloLv}/5 · ${r.feed}/${cap} Yem · Ahır Sınırı ${maxPerType}/Tür</span>
        </h4>
        <div style="width:100%;height:12px;border-radius:999px;background:rgba(15,23,42,0.55);overflow:hidden;border:1px solid rgba(255,255,255,0.14);margin:6px 0 10px;">
          <div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#ca8a04,#facc15);transition:width 0.2s;"></div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="sci-im-btn" data-silo-refill>🌾 Karma Yem Doldur (+30 Yem · 240 ₺)</button>
          <button class="sci-im-btn accent-emerald" data-silo-feed-all ${isProducing || storageFull || totalAnimals === 0 ? 'disabled' : ''}>
            ${isProducing ? `⏳ Üretimde (${remTxt})` : storageFull ? '📦 Ürün Deposu Dolu — Önce Topla' : `🐂 Tüm Hayvanları Yemle (${feedNeeded} Yem · 3 dk)`}
          </button>
          <button class="sci-im-btn secondary" data-silo-upgrade ${r.siloLv >= 5 ? 'disabled' : ''}>
            ${r.siloLv >= 5 ? 'MAKS Sv. 5 ✓' : `⬆️ Silo & Ahır Yükselt (${siloUpgradeCost} ₺)`}
          </button>
        </div>
      `;
      siloCard.querySelector('[data-silo-refill]').addEventListener('click', () => {
        if (r.feed >= cap) { onToast('🌾 Yem kulesi zaten ağzına kadar dolu!'); return; }
        if (!adjustCoins(-240, '🌾 Yem kulesine +30 karma yem dolduruldu!')) return;
        r.feed = Math.min(cap, r.feed + 30);
        drawRanch();
      });
      siloCard.querySelector('[data-silo-feed-all]').addEventListener('click', () => {
        if (isProducing) { onToast(`⏳ Hayvanlar şu an üretimde (${remTxt} kaldı).`); return; }
        if (storageFull) { onToast('📦 Önce hazır çiftlik ürünlerini topla!'); return; }
        if (totalAnimals <= 0) { onToast('🐄 Önce ahıra hayvan ekle.'); return; }
        if (r.feed < feedNeeded) { onToast(`🌾 Yeterli yem yok! (${feedNeeded} yem gerekiyor)`); return; }
        r.feed -= feedNeeded;
        r.pendingBatch = true;
        r.producingUntil = Date.now() + RANCH_PROD_COOLDOWN_MS;
        r.lastTick = Date.now();
        onToast('🐄 Hayvanlar yemlendi! 3 dakika sonra taze ürünler hazır olacak.');
        drawRanch();
      });
      siloCard.querySelector('[data-silo-upgrade]').addEventListener('click', () => {
        if (r.siloLv >= 5) return;
        if (!adjustCoins(-siloUpgradeCost, `⬆️ Yem Kulesi Sv.${r.siloLv + 1} oldu! Tür başı sınır: ${2 + (r.siloLv + 1) * 2}`)) return;
        r.siloLv += 1;
        r.feed = Math.min(r.siloLv * 60, r.feed + 20);
        drawRanch();
      });
      wrap.appendChild(siloCard);

      // Harvest All Banner
      const harvestBtn = document.createElement('button');
      harvestBtn.className = 'sci-im-btn accent-emerald';
      harvestBtn.style.cssText = 'width:100%;padding:11px;font-size:13.5px;';
      harvestBtn.disabled = totalValue === 0;
      harvestBtn.textContent = totalValue > 0
        ? `💰 Tüm Çiftlik Ürünlerini Topla & Sat (+${totalValue.toLocaleString('tr-TR')} ₺)`
        : isProducing
          ? `⏳ Taze ürünler hazırlanıyor (${remTxt})...`
          : '⏳ Toplanacak ürün yok — Hayvanları yemle!';
      harvestBtn.addEventListener('click', () => {
        if (totalValue <= 0) return;
        r.readyMilk = 0; r.readyWool = 0; r.readyEggs = 0; r.readyCheese = 0;
        adjustCoins(totalValue, `🐄 Çiftlik ürünleri satıldı! +${totalValue.toLocaleString('tr-TR')} ₺`);
        drawRanch();
      });
      wrap.appendChild(harvestBtn);

      // Animals Grid (strict per-species barn cap — no resell button & no infinite stacking!)
      const grid = document.createElement('div');
      grid.className = 'sci-im-grid-2';
      const specs = [
        { key: 'cows',     prodKey: 'readyMilk',   title: '🐄 Süt İneği',     prod: '🥛 Taze Süt',       price: 650, unit: 95 },
        { key: 'sheep',    prodKey: 'readyWool',   title: '🐑 Merinos Koyunu',prod: '🧶 Kaliteli Yün',   price: 520, unit: 85 },
        { key: 'chickens', prodKey: 'readyEggs',   title: '🐔 Köy Tavuğu',    prod: '🥚 Organik Yumurta',price: 280, unit: 45 },
        { key: 'goats',    prodKey: 'readyCheese', title: '🐐 Dağ Keçisi',    prod: '🧀 Çiftlik Peyniri',price: 780, unit: 130 },
      ];
      for (const s of specs) {
        const atCap = r[s.key] >= maxPerType;
        const c = document.createElement('div');
        c.className = 'sci-im-card';
        c.innerHTML = `
          <h4><span>${s.title}</span><span class="sci-im-badge">${r[s.key]} / ${maxPerType} Adet</span></h4>
          <div style="font-size:12px;opacity:0.85;margin-bottom:9px;">
            Hazır: <strong>${r[s.prodKey]}x ${s.prod}</strong> (${r[s.prodKey] * s.unit} ₺)
          </div>
        `;
        const buyBtn = document.createElement('button');
        buyBtn.className = 'sci-im-btn secondary';
        buyBtn.style.width = '100%';
        buyBtn.disabled = atCap;
        buyBtn.textContent = atCap ? `Ahır Kapasitesi Dolu (${maxPerType}/${maxPerType})` : `➕ Yeni Al (${s.price} ₺)`;
        buyBtn.addEventListener('click', () => {
          if (r[s.key] >= maxPerType) return;
          if (!adjustCoins(-s.price, `${s.title} ahıra eklendi!`)) return;
          r[s.key] += 1;
          drawRanch();
        });
        c.appendChild(buyBtn);
        grid.appendChild(c);
      }
      wrap.appendChild(grid);
    }

    drawRanch();
    const ranchTimer = setInterval(() => {
      if (state.openId !== 'ranch') return;
      if (r.pendingBatch) drawRanch();
    }, 1000);
    registerCleanup(() => clearInterval(ranchTimer));
  }

  function renderFountain() {
    const card = document.createElement('div');
    card.className = 'sci-im-card';
    card.style.textAlign = 'center';
    card.innerHTML = `
      <div style="font-size:34px;margin-bottom:6px;">⛲</div>
      <h4 style="justify-content:center;">Dilek Çeşmesi</h4>
      <p style="font-size:12.5px;opacity:0.72;max-width:420px;margin:0 auto 14px;">
        Şelale suyunun beslediği çeşmeye para atıp dilek tutabilirsin.
      </p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;max-width:440px;margin:0 auto;">
        <input class="sci-im-input" data-wish-in placeholder="Dileğin (isteğe bağlı)..." />
        <button class="sci-im-btn" data-wish-btn>Para At · 25 ₺</button>
      </div>
    `;
    const input = card.querySelector('[data-wish-in]');
    card.querySelector('[data-wish-btn]').addEventListener('click', () => {
      const wish = input.value.trim();
      adjustCoins(-25);
      onToast(wish ? `Dileğin tutuldu: "${wish}"` : 'Çeşmeye para atıldı.');
      input.value = '';
    });
    bodyEl.appendChild(card);
  }

  // ============================================================================
  // 9. RIGHT-DOCKED CHARACTER CUSTOMIZATION STUDIO (Live 3D Preview)
  // ============================================================================
  function openCharacterCreator(currentCfg = {}, onApply = () => {}) {
    runActiveCleanups();
    backdrop.classList.remove('is-open');
    state.openId = 'character_studio';

    const draft = {
      ...CS_DEFAULTS,
      ...(currentCfg || {}),
    };
    if (currentCfg && currentCfg.bottomColor === undefined && currentCfg.shortsColor !== undefined) {
      draft.bottomColor = currentCfg.shortsColor;
    }
    if (currentCfg && currentCfg.shoeColor === undefined && currentCfg.bootColor !== undefined) {
      draft.shoeColor = currentCfg.bootColor;
    }

    function applyLive() {
      onApply({ ...draft });
    }

    function makeColorRow(key, swatches, wide = false) {
      const wrap = document.createElement('div');
      wrap.className = `sci-cs-swatches${wide ? ' wide' : ''}`;
      for (const hex of swatches) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = `sci-cs-dot${String(draft[key]).toLowerCase() === hex.toLowerCase() ? ' active' : ''}`;
        dot.style.background = hex;
        dot.title = hex;
        dot.addEventListener('click', () => {
          draft[key] = hex;
          applyLive();
          renderStudio();
        });
        wrap.appendChild(dot);
      }
      const picker = document.createElement('input');
      picker.type = 'color';
      picker.className = 'sci-cs-picker';
      picker.value = /^#[0-9a-fA-F]{6}$/.test(String(draft[key])) ? draft[key] : swatches[0];
      picker.title = 'Özel renk seç';
      picker.addEventListener('input', () => {
        draft[key] = picker.value;
        wrap.querySelectorAll('.sci-cs-dot').forEach((d) => d.classList.remove('active'));
        applyLive();
      });
      wrap.appendChild(picker);
      return wrap;
    }

    function makePillGroup(labelText, key, options) {
      const g = document.createElement('div');
      g.className = 'sci-cs-group';
      g.innerHTML = `<div class="sci-cs-label"><span>${labelText}</span></div>`;
      const row = document.createElement('div');
      row.className = 'sci-cs-pills';
      for (const opt of options) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `sci-cs-pill${draft[key] === opt.id ? ' active' : ''}`;
        btn.textContent = opt.label;
        btn.addEventListener('click', () => {
          draft[key] = opt.id;
          applyLive();
          renderStudio();
        });
        row.appendChild(btn);
      }
      g.appendChild(row);
      return g;
    }

    function makePairedRow(styleLabel, styleKey, options, colorLabel, colorKey, swatches) {
      const g = document.createElement('div');
      g.className = 'sci-cs-group';
      const head = document.createElement('div');
      head.className = 'sci-cs-label';
      head.innerHTML = `<span>${styleLabel}</span><span>${colorLabel}</span>`;
      const pair = document.createElement('div');
      pair.className = 'sci-cs-pair';

      const sel = document.createElement('select');
      sel.className = 'sci-cs-select';
      for (const opt of options) {
        const o = document.createElement('option');
        o.value = opt.id;
        o.textContent = opt.label;
        if (draft[styleKey] === opt.id) o.selected = true;
        sel.appendChild(o);
      }
      sel.addEventListener('change', () => {
        draft[styleKey] = sel.value;
        applyLive();
      });

      const colorCol = document.createElement('div');
      colorCol.className = 'sci-cs-color-col';
      colorCol.appendChild(makeColorRow(colorKey, swatches, false));

      pair.append(sel, colorCol);
      g.append(head, pair);
      return g;
    }

    const hexToRgb = (hex) => {
      const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(String(hex || ''));
      return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : { r: 240, g: 201, b: 165 };
    };
    const rgbToHex = (r, g, b) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');

    const fallbackCat = {
      genders: [{ id: 'male', label: 'Erkek' }, { id: 'female', label: 'Kadın' }],
      faceShapes: [{ id: 'oval', label: 'Oval' }, { id: 'round', label: 'Yuvarlak' }, { id: 'sharp', label: 'Keskin' }, { id: 'soft', label: 'Yumuşak' }],
      eyeStyles: [{ id: 'normal', label: 'Normal' }, { id: 'anime', label: 'Anime' }, { id: 'cool', label: 'Havalı' }, { id: 'happy', label: 'Mutlu' }],
      noseStyles: [{ id: 'small', label: 'Küçük' }, { id: 'classic', label: 'Klasik' }, { id: 'upturned', label: 'Kalkık' }, { id: 'sharp', label: 'Keskin' }],
      mouthStyles: [{ id: 'smile', label: 'Gülümseme' }, { id: 'grin', label: 'Geniş' }, { id: 'calm', label: 'Sakin' }, { id: 'cool', label: 'Havalı' }, { id: 'surprised', label: 'Şaşkın' }],
      hairStyles: [{ id: 'messy', label: 'Dağınık' }, { id: 'long_wave', label: 'Uzun Dalga' }, { id: 'ponytail', label: 'At Kuyruğu' }, { id: 'bob', label: 'Küt' }, { id: 'spiky', label: 'Dikenli' }, { id: 'none', label: 'Yok' }],
      topStyles: [{ id: 'none', label: 'Üstsüz' }, { id: 'tshirt', label: 'Tişört' }, { id: 'hoodie', label: 'Hoodie' }, { id: 'tunic', label: 'Tunik' }, { id: 'jacket', label: 'Ceket' }],
      bottomStyles: [{ id: 'shorts', label: 'Şort' }, { id: 'pants', label: 'Pantolon' }, { id: 'skirt', label: 'Etek' }],
      shoeStyles: [{ id: 'boots', label: 'Bot' }, { id: 'sneakers', label: 'Sneaker' }, { id: 'sandals', label: 'Sandalet' }],
    };
    const cat = characterCatalog || fallbackCat;

    function renderStudio() {
      csBodyEl.innerHTML = '';

      // 1. Cinsiyet (Tam Vücut Fizik Farkı!)
      csBodyEl.appendChild(makePillGroup('Cinsiyet (Tam Vücut Fizik)', 'gender', cat.genders));

      // 2. Ten Rengi + Canlı RGB Renk Paleti
      const skinGrp = document.createElement('div');
      skinGrp.className = 'sci-cs-group';
      const curHex = /^#[0-9a-fA-F]{6}$/.test(String(draft.skinColor)) ? draft.skinColor : '#f0c9a5';
      const rgb = hexToRgb(curHex);
      skinGrp.innerHTML = `<div class="sci-cs-label"><span>Ten Rengi (RGB Palet)</span><span style="font-family:monospace;font-size:10.5px;color:#fde68a;" data-rgb-hex>${curHex.toUpperCase()} · rgb(${rgb.r},${rgb.g},${rgb.b})</span></div>`;
      skinGrp.appendChild(makeColorRow('skinColor', CS_SKIN_SWATCHES, true));

      const rgbBox = document.createElement('div');
      rgbBox.style.cssText = 'display:flex;flex-direction:column;gap:4px;margin-top:6px;padding:7px 9px;border-radius:9px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.08);';
      const hexBadge = skinGrp.querySelector('[data-rgb-hex]');
      const nativePickRow = document.createElement('div');
      nativePickRow.style.cssText = 'display:flex;align-items:center;gap:8px;font-size:11px;margin-bottom:2px;';
      nativePickRow.innerHTML = '<span>🎨 RGB Seçici:</span>';
      const fullPicker = document.createElement('input');
      fullPicker.type = 'color';
      fullPicker.value = curHex;
      fullPicker.style.cssText = 'width:48px;height:24px;border:0;background:transparent;cursor:pointer;';
      const sliders = {};
      const syncRgbLabel = () => {
        const c = hexToRgb(draft.skinColor);
        if (hexBadge) hexBadge.textContent = `${String(draft.skinColor).toUpperCase()} · rgb(${c.r},${c.g},${c.b})`;
        fullPicker.value = /^#[0-9a-fA-F]{6}$/.test(String(draft.skinColor)) ? draft.skinColor : '#f0c9a5';
        if (sliders.r) { sliders.r.value = String(c.r); sliders.rv.textContent = String(c.r); }
        if (sliders.g) { sliders.g.value = String(c.g); sliders.gv.textContent = String(c.g); }
        if (sliders.b) { sliders.b.value = String(c.b); sliders.bv.textContent = String(c.b); }
      };
      fullPicker.addEventListener('input', () => {
        draft.skinColor = fullPicker.value;
        applyLive();
        syncRgbLabel();
      });
      nativePickRow.appendChild(fullPicker);
      rgbBox.appendChild(nativePickRow);

      for (const ch of [{ k: 'r', lbl: 'R', col: '#f87171' }, { k: 'g', lbl: 'G', col: '#4ade80' }, { k: 'b', lbl: 'B', col: '#60a5fa' }]) {
        const r = document.createElement('div');
        r.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:10.5px;';
        r.innerHTML = `<strong style="width:12px;color:${ch.col};">${ch.lbl}</strong>`;
        const inp = document.createElement('input');
        inp.type = 'range'; inp.min = '0'; inp.max = '255'; inp.value = String(rgb[ch.k]);
        inp.style.cssText = `flex:1;accent-color:${ch.col};height:14px;`;
        const val = document.createElement('span');
        val.style.cssText = 'width:26px;text-align:right;font-family:monospace;opacity:0.8;';
        val.textContent = String(rgb[ch.k]);
        inp.addEventListener('input', () => {
          const cur = hexToRgb(draft.skinColor);
          cur[ch.k] = Number(inp.value);
          draft.skinColor = rgbToHex(cur.r, cur.g, cur.b);
          applyLive();
          syncRgbLabel();
        });
        sliders[ch.k] = inp;
        sliders[`${ch.k}v`] = val;
        r.append(inp, val);
        rgbBox.appendChild(r);
      }
      skinGrp.appendChild(rgbBox);
      csBodyEl.appendChild(skinGrp);

      // 3. Yüz Şekli
      csBodyEl.appendChild(makePillGroup(`Yüz Şekli (${cat.faceShapes.length})`, 'faceShape', cat.faceShapes));

      // 4. Göz Tarzı + Göz Rengi
      csBodyEl.appendChild(makePairedRow(`Göz Tarzı (${cat.eyeStyles.length})`, 'eyeStyle', cat.eyeStyles, 'Göz Rengi', 'eyeColor', CS_EYE_SWATCHES));

      // 5. Burun Tarzı
      csBodyEl.appendChild(makePillGroup(`Burun Tarzı (${cat.noseStyles.length})`, 'noseStyle', cat.noseStyles));

      // 6. Ağız / İfade
      csBodyEl.appendChild(makePillGroup(`Ağız / İfade (${cat.mouthStyles.length})`, 'mouthStyle', cat.mouthStyles));

      // 7. Saç Tarzı + Saç Rengi
      csBodyEl.appendChild(makePairedRow(`Saç Tarzı (${cat.hairStyles.length})`, 'hairStyle', cat.hairStyles, 'Saç Rengi', 'hairColor', CS_HAIR_SWATCHES));

      // 8. Üst Kıyafet + Kıyafet Rengi
      csBodyEl.appendChild(makePairedRow(`Üst Kıyafet (${cat.topStyles.length})`, 'topStyle', cat.topStyles, 'Kıyafet Rengi', 'topColor', CS_GARMENT_SWATCHES));

      // 9. Alt Kıyafet + Alt Rengi
      csBodyEl.appendChild(makePairedRow(`Alt Kıyafet (${cat.bottomStyles.length})`, 'bottomStyle', cat.bottomStyles, 'Alt Rengi', 'bottomColor', CS_GARMENT_SWATCHES));

      // 10. Ayakkabı + Ayakkabı Rengi
      csBodyEl.appendChild(makePairedRow(`Ayakkabı (${cat.shoeStyles.length})`, 'shoeStyle', cat.shoeStyles, 'Ayakkabı Rengi', 'shoeColor', CS_SHOE_SWATCHES));
    }

    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

    csFooterEl.innerHTML = '';
    const randBtn = document.createElement('button');
    randBtn.type = 'button';
    randBtn.className = 'sci-im-btn secondary';
    randBtn.style.flex = '1';
    randBtn.textContent = 'Rastgele';
    randBtn.addEventListener('click', () => {
      draft.gender = pick(cat.genders).id;
      draft.skinColor = pick(CS_SKIN_SWATCHES);
      draft.faceShape = pick(cat.faceShapes).id;
      draft.eyeStyle = pick(cat.eyeStyles).id;
      draft.eyeColor = pick(CS_EYE_SWATCHES);
      draft.noseStyle = pick(cat.noseStyles).id;
      draft.mouthStyle = pick(cat.mouthStyles).id;
      draft.hairStyle = pick(cat.hairStyles).id;
      draft.hairColor = pick(CS_HAIR_SWATCHES);
      draft.topStyle = pick(cat.topStyles).id;
      draft.topColor = pick(CS_GARMENT_SWATCHES);
      draft.bottomStyle = pick(cat.bottomStyles).id;
      draft.bottomColor = pick(CS_GARMENT_SWATCHES);
      draft.shoeStyle = pick(cat.shoeStyles).id;
      draft.shoeColor = pick(CS_SHOE_SWATCHES);
      applyLive();
      renderStudio();
    });

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'sci-im-btn secondary';
    resetBtn.style.flex = '1';
    resetBtn.textContent = 'Üstsüz Sıfırla';
    resetBtn.addEventListener('click', () => {
      Object.assign(draft, CS_DEFAULTS);
      applyLive();
      renderStudio();
    });

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'sci-im-btn';
    saveBtn.style.cssText = 'width:100%;padding:9px 12px;';
    saveBtn.textContent = 'Kaydet & Kapat';
    saveBtn.addEventListener('click', () => {
      applyLive();
      onToast('Karakter görünümü kaydedildi.');
      closeAll();
    });

    csFooterEl.append(randBtn, resetBtn, saveBtn);
    renderStudio();
    csLayer.classList.add('is-open');
  }

  // ============================================================================
  // PUBLIC API: openBuilding(buildingId), openCharacterCreator(), closeAll(), isOpen()
  // ============================================================================
  function openBuilding(buildingId, opts = {}) {
    runActiveCleanups();
    csLayer.classList.remove('is-open');
    const metaFallback = buildingId === 'homestead'
      ? { id: 'homestead', name: 'Ev & Çiftlik', icon: '🏡', hasInterior: true, actionLabel: 'Konut & Tarla' }
      : buildingId === 'cabin'
        ? { id: 'cabin', name: 'Hayvan Kulübesi', icon: '🐾', hasInterior: false, actionLabel: 'Yoldaşlar & Barınak' }
        : { id: buildingId, name: 'Kasaba Noktası', icon: '🏛️', actionLabel: 'Etkileşim' };
    const meta = BUILDINGS.find((b) => b.id === buildingId) || metaFallback;

    state.openId = buildingId;
    bodyEl.innerHTML = '';
    layersEl.innerHTML = '';

    const parchmentIds = new Set(['questboard', 'townhall', 'market']);
    modalEl.classList.toggle('theme-parchment', parchmentIds.has(buildingId));

    iconEl.textContent = meta.icon;
    titleEl.textContent = buildingId === 'homestead' ? 'Ev & Çiftlik' : buildingId === 'cabin' ? 'Hayvan Kulübesi & Yoldaşlar' : meta.name;
    subEl.textContent = buildingId === 'homestead'
      ? 'Konut içi ve tarla yönetimi'
      : buildingId === 'cabin'
        ? 'Evcil hayvanlar ve barınak'
        : meta.hasInterior
          ? 'Etkileşimli iç mekan'
          : meta.actionLabel || 'SCI Glade';

    switch (buildingId) {
      case 'garage':
        renderGarage();
        break;
      case 'halisaha':
        renderHalisaha();
        break;
      case 'wheel':
        renderWheel();
        break;
      case 'questboard':
        renderQuestboard();
        break;
      case 'arcade':
        renderArcade(opts.initialGame);
        break;
      case 'camp':
      case 'amphitheater':
        renderCampOrAmphitheater(buildingId);
        break;
      case 'homestead':
      case 'house':
        renderHomestead('house');
        break;
      case 'farmhouse':
        renderHomestead('farm');
        break;
      case 'cabin':
        renderCabin();
        break;
      case 'ranch':
        renderRanch();
        break;
      case 'cafe':
        renderCafe();
        break;
      case 'townhall':
        renderTownhall();
        break;
      case 'market':
        renderMarket();
        break;
      case 'blacksmith':
        renderBlacksmith();
        break;
      case 'fountain':
      default:
        renderFountain();
        break;
    }

    backdrop.classList.add('is-open');
  }

  function getState() {
    return JSON.parse(JSON.stringify({
      garage: state.garage,
      wheel: state.wheel,
      quests: state.quests,
      blacksmith: state.blacksmith,
      pets: state.pets,
      ranch: state.ranch,
      boatTier: state.boatTier,
      oresOwned: state.oresOwned,
      marketOwned: state.marketOwned,
      house: state.house,
    }));
  }

  function setState(patch = {}) {
    if (!patch || typeof patch !== 'object') return;
    if (patch.garage) Object.assign(state.garage, patch.garage);
    if (patch.wheel) Object.assign(state.wheel, patch.wheel);
    if (Array.isArray(patch.quests)) state.quests = patch.quests;
    if (patch.blacksmith) Object.assign(state.blacksmith, patch.blacksmith);
    if (patch.pets) Object.assign(state.pets, patch.pets);
    if (patch.ranch) {
      Object.assign(state.ranch, patch.ranch);
      clampRanchState(state.ranch);
    }
    if (typeof patch.boatTier === 'number') state.boatTier = patch.boatTier;
    if (patch.oresOwned) state.oresOwned = { ...patch.oresOwned };
    if (patch.marketOwned) state.marketOwned = { ...patch.marketOwned };
    if (patch.house) Object.assign(state.house, patch.house);
    if (patch.garage) {
      try { onGarageStyleChange({ ...state.garage }); } catch {}
    }
  }

  function resetState() {
    const fresh = makeDefaultState();
    setState(fresh);
  }

  function openNpcCallPrompt(npcStatus, onCallClick = () => {}) {
    runActiveCleanups();
    csLayer.classList.remove('is-open');
    state.openId = `npc_call_${npcStatus.id}`;
    bodyEl.innerHTML = '';
    layersEl.innerHTML = '';
    modalEl.classList.remove('theme-parchment');
    iconEl.textContent = '📞';
    titleEl.textContent = `${npcStatus.name} — Dükkan Dışında`;
    subEl.textContent = npcStatus.roleLabel;

    const card = document.createElement('div');
    card.className = 'sci-im-card';
    card.style.cssText = 'text-align:center;padding:28px 20px;display:flex;flex-direction:column;align-items:center;gap:14px;';
    card.innerHTML = `
      <div style="font-size:44px;line-height:1;">📞</div>
      <div style="font-size:16px;font-weight:700;">${npcStatus.name} şu an kasabada geziyor!</div>
      <div style="font-size:13px;opacity:0.82;max-width:380px;">
        Dükkan tezgahındaki telefondan arayabilirsin. Birazdan kapıdan girip tezgaha geçecek.
      </div>
      <div style="display:flex;gap:10px;">
        <button class="sci-im-btn accent-emerald" data-npc-call>📞 Telefon Et</button>
        <button class="sci-im-btn secondary" data-npc-wait>Beklemeden Kapat</button>
      </div>
    `;
    card.querySelector('[data-npc-call]').addEventListener('click', () => {
      closeAll();
      onCallClick();
    });
    card.querySelector('[data-npc-wait]').addEventListener('click', closeAll);
    bodyEl.appendChild(card);
    backdrop.classList.add('is-open');
  }

  return {
    openBuilding,
    openNpcCallPrompt,
    openCharacterCreator,
    closeAll,
    isOpen,
    getState,
    setState,
    resetState,
  };
}
