/**
 * 《诡秘之主：神之阶梯》外部美术、UI、特效与音频资产统一配置与接入接口
 * 详细当前生成进度与待补齐清单见根目录：ASSET_PROGRESS.md
 * 完整资产制作规范见根目录：ASSET_PRODUCTION_LIST.md
 *
 * 使用说明：
 * 1. 已生成的资产均已开启对应开关并自动适配进游戏；
 * 2. 尚未补齐的资产可通过下方 `available` 白名单分批启用（设为 null 表示该分类全量启用），
 *    避免未生成文件产生控制台 404，同时任何缺失或加载失败的资源都会自动无感回退到内置 SVG / Web Audio 合成音；
 * 3. 若要直接试用自带卡框与文字的成品卡面（如根目录 `偷盗者/`、`门/`），只需配置 `customSeqCardMap` + `fullFramePathways`。
 */
window.Guimi = window.Guimi || {};

(function (G) {
  'use strict';

  G.ASSETS = {
    basePath: 'assets',

    // ===== 一、分类总开关（true = 启用外部资产；false = 使用内置兜底）=====
    useBg: true,             // assets/bg/lobby_bg.webp, board_table.webp & cosmic_25d_bg.webp
    useAvatars: true,        // assets/avatars/p0_klein_anime.webp ~ p3_amon_anime.webp
    useAnimeAvatars: true,   // 启用现代高精二次元动漫立绘头像（Style C）
    useEmblems: true,        // assets/emblems/{presetId}.png
    useTiles: true,          // assets/tiles/{tileKey}.webp (12/12 已全齐！)
    useSeqCards: true,       // assets/cards/{pathwayId}_{seq}.webp (220/220 全量已齐！)
    useSpecialCards: true,   // assets/cards/wild_*.webp & relic_*.webp (9/9 已全齐！)
    usePawns: true,          // assets/ui/pawn_0.png ~ pawn_3.png (4/4 已齐)
    useDice: true,           // assets/ui/dice_body.png (1/1 已齐)
    useCardFrames: true,     // assets/ui/card_frame_normal/gold/switch.png (3/3 已齐)
    usePanelBorder: true,    // assets/ui/panel_border.png (1/1 已齐)
    useSanityIcons: true,    // assets/ui/sanity_full.png & sanity_empty.png (2/2 已齐)
    useVfx: true,            // assets/vfx/fx_*.png (7/7 已齐)
    useAudio: true,          // assets/audio/bgm_*.mp3 & sfx_*.mp3 (16/16 已齐)

    // ===== 二、分批就绪白名单（null = 全量加载；数组 = 仅对已放好文件的子项加载，其余零404直退SVG）=====
    // 新图放入对应目录后，将对应项加入数组，或该类全齐后改为 null 即可自动生效！
    available: {
      bg: null,                          // 2/2 已全齐：lobby_bg & board_table
      avatars: null,                     // 4/4 已全齐：klein, audrey, alger, amon
      emblems: null,                     // 6/6 已全齐！
      tiles: null,                       // 12/12 已全齐！start/tarot/altar/silver_ruins/draw/event/steal/boost/market/control/discard/purify
      seqPathways: null,                 // 22/22 途径 × 10 序列（全部 220 张成品卡全量生效！）
      specialCards: null                 // 9/9 已全齐！wild_low/mid/high/god & relic_fate_dice/steal_glove/tarot_pray/spirit_door/requiem_hymn
    },

    // ===== 三、扩展名配置（若单批图片采用 png/jpg，只改此处即可）=====
    ext: {
      bg: 'webp',
      avatar: 'png',
      emblem: 'png',
      tile: 'webp',
      card: 'webp',
      specialCard: 'webp',
      ui: 'png',
      vfx: 'png',
      audio: 'mp3'
    },

    // ===== 四、自带完整卡框/标题的成品卡面配置（220张序列卡均为完整精装塔罗卡面）=====
    // 设为 'all' 表示全部 22 条途径自动隐藏前端叠放框与重复名称牌匾，完整呈现 2:3 精装卡面，绝不重框叠字！
    customSeqCardMap: {},
    fullFramePathways: 'all',

    avatarFiles: ['p0_klein', 'p1_audrey', 'p2_alger', 'p3_amon'],
    animeAvatarFiles: ['p0_klein_anime', 'p1_audrey_anime', 'p2_alger_anime', 'p3_amon_anime'],

    vfxFiles: {
      promote: 'fx_promote_ring',
      switch: 'fx_switch_rift',
      steal: 'fx_steal_slash',
      boost: 'fx_boost_portal',
      smelt: 'fx_smelt_burst',
      madness: 'fx_madness_vignette',
      spark: 'fx_spark_star'
    },

    // ===== 五、统一可用性检测接口 =====
    isItemAvailable: function (category, key) {
      if (!this.available || !(category in this.available)) return true;
      var list = this.available[category];
      if (list === null) return true;
      return Array.isArray(list) && list.indexOf(key) >= 0;
    },

    hasBg: function (name) {
      return !!(this.useBg && this.isItemAvailable('bg', name));
    },

    hasAvatar: function (idx) {
      var norm = ((idx || 0) % 4 + 4) % 4;
      return !!(this.useAvatars && this.isItemAvailable('avatars', norm));
    },

    hasEmblem: function (presetId) {
      return !!(this.useEmblems && this.isItemAvailable('emblems', presetId));
    },

    getTileKey: function (tile) {
      if (tile.altarKind === 'silver_ruins') return 'silver_ruins';
      return (tile.type === 'altar' && tile.index === 21) ? 'silver_ruins' : tile.type;
    },

    hasTile: function (tile) {
      return !!(this.useTiles && this.isItemAvailable('tiles', this.getTileKey(tile)));
    },

    hasSeqCard: function (pathwayId, seq) {
      var overrideKey = pathwayId + '_' + seq;
      if (this.customSeqCardMap && this.customSeqCardMap[overrideKey]) return true;
      return !!(this.useSeqCards && this.isItemAvailable('seqPathways', pathwayId));
    },

    isFullFrameCard: function (card) {
      if (!card || card.kind !== 'seq') return false;
      if (this.fullFramePathways === 'all') return true;
      return Array.isArray(this.fullFramePathways) && this.fullFramePathways.indexOf(card.pathwayId) >= 0;
    },

    getSpecialCardKey: function (card) {
      return card.kind === 'wild' ? ('wild_' + card.wildTier) : ('relic_' + card.relicId);
    },

    hasSpecialCard: function (card) {
      return !!(this.useSpecialCards && this.isItemAvailable('specialCards', this.getSpecialCardKey(card)));
    },

    // ===== 六、统一路径解析接口 =====
    getBgUrl: function (name) {
      return this.basePath + '/bg/' + name + '.' + this.ext.bg;
    },

    getCosmicBgUrl: function () {
      return this.basePath + '/bg/cosmic_25d_bg.' + this.ext.bg;
    },

    getAvatarUrl: function (idx) {
      var norm = ((idx || 0) % 4 + 4) % 4;
      if (this.useAnimeAvatars && this.animeAvatarFiles && this.animeAvatarFiles[norm]) {
        return this.basePath + '/avatars/' + this.animeAvatarFiles[norm] + '.webp';
      }
      var name = this.avatarFiles[norm];
      return this.basePath + '/avatars/' + name + '.' + this.ext.avatar;
    },

    getEmblemUrl: function (presetId) {
      return this.basePath + '/emblems/' + presetId + '.' + this.ext.emblem;
    },

    getTileUrl: function (tile) {
      return this.basePath + '/tiles/' + this.getTileKey(tile) + '.' + this.ext.tile;
    },

    getSeqCardUrl: function (pathwayId, seq) {
      var overrideKey = pathwayId + '_' + seq;
      if (this.customSeqCardMap && this.customSeqCardMap[overrideKey]) {
        return this.customSeqCardMap[overrideKey];
      }
      return this.basePath + '/cards/' + pathwayId + '_' + seq + '.' + this.ext.card;
    },

    getSpecialCardUrl: function (card) {
      return this.basePath + '/cards/' + this.getSpecialCardKey(card) + '.' + this.ext.specialCard;
    },

    getPawnUrl: function (playerIndex) {
      return this.basePath + '/ui/pawn_' + (((playerIndex || 0) % 4 + 4) % 4) + '.' + this.ext.ui;
    },

    getDiceUrl: function () {
      return this.basePath + '/ui/dice_body.' + this.ext.ui;
    },

    getCardFrameUrl: function (variant) {
      var key = (variant === 'gold' || variant === 'switch') ? variant : 'normal';
      return this.basePath + '/ui/card_frame_' + key + '.' + this.ext.ui;
    },

    getPanelBorderUrl: function () {
      return this.basePath + '/ui/panel_border.' + this.ext.ui;
    },

    getSanityIconUrl: function (isFull) {
      return this.basePath + '/ui/' + (isFull ? 'sanity_full' : 'sanity_empty') + '.' + this.ext.ui;
    },

    getVfxUrl: function (fxKey) {
      var file = this.vfxFiles[fxKey];
      if (!file) return '';
      return this.basePath + '/vfx/' + file + '.' + this.ext.vfx;
    },

    getAudioUrl: function (name) {
      return this.basePath + '/audio/' + name + '.' + this.ext.audio;
    },

    /**
     * 预加载探测：加载成功才执行 onOk，失败静默跳过，防止白块或裂图
     */
    preloadImage: function (url, onOk, onFail) {
      if (!url) {
        if (onFail) onFail();
        return;
      }
      var img = new Image();
      img.onload = function () { if (onOk) onOk(url, img); };
      img.onerror = function () { if (onFail) onFail(url); };
      img.src = url;
    },

    /**
     * 渲染带自动无感回退的外部位图：若外部图加载失败，立刻显示同容器下的内置 SVG
     */
    wrapWithFallback: function (imgUrl, fallbackHtml, imgClass) {
      return (
        '<div class="asset-wrap">' +
          '<img class="asset-img ' + (imgClass || '') + '" src="' + imgUrl + '" alt="" ' +
            'onerror="this.style.display=\'none\';if(this.nextElementSibling)this.nextElementSibling.style.display=\'block\';" ' +
            'onload="if(this.nextElementSibling)this.nextElementSibling.style.display=\'none\';" />' +
          '<div class="asset-fallback">' + fallbackHtml + '</div>' +
        '</div>'
      );
    }
  };
})(window.Guimi);
