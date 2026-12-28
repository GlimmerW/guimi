/**
 * 《诡秘之主：神之阶梯》22条非凡途径、220个原著序列、9大源质/旧日分组与真神神权定义
 */
(function (root) {
  'use strict';
  root.Guimi = root.Guimi || {};
  var G = root.Guimi;

  /**
   * 9大源质 / 旧日相邻途径分组
   */
  G.SEFIROT_GROUPS = {
    sefirah_castle: {
      id: 'sefirah_castle',
      sefirah: '源堡',
      gooName: '诡秘之主',
      pillar: true,
      color: '#a78bfa',
      desc: '时空之王，命运的化身，源堡的主人。'
    },
    chaos_sea: {
      id: 'chaos_sea',
      sefirah: '混沌海',
      gooName: '全知全能（上帝）',
      pillar: true,
      color: '#fbbf24',
      desc: '造物主，全知全能者，星界之主。'
    },
    river_eternal_darkness: {
      id: 'river_eternal_darkness',
      sefirah: '永暗之河',
      gooName: '永恒之暗',
      pillar: false,
      color: '#818cf8',
      desc: '万物终结者，永暗之河的主宰。'
    },
    city_of_calamity: {
      id: 'city_of_calamity',
      sefirah: '灾祸之城',
      gooName: '毁灭天灾',
      pillar: false,
      color: '#f43f5e',
      desc: '灾祸的源头，战争与混沌的化身。'
    },
    knowledge_moor: {
      id: 'knowledge_moor',
      sefirah: '知识荒野',
      gooName: '知识妖鬼',
      pillar: false,
      color: '#38bdf8',
      desc: '万识的凝聚，文明与神秘的顶点。'
    },
    key_of_light: {
      id: 'key_of_light',
      sefirah: '光之匙',
      gooName: '命运之匙',
      pillar: false,
      color: '#cbd5e1',
      desc: '无穷命运的化身，概率与宿命的终点。'
    },
    brood_hive: {
      id: 'brood_hive',
      sefirah: '母巢',
      gooName: '堕落母神',
      pillar: true,
      color: '#34d399',
      desc: '万物之母，生命与繁衍的源头。'
    },
    tenebrous_world: {
      id: 'tenebrous_world',
      sefirah: '暗影世界',
      gooName: '恶魔之父',
      pillar: false,
      color: '#dc2626',
      desc: '欲望与堕落的深渊，一切诅咒之源。'
    },
    nation_of_disorder: {
      id: 'nation_of_disorder',
      sefirah: '失序之国',
      gooName: '失序者',
      pillar: false,
      color: '#eab308',
      desc: '规则与扭曲的阴影，秩序的另一面。'
    }
  };

  /**
   * 全部22条神之途径（使用 seqNames 对象键 9 到 0 分别对应 序列9 -> 序列0，避免数组索引混淆）
   */
  G.PATHWAYS = [
    // ===== 1. 源堡 · 诡秘之主 =====
    {
      id: 'fool',
      name: '占卜家',
      godName: '愚者',
      group: 'sefirah_castle',
      symbol: '🃏',
      color: '#9333ea',
      accent: '#d8b4fe',
      seqNames: {
        9: '占卜家', 8: '小丑', 7: '魔术师', 6: '无面人', 5: '秘偶大师',
        4: '诡法师', 3: '古代学者', 2: '奇迹师', 1: '诡秘侍者', 0: '愚者'
      },
      authority: {
        name: '愚弄命运',
        desc: '获得「命运控骰」（下次自选1~6点），并额外摸 1 张牌。',
        effectType: 'control_and_draw'
      }
    },
    {
      id: 'error',
      name: '偷盗者',
      godName: '错误',
      group: 'sefirah_castle',
      symbol: '🧐',
      color: '#7c3aed',
      accent: '#c4b5fd',
      seqNames: {
        9: '偷盗者', 8: '诈骗师', 7: '解密学者', 6: '盗火人', 5: '窃梦家',
        4: '寄生者', 3: '欺瞒导师', 2: '命运木马', 1: '时之虫', 0: '错误'
      },
      authority: {
        name: '窃取权柄',
        desc: '从指定对手手中窃取 1 张牌，并削减其 1 点理智。',
        effectType: 'steal_and_drain'
      }
    },
    {
      id: 'door',
      name: '学徒',
      godName: '门',
      group: 'sefirah_castle',
      symbol: '🌌',
      color: '#6366f1',
      accent: '#a5b4fc',
      seqNames: {
        9: '学徒', 8: '戏法大师', 7: '占星人', 6: '记录官', 5: '旅行家',
        4: '秘法师', 3: '漫游者', 2: '旅法师', 1: '星之匙', 0: '门'
      },
      authority: {
        name: '万物之门',
        desc: '直接传送至棋盘上最有利的祭坛/塔罗/黑市格，并触发其效果！',
        effectType: 'teleport_any'
      }
    },

    // ===== 2. 混沌海 · 全知全能 =====
    {
      id: 'visionary',
      name: '观众',
      godName: '空想家',
      group: 'chaos_sea',
      symbol: '👁️',
      color: '#f59e0b',
      accent: '#fde68a',
      seqNames: {
        9: '观众', 8: '读心者', 7: '心理医生', 6: '催眠师', 5: '梦境行者',
        4: '操纵师', 3: '织梦人', 2: '洞察者', 1: '作家', 0: '空想家'
      },
      authority: {
        name: '编织现实',
        desc: '直接具现 1 张高序列通用非凡特性，并回复 1 点理智。',
        effectType: 'conjure_wild'
      }
    },
    {
      id: 'tyrant',
      name: '水手',
      godName: '暴君',
      group: 'chaos_sea',
      symbol: '⚡',
      color: '#0284c7',
      accent: '#7dd3fc',
      seqNames: {
        9: '水手', 8: '暴怒之民', 7: '航海家', 6: '风眷者', 5: '海洋歌者',
        4: '灾难主祭', 3: '海王', 2: '天灾', 1: '雷神', 0: '暴君'
      },
      authority: {
        name: '风暴神罚',
        desc: '令所有其他玩家理智 -1，并指定一名对手被迫弃置 1 张牌。',
        effectType: 'storm_wrath'
      }
    },
    {
      id: 'sun',
      name: '歌颂者',
      godName: '太阳',
      group: 'chaos_sea',
      symbol: '☀️',
      color: '#ea580c',
      accent: '#fdba74',
      seqNames: {
        9: '歌颂者', 8: '祈光人', 7: '太阳神官', 6: '公证人', 5: '光之祭司',
        4: '无暗者', 3: '正义导师', 2: '逐光者', 1: '纯白天使', 0: '太阳'
      },
      authority: {
        name: '永恒烈阳',
        desc: '理智回复至满值，获得免弃牌护盾，并摸 2 张牌。',
        effectType: 'purify_and_draw2'
      }
    },
    {
      id: 'white_tower',
      name: '阅读者',
      godName: '白塔',
      group: 'chaos_sea',
      symbol: '📜',
      color: '#eab308',
      accent: '#fef08a',
      seqNames: {
        9: '阅读者', 8: '推理学员', 7: '守知者', 6: '博学者', 5: '秘术导师',
        4: '预言家', 3: '洞悉者', 2: '智天使', 1: '全知之眼', 0: '白塔'
      },
      authority: {
        name: '全知洞察',
        desc: '透视牌库顶 4 张牌，挑选其中 2 张加入手牌。',
        effectType: 'scry_pick2'
      }
    },
    {
      id: 'hanged_man',
      name: '秘祈人',
      godName: '倒吊人',
      group: 'chaos_sea',
      symbol: '🩸',
      color: '#991b1b',
      accent: '#fca5a5',
      seqNames: {
        9: '秘祈人', 8: '倾听者', 7: '隐修士', 6: '蔷薇主教', 5: '牧羊人',
        4: '黑骑士', 3: '三首圣堂', 2: '秽语长老', 1: '暗天使', 0: '倒吊人'
      },
      authority: {
        name: '放牧灵魂',
        desc: '从弃牌堆回收 2 张最有价值的卡牌（不足则从牌库补摸）。',
        effectType: 'graze_discard'
      }
    },

    // ===== 3. 永暗之河 · 永恒之暗 =====
    {
      id: 'darkness',
      name: '不眠者',
      godName: '黑暗',
      group: 'river_eternal_darkness',
      symbol: '🌙',
      color: '#312e81',
      accent: '#a5b4fc',
      seqNames: {
        9: '不眠者', 8: '午夜诗人', 7: '梦魇', 6: '安魂师', 5: '灵巫',
        4: '守夜人', 3: '恐惧主教', 2: '隐秘之仆', 1: '厄难骑士', 0: '黑暗'
      },
      authority: {
        name: '隐秘之境',
        desc: '获得护盾并令指定一名对手沉入梦魇（下回合跳过行动）。',
        effectType: 'conceal_skip'
      }
    },
    {
      id: 'death',
      name: '收尸人',
      godName: '死神',
      group: 'river_eternal_darkness',
      symbol: '💀',
      color: '#475569',
      accent: '#cbd5e1',
      seqNames: {
        9: '收尸人', 8: '掘墓人', 7: '通灵者', 6: '死灵导师', 5: '看门人',
        4: '不死者', 3: '摆渡人', 2: '死亡执政官', 1: '苍白皇帝', 0: '死神'
      },
      authority: {
        name: '冥界收割',
        desc: '从指定对手夺取 1 张牌，并使其理智 -1。',
        effectType: 'steal_and_drain'
      }
    },
    {
      id: 'twilight_giant',
      name: '战士',
      godName: '黄昏巨人',
      group: 'river_eternal_darkness',
      symbol: '⚔️',
      color: '#c2410c',
      accent: '#fed7aa',
      seqNames: {
        9: '战士', 8: '格斗家', 7: '武器大师', 6: '黎明骑士', 5: '守护者',
        4: '猎魔者', 3: '银骑士', 2: '荣耀者', 1: '神明之手', 0: '黄昏巨人'
      },
      authority: {
        name: '黄昏冲锋',
        desc: '获得免弃牌护盾，并立刻向前推进 4 格触发落点！',
        effectType: 'shield_and_rush'
      }
    },

    // ===== 4. 灾祸之城 · 毁灭天灾 =====
    {
      id: 'red_priest',
      name: '猎人',
      godName: '红祭司',
      group: 'city_of_calamity',
      symbol: '🔥',
      color: '#dc2626',
      accent: '#fca5a5',
      seqNames: {
        9: '猎人', 8: '挑衅者', 7: '纵火家', 6: '阴谋家', 5: '收割者',
        4: '铁血骑士', 3: '战争主教', 2: '天气术士', 1: '征服者', 0: '红祭司'
      },
      authority: {
        name: '战争号角',
        desc: '令所有其他玩家随机弃置 1 张牌，自己摸 1 张牌。',
        effectType: 'war_discard_all'
      }
    },
    {
      id: 'demoness',
      name: '刺客',
      godName: '魔女',
      group: 'city_of_calamity',
      symbol: '🕷️',
      color: '#be185d',
      accent: '#f9a8d4',
      seqNames: {
        9: '刺客', 8: '教唆者', 7: '女巫', 6: '欢愉魔女', 5: '痛苦魔女',
        4: '绝望魔女', 3: '不老魔女', 2: '灾难魔女', 1: '末日魔女', 0: '魔女'
      },
      authority: {
        name: '灾祸降临',
        desc: '指定一名对手理智 -2 并被迫弃置 1 张牌。',
        effectType: 'calamity_strike'
      }
    },

    // ===== 5. 知识荒野 · 知识妖鬼 =====
    {
      id: 'hermit',
      name: '窥秘人',
      godName: '隐者',
      group: 'knowledge_moor',
      symbol: '🔮',
      color: '#0369a1',
      accent: '#7dd3fc',
      seqNames: {
        9: '窥秘人', 8: '格斗学者', 7: '巫师', 6: '卷轴教授', 5: '星象师',
        4: '神秘学家', 3: '预言大师', 2: '贤者', 1: '知识皇帝', 0: '隐者'
      },
      authority: {
        name: '神秘重现',
        desc: '摸 2 张牌，并回复 1 点理智。',
        effectType: 'draw2_heal1'
      }
    },
    {
      id: 'paragon',
      name: '通识者',
      godName: '完美者',
      group: 'knowledge_moor',
      symbol: '⚙️',
      color: '#0d9488',
      accent: '#99f6e4',
      seqNames: {
        9: '通识者', 8: '考古学家', 7: '鉴定师', 6: '工匠', 5: '天文学家',
        4: '炼金术士', 3: '奥秘学者', 2: '知识导师', 1: '启蒙者', 0: '完美者'
      },
      authority: {
        name: '神性造物',
        desc: '直接铸造 1 张高序列通用非凡特性加入手牌，并获得护盾。',
        effectType: 'conjure_wild'
      }
    },

    // ===== 6. 光之匙 · 命运之匙 =====
    {
      id: 'wheel_of_fortune',
      name: '怪物',
      godName: '命运之轮',
      group: 'key_of_light',
      symbol: '☸️',
      color: '#64748b',
      accent: '#e2e8f0',
      seqNames: {
        9: '怪物', 8: '机器', 7: '幸运者', 6: '灾祸教士', 5: '赢家',
        4: '厄运法师', 3: '混乱行者', 2: '先知', 1: '水银之蛇', 0: '命运之轮'
      },
      authority: {
        name: '命运重启',
        desc: '立刻获得「命运控骰」并刷新本次掷骰机会（额外再走一次）！',
        effectType: 'extra_roll_control'
      }
    },

    // ===== 7. 母巢 · 堕落母神 =====
    {
      id: 'mother',
      name: '耕种者',
      godName: '母亲',
      group: 'brood_hive',
      symbol: '🌿',
      color: '#15803d',
      accent: '#86efac',
      seqNames: {
        9: '耕种者', 8: '医师', 7: '丰收祭司', 6: '生物学家', 5: '德鲁伊',
        4: '古代炼金师', 3: '抬棺人', 2: '荒芜主母', 1: '自然行者', 0: '母亲'
      },
      authority: {
        name: '丰饶恩赐',
        desc: '理智回复至满值，获得护盾并摸 2 张牌。',
        effectType: 'purify_and_draw2'
      }
    },
    {
      id: 'moon',
      name: '药师',
      godName: '月亮',
      group: 'brood_hive',
      symbol: '🌕',
      color: '#e11d48',
      accent: '#fda4af',
      seqNames: {
        9: '药师', 8: '驯兽师', 7: '吸血鬼', 6: '魔药教授', 5: '深红学者',
        4: '巫王', 3: '召唤大师', 2: '创生者', 1: '美神', 0: '月亮'
      },
      authority: {
        name: '绯红魅影',
        desc: '从指定对手偷 1 张牌，并回复自身 2 点理智。',
        effectType: 'steal_and_heal'
      }
    },

    // ===== 8. 暗影世界 · 恶魔之父 =====
    {
      id: 'abyss',
      name: '罪犯',
      godName: '深渊',
      group: 'tenebrous_world',
      symbol: '😈',
      color: '#7f1d1d',
      accent: '#f87171',
      seqNames: {
        9: '罪犯', 8: '冷血者', 7: '连环杀手', 6: '恶魔', 5: '欲望使徒',
        4: '魔鬼', 3: '呓语者', 2: '鲜血大公', 1: '污秽君王', 0: '深渊'
      },
      authority: {
        name: '深渊污秽',
        desc: '令所有对手理智 -1 且随机弃 1 张牌（自身消耗 1 点理智）。',
        effectType: 'abyss_corrupt'
      }
    },
    {
      id: 'chained',
      name: '囚犯',
      godName: '被缚者',
      group: 'tenebrous_world',
      symbol: '⛓️',
      color: '#52525b',
      accent: '#d4d4d8',
      seqNames: {
        9: '囚犯', 8: '疯子', 7: '狼人', 6: '活尸', 5: '怨魂',
        4: '木偶', 3: '沉默门徒', 2: '古代邪物', 1: '神孽', 0: '被缚者'
      },
      authority: {
        name: '诅咒枷锁',
        desc: '束缚指定对手（下回合跳过）并迫使其弃置 1 张牌。',
        effectType: 'bind_skip_discard'
      }
    },

    // ===== 9. 失序之国 · 失序者 =====
    {
      id: 'black_emperor',
      name: '律师',
      godName: '黑皇帝',
      group: 'nation_of_disorder',
      symbol: '👑',
      color: '#a16207',
      accent: '#fde047',
      seqNames: {
        9: '律师', 8: '野蛮人', 7: '贿赂者', 6: '腐化男爵', 5: '混乱导师',
        4: '堕落伯爵', 3: '狂乱法师', 2: '熵之公爵', 1: '弑序亲王', 0: '黑皇帝'
      },
      authority: {
        name: '秩序扭曲',
        desc: '与指定对手交换棋盘位置（极适合抢占祭坛唯一性）并摸 1 张牌！',
        effectType: 'swap_position'
      }
    },
    {
      id: 'justiciar',
      name: '仲裁人',
      godName: '审判者',
      group: 'nation_of_disorder',
      symbol: '⚖️',
      color: '#b45309',
      accent: '#fcd34d',
      seqNames: {
        9: '仲裁人', 8: '治安官', 7: '审讯者', 6: '法官', 5: '惩戒骑士',
        4: '律令法师', 3: '混乱猎手', 2: '平衡者', 1: '秩序之手', 0: '审判者'
      },
      authority: {
        name: '此地禁止',
        desc: '禁止指定对手下回合行动，并使自己获得「命运控骰」。',
        effectType: 'forbid_and_control'
      }
    }
  ];

  // 便捷索引表
  G.PATHWAY_MAP = {};
  G.ALL_PATHWAY_IDS = [];
  G.PATHWAYS.forEach(function (p) {
    G.PATHWAY_MAP[p.id] = p;
    G.ALL_PATHWAY_IDS.push(p.id);
  });

  // 九大源质展示顺序与按源质聚合工具
  G.SEFIROT_ORDER = Object.keys(G.SEFIROT_GROUPS);
  G.getPathwaysBySefirot = function (groupIds) {
    if (!groupIds || groupIds.length === 0) return [];
    var set = {};
    for (var i = 0; i < groupIds.length; i++) set[groupIds[i]] = true;
    return G.PATHWAYS
      .filter(function (p) { return !!set[p.group]; })
      .map(function (p) { return p.id; });
  };

  /**
   * 预设活跃途径池（默认全 22 途径，也保留快捷源质组合）
   */
  G.PRESET_POOLS = [
    {
      id: 'all_22',
      name: '九大源质全开 · 全部 22 途径',
      badge: '默认',
      desc: '全部 9 大源质与 22 条神之途径完整登场，体验 220 张原著序列全图鉴博弈',
      pathways: G.ALL_PATHWAY_IDS.slice()
    },
    {
      id: 'lotm_trio',
      name: '源堡三途径 · 诡秘之主',
      badge: '经典',
      desc: '占卜家 / 偷盗者 / 学徒（3条同源相邻途径，节奏最快）',
      pathways: ['fool', 'error', 'door']
    },
    {
      id: 'eternal_darkness',
      name: '永暗三途径 · 永恒之暗',
      badge: '经典',
      desc: '不眠者 / 收尸人 / 战士（3条同源相邻途径，黑夜与死神的宿命对决）',
      pathways: ['darkness', 'death', 'twilight_giant']
    },
    {
      id: 'chaos_sea_five',
      name: '混沌海五途径 · 全知全能',
      badge: '策略',
      desc: '观众 / 水手 / 歌颂者 / 阅读者 / 秘祈人（5条相邻途径，多线博弈）',
      pathways: ['visionary', 'tyrant', 'sun', 'white_tower', 'hanged_man']
    },
    {
      id: 'calamity_disorder',
      name: '秩序与灾祸 · 四途径混战',
      badge: '对抗',
      desc: '猎人 / 刺客 / 律师 / 仲裁人（两组双途径对抗，偷牌烈度拉满）',
      pathways: ['red_priest', 'demoness', 'black_emperor', 'justiciar']
    },
    {
      id: 'knowledge_fate',
      name: '知识与命运 · 神秘四途',
      badge: '奇诡',
      desc: '窥秘人 / 通识者 / 怪物 / 占卜家（控骰、预言与高阶特性齐飞）',
      pathways: ['hermit', 'paragon', 'wheel_of_fortune', 'fool']
    },
    {
      id: 'random_four',
      name: '随机源质 · 抽取 4 条途径',
      badge: '随机',
      desc: '每局从全部22条途径中随机抽取4条（优先带出相邻途径），局局新鲜',
      pathways: []
    }
  ];

  /**
   * 工具函数：判断两条途径是否为同源相邻途径
   */
  G.areAdjacentPathways = function (idA, idB) {
    if (!idA || !idB || idA === idB) return false;
    var pA = G.PATHWAY_MAP[idA];
    var pB = G.PATHWAY_MAP[idB];
    return !!(pA && pB && pA.group === pB.group);
  };

  /**
   * 工具函数：获取指定途径的序列名称
   */
  G.getSeqTitle = function (pathwayId, seq) {
    if (!pathwayId || seq === null || seq === undefined || seq > 9) return '凡人';
    var p = G.PATHWAY_MAP[pathwayId];
    if (!p) return '未知';
    return '序列' + seq + ' · ' + (p.seqNames[seq] || '未知');
  };

  /**
   * 工具函数：判断3枚唯一性是否同源（归属同一旧日分组）
   */
  G.checkSameGroupUniqueness = function (uniquenessList) {
    if (!uniquenessList || uniquenessList.length < 3) return null;
    var groupCounts = {};
    for (var i = 0; i < uniquenessList.length; i++) {
      var p = G.PATHWAY_MAP[uniquenessList[i]];
      if (!p) continue;
      groupCounts[p.group] = (groupCounts[p.group] || 0) + 1;
      if (groupCounts[p.group] >= 3) {
        return G.SEFIROT_GROUPS[p.group];
      }
    }
    return null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
