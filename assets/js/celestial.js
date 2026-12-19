/*!
 * LUMEN 2027 · Celestial Engine v2.0.0
 * --------------------------------------------------------------------------
 * 1) AuroraField  — full-site native WebGL aurora / gilded nebula backdrop
 *                   (#auroraCanvas.aurora-field, fixed, behind the content).
 *                   Deep ink sky · champagne gold · jade & violet ribbons ·
 *                   volumetric shafts · star dust · vignette. Pointer parallax,
 *                   scroll mood shift, pause when hidden/out of view, CSS
 *                   gradient fallback when WebGL is unavailable.
 * 2) HeroOrbit    — Canvas 2D armillary orbit instrument for the hero "2027"
 *                   (#heroOrbit.hero__orbit-canvas, inside .hero__stage).
 *                   Depth-graded elliptical orbits, graduated ticks, golden
 *                   dust streams, satellites, flares and light sweeps.
 *
 * No dependencies, no network. Palette is read from style.css custom props.
 * Auto-initialises. API: window.LumenCelestial = {
 *   initAurora, initOrbit, pause, resume, getState
 * }
 * --------------------------------------------------------------------------
 */
(function (window, document) {
  'use strict';

  if (window.LumenCelestial && window.LumenCelestial.__lumenCelestial) return;

  var VERSION = '2.0.0';
  var TAU = Math.PI * 2;
  var root = document.documentElement;

  /* ====================================================================== *
   * Shared helpers
   * ====================================================================== */
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function nowMs() {
    if (window.performance && window.performance.now) return window.performance.now();
    return Date.now();
  }

  var reduceQuery = null;
  try { reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null; } catch (e) { reduceQuery = null; }
  function prefersReduced() { return !!(reduceQuery && reduceQuery.matches); }
  function onReduceChange(handler) {
    if (!reduceQuery) return;
    try {
      if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', handler);
      else if (reduceQuery.addListener) reduceQuery.addListener(handler);
    } catch (e) {}
  }
  function isCoarse() {
    try { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { return false; }
  }
  function isSmallScreen() {
    var w = window.innerWidth || 0;
    var h = window.innerHeight || 0;
    return isCoarse() || Math.min(w, h) < 600;
  }

  var PALETTE_FALLBACK = {
    ink: [6, 8, 18],
    gold: [236, 201, 141],
    goldLight: [251, 231, 189],
    jade: [140, 233, 214],
    violet: [180, 173, 255],
    ivory: [248, 241, 228]
  };

  function parseColor(value, fallback) {
    if (!value) return fallback.slice();
    value = String(value).trim();
    var m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
    if (m) {
      var h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    }
    m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i.exec(value);
    if (m) return [Math.round(+m[1]), Math.round(+m[2]), Math.round(+m[3])];
    return fallback.slice();
  }

  function readPalette() {
    var out = {};
    var keys = ['ink', 'gold', 'goldLight', 'jade', 'violet', 'ivory'];
    try {
      var cs = window.getComputedStyle(root);
      for (var i = 0; i < keys.length; i++) {
        var key = keys[i];
        var cssName = '--' + key.replace(/[A-Z]/g, function (c) { return '-' + c.toLowerCase(); });
        out[key] = parseColor(cs.getPropertyValue(cssName), PALETTE_FALLBACK[key]);
      }
    } catch (e) {
      for (var k in PALETTE_FALLBACK) out[k] = PALETTE_FALLBACK[k].slice();
    }
    for (var j = 0; j < keys.length; j++) if (!out[keys[j]]) out[keys[j]] = PALETTE_FALLBACK[keys[j]].slice();
    return out;
  }

  /* ====================================================================== *
   * 1. AuroraField — native WebGL full-screen shader
   * ====================================================================== */

  var VERT_SRC = [
    'attribute vec2 aPos;',
    'void main() { gl_Position = vec4(aPos, 0.0, 1.0); }'
  ].join('\n');

  var FRAG_HEAD = [
    '#ifdef GL_FRAGMENT_PRECISION_HIGH',
    'precision highp float;',
    '#else',
    'precision mediump float;',
    '#endif',
    '#define OCTAVES __OCTAVES__'
  ].join('\n');

  var FRAG_BODY = [
    'uniform vec2 uRes;',
    'uniform float uTime;',
    'uniform float uScroll;',
    'uniform vec2 uPointer;',
    'uniform float uIntro;',
    'uniform vec3 uGold;',
    'uniform vec3 uJade;',
    'uniform vec3 uViolet;',
    'uniform vec3 uIvory;',
    'uniform vec3 uInk;',
    '',
    'float sq(float x) { return x * x; }',
    '',
    'float hash21(vec2 p) {',
    '  p = fract(p * vec2(127.1, 311.7));',
    '  p += dot(p, p + 34.23);',
    '  return fract(p.x * p.y);',
    '}',
    '',
    'float vnoise(vec2 p) {',
    '  vec2 i = floor(p);',
    '  vec2 f = fract(p);',
    '  f = f * f * (3.0 - 2.0 * f);',
    '  float a = hash21(i);',
    '  float b = hash21(i + vec2(1.0, 0.0));',
    '  float c = hash21(i + vec2(0.0, 1.0));',
    '  float d = hash21(i + vec2(1.0, 1.0));',
    '  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);',
    '}',
    '',
    'float fbm(vec2 p) {',
    '  float v = 0.0;',
    '  float a = 0.5;',
    '  mat2 R = mat2(0.8, 0.6, -0.6, 0.8);',
    '  for (int i = 0; i < OCTAVES; i++) {',
    '    v += a * vnoise(p);',
    '    p = R * p * 2.03 + 7.3;',
    '    a *= 0.5;',
    '  }',
    '  return v * 1.05;',
    '}',
    '',
    '// Luminous curtain: a wavy line of light with striated rays.',
    'float auroraBand(vec2 p, float t, float y0, float slope, float wave, float freq, float phase, float thick, float fadeIn, float fadeOut) {',
    '  float x = p.x + 0.045 * sin(t * 0.06 + phase);',
    '  float yLine = y0 + slope * x + wave * sin(x * freq + phase + t * 0.09) + wave * 0.34 * sin(x * freq * 2.27 - t * 0.13 + phase * 1.9);',
    '  float d = p.y - yLine;',
    '  float band = exp(-d * d / (thick * thick));',
    '  float core = exp(-d * d / (thick * thick * 0.15));',
    '  float u = x * 5.6 + phase * 2.4 + t * 0.035;',
    '  float rays = fbm(vec2(u, phase * 3.0 + t * 0.014));',
    '  float fine = vnoise(vec2(u * 2.9 + 1.7, phase * 5.0 - t * 0.024));',
    '  rays = smoothstep(0.24, 0.78, rays * 0.74 + fine * 0.26);',
    '  float fade = smoothstep(fadeIn, fadeIn + 0.30, p.x) * (1.0 - smoothstep(fadeOut - 0.30, fadeOut, p.x));',
    '  return (band * (0.28 + 1.05 * rays) + core * 0.52 * (0.32 + 0.68 * rays)) * fade;',
    '}',
    '',
    '// Sparse twinkling stars on a hashed grid.',
    'float starLayer(vec2 p, float scale, float seed, float t, float cutoff) {',
    '  vec2 gp = p * scale + seed;',
    '  vec2 id = floor(gp);',
    '  vec2 f = fract(gp) - 0.5;',
    '  float h = hash21(id + seed);',
    '  if (h < cutoff) return 0.0;',
    '  vec2 off = (vec2(hash21(id + 1.7), hash21(id + 3.9)) - 0.5) * 0.8;',
    '  float d = length(f - off);',
    '  float size = mix(0.022, 0.075, hash21(id + 5.5));',
    '  float core = max(0.0, 1.0 - d / size);',
    '  float tw = 0.62 + 0.38 * sin(t * (0.45 + h * 1.3) + h * 71.0);',
    '  return core * core * tw * (0.3 + 0.7 * hash21(id + 9.1));',
    '}',
    '',
    'void main() {',
    '  vec2 uv = gl_FragCoord.xy / uRes;',
    '  float aspect = uRes.x / uRes.y;',
    '  vec2 p = vec2((uv.x - 0.5) * aspect, 0.5 - uv.y);  // y: +0.5 top -> -0.5 bottom',
    '  vec2 pp = p + uPointer * vec2(0.030, 0.020);',
    '  float t = uTime;',
    '',
    '  // ---- deep ink sky ---------------------------------------------------',
    '  vec3 col = mix(vec3(0.024, 0.036, 0.080), vec3(0.013, 0.017, 0.037), smoothstep(0.0, 1.0, uv.y));',
    '  col += vec3(0.008, 0.014, 0.034) * exp(-sq((uv.y - 0.24) / 0.30));',
    '',
    '  // ---- atmosphere pools -----------------------------------------------',
    '  float dV = length((uv - vec2(0.84, 0.09)) * vec2(aspect * 0.62, 1.0));',
    '  col += uViolet * 0.040 * exp(-dV * dV * 3.0);',
    '  float dJ = length((uv - vec2(0.06, 0.27)) * vec2(aspect * 0.60, 1.0));',
    '  col += uJade * 0.020 * exp(-dJ * dJ * 3.6);',
    '  float dG = length((uv - vec2(0.50, 0.29)) * vec2(aspect * 0.42, 0.92));',
    '  col += uGold * 0.048 * exp(-dG * dG * 4.2);',
    '  float dB = length((uv - vec2(0.18, 0.86)) * vec2(aspect * 0.62, 1.0));',
    '  col += vec3(0.09, 0.09, 0.28) * 0.046 * exp(-dB * dB * 3.2);',
    '  float dW = length((uv - vec2(0.88, 0.80)) * vec2(aspect * 0.60, 1.0));',
    '  col += vec3(0.30, 0.17, 0.07) * 0.046 * exp(-dW * dW * 4.0);',
    '',
    '  // ---- gilded nebula: slowly drifting domain-warped cloud field -------',
    '  vec2 flow = vec2(t * 0.0070, -t * 0.0042);',
    '  vec2 q = vec2(fbm(pp * 1.55 + flow + 1.7), fbm(pp * 1.55 - flow + vec2(5.2, 1.3)));',
    '  vec2 r = vec2(',
    '    fbm(pp * 1.9 + 2.2 * q + vec2(1.7, 9.2) + flow * 1.5),',
    '    fbm(pp * 1.9 + 2.2 * q + vec2(8.3, 2.8) - flow)',
    '  );',
    '  float cloud = fbm(pp * 1.75 + 2.35 * r + vec2(3.1, 4.4));',
    '  float wisp = smoothstep(0.43, 0.84, cloud);',
    '  float ember = smoothstep(0.56, 0.92, cloud);',
    '  float gBand = exp(-sq((pp.y - (0.215 - 0.30 * pp.x + 0.045 * sin(pp.x * 3.0 + 0.6))) / 0.185));',
    '  vec3 nebula = mix(uViolet, uGold, smoothstep(0.40, 0.72, q.y + 0.30 * gBand));',
    '  col += nebula * wisp * (0.018 + 0.060 * gBand);',
    '  col += mix(uGold, uIvory, 0.35) * ember * gBand * 0.062;',
    '  col += vec3(0.060, 0.085, 0.190) * wisp * 0.11;',
    '',
    '  // ---- aurora curtains ------------------------------------------------',
    '  float a1 = auroraBand(pp, t, 0.235, -0.205, 0.085, 3.0, 0.55, 0.082, -0.98, 0.80);',
    '  float a1c = auroraBand(pp, t, 0.235, -0.205, 0.085, 3.0, 0.55, 0.027, -0.98, 0.80);',
    '  vec3 jadeSky = mix(uJade, vec3(0.33, 0.62, 0.96), 0.42);',
    '  col += jadeSky * a1 * 0.068;',
    '  col += mix(jadeSky, uIvory, 0.45) * a1c * 0.085;',
    '',
    '  float a2 = auroraBand(pp, t, 0.30, 0.235, 0.065, 2.5, 2.35, 0.095, -0.62, 1.02);',
    '  col += mix(uViolet, vec3(0.50, 0.45, 1.0), 0.35) * a2 * 0.072;',
    '',
    '  float a3 = auroraBand(pp, t, -0.30, -0.05, 0.038, 2.2, 4.15, 0.065, -0.98, 0.98);',
    '  col += uGold * a3 * 0.055;',
    '',
    '  // ---- faint volumetric shafts from a zenith light --------------------',
    '  vec2 lp = vec2(0.06, 0.64);',
    '  vec2 dv = pp - lp;',
    '  float ldist = length(dv);',
    '  float ang = atan(dv.x, -dv.y);',
    '  float sh = fbm(vec2(ang * 4.2 + 2.0, 3.1 + t * 0.016)) * fbm(vec2(ang * 9.5 + 5.7, 1.3 - t * 0.011));',
    '  sh = smoothstep(0.16, 0.52, sh);',
    '  float shFade = exp(-ldist * ldist * 2.4) * (0.55 + 0.45 * sin(ang * 2.0 + 0.4));',
    '  shFade = max(shFade, 0.0);',
    '  col += mix(uJade, uViolet, smoothstep(-0.35, 0.35, pp.x)) * sh * shFade * 0.058;',
    '',
    '  // ---- golden dust band + stars --------------------------------------',
    '  float mBand = exp(-sq((pp.y - (0.165 - 0.29 * pp.x)) / 0.17));',
    '  float mCloud = fbm(pp * 3.0 + vec2(1.3, 7.7) + r * 0.8);',
    '  col += uGold * mBand * smoothstep(0.42, 0.80, mCloud) * 0.040;',
    '',
    '  float s1 = starLayer(pp, 62.0, 3.0, t, 0.925);',
    '  float s2 = starLayer(pp, 30.0, 17.0, t, 0.958);',
    '  float s3 = starLayer(pp, 116.0, 29.0, t, 0.86);',
    '  col += uIvory * s1 * 0.32 * (0.35 + 0.8 * mBand);',
    '  col += uIvory * s2 * 0.62 * (0.40 + 0.9 * mBand);',
    '  col += mix(uGold, uIvory, 0.55) * s3 * 0.20 * (0.4 + 0.7 * mBand);',
    '',
    '  // ---- scroll mood: a little cooler & dimmer deeper in the page -------',
    '  col *= mix(vec3(1.0), vec3(0.86, 0.94, 1.12), uScroll * 0.65);',
    '  col *= 1.0 - 0.08 * uScroll;',
    '',
    '  // ---- vignette keeps the edges in ink -------------------------------',
    '  vec2 vc = (uv - 0.5) * vec2(1.06, 1.14);',
    '  float vig = 1.0 - smoothstep(0.26, 0.86, length(vc));',
    '  col *= mix(0.36, 1.0, vig);',
    '  col *= mix(0.86, 1.0, smoothstep(0.0, 0.10, uv.y));',
    '  col *= mix(0.90, 1.0, smoothstep(0.0, 0.14, 1.0 - uv.y));',
    '',
    '  // ---- intro veil, dither, output ------------------------------------',
    '  col = mix(uInk, col, uIntro);',
    '  col += (hash21(gl_FragCoord.xy + floor(t * 24.0)) - 0.5) * 0.012;',
    '  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);',
    '}'
  ].join('\n');

  function createAurora(canvas) {
    var state = {
      mode: 'webgl', running: false, reduced: prefersReduced(), manualPaused: false,
      hidden: !!document.hidden, intersecting: true, contextLost: false,
      time: 0, last: 0, introStart: 0, frames: 0,
      width: 0, height: 0, dpr: 1, octaves: 4,
      scroll: 0, pointerX: 0, pointerY: 0, adaptCount: 0,
      fallback: false, error: null
    };
    var gl = null;
    var program = null;
    var loc = {};
    var buffer = null;
    var raf = 0;
    var resizeQueued = false;
    var staticQueued = false;
    var scrollTarget = 0, scrollSmooth = 0;
    var pointerTargetX = 0, pointerTargetY = 0, pointerX = 0, pointerY = 0;
    var mobile = isSmallScreen();
    var minFrameMs = mobile ? 24 : 0;
    var qualityLow = mobile;
    var maxDpr = mobile ? 1.5 : 2;
    var pixelBudget = mobile ? 900000 : 2600000;
    var perfElapsed = 0, perfFrames = 0;
    var palette = readPalette();
    var staticTime = 46.0;

    function enableFallback(reason) {
      if (state.mode === 'fallback') return;
      state.mode = 'fallback';
      state.fallback = true;
      state.error = reason || 'unavailable';
      state.running = false;
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      try {
        canvas.classList.add('is-fallback');
        canvas.classList.remove('is-live');
        root.classList.add('celestial-fallback');
      } catch (e) {}
    }

    function compileShader(type, src) {
      var sh = gl.createShader(type);
      if (!sh) throw new Error('celestial: cannot create shader');
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        var log = gl.getShaderInfoLog(sh) || 'unknown shader error';
        gl.deleteShader(sh);
        throw new Error('celestial: ' + log);
      }
      return sh;
    }

    function buildProgram(useLow) {
      var head = FRAG_HEAD.replace('__OCTAVES__', useLow ? '3' : '4');
      var vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
      var fs = compileShader(gl.FRAGMENT_SHADER, head + '\n' + FRAG_BODY);
      var prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.bindAttribLocation(prog, 0, 'aPos');
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        var log = gl.getProgramInfoLog(prog) || 'unknown link error';
        gl.deleteProgram(prog);
        throw new Error('celestial: ' + log);
      }
      return prog;
    }

    function buildResources() {
      var prog = null;
      try {
        prog = buildProgram(qualityLow);
      } catch (err) {
        if (!qualityLow) {
          qualityLow = true;
          state.error = null;
          try { prog = buildProgram(true); }
          catch (err2) { state.error = err2 && err2.message ? err2.message : String(err2); enableFallback(state.error); return false; }
        } else {
          state.error = err && err.message ? err.message : String(err);
          enableFallback(state.error);
          return false;
        }
      }
      if (program && program !== prog) { try { gl.deleteProgram(program); } catch (e) {} }
      program = prog;
      state.octaves = qualityLow ? 3 : 4;

      loc = {};
      var names = ['uRes', 'uTime', 'uScroll', 'uPointer', 'uIntro', 'uGold', 'uJade', 'uViolet', 'uIvory', 'uInk'];
      for (var i = 0; i < names.length; i++) loc[names[i]] = gl.getUniformLocation(program, names[i]);

      if (buffer) { try { gl.deleteBuffer(buffer); } catch (e) {} }
      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.useProgram(program);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.DITHER);
      return true;
    }

    function initGl() {
      var attrs = {
        alpha: false, antialias: false, depth: false, stencil: false,
        premultipliedAlpha: false, preserveDrawingBuffer: false,
        powerPreference: 'low-power', failIfMajorPerformanceCaveat: false
      };
      try {
        gl = canvas.getContext('webgl', attrs) || canvas.getContext('experimental-webgl', attrs);
      } catch (e) { gl = null; }
      if (!gl) { enableFallback('no-webgl'); return false; }
      canvas.addEventListener('webglcontextlost', onContextLost, false);
      canvas.addEventListener('webglcontextrestored', onContextRestored, false);
      return buildResources();
    }

    function onContextLost(event) {
      if (event && event.preventDefault) event.preventDefault();
      state.contextLost = true;
      // The old GL objects die with the context — drop the handles so a later
      // restore never calls delete* on stale objects (avoids INVALID_OPERATION).
      program = null;
      buffer = null;
      stop();
    }
    function onContextRestored() {
      state.contextLost = false;
      try {
        if (buildResources()) { resize(); sync(); }
        else enableFallback('context-restore-failed');
      } catch (e) { enableFallback('context-restore-failed'); }
    }

    function resize() {
      var w = Math.max(1, canvas.clientWidth || window.innerWidth || 1);
      var h = Math.max(1, canvas.clientHeight || window.innerHeight || 1);
      var baseDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      var budget = pixelBudget * (state.adaptCount ? Math.pow(0.72, state.adaptCount) : 1);
      var scale = Math.min(1, Math.sqrt(budget / Math.max(1, w * h * baseDpr * baseDpr)));
      var dpr = baseDpr * scale;
      var pw = Math.max(2, Math.round(w * dpr));
      var ph = Math.max(2, Math.round(h * dpr));
      state.width = w; state.height = h; state.dpr = dpr;
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      if (gl && program) {
        try { gl.viewport(0, 0, pw, ph); } catch (e) {}
      }
      if (state.mode === 'webgl' && !state.contextLost) {
        if (state.reduced) paintStatic();
        else if (!state.running && state.introStart) paintStatic();
      }
    }

    function updateScrollTarget() {
      var doc = document.documentElement;
      var top = window.pageYOffset || doc.scrollTop || document.body.scrollTop || 0;
      var max = Math.max(1, (doc.scrollHeight || 0) - (window.innerHeight || 0));
      scrollTarget = clamp(top / max, 0, 1);
      state.scroll = scrollTarget;
    }

    function drawFrame(tSec, intro, scroll, px, py) {
      if (!gl || !program || state.contextLost) return;
      if (gl.isContextLost && gl.isContextLost()) return;
      gl.useProgram(program);
      gl.uniform2f(loc.uRes, canvas.width, canvas.height);
      gl.uniform1f(loc.uTime, tSec);
      gl.uniform1f(loc.uScroll, scroll);
      gl.uniform2f(loc.uPointer, px, py);
      gl.uniform1f(loc.uIntro, intro);
      gl.uniform3f(loc.uGold, palette.gold[0] / 255, palette.gold[1] / 255, palette.gold[2] / 255);
      gl.uniform3f(loc.uJade, palette.jade[0] / 255, palette.jade[1] / 255, palette.jade[2] / 255);
      gl.uniform3f(loc.uViolet, palette.violet[0] / 255, palette.violet[1] / 255, palette.violet[2] / 255);
      gl.uniform3f(loc.uIvory, palette.ivory[0] / 255, palette.ivory[1] / 255, palette.ivory[2] / 255);
      gl.uniform3f(loc.uInk, palette.ink[0] / 255, palette.ink[1] / 255, palette.ink[2] / 255);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      state.frames++;
      if (!canvas.classList.contains('is-live')) canvas.classList.add('is-live');
    }

    function paintStatic() {
      if (state.mode !== 'webgl' || !gl || !program || state.contextLost) return;
      scrollSmooth = scrollTarget;
      pointerX = 0; pointerY = 0;
      drawFrame(staticTime, 1.0, scrollSmooth, 0, 0);
    }

    function frame(now) {
      if (!state.running) return;
      raf = window.requestAnimationFrame(frame);
      if (state.last && now - state.last < minFrameMs) return;
      var raw = state.last ? (now - state.last) / 1000 : 0;
      state.last = now;
      var dt = clamp(raw, 0.0001, 0.05);
      if (!state.introStart) state.introStart = now - 16;
      state.time += dt;
      scrollSmooth += (scrollTarget - scrollSmooth) * Math.min(1, dt * 2.6);
      pointerX += (pointerTargetX - pointerX) * Math.min(1, dt * 2.2);
      pointerY += (pointerTargetY - pointerY) * Math.min(1, dt * 2.2);
      state.scroll = scrollSmooth;
      state.pointerX = pointerX;
      state.pointerY = pointerY;
      var intro = clamp((now - state.introStart) / 2200, 0, 1);
      intro = intro * intro * (3 - 2 * intro);
      drawFrame(state.time, intro, scrollSmooth, pointerX, pointerY);

      // Adaptive resolution: step down once or twice if the GPU cannot keep up.
      // Ignores start-up jank and single huge hitches; sustained slowness counts
      // (including very slow devices, capped per-frame so one hitch can't skew it).
      if (state.frames > 45 && (now - state.introStart) > 2500 && raw > 0 && raw < 0.25) {
        perfElapsed += Math.min(raw, 0.12) * 1000;
        perfFrames++;
        if (perfFrames >= 24) {
          var avg = perfElapsed / perfFrames;
          perfElapsed = 0; perfFrames = 0;
          if (avg > (mobile ? 48 : 36) && state.adaptCount < 2) {
            state.adaptCount++;
            resize();
          }
        }
      }
    }

    function shouldRun() {
      return state.mode === 'webgl' && !state.reduced && !state.contextLost &&
        !state.manualPaused && !state.hidden && state.intersecting;
    }
    function start() {
      if (state.running || !shouldRun()) return;
      state.running = true;
      state.last = 0;
      perfElapsed = 0; perfFrames = 0;
      raf = window.requestAnimationFrame(frame);
    }
    function stop() {
      state.running = false;
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      state.last = 0;
    }
    function sync() {
      if (shouldRun()) start(); else stop();
      if (state.reduced && state.mode === 'webgl') paintStatic();
    }

    function scheduleResize() {
      if (resizeQueued) return;
      resizeQueued = true;
      window.requestAnimationFrame(function () {
        resizeQueued = false;
        resize();
      });
    }
    function scheduleStatic() {
      if (staticQueued) return;
      staticQueued = true;
      window.requestAnimationFrame(function () {
        staticQueued = false;
        if (state.reduced) paintStatic();
      });
    }

    function onScroll() {
      updateScrollTarget();
      if (state.reduced) scheduleStatic();
    }
    function onPointerMove(e) {
      if (state.reduced) return;
      if (e && e.pointerType === 'touch') return;
      var w = window.innerWidth || 1, h = window.innerHeight || 1;
      pointerTargetX = clamp((e.clientX / w - 0.5) * 2, -1, 1);
      pointerTargetY = clamp((e.clientY / h - 0.5) * 2, -1, 1);
    }
    function resetPointer() { pointerTargetX = 0; pointerTargetY = 0; }
    function onVisibility() {
      state.hidden = !!document.hidden;
      sync();
      if (state.reduced && !state.hidden) paintStatic();
    }
    function onReduce() {
      state.reduced = prefersReduced();
      if (state.reduced) { stop(); scrollSmooth = scrollTarget; paintStatic(); }
      else sync();
    }
    function onPageHide() { stop(); }
    function onPageShow() { state.hidden = !!document.hidden; sync(); }

    var io = null;

    try {
      if (!initGl()) {
        // CSS fallback is already in place; still wire pause/resume semantics.
      } else {
        state.time = staticTime;
        updateScrollTarget();
        scrollSmooth = scrollTarget;
        resize();
      }
    } catch (e) {
      enableFallback(e && e.message ? e.message : 'init-error');
    }

    if (state.mode === 'webgl') {
      window.addEventListener('resize', scheduleResize, { passive: true });
      window.addEventListener('orientationchange', scheduleResize, { passive: true });
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('blur', resetPointer);
      document.addEventListener('visibilitychange', onVisibility);
      window.addEventListener('pagehide', onPageHide);
      window.addEventListener('pageshow', onPageShow);
      onReduceChange(onReduce);
      if ('IntersectionObserver' in window) {
        try {
          io = new IntersectionObserver(function (entries) {
            for (var i = 0; i < entries.length; i++) {
              if (entries[i].target === canvas) state.intersecting = entries[i].isIntersecting;
            }
            sync();
          }, { threshold: 0 });
          io.observe(canvas);
        } catch (e) { io = null; }
      }
      sync();
    }

    return {
      state: state,
      setManualPaused: function (paused) {
        state.manualPaused = !!paused;
        if (paused) stop(); else sync();
      },
      paintStatic: paintStatic,
      resize: resize
    };
  }

  /* ====================================================================== *
   * 2. HeroOrbit — Canvas 2D armillary instrument
   * ====================================================================== */
  function createOrbit(canvas) {
    var ctx = null;
    try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
    if (!ctx) return null;

    var state = {
      mode: '2d', running: false, reduced: prefersReduced(), manualPaused: false,
      hidden: !!document.hidden, intersecting: true,
      width: 0, height: 0, dpr: 1, frames: 0, time: 18.6
    };
    var mobile = isSmallScreen();
    var sizeScale = 1;
    var raf = 0;
    var pointer = { tx: 0, ty: 0, x: 0, y: 0 };
    var pal = readPalette();
    var resizeQueued = false;

    function rad(deg) { return deg * Math.PI / 180; }
    function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }
    function mixColor(a, b, t) {
      t = clamp(t, 0, 1);
      return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
    }

    /* ---- palettes & pre-rendered glow sprites ---- */
    var dustColors = {
      gold: pal.gold, goldLight: pal.goldLight, ivory: pal.ivory, jade: pal.jade, violet: pal.violet
    };
    var sprites = {};
    function makeGlow(c) {
      var s = 64;
      var cv = document.createElement('canvas');
      cv.width = s; cv.height = s;
      var g = cv.getContext('2d');
      var grd = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      grd.addColorStop(0, rgba(c, 0.95));
      grd.addColorStop(0.20, rgba(c, 0.55));
      grd.addColorStop(0.48, rgba(c, 0.16));
      grd.addColorStop(0.78, rgba(c, 0.035));
      grd.addColorStop(1, rgba(c, 0));
      g.fillStyle = grd;
      g.fillRect(0, 0, s, s);
      return cv;
    }
    try {
      sprites.gold = makeGlow(pal.gold);
      sprites.goldLight = makeGlow(pal.goldLight);
      sprites.ivory = makeGlow(pal.ivory);
      sprites.jade = makeGlow(pal.jade);
      sprites.violet = makeGlow(pal.violet);
    } catch (e) { return null; }

    /* ---- the armillary: five orbital rings ---- */
    var RINGS = [
      { rx: 0.410, ry: 0.235, rot: rad(-15), phase: 0.4, sway: 0.030, wobX: 0.004, wobY: 0.006, breathe: 0.040,
        width: 1.15, alpha: 0.62, back: [148, 162, 214], front: pal.gold, dustKey: 'gold', dust: 34, stream: 2, streamSpeed: 0.120, ticks: 0 },
      { rx: 0.330, ry: 0.285, rot: rad(17), phase: 2.1, sway: 0.035, wobX: 0.005, wobY: 0.006, breathe: 0.035,
        width: 1.00, alpha: 0.46, back: [140, 152, 206], front: pal.ivory, dustKey: 'ivory', dust: 24, stream: 1, streamSpeed: 0.100, ticks: 0 },
      { rx: 0.240, ry: 0.275, rot: rad(-26), phase: 4.3, sway: 0.035, wobX: 0.003, wobY: 0.005, breathe: 0.030,
        width: 1.05, alpha: 0.58, back: [150, 156, 194], front: pal.goldLight, dustKey: 'goldLight', dust: 18, stream: 1, streamSpeed: 0.085, ticks: 56 },
      { rx: 0.485, ry: 0.068, rot: rad(4), phase: 1.2, sway: 0.045, wobX: 0.004, wobY: 0.008, breathe: 0.050,
        width: 0.95, alpha: 0.40, back: [116, 168, 192], front: pal.jade, dustKey: 'jade', dust: 44, stream: 2, streamSpeed: 0.150, ticks: 0 },
      { rx: 0.190, ry: 0.250, rot: rad(32), phase: 5.4, sway: 0.040, wobX: 0.005, wobY: 0.007, breathe: 0.035,
        width: 0.90, alpha: 0.36, back: [140, 136, 202], front: pal.violet, dustKey: 'violet', dust: 14, stream: 1, streamSpeed: 0.115, ticks: 0 }
    ];

    function makeRng(seed) {
      var a = seed >>> 0;
      return function () {
        a |= 0; a = (a + 0x6D2B79F5) | 0;
        var t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    /* ---- seed dust & golden streams ---- */
    for (var ri = 0; ri < RINGS.length; ri++) {
      (function (ring, index) {
        var rng = makeRng(1009 + index * 7919);
        var list = [];
        var count = Math.round(ring.dust * (mobile ? 0.55 : 1));
        var i;
        for (i = 0; i < count; i++) {
          list.push({
            phi: rng() * TAU,
            speed: (0.020 + rng() * 0.050) * (rng() < 0.18 ? -1 : 1),
            size: 0.55 + Math.pow(rng(), 2.2) * 1.7,
            alpha: 0.30 + rng() * 0.55,
            tw: 0.35 + rng() * 1.3,
            phase: rng() * TAU,
            core: false,
            stream: false
          });
        }
        var tcount = mobile ? 11 : 18;
        for (var s = 0; s < ring.stream; s++) {
          var head = rng() * TAU;
          var spd = ring.streamSpeed * (0.85 + rng() * 0.3);
          for (var k = 0; k < tcount; k++) {
            var f = k / (tcount - 1);
            list.push({
              phi: head - k * 0.026,
              speed: spd,
              size: (1.85 - f * 1.25) * (0.8 + rng() * 0.4),
              alpha: (0.92 - f * 0.82) * (0.8 + rng() * 0.25),
              tw: 0.55 + rng() * 0.8,
              phase: rng() * TAU,
              core: k < tcount * 0.4,
              stream: true
            });
          }
        }
        ring.dustList = list;
      })(RINGS[ri], ri);
    }

    /* ---- satellites & star flares ---- */
    var SATELLITES = [
      { ring: 0, phi: 0.70, speed: 0.20, size: 4.0, key: 'goldLight', halo: true },
      { ring: 2, phi: 3.55, speed: -0.16, size: 2.5, key: 'jade', halo: false },
      { ring: 3, phi: 5.15, speed: 0.15, size: 2.7, key: 'gold', halo: false },
      { ring: 4, phi: 1.85, speed: 0.24, size: 2.1, key: 'violet', halo: false },
      { ring: 1, phi: 4.65, speed: -0.13, size: 2.2, key: 'ivory', halo: false }
    ];
    var SWEEPS = [
      { ring: 0, head: 1.3, speed: 0.17, span: 0.55, key: 'goldLight', intensity: 0.85 },
      { ring: 3, head: 4.6, speed: -0.11, span: 0.50, key: 'jade', intensity: 0.55 }
    ];
    var SPARKS = [
      { ring: 0, phi: 0.0, R: 7.4, key: 'goldLight', phase: 0.4, rate: 0.85 },
      { ring: 1, phi: 0.55, R: 5.2, key: 'ivory', phase: 2.1, rate: 1.05 },
      { ring: 2, phi: 2.74, R: 4.6, key: 'goldLight', phase: 4.0, rate: 0.72 },
      { ring: 3, phi: 3.60, R: 4.8, key: 'jade', phase: 1.25, rate: 0.90 },
      { ring: 4, phi: 5.25, R: 4.2, key: 'violet', phase: 3.2, rate: 0.80 },
      { ring: 0, phi: 2.80, R: 5.6, key: 'gold', phase: 5.4, rate: 0.65 }
    ];

    /* ---- geometry ---- */
    function ringGeometry(ring, t, px, py) {
      var W = state.width, H = state.height;
      var sway = Math.sin(t * 0.095 + ring.phase) * ring.sway + px * (0.022 + ring.sway * 0.06);
      var breath = Math.sin(t * 0.082 + ring.phase * 1.7) * ring.breathe + py * 0.028;
      var rx = W * ring.rx;
      var ry = H * ring.ry * (1 + breath);
      var rot = ring.rot + sway;
      var cx = W * 0.5 + Math.sin(t * 0.060 + ring.phase * 2.1) * W * ring.wobX + px * W * 0.006;
      var cy = H * 0.5 + Math.cos(t * 0.052 + ring.phase * 1.3) * H * ring.wobY + py * H * 0.012;
      return { rx: rx, ry: ry, rot: rot, cos: Math.cos(rot), sin: Math.sin(rot), cx: cx, cy: cy };
    }
    function arcPoint(g, phi) {
      var c = Math.cos(phi), sn = Math.sin(phi);
      var ex = g.rx * c, ey = g.ry * sn;
      return { x: g.cx + ex * g.cos - ey * g.sin, y: g.cy + ex * g.sin + ey * g.cos, depth: 0.5 + 0.5 * sn };
    }
    function strokeArc(g, a0, a1, color, alpha, width) {
      var p0 = arcPoint(g, a0), p1 = arcPoint(g, a1);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = width;
      ctx.stroke();
    }

    function drawTicks(ring, g) {
      var n = ring.ticks;
      var majorEvery = Math.max(2, Math.round(n / 12));
      var lenBase = state.height * 0.0165;
      for (var k = 0; k < n; k++) {
        var ang = k / n * TAU;
        var dep = 0.5 + 0.5 * Math.sin(ang);
        var major = (k % majorEvery === 0);
        var ex = g.rx * Math.cos(ang), ey = g.ry * Math.sin(ang);
        var tx = g.cx + ex * g.cos - ey * g.sin;
        var ty = g.cy + ex * g.sin + ey * g.cos;
        var nx = Math.cos(ang) / Math.max(1, g.rx), ny = Math.sin(ang) / Math.max(1, g.ry);
        var nl = Math.sqrt(nx * nx + ny * ny) || 1;
        nx /= nl; ny /= nl;
        var rnx = nx * g.cos - ny * g.sin;
        var rny = nx * g.sin + ny * g.cos;
        var len = lenBase * (major ? 2.0 : 1.0) * (0.8 + 0.3 * dep);
        var tc = mixColor(ring.back, ring.front, smoothstep(0.12, 0.88, dep));
        var ta = ring.alpha * (0.10 + 0.90 * Math.pow(dep, 1.5)) * (major ? 0.95 : 0.50);
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + rnx * len, ty + rny * len);
        ctx.strokeStyle = rgba(tc, ta);
        ctx.lineWidth = Math.max(0.7, (major ? 1.2 : 0.85) * sizeScale);
        ctx.stroke();
      }
    }

    function drawSweep(sw, g, t) {
      var head = sw.head + t * sw.speed;
      var steps = mobile ? 10 : 16;
      for (var k = 0; k < steps; k++) {
        var f0 = k / steps, f1 = (k + 1) / steps;
        var a0 = head - sw.span * (1 - f0);
        var a1 = head - sw.span * (1 - f1) + 0.004;
        var dep = 0.5 + 0.5 * Math.sin((a0 + a1) * 0.5);
        var al = sw.intensity * Math.pow(f0, 2.2) * (0.20 + 0.80 * dep);
        strokeArc(g, a0, a1, pal[sw.key] || pal.gold, al, Math.max(0.7, (0.8 + f0 * 1.2) * sizeScale));
      }
      var hp = arcPoint(g, head);
      var gs = 46 * sizeScale;
      ctx.globalAlpha = clamp(sw.intensity * 0.85, 0, 1);
      ctx.drawImage(sprites[sw.key] || sprites.gold, hp.x - gs * 0.5, hp.y - gs * 0.5, gs, gs);
      ctx.globalAlpha = 1;
      ctx.fillStyle = rgba(pal.ivory, 0.85 * sw.intensity);
      ctx.beginPath();
      ctx.arc(hp.x, hp.y, Math.max(0.8, 1.3 * sizeScale), 0, TAU);
      ctx.fill();
    }

    function drawSatellite(p, sat) {
      var col = pal[sat.key] || pal.gold;
      var dep = p.depth;
      var al = 0.25 + 0.75 * Math.pow(dep, 1.2);
      var r = Math.max(1.4, sat.size * sizeScale * (0.72 + 0.32 * dep));
      var gs = r * 12;
      ctx.globalAlpha = al;
      ctx.drawImage(sprites[sat.key] || sprites.gold, p.x - gs * 0.5, p.y - gs * 0.5, gs, gs);
      var body = ctx.createRadialGradient(p.x - r * 0.32, p.y - r * 0.36, r * 0.06, p.x, p.y, r);
      body.addColorStop(0, rgba(pal.ivory, 1));
      body.addColorStop(0.42, rgba(mixColor(col, pal.ivory, 0.45), 1));
      body.addColorStop(1, rgba(mixColor(col, [46, 34, 22], 0.35), 1));
      ctx.globalAlpha = al;
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, TAU);
      ctx.fill();
      if (sat.halo) {
        ctx.strokeStyle = rgba(pal.gold, 0.62 * al);
        ctx.lineWidth = Math.max(0.75, 0.95 * sizeScale);
        ctx.beginPath();
        ctx.ellipse(p.x, p.y, r * 2.5, r * 0.78, -0.42, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    function drawSpike(x, y, R, key, alpha, rot) {
      var col = pal[key] || pal.gold;
      var gs = R * 5.5;
      ctx.globalAlpha = clamp(alpha * 0.75, 0, 1);
      ctx.drawImage(sprites[key] || sprites.gold, x - gs * 0.5, y - gs * 0.5, gs, gs);
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.fillStyle = rgba(mixColor(col, pal.ivory, 0.5), 1);
      ctx.beginPath();
      for (var i = 0; i < 8; i++) {
        var ang = i * Math.PI * 0.25 + rot;
        var rr = (i % 2 === 0) ? R : R * 0.175;
        var xx = x + Math.cos(ang) * rr, yy = y + Math.sin(ang) * rr;
        if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = clamp(alpha * 1.1, 0, 1);
      ctx.fillStyle = rgba(pal.ivory, 1);
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0.5, R * 0.16), 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    function draw(t, px, py) {
      var W = state.width, H = state.height;
      if (!W || !H) return;
      var cx = W * 0.5, cy = H * 0.5;
      var s = sizeScale;
      var i, j, ring, g, p, q;

      ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      /* ---- 0. soft light pools ---- */
      var auraR = Math.max(W * 0.44, H * 1.02);
      var aura = ctx.createRadialGradient(cx, cy, 0, cx, cy, auraR);
      aura.addColorStop(0, rgba(pal.gold, 0.13));
      aura.addColorStop(0.26, rgba(pal.gold, 0.065));
      aura.addColorStop(0.50, rgba(pal.violet, 0.035));
      aura.addColorStop(0.78, rgba(pal.violet, 0.012));
      aura.addColorStop(1, rgba(pal.violet, 0));
      ctx.fillStyle = aura;
      ctx.fillRect(0, 0, W, H);

      var ga = ctx.createRadialGradient(W * 0.24, H * 0.32, 0, W * 0.24, H * 0.32, Math.max(W * 0.22, H * 0.52));
      ga.addColorStop(0, rgba(pal.jade, 0.050));
      ga.addColorStop(1, rgba(pal.jade, 0));
      ctx.fillStyle = ga;
      ctx.fillRect(0, 0, W, H);

      var va = ctx.createRadialGradient(W * 0.78, H * 0.42, 0, W * 0.78, H * 0.42, Math.max(W * 0.20, H * 0.50));
      va.addColorStop(0, rgba(pal.violet, 0.055));
      va.addColorStop(1, rgba(pal.violet, 0));
      ctx.fillStyle = va;
      ctx.fillRect(0, 0, W, H);

      // Fade the light-pool fills to zero before the canvas rectangle — the
      // canvas must never read as a box over the aurora. (Rings are drawn
      // afterwards, so they are not affected by this mask.)
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      ctx.translate(cx, cy);
      ctx.scale(W * 0.5, H * 0.5);
      var mask = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      mask.addColorStop(0, 'rgba(0,0,0,1)');
      mask.addColorStop(0.52, 'rgba(0,0,0,1)');
      mask.addColorStop(0.80, 'rgba(0,0,0,0.52)');
      mask.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mask;
      ctx.fillRect(-1.02, -1.02, 2.04, 2.04);
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';

      /* ---- 1. ring geometry ---- */
      var geoms = [];
      for (i = 0; i < RINGS.length; i++) geoms.push(ringGeometry(RINGS[i], t, px, py));

      /* ---- 2. celestial equator beam ---- */
      var hy = cy + H * 0.012;
      var hg = ctx.createLinearGradient(W * 0.07, 0, W * 0.93, 0);
      hg.addColorStop(0, rgba(pal.gold, 0));
      hg.addColorStop(0.22, rgba(pal.gold, 0.10));
      hg.addColorStop(0.5, rgba(pal.goldLight, 0.26));
      hg.addColorStop(0.78, rgba(pal.gold, 0.10));
      hg.addColorStop(1, rgba(pal.gold, 0));
      ctx.beginPath();
      ctx.moveTo(W * 0.07, hy);
      ctx.lineTo(W * 0.93, hy);
      ctx.strokeStyle = hg;
      ctx.lineWidth = 1;
      ctx.stroke();

      /* ---- 3. depth-graded orbital rings ---- */
      var segs = mobile ? 34 : 56;
      for (i = 0; i < RINGS.length; i++) {
        ring = RINGS[i];
        g = geoms[i];
        var lw = Math.max(0.8, ring.width * s);
        ctx.beginPath();
        ctx.ellipse(g.cx, g.cy, g.rx, g.ry, g.rot, 0, TAU);
        ctx.strokeStyle = rgba(ring.front, ring.alpha * 0.07);
        ctx.lineWidth = lw * 6.5;
        ctx.stroke();
        for (j = 0; j < segs; j++) {
          var a0 = j / segs * TAU;
          var a1 = (j + 1) / segs * TAU + 0.006;
          var am = (a0 + a1) * 0.5;
          var dep = 0.5 + 0.5 * Math.sin(am);
          var depF = Math.pow(dep, 1.55);
          var col = mixColor(ring.back, ring.front, smoothstep(0.12, 0.88, dep));
          var al = ring.alpha * (0.10 + 0.90 * depF);
          strokeArc(g, a0, a1, col, al, lw * (0.68 + 0.55 * dep));
        }
        if (ring.ticks) drawTicks(ring, g);
      }

      /* ---- 4. flowing golden dust & comet-like streams ---- */
      for (i = 0; i < RINGS.length; i++) {
        ring = RINGS[i];
        g = geoms[i];
        var sprite = sprites[ring.dustKey] || sprites.gold;
        var dcol = dustColors[ring.dustKey] || pal.gold;
        var list = ring.dustList;
        for (j = 0; j < list.length; j++) {
          q = list[j];
          p = arcPoint(g, q.phi + t * q.speed);
          var fade = 0.14 + 0.86 * Math.pow(p.depth, 1.35);
          var tw = 0.68 + 0.32 * Math.sin(t * q.tw + q.phase);
          var da = q.alpha * fade * tw;
          if (da < 0.015) continue;
          var size = q.size * s * (0.72 + 0.42 * p.depth);
          var gs = size * 8.0 + 2.0;
          ctx.globalAlpha = clamp(da, 0, 1);
          ctx.drawImage(sprite, p.x - gs * 0.5, p.y - gs * 0.5, gs, gs);
          if (q.core && da > 0.12) {
            ctx.globalAlpha = clamp(da * 1.15, 0, 1);
            ctx.fillStyle = rgba(dcol, 1);
            ctx.beginPath();
            ctx.arc(p.x, p.y, Math.max(0.45, size * 0.48), 0, TAU);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;

      /* ---- 5. light sweeps ---- */
      for (i = 0; i < SWEEPS.length; i++) drawSweep(SWEEPS[i], geoms[SWEEPS[i].ring], t);

      /* ---- 6. satellites ---- */
      for (i = 0; i < SATELLITES.length; i++) {
        var sat = SATELLITES[i];
        g = geoms[sat.ring];
        p = arcPoint(g, sat.phi + t * sat.speed);
        drawSatellite(p, sat);
      }

      /* ---- 7. star flares ---- */
      for (i = 0; i < SPARKS.length; i++) {
        var sk = SPARKS[i];
        p = arcPoint(geoms[sk.ring], sk.phi);
        var k = 0.5 + 0.5 * Math.sin(t * sk.rate + sk.phase);
        var twk = 0.36 + 0.64 * Math.pow(k, 1.6);
        var R = sk.R * s * (0.82 + 0.18 * k);
        var rot = Math.sin(t * 0.07 + sk.phase) * 0.14;
        drawSpike(p.x, p.y, R, sk.key, twk, rot);
      }

      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    function resize() {
      var w = canvas.clientWidth || (canvas.parentNode && canvas.parentNode.clientWidth) || window.innerWidth || 0;
      var h = canvas.clientHeight || (canvas.parentNode && canvas.parentNode.clientHeight) || 0;
      if (!w || !h) return;
      var dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1.5 : 2);
      var budget = mobile ? 1400000 : 4200000;
      var scale = Math.min(1, Math.sqrt(budget / Math.max(1, w * h * dpr * dpr)));
      dpr *= scale;
      var pw = Math.max(2, Math.round(w * dpr));
      var ph = Math.max(2, Math.round(h * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      state.width = w; state.height = h; state.dpr = dpr;
      sizeScale = clamp(h / 364, 0.80, 1.10);
      if (state.reduced || !state.running) drawStatic();
    }

    function leavePointer() {
      pointer.tx = 0; pointer.ty = 0;
    }

    function frame(now) {
      if (!state.running) return;
      raf = window.requestAnimationFrame(frame);
      if (!state.last) state.last = now;
      var dt = (now - state.last) / 1000;
      state.last = now;
      if (dt > 0.1) dt = 0.1;
      if (dt < 0) dt = 0;
      state.time += dt;
      pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 3.2);
      pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 3.2);
      draw(state.time, pointer.x, pointer.y);
      state.frames++;
      if (!canvas.classList.contains('is-ready')) canvas.classList.add('is-ready');
    }

    function drawStatic() {
      if (!state.width || !state.height) return;
      pointer.x = 0; pointer.y = 0;
      draw(state.time, 0, 0);
      state.frames++;
      if (!canvas.classList.contains('is-ready')) canvas.classList.add('is-ready');
    }

    function shouldRun() {
      return !state.reduced && !state.manualPaused && !state.hidden && state.intersecting;
    }
    function start() {
      if (state.running || !shouldRun()) return;
      state.running = true;
      state.last = 0;
      raf = window.requestAnimationFrame(frame);
    }
    function stop() {
      state.running = false;
      if (raf) { window.cancelAnimationFrame(raf); raf = 0; }
      state.last = 0;
    }
    function sync() {
      if (shouldRun()) start(); else stop();
    }

    function scheduleResize() {
      if (resizeQueued) return;
      resizeQueued = true;
      window.requestAnimationFrame(function () {
        resizeQueued = false;
        resize();
      });
    }

    function onPointerMove(e) {
      if (state.reduced) return;
      if (e && e.pointerType === 'touch') return;
      var w = window.innerWidth || 1, h = window.innerHeight || 1;
      pointer.tx = clamp((e.clientX / w - 0.5) * 2, -1, 1);
      pointer.ty = clamp((e.clientY / h - 0.5) * 2, -1, 1);
    }
    function onVisibility() {
      state.hidden = !!document.hidden;
      sync();
      if (state.reduced && !state.hidden) drawStatic();
    }
    function onReduce() {
      state.reduced = prefersReduced();
      if (state.reduced) { stop(); drawStatic(); } else sync();
    }

    var io = null;
    var ro = null;

    try {
      resize();
      window.addEventListener('resize', scheduleResize, { passive: true });
      window.addEventListener('orientationchange', scheduleResize, { passive: true });
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('blur', leavePointer);
      document.addEventListener('visibilitychange', onVisibility);
      onReduceChange(onReduce);
      if (window.ResizeObserver) {
        try {
          ro = new ResizeObserver(function () { scheduleResize(); });
          ro.observe(canvas);
        } catch (e) { ro = null; }
      }
      if ('IntersectionObserver' in window) {
        try {
          io = new IntersectionObserver(function (entries) {
            for (var i = 0; i < entries.length; i++) {
              if (entries[i].target === canvas) state.intersecting = entries[i].isIntersecting;
            }
            sync();
          }, { threshold: 0 });
          io.observe(canvas);
        } catch (e) { io = null; }
      }
      sync();
    } catch (e) {}

    return {
      state: state,
      setManualPaused: function (paused) {
        state.manualPaused = !!paused;
        if (paused) stop(); else sync();
      },
      drawStatic: drawStatic,
      resize: resize
    };
  }

  /* ====================================================================== *
   * Public API + auto-init
   * ====================================================================== */
  var aurora = null;
  var orbit = null;
  var manualPaused = false;

  function initAurora(target) {
    if (aurora) return true;
    try {
      var canvas = target && target.getContext ? target : document.getElementById('auroraCanvas');
      if (!canvas || typeof canvas.getContext !== 'function') return false;
      aurora = createAurora(canvas);
      if (!aurora) return false;
      if (manualPaused) aurora.setManualPaused(true);
      return true;
    } catch (e) {
      aurora = null;
      return false;
    }
  }

  function initOrbit(target) {
    if (orbit) return true;
    try {
      var canvas = target && target.getContext ? target : document.getElementById('heroOrbit');
      if (!canvas || typeof canvas.getContext !== 'function') return false;
      orbit = createOrbit(canvas);
      if (!orbit) return false;
      if (manualPaused) orbit.setManualPaused(true);
      return true;
    } catch (e) {
      orbit = null;
      return false;
    }
  }

  function pause() {
    manualPaused = true;
    if (aurora) aurora.setManualPaused(true);
    if (orbit) orbit.setManualPaused(true);
    return true;
  }

  function resume() {
    manualPaused = false;
    if (aurora) aurora.setManualPaused(false);
    if (orbit) orbit.setManualPaused(false);
    return true;
  }

  function getState() {
    var out = {
      version: VERSION,
      manualPaused: manualPaused,
      reduced: prefersReduced(),
      aurora: null,
      orbit: null
    };
    if (aurora) {
      var a = aurora.state;
      out.aurora = {
        mode: a.mode, running: a.running, reduced: a.reduced, manualPaused: a.manualPaused,
        hidden: a.hidden, intersecting: a.intersecting, contextLost: a.contextLost,
        fallback: a.fallback, error: a.error, width: a.width, height: a.height, dpr: a.dpr,
        octaves: a.octaves, frames: a.frames, time: a.time, scroll: a.scroll,
        pointerX: a.pointerX, pointerY: a.pointerY, adaptCount: a.adaptCount
      };
    }
    if (orbit) {
      var o = orbit.state;
      out.orbit = {
        mode: o.mode, running: o.running, reduced: o.reduced, manualPaused: o.manualPaused,
        hidden: o.hidden, intersecting: o.intersecting, width: o.width, height: o.height,
        dpr: o.dpr, frames: o.frames, time: o.time
      };
    }
    return out;
  }

  function autoInit() {
    initAurora();
    initOrbit();
  }

  var api = {
    __lumenCelestial: true,
    version: VERSION,
    initAurora: initAurora,
    initOrbit: initOrbit,
    pause: pause,
    resume: resume,
    getState: getState
  };
  window.LumenCelestial = api;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoInit, { once: true });
  } else {
    autoInit();
  }
})(window, document);
