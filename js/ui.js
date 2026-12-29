/**
 * 《诡秘之主：神之阶梯》UI 交互渲染与双端适配层（PC 宽屏 + 手机横屏）
 */
window.Guimi = window.Guimi || {};

(function (G) {
  'use strict';

  var DEFAULT_ROSTER = [
    { name: '克莱恩', isAI: false, color: '#a855f7', avatar: '🎩' },
    { name: '奥黛丽', isAI: true,  color: '#38bdf8', avatar: '💎' },
    { name: '阿尔杰', isAI: true,  color: '#f59e0b', avatar: '⚓' },
    { name: '阿蒙',   isAI: true,  color: '#f43f5e', avatar: '🧐' }
  ];

  // 大厅配置状态（默认全部 9 大源质 · 22 条途径全开）
  var lobbyState = {
    mode: 'local', // 'local' | 'online'
    playerCount: 4,
    roster: DEFAULT_ROSTER.map(function (r) { return Object.assign({}, r); }),
    selectedSefirot: G.SEFIROT_ORDER ? G.SEFIROT_ORDER.slice() : Object.keys(G.SEFIROT_GROUPS),
    customMode: false,
    customPathways: G.ALL_PATHWAY_IDS ? G.ALL_PATHWAY_IDS.slice() : ['fool', 'error', 'door'],
    onlineNick: '克莱恩',
    joinCodeInput: '',
    onlineError: '',
    onlineBusy: false
  };

  // UI 局部状态
  var uiState = {
    lastLogId: null,
    lastFxSeq: 0,
    fxTimer: null,
    burstTimer: null,
    vignetteTimer: null,
    vfxLoaded: {},
    stepStreak: 0,
    lastRolling: false,
    lastPosKey: '',
    lastPhase: 'setup',
    lastActivePlayerIdx: -1,
    renderedPromptRef: null,
    staticModalOpen: false,
    portraitDismissed: false,
    tileToastTimer: null,
    inspectedPlayerId: null,
    viewMode: 'topdown',
    lastRivalsSig: '',
    lastSelfSig: '',
    lastHandSig: '',
    lastEventSeq: 0
  };

  var engine = null;

  function isOnlineMode() {
    return !!(G.Net && G.Net.isOnline());
  }

  function getActiveState() {
    if (isOnlineMode()) {
      return G.Net.getGameState() || { phase: 'setup', players: [], activePathways: [], logs: [] };
    }
    return engine ? engine.state : { phase: 'setup', players: [], activePathways: [], logs: [] };
  }

  function isMyOnlineTurn(state, player) {
    if (!player || !state) return false;
    var cur = state.players && state.players[state.currentPlayerIndex];
    if (!cur || cur.id !== player.id) return false;
    if (isOnlineMode()) {
      return player.id === G.Net.getMySeatId() && !player.isAI;
    }
    return !player.isAI;
  }

  function canPlayerActInUi(state, player) {
    if (!state || !player) return false;
    if (state.phase !== 'pre_roll' && state.phase !== 'post_roll') return false;
    if (state.pendingPrompt || state.waitingPrompt) return false;
    return isMyOnlineTurn(state, player);
  }

  function copyTextToClipboard(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showBriefNotice('📋', '已复制邀请链接', okMsg || text);
      }).catch(function () {
        window.prompt('复制以下房间邀请链接发给好友：', text);
      });
    } else {
      window.prompt('复制以下房间邀请链接发给好友：', text);
    }
  }

  function syncRoomPathwaysIfHost() {
    if (!isOnlineMode() || !G.Net.isHost()) return;
    var room = G.Net.getRoom();
    if (!room || room.status !== 'lobby') return;
    var pathways = getChosenPathwaysForStart();
    G.Net.updateConfig({ activePathways: pathways }).catch(function (err) {
      lobbyState.onlineError = err.message || '同步途径配置失败';
      renderLobby();
    });
  }

  function applyRemoteRoomToLobbyState(room) {
    if (!room) return;
    lobbyState.mode = 'online';
    lobbyState.playerCount = room.playerCount || 4;
    if (Array.isArray(room.activePathways)) {
      lobbyState.customPathways = room.activePathways.slice();
      syncSefirotFromPathways();
    }
  }

  function $(id) { return document.getElementById(id); }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function richHtml(str) {
    return (G.ART && G.ART.richHtml) ? G.ART.richHtml(str) : escapeHtml(str);
  }

  function ico(name) {
    return (G.ART && G.ART.ico) ? G.ART.ico(name) : '';
  }

  // ==================== 手机竖屏优先 & 动态可视高度适配 ====================

  function isMobilePortraitViewport() {
    return window.innerWidth <= 820 && window.innerHeight >= window.innerWidth;
  }

  function syncViewportHeight() {
    var h = (window.visualViewport && window.visualViewport.height)
      ? window.visualViewport.height
      : window.innerHeight;
    if (h > 200) {
      document.documentElement.style.setProperty('--app-h', Math.round(h) + 'px');
    }
  }

  function updatePortraitGuard() {
    syncViewportHeight();
    // 手机竖屏下强制采用清晰的经典俯视棋盘布局（PC 宽屏保留用户的 2.5D / 俯视偏好）
    if (isMobilePortraitViewport()) {
      document.body.classList.remove('view-25d');
    } else if (uiState.viewMode === '25d') {
      document.body.classList.add('view-25d');
    }

    var guard = $('portrait-guard');
    if (!guard) return;
    var isPhoneLandscape = window.innerHeight <= 520 && window.innerWidth > window.innerHeight && window.innerWidth <= 960;
    if (isPhoneLandscape && !uiState.portraitDismissed) {
      guard.classList.remove('hidden');
    } else {
      guard.classList.add('hidden');
    }
  }

  // ==================== 大厅渲染与事件 ====================

  function renderLobby() {
    var inRoom = isOnlineMode();
    var room = inRoom ? G.Net.getRoom() : null;
    var isGuestInRoom = !!(inRoom && room && !room.isHost);

    var modeTabs = document.querySelectorAll('#lobby-mode-tabs .mode-tab');
    for (var mt = 0; mt < modeTabs.length; mt++) {
      var m = modeTabs[mt].getAttribute('data-mode');
      modeTabs[mt].classList.toggle('active', m === lobbyState.mode);
      modeTabs[mt].disabled = inRoom && m === 'local';
    }

    var countBtns = $('lobby-player-count').querySelectorAll('.pill-btn');
    for (var i = 0; i < countBtns.length; i++) {
      var c = parseInt(countBtns[i].getAttribute('data-count'), 10);
      countBtns[i].classList.toggle('active', c === lobbyState.playerCount);
      countBtns[i].disabled = isGuestInRoom;
    }

    var pGrid = $('lobby-players-grid');
    var onlinePanel = $('lobby-online-panel');
    var leftHint = $('lobby-left-hint');

    if (lobbyState.mode === 'online') {
      pGrid.classList.add('hidden');
      onlinePanel.classList.remove('hidden');
      renderOnlineLobbyPanel(onlinePanel, room);
      if (leftHint) {
        leftHint.innerHTML = inRoom
          ? '<span>' + ico('cosmos') + ' 房主可随时在顶部切 <strong>2~4 人</strong>、在右侧自由勾选<strong>源质与途径数目</strong>，未满席位开局自动由 AI 补位</span>'
          : '<span>' + ico('cosmos') + ' 创建房间后把<strong>邀请链接或 4 位房间号</strong>发给好友即可异地同局对战，各自手牌私密防偷窥</span>';
      }
    } else {
      pGrid.classList.remove('hidden');
      onlinePanel.classList.add('hidden');
      if (leftHint) {
        leftHint.innerHTML = '<span>' + ico('candle') + ' 起手每人获 <strong>3 张途径牌</strong>（保底 1 张序列 9），支持 1人+AI 或本地多人热座</span>';
      }
      pGrid.innerHTML = '';
      for (var idx = 0; idx < lobbyState.playerCount; idx++) {
        (function (slotIdx) {
          var r = lobbyState.roster[slotIdx];
          var card = document.createElement('div');
          card.className = 'lobby-player-slot';
          card.style.setProperty('--slot-color', r.color);
          card.innerHTML =
            '<div class="slot-portrait">' + G.ART.portrait(slotIdx) + '</div>' +
            '<div class="slot-info">' +
              '<input type="text" class="slot-name-input" maxlength="8" value="' + escapeHtml(r.name) + '" aria-label="玩家昵称" />' +
              '<div class="role-switch">' +
                '<button type="button" class="role-opt human' + (!r.isAI ? ' active' : '') + '">人类</button>' +
                '<button type="button" class="role-opt ai' + (r.isAI ? ' active' : '') + '">AI</button>' +
              '</div>' +
            '</div>';

          var inp = card.querySelector('.slot-name-input');
          inp.addEventListener('input', function () {
            lobbyState.roster[slotIdx].name = inp.value;
          });

          card.querySelector('.role-opt.human').addEventListener('click', function () {
            G.SFX.click();
            lobbyState.roster[slotIdx].isAI = false;
            renderLobby();
          });
          card.querySelector('.role-opt.ai').addEventListener('click', function () {
            G.SFX.click();
            lobbyState.roster[slotIdx].isAI = true;
            renderLobby();
          });
          pGrid.appendChild(card);
        })(idx);
      }
    }

    var toggleBtn = $('btn-toggle-custom');
    var presetsGrid = $('lobby-presets-grid');
    var customPicker = $('lobby-custom-picker');

    toggleBtn.classList.toggle('active', lobbyState.customMode);
    toggleBtn.disabled = isGuestInRoom;
    toggleBtn.innerHTML = isGuestInRoom
      ? '🔒 由房主配置'
      : (lobbyState.customMode ? '↩ 按源质选择' : (ico('sliders') + ' 单途微调'));

    if (lobbyState.customMode && !isGuestInRoom) {
      presetsGrid.classList.add('hidden');
      customPicker.classList.remove('hidden');
      renderCustomPathways();
    } else {
      presetsGrid.classList.remove('hidden');
      customPicker.classList.add('hidden');
      renderSefirotPicker(isGuestInRoom);
    }

    var chosenCount = getChosenPathwaysForStart().length;
    var startBtn = $('btn-start-game');
    var startLabel = startBtn.querySelector('span:last-child');
    if (lobbyState.mode === 'online') {
      if (!inRoom) {
        startBtn.disabled = true;
        if (startLabel) startLabel.textContent = '请先在左侧创建或加入房间';
      } else if (isGuestInRoom) {
        startBtn.disabled = true;
        if (startLabel) startLabel.textContent = '⏳ 等待房主开启联机对局…';
      } else {
        startBtn.disabled = chosenCount < 2 || lobbyState.onlineBusy;
        if (startLabel) startLabel.textContent = chosenCount < 2 ? '请至少选择 2 条途径' : '✦ 开启联机对局 ✦';
      }
    } else {
      startBtn.disabled = chosenCount < 2;
      if (startLabel) startLabel.textContent = '✦ 开启第五纪对局 ✦';
    }
  }

  function renderOnlineLobbyPanel(host, room) {
    host.innerHTML = '';

    if (lobbyState.onlineError) {
      var errEl = document.createElement('div');
      errEl.className = 'online-error-banner';
      errEl.textContent = '⚠️ ' + lobbyState.onlineError;
      host.appendChild(errEl);
    }

    if (!room) {
      var isFileProto = window.location.protocol === 'file:';
      var box = document.createElement('div');
      box.className = 'online-entry-box';
      box.innerHTML =
        (isFileProto ? '<div class="online-error-banner">⚠️ 当前为本地双击文件打开，在线联机需通过 Cloud Run 网址或 npm start 访问。</div>' : '') +
        '<div class="online-field">' +
          '<label>你的昵称</label>' +
          '<input type="text" id="online-nick-input" class="online-input" maxlength="10" placeholder="输入昵称（如 克莱恩）" value="' + escapeHtml(lobbyState.onlineNick) + '" />' +
        '</div>' +
        '<button type="button" id="btn-create-room" class="btn-online-create"' + (lobbyState.onlineBusy || isFileProto ? ' disabled' : '') + '>' +
          '✦ 创建联机房间（使用当前人数与途径池）' +
        '</button>' +
        '<div class="online-divider"><span>或输入好友的 4 位房间号</span></div>' +
        '<div class="online-join-row">' +
          '<input type="text" id="online-code-input" class="online-input code-input" maxlength="6" placeholder="如 AB2K" value="' + escapeHtml(lobbyState.joinCodeInput) + '" />' +
          '<button type="button" id="btn-join-room" class="btn-online-join"' + (lobbyState.onlineBusy || isFileProto ? ' disabled' : '') + '>加入房间</button>' +
        '</div>';

      host.appendChild(box);

      var nickInp = box.querySelector('#online-nick-input');
      var codeInp = box.querySelector('#online-code-input');
      nickInp.addEventListener('input', function () { lobbyState.onlineNick = nickInp.value; });
      codeInp.addEventListener('input', function () {
        lobbyState.joinCodeInput = codeInp.value.toUpperCase();
        codeInp.value = lobbyState.joinCodeInput;
      });

      box.querySelector('#btn-create-room').addEventListener('click', function () {
        G.SFX.click();
        var paths = getChosenPathwaysForStart();
        if (paths.length < 2) {
          lobbyState.onlineError = '请先在右侧至少选择 2 条途径再创建房间';
          renderLobby();
          return;
        }
        lobbyState.onlineBusy = true;
        lobbyState.onlineError = '';
        renderLobby();
        G.Net.createRoom({
          name: lobbyState.onlineNick,
          playerCount: lobbyState.playerCount,
          activePathways: paths
        }).then(function () {
          lobbyState.onlineBusy = false;
          renderLobby();
        }).catch(function (err) {
          lobbyState.onlineBusy = false;
          lobbyState.onlineError = err.message || '创建房间失败';
          renderLobby();
        });
      });

      box.querySelector('#btn-join-room').addEventListener('click', function () {
        G.SFX.click();
        if (!lobbyState.joinCodeInput.trim()) {
          lobbyState.onlineError = '请输入 4 位房间号';
          renderLobby();
          return;
        }
        lobbyState.onlineBusy = true;
        lobbyState.onlineError = '';
        renderLobby();
        G.Net.joinRoom(lobbyState.joinCodeInput, lobbyState.onlineNick).then(function () {
          lobbyState.onlineBusy = false;
          renderLobby();
        }).catch(function (err) {
          lobbyState.onlineBusy = false;
          lobbyState.onlineError = err.message || '加入房间失败';
          renderLobby();
        });
      });
      return;
    }

    var header = document.createElement('div');
    header.className = 'online-room-header';
    header.innerHTML =
      '<div class="room-code-wrap">' +
        '<span class="room-code-label">房间号</span>' +
        '<strong class="room-code-val">' + escapeHtml(room.code) + '</strong>' +
      '</div>' +
      '<div class="room-header-btns">' +
        '<button type="button" id="btn-copy-invite" class="btn-brass-sm">📋 复制邀请链接</button>' +
        '<button type="button" id="btn-leave-room" class="btn-brass-sm danger">退出</button>' +
      '</div>';
    host.appendChild(header);

    header.querySelector('#btn-copy-invite').addEventListener('click', function () {
      G.SFX.click();
      copyTextToClipboard(G.Net.getInviteUrl(), '发给好友打开即可直接加入房间 ' + room.code);
    });
    header.querySelector('#btn-leave-room').addEventListener('click', function () {
      G.SFX.click();
      G.Net.leaveRoom();
      lobbyState.onlineError = '';
      renderLobby();
    });

    var seatsGrid = document.createElement('div');
    seatsGrid.className = 'online-seats-grid';
    var activeSeats = room.seats.slice(0, room.playerCount);
    activeSeats.forEach(function (s) {
      var slot = document.createElement('div');
      slot.className = 'online-seat-card' + (s.occupied ? ' occupied' : ' empty-ai') + (s.isMe ? ' is-me' : '');
      slot.style.setProperty('--slot-color', s.color);
      var badges = '';
      if (s.isHostSeat) badges += '<span class="os-tag host">房主</span>';
      if (s.isMe) badges += '<span class="os-tag me">我</span>';
      if (s.occupied) {
        badges += s.connected ? '<span class="os-tag on">● 在线</span>' : '<span class="os-tag off">● 离线</span>';
      } else {
        badges += '<span class="os-tag ai">空位 · AI补位</span>';
      }
      slot.innerHTML =
        '<div class="slot-portrait">' + G.ART.portrait(s.seatId) + '</div>' +
        '<div class="os-info">' +
          '<div class="os-name">' + escapeHtml(s.occupied ? s.name : ('席位 ' + (s.seatId + 1) + '（' + s.name + '）')) + '</div>' +
          '<div class="os-tags">' + badges + '</div>' +
        '</div>';
      seatsGrid.appendChild(slot);
    });
    host.appendChild(seatsGrid);
  }

  function syncPathwaysFromSefirot() {
    lobbyState.customPathways = G.getPathwaysBySefirot(lobbyState.selectedSefirot);
  }

  function syncSefirotFromPathways() {
    var set = {};
    lobbyState.customPathways.forEach(function (pid) { set[pid] = true; });
    lobbyState.selectedSefirot = (G.SEFIROT_ORDER || Object.keys(G.SEFIROT_GROUPS)).filter(function (gId) {
      var members = G.PATHWAYS.filter(function (p) { return p.group === gId; });
      return members.length > 0 && members.every(function (p) { return !!set[p.id]; });
    });
  }

  function renderSefirotPicker(readOnly) {
    var wrap = $('lobby-presets-grid');
    wrap.innerHTML = '';

    var order = G.SEFIROT_ORDER || Object.keys(G.SEFIROT_GROUPS);
    var activePaths = readOnly ? lobbyState.customPathways.slice() : G.getPathwaysBySefirot(lobbyState.selectedSefirot);
    var isAll = activePaths.length >= G.PATHWAYS.length;

    var toolbar = document.createElement('div');
    toolbar.className = 'sefirot-toolbar';
    if (readOnly) {
      toolbar.innerHTML =
        '<span class="sefirot-ro-hint">当前房间活跃途径（随房主实时同步）</span>' +
        '<span class="gold-tag">共 ' + activePaths.length + ' 条途径</span>';
    } else {
      toolbar.innerHTML =
        '<div class="sefirot-quick-btns">' +
          '<button type="button" class="quick-pool-btn' + (isAll ? ' active' : '') + '" data-q="all">✦ 全部22途径</button>' +
          '<button type="button" class="quick-pool-btn" data-q="lotm">源堡三途</button>' +
          '<button type="button" class="quick-pool-btn" data-q="random">🎲 随机3源质</button>' +
          '<button type="button" class="quick-pool-btn ghost" data-q="clear">清空</button>' +
        '</div>' +
        '<span class="gold-tag">已选 ' + lobbyState.selectedSefirot.length + '/9 源质 · ' + activePaths.length + ' 途径</span>';

      toolbar.querySelectorAll('.quick-pool-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          G.SFX.click();
          var q = btn.getAttribute('data-q');
          if (q === 'all') {
            lobbyState.selectedSefirot = order.slice();
          } else if (q === 'lotm') {
            lobbyState.selectedSefirot = ['sefirah_castle'];
          } else if (q === 'random') {
            var shuffled = order.slice().sort(function () { return Math.random() - 0.5; });
            lobbyState.selectedSefirot = shuffled.slice(0, 3);
          } else if (q === 'clear') {
            lobbyState.selectedSefirot = [];
          }
          syncPathwaysFromSefirot();
          renderLobby();
          syncRoomPathwaysIfHost();
        });
      });
    }
    wrap.appendChild(toolbar);

    var activePathSet = {};
    activePaths.forEach(function (pid) { activePathSet[pid] = true; });

    var grid = document.createElement('div');
    grid.className = 'sefirot-grid';

    order.forEach(function (gId) {
      var grp = G.SEFIROT_GROUPS[gId];
      var members = G.PATHWAYS.filter(function (p) { return p.group === gId; });
      var pickedMembers = members.filter(function (p) { return !!activePathSet[p.id]; });
      var isSel = readOnly ? pickedMembers.length > 0 : (lobbyState.selectedSefirot.indexOf(gId) >= 0);

      var card = document.createElement('button');
      card.type = 'button';
      card.disabled = !!readOnly;
      card.className = 'sefirah-card' + (isSel ? ' selected' : '') + (readOnly ? ' readonly' : '');
      card.style.setProperty('--sf-color', grp.color || '#f8de9d');

      var displayMembers = (readOnly && pickedMembers.length > 0 && pickedMembers.length < members.length)
        ? pickedMembers
        : members;
      var namesLine = displayMembers.map(function (p) { return p.name; }).join(' · ');

      card.innerHTML =
        '<div class="sf-top">' +
          '<span class="sf-dot"></span>' +
          '<span class="sf-name">' + escapeHtml(grp.sefirah) + '</span>' +
          '<span class="sf-check">' + (isSel ? '✓' : '') + '</span>' +
        '</div>' +
        '<div class="sf-paths-text">' + escapeHtml(namesLine) + '</div>';

      if (!readOnly) {
        card.addEventListener('click', function () {
          G.SFX.click();
          var pos = lobbyState.selectedSefirot.indexOf(gId);
          if (pos >= 0) {
            lobbyState.selectedSefirot.splice(pos, 1);
          } else {
            lobbyState.selectedSefirot.push(gId);
          }
          syncPathwaysFromSefirot();
          renderLobby();
          syncRoomPathwaysIfHost();
        });
      }
      grid.appendChild(card);
    });

    wrap.appendChild(grid);
  }

  function renderCustomPathways() {
    var container = $('custom-pathways-groups');
    var badge = $('custom-count-badge');
    badge.textContent = '已选 ' + lobbyState.customPathways.length + ' / 22 条（至少2条）';
    container.innerHTML = '';

    Object.keys(G.SEFIROT_GROUPS).forEach(function (gId) {
      var grp = G.SEFIROT_GROUPS[gId];
      var members = G.PATHWAYS.filter(function (p) { return p.group === gId; });
      var allPicked = members.every(function (p) { return lobbyState.customPathways.indexOf(p.id) >= 0; });
      var box = document.createElement('div');
      box.className = 'custom-group-box';
      box.innerHTML =
        '<div class="custom-group-head">' +
          '<span class="custom-group-title" style="color:' + (grp.color || '#f8de9d') + '">✦ ' + escapeHtml(grp.sefirah) + '（' + escapeHtml(grp.gooName) + ' · ' + members.length + '条）</span>' +
          '<button type="button" class="custom-grp-toggle">' + (allPicked ? '取消本源质' : '全选本源质') + '</button>' +
        '</div>' +
        '<div class="custom-group-items"></div>';

      box.querySelector('.custom-grp-toggle').addEventListener('click', function () {
        G.SFX.click();
        if (allPicked) {
          lobbyState.customPathways = lobbyState.customPathways.filter(function (pid) {
            return !members.some(function (m) { return m.id === pid; });
          });
        } else {
          members.forEach(function (m) {
            if (lobbyState.customPathways.indexOf(m.id) < 0) lobbyState.customPathways.push(m.id);
          });
        }
        syncSefirotFromPathways();
        renderLobby();
        syncRoomPathwaysIfHost();
      });

      var itemsWrap = box.querySelector('.custom-group-items');
      members.forEach(function (p) {
        var picked = lobbyState.customPathways.indexOf(p.id) >= 0;
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'custom-path-btn' + (picked ? ' picked' : '');
        b.innerHTML = richHtml(p.symbol + ' ' + p.name + ' (' + p.godName + ')');
        b.addEventListener('click', function () {
          G.SFX.click();
          var pos = lobbyState.customPathways.indexOf(p.id);
          if (pos >= 0) {
            lobbyState.customPathways.splice(pos, 1);
          } else {
            lobbyState.customPathways.push(p.id);
          }
          syncSefirotFromPathways();
          renderLobby();
          syncRoomPathwaysIfHost();
        });
        itemsWrap.appendChild(b);
      });
      container.appendChild(box);
    });
  }

  function getChosenPathwaysForStart() {
    if (lobbyState.customMode) {
      return lobbyState.customPathways.slice();
    }
    if (isOnlineMode() && G.Net.getRoom() && !G.Net.isHost()) {
      return (G.Net.getRoom().activePathways || []).slice();
    }
    return G.getPathwaysBySefirot(lobbyState.selectedSefirot);
  }

  // ==================== 28格经典环形棋盘一次性构建 ====================

  function buildBoardSkeleton() {
    var grid = $('board-grid');
    var oldTiles = grid.querySelectorAll('.board-tile');
    for (var i = 0; i < oldTiles.length; i++) oldTiles[i].remove();

    var centerEl = grid.querySelector('.board-center');

    for (var idx = 0; idx < G.BOARD_TILES.length; idx++) {
      (function (tile) {
        var coord = G.BOARD_COORDS[tile.index];
        var el = document.createElement('div');
        el.className = 'board-tile tile-type-' + tile.type + (tile.corner ? ' corner' : '');
        el.id = 'tile-' + tile.index;
        el.style.gridRow = String(coord.row);
        el.style.gridColumn = String(coord.col);
        el.innerHTML =
          '<div class="tile-art">' + G.ART.tileScene(tile) + '</div>' +
          '<div class="tile-tokens" id="tile-tokens-' + tile.index + '"></div>' +
          '<span class="tile-name">' + escapeHtml(tile.shortName) + '</span>';
        el.addEventListener('click', function () {
          G.SFX.click();
          showTileToast(tile);
        });
        grid.insertBefore(el, centerEl);
      })(G.BOARD_TILES[idx]);
    }
  }

  function showTileToast(tile) {
    var toast = $('tile-toast');
    $('tile-toast-icon').innerHTML = richHtml(tile.icon);
    $('tile-toast-name').textContent = tile.name;
    $('tile-toast-idx').textContent = '格 #' + tile.index;
    $('tile-toast-desc').innerHTML = richHtml(tile.desc);
    toast.classList.remove('hidden');

    if (uiState.tileToastTimer) clearTimeout(uiState.tileToastTimer);
    uiState.tileToastTimer = setTimeout(function () {
      toast.classList.add('hidden');
    }, 3400);
  }

  function showBriefNotice(icon, title, desc) {
    showTileToast({ icon: icon, name: title, index: '提示', desc: desc });
  }

  // ==================== 主对局状态渲染 ====================

  function getViewedPlayer(state) {
    if (isOnlineMode()) {
      var myId = G.Net.getMySeatId();
      if (state.players && state.players[myId]) return state.players[myId];
    }
    var cur = state.players[state.currentPlayerIndex];
    if (!cur) return null;
    if (!cur.isAI) return cur;
    // AI 回合时默认展示第一位人类玩家的手牌方便规划策略
    var firstHuman = state.players.find(function (p) { return !p.isAI; });
    return firstHuman || cur;
  }

  function renderDiceFace(num, isRolling) {
    var stage = $('dice-cube');
    if (!stage) return;
    var v = (num >= 1 && num <= 6) ? num : 1;
    var cube = stage.querySelector('.cube-3d');
    if (!cube) {
      stage.innerHTML = G.ART.occultDie(v, isRolling);
      return;
    }
    cube.classList.toggle('is-rolling', !!isRolling);
    cube.setAttribute('data-face', String(v));
  }

  function renderGame(state) {
    // 切换视图
    if (state.phase === 'setup') {
      $('lobby-view').classList.remove('hidden');
      $('game-view').classList.add('hidden');
      if (!uiState.staticModalOpen) hideModal();
      uiState.renderedPromptRef = null;
      uiState.lastPhase = 'setup';
      return;
    }

    $('lobby-view').classList.add('hidden');
    $('game-view').classList.remove('hidden');

    if (!$('tile-0')) {
      buildBoardSkeleton();
    }
    if (isOnlineMode()) {
      if (state.activePathways) engine.state.activePathways = state.activePathways.slice();
      if (state.speedMultiplier) {
        engine.speedMultiplier = state.speedMultiplier;
        $('btn-speed').innerHTML = ico('bolt') + ' ' + state.speedMultiplier + 'x';
        $('m-btn-speed').innerHTML = ico('bolt') + ' ' + state.speedMultiplier + 'x';
      }
    }

    // 音效与动画特效过渡检测
    if (state.rollingAnim && !uiState.lastRolling) {
      uiState.stepStreak = 0;
      G.SFX.dice();
    }
    uiState.lastRolling = !!state.rollingAnim;

    var posKey = state.players.map(function (p) { return p.pos; }).join(',');
    if (uiState.lastPosKey && uiState.lastPosKey !== posKey && state.phase === 'moving') {
      G.SFX.step(uiState.stepStreak++);
    }
    uiState.lastPosKey = posKey;

    // 触发最新的动作动画特效与专属提示音
    if (state.lastFx && state.lastFx.seq !== uiState.lastFxSeq) {
      uiState.lastFxSeq = state.lastFx.seq;
      triggerActionFx(state.lastFx);
    }

    // 高序列(<=3)自动增强 BGM 史诗张力
    G.SFX.setTension(state.players.some(function (p) { return p.currentSeq <= 3; }));

    if (state.phase === 'gameover' && uiState.lastPhase !== 'gameover') {
      G.SFX.victory();
      spawnSparks(28, ['#f8de9d', '#fde047', '#c084fc', '#fff']);
    }
    uiState.lastPhase = state.phase;

    if (state.currentPlayerIndex !== uiState.lastActivePlayerIdx) {
      uiState.lastActivePlayerIdx = state.currentPlayerIndex;
      uiState.inspectedPlayerId = null;
    }

    var curPlayer = state.players[state.currentPlayerIndex];
    var viewedPlayer = getViewedPlayer(state);

    // 顶栏信息
    var roomBadge = $('top-room-badge');
    if (roomBadge) {
      if (isOnlineMode() && G.Net.getRoom()) {
        roomBadge.classList.remove('hidden');
        roomBadge.textContent = '🌐 房号 ' + G.Net.getRoom().code;
      } else {
        roomBadge.classList.add('hidden');
      }
    }
    var deckLen = state.deckCount != null ? state.deckCount : (state.deck ? state.deck.length : 0);
    var discLen = state.discardCount != null ? state.discardCount : (state.discardPile ? state.discardPile.length : 0);
    $('top-turn-badge').textContent = '第 ' + state.turnNumber + ' 回合';
    $('top-deck-badge').textContent = '牌库 ' + deckLen + ' · 弃牌 ' + discLen;
    if (state.activePathways.length >= G.PATHWAYS.length) {
      $('top-pool-badge').textContent = '全22途径 · 九大源质';
    } else if (state.activePathways.length > 5) {
      var grpMap = {};
      state.activePathways.forEach(function (id) { if (G.PATHWAY_MAP[id]) grpMap[G.PATHWAY_MAP[id].group] = 1; });
      $('top-pool-badge').textContent = Object.keys(grpMap).length + '大源质 · ' + state.activePathways.length + '途径';
    } else {
      $('top-pool-badge').textContent = '途径：' + state.activePathways.map(function (id) {
        return G.PATHWAY_MAP[id].name;
      }).join(' / ');
    }
    $('center-mobile-meta').textContent = 'R' + state.turnNumber + ' · 牌' + deckLen;

    // 1. 渲染左栏：玩家列表 & 神之阶梯（以及 2.5D 席位对手卡 & 左下第一人称 HUD）
    renderPlayersPanel(state, curPlayer);
    renderFpRivals(state, curPlayer, viewedPlayer);
    renderFpSelfHud(state, curPlayer, viewedPlayer);
    var ladderTarget = (uiState.inspectedPlayerId != null && state.players[uiState.inspectedPlayerId])
      ? state.players[uiState.inspectedPlayerId]
      : viewedPlayer;
    renderAscensionLadder(ladderTarget);

    // 2. 渲染棋盘棋子与高亮
    renderBoardTokens(state, curPlayer);

    // 3. 渲染中央舞台（骰子 / 控骰 / 事件条）
    renderCenterArena(state, curPlayer);

    // 4. 渲染右栏：手牌 + 操作按钮 + 日志
    renderHandPane(state, curPlayer, viewedPlayer);
    renderBattleLogs(state);

    // 5. 交互弹窗或胜利结算弹窗
    if (state.phase === 'gameover') {
      uiState.staticModalOpen = false;
      renderVictoryModal(state);
    } else if (state.pendingPrompt) {
      var promptKey = state.pendingPrompt.promptId != null ? ('pid_' + state.pendingPrompt.promptId) : state.pendingPrompt;
      if (uiState.renderedPromptRef !== promptKey) {
        uiState.renderedPromptRef = promptKey;
        uiState.staticModalOpen = false;
        renderPromptModal(state.pendingPrompt);
      }
    } else {
      uiState.renderedPromptRef = null;
      if (!uiState.staticModalOpen) {
        hideModal();
      }
    }
  }

  function renderPlayersPanel(state, curPlayer) {
    var wrap = $('players-panel');
    wrap.innerHTML = '';

    for (var i = 0; i < state.players.length; i++) {
      (function (p) {
        var isCurrent = curPlayer && curPlayer.id === p.id;
        var card = document.createElement('div');
        card.className = 'player-card' + (isCurrent ? ' active-turn' : '');
        card.style.setProperty('--p-color', p.color);
        card.title = '点击在下方查看 ' + p.name + ' 的神之阶梯';

        var seqText = p.pathwayId
          ? (G.PATHWAY_MAP[p.pathwayId].symbol + ' ' + G.PATHWAY_MAP[p.pathwayId].name + ' · 序' + p.currentSeq + ' ' + G.PATHWAY_MAP[p.pathwayId].seqNames[p.currentSeq])
          : '🕯️ 凡人（待服食序列9）';

        var orbsHtml = '';
        for (var s = 0; s < p.maxSanity; s++) {
          orbsHtml += '<span class="sanity-orb' + (s >= p.sanity ? ' empty' : '') + '"></span>';
        }

        var badges = '';
        if (p.controlDice) badges += '<span class="s-badge ctrl">' + ico('dice') + '控骰</span>';
        if (p.shield) badges += '<span class="s-badge shield">' + ico('shield') + '护盾</span>';
        if (p.slowPenalty > 0) badges += '<span class="s-badge slow">' + ico('chain') + '-' + p.slowPenalty + '</span>';
        if (p.skipNextTurn) badges += '<span class="s-badge slow">' + ico('pause') + '休整</span>';
        if (p.switchCount > 0) badges += '<span class="s-badge sw">' + ico('switch') + '转' + p.switchCount + '</span>';

        var onlineTag = '';
        var showTakeover = false;
        if (isOnlineMode() && !p.isAI) {
          var isMeSeat = p.id === G.Net.getMySeatId();
          if (isMeSeat) {
            onlineTag = '<span class="me-tag">我</span>';
          } else {
            onlineTag = p.onlineConnected !== false
              ? '<span class="net-tag on">在线</span>'
              : '<span class="net-tag off">离线</span>';
            if (G.Net.isHost()) showTakeover = true;
          }
        }

        card.innerHTML =
          '<div class="player-row-top">' +
            '<div class="player-ident">' +
              '<span class="player-avatar-dot">' + G.ART.portrait(p.id) + '</span>' +
              '<span class="player-name">' + escapeHtml(p.name) + '</span>' +
              (p.isAI ? '<span class="ai-tag">AI</span>' : onlineTag) +
              (showTakeover ? '<button type="button" class="btn-takeover-ai" title="若该玩家掉线或离开，可切换为 AI 接管继续对局">转AI</button>' : '') +
            '</div>' +
            (isCurrent ? '<span class="turn-now-badge">行动中</span>' : '') +
          '</div>' +
          '<div class="player-seq-line">' +
            '<span>' + richHtml(seqText) + '</span>' +
            '<span class="player-hand-num">' + ico('cards') + p.hand.length + '</span>' +
          '</div>' +
          '<div class="player-stats-row">' +
            '<div class="sanity-orbs' + (p.sanity <= 1 ? ' critical' : '') + '">' +
              orbsHtml + '<span class="sanity-txt">' + p.sanity + '/' + p.maxSanity + '</span>' +
            '</div>' +
            '<div class="status-badges">' + badges + '</div>' +
          '</div>';

        var takeoverBtn = card.querySelector('.btn-takeover-ai');
        if (takeoverBtn) {
          takeoverBtn.addEventListener('click', function (ev) {
            ev.stopPropagation();
            G.SFX.click();
            G.Net.takeoverSeat(p.id).catch(function (err) {
              showBriefNotice('⚠️', '托管切换失败', err.message || '');
            });
          });
        }

        card.addEventListener('click', function () {
          uiState.inspectedPlayerId = p.id;
          renderAscensionLadder(p);
        });
        wrap.appendChild(card);
      })(state.players[i]);
    }
  }

  // ==================== 2.5D 第一视角：四边围坐对手二次元立绘席位（Style C） ====================

  function buildFpRivalCard(p, isCurrent, seatPos) {
    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'fp-rival-card seat-' + seatPos + (isCurrent ? ' active-turn' : '');
    card.style.setProperty('--p-color', p.color);
    card.title = '点击查看 ' + p.name + ' 的神之阶梯与状态';

    var seqShort = p.pathwayId
      ? (G.PATHWAY_MAP[p.pathwayId].name + ' · 序' + p.currentSeq)
      : '凡人';

    var orbsHtml = '';
    for (var s = 0; s < p.maxSanity; s++) {
      orbsHtml += '<span class="sanity-orb' + (s >= p.sanity ? ' empty' : '') + '"></span>';
    }

    var fanCount = Math.min(3, Math.max(0, p.hand.length));
    var miniCardsHtml = '';
    for (var c = 0; c < fanCount; c++) {
      miniCardsHtml += '<span class="fp-mini-card mc-' + c + '"></span>';
    }

    var statusHtml = '';
    if (p.controlDice) statusHtml += '<span class="fp-st-pill ctrl">控骰</span>';
    if (p.shield) statusHtml += '<span class="fp-st-pill shield">护盾</span>';
    if (p.slowPenalty > 0) statusHtml += '<span class="fp-st-pill slow">-' + p.slowPenalty + '</span>';
    if (p.skipNextTurn) statusHtml += '<span class="fp-st-pill slow">休整</span>';

    card.innerHTML =
      '<div class="fp-rival-frame">' +
        '<span class="fp-gem gem-top" aria-hidden="true"></span>' +
        '<span class="fp-gem gem-tl" aria-hidden="true"></span>' +
        '<span class="fp-gem gem-tr" aria-hidden="true"></span>' +
        '<div class="fp-rival-portrait">' + G.ART.portrait(p.id) + '</div>' +
        '<div class="fp-rival-caption">' +
          '<span class="fp-rival-name">' + escapeHtml(p.name) + (p.isAI ? '<em>AI</em>' : '') + '</span>' +
          '<span class="fp-rival-seq">' + escapeHtml(seqShort) + '</span>' +
        '</div>' +
        (isCurrent ? '<span class="fp-turn-chip">行动中</span>' : '') +
        (statusHtml ? '<div class="fp-rival-statuses">' + statusHtml + '</div>' : '') +
      '</div>' +
      '<div class="fp-rival-hand-fan" title="手牌数：' + p.hand.length + '">' +
        miniCardsHtml +
        '<span class="fp-hand-badge">' + p.hand.length + '</span>' +
      '</div>' +
      '<div class="fp-rival-sanity sanity-orbs' + (p.sanity <= 1 ? ' critical' : '') + '">' +
        orbsHtml +
      '</div>';

    card.addEventListener('click', function () {
      G.SFX.click();
      openPlayerInspectModal(p);
    });
    return card;
  }

  function renderFpRivals(state, curPlayer, viewedPlayer) {
    var seatTop = $('fp-seat-top');
    var seatLeft = $('fp-seat-left');
    var seatRight = $('fp-seat-right');
    if (!seatTop || !seatLeft || !seatRight) return;

    // 按当前视角玩家顺时针排布四边席位：南(你) -> 西(左) -> 北(上) -> 东(右)
    var players = state.players;
    var myIdx = viewedPlayer ? players.findIndex(function (p) { return p.id === viewedPlayer.id; }) : 0;
    if (myIdx < 0) myIdx = 0;

    var orderedRivals = [];
    for (var offset = 1; offset < players.length; offset++) {
      orderedRivals.push(players[(myIdx + offset) % players.length]);
    }

    var sig = (curPlayer ? curPlayer.id : -1) + '|' + orderedRivals.map(function (p) {
      return [p.id, p.name, p.pathwayId, p.currentSeq, p.sanity, p.hand.length, p.controlDice ? 1 : 0, p.shield ? 1 : 0, p.slowPenalty, p.skipNextTurn ? 1 : 0].join(':');
    }).join(',');
    if (sig === uiState.lastRivalsSig) return;
    uiState.lastRivalsSig = sig;

    seatTop.innerHTML = '';
    seatLeft.innerHTML = '';
    seatRight.innerHTML = '';

    var assignments = [];
    if (orderedRivals.length === 1) {
      assignments = [{ el: seatTop, pos: 'top', p: orderedRivals[0] }];
    } else if (orderedRivals.length === 2) {
      assignments = [
        { el: seatLeft, pos: 'left', p: orderedRivals[0] },
        { el: seatRight, pos: 'right', p: orderedRivals[1] }
      ];
    } else if (orderedRivals.length >= 3) {
      assignments = [
        { el: seatLeft, pos: 'left', p: orderedRivals[0] },
        { el: seatTop, pos: 'top', p: orderedRivals[1] },
        { el: seatRight, pos: 'right', p: orderedRivals[2] }
      ];
    }

    for (var i = 0; i < assignments.length; i++) {
      var a = assignments[i];
      var isCurrent = !!(curPlayer && curPlayer.id === a.p.id);
      a.el.appendChild(buildFpRivalCard(a.p, isCurrent, a.pos));
    }
  }

  function openPlayerInspectModal(player) {
    if (!player || getActiveState().pendingPrompt) return;
    uiState.staticModalOpen = true;
    var pInfo = player.pathwayId ? G.PATHWAY_MAP[player.pathwayId] : null;
    var seqDesc = pInfo
      ? (pInfo.symbol + ' ' + pInfo.name + '途径 · 当前序列' + player.currentSeq + '「' + pInfo.seqNames[player.currentSeq] + '」')
      : '凡人（尚未服食序列9）';
    showModal({
      title: player.avatar + ' ' + player.name + ' 的神之阶梯',
      desc: seqDesc + ' ｜ 理智 ' + player.sanity + '/' + player.maxSanity + ' ｜ 手牌 ' + player.hand.length + ' 张 ｜ 转途 ' + player.switchCount + ' 次',
      closable: true
    });
    var grid = document.createElement('div');
    grid.className = 'ladder-grid';
    grid.style.gap = '7px';
    var historyBySeq = {};
    for (var h = 0; h < player.ascensionHistory.length; h++) {
      historyBySeq[player.ascensionHistory[h].seq] = player.ascensionHistory[h];
    }
    for (var seq = 9; seq >= 0; seq--) {
      var hist = historyBySeq[seq];
      var node = document.createElement('div');
      var cls = 'ladder-node';
      if (player.currentSeq <= seq) cls += ' done';
      if (hist && hist.switched) cls += ' switched';
      if (player.currentSeq === seq) cls += ' current';
      if ((player.currentSeq - 1) === seq) cls += ' next-target';
      if (seq === 0) cls += ' god-slot';
      node.className = cls;
      node.style.padding = '8px 4px';
      var displayName = hist ? hist.seqName : (pInfo ? pInfo.seqNames[seq] : (seq === 0 ? '真神' : '待定'));
      node.innerHTML =
        '<span class="ln-seq">' + (seq === 0 ? (ico('crown') + '0') : ('序' + seq)) + (hist && hist.switched ? ico('switch') : '') + '</span>' +
        '<span class="ln-name" style="display:block;font-size:11px;margin-top:2px;">' + escapeHtml(displayName) + '</span>';
      grid.appendChild(node);
    }
    $('modal-body').appendChild(grid);
  }

  // ==================== 2.5D 第一视角左下角：个人磨砂玻璃状态栏 ====================

  function renderFpSelfHud(state, curPlayer, viewedPlayer) {
    var host = $('fp-self-hud');
    if (!host || !viewedPlayer) return;

    var isCurrent = !!(curPlayer && curPlayer.id === viewedPlayer.id);
    var selfSig = [
      viewedPlayer.id, viewedPlayer.name, viewedPlayer.pathwayId, viewedPlayer.currentSeq,
      viewedPlayer.sanity, viewedPlayer.hand.length, viewedPlayer.ascensionHistory.length,
      viewedPlayer.controlDice ? 1 : 0, viewedPlayer.shield ? 1 : 0, viewedPlayer.slowPenalty,
      isCurrent ? 1 : 0
    ].join(':');
    if (selfSig === uiState.lastSelfSig) return;
    uiState.lastSelfSig = selfSig;
    var pInfo = viewedPlayer.pathwayId ? G.PATHWAY_MAP[viewedPlayer.pathwayId] : null;
    var seqLabel = pInfo
      ? (pInfo.name + ' · 序' + viewedPlayer.currentSeq + ' ' + pInfo.seqNames[viewedPlayer.currentSeq])
      : '凡人 · 待服食序9';

    var orbsHtml = '';
    for (var s = 0; s < viewedPlayer.maxSanity; s++) {
      orbsHtml += '<span class="sanity-orb' + (s >= viewedPlayer.sanity ? ' empty' : '') + '"></span>';
    }

    var historyBySeq = {};
    for (var h = 0; h < viewedPlayer.ascensionHistory.length; h++) {
      historyBySeq[viewedPlayer.ascensionHistory[h].seq] = viewedPlayer.ascensionHistory[h];
    }

    // 计算 9->0 发光进度条百分比
    var doneSteps = viewedPlayer.currentSeq >= 10 ? 0 : (10 - viewedPlayer.currentSeq);
    var pct = Math.min(100, Math.max(0, Math.round((doneSteps / 10) * 100)));

    var ticksHtml = '';
    for (var seq = 9; seq >= 0; seq--) {
      var hist = historyBySeq[seq];
      var isDone = viewedPlayer.currentSeq <= seq;
      var isCur = viewedPlayer.currentSeq === seq;
      var isNext = (viewedPlayer.currentSeq - 1) === seq;
      var nName = hist ? hist.seqName : (pInfo ? pInfo.seqNames[seq] : (seq === 0 ? '真神' : '待定'));
      var tCls = 'fp-seq-tick';
      if (isDone) tCls += ' done';
      if (hist && hist.switched) tCls += ' switched';
      if (isCur) tCls += ' current';
      if (isNext) tCls += ' next';
      ticksHtml += '<span class="' + tCls + '" title="序列' + seq + '：' + escapeHtml(nName) + '">' + seq + '</span>';
    }

    var nextHint = '';
    if (viewedPlayer.currentSeq === 10) {
      nextHint = '需序9';
    } else if (viewedPlayer.currentSeq > 0) {
      var nS = viewedPlayer.currentSeq - 1;
      nextHint = '下阶: 序' + nS + ' ' + (pInfo ? pInfo.seqNames[nS] : '');
    } else {
      nextHint = '👑 真神';
    }

    var badges = '';
    if (viewedPlayer.controlDice) badges += '<span class="fp-st-pill ctrl">' + ico('dice') + '控骰</span>';
    if (viewedPlayer.shield) badges += '<span class="fp-st-pill shield">' + ico('shield') + '护盾</span>';
    if (viewedPlayer.slowPenalty > 0) badges += '<span class="fp-st-pill slow">' + ico('chain') + '-' + viewedPlayer.slowPenalty + '</span>';

    host.className = 'fp-self-hud' + (isCurrent ? ' active-turn' : '');
    host.style.setProperty('--p-color', viewedPlayer.color);
    host.innerHTML =
      '<button type="button" class="fp-self-avatar-btn" title="点击查看详细神之阶梯">' +
        '<span class="fp-self-avatar-ring">' + G.ART.portrait(viewedPlayer.id) + '</span>' +
      '</button>' +
      '<div class="fp-self-capsule">' +
        '<div class="fp-self-top">' +
          '<span class="fp-self-name">' + escapeHtml(viewedPlayer.name) + '</span>' +
          '<span class="fp-self-seq">' + escapeHtml(seqLabel) + '</span>' +
          '<span class="fp-self-need">' + richHtml(nextHint) + '</span>' +
        '</div>' +
        '<div class="fp-self-mid">' +
          '<div class="sanity-orbs' + (viewedPlayer.sanity <= 1 ? ' critical' : '') + '">' +
            orbsHtml + '<span class="sanity-txt">' + viewedPlayer.sanity + '/' + viewedPlayer.maxSanity + '</span>' +
          '</div>' +
          '<div class="fp-self-badges">' + badges + '<span class="fp-self-hand-pill' + (viewedPlayer.hand.length > 8 ? ' over' : '') + '">' + ico('cards') + ' ' + viewedPlayer.hand.length + '/8</span></div>' +
        '</div>' +
        '<div class="fp-seq-timeline" title="点击查看完整神之阶梯">' +
          '<div class="fp-seq-track"><span class="fp-seq-fill" style="width:' + pct + '%"></span></div>' +
          '<div class="fp-seq-ticks"><span class="fp-seq-prefix">SEQ</span>' + ticksHtml + '</div>' +
        '</div>' +
      '</div>';

    host.querySelector('.fp-self-avatar-btn').addEventListener('click', function () {
      G.SFX.click();
      openPlayerInspectModal(viewedPlayer);
    });
    host.querySelector('.fp-seq-timeline').addEventListener('click', function () {
      G.SFX.click();
      openPlayerInspectModal(viewedPlayer);
    });
  }

  function renderAscensionLadder(player) {
    if (!player) return;
    var tag = $('ladder-owner-tag');
    var grid = $('ladder-grid');
    var tip = $('ladder-switch-tip');

    var pInfo = player.pathwayId ? G.PATHWAY_MAP[player.pathwayId] : null;
    tag.innerHTML = richHtml(player.avatar + ' ' + player.name + (pInfo ? (' · ' + pInfo.name) : ''));

    var historyBySeq = {};
    for (var h = 0; h < player.ascensionHistory.length; h++) {
      historyBySeq[player.ascensionHistory[h].seq] = player.ascensionHistory[h];
    }

    grid.innerHTML = '';
    for (var seq = 9; seq >= 0; seq--) {
      var node = document.createElement('div');
      var hist = historyBySeq[seq];
      var isDone = player.currentSeq <= seq;
      var isCur = player.currentSeq === seq;
      var isNext = (player.currentSeq - 1) === seq;

      var cls = 'ladder-node';
      if (isDone) cls += ' done';
      if (hist && hist.switched) cls += ' switched';
      if (isCur) cls += ' current';
      if (isNext) cls += ' next-target';
      if (seq === 0) cls += ' god-slot';
      node.className = cls;

      var displayName = hist
        ? hist.seqName
        : (pInfo ? pInfo.seqNames[seq] : (seq === 0 ? '真神' : (seq <= 4 ? '高阶' : '待定')));

      var titleHint = hist
        ? ('已晋升：' + G.PATHWAY_MAP[hist.pathwayId].name + ' · 序列' + seq + ' ' + hist.seqName + (hist.switched ? '（相邻转途）' : ''))
        : ('序列' + seq + '：' + displayName);
      node.title = titleHint;

      node.innerHTML =
        '<span class="ln-seq">' + (seq === 0 ? (ico('crown') + '0') : ('序' + seq)) + (hist && hist.switched ? ico('switch') : '') + '</span>' +
        '<span class="ln-name">' + escapeHtml(displayName) + '</span>';
      grid.appendChild(node);
    }

    if (player.currentSeq === 10) {
      tip.textContent = '服食任意活跃途径「序列9」开启神之阶梯';
    } else if (player.currentSeq > 0) {
      var nextS = player.currentSeq - 1;
      var swCost = G.getSwitchSanityCost(nextS);
      tip.textContent = '下一阶 序' + nextS + ' · 同源相邻转途需消耗 ' + swCost + ' 点理智';
    } else {
      tip.innerHTML = ico('crown') + ' 已成就序列0真神！';
    }
  }

  function renderBoardTokens(state, curPlayer) {
    for (var i = 0; i < G.BOARD_TILES.length; i++) {
      var tileEl = $('tile-' + i);
      var tokWrap = $('tile-tokens-' + i);
      if (!tileEl || !tokWrap) continue;
      tileEl.classList.toggle('active-tile', !!(curPlayer && curPlayer.pos === i));
      tokWrap.innerHTML = '';
    }

    for (var pIdx = 0; pIdx < state.players.length; pIdx++) {
      var p = state.players[pIdx];
      var host = $('tile-tokens-' + p.pos);
      if (!host) continue;
      var tok = document.createElement('span');
      tok.className = 'board-token' + (curPlayer && curPlayer.id === p.id ? ' is-current' : '');
      tok.style.setProperty('--tk-color', p.color);
      tok.title = p.name;
      tok.innerHTML = G.ART.pawn(p.color, p.id);
      host.appendChild(tok);
    }
  }

  function renderCenterArena(state, curPlayer) {
    if (!curPlayer) return;

    var seqBadge = curPlayer.pathwayId
      ? ('序' + curPlayer.currentSeq + ' ' + G.PATHWAY_MAP[curPlayer.pathwayId].seqNames[curPlayer.currentSeq])
      : '凡人';
    $('center-turn-pill').innerHTML = richHtml(curPlayer.avatar + ' ' + curPlayer.name + '（' + seqBadge + '）');

    var faceVal = state.lastDice ? state.lastDice.value : 1;
    renderDiceFace(faceVal, state.rollingAnim);

    // 清晰展示最近一次掷骰结果徽章（谁掷出了几点）
    var dicePill = $('dice-result-pill');
    if (dicePill) {
      if (state.lastDice) {
        dicePill.classList.remove('hidden');
        dicePill.classList.toggle('is-rolling', !!state.rollingAnim);
        dicePill.style.setProperty('--dp-color', state.lastDice.playerColor || '#f8de9d');
        if (state.rollingAnim) {
          dicePill.innerHTML = '<span class="dp-who">' + escapeHtml(state.lastDice.playerName || '') + '</span><span class="dp-val">掷骰中…</span>';
        } else {
          dicePill.innerHTML =
            '<span class="dp-who">' + escapeHtml(state.lastDice.playerName || '') + '</span>' +
            '<span class="dp-val">' + (state.lastDice.controlled ? '控骰 ' : '') + state.lastDice.value + ' 点</span>';
        }
      } else {
        dicePill.classList.add('hidden');
      }
    }

    var rollBtn = $('btn-roll-dice');
    var rollLbl = $('btn-roll-label');
    var rollFpBtn = $('btn-roll-dice-fp');
    var rollFpLbl = $('btn-roll-fp-label');
    var rollFpSub = $('btn-roll-fp-sub');
    var diceCubeEl = $('dice-cube');
    var phaseHint = $('center-phase-hint');
    var ctrlBar = $('control-dice-bar');

    var isMyTurnNow = isMyOnlineTurn(state, curPlayer);
    var canRollNow = isMyTurnNow && state.phase === 'pre_roll' && !state.pendingPrompt && !state.waitingPrompt;

    rollBtn.disabled = !canRollNow;
    if (rollFpBtn) {
      rollFpBtn.disabled = !canRollNow;
      rollFpBtn.classList.toggle('can-roll', canRollNow);
    }
    if (diceCubeEl) {
      diceCubeEl.classList.toggle('can-roll', canRollNow);
    }
    if (state.waitingPrompt) {
      rollLbl.innerHTML = ico('scales') + ' 等待对手抉择';
      if (rollFpLbl) rollFpLbl.innerHTML = ico('scales') + ' 等待抉择';
      if (rollFpSub) rollFpSub.textContent = state.waitingPrompt.playerName;
      phaseHint.textContent = '⏳ ' + state.waitingPrompt.playerName + ' 正在「' + state.waitingPrompt.title + '」中抉择…';
    } else if (curPlayer.isAI) {
      rollLbl.innerHTML = ico('hourglass') + ' AI 思考行动中';
      if (rollFpLbl) rollFpLbl.innerHTML = ico('hourglass') + ' AI 行动';
      if (rollFpSub) rollFpSub.textContent = curPlayer.name;
      phaseHint.textContent = curPlayer.name + ' 正在推演命运轨迹…';
    } else if (isOnlineMode() && !isMyTurnNow) {
      rollLbl.innerHTML = ico('hourglass') + ' 等待 ' + escapeHtml(curPlayer.name);
      if (rollFpLbl) rollFpLbl.innerHTML = ico('hourglass') + ' 等待对手';
      if (rollFpSub) rollFpSub.textContent = curPlayer.name;
      phaseHint.textContent = '当前轮到 ' + curPlayer.name + ' 行动，请稍候…';
    } else if (state.phase === 'pre_roll') {
      rollLbl.innerHTML = ico('dice') + ' 掷骰前进';
      if (rollFpLbl) rollFpLbl.innerHTML = curPlayer.controlDice ? (ico('target') + ' 控骰/掷骰') : (ico('dice') + ' 掷骰');
      if (rollFpSub) rollFpSub.textContent = curPlayer.controlDice ? '可选1~6点' : '点击前进';
      phaseHint.textContent = curPlayer.controlDice
        ? '可随机掷骰，或点击下方 1~6 发动「命运控骰」！'
        : '掷骰前可先点击手牌服食晋升、发动奇物或熔炼';
    } else if (state.phase === 'moving') {
      rollLbl.innerHTML = ico('step') + ' 棋子移动中';
      if (rollFpLbl) rollFpLbl.innerHTML = ico('step') + ' 移动中';
      if (rollFpSub) rollFpSub.textContent = '穿梭灵界';
      phaseHint.textContent = '穿越灵界与雾气中…';
    } else if (state.phase === 'resolving') {
      rollLbl.innerHTML = ico('scales') + ' 抉择结算中';
      if (rollFpLbl) rollFpLbl.innerHTML = ico('scales') + ' 抉择中';
      if (rollFpSub) rollFpSub.textContent = '请完成弹窗';
      phaseHint.textContent = '请在弹窗中完成神秘学抉择';
    } else if (state.phase === 'post_roll') {
      rollLbl.textContent = '✔ 本回合已掷骰';
      if (rollFpLbl) rollFpLbl.textContent = '✔ 已掷骰';
      if (rollFpSub) rollFpSub.textContent = '可继续晋升';
      phaseHint.textContent = '可继续晋升/使用奇物/熔炼，随后点击「结束回合」';
    }

    // 命运控骰面板（仅人类且轮到掷骰且有控骰标记时展开）
    ctrlBar.classList.toggle('hidden', !(canRollNow && curPlayer.controlDice));

    // 最新事件播报条（内容更新时高亮闪烁提示，不漏看 AI 操作）
    var banner = $('event-banner');
    banner.className = 'event-banner' + (state.lastEvent && state.lastEvent.tone ? ' tone-' + state.lastEvent.tone : '');
    if (state.lastEvent) {
      $('event-banner-icon').innerHTML = richHtml(state.lastEvent.icon || '🌫️');
      $('event-banner-title').innerHTML = richHtml(state.lastEvent.title || '');
      $('event-banner-desc').innerHTML = richHtml(state.lastEvent.desc || '');
      if (state.lastEvent.seq && state.lastEvent.seq !== uiState.lastEventSeq) {
        uiState.lastEventSeq = state.lastEvent.seq;
        banner.classList.remove('banner-flash');
        void banner.offsetWidth;
        banner.classList.add('banner-flash');
      }
    }
  }

  function renderHandPane(state, curPlayer, viewedPlayer) {
    if (!viewedPlayer) return;

    var isOwnerActing = canPlayerActInUi(state, viewedPlayer);
    $('hand-owner-title').innerHTML = ico('cards') + ' ' + escapeHtml(viewedPlayer.name) + '的手牌';
    var countPill = $('hand-count-pill');
    countPill.textContent = viewedPlayer.hand.length + ' / 8';
    countPill.classList.toggle('over', viewedPlayer.hand.length > 8);

    // 下一阶需求提示
    var nextNeedEl = $('hand-next-need');
    if (viewedPlayer.currentSeq === 10) {
      nextNeedEl.textContent = '下一阶：任意序列9';
    } else if (viewedPlayer.currentSeq > 0) {
      var nSeq = viewedPlayer.currentSeq - 1;
      var pw = G.PATHWAY_MAP[viewedPlayer.pathwayId];
      nextNeedEl.textContent = '需：序' + nSeq + ' ' + pw.seqNames[nSeq];
    } else {
      nextNeedEl.innerHTML = ico('crown') + ' 真神';
    }

    // 渲染每张塔罗手牌（加入签名缓存，避免棋子每步移动时重置悬停与动画）
    var grid = $('hand-cards-grid');
    var handSig = [
      viewedPlayer.id, viewedPlayer.pathwayId, viewedPlayer.currentSeq, viewedPlayer.sanity,
      isOwnerActing ? 1 : 0,
      viewedPlayer.hand.map(function (c) { return c.uid + (c._fresh ? '!' : ''); }).join(',')
    ].join('|');

    if (handSig !== uiState.lastHandSig) {
      uiState.lastHandSig = handSig;
      grid.innerHTML = '';

      if (viewedPlayer.hand.length === 0) {
        grid.innerHTML = '<div class="hand-empty-tip" style="grid-column:1/-1;text-align:center;color:var(--text-muted);font-size:12px;padding:18px 0;">当前暂无手牌，掷骰探索地图获取非凡特性吧！</div>';
      } else {
        var n = viewedPlayer.hand.length;
        var mid = (n - 1) / 2;
        var maxDeg = n <= 3 ? 5 : (n <= 5 ? 9 : 12);
        for (var i = 0; i < n; i++) {
          var slot = document.createElement('div');
          slot.className = 'hand-card-slot';
          var cardEl = createTarotCardEl(viewedPlayer.hand[i], viewedPlayer, isOwnerActing);
          var rel = mid > 0 ? ((i - mid) / mid) : 0; // -1 .. +1
          var deg = (rel * maxDeg).toFixed(2);
          var archY = Math.round(rel * rel * (n <= 3 ? 6 : 16));
          slot.style.setProperty('--fan-deg', deg + 'deg');
          slot.style.setProperty('--fan-y', archY + 'px');
          slot.style.setProperty('--fan-z', String(10 + i));
          if (cardEl.classList.contains('full-frame-card')) slot.classList.add('is-full-frame');
          if (cardEl.classList.contains('promotable')) slot.classList.add('is-promotable');
          if (cardEl.classList.contains('promotable-switch')) slot.classList.add('is-switch');
          slot.appendChild(cardEl);
          grid.appendChild(slot);
        }
      }
    }

    // 灰雾熔炼 & 结束回合按钮
    var smeltBtn = $('btn-smelt');
    var smeltCost = engine.getSmeltCost(viewedPlayer);
    $('btn-smelt-cost').textContent = viewedPlayer.smeltedThisTurn ? '本回合已用' : (smeltCost + '换1 定向凝聚');
    smeltBtn.disabled = !(isOwnerActing && engine.canSmelt(viewedPlayer, false));

    var endBtn = $('btn-end-turn');
    var canEnd = isMyOnlineTurn(state, viewedPlayer) && state.phase === 'post_roll' && !state.pendingPrompt && !state.waitingPrompt;
    endBtn.disabled = !canEnd;
    $('btn-end-sub').textContent = canEnd
      ? (viewedPlayer.hand.length > 8 ? '需先弃至8张' : '轮到下一位')
      : (curPlayer && curPlayer.id !== viewedPlayer.id ? ('等待 ' + curPlayer.name) : '请先掷骰前进');
  }

  function createTarotCardEl(card, owner, canAct, customClickHandler, isSelectedPick) {
    var el = document.createElement('button');
    el.type = 'button';

    var promoCheck = engine.canCardPromote(owner, card);
    var classes = ['tarot-card', 'kind-' + card.kind];
    var frameVariant = 'normal';
    var isFullFrame = !!(G.ASSETS && G.ASSETS.isFullFrameCard(card));
    var ctaHtml = '';
    var clickable = false;

    if (customClickHandler) {
      clickable = true;
      classes.push('clickable');
      if (isSelectedPick) {
        classes.push('selected-pick');
        frameVariant = 'gold';
      }
    } else if (promoCheck.ok) {
      if (promoCheck.isSwitch) {
        classes.push('promotable-switch');
        frameVariant = 'switch';
        ctaHtml = '<div class="tc-cta switch">' + ico('switch') + ' 相邻转途 (-' + promoCheck.switchCost + '理智)</div>';
      } else {
        classes.push('promotable');
        frameVariant = 'gold';
        ctaHtml = '<div class="tc-cta gold">' + ico('sparkle') + ' 点击服食晋升</div>';
      }
      if (canAct) {
        clickable = true;
        classes.push('clickable');
      }
    } else if (promoCheck.blockedBySanity) {
      classes.push('sanity-blocked');
      ctaHtml = '<div class="tc-cta blocked">' + ico('brain') + ' 理智不足(需' + promoCheck.switchCost + '理智转途)</div>';
      clickable = true;
      classes.push('clickable');
    } else if (card.kind === 'relic') {
      ctaHtml = '<div class="tc-cta relic">' + (canAct ? (ico('bolt') + ' 点击发动奇物') : '奇物指令牌') + '</div>';
      if (canAct) {
        clickable = true;
        classes.push('clickable');
      }
    } else if (card.kind === 'seq') {
      var label = '待用 / 可熔炼';
      if (owner.pathwayId && card.pathwayId === owner.pathwayId) {
        label = card.seq < owner.currentSeq ? '本途径未来阶位' : '已越过 · 适合熔炼';
      } else if (owner.pathwayId && G.areAdjacentPathways(owner.pathwayId, card.pathwayId)) {
        label = card.seq < owner.currentSeq ? '相邻途径 · 后续可转' : '已越过 · 适合熔炼';
      } else if (owner.pathwayId) {
        label = '非相邻 · 适合熔炼';
      }
      ctaHtml = '<div class="tc-cta muted">' + label + '</div>';
    } else {
      ctaHtml = '<div class="tc-cta muted">万能补位 · ' + escapeHtml(card.sub || '') + '</div>';
    }

    if (card._fresh) {
      classes.push('card-fresh');
      card._fresh = false;
    }

    var frameHtml = (!isFullFrame && G.ART.cardFrameOverlay) ? G.ART.cardFrameOverlay(frameVariant) : '';
    if (frameHtml) classes.push('has-ext-frame');
    if (isFullFrame) classes.push('full-frame-card');

    el.className = classes.join(' ');

    var topLeft = '';
    var topRight = '';
    var subDesc = '';

    if (card.kind === 'seq') {
      topLeft = '<span class="tc-pathway" style="color:' + (card.accent || '#f8de9d') + '">' + richHtml(card.symbol + ' ' + card.pathwayName) + '</span>';
      topRight = '<span class="tc-seq-pill">序' + card.seq + '</span>';
      subDesc = G.SEFIROT_GROUPS[G.PATHWAY_MAP[card.pathwayId].group].sefirah + '源质';
    } else if (card.kind === 'wild') {
      topLeft = '<span class="tc-pathway" style="color:#6ee7b7">' + richHtml(card.symbol + ' 通用特性') + '</span>';
      topRight = '<span class="tc-seq-pill">' + escapeHtml(card.sub) + '</span>';
      subDesc = '可替代本途或相邻途径魔药';
    } else {
      topLeft = '<span class="tc-pathway" style="color:#fde68a">' + richHtml(card.symbol + ' 神秘奇物') + '</span>';
      topRight = '<span class="tc-seq-pill">主动</span>';
      subDesc = card.desc;
    }

    if (isFullFrame) {
      el.innerHTML =
        '<div class="tc-art-frame tc-art-full">' +
          G.ART.cardArt(card) +
        '</div>' +
        (customClickHandler ? '' : ctaHtml);
    } else {
      el.innerHTML =
        frameHtml +
        '<div class="tc-art-frame">' +
          G.ART.cardArt(card) +
          '<div class="tc-top-badge">' + topLeft + topRight + '</div>' +
        '</div>' +
        '<div class="tc-plaque">' +
          '<div class="tc-name">' + escapeHtml(card.title) + '</div>' +
          '<div class="tc-sub">' + escapeHtml(subDesc) + '</div>' +
        '</div>' +
        (customClickHandler ? '' : ctaHtml);
    }

    if (clickable) {
      el.addEventListener('click', function () {
        if (customClickHandler) {
          G.SFX.click();
          customClickHandler(card);
          return;
        }
        if (promoCheck.blockedBySanity) {
          G.SFX.bad();
          showBriefNotice('🧠', '理智不足，无法跨途', '转入相邻途径【' + card.pathwayName + '】需要 ' + promoCheck.switchCost + ' 点理智，请先前往教堂、起点或使用安魂圣歌恢复理智！');
          return;
        }
        if (promoCheck.ok && canAct) {
          if (isOnlineMode()) {
            G.Net.sendAction('promoteWithCard', { cardUid: card.uid });
          } else {
            engine.promoteWithCard(owner.id, card.uid);
          }
          return;
        }
        if (card.kind === 'relic' && canAct) {
          G.SFX.click();
          if (isOnlineMode()) {
            G.Net.sendAction('useRelicCard', { cardUid: card.uid });
          } else {
            engine.useRelicCard(owner.id, card.uid);
          }
        }
      });
    }

    return el;
  }

  // ==================== 全局操作视觉特效 & 音画同步 ====================

  function spawnSparks(count, palette) {
    var host = $('fx-particles');
    if (!host) return;
    host.innerHTML = '';
    var colors = palette || ['#f8de9d', '#c084fc', '#fbbf24'];
    for (var i = 0; i < count; i++) {
      var sp = document.createElement('span');
      sp.className = 'fx-spark';
      var angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      var dist = 95 + Math.random() * 145;
      sp.style.setProperty('--dx', Math.round(Math.cos(angle) * dist) + 'px');
      sp.style.setProperty('--dy', Math.round(Math.sin(angle) * dist) + 'px');
      sp.style.setProperty('--sp-color', colors[i % colors.length]);
      host.appendChild(sp);
    }
    setTimeout(function () { if (host) host.innerHTML = ''; }, 900);
  }

  function flashVignette(colorClass, shake) {
    var vig = $('fx-vignette');
    if (vig) {
      vig.className = 'fx-vignette ' + colorClass;
      if (uiState.vignetteTimer) clearTimeout(uiState.vignetteTimer);
      uiState.vignetteTimer = setTimeout(function () {
        vig.className = 'fx-vignette';
      }, 650);
    }
    if (shake) {
      var gv = $('game-view');
      if (gv) {
        gv.classList.remove('screen-shake');
        void gv.offsetWidth;
        gv.classList.add('screen-shake');
      }
    }
  }

  function triggerVfxBurst(fxKey) {
    if (!G.ASSETS || !G.ASSETS.useVfx || !uiState.vfxLoaded[fxKey]) return;
    var burst = $('fx-burst');
    if (!burst) return;
    var url = G.ASSETS.getVfxUrl(fxKey);
    if (!url) return;
    burst.style.backgroundImage = toCssUrl(url);
    burst.className = 'fx-burst fx-burst-' + fxKey;
    void burst.offsetWidth;
    if (uiState.burstTimer) clearTimeout(uiState.burstTimer);
    uiState.burstTimer = setTimeout(function () {
      burst.className = 'fx-burst hidden';
    }, Math.round(1150 / Math.max(1, engine.speedMultiplier * 0.75)));
  }

  function triggerActionFx(fx) {
    if (!fx) return;
    var toast = $('fx-toast');
    var titleEl = $('fx-toast-title');
    var subEl = $('fx-toast-sub');
    if (!toast) return;

    // 按操作类型播放最契合的专属音效 + 粒子 + VFX贴图 + 边缘光效
    var t = fx.type;
    if (t === 'draw') {
      G.SFX.draw();
    } else if (t === 'steal') {
      G.SFX.steal();
      flashVignette('purple', false);
      triggerVfxBurst('steal');
      spawnSparks(12, ['#fb923c', '#c084fc', '#f8de9d']);
    } else if (t === 'boost') {
      G.SFX.boost();
      flashVignette('purple', false);
      triggerVfxBurst('boost');
      spawnSparks(12, ['#38bdf8', '#c084fc', '#e0f2fe']);
    } else if (t === 'control') {
      G.SFX.controlDice();
      flashVignette('purple', false);
      spawnSparks(14, ['#c084fc', '#f8de9d', '#fff']);
    } else if (t === 'heal') {
      G.SFX.heal();
      flashVignette('gold', false);
      spawnSparks(12, ['#34d399', '#fef3c7', '#fff']);
    } else if (t === 'smelt') {
      G.SFX.smelt();
      flashVignette('gold', false);
      triggerVfxBurst('smelt');
      spawnSparks(16, ['#f8de9d', '#fbbf24', '#c084fc']);
    } else if (t === 'promote') {
      G.SFX.promote();
      flashVignette('gold', false);
      triggerVfxBurst('promote');
      spawnSparks(20, ['#f8de9d', '#fde047', '#fff']);
    } else if (t === 'switch') {
      G.SFX.switchPath();
      flashVignette('purple', false);
      triggerVfxBurst('switch');
      spawnSparks(22, ['#c084fc', '#a855f7', '#f8de9d']);
    } else if (t === 'event') {
      G.SFX.event();
      flashVignette('purple', false);
    } else if (t === 'bad' || t === 'madness') {
      G.SFX.bad();
      flashVignette('crimson', true);
    }

    // 重新触发弹窗动画，清晰展示当前操作
    toast.className = 'fx-toast fx-' + t;
    titleEl.innerHTML = richHtml(fx.title || '');
    subEl.innerHTML = richHtml(fx.sub || '');
    subEl.classList.toggle('hidden', !fx.sub);
    void toast.offsetWidth;

    if (uiState.fxTimer) clearTimeout(uiState.fxTimer);
    var duration = (t === 'promote' || t === 'switch' || t === 'madness' || t === 'event' || t === 'steal') ? 2450 : 1850;
    uiState.fxTimer = setTimeout(function () {
      toast.classList.add('hidden');
    }, Math.round(duration / Math.max(1, engine.speedMultiplier * 0.78)));
  }

  function renderBattleLogs(state) {
    var preview = $('log-mini-preview');
    var badge = $('log-mini-badge');
    var bar = $('log-mini-bar');
    var latest = state.logs[0];

    if (preview) {
      preview.innerHTML = latest ? richHtml('[R' + latest.turn + '] ' + latest.text) : '等待第五纪序幕拉开…';
    }
    if (badge) {
      badge.textContent = '记录 ' + state.logs.length + ' ⤢';
    }
    if (latest && latest.id !== uiState.lastLogId) {
      uiState.lastLogId = latest.id;
      if (bar) {
        bar.classList.remove('has-new');
        void bar.offsetWidth;
        bar.classList.add('has-new');
      }
    }
  }

  function openLogModal() {
    var st = getActiveState();
    if (st.pendingPrompt) return;
    uiState.staticModalOpen = true;
    var logs = st.logs || [];
    showModal({
      title: '📜 神秘学对局完整记录（共 ' + logs.length + ' 条）',
      desc: '按最新时间倒序排列，记录每一回合的掷骰、事件、偷牌、理智变化与晋升历程。',
      closable: true,
      wide: true
    });
    var list = document.createElement('div');
    list.className = 'battle-log-list';
    if (logs.length === 0) {
      list.innerHTML = '<div class="log-item">暂无对局记录</div>';
    } else {
      for (var i = 0; i < logs.length; i++) {
        var item = logs[i];
        var div = document.createElement('div');
        div.className = 'log-item ' + (item.tone || 'normal');
        div.innerHTML = '<span class="log-turn-tag">[回合' + item.turn + ']</span>' + richHtml(item.text);
        list.appendChild(div);
      }
    }
    $('modal-body').appendChild(list);
  }

  // ==================== 模态框渲染（交互抉择 / 熔炼 / 图鉴 / 规则 / 胜利） ====================

  function showModal(opts) {
    var overlay = $('modal-overlay');
    var box = $('modal-box');
    box.className = 'modal-box ornate-panel' + (opts.wide ? ' wide' : '');
    $('modal-title').innerHTML = richHtml(opts.title || '');
    $('modal-desc').innerHTML = richHtml(opts.desc || '');
    $('modal-desc').classList.toggle('hidden', !opts.desc);
    $('modal-close-btn').classList.toggle('hidden', !opts.closable);
    $('modal-body').innerHTML = '';
    $('modal-footer').innerHTML = '';
    overlay.classList.remove('hidden');
  }

  function hideModal() {
    $('modal-overlay').classList.add('hidden');
    uiState.staticModalOpen = false;
  }

  function resolveActivePrompt(val) {
    if (isOnlineMode()) {
      G.Net.sendAction('resolvePrompt', { value: val });
    } else {
      engine.resolvePrompt(val);
    }
  }

  function renderPromptModal(prompt) {
    var st = getActiveState();
    var owner = (st.players && st.players[prompt.playerId]) || (st.players && st.players[st.currentPlayerIndex]);

    if (prompt.type === 'choice' || prompt.type === 'pick_pathway') {
      showModal({ title: prompt.title, desc: prompt.desc, closable: false });
      var list = document.createElement('div');
      list.className = 'modal-choice-list';
      prompt.options.forEach(function (opt) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'modal-choice-btn' + (opt.tone === 'epic' ? ' epic' : '');
        b.innerHTML = '<span>' + richHtml(opt.label) + '</span><span>➔</span>';
        b.addEventListener('click', function () {
          G.SFX.click();
          resolveActivePrompt(opt.id);
        });
        list.appendChild(b);
      });
      $('modal-body').appendChild(list);
      return;
    }

    if (prompt.type === 'pick_player') {
      showModal({ title: prompt.title, desc: '点击选择目标非凡者：', closable: false });
      var pList = document.createElement('div');
      pList.className = 'modal-choice-list';
      prompt.targets.forEach(function (t) {
        var seqStr = t.pathwayId
          ? (G.PATHWAY_MAP[t.pathwayId].name + ' · 序' + t.currentSeq)
          : '凡人';
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'modal-choice-btn';
        b.innerHTML =
          '<span>' + richHtml(t.avatar) + ' <strong>' + escapeHtml(t.name) + '</strong>（' + escapeHtml(seqStr) + '）</span>' +
          '<span>' + ico('cards') + ' ' + t.hand.length + '张 · ' + ico('heart') + t.sanity + '/' + t.maxSanity + '</span>';
        b.addEventListener('click', function () {
          G.SFX.click();
          resolveActivePrompt(t.id);
        });
        pList.appendChild(b);
      });
      $('modal-body').appendChild(pList);
      return;
    }

    if (prompt.type === 'pick_card') {
      showModal({ title: prompt.title, desc: prompt.desc, closable: false, wide: true });
      var grid = document.createElement('div');
      grid.className = 'modal-cards-grid';
      prompt.cards.forEach(function (card) {
        var cEl = createTarotCardEl(card, owner, false, function (picked) {
          resolveActivePrompt(picked.uid);
        }, false);
        grid.appendChild(cEl);
      });
      $('modal-body').appendChild(grid);
      return;
    }

    if (prompt.type === 'smelt_select') {
      showModal({ title: prompt.title, desc: prompt.desc, closable: false, wide: true });
      var selectedUids = [];
      var chosenPathwayId = prompt.defaultPathwayId || (prompt.pathways && prompt.pathways[0]) || null;

      function repaintSmelt() {
        var body = $('modal-body');
        var footer = $('modal-footer');
        body.innerHTML = '';
        footer.innerHTML = '';

        if (prompt.needPickPathway && prompt.pathways && prompt.pathways.length > 0) {
          var pRow = document.createElement('div');
          pRow.className = 'smelt-pathway-row';
          var nextSeq = owner.currentSeq > 0 ? owner.currentSeq - 1 : 9;
          prompt.pathways.forEach(function (pid) {
            var pInfo = G.PATHWAY_MAP[pid];
            var isSw = !!(owner.pathwayId && pid !== owner.pathwayId);
            var swCost = isSw ? G.getSwitchSanityCost(nextSeq) : 0;
            var pb = document.createElement('button');
            pb.type = 'button';
            pb.className = 'custom-path-btn' + (chosenPathwayId === pid ? ' picked' : '');
            pb.innerHTML = richHtml(pInfo.symbol + ' ' + pInfo.name + '·序' + nextSeq + (isSw ? (' (转途-' + swCost + '智)') : ' (本途)'));
            pb.addEventListener('click', function () {
              G.SFX.click();
              chosenPathwayId = pid;
              repaintSmelt();
            });
            pRow.appendChild(pb);
          });
          body.appendChild(pRow);
        }

        var cGrid = document.createElement('div');
        cGrid.className = 'modal-cards-grid';
        prompt.cards.forEach(function (card) {
          var isSel = selectedUids.indexOf(card.uid) >= 0;
          var cEl = createTarotCardEl(card, owner, false, function (clicked) {
            var idx = selectedUids.indexOf(clicked.uid);
            if (idx >= 0) {
              selectedUids.splice(idx, 1);
            } else if (selectedUids.length < prompt.cost) {
              selectedUids.push(clicked.uid);
            }
            repaintSmelt();
          }, isSel);
          cGrid.appendChild(cEl);
        });
        body.appendChild(cGrid);

        if (!prompt.noCancel) {
          var cancelBtn = document.createElement('button');
          cancelBtn.type = 'button';
          cancelBtn.className = 'btn-ornate-secondary';
          cancelBtn.textContent = '取消';
          cancelBtn.addEventListener('click', function () {
            G.SFX.click();
            resolveActivePrompt({ cancelled: true });
          });
          footer.appendChild(cancelBtn);
        }

        var okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = 'btn-ornate-primary';
        okBtn.style.padding = '8px 22px';
        okBtn.style.fontSize = '14px';
        okBtn.textContent = '确认选择 (' + selectedUids.length + '/' + prompt.cost + ')';
        okBtn.disabled = selectedUids.length !== prompt.cost;
        okBtn.addEventListener('click', function () {
          G.SFX.click();
          resolveActivePrompt({ cardUids: selectedUids.slice(), pathwayId: chosenPathwayId });
        });
        footer.appendChild(okBtn);
      }

      repaintSmelt();
    }
  }

  function renderVictoryModal(state) {
    var info = state.victoryInfo || {};
    var sorted = state.players.slice().sort(function (a, b) {
      return a.currentSeq - b.currentSeq;
    });

    showModal({ title: '🏆 第五纪终章 · 登神加冕', desc: '', closable: false });

    var standingsHtml = sorted.map(function (p, i) {
      var isWin = state.winner && state.winner.id === p.id;
      var seqText = p.pathwayId
        ? (G.PATHWAY_MAP[p.pathwayId].symbol + ' ' + G.PATHWAY_MAP[p.pathwayId].name + ' · 序列' + p.currentSeq + ' ' + G.PATHWAY_MAP[p.pathwayId].seqNames[p.currentSeq])
        : '凡人';
      return (
        '<div class="standing-row' + (isWin ? ' winner' : '') + '">' +
          '<span>#' + (i + 1) + ' ' + richHtml(p.avatar) + ' <strong>' + escapeHtml(p.name) + '</strong></span>' +
          '<span>' + richHtml(seqText) + ' · ' + ico('switch') + '转途' + p.switchCount + '次</span>' +
        '</div>'
      );
    }).join('');

    $('modal-body').innerHTML =
      '<div class="victory-banner">' +
        '<div class="victory-crown">' + ico('crown') + '</div>' +
        '<div class="victory-badge">' + richHtml(info.badge || '真神之胜') + '</div>' +
        '<h2 class="victory-title">' + richHtml(info.title || '登神获胜！') + '</h2>' +
        '<p class="victory-sub">' + richHtml(info.subtitle || '') + '</p>' +
        '<div class="victory-standings">' + standingsHtml + '</div>' +
      '</div>';

    var footer = $('modal-footer');
    if (isOnlineMode() && !G.Net.isHost()) {
      var waitNote = document.createElement('span');
      waitNote.className = 'online-wait-note';
      waitNote.textContent = '⏳ 等待房主决定再来一局或返回房间大厅…';
      var leaveBtn = document.createElement('button');
      leaveBtn.type = 'button';
      leaveBtn.className = 'btn-ornate-secondary';
      leaveBtn.textContent = '退出房间';
      leaveBtn.addEventListener('click', function () {
        G.SFX.click();
        G.Net.leaveRoom();
        hideModal();
        renderGame({ phase: 'setup' });
        renderLobby();
      });
      footer.appendChild(waitNote);
      footer.appendChild(leaveBtn);
      return;
    }

    var againBtn = document.createElement('button');
    againBtn.type = 'button';
    againBtn.className = 'btn-ornate-primary';
    againBtn.style.padding = '9px 22px';
    againBtn.style.fontSize = '15px';
    againBtn.innerHTML = ico('refresh') + ' 再来一局';
    againBtn.addEventListener('click', function () {
      G.SFX.click();
      startMatchFromLobby();
    });

    var lobbyBtn = document.createElement('button');
    lobbyBtn.type = 'button';
    lobbyBtn.className = 'btn-ornate-secondary';
    lobbyBtn.textContent = isOnlineMode() ? '↩ 返回房间大厅' : '↩ 返回大厅';
    lobbyBtn.addEventListener('click', function () {
      G.SFX.click();
      if (isOnlineMode()) {
        G.Net.returnToLobby();
      } else {
        engine.returnToLobby();
        renderLobby();
      }
    });

    footer.appendChild(lobbyBtn);
    footer.appendChild(againBtn);
  }

  function openCodexModal() {
    var st = getActiveState();
    if (st.pendingPrompt) return;
    uiState.staticModalOpen = true;
    showModal({
      title: '🃏 诡秘之主 · 22条神之途径全图鉴（220序列）',
      desc: '同一源质分组内的途径互为「相邻途径」——确立序列9后全程可消耗理智值互转（低/中序列8~5耗2理智，高序列4~0耗1理智）。',
      closable: true,
      wide: true
    });

    var body = $('modal-body');
    var activeSet = st.phase !== 'setup' ? (st.activePathways || []) : [];

    Object.keys(G.SEFIROT_GROUPS).forEach(function (gId) {
      var grp = G.SEFIROT_GROUPS[gId];
      var members = G.PATHWAYS.filter(function (p) { return p.group === gId; });
      var gEl = document.createElement('div');
      gEl.className = 'codex-group';
      var rowsHtml = members.map(function (p) {
        var inGame = activeSet.indexOf(p.id) >= 0;
        var seqsHtml = '';
        for (var s = 9; s >= 0; s--) {
          seqsHtml += '<span class="codex-seq-tag' + (s === 0 ? ' s0' : '') + '">序' + s + ' ' + escapeHtml(p.seqNames[s]) + '</span>';
        }
        var thumbArt = G.ART.cardArt({ kind: 'seq', pathwayId: p.id, seq: 0, title: p.godName });
        return (
          '<div class="codex-pathway-row" style="--cp-color:' + p.color + '">' +
            '<div class="codex-pw-flex">' +
              '<div class="codex-art-thumb">' + thumbArt + '</div>' +
              '<div class="codex-pw-body">' +
                '<div class="codex-pw-name">' + escapeHtml(p.name) + '途径（序列0：' + escapeHtml(p.godName) + '）' +
                  (inGame ? ' <span class="gold-tag">本局活跃</span>' : '') +
                '</div>' +
                '<div class="codex-seqs">' + seqsHtml + '</div>' +
              '</div>' +
            '</div>' +
          '</div>'
        );
      }).join('');

      gEl.innerHTML =
        '<div class="codex-group-head">' +
          '<span class="codex-group-title">✦ 源质：' + escapeHtml(grp.sefirah) + ' · 相邻组（' + members.length + '条）</span>' +
          '<span style="font-size:11px;color:var(--text-muted)">' + escapeHtml(grp.desc) + '</span>' +
        '</div>' +
        rowsHtml;
      body.appendChild(gEl);
    });
  }

  function openRulesModal() {
    if (getActiveState().pendingPrompt) return;
    uiState.staticModalOpen = true;
    showModal({
      title: '📖 规则手册 & 10种精选命运事件',
      desc: '率先将个人神之阶梯从序列 9 逐级服食晋升至序列 0 · 真神，即可赢得本局胜利！',
      closable: true,
      wide: true
    });

    var eventsHtml = G.RANDOM_EVENTS.map(function (ev, i) {
      return '<li><strong>' + (i + 1) + '. ' + richHtml(ev.icon + ' ' + ev.name) + '</strong>：' + richHtml(ev.desc) + '</li>';
    }).join('');

    $('modal-body').innerHTML =
      '<div class="rules-grid">' +
        '<div class="rule-block">' +
          '<h4>' + ico('candle') + ' 基础流程</h4>' +
          '<ul>' +
            '<li>开局每人摸 <strong>3 张途径牌</strong>（保底至少 1 张序列9）。</li>' +
            '<li>每回合：可先晋升/用奇物/熔炼 ➔ <strong>掷骰或命运控骰(1~6)</strong> ➔ 触发落点 ➔ 再次晋升/用牌 ➔ 结束回合（手牌上限 8 张）。</li>' +
            '<li>经过「灰雾之上」起点摸 1 牌且理智 +1；停留摸 2 牌并回满理智。</li>' +
          '</ul>' +
        '</div>' +
        '<div class="rule-block">' +
          '<h4>' + ico('switch') + ' 相邻途径互转（理智控频）</h4>' +
          '<ul>' +
            '<li>确立序列9后，<strong>从低序列起即可服食同源相邻途径的下一阶序列牌进行转途</strong>！</li>' +
            '<li><strong>低/中序列（晋升 8/7/6/5）</strong>：每次转途消耗 <strong>2 点理智</strong>（需理智 ≥ 2）。</li>' +
            '<li><strong>高序列（晋升 4/3/2/1/0）</strong>：每次转途消耗 <strong>1 点理智</strong>（需理智 ≥ 1）。</li>' +
            '<li>单回合连升第 3 次起额外 -1 理智；理智归 0 触发半失控（弃1牌、下回合暂停并回满理智）。</li>' +
          '</ul>' +
        '</div>' +
        '<div class="rule-block">' +
          '<h4>' + ico('flask') + ' 灰雾析出 & 5种奇物牌</h4>' +
          '<ul>' +
            '<li><strong>灰雾析出（每回合1次）</strong>：多余手牌定向换下一阶序列牌（序9~5耗2张、序4~1耗3张、序0耗4张，在黑市/祭坛序0降至3张）。</li>' +
            '<li><strong>奇物牌</strong>：' + ico('dice') + '命运骰子（控骰）、' + ico('glove') + '窃密手套（偷1牌）、' + ico('temple') + '塔罗赐予（定向下一阶）、' + ico('door') + '灵界门扉（多走3格）、' + ico('moon') + '安魂圣歌（理智+3并摸1牌）。</li>' +
          '</ul>' +
        '</div>' +
        '<div class="rule-block">' +
          '<h4>' + ico('question') + ' 10种精选随机命运事件</h4>' +
          '<ul>' + eventsHtml + '</ul>' +
        '</div>' +
      '</div>';
  }

  // ==================== 启动与全局事件绑定 ====================

  function startMatchFromLobby() {
    uiState.inspectedPlayerId = null;
    uiState.lastFxSeq = 0;
    uiState.lastLogId = null;
    uiState.lastRivalsSig = '';
    uiState.lastSelfSig = '';
    uiState.lastHandSig = '';
    uiState.lastEventSeq = 0;
    G.SFX.ensureBgmStarted();

    if (isOnlineMode()) {
      if (!G.Net.isHost()) return;
      lobbyState.onlineBusy = true;
      lobbyState.onlineError = '';
      renderLobby();
      G.Net.startGame().then(function () {
        lobbyState.onlineBusy = false;
      }).catch(function (err) {
        lobbyState.onlineBusy = false;
        lobbyState.onlineError = err.message || '开局失败';
        renderLobby();
      });
      return;
    }

    var playersCfg = lobbyState.roster.slice(0, lobbyState.playerCount).map(function (r) {
      return Object.assign({}, r);
    });
    var pool = getChosenPathwaysForStart();

    buildBoardSkeleton();
    engine.startGame({
      players: playersCfg,
      activePathways: pool
    });
  }

  function toggleSpeed() {
    G.SFX.click();
    var nextSpd = engine.speedMultiplier === 1 ? 2 : 1;
    if (isOnlineMode()) {
      if (!G.Net.isHost()) {
        showBriefNotice('⚡', '动画速度由房主统一控制', '仅房主可切换房间全局 1x / 2x 速度');
        return;
      }
      G.Net.sendAction('setSpeed', { speed: nextSpd });
      return;
    }
    engine.speedMultiplier = nextSpd;
    $('btn-speed').innerHTML = ico('bolt') + ' ' + engine.speedMultiplier + 'x';
    $('m-btn-speed').innerHTML = ico('bolt') + engine.speedMultiplier + 'x';
  }

  function toggleSound() {
    var on = G.SFX.toggle();
    $('btn-sound').innerHTML = (on ? ico('sound') + ' 音效' : ico('sound_off') + ' 静音');
    $('m-btn-sound').innerHTML = on ? ico('sound') : ico('sound_off');
  }

  function toggleBgm() {
    var on = G.SFX.toggleBgm();
    $('btn-bgm').innerHTML = (on ? ico('music') + ' 音乐' : ico('music_off') + ' 关乐');
    $('m-btn-bgm').innerHTML = on ? ico('music') : ico('music_off');
  }

  function applyViewMode(mode) {
    uiState.viewMode = mode === '25d' ? '25d' : 'topdown';
    var is25d = uiState.viewMode === '25d' && !isMobilePortraitViewport();
    document.body.classList.toggle('view-25d', is25d);
    var btn = $('btn-view-mode');
    if (btn) btn.innerHTML = is25d ? (ico('map') + ' 切俯视') : (ico('cosmos') + ' 2.5D席位');
    var mBtn = $('m-btn-view');
    if (mBtn) mBtn.innerHTML = is25d ? ico('map') : ico('cosmos');
    try { localStorage.setItem('guimi_view_mode_v2', uiState.viewMode); } catch (e) {}
  }

  function toggleViewMode() {
    G.SFX.click();
    applyViewMode(uiState.viewMode === '25d' ? 'topdown' : '25d');
  }

  function bindEvents() {
    // 横屏提示关闭 & 动态可视高度监听（兼容 Safari / 微信内置浏览器地址栏变化）
    $('btn-dismiss-portrait').addEventListener('click', function () {
      uiState.portraitDismissed = true;
      updatePortraitGuard();
    });
    window.addEventListener('resize', updatePortraitGuard);
    window.addEventListener('orientationchange', updatePortraitGuard);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncViewportHeight);
    }

    // 手机竖屏下点击迷你神之阶梯条可弹出完整序列详情
    if ($('ladder-panel')) {
      $('ladder-panel').addEventListener('click', function () {
        if (!isMobilePortraitViewport()) return;
        var st = getActiveState();
        if (!st || !st.players || !st.players.length) return;
        var viewed = st.players.find(function (p) { return p.id === uiState.inspectedPlayerId; })
          || (isOnlineMode() ? st.players.find(function (p) { return p.id === G.Net.getMySeatId(); }) : null)
          || st.players[st.currentPlayerIndex]
          || st.players[0];
        if (viewed) {
          G.SFX.click();
          openPlayerInspectModal(viewed);
        }
      });
    }

    // 大厅模式切换（本地单机/热座 vs 在线开房联机）
    var modeTabs = document.querySelectorAll('#lobby-mode-tabs .mode-tab');
    for (var mt = 0; mt < modeTabs.length; mt++) {
      modeTabs[mt].addEventListener('click', function () {
        if (this.disabled) return;
        G.SFX.click();
        lobbyState.mode = this.getAttribute('data-mode') === 'online' ? 'online' : 'local';
        lobbyState.onlineError = '';
        renderLobby();
      });
    }

    // 大厅人数（在线房间房主切换时实时同步给所有成员）
    var countBtns = $('lobby-player-count').querySelectorAll('.pill-btn');
    for (var i = 0; i < countBtns.length; i++) {
      countBtns[i].addEventListener('click', function () {
        if (this.disabled) return;
        G.SFX.click();
        var nextCnt = parseInt(this.getAttribute('data-count'), 10);
        if (isOnlineMode()) {
          if (!G.Net.isHost()) return;
          G.Net.updateConfig({ playerCount: nextCnt }).then(function () {
            lobbyState.onlineError = '';
            renderLobby();
          }).catch(function (err) {
            lobbyState.onlineError = err.message || '修改人数失败';
            renderLobby();
          });
          return;
        }
        lobbyState.playerCount = nextCnt;
        renderLobby();
      });
    }

    if ($('top-room-badge')) {
      $('top-room-badge').addEventListener('click', function () {
        G.SFX.click();
        if (isOnlineMode() && G.Net.getRoom()) {
          copyTextToClipboard(G.Net.getInviteUrl(), '房间 ' + G.Net.getRoom().code + ' 邀请链接已复制');
        }
      });
    }

    $('btn-toggle-custom').addEventListener('click', function () {
      G.SFX.click();
      lobbyState.customMode = !lobbyState.customMode;
      renderLobby();
    });

    $('btn-start-game').addEventListener('click', function () {
      G.SFX.promote();
      startMatchFromLobby();
    });

    $('btn-lobby-codex').addEventListener('click', function () { G.SFX.click(); openCodexModal(); });
    $('btn-lobby-rules').addEventListener('click', function () { G.SFX.click(); openRulesModal(); });

    // 顶栏按钮
    if ($('btn-view-mode')) $('btn-view-mode').addEventListener('click', toggleViewMode);
    $('btn-bgm').addEventListener('click', toggleBgm);
    $('btn-sound').addEventListener('click', toggleSound);
    $('btn-speed').addEventListener('click', toggleSpeed);
    $('btn-game-codex').addEventListener('click', function () { G.SFX.click(); openCodexModal(); });
    $('btn-game-rules').addEventListener('click', function () { G.SFX.click(); openRulesModal(); });
    $('btn-back-lobby').addEventListener('click', function () {
      G.SFX.click();
      if (isOnlineMode()) {
        if (G.Net.isHost()) {
          G.Net.returnToLobby();
        } else {
          G.Net.leaveRoom();
          renderGame({ phase: 'setup' });
          renderLobby();
        }
      } else {
        engine.returnToLobby();
        renderLobby();
      }
    });

    // 手机横屏左栏迷你按钮
    var miniTools = document.querySelectorAll('.mini-tool');
    for (var m = 0; m < miniTools.length; m++) {
      miniTools[m].addEventListener('click', function () {
        var act = this.getAttribute('data-action');
        if (act === 'view') toggleViewMode();
        else if (act === 'bgm') toggleBgm();
        else if (act === 'speed') toggleSpeed();
        else if (act === 'sound') toggleSound();
        else if (act === 'codex') { G.SFX.click(); openCodexModal(); }
        else if (act === 'rules') { G.SFX.click(); openRulesModal(); }
        else if (act === 'lobby') {
          G.SFX.click();
          if (isOnlineMode()) {
            if (G.Net.isHost()) G.Net.returnToLobby();
            else { G.Net.leaveRoom(); renderGame({ phase: 'setup' }); renderLobby(); }
          } else {
            engine.returnToLobby();
            renderLobby();
          }
        }
      });
    }

    // 掷骰 & 命运控骰 1~6（含 2.5D 右下按钮与直接点击悬浮魔骰）
    function triggerRoll(chosenNum) {
      if (isOnlineMode()) {
        G.Net.sendAction('rollDice', { chosenNumber: chosenNum });
      } else {
        engine.rollDice(chosenNum);
      }
    }
    $('btn-roll-dice').addEventListener('click', function () { triggerRoll(null); });
    if ($('btn-roll-dice-fp')) {
      $('btn-roll-dice-fp').addEventListener('click', function () { triggerRoll(null); });
    }
    if ($('dice-cube')) {
      $('dice-cube').addEventListener('click', function () {
        var st = getActiveState();
        var cur = st && st.players ? st.players[st.currentPlayerIndex] : null;
        if (cur && isMyOnlineTurn(st, cur) && st.phase === 'pre_roll' && !st.pendingPrompt && !st.waitingPrompt) {
          triggerRoll(null);
        }
      });
    }

    // 2.5D 第一视角轻微鼠标视差微动（围绕 21° 清晰倾角柔和微动，提升临场感）
    var gameViewEl = $('game-view');
    if (gameViewEl) {
      gameViewEl.addEventListener('mousemove', function (e) {
        if (!document.body.classList.contains('view-25d')) return;
        var nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;  // -1..1
        var ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        gameViewEl.style.setProperty('--tilt-rx', (21 - ny * 1.5).toFixed(2) + 'deg');
        gameViewEl.style.setProperty('--tilt-ry', (nx * 1.8).toFixed(2) + 'deg');
      });
      gameViewEl.addEventListener('mouseleave', function () {
        gameViewEl.style.setProperty('--tilt-rx', '21deg');
        gameViewEl.style.setProperty('--tilt-ry', '0deg');
      });
    }

    var ctrlNums = document.querySelectorAll('.ctrl-num');
    for (var k = 0; k < ctrlNums.length; k++) {
      ctrlNums[k].addEventListener('click', function () {
        var n = parseInt(this.getAttribute('data-num'), 10);
        if (isOnlineMode()) {
          G.Net.sendAction('rollDice', { chosenNumber: n });
        } else {
          engine.rollDice(n);
        }
      });
    }

    // 灰雾析出熔炼 & 结束回合
    $('btn-smelt').addEventListener('click', function () {
      var st = getActiveState();
      var cur = st && st.players ? st.players[st.currentPlayerIndex] : null;
      if (!cur || !isMyOnlineTurn(st, cur)) return;
      G.SFX.click();
      if (isOnlineMode()) {
        G.Net.sendAction('startSmelt', {});
      } else {
        engine.startSmelt(cur.id, false);
      }
    });

    $('btn-end-turn').addEventListener('click', function () {
      G.SFX.click();
      uiState.inspectedPlayerId = null;
      if (isOnlineMode()) {
        G.Net.sendAction('endTurn', {});
      } else {
        engine.endTurn();
      }
    });

    // 点击折叠操作记录条 -> 放大弹窗查看完整记录
    $('log-mini-bar').addEventListener('click', function () {
      G.SFX.click();
      openLogModal();
    });

    // 静态弹窗关闭
    $('modal-close-btn').addEventListener('click', function () {
      G.SFX.click();
      hideModal();
    });
    $('modal-overlay').addEventListener('click', function (e) {
      if (e.target === $('modal-overlay') && uiState.staticModalOpen) {
        hideModal();
      }
    });
  }

  function toCssUrl(relOrAbsUrl) {
    try {
      return 'url("' + new URL(relOrAbsUrl, document.baseURI).href + '")';
    } catch (e) {
      return 'url("' + relOrAbsUrl + '")';
    }
  }

  function applyExternalAssets() {
    if (!G.ASSETS) return;
    var root = document.documentElement;

    // 1. 背景图（仅对白名单中已生成的背景预加载，零404）
    if (G.ASSETS.getCosmicBgUrl) {
      G.ASSETS.preloadImage(G.ASSETS.getCosmicBgUrl(), function (url) {
        root.style.setProperty('--cosmic-25d-bg-url', toCssUrl(url));
      });
    }
    if (G.ASSETS.hasBg('lobby_bg')) {
      G.ASSETS.preloadImage(G.ASSETS.getBgUrl('lobby_bg'), function (url) {
        document.body.style.backgroundImage =
          'linear-gradient(155deg, rgba(22,27,54,0.42), rgba(20,22,46,0.52)), ' + toCssUrl(url);
        document.body.style.backgroundSize = 'cover';
        document.body.style.backgroundPosition = 'center';
      });
    }
    if (G.ASSETS.hasBg('board_table')) {
      var center = document.querySelector('.board-center');
      if (center) {
        G.ASSETS.preloadImage(G.ASSETS.getBgUrl('board_table'), function (url) {
          center.style.backgroundImage =
            'radial-gradient(circle, rgba(32,30,62,0.32), rgba(18,20,42,0.68)), ' + toCssUrl(url);
          center.style.backgroundSize = 'cover';
          center.style.backgroundPosition = 'center';
        });
      }
    }

    // 2. 维多利亚9宫格雕花面板框（assets/ui/panel_border.png）
    if (G.ASSETS.usePanelBorder) {
      G.ASSETS.preloadImage(G.ASSETS.getPanelBorderUrl(), function (url) {
        root.style.setProperty('--panel-border-url', toCssUrl(url));
        document.body.classList.add('has-panel-border');
      });
    }

    // 3. 理智宝石晶核图标（assets/ui/sanity_full.png & sanity_empty.png）
    if (G.ASSETS.useSanityIcons) {
      var fullOk = false;
      var emptyOk = false;
      var activateSanity = function () {
        if (fullOk && emptyOk) document.body.classList.add('has-sanity-icons');
      };
      G.ASSETS.preloadImage(G.ASSETS.getSanityIconUrl(true), function (url) {
        root.style.setProperty('--sanity-full-url', toCssUrl(url));
        fullOk = true;
        activateSanity();
      });
      G.ASSETS.preloadImage(G.ASSETS.getSanityIconUrl(false), function (url) {
        root.style.setProperty('--sanity-empty-url', toCssUrl(url));
        emptyOk = true;
        activateSanity();
      });
    }

    // 4. 动作特效贴图（assets/vfx/fx_*.png，全7张预加载缓存）
    if (G.ASSETS.useVfx) {
      ['promote', 'switch', 'steal', 'boost', 'smelt'].forEach(function (key) {
        G.ASSETS.preloadImage(G.ASSETS.getVfxUrl(key), function () {
          uiState.vfxLoaded[key] = true;
        });
      });
      G.ASSETS.preloadImage(G.ASSETS.getVfxUrl('madness'), function (url) {
        root.style.setProperty('--vfx-madness-url', toCssUrl(url));
        document.body.classList.add('has-vfx-madness');
      });
      G.ASSETS.preloadImage(G.ASSETS.getVfxUrl('spark'), function (url) {
        root.style.setProperty('--vfx-spark-url', toCssUrl(url));
        document.body.classList.add('has-vfx-spark');
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    engine = new G.Engine(renderGame);
    G.gameEngine = engine;
    if (G.ART && G.ART.hydrateStaticIcons) G.ART.hydrateStaticIcons();
    var savedView = 'topdown';
    try { savedView = localStorage.getItem('guimi_view_mode_v2') || 'topdown'; } catch (e) {}
    applyViewMode(savedView);
    applyExternalAssets();
    bindEvents();

    if (G.Net) {
      G.Net.init({
        onUpdate: function (payload) {
          if (!payload || !payload.room) return;
          applyRemoteRoomToLobbyState(payload.room);
          if (payload.room.status === 'playing' && payload.gameState) {
            renderGame(payload.gameState);
          } else {
            renderGame({ phase: 'setup' });
            renderLobby();
          }
        },
        onError: function (msg) {
          showBriefNotice('⚠️', '联机提示', msg);
        }
      });

      var urlRoom = G.Net.getUrlRoomCode();
      if (urlRoom) {
        lobbyState.mode = 'online';
        lobbyState.joinCodeInput = urlRoom;
      }

      G.Net.tryAutoReconnect().then(function (ok) {
        if (!ok) renderLobby();
      });
    }

    renderLobby();
    updatePortraitGuard();
  });
})(window.Guimi);
