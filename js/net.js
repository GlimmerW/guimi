/**
 * 《诡秘之主：神之阶梯》在线联机房间客户端（HTTP + SSE 实时同步 + 自动断线重连）
 */
window.Guimi = window.Guimi || {};

(function (G) {
  'use strict';

  var STORAGE_KEY = 'guimi_online_session_v1';

  var state = {
    connected: false,
    reconnecting: false,
    code: null,
    token: null,
    seatId: -1,
    room: null,
    gameState: null,
    lastVersion: 0,
    es: null,
    reconnectTimer: null,
    onUpdate: function () {},
    onError: function () {}
  };

  function saveSession() {
    try {
      if (state.code && state.token) {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
          code: state.code,
          token: state.token,
          seatId: state.seatId
        }));
      } else {
        sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch (_e) {}
  }

  function loadSession() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_e) {
      return null;
    }
  }

  function updateUrlRoomParam(code) {
    try {
      var url = new URL(window.location.href);
      if (code) {
        url.searchParams.set('room', code);
      } else {
        url.searchParams.delete('room');
      }
      window.history.replaceState({}, '', url.toString());
    } catch (_e) {}
  }

  function apiPost(url, data) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data || {})
    }).then(function (resp) {
      return resp.json().catch(function () { return {}; }).then(function (json) {
        if (!resp.ok) {
          throw new Error(json.error || ('请求失败 (' + resp.status + ')'));
        }
        return json;
      });
    });
  }

  function apiGet(url) {
    return fetch(url, { cache: 'no-store' }).then(function (resp) {
      return resp.json().catch(function () { return {}; }).then(function (json) {
        if (!resp.ok) {
          throw new Error(json.error || ('请求失败 (' + resp.status + ')'));
        }
        return json;
      });
    });
  }

  function applyPayload(payload) {
    if (!payload || !payload.room) return;
    if (payload.version && payload.version < state.lastVersion && state.code === payload.room.code) {
      return;
    }
    state.lastVersion = payload.version || 0;
    state.room = payload.room;
    state.seatId = payload.room.mySeatId;
    state.gameState = payload.gameState || null;
    state.onUpdate(payload);
  }

  function closeStream() {
    if (state.reconnectTimer) {
      clearTimeout(state.reconnectTimer);
      state.reconnectTimer = null;
    }
    if (state.es) {
      try { state.es.close(); } catch (_e) {}
      state.es = null;
    }
    state.connected = false;
  }

  function openStream() {
    closeStream();
    if (!state.code || !state.token) return;

    var url = 'api/rooms/' + encodeURIComponent(state.code) + '/stream?token=' + encodeURIComponent(state.token);
    var es = new EventSource(url);
    state.es = es;

    es.onopen = function () {
      state.connected = true;
      state.reconnecting = false;
    };

    es.onmessage = function (ev) {
      try {
        var payload = JSON.parse(ev.data);
        applyPayload(payload);
      } catch (_e) {}
    };

    es.onerror = function () {
      state.connected = false;
      state.reconnecting = true;
      try { es.close(); } catch (_e) {}
      state.es = null;
      if (!state.code || !state.token) return;
      state.reconnectTimer = setTimeout(function () {
        if (!state.code || !state.token) return;
        refreshState().then(function () {
          openStream();
        }).catch(function () {
          // 房间可能已关闭或网络波动，稍后重试
          state.reconnectTimer = setTimeout(openStream, 3000);
        });
      }, 1500);
    };
  }

  function refreshState() {
    if (!state.code || !state.token) return Promise.resolve(null);
    return apiGet('api/rooms/' + encodeURIComponent(state.code) + '/state?token=' + encodeURIComponent(state.token))
      .then(function (payload) {
        applyPayload(payload);
        return payload;
      });
  }

  // 手机切回前台（如从微信返回）时立即同步一次最新牌局状态
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible' && state.code && state.token) {
      refreshState().catch(function () {});
      if (!state.es || state.es.readyState === 2) {
        openStream();
      }
    }
  });

  G.Net = {
    init: function (handlers) {
      if (handlers && handlers.onUpdate) state.onUpdate = handlers.onUpdate;
      if (handlers && handlers.onError) state.onError = handlers.onError;
    },

    isOnline: function () {
      return !!(state.code && state.token && state.room);
    },

    isHost: function () {
      return !!(state.room && state.room.isHost);
    },

    getRoom: function () {
      return state.room;
    },

    getMySeatId: function () {
      return state.seatId;
    },

    getGameState: function () {
      return state.gameState;
    },

    getInviteUrl: function () {
      if (!state.code) return window.location.href;
      try {
        var url = new URL(window.location.href);
        url.searchParams.set('room', state.code);
        return url.toString();
      } catch (_e) {
        return window.location.origin + '/?room=' + state.code;
      }
    },

    getUrlRoomCode: function () {
      try {
        var params = new URLSearchParams(window.location.search);
        var c = (params.get('room') || '').trim().toUpperCase();
        return /^[A-Z0-9]{4,8}$/.test(c) ? c : '';
      } catch (_e) {
        return '';
      }
    },

    tryAutoReconnect: function () {
      var saved = loadSession();
      var urlCode = this.getUrlRoomCode();
      if (!saved || !saved.code || !saved.token) return Promise.resolve(false);
      // 如果 URL 显式指定了另一个房间号，不自动重连旧房间
      if (urlCode && urlCode !== saved.code) return Promise.resolve(false);

      return apiPost('api/rooms/' + encodeURIComponent(saved.code) + '/join', {
        token: saved.token
      }).then(function (res) {
        state.code = res.code;
        state.token = res.token;
        state.seatId = res.seatId;
        state.lastVersion = 0;
        saveSession();
        updateUrlRoomParam(res.code);
        applyPayload(res.payload);
        openStream();
        return true;
      }).catch(function () {
        sessionStorage.removeItem(STORAGE_KEY);
        return false;
      });
    },

    createRoom: function (opts) {
      return apiPost('api/rooms', {
        name: opts.name,
        playerCount: opts.playerCount,
        activePathways: opts.activePathways
      }).then(function (res) {
        state.code = res.code;
        state.token = res.token;
        state.seatId = res.seatId;
        state.lastVersion = 0;
        saveSession();
        updateUrlRoomParam(res.code);
        applyPayload(res.payload);
        openStream();
        return res;
      });
    },

    joinRoom: function (code, name) {
      var cleanCode = String(code || '').trim().toUpperCase();
      if (!cleanCode) return Promise.reject(new Error('请输入 4 位房间号'));
      var saved = loadSession();
      var reuseToken = (saved && saved.code === cleanCode) ? saved.token : null;
      return apiPost('api/rooms/' + encodeURIComponent(cleanCode) + '/join', {
        name: name,
        token: reuseToken
      }).then(function (res) {
        state.code = res.code;
        state.token = res.token;
        state.seatId = res.seatId;
        state.lastVersion = 0;
        saveSession();
        updateUrlRoomParam(res.code);
        applyPayload(res.payload);
        openStream();
        return res;
      });
    },

    updateConfig: function (opts) {
      if (!state.code || !state.token) return Promise.resolve();
      return apiPost('api/rooms/' + encodeURIComponent(state.code) + '/config', Object.assign({
        token: state.token
      }, opts || {})).then(function (res) {
        if (res && res.payload) applyPayload(res.payload);
        return res;
      });
    },

    startGame: function () {
      if (!state.code || !state.token) return Promise.reject(new Error('未加入房间'));
      return apiPost('api/rooms/' + encodeURIComponent(state.code) + '/start', {
        token: state.token
      });
    },

    returnToLobby: function () {
      if (!state.code || !state.token) return Promise.resolve();
      return apiPost('api/rooms/' + encodeURIComponent(state.code) + '/return-lobby', {
        token: state.token
      });
    },

    takeoverSeat: function (seatId) {
      if (!state.code || !state.token) return Promise.reject(new Error('未加入房间'));
      return apiPost('api/rooms/' + encodeURIComponent(state.code) + '/takeover', {
        token: state.token,
        seatId: seatId
      });
    },

    sendAction: function (type, data) {
      if (!state.code || !state.token) return Promise.reject(new Error('未加入房间'));
      return apiPost('api/rooms/' + encodeURIComponent(state.code) + '/action', Object.assign({
        token: state.token,
        type: type
      }, data || {})).catch(function (err) {
        state.onError(err.message || '操作同步失败');
      });
    },

    leaveRoom: function () {
      var code = state.code;
      var token = state.token;
      closeStream();
      state.code = null;
      state.token = null;
      state.seatId = -1;
      state.room = null;
      state.gameState = null;
      state.lastVersion = 0;
      saveSession();
      updateUrlRoomParam(null);
      if (code && token) {
        return apiPost('api/rooms/' + encodeURIComponent(code) + '/leave', { token: token }).catch(function () {});
      }
      return Promise.resolve();
    }
  };
})(window.Guimi);
