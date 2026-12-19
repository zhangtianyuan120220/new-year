/* ==========================================================================
   LUMEN 2027 · Generative ambient sound (Web Audio API)
   No audio files. Everything is synthesised on the device after a user gesture.
   ========================================================================== */
(function () {
  'use strict';

  var SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
  var CHORDS = [
    [110.0, 164.81, 220.0, 329.63],
    [130.81, 196.0, 261.63, 392.0],
    [98.0, 146.83, 196.0, 293.66],
    [87.31, 130.81, 174.61, 261.63]
  ];

  function LumenAudio() {
    this.ctx = null;
    this.master = null;
    this.bus = null;
    this.enabled = false;
    this.padTimer = null;
    this.sparkTimer = null;
    this.padIndex = 0;
    this.noiseBuffer = null;
    this.unsupported = false;
  }

  LumenAudio.prototype._init = function () {
    if (this.ctx) return true;
    if (this.unsupported) return false;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      this.unsupported = true;
      return false;
    }
    try {
      var ctx = new AC();
      var master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);

      var bus = ctx.createGain();
      bus.gain.value = 1;
      bus.connect(master);

      // A simple feedback delay gives the bell tones a soft, distant tail.
      var delay = ctx.createDelay(2.0);
      delay.delayTime.value = 0.46;
      var feedback = ctx.createGain();
      feedback.gain.value = 0.34;
      var tone = ctx.createBiquadFilter();
      tone.type = 'lowpass';
      tone.frequency.value = 1700;
      var wet = ctx.createGain();
      wet.gain.value = 0.36;
      bus.connect(delay);
      delay.connect(tone);
      tone.connect(feedback);
      feedback.connect(delay);
      tone.connect(wet);
      wet.connect(master);

      // One second of soft noise for firework booms.
      var length = Math.floor(ctx.sampleRate * 1.0);
      var buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      var data = buffer.getChannelData(0);
      for (var i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.ctx = ctx;
      this.master = master;
      this.bus = bus;
      this.noiseBuffer = buffer;
      return true;
    } catch (error) {
      this.unsupported = true;
      this.ctx = null;
      return false;
    }
  };

  LumenAudio.prototype._bell = function (freq, when, level, duration) {
    if (!this.ctx || !this.enabled) return;
    var ctx = this.ctx;
    var start = Math.max(when || ctx.currentTime, ctx.currentTime);
    var dur = duration || 2.4;
    var peak = level || 0.025;

    function partial(mult, vol) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * mult, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain);
      gain.connect(this.bus);
      osc.start(start);
      osc.stop(start + dur + 0.08);
    }

    partial.call(this, 1, peak);
    partial.call(this, 2.008, peak * 0.24);
    partial.call(this, 3.02, peak * 0.08);
  };

  LumenAudio.prototype._padNote = function (freq, when, duration, level, type) {
    if (!this.ctx) return;
    var ctx = this.ctx;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    var filter = ctx.createBiquadFilter();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, when);
    osc.detune.setValueAtTime((Math.random() - 0.5) * 8, when);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, when);
    filter.Q.value = 0.4;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(level, when + 2.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.bus);
    osc.start(when);
    osc.stop(when + duration + 0.1);
  };

  LumenAudio.prototype._pad = function () {
    if (!this.enabled || !this.ctx) return;
    var chord = CHORDS[this.padIndex % CHORDS.length];
    this.padIndex++;
    var now = this.ctx.currentTime + 0.15;
    for (var i = 0; i < chord.length; i++) {
      this._padNote(chord[i], now + i * 0.35, 10.5, i === 0 ? 0.022 : 0.014, i === 0 ? 'triangle' : 'sine');
    }
    this._bell(chord[chord.length - 1] * 2, now + 2.6, 0.009, 3.5);
  };

  LumenAudio.prototype._spark = function () {
    if (!this.enabled || !this.ctx) return;
    var note = SCALE[Math.floor(Math.random() * SCALE.length)];
    this._bell(note * 2, this.ctx.currentTime + Math.random() * 0.5, 0.007, 2.2);
  };

  LumenAudio.prototype._startLoops = function () {
    this._pad();
    this._spark();
    this.padTimer = window.setInterval(this._pad.bind(this), 8200);
    this.sparkTimer = window.setInterval(this._spark.bind(this), 3900);
  };

  LumenAudio.prototype._stopLoops = function () {
    window.clearInterval(this.padTimer);
    window.clearInterval(this.sparkTimer);
    this.padTimer = null;
    this.sparkTimer = null;
  };

  LumenAudio.prototype.toggle = function () {
    var self = this;
    if (!this._init()) return Promise.resolve(false);
    var ctx = this.ctx;
    var resume = ctx.state === 'suspended' ? ctx.resume() : Promise.resolve();
    return resume.then(function () {
      self.enabled = !self.enabled;
      var now = self.ctx.currentTime;
      var target = self.enabled ? 0.7 : 0.0001;
      self.master.gain.cancelScheduledValues(now);
      self.master.gain.setValueAtTime(Math.max(self.master.gain.value, 0.0001), now);
      self.master.gain.exponentialRampToValueAtTime(target, now + 0.55);
      if (self.enabled) {
        self._startLoops();
      } else {
        self._stopLoops();
      }
      return self.enabled;
    }).catch(function () {
      self.enabled = false;
      return false;
    });
  };

  LumenAudio.prototype._noiseBoom = function (now, strength) {
    if (!this.ctx || !this.noiseBuffer) return;
    var ctx = this.ctx;
    var src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    var filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + 0.8);
    var gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09 * strength, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bus);
    src.start(now);
    src.stop(now + 1.1);

    var osc = ctx.createOscillator();
    var low = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(92, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.55);
    low.gain.setValueAtTime(0.0001, now);
    low.gain.exponentialRampToValueAtTime(0.09 * strength, now + 0.02);
    low.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    osc.connect(low);
    low.connect(this.bus);
    osc.start(now);
    osc.stop(now + 0.86);
  };

  /** Short named sound for interactions. Silent unless the user enabled sound. */
  LumenAudio.prototype.tone = function (name) {
    if (!this.enabled || !this.ctx) return;
    var now = this.ctx.currentTime;
    var i;
    switch (name) {
      case 'tab':
        this._bell(523.25, now, 0.024, 1.9);
        this._bell(783.99, now + 0.09, 0.018, 2.1);
        break;
      case 'open':
        [392.0, 523.25, 659.25, 783.99].forEach(function (note, index) {
          this._bell(note, now + index * 0.13, 0.022, 3.1);
        }, this);
        break;
      case 'close':
        this._bell(659.25, now, 0.018, 1.7);
        this._bell(523.25, now + 0.1, 0.014, 1.8);
        break;
      case 'draw':
        for (i = 0; i < 9; i++) {
          this._bell(SCALE[Math.floor(Math.random() * SCALE.length)] * (i % 2 === 0 ? 1 : 2), now + i * 0.075, 0.016, 2.0);
        }
        break;
      case 'wish':
        [523.25, 659.25, 783.99, 1046.5].forEach(function (note, index) {
          this._bell(note, now + index * 0.11, 0.026, 3.0);
        }, this);
        break;
      case 'firework':
        this._noiseBoom(now + 0.05, 0.8);
        this._bell(392.0, now + 0.4, 0.012, 2.4);
        break;
      case 'pop':
        this._bell(1046.5, now, 0.018, 1.4);
        break;
      case 'copy':
        this._bell(880.0, now, 0.018, 1.9);
        break;
      case 'error':
        this._bell(220.0, now, 0.02, 0.5);
        break;
      default:
        break;
    }
  };

  window.LumenAudio = LumenAudio;
  window.lumenAudio = new LumenAudio();
})();
