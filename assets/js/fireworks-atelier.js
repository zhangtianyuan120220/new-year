/*!
 * LUMEN 2027 · 07 焰火工坊 / FIREWORKS ATELIER
 * ---------------------------------------------------------------------------
 * Self-contained, dependency-free Canvas fireworks theatre.
 * Markup:  scripts/fragments/fireworks-atelier.html   (#fireworks / #atelierCanvas)
 * Styles:  assets/css/fireworks-atelier.css
 * Boot:    include this file after the fragment (defer). Auto-initialises on
 *          [data-atelier] and exposes window.LumenAtelier.
 *
 * Public API (window.LumenAtelier):
 *   launchAt(clientX, clientY, opts?)      launch a rocket toward a viewport point
 *   launchNormalized(nx, ny, opts?)        nx,ny in 0..1 of the stage
 *   launch(nx, ny, opts?)                  alias of launchNormalized
 *   burstAt(clientX, clientY, opts?)       burst immediately at a viewport point
 *   burstNormalized(nx, ny, opts?)         burst immediately (normalised)
 *   show() / stop()                        start / stop the ~13s grand finale
 *   random()                               surprise shell + palette + text
 *   setShell(name) setPalette(name) setText(value)
 *   clear()  getState()  destroy()
 *   opts: { shell: peony|willow|ring|heart|text, palette: gold|aurora|rose|azure,
 *           text: '2027'|'新年快乐', scale: 0.25..1.6, dur: rocket seconds }
 *
 * Optional sound: only calls window.lumenAudio.tone('pop'|'firework'|'wish')
 * when window.lumenAudio exists and is enabled — no AudioContext is created here.
 * ---------------------------------------------------------------------------
 */
