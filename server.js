'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

// 加载与前端 100% 共享的游戏规则与引擎（零 DOM 依赖）
require('./js/pathways.js');
require('./js/board.js');
require('./js/engine.js');
const G = globalThis.Guimi;

const ROOT_DIR = __dirname;
const HOST = '0.0.0.0';
const PORT = Number(process.env.PORT) || 8080;

const ALLOWED_DIRS = ['css', 'js', 'assets'];
const BLOCKED_FILES = new Set([
  path.join(ROOT_DIR, 'assets', 'PROMPT_MANIFEST.json')
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf'
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.json', '.svg']);

// ==================== 在线联机房间管理器（服务端权威 + SSE） ====================

const DEFAULT_SEATS = [
  { name: '克莱恩', color: '#a855f7', avatar: '🎩' },
  { name: '奥黛丽', color: '#38bdf8', avatar: '💎' },
  { name: '阿尔杰', color: '#f59e0b', avatar: '⚓' },
  { name: '阿蒙',   color: '#f43f5e', avatar: '🧐' }
];

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rooms = new Map();
const MAX_ROOMS = 80;
const ROOM_IDLE_TTL_MS = 2 * 60 * 60 * 1000;

function generateRoomCode() {
  for (let attempt = 0; attempt < 40; attempt++) {
    let code = '';
    const bytes = crypto.randomBytes(4);
    for (let i = 0; i < 4; i++) {
      code += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function generateToken() {
  return crypto.randomBytes(16).toString('hex');
}

function sanitizeName(raw, fallback) {
  const clean = String(raw == null ? '' : raw).trim().slice(0, 10);
  return clean || fallback;
}

function sanitizePathways(list) {
  if (!Array.isArray(list)) return G.ALL_PATHWAY_IDS.slice();
  const seen = new Set();
  const out = [];
  for (const id of list) {
    if (G.PATHWAY_MAP[id] && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

function createRoom({ hostName, playerCount, activePathways }) {
  cleanupIdleRooms();
  if (rooms.size >= MAX_ROOMS) {
    return { error: '当前在线房间数已达上限，请稍后再试' };
  }

  const code = generateRoomCode();
  const hostToken = generateToken();
  const count = Math.min(4, Math.max(2, parseInt(playerCount, 10) || 4));
  const pathways = sanitizePathways(activePathways);
  const finalPathways = pathways.length >= 2 ? pathways : G.ALL_PATHWAY_IDS.slice();

  const seats = DEFAULT_SEATS.map((def, idx) => ({
    seatId: idx,
    name: idx === 0 ? sanitizeName(hostName, def.name) : def.name,
    defaultName: def.name,
    color: def.color,
    avatar: def.avatar,
    token: idx === 0 ? hostToken : null,
    isAI: idx !== 0,
    connected: idx === 0,
    lastSeen: Date.now()
  }));

  const room = {
    code,
    hostToken,
    status: 'lobby',
    playerCount: count,
    activePathways: finalPathways,
    seats,
    engine: null,
    promptSeq: 0,
    lastPromptRef: null,
    clients: new Map(), // token -> Set<res>
    version: 1,
    lastActivity: Date.now()
  };

  rooms.set(code, room);
  return { room, token: hostToken, seatId: 0 };
}

function findSeatByToken(room, token) {
  if (!room || !token) return null;
  return room.seats.find((s) => s.token === token) || null;
}

function getClientCount(room, token) {
  const set = room.clients.get(token);
  return set ? set.size : 0;
}

function buildSanitizedGameState(room, mySeatId) {
  if (!room.engine || !room.engine.state) return null;
  const st = room.engine.state;

  // 稳定跟踪弹窗序号，避免同一弹窗在前端重复重绘
  if (st.pendingPrompt && st.pendingPrompt !== room.lastPromptRef) {
    room.lastPromptRef = st.pendingPrompt;
    room.promptSeq += 1;
  } else if (!st.pendingPrompt) {
    room.lastPromptRef = null;
  }

  let promptForMe = null;
  let waitingPrompt = null;
  if (st.pendingPrompt) {
    if (st.pendingPrompt.playerId === mySeatId) {
      promptForMe = Object.assign({}, st.pendingPrompt, {
        promptId: room.promptSeq
      });
      delete promptForMe.onResolve;
    } else {
      const targetPlayer = st.players[st.pendingPrompt.playerId];
      waitingPrompt = {
        playerId: st.pendingPrompt.playerId,
        playerName: targetPlayer ? targetPlayer.name : '对手',
        title: st.pendingPrompt.title || '神秘抉择'
      };
    }
  }

  const players = st.players.map((p) => {
    const seat = room.seats[p.id];
    const isMe = p.id === mySeatId;
    const hand = isMe
      ? p.hand.map((c) => Object.assign({}, c))
      : Array.from({ length: p.hand.length }, (_, idx) => ({
          uid: 'masked_' + p.id + '_' + idx,
          kind: 'hidden'
        }));
    return Object.assign({}, p, {
      hand,
      onlineConnected: seat ? (seat.isAI || seat.connected) : true
    });
  });

  return {
    phase: st.phase,
    turnNumber: st.turnNumber,
    currentPlayerIndex: st.currentPlayerIndex,
    activePathways: st.activePathways.slice(),
    players,
    deck: [],
    discardPile: [],
    deckCount: st.deck.length,
    discardCount: st.discardPile.length,
    logs: st.logs.slice(0, 80),
    lastDice: st.lastDice ? Object.assign({}, st.lastDice) : null,
    lastEvent: st.lastEvent ? Object.assign({}, st.lastEvent) : null,
    lastEventSeq: st.lastEventSeq || 0,
    fxSeq: st.fxSeq || 0,
    lastFx: st.lastFx ? Object.assign({}, st.lastFx) : null,
    pendingPrompt: promptForMe,
    waitingPrompt,
    winner: st.winner ? { id: st.winner.id, name: st.winner.name } : null,
    victoryInfo: st.victoryInfo ? Object.assign({}, st.victoryInfo) : null,
    rollingAnim: !!st.rollingAnim,
    speedMultiplier: room.engine.speedMultiplier || 1
  };
}

function buildClientPayload(room, viewerToken) {
  const mySeat = findSeatByToken(room, viewerToken);
  const mySeatId = mySeat ? mySeat.seatId : -1;
  const isHost = !!(viewerToken && viewerToken === room.hostToken);

  return {
    version: room.version,
    room: {
      code: room.code,
      status: room.status,
      playerCount: room.playerCount,
      activePathways: room.activePathways.slice(),
      mySeatId,
      isHost,
      seats: room.seats.map((s) => ({
        seatId: s.seatId,
        name: s.name,
        color: s.color,
        avatar: s.avatar,
        occupied: !!s.token,
        isAI: s.isAI,
        connected: s.token ? (getClientCount(room, s.token) > 0 || s.connected) : false,
        isMe: s.seatId === mySeatId,
        isHostSeat: !!(s.token && s.token === room.hostToken)
      }))
    },
    gameState: room.status === 'playing' ? buildSanitizedGameState(room, mySeatId) : null
  };
}

function broadcastRoom(room) {
  room.version += 1;
  room.lastActivity = Date.now();
  for (const [token, resSet] of room.clients.entries()) {
    const payload = buildClientPayload(room, token);
    const dataStr = 'data: ' + JSON.stringify(payload) + '\n\n';
    for (const res of Array.from(resSet)) {
      try {
        res.write(dataStr);
      } catch (_err) {
        resSet.delete(res);
      }
    }
  }
}

function cleanupIdleRooms() {
  const now = Date.now();
  for (const [code, room] of rooms.entries()) {
    let activeConns = 0;
    for (const set of room.clients.values()) activeConns += set.size;
    if (activeConns === 0 && now - room.lastActivity > ROOM_IDLE_TTL_MS) {
      if (room.engine) room.engine.clearTimers();
      rooms.delete(code);
    }
  }
}

// 定期心跳保活 SSE 连接并回收过期空房
const heartbeatInterval = setInterval(() => {
  for (const room of rooms.values()) {
    for (const resSet of room.clients.values()) {
      for (const res of Array.from(resSet)) {
        try {
          res.write(': ping\n\n');
        } catch (_err) {
          resSet.delete(res);
        }
      }
    }
  }
  cleanupIdleRooms();
}, 20000);
heartbeatInterval.unref();

// ==================== HTTP 辅助函数 ====================

function sendJson(res, statusCode, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 65536) {
        reject(new Error('Body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch (_err) {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

async function handleApiRequest(req, res, parsedUrl) {
  const pathname = parsedUrl.pathname;

  // 1. 创建房间: POST /api/rooms
  if (pathname === '/api/rooms' && req.method === 'POST') {
    let body;
    try { body = await readJsonBody(req); } catch (e) { return sendJson(res, 400, { error: e.message }); }
    const result = createRoom({
      hostName: body.name,
      playerCount: body.playerCount,
      activePathways: body.activePathways
    });
    if (result.error) return sendJson(res, 429, { error: result.error });
    return sendJson(res, 200, {
      code: result.room.code,
      token: result.token,
      seatId: result.seatId,
      payload: buildClientPayload(result.room, result.token)
    });
  }

  // 匹配 /api/rooms/:code/...
  const match = /^\/api\/rooms\/([A-Za-z0-9]{4,8})(?:\/([a-z-]+))?$/.exec(pathname);
  if (!match) {
    return sendJson(res, 404, { error: 'API endpoint not found' });
  }

  const code = match[1].toUpperCase();
  const action = match[2] || '';
  const room = rooms.get(code);

  if (!room) {
    return sendJson(res, 404, { error: '房间不存在或已关闭，请核对 4 位房间号' });
  }

  // 2. 查询房间公开摘要: GET /api/rooms/:code/info
  if (action === 'info' && req.method === 'GET') {
    const joinedHumans = room.seats.slice(0, room.playerCount).filter((s) => !!s.token).length;
    return sendJson(res, 200, {
      code: room.code,
      status: room.status,
      playerCount: room.playerCount,
      joinedHumans,
      pathwayCount: room.activePathways.length
    });
  }

  // 3. 加入 / 重连房间: POST /api/rooms/:code/join
  if (action === 'join' && req.method === 'POST') {
    let body;
    try { body = await readJsonBody(req); } catch (e) { return sendJson(res, 400, { error: e.message }); }

    // 优先尝试用已有 token 无缝重连（支持对局中断线重回原座位）
    if (body.token) {
      const existing = findSeatByToken(room, body.token);
      if (existing) {
        existing.connected = true;
        existing.lastSeen = Date.now();
        if (body.name && room.status === 'lobby') {
          existing.name = sanitizeName(body.name, existing.defaultName);
        }
        // 若此前被临时转为 AI 且仍在对局，重连时允许恢复人类控制
        if (room.engine && room.engine.state.players[existing.seatId]) {
          existing.isAI = false;
          room.engine.state.players[existing.seatId].isAI = false;
        }
        broadcastRoom(room);
        return sendJson(res, 200, {
          code: room.code,
          token: existing.token,
          seatId: existing.seatId,
          reconnected: true,
          payload: buildClientPayload(room, existing.token)
        });
      }
    }

    if (room.status !== 'lobby') {
      return sendJson(res, 409, { error: '该房间已开始对局，无法加入新玩家' });
    }

    const freeSeat = room.seats.slice(0, room.playerCount).find((s) => !s.token);
    if (!freeSeat) {
      return sendJson(res, 409, { error: '房间已满（当前人数上限 ' + room.playerCount + ' 人）' });
    }

    const token = generateToken();
    freeSeat.token = token;
    freeSeat.isAI = false;
    freeSeat.connected = true;
    freeSeat.lastSeen = Date.now();
    freeSeat.name = sanitizeName(body.name, freeSeat.defaultName);

    broadcastRoom(room);
    return sendJson(res, 200, {
      code: room.code,
      token,
      seatId: freeSeat.seatId,
      payload: buildClientPayload(room, token)
    });
  }

  // 4. SSE 实时推送流: GET /api/rooms/:code/stream?token=...
  if (action === 'stream' && req.method === 'GET') {
    const token = parsedUrl.searchParams.get('token') || '';
    const seat = findSeatByToken(room, token);
    if (!seat) {
      return sendJson(res, 403, { error: '无效的房间身份凭证' });
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no'
    });

    if (!room.clients.has(token)) {
      room.clients.set(token, new Set());
    }
    room.clients.get(token).add(res);
    seat.connected = true;
    seat.lastSeen = Date.now();
    room.lastActivity = Date.now();

    // 立即推送当前完整状态，并通知房间其他成员上线
    res.write('data: ' + JSON.stringify(buildClientPayload(room, token)) + '\n\n');
    broadcastRoom(room);

    req.on('close', () => {
      const set = room.clients.get(token);
      if (set) {
        set.delete(res);
        if (set.size === 0) {
          room.clients.delete(token);
          seat.connected = false;
          seat.lastSeen = Date.now();
          broadcastRoom(room);
        }
      }
    });
    return;
  }

  // 5. 拉取最新状态快照（断线恢复/前台唤醒）: GET /api/rooms/:code/state?token=...
  if (action === 'state' && req.method === 'GET') {
    const token = parsedUrl.searchParams.get('token') || '';
    const seat = findSeatByToken(room, token);
    if (!seat) return sendJson(res, 403, { error: '无效的房间身份凭证' });
    seat.lastSeen = Date.now();
    return sendJson(res, 200, buildClientPayload(room, token));
  }

  // 以下接口均为 POST 并需校验 token
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method Not Allowed' });
  }

  let body;
  try { body = await readJsonBody(req); } catch (e) { return sendJson(res, 400, { error: e.message }); }
  const token = body.token || '';
  const seat = findSeatByToken(room, token);
  if (!seat) {
    return sendJson(res, 403, { error: '无效的房间身份凭证' });
  }
  seat.lastSeen = Date.now();
  const isHost = token === room.hostToken;

  // 6. 房主修改房间人数与途径池: POST /api/rooms/:code/config
  if (action === 'config') {
    if (!isHost) return sendJson(res, 403, { error: '仅房主可修改房间配置' });
    if (room.status !== 'lobby') return sendJson(res, 409, { error: '对局进行中不可修改房间人数与途径' });

    if (body.playerCount != null) {
      const nextCount = Math.min(4, Math.max(2, parseInt(body.playerCount, 10) || 4));
      let highestOccupied = 0;
      for (let i = 0; i < room.seats.length; i++) {
        if (room.seats[i].token) highestOccupied = i;
      }
      if (nextCount <= highestOccupied) {
        return sendJson(res, 409, { error: '已有 ' + (highestOccupied + 1) + ' 号席位玩家在房内，无法缩减人数' });
      }
      room.playerCount = nextCount;
    }

    if (Array.isArray(body.activePathways)) {
      room.activePathways = sanitizePathways(body.activePathways);
    }

    if (typeof body.name === 'string') {
      seat.name = sanitizeName(body.name, seat.defaultName);
    }

    broadcastRoom(room);
    return sendJson(res, 200, { ok: true, payload: buildClientPayload(room, token) });
  }

  // 7. 房主开始对局: POST /api/rooms/:code/start
  if (action === 'start') {
    if (!isHost) return sendJson(res, 403, { error: '仅房主可以开始对局' });
    if (room.activePathways.length < 2) {
      return sendJson(res, 400, { error: '请至少选择 2 条神之途径后再开局' });
    }

    if (room.engine) room.engine.clearTimers();
    room.status = 'playing';
    room.promptSeq = 0;
    room.lastPromptRef = null;

    const playersCfg = room.seats.slice(0, room.playerCount).map((s) => ({
      name: s.name,
      isAI: !s.token,
      color: s.color,
      avatar: s.avatar
    }));

    room.engine = new G.Engine(() => {
      broadcastRoom(room);
    });
    room.engine.startGame({
      players: playersCfg,
      activePathways: room.activePathways.slice()
    });
    return sendJson(res, 200, { ok: true });
  }

  // 8. 房主返回房间大厅（保留所有已进房成员）: POST /api/rooms/:code/return-lobby
  if (action === 'return-lobby') {
    if (!isHost) return sendJson(res, 403, { error: '仅房主可返回房间大厅' });
    if (room.engine) {
      room.engine.clearTimers();
      room.engine = null;
    }
    room.status = 'lobby';
    room.seats.forEach((s) => {
      s.isAI = !s.token;
    });
    broadcastRoom(room);
    return sendJson(res, 200, { ok: true });
  }

  // 9. 房主将掉线/挂机人类席位转为 AI 托管: POST /api/rooms/:code/takeover
  if (action === 'takeover') {
    if (!isHost) return sendJson(res, 403, { error: '仅房主可切换 AI 托管' });
    const targetSeatId = parseInt(body.seatId, 10);
    if (Number.isNaN(targetSeatId) || targetSeatId < 0 || targetSeatId >= room.playerCount) {
      return sendJson(res, 400, { error: '无效席位编号' });
    }
    const targetSeat = room.seats[targetSeatId];
    if (targetSeat.token === room.hostToken) {
      return sendJson(res, 400, { error: '不能将房主自己转为 AI' });
    }
    targetSeat.isAI = true;
    if (room.engine && room.status === 'playing') {
      room.engine.convertPlayerToAI(targetSeatId);
    } else {
      broadcastRoom(room);
    }
    return sendJson(res, 200, { ok: true });
  }

  // 10. 玩家离开房间: POST /api/rooms/:code/leave
  if (action === 'leave') {
    const resSet = room.clients.get(token);
    if (resSet) {
      for (const r of resSet) {
        try { r.end(); } catch (_e) {}
      }
      room.clients.delete(token);
    }

    if (room.status === 'lobby') {
      seat.token = null;
      seat.isAI = true;
      seat.connected = false;
      seat.name = seat.defaultName;

      // 若房主离开大厅，自动顺延移交给下一位真人玩家；无人则销毁房间
      if (isHost) {
        const nextHuman = room.seats.find((s) => !!s.token);
        if (nextHuman) {
          room.hostToken = nextHuman.token;
        } else {
          rooms.delete(room.code);
          return sendJson(res, 200, { ok: true, closed: true });
        }
      }
      broadcastRoom(room);
    } else {
      seat.connected = false;
      if (room.engine) {
        room.engine.convertPlayerToAI(seat.seatId);
      }
    }
    return sendJson(res, 200, { ok: true });
  }

  // 11. 玩家执行对局动作: POST /api/rooms/:code/action
  if (action === 'action') {
    if (room.status !== 'playing' || !room.engine) {
      return sendJson(res, 409, { error: '当前未在对局中' });
    }
    const eng = room.engine;
    const myId = seat.seatId;
    const type = body.type;

    if (type === 'setSpeed') {
      if (!isHost) return sendJson(res, 403, { error: '仅房主可切换全局动画速度' });
      eng.speedMultiplier = body.speed === 2 ? 2 : 1;
      broadcastRoom(room);
      return sendJson(res, 200, { ok: true });
    }

    if (type === 'resolvePrompt') {
      if (!eng.state.pendingPrompt || eng.state.pendingPrompt.playerId !== myId) {
        return sendJson(res, 403, { error: '当前并非由你进行弹窗抉择' });
      }
      eng.resolvePrompt(body.value);
      return sendJson(res, 200, { ok: true });
    }

    const cur = eng.currentPlayer();
    if (!cur || cur.id !== myId) {
      return sendJson(res, 403, { error: '尚未轮到你的回合' });
    }

    let ok = false;
    if (type === 'rollDice') {
      ok = eng.rollDice(body.chosenNumber != null ? parseInt(body.chosenNumber, 10) : null);
    } else if (type === 'promoteWithCard') {
      ok = eng.promoteWithCard(myId, body.cardUid, body.chosenPathwayId || null);
    } else if (type === 'startSmelt') {
      ok = eng.startSmelt(myId, false);
    } else if (type === 'useRelicCard') {
      ok = eng.useRelicCard(myId, body.cardUid);
    } else if (type === 'endTurn') {
      ok = eng.endTurn();
    } else {
      return sendJson(res, 400, { error: '未知操作指令' });
    }

    return sendJson(res, ok ? 200 : 409, { ok });
  }

  return sendJson(res, 404, { error: 'Unknown room action' });
}

// ==================== 静态文件服务 ====================

function resolvePublicFile(urlPathname) {
  if (urlPathname === '/' || urlPathname === '/index.html') {
    return path.join(ROOT_DIR, 'index.html');
  }

  const normalized = path.posix.normalize(urlPathname).replace(/^\/+/, '');
  if (!normalized || normalized.includes('\0')) {
    return null;
  }

  const segments = normalized.split('/');
  if (segments.some((seg) => !seg || seg.startsWith('.'))) {
    return null;
  }

  if (!ALLOWED_DIRS.includes(segments[0])) {
    return null;
  }

  const allowedRoot = path.join(ROOT_DIR, segments[0]);
  const fullPath = path.resolve(ROOT_DIR, ...segments);
  if (fullPath !== allowedRoot && !fullPath.startsWith(allowedRoot + path.sep)) {
    return null;
  }

  if (BLOCKED_FILES.has(fullPath)) {
    return null;
  }

  return fullPath;
}

function getCacheControl(ext, filePath) {
  if (ext === '.html' || ext === '.css' || ext === '.js') {
    return 'no-cache';
  }
  if (filePath.startsWith(path.join(ROOT_DIR, 'assets') + path.sep)) {
    return 'public, max-age=86400';
  }
  return 'public, max-age=3600';
}

const server = http.createServer((req, res) => {
  let parsedUrl;
  let pathname;
  try {
    parsedUrl = new URL(req.url || '/', 'http://localhost');
    pathname = decodeURIComponent(parsedUrl.pathname);
  } catch (_err) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  if (pathname.startsWith('/api/')) {
    handleApiRequest(req, res, parsedUrl).catch((err) => {
      console.error('API Error:', err);
      if (!res.headersSent) sendJson(res, 500, { error: '服务器内部错误' });
    });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Allow': 'GET, HEAD'
    });
    res.end('Method Not Allowed');
    return;
  }

  if (pathname === '/healthz') {
    const body = JSON.stringify({ status: 'ok', rooms: rooms.size });
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    });
    res.end(req.method === 'HEAD' ? undefined : body);
    return;
  }

  if (pathname === '/favicon.ico') {
    res.writeHead(204);
    res.end();
    return;
  }

  const filePath = resolvePublicFile(pathname);
  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const baseHeaders = {
      'Content-Type': contentType,
      'Cache-Control': getCacheControl(ext, filePath),
      'Accept-Ranges': 'bytes',
      'X-Content-Type-Options': 'nosniff'
    };

    const rangeHeader = req.headers.range;
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!match || (match[1] === '' && match[2] === '')) {
        res.writeHead(416, {
          ...baseHeaders,
          'Content-Range': `bytes */${stat.size}`
        });
        res.end();
        return;
      }

      let start;
      let end;
      if (match[1] === '') {
        const suffixLen = Number(match[2]);
        start = Math.max(0, stat.size - suffixLen);
        end = stat.size - 1;
      } else {
        start = Number(match[1]);
        end = match[2] === '' ? stat.size - 1 : Math.min(Number(match[2]), stat.size - 1);
      }

      if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= stat.size) {
        res.writeHead(416, {
          ...baseHeaders,
          'Content-Range': `bytes */${stat.size}`
        });
        res.end();
        return;
      }

      res.writeHead(206, {
        ...baseHeaders,
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Content-Length': end - start + 1
      });

      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      const stream = fs.createReadStream(filePath, { start, end });
      stream.on('error', () => res.destroy());
      stream.pipe(res);
      return;
    }

    const acceptEncoding = req.headers['accept-encoding'] || '';
    const shouldGzip = COMPRESSIBLE_EXTS.has(ext) && /\bgzip\b/i.test(acceptEncoding);

    if (shouldGzip) {
      res.writeHead(200, {
        ...baseHeaders,
        'Content-Encoding': 'gzip',
        'Vary': 'Accept-Encoding'
      });

      if (req.method === 'HEAD') {
        res.end();
        return;
      }

      const raw = fs.createReadStream(filePath);
      const gzip = zlib.createGzip();
      raw.on('error', () => res.destroy());
      gzip.on('error', () => res.destroy());
      raw.pipe(gzip).pipe(res);
      return;
    }

    res.writeHead(200, {
      ...baseHeaders,
      'Content-Length': stat.size
    });

    if (req.method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => res.destroy());
    stream.pipe(res);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Server listening on http://${HOST}:${PORT}`);
});

function shutdown() {
  clearInterval(heartbeatInterval);
  for (const room of rooms.values()) {
    if (room.engine) room.engine.clearTimers();
    for (const set of room.clients.values()) {
      for (const r of set) {
        try { r.end(); } catch (_e) {}
      }
    }
  }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
