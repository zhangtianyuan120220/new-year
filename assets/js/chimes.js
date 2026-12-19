/* ==========================================================================
   LUMEN 2027 · 08 星琴 CELESTIAL CHIMES
   Seven playable star-strings in D pentatonic (D E F# A B D E), three short
   original melodies, and a reactive astrolabe canvas.

   Everything is synthesised live with the Web Audio API — no audio files.
   The AudioContext is only created after the first gesture (a key or Play).

   Public API  →  window.LumenChimes
     LumenChimes.playNote(index)   0..6 manual pluck (also resumes audio)
     LumenChimes.setMelody(id)     'toward-light' | 'new-year-bells' | 'star-wish'
     LumenChimes.playMelody(id?)   play (or restart) a melody
     LumenChimes.stop()            silence everything & reset the transport
     LumenChimes.getState()        plain snapshot for tests / debugging
   ========================================================================== */
(function () {
  'use strict';

  var doc = document;
  var section = doc.getElementById('chimes');
  if (!section) return;

  /* ---------------------------------------------------------------- data -- */

  var NOTES = [
    { name: '启明', en: 'MORNING STAR', ord: '第一弦', label: 'D4', freq: 293.66, pan: -0.3, decay: 3.0, color: '#edc78a' },
    { name: '初弦', en: 'NEW MOON', ord: '第二弦', label: 'E4', freq: 329.63, pan: -0.2, decay: 2.85, color: '#f2cf98' },
    { name: '青阳', en: 'SPRING LIGHT', ord: '第三弦', label: 'F♯4', freq: 369.99, pan: -0.1, decay: 2.7, color: '#f6d9a8' },
    { name: '流萤', en: 'FIREFLY', ord: '第四弦', label: 'A4', freq: 440.0, pan: 0.0, decay: 2.55, color: '#fbf0d9' },
    { name: '望舒', en: 'MOON CHARIOT', ord: '第五弦', label: 'B4', freq: 493.88, pan: 0.1, decay: 2.4, color: '#f2d6a3' },
    { name: '长庚', en: 'EVENING STAR', ord: '第六弦', label: 'D5', freq: 587.33, pan: 0.2, decay: 2.25, color: '#f7dfb6' },
    { name: '归鸿', en: 'HOMING SWAN', ord: '第七弦', label: 'E5', freq: 659.25, pan: 0.3, decay: 2.1, color: '#fbeacb' }
  ];

  var MELODY_RAW = [
    {
      id: 'toward-light',
      title: '向光而行',
      en: 'TOWARD THE LIGHT',
      tag: '主题曲',
      bpm: 80,
      desc: '从一颗晨星出发，越过春水与长夜。把 2027 的第一束光，一步一步走成星河。',
      outro: '《向光而行》奏毕。愿 2027 的每一束光，都照向你。',
      notes: [
        [0, 1], [1, 0.5], [2, 0.5], [3, 1], [2, 1],
        [1, 0.5], [0, 0.5], [1, 1], [4, 2],
        [3, 0.5], [4, 0.5], [5, 1.5], [4, 0.5], [3, 1],
        [2, 0.5], [3, 0.5], [4, 0.5], [5, 0.5], [6, 2],
        [5, 1], [4, 0.5], [3, 0.5], [2, 1], [0, 1]
      ]
    },
    {
      id: 'new-year-bells',
      title: '新岁钟声',
      en: 'NEW YEAR BELLS',
      tag: '晨钟',
      bpm: 88,
      desc: '钟声三响，旧岁轻轻合页；新岁在第七声里醒来，清亮如初。',
      outro: '《新岁钟声》奏毕。愿新岁的每一声回响，都落在心上。',
      notes: [
        [6, 0.5], [5, 0.5], [4, 0.5], [5, 0.5], [6, 1], [4, 1],
        [3, 0.5], [4, 0.5], [5, 0.5], [6, 0.5], [5, 1.5], [4, 0.5],
        [3, 0.5], [2, 0.5], [1, 0.5], [2, 0.5], [3, 1], [4, 1],
        [3, 0.5], [2, 0.5], [1, 1], [0, 2]
      ]
    },
    {
      id: 'star-wish',
      title: '星愿',
      en: 'A STAR’S WISH',
      tag: '夜曲',
      bpm: 72,
      desc: '把心愿折成一颗纸星，放进夜色。愿每一颗，都能找到自己的落点。',
      outro: '《星愿》奏毕。愿每一颗折进夜色的星，都找到落点。',
      notes: [
        [3, 1], [4, 0.5], [5, 0.5], [6, 1], [5, 1],
        [4, 0.5], [3, 0.5], [2, 1], [3, 2],
        [1, 0.5], [2, 0.5], [3, 0.5], [4, 0.5], [5, 1], [4, 1],
        [4, 0.5], [3, 0.5], [2, 0.5], [1, 0.5], [0, 2]
      ]
    }
  ];

  /* -------------------------------------------------------------- helpers -- */

  function findMelody(id) {
    for (var i = 0; i < MELODIES.length; i++) {
      if (MELODIES[i].id === id) return MELODIES[i];
    }
    return null;
  }

  function fmtTime(seconds) {
    var s = Math.max(0, Math.floor(seconds));
    return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60);
  }

  function totalDisplay(melody) {
    return Math.max(1, Math.round(melody.duration));
  }

  function mulberry32(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgba(hex, alpha) {
    var h = String(hex).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    var r = (n >> 16) & 255;
    var g = (n >> 8) & 255;
    var b = n & 255;
    return 'rgba(' + r + ',' + g + ',' + b + ',' + Math.max(0, Math.min(1, alpha)).toFixed(3) + ')';
  }

  /* ------------------------------------------------------------ DOM refs -- */

  var stage = section.querySelector('.chimes__stage');
  var canvas = doc.getElementById('chimesCanvas');
  var ctx2d = null;
  if (canvas && canvas.getContext) {
    try { ctx2d = canvas.getContext('2d'); } catch (e) { ctx2d = null; }
  }

  var el = {
    keys: [],
    tabs: [],
    player: doc.getElementById('chimePlayer'),
    trackEn: doc.getElementById('chimeTrackEn'),
    trackMeta: doc.getElementById('chimeTrackMeta'),
    trackTitle: doc.getElementById('chimeTrackTitle'),
    trackDesc: doc.getElementById('chimeTrackDesc'),
    progress: doc.getElementById('chimeProgress'),
    timeNow: doc.getElementById('chimeTimeNow'),
    timeTotal: doc.getElementById('chimeTimeTotal'),
    playBtn: doc.getElementById('chimePlayBtn'),
    playLabel: doc.getElementById('chimePlayLabel'),
    playEn: doc.getElementById('chimePlayEn'),
    statusText: doc.getElementById('chimeStatusText')
  };
  for (var ki = 0; ki < 7; ki++) {
    el.keys.push(section.querySelector('.chime-key[data-note="' + ki + '"]'));
  }
  el.tabs = Array.prototype.slice.call(section.querySelectorAll('.chime-track'));
  el.progressFill = el.progress ? el.progress.querySelector('.chimes__progress-fill') : null;
  el.progressHead = el.progress ? el.progress.querySelector('.chimes__progress-head') : null;
  var keysWrap = section.querySelector('.chimes__keys');

  /* Bail out quietly if the markup is incomplete. */
  var essential = stage && el.progress && el.progressFill && el.progressHead && el.playBtn &&
    el.playLabel && el.playEn && el.trackTitle && el.trackEn && el.trackMeta && el.trackDesc &&
    el.timeNow && el.timeTotal && el.statusText && el.player && el.tabs.length === 3;
  for (var kk = 0; kk < 7; kk++) { if (!el.keys[kk]) essential = false; }
  if (!essential) return;

  /* ----------------------------------------------------------- state/data -- */

  var state = {
    ready: false,
    melodyId: 'toward-light',
    lastNote: null,
    lastNoteSource: null,
    progress: 0,
    completed: false,
    audioUnavailable: false,
    reducedMotion: false,
    inView: false
  };

  var play = {
    active: false,
    pending: false,
    melody: null,
    perfBase: 0,
    audioBase: 0,
    timers: [],
    raf: 0,
    endTimer: 0,
    token: 0
  };

  var rafId = 0;
  var resizeScheduled = 0;
  var hoverIndex = -1;
  var keyTimers = [0, 0, 0, 0, 0, 0, 0];
  var pluck = [];
  for (var pi = 0; pi < 7; pi++) pluck.push({ t: -99, amp: 0 });

  var fx = {
    ripples: [],
    motes: [],
    sparks: [],
    flashes: [],
    pending: []
  };

  var audioCtx = null;
  var synth = null;
  var voices = [];

  /* --------------------------------------------------------- melodies prep -- */

  var MELODIES = MELODY_RAW.map(function (raw) {
    var beatSec = 60 / raw.bpm;
    var cursor = 0;
    var built = [];
    for (var i = 0; i < raw.notes.length; i++) {
      var noteIndex = raw.notes[i][0];
      var beats = raw.notes[i][1];
      var vel = (Math.abs(cursor % 4) < 1e-6 ? 1.0 : 0.85);
      if (beats >= 1.5) vel *= 1.05;
      if (noteIndex >= 5) vel *= 1.03;
      built.push({
        n: noteIndex,
        beats: beats,
        t: Math.round(cursor * beatSec * 1000) / 1000,
        velocity: Math.min(1.1, Math.round(vel * 100) / 100)
      });
      cursor += beats;
    }
    var last = built[built.length - 1];
    var duration = last.t + NOTES[last.n].decay;
    return {
      id: raw.id,
      title: raw.title,
      en: raw.en,
      tag: raw.tag,
      desc: raw.desc,
      outro: raw.outro,
      bpm: raw.bpm,
      beatSec: beatSec,
      count: built.length,
      notes: built,
      duration: Math.round(duration * 1000) / 1000
    };
  });

  /* ----------------------------------------------------------- synth core -- */

  var SYNTH = {
    voice: 1.35,
    dry: 0.9,
    wet: 0.55,
    delay: 0.13,
    toneHz: 7600,
    compThreshold: -16,
    compKnee: 18,
    compRatio: 3.4,
    compAttack: 0.006,
    compRelease: 0.28,
    output: 0.66
  };

  /* Partials of one chime: a pure fundamental, a slightly detuned twin,
     a soft triangle body, then stretched sparkle partials above. */
  var PARTIALS = [
    { ratio: 1, gain: 1.0, decay: 1.0, detune: 0, type: 'sine', attack: 0.012 },
    { ratio: 1, gain: 0.2, decay: 0.96, detune: 2.5, type: 'sine', attack: 0.014 },
    { ratio: 1, gain: 0.12, decay: 0.82, detune: 0, type: 'triangle', attack: 0.012 },
    { ratio: 2.004, gain: 0.22, decay: 0.6, detune: 0, type: 'sine', attack: 0.007 },
    { ratio: 2.756, gain: 0.09, decay: 0.3, detune: 0, type: 'sine', attack: 0.005 },
    { ratio: 4.07, gain: 0.04, decay: 0.16, detune: 0, type: 'sine', attack: 0.004 },
    { ratio: 5.404, gain: 0.02, decay: 0.09, detune: 0, type: 'sine', attack: 0.003 }
  ];

  function makeImpulse(ctx) {
    var sr = ctx.sampleRate || 44100;
    var seconds = 2.2;
    var length = Math.max(1, Math.floor(sr * seconds));
    var buffer = ctx.createBuffer(2, length, sr);
    for (var ch = 0; ch < 2; ch++) {
      var data = buffer.getChannelData(ch);
      var rnd = mulberry32(0x51f15e + ch * 7919);
      var lp = 0;
      for (var i = 0; i < length; i++) {
        var t = i / sr;
        var attack = t < 0.014 ? t / 0.014 : 1;
        var env = attack * Math.exp(-t * 2.7) * (1 - i / length);
        var white = rnd() * 2 - 1;
        lp += 0.36 * (white - lp);
        data[i] = lp * env * 0.82;
      }
    }
    return buffer;
  }

  function createSynth(ctx) {
    var input = ctx.createGain();
    input.gain.value = 1;

    var tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = SYNTH.toneHz;
    tone.Q.value = 0.35;

    var mix = ctx.createGain();
    mix.gain.value = 1;

    var dry = ctx.createGain();
    dry.gain.value = SYNTH.dry;
    input.connect(tone);
    tone.connect(dry);
    dry.connect(mix);

    var convolver = ctx.createConvolver();
    convolver.buffer = makeImpulse(ctx);
    var wet = ctx.createGain();
    wet.gain.value = SYNTH.wet;
    tone.connect(convolver);
    convolver.connect(wet);
    wet.connect(mix);

    if (ctx.createDelay) {
      var delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.47;
      var fb = ctx.createGain();
      fb.gain.value = 0.26;
      var delayTone = ctx.createBiquadFilter();
      delayTone.type = 'lowpass';
      delayTone.frequency.value = 1700;
      var delayWet = ctx.createGain();
      delayWet.gain.value = SYNTH.delay;
      tone.connect(delay);
      delay.connect(delayTone);
      delayTone.connect(fb);
      fb.connect(delay);
      delayTone.connect(delayWet);
      delayWet.connect(mix);
    }

    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = SYNTH.compThreshold;
    comp.knee.value = SYNTH.compKnee;
    comp.ratio.value = SYNTH.compRatio;
    comp.attack.value = SYNTH.compAttack;
    comp.release.value = SYNTH.compRelease;

    var output = ctx.createGain();
    output.gain.value = SYNTH.output;

    mix.connect(comp);
    comp.connect(output);
    output.connect(ctx.destination);

    return { input: input, tone: tone, mix: mix, comp: comp, output: output };
  }

  function ensureAudio() {
    if (audioCtx) return audioCtx;
    if (state.audioUnavailable) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      state.audioUnavailable = true;
      return null;
    }
    try {
      audioCtx = new AC();
      synth = createSynth(audioCtx);
      return audioCtx;
    } catch (err) {
      try { if (audioCtx && audioCtx.close) audioCtx.close(); } catch (e2) {}
      audioCtx = null;
      synth = null;
      state.audioUnavailable = true;
      return null;
    }
  }

  function startVoice(noteIndex, when, velocity, owner) {
    if (!audioCtx || !synth) return null;
    var ctx = audioCtx;
    var def = NOTES[noteIndex];
    if (!def) return null;
    var t = Math.max(when == null ? ctx.currentTime : when, ctx.currentTime + 0.005);
    var vel = typeof velocity === 'number' ? velocity : 1;

    var vGain = ctx.createGain();
    vGain.gain.value = SYNTH.voice * vel;
    var tail = vGain;
    if (typeof ctx.createStereoPanner === 'function') {
      try {
        var panner = ctx.createStereoPanner();
        panner.pan.value = def.pan;
        vGain.connect(panner);
        tail = panner;
      } catch (e) {}
    }
    tail.connect(synth.input);

    var oscs = [];
    var endTime = t + 0.2;
    for (var p = 0; p < PARTIALS.length; p++) {
      var part = PARTIALS[p];
      var freq = def.freq * part.ratio;
      if (freq > 11000) continue;
      var osc = ctx.createOscillator();
      osc.type = part.type;
      osc.frequency.setValueAtTime(freq, t);
      if (part.detune) osc.detune.setValueAtTime(part.detune, t);

      var pg = ctx.createGain();
      var dur = Math.max(0.18, def.decay * part.decay);
      var peak = Math.max(part.gain, 0.0005);
      pg.gain.setValueAtTime(0.0001, t);
      pg.gain.exponentialRampToValueAtTime(peak, t + part.attack);
      pg.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      osc.connect(pg);
      pg.connect(vGain);
      osc.start(t);
      osc.stop(t + dur + 0.08);
      oscs.push(osc);
      if (t + dur + 0.08 > endTime) endTime = t + dur + 0.08;
    }

    var voice = { gain: vGain, oscs: oscs, end: endTime, owner: owner || 'manual', released: false };
    voices.push(voice);
    if (voices.length > 90) pruneVoices(ctx.currentTime);
    return voice;
  }

  function releaseVoices(owner) {
    if (!audioCtx) return;
    var t = audioCtx.currentTime;
    for (var i = 0; i < voices.length; i++) {
      var v = voices[i];
      if (v.released) continue;
      if (owner && v.owner !== owner) continue;
      v.released = true;
      try {
        v.gain.gain.cancelScheduledValues(t);
        v.gain.gain.setValueAtTime(Math.max(v.gain.gain.value, 0.0001), t);
        v.gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        for (var k = 0; k < v.oscs.length; k++) {
          try { v.oscs[k].stop(t + 0.17); } catch (e) {}
        }
      } catch (err) {}
      v.end = Math.min(v.end, t + 0.19);
    }
  }

  function pruneVoices(at) {
    if (!audioCtx) return;
    var now = at == null ? audioCtx.currentTime : at;
    for (var i = voices.length - 1; i >= 0; i--) {
      if (voices[i].end + 0.08 < now) voices.splice(i, 1);
    }
  }

  /* ---------------------------------------------------------- UI painting -- */

  function setStatus(text) {
    el.statusText.textContent = text;
  }

  function paintMelody(melody) {
    el.trackTitle.textContent = melody.title;
    el.trackEn.textContent = melody.en;
    el.trackMeta.textContent = melody.count + ' 音 · ' + fmtTime(totalDisplay(melody));
    el.trackDesc.textContent = melody.desc;
    el.progress.setAttribute('aria-label', '《' + melody.title + '》播放进度');
    el.player.setAttribute('aria-labelledby', 'chimeTab-' + melody.id);
    for (var i = 0; i < el.tabs.length; i++) {
      var tab = el.tabs[i];
      var on = tab.getAttribute('data-melody') === melody.id;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.setAttribute('tabindex', on ? '0' : '-1');
    }
  }

  function paintProgress(p) {
    p = Math.max(0, Math.min(1, p || 0));
    var melody = findMelody(state.melodyId) || MELODIES[0];
    var total = totalDisplay(melody);
    el.progressFill.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    el.progressHead.style.left = (p * 100).toFixed(2) + '%';
    el.progress.setAttribute('aria-valuenow', String(Math.round(p * 100)));
    var secs = p >= 1 ? total : Math.min(total, Math.floor(p * melody.duration));
    el.timeNow.textContent = fmtTime(secs);
    el.timeTotal.textContent = fmtTime(total);
  }

  function updatePlayButton() {
    var playing = !!play.active;
    section.classList.toggle('is-playing', playing);
    el.playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    el.playLabel.textContent = playing ? '止音' : '奏响一曲';
    el.playEn.textContent = playing ? 'STOP THE SONG' : 'PLAY THE STARLIGHT';
  }

  function clearVisuals() {
    for (var i = 0; i < 7; i++) {
      if (keyTimers[i]) { window.clearTimeout(keyTimers[i]); keyTimers[i] = 0; }
      el.keys[i].classList.remove('is-sounding');
      pluck[i].t = -99;
      pluck[i].amp = 0;
    }
    fx.ripples.length = 0;
    fx.motes.length = 0;
    fx.sparks.length = 0;
    fx.flashes.length = 0;
    fx.pending.length = 0;
  }

  function clearPlayTimers() {
    for (var i = 0; i < play.timers.length; i++) window.clearTimeout(play.timers[i]);
    play.timers.length = 0;
    if (play.endTimer) { window.clearTimeout(play.endTimer); play.endTimer = 0; }
    if (play.raf) { window.cancelAnimationFrame(play.raf); play.raf = 0; }
  }

  function cancelPlayback(releaseMode) {
    play.token++;
    clearPlayTimers();
    if (releaseMode === 'all') releaseVoices(null);
    else if (releaseMode === 'melody') releaseVoices('melody');
  }

  /* ------------------------------------------------------ transport / API -- */

  function setMelody(id, opts) {
    opts = opts || {};
    var melody = findMelody(id);
    if (!melody) return false;
    if (play.active || play.pending) {
      playMelody(melody.id, { source: opts.source || 'tab' });
      return true;
    }
    if (melody.id === state.melodyId) return true;

    state.melodyId = melody.id;
    state.completed = false;
    state.lastNote = null;
    state.lastNoteSource = null;
    state.progress = 0;
    section.classList.remove('is-complete');
    paintMelody(melody);
    paintProgress(0);
    updatePlayButton();
    if (opts.source === 'user' || opts.source === 'keyboard') {
      setStatus('已选《' + melody.title + '》 · ' + melody.count + ' 音 · 约 ' +
        fmtTime(totalDisplay(melody)) + '。按下「奏响一曲」，听它慢慢响起。');
    }
    if (state.reducedMotion) renderNow();
    return true;
  }

  function playMelody(id, opts) {
    opts = opts || {};
    var melody = (id == null || id === '') ? findMelody(state.melodyId) : findMelody(id);
    if (!melody) return false;

    cancelPlayback('melody');
    clearVisuals();

    state.melodyId = melody.id;
    state.completed = false;
    state.lastNote = null;
    state.lastNoteSource = null;
    state.progress = 0;
    section.classList.remove('is-complete');
    paintMelody(melody);
    paintProgress(0);
    updatePlayButton();

    var token = ++play.token;
    play.pending = true;
    var ctx = ensureAudio();

    function launch(canAudio) {
      if (token !== play.token) return;
      play.pending = false;
      beginPlayback(melody, canAudio ? audioCtx : null, token);
    }

    if (ctx && ctx.state === 'running') {
      launch(true);
      return true;
    }

    if (ctx && ctx.state !== 'closed' && typeof ctx.resume === 'function') {
      var settled = false;
      var settle = function (ok) {
        if (settled) return;
        settled = true;
        launch(!!ok && ctx.state === 'running');
      };
      try {
        var promise = ctx.resume();
        if (promise && typeof promise.then === 'function') {
          promise.then(function () { settle(true); }, function () { settle(false); });
        } else {
          settle(ctx.state === 'running');
        }
      } catch (err) {
        settle(false);
      }
      window.setTimeout(function () { settle(ctx.state === 'running'); }, 280);
      return true;
    }

    launch(false);
    return true;
  }

  function beginPlayback(melody, ctx, token) {
    if (token !== play.token) return;
    var leadMs = ctx ? 96 : 30;
    var perfBase = performance.now() + leadMs;

    play.active = true;
    play.pending = false;
    play.melody = melody;
    play.perfBase = perfBase;

    if (ctx) {
      var audioBase = ctx.currentTime + leadMs / 1000 + 0.02;
      play.audioBase = audioBase;
      for (var i = 0; i < melody.notes.length; i++) {
        var nt = melody.notes[i];
        startVoice(nt.n, audioBase + nt.t, nt.velocity, 'melody');
      }
    }

    for (var j = 0; j < melody.notes.length; j++) {
      (function (note) {
        var wait = Math.max(0, perfBase + note.t * 1000 - performance.now());
        var timer = window.setTimeout(function () {
          if (token !== play.token) return;
          state.lastNote = note.n;
          state.lastNoteSource = 'melody';
          triggerVisual(note.n, note.velocity);
        }, wait);
        play.timers.push(timer);
      })(melody.notes[j]);
    }

    var endWait = Math.max(0, perfBase + melody.duration * 1000 - performance.now() + 40);
    play.endTimer = window.setTimeout(function () {
      if (token !== play.token) return;
      finishMelody();
    }, endWait);

    updatePlayButton();
    if (ctx) {
      setStatus('正在演奏《' + melody.title + '》 · ' + melody.count + ' 音 · ' + fmtTime(totalDisplay(melody)) + '。');
    } else if (state.audioUnavailable) {
      setStatus('此浏览器无法启用 Web Audio；星琴仍以光为你演奏《' + melody.title + '》。');
    } else {
      setStatus('浏览器暂未允许发声，星琴正以光演奏《' + melody.title + '》；轻触任意琴弦唤醒声音后，再按一次「奏响一曲」。');
    }

    startProgress();
    if (state.reducedMotion) renderNow();
    ensureLoop();
  }

  function finishMelody() {
    if (!play.active || !play.melody) return;
    var melody = play.melody;
    clearPlayTimers();
    play.token++;
    play.active = false;
    play.pending = false;
    play.melody = null;
    state.completed = true;
    state.progress = 1;
    paintProgress(1);
    section.classList.add('is-complete');
    updatePlayButton();
    setStatus(melody.outro);
    if (state.reducedMotion) renderNow();
    else ensureLoop();
  }

  function stopPlayback(reason) {
    var wasPlaying = !!(play.active || play.pending);
    cancelPlayback('all');
    clearVisuals();
    play.active = false;
    play.pending = false;
    play.melody = null;
    state.completed = false;
    state.lastNote = null;
    state.lastNoteSource = null;
    state.progress = 0;
    section.classList.remove('is-complete');
    paintProgress(0);
    updatePlayButton();
    if (reason === 'hidden') {
      setStatus('页面暂离，星琴已止音；回来时，弦还在。');
    } else if (reason === 'user') {
      setStatus(wasPlaying ? '止音了。余韵散入星河，随时可以再弹。' : '星琴已静。七根弦仍在等你轻触。');
    } else {
      setStatus('星琴已止音。轻触星弦，随时重新开始。');
    }
    if (state.reducedMotion) renderNow();
  }

  function startProgress() {
    if (play.raf) window.cancelAnimationFrame(play.raf);
    var tick = function () {
      play.raf = 0;
      if (!play.active || !play.melody) return;
      var elapsed = (performance.now() - play.perfBase) / 1000;
      var p = Math.max(0, Math.min(1, elapsed / play.melody.duration));
      state.progress = p;
      paintProgress(p);
      play.raf = window.requestAnimationFrame(tick);
    };
    play.raf = window.requestAnimationFrame(tick);
  }

  function playNote(index) {
    var i = Number(index);
    if (!(i >= 0 && i < 7) || Math.floor(i) !== i) return false;
    var def = NOTES[i];
    var ctx = ensureAudio();
    if (ctx) {
      var now = ctx.currentTime;
      if (ctx.state === 'running') {
        startVoice(i, now + 0.012, 1, 'manual');
      } else if (ctx.state !== 'closed' && typeof ctx.resume === 'function') {
        try {
          var pr = ctx.resume();
          if (pr && typeof pr.catch === 'function') pr.catch(function () {});
        } catch (e) {}
        startVoice(i, now + 0.045, 1, 'manual');
      }
    }
    state.lastNote = i;
    state.lastNoteSource = 'manual';
    triggerVisual(i, 1);
    if (!ctx && state.audioUnavailable) {
      setStatus('此浏览器暂时无法启用 Web Audio；星弦仍以光回应你。');
    } else if (!play.active) {
      setStatus('「' + def.name + '」已拨响 · ' + def.label + ' · ' + def.ord + '。');
    }
    return true;
  }

  function getState() {
    if (audioCtx) pruneVoices(audioCtx.currentTime);
    var active = 0;
    if (audioCtx) {
      for (var i = 0; i < voices.length; i++) {
        if (!voices[i].released && voices[i].end > audioCtx.currentTime) active++;
      }
    }
    var melody = findMelody(state.melodyId) || MELODIES[0];
    return {
      ready: !!state.ready,
      playing: !!play.active,
      pending: !!play.pending,
      melodyId: melody.id,
      lastNote: state.lastNote,
      lastNoteSource: state.lastNoteSource,
      progress: Math.round((state.progress || 0) * 10000) / 10000,
      completed: !!state.completed,
      audio: audioCtx ? audioCtx.state : (state.audioUnavailable ? 'unavailable' : 'idle'),
      audioAvailable: !state.audioUnavailable,
      activeVoices: active,
      timers: play.timers.length + (play.endTimer ? 1 : 0),
      drawing: rafId !== 0 || resizeScheduled !== 0,
      inView: !!state.inView,
      reducedMotion: !!state.reducedMotion,
      noteCount: melody.count,
      duration: melody.duration
    };
  }

  /* --------------------------------------------------------------- geometry -- */

  var geo = { w: 0, h: 0, dpr: 1, nodes: [], pegs: [], strings: [], cx: 0, cy: 0, topY: 0, sag: 0, radius: 0 };

  function arcY(x) {
    var u = Math.abs(x - geo.cx) / (geo.w / 2 || 1);
    return geo.topY + geo.sag * Math.pow(u, 1.7);
  }

  function measure() {
    if (!canvas) return;
    var cRect = canvas.getBoundingClientRect();
    var w = Math.max(1, cRect.width);
    var h = Math.max(1, cRect.height);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.max(1, Math.round(w * dpr));
    var ch = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== cw) canvas.width = cw;
    if (canvas.height !== ch) canvas.height = ch;

    geo.w = w;
    geo.h = h;
    geo.dpr = dpr;
    geo.cx = w / 2;
    geo.cy = h * 0.42;
    geo.topY = h * 0.135;
    geo.sag = h * 0.062;
    geo.radius = Math.min(w * 0.31, h * 0.335);

    geo.nodes = [];
    for (var i = 0; i < 7; i++) {
      var nodeEl = el.keys[i].querySelector('.chime-key__node') || el.keys[i];
      var nr = nodeEl.getBoundingClientRect();
      geo.nodes.push({ x: nr.left + nr.width / 2 - cRect.left, y: nr.top + nr.height / 2 - cRect.top });
    }

    geo.pegs = [];
    for (var j = 0; j < 7; j++) {
      var px = geo.cx + (geo.nodes[j].x - geo.cx) * 0.82;
      geo.pegs.push({ x: px, y: arcY(px) });
    }

    geo.strings = [];
    for (var s = 0; s < 7; s++) {
      var p0 = geo.pegs[s];
      var p1 = geo.nodes[s];
      var dx = p1.x - p0.x;
      var dy = p1.y - p0.y;
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var side = p0.x < geo.cx - 1 ? 1 : (p0.x > geo.cx + 1 ? -1 : 0);
      var bulge = len * 0.022 * side;
      geo.strings.push({
        p0: p0,
        p1: p1,
        ctrl: {
          x: (p0.x + p1.x) / 2 + (-dy / len) * bulge,
          y: (p0.y + p1.y) / 2 + (dx / len) * bulge
        },
        nx: dy / len,
        ny: -dx / len
      });
    }
  }

  function quadPoint(s, u) {
    var v = 1 - u;
    return {
      x: v * v * s.p0.x + 2 * v * u * s.ctrl.x + u * u * s.p1.x,
      y: v * v * s.p0.y + 2 * v * u * s.ctrl.y + u * u * s.p1.y
    };
  }

  /* ---------------------------------------------------------- star field -- */

  var starField = [];
  var brightStars = [
    { x: 0.055, y: 0.2, r: 1.9, tint: '#f8e8ce', tw: 0.6, ph: 0.3 },
    { x: 0.155, y: 0.12, r: 1.3, tint: '#f8e8ce', tw: 0.9, ph: 1.9 },
    { x: 0.255, y: 0.3, r: 2.3, tint: '#edc78a', tw: 0.5, ph: 2.9 },
    { x: 0.365, y: 0.09, r: 1.4, tint: '#f8e8ce', tw: 0.7, ph: 4.2 },
    { x: 0.625, y: 0.1, r: 1.8, tint: '#f8e8ce', tw: 0.8, ph: 0.9 },
    { x: 0.735, y: 0.27, r: 2.4, tint: '#f6e2bd', tw: 0.45, ph: 3.3 },
    { x: 0.845, y: 0.14, r: 1.3, tint: '#f8e8ce', tw: 0.85, ph: 5.1 },
    { x: 0.935, y: 0.34, r: 2.0, tint: '#edc78a', tw: 0.55, ph: 2.2 },
    { x: 0.06, y: 0.43, r: 1.2, tint: '#f8e8ce', tw: 0.7, ph: 1.1 },
    { x: 0.95, y: 0.52, r: 1.5, tint: '#f8e8ce', tw: 0.65, ph: 3.9 },
    { x: 0.3, y: 0.47, r: 1.0, tint: '#f8e8ce', tw: 1.0, ph: 5.6 },
    { x: 0.71, y: 0.5, r: 1.1, tint: '#f8e8ce', tw: 0.75, ph: 0.2 }
  ];
  (function seedStars() {
    var rnd = mulberry32(0x20270108);
    for (var i = 0; i < 118; i++) {
      var roll = rnd();
      starField.push({
        x: 0.02 + rnd() * 0.96,
        y: 0.05 + rnd() * 0.9,
        r: 0.35 + Math.pow(rnd(), 2.2) * 1.25,
        a: 0.16 + rnd() * 0.42,
        tw: 0.25 + rnd() * 0.85,
        ph: rnd() * 6.283,
        tint: roll < 0.72 ? '#f8f1e4' : (roll < 0.86 ? '#ecc98d' : (roll < 0.94 ? '#b4adff' : '#8ce9d6'))
      });
    }
  })();

  var wanderers = [
    { i: 0, period: 9.5, offset: 0.8 },
    { i: 2, period: 12.5, offset: 4.6 },
    { i: 4, period: 10.8, offset: 2.4 },
    { i: 6, period: 13.4, offset: 7.2 },
    { i: 3, period: 15.0, offset: 11.0 }
  ];

  /* -------------------------------------------------------- canvas drawing -- */

  var glowCache = {};

  function getGlowSprite(color) {
    if (glowCache[color]) return glowCache[color];
    var c = doc.createElement('canvas');
    c.width = 64;
    c.height = 64;
    var g = c.getContext('2d');
    var grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, 'rgba(255,247,230,0.95)');
    grd.addColorStop(0.16, hexToRgba(color, 0.72));
    grd.addColorStop(0.42, hexToRgba(color, 0.24));
    grd.addColorStop(1, hexToRgba(color, 0));
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    glowCache[color] = c;
    return c;
  }

  function drawGlow(x, y, radius, color, alpha) {
    if (alpha <= 0.003 || radius <= 0.4) return;
    var c = ctx2d;
    var prev = c.globalAlpha;
    c.globalAlpha = prev * Math.min(1, alpha);
    c.drawImage(getGlowSprite(color), x - radius, y - radius, radius * 2, radius * 2);
    c.globalAlpha = prev;
  }

  function drawSparkle(x, y, r, color, alpha, rot) {
    if (alpha <= 0.004 || r <= 0.1) return;
    var c = ctx2d;
    c.save();
    c.translate(x, y);
    c.rotate(rot || 0);
    c.globalAlpha = c.globalAlpha * Math.min(1, alpha);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, -r);
    c.quadraticCurveTo(r * 0.13, -r * 0.13, r, 0);
    c.quadraticCurveTo(r * 0.13, r * 0.13, 0, r);
    c.quadraticCurveTo(-r * 0.13, r * 0.13, -r, 0);
    c.quadraticCurveTo(-r * 0.13, -r * 0.13, 0, -r);
    c.fill();
    c.restore();
  }

  function energyAt(i, now) {
    var p = pluck[i];
    if (!p || p.t < 0) return 0;
    var age = now - p.t;
    if (age < 0) return 0;
    return Math.exp(-age * 2.4);
  }

  function drawStarField(now) {
    var c = ctx2d;
    var w = geo.w;
    var h = geo.h;
    var t = state.reducedMotion ? 0 : now;
    var i;
    for (i = 0; i < starField.length; i++) {
      var s = starField[i];
      c.globalAlpha = s.a * (state.reducedMotion ? 1 : 0.74 + 0.26 * Math.sin(t * s.tw + s.ph));
      c.fillStyle = s.tint;
      c.beginPath();
      c.arc(s.x * w, s.y * h, s.r, 0, 6.2832);
      c.fill();
    }
    c.globalAlpha = 1;
    for (i = 0; i < brightStars.length; i++) {
      var b = brightStars[i];
      var tw = state.reducedMotion ? 1 : 0.68 + 0.32 * Math.sin(t * b.tw + b.ph);
      var bx = b.x * w;
      var by = b.y * h;
      drawGlow(bx, by, b.r * 8, b.tint, 0.3 * tw);
      drawSparkle(bx, by, b.r * 2.1, b.tint, 0.86 * tw, state.reducedMotion ? 0 : t * 0.05 + i);
    }
    c.globalAlpha = 1;
  }

  function orbitPoint(rx, ry, rot, ang) {
    var x = Math.cos(ang) * rx;
    var y = Math.sin(ang) * ry;
    return {
      x: x * Math.cos(rot) - y * Math.sin(rot),
      y: x * Math.sin(rot) + y * Math.cos(rot)
    };
  }

  function drawOrbit(cx, cy, rx, ry, rot, alpha) {
    var c = ctx2d;
    c.save();
    c.translate(cx, cy);
    c.rotate(rot);
    c.strokeStyle = 'rgba(236,201,141,' + alpha + ')';
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(0, 0, rx, ry, 0, 0, 6.2832);
    c.stroke();
    c.restore();
  }

  function drawAstrolabe(now) {
    var c = ctx2d;
    var cx = geo.cx;
    var cy = geo.cy;
    var R = geo.radius;
    var t = state.reducedMotion ? 0 : now;

    /* ghost numeral VII behind everything */
    c.save();
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    var fs = Math.round(geo.h * 0.48);
    c.font = '500 ' + fs + 'px "Cormorant Garamond", "Times New Roman", serif';
    try { c.letterSpacing = Math.round(fs * 0.02) + 'px'; } catch (e) {}
    var g = c.createLinearGradient(0, cy - fs * 0.55, 0, cy + fs * 0.55);
    g.addColorStop(0, 'rgba(236,201,141,0.14)');
    g.addColorStop(0.5, 'rgba(236,201,141,0.07)');
    g.addColorStop(1, 'rgba(236,201,141,0.015)');
    c.fillStyle = g;
    c.fillText('VII', cx, cy + fs * 0.04);
    c.restore();

    c.save();
    c.lineWidth = 1;

    /* outer and inner rings */
    c.strokeStyle = 'rgba(236,201,141,0.15)';
    c.beginPath();
    c.arc(cx, cy, R, 0, 6.2832);
    c.stroke();
    c.strokeStyle = 'rgba(248,241,228,0.065)';
    c.beginPath();
    c.arc(cx, cy, R * 0.79, 0, 6.2832);
    c.stroke();

    /* rotating dashed ring */
    c.save();
    c.translate(cx, cy);
    c.rotate(t * 0.024);
    c.strokeStyle = 'rgba(236,201,141,0.24)';
    c.setLineDash([1.3, 6.2]);
    c.beginPath();
    c.arc(0, 0, R * 0.92, 0, 6.2832);
    c.stroke();
    c.setLineDash([]);
    c.restore();

    /* slow tick crown */
    c.save();
    c.translate(cx, cy);
    c.rotate(-t * 0.01);
    for (var k = 0; k < 72; k++) {
      var a = k * 6.283185307 / 72;
      var major = k % 6 === 0;
      var r1 = R * (major ? 1.035 : 1.05);
      var r2 = R * (major ? 1.085 : 1.068);
      c.strokeStyle = major ? 'rgba(236,201,141,0.28)' : 'rgba(236,201,141,0.12)';
      c.beginPath();
      c.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
      c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
      c.stroke();
    }
    c.restore();

    /* two inclined orbits with a slow satellite each */
    var rot1 = -0.34 + t * 0.012;
    var rot2 = 0.46 - t * 0.009;
    drawOrbit(cx, cy, R * 1.62, R * 0.46, rot1, 0.105);
    drawOrbit(cx, cy, R * 1.3, R * 0.54, rot2, 0.07);

    var p1 = orbitPoint(R * 1.62, R * 0.46, rot1, t * 0.11 + 0.7);
    drawGlow(cx + p1.x, cy + p1.y, 12, '#f2d6a3', 0.6);
    c.fillStyle = 'rgba(251,231,189,0.9)';
    c.beginPath();
    c.arc(cx + p1.x, cy + p1.y, 1.8, 0, 6.2832);
    c.fill();

    var p2 = orbitPoint(R * 1.3, R * 0.54, rot2, -t * 0.07 - 0.4);
    drawGlow(cx + p2.x, cy + p2.y, 10, '#b4adff', 0.45);
    c.fillStyle = 'rgba(220,216,255,0.8)';
    c.beginPath();
    c.arc(cx + p2.x, cy + p2.y, 1.4, 0, 6.2832);
    c.fill();

    c.restore();
    c.globalAlpha = 1;
  }

  function drawArc(now) {
    var c = ctx2d;
    var w = geo.w;
    var steps = 64;
    c.save();
    c.lineWidth = 1;
    var g = c.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, 'rgba(236,201,141,0)');
    g.addColorStop(0.12, 'rgba(236,201,141,0.2)');
    g.addColorStop(0.5, 'rgba(236,201,141,0.4)');
    g.addColorStop(0.88, 'rgba(236,201,141,0.2)');
    g.addColorStop(1, 'rgba(236,201,141,0)');
    c.strokeStyle = g;
    c.beginPath();
    for (var s = 0; s <= steps; s++) {
      var x = w * 0.045 + w * 0.91 * (s / steps);
      var y = arcY(x);
      if (s === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
    c.strokeStyle = 'rgba(236,201,141,0.11)';
    c.beginPath();
    for (var s2 = 0; s2 <= steps; s2++) {
      var x2 = w * 0.045 + w * 0.91 * (s2 / steps);
      var y2 = arcY(x2) + 5;
      if (s2 === 0) c.moveTo(x2, y2); else c.lineTo(x2, y2);
    }
    c.stroke();
    c.restore();

    for (var i = 0; i < 7; i++) {
      var peg = geo.pegs[i];
      var e = energyAt(i, now);
      drawGlow(peg.x, peg.y, 9 + e * 18, NOTES[i].color, 0.32 + e * 0.5);
      drawSparkle(peg.x, peg.y, 2.6 + e * 2.4, NOTES[i].color, 0.72 + e * 0.28, 0);
      if (e > 0.03) {
        c.strokeStyle = 'rgba(251,231,189,' + (0.35 * e).toFixed(3) + ')';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(peg.x, peg.y, 7 + (1 - e) * 8, 0, 6.2832);
        c.stroke();
      }
    }
  }

  function drawWanderers(now) {
    var c = ctx2d;
    for (var k = 0; k < wanderers.length; k++) {
      var wd = wanderers[k];
      var raw = (now + wd.offset) % wd.period;
      var ph = raw / wd.period;
      if (ph < 0.14 || ph > 0.86) continue;
      var local = (ph - 0.14) / 0.72;
      var u = 0.04 + 0.92 * local;
      var a = Math.pow(Math.sin(local * Math.PI), 1.3);
      var s = geo.strings[wd.i];
      if (!s) continue;
      var q = quadPoint(s, u);
      drawGlow(q.x, q.y, 11, NOTES[wd.i].color, 0.42 * a);
      c.fillStyle = 'rgba(255,246,226,' + (0.72 * a).toFixed(3) + ')';
      c.beginPath();
      c.arc(q.x, q.y, 1.15, 0, 6.2832);
      c.fill();
    }
  }

  function drawStrings(now) {
    var c = ctx2d;
    for (var i = 0; i < 7; i++) {
      var s = geo.strings[i];
      var def = NOTES[i];
      var p = pluck[i];
      var e = energyAt(i, now);
      var hover = hoverIndex === i ? 0.35 : 0;
      var glow = Math.min(1, e + hover);
      var age = p.t < 0 ? 99 : now - p.t;
      var amp = (p.amp || 0) * Math.exp(-age * 4.8) * (state.reducedMotion ? 0.35 : 1);
      var phase = age * 38 + i * 0.7;

      c.beginPath();
      var segs = 28;
      for (var k = 0; k <= segs; k++) {
        var u = k / segs;
        var q = quadPoint(s, u);
        var shape = Math.sin(Math.PI * u);
        var vib = amp * Math.sin(phase) * shape * (0.8 + 0.2 * Math.sin(Math.PI * 2 * u));
        var x = q.x + s.nx * vib;
        var y = q.y + s.ny * vib;
        if (k === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.lineWidth = 1;
      c.strokeStyle = 'rgba(236,201,141,0.26)';
      c.stroke();

      if (glow > 0.02) {
        c.save();
        c.lineWidth = 1 + glow * 0.9;
        c.strokeStyle = 'rgba(251,231,189,' + (0.18 + glow * 0.68).toFixed(3) + ')';
        c.shadowColor = def.color;
        c.shadowBlur = 10 + glow * 12;
        c.stroke();
        c.restore();
      }
    }
  }

  function drawGlows(now) {
    for (var i = 0; i < 7; i++) {
      var e = energyAt(i, now);
      var h = hoverIndex === i ? 0.4 : 0;
      var a = e + h;
      if (a < 0.02) continue;
      var n = geo.nodes[i];
      if (!n) continue;
      drawGlow(n.x, n.y, 58 + e * 66, NOTES[i].color, Math.min(0.55, 0.26 * a + 0.18 * e));
    }
  }

  function drawRipples(now) {
    var c = ctx2d;
    for (var i = fx.ripples.length - 1; i >= 0; i--) {
      var r = fx.ripples[i];
      var age = now - r.t0;
      if (age < 0) continue;
      var u = age / r.dur;
      if (u >= 1) { fx.ripples.splice(i, 1); continue; }
      var ease = 1 - Math.pow(1 - u, 3);
      var rad = r.r0 + (r.r1 - r.r0) * ease;
      c.strokeStyle = hexToRgba(r.color, Math.pow(1 - u, 2) * 0.55);
      c.lineWidth = 0.7 + (1 - u) * 0.9;
      c.beginPath();
      c.arc(r.x, r.y, rad, 0, 6.2832);
      c.stroke();
    }
  }

  function drawMotes(now) {
    var c = ctx2d;
    for (var i = fx.motes.length - 1; i >= 0; i--) {
      var m = fx.motes[i];
      var age = now - m.t0;
      if (age < 0) continue;
      var u = age / m.dur;
      if (u >= 1) { fx.motes.splice(i, 1); continue; }
      var s = geo.strings[m.i];
      if (!s) continue;
      var eu = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      var uu = m.u0 + (m.u1 - m.u0) * eu;
      var q = quadPoint(s, uu);
      var off = Math.sin(u * Math.PI) * m.off + Math.sin(u * 9.0 + m.phase) * (m.off * 0.35);
      var x = q.x + s.nx * off;
      var y = q.y + s.ny * off;
      var alpha = Math.pow(Math.sin(u * Math.PI), 0.55);
      drawGlow(x, y, m.size * 6.5, m.color, alpha * 0.62);
      c.fillStyle = 'rgba(255,246,226,' + (alpha * 0.95).toFixed(3) + ')';
      c.beginPath();
      c.arc(x, y, m.size * 0.62, 0, 6.2832);
      c.fill();
      if (m.size > 1.7) {
        drawSparkle(x, y, m.size * 1.9, '#fff2d8', alpha * 0.8, u * 2.2 + m.phase);
      }
    }
  }

  function drawSparks(now) {
    var c = ctx2d;
    for (var i = fx.sparks.length - 1; i >= 0; i--) {
      var sp = fx.sparks[i];
      var age = now - sp.t0;
      if (age < 0) continue;
      var u = age / sp.dur;
      if (u >= 1) { fx.sparks.splice(i, 1); continue; }
      var x = sp.x + sp.vx * age;
      var y = sp.y + sp.vy * age + 0.5 * sp.g * age * age;
      var alpha = Math.pow(1 - u, 1.7);
      drawGlow(x, y, sp.size * 6, sp.color, alpha * 0.6);
      c.fillStyle = 'rgba(255,243,220,' + (alpha * 0.9).toFixed(3) + ')';
      c.beginPath();
      c.arc(x, y, sp.size * 0.72, 0, 6.2832);
      c.fill();
    }
  }

  function drawFlashes(now) {
    var c = ctx2d;
    for (var i = fx.flashes.length - 1; i >= 0; i--) {
      var f = fx.flashes[i];
      var age = now - f.t0;
      if (age < 0) continue;
      var u = age / f.dur;
      if (u >= 1) { fx.flashes.splice(i, 1); continue; }
      var e = Math.pow(1 - u, 2);
      drawGlow(f.x, f.y, 22 + 26 * (1 - e), f.color, 0.55 * e);
      drawSparkle(f.x, f.y, f.size * (1 + u * 1.6), '#fff4dd', 0.95 * e, u * 0.9);
      c.strokeStyle = hexToRgba(f.color, 0.4 * e);
      c.lineWidth = 1;
      c.beginPath();
      c.arc(f.x, f.y, 6 + u * 26, 0, 6.2832);
      c.stroke();
    }
  }

  function drawScene(now) {
    if (!ctx2d || !geo.w || !geo.h) return;
    var c = ctx2d;
    c.setTransform(geo.dpr, 0, 0, geo.dpr, 0, 0);
    c.clearRect(0, 0, geo.w, geo.h);
    c.globalAlpha = 1;
    c.shadowBlur = 0;

    for (var p = fx.pending.length - 1; p >= 0; p--) {
      var pd = fx.pending[p];
      if (pd.at <= now) {
        fx.pending.splice(p, 1);
        fx.flashes.push({ x: pd.x, y: pd.y, t0: pd.at, dur: 0.8, color: pd.color, size: pd.size || 3.4 });
      }
    }

    drawStarField(now);
    drawAstrolabe(now);
    drawArc(now);
    if (!state.reducedMotion) drawWanderers(now);
    drawStrings(now);
    drawGlows(now);
    drawRipples(now);
    drawMotes(now);
    drawSparks(now);
    drawFlashes(now);

    c.globalAlpha = 1;
    c.shadowBlur = 0;
  }

  function hasWork(now) {
    for (var i = 0; i < 7; i++) {
      if (now - pluck[i].t < 1.6) return true;
    }
    return fx.pending.length > 0 || fx.ripples.length > 0 || fx.motes.length > 0 ||
      fx.sparks.length > 0 || fx.flashes.length > 0;
  }

  /* ------------------------------------------------------- visual feedback -- */

  function triggerVisual(i, velocity) {
    var t = performance.now() / 1000;
    var v = typeof velocity === 'number' ? velocity : 1;
    var key = el.keys[i];
    if (!key) return;

    pluck[i].t = t;
    pluck[i].amp = 7.2 + 2.2 * Math.min(1.15, v);

    if (keyTimers[i]) window.clearTimeout(keyTimers[i]);
    key.classList.remove('is-sounding');
    void key.offsetWidth;
    key.classList.add('is-sounding');
    keyTimers[i] = window.setTimeout(function () {
      keyTimers[i] = 0;
      key.classList.remove('is-sounding');
    }, 840);

    var node = geo.nodes[i];
    if (node) {
      var color = NOTES[i].color;
      var px = node.x;
      var py = node.y;
      fx.ripples.push({ x: px, y: py, t0: t, dur: 0.95, r0: 12, r1: 78 + i * 3, color: color });
      fx.ripples.push({ x: px, y: py, t0: t + 0.1, dur: 0.85, r0: 10, r1: 58 + i * 3, color: color });

      var count = state.reducedMotion ? 4 : 13;
      for (var m = 0; m < count; m++) {
        fx.motes.push({
          i: i,
          t0: t + Math.random() * 0.2 - 0.02,
          dur: 0.78 + Math.random() * 0.42,
          u0: 0.07,
          u1: 0.94 + Math.random() * 0.02,
          size: 1 + Math.random() * 1.5,
          off: (Math.random() - 0.5) * 14,
          phase: Math.random() * 6.283,
          color: color
        });
      }
      if (!state.reducedMotion) {
        for (var s = 0; s < 5; s++) {
          var ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.8;
          var sp = 22 + Math.random() * 46;
          fx.sparks.push({
            x: px + (Math.random() - 0.5) * 10,
            y: py + (Math.random() - 0.5) * 10,
            vx: Math.cos(ang) * sp,
            vy: Math.sin(ang) * sp,
            g: 34,
            t0: t + Math.random() * 0.06,
            dur: 0.5 + Math.random() * 0.45,
            size: 0.8 + Math.random() * 1.1,
            color: color
          });
        }
      }
      var peg = geo.pegs[i];
      if (peg) fx.pending.push({ at: t + 0.72, x: peg.x, y: peg.y, color: color, size: 3.2 + Math.random() * 1.2 });
    }

    ensureLoop();
  }

  /* --------------------------------------------------------------- looping -- */

  function renderNow() {
    if (!ctx2d || !geo.w || doc.hidden || !state.inView) return;
    drawScene(performance.now() / 1000);
  }

  function frame() {
    rafId = 0;
    if (!state.inView || doc.hidden) return;
    var t = performance.now() / 1000;
    drawScene(t);
    if (!state.reducedMotion || hasWork(t)) {
      rafId = window.requestAnimationFrame(frame);
    }
  }

  function ensureLoop() {
    if (!ctx2d || rafId) return;
    if (!state.inView || doc.hidden || !geo.w) return;
    rafId = window.requestAnimationFrame(frame);
  }

  /* ----------------------------------------------------------------- init -- */

  function bindEvents() {
    var i;
    for (i = 0; i < 7; i++) {
      (function (index) {
        var key = el.keys[index];
        key.addEventListener('click', function () { playNote(index); });
        key.addEventListener('pointerenter', function (ev) {
          if (ev.pointerType === 'touch') return;
          hoverIndex = index;
          ensureLoop();
        });
        key.addEventListener('pointerleave', function () {
          if (hoverIndex === index) hoverIndex = -1;
        });
        key.addEventListener('focus', function () {
          hoverIndex = index;
          ensureLoop();
        });
        key.addEventListener('blur', function () {
          if (hoverIndex === index) hoverIndex = -1;
        });
      })(i);
    }

    el.playBtn.addEventListener('click', function () {
      if (play.active || play.pending) {
        stopPlayback('user');
      } else {
        playMelody(state.melodyId);
      }
    });

    for (i = 0; i < el.tabs.length; i++) {
      (function (tab, index) {
        tab.addEventListener('click', function () {
          var id = tab.getAttribute('data-melody');
          if (id === state.melodyId) return;
          setMelody(id, { source: 'user' });
        });
        tab.addEventListener('keydown', function (ev) {
          var k = ev.key;
          var next = -1;
          if (k === 'ArrowRight' || k === 'ArrowDown') next = (index + 1) % el.tabs.length;
          else if (k === 'ArrowLeft' || k === 'ArrowUp') next = (index - 1 + el.tabs.length) % el.tabs.length;
          else if (k === 'Home') next = 0;
          else if (k === 'End') next = el.tabs.length - 1;
          if (next < 0 || next === index) return;
          ev.preventDefault();
          var target = el.tabs[next];
          setMelody(target.getAttribute('data-melody'), { source: 'keyboard' });
          target.focus();
        });
      })(el.tabs[i], i);
    }

    doc.addEventListener('visibilitychange', function () {
      if (doc.hidden) {
        if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
        if (play.active || play.pending) stopPlayback('hidden');
      } else if (state.inView) {
        measure();
        renderNow();
        ensureLoop();
      }
    });
  }

  function setupObservers() {
    if ('IntersectionObserver' in window) {
      try {
        var io = new IntersectionObserver(function (entries) {
          for (var i = 0; i < entries.length; i++) {
            state.inView = !!entries[i].isIntersecting;
            if (state.inView) {
              measure();
              renderNow();
              ensureLoop();
            } else if (rafId) {
              window.cancelAnimationFrame(rafId);
              rafId = 0;
            }
          }
        }, { threshold: 0.01 });
        io.observe(stage);
      } catch (err) {
        state.inView = true;
        renderNow();
        ensureLoop();
      }
    } else {
      state.inView = true;
      renderNow();
      ensureLoop();
    }

    function scheduleMeasure() {
      if (resizeScheduled) return;
      resizeScheduled = window.requestAnimationFrame(function () {
        resizeScheduled = 0;
        measure();
        if (state.inView) renderNow();
      });
    }

    if ('ResizeObserver' in window) {
      try {
        var ro = new ResizeObserver(scheduleMeasure);
        ro.observe(stage);
        if (keysWrap) ro.observe(keysWrap);
      } catch (err2) {
        window.addEventListener('resize', scheduleMeasure, { passive: true });
      }
    } else {
      window.addEventListener('resize', scheduleMeasure, { passive: true });
    }
    window.addEventListener('orientationchange', scheduleMeasure);

    if (doc.fonts && doc.fonts.ready && typeof doc.fonts.ready.then === 'function') {
      doc.fonts.ready.then(function () {
        measure();
        if (state.inView) renderNow();
      }).catch(function () {});
    }
  }

  function setupMotionPreference() {
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    state.reducedMotion = !!(mq && mq.matches);
    if (!mq) return;
    var onChange = function () {
      state.reducedMotion = !!mq.matches;
      if (state.reducedMotion) {
        if (rafId) { window.cancelAnimationFrame(rafId); rafId = 0; }
        renderNow();
      } else if (state.inView) {
        measure();
        ensureLoop();
      }
    };
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
  }

  function boot() {
    setupMotionPreference();
    paintMelody(MELODIES[0]);
    paintProgress(0);
    updatePlayButton();
    bindEvents();
    measure();
    setupObservers();
    state.ready = true;

    window.LumenChimes = {
      playNote: playNote,
      setMelody: function (id) { return setMelody(id, { source: 'api' }); },
      playMelody: function (id) { return playMelody(id); },
      stop: function () { stopPlayback('external'); },
      getState: getState,
      melodies: MELODIES.map(function (m) {
        return { id: m.id, title: m.title, en: m.en, tag: m.tag, noteCount: m.count, duration: m.duration, bpm: m.bpm };
      })
    };
  }

  if (doc.readyState === 'loading') {
    doc.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
