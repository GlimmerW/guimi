/**
 * 《诡秘之主：神之阶梯》28格环形地图与 10 种精选神秘学随机命运事件池
 * （其余 10 种拓展随机事件已归档在 backup/old_one_and_extra_events_backup.js）
 */
(function (root) {
  'use strict';
  root.Guimi = root.Guimi || {};
  var G = root.Guimi;

  /**
   * 8×8 外圈环形坐标映射（CSS Grid 1-based row/col）
   */
  G.BOARD_COORDS = [
    // Top row (0..7)
    { row: 1, col: 1 }, { row: 1, col: 2 }, { row: 1, col: 3 }, { row: 1, col: 4 },
    { row: 1, col: 5 }, { row: 1, col: 6 }, { row: 1, col: 7 }, { row: 1, col: 8 },
    // Right col (8..13)
    { row: 2, col: 8 }, { row: 3, col: 8 }, { row: 4, col: 8 },
    { row: 5, col: 8 }, { row: 6, col: 8 }, { row: 7, col: 8 },
    // Bottom row (14..21)
    { row: 8, col: 8 }, { row: 8, col: 7 }, { row: 8, col: 6 }, { row: 8, col: 5 },
    { row: 8, col: 4 }, { row: 8, col: 3 }, { row: 8, col: 2 }, { row: 8, col: 1 },
    // Left col (22..27)
    { row: 7, col: 1 }, { row: 6, col: 1 }, { row: 5, col: 1 },
    { row: 4, col: 1 }, { row: 3, col: 1 }, { row: 2, col: 1 }
  ];

  /**
   * 28 格环形神秘学地图定义
   */
  G.BOARD_TILES = [
    {
      index: 0,
      name: '灰雾之上',
      shortName: '灰雾起点',
      type: 'start',
      icon: '🌫️',
      corner: true,
      desc: '起点：经过摸1张牌且理智+1；停留摸2张牌并回满理智！'
    },
    {
      index: 1,
      name: '廷根占卜俱乐部',
      shortName: '占卜抽牌',
      type: 'draw',
      amount: 1,
      icon: '🃏',
      desc: '抽牌：进行灵性占卜，摸 1 张牌。'
    },
    {
      index: 2,
      name: '星灵低语',
      shortName: '命运事件',
      type: 'event',
      icon: '❓',
      desc: '随机事件：触发 10 种神秘学命运事件之一！'
    },
    {
      index: 3,
      name: '窃密暗巷',
      shortName: '窃密拿牌',
      type: 'steal',
      mode: 'random',
      icon: '🧤',
      desc: '拿牌：指定一名对手，随机窃取其 1 张手牌。'
    },
    {
      index: 4,
      name: '灵界捷径',
      shortName: '多走3格',
      type: 'boost',
      steps: 3,
      icon: '⚡',
      desc: '多走几格：借道灵界额外前进 3 格，并触发新落点！'
    },
    {
      index: 5,
      name: '贝克兰德黑市',
      shortName: '黑市交易',
      type: 'market',
      icon: '⚖️',
      desc: '黑市：可选任意 2 张手牌精准置换 1 张下一阶序列牌，或直接摸 1 张牌。'
    },
    {
      index: 6,
      name: '贝克兰德图书馆',
      shortName: '秘典抽牌',
      type: 'draw',
      amount: 1,
      icon: '📚',
      desc: '抽牌：查阅古老神秘学典籍获得线索，摸 1 张牌。'
    },
    {
      index: 7,
      name: '塔罗聚会',
      shortName: '塔罗聚会',
      type: 'tarot',
      icon: '🏛️',
      corner: true,
      desc: '塔罗会：查看牌库顶 3 张牌，挑选最需要的 1 张加入手牌！'
    },
    {
      index: 8,
      name: '命运岔路',
      shortName: '命运控骰',
      type: 'control',
      icon: '🎲',
      desc: '控骰：获得「命运控骰」标记，下次掷骰可自选 1~6 点！'
    },
    {
      index: 9,
      name: '绯红之月',
      shortName: '命运事件',
      type: 'event',
      icon: '🌑',
      desc: '随机事件：在绯红月光下触发神秘学命运事件！'
    },
    {
      index: 10,
      name: '罗塞尔纪念馆',
      shortName: '日记摸2',
      type: 'draw',
      amount: 2,
      icon: '📖',
      desc: '抽牌：翻阅大帝日记获得启示，摸 2 张牌！'
    },
    {
      index: 11,
      name: '黑夜教堂',
      shortName: '教堂回智',
      type: 'purify',
      heal: 5,
      draw: 1,
      icon: '🌙',
      desc: '净化：在隐秘安宁中理智回满至 5，并摸 1 张牌（适合恢复转途理智）。'
    },
    {
      index: 12,
      name: '暗影掠夺',
      shortName: '窥视拿牌',
      type: 'steal',
      mode: 'peek',
      icon: '🕵️',
      desc: '精准拿牌：窥视指定对手随机 2 张手牌，精准夺走其中 1 张！'
    },
    {
      index: 13,
      name: '深渊低语',
      shortName: '深渊险境',
      type: 'discard',
      sanityLoss: 1,
      abyssBargain: true,
      icon: '🔥',
      desc: '险格：理智 -1 且弃 1 张牌（半神可选额外自损 1 理智换取 1 张高序列补给）。'
    },
    {
      index: 14,
      name: '源质祭坛',
      shortName: '源质祭坛',
      type: 'altar',
      icon: '👑',
      corner: true,
      desc: '圣地：朝拜源质祭坛，获得 1 张高序列/通用特性补给，且此处序列0熔炼降耗！'
    },
    {
      index: 15,
      name: '历史孔隙',
      shortName: '命运事件',
      type: 'event',
      icon: '⏳',
      desc: '随机事件：从历史迷雾中唤出神秘学命运事件！'
    },
    {
      index: 16,
      name: '旅法师之门',
      shortName: '多走2+摸',
      type: 'boost',
      steps: 2,
      draw: 1,
      icon: '🚪',
      desc: '多走几格：穿梭星界额外前进 2 格并摸 1 张牌！'
    },
    {
      index: 17,
      name: '占卜屋',
      shortName: '定向占卜',
      type: 'draw',
      amount: 1,
      preferOwn: true,
      icon: '🔮',
      desc: '定向抽牌：优先从牌库抽取 1 张与你主修途径相关的牌！'
    },
    {
      index: 18,
      name: '贝克兰德沙龙',
      shortName: '沙龙回智',
      type: 'purify',
      heal: 1,
      draw: 1,
      icon: '🌹',
      desc: '休憩：在贵族沙龙放松心神，理智 +1 并摸 1 张牌。'
    },
    {
      index: 19,
      name: '偷盗者集会',
      shortName: '偷盗换牌',
      type: 'steal',
      mode: 'swap',
      icon: '🧐',
      desc: '换/拿牌：与指定对手随机交换 1 张牌（若你无手牌则直接白偷 1 张）。'
    },
    {
      index: 20,
      name: '水银之蛇神殿',
      shortName: '控骰回智',
      type: 'control',
      heal: 1,
      icon: '🐍',
      desc: '控骰：获得「命运控骰」（下次自选 1~6 点）且理智 +1！'
    },
    {
      index: 21,
      name: '白银城废墟',
      shortName: '白银废墟',
      type: 'altar',
      icon: '⚔️',
      corner: true,
      desc: '遗迹：深入神弃之地探索，带回 2 张高概率高序列非凡卡牌！'
    },
    {
      index: 22,
      name: '灵界风暴',
      shortName: '命运事件',
      type: 'event',
      icon: '🌪️',
      desc: '随机事件：灵界七光波动，触发神秘学命运事件！'
    },
    {
      index: 23,
      name: '蒸汽工坊',
      shortName: '蒸汽工坊',
      type: 'market',
      freeCycle: true,
      icon: '⚙️',
      desc: '工坊：可弃 1 张无用牌重抽 2 张新牌，或 2 换 1 精准置换下一阶序列牌。'
    },
    {
      index: 24,
      name: '秘偶剧院',
      shortName: '拿牌减速',
      type: 'steal',
      mode: 'slow',
      icon: '🎭',
      desc: '拿牌+减速：指定对手窃取 1 张牌，并令其下回合移动 -1 格。'
    },
    {
      index: 25,
      name: '星界疾行',
      shortName: '多走4格',
      type: 'boost',
      steps: 4,
      icon: '☄️',
      desc: '多走几格：星界顺风推进，额外多走 4 格并触发新落点！'
    },
    {
      index: 26,
      name: '堕落裂隙',
      shortName: '裂隙弃牌',
      type: 'discard',
      sanityLoss: 1,
      icon: '🕳️',
      desc: '弃牌：邪神污染侵蚀，理智 -1 并弃置 1 张手牌。'
    },
    {
      index: 27,
      name: '永恒烈阳圣堂',
      shortName: '烈阳回智',
      type: 'purify',
      heal: 2,
      draw: 1,
      icon: '☀️',
      desc: '祈祷：沐浴烈阳圣光，理智 +2 并摸 1 张牌。'
    }
  ];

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
})(typeof window !== 'undefined' ? window : globalThis);
