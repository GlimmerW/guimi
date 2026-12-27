# 《诡秘之主：神之阶梯》素材生成进度与接入接口总记录

> 更新时间：2026-12-27 15:14 (UTC+8)  
> 对应制作规范：[ASSET_PRODUCTION_LIST.md](ASSET_PRODUCTION_LIST.md)  
> 全部 253 张插画提示词清单：[assets/PROMPT_MANIFEST.json](assets/PROMPT_MANIFEST.json)  
> 核心配置与接口入口：[js/asset_config.js](js/asset_config.js)

---

## 一、总进度一览表

| 资产大类 | 目标目录 | 计划总数 | 已生成 | 已适配生效 | 待补齐 | 当前状态与说明 |
| --- | --- | :---: | :---: | :---: | :---: | --- |
| **背景音乐（BGM）** | `assets/audio/` | 2 | **2** | **2** | 0 | ✅ 100% 完成，已接通高序列(≤3)自动切歌 |
| **操作音效（SFX）** | `assets/audio/` | 14 | **14** | **14** | 0 | ✅ 100% 完成，192kbps MP3，已接通并发叠加与合成音兜底 |
| **UI 质感组件** | `assets/ui/` | 11 | **11** | **11** | 0 | ✅ 100% 完成，棋子/魔骰/3套卡框/9宫格面板框/2套理智珠全数接入 |
| **动作特效贴图（VFX）** | `assets/vfx/` | 7 | **7** | **7** | 0 | ✅ 100% 完成，晋升/转途/偷牌/加速/熔炼/失控暗角/星芒粒子全数接入 |
| **背景与场景底图** | `assets/bg/` | 2 | **2** | **2** | 0 | ✅ 100% 完成（`lobby_bg.webp` + `board_table.webp` 全数生效） |
| **角色默认立绘头像** | `assets/avatars/` | 4 | **4** | **4** | 0 | ✅ 100% 完成（克莱恩/奥黛丽/阿尔杰/阿蒙全员生效） |
| **大厅预设途径徽章** | `assets/emblems/` | 6 | **6** | **6** | 0 | ✅ 100% 完成（全部 6 枚透明徽章全量生效！） |
| **28 格地图场景插画** | `assets/tiles/` | 12 | **12** | **12** | 0 | ✅ 100% 完成，全部 12 张场景格（覆盖全 28 格）均已接入生效！ |
| **通用特性 & 奇物卡** | `assets/cards/` | 9 | **9** | **9** | 0 | ✅ 100% 完成（4 张非凡特性 + 5 张神秘奇物牌全量生效！） |
| **22 途径×10 序列卡** | `assets/cards/` | 220 | **220** | **220** | 0 | ✅ 100% 完成（全部 220 张 640×960 精装全框塔罗卡全量生效！） |
| **合计（核心资产包）** | `assets/` | **287** | **287** | **287** | **0** | 🎉 **全 287 项核心资产（含全部 220 张序列卡、地图、奇物、立绘、音频、UI/VFX）已 100% 齐备并生效！** |

> \* **项目根目录外另有 20 张现成成品卡**：[偷盗者/](偷盗者/)（序列 9~0 共 10 张）与 [门/](门/)（序列 9~0 共 10 张），以及 [card/](card/) 下 5 张封面图。因它们自带完整雕花框与中文标题（不同于 `assets/cards/` 要求的无框画芯），暂未强行混入 `assets/cards/`，但在 `js/asset_config.js` 中已预留专用成品卡接口 `customSeqCardMap` + `fullFramePathways`。

---

## 二、已生成并完成适配的资产明细（67 / 67 非序列卡核心资产全部生效）

### 1. 音频全集（16 / 16 ✅）
- **BGM（2 首）**：
  - `assets/audio/bgm_main.mp3`（2.6 MB，常规灰雾殿堂风）
  - `assets/audio/bgm_tension.mp3`（2.5 MB，高序列 ≤3 史诗冲神风）
- **SFX（14 个，192kbps MP3，FluidR3_GM 实采样 + 物理拟音）**：
  - `sfx_click.mp3`、`sfx_dice.mp3`、`sfx_control.mp3`、`sfx_step.mp3`、`sfx_draw.mp3`、`sfx_steal.mp3`、`sfx_boost.mp3`、`sfx_heal.mp3`、`sfx_smelt.mp3`、`sfx_promote.mp3`、`sfx_switch.mp3`、`sfx_event.mp3`、`sfx_bad.mp3`、`sfx_victory.mp3`

