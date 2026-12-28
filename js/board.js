/**
 * 《诡秘之主：神之阶梯》多分支星界占星盘地图（26 节点 · 4 处战略分叉秘径）与 10 种精选随机命运事件池
 */
window.Guimi = window.Guimi || {};

(function (G) {
  'use strict';

  /**
   * 26 节点星盘秘境地图定义
   * - 外环星轨（0..17）：顺时针主环，串联四大圣地枢纽（灰雾之上 / 塔罗聚会 / 源质祭坛 / 白银城废墟）
   * - 内环秘径（18..25）：4 条独立内环星轨分叉（北区窃密控骰 / 东区深渊掠夺 / 南区工坊蛇殿 / 西区星界疾行）
   * - x / y 为棋盘舞台百分比坐标（0~100），中央留白区 (x:31..69, y:32..68) 承载悬浮魔骰与抉择舞台
   */
  G.BOARD_TILES = [
    // ===== 外环主星轨（0..17）=====
    {
      index: 0,
      x: 11, y: 14,
      lane: 'outer',
      hub: true,
      corner: true,
      next: [1],
      name: '灰雾之上',
      shortName: '灰雾起点',
      type: 'start',
      icon: '🌫️',
      desc: '圣地起点：经过摸 1 张牌且理智 +1；停留摸 2 张牌并回满理智！'
    },
    {
      index: 1,
      x: 27, y: 9,
      lane: 'outer',
      next: [2],
      name: '廷根占卜俱乐部',
      shortName: '占卜抽牌',
      type: 'draw',
      amount: 1,
      icon: '🃏',
      desc: '抽牌：进行灵性占卜，摸 1 张牌。'
    },
    {
      index: 2,
      x: 43, y: 9,
      lane: 'outer',
      fork: true,
      next: [3, 18],
      branchNames: { 3: '外环 · 黑市捷径', 18: '内径 · 窃密控骰' },
      name: '星灵分岔',
      shortName: '星灵岔口',
      type: 'event',
      icon: '❓',
      desc: '命运分岔口：停留触发随机命运事件；前进时可选择「外环黑市线」或切入「内径窃密控骰线」！'
    },
    {
      index: 3,
      x: 58, y: 9,
      lane: 'outer',
      next: [4],
      name: '贝克兰德黑市',
      shortName: '黑市交易',
      type: 'market',
      icon: '⚖️',
      desc: '黑市：可选任意 2 张手牌精准置换 1 张下一阶序列牌，或直接摸 1 张牌。'
    },
    {
      index: 4,
      x: 74, y: 9,
      lane: 'outer',
      next: [5],
      name: '灵界捷径',
      shortName: '多走3格',
      type: 'boost',
      steps: 3,
      icon: '⚡',
      desc: '多走几格：借道灵界额外前进 3 格，并触发新落点！'
    },
    {
      index: 5,
      x: 89, y: 14,
      lane: 'outer',
      hub: true,
      corner: true,
      next: [6],
      name: '塔罗聚会',
      shortName: '塔罗聚会',
      type: 'tarot',
      icon: '🏛️',
      desc: '圣地枢纽：查看牌库顶 3 张牌，挑选最需要的 1 张加入手牌！'
    },
    {
      index: 6,
      x: 93, y: 33,
      lane: 'outer',
      fork: true,
      next: [7, 20],
      branchNames: { 7: '外环 · 教堂净化', 20: '内径 · 深渊掠夺' },
      name: '罗塞尔纪念馆',
      shortName: '日记岔口',
      type: 'draw',
      amount: 2,
      icon: '📖',
      desc: '抽牌分岔口：翻阅大帝日记摸 2 张牌！前进时可选「外环教堂线」或切入「内径深渊掠夺线」。'
    },
    {
      index: 7,
      x: 93, y: 51,
      lane: 'outer',
      next: [8],
      name: '黑夜教堂',
      shortName: '教堂回智',
      type: 'purify',
      heal: 5,
      draw: 1,
      icon: '🌙',
      desc: '净化：在隐秘安宁中理智回满至 5，并摸 1 张牌（适合恢复转途理智）。'
    },
    {
      index: 8,
      x: 93, y: 69,
      lane: 'outer',
      next: [9],
      name: '秘偶剧院',
      shortName: '拿牌减速',
      type: 'steal',
      mode: 'slow',
      icon: '🎭',
      desc: '拿牌+减速：指定对手窃取 1 张牌，并令其下回合移动 -1 格。'
    },
    {
      index: 9,
      x: 89, y: 87,
      lane: 'outer',
      hub: true,
      corner: true,
      altarKind: 'sefirah',
      next: [10],
      name: '源质祭坛',
      shortName: '源质祭坛',
      type: 'altar',
      icon: '👑',
      desc: '圣地枢纽：朝拜源质祭坛，获得 1 张高序列/通用特性补给，且此处序列 0 熔炼降耗！'
    },
    {
      index: 10,
      x: 74, y: 92,
      lane: 'outer',
      next: [11],
      name: '绯红之月',
      shortName: '绯红事件',
      type: 'event',
      icon: '🌑',
      desc: '随机事件：在绯红月光下触发神秘学命运事件！'
    },
    {
      index: 11,
      x: 58, y: 92,
      lane: 'outer',
      fork: true,
      next: [12, 22],
      branchNames: { 12: '外环 · 沙龙换牌', 22: '内径 · 工坊控骰' },
      name: '占卜屋',
      shortName: '占卜岔口',
      type: 'draw',
      amount: 1,
      preferOwn: true,
      icon: '🔮',
      desc: '定向抽牌分岔口：优先抽本途径 1 牌！前进时可选「外环沙龙线」或切入「内径工坊蛇殿线」。'
    },
    {
      index: 12,
      x: 43, y: 92,
      lane: 'outer',
      next: [13],
      name: '贝克兰德沙龙',
      shortName: '沙龙回智',
      type: 'purify',
      heal: 1,
      draw: 1,
      icon: '🌹',
      desc: '休憩：在贵族沙龙放松心神，理智 +1 并摸 1 张牌。'
    },
    {
      index: 13,
      x: 27, y: 92,
      lane: 'outer',
      next: [14],
      name: '偷盗者集会',
      shortName: '偷盗换牌',
      type: 'steal',
      mode: 'swap',
      icon: '🧐',
      desc: '换/拿牌：与指定对手随机交换 1 张牌（若你无手牌则直接白偷 1 张）。'
    },
    {
      index: 14,
      x: 11, y: 87,
      lane: 'outer',
      hub: true,
      corner: true,
      altarKind: 'silver_ruins',
      next: [15],
      name: '白银城废墟',
      shortName: '白银废墟',
      type: 'altar',
      icon: '⚔️',
      desc: '圣地枢纽：深入神弃之地探索，带回 2 张高概率高序列非凡卡牌！'
    },
    {
      index: 15,
      x: 7, y: 69,
      lane: 'outer',
      fork: true,
      next: [16, 24],
      branchNames: { 16: '外环 · 烈阳净土', 24: '内径 · 星界疾行' },
      name: '旅法师之门',
      shortName: '旅门岔口',
      type: 'boost',
      steps: 2,
      draw: 1,
      icon: '🚪',
      desc: '穿梭分岔口：额外前进 2 格并摸 1 牌！前进时可选「外环裂隙圣堂线」或切入「内径星界疾行线」。'
    },
    {
      index: 16,
      x: 7, y: 51,
      lane: 'outer',
      next: [17],
      name: '堕落裂隙',
      shortName: '裂隙险境',
      type: 'discard',
      sanityLoss: 1,
      icon: '🕳️',
      desc: '险格：邪神污染侵蚀，理智 -1 并弃置 1 张手牌。'
    },
    {
      index: 17,
      x: 7, y: 33,
      lane: 'outer',
      next: [0],
      name: '永恒烈阳圣堂',
      shortName: '烈阳回智',
      type: 'purify',
      heal: 2,
      draw: 1,
      icon: '☀️',
      desc: '祈祷：沐浴烈阳圣光，理智 +2 并摸 1 张牌。'
    },

    // ===== 内环分叉星轨（18..25，4 条秘径）=====
    // 北区秘径：2 -> 18 -> 19 -> 5
    {
      index: 18,
      x: 54, y: 24,
      lane: 'inner',
      next: [19],
      name: '窃密暗巷',
      shortName: '窃密拿牌',
      type: 'steal',
      mode: 'random',
      icon: '🧤',
      desc: '内径窃密：指定一名对手，随机窃取其 1 张手牌。'
    },
    {
      index: 19,
      x: 72, y: 24,
      lane: 'inner',
      next: [5],
      name: '命运岔路',
      shortName: '命运控骰',
      type: 'control',
      icon: '🎲',
      desc: '内径控骰：获得「命运控骰」标记，下次掷骰可自选 1~6 点！'
    },

    // 东区秘径：6 -> 20 -> 21 -> 9
    {
      index: 20,
      x: 77, y: 44,
      lane: 'inner',
      next: [21],
      name: '暗影掠夺',
      shortName: '窥视拿牌',
      type: 'steal',
      mode: 'peek',
      icon: '🕵️',
      desc: '内径掠夺：窥视指定对手随机 2 张手牌，精准夺走其中 1 张！'
    },
    {
      index: 21,
      x: 77, y: 65,
      lane: 'inner',
      next: [9],
      name: '深渊低语',
      shortName: '深渊险境',
      type: 'discard',
      sanityLoss: 1,
      abyssBargain: true,
      icon: '🔥',
      desc: '内径险境：理智 -1 且弃 1 张牌（半神可选理智 -2 换取 1 张高序列补给）。'
    },

    // 南区秘径：11 -> 22 -> 23 -> 14
    {
      index: 22,
      x: 46, y: 76,
      lane: 'inner',
      next: [23],
      name: '蒸汽工坊',
      shortName: '蒸汽工坊',
      type: 'market',
      freeCycle: true,
      icon: '⚙️',
      desc: '内径工坊：可弃 1 张无用牌重抽 2 张新牌，或 2 换 1 精准置换下一阶序列牌。'
    },
    {
      index: 23,
      x: 28, y: 76,
      lane: 'inner',
      next: [14],
      name: '水银之蛇神殿',
      shortName: '控骰回智',
      type: 'control',
      heal: 1,
      icon: '🐍',
      desc: '内径神殿：获得「命运控骰」（下次自选 1~6 点）且理智 +1！'
    },

    // 西区秘径：15 -> 24 -> 25 -> 0
    {
      index: 24,
      x: 23, y: 57,
      lane: 'inner',
      next: [25],
      name: '历史孔隙',
      shortName: '历史事件',
      type: 'event',
      icon: '⏳',
      desc: '内径奇遇：从历史迷雾中唤出神秘学命运事件！'
    },
    {
      index: 25,
      x: 23, y: 36,
      lane: 'inner',
      next: [0],
      name: '星界疾行',
      shortName: '多走4格',
      type: 'boost',
      steps: 4,
      icon: '☄️',
      desc: '内径疾行：星界顺风推进，额外多走 4 格并触发新落点！'
    }
  ];

  // 自动推导前驱节点（用于逆流倒退）和全部连线边列表（用于星轨 SVG 绘制）
  G.BOARD_EDGES = [];
  G.BOARD_TILES.forEach(function (t) { t.prev = []; });
  G.BOARD_TILES.forEach(function (t) {
    (t.next || []).forEach(function (targetIdx) {
      var target = G.BOARD_TILES[targetIdx];
      if (!target) return;
      target.prev.push(t.index);
      var edgeLane = (t.lane === 'inner' || target.lane === 'inner') ? 'inner' : 'outer';
      G.BOARD_EDGES.push({ from: t.index, to: targetIdx, lane: edgeLane });
    });
  });

  G.getNextTiles = function (pos) {
    var tile = G.BOARD_TILES[pos];
    return (tile && tile.next && tile.next.length) ? tile.next : [0];
  };

  G.getPrevTile = function (pos) {
    var tile = G.BOARD_TILES[pos];
    if (tile && tile.prev && tile.prev.length) return tile.prev[0];
    return 0;
  };

  /**
   * 10 种精选神秘学随机命运事件池
   */
  G.RANDOM_EVENTS = [
    {
      id: 'potion_clue',
      name: '古老魔药配方',
      icon: '📜',
      tone: 'good',
      desc: '你在尘封典籍中发现了完整配方线索，立刻摸 2 张牌！'
    },
    {
      id: 'amon_monocle',
      name: '阿蒙的单片眼镜',
      icon: '🧐',
      tone: 'chaos',
      desc: '右眼戴上水晶单片眼镜！选择一名对手，窃取其 1 张手牌。'
    },
    {
      id: 'traveler_blink',
      name: '旅行家的闪烁',
      icon: '🌌',
      tone: 'good',
      desc: '撕裂灵界帷幕，额外向前多走 3 格并触发新落点效果！'
    },
    {
      id: 'wheel_blessing',
      name: '命运之轮的眷顾',
      icon: '☸️',
      tone: 'good',
      desc: '水银之蛇向你眨眼：获得「命运控骰」（下次自选 1~6 点）并摸 1 张牌！'
    },
    {
      id: 'true_creator_raving',
      name: '真实造物主的呓语',
      icon: '🩸',
      tone: 'bad',
      desc: '耳畔响起疯狂的圣歌……理智 -1，被迫弃置 1 张手牌。'
    },
    {
      id: 'gray_fog_blessing',
      name: '灰雾之上的赐福',
      icon: '🌫️',
      tone: 'great',
      desc: '向愚者先生祈祷得到回应！定向获得 1 张你当前急需的下一阶序列牌！'
    },
    {
      id: 'spirit_turbulence',
      name: '灵界逆流',
      icon: '🌀',
      tone: 'chaos',
      desc: '灵界乱流将你吹退 2 格，但你顺手捞到了 1 张漂流牌！'
    },
    {
      id: 'tarot_exchange',
      name: '塔罗成员私下交易',
      icon: '🤝',
      tone: 'chaos',
      desc: '选择一名对手，你与对方各随机交换 1 张手牌。'
    },
    {
      id: 'justice_sponsor',
      name: '正义小姐的赞助',
      icon: '💛',
      tone: 'good',
      desc: '收到一笔慷慨的金镑援助：理智 +2，并摸 1 张牌！'
    },
    {
      id: 'fool_trick',
      name: '愚者的戏法',
      icon: '🃏',
      tone: 'great',
      desc: '命运出现奇妙叠影：你获得一次额外的掷骰行动机会！'
    }
  ];
})(window.Guimi);