(function () {
  'use strict';

  if (window.LumenAtelier && window.LumenAtelier.__fireworksAtelier) return;

  var TAU = Math.PI * 2;
  var GOLDEN = 2.399963229728653;
  var MAX_DPR = 2;
  var MOBILE_DPR = 1.5;
  var SHOW_DURATION = 13200;

  var SHELLS = ['peony', 'willow', 'ring', 'heart', 'text'];
  var SHELL_NAMES = { peony: '牡丹', willow: '垂柳', ring: '星环', heart: '心形', text: '文字' };
  var PALETTE_KEYS = ['gold', 'aurora', 'rose', 'azure'];
  var PALETTE_NAMES = { gold: '鎏金', aurora: '极光', rose: '绯霞', azure: '碧落' };
  var TEXTS = ['2027', '新年快乐'];
  var TEXT_W = { '2027': 0.78, '新年快乐': 0.98 };

  var PALETTE_DEFS = {
    gold: { rgb: [[255, 244, 210], [255, 224, 160], [243, 191, 105], [214, 149, 69], [179, 112, 51]], core: [255, 250, 236] },
    aurora: { rgb: [[230, 255, 214], [155, 245, 181], [99, 227, 192], [111, 198, 255], [179, 155, 255]], core: [240, 255, 246] },
    rose: { rgb: [[255, 240, 218], [255, 199, 166], [255, 155, 158], [242, 116, 154], [213, 95, 140]], core: [255, 246, 238] },
    azure: { rgb: [[240, 249, 255], [185, 226, 255], [127, 182, 255], [95, 134, 242], [169, 167, 255]], core: [235, 247, 255] }
  };

  var SHOW_ACTS = [
    { t: 0, name: '初光' },
    { t: 1050, name: '星环' },
    { t: 2000, name: '金柳' },
    { t: 3200, name: '心动' },
    { t: 4350, name: '字里新岁' },
    { t: 7400, name: '花雨' },
    { t: 8900, name: '终幕 · 2027' }
  ];

  // [launchAt(ms), nx, ny, shell, palette, text|null, scale]
  var SHOW_CUES = [
    // 初光 — 三朵鎏金牡丹揭幕
    [0, 0.50, 0.34, 'peony', 'gold', null, 1.12],
    [190, 0.25, 0.40, 'peony', 'gold', null, 0.86],
    [360, 0.75, 0.39, 'peony', 'gold', null, 0.86],
    // 星环 — 极光与绯霞交错
    [1080, 0.30, 0.35, 'ring', 'aurora', null, 0.98],
    [1250, 0.70, 0.33, 'ring', 'rose', null, 0.98],
    // 金柳 — 两帘鎏金垂落
    [2040, 0.29, 0.29, 'willow', 'gold', null, 1.0],
    [2200, 0.71, 0.29, 'willow', 'gold', null, 1.0],
    // 心动 — 心形主场 + 两侧小爱心
    [3240, 0.50, 0.37, 'heart', 'rose', null, 1.06],
    [3460, 0.17, 0.43, 'heart', 'rose', null, 0.48],
    [3580, 0.83, 0.43, 'heart', 'rose', null, 0.48],
    // 字里新岁 — 新年快乐 + 两侧花火
    [4380, 0.50, 0.36, 'text', 'gold', '新年快乐', 1.0],
    [4860, 0.14, 0.39, 'peony', 'rose', null, 0.66],
    [4970, 0.86, 0.39, 'peony', 'aurora', null, 0.66],
    [5180, 0.50, 0.47, 'ring', 'gold', null, 0.52],
    // 花雨 — 星环、牡丹与极光垂柳铺满夜空
    [7420, 0.28, 0.28, 'ring', 'azure', null, 0.9],
    [7560, 0.72, 0.28, 'ring', 'rose', null, 0.9],
    [7820, 0.20, 0.34, 'peony', 'gold', null, 0.72],
    [7920, 0.80, 0.34, 'peony', 'gold', null, 0.72],
    [8180, 0.50, 0.25, 'willow', 'aurora', null, 0.9],
    // 终幕 · 2027
    [8900, 0.50, 0.34, 'text', 'gold', '2027', 1.16],
    [9450, 0.15, 0.34, 'willow', 'gold', null, 0.88],
    [9570, 0.85, 0.34, 'willow', 'gold', null, 0.88],
    [9980, 0.15, 0.24, 'ring', 'azure', null, 0.72],
    [10100, 0.85, 0.24, 'ring', 'rose', null, 0.72],
    [10560, 0.50, 0.47, 'ring', 'gold', null, 0.56],
    [10980, 0.19, 0.40, 'peony', 'gold', null, 0.62],
    [11100, 0.81, 0.40, 'peony', 'gold', null, 0.62]
  ];

  // ------------------------------------------------------------------ helpers
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function easeOutCubic(t) { var u = 1 - t; return 1 - u * u * u; }
  function easeOutQuad(t) { return 1 - (1 - t) * (1 - t); }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function el(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }

  // ------------------------------------------------------------------ sprites
  // Accept either one [r,g,b] tone or the whole palette ramp (5 tones).
  function tone(rgb, idx) {
    if (rgb && typeof rgb[0] === 'number') return rgb;
    if (!rgb || !rgb.length) return [255, 255, 255];
    return rgb[Math.min(idx, rgb.length - 1)];
  }

  function makeGlowSprite(rgb, core) {
    var size = 64;
    var c = el('canvas'); c.width = c.height = size;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    var r = rgb, k = core || [255, 255, 255];
    gr.addColorStop(0, 'rgba(' + k[0] + ',' + k[1] + ',' + k[2] + ',0.9)');
    gr.addColorStop(0.12, 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',0.78)');
    gr.addColorStop(0.32, 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',0.28)');
    gr.addColorStop(0.62, 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',0.07)');
    gr.addColorStop(1, 'rgba(' + r[0] + ',' + r[1] + ',' + r[2] + ',0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makeFlashSprite(rgb, core) {
    var size = 256;
    var c = el('canvas'); c.width = c.height = size;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    var r = rgb, k = core || [255, 255, 255];
    var c0 = tone(rgb, 0), c1 = tone(rgb, 1), c2 = tone(rgb, 2);
    gr.addColorStop(0, 'rgba(255,255,255,0.92)');
    gr.addColorStop(0.06, 'rgba(' + k[0] + ',' + k[1] + ',' + k[2] + ',0.72)');
    gr.addColorStop(0.17, 'rgba(' + c0[0] + ',' + c0[1] + ',' + c0[2] + ',0.46)');
    gr.addColorStop(0.38, 'rgba(' + c1[0] + ',' + c1[1] + ',' + c1[2] + ',0.2)');
    gr.addColorStop(0.68, 'rgba(' + c2[0] + ',' + c2[1] + ',' + c2[2] + ',0.055)');
    gr.addColorStop(1, 'rgba(' + c2[0] + ',' + c2[1] + ',' + c2[2] + ',0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makeStarSprite(rgb, core) {
    var size = 256, cx = 128;
    var c = el('canvas'); c.width = c.height = size;
    var g = c.getContext('2d');
    var r = rgb, k = core || [255, 255, 255];
    var c0 = tone(rgb, 0), c1 = tone(rgb, 1);

    function beam(len, halfW, ang, strong) {
      g.save();
      g.translate(cx, cx);
      g.rotate(ang);
      var gr = g.createLinearGradient(0, 0, len, 0);
      gr.addColorStop(0, 'rgba(' + k[0] + ',' + k[1] + ',' + k[2] + ',0.95)');
      gr.addColorStop(0.28, 'rgba(' + c0[0] + ',' + c0[1] + ',' + c0[2] + ',' + (strong ? 0.62 : 0.42) + ')');
      gr.addColorStop(0.68, 'rgba(' + c1[0] + ',' + c1[1] + ',' + c1[2] + ',' + (strong ? 0.16 : 0.1) + ')');
      gr.addColorStop(1, 'rgba(' + c1[0] + ',' + c1[1] + ',' + c1[2] + ',0)');
      g.fillStyle = gr;
      g.beginPath();
      g.moveTo(0, -halfW);
      g.quadraticCurveTo(len * 0.3, -halfW * 0.16, len, 0);
      g.quadraticCurveTo(len * 0.3, halfW * 0.16, 0, halfW);
      g.closePath();
      g.fill();
      g.restore();
    }

    for (var i = 0; i < 4; i++) beam(124, 3.6, i * Math.PI / 2 + 0.06, true);
    for (var j = 0; j < 4; j++) beam(64, 2.3, j * Math.PI / 2 + Math.PI / 4, false);

    var gr2 = g.createRadialGradient(cx, cx, 0, cx, cx, 64);
    gr2.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr2.addColorStop(0.16, 'rgba(' + k[0] + ',' + k[1] + ',' + k[2] + ',0.72)');
    gr2.addColorStop(0.42, 'rgba(' + c0[0] + ',' + c0[1] + ',' + c0[2] + ',0.26)');
    gr2.addColorStop(1, 'rgba(' + c0[0] + ',' + c0[1] + ',' + c0[2] + ',0)');
    g.fillStyle = gr2;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function makeSmokeSprite() {
    var size = 128;
    var c = el('canvas'); c.width = c.height = size;
    var g = c.getContext('2d');
    var gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(176,190,220,0.34)');
    gr.addColorStop(0.45, 'rgba(130,148,186,0.15)');
    gr.addColorStop(0.8, 'rgba(90,108,146,0.04)');
    gr.addColorStop(1, 'rgba(70,88,124,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function buildPalettes() {
    var out = {};
    PALETTE_KEYS.forEach(function (key) {
      var def = PALETTE_DEFS[key];
      var p = { key: key, name: PALETTE_NAMES[key], rgb: def.rgb, core: def.core, css: [], rgba: [], spr: [], coreSpr: null, flash: null, star: null };
      def.rgb.forEach(function (rgb) {
        p.css.push('rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')');
        var row = [];
        for (var a = 0; a <= 15; a++) row.push('rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (a / 15).toFixed(3) + ')');
        p.rgba.push(row);
        p.spr.push(makeGlowSprite(rgb, def.core));
      });
      p.coreSpr = makeGlowSprite(def.core, [255, 255, 255]);
      p.flash = makeFlashSprite(def.rgb, def.core);
      p.star = makeStarSprite(def.rgb, def.core);
      out[key] = p;
    });
    return out;
  }

  // Parametric heart outline, normalised so x,y ∈ [-1,1] and vertically centred.
  var HEART_PTS = (function () {
    var raw = [], minY = Infinity, maxY = -Infinity, i, t;
    for (i = 0; i < 300; i++) {
      t = (i / 300) * TAU;
      var x = 16 * Math.pow(Math.sin(t), 3) / 16;
      var y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      raw.push([x, y]);
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    var cy = (minY + maxY) / 2;
    return raw.map(function (p) { return { x: p[0], y: (p[1] - cy) / 16 }; });
  })();

  // =========================================================================
  class Atelier {
    constructor(root) {
      this.root = root;
      this.stage = root.querySelector('[data-atelier-stage]');
      this.canvas = root.querySelector('#atelierCanvas');
      this.console = root.querySelector('[data-atelier-console]');
      this.shellBtns = Array.prototype.slice.call(root.querySelectorAll('[data-shell]'));
      this.paletteBtns = Array.prototype.slice.call(root.querySelectorAll('[data-palette]'));
      this.textBtns = Array.prototype.slice.call(root.querySelectorAll('[data-text]'));
      this.textRow = root.querySelector('#atelierTextRow');
      this.randomBtn = root.querySelector('#atelierRandomBtn');
      this.showBtn = root.querySelector('#atelierShowBtn');
      this.showBtnLabel = root.querySelector('#atelierShowBtnLabel');
      this.showBtnSub = root.querySelector('#atelierShowBtnSub');
      this.stageStateEl = root.querySelector('#atelierStageState');
      this.statusEl = root.querySelector('#atelierStatus');
      this.promptEl = root.querySelector('#atelierPrompt');
      this.reducedNote = root.querySelector('#atelierReducedNote');
      this.liveEl = root.querySelector('.atelier__live');

      this.shell = 'peony';
      this.palette = 'gold';
      this.text = '2027';
      this.aim = { x: 0.5, y: 0.34 };
      this.keyboardAiming = false;
      this.hover = { active: false, x: 0, y: 0 };
      this.touch = null;

      this.palettes = buildPalettes();
      this.sprites = { smoke: makeSmokeSprite() };

      this.ctx = null;
      this.fctx = null;
      this.bg = el('canvas');
      this.fx = el('canvas');
      this.ready = false;
      this.destroyed = false;
      this.W = 0;
      this.H = 0;
      this.dpr = 1;
      this.horizon = 0;
      this.unit = 1;
      this.sizeK = 1;
      this.coarse = false;
      this.density = 1;
      this.quality = 1;
      this.q = 1;
      this.maxParticles = 2200;
      this.stars = [];
      this.shimmers = [];
      this.textSamples = {};

      this.particles = [];
      this.rockets = [];
      this.flashes = [];
      this.waves = [];
      this.orbiters = [];
      this.smokes = [];
      this.fxLife = 0;
      this.fxDirty = false;

      this.inView = false;
      this.running = false;
      this._raf = 0;
      this._last = 0;
      this._lastIdlePaint = 0;
      this._frames = 0;
      this._accFrame = 0;
      this._frameEma = 0.016;
      this._resizePending = false;
      this._resizeRaf = 0;

      this.introPlayed = false;
      this.introTimer = 0;
      this.introTimer2 = 0;
      this.userInteracted = false;
      this.burstCount = 0;
      this.launchCount = 0;
      this.launches = 0;
      this.showLaunches = 0;

      this.reduced = false;
      this.mq = null;
      this.io = null;
      this.ro = null;

      this.show = { active: false, elapsed: 0, next: 0, act: -1, cues: [] };
      this.soundAt = { pop: 0, firework: 0, wish: 0 };
      this._listeners = [];
      this._timers = [];

      this._tick = this._tick.bind(this);
      this._onResize = this._onResize.bind(this);
      this._onVisibility = this._onVisibility.bind(this);
      this._onMq = this._onMq.bind(this);
      this._onDocKey = this._onDocKey.bind(this);
      this._onPointerDown = this._onPointerDown.bind(this);
      this._onPointerMove = this._onPointerMove.bind(this);
      this._onPointerUp = this._onPointerUp.bind(this);
      this._onPointerCancel = this._onPointerCancel.bind(this);
      this._onPointerLeave = this._onPointerLeave.bind(this);
      this._onKeyDown = this._onKeyDown.bind(this);
      this._onFocus = this._onFocus.bind(this);
      this._onBlur = this._onBlur.bind(this);

      this._init();
    }

    /* ---------------------------------------------------------------- boot */
    _init() {
      try {
        this.ctx = this.canvas.getContext('2d', { alpha: false, desynchronized: true });
      } catch (err) { this.ctx = null; }
      if (!this.ctx) {
        this.root.classList.add('atelier--fallback');
        this._applyReducedStatic();
        return;
      }
      var fx = this.fx;
      fx.width = 2; fx.height = 2;
      this.fctx = fx.getContext('2d');

      if (window.matchMedia) {
        this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        this.reduced = !!this.mq.matches;
        if (this.mq.addEventListener) this.mq.addEventListener('change', this._onMq);
        else if (this.mq.addListener) this.mq.addListener(this._onMq);
      }
      this._applyReducedStatic();

      // -- listeners
      this._on(this.canvas, 'pointerdown', this._onPointerDown);
      this._on(this.canvas, 'pointermove', this._onPointerMove);
      this._on(this.canvas, 'pointerup', this._onPointerUp);
      this._on(this.canvas, 'pointercancel', this._onPointerCancel);
      this._on(this.canvas, 'pointerleave', this._onPointerLeave);
      this._on(this.canvas, 'keydown', this._onKeyDown);
      this._on(this.canvas, 'focus', this._onFocus);
      this._on(this.canvas, 'blur', this._onBlur);

      var self = this;
      this.shellBtns.forEach(function (b) {
        self._on(b, 'click', function () { self._pickShell(b.getAttribute('data-shell'), true); });
      });
      this.paletteBtns.forEach(function (b) {
        self._on(b, 'click', function () { self._pickPalette(b.getAttribute('data-palette'), true); });
      });
      this.textBtns.forEach(function (b) {
        self._on(b, 'click', function () { self._pickText(b.getAttribute('data-text'), true); });
      });
      this._on(this.randomBtn, 'click', function () { self.userRandom(); });
      this._on(this.showBtn, 'click', function () { self._toggleShow(); });
      this._on(document, 'keydown', this._onDocKey);
      this._on(document, 'visibilitychange', this._onVisibility);
      this._on(window, 'resize', this._onResize);
      this._on(window, 'orientationchange', this._onResize);

      // -- initial layout + first static frame
      this._syncUI();
      this._resize();
      this.ready = !!this.W && !!this.H;

      // -- observers
      if ('ResizeObserver' in window && this.stage) {
        this.ro = new ResizeObserver(this._onResize);
        this.ro.observe(this.stage);
      }
      if ('IntersectionObserver' in window && this.stage) {
        this.io = new IntersectionObserver(function (entries) {
          var entry = entries[entries.length - 1];
          var vis = !!entry && entry.isIntersecting;
          if (vis === self.inView) { if (vis) self._maybeIntro(); return; }
          self.inView = vis;
          if (vis) { self._startLoop(); self._maybeIntro(); }
          else { self._stopLoop(); self._cancelIntro(); }
        }, { threshold: 0.12 });
        this.io.observe(this.stage);
      } else {
        this.inView = true;
        this._startLoop();
        this._maybeIntro();
      }

      // -- warm text sampling (after first paint), refresh when webfonts land
      this._timers.push(window.setTimeout(function () { if (!self.destroyed) self._warmText(); }, 350));
      if (document.fonts) {
        try {
          if (document.fonts.load) {
            document.fonts.load('500 220px "Cormorant Garamond"', '2027');
            document.fonts.load('600 170px "Noto Serif SC"', '新年快乐');
          }
          if (document.fonts.ready && document.fonts.ready.then) {
            document.fonts.ready.then(function () {
              if (self.destroyed) return;
              self.textSamples = {};
              self._warmText();
            });
          }
        } catch (err) { /* fonts are a nicety, never fatal */ }
      }
    }

    _applyReducedStatic() {
      this.root.classList.toggle('is-reduced', this.reduced);
      if (this.reducedNote) this.reducedNote.hidden = !this.reduced;
    }

    _on(target, type, fn, opts) {
      target.addEventListener(type, fn, opts || false);
      this._listeners.push([target, type, fn, opts || false]);
    }

    /* ------------------------------------------------------------ geometry */
    _resize() {
      if (this.destroyed || !this.ctx || !this.stage) return;
      var rect = this.stage.getBoundingClientRect();
      var W = Math.round(rect.width), H = Math.round(rect.height);
      if (W < 80 || H < 80) return;
      this.coarse = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || W < 640;
      var dprCap = this.coarse ? MOBILE_DPR : MAX_DPR;
      var dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      if (W === this.W && H === this.H && dpr === this.dpr && this.ready) return;

      this.W = W; this.H = H; this.dpr = dpr;
      this.horizon = H * 0.82;
      this.unit = Math.min(H * 0.9, W * 0.8);
      this.sizeK = clamp(this.unit / 480, 0.72, 1.15);

      var cw = Math.max(2, Math.round(W * dpr)), ch = Math.max(2, Math.round(H * dpr));
      this.canvas.width = cw; this.canvas.height = ch;
      this.bg.width = cw; this.bg.height = ch;
      this.fx.width = cw; this.fx.height = ch;

      this.quality = 1;
      this._computeDensity();
      this._buildScene();

      // Any in-flight effects were laid out for the previous size → reset them.
      this.particles.length = 0; this.rockets.length = 0; this.flashes.length = 0;
      this.waves.length = 0; this.orbiters.length = 0; this.smokes.length = 0;
      this.fxLife = 0; this.fxDirty = false;
      var f = this.fctx;
      if (f) { f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, cw, ch); }

      this._lastIdlePaint = 0;
      this.ready = true;
      this._paint(performance.now(), 0);
    }

    _computeDensity() {
      var area = this.W * this.H;
      var d = clamp(Math.sqrt(area / 696000), 0.58, 1.02);
      if (this.coarse) d *= 0.9;
      if (this.reduced) d *= 0.55;
      this.density = d;
      this.q = d * this.quality;
      this.maxParticles = Math.max(160, Math.round(2400 * this.q));
    }

    _applyQuality() {
      this.q = this.density * this.quality;
      this.maxParticles = Math.max(160, Math.round(2400 * this.q));
    }

    _onResize() {
      if (this._resizePending || this.destroyed) return;
      this._resizePending = true;
      var self = this;
      var raf = window.requestAnimationFrame || function (fn) { return window.setTimeout(fn, 16); };
      this._resizeRaf = raf(function () { self._resizePending = false; self._resize(); });
    }

    _onMq() {
      this.reduced = !!this.mq.matches;
      this._applyReducedStatic();
      if (this.reduced) this._cancelIntro();
      this.quality = 1;
      this._computeDensity();
      if (!this.reduced && this.inView) this._maybeIntro();
    }

    _onVisibility() {
      if (document.hidden) this._stopLoop();
      else this._startLoop();
    }

    _onDocKey(e) {
      if (e.key === 'Escape' && this.show.active) this._finishShow(false);
    }

    /* ----------------------------------------------------- background scene */
    _buildScene() {
      var W = this.W, H = this.H, dpr = this.dpr, horizon = this.horizon;
      var bg = this.bg, g = bg.getContext('2d');
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      var rnd = mulberry32(20270101);

      // sky
      var sky = g.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, '#02040b');
      sky.addColorStop(0.36, '#050b19');
      sky.addColorStop(0.7, '#0b1730');
      sky.addColorStop(0.9, '#152845');
      sky.addColorStop(1, '#223a5a');
      g.fillStyle = sky;
      g.fillRect(0, 0, W, horizon + 2);

      // nebula washes
      this._blob(g, W * 0.56, horizon * 0.42, W * 0.5, horizon * 0.36,
        [[0, 'rgba(236,201,141,0.17)'], [0.42, 'rgba(236,201,141,0.065)'], [1, 'rgba(236,201,141,0)']]);
      this._blob(g, W * 0.12, horizon * 0.16, W * 0.36, horizon * 0.3,
        [[0, 'rgba(180,173,255,0.16)'], [0.5, 'rgba(180,173,255,0.05)'], [1, 'rgba(180,173,255,0)']]);
      this._blob(g, W * 0.92, horizon * 0.3, W * 0.3, horizon * 0.28,
        [[0, 'rgba(140,233,214,0.12)'], [0.5, 'rgba(140,233,214,0.035)'], [1, 'rgba(140,233,214,0)']]);
      g.save();
      g.translate(W * 0.5, horizon * 0.43);
      g.rotate(-0.36);
      this._blob(g, 0, 0, W * 0.54, horizon * 0.09,
        [[0, 'rgba(170,196,255,0.085)'], [0.5, 'rgba(236,201,141,0.04)'], [1, 'rgba(0,0,0,0)']]);
      g.restore();

      // star field (animated subset kept on this.stars)
      this.stars = [];
      var starCols = [[248, 241, 228], [251, 231, 189], [140, 233, 214], [180, 173, 255], [255, 255, 255]];
      var i, s;
      for (i = 0; i < 152; i++) {
        var sx = rnd() * W, sy = rnd() * horizon * 0.92;
        var big = rnd() < 0.055;
        var sr = big ? 1.15 + rnd() * 0.65 : 0.35 + rnd() * rnd() * 1.05;
        var sa = big ? 0.72 + rnd() * 0.26 : 0.2 + rnd() * 0.52;
        var sc = starCols[(rnd() * starCols.length) | 0];
        this.stars.push({ x: sx, y: sy, r: sr, a: sa, big: big, css: 'rgb(' + sc[0] + ',' + sc[1] + ',' + sc[2] + ')', tw: 0.4 + rnd() * 1.25, ph: rnd() * TAU });
      }
      // constant dust + base stars baked into the background
      for (i = 0; i < 170; i++) {
        g.globalAlpha = 0.1 + rnd() * 0.35;
        g.fillStyle = '#f8f1e4';
        g.beginPath();
        g.arc(rnd() * W, rnd() * horizon * 0.95, 0.3 + rnd() * 0.55, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
      for (i = 0; i < this.stars.length; i++) {
        s = this.stars[i];
        g.globalAlpha = s.a * 0.82;
        g.fillStyle = s.css;
        g.beginPath();
        g.arc(s.x, s.y, s.r, 0, TAU);
        g.fill();
        if (s.big) {
          g.globalAlpha = s.a * 0.5;
          g.strokeStyle = s.css;
          g.lineWidth = 0.65;
          g.beginPath();
          g.moveTo(s.x - s.r * 4.2, s.y); g.lineTo(s.x + s.r * 4.2, s.y);
          g.moveTo(s.x, s.y - s.r * 4.2); g.lineTo(s.x, s.y + s.r * 4.2);
          g.stroke();
        }
      }
      g.globalAlpha = 1;

      // one faint shooting star
      var shg = g.createLinearGradient(W * 0.07, H * 0.085, W * 0.135, H * 0.115);
      shg.addColorStop(0, 'rgba(248,241,228,0)');
      shg.addColorStop(0.75, 'rgba(248,241,228,0.34)');
      shg.addColorStop(1, 'rgba(255,244,214,0.7)');
      g.strokeStyle = shg;
      g.lineWidth = 1;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(W * 0.07, H * 0.085);
      g.lineTo(W * 0.135, H * 0.115);
      g.stroke();

      // moon
      var moonX = W * 0.845, moonY = H * 0.17, moonR = clamp(H * 0.04, 12, 25);
      this._blob(g, moonX, moonY, moonR * 7.2, moonR * 7.2,
        [[0, 'rgba(255,236,196,0.2)'], [0.38, 'rgba(255,236,196,0.07)'], [1, 'rgba(255,236,196,0)']]);
      var mc = el('canvas');
      var mr = Math.ceil(moonR * 1.8);
      mc.width = mc.height = mr * 2;
      var mg = mc.getContext('2d');
      mg.fillStyle = '#f7ebcf';
      mg.beginPath(); mg.arc(mr, mr, moonR, 0, TAU); mg.fill();
      mg.globalCompositeOperation = 'destination-out';
      mg.beginPath(); mg.arc(mr - moonR * 0.36, mr - moonR * 0.22, moonR * 0.94, 0, TAU); mg.fill();
      g.save();
      g.shadowColor = 'rgba(255,236,196,0.72)';
      g.shadowBlur = moonR * 1.6;
      g.drawImage(mc, moonX - mr, moonY - mr, mr * 2, mr * 2);
      g.restore();

      // mountains — two procedural ridges, kept for pagoda / pine anchoring
      var backRidge = this._makeRidge(rnd, 0.15, 1.6);
      var frontRidge = this._makeRidge(rnd, 0.082, 4.3);
      this._fillRidge(g, backRidge, 4, '#0a162c', '#152a48');
      this._fillRidge(g, frontRidge, 4, '#050c19', '#0b1729');

      // pagoda silhouette on the front ridge
      var pX = W * 0.175;
      var idx = clamp(Math.round(pX / 4), 0, frontRidge.len - 1);
      var pBase = horizon - frontRidge.val[idx] + 2;
      var ps = (H * 0.098) / 83;
      g.save();
      g.translate(pX, pBase - 83 * ps);
      g.scale(ps, ps);
      g.fillStyle = '#040a15';
      var pagodaPaths = [
        'M-1.8 0h3.6v15h-3.6z',
        'M0 0a2.1 2.1 0 1 0 .01 0z',
        'M-11 28Q-6 25 0 15Q6 25 11 28L8 30H-8Z',
        'M-7 30H7V40H-7Z',
        'M-17 40Q-9 38 0 30Q9 38 17 40L13 44H-13Z',
        'M-11 44H11V56H-11Z',
        'M-23 56Q-12 54 0 45Q12 54 23 56L18 61H-18Z',
        'M-16 61H16V75H-16Z',
        'M-30 75Q-16 73 0 64Q16 73 30 75L24 79H-24Z',
        'M-33 78H33V83H-33Z'
      ];
      for (i = 0; i < pagodaPaths.length; i++) { g.fill(new Path2D(pagodaPaths[i])); }
      g.fillStyle = 'rgba(255,213,138,0.85)';
      g.fillRect(-12, 65, 2.2, 4);
      g.fillStyle = 'rgba(255,213,138,0.55)';
      g.fillRect(5, 65, 2.2, 4);
      g.fillStyle = 'rgba(255,213,138,0.7)';
      g.fillRect(-5, 47, 2, 3.2);
      g.restore();

      // pines along the shore
      var pineXs = [W * 0.06, W * 0.095, W * 0.125, W * 0.235, W * 0.265, W * 0.64, W * 0.905, W * 0.94, W * 0.975];
      for (i = 0; i < pineXs.length; i++) {
        var px = pineXs[i];
        var pidx = clamp(Math.round(px / 4), 0, frontRidge.len - 1);
        var py = horizon - frontRidge.val[pidx] + 1.5;
        this._pine(g, px, py, H * (0.024 + rnd() * 0.024), '#040a15');
      }

      // water
      var wg = g.createLinearGradient(0, horizon, 0, H);
      wg.addColorStop(0, '#14294a');
      wg.addColorStop(0.22, '#0d1e39');
      wg.addColorStop(1, '#040914');
      g.fillStyle = wg;
      g.fillRect(0, horizon, W, H - horizon);

      // horizon light band + warm mist
      var hg = g.createLinearGradient(0, 0, W, 0);
      hg.addColorStop(0, 'rgba(236,201,141,0)');
      hg.addColorStop(0.3, 'rgba(236,201,141,0.24)');
      hg.addColorStop(0.55, 'rgba(255,231,184,0.42)');
      hg.addColorStop(0.78, 'rgba(180,173,255,0.2)');
      hg.addColorStop(1, 'rgba(236,201,141,0)');
      g.fillStyle = hg;
      g.fillRect(0, horizon - 0.6, W, 1.4);
      this._blob(g, W * 0.58, horizon + 2, W * 0.38, H * 0.085,
        [[0, 'rgba(236,201,141,0.2)'], [0.45, 'rgba(236,201,141,0.06)'], [1, 'rgba(236,201,141,0)']]);
      this._blob(g, W * 0.5, horizon, W * 0.66, H * 0.055,
        [[0, 'rgba(120,150,210,0.12)'], [1, 'rgba(120,150,210,0)']]);

      // baked reflection dashes
      var glCols = ['246,215,156', '207,228,255', '236,201,141', '180,173,255'];
      g.save();
      for (i = 0; i < 86; i++) {
        var wy = horizon + 4 + Math.pow(rnd(), 1.5) * (H - horizon - 8);
        var wx = rnd() * W;
        var ww = 6 + rnd() * rnd() * 72;
        g.globalAlpha = 0.035 + rnd() * 0.105;
        g.fillStyle = 'rgb(' + glCols[i % glCols.length] + ')';
        g.fillRect(wx, wy, ww, 1);
      }
      g.globalAlpha = 1;
      // moon shimmer column
      for (i = 0; i < 15; i++) {
        var my = horizon + 4 + i * ((H - horizon) / 17);
        var mw = 26 - i * 1.2 + rnd() * 10;
        var mx = moonX + (rnd() - 0.5) * (18 + i * 4);
        g.globalAlpha = 0.07 + rnd() * 0.12;
        g.fillStyle = 'rgb(236,223,190)';
        g.fillRect(mx - mw / 2, my, mw, 1.3);
      }
      g.globalAlpha = 1;
      g.restore();

      // foreground reeds & vignette
      g.save();
      g.strokeStyle = '#02040a';
      g.lineCap = 'round';
      for (var side = 0; side < 2; side++) {
        for (i = 0; i < 6; i++) {
          var bx = side ? W - 6 - rnd() * Math.min(70, W * 0.08) : 6 + rnd() * Math.min(70, W * 0.08);
          var bh = H * (0.09 + rnd() * 0.15);
          var dir = side ? -1 : 1;
          g.lineWidth = 0.9 + rnd() * 1.2;
          g.beginPath();
          g.moveTo(bx, H + 2);
          g.quadraticCurveTo(bx + dir * rnd() * 10, H - bh * 0.6, bx + dir * (8 + rnd() * 24), H - bh);
          g.stroke();
        }
      }
      g.restore();
      var fg = g.createLinearGradient(0, H * 0.9, 0, H);
      fg.addColorStop(0, 'rgba(2,4,10,0)');
      fg.addColorStop(1, 'rgba(2,4,10,0.86)');
      g.fillStyle = fg;
      g.fillRect(0, H * 0.88, W, H * 0.12);

      // animated water shimmers (drawn each frame, not baked)
      this.shimmers = [];
      for (i = 0; i < 26; i++) {
        var sy2 = horizon + 5 + Math.pow(rnd(), 1.4) * (H - horizon - 12);
        var c = glCols[i % glCols.length];
        this.shimmers.push({
          x: rnd() * W * 0.92, y: sy2, w: 10 + rnd() * 54, h: 1.1,
          a: 0.08 + rnd() * 0.16, tw: 0.5 + rnd() * 1.1, ph: rnd() * TAU,
          css: 'rgb(' + c + ')'
        });
      }
    }

    _blob(g, cx, cy, rx, ry, stops) {
      g.save();
      g.translate(cx, cy);
      g.scale(rx, ry);
      var gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      for (var i = 0; i < stops.length; i++) gr.addColorStop(stops[i][0], stops[i][1]);
      g.fillStyle = gr;
      g.beginPath();
      g.arc(0, 0, 1, 0, TAU);
      g.fill();
      g.restore();
    }

    _makeRidge(rnd, ampFactor, bias) {
      var W = this.W, H = this.H;
      var comps = [];
      for (var c = 0; c < 5; c++) {
        comps.push({ f: (0.014 + c * 0.017 + rnd() * 0.012), a: 1 / (c + 1.25), p: rnd() * TAU });
      }
      var n = Math.ceil(W / 4) + 1;
      var vals = new Array(n), tot = 0;
      for (var i = 0; i < comps.length; i++) tot += comps[i].a;
      for (var k = 0; k < n; k++) {
        var x = k * 4, v = 0;
        for (var j = 0; j < comps.length; j++) v += Math.sin(x * comps[j].f + comps[j].p) * comps[j].a;
        v = v / tot; // -1..1
        vals[k] = H * ampFactor * (0.42 + 0.58 * (v * 0.5 + 0.5)) * bias;
      }
      // smooth once
      for (var pass = 0; pass < 2; pass++) {
        for (var q = 1; q < n - 1; q++) vals[q] = (vals[q - 1] + vals[q] * 2 + vals[q + 1]) / 4;
      }
      return { val: vals, len: n };
    }

    _fillRidge(g, ridge, step, topColor, bottomColor) {
      var W = this.W, H = this.H, horizon = this.horizon;
      g.save();
      g.beginPath();
      g.moveTo(0, H);
      for (var i = 0; i < ridge.len; i++) g.lineTo(i * 4, horizon - ridge.val[i] + 2);
      g.lineTo(W, H);
      g.closePath();
      var grad = g.createLinearGradient(0, horizon - 130, 0, horizon);
      grad.addColorStop(0, topColor);
      grad.addColorStop(1, bottomColor);
      g.fillStyle = grad;
      g.fill();
      g.globalAlpha = 0.5;
      g.strokeStyle = 'rgba(150,178,224,0.28)';
      g.lineWidth = 0.8;
      g.beginPath();
      for (var k = 0; k < ridge.len; k++) {
        var x = k * 4, y = horizon - ridge.val[k] + 2;
        if (k === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      g.restore();
    }

    _pine(g, x, baseY, h, color) {
      g.save();
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x, baseY - h);
      g.lineTo(x + h * 0.26, baseY - h * 0.56);
      g.lineTo(x + h * 0.15, baseY - h * 0.56);
      g.lineTo(x + h * 0.38, baseY - h * 0.26);
      g.lineTo(x + h * 0.2, baseY - h * 0.26);
      g.lineTo(x + h * 0.48, baseY);
      g.lineTo(x - h * 0.48, baseY);
      g.lineTo(x - h * 0.2, baseY - h * 0.26);
      g.lineTo(x - h * 0.38, baseY - h * 0.26);
      g.lineTo(x - h * 0.15, baseY - h * 0.56);
      g.lineTo(x - h * 0.26, baseY - h * 0.56);
      g.closePath();
      g.fill();
      g.restore();
    }

    /* ------------------------------------------------------------- text art */
    _sampleText(text) {
      if (Object.prototype.hasOwnProperty.call(this.textSamples, text)) return this.textSamples[text];
      try {
        var isNum = text === '2027';
        var FS = isNum ? 220 : 170;
        var font = isNum
          ? '500 ' + FS + 'px "Cormorant Garamond", "Times New Roman", Georgia, serif'
          : '600 ' + FS + 'px "Noto Serif SC", "Songti SC", "STSong", "SimSun", serif';
        var spacing = isNum ? 10 : 0;
        var c = el('canvas');
        var g = c.getContext('2d', { willReadFrequently: true });
        g.font = font;
        if ('letterSpacing' in g) g.letterSpacing = spacing + 'px';
        var m = g.measureText(text);
        var w = Math.max(40, Math.ceil(m.width) + 140);
        var h = Math.ceil(FS * 1.7);
        c.width = w; c.height = h;
        g = c.getContext('2d', { willReadFrequently: true });
        g.font = font;
        if ('letterSpacing' in g) g.letterSpacing = spacing + 'px';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#fff';
        g.strokeStyle = '#fff';
        g.lineJoin = 'round';
        g.lineWidth = isNum ? 4 : 5;
        g.fillText(text, w / 2, h / 2);
        g.strokeText(text, w / 2, h / 2);

        var data = g.getImageData(0, 0, w, h).data;
        var step = 2, minX = w, maxX = 0, minY = h, maxY = 0;
        var cand = [];
        for (var y = 0; y < h; y += step) {
          for (var x = 0; x < w; x += step) {
            if (data[(y * w + x) * 4 + 3] > 84) {
              cand.push([x + (Math.random() - 0.5) * step * 0.9, y + (Math.random() - 0.5) * step * 0.9]);
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (y < minY) minY = y;
              if (y > maxY) maxY = y;
            }
          }
        }
        if (cand.length < 24) { this.textSamples[text] = null; return null; }
        // shuffle so any prefix is an even random sample of the glyph
        for (var i = cand.length - 1; i > 0; i--) {
          var j = (Math.random() * (i + 1)) | 0;
          var tmp = cand[i]; cand[i] = cand[j]; cand[j] = tmp;
        }
        var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
        var span = Math.max(1, maxX - minX);
        var pts = new Array(cand.length);
        for (var k = 0; k < cand.length; k++) {
          pts[k] = { x: (cand[k][0] - cx) / span, y: (cand[k][1] - cy) / span };
        }
        var sample = { points: pts, aspect: (maxY - minY) / span };
        this.textSamples[text] = sample;
        return sample;
      } catch (err) {
        this.textSamples[text] = null;
        return null;
      }
    }

    _warmText() {
      this._sampleText('2027');
      this._sampleText('新年快乐');
    }

    _textAspect(text) {
      var s = this._sampleText(text || this.text);
      return s ? s.aspect : 0.32;
    }

    /* --------------------------------------------------------------- sizing */
    _extent(shell, text, scale) {
      var u = this.unit * scale;
      switch (shell) {
        case 'willow':
          return { l: u * 0.32, r: u * 0.32, t: u * 0.32, b: u * 0.56 };
        case 'ring':
          return { l: u * 0.38, r: u * 0.38, t: u * 0.31, b: u * 0.35 };
        case 'heart':
          return { l: u * 0.29, r: u * 0.29, t: u * 0.28, b: u * 0.33 };
        case 'text': {
          var factor = TEXT_W[text] || 0.8;
          var hw = factor * u * 0.5 * 1.08;
          var hh = factor * u * 0.5 * this._textAspect(text);
          return { l: hw, r: hw, t: hh * 1.35 + u * 0.02, b: hh * 1.55 + u * 0.02 };
        }
        default:
          return { l: u * 0.32, r: u * 0.32, t: u * 0.32, b: u * 0.4 };
      }
    }

    _resolve(nx, ny, opts, origin) {
      opts = opts || {};
      var shell = SHELLS.indexOf(opts.shell) >= 0 ? opts.shell : this.shell;
      var palette = PALETTE_KEYS.indexOf(opts.palette) >= 0 ? opts.palette : this.palette;
      var text = TEXTS.indexOf(opts.text) >= 0 ? opts.text : this.text;
      nx = clamp(typeof nx === 'number' ? nx : this.aim.x, 0.06, 0.94);
      ny = clamp(typeof ny === 'number' ? ny : this.aim.y, 0.1, 0.74);
      var baseScale = (typeof opts.scale === 'number' && isFinite(opts.scale)) ? clamp(opts.scale, 0.25, 1.6) : 1;
      var tx = nx * this.W, ty = ny * this.H;
      var ext = this._extent(shell, text, baseScale);
      var fit = Math.min(
        (tx - this.W * 0.028) / Math.max(ext.l, 1),
        (this.W * 0.972 - tx) / Math.max(ext.r, 1),
        (ty - this.H * 0.03) / Math.max(ext.t, 1),
        ((this.horizon - this.H * 0.012) - ty) / Math.max(ext.b, 1),
        1.06
      );
      fit = clamp(fit, 0.24, 1.06);
      return { shell: shell, palette: palette, text: text, nx: nx, ny: ny, tx: tx, ty: ty, scale: baseScale * fit, fit: fit, origin: origin || 'api' };
    }

    _room(reserve) {
      return Math.max(0, this.maxParticles - this.particles.length - (reserve || 0));
    }

    /* --------------------------------------------------------------- launch */
    _launch(opts, origin) {
      if (!this.ctx) return null;
      origin = origin || 'api';
      var spec = this._resolve(opts && opts.nx != null ? opts.nx : this.aim.x, opts && opts.ny != null ? opts.ny : this.aim.y, opts || {}, origin);
      var W = this.W, H = this.H;
      var durBase = 0.52 + (1 - spec.ny) * 0.46 + (spec.shell === 'text' ? 0.12 : 0);
      var dur = (opts && typeof opts.dur === 'number') ? clamp(opts.dur, 0.25, 2.2) : clamp(durBase + rand(-0.04, 0.04), 0.5, 1.2);
      var sx = clamp(spec.tx + rand(-0.5, 0.5) * W * 0.07, W * 0.05, W * 0.95);
      var rocket = {
        sx: sx, sy: H + 14, tx: spec.tx, ty: spec.ty, t: 0, dur: dur,
        arc: rand(-0.5, 0.5) * W * 0.035, spec: spec,
        x: sx, y: H + 14, px: sx, py: H + 14, emit: 0, stagePuff: false
      };
      this.rockets.push(rocket);
      this.launches++;
      if (origin === 'show') this.showLaunches++;
      else if (origin !== 'intro') { this.launchCount++; this.userInteracted = true; this._cancelIntro(); }
      if (origin !== 'intro') this.root.classList.add('is-awake');
      this.fxDirty = true;
      this.fxLife = 0.9;
      this._tone('pop');
      return spec;
    }

    _launchAtPoint(clientX, clientY, origin) {
      if (!this.ctx) return null;
      var rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      var nx = (clientX - rect.left) / rect.width, ny = (clientY - rect.top) / rect.height;
      this.aim.x = clamp(nx, 0.1, 0.9);
      this.aim.y = clamp(ny, 0.14, 0.62);
      return this._launch({ nx: nx, ny: ny }, origin || 'user');
    }

    _rocketPos(r, t) {
      var ey = 1 - Math.pow(1 - t, 1.8);
      var ex = t * t * (3 - 2 * t);
      return [r.sx + (r.tx - r.sx) * ex + Math.sin(t * Math.PI) * r.arc, r.sy + (r.ty - r.sy) * ey];
    }

    _updateRockets(dt) {
      var arr = this.rockets;
      for (var i = arr.length - 1; i >= 0; i--) {
        var r = arr[i];
        r.t += dt / r.dur;
        var pos = this._rocketPos(r, Math.min(1, r.t));
        r.px = r.x; r.py = r.y; r.x = pos[0]; r.y = pos[1];
        var pal = this.palettes[r.spec.palette];

        // exhaust trail
        r.emit += dt * (62 + 42 * this.density);
        while (r.emit >= 1) {
          r.emit -= 1;
          if (this.particles.length >= this.maxParticles + 80) break;
          var ci = Math.random() < 0.5 ? 0 : 1;
          var life = rand(0.32, 0.78);
          this.particles.push({
            x: r.x + rand(-1.6, 1.6), y: r.y + rand(-1.6, 1.6), px: r.x, py: r.y,
            vx: rand(-16, 16) - (r.x - r.px) * 1.6, vy: rand(6, 46) - (r.y - r.py) * 0.5,
            age: 0, life: life, size: rand(1.0, 2.1) * this.sizeK,
            drag: 2.6, grav: 26, wind: 0, pal: pal, ci: ci,
            tw: 0.55, tws: rand(14, 26), ph: rand(0, TAU),
            fi: 0.01, fo: life * 0.8,
            streak: true, dot: true, kind: 'trail', crackle: false, crackled: false
          });
        }

        // booster separation puff around half way
        if (!r.stagePuff && r.t >= 0.46) {
          r.stagePuff = true;
          var pn = Math.min(7, this._room(1));
          for (var s = 0; s < pn; s++) {
            var a = rand(0, TAU), sp = rand(14, 58);
            var sl = rand(0.3, 0.7);
            this.particles.push({
              x: r.x, y: r.y, px: r.x, py: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 16,
              age: 0, life: sl, size: rand(1.1, 1.8) * this.sizeK, drag: 2.2, grav: 30, wind: 0,
              pal: pal, ci: 0, tw: 0.5, tws: 20, ph: rand(0, TAU), fi: 0.01, fo: sl * 0.75,
              streak: true, dot: true, kind: 'trail', crackle: false, crackled: false
            });
          }
        }

        if (r.t >= 1) {
          r.x = r.tx; r.y = r.ty;
          arr[i] = arr[arr.length - 1]; arr.pop();
          this._burst(r.tx, r.ty, r.spec);
        }
      }
    }

    /* ---------------------------------------------------------------- burst */
    _burst(tx, ty, spec) {
      var pal = this.palettes[spec.palette];
      var shell = spec.shell;
      var scale = spec.scale;
      var u = this.unit * scale;
      var R = u * 0.3;

      // flash
      this.flashes.push({ x: tx, y: ty, r: R * (shell === 'text' ? 1.45 : 1.18), age: 0, life: shell === 'text' ? 0.8 : 0.46, pal: pal, kind: shell === 'ring' || shell === 'text' ? 'star' : 'flash' });
      // soft shockwave
      this.waves.push({ x: tx, y: ty, r0: R * 0.25, r1: R * 1.3, age: 0, life: shell === 'text' ? 0.82 : 0.6, pal: pal, alpha: 0.5, width: 1.6 });
      if (shell === 'ring') {
        this.waves.push({ x: tx, y: ty, r0: R * 0.42, r1: R * 1.6, age: -0.1, life: 0.62, pal: pal, alpha: 0.42, width: 1.2 });
      }
      // drifting smoke
      var sn = Math.min(5, shell === 'text' ? 7 : 5);
      for (var i = 0; i < sn; i++) {
        this.smokes.push({
          x: tx + rand(-0.16, 0.16) * R, y: ty + rand(-0.12, 0.12) * R,
          vx: rand(-9, 9), vy: rand(-15, -3),
          r: R * rand(0.34, 0.62), age: -rand(0, 0.22), life: rand(2.4, 3.8),
          alpha: rand(0.3, 0.55)
        });
      }

      if (shell === 'willow') this._burstWillow(tx, ty, pal, scale);
      else if (shell === 'ring') this._burstRing(tx, ty, pal, scale);
      else if (shell === 'heart') this._burstHeart(tx, ty, pal, scale);
      else if (shell === 'text') this._burstText(tx, ty, pal, scale, spec.text);
      else this._burstPeony(tx, ty, pal, scale);

      if (spec.origin !== 'intro') {
        this.burstCount++;
        if (!this.show.active) this._setStageState('已为你绽放 ' + this.burstCount + ' 朵');
      }
      this._tone('firework');
    }

    _embers(tx, ty, pal, R, k, count) {
      count = Math.min(count, this._room(1));
      for (var i = 0; i < count; i++) {
        var a = rand(0, TAU), sp = R * k * rand(0.08, 0.32);
        var life = rand(2.0, 3.3);
        this.particles.push({
          x: tx, y: ty, px: tx, py: ty, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          age: 0, life: life, size: rand(1.15, 1.8) * this.sizeK,
          drag: k * 0.85, grav: rand(-7, 7), wind: rand(-6, 6), pal: pal, ci: Math.random() < 0.6 ? 0 : 1,
          tw: 0.88, tws: rand(10, 22), ph: rand(0, TAU), fi: 0.14, fo: life * 0.45,
          streak: true, dot: true, kind: 'ember', crackle: false, crackled: false
        });
      }
    }

    _burstPeony(tx, ty, pal, scale) {
      var u = this.unit * scale, q = this.q;
      var R = u * 0.3, k = 2.15;
      var n = Math.round(200 * q * (scale < 0.74 ? 0.86 : 1));
      n = Math.min(n, this._room(18));
      for (var i = 0; i < n; i++) {
        var ang = i * GOLDEN + rand(-0.22, 0.22);
        var rr = 0.3 + 0.7 * Math.pow(Math.random(), 0.55);
        var spd = R * k * rr * rand(0.9, 1.04);
        var vx = Math.cos(ang) * spd, vy = Math.sin(ang) * spd * 0.96;
        var ci = pick([1, 2, 2, 3, 1, 2, 3]);
        if (vy < -R * 0.9) ci = Math.max(0, ci - 1);
        else if (vy > R * 0.8) ci = Math.min(4, ci + 1);
        var life = rand(1.65, 2.7) * (rr < 0.62 ? 0.78 : 1);
        var cr = Math.random() < 0.14;
        this.particles.push({
          x: tx + Math.cos(ang) * R * 0.04, y: ty + Math.sin(ang) * R * 0.04, px: tx, py: ty, vx: vx, vy: vy,
          age: 0, life: life, size: rand(1.8, 3.15) * this.sizeK,
          drag: k * rand(0.93, 1.07), grav: rand(26, 50), wind: rand(-8, 8), pal: pal, ci: ci,
          tw: rand(0.22, 0.62), tws: rand(6, 18), ph: rand(0, TAU),
          fi: 0.05, fo: life * 0.5, streak: true, dot: true, kind: 'peony',
          crackle: cr, crackleAt: life * rand(0.38, 0.68), crackled: false
        });
      }
      // hot pistil
      var coreN = Math.min(Math.round(22 * q), this._room(6));
      for (var j = 0; j < coreN; j++) {
        var a2 = rand(0, TAU), s2 = R * k * rand(0.12, 0.44), l2 = rand(0.85, 1.55);
        this.particles.push({
          x: tx, y: ty, px: tx, py: ty, vx: Math.cos(a2) * s2, vy: Math.sin(a2) * s2,
          age: 0, life: l2, size: rand(1.7, 2.5) * this.sizeK, drag: k, grav: 22, wind: 0,
          pal: pal, ci: j % 3 === 0 ? 1 : 0, tw: 0.6, tws: rand(14, 26), ph: rand(0, TAU),
          fi: 0.03, fo: l2 * 0.5, streak: true, dot: true, kind: 'core', crackle: false, crackled: false
        });
      }
      // glittering stars
      var starN = Math.min(Math.round(14 * q), this._room(3));
      for (var s = 0; s < starN; s++) {
        var a3 = rand(0, TAU), s3 = R * k * rand(0.5, 0.98), l3 = rand(1.9, 2.9);
        this.particles.push({
          x: tx, y: ty, px: tx, py: ty, vx: Math.cos(a3) * s3, vy: Math.sin(a3) * s3,
          age: 0, life: l3, size: rand(1.5, 2.2) * this.sizeK, drag: k, grav: rand(24, 40), wind: 0,
          pal: pal, ci: s % 2, tw: 0.9, tws: rand(12, 24), ph: rand(0, TAU),
          fi: 0.05, fo: l3 * 0.45, streak: true, dot: true, kind: 'star', crackle: false, crackled: false
        });
      }
      this._embers(tx, ty, pal, R, k, 7);
    }

    _burstWillow(tx, ty, pal, scale) {
      var u = this.unit * scale, q = this.q;
      var R = u * 0.29, k = 1.32;
      var n = Math.min(Math.round(124 * q), this._room(14));
      for (var i = 0; i < n; i++) {
        var ang = i * GOLDEN + rand(-0.26, 0.26);
        var rr = 0.46 + 0.56 * Math.pow(Math.random(), 0.8);
        var spd = R * k * rr;
        var vx = Math.cos(ang) * spd, vy = Math.sin(ang) * spd * 0.8;
        var ci = pick([1, 2, 2, 3, 1, 2, 3, 0]);
        if (spd < R * k * 0.62) ci = Math.max(0, ci - 1);
        var life = rand(2.75, 3.95) * (rr < 0.62 ? 0.88 : 1);
        var cr = Math.random() < 0.13;
        this.particles.push({
          x: tx + Math.cos(ang) * R * 0.03, y: ty + Math.sin(ang) * R * 0.03, px: tx, py: ty, vx: vx, vy: vy,
          age: 0, life: life, size: rand(1.75, 2.9) * this.sizeK,
          drag: k * rand(0.85, 1.14), grav: rand(88, 122), wind: rand(-10, 10), pal: pal, ci: ci,
          tw: rand(0.22, 0.55), tws: rand(5, 12), ph: rand(0, TAU),
          fi: 0.08, fo: life * 0.56, streak: true, dot: true, kind: 'willow',
          crackle: cr, crackleAt: life * rand(0.42, 0.72), crackled: false
        });
      }
      // bright crown
      var cn = Math.min(Math.round(20 * q), this._room(5));
      for (var j = 0; j < cn; j++) {
        var aj = rand(0, TAU), sj = R * k * rand(0.2, 0.46), lj = rand(1.8, 2.8);
        this.particles.push({
          x: tx, y: ty, px: tx, py: ty, vx: Math.cos(aj) * sj, vy: Math.sin(aj) * sj * 0.8,
          age: 0, life: lj, size: rand(1.6, 2.4) * this.sizeK, drag: k, grav: rand(70, 100), wind: 0,
          pal: pal, ci: j % 2, tw: 0.62, tws: rand(10, 18), ph: rand(0, TAU),
          fi: 0.05, fo: lj * 0.5, streak: true, dot: true, kind: 'core', crackle: false, crackled: false
        });
      }
      this._embers(tx, ty, pal, R, k, 6);
    }

    _burstRing(tx, ty, pal, scale) {
      var u = this.unit * scale, q = this.q;
      var R = u * 0.27, k = 2.6;
      var tilt = rand(-0.34, 0.34), e = 0.58;
      var cosT = Math.cos(tilt), sinT = Math.sin(tilt);
      var n = Math.min(Math.round(96 * q), this._room(24));
      for (var i = 0; i < n; i++) {
        var a = (i / n) * TAU;
        var jit = 1 + rand(-0.016, 0.016);
        var ex = Math.cos(a) * R * jit, ey = Math.sin(a) * R * e * jit;
        var rx = ex * cosT - ey * sinT, ry = ex * sinT + ey * cosT;
        var life = rand(2.3, 3.2);
        var big = i % 12 === 0;
        var ci = big ? 0 : (i % 5 === 0 ? 0 : (i % 2 ? 1 : 2));
        if (i % 17 === 5) ci = 4;
        this.particles.push({
          x: tx, y: ty, px: tx, py: ty, vx: rx * k, vy: ry * k,
          age: 0, life: life, size: (big ? 2.9 : rand(1.85, 2.6)) * this.sizeK,
          drag: k * rand(0.95, 1.04), grav: rand(4, 9), wind: rand(-4, 4), pal: pal, ci: ci,
          tw: big ? 0.2 : rand(0.26, 0.5), tws: rand(8, 16), ph: rand(0, TAU),
          fi: 0.05, fo: life * 0.42, streak: true, dot: true, kind: 'ring', crackle: false, crackled: false
        });
      }
      // inner ring
      var n2 = Math.min(Math.round(38 * q), this._room(15));
      var R2 = R * 0.5, k2 = 2.9, e2 = 0.7;
      for (var j = 0; j < n2; j++) {
        var a2 = (j / n2) * TAU + 0.09;
        var ex2 = Math.cos(a2) * R2, ey2 = Math.sin(a2) * R2 * e2;
        var rx2 = ex2 * cosT - ey2 * sinT, ry2 = ex2 * sinT + ey2 * cosT;
        var life2 = rand(1.9, 2.6);
        this.particles.push({
          x: tx, y: ty, px: tx, py: ty, vx: rx2 * k2, vy: ry2 * k2,
          age: 0, life: life2, size: rand(1.65, 2.25) * this.sizeK,
          drag: k2, grav: rand(2, 5), wind: 0, pal: pal, ci: j % 4 === 0 ? 0 : 4,
          tw: 0.55, tws: rand(12, 20), ph: rand(0, TAU),
          fi: 0.05, fo: life2 * 0.42, streak: true, dot: true, kind: 'ring', crackle: false, crackled: false
        });
      }
      // comets orbiting the burst
      var on = 3;
      for (var o = 0; o < on; o++) {
        this.orbiters.push({
          cx: tx, cy: ty, rx: R * 1.28, ry: R * 1.28 * e, rot: tilt,
          ang: rand(0, TAU) + o * 2.1, speed: rand(1.6, 2.3) * (o % 2 ? -1 : 1),
          age: 0, life: rand(3.0, 3.6), size: rand(2.3, 3.1) * this.sizeK,
          pal: pal, ci: o === 0 ? 0 : (o === 1 ? 1 : 4), emit: 0
        });
      }
      // stardust
      var dn = Math.min(Math.round(14 * q), this._room(4));
      for (var d = 0; d < dn; d++) {
        var ad = rand(0, TAU), sd = R * k * rand(0.35, 0.95), ld = rand(1.7, 2.7);
        this.particles.push({
          x: tx, y: ty, px: tx, py: ty, vx: Math.cos(ad) * sd, vy: Math.sin(ad) * sd * 0.8,
          age: 0, life: ld, size: rand(1.3, 1.9) * this.sizeK, drag: k, grav: rand(4, 14), wind: 0,
          pal: pal, ci: d % 2, tw: 0.9, tws: rand(14, 24), ph: rand(0, TAU),
          fi: 0.06, fo: ld * 0.45, streak: true, dot: true, kind: 'star', crackle: false, crackled: false
        });
      }
      this._embers(tx, ty, pal, R, k, 7);
    }

    _burstHeart(tx, ty, pal, scale) {
      var u = this.unit * scale, q = this.q;
      var halfW = u * 0.27, k = 2.25;
      var n = Math.min(Math.round(170 * q), this._room(30));
      if (n <= 0) return;
      var outlineN = Math.round(n * 0.72);
      var innerN = n - outlineN, i;

      var pts = HEART_PTS, plen = pts.length;
      for (i = 0; i < outlineN; i++) {
        var hp = pts[Math.floor((i * plen) / outlineN) % plen];
        var j = 1 + rand(-0.022, 0.022);
        var ex = hp.x * halfW * j, ey = hp.y * halfW * j;
        var life = rand(2.8, 3.7);
        var ci = i % 8 === 0 ? 0 : pick([1, 2, 2, 2, 3, 4]);
        this.particles.push({
          x: tx + ex * 0.05, y: ty + ey * 0.05, px: tx, py: ty, vx: ex * k, vy: ey * k,
          age: 0, life: life, size: rand(1.9, 2.75) * this.sizeK,
          drag: k * rand(0.95, 1.05), grav: rand(5, 12), wind: 0, pal: pal, ci: ci,
          tw: rand(0.26, 0.46), tws: rand(7, 14), ph: rand(0, TAU),
          fi: 0.06, fo: life * 0.34, streak: true, dot: true, kind: 'heart', crackle: false, crackled: false
        });
      }
      for (i = 0; i < innerN; i++) {
        var hi = pts[Math.floor(Math.random() * plen)];
        var rad = 0.2 + 0.74 * Math.pow(Math.random(), 0.7);
        var ex2 = hi.x * halfW * rad, ey2 = hi.y * halfW * rad;
        var life2 = rand(2.4, 3.3);
        this.particles.push({
          x: tx + ex2 * 0.05, y: ty + ey2 * 0.05, px: tx, py: ty, vx: ex2 * k, vy: ey2 * k,
          age: 0, life: life2, size: rand(1.35, 2.0) * this.sizeK,
          drag: k * rand(0.95, 1.05), grav: rand(4, 10), wind: 0, pal: pal, ci: pick([1, 2, 2, 3]),
          tw: rand(0.45, 0.75), tws: rand(10, 18), ph: rand(0, TAU),
          fi: 0.08, fo: life2 * 0.36, streak: true, dot: true, kind: 'heart', crackle: false, crackled: false
        });
      }
      // bright sparkle dust along the heart
      var dn = Math.min(Math.round(18 * q), this._room(4));
      for (i = 0; i < dn; i++) {
        var hd = pts[Math.floor(Math.random() * plen)];
        var ex3 = hd.x * halfW * 1.04, ey3 = hd.y * halfW * 1.04, l3 = rand(2.3, 3.2);
        this.particles.push({
          x: tx, y: ty, px: tx, py: ty, vx: ex3 * k, vy: ey3 * k,
          age: 0, life: l3, size: rand(1.4, 2.0) * this.sizeK, drag: k, grav: rand(4, 8), wind: 0,
          pal: pal, ci: 0, tw: 0.92, tws: rand(14, 24), ph: rand(0, TAU),
          fi: 0.08, fo: l3 * 0.3, streak: true, dot: true, kind: 'star', crackle: false, crackled: false
        });
      }
      this._embers(tx, ty, pal, halfW * 1.2, k, 7);
    }

    _burstText(tx, ty, pal, scale, text) {
      var q = this.q;
      var sample = this._sampleText(text);
      if (!sample) { this._burstPeony(tx, ty, pal, scale); return; }
      var targetW = (TEXT_W[text] || 0.8) * this.unit * scale;
      var pts = sample.points, plen = pts.length, k = 2.45;
      var want = text === '2027' ? Math.round(370 * q) : Math.round(430 * q);
      var n = Math.min(want, this._room(50));
      if (n <= 0) return;
      for (var i = 0; i < n; i++) {
        var p = pts[i % plen];
        var ex = (p.x + rand(-0.006, 0.006)) * targetW;
        var ey = (p.y + rand(-0.01, 0.01)) * targetW;
        var life = rand(2.9, 3.8);
        var ci = i % 9 === 0 ? 0 : (i % 4 === 0 ? 1 : (2 + ((Math.random() * 2) | 0)));
        this.particles.push({
          x: tx + ex * 0.05 + rand(-3, 3), y: ty + ey * 0.05 + rand(-3, 3), px: tx, py: ty,
          vx: ex * k + rand(-7, 7), vy: ey * k + rand(-7, 7),
          age: 0, life: life, size: (i % 7 === 0 ? 2.3 : rand(1.5, 2.1)) * this.sizeK,
          drag: k * rand(0.94, 1.06), grav: rand(2, 8), wind: 0, pal: pal, ci: ci,
          tw: rand(0.3, 0.68), tws: rand(8, 20), ph: rand(0, TAU),
          fi: 0.05, fo: life * 0.34, streak: true, dot: true, kind: 'text', crackle: false, crackled: false
        });
      }
      // twinkling dust suspended around the letters
      var dn = Math.min(Math.round(32 * q), this._room(5));
      var targetH = targetW * sample.aspect;
      for (var d = 0; d < dn; d++) {
        var dx = rand(-0.5, 0.5) * targetW * 1.06;
        var dy = rand(-0.62, 0.62) * targetH + rand(-targetH * 0.2, targetH * 0.2);
        var l2 = rand(2.2, 3.6);
        this.particles.push({
          x: tx, y: ty, px: tx, py: ty, vx: dx * k * 0.92, vy: dy * k * 0.92,
          age: 0, life: l2, size: rand(1.1, 1.75) * this.sizeK, drag: k * 0.95, grav: rand(-2, 5), wind: 0,
          pal: pal, ci: d % 3 === 0 ? 1 : 0, tw: 0.95, tws: rand(14, 28), ph: rand(0, TAU),
          fi: 0.16, fo: l2 * 0.32, streak: true, dot: true, kind: 'star', crackle: false, crackled: false
        });
      }
      this._embers(tx, ty, pal, targetW * 0.4, k, 8);
    }

    /* --------------------------------------------------------------- update */
    _spawnCrackle(p) {
      if (this.particles.length >= this.maxParticles) return;
      var count = 2;
      for (var i = 0; i < count; i++) {
        var a = rand(0, TAU), sp = rand(16, 58);
        var life = rand(0.32, 0.82);
        this.particles.push({
          x: p.x, y: p.y, px: p.x, py: p.y,
          vx: p.vx * 0.3 + Math.cos(a) * sp, vy: p.vy * 0.3 + Math.sin(a) * sp + 6,
          age: 0, life: life, size: rand(1.05, 1.8) * this.sizeK,
          drag: 2.3, grav: 32, wind: 0, pal: p.pal, ci: Math.random() < 0.5 ? 0 : 1,
          tw: 0.95, tws: rand(22, 38), ph: rand(0, TAU),
          fi: 0.01, fo: life * 0.82, streak: true, dot: true, kind: 'crackle', crackle: false, crackled: false
        });
      }
    }

    _updateParticles(dt) {
      var arr = this.particles;
      var len = arr.length;
      for (var i = len - 1; i >= 0; i--) {
        var p = arr[i];
        p.age += dt;
        if (p.age >= p.life || p.y > this.H + 30 || p.x < -90 || p.x > this.W + 90) {
          arr[i] = arr[arr.length - 1]; arr.pop();
          continue;
        }
        var f = Math.exp(-p.drag * dt);
        p.vy += p.grav * dt;
        p.vx += p.wind * dt;
        p.vx *= f; p.vy *= f;
        p.px = p.x; p.py = p.y;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.crackle && !p.crackled && p.age >= p.crackleAt) {
          p.crackled = true;
          this._spawnCrackle(p);
        }
      }
    }

    _updateWaves(dt) {
      var arr = this.waves;
      for (var i = arr.length - 1; i >= 0; i--) {
        var w = arr[i];
        w.age += dt;
        if (w.age >= w.life) { arr[i] = arr[arr.length - 1]; arr.pop(); }
      }
      var fl = this.flashes;
      for (var j = fl.length - 1; j >= 0; j--) {
        fl[j].age += dt;
        if (fl[j].age >= fl[j].life) { fl[j] = fl[fl.length - 1]; fl.pop(); }
      }
      var sm = this.smokes;
      for (var k = sm.length - 1; k >= 0; k--) {
        var s = sm[k];
        s.age += dt;
        if (s.age >= s.life) { sm[k] = sm[sm.length - 1]; sm.pop(); continue; }
        if (s.age < 0) continue;
        s.vx *= Math.exp(-0.6 * dt);
        s.x += s.vx * dt; s.y += s.vy * dt;
      }
      var ob = this.orbiters;
      for (var o = ob.length - 1; o >= 0; o--) {
        var b = ob[o];
        b.age += dt;
        if (b.age >= b.life) { ob[o] = ob[ob.length - 1]; ob.pop(); continue; }
        b.ang += b.speed * dt;
        b.emit += dt;
        if (b.emit >= 0.055 && this.particles.length < this.maxParticles) {
          b.emit = 0;
          var co = Math.cos(b.rot), so = Math.sin(b.rot);
          var ex = Math.cos(b.ang) * b.rx, ey = Math.sin(b.ang) * b.ry;
          var px = b.cx + ex * co - ey * so, py = b.cy + ex * so + ey * co;
          var life = rand(0.3, 0.62);
          this.particles.push({
            x: px, y: py, px: px, py: py, vx: rand(-12, 12), vy: rand(-6, 18),
            age: 0, life: life, size: rand(1.0, 1.6) * this.sizeK, drag: 2.4, grav: 10, wind: 0,
            pal: b.pal, ci: b.ci === 4 ? 2 : b.ci, tw: 0.7, tws: rand(16, 28), ph: rand(0, TAU),
            fi: 0.01, fo: life * 0.75, streak: true, dot: true, kind: 'trail', crackle: false, crackled: false
          });
        }
      }
    }

    _updateShow(dt) {
      var sh = this.show;
      if (!sh.active) return;
      sh.elapsed += dt * 1000; // dt is seconds; cue times / duration are in ms
      while (sh.next < sh.cues.length && sh.elapsed >= sh.cues[sh.next].t) {
        var c = sh.cues[sh.next++];
        this._launch({ nx: c.nx, ny: c.ny, shell: c.shell, palette: c.palette, text: c.text || this.text, scale: c.scale }, 'show');
      }
      var act = 0;
      for (var i = 0; i < SHOW_ACTS.length; i++) if (sh.elapsed >= SHOW_ACTS[i].t) act = i;
      if (act !== sh.act) {
        sh.act = act;
        this._setStageState('盛典合奏 · ' + SHOW_ACTS[act].name);
        if (act > 0) this._announce('盛典合奏 · ' + SHOW_ACTS[act].name);
      }
      var prog = clamp(sh.elapsed / SHOW_DURATION, 0, 1);
      if (this.console) this.console.style.setProperty('--progress', prog.toFixed(4));
      if (sh.elapsed >= SHOW_DURATION) this._finishShow(true);
    }

    _update(dt, dtReal) {
      if (dt > 0) {
        this._updateShow(Math.min(dtReal, 0.1));
        this._updateRockets(dt);
        this._updateParticles(dt);
        this._updateWaves(dt);
      }
      if (this.hasFx()) { this.fxLife = 0.9; this.fxDirty = true; }
      else if (this.fxLife > 0) this.fxLife = Math.max(0, this.fxLife - dt);
    }

    hasFx() {
      return !!(this.particles.length || this.rockets.length || this.flashes.length || this.waves.length || this.orbiters.length || this.smokes.length);
    }

    /* ---------------------------------------------------------------- paint */
    _paint(now, dt) {
      var ctx = this.ctx;
      if (!ctx || !this.W) return;
      var W = this.W, H = this.H, dpr = this.dpr;
      var cw = this.canvas.width, ch = this.canvas.height;
      var fx = this.fx, fctx = this.fctx;
      var active = this.hasFx();
      var horizonPx = Math.round(this.horizon * dpr);
      var useFx = active || this.fxLife > 0;

      if (useFx) {
        fctx.setTransform(1, 0, 0, 1, 0, 0);
        fctx.globalCompositeOperation = 'destination-out';
        fctx.globalAlpha = 1;
        if (dt > 0) {
          var fade = 1 - Math.pow(0.915, dt * 60);
          fctx.fillStyle = 'rgba(0,0,0,' + fade.toFixed(3) + ')';
          fctx.fillRect(0, 0, cw, ch);
        }
        fctx.globalCompositeOperation = 'lighter';
        fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        fctx.lineCap = 'round';
        if (active) {
          this._drawFlashes(fctx);
          this._drawWaves(fctx);
          this._drawRockets(fctx);
          this._drawOrbiters(fctx);
          this._drawParticles(fctx);
        }
        fctx.globalAlpha = 1;
      } else if (this.fxDirty) {
        fctx.setTransform(1, 0, 0, 1, 0, 0);
        fctx.globalCompositeOperation = 'source-over';
        fctx.clearRect(0, 0, cw, ch);
        this.fxDirty = false;
      }

      // composite: background
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.drawImage(this.bg, 0, 0);

      // ambient stars & water shimmer
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this._drawAmbient(ctx, now);

      if (useFx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1;
        ctx.drawImage(fx, 0, 0);
        this._drawReflection(ctx, now, horizonPx);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        this._drawSmoke(ctx);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      this._drawReticle(ctx, now);
      ctx.globalAlpha = 1;
    }

    _drawAmbient(ctx, now) {
      var t = now / 1000;
      var i, s, a;
      for (i = 0; i < this.stars.length; i++) {
        s = this.stars[i];
        a = s.a * (0.58 + 0.42 * Math.sin(s.ph + t * s.tw));
        if (a <= 0.012) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = s.css;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, TAU);
        ctx.fill();
        if (s.big) {
          ctx.globalAlpha = a * 0.55;
          ctx.strokeStyle = s.css;
          ctx.lineWidth = 0.65;
          ctx.beginPath();
          ctx.moveTo(s.x - s.r * 4.6, s.y); ctx.lineTo(s.x + s.r * 4.6, s.y);
          ctx.moveTo(s.x, s.y - s.r * 4.6); ctx.lineTo(s.x, s.y + s.r * 4.6);
          ctx.stroke();
        }
      }
      for (i = 0; i < this.shimmers.length; i++) {
        var w = this.shimmers[i];
        a = w.a * (0.42 + 0.58 * Math.sin(w.ph + t * w.tw));
        if (a <= 0.012) continue;
        ctx.globalAlpha = a;
        ctx.fillStyle = w.css;
        ctx.fillRect(w.x + Math.sin(t * 0.5 + w.ph) * 3, w.y, w.w, w.h);
      }
      ctx.globalAlpha = 1;
    }

    _drawReflection(ctx, now, horizonPx) {
      var cw = this.canvas.width, ch = this.canvas.height;
      var span = ch - horizonPx;
      if (span <= 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, horizonPx, cw, span);
      ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      var strip = Math.max(2, Math.round(3 * this.dpr));
      var baseA = 0.32;
      for (var y = horizonPx; y < ch; y += strip) {
        var d = (y - horizonPx) / span;
        var srcY = horizonPx - (y - horizonPx) * 1.45;
        if (srcY < strip) break;
        var wob = Math.sin(y * 0.13 + now * 0.0022) * (1.5 + 5 * d) * this.dpr;
        ctx.globalAlpha = baseA * (1 - d * 0.62) * (0.7 + 0.3 * Math.sin(y * 0.41 + now * 0.0018));
        ctx.drawImage(this.fx, 0, srcY - strip / 2, cw, strip, wob, y, cw, strip);
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    _drawFlashes(fctx) {
      var fl = this.flashes;
      for (var i = 0; i < fl.length; i++) {
        var f = fl[i];
        var t = clamp(f.age / f.life, 0, 1);
        var inv = 1 - t;
        var s = f.r * (0.5 + 0.75 * easeOutCubic(t));
        fctx.globalAlpha = Math.pow(inv, 1.7) * 0.62;
        fctx.drawImage(f.pal.flash, f.x - s, f.y - s, s * 2, s * 2);
        if (f.kind === 'star') {
          var ss = f.r * (0.62 + 0.62 * easeOutCubic(t));
          fctx.globalAlpha = Math.pow(inv, 1.25) * 0.55;
          fctx.save();
          fctx.translate(f.x, f.y);
          fctx.rotate(0.05 + t * 0.35);
          fctx.drawImage(f.pal.star, -ss, -ss, ss * 2, ss * 2);
          fctx.restore();
        }
      }
      fctx.globalAlpha = 1;
    }

    _drawWaves(fctx) {
      var ws = this.waves;
      for (var i = 0; i < ws.length; i++) {
        var w = ws[i];
        if (w.age <= 0) continue;
        var t = clamp(w.age / w.life, 0, 1);
        var rad = lerp(w.r0, w.r1, easeOutCubic(t));
        var a = Math.pow(1 - t, 1.7) * w.alpha * 0.5;
        if (a <= 0.01) continue;
        fctx.globalAlpha = a;
        fctx.strokeStyle = w.pal.rgba[0][Math.min(15, Math.round(a * 13 + 2))];
        fctx.lineWidth = w.width * (0.5 + 0.5 * (1 - t));
        fctx.beginPath();
        fctx.arc(w.x, w.y, rad, 0, TAU);
        fctx.stroke();
      }
      fctx.globalAlpha = 1;
    }

    _drawRockets(fctx) {
      var rs = this.rockets;
      for (var i = 0; i < rs.length; i++) {
        var r = rs[i];
        var pal = this.palettes[r.spec.palette];
        var sr = 17 * this.sizeK * (0.85 + 0.3 * Math.random());
        fctx.globalAlpha = 0.75;
        fctx.drawImage(pal.spr[0], r.x - sr, r.y - sr, sr * 2, sr * 2);
        fctx.globalAlpha = 1;
        fctx.fillStyle = 'rgb(255,252,240)';
        fctx.beginPath();
        fctx.arc(r.x, r.y, 1.9, 0, TAU);
        fctx.fill();
        fctx.globalAlpha = 0.8;
        fctx.strokeStyle = pal.rgba[0][10];
        fctx.lineWidth = 1;
        fctx.beginPath();
        fctx.moveTo(r.x - 7, r.y); fctx.lineTo(r.x + 7, r.y);
        fctx.moveTo(r.x, r.y - 7); fctx.lineTo(r.x, r.y + 7);
        fctx.stroke();
      }
      fctx.globalAlpha = 1;
    }

    _drawOrbiters(fctx) {
      var ob = this.orbiters;
      for (var i = 0; i < ob.length; i++) {
        var b = ob[i];
        var t = b.age / b.life;
        var a = t < 0.08 ? t / 0.08 : (t > 0.84 ? Math.max(0, (1 - t) / 0.16) : 1);
        if (a <= 0) continue;
        var co = Math.cos(b.rot), so = Math.sin(b.rot);
        for (var k = 0; k < 8; k++) {
          var ang = b.ang - Math.sign(b.speed) * k * 0.075;
          var ex = Math.cos(ang) * b.rx, ey = Math.sin(ang) * b.ry;
          var px = b.cx + ex * co - ey * so, py = b.cy + ex * so + ey * co;
          var fa = a * Math.pow(1 - k / 8, 1.7);
          var sz = b.size * (1 - k * 0.085);
          var sr = sz * 3.6;
          fctx.globalAlpha = fa * 0.6;
          fctx.drawImage(b.pal.spr[k === 0 ? 0 : Math.min(4, b.ci + 1)], px - sr, py - sr, sr * 2, sr * 2);
          if (k === 0) {
            fctx.globalAlpha = fa;
            fctx.fillStyle = 'rgb(255,250,236)';
            fctx.beginPath();
            fctx.arc(px, py, sz * 0.55, 0, TAU);
            fctx.fill();
          }
        }
      }
      fctx.globalAlpha = 1;
    }

    _drawParticles(fctx) {
      var arr = this.particles;
      for (var i = 0; i < arr.length; i++) {
        var p = arr[i];
        var age = p.age;
        if (age <= 0) continue;
        var a = age < p.fi ? age / p.fi : 1;
        var rem = p.life - age;
        if (rem <= 0) continue;
        if (rem < p.fo) a = Math.min(a, rem / p.fo);
        if (p.tw > 0) a *= 1 - p.tw * (0.5 + 0.5 * Math.sin(p.ph + age * p.tws));
        if (a <= 0.015) continue;

        var q = (a * 15) | 0;
        if (q < 0) q = 0; else if (q > 15) q = 15;
        var rgba = p.pal.rgba[p.ci];
        var size = p.size;

        if (p.streak) {
          var dx = p.x - p.px, dy = p.y - p.py;
          if (dx * dx + dy * dy > 0.04) {
            fctx.globalAlpha = a * 0.42;
            fctx.strokeStyle = rgba[q];
            fctx.lineWidth = Math.max(0.6, size * 0.52);
            fctx.beginPath();
            fctx.moveTo(p.px, p.py);
            fctx.lineTo(p.x, p.y);
            fctx.stroke();
          }
        }

        var sr = size * 3.1;
        fctx.globalAlpha = Math.min(1, a * 0.55);
        fctx.drawImage(p.pal.spr[p.ci], p.x - sr, p.y - sr, sr * 2, sr * 2);

        if (p.dot) {
          fctx.globalAlpha = Math.min(1, a * 1.05);
          fctx.fillStyle = rgba[Math.min(15, q + 4)];
          fctx.beginPath();
          fctx.arc(p.x, p.y, Math.max(0.45, size * 0.42), 0, TAU);
          fctx.fill();
        }
      }
      fctx.globalAlpha = 1;
    }

    _drawSmoke(ctx) {
      var sm = this.smokes;
      var spr = this.sprites.smoke;
      for (var i = 0; i < sm.length; i++) {
        var s = sm[i];
        if (s.age <= 0) continue;
        var t = clamp(s.age / s.life, 0, 1);
        var a = Math.sin(Math.PI * t) * s.alpha * 0.62;
        if (a <= 0.01) continue;
        var r = s.r * (0.55 + 0.72 * t);
        ctx.globalAlpha = a;
        ctx.drawImage(spr, s.x - r, s.y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
    }

    _drawReticle(ctx, now) {
      var key = this.keyboardAiming;
      var hover = this.hover.active;
      if (!key && !hover) return;
      var cx, cy;
      if (key) { cx = this.aim.x * this.W; cy = this.aim.y * this.H; }
      else { cx = this.hover.x; cy = this.hover.y; }
      if (cx < -20 || cy < -20 || cx > this.W + 20 || cy > this.H + 20) return;
      var pal = this.palettes[this.palette];
      var r = key ? 15 : 10;
      var pulse = 0.78 + 0.22 * Math.sin(now * 0.004);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (key ? 0.92 : 0.6) * pulse;
      ctx.strokeStyle = pal.rgba[0][11];
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - r - 6, cy); ctx.lineTo(cx - r + 1, cy);
      ctx.moveTo(cx + r - 1, cy); ctx.lineTo(cx + r + 6, cy);
      ctx.moveTo(cx, cy - r - 6); ctx.lineTo(cx, cy - r + 1);
      ctx.moveTo(cx, cy + r - 1); ctx.lineTo(cx, cy + r + 6);
      ctx.stroke();
      ctx.globalAlpha = 0.95;
      ctx.fillStyle = pal.rgba[0][14];
      ctx.beginPath();
      ctx.arc(cx, cy, 1.7, 0, TAU);
      ctx.fill();
      if (key) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 0.8;
        ctx.fillStyle = 'rgba(248,241,228,0.92)';
        ctx.font = '600 8px Manrope, "Helvetica Neue", Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('AIM · ENTER', cx, cy - r - 13);
      }
      ctx.restore();
    }

    /* ----------------------------------------------------------------- loop */
    _tick(ts) {
      if (!this.running) return;
      this._raf = window.requestAnimationFrame(this._tick);
      var now = typeof ts === 'number' ? ts : performance.now();
      var dtReal = (now - this._last) / 1000;
      this._last = now;
      if (dtReal < 0) dtReal = 0.016;
      var dt = Math.min(dtReal, 0.04);

      // adaptive quality: sample over ~1.4s windows while there is real work
      this._frames++;
      this._accFrame += Math.min(dtReal, 0.12);
      if (this._accFrame > 1.4) {
        var avg = this._accFrame / Math.max(1, this._frames);
        if (avg > 0.029 && this.quality > 0.5 && (this.particles.length > 40 || this.rockets.length > 0)) {
          this.quality = Math.max(0.5, this.quality * 0.86);
          this._applyQuality();
        }
        this._accFrame = 0;
        this._frames = 0;
      }

      this._update(dt, dtReal);

      if (!this.hasFx()) {
        if (now - this._lastIdlePaint < 30) return;
        this._lastIdlePaint = now;
      }
      this._paint(now, dt);
    }

    _startLoop() {
      if (this.running || this.destroyed || !this.ctx) return;
      if (!this.inView || document.hidden) return;
      this.running = true;
      this._last = performance.now();
      this._lastIdlePaint = 0;
      this._raf = window.requestAnimationFrame(this._tick);
    }

    _stopLoop() {
      this.running = false;
      if (this._raf) { window.cancelAnimationFrame(this._raf); this._raf = 0; }
    }

    /* -------------------------------------------------------------- auto intro */
    _maybeIntro() {
      var self = this;
      if (this.introPlayed || this.reduced || this.userInteracted || this.show.active || !this.inView || this.introTimer || this.destroyed) return;
      this.introTimer = window.setTimeout(function () {
        self.introTimer = 0;
        if (self.destroyed || self.reduced || self.userInteracted || self.show.active || !self.inView) return;
        self.introPlayed = true;
        self._launch({ nx: 0.5, ny: 0.36, shell: 'peony', palette: 'gold', scale: 1.0 }, 'intro');
        self.introTimer2 = window.setTimeout(function () {
          self.introTimer2 = 0;
          if (self.destroyed || self.reduced || self.userInteracted || self.show.active || !self.inView) return;
          self._launch({ nx: 0.69, ny: 0.44, shell: 'peony', palette: 'aurora', scale: 0.8 }, 'intro');
        }, 600);
      }, 1500);
      this._timers.push(this.introTimer);
    }

    _cancelIntro() {
      if (this.introTimer) { clearTimeout(this.introTimer); this.introTimer = 0; }
      if (this.introTimer2) { clearTimeout(this.introTimer2); this.introTimer2 = 0; }
    }

    /* ------------------------------------------------------------- show flow */
    _startShow() {
      if (!this.ctx || this.show.active) return false;
      var sh = this.show;
      sh.active = true; sh.elapsed = 0; sh.next = 0; sh.act = -1;
      sh.cues = SHOW_CUES.map(function (c) {
        return { t: c[0], nx: c[1], ny: c[2], shell: c[3], palette: c[4], text: c[5], scale: c[6] };
      });
      this.userInteracted = true;
      this._cancelIntro();
      this.root.classList.add('is-showing', 'is-awake');
      this.showBtn.classList.add('is-running');
      this.showBtn.setAttribute('aria-pressed', 'true');
      this.showBtnLabel.textContent = '停止合奏';
      this.showBtnSub.textContent = 'NOW PLAYING';
      this._setControlsDisabled(true);
      if (this.console) this.console.style.setProperty('--progress', '0');
      this._setStageState('盛典合奏 · 初光');
      this._announce('盛典合奏开始，约 13 秒。依次点亮牡丹、垂柳、星环、心形与题字花火。按 Escape 或再次按下停止按钮可中止。');
      this._tone('wish');
      this._startLoop();
      return true;
    }

    _finishShow(completed) {
      if (!this.show.active) return false;
      this.show.active = false;
      this.show.elapsed = 0;
      this.show.next = 0;
      this.show.act = -1;
      this.root.classList.remove('is-showing');
      this.showBtn.classList.remove('is-running');
      this.showBtn.setAttribute('aria-pressed', 'false');
      this.showBtnLabel.textContent = '盛典合奏';
      this.showBtnSub.textContent = 'GRAND FINALE';
      this._setControlsDisabled(false);
      if (this.console) this.console.style.setProperty('--progress', '0');
      if (completed) {
        this._setStageState('合奏落幕 · 等你再放一朵');
        this._announce('盛典合奏落幕。夜空仍在等你，再放一朵吧。');
        this._tone('wish');
      } else {
        this._setStageState(this.burstCount ? '已为你绽放 ' + this.burstCount + ' 朵' : '舞台待命 · 等你点亮');
        this._announce('已停止合奏。');
      }
      return true;
    }

    _setControlsDisabled(flag) {
      var all = this.shellBtns.concat(this.paletteBtns, this.textBtns, [this.randomBtn]);
      for (var i = 0; i < all.length; i++) {
        if (!all[i]) continue;
        if (flag) all[i].setAttribute('disabled', 'disabled');
        else all[i].removeAttribute('disabled');
      }
    }

    _toggleShow() {
      this.userInteracted = true;
      this._cancelIntro();
      if (this.show.active) this._finishShow(false);
      else this._startShow();
    }

    /* ---------------------------------------------------------------- UI sync */
    _syncUI() {
      var i;
      for (i = 0; i < this.shellBtns.length; i++) {
        this.shellBtns[i].setAttribute('aria-pressed', this.shellBtns[i].getAttribute('data-shell') === this.shell ? 'true' : 'false');
      }
      for (i = 0; i < this.paletteBtns.length; i++) {
        this.paletteBtns[i].setAttribute('aria-pressed', this.paletteBtns[i].getAttribute('data-palette') === this.palette ? 'true' : 'false');
      }
      for (i = 0; i < this.textBtns.length; i++) {
        this.textBtns[i].setAttribute('aria-pressed', this.textBtns[i].getAttribute('data-text') === this.text ? 'true' : 'false');
      }
      if (this.textRow) this.textRow.hidden = this.shell !== 'text';
    }

    _setStageState(text) {
      if (this.stageStateEl) this.stageStateEl.textContent = text;
    }

    _announce(text) {
      if (!this.statusEl) return;
      this.statusEl.textContent = '';
      var el2 = this.statusEl;
      window.setTimeout(function () { if (el2) el2.textContent = text; }, 20);
    }

    _tone(name) {
      try {
        var a = window.lumenAudio;
        if (!a || !a.enabled || typeof a.tone !== 'function') return;
        var now = performance.now();
        var gap = name === 'pop' ? 90 : name === 'firework' ? 300 : 900;
        if (now - (this.soundAt[name] || 0) < gap) return;
        this.soundAt[name] = now;
        a.tone(name);
      } catch (err) { /* sound is strictly optional */ }
    }

    /* ------------------------------------------------------------ UI actions */
    _pickShell(name, announce) {
      if (SHELLS.indexOf(name) < 0) return false;
      this.userInteracted = true; this._cancelIntro();
      this.shell = name;
      this._syncUI();
      if (announce) this._announce('已选择' + SHELL_NAMES[name] + '花型。');
      return true;
    }

    _pickPalette(name, announce) {
      if (PALETTE_KEYS.indexOf(name) < 0) return false;
      this.userInteracted = true; this._cancelIntro();
      this.palette = name;
      this._syncUI();
      if (announce) this._announce('已选择' + PALETTE_NAMES[name] + '光色。');
      return true;
    }

    _pickText(text, announce) {
      if (TEXTS.indexOf(text) < 0) return false;
      this.userInteracted = true; this._cancelIntro();
      this.text = text;
      this._syncUI();
      if (announce) this._announce('题字已设为「' + text + '」。选择文字花型并发射即可显影。');
      return true;
    }

    userRandom() {
      if (!this.ctx || this.show.active) return false;
      this.userInteracted = true; this._cancelIntro();
      var shell = pick(SHELLS);
      if (shell === this.shell) shell = pick(SHELLS);
      var palette = pick(PALETTE_KEYS);
      var text = pick(TEXTS);
      this.shell = shell; this.palette = palette; this.text = text;
      this._syncUI();
      this._launch({ nx: rand(0.28, 0.72), ny: rand(0.24, 0.46), shell: shell, palette: palette, text: text, scale: rand(0.8, 1.05) }, 'user');
      var msg = '随机绽放：' + PALETTE_NAMES[palette] + SHELL_NAMES[shell] + (shell === 'text' ? '「' + text + '」' : '') + '。';
      this._announce(msg);
      return true;
    }

    /* ----------------------------------------------------------- pointer/keys */
    _onPointerDown(e) {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), cancel: false };
        return;
      }
      if (typeof e.button === 'number' && e.button !== 0) return;
      this.keyboardAiming = false;
      this._userPointerLaunch(e.clientX, e.clientY);
    }

    _onPointerMove(e) {
      if (e.pointerType === 'mouse' || !e.pointerType) {
        var rect = this.canvas.getBoundingClientRect();
        this.hover.active = true;
        this.hover.x = e.clientX - rect.left;
        this.hover.y = e.clientY - rect.top;
        return;
      }
      if (this.touch && this.touch.id === e.pointerId) {
        if (Math.hypot(e.clientX - this.touch.x, e.clientY - this.touch.y) > 12) this.touch.cancel = true;
      }
    }

    _onPointerUp(e) {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        var t = this.touch;
        this.touch = null;
        if (!t || t.id !== e.pointerId || t.cancel) return;
        if (performance.now() - t.t > 700) return;
        if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > 14) return;
        this.keyboardAiming = false;
        this._userPointerLaunch(e.clientX, e.clientY);
      }
    }

    _onPointerCancel() { this.touch = null; }

    _onPointerLeave() { this.hover.active = false; }

    _userPointerLaunch(clientX, clientY) {
      if (!this.ctx) return;
      if (this.show.active) { this._announce('盛典合奏正在上演，请稍候片刻，或按下「停止合奏」。'); return; }
      this.userInteracted = true;
      this._cancelIntro();
      this._launchAtPoint(clientX, clientY, 'user');
    }

    _onKeyDown(e) {
      var k = e.key;
      if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') {
        e.preventDefault();
        this.keyboardAiming = true;
        this.hover.active = false;
        var step = e.shiftKey ? 0.02 : 0.05;
        if (k === 'ArrowLeft') this.aim.x = clamp(this.aim.x - step, 0.08, 0.92);
        else if (k === 'ArrowRight') this.aim.x = clamp(this.aim.x + step, 0.08, 0.92);
        else if (k === 'ArrowUp') this.aim.y = clamp(this.aim.y - step * 0.7, 0.12, 0.62);
        else this.aim.y = clamp(this.aim.y + step * 0.7, 0.12, 0.62);
        return;
      }
      if (k === 'Home') {
        e.preventDefault();
        this.keyboardAiming = true;
        this.aim.x = 0.5; this.aim.y = 0.34;
        return;
      }
      if (k === 'Enter' || k === ' ' || k === 'Spacebar') {
        e.preventDefault();
        if (e.repeat) return;
        if (this.show.active) { this._announce('盛典合奏正在上演，请稍候片刻。'); return; }
        this.userInteracted = true; this._cancelIntro();
        this.keyboardAiming = true;
        this._launch({ nx: this.aim.x, ny: this.aim.y }, 'user');
        var spec = this._resolve(this.aim.x, this.aim.y, {}, 'user');
        this._announce('花火已升空：' + PALETTE_NAMES[spec.palette] + SHELL_NAMES[spec.shell] + '。');
      }
    }

    _onFocus() {
      try { this.keyboardAiming = this.canvas.matches(':focus-visible'); } catch (err) { this.keyboardAiming = false; }
    }

    _onBlur() { this.keyboardAiming = false; }

    /* ------------------------------------------------------------------- API */
    _apiLaunch(nx, ny, opts) {
      if (!this.ctx) return { ok: false, reason: 'unavailable' };
      if (this.show.active) return { ok: false, reason: 'showing' };
      if (typeof nx !== 'number' || typeof ny !== 'number' || !isFinite(nx) || !isFinite(ny)) return { ok: false, reason: 'invalid' };
      this.userInteracted = true; this._cancelIntro();
      var spec = this._launch({ nx: nx, ny: ny, shell: opts && opts.shell, palette: opts && opts.palette, text: opts && opts.text, scale: opts && opts.scale, dur: opts && opts.dur }, 'api');
      if (!spec) return { ok: false, reason: 'unavailable' };
      return { ok: true, shell: spec.shell, palette: spec.palette, text: spec.text, nx: spec.nx, ny: spec.ny, tx: spec.tx, ty: spec.ty, scale: spec.scale };
    }

    _apiBurst(nx, ny, opts) {
      if (!this.ctx) return { ok: false, reason: 'unavailable' };
      if (typeof nx !== 'number' || typeof ny !== 'number' || !isFinite(nx) || !isFinite(ny)) return { ok: false, reason: 'invalid' };
      var spec = this._resolve(nx, ny, opts || {}, 'api');
      this._burst(spec.tx, spec.ty, spec);
      this.fxDirty = true; this.fxLife = 0.9;
      if (!this.running) this._startLoop();
      return { ok: true, shell: spec.shell, palette: spec.palette, text: spec.text, nx: spec.nx, ny: spec.ny, tx: spec.tx, ty: spec.ty, scale: spec.scale };
    }

    getState() {
      var sh = this.show;
      var count = this.particles.length + this.rockets.length + this.flashes.length + this.waves.length + this.orbiters.length + this.smokes.length;
      return {
        ready: this.ready,
        shell: this.shell,
        palette: this.palette,
        text: this.text,
        aim: { x: this.aim.x, y: this.aim.y },
        show: {
          active: sh.active,
          elapsed: Math.round(sh.elapsed),
          duration: SHOW_DURATION,
          progress: sh.active ? clamp(sh.elapsed / SHOW_DURATION, 0, 1) : 0,
          act: sh.act >= 0 ? SHOW_ACTS[sh.act].name : null,
          nextCue: sh.next,
          totalCues: SHOW_CUES.length
        },
        counts: {
          particles: this.particles.length,
          rockets: this.rockets.length,
          flashes: this.flashes.length,
          waves: this.waves.length,
          orbiters: this.orbiters.length,
          smokes: this.smokes.length,
          total: count
        },
        running: this.running,
        inView: this.inView,
        hidden: typeof document !== 'undefined' ? !!document.hidden : false,
        reducedMotion: this.reduced,
        quality: Number(this.quality.toFixed(3)),
        density: Number(this.density.toFixed(3)),
        maxParticles: this.maxParticles,
        width: this.W,
        height: this.H,
        dpr: this.dpr,
        introPlayed: this.introPlayed,
        userInteracted: this.userInteracted,
        burstCount: this.burstCount,
        launchCount: this.launchCount,
        launches: this.launches,
        showLaunches: this.showLaunches,
        textSamplesReady: !!this.textSamples['2027'] && !!this.textSamples['新年快乐']
      };
    }

    clear() {
      if (this.show.active) this._finishShow(false);
      this.particles.length = 0; this.rockets.length = 0; this.flashes.length = 0;
      this.waves.length = 0; this.orbiters.length = 0; this.smokes.length = 0;
      this.fxLife = 0; this.fxDirty = false;
      var f = this.fctx;
      if (f) { f.setTransform(1, 0, 0, 1, 0, 0); f.setTransform(1, 0, 0, 1, 0, 0); f.clearRect(0, 0, this.fx.width, this.fx.height); }
      this.burstCount = 0; this.launchCount = 0;
      this.userInteracted = false; this.introPlayed = true; this._cancelIntro();
      this.root.classList.remove('is-awake', 'is-showing');
      this._setStageState('舞台待命 · 等你点亮');
      if (this.ctx) this._paint(performance.now(), 0);
      return true;
    }

    destroy() {
      if (this.destroyed) return;
      this.destroyed = true;
      this._stopLoop();
      this._cancelIntro();
      for (var i = 0; i < this._timers.length; i++) clearTimeout(this._timers[i]);
      for (var j = 0; j < this._listeners.length; j++) {
        var l = this._listeners[j];
        try { l[0].removeEventListener(l[1], l[2], l[3]); } catch (err) {}
      }
      this._listeners.length = 0;
      if (this.io) { try { this.io.disconnect(); } catch (err) {} }
      if (this.ro) { try { this.ro.disconnect(); } catch (err) {} }
      if (this.mq) {
        try {
          if (this.mq.removeEventListener) this.mq.removeEventListener('change', this._onMq);
          else if (this.mq.removeListener) this.mq.removeListener(this._onMq);
        } catch (err) {}
      }
      if (this._resizeRaf) { try { cancelAnimationFrame(this._resizeRaf); } catch (err) {} }
    }
  }

  /* ------------------------------------------------------------------ boot */
  function boot() {
    var root = document.querySelector('[data-atelier]');
    if (!root || root.getAttribute('data-atelier-bound') === '1') return;
    if (window.LumenAtelier && window.LumenAtelier.__fireworksAtelier) return;
    root.setAttribute('data-atelier-bound', '1');
    var atelier = new Atelier(root);

    var api = {
      __fireworksAtelier: true,
      version: '1.0.0',
      instance: atelier,
      shells: SHELLS.slice(),
      palettes: PALETTE_KEYS.slice(),
      texts: TEXTS.slice(),
      showDuration: SHOW_DURATION,
      showCues: SHOW_CUES.length,
      launchAt: function (clientX, clientY, opts) {
        if (!atelier.ctx) return { ok: false, reason: 'unavailable' };
        var rect = atelier.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return { ok: false, reason: 'hidden' };
        return atelier._apiLaunch((clientX - rect.left) / rect.width, (clientY - rect.top) / rect.height, opts);
      },
      launchNormalized: function (nx, ny, opts) { return atelier._apiLaunch(nx, ny, opts); },
      launch: function (nx, ny, opts) { return atelier._apiLaunch(nx, ny, opts); },
      burstAt: function (clientX, clientY, opts) {
        if (!atelier.ctx) return { ok: false, reason: 'unavailable' };
        var rect = atelier.canvas.getBoundingClientRect();
        if (!rect.width || !rect.height) return { ok: false, reason: 'hidden' };
        return atelier._apiBurst((clientX - rect.left) / rect.width, (clientY - rect.top) / rect.height, opts);
      },
      burstNormalized: function (nx, ny, opts) { return atelier._apiBurst(nx, ny, opts); },
      show: function () {
        if (!atelier.ctx) return { ok: false, reason: 'unavailable' };
        if (atelier.show.active) return { ok: false, reason: 'showing' };
        atelier._startShow();
        return { ok: true, duration: SHOW_DURATION, cues: SHOW_CUES.length };
      },
      stop: function () {
        if (!atelier.show.active) return { ok: false, reason: 'idle' };
        atelier._finishShow(false);
        return { ok: true };
      },
      random: function () { return atelier.userRandom(); },
      setShell: function (name) { return atelier._pickShell(name, false); },
      setPalette: function (name) { return atelier._pickPalette(name, false); },
      setText: function (text) { return atelier._pickText(text, false); },
      clear: function () { return atelier.clear(); },
      getState: function () { return atelier.getState(); },
      destroy: function () {
        atelier.destroy();
        try { delete window.LumenAtelier; } catch (err) { window.LumenAtelier = null; }
      }
    };
    window.LumenAtelier = api;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
