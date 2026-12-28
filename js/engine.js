/**
 * 《诡秘之主：神之阶梯》核心规则引擎 & 智能 AI 决策系统
 * 特性：
 * - 完整 序列9 -> 序列0 晋升体系（率先成神获胜）
 * - 低序列起即可同源相邻途径互转，通过理智值控制互换次数（低/中序列8~5耗2理智，高序列4~0耗1理智）
 * - 10 种精选随机事件 + 28 格地图 + 灰雾析出熔炼 + 5 种奇物指令牌
 * （旧日三唯一性拓展与多余10种随机事件已归档在 backup/ 目录）
 */
window.Guimi = window.Guimi || {};

(function (G) {
  'use strict';

  var MAX_HAND = 8;

  var RELIC_DEFS = {
    fate_dice: {
      relicId: 'fate_dice',
      title: '命运骰子',
      icon: '🎲',
      desc: '获得「命运控骰」，下次掷骰可自选 1~6 点！'
    },
    steal_glove: {
      relicId: 'steal_glove',
      title: '窃密手套',
      icon: '🧤',
      desc: '从指定一名对手手中随机窃取 1 张牌。'
    },
    tarot_pray: {
      relicId: 'tarot_pray',
      title: '塔罗赐予',
      icon: '🏛️',
      desc: '向愚者祈祷：定向获得 1 张当前急需的下一阶序列牌！'
    },
    spirit_door: {
      relicId: 'spirit_door',
      title: '灵界门扉',
      icon: '🚪',
      desc: '立刻向前额外多走 3 格并触发新落点效果！'
    },
    requiem_hymn: {
      relicId: 'requiem_hymn',
      title: '安魂圣歌',
      icon: '🌙',
      desc: '理智回复 +3（上限5），并摸 1 张牌（补充转途所需理智）。'
    }
  };

  G.RELIC_DEFS = RELIC_DEFS;

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  /**
   * 相邻途径互转的理智消耗：
   * - 低/中序列（晋升 序列8 / 7 / 6 / 5）：消耗 2 点理智
   * - 高序列（晋升 序列4 / 3 / 2 / 1 / 0）：消耗 1 点理智
   */
  G.getSwitchSanityCost = function (nextSeq) {
    return nextSeq >= 5 ? 2 : 1;
  };

  function Engine(onUpdate) {
    this.onUpdate = onUpdate || function () {};
    this._nextCardId = 1;
    this._timers = [];
    this.speedMultiplier = 1;
    this.state = {
      phase: 'setup',
      turnNumber: 1,
      currentPlayerIndex: 0,
      activePathways: G.ALL_PATHWAY_IDS ? G.ALL_PATHWAY_IDS.slice() : ['fool', 'error', 'door'],
      players: [],
      deck: [],
      discardPile: [],
      logs: [],
      lastDice: null,
      lastEvent: null,
      lastEventSeq: 0,
      fxSeq: 0,
      lastFx: null,
      pendingPrompt: null,
      branchChoice: null,
      aiChosenEdge: null,
      winner: null,
      victoryInfo: null,
      chainDepth: 0,
      rollingAnim: false
    };
  }

  Engine.prototype._schedule = function (fn, ms) {
    var self = this;
    var delay = Math.max(80, Math.round(ms / this.speedMultiplier));
    var id = setTimeout(function () {
      self._timers = self._timers.filter(function (t) { return t !== id; });
      if (self.state.phase === 'gameover' || self.state.phase === 'setup') return;
      fn();
    }, delay);
    this._timers.push(id);
    return id;
  };

  Engine.prototype.clearTimers = function () {
    for (var i = 0; i < this._timers.length; i++) {
      clearTimeout(this._timers[i]);
    }
    this._timers = [];
  };

  Engine.prototype.emit = function () {
    this.onUpdate(this.state);
  };

  Engine.prototype.log = function (text, tone) {
    this.state.logs.unshift({
      id: Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      turn: this.state.turnNumber,
      text: text,
      tone: tone || 'normal'
    });
    if (this.state.logs.length > 80) {
      this.state.logs.length = 80;
    }
  };

  Engine.prototype.pushFx = function (type, title, sub) {
    this.state.fxSeq = (this.state.fxSeq || 0) + 1;
    this.state.lastFx = {
      seq: this.state.fxSeq,
      type: type,
      title: title,
      sub: sub || ''
    };
  };

  Engine.prototype._setBanner = function (icon, title, desc, tone) {
    this.state.lastEventSeq = (this.state.lastEventSeq || 0) + 1;
    this.state.lastEvent = {
      seq: this.state.lastEventSeq,
      icon: icon || '🌫️',
      title: title || '',
      desc: desc || '',
      tone: tone || 'normal'
    };
  };

  Engine.prototype.currentPlayer = function () {
    return this.state.players[this.state.currentPlayerIndex] || null;
  };

  // ==================== 卡牌工厂 ====================

  Engine.prototype._makeSeqCard = function (pathwayId, seq) {
    var p = G.PATHWAY_MAP[pathwayId];
    var tier = seq >= 7 ? 'low' : (seq >= 5 ? 'mid' : (seq >= 1 ? 'high' : 'god'));
    return {
      uid: 'c_' + (this._nextCardId++),
      kind: 'seq',
      pathwayId: pathwayId,
      seq: seq,
      tier: tier,
      title: p.seqNames[seq],
      pathwayName: p.name,
      symbol: p.symbol,
      color: p.color,
      accent: p.accent
    };
  };

  Engine.prototype._makeWildCard = function (wildTier) {
    var map = {
      low: { title: '低序列特性', sub: '万能 序列9~7', minSeq: 7, maxSeq: 9, icon: '🧪', color: '#10b981' },
      mid: { title: '中序列特性', sub: '万能 序列6~5', minSeq: 5, maxSeq: 6, icon: '⚗️', color: '#3b82f6' },
      high: { title: '高序列特性', sub: '万能 序列4~1', minSeq: 1, maxSeq: 4, icon: '💎', color: '#a855f7' },
      god: { title: '神性碎片', sub: '万能 序列9~0', minSeq: 0, maxSeq: 9, icon: '🌟', color: '#f59e0b' }
    };
    var info = map[wildTier] || map.low;
    return {
      uid: 'c_' + (this._nextCardId++),
      kind: 'wild',
      wildTier: wildTier,
      title: info.title,
      sub: info.sub,
      minSeq: info.minSeq,
      maxSeq: info.maxSeq,
      symbol: info.icon,
      color: info.color
    };
  };

  Engine.prototype._makeRelicCard = function (relicId) {
    var def = RELIC_DEFS[relicId];
    return {
      uid: 'c_' + (this._nextCardId++),
      kind: 'relic',
      relicId: relicId,
      title: def.title,
      desc: def.desc,
      symbol: def.icon,
      color: '#d97706'
    };
  };

  // ==================== 初始化对局 ====================

  Engine.prototype.pickRandomPathways = function (count) {
    var n = count || 4;
    var trioGroups = ['sefirah_castle', 'river_eternal_darkness', 'chaos_sea'];
    var gId = trioGroups[Math.floor(Math.random() * trioGroups.length)];
    var groupPaths = shuffle(G.PATHWAYS.filter(function (p) { return p.group === gId; })).slice(0, 3);
    var picked = groupPaths.map(function (p) { return p.id; });
    var rest = shuffle(G.PATHWAYS.filter(function (p) { return picked.indexOf(p.id) === -1; }));
    while (picked.length < n && rest.length > 0) {
      picked.push(rest.pop().id);
    }
    return picked;
  };

  Engine.prototype._buildDeck = function (activePathways) {
    var deck = [];
    var k = activePathways.length;
    var largePool = k > 6;

    // 1. 每条活跃途径的完整序列 9 -> 0（大牌池时适当精简重复张数，保持全 22 途径节奏流畅）
    for (var i = 0; i < k; i++) {
      var pid = activePathways[i];
      for (var seq = 9; seq >= 0; seq--) {
        var copies = largePool
          ? (seq >= 8 ? 2 : 1)
          : (seq >= 7 ? 3 : 2);
        for (var c = 0; c < copies; c++) {
          deck.push(this._makeSeqCard(pid, seq));
        }
      }
    }

    // 2. 通用非凡特性（随活跃途径数自适应扩充，避免全 22 途径卡手）
    var wLow = largePool ? Math.ceil(k * 1.35) : k * 2;
    var wMid = largePool ? Math.ceil(k * 1.35) : k * 2;
    var wHigh = largePool ? Math.ceil(k * 1.15) : Math.ceil(k * 1.5);
    var wGod = largePool ? Math.ceil(k * 0.55) : Math.max(2, k - 1);
    for (var w1 = 0; w1 < wLow; w1++) deck.push(this._makeWildCard('low'));
    for (var w2 = 0; w2 < wMid; w2++) deck.push(this._makeWildCard('mid'));
    for (var w3 = 0; w3 < wHigh; w3++) deck.push(this._makeWildCard('high'));
    for (var w4 = 0; w4 < wGod; w4++) deck.push(this._makeWildCard('god'));

    // 3. 5 种奇物指令牌（大牌池按比例增配，确保奇物上手率稳定）
    var relicMult = largePool ? Math.max(2, Math.round(k / 7)) : 1;
    var relicCounts = {
      fate_dice: 4 * relicMult,
      steal_glove: 3 * relicMult,
      tarot_pray: 3 * relicMult,
      spirit_door: 3 * relicMult,
      requiem_hymn: 4 * relicMult
    };
    Object.keys(relicCounts).forEach(function (rid) {
      for (var r = 0; r < relicCounts[rid]; r++) {
        deck.push(this._makeRelicCard(rid));
      }
    }, this);

    return shuffle(deck);
  };

  Engine.prototype.startGame = function (config) {
    this.clearTimers();
    this._nextCardId = 1;

    var activePathways = (config.activePathways && config.activePathways.length >= 1)
      ? config.activePathways.slice()
      : (G.ALL_PATHWAY_IDS ? G.ALL_PATHWAY_IDS.slice() : this.pickRandomPathways(4));

    var deck = this._buildDeck(activePathways);
    var playerColors = ['#a855f7', '#38bdf8', '#f59e0b', '#f43f5e'];
    var defaultAvatars = ['🎩', '💎', '⚓', '🧐'];

    var players = config.players.map(function (pc, idx) {
      return {
        id: idx,
        name: (pc.name && pc.name.trim()) ? pc.name.trim() : ('非凡者' + (idx + 1)),
        isAI: !!pc.isAI,
        color: pc.color || playerColors[idx % playerColors.length],
        avatar: pc.avatar || defaultAvatars[idx % defaultAvatars.length],
        pos: 0,
        pathwayId: null,
        currentSeq: 10,
        ascensionHistory: [],
        switchCount: 0,
        hand: [],
        sanity: 5,
        maxSanity: 5,
        shield: false,
        controlDice: false,
        slowPenalty: 0,
        skipNextTurn: false,
        extraRolls: 0,
        promotionsThisTurn: 0,
        smeltedThisTurn: false,
        isGod: false
      };
    });

    this.state = {
      phase: 'pre_roll',
      turnNumber: 1,
      currentPlayerIndex: 0,
      activePathways: activePathways,
      players: players,
      deck: deck,
      discardPile: [],
      logs: [],
      lastDice: null,
      lastEvent: null,
      lastEventSeq: 0,
      fxSeq: 0,
      lastFx: null,
      pendingPrompt: null,
      branchChoice: null,
      aiChosenEdge: null,
      winner: null,
      victoryInfo: null,
      chainDepth: 0,
      rollingAnim: false
    };

    // 开局每人摸 3 张途径牌（保底至少 1 张序列9）
    for (var i = 0; i < players.length; i++) {
      var p = players[i];
      var starterIdx = this.state.deck.findIndex(function (c) {
        return c.kind === 'seq' && c.seq === 9;
      });
      if (starterIdx >= 0) {
        p.hand.push(this.state.deck.splice(starterIdx, 1)[0]);
      } else {
        p.hand.push(this.drawOne(true));
      }
      for (var j = 0; j < 2; j++) {
        var seqIdx = this.state.deck.findIndex(function (c) { return c.kind === 'seq'; });
        if (seqIdx >= 0) {
          p.hand.push(this.state.deck.splice(seqIdx, 1)[0]);
        } else {
          p.hand.push(this.drawOne());
        }
      }
    }

    var poolNames = activePathways.length >= G.PATHWAYS.length
      ? '全部 22 条神之途径（九大源质全开）'
      : activePathways.map(function (id) {
          return G.PATHWAY_MAP[id].name + '(' + G.PATHWAY_MAP[id].godName + ')';
        }).join('、');

    this.log('🌫️ 第五纪序幕拉开！活跃途径：' + poolNames + '。全员起手 3 张途径牌，率先晋升序列0成神者获胜！', 'epic');
    this.log('▶️ 第 1 回合开始，轮到 ' + players[0].avatar + ' ' + players[0].name + ' 行动。', 'turn');

    this.emit();

    if (players[0].isAI) {
      this._setBanner(players[0].avatar, '轮到 ' + players[0].name + '（AI）行动', '正在检视手牌并准备掷骰…', 'normal');
      this.emit();
      this._schedule(this._runAITurn.bind(this), 950);
    }
  };

  Engine.prototype.returnToLobby = function () {
    this.clearTimers();
    this.state.phase = 'setup';
    this.state.pendingPrompt = null;
    this.state.branchChoice = null;
    this.state.aiChosenEdge = null;
    this.emit();
  };

  // ==================== 抽牌 / 检索 / 弃牌 ====================

  Engine.prototype._ensureDeck = function () {
    if (this.state.deck.length === 0) {
      if (this.state.discardPile.length > 0) {
        this.state.deck = shuffle(this.state.discardPile);
        this.state.discardPile = [];
        this.log('♻️ 牌库已耗尽，弃牌堆经灰雾重洗成为新牌库！', 'info');
      } else {
        var pid = this.state.activePathways[Math.floor(Math.random() * this.state.activePathways.length)];
        var seq = Math.floor(Math.random() * 10);
        this.state.deck.push(this._makeSeqCard(pid, seq));
      }
    }
  };

  Engine.prototype.drawOne = function (preferSeqOnly) {
    this._ensureDeck();
    if (preferSeqOnly) {
      var idx = this.state.deck.findIndex(function (c) { return c.kind === 'seq'; });
      if (idx >= 0) return this.state.deck.splice(idx, 1)[0];
    }
    return this.state.deck.pop();
  };

  Engine.prototype.drawCards = function (player, count, opts) {
    opts = opts || {};
    var drawn = [];
    for (var i = 0; i < count; i++) {
      this._ensureDeck();
      var card = null;
      if (opts.preferOwn && player.pathwayId) {
        var ownIdx = this.state.deck.findIndex(function (c) {
          return c.kind === 'seq' && c.pathwayId === player.pathwayId;
        });
        if (ownIdx >= 0) card = this.state.deck.splice(ownIdx, 1)[0];
      } else if (opts.preferHigh) {
        var highIdx = this.state.deck.findIndex(function (c) {
          return (c.kind === 'seq' && c.seq <= 4) || (c.kind === 'wild' && (c.wildTier === 'high' || c.wildTier === 'god'));
        });
        if (highIdx >= 0) card = this.state.deck.splice(highIdx, 1)[0];
      } else if (this.state.activePathways.length >= 7 && player.pathwayId && Math.random() < 0.36) {
        // 灵性共鸣：大途径池（如全22途径）下柔和提高本途径/同源相邻途径的相遇率，兼顾多样性与畅快节奏
        var resIdx = this.state.deck.findIndex(function (c) {
          return c.kind === 'seq' && (c.pathwayId === player.pathwayId || G.areAdjacentPathways(player.pathwayId, c.pathwayId));
        });
        if (resIdx >= 0) card = this.state.deck.splice(resIdx, 1)[0];
      }
      if (!card) card = this.drawOne();
      if (card) {
        card._fresh = true;
        player.hand.push(card);
        drawn.push(card);
      }
    }
    if (drawn.length > 0 && this.state.phase !== 'setup' && !opts.silentFx) {
      this.pushFx('draw', '🃏 ' + player.name + ' 摸取 ' + drawn.length + ' 张牌', this.formatCardName(drawn[0]) + (drawn.length > 1 ? ' 等' : ''));
    }
    return drawn;
  };

  Engine.prototype.grantNeededNextSeqCard = function (player, forcedPathwayId) {
    var targetPathway = forcedPathwayId || player.pathwayId || this._inferBestPathwayFor(player);
    var targetSeq = player.currentSeq > 0 ? player.currentSeq - 1 : 0;

    var idx = this.state.deck.findIndex(function (c) {
      return c.kind === 'seq' && c.pathwayId === targetPathway && c.seq === targetSeq;
    });
    var card = null;
    if (idx >= 0) {
      card = this.state.deck.splice(idx, 1)[0];
    } else {
      var dIdx = this.state.discardPile.findIndex(function (c) {
        return c.kind === 'seq' && c.pathwayId === targetPathway && c.seq === targetSeq;
      });
      if (dIdx >= 0) {
        card = this.state.discardPile.splice(dIdx, 1)[0];
      } else {
        card = this._makeSeqCard(targetPathway, targetSeq);
      }
    }
    card._fresh = true;
    player.hand.push(card);
    return card;
  };

  Engine.prototype._inferBestPathwayFor = function (player) {
    if (player.pathwayId) return player.pathwayId;
    var counts = {};
    var best = this.state.activePathways[0];
    var maxScore = -1;
    for (var i = 0; i < player.hand.length; i++) {
      var c = player.hand[i];
      if (c.kind === 'seq') {
        counts[c.pathwayId] = (counts[c.pathwayId] || 0) + (c.seq === 9 ? 3 : 1);
        if (counts[c.pathwayId] > maxScore) {
          maxScore = counts[c.pathwayId];
          best = c.pathwayId;
        }
      }
    }
    return best;
  };

  Engine.prototype.discardCardByUid = function (player, uid) {
    var idx = player.hand.findIndex(function (c) { return c.uid === uid; });
    if (idx < 0) return null;
    var card = player.hand.splice(idx, 1)[0];
    this.state.discardPile.push(card);
    return card;
  };

  Engine.prototype.discardRandomCard = function (player) {
    if (player.hand.length === 0) return null;
    if (player.shield) {
      player.shield = false;
      this.log('🛡️ ' + player.name + ' 的「隐秘护盾」抵挡了一次弃牌！', 'good');
      return null;
    }
    var idx = Math.floor(Math.random() * player.hand.length);
    var card = player.hand.splice(idx, 1)[0];
    this.state.discardPile.push(card);
    return card;
  };

  // ==================== 理智与半失控 ====================

  Engine.prototype.changeSanity = function (player, delta, silentFx) {
    if (delta > 0) {
      var prev = player.sanity;
      player.sanity = Math.min(player.maxSanity, player.sanity + delta);
      if (player.sanity > prev && !silentFx) {
        this.pushFx('heal', '✨ ' + player.name + ' 理智 +' + (player.sanity - prev), '当前理智 ' + player.sanity + '/' + player.maxSanity);
      }
      return;
    }
    if (delta < 0) {
      player.sanity = Math.max(0, player.sanity + delta);
      if (player.sanity === 0) {
        this._triggerMadness(player);
      } else if (!silentFx) {
        this.pushFx('bad', '🩸 ' + player.name + ' 理智 ' + delta, '剩余理智 ' + player.sanity + '/' + player.maxSanity);
      }
    }
  };

  Engine.prototype._triggerMadness = function (player) {
    this.log('💀 【半失控！】' + player.name + ' 理智归零陷入疯狂！下回合暂停休整并恢复理智。', 'bad');
    this.pushFx('madness', '💀 半失控！' + player.name + ' 理智归零', '弃置 1 张牌并下回合暂停休整');
    player.skipNextTurn = true;
    player.sanity = player.maxSanity;

    if (player.shield) {
      player.shield = false;
      this.log('🛡️ ' + player.name + ' 的护盾吸收了失控时的弃牌代价！', 'good');
    } else if (player.hand.length > 0) {
      var lost = this.discardRandomCard(player);
      if (lost) {
        this.log('🔥 ' + player.name + ' 在疯狂中遗失了【' + this.formatCardName(lost) + '】。', 'bad');
      }
    }
  };

  Engine.prototype.formatCardName = function (card) {
    if (!card) return '未知卡牌';
    if (card.kind === 'seq') {
      return card.pathwayName + '·序列' + card.seq + ' ' + card.title;
    }
    return card.title;
  };

  // ==================== 序列 9 -> 0 晋升 & 低序列理智控频相邻转途 ====================

  /**
   * 获取当前玩家可晋升/转途的目标途径列表（含每条途径对应的理智代价）
   */
  Engine.prototype.getSwitchablePathways = function (player, nextSeq) {
    if (!player || player.currentSeq === 10 || !player.pathwayId) {
      return this.state.activePathways.map(function (pid) {
        return { pathwayId: pid, isSwitch: false, sanityCost: 0, allowed: true };
      });
    }
    var list = [{ pathwayId: player.pathwayId, isSwitch: false, sanityCost: 0, allowed: true }];
    var switchCost = G.getSwitchSanityCost(nextSeq);
    for (var i = 0; i < this.state.activePathways.length; i++) {
      var pid = this.state.activePathways[i];
      if (pid !== player.pathwayId && G.areAdjacentPathways(player.pathwayId, pid)) {
        list.push({
          pathwayId: pid,
          isSwitch: true,
          sanityCost: switchCost,
          allowed: player.sanity >= switchCost
        });
      }
    }
    return list;
  };

  /**
   * 判断某张牌能否供 player 当前直接服食晋升（支持低序列起相邻互转，受理智值控制）
   */
  Engine.prototype.canCardPromote = function (player, card) {
    if (!player || !card || player.isGod || player.currentSeq <= 0) {
      return { ok: false };
    }
    var nextSeq = player.currentSeq - 1;

    if (card.kind === 'seq') {
      if (card.seq !== nextSeq) return { ok: false };

      // 凡人服食序列9：任何活跃途径序列9均可确立途径
      if (player.currentSeq === 10) {
        return { ok: true, nextSeq: 9, targetPathwayId: card.pathwayId, isSwitch: false, switchCost: 0 };
      }

      // 同途径直接晋升（无额外理智代价）
      if (card.pathwayId === player.pathwayId) {
        return { ok: true, nextSeq: nextSeq, targetPathwayId: player.pathwayId, isSwitch: false, switchCost: 0 };
      }

      // 相邻途径互转：从低序列（序列8）起全程可用，但消耗理智值控制互换次数！
      if (G.areAdjacentPathways(player.pathwayId, card.pathwayId)) {
        var cost = G.getSwitchSanityCost(nextSeq);
        if (player.sanity < cost) {
          return {
            ok: false,
            blockedBySanity: true,
            isSwitch: true,
            switchCost: cost,
            nextSeq: nextSeq,
            targetPathwayId: card.pathwayId
          };
        }
        return {
          ok: true,
          nextSeq: nextSeq,
          targetPathwayId: card.pathwayId,
          isSwitch: true,
          switchCost: cost
        };
      }

      return { ok: false };
    }

    if (card.kind === 'wild') {
      if (nextSeq >= card.minSeq && nextSeq <= card.maxSeq) {
        var choices = this.getSwitchablePathways(player, nextSeq).filter(function (item) {
          return item.allowed;
        });
        return {
          ok: true,
          nextSeq: nextSeq,
          targetPathwayId: player.pathwayId,
          needPickPathway: player.currentSeq === 10 || choices.length > 1,
          switchableChoices: choices,
          isSwitch: false,
          switchCost: 0
        };
      }
    }

    return { ok: false };
  };

  Engine.prototype.getPromotableCards = function (player) {
    var list = [];
    for (var i = 0; i < player.hand.length; i++) {
      var res = this.canCardPromote(player, player.hand[i]);
      if (res.ok) {
        list.push({ card: player.hand[i], info: res });
      }
    }
    return list;
  };

  Engine.prototype.canPlayerActNow = function (player) {
    return (
      (this.state.phase === 'pre_roll' || this.state.phase === 'post_roll') &&
      this.currentPlayer() &&
      this.currentPlayer().id === player.id &&
      !this.state.pendingPrompt &&
      !this.state.branchChoice
    );
  };

  Engine.prototype.promoteWithCard = function (playerId, cardUid, chosenPathwayId) {
    var player = this.state.players[playerId];
    if (!this.canPlayerActNow(player)) return false;

    var cardIdx = player.hand.findIndex(function (c) { return c.uid === cardUid; });
    if (cardIdx < 0) return false;
    var card = player.hand[cardIdx];

    var check = this.canCardPromote(player, card);
    if (!check.ok) return false;

    // 凡人用特性卡，或用万能特性卡且存在可负担理智的同源相邻途径时，弹窗选择保持或转途
    if (check.needPickPathway && !chosenPathwayId) {
      var choices = check.switchableChoices || this.getSwitchablePathways(player, check.nextSeq);
      if (player.isAI) {
        chosenPathwayId = player.pathwayId || this._inferBestPathwayFor(player);
      } else {
        var self = this;
        var prevPhase = this.state.phase;
        var hasPath = !!player.pathwayId;
        this._openPrompt({
          type: 'pick_pathway',
          playerId: player.id,
          title: hasPath ? '选择晋升途径（可消耗理智转入相邻途径）' : '选择你的神之途径',
          desc: hasPath
            ? ('使用【' + card.title + '】晋升序列' + check.nextSeq + '，可沿本途径免费晋升，或消耗理智转入同源相邻途径：')
            : ('你将使用【' + card.title + '】服食序列9魔药，请选择开启哪一条活跃途径：'),
          options: choices.map(function (item) {
            var p = G.PATHWAY_MAP[item.pathwayId];
            var tag = item.isSwitch
              ? ('【相邻转途 -' + item.sanityCost + '理智】')
              : (hasPath ? '【本途径 · 0理智】' : '');
            return {
              id: item.pathwayId,
              label: p.symbol + ' ' + tag + p.name + ' · 序列' + check.nextSeq + ' ' + p.seqNames[check.nextSeq],
              color: p.color
            };
          }),
          onResolve: function (pid) {
            self.state.phase = prevPhase;
            self.promoteWithCard(playerId, cardUid, pid);
          }
        });
        return true;
      }
    }

    var finalPathwayId = chosenPathwayId || check.targetPathwayId;
    var nextSeq = check.nextSeq;
    var oldPathway = player.pathwayId;
    var didSwitch = !!(oldPathway && finalPathwayId && oldPathway !== finalPathwayId);
    var switchSanityCost = didSwitch ? G.getSwitchSanityCost(nextSeq) : 0;

    // 二次校验理智值是否足够转途
    if (didSwitch && player.sanity < switchSanityCost) {
      this.log('⚠️ ' + player.name + ' 理智不足（需要 ' + switchSanityCost + ' 点理智），无法强行转途！', 'bad');
      this.emit();
      return false;
    }

    // 消耗卡牌
    player.hand.splice(cardIdx, 1);
    this.state.discardPile.push(card);

    player.pathwayId = finalPathwayId;
    player.currentSeq = nextSeq;
    player.promotionsThisTurn++;

    var pInfo = G.PATHWAY_MAP[finalPathwayId];
    var seqName = pInfo.seqNames[nextSeq];
    player.ascensionHistory.push({
      seq: nextSeq,
      pathwayId: finalPathwayId,
      seqName: seqName,
      switched: didSwitch
    });

    if (didSwitch) {
      player.switchCount++;
      var oldInfo = G.PATHWAY_MAP[oldPathway];
      this.log(
        '🔀 【相邻转途 -' + switchSanityCost + '理智】' + player.name +
        ' 由「' + oldInfo.name + '」转入「' + pInfo.name + '」，晋升 序列' + nextSeq + '·' + seqName + '！',
        'epic'
      );
      this.pushFx('switch', '🔀 相邻转途 (-' + switchSanityCost + '理智)', player.name + '：' + oldInfo.name + ' ➔ ' + pInfo.name + ' · 序列' + nextSeq + ' ' + seqName);
      // 晋升序列0直接成神获胜，无需再因扣理智中断（保留相邻转途的专属特效不被覆盖）
      if (nextSeq > 0) {
        this.changeSanity(player, -switchSanityCost, true);
      }
    } else {
      this.log('🧪 ' + player.name + ' 服食魔药，晋升【' + pInfo.name + ' · 序列' + nextSeq + ' ' + seqName + '】！', nextSeq <= 4 ? 'epic' : 'good');
      this.pushFx('promote', '✦ 服食晋升 · 序列' + nextSeq + ' ' + seqName + ' ✦', player.name + '（' + pInfo.name + '途径）');
    }

    // 序列0 登神直接获胜！
    if (nextSeq === 0) {
      this._finishWithTrueGodVictory(player);
      return true;
    }

    // 消化检定：单回合连升第 3 次及以上，每次额外扣 1 理智
    if (player.promotionsThisTurn >= 3) {
      this.log('⚠️ ' + player.name + ' 单回合连续服食魔药未完全消化，理智 -1！', 'bad');
      this.changeSanity(player, -1);
    }

    this.emit();
    return true;
  };

  Engine.prototype._finishWithTrueGodVictory = function (player) {
    var pInfo = G.PATHWAY_MAP[player.pathwayId];
    player.isGod = true;
    player.sanity = player.maxSanity;
    this.clearTimers();
    this.state.phase = 'gameover';
    this.state.pendingPrompt = null;
    this.state.branchChoice = null;
    this.state.winner = player;
    this.state.victoryInfo = {
      tier: 'true_god',
      badge: '👑 序列0 · 真神登临',
      title: player.name + ' 登临神座，成就真神【' + pInfo.godName + '】！',
      subtitle: '历经 ' + this.state.turnNumber + ' 个回合（相邻转途 ' + player.switchCount + ' 次），率先集齐完整序列 9→0，赢得本局胜利！'
    };
    this.log('🏆👑 ' + this.state.victoryInfo.title, 'epic');
    this.emit();
  };

  // ==================== 灰雾析出（熔炼保底） ====================

  Engine.prototype.getSmeltCost = function (player) {
    var nextSeq = player.currentSeq - 1;
    if (nextSeq >= 5) return 2; // 序列9~5 仅需 2 张
    if (nextSeq >= 1) return 3; // 序列4~1 需 3 张
    var tile = G.BOARD_TILES[player.pos];
    return (tile.type === 'market' || tile.type === 'altar') ? 3 : 4;
  };

  Engine.prototype.canSmelt = function (player, freeBonus) {
    if (player.isGod) return false;
    if (!freeBonus && player.smeltedThisTurn) return false;
    return player.hand.length >= this.getSmeltCost(player);
  };

  Engine.prototype.startSmelt = function (playerId, freeBonus, onDone) {
    var player = this.state.players[playerId];
    var cost = freeBonus ? Math.min(2, this.getSmeltCost(player)) : this.getSmeltCost(player);
    if (player.hand.length < cost) return false;

    var self = this;
    var prevPhase = this.state.phase;
    var nextSeq = player.currentSeq - 1;
    var targetPathway = player.pathwayId || this._inferBestPathwayFor(player);

    if (player.isAI) {
      var sorted = this._sortCardsByUtility(player, true);
      for (var i = 0; i < cost; i++) {
        this.discardCardByUid(player, sorted[i].uid);
      }
      if (!freeBonus) player.smeltedThisTurn = true;
      var gained = this.grantNeededNextSeqCard(player, targetPathway);
      this.log('⚗️ ' + player.name + ' 借灰雾析出 ' + cost + ' 张牌，凝聚出【' + this.formatCardName(gained) + '】！', 'good');
      this.pushFx('smelt', '⚗️ 灰雾析出凝聚成功', player.name + ' 凝聚【' + this.formatCardName(gained) + '】');
      this.emit();
      if (onDone) onDone();
      return true;
    }

    var switchChoices = this.getSwitchablePathways(player, nextSeq).filter(function (item) {
      return item.allowed;
    });
    var smeltPathwayIds = switchChoices.map(function (item) { return item.pathwayId; });
    var allowPickSmeltPathway = !player.pathwayId || smeltPathwayIds.length > 1;

    this._openPrompt({
      type: 'smelt_select',
      playerId: player.id,
      cost: cost,
      freeBonus: !!freeBonus,
      needPickPathway: allowPickSmeltPathway,
      defaultPathwayId: player.pathwayId || smeltPathwayIds[0],
      switchChoices: switchChoices,
      title: '灰雾析出 · 定向凝聚魔药',
      desc: allowPickSmeltPathway && player.pathwayId
        ? ('请选择 ' + cost + ' 张多余手牌投入灰雾，可凝聚本途径或同源相邻途径的【序列' + nextSeq + '】魔药（服食相邻途径需耗对应理智）：')
        : (player.pathwayId
          ? ('请选择 ' + cost + ' 张多余手牌投入灰雾，定向凝聚【' + G.PATHWAY_MAP[player.pathwayId].name + ' · 序列' + nextSeq + ' ' + G.PATHWAY_MAP[player.pathwayId].seqNames[nextSeq] + '】！')
          : ('请选择 ' + cost + ' 张手牌投入灰雾，并选定一条途径凝聚其【序列9】魔药！')),
      cards: player.hand.slice(),
      pathways: smeltPathwayIds,
      onResolve: function (res) {
        self.state.phase = prevPhase;
        if (!res || res.cancelled) {
          self.emit();
          if (onDone) onDone();
          return;
        }
        var uids = res.cardUids || [];
        if (uids.length !== cost) {
          self.emit();
          if (onDone) onDone();
          return;
        }
        for (var j = 0; j < uids.length; j++) {
          self.discardCardByUid(player, uids[j]);
        }
        if (!freeBonus) player.smeltedThisTurn = true;
        var pid = res.pathwayId || player.pathwayId || self.state.activePathways[0];
        var card = self.grantNeededNextSeqCard(player, pid);
        self.log('⚗️ ' + player.name + ' 投入 ' + cost + ' 张牌于灰雾，凝聚【' + self.formatCardName(card) + '】！', 'good');
        self.pushFx('smelt', '⚗️ 灰雾析出凝聚成功', player.name + ' 凝聚【' + self.formatCardName(card) + '】');
        self.emit();
        if (onDone) onDone();
      }
    });
    return true;
  };

  // ==================== 奇物指令牌使用 ====================

  Engine.prototype.useRelicCard = function (playerId, cardUid, onAfter) {
    var player = this.state.players[playerId];
    if (!this.canPlayerActNow(player)) return false;

    var idx = player.hand.findIndex(function (c) { return c.uid === cardUid && c.kind === 'relic'; });
    if (idx < 0) return false;

    var card = player.hand.splice(idx, 1)[0];
    this.state.discardPile.push(card);
    this.log('✨ ' + player.name + ' 发动奇物【' + card.title + '】！', 'epic');

    var self = this;
    var finish = function () {
      self.emit();
      if (onAfter) onAfter();
    };

    if (card.relicId === 'fate_dice') {
      player.controlDice = true;
      this.log('🎲 ' + player.name + ' 获得「命运控骰」，下次掷骰可自选 1~6 点！', 'good');
      this.pushFx('control', '🎯 获得命运控骰！', player.name + ' 下次掷骰可自选 1~6 点');
      finish();
    } else if (card.relicId === 'requiem_hymn') {
      this.changeSanity(player, 3, true);
      var d = this.drawCards(player, 1, { silentFx: true });
      this.log('🌙 安魂圣歌抚平疯狂，' + player.name + ' 理智+3 并摸到【' + this.formatCardName(d[0]) + '】。', 'good');
      this.pushFx('heal', '🌙 安魂圣歌奏响', player.name + ' 理智回升并摸取 1 张牌');
      finish();
    } else if (card.relicId === 'tarot_pray') {
      var c = this.grantNeededNextSeqCard(player);
      this.log('🏛️ 愚者回应了祈祷！' + player.name + ' 定向获得【' + this.formatCardName(c) + '】！', 'epic');
      this.pushFx('smelt', '🏛️ 塔罗会祈祷回应', player.name + ' 定向获得【' + this.formatCardName(c) + '】');
      finish();
    } else if (card.relicId === 'steal_glove') {
      var prevPhase = this.state.phase;
      this._promptStealFromOpponent(player, 'random', function () {
        self.state.phase = prevPhase;
        finish();
      });
    } else if (card.relicId === 'spirit_door') {
      var prevP = this.state.phase;
      this.state.phase = 'moving';
      this.state.chainDepth = 0;
      this.emit();
      this._movePlayerSteps(player, 3, true, function () {
        if (self.state.phase !== 'gameover' && !self.state.pendingPrompt) {
          if (player.extraRolls > 0) {
            player.extraRolls--;
            self.state.phase = 'pre_roll';
          } else {
            self.state.phase = prevP;
          }
        }
        finish();
      });
    } else {
      finish();
    }
    return true;
  };

  // ==================== 掷骰与移动 ====================

  Engine.prototype.rollDice = function (chosenNumber) {
    var player = this.currentPlayer();
    if (!player || this.state.phase !== 'pre_roll' || this.state.pendingPrompt) return false;

    var steps;
    var usedControl = false;

    if (chosenNumber >= 1 && chosenNumber <= 6 && player.controlDice) {
      steps = chosenNumber;
      player.controlDice = false;
      usedControl = true;
    } else {
      steps = Math.floor(Math.random() * 6) + 1;
    }

    var actualSteps = steps;
    if (player.slowPenalty > 0) {
      actualSteps = Math.max(1, steps - player.slowPenalty);
      this.log('⛓️ ' + player.name + ' 受减速影响，移动步数由 ' + steps + ' 减为 ' + actualSteps + ' 格！', 'bad');
      player.slowPenalty = 0;
    }

    this.state.lastDice = {
      value: steps,
      actual: actualSteps,
      controlled: usedControl,
      playerName: player.name,
      playerAvatar: player.avatar,
      playerColor: player.color,
      isAI: !!player.isAI
    };
    this.state.rollingAnim = true;
    this.state.phase = 'moving';
    this.state.chainDepth = 0;
    this.state._lastResolveHeavy = false;
    this._setBanner('🎲', player.name + (usedControl ? ' 发动命运控骰…' : ' 正在掷骰…'), '神秘魔骰旋转中', usedControl ? 'good' : 'normal');
    this.emit();

    var self = this;
    this._schedule(function () {
      self.state.rollingAnim = false;
      var rollDesc = player.name + ' 掷出 ' + steps + ' 点' +
        (actualSteps !== steps ? '（减速后前进 ' + actualSteps + ' 格）' : '，准备前进 ' + actualSteps + ' 格');
      self.log(
        (usedControl ? '🎯 【命运控骰】' : '🎲 ') +
        player.name + ' 掷出 ' + steps + ' 点' +
        (actualSteps !== steps ? '（实际前进 ' + actualSteps + ' 格）' : '') + '。',
        usedControl ? 'epic' : 'normal'
      );
      self._setBanner(usedControl ? '🎯' : '🎲', player.name + ' 掷出 ' + steps + ' 点！', rollDesc, usedControl ? 'great' : 'good');
      self.pushFx(usedControl ? 'control' : 'dice', (usedControl ? '🎯 命运控骰 · ' : '🎲 ') + player.name + ' 掷出 ' + steps + ' 点', '即将前进 ' + actualSteps + ' 格');
      self.emit();

      // 骰子定格展示后再逐格行走，让玩家清晰看清掷出的点数
      var revealPause = player.isAI ? 1050 : 520;
      self._schedule(function () {
        self._movePlayerSteps(player, actualSteps, true, function () {
          if (self.state.phase === 'gameover') return;
          if (player.extraRolls > 0) {
            player.extraRolls--;
            self.state.phase = 'pre_roll';
            self.log('🃏 ' + player.name + ' 触发额外行动机会，可以再次掷骰！', 'epic');
            self._setBanner('🃏', player.name + ' 获得额外掷骰！', '准备再次掷骰前进', 'great');
            self.emit();
            if (player.isAI) {
              self._schedule(self._runAITurn.bind(self), 1200);
            }
            return;
          }
          self.state.phase = 'post_roll';
          self.emit();
          if (player.isAI) {
            var postDelay = self.state._lastResolveHeavy ? 1850 : 1350;
            self._schedule(self._runAIPostRoll.bind(self), postDelay);
          }
        });
      }, revealPause);
    }, usedControl ? 460 : 760);

    return true;
  };

  Engine.prototype._movePlayerSteps = function (player, steps, triggerTile, onComplete) {
    var self = this;
    var remaining = Math.abs(steps);
    var dir = steps >= 0 ? 1 : -1;
    var stepDelay = player.isAI ? 340 : 240;

    function advanceTo(nextPos) {
      self.state.aiChosenEdge = null;
      player.pos = nextPos;
      remaining--;

      // 经过起点格「灰雾之上」
      if (dir > 0 && player.pos === 0 && remaining > 0) {
        self.drawCards(player, 1);
        self.changeSanity(player, 1);
        self.log('🌫️ ' + player.name + ' 经过「灰雾之上」，理智+1 并摸 1 张牌。', 'good');
      }

      self.emit();
      self._schedule(stepOnce, stepDelay);
    }

    function stepOnce() {
      if (remaining <= 0) {
        if (triggerTile) {
          var landedTile = G.BOARD_TILES[player.pos];
          if (landedTile) {
            self._setBanner(
              landedTile.icon,
              player.name + ' 抵达「' + landedTile.name + '」',
              landedTile.desc,
              landedTile.type === 'discard' ? 'bad' : 'normal'
            );
            self.emit();
          }
          var landPause = player.isAI ? 520 : 200;
          self._schedule(function () {
            self._resolveTile(player, onComplete);
          }, landPause);
        } else if (onComplete) {
          onComplete();
        }
        return;
      }

      if (dir < 0) {
        advanceTo(G.getPrevTile(player.pos));
        return;
      }

      var candidates = G.getNextTiles(player.pos);
      if (candidates.length === 1) {
        advanceTo(candidates[0]);
        return;
      }

      // 抵达星轨分岔口！
      if (player.isAI) {
        var bestNext = self._aiChooseBranch(player, candidates, remaining);
        var curTile = G.BOARD_TILES[player.pos];
        var bLabel = (curTile && curTile.branchNames && curTile.branchNames[bestNext])
          ? curTile.branchNames[bestNext]
          : G.BOARD_TILES[bestNext].name;
        self.state.aiChosenEdge = { from: player.pos, to: bestNext };
        self.log('🧭 ' + player.name + ' 在「' + curTile.name + '」选择了【' + bLabel + '】！', 'info');
        self._setBanner('🧭', player.name + ' 分叉选路', '在「' + curTile.name + '」切入【' + bLabel + '】', 'good');
        self.emit();
        self._schedule(function () {
          advanceTo(bestNext);
        }, 680);
        return;
      }

      // 人类玩家直接在棋盘上选择分叉方向（不遮挡地图）
      var forkTile = G.BOARD_TILES[player.pos];
      self.state.phase = 'choosing_branch';
      self.state.branchChoice = {
        playerId: player.id,
        fromPos: player.pos,
        fromName: forkTile ? forkTile.name : '星轨分岔口',
        remainingSteps: remaining,
        options: candidates.map(function (nextIdx) {
          var t = G.BOARD_TILES[nextIdx];
          var previewIdx = nextIdx;
          var hops = remaining - 1;
          while (hops > 0) {
            var nxt = G.getNextTiles(previewIdx);
            previewIdx = nxt[0];
            hops--;
          }
          var destTile = G.BOARD_TILES[previewIdx];
          return {
            nextPos: nextIdx,
            lane: t.lane,
            label: (forkTile && forkTile.branchNames && forkTile.branchNames[nextIdx]) || t.name,
            firstTileName: t.shortName,
            destPos: previewIdx,
            destName: destTile ? destTile.shortName : ''
          };
        }),
        onPick: function (chosenNextPos) {
          self.state.branchChoice = null;
          self.state.phase = 'moving';
          var chosenLabel = (forkTile && forkTile.branchNames && forkTile.branchNames[chosenNextPos])
            ? forkTile.branchNames[chosenNextPos]
            : G.BOARD_TILES[chosenNextPos].name;
          self.log('🧭 ' + player.name + ' 选择路线：【' + chosenLabel + '】。', 'info');
          advanceTo(chosenNextPos);
        }
      };
      self.emit();
    }

    stepOnce();
  };

  Engine.prototype.chooseBranch = function (nextPos) {
    var bc = this.state.branchChoice;
    if (!bc || this.state.phase !== 'choosing_branch') return false;
    var valid = bc.options.some(function (o) { return o.nextPos === nextPos; });
    if (!valid) return false;
    var fn = bc.onPick;
    if (typeof fn === 'function') fn(nextPos);
    return true;
  };

  // ==================== 28 格落点结算 ====================

  Engine.prototype._resolveTile = function (player, done) {
    var tile = G.BOARD_TILES[player.pos];
    var self = this;

    this._setBanner(
      tile.icon,
      player.name + ' · ' + tile.name,
      tile.desc,
      tile.type === 'discard' ? 'bad' : 'normal'
    );
    if (tile.type === 'event' || tile.type === 'steal' || tile.type === 'discard' || tile.type === 'tarot' || tile.type === 'altar') {
      this.state._lastResolveHeavy = true;
    }

    switch (tile.type) {
      case 'start':
        this.drawCards(player, 2);
        player.sanity = player.maxSanity;
        this.log('🌫️ ' + player.name + ' 停留在「灰雾之上」，理智回满并摸 2 张牌！', 'good');
        this.emit();
        return done();

      case 'draw': {
        var drawn = this.drawCards(player, tile.amount || 1, { preferOwn: !!tile.preferOwn });
        this.log(
          tile.icon + ' ' + player.name + ' 在「' + tile.name + '」摸到 ' + drawn.length + ' 张牌' +
          (tile.preferOwn ? '（占卜定向）' : '') + '。',
          'good'
        );
        this.emit();
        return done();
      }

      case 'purify':
        this.changeSanity(player, tile.heal || 2);
        if (tile.draw) this.drawCards(player, tile.draw, { silentFx: true });
        this.log(tile.icon + ' ' + player.name + ' 在「' + tile.name + '」祈祷净化，回复理智并摸牌。', 'good');
        this.emit();
        return done();

      case 'control':
        player.controlDice = true;
        if (tile.heal) this.changeSanity(player, tile.heal);
        this.log(tile.icon + ' ' + player.name + ' 抵达「' + tile.name + '」，获得「命运控骰」（下次自选 1~6 点）！', 'epic');
        this.pushFx('control', '🎯 命运控骰就绪！', player.name + ' 下次可自由指定 1~6 点');
        this.emit();
        return done();

      case 'boost':
        if (tile.draw) this.drawCards(player, tile.draw);
        if (this.state.chainDepth >= 2) {
          this.log(tile.icon + ' 灵界波动平息，' + player.name + ' 停留在「' + tile.name + '」。', 'info');
          this.emit();
          return done();
        }
        this.state.chainDepth++;
        this.log(tile.icon + ' ' + player.name + ' 触发「' + tile.name + '」，额外向前多走 ' + tile.steps + ' 格！', 'good');
        this.pushFx('boost', '⚡ ' + tile.name + ' · 多走 ' + tile.steps + ' 格！', player.name + ' 借道灵界疾行');
        this.emit();
        return this._schedule(function () {
          self._movePlayerSteps(player, tile.steps, true, done);
        }, 380);

      case 'discard': {
        if (tile.abyssBargain && player.currentSeq <= 4 && player.sanity >= 3) {
          if (player.isAI) {
            this.changeSanity(player, -2);
            this.drawCards(player, 1, { preferHigh: true });
            this.log('🔥 ' + player.name + ' 聆听深渊低语，承受理智-2换取 1 张高阶特性！', 'chaos');
            this.emit();
            return done();
          }
          this._openPrompt({
            type: 'choice',
            playerId: player.id,
            title: '🔥 深渊低语 · 半神抉择',
            desc: '作为半神，你可以选择承受更深的疯狂来换取高序列力量：',
            options: [
              { id: 'bargain', label: '🩸 理智 -2，获取 1 张高序列特性（不弃牌）', tone: 'epic' },
              { id: 'normal', label: '🛡️ 理智 -1，弃置 1 张手牌', tone: 'normal' }
            ],
            onResolve: function (choice) {
              if (choice === 'bargain') {
                self.changeSanity(player, -2);
                self.drawCards(player, 1, { preferHigh: true });
                self.log('🔥 ' + player.name + ' 与深渊交易，理智-2 获得高序列补给！', 'epic');
                self.emit();
                return done();
              } else {
                self.changeSanity(player, -1);
                self._promptDiscardCard(player, '深渊侵蚀，请选择弃置 1 张手牌：', done);
              }
            }
          });
          return;
        }

        if (tile.sanityLoss) this.changeSanity(player, -tile.sanityLoss);
        if (player.hand.length === 0) {
          if (!tile.sanityLoss) {
            this.drawCards(player, 1, { silentFx: true });
            this.log(tile.icon + ' ' + player.name + ' 两手空空，反倒拾获 1 张遗落卡牌！', 'info');
          } else {
            this.log(tile.icon + ' ' + player.name + ' 踏入「' + tile.name + '」，已无手牌可弃。', 'bad');
          }
          this.emit();
          return done();
        }
        return this._promptDiscardCard(player, tile.icon + ' 踏入「' + tile.name + '」，被迫弃置 1 张手牌：', done);
      }

      case 'steal':
        return this._promptStealFromOpponent(player, tile.mode || 'random', done);

      case 'tarot':
        return this._resolveTarotGathering(player, done);

      case 'market':
        return this._resolveBlackMarket(player, tile, done);

      case 'altar': {
        if (tile.altarKind === 'sefirah') {
          var c = this.drawCards(player, 1, { preferHigh: true })[0];
          this.log('👑 ' + player.name + ' 朝拜「源质祭坛」，获得高阶特性补给【' + this.formatCardName(c) + '】！', 'epic');
        } else {
          this.drawCards(player, 2, { preferHigh: true });
          this.log('⚔️ ' + player.name + ' 探索「白银城废墟」，带回 2 张珍贵非凡卡牌！', 'good');
        }
        this.emit();
        return done();
      }

      case 'event':
        return this._triggerRandomEvent(player, done);

      default:
        this.emit();
        return done();
    }
  };

  Engine.prototype._resolveTarotGathering = function (player, done) {
    var self = this;
    var candidates = [this.drawOne(), this.drawOne(), this.drawOne()];

    if (player.isAI) {
      var bestIdx = 0;
      var bestScore = -999;
      for (var j = 0; j < candidates.length; j++) {
        var sc = this._scoreCardFor(player, candidates[j]);
        if (sc > bestScore) { bestScore = sc; bestIdx = j; }
      }
      var picked = candidates.splice(bestIdx, 1)[0];
      player.hand.push(picked);
      this.state.discardPile = this.state.discardPile.concat(candidates);
      this.log('🏛️ ' + player.name + ' 参加「塔罗聚会」，从三张牌中挑选了【' + this.formatCardName(picked) + '】！', 'good');
      this.emit();
      return done();
    }

    this._openPrompt({
      type: 'pick_card',
      playerId: player.id,
      title: '🏛️ 塔罗聚会 · 三选一',
      desc: '灰雾之上浮现三张神秘卡牌，请挑选最契合你的 1 张加入手牌：',
      cards: candidates,
      onResolve: function (uid) {
        var chosen = null;
        for (var k = 0; k < candidates.length; k++) {
          if (candidates[k].uid === uid && !chosen) {
            chosen = candidates[k];
          } else {
            self.state.discardPile.push(candidates[k]);
          }
        }
        if (!chosen) chosen = candidates[0];
        player.hand.push(chosen);
        self.log('🏛️ ' + player.name + ' 在塔罗聚会选中了【' + self.formatCardName(chosen) + '】！', 'good');
        self.emit();
        done();
      }
    });
  };

  Engine.prototype._resolveBlackMarket = function (player, tile, done) {
    var self = this;
    var can2For1 = player.hand.length >= 2;
    var canCycle = !!tile.freeCycle && player.hand.length >= 1;

    if (player.isAI) {
      if (can2For1 && player.hand.length >= 3) {
        return this.startSmelt(player.id, true, done);
      }
      this.drawCards(player, 1);
      this.log(tile.icon + ' ' + player.name + ' 逛了一圈「' + tile.name + '」，顺手购入 1 张牌。', 'good');
      this.emit();
      return done();
    }

    var options = [{ id: 'draw', label: '🃏 直接摸取 1 张牌（稳妥补牌）', tone: 'normal' }];
    if (can2For1) {
      options.unshift({ id: 'smelt', label: '⚗️ 2 换 1 定向检索急需的下一阶序列牌！（不占本回合熔炼次数）', tone: 'epic' });
    }
    if (canCycle) {
      options.push({ id: 'cycle', label: '⚙️ 蒸汽置换：弃置 1 张牌，重抽 2 张新牌', tone: 'good' });
    }

    this._openPrompt({
      type: 'choice',
      playerId: player.id,
      title: tile.icon + ' ' + tile.name,
      desc: '请选择你的神秘学交易方式：',
      options: options,
      onResolve: function (choice) {
        if (choice === 'smelt') {
          self.startSmelt(player.id, true, done);
        } else if (choice === 'cycle') {
          self._promptDiscardCard(player, '选择弃置 1 张牌以重抽 2 张新牌：', function () {
            self.drawCards(player, 2);
            self.log('⚙️ ' + player.name + ' 完成蒸汽工坊置换，重抽 2 张牌！', 'good');
            self.emit();
            done();
          }, true);
        } else {
          self.drawCards(player, 1);
          self.log(tile.icon + ' ' + player.name + ' 在「' + tile.name + '」购得 1 张牌。', 'good');
          self.emit();
          done();
        }
      }
    });
  };

  // ==================== 10 种精选随机命运事件 ====================

  Engine.prototype._triggerRandomEvent = function (player, done) {
    var ev = G.RANDOM_EVENTS[Math.floor(Math.random() * G.RANDOM_EVENTS.length)];
    var self = this;

    this._setBanner(
      ev.icon,
      player.name + ' 触发「' + ev.name + '」',
      ev.desc,
      ev.tone
    );
    this.state._lastResolveHeavy = true;
    this.log('📜 【命运事件】' + player.name + ' 触发「' + ev.name + '」— ' + ev.desc, ev.tone === 'bad' ? 'bad' : 'epic');
    this.pushFx('event', ev.icon + ' ' + player.name + ' · ' + ev.name, ev.desc);

    switch (ev.id) {
      case 'potion_clue':
        this.drawCards(player, 2, { silentFx: true });
        this.emit();
        return done();

      case 'amon_monocle':
        return this._promptStealFromOpponent(player, 'random', done);

      case 'traveler_blink':
        if (this.state.chainDepth < 2) {
          this.state.chainDepth++;
          this.emit();
          return this._schedule(function () {
            self._movePlayerSteps(player, 3, true, done);
          }, 420);
        }
        this.drawCards(player, 1, { silentFx: true });
        this.emit();
        return done();

      case 'wheel_blessing':
        player.controlDice = true;
        this.drawCards(player, 1, { silentFx: true });
        this.emit();
        return done();

      case 'true_creator_raving':
        this.changeSanity(player, -1, true);
        return this._promptDiscardCard(player, '真实造物主的呓语回荡耳畔，弃置 1 张手牌：', done);

      case 'gray_fog_blessing': {
        var gained = this.grantNeededNextSeqCard(player);
        this.log('🌫️ 灰雾回应祈祷，' + player.name + ' 定向获得【' + this.formatCardName(gained) + '】！', 'epic');
        this.emit();
        return done();
      }

      case 'spirit_turbulence':
        this.drawCards(player, 1, { silentFx: true });
        this.emit();
        return this._schedule(function () {
          self._movePlayerSteps(player, -2, false, done);
        }, 380);

      case 'tarot_exchange':
        return this._promptStealFromOpponent(player, 'swap', done);

      case 'justice_sponsor':
        this.changeSanity(player, 2, true);
        this.drawCards(player, 1, { silentFx: true });
        this.emit();
        return done();

      case 'fool_trick':
        player.extraRolls++;
        this.emit();
        return done();

      default:
        this.drawCards(player, 1, { silentFx: true });
        this.emit();
        return done();
    }
  };

  // ==================== 偷牌 / 弃牌 / 选目标 ====================

  Engine.prototype._promptDiscardCard = function (player, desc, done, ignoreShield) {
    var self = this;
    if (!ignoreShield && player.shield) {
      player.shield = false;
      this.log('🛡️ ' + player.name + ' 的「隐秘护盾」抵消了本次弃牌！', 'good');
      this.emit();
      return done();
    }
    if (player.hand.length === 0) {
      this.emit();
      return done();
    }
    if (player.isAI) {
      var sorted = this._sortCardsByUtility(player, true);
      var discarded = this.discardCardByUid(player, sorted[0].uid);
      this.log('🗑️ ' + player.name + ' 弃置了【' + this.formatCardName(discarded) + '】。', 'bad');
      this.emit();
      return done();
    }
    this._openPrompt({
      type: 'pick_card',
      playerId: player.id,
      title: '弃置手牌',
      desc: desc,
      cards: player.hand.slice(),
      onResolve: function (uid) {
        var c = self.discardCardByUid(player, uid);
        if (c) self.log('🗑️ ' + player.name + ' 弃置了【' + self.formatCardName(c) + '】。', 'bad');
        self.emit();
        done();
      }
    });
  };

  Engine.prototype._promptTargetOpponent = function (player, title, onTarget, requireCards) {
    var self = this;
    var targets = this.state.players.filter(function (p) {
      if (p.id === player.id) return false;
      if (requireCards && p.hand.length === 0) return false;
      return true;
    });

    if (targets.length === 0) {
      onTarget(null);
      return;
    }

    if (player.isAI || targets.length === 1) {
      var chosen = targets.slice().sort(function (a, b) {
        var scoreA = (10 - a.currentSeq) * 8 + a.hand.length;
        var scoreB = (10 - b.currentSeq) * 8 + b.hand.length;
        return scoreB - scoreA;
      })[0];
      onTarget(chosen);
      return;
    }

    this._openPrompt({
      type: 'pick_player',
      playerId: player.id,
      title: title,
      targets: targets,
      onResolve: function (targetId) {
        var t = self.state.players[targetId] || targets[0];
        onTarget(t);
      }
    });
  };

  Engine.prototype._promptStealFromOpponent = function (player, mode, done) {
    var self = this;
    var titleMap = {
      random: '🧤 选择一名对手，随机窃取 1 张手牌',
      peek: '🕵️ 暗影掠夺：选择一名对手，窥视 2 张并精准夺走 1 张',
      swap: '🧐 偷盗者集会：选择一名对手，随机交换 1 张牌',
      slow: '🎭 秘偶剧院：选择一名对手，窃取 1 张牌并令其减速'
    };

    this._promptTargetOpponent(player, titleMap[mode] || titleMap.random, function (target) {
      if (!target || target.hand.length === 0) {
        self.drawCards(player, 1);
        self.log('🧤 对手两手空空，' + player.name + ' 顺手摸了 1 张牌。', 'info');
        self.emit();
        return done();
      }

      if (mode === 'slow') target.slowPenalty += 1;

      if (mode === 'swap' && player.hand.length > 0) {
        var myIdx = Math.floor(Math.random() * player.hand.length);
        var theirIdx = Math.floor(Math.random() * target.hand.length);
        var myCard = player.hand.splice(myIdx, 1)[0];
        var theirCard = target.hand.splice(theirIdx, 1)[0];
        player.hand.push(theirCard);
        target.hand.push(myCard);
        self.log('🧐 ' + player.name + ' 与 ' + target.name + ' 互换了 1 张手牌！', 'epic');
        self.pushFx('steal', '🧐 偷盗换牌！', player.name + ' 与 ' + target.name + ' 互换 1 张手牌');
        self.emit();
        return done();
      }

      if (mode === 'peek' && !player.isAI && target.hand.length >= 2) {
        var sample = shuffle(target.hand).slice(0, 2);
        self._openPrompt({
          type: 'pick_card',
          playerId: player.id,
          title: '🕵️ 窥视 ' + target.name + ' 的手牌',
          desc: '挑选其中 1 张直接夺为己有！',
          cards: sample,
          onResolve: function (uid) {
            var idx = target.hand.findIndex(function (c) { return c.uid === uid; });
            if (idx >= 0) {
              var stolen = target.hand.splice(idx, 1)[0];
              stolen._fresh = true;
              player.hand.push(stolen);
              self.log('🕵️ ' + player.name + ' 精准窃取了 ' + target.name + ' 的【' + self.formatCardName(stolen) + '】！', 'epic');
              self.pushFx('steal', '🕵️ 精准窃密得手！', player.name + ' 从 ' + target.name + ' 夺取【' + self.formatCardName(stolen) + '】');
            }
            self.emit();
            done();
          }
        });
        return;
      }

      var rIdx = Math.floor(Math.random() * target.hand.length);
      var stolenCard = target.hand.splice(rIdx, 1)[0];
      stolenCard._fresh = true;
      player.hand.push(stolenCard);
      self.log(
        '🧤 ' + player.name + ' 从 ' + target.name + ' 手中窃取了【' + self.formatCardName(stolenCard) + '】' +
        (mode === 'slow' ? '，并令其下回合移动 -1 格！' : '！'),
        'epic'
      );
      self.pushFx('steal', '🧤 窃取手牌成功！', player.name + ' 从 ' + target.name + ' 偷得 1 张牌');
      self.emit();
      done();
    }, true);
  };

  // ==================== 回合结束与切换 ====================

  Engine.prototype.endTurn = function () {
    var player = this.currentPlayer();
    if (!player || this.state.phase !== 'post_roll' || this.state.pendingPrompt) return false;

    var self = this;
    if (player.hand.length > MAX_HAND) {
      var excess = player.hand.length - MAX_HAND;
      if (player.isAI) {
        var sorted = this._sortCardsByUtility(player, true);
        for (var i = 0; i < excess; i++) {
          this.discardCardByUid(player, sorted[i].uid);
        }
        this.log('📦 ' + player.name + ' 手牌超出上限，弃置了 ' + excess + ' 张多余牌。', 'info');
      } else {
        this._openPrompt({
          type: 'smelt_select',
          playerId: player.id,
          cost: excess,
          needPickPathway: false,
          noCancel: true,
          title: '手牌超过上限（' + MAX_HAND + ' 张）',
          desc: '请先选择弃置 ' + excess + ' 张多余手牌，然后结束回合：',
          cards: player.hand.slice(),
          onResolve: function (res) {
            var uids = (res && res.cardUids) || [];
            for (var j = 0; j < uids.length; j++) {
              self.discardCardByUid(player, uids[j]);
            }
            self.state.phase = 'post_roll';
            self._advanceToNextPlayer();
          }
        });
        return true;
      }
    }

    this._advanceToNextPlayer();
    return true;
  };

  Engine.prototype._advanceToNextPlayer = function () {
    var n = this.state.players.length;
    var safety = 0;

    while (safety < n + 1) {
      safety++;
      this.state.currentPlayerIndex = (this.state.currentPlayerIndex + 1) % n;
      if (this.state.currentPlayerIndex === 0) {
        this.state.turnNumber++;
      }

      var nextP = this.currentPlayer();
      nextP.promotionsThisTurn = 0;
      nextP.smeltedThisTurn = false;
      nextP.extraRolls = 0;

      if (nextP.skipNextTurn) {
        nextP.skipNextTurn = false;
        this.log('⏸️ ' + nextP.avatar + ' ' + nextP.name + ' 本回合处于失控休整状态，跳过行动。', 'bad');
        continue;
      }

      this.state.phase = 'pre_roll';
      this.log('▶️ 第 ' + this.state.turnNumber + ' 回合 — 轮到 ' + nextP.avatar + ' ' + nextP.name + ' 行动。', 'turn');
      if (nextP.isAI) {
        this._setBanner(nextP.avatar, '轮到 ' + nextP.name + '（AI）行动', '正在检视手牌并规划路线…', 'normal');
      } else {
        this._setBanner(nextP.avatar, '轮到 ' + nextP.name + ' 行动', '可先晋升/使用奇物，或点击魔骰掷骰前进', 'good');
      }
      this.emit();

      if (nextP.isAI) {
        this._schedule(this._runAITurn.bind(this), 950);
      }
      return;
    }

    this.state.phase = 'pre_roll';
    this.emit();
    var fallbackP = this.currentPlayer();
    if (fallbackP && fallbackP.isAI) {
      this._schedule(this._runAITurn.bind(this), 950);
    }
  };

  // ==================== 弹窗管理 ====================

  Engine.prototype._openPrompt = function (promptObj) {
    this.state.phase = 'resolving';
    this.state.pendingPrompt = promptObj;
    this.emit();
  };

  Engine.prototype.resolvePrompt = function (value) {
    var p = this.state.pendingPrompt;
    if (!p) return;
    this.state.pendingPrompt = null;
    if (typeof p.onResolve === 'function') {
      p.onResolve(value);
    }
  };

  // ==================== 智能 AI 决策 ====================

  Engine.prototype._scoreCardFor = function (player, card) {
    if (!card) return -10;
    var nextSeq = player.currentSeq - 1;
    var check = this.canCardPromote(player, card);
    if (check.ok) {
      if (check.isSwitch) {
        // 能转途但要花理智：若理智充裕或一步登神则极高分，否则稍低于本途径牌
        return (nextSeq === 0 || player.sanity > check.switchCost) ? 105 : 60;
      }
      return card.kind === 'seq' ? 125 : 95;
    }
    if (card.kind === 'relic') {
      if (card.relicId === 'requiem_hymn' && player.sanity <= 2) return 90;
      return card.relicId === 'tarot_pray' ? 82 : 55;
    }
    if (card.kind === 'wild') {
      return card.minSeq <= nextSeq ? 76 : 12;
    }
    if (card.kind === 'seq') {
      if (player.pathwayId && card.pathwayId === player.pathwayId) {
        if (card.seq < player.currentSeq) return 72 - (player.currentSeq - card.seq) * 4;
        return 4;
      }
      if (!player.pathwayId && card.seq === 9) return 90;
      if (player.pathwayId && G.areAdjacentPathways(player.pathwayId, card.pathwayId) && card.seq < player.currentSeq) {
        // 相邻途径的未来序列牌均有转途价值，高序列略高（因转途理智代价仅1点）
        return (card.seq <= 4 ? 58 : 42) - (player.currentSeq - card.seq) * 3;
      }
      return 6;
    }
    return 5;
  };

  Engine.prototype._sortCardsByUtility = function (player, ascending) {
    var self = this;
    return player.hand.slice().sort(function (a, b) {
      var diff = self._scoreCardFor(player, a) - self._scoreCardFor(player, b);
      return ascending ? diff : -diff;
    });
  };

  /**
   * AI 单拍执行一个最优先的手牌动作（返回 true 表示执行了动作，供节奏调度留出展示间隔）
   */
  Engine.prototype._aiDoSingleBestAction = function (player) {
    if (!this.canPlayerActNow(player) || player.isGod) return false;

    // 1. 低理智先用安魂圣歌补理智
    if (player.sanity <= 2) {
      var hymn = player.hand.find(function (c) { return c.kind === 'relic' && c.relicId === 'requiem_hymn'; });
      if (hymn) {
        this.useRelicCard(player.id, hymn.uid);
        return true;
      }
    }

    // 2. 尝试晋升（优先同途径免费晋升；相邻转途确保转完理智>0，除非一步登神）
    var promotables = this.getPromotableCards(player).filter(function (item) {
      if (item.info.nextSeq === 0) return true;
      if (item.info.isSwitch && player.sanity <= item.info.switchCost) return false;
      return true;
    });
    if (promotables.length > 0 && !(player.promotionsThisTurn >= 2 && player.sanity <= 2 && player.currentSeq > 1)) {
      promotables.sort(function (a, b) {
        var sa = (a.info.isSwitch ? 0 : 10) + (a.card.kind === 'seq' ? 4 : 1);
        var sb = (b.info.isSwitch ? 0 : 10) + (b.card.kind === 'seq' ? 4 : 1);
        return sb - sa;
      });
      this.promoteWithCard(player.id, promotables[0].card.uid);
      return true;
    }

    // 3. 卡手时灰雾析出熔炼
    if (this.canSmelt(player, false) && this.getPromotableCards(player).length === 0) {
      var cost = this.getSmeltCost(player);
      var uselessCount = player.hand.filter(function (c) {
        return this._scoreCardFor(player, c) <= 18;
      }, this).length;
      if (uselessCount >= cost || player.hand.length >= 6) {
        this.startSmelt(player.id, false);
        return true;
      }
    }

    // 4. 主动使用非位移奇物牌
    var usableRelic = player.hand.find(function (c) {
      if (c.kind !== 'relic') return false;
      if (c.relicId === 'spirit_door') return false;
      if (c.relicId === 'requiem_hymn' && player.sanity >= 4) return false;
      if (c.relicId === 'fate_dice' && player.controlDice) return false;
      return true;
    });
    if (usableRelic) {
      this.useRelicCard(player.id, usableRelic.uid);
      return true;
    }

    return false;
  };

  Engine.prototype._aiRunActionChain = function (player, expectedPhase, onDone) {
    var self = this;
    var stepsDone = 0;

    function nextBeat() {
      if (self.state.phase !== expectedPhase || self.state.phase === 'gameover') return;
      if (stepsDone < 5 && self._aiDoSingleBestAction(player)) {
        stepsDone++;
        if (self.state.phase === 'gameover') return;
        // 每个晋升/熔炼/奇物动作后停顿 1.15 秒，避免播报互相顶掉
        self._schedule(nextBeat, 1150);
        return;
      }
      if (onDone) onDone(stepsDone > 0);
    }

    nextBeat();
  };

  Engine.prototype._scoreTileForAI = function (player, tilePos, passedStart) {
    var tile = G.BOARD_TILES[tilePos];
    if (!tile) return 0;
    var sc = passedStart ? 22 : 0;
    if (tile.type === 'start') sc += 46;
    else if (tile.type === 'tarot') sc += 44;
    else if (tile.type === 'altar') sc += 42;
    else if (tile.type === 'market') sc += 34;
    else if (tile.type === 'draw') sc += 26 + (tile.amount || 1) * 10;
    else if (tile.type === 'control') sc += 30;
    else if (tile.type === 'steal') sc += 26;
    else if (tile.type === 'purify') sc += player.sanity <= 2 ? 58 : 22;
    else if (tile.type === 'boost') sc += 22;
    else if (tile.type === 'event') sc += 16;
    else if (tile.type === 'discard') sc -= (tile.abyssBargain && player.currentSeq <= 4 && player.sanity >= 3) ? -14 : 42;
    return sc;
  };

  Engine.prototype._aiEvaluateBranchFrom = function (player, startPos, stepsLeft, passedStart) {
    if (stepsLeft <= 0) {
      return this._scoreTileForAI(player, startPos, passedStart);
    }
    var nexts = G.getNextTiles(startPos);
    var best = -9999;
    for (var i = 0; i < nexts.length; i++) {
      var nPos = nexts[i];
      var pass0 = passedStart || (nPos === 0 && stepsLeft > 1);
      var sc = this._aiEvaluateBranchFrom(player, nPos, stepsLeft - 1, pass0);
      if (sc > best) best = sc;
    }
    return best;
  };

  Engine.prototype._aiChooseBranch = function (player, candidates, remainingSteps) {
    var bestPos = candidates[0];
    var bestScore = -9999;
    for (var i = 0; i < candidates.length; i++) {
      var cPos = candidates[i];
      var pass0 = (cPos === 0 && remainingSteps > 1);
      var sc = this._aiEvaluateBranchFrom(player, cPos, remainingSteps - 1, pass0);
      if (sc > bestScore) {
        bestScore = sc;
        bestPos = cPos;
      }
    }
    return bestPos;
  };

  Engine.prototype._aiPickBestControlledRoll = function (player) {
    var bestStep = 1;
    var bestScore = -9999;
    for (var s = 1; s <= 6; s++) {
      var sc = this._aiEvaluateBranchFrom(player, player.pos, s, false);
      if (sc > bestScore) { bestScore = sc; bestStep = s; }
    }
    return bestStep;
  };

  Engine.prototype._runAITurn = function () {
    var player = this.currentPlayer();
    if (!player || !player.isAI || this.state.phase !== 'pre_roll') return;

    var self = this;
    this._aiRunActionChain(player, 'pre_roll', function (didAction) {
      if (self.state.phase !== 'pre_roll') return;
      self._schedule(function () {
        if (self.state.phase !== 'pre_roll') return;
        var chosen = player.controlDice ? self._aiPickBestControlledRoll(player) : null;
        self.rollDice(chosen);
      }, didAction ? 550 : 380);
    });
  };

  Engine.prototype._runAIPostRoll = function () {
    var player = this.currentPlayer();
    if (!player || !player.isAI || this.state.phase !== 'post_roll') return;

    var self = this;
    this._aiRunActionChain(player, 'post_roll', function (didAction) {
      if (self.state.phase !== 'post_roll') return;
      self._schedule(function () {
        if (self.state.phase === 'post_roll') {
          self.endTurn();
        }
      }, didAction ? 1050 : 650);
    });
  };

  G.Engine = Engine;
})(window.Guimi);