### 2. UI 立体组件（11 / 11 ✅）
- `assets/ui/pawn_0.png` ~ `pawn_3.png` — 4 色琉璃棋子（已接入 `ART.pawn`）
- `assets/ui/dice_body.png` — 绯红鎏金多面体魔骰主体（已接入 `ART.occultDie`，自动叠放数字与罗马数字并支持翻滚动画）
- `assets/ui/card_frame_normal.png` / `card_frame_gold.png` / `card_frame_switch.png` — 常规/可晋升/相邻转途 3 套透明雕花卡框（已接入 `ART.cardFrameOverlay` + `.tarot-card`）
- `assets/ui/panel_border.png` — 维多利亚齿轮卷草 9 宫格面板框（已接入 `body.has-panel-border .ornate-panel`）
- `assets/ui/sanity_full.png` / `sanity_empty.png` — 理智满值红宝石 / 空槽暗银珠（已接入 `body.has-sanity-icons .sanity-orb`）

### 3. 动作特效贴图（7 / 7 ✅）
- `assets/vfx/fx_promote_ring.png` — 服食晋升旋转金阵（`triggerVfxBurst('promote')`）
- `assets/vfx/fx_switch_rift.png` — 相邻转途紫金裂隙（`triggerVfxBurst('switch')`）
- `assets/vfx/fx_steal_slash.png` — 偷牌/换牌掠影光弧（`triggerVfxBurst('steal')`）
- `assets/vfx/fx_boost_portal.png` — 灵界加速传送光环（`triggerVfxBurst('boost')`）
- `assets/vfx/fx_smelt_burst.png` — 灰雾析出熔炼爆发（`triggerVfxBurst('smelt')`）
- `assets/vfx/fx_madness_vignette.png` — 扣理智/半失控全屏绯红暗角（`body.has-vfx-madness .fx-vignette.crimson`）
- `assets/vfx/fx_spark_star.png` — 晋升/登神四角星芒粒子（`body.has-vfx-spark .fx-spark`）

### 4. 已生成的高精 AI 插画（33 张 ✅）
- `assets/bg/lobby_bg.webp` — `1920×1080` WebP（开局大厅背景）
- `assets/bg/board_table.webp` — `1024×1024` WebP（棋盘中央 6×6 灰雾长桌底图）
- `assets/avatars/p0_klein.png` — `512×512` PNG（克莱恩头像）
- `assets/avatars/p1_audrey.png` — `512×512` PNG（奥黛丽头像）
- `assets/avatars/p2_alger.png` — `512×512` PNG（阿尔杰头像）
- `assets/avatars/p3_amon.png` — `512×512` PNG（阿蒙头像）
- `assets/emblems/lotm_trio.png` — `512×512` RGBA 透明 PNG（源堡三途径徽章）
- `assets/emblems/eternal_darkness.png` — `512×512` RGBA 透明 PNG（永暗三途径徽章）
- `assets/emblems/chaos_sea_five.png` — `512×512` RGBA 透明 PNG（混沌海五途径徽章）
- `assets/emblems/calamity_disorder.png` — `512×512` RGBA 透明 PNG（秩序与灾祸四途径徽章）
- `assets/emblems/knowledge_fate.png` — `512×512` RGBA 透明 PNG（知识与命运四途径徽章）
- `assets/emblems/random_four.png` — `512×512` RGBA 透明 PNG（全 22 途径随机徽章）
- `assets/tiles/` 全 12 张（`512×512` WebP）：`start.webp`、`tarot.webp`、`altar.webp`、`silver_ruins.webp`、`draw.webp`、`event.webp`、`steal.webp`、`boost.webp`、`market.webp`、`control.webp`、`discard.webp`、`purify.webp`
- `assets/cards/` 通用特性 4 张（`512×768` 2:3 WebP）：`wild_low.webp`、`wild_mid.webp`、`wild_high.webp`、`wild_god.webp`
- `assets/cards/` 神秘奇物 5 张（`512×768` 2:3 WebP）：`relic_fate_dice.webp`、`relic_steal_glove.webp`、`relic_tarot_pray.webp`、`relic_spirit_door.webp`、`relic_requiem_hymn.webp`

---

## 三、待生成资产清单（仅剩 220 张途径序列卡）

### 第二优先批（220 张序列卡，`512×768` 2:3 WebP）
- **22 途径 × 10 序列（220 张）**：`assets/cards/{pathwayId}_{9..0}.webp`（推荐优先补齐默认池「源堡三途：`fool` / `error` / `door`」共 30 张）

---

## 四、已预留的统一接入接口文档（新增资产零代码改动！）

所有外部资产均通过 [js/asset_config.js](js/asset_config.js) 中的 `window.Guimi.ASSETS` 统一管理，具备 **分批白名单防 404** + **预加载安全探测** + **加载失败自动回退内置 SVG/合成音** 三重保护。

### 1. 分类总开关（`G.ASSETS.use*`）

