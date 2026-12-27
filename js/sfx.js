/**
 * 《诡秘之主：神之阶梯》维多利亚神秘学 BGM 作曲引擎 + 全套操作音效系统
 * 零外部音频文件依赖，纯 Web Audio API 实时合成：
 * - 背景音乐（BGM）：D 小调 / Dorian 灰雾殿堂风（温暖管风琴 Pad + 古典竖琴/八音盒琶音 + 钟表呼吸脉动，高序列自动增强史诗张力）
 * - 12 种分层操作音效：按钮、翻牌/摸牌、骨骰摇晃、控骰星鸣、棋子落盘、魔药晋升、相邻转途、窃密偷牌、灵界加速、灰雾熔炼、深渊失控、登神圣歌
 */
window.Guimi = window.Guimi || {};

(function (G) {
  'use strict';

  var ctx = null;
  var sfxEnabled = true;
  var bgmEnabled = true;
  var bgmRunning = false;
  var bgmTimer = null;
  var bgmStep = 0;
  var bgmTension = false; // 有人达到半神/天使(<=序列3)时开启史诗低音脉动
  var bgmMaster = null;
  var noiseBuffer = null;
  var extBgmAudio = null;
  var extBgmTrack = '';
  var extSfxCache = {};
  var extSfxFailed = {};

  function tryExternalSfx(name, fallbackFn) {
    if (!sfxEnabled || !G.ASSETS || !G.ASSETS.useAudio) return false;
    var url = G.ASSETS.getAudioUrl(name);
    if (extSfxFailed[url]) return false;
    try {
      var base = extSfxCache[url];
      if (!base) {
        base = new Audio(url);
        base.preload = 'auto';
        base.onerror = function () {
          extSfxFailed[url] = true;
          if (fallbackFn) fallbackFn();
        };
        extSfxCache[url] = base;
      }
      var player = (base.readyState >= 2 && !base.paused) ? base.cloneNode(true) : base;
      player.currentTime = 0;
      player.volume = 0.65;
      var p = player.play();
      if (p && p.catch) {
        p.catch(function () {
          if (player.error) {
            extSfxFailed[url] = true;
            if (fallbackFn) fallbackFn();
          }
        });
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function ensureCtx() {
    if (!ctx) {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        ctx = new AudioCtx();
      } catch (e) {
        return null;
      }
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    if (ctx && !bgmMaster) {
      bgmMaster = ctx.createGain();
      bgmMaster.gain.value = bgmEnabled ? 0.22 : 0.0001;
      bgmMaster.connect(ctx.destination);
    }
    if (ctx && !noiseBuffer) {
      var len = Math.floor(ctx.sampleRate * 0.25);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function playTone(freq, duration, type, volume, delay, slideTo, dest) {
    if (!dest && !sfxEnabled) return;
    var c = ensureCtx();
    if (!c) return;
    var now = c.currentTime + (delay || 0);
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }
    var targetVol = volume || 0.08;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(targetVol, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(dest || c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function playFilteredNoise(duration, filterFreq, q, volume, delay) {
    if (!sfxEnabled) return;
    var c = ensureCtx();
    if (!c || !noiseBuffer) return;
    var now = c.currentTime + (delay || 0);
    var src = c.createBufferSource();
    src.buffer = noiseBuffer;
    var filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq || 1800, now);
    filter.Q.setValueAtTime(q || 1.8, now);
    var gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume || 0.06, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  // ==================== 维多利亚神秘学循环 BGM ====================
  // D Dorian / D Minor 4小节循环（16拍，每拍 0.56 秒，空灵不疲劳）
  var BGM_CHORDS = [
    [146.83, 220.00, 261.63, 329.63], // Dm9 (D3 A3 C4 E4)
    [116.54, 174.61, 220.00, 293.66], // Bbmaj7 (Bb2 F3 A3 D4)
    [130.81, 196.00, 246.94, 293.66], // Cadd9 (C3 G3 B3 D4)
    [110.00, 164.81, 220.00, 261.63]  // Am7 (A2 E3 A3 C4)
  ];

  var BGM_MELODY = [
    587.33, 0, 523.25, 440.00,   // D5 - C5 A4
    659.25, 0, 587.33, 0,        // E5 - D5 -
    523.25, 493.88, 440.00, 0,   // C5 B4 A4 -
    392.00, 440.00, 329.63, 0    // G4 A4 E4 -
  ];

  function bgmTick() {
    if (!bgmRunning || !bgmEnabled) return;
    var c = ensureCtx();
    if (!c || !bgmMaster) return;

    var bar = Math.floor(bgmStep / 4) % BGM_CHORDS.length;
    var beatInBar = bgmStep % 4;
    var chord = BGM_CHORDS[bar];

    // 每小节第1拍：柔和管风琴弦乐 Pad 长音
    if (beatInBar === 0) {
      for (var i = 0; i < chord.length; i++) {
        playTone(chord[i], 2.35, i === 0 ? 'triangle' : 'sine', i === 0 ? 0.08 : 0.036, 0, null, bgmMaster);
      }
    }

    // 柔和竖琴/八音盒分解音
    var arpNote = chord[(beatInBar + bar) % chord.length] * 2;
    playTone(arpNote, 0.72, 'triangle', 0.035, 0.02, null, bgmMaster);

    // 主旋律八音盒轻音
    var mel = BGM_MELODY[bgmStep % BGM_MELODY.length];
    if (mel > 0) {
      playTone(mel, 0.85, 'sine', 0.048, 0.04, null, bgmMaster);
      playTone(mel * 2, 0.45, 'sine', 0.014, 0.04, null, bgmMaster);
    }

    // 高序列冲神张力低鼓脉动
    if (bgmTension && (beatInBar === 0 || beatInBar === 2)) {
      playTone(73.42, 0.35, 'triangle', 0.11, 0, 46, bgmMaster);
    }

    bgmStep = (bgmStep + 1) % 16;
  }

  function startBgmLoop() {
    if (!bgmEnabled) return;
    if (G.ASSETS && G.ASSETS.useAudio) {
      var target = bgmTension ? 'bgm_tension' : 'bgm_main';
      if (!extBgmAudio || extBgmTrack !== target) {
        if (extBgmAudio) { try { extBgmAudio.pause(); } catch (e) {} }
        extBgmTrack = target;
        extBgmAudio = new Audio(G.ASSETS.getAudioUrl(target));
        extBgmAudio.loop = true;
        extBgmAudio.volume = 0.32;
        extBgmAudio.onerror = function () {
          // 外部 BGM 未放置时无缝回退到内置维多利亚合成 BGM
          extBgmAudio = null;
          startSynthBgm();
        };
      }
      var pr = extBgmAudio.play();
      if (pr && pr.catch) pr.catch(function () {});
      bgmRunning = true;
      return;
    }
    startSynthBgm();
  }

  function startSynthBgm() {
    if (!bgmEnabled) return;
    var c = ensureCtx();
    if (!c) return;
    if (bgmMaster) {
      bgmMaster.gain.setTargetAtTime(0.22, c.currentTime, 0.25);
    }
    if (bgmRunning && bgmTimer) return;
    bgmRunning = true;
    bgmTick();
    bgmTimer = setInterval(bgmTick, 560);
  }

  function stopBgmLoop() {
    bgmRunning = false;
    if (extBgmAudio) {
      try { extBgmAudio.pause(); } catch (e) {}
    }
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    if (ctx && bgmMaster) {
      bgmMaster.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.15);
    }
  }

  // ==================== 对外音效与 BGM 接口 ====================
  G.SFX = {
    isEnabled: function () { return sfxEnabled; },
    isBgmEnabled: function () { return bgmEnabled; },

    ensureBgmStarted: function () {
      if (bgmEnabled && !bgmRunning) startBgmLoop();
    },

    setTension: function (isHighSeq) {
      var next = !!isHighSeq;
      if (bgmTension === next) return;
      bgmTension = next;
      if (bgmRunning && bgmEnabled && G.ASSETS && G.ASSETS.useAudio) {
        startBgmLoop();
      }
    },

    toggle: function () {
      sfxEnabled = !sfxEnabled;
      if (sfxEnabled) this.click();
      return sfxEnabled;
    },

    toggleBgm: function () {
      bgmEnabled = !bgmEnabled;
      if (bgmEnabled) startBgmLoop();
      else stopBgmLoop();
      return bgmEnabled;
    },

    // 1. 精致机械/黄铜按键音
    click: function () {
      this.ensureBgmStarted();
      var fb = function () { playTone(620, 0.055, 'triangle', 0.055, 0, 460); };
      if (!tryExternalSfx('sfx_click', fb)) fb();
    },

    // 2. 骨骰在丝绒桌面翻滚
    dice: function () {
      this.ensureBgmStarted();
      var fb = function () {
        playFilteredNoise(0.06, 1400, 2.2, 0.06, 0);
        playTone(250, 0.06, 'triangle', 0.055, 0, 340);
        playFilteredNoise(0.06, 1750, 2.0, 0.06, 0.09);
        playTone(340, 0.06, 'triangle', 0.06, 0.09, 460);
        playFilteredNoise(0.07, 2100, 1.8, 0.07, 0.19);
        playTone(480, 0.12, 'triangle', 0.075, 0.19, 640);
      };
      if (!tryExternalSfx('sfx_dice', fb)) fb();
    },

    // 3. 命运控骰星辰共鸣
    controlDice: function () {
      this.ensureBgmStarted();
      var fb = function () {
        playTone(523.25, 0.22, 'sine', 0.07, 0);
        playTone(659.25, 0.25, 'triangle', 0.07, 0.06);
        playTone(1046.5, 0.35, 'sine', 0.06, 0.12);
      };
      if (!tryExternalSfx('sfx_control', fb)) fb();
    },

    // 4. 琉璃棋子轻落木盘
    step: function (stepIdx) {
      var fb = function () {
        var pitch = 300 + ((stepIdx || 0) % 6) * 28;
        playTone(pitch, 0.055, 'triangle', 0.048, 0, pitch * 0.72);
      };
      if (!tryExternalSfx('sfx_step', fb)) fb();
    },

    // 5. 羊皮塔罗抽牌滑音
    draw: function () {
      var fb = function () {
        playFilteredNoise(0.11, 2400, 1.4, 0.065, 0);
        playTone(520, 0.09, 'sine', 0.04, 0.03, 740);
      };
      if (!tryExternalSfx('sfx_draw', fb)) fb();
    },

    // 6. 窃密偷牌/换牌狡黠滑音
    steal: function () {
      var fb = function () {
        playTone(540, 0.12, 'triangle', 0.065, 0, 320);
        playTone(360, 0.18, 'sawtooth', 0.04, 0.1, 680);
      };
      if (!tryExternalSfx('sfx_steal', fb)) fb();
    },

    // 7. 灵界加速/传送星门咻鸣
    boost: function () {
      var fb = function () {
        playTone(280, 0.32, 'sine', 0.065, 0, 920);
        playTone(420, 0.28, 'triangle', 0.045, 0.06, 1180);
      };
      if (!tryExternalSfx('sfx_boost', fb)) fb();
    },

    // 8. 教堂回智/净化竖琴和弦
    heal: function () {
      var fb = function () {
        playTone(440, 0.35, 'sine', 0.06, 0);
        playTone(554.37, 0.38, 'sine', 0.055, 0.08);
        playTone(659.25, 0.45, 'triangle', 0.06, 0.16);
        playTone(880, 0.52, 'sine', 0.05, 0.24);
      };
      if (!tryExternalSfx('sfx_heal', fb)) fb();
    },

    // 9. 灰雾析出熔炼结晶音
    smelt: function () {
      var fb = function () {
        playTone(330, 0.18, 'triangle', 0.06, 0, 495);
        playTone(495, 0.22, 'sine', 0.065, 0.12, 740);
        playTone(987.77, 0.35, 'sine', 0.05, 0.24);
      };
      if (!tryExternalSfx('sfx_smelt', fb)) fb();
    },

    // 10. 服食魔药晋升钟鸣和弦
    promote: function () {
      this.ensureBgmStarted();
      var fb = function () {
        playTone(392.0, 0.45, 'triangle', 0.085, 0);
        playTone(493.88, 0.48, 'sine', 0.075, 0.07);
        playTone(587.33, 0.54, 'triangle', 0.085, 0.14);
        playTone(783.99, 0.72, 'sine', 0.07, 0.22);
      };
      if (!tryExternalSfx('sfx_promote', fb)) fb();
    },

    // 11. 相邻途径互转灵界裂隙共振
    switchPath: function () {
      this.ensureBgmStarted();
      var fb = function () {
        playTone(220, 0.38, 'sawtooth', 0.048, 0, 330);
        playTone(440, 0.48, 'triangle', 0.075, 0.11, 587.33);
        playTone(659.25, 0.58, 'sine', 0.065, 0.22, 880);
      };
      if (!tryExternalSfx('sfx_switch', fb)) fb();
    },

    // 12. 命运事件揭示
    event: function () {
      var fb = function () {
        playTone(349.23, 0.22, 'triangle', 0.06, 0);
        playTone(440.00, 0.26, 'sine', 0.06, 0.1);
        playTone(523.25, 0.34, 'triangle', 0.065, 0.2);
      };
      if (!tryExternalSfx('sfx_event', fb)) fb();
    },

    // 13. 弃牌/深渊/失控深沉预警
    bad: function () {
      var fb = function () {
        playTone(195, 0.26, 'sawtooth', 0.055, 0, 110);
        playTone(138.59, 0.36, 'triangle', 0.075, 0.12, 82);
      };
      if (!tryExternalSfx('sfx_bad', fb)) fb();
    },

    // 14. 序列0登神宏大圣歌
    victory: function () {
      var fb = function () {
        var notes = [293.66, 369.99, 440.00, 587.33, 739.99, 880.00, 1174.66];
        for (var i = 0; i < notes.length; i++) {
          playTone(notes[i], 1.1, i % 2 === 0 ? 'triangle' : 'sine', 0.085, i * 0.1);
        }
      };
      if (!tryExternalSfx('sfx_victory', fb)) fb();
    }
  };
})(window.Guimi);
