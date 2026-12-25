// Live Discord Embedded App SDK OAuth2 + Real-Time 3D Multiplayer WebSocket + Bot Wallet Sync Bridge
// Gracefully runs offline when previewing standalone on localhost:3099.

export const OWNER_ADMIN_ID = '273723273638838272';
const DISCORD_CLIENT_ID = '1584511897086988383';

export function createLiveBridge(THREE, {
  scene,
  buildRemoteCharacter,
  onToast = () => {},
  onBalanceSync = () => {},
  onIdentityChange = () => {},
  onStatusChange = () => {},
} = {}) {
  const params = new URLSearchParams(window.location.search);
  const isLocalPreview = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  const insideDiscord = location.hostname.endsWith('.discordsays.com') || params.has('frame_id');

  const guildId = params.get('guild_id') || params.get('guildId') || '1069194545847357530';
  const room = params.get('channel_id') || params.get('room') || guildId;

  let sessionToken = sessionStorage.getItem('sci_session_token') || '';
  let user = null; // { id, username, avatarUrl, isAdmin }
  let isAdminVerified = isLocalPreview && location.port === '3099';
  let syncedWallet = false;
  let ws = null;
  let selfId = null;
  let lastMoveSent = 0;

  // id -> { id, data, char, group, labelEl, targetPos, facing }
  const remotes = new Map();
  const labelLayer = document.createElement('div');
  labelLayer.id = 'mp-remote-labels';
  labelLayer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:14;overflow:hidden;';
  document.body.appendChild(labelLayer);

  const pendingRpc = new Map();
  let readyWaiters = [];
  let rpcReady = false;

  function resolveWsUrl() {
    const param = params.get('server') || localStorage.getItem('sci_activity_server');
    if (param) {
      return /^wss?:\/\//i.test(param) ? param : param.replace(/^http/i, 'ws');
    }
    if (location.hostname.endsWith('.discordsays.com')) {
      return `wss://${location.host}/.proxy/ws`;
    }
    if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
      if (location.port === '3099') return null; // Standalone draft preview stays offline
      return `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`;
    }
    if (location.hostname === '150-230-156-41.sslip.io' || location.hostname.endsWith('.github.io')) {
      return 'wss://150-230-156-41.sslip.io';
    }
    return 'wss://150-230-156-41.sslip.io';
  }

  function resolveHttpBase() {
    const wsUrl = resolveWsUrl();
    if (!wsUrl) return null;
    return wsUrl.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:').replace(/\/$/, '');
  }

  window.addEventListener('message', (ev) => {
    const raw = ev.data;
    const payload = Array.isArray(raw) ? raw[1] : raw;
    if (!payload || typeof payload !== 'object') return;
    if (payload.cmd === 'DISPATCH' && payload.evt === 'READY') {
      rpcReady = true;
      const waiters = readyWaiters.splice(0);
      waiters.forEach((w) => w.resolve(payload.data));
      return;
    }
    if (payload.nonce && pendingRpc.has(payload.nonce)) {
      const entry = pendingRpc.get(payload.nonce);
      pendingRpc.delete(payload.nonce);
      clearTimeout(entry.timer);
      if (payload.evt === 'ERROR') entry.reject(new Error(payload.data?.message || String(payload.data?.code || 'rpc_error')));
      else entry.resolve(payload.data);
    }
  });

  function waitDiscordReady() {
    if (rpcReady) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        readyWaiters = readyWaiters.filter((w) => w.resolve !== wrap);
        reject(new Error('ready_timeout'));
      }, 7000);
      const wrap = (v) => { clearTimeout(timer); resolve(v); };
      readyWaiters.push({ resolve: wrap, reject });
      try {
        window.parent.postMessage([0, { v: 1, client_id: DISCORD_CLIENT_ID, frame_id: params.get('frame_id') || '' }], '*');
      } catch (err) {
        clearTimeout(timer);
        reject(err);
      }
    });
  }

  function discordRpc(cmd, args = {}) {
    return new Promise((resolve, reject) => {
      const nonce = crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random());
      const timer = setTimeout(() => {
        pendingRpc.delete(nonce);
        reject(new Error(`rpc_timeout:${cmd}`));
      }, 20000);
      pendingRpc.set(nonce, { resolve, reject, timer });
      try {
        window.parent.postMessage([1, { cmd, args, nonce }], '*');
      } catch (err) {
        clearTimeout(timer);
        pendingRpc.delete(nonce);
        reject(err);
      }
    });
  }

  function emitIdentity() {
    const allowedAdmin = Boolean(
      (user && user.id === OWNER_ADMIN_ID && isAdminVerified) ||
      (isLocalPreview && location.port === '3099')
    );
    onIdentityChange({ user, isAdmin: allowedAdmin, syncedWallet, guildId, room });
  }

  function emitStatus() {
    const online = ws && ws.readyState === 1;
    onStatusChange({
      online: Boolean(online),
      count: online ? 1 + remotes.size : 1,
      syncedWallet,
      label: online ? `🟢 ${1 + remotes.size}${syncedWallet ? ' · ₺ Senk' : ''}` : '⚪ Tek Oyuncu',
    });
  }

  async function authenticate() {
    if (!insideDiscord) {
      emitIdentity();
      return false;
    }
    const httpBase = resolveHttpBase();
    if (!httpBase) return false;
    try {
      await waitDiscordReady().catch(() => {});
      let authRes;
      try {
        authRes = await discordRpc('AUTHORIZE', {
          client_id: DISCORD_CLIENT_ID,
          response_type: 'code',
          state: '',
          prompt: 'none',
          scope: ['identify'],
        });
      } catch {
        authRes = await discordRpc('AUTHORIZE', {
          client_id: DISCORD_CLIENT_ID,
          response_type: 'code',
          state: '',
          scope: ['identify'],
        });
      }
      if (!authRes?.code) return false;
      const resp = await fetch(`${httpBase}/api/discord/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: authRes.code }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.sessionToken || !data.user) return false;
      try { await discordRpc('AUTHENTICATE', { access_token: data.access_token }); } catch {}
      sessionToken = data.sessionToken;
      sessionStorage.setItem('sci_session_token', sessionToken);
      user = data.user;
      isAdminVerified = Boolean(data.isAdmin && data.user.id === OWNER_ADMIN_ID);
      emitIdentity();
      onToast(`🔒 ${user.username} bağlandı!`);
      return true;
    } catch {
      emitIdentity();
      return false;
    }
  }

  function removeRemote(id) {
    const r = remotes.get(id);
    if (!r) return;
    scene.remove(r.group);
    r.labelEl?.remove();
    remotes.delete(id);
    emitStatus();
  }

  function upsertRemote(p) {
    if (!p || !p.id || p.id === selfId) return;
    let r = remotes.get(p.id);
    if (!r) {
      const char = buildRemoteCharacter(THREE);
      char.group.name = `remote_${p.id}`;
      if (p.look && typeof p.look === 'object') {
        try { char.setAppearance(p.look); } catch {}
      }
      const labelEl = document.createElement('div');
      labelEl.style.cssText = 'position:fixed;transform:translate(-50%,-100%);background:rgba(16,22,28,0.82);border:1px solid rgba(142,197,214,0.45);color:#f8fafc;padding:2px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap;backdrop-filter:blur(4px);';
      labelEl.textContent = p.username || 'Oyuncu';
      labelLayer.appendChild(labelEl);
      scene.add(char.group);
      r = {
        id: p.id,
        data: { ...p },
        char,
        group: char.group,
        labelEl,
        targetPos: new THREE.Vector3(Number(p.x) || 260, 0.06, Number(p.y) || 164),
        facing: Number(p.facing) || 0,
        lastLookKey: JSON.stringify(p.look || {}),
      };
      r.group.position.copy(r.targetPos);
      remotes.set(p.id, r);
      emitStatus();
    } else {
      r.data = { ...r.data, ...p };
      if (Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))) {
        r.targetPos.set(Number(p.x), Number(p.zY) || 0.06, Number(p.y));
      }
      if (Number.isFinite(Number(p.facing))) r.facing = Number(p.facing);
      const lk = JSON.stringify(p.look || {});
      if (p.look && lk !== r.lastLookKey) {
        r.lastLookKey = lk;
        try { r.char.setAppearance(p.look); } catch {}
      }
      if (p.username) r.labelEl.textContent = p.username;
    }
  }

  function connect() {
    const wsUrl = resolveWsUrl();
    if (!wsUrl) {
      emitIdentity();
      emitStatus();
      return;
    }
    try { if (ws) ws.close(); } catch {}
    const socket = new WebSocket(wsUrl);
    ws = socket;
    socket.onopen = () => {
      socket.send(JSON.stringify({
        type: 'join',
        room,
        guildId,
        sessionToken,
        username: user?.username || 'Oyuncu',
        x: 260,
        y: 164,
        scene: 'town',
      }));
    };
    socket.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === 'welcome') {
        if (ws !== socket) return;
        selfId = msg.id;
        syncedWallet = Boolean(msg.syncedWallet);
        isAdminVerified = Boolean(msg.isAdmin && msg.userId === OWNER_ADMIN_ID) || (isLocalPreview && location.port === '3099');
        if (msg.syncedWallet && msg.userId) {
          user = { id: msg.userId, username: msg.username || 'Oyuncu', avatarUrl: msg.avatarUrl || null, isAdmin: isAdminVerified };
        }
        if (syncedWallet && typeof msg.balance === 'number') {
          onBalanceSync(msg.balance);
        }
        for (const id of [...remotes.keys()]) removeRemote(id);
        (msg.players || []).forEach(upsertRemote);
        emitIdentity();
        emitStatus();
      } else if (msg.type === 'player_join') {
        upsertRemote(msg.player);
      } else if (msg.type === 'player_move') {
        upsertRemote(msg);
      } else if (msg.type === 'player_leave') {
        removeRemote(msg.id);
      } else if (msg.type === 'balance' && typeof msg.balance === 'number') {
        onBalanceSync(msg.balance);
      }
    };
    socket.onclose = () => {
      if (ws !== socket) return;
      syncedWallet = false;
      emitStatus();
      setTimeout(() => { if (ws === socket) connect(); }, 5000);
    };
    socket.onerror = () => { try { socket.close(); } catch {} };
  }

  function sendMove({ x, z, sceneName, facing, moving, inBoat, look, force = false }) {
    if (!ws || ws.readyState !== 1) return;
    const now = performance.now();
    if (!force && now - lastMoveSent < 90) return;
    lastMoveSent = now;
    ws.send(JSON.stringify({
      type: 'move',
      x: Math.round(x * 10) / 10,
      y: Math.round(z * 10) / 10, // mapped onto z for server compatibility
      scene: sceneName,
      facing,
      moving: Boolean(moving),
      inBoat: Boolean(inBoat),
      look,
    }));
  }

  function sendBalanceDelta(delta) {
    if (!ws || ws.readyState !== 1 || !syncedWallet) return;
    const d = Math.round(Number(delta) || 0);
    if (!d) return;
    ws.send(JSON.stringify({ type: 'balance_delta', delta: d }));
  }

  async function adminSetWalletBalance(balance) {
    const httpBase = resolveHttpBase();
    if (!httpBase || !sessionToken || !isAdminVerified) return false;
    try {
      const resp = await fetch(`${httpBase}/api/admin/wallet-set`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sessionToken}`,
        },
        body: JSON.stringify({ guildId, balance }),
      });
      if (!resp.ok) return false;
      const data = await resp.json();
      if (typeof data.balance === 'number') onBalanceSync(data.balance);
      return true;
    } catch {
      return false;
    }
  }

  async function fetchLeaderboard(scope = 'guild') {
    const httpBase = resolveHttpBase();
    if (!httpBase) return null;
    try {
      const resp = await fetch(`${httpBase}/api/leaderboard?guildId=${encodeURIComponent(guildId)}&scope=${encodeURIComponent(scope)}`);
      if (!resp.ok) return null;
      return await resp.json();
    } catch {
      return null;
    }
  }

  const projVec = new THREE.Vector3();
  function updateRemotes(simTime, dt, camera, currentSceneName, hideLabels = false) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    labelLayer.style.display = hideLabels ? 'none' : 'block';
    for (const r of remotes.values()) {
      const sameScene = (r.data.scene || 'town') === currentSceneName;
      r.group.visible = sameScene;
      if (!sameScene) {
        r.labelEl.style.display = 'none';
        continue;
      }
      r.group.position.lerp(r.targetPos, Math.min(1, dt * 12));
      r.group.rotation.y = r.facing || 0;
      r.char.update(simTime, dt, {
        moving: Boolean(r.data.moving),
        speedRatio: r.data.moving ? 1.0 : 0.0,
        inBoat: Boolean(r.data.inBoat),
      });
      if (!hideLabels) {
        projVec.set(r.group.position.x, r.group.position.y + 4.4, r.group.position.z).project(camera);
        const sx = (projVec.x * 0.5 + 0.5) * w;
        const sy = (-projVec.y * 0.5 + 0.5) * h;
        if (projVec.z >= -1 && projVec.z <= 1 && sx > -60 && sx < w + 60 && sy > -40 && sy < h + 40) {
          r.labelEl.style.display = 'block';
          r.labelEl.style.left = `${sx.toFixed(1)}px`;
          r.labelEl.style.top = `${sy.toFixed(1)}px`;
        } else {
          r.labelEl.style.display = 'none';
        }
      }
    }
  }

  async function init() {
    emitIdentity();
    emitStatus();
    if (insideDiscord) {
      await authenticate();
    }
    connect();
  }

  return {
    init,
    sendMove,
    sendBalanceDelta,
    adminSetWalletBalance,
    fetchLeaderboard,
    updateRemotes,
    getIdentity: () => ({ user, isAdmin: isAdminVerified || (isLocalPreview && location.port === '3099'), syncedWallet, guildId }),
  };
}