| 开关字段 | 当前值 | 接入位置 | 控制范围 |
| --- | :---: | --- | --- |
| `useBg` | `true` | `ui.js` → `applyExternalAssets()` | `assets/bg/lobby_bg.webp`、`board_table.webp` |
| `useAvatars` | `true` | `art.js` → `ART.portrait(idx)` | `assets/avatars/p0~p3.png` |
| `useEmblems` | `true` | `art.js` → `ART.presetEmblem(id)` | `assets/emblems/{presetId}.png` |
| `useTiles` | `true` | `art.js` → `ART.tileScene(tile)` | `assets/tiles/{tileKey}.webp`（12 张覆盖全 28 格，全量生效） |
| `useSeqCards` | `true` | `art.js` → `ART.cardArt(card)` | `assets/cards/{pathwayId}_{seq}.webp`（220 张精装全框卡全量生效） |
| `useSpecialCards` | `true` | `art.js` → `ART.cardArt(card)` | `assets/cards/wild_*.webp` & `relic_*.webp`（9 张全量生效） |
| `usePawns` | `true` | `art.js` → `ART.pawn(color, idx)` | `assets/ui/pawn_0~3.png` |
| `useDice` | `true` | `art.js` → `ART.occultDie(val, isRolling)` | `assets/ui/dice_body.png` |
| `useCardFrames` | `true` | `art.js` → `ART.cardFrameOverlay(variant)` + `ui.js` | `assets/ui/card_frame_normal/gold/switch.png` |
| `usePanelBorder` | `true` | `ui.js` → `body.has-panel-border` | `assets/ui/panel_border.png`（9 宫格 `border-image`） |
| `useSanityIcons` | `true` | `ui.js` → `body.has-sanity-icons` | `assets/ui/sanity_full.png` & `sanity_empty.png` |
| `useVfx` | `true` | `ui.js` → `#fx-burst` / `body.has-vfx-*` | `assets/vfx/fx_*.png`（全 7 张特效贴图） |
| `useAudio` | `true` | `sfx.js` → `startBgmLoop()` / `tryExternalSfx()` | `assets/audio/bgm_*.mp3` & `sfx_*.mp3`（全 16 首） |

### 2. 分批增量启用白名单（`G.ASSETS.available`）
为了防止未生成的文件在浏览器控制台刷 404 错误，未补齐的分类通过 `available` 精确声明已就绪子项：
- **单批补图**：将新生成的 key 加入对应数组即可立即生效（例如生成好 `board_table.webp` 后，将 `available.bg` 改为 `null` 或 `['lobby_bg', 'board_table']`）。
- **整类补齐**：直接把该类白名单改为 `null`，并将对应总开关（如 `useTiles` / `useSeqCards` / `useSpecialCards`）改为 `true`，即代表全量加载。
- **支持按途径分批上卡**：比如先做完「源堡三途」30 张序列卡，只需设 `useSeqCards: true` 和 `available.seqPathways: ['fool', 'error', 'door']`，其余 19 条途径继续优雅显示内置 SVG！

### 3. 成品自带卡框/标题卡面预留接口（适配 `偷盗者/`、`门/` 等精装卡）
`G.ASSETS` 内置了 `customSeqCardMap` 与 `fullFramePathways` 两个钩子：
```js
// 示例：在 js/asset_config.js 中按需填入即可启用，零额外改代码
customSeqCardMap: {
  error_9: '偷盗者/1偷盗者.png',
  error_8: '偷盗者/2诈骗师.png',
  // ... 依此类推到 error_0 / door_9..door_0
},
fullFramePathways: ['error', 'door']
```
当某条途径被加入 `fullFramePathways` 时，`ui.js` 会自动为该卡添加 `.full-frame-card` 样式类，**自动隐藏前端叠加的卡框、顶部角标和底部名称牌匾**，以 2:3 完整竖版成品卡面干净展示，同时保留底部可点击的「✨ 点击服食晋升 / 🔀 相邻转途」操作条。

### 4. CSS 样式与特效钩子速查（[css/style.css](css/style.css) 末尾适配层）
- `body.has-panel-border` + `--panel-border-url`：9 宫格维多利亚面板金框（自动隐藏 CSS `.panel-corner` 避免重角）。
- `body.has-sanity-icons` + `--sanity-full-url` / `--sanity-empty-url`：理智红宝石/空槽贴图（PC 14px，手机横屏 11px）。
- `.die-ext-wrap` / `.die-ext-num` / `.die-ext-roman`：魔骰底图叠字定位与翻滚动画。
- `.tc-frame-overlay` / `.tarot-card.has-ext-frame` / `.tarot-card.full-frame-card`：透明卡框叠层与成品全框卡布局。
- `#fx-burst`（`.fx-burst-promote` / `switch` / `steal` / `boost` / `smelt`）、`body.has-vfx-madness`、`body.has-vfx-spark`：全 7 张动作特效贴图动画层。
- 所有动态注入的 CSS `url(...)` 均在 `ui.js` 中经 `new URL(path, document.baseURI).href` 解析为绝对地址，兼容 `file://` 双击直接打开与 HTTP 静态服务部署。
