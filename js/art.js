/**
 * 《诡秘之主：神之阶梯》原创维多利亚神秘学 SVG 插画库（完整版）
 * - 全部 22 条途径各自拥有 100% 独立原创矢量插画（零 emoji 兜底！）
 * - 4 位角色维多利亚复古肖像 + 6 组预设大徽章 + 28 格微缩哥特场景 + 3D 琉璃棋子 + 绯红多面体魔骰
 * - 4 种炼金特性水晶瓶 + 5 种神秘奇物插画
 * - 所有 SVG 渐变 ID 自动按实例分配唯一前缀，杜绝隐藏视图冲突
 */
window.Guimi = window.Guimi || {};

(function (G) {
  'use strict';

  var ART = {};
  var _uid = 1;
  function uid(prefix) { return (prefix || 'g') + (_uid++); }

  function maybeExternal(flag, url, fallbackSvg, cls) {
    if (G.ASSETS && G.ASSETS[flag] && url) {
      return G.ASSETS.wrapWithFallback(url, fallbackSvg, cls);
    }
    return fallbackSvg;
  }

  /* ==================== 1. 四位维多利亚复古肖像插画 ==================== */
  ART.portrait = function (idx) {
    var svg = ART._portraitSvg(idx);
    if (G.ASSETS && G.ASSETS.hasAvatar(idx)) {
      return G.ASSETS.wrapWithFallback(G.ASSETS.getAvatarUrl(idx), svg, 'img-cover');
    }
    return svg;
  };

  ART._portraitSvg = function (idx) {
    var i = ((idx || 0) % 4 + 4) % 4;
    var bg = uid('pbg');
    var sk = uid('psk');
    var hr = uid('phr');

    if (i === 0) {
      return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<radialGradient id="' + bg + '" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#3f2f63"/><stop offset="100%" stop-color="#11101d"/></radialGradient>' +
          '<linearGradient id="' + sk + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f2d6bc"/><stop offset="100%" stop-color="#cfa686"/></linearGradient>' +
        '</defs>' +
        '<rect width="100" height="100" fill="url(#' + bg + ')"/>' +
        '<circle cx="50" cy="40" r="34" fill="rgba(248,222,157,0.09)"/>' +
        '<path d="M16 100 C20 74, 34 67, 50 67 C66 67, 80 74, 84 100 Z" fill="#181929" stroke="#8e6d38" stroke-width="1.2"/>' +
        '<polygon points="41,68 50,86 59,68" fill="#e9e2d4"/>' +
        '<polygon points="46,72 54,72 51,83 49,83" fill="#6b1d4a"/>' +
        '<circle cx="50" cy="73" r="2.2" fill="#f2cd80"/>' +
        '<path d="M36 44 C36 60, 42 68, 50 68 C58 68, 64 60, 64 44 C64 34, 36 34, 36 44 Z" fill="url(#' + sk + ')"/>' +
        '<path d="M35 45 C34 36, 40 31, 50 31 C60 31, 66 36, 65 45 C62 39, 38 39, 35 45 Z" fill="#1b151e"/>' +
        '<path d="M41 47 Q44 45 47 47" stroke="#231922" stroke-width="1.4" fill="none"/>' +
        '<path d="M53 47 Q56 45 59 47" stroke="#231922" stroke-width="1.4" fill="none"/>' +
        '<circle cx="44" cy="49.5" r="1.5" fill="#2c1d18"/><circle cx="56" cy="49.5" r="1.5" fill="#2c1d18"/>' +
        '<path d="M46 58 Q50 60 54 58" stroke="#7d533d" stroke-width="1.2" fill="none"/>' +
        '<ellipse cx="50" cy="34" rx="28" ry="6" fill="#171624" stroke="#c89d54" stroke-width="1.2"/>' +
        '<path d="M32 33 L35 11 C40 8, 60 8, 65 11 L68 33 Z" fill="#1c1b2b" stroke="#8f6c35" stroke-width="1.1"/>' +
        '<path d="M33 28 Q50 32 67 28 L67.6 32 Q50 36 32.4 32 Z" fill="#6b2149"/>' +
        '<circle cx="50" cy="30" r="1.8" fill="#f8de9d"/>' +
      '</svg>';
    }

    if (i === 1) {
      return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<radialGradient id="' + bg + '" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#3c3457"/><stop offset="100%" stop-color="#131222"/></radialGradient>' +
          '<linearGradient id="' + hr + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fae094"/><stop offset="55%" stop-color="#d49e3d"/><stop offset="100%" stop-color="#8c5f1a"/></linearGradient>' +
          '<linearGradient id="' + sk + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fbe6d6"/><stop offset="100%" stop-color="#dfb89b"/></linearGradient>' +
        '</defs>' +
        '<rect width="100" height="100" fill="url(#' + bg + ')"/>' +
        '<circle cx="50" cy="42" r="34" fill="rgba(250,224,148,0.1)"/>' +
        '<path d="M24 46 C20 68, 25 84, 34 92 L66 92 C75 84, 80 68, 76 46 C74 22, 26 22, 24 46 Z" fill="url(#' + hr + ')"/>' +
        '<path d="M18 100 C22 76, 36 70, 50 70 C64 70, 78 76, 82 100 Z" fill="#dfd5c8" stroke="#c89d54" stroke-width="1.2"/>' +
        '<path d="M36 73 Q50 86 64 73" fill="none" stroke="#f8de9d" stroke-width="1.8" stroke-dasharray="3 2"/>' +
        '<path d="M40 72 Q50 79 60 72" fill="none" stroke="#fff7e6" stroke-width="2.2" stroke-dasharray="2.5 2.5"/>' +
        '<circle cx="50" cy="76.5" r="2.6" fill="#34d399" stroke="#f8de9d" stroke-width="0.9"/>' +
        '<path d="M37 44 C37 59, 43 67, 50 67 C57 67, 63 59, 63 44 C63 32, 37 32, 37 44 Z" fill="url(#' + sk + ')"/>' +
        '<circle cx="44" cy="48.5" r="2" fill="#10b981"/><circle cx="56" cy="48.5" r="2" fill="#10b981"/>' +
        '<circle cx="44.6" cy="47.9" r="0.7" fill="#fff"/><circle cx="56.6" cy="47.9" r="0.7" fill="#fff"/>' +
        '<path d="M46.5 57 Q50 60 53.5 57" stroke="#b85b5b" stroke-width="1.3" fill="none"/>' +
        '<path d="M32 42 C35 28, 48 25, 50 32 C52 25, 65 28, 68 42 C62 34, 54 33, 50 37 C46 33, 38 34, 32 42 Z" fill="url(#' + hr + ')"/>' +
        '<path d="M36 27 Q50 20 64 27" fill="none" stroke="#f8de9d" stroke-width="2"/>' +
        '<polygon points="50,17 53,23 50,26 47,23" fill="#34d399" stroke="#fff2cc" stroke-width="0.8"/>' +
      '</svg>';
    }

    if (i === 2) {
      return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
        '<defs>' +
          '<radialGradient id="' + bg + '" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#193b5c"/><stop offset="100%" stop-color="#0b1220"/></radialGradient>' +
          '<linearGradient id="' + sk + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#dfb793"/><stop offset="100%" stop-color="#b3845e"/></linearGradient>' +
        '</defs>' +
        '<rect width="100" height="100" fill="url(#' + bg + ')"/>' +
        '<path d="M0 80 Q25 70 50 80 T100 80 L100 100 L0 100 Z" fill="rgba(56,189,248,0.16)"/>' +
        '<path d="M27 42 C24 58, 28 72, 36 74 L64 74 C72 72, 76 58, 73 42 C72 20, 28 20, 27 42 Z" fill="#1c3554"/>' +
        '<path d="M14 100 C18 72, 34 67, 50 67 C66 67, 82 72, 86 100 Z" fill="#18273d" stroke="#d4a048" stroke-width="1.3"/>' +
        '<path d="M36 68 L50 88 L64 68" fill="none" stroke="#c89d54" stroke-width="2"/>' +
        '<circle cx="38" cy="82" r="2" fill="#f2cd80"/><circle cx="62" cy="82" r="2" fill="#f2cd80"/>' +
        '<path d="M36 42 C36 58, 42 67, 50 67 C58 67, 64 58, 64 42 C64 30, 36 30, 36 42 Z" fill="url(#' + sk + ')"/>' +
        '<path d="M36 51 C36 63, 42 69, 50 69 C58 69, 64 63, 64 51 C60 58, 55 60, 50 60 C45 60, 40 58, 36 51 Z" fill="#1b304a"/>' +
        '<path d="M40 44 L47 45.5" stroke="#0f1f33" stroke-width="2"/><path d="M60 44 L53 45.5" stroke="#0f1f33" stroke-width="2"/>' +
        '<circle cx="43.5" cy="48" r="1.6" fill="#0d1b2a"/><circle cx="56.5" cy="48" r="1.6" fill="#0d1b2a"/>' +
        '<path d="M46 57 Q50 56 54 57" stroke="#d1a07c" stroke-width="1.2" fill="none"/>' +
        '<path d="M29 36 C34 22, 66 22, 71 36 C60 29, 40 29, 29 36 Z" fill="#234469"/>' +
      '</svg>';
    }

    return '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<radialGradient id="' + bg + '" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#3c1f4d"/><stop offset="100%" stop-color="#0e0c1a"/></radialGradient>' +
        '<linearGradient id="' + sk + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f3dfcf"/><stop offset="100%" stop-color="#d2b097"/></linearGradient>' +
      '</defs>' +
      '<rect width="100" height="100" fill="url(#' + bg + ')"/>' +
      '<circle cx="57" cy="48" r="24" fill="rgba(192,132,252,0.18)"/>' +
      '<path d="M16 100 C20 74, 35 68, 50 68 C65 68, 80 74, 84 100 Z" fill="#151421" stroke="#a855f7" stroke-width="1.1"/>' +
      '<polygon points="43,69 50,86 57,69" fill="#ebe4dc"/>' +
      '<path d="M46 72 L54 72 L50 80 Z" fill="#23192d"/>' +
      '<path d="M31 44 C30 26, 70 26, 69 44 C70 55, 65 64, 50 66 C35 64, 30 55, 31 44 Z" fill="#17141f"/>' +
      '<path d="M37 43 C37 59, 43 67, 50 67 C57 67, 63 59, 63 43 C63 32, 37 32, 37 43 Z" fill="url(#' + sk + ')"/>' +
      '<path d="M35 42 C37 31, 47 29, 53 35 C58 30, 65 34, 65 44 C60 36, 42 35, 35 42 Z" fill="#17141f"/>' +
      '<circle cx="43.5" cy="48" r="1.6" fill="#1d1824"/><circle cx="56.5" cy="48" r="1.6" fill="#1d1824"/>' +
      '<path d="M45 57.5 Q51 61 56 56.5" stroke="#7d4a44" stroke-width="1.3" fill="none"/>' +
      '<circle cx="56.5" cy="48" r="6.2" fill="rgba(216,180,254,0.28)" stroke="#f8de9d" stroke-width="1.6"/>' +
      '<path d="M53.5 45 L59.5 51" stroke="#ffffff" stroke-width="1.2" opacity="0.8"/>' +
      '<polygon points="62,42 63.5,45 66.5,46.5 63.5,48 62,51 60.5,48 57.5,46.5 60.5,45" fill="#fff8dc"/>' +
      '<path d="M62.5 50 Q66 64 62 78" fill="none" stroke="#d4a048" stroke-width="1" stroke-dasharray="2 1.5"/>' +
    '</svg>';
  };

  /* ==================== 2. 大厅预设途径池神秘学大徽章 ==================== */
  ART.presetEmblem = function (presetId) {
    var svgs = {
      lotm_trio:
        '<svg viewBox="0 0 80 80" fill="none">' +
          '<circle cx="40" cy="40" r="32" stroke="#c084fc" stroke-width="1.2" stroke-dasharray="4 3" opacity="0.7"/>' +
          '<path d="M16 40 Q40 20 64 40 Q40 60 16 40 Z" fill="rgba(88,28,135,0.45)" stroke="#f8de9d" stroke-width="1.8"/>' +
          '<circle cx="40" cy="40" r="9" fill="#f8de9d"/><ellipse cx="40" cy="40" rx="3" ry="7.5" fill="#1b102b"/>' +
          '<path d="M40 49 V68 M40 61 H46 M40 65 H44" stroke="#f8de9d" stroke-width="2" stroke-linecap="round"/>' +
        '</svg>',
      eternal_darkness:
        '<svg viewBox="0 0 80 80" fill="none">' +
          '<circle cx="40" cy="40" r="30" stroke="#f43f5e" stroke-width="1.2" opacity="0.5"/>' +
          '<path d="M48 16 C30 16, 20 30, 22 46 C24 60, 38 68, 54 62 C40 62, 32 52, 33 40 C34 28, 41 20, 48 16 Z" fill="#fda4af" stroke="#fff1f2" stroke-width="1.3"/>' +
          '<path d="M24 62 L58 22" stroke="#f8de9d" stroke-width="2.2" stroke-linecap="round"/>' +
          '<path d="M58 22 C66 26, 66 38, 54 44" stroke="#e2e8f0" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
        '</svg>',
      chaos_sea_five:
        '<svg viewBox="0 0 80 80" fill="none">' +
          '<circle cx="40" cy="40" r="15" fill="rgba(251,191,36,0.35)" stroke="#fde68a" stroke-width="2"/>' +
          '<g stroke="#f59e0b" stroke-width="2" stroke-linecap="round">' +
            '<line x1="40" y1="10" x2="40" y2="21"/><line x1="40" y1="59" x2="40" y2="70"/>' +
            '<line x1="10" y1="40" x2="21" y2="40"/><line x1="59" y1="40" x2="70" y2="40"/>' +
            '<line x1="19" y1="19" x2="27" y2="27"/><line x1="53" y1="53" x2="61" y2="61"/>' +
            '<line x1="61" y1="19" x2="53" y2="27"/><line x1="27" y1="53" x2="19" y2="61"/>' +
          '</g>' +
          '<polygon points="42,29 34,42 40,42 37,52 47,39 41,39" fill="#fffbeb"/>' +
        '</svg>',
      calamity_disorder:
        '<svg viewBox="0 0 80 80" fill="none">' +
          '<path d="M22 56 L58 20 M58 56 L22 20" stroke="#f87171" stroke-width="2.4" stroke-linecap="round"/>' +
          '<polygon points="40,14 48,28 58,20 54,38 26,38 22,20 32,28" fill="rgba(245,158,11,0.4)" stroke="#fde047" stroke-width="1.8"/>' +
          '<path d="M24 58 H56 M40 38 V64" stroke="#f8de9d" stroke-width="1.8"/>' +
        '</svg>',
      knowledge_fate:
        '<svg viewBox="0 0 80 80" fill="none">' +
          '<circle cx="40" cy="40" r="24" stroke="#38bdf8" stroke-width="1.8" stroke-dasharray="6 4"/>' +
          '<circle cx="40" cy="40" r="14" fill="rgba(56,189,248,0.22)" stroke="#e0f2fe" stroke-width="1.8"/>' +
          '<polygon points="40,14 44,24 40,28 36,24" fill="#f8de9d"/>' +
          '<polygon points="40,66 44,56 40,52 36,56" fill="#f8de9d"/>' +
          '<circle cx="40" cy="40" r="4" fill="#f8de9d"/>' +
        '</svg>',
      random_four:
        '<svg viewBox="0 0 80 80" fill="none">' +
          '<circle cx="40" cy="40" r="28" stroke="#d4a048" stroke-width="1.8"/>' +
          '<circle cx="40" cy="40" r="19" stroke="#f8de9d" stroke-width="1" stroke-dasharray="3 3"/>' +
          '<polygon points="40,10 46,34 70,40 46,46 40,70 34,46 10,40 34,34" fill="rgba(212,160,72,0.3)" stroke="#f8de9d" stroke-width="1.5"/>' +
          '<circle cx="40" cy="40" r="5" fill="#f8de9d"/>' +
        '</svg>'
    };
    var svg = svgs[presetId] || svgs.random_four;
    if (G.ASSETS && G.ASSETS.hasEmblem(presetId)) {
      return G.ASSETS.wrapWithFallback(G.ASSETS.getEmblemUrl(presetId), svg, 'img-contain');
    }
    return svg;
  };

  /* ==================== 3. 28 格环形地图微缩场景插画 ==================== */
  ART.tileScene = function (tile) {
    var svg = ART._tileSceneSvg(tile);
    if (G.ASSETS && G.ASSETS.hasTile(tile)) {
      return G.ASSETS.wrapWithFallback(G.ASSETS.getTileUrl(tile), svg, 'img-cover');
    }
    return svg;
  };

  ART._tileSceneSvg = function (tile) {
    var t = tile.type;
    var idx = tile.index;
    var gid = uid('ts');

    if (t === 'start') {
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#524975"/><stop offset="100%" stop-color="#141322"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
        '<ellipse cx="50" cy="68" rx="46" ry="18" fill="rgba(212,216,235,0.22)"/>' +
        '<path d="M34 72 L36 22 Q50 12 64 22 L66 72 Z" fill="#231e36" stroke="#f2cd80" stroke-width="2"/>' +
        '<path d="M40 26 Q50 19 60 26 L60 50 H40 Z" fill="#171426" stroke="#b99149" stroke-width="1.2"/>' +
        '<path d="M29 52 H71 V64 H29 Z" fill="#2d2642" stroke="#d4a048" stroke-width="1.4"/>' +
        '<circle cx="50" cy="36" r="5" fill="#f8de9d" opacity="0.88"/>' +
        '<path d="M10 78 Q35 66 55 76 T95 72 L100 100 L0 100 Z" fill="rgba(186,192,220,0.24)"/>' +
      '</svg>';
    }

    if (t === 'tarot') {
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="38%" r="65%"><stop offset="0%" stop-color="#6b3431"/><stop offset="100%" stop-color="#19111c"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
        '<circle cx="50" cy="34" r="26" fill="rgba(251,191,36,0.22)"/>' +
        '<polygon points="16,74 30,52 70,52 84,74" fill="#3a2822" stroke="#f2cd80" stroke-width="1.8"/>' +
        '<rect x="48" y="34" width="4" height="22" fill="#e6b863"/>' +
        '<path d="M36 42 Q50 48 64 42" stroke="#e6b863" stroke-width="2" fill="none"/>' +
        '<ellipse cx="50" cy="28" rx="3.5" ry="6" fill="#fef08a"/>' +
        '<ellipse cx="36" cy="36" rx="2.8" ry="4.5" fill="#fde047"/>' +
        '<ellipse cx="64" cy="36" rx="2.8" ry="4.5" fill="#fde047"/>' +
      '</svg>';
    }

    if (t === 'altar') {
      if (tile.altarKind === 'silver_ruins' || idx === 21) {
        return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
          '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#1f2c4f"/><stop offset="100%" stop-color="#0d111f"/></linearGradient></defs>' +
          '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
          '<polygon points="56,6 38,44 50,44 36,78 66,38 52,38" fill="#e0f2fe" opacity="0.92"/>' +
          '<path d="M10 80 L22 44 L34 52 L42 80 Z M62 80 L70 38 L86 48 L92 80 Z" fill="#181d2e" stroke="#64748b" stroke-width="1.4"/>' +
          '<circle cx="50" cy="40" r="28" fill="rgba(186,230,253,0.14)"/>' +
        '</svg>';
      }
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="35%" r="65%"><stop offset="0%" stop-color="#7c471b"/><stop offset="100%" stop-color="#171122"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
        '<polygon points="32,0 68,0 58,76 42,76" fill="rgba(253,224,71,0.16)"/>' +
        '<path d="M22 72 L30 58 H70 L78 72 Z" fill="#3b2922" stroke="#f2cd80" stroke-width="1.6"/>' +
        '<path d="M36 28 Q50 52 64 28 Z" fill="#f59e0b" stroke="#fff2cc" stroke-width="1.6"/>' +
        '<rect x="47" y="42" width="6" height="16" fill="#d4a048"/>' +
        '<ellipse cx="50" cy="22" rx="12" ry="4" fill="none" stroke="#fef08a" stroke-width="1.4"/>' +
      '</svg>';
    }

    if (t === 'draw') {
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#1e4d46"/><stop offset="100%" stop-color="#101724"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
        '<g transform="rotate(-14 50 56)"><rect x="24" y="20" width="32" height="48" rx="4" fill="#231c3d" stroke="#d4a048" stroke-width="1.6"/></g>' +
        '<g transform="rotate(14 50 56)"><rect x="44" y="20" width="32" height="48" rx="4" fill="#231c3d" stroke="#d4a048" stroke-width="1.6"/></g>' +
        '<rect x="34" y="16" width="32" height="50" rx="4" fill="#2f2352" stroke="#f8de9d" stroke-width="2"/>' +
        '<polygon points="50,26 55,41 50,56 45,41" fill="#f8de9d" opacity="0.9"/>' +
        '<circle cx="50" cy="41" r="4" fill="#34d399"/>' +
      '</svg>';
    }

    if (t === 'event') {
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="42%" r="65%"><stop offset="0%" stop-color="#612253"/><stop offset="100%" stop-color="#150e24"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
        '<circle cx="50" cy="42" r="28" fill="none" stroke="#f2cd80" stroke-width="1.4" stroke-dasharray="4 3" opacity="0.7"/>' +
        '<path d="M40 31 C40 21, 60 21, 60 32 C60 39, 50 40, 50 49" fill="none" stroke="#f8de9d" stroke-width="5.5" stroke-linecap="round"/>' +
        '<circle cx="50" cy="60" r="4" fill="#f8de9d"/>' +
      '</svg>';
    }

    if (t === 'steal') {
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#5d2f29"/><stop offset="100%" stop-color="#14111c"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
        '<path d="M22 82 V38 Q50 8 78 38 V82 Z" fill="#1b1526" stroke="#d97706" stroke-width="1.8"/>' +
        '<path d="M34 82 V44 Q50 26 66 44 V82 Z" fill="#0d0b14"/>' +
        '<circle cx="50" cy="36" r="10" fill="rgba(251,146,60,0.28)"/>' +
        '<circle cx="50" cy="36" r="4" fill="#fed7aa"/>' +
        '<circle cx="56" cy="54" r="7" fill="rgba(216,180,254,0.22)" stroke="#f8de9d" stroke-width="1.6"/>' +
      '</svg>';
    }

    if (t === 'boost') {
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="42%" r="62%"><stop offset="0%" stop-color="#6d28d9"/><stop offset="55%" stop-color="#2e1a5e"/><stop offset="100%" stop-color="#0f1224"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
        '<ellipse cx="50" cy="44" rx="22" ry="30" fill="rgba(56,189,248,0.22)" stroke="#c084fc" stroke-width="2.4"/>' +
        '<ellipse cx="50" cy="44" rx="12" ry="20" fill="#e0f2fe" opacity="0.88"/>' +
        '<path d="M22 44 L36 36 M78 44 L64 52" stroke="#f8de9d" stroke-width="1.8" stroke-linecap="round"/>' +
      '</svg>';
    }

    if (t === 'market') {
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#54411e"/><stop offset="100%" stop-color="#131420"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
        '<line x1="50" y1="20" x2="50" y2="66" stroke="#f2cd80" stroke-width="2.6"/>' +
        '<line x1="22" y1="30" x2="78" y2="30" stroke="#f8de9d" stroke-width="2.4"/>' +
        '<path d="M22 30 L15 50 H29 Z M78 30 L71 50 H85 Z" fill="rgba(248,222,157,0.32)" stroke="#f8de9d" stroke-width="1.4"/>' +
        '<rect x="34" y="64" width="32" height="6" rx="2" fill="#d4a048"/>' +
      '</svg>';
    }

    if (t === 'control') {
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="40%" r="65%"><stop offset="0%" stop-color="#3f2d6b"/><stop offset="100%" stop-color="#121324"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
        '<path d="M50 70 V20 M50 50 L24 28 M50 50 L76 28" stroke="#f8de9d" stroke-width="3.6" stroke-linecap="round"/>' +
        '<polygon points="50,12 43,23 57,23" fill="#f8de9d"/>' +
        '<polygon points="18,22 21,34 31,26" fill="#c084fc"/>' +
        '<polygon points="82,22 69,26 79,34" fill="#c084fc"/>' +
      '</svg>';
    }

    if (t === 'discard') {
      return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="42%" r="65%"><stop offset="0%" stop-color="#6e1a2d"/><stop offset="100%" stop-color="#120c16"/></radialGradient></defs>' +
        '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
        '<ellipse cx="50" cy="46" rx="34" ry="18" fill="rgba(148,163,184,0.18)"/>' +
        '<path d="M22 44 Q50 22 78 44 Q50 66 22 44 Z" fill="#2b0c18" stroke="#f43f5e" stroke-width="2"/>' +
        '<circle cx="50" cy="44" r="9" fill="#e11d48"/>' +
        '<ellipse cx="50" cy="44" rx="2.8" ry="8" fill="#09070d"/>' +
      '</svg>';
    }

    return '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">' +
      '<defs><radialGradient id="' + gid + '" cx="50%" cy="32%" r="65%"><stop offset="0%" stop-color="#354873"/><stop offset="100%" stop-color="#111526"/></radialGradient></defs>' +
      '<rect width="100" height="100" fill="url(#' + gid + ')"/>' +
      '<circle cx="50" cy="28" r="14" fill="#fef3c7" opacity="0.92"/>' +
      '<path d="M22 82 V48 L50 24 L78 48 V82 Z" fill="#171b2e" stroke="#cbd5e1" stroke-width="1.6"/>' +
      '<path d="M42 82 V58 Q50 48 58 58 V82 Z" fill="#fde68a" opacity="0.88"/>' +
    '</svg>';
  };

  /* ==================== 4. 3D 琉璃玻璃棋子 ==================== */
  ART.pawn = function (color, playerIndex) {
    var gid = uid('pw');
    var svg = '<svg viewBox="0 0 36 44" xmlns="http://www.w3.org/2000/svg">' +
      '<defs>' +
        '<radialGradient id="' + gid + '" cx="35%" cy="28%" r="70%">' +
          '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>' +
          '<stop offset="36%" stop-color="' + color + '"/>' +
          '<stop offset="100%" stop-color="#120e1e"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<ellipse cx="18" cy="40" rx="13" ry="3.5" fill="rgba(0,0,0,0.68)"/>' +
      '<path d="M8 38 C9 29, 13 24, 15 19 H21 C23 24, 27 29, 28 38 Z" fill="url(#' + gid + ')" stroke="#fff2cc" stroke-width="1.3"/>' +
      '<ellipse cx="18" cy="38" rx="10.5" ry="2.6" fill="' + color + '" stroke="#fff2cc" stroke-width="1.1"/>' +
      '<circle cx="18" cy="11.5" r="7.5" fill="url(#' + gid + ')" stroke="#fff2cc" stroke-width="1.3"/>' +
      '<ellipse cx="15.5" cy="9" rx="2.2" ry="1.3" fill="#ffffff" opacity="0.78"/>' +
    '</svg>';
    return maybeExternal('usePawns', G.ASSETS && G.ASSETS.getPawnUrl(playerIndex), svg, 'img-contain');
  };

  /* ==================== 5. 绯红鎏金多面体神秘学骰子 ==================== */
  ART.occultDie = function (val, isRolling) {
    var v = (val >= 1 && val <= 6) ? val : 1;
    var romans = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI' };
    var svg = ART._occultDieSvg(v, romans[v], isRolling);
    if (G.ASSETS && G.ASSETS.useDice) {
      var diceUrl = G.ASSETS.getDiceUrl();
      return (
        '<div class="die-ext-wrap' + (isRolling ? ' rolling' : '') + '">' +
          '<img class="die-ext-img" src="' + diceUrl + '" alt="" ' +
            'onerror="this.parentNode.outerHTML=decodeURIComponent(this.getAttribute(\'data-fb\'));" ' +
            'data-fb="' + encodeURIComponent(svg) + '" />' +
          '<span class="die-ext-roman">' + romans[v] + '</span>' +
          '<span class="die-ext-num">' + v + '</span>' +
        '</div>'
      );
    }
    return svg;
  };

  ART._occultDieSvg = function (v, roman, isRolling) {
    var gem = uid('dg');
    var rim = uid('dr');
    return '<svg viewBox="0 0 110 110" class="die-svg' + (isRolling ? ' rolling' : '') + '">' +
      '<defs>' +
        '<radialGradient id="' + gem + '" cx="38%" cy="32%" r="70%">' +
          '<stop offset="0%" stop-color="#d42c4b"/>' +
          '<stop offset="55%" stop-color="#7a1127"/>' +
          '<stop offset="100%" stop-color="#350611"/>' +
        '</radialGradient>' +
        '<linearGradient id="' + rim + '" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0%" stop-color="#fff0c2"/>' +
          '<stop offset="50%" stop-color="#d4a048"/>' +
          '<stop offset="100%" stop-color="#8b5a19"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<polygon points="55,6 97,30 97,80 55,104 13,80 13,30" fill="url(#' + gem + ')" stroke="url(#' + rim + ')" stroke-width="3.2"/>' +
      '<polygon points="55,18 86,74 24,74" fill="rgba(190,24,60,0.38)" stroke="url(#' + rim + ')" stroke-width="1.8"/>' +
      '<line x1="55" y1="6" x2="55" y2="18" stroke="url(#' + rim + ')" stroke-width="1.5"/>' +
      '<line x1="97" y1="30" x2="86" y2="74" stroke="url(#' + rim + ')" stroke-width="1.4" opacity="0.75"/>' +
      '<line x1="13" y1="30" x2="24" y2="74" stroke="url(#' + rim + ')" stroke-width="1.4" opacity="0.75"/>' +
      '<line x1="55" y1="104" x2="86" y2="74" stroke="url(#' + rim + ')" stroke-width="1.4" opacity="0.75"/>' +
      '<line x1="55" y1="104" x2="24" y2="74" stroke="url(#' + rim + ')" stroke-width="1.4" opacity="0.75"/>' +
      '<circle cx="55" cy="56" r="16" fill="rgba(18,8,16,0.52)" stroke="#f8de9d" stroke-width="1.3"/>' +
      '<text x="55" y="64" text-anchor="middle" fill="#fff3cf" font-family="Georgia, serif" font-size="25" font-weight="800">' + v + '</text>' +
      '<text x="55" y="34" text-anchor="middle" fill="#f8de9d" font-family="Georgia, serif" font-size="9" opacity="0.88">' + roman + '</text>' +
    '</svg>';
  };

  /* ==================== 5.5 塔罗卡牌透明雕花框叠层 ==================== */
  ART.cardFrameOverlay = function (variant) {
    if (!G.ASSETS || !G.ASSETS.useCardFrames) return '';
    var url = G.ASSETS.getCardFrameUrl(variant);
    return (
      '<img class="tc-frame-overlay" src="' + url + '" alt="" aria-hidden="true" ' +
        'onerror="this.style.display=\'none\';" />'
    );
  };

  /* ==================== 6. 全部 22 条途径专属独立塔罗插画（零兜底！） ==================== */
  var PATHWAY_MOTIFS = {
    // 1. 占卜家(愚者)：提线木偶与灰雾面具
    fool:
      '<line x1="30" y1="22" x2="90" y2="22" stroke="#f2cd80" stroke-width="2.5"/>' +
      '<line x1="42" y1="22" x2="46" y2="54" stroke="#f8de9d" stroke-width="1" opacity="0.75"/>' +
      '<line x1="60" y1="22" x2="60" y2="35" stroke="#f8de9d" stroke-width="1" opacity="0.75"/>' +
      '<line x1="78" y1="22" x2="74" y2="54" stroke="#f8de9d" stroke-width="1" opacity="0.75"/>' +
      '<circle cx="60" cy="44" r="11" fill="#e6d3b3" stroke="#9b7338" stroke-width="1.6"/>' +
      '<circle cx="56" cy="43" r="1.4" fill="#1e152a"/><circle cx="64" cy="43" r="1.4" fill="#1e152a"/>' +
      '<path d="M48 56 H72 L68 82 H52 Z" fill="#3a2359" stroke="#f2cd80" stroke-width="1.6"/>' +
      '<path d="M48 58 L36 74 M72 58 L84 74 M55 82 L50 100 M65 82 L70 100" stroke="#e6d3b3" stroke-width="3" stroke-linecap="round"/>',

    // 2. 偷盗者(错误)：水晶单片眼镜与时光之环
    error:
      '<circle cx="60" cy="54" r="30" fill="none" stroke="#c084fc" stroke-width="1.6" stroke-dasharray="5 4"/>' +
      '<circle cx="60" cy="54" r="19" fill="rgba(192,132,252,0.24)" stroke="#f8de9d" stroke-width="2.8"/>' +
      '<path d="M49 44 L71 64" stroke="#ffffff" stroke-width="1.8" opacity="0.82"/>' +
      '<path d="M79 54 Q88 76 74 96" fill="none" stroke="#d4a048" stroke-width="2" stroke-dasharray="3 2"/>' +
      '<polygon points="75,32 78,39 85,42 78,45 75,52 72,45 65,42 72,39" fill="#fff8dc"/>',

    // 3. 学徒(门)：星界拱门与星之匙
    door:
      '<path d="M30 98 V48 C30 22, 90 22, 90 48 V98 Z" fill="#171438" stroke="#f2cd80" stroke-width="2.2"/>' +
      '<ellipse cx="60" cy="58" rx="19" ry="26" fill="rgba(99,102,241,0.45)" stroke="#c7d2fe" stroke-width="1.8"/>' +
      '<circle cx="60" cy="48" r="7" fill="none" stroke="#f8de9d" stroke-width="2.2"/>' +
      '<path d="M60 55 V80 M60 70 H67 M60 76 H65" stroke="#f8de9d" stroke-width="2.2" stroke-linecap="round"/>',

    // 4. 观众(空想家)：黄金龙瞳与作家羽毛笔
    visionary:
      '<path d="M18 54 Q60 22 102 54 Q60 86 18 54 Z" fill="#2c1f10" stroke="#fde68a" stroke-width="2.2"/>' +
      '<circle cx="60" cy="54" r="15" fill="#f59e0b"/>' +
      '<ellipse cx="60" cy="54" rx="4" ry="13" fill="#120c05"/>' +
      '<path d="M34 94 Q64 78 92 26" stroke="#fef3c7" stroke-width="2.4" fill="none" stroke-linecap="round"/>' +
      '<path d="M70 50 Q86 44 92 26 Q78 32 70 50 Z" fill="rgba(254,243,199,0.45)"/>',

    // 5. 水手(暴君)：怒海风暴与黄金雷霆三叉戟
    tyrant:
      '<path d="M12 88 Q36 74 60 88 T108 88 L108 112 L12 112 Z" fill="rgba(56,189,248,0.28)"/>' +
      '<path d="M60 20 V96 M38 28 V48 Q60 58 82 48 V28" fill="none" stroke="#7dd3fc" stroke-width="3.2" stroke-linecap="round"/>' +
      '<polygon points="64,22 46,56 58,56 50,86 76,48 62,48" fill="#fef08a" opacity="0.92"/>',

    // 6. 歌颂者(太阳)：永恒烈阳与神圣金辉
    sun:
      '<circle cx="60" cy="56" r="19" fill="#fb923c" stroke="#fff7ed" stroke-width="2.4"/>' +
      '<circle cx="60" cy="56" r="10" fill="#fef08a"/>' +
      '<g stroke="#fde047" stroke-width="2.6" stroke-linecap="round">' +
        '<line x1="60" y1="14" x2="60" y2="29"/><line x1="60" y1="83" x2="60" y2="98"/>' +
        '<line x1="18" y1="56" x2="33" y2="56"/><line x1="87" y1="56" x2="102" y2="56"/>' +
        '<line x1="30" y1="26" x2="40" y2="36"/><line x1="80" y1="76" x2="90" y2="86"/>' +
        '<line x1="90" y1="26" x2="80" y2="36"/><line x1="40" y1="76" x2="30" y2="86"/>' +
      '</g>',

    // 7. 阅读者(白塔)：纯白高塔、发光典籍与全知之眼
    white_tower:
      '<path d="M44 96 L48 44 H72 L76 96 Z" fill="#2c2638" stroke="#fef08a" stroke-width="1.8"/>' +
      '<polygon points="44,44 60,22 76,44" fill="#eab308" stroke="#fffbeb" stroke-width="1.6"/>' +
      '<path d="M22 72 Q42 64 60 72 Q78 64 98 72 L94 94 Q76 86 60 94 Q44 86 26 94 Z" fill="#1e1b2e" stroke="#f8de9d" stroke-width="1.8"/>' +
      '<circle cx="60" cy="40" r="7" fill="#fffbeb"/><circle cx="60" cy="40" r="3" fill="#ca8a04"/>',

    // 8. 秘祈人(倒吊人)：倒悬暗红圣架与荆棘阴影
    hanged_man:
      '<circle cx="60" cy="54" r="28" fill="none" stroke="#f87171" stroke-width="1.5" stroke-dasharray="4 3"/>' +
      '<rect x="56" y="20" width="8" height="74" rx="2" fill="#450a0a" stroke="#fca5a5" stroke-width="1.8"/>' +
      '<rect x="30" y="64" width="60" height="8" rx="2" fill="#450a0a" stroke="#fca5a5" stroke-width="1.8"/>' +
      '<path d="M60 22 C66 30, 54 36, 60 44" stroke="#ef4444" stroke-width="2.4" fill="none"/>' +
      '<circle cx="60" cy="68" r="5" fill="#dc2626" stroke="#fecaca" stroke-width="1.4"/>',

    // 9. 不眠者(黑暗)：银色弯月、夜幕斗篷与隐秘星辰
    darkness:
      '<path d="M72 22 C48 22, 36 38, 38 56 C40 72, 56 82, 74 76 C58 76, 49 64, 51 50 C53 36, 60 27, 72 22 Z" fill="#e0e7ff" stroke="#a5b4fc" stroke-width="1.6"/>' +
      '<path d="M36 102 C38 76, 50 66, 60 66 C70 66, 82 76, 84 102 Z" fill="#0d0e1c" stroke="#818cf8" stroke-width="1.5"/>' +
      '<circle cx="60" cy="58" r="7" fill="#0d0e1c" stroke="#a5b4fc" stroke-width="1.1"/>' +
      '<circle cx="82" cy="34" r="2.2" fill="#fff"/><circle cx="30" cy="36" r="1.8" fill="#c7d2fe"/>',

    // 10. 收尸人(死神)：苍白骨冠、羽毛与渡亡镰刀
    death:
      '<circle cx="60" cy="46" r="18" fill="#cbd5e1" stroke="#f8fafc" stroke-width="1.6"/>' +
      '<circle cx="53" cy="44" r="4" fill="#0f172a"/><circle cx="67" cy="44" r="4" fill="#0f172a"/>' +
      '<path d="M52 57 H68" stroke="#0f172a" stroke-width="2.4"/>' +
      '<path d="M26 94 L82 24 C92 34, 92 50, 74 56" fill="none" stroke="#f2cd80" stroke-width="2.6"/>',

    // 11. 战士(黄昏巨人)：黄昏大剑与巨盾暮光
    twilight_giant:
      '<circle cx="60" cy="64" r="28" fill="rgba(251,146,60,0.28)"/>' +
      '<path d="M34 36 H86 L82 72 Q60 94 38 72 Z" fill="#431407" stroke="#fdba74" stroke-width="2"/>' +
      '<polygon points="60,16 66,70 60,76 54,70" fill="#ffedd5" stroke="#f97316" stroke-width="1.6"/>' +
      '<rect x="42" y="70" width="36" height="5" rx="2" fill="#f2cd80"/>' +
      '<rect x="57.5" y="75" width="5" height="17" fill="#c2410c"/>',

    // 12. 猎人(红祭司)：炽焰铁冠、战旗与交叉长矛
    red_priest:
      '<path d="M26 92 L94 24 M94 92 L26 24" stroke="#fca5a5" stroke-width="2.6" stroke-linecap="round"/>' +
      '<polygon points="60,16 74,40 90,28 84,60 36,60 30,28 46,40" fill="#991b1b" stroke="#fde047" stroke-width="2"/>' +
      '<path d="M46 60 Q60 40 74 60 Q60 78 46 60 Z" fill="#f97316" opacity="0.88"/>' +
      '<circle cx="60" cy="54" r="5" fill="#fef08a"/>',

    // 13. 刺客(魔女)：幽魅黑晶魔镜与银丝蛛网
    demoness:
      '<path d="M20 20 L100 100 M100 20 L20 100 M60 14 V102 M16 58 H104" stroke="rgba(249,168,212,0.22)" stroke-width="1"/>' +
      '<ellipse cx="60" cy="54" rx="22" ry="30" fill="#2e1038" stroke="#f9a8d4" stroke-width="2.4"/>' +
      '<ellipse cx="60" cy="54" rx="15" ry="23" fill="rgba(190,24,93,0.38)" stroke="#fbcfe8" stroke-width="1.2"/>' +
      '<path d="M52 44 L68 62" stroke="#fff" stroke-width="1.6" opacity="0.7"/>' +
      '<rect x="56" y="84" width="8" height="16" rx="2" fill="#be185d" stroke="#f8de9d" stroke-width="1.2"/>',

    // 14. 窥秘人(隐者)：星象古卷、秘术符环与神秘之眼
    hermit:
      '<rect x="28" y="24" width="64" height="68" rx="4" fill="#17253b" stroke="#7dd3fc" stroke-width="2"/>' +
      '<rect x="22" y="20" width="76" height="8" rx="4" fill="#d4a048"/><rect x="22" y="88" width="76" height="8" rx="4" fill="#d4a048"/>' +
      '<circle cx="60" cy="58" r="18" fill="none" stroke="#38bdf8" stroke-width="1.6" stroke-dasharray="4 3"/>' +
      '<path d="M42 58 Q60 44 78 58 Q60 72 42 58 Z" fill="#0c4a6e" stroke="#f8de9d" stroke-width="1.6"/>' +
      '<circle cx="60" cy="58" r="5" fill="#bae6fd"/>',

    // 15. 通识者(完美者)：互咬黄铜蒸汽齿轮与炼金圆规
    paragon:
      '<circle cx="48" cy="52" r="20" fill="none" stroke="#f2cd80" stroke-width="5" stroke-dasharray="7 5"/>' +
      '<circle cx="48" cy="52" r="12" fill="#134e4a" stroke="#99f6e4" stroke-width="1.8"/>' +
      '<circle cx="76" cy="74" r="14" fill="none" stroke="#d4a048" stroke-width="4.5" stroke-dasharray="6 4"/>' +
      '<circle cx="76" cy="74" r="7" fill="#0f766e" stroke="#f8de9d" stroke-width="1.5"/>' +
      '<path d="M60 22 L42 78 M60 22 L78 78" stroke="#fef3c7" stroke-width="1.6" opacity="0.8"/>',

    // 16. 怪物(命运之轮)：水银衔尾蛇与金色概率转轮
    wheel_of_fortune:
      '<circle cx="60" cy="56" r="30" fill="none" stroke="#e2e8f0" stroke-width="4"/>' +
      '<circle cx="60" cy="56" r="22" fill="none" stroke="#f8de9d" stroke-width="1.4" stroke-dasharray="4 3"/>' +
      '<g stroke="#cbd5e1" stroke-width="1.6">' +
        '<line x1="60" y1="26" x2="60" y2="86"/><line x1="30" y1="56" x2="90" y2="56"/>' +
        '<line x1="39" y1="35" x2="81" y2="77"/><line x1="81" y1="35" x2="39" y2="77"/>' +
      '</g>' +
      '<circle cx="60" cy="26" r="5" fill="#f8de9d" stroke="#0f172a" stroke-width="1.2"/>' +
      '<circle cx="60" cy="56" r="7" fill="#64748b" stroke="#fff" stroke-width="1.6"/>',

    // 17. 耕种者(母亲)：翡翠生命古树与金色麦穗
    mother:
      '<circle cx="60" cy="46" r="26" fill="rgba(52,211,153,0.32)" stroke="#86efac" stroke-width="1.8"/>' +
      '<path d="M55 96 L57 54 Q46 44 38 42 M65 96 L63 54 Q74 44 82 42 M60 96 V34" stroke="#d4a048" stroke-width="3.6" fill="none" stroke-linecap="round"/>' +
      '<circle cx="46" cy="42" r="9" fill="#10b981" opacity="0.82"/><circle cx="74" cy="42" r="9" fill="#10b981" opacity="0.82"/>' +
      '<circle cx="60" cy="32" r="10" fill="#34d399" opacity="0.88"/>' +
      '<circle cx="60" cy="48" r="4" fill="#fef08a"/>',

    // 18. 药师(月亮)：硕大绯红满月与深红炼金圣瓶
    moon:
      '<circle cx="60" cy="40" r="24" fill="#e11d48" stroke="#fda4af" stroke-width="1.8"/>' +
      '<circle cx="52" cy="34" r="6" fill="rgba(255,228,230,0.22)"/>' +
      '<path d="M52 58 H68 L65 70 C76 74, 78 88, 72 94 H48 C42 88, 44 74, 55 70 Z" fill="#4c0519" stroke="#f8de9d" stroke-width="2"/>' +
      '<path d="M48 82 H72 L70 92 H50 Z" fill="#fb7185"/>',

    // 19. 罪犯(深渊)：深渊恶魔弯角与硫磺炽焰裂谷
    abyss:
      '<path d="M24 30 C18 52, 34 62, 48 56 C38 52, 34 42, 38 28 Z" fill="#dc2626" stroke="#fca5a5" stroke-width="1.5"/>' +
      '<path d="M96 30 C102 52, 86 62, 72 56 C82 52, 86 42, 82 28 Z" fill="#dc2626" stroke="#fca5a5" stroke-width="1.5"/>' +
      '<polygon points="60,34 78,66 60,96 42,66" fill="#450a0a" stroke="#f87171" stroke-width="2"/>' +
      '<ellipse cx="53" cy="60" rx="3" ry="5" fill="#fde047"/><ellipse cx="67" cy="60" rx="3" ry="5" fill="#fde047"/>',

    // 20. 囚犯(被缚者)：诅咒铁链枷锁与幽绿怨灵鬼火
    chained:
      '<ellipse cx="44" cy="44" rx="14" ry="9" transform="rotate(-35 44 44)" fill="none" stroke="#d4d4d8" stroke-width="4.5"/>' +
      '<ellipse cx="60" cy="58" rx="14" ry="9" transform="rotate(35 60 58)" fill="none" stroke="#a1a1aa" stroke-width="4.5"/>' +
      '<ellipse cx="76" cy="72" rx="14" ry="9" transform="rotate(-35 76 72)" fill="none" stroke="#d4d4d8" stroke-width="4.5"/>' +
      '<path d="M60 24 Q72 42 60 54 Q48 42 60 24 Z" fill="#4ade80" opacity="0.85"/>' +
      '<circle cx="60" cy="44" r="4" fill="#dcfce7"/>',

    // 21. 律师(黑皇帝)：黑曜石扭曲王冠与黄金秩序裂门
    black_emperor:
      '<polygon points="24,74 18,34 40,52 60,22 80,52 102,34 96,74" fill="#1c1917" stroke="#fde047" stroke-width="2.4"/>' +
      '<rect x="24" y="74" width="72" height="10" rx="2" fill="#a16207" stroke="#fef08a" stroke-width="1.6"/>' +
      '<polygon points="60,38 67,54 60,68 53,54" fill="#eab308" stroke="#fffbeb" stroke-width="1.3"/>' +
      '<circle cx="38" cy="62" r="3.5" fill="#fde047"/><circle cx="82" cy="62" r="3.5" fill="#fde047"/>',

    // 22. 仲裁人(审判者)：律法圣剑贯穿黄金平衡天平
    justiciar:
      '<polygon points="60,16 65,74 60,80 55,74" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.5"/>' +
      '<rect x="46" y="74" width="28" height="5" rx="2" fill="#d97706"/>' +
      '<rect x="57.5" y="79" width="5" height="16" fill="#92400e"/>' +
      '<line x1="22" y1="40" x2="98" y2="40" stroke="#fde047" stroke-width="2.6"/>' +
      '<path d="M22 40 L14 60 H30 Z M98 40 L90 60 H106 Z" fill="rgba(251,191,36,0.34)" stroke="#fde68a" stroke-width="1.5"/>'
  };

  ART.cardArt = function (card) {
    var fallbackSvg = ART._cardArtSvg(card);
    if (ART.customCardUrl && card.kind === 'seq') {
      var url = ART.customCardUrl(card);
      if (url) return G.ASSETS.wrapWithFallback(url, fallbackSvg, 'img-cover');
    }
    if (G.ASSETS) {
      if (card.kind === 'seq' && G.ASSETS.hasSeqCard(card.pathwayId, card.seq)) {
        return G.ASSETS.wrapWithFallback(G.ASSETS.getSeqCardUrl(card.pathwayId, card.seq), fallbackSvg, 'img-cover');
      }
      if ((card.kind === 'wild' || card.kind === 'relic') && G.ASSETS.hasSpecialCard(card)) {
        return G.ASSETS.wrapWithFallback(G.ASSETS.getSpecialCardUrl(card), fallbackSvg, 'img-cover');
      }
    }
    return fallbackSvg;
  };

  ART._cardArtSvg = function (card) {
    var gid = uid('ca');

    if (card.kind === 'relic') {
      var rMap = {
        fate_dice:
          '<svg viewBox="0 0 120 120">' +
            '<defs><radialGradient id="' + gid + '" cx="50%" cy="45%" r="60%"><stop offset="0%" stop-color="#612f63"/><stop offset="100%" stop-color="#141022"/></radialGradient></defs>' +
            '<rect width="120" height="120" fill="url(#' + gid + ')"/>' +
            '<polygon points="60,18 96,38 96,82 60,102 24,82 24,38" fill="#6b1a36" stroke="#f8de9d" stroke-width="2.5"/>' +
            '<polygon points="60,18 96,38 60,58 24,38" fill="#9d294f" stroke="#f8de9d" stroke-width="1.4"/>' +
            '<circle cx="60" cy="38" r="4" fill="#fff3cf"/><circle cx="42" cy="70" r="3.5" fill="#f8de9d"/><circle cx="78" cy="70" r="3.5" fill="#f8de9d"/><circle cx="60" cy="80" r="3.5" fill="#f8de9d"/>' +
          '</svg>',
        steal_glove:
          '<svg viewBox="0 0 120 120">' +
            '<defs><radialGradient id="' + gid + '" cx="50%" cy="45%" r="60%"><stop offset="0%" stop-color="#521f42"/><stop offset="100%" stop-color="#120e1c"/></radialGradient></defs>' +
            '<rect width="120" height="120" fill="url(#' + gid + ')"/>' +
            '<path d="M40 94 L38 52 L44 26 L51 50 L57 20 L64 50 L72 26 L76 54 L84 42 L82 68 L74 94 Z" fill="#2a1c36" stroke="#f2cd80" stroke-width="2.2"/>' +
            '<circle cx="60" cy="64" r="7" fill="#c084fc" stroke="#fff3cf" stroke-width="1.5"/>' +
            '<path d="M40 84 H76" stroke="#d4a048" stroke-width="2.2"/>' +
          '</svg>',
        tarot_pray:
          '<svg viewBox="0 0 120 120">' +
            '<defs><radialGradient id="' + gid + '" cx="50%" cy="40%" r="62%"><stop offset="0%" stop-color="#6b4b22"/><stop offset="100%" stop-color="#151224"/></radialGradient></defs>' +
            '<rect width="120" height="120" fill="url(#' + gid + ')"/>' +
            '<circle cx="60" cy="54" r="34" fill="none" stroke="#f8de9d" stroke-width="1.8" stroke-dasharray="5 3"/>' +
            '<path d="M26 54 Q60 24 94 54 Q60 84 26 54 Z" fill="#23193b" stroke="#f8de9d" stroke-width="2.2"/>' +
            '<circle cx="60" cy="54" r="11" fill="#f59e0b"/><ellipse cx="60" cy="54" rx="3.5" ry="9" fill="#140c21"/>' +
          '</svg>',
        spirit_door:
          '<svg viewBox="0 0 120 120">' +
            '<defs><radialGradient id="' + gid + '" cx="50%" cy="48%" r="62%"><stop offset="0%" stop-color="#4338ca"/><stop offset="100%" stop-color="#101124"/></radialGradient></defs>' +
            '<rect width="120" height="120" fill="url(#' + gid + ')"/>' +
            '<path d="M32 100 V46 C32 22, 88 22, 88 46 V100 Z" fill="#1b1840" stroke="#f2cd80" stroke-width="2.4"/>' +
            '<ellipse cx="60" cy="62" rx="18" ry="26" fill="rgba(167,139,250,0.45)" stroke="#e0f2fe" stroke-width="1.8"/>' +
            '<circle cx="60" cy="62" r="7" fill="#ffffff"/>' +
          '</svg>',
        requiem_hymn:
          '<svg viewBox="0 0 120 120">' +
            '<defs><radialGradient id="' + gid + '" cx="50%" cy="40%" r="62%"><stop offset="0%" stop-color="#2b3d6b"/><stop offset="100%" stop-color="#0f1221"/></radialGradient></defs>' +
            '<rect width="120" height="120" fill="url(#' + gid + ')"/>' +
            '<path d="M74 22 C48 22, 34 40, 36 62 C38 82, 56 94, 78 88 C60 88, 50 74, 52 56 C54 40, 62 28, 74 22 Z" fill="#fef3c7" stroke="#f2cd80" stroke-width="1.8"/>' +
            '<circle cx="76" cy="48" r="3" fill="#fff"/><circle cx="88" cy="36" r="2" fill="#f8de9d"/><circle cx="84" cy="66" r="2.2" fill="#c084fc"/>' +
          '</svg>'
      };
      return rMap[card.relicId] || rMap.tarot_pray;
    }

    if (card.kind === 'wild') {
      var wColors = {
        low:  ['#10b981', '#064e3b', '#a7f3d0'],
        mid:  ['#3b82f6', '#1e3a8a', '#bfdbfe'],
        high: ['#a855f7', '#4c1d95', '#f3e8ff'],
        god:  ['#f59e0b', '#78350f', '#fef3c7']
      };
      var pal = wColors[card.wildTier] || wColors.low;
      return '<svg viewBox="0 0 120 120">' +
        '<defs><radialGradient id="' + gid + '" cx="50%" cy="52%" r="58%"><stop offset="0%" stop-color="' + pal[0] + '" stop-opacity="0.62"/><stop offset="100%" stop-color="#0e101f"/></radialGradient></defs>' +
        '<rect width="120" height="120" fill="url(#' + gid + ')"/>' +
        '<circle cx="60" cy="64" r="34" fill="' + pal[0] + '" opacity="0.18"/>' +
        '<rect x="52" y="18" width="16" height="8" rx="2" fill="#b48136" stroke="#f8de9d" stroke-width="1.2"/>' +
        '<path d="M50 26 H70 L66 44 C82 52, 86 72, 80 86 C75 96, 45 96, 40 86 C34 72, 38 52, 54 44 Z" fill="' + pal[1] + '" stroke="#f8de9d" stroke-width="2.2"/>' +
        '<path d="M43 72 C46 66, 74 66, 77 72 C80 84, 72 91, 60 91 C48 91, 40 84, 43 72 Z" fill="' + pal[0] + '"/>' +
        '<circle cx="53" cy="76" r="3.5" fill="' + pal[2] + '" opacity="0.88"/><circle cx="66" cy="82" r="2.5" fill="#fff" opacity="0.82"/>' +
        '<polygon points="60,46 64,56 60,64 56,56" fill="' + pal[2] + '"/>' +
      '</svg>';
    }

    var pid = card.pathwayId;
    var p = G.PATHWAY_MAP[pid] || { color: '#9333ea', accent: '#f8de9d' };
    var seqStars = card.seq === 0 ? '✦ 序列0 · 真神 ✦' : (card.seq <= 4 ? '✦ ✦ 半神高阶 ✦ ✦' : '✦');
    var motif = PATHWAY_MOTIFS[pid] || PATHWAY_MOTIFS.fool;

    return '<svg viewBox="0 0 120 120">' +
      '<defs>' +
        '<radialGradient id="' + gid + '" cx="50%" cy="42%" r="65%">' +
          '<stop offset="0%" stop-color="' + p.color + '" stop-opacity="0.62"/>' +
          '<stop offset="100%" stop-color="#100f1f"/>' +
        '</radialGradient>' +
      '</defs>' +
      '<rect width="120" height="120" fill="url(#' + gid + ')"/>' +
      '<path d="M12 114 V40 C12 14, 108 14, 108 40 V114 Z" fill="none" stroke="rgba(248,222,157,0.3)" stroke-width="1.2"/>' +
      motif +
      '<text x="60" y="112" text-anchor="middle" fill="#f8de9d" font-size="8.5" opacity="0.88">' + seqStars + '</text>' +
    '</svg>';
  };

  /* ==================== 7. 统一轻奢香槟金线性 SVG 图标系统（彻底取代跨平台 Emoji 豆腐块） ==================== */
  var UI_ICON_PATHS = {
    fog:       '<path d="M3 9c2.5-2 5.5-2 8 0s5.5 2 8 0"/><path d="M2 14c2.8-2 6-2 9 0s6.2 2 10 0"/><path d="M5 19c2.2-1.5 4.8-1.5 7 0s4.8 1.5 7 0"/>',
    dice:      '<polygon points="12,2 21,7 21,17 12,22 3,17 3,7"/><polyline points="3,7 12,12 21,7"/><line x1="12" y1="12" x2="12" y2="22"/><circle cx="12" cy="7" r="1" fill="currentColor" stroke="none"/>',
    target:    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><line x1="12" y1="1" x2="12" y2="4"/><line x1="12" y1="20" x2="12" y2="23"/><line x1="1" y1="12" x2="4" y2="12"/><line x1="20" y1="12" x2="23" y2="12"/>',
    music:     '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
    music_off: '<path d="M9 18V5l12-2v9"/><circle cx="6" cy="18" r="3"/><line x1="3" y1="3" x2="21" y2="21"/>',
    sound:     '<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/>',
    sound_off: '<polygon points="11,5 6,9 2,9 2,15 6,15 11,19"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/>',
    bolt:      '<polygon points="13,2 4,14 11,14 10,22 20,10 13,10"/>',
    cards:     '<rect x="7" y="3" width="12" height="16" rx="2"/><path d="M5 7H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1"/><polygon points="13,8 14.3,10.5 17,11 14.3,11.5 13,14 11.7,11.5 9,11 11.7,10.5" fill="currentColor" stroke="none"/>',
    book:      '<path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H11v18H4.5A2.5 2.5 0 0 1 2 18.5z"/><path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H13v18h6.5A2.5 2.5 0 0 0 22 18.5z"/>',
    scroll:    '<path d="M8 3h10a3 3 0 0 1 0 6H6a3 3 0 0 0 0 6h12"/><path d="M6 6v12a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V9"/><line x1="10" y1="12" x2="16" y2="12"/><line x1="10" y1="16" x2="14" y2="16"/>',
    map:       '<polygon points="3,6 9,3 15,6 21,3 21,18 15,21 9,18 3,21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',
    cosmos:    '<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-24 12 12)"/><circle cx="19" cy="6" r="1.2" fill="currentColor" stroke="none"/>',
    flask:     '<path d="M9 3h6"/><path d="M10 3v5.5L4.8 18A2.2 2.2 0 0 0 6.7 21h10.6a2.2 2.2 0 0 0 1.9-3L14 8.5V3"/><path d="M7.5 15h9"/>',
    sparkle:   '<path d="M12 2l2.1 6.9L21 11l-6.9 2.1L12 20l-2.1-6.9L3 11l6.9-2.1z"/>',
    switch:    '<polyline points="16,3 21,3 21,8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21,16 21,21 16,21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>',
    crown:     '<path d="M3 18h18l-1.5-10-4.5 4-3-6-3 6-4.5-4z"/><line x1="4" y1="21" x2="20" y2="21"/>',
    shield:    '<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/>',
    chain:     '<path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.5-1.5"/>',
    pause:     '<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
    moon:      '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z"/>',
    sun:       '<circle cx="12" cy="12" r="4.5"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="4.9" y1="4.9" x2="7.1" y2="7.1"/><line x1="16.9" y1="16.9" x2="19.1" y2="19.1"/><line x1="19.1" y1="4.9" x2="16.9" y2="7.1"/><line x1="7.1" y1="16.9" x2="4.9" y2="19.1"/>',
    flame:     '<path d="M12 2c3 4 6 6.5 6 11a6 6 0 1 1-12 0c0-2.5 1.5-5 3-7 0 2 1.2 3 2.5 3.5C11 7 11.2 4.5 12 2z"/>',
    eye:       '<path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3"/>',
    monocle:   '<circle cx="10" cy="10" r="6"/><path d="M15.6 12.2c2.5 2 2.8 5.8.6 8.8"/><polygon points="10,7 10.8,9.2 13,10 10.8,10.8 10,13 9.2,10.8 7,10 9.2,9.2" fill="currentColor" stroke="none"/>',
    glove:     '<path d="M18 11V6a1.5 1.5 0 0 0-3 0v3"/><path d="M15 9V5a1.5 1.5 0 0 0-3 0v4"/><path d="M12 9V6a1.5 1.5 0 0 0-3 0v5"/><path d="M9 11V8.5a1.5 1.5 0 0 0-3 0V15a6 6 0 0 0 12 0v-4z"/>',
    door:      '<path d="M5 21V9a7 7 0 0 1 14 0v12"/><line x1="3" y1="21" x2="21" y2="21"/><circle cx="15" cy="13" r="1.2" fill="currentColor" stroke="none"/>',
    scales:    '<line x1="12" y1="3" x2="12" y2="21"/><line x1="5" y1="7" x2="19" y2="7"/><path d="M5 7l-2.5 6h5z"/><path d="M19 7l-2.5 6h5z"/><line x1="8" y1="21" x2="16" y2="21"/>',
    gear:      '<circle cx="12" cy="12" r="3.2"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
    sword:     '<polyline points="14.5,17.5 3,6 3,3 6,3 17.5,14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><polyline points="14.5,6.5 18,3 21,3 21,6 17.5,9.5"/><line x1="5" y1="14" x2="9" y2="18"/><line x1="7" y1="17" x2="4" y2="20"/>',
    temple:    '<polygon points="12,3 3,8 21,8"/><line x1="6" y1="8" x2="6" y2="18"/><line x1="12" y1="8" x2="12" y2="18"/><line x1="18" y1="8" x2="18" y2="18"/><line x1="3" y1="20" x2="21" y2="20"/>',
    wheel:     '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.5"/><line x1="12" y1="2" x2="12" y2="9.5"/><line x1="12" y1="14.5" x2="12" y2="22"/><line x1="2" y1="12" x2="9.5" y2="12"/><line x1="14.5" y1="12" x2="22" y2="12"/>',
    heart:     '<path d="M12 20.5s-7.5-4.8-9-9.5A5 5 0 0 1 12 6.5 5 5 0 0 1 21 11c-1.5 4.7-9 9.5-9 9.5z"/>',
    skull:     '<path d="M12 3a8 8 0 0 0-8 8c0 3 1.6 5.2 3.5 6.3V20h9v-2.7C18.4 16.2 20 14 20 11a8 8 0 0 0-8-8z"/><circle cx="9.2" cy="11.5" r="1.4" fill="currentColor" stroke="none"/><circle cx="14.8" cy="11.5" r="1.4" fill="currentColor" stroke="none"/>',
    brain:     '<path d="M9.5 4a3.5 3.5 0 0 0-3.5 3.5A3 3 0 0 0 4 10.5a3.5 3.5 0 0 0 1.5 2.9A3.5 3.5 0 0 0 9 19h2V4z"/><path d="M14.5 4A3.5 3.5 0 0 1 18 7.5a3 3 0 0 1 2 3 3.5 3.5 0 0 1-1.5 2.9A3.5 3.5 0 0 1 15 19h-2V4z"/>',
    hat:       '<path d="M6 16l1.5-10h9L18 16"/><line x1="3" y1="16" x2="21" y2="16"/><line x1="7" y1="13" x2="17" y2="13"/>',
    gem:       '<polygon points="6,4 18,4 22,10 12,21 2,10"/><line x1="2" y1="10" x2="22" y2="10"/><polyline points="12,21 8,10 12,4 16,10 12,21"/>',
    anchor:    '<circle cx="12" cy="5" r="2"/><line x1="12" y1="7" x2="12" y2="21"/><line x1="8" y1="11" x2="16" y2="11"/><path d="M5 14a7 7 0 0 0 14 0"/>',
    candle:    '<rect x="9" y="10" width="6" height="11" rx="1"/><path d="M12 3c1.6 2 2.2 3.2 2.2 4.5a2.2 2.2 0 1 1-4.4 0C9.8 6.2 10.4 5 12 3z"/><line x1="6" y1="21" x2="18" y2="21"/>',
    question:  '<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.3.9c0 1.8-2.6 2.3-2.6 4"/><circle cx="12" cy="17.3" r="1" fill="currentColor" stroke="none"/>',
    swirl:     '<path d="M12 12a2 2 0 1 0 2 2 4 4 0 1 0-4-4 6.5 6.5 0 1 0 6.5 6.5A9 9 0 1 0 7 7"/>',
    leaf:      '<path d="M5 21c1-7 6-14 15-16-2 9-8 14-15 16z"/><path d="M5 21c3-3 7-7 11-11"/>',
    hourglass: '<path d="M6 3h12M6 21h12M7 3v4l5 5-5 5v4M17 3v4l-5 5 5 5v4"/>',
    sliders:   '<line x1="4" y1="6" x2="20" y2="6"/><circle cx="9" cy="6" r="2"/><line x1="4" y1="12" x2="20" y2="12"/><circle cx="15" cy="12" r="2"/><line x1="4" y1="18" x2="20" y2="18"/><circle cx="10" cy="18" r="2"/>',
    refresh:   '<polyline points="21,4 21,10 15,10"/><path d="M20.4 14A8.5 8.5 0 1 1 18 6.2L21 10"/>',
    alert:     '<polygon points="12,3 22,20 2,20"/><line x1="12" y1="9" x2="12" y2="14"/><circle cx="12" cy="17.2" r="1" fill="currentColor" stroke="none"/>',
    step:      '<path d="M7 13a3 3 0 1 1 6 0c0 2-1.5 3.5-3 5-1.5-1.5-3-3-3-5z"/><path d="M13 7a2.5 2.5 0 1 1 5 0c0 1.6-1.2 2.8-2.5 4-1.3-1.2-2.5-2.4-2.5-4z"/>',
    trash:     '<polyline points="4,7 20,7"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
    play:      '<polygon points="7,5 19,12 7,19" fill="currentColor" stroke="none"/>'
  };

  var EMOJI_TO_ICON = {
    '🌫': 'fog', '🎲': 'dice', '🎯': 'target', '🎵': 'music', '🔕': 'music_off',
    '🔊': 'sound', '🔇': 'sound_off', '⚡': 'bolt', '🃏': 'cards', '📖': 'book',
    '📚': 'book', '📜': 'scroll', '🗺': 'map', '🌌': 'cosmos', '⚗': 'flask',
    '🧪': 'flask', '✨': 'sparkle', '🌟': 'sparkle', '⚜': 'sparkle', '🔀': 'switch',
    '👑': 'crown', '🏆': 'crown', '🛡': 'shield', '⛓': 'chain', '⏸': 'pause',
    '🌙': 'moon', '🌑': 'moon', '🌕': 'moon', '☀': 'sun', '🔥': 'flame',
    '👁': 'eye', '🕵': 'eye', '🧐': 'monocle', '🧤': 'glove', '🚪': 'door',
    '⚖': 'scales', '⚙': 'gear', '⚔': 'sword', '🏛': 'temple', '☸': 'wheel',
    '❤': 'heart', '💛': 'heart', '🩸': 'heart', '💀': 'skull', '😈': 'skull',
    '🕷': 'skull', '🧠': 'brain', '🎩': 'hat', '💎': 'gem', '⚓': 'anchor',
    '🕯': 'candle', '❓': 'question', '🌀': 'swirl', '🌪': 'swirl', '🕳': 'swirl',
    '☄': 'bolt', '🌿': 'leaf', '🌹': 'leaf', '🐍': 'swirl', '🔮': 'cosmos',
    '🎭': 'monocle', '🤝': 'switch', '⏳': 'hourglass', '🎛': 'sliders',
    '🔄': 'refresh', '♻': 'refresh', '⚠': 'alert', '👣': 'step', '🗑': 'trash',
    '📦': 'cards', '🏚': 'temple', '▶': 'play'
  };

  ART.ico = function (name, cls) {
    var body = UI_ICON_PATHS[name] || UI_ICON_PATHS.sparkle;
    return '<svg class="ui-ico' + (cls ? (' ' + cls) : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  };

  var EMOJI_SCAN_RE = /([\uD800-\uDBFF][\uDC00-\uDFFF]|[\u2600-\u27BF\u23F3\u23F8\u25B6])\uFE0F?/g;

  ART.richHtml = function (str) {
    var safe = String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
    return safe.replace(EMOJI_SCAN_RE, function (m, base) {
      if (base === '✦' || base === '✔' || base === '✕' || base === '➔') return m;
      var key = EMOJI_TO_ICON[base];
      if (!key) return '';
      return ART.ico(key);
    });
  };

  ART.hydrateStaticIcons = function () {
    var slots = document.querySelectorAll('[data-ico]');
    for (var i = 0; i < slots.length; i++) {
      slots[i].innerHTML = ART.ico(slots[i].getAttribute('data-ico'));
    }
  };

  // 导出 22 条途径插画索引供图鉴展示与自动化校验
  ART.PATHWAY_MOTIFS = PATHWAY_MOTIFS;

  G.ART = ART;
})(window.Guimi);
