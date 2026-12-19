/* ==========================================================================
   LUMEN 2027 · Canvas scenes
   1. Starfield   — fixed, whisper-quiet night sky behind the whole page
   2. Fireworks   — finale: rockets, peonies, rings, willows, a heart
   3. WishSky     — interactive constellation for the wish wall
   ========================================================================== */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var reduceQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - t, 3);
  }

  function hashString(text) {
    var hash = 2166136261;
    for (var i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return Math.abs(hash) % 100000;
  }

  var rgbCache = {};
  function hexToRgb(hex) {
    if (rgbCache[hex]) return rgbCache[hex];
    var value = String(hex || '#ecc98d').replace('#', '');
    if (value.length === 3) {
      value = value[0] + value[0] + value[1] + value[1] + value[2] + value[2];
    }
    var number = parseInt(value, 16);
    if (!isFinite(number)) number = 0xecc98d;
    var result = ((number >> 16) & 255) + ', ' + ((number >> 8) & 255) + ', ' + (number & 255);
    rgbCache[hex] = result;
    return result;
  }

  /* ----------------------------------------------------------------------
     Starfield
     ---------------------------------------------------------------------- */
  function Starfield(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    this.shooting = [];
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.running = false;
    this.raf = 0;
    this.last = 0;
    this.pointerX = 0;
    this.pointerY = 0;
    this.targetX = 0;
    this.targetY = 0;
    this.nextShoot = 0;
    this.reduced = !!(reduceQuery && reduceQuery.matches);
    this.resizeQueued = false;
    this._tick = this._tick.bind(this);
    this._resize = this._resize.bind(this);
    if (!this.ctx) return;

    window.addEventListener('resize', this._resize, { passive: true });
    window.addEventListener('pointermove', this._onPointer.bind(this), { passive: true });
    document.addEventListener('visibilitychange', this._onVisibility.bind(this));
    if (reduceQuery) {
      var self = this;
      var handleChange = function () {
        self.reduced = reduceQuery.matches;
        self.stop();
        if (self.reduced) self._drawStatic(); else self.start();
      };
      if (reduceQuery.addEventListener) reduceQuery.addEventListener('change', handleChange);
      else if (reduceQuery.addListener) reduceQuery.addListener(handleChange);
    }
    this._resize();
    this.start();
  }

  Starfield.prototype._onPointer = function (event) {
    if (this.reduced) return;
    this.targetX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
    this.targetY = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
  };

  Starfield.prototype._resize = function () {
    if (this.resizeQueued) return;
    this.resizeQueued = true;
    var self = this;
    window.requestAnimationFrame(function () {
      self.resizeQueued = false;
      var w = window.innerWidth;
      var h = window.innerHeight;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      self.w = w;
      self.h = h;
      self.dpr = dpr;
      self.canvas.width = Math.max(1, Math.round(w * dpr));
      self.canvas.height = Math.max(1, Math.round(h * dpr));
      self.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      var count = Math.round(clamp((w * h) / 9000, 64, 185));
      var palette = ['248, 241, 228', '248, 241, 228', '248, 241, 228', '236, 201, 141', '140, 233, 214', '180, 173, 255'];
      self.stars = [];
      for (var i = 0; i < count; i++) {
        self.stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: Math.pow(Math.random(), 2.1) * 1.45 + 0.28,
          depth: rand(0.2, 1),
          alpha: rand(0.25, 0.8),
          twinkle: rand(0.35, 1.5),
          phase: rand(0, TAU),
          color: palette[Math.floor(Math.random() * palette.length)]
        });
      }
      self.shooting = [];
      if (self.reduced) self._drawStatic();
    });
  };

  Starfield.prototype._onVisibility = function () {
    if (document.hidden) this.stop();
    else this.start();
  };

  Starfield.prototype.start = function () {
    if (this.running || !this.ctx) return;
    if (this.reduced) {
      this._drawStatic();
      return;
    }
    this.running = true;
    this.last = performance.now();
    this.nextShoot = performance.now() + rand(4000, 9000);
    this.raf = window.requestAnimationFrame(this._tick);
  };

  Starfield.prototype.stop = function () {
    this.running = false;
    window.cancelAnimationFrame(this.raf);
  };

  Starfield.prototype._tick = function (now) {
    if (!this.running) return;
    var dt = Math.min((now - this.last) / 1000, 0.05);
    this.last = now;
    var t = now / 1000;

    this.pointerX += (this.targetX - this.pointerX) * Math.min(1, dt * 2.5);
    this.pointerY += (this.targetY - this.pointerY) * Math.min(1, dt * 2.5);

    var ctx = this.ctx;
    var w = this.w;
    var h = this.h;
    ctx.clearRect(0, 0, w, h);

    for (var i = 0; i < this.stars.length; i++) {
      var star = this.stars[i];
      var alpha = star.alpha * (0.68 + 0.32 * Math.sin(t * star.twinkle + star.phase));
      var x = star.x + this.pointerX * star.depth * 15;
      var y = star.y + this.pointerY * star.depth * 10;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = 'rgb(' + star.color + ')';
      ctx.beginPath();
      ctx.arc(x, y, star.r, 0, TAU);
      ctx.fill();
      if (star.r > 1.05) {
        ctx.globalAlpha = alpha * 0.16;
        ctx.beginPath();
        ctx.arc(x, y, star.r * 3.4, 0, TAU);
        ctx.fill();
      }
    }

    if (now > this.nextShoot) {
      this.nextShoot = now + rand(5200, 11000);
      this.shooting.push({
        x: rand(w * 0.15, w * 0.85),
        y: rand(h * 0.04, h * 0.36),
        vx: rand(-700, -460),
        vy: rand(220, 380),
        life: 1,
        maxLife: rand(0.75, 1.15),
        length: rand(70, 130)
      });
    }

    for (var j = this.shooting.length - 1; j >= 0; j--) {
      var s = this.shooting[j];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt / s.maxLife;
      if (s.life <= 0) {
        this.shooting.splice(j, 1);
        continue;
      }
      var speed = Math.sqrt(s.vx * s.vx + s.vy * s.vy) || 1;
      var tailX = s.x - (s.vx / speed) * s.length;
      var tailY = s.y - (s.vy / speed) * s.length;
      var gradient = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
      gradient.addColorStop(0, 'rgba(255, 246, 224, ' + (0.85 * s.life) + ')');
      gradient.addColorStop(0.25, 'rgba(236, 201, 141, ' + (0.5 * s.life) + ')');
      gradient.addColorStop(1, 'rgba(236, 201, 141, 0)');
      ctx.globalAlpha = 1;
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    this.raf = window.requestAnimationFrame(this._tick);
  };

  Starfield.prototype._drawStatic = function () {
    if (!this.ctx) return;
    var ctx = this.ctx;
    ctx.clearRect(0, 0, this.w, this.h);
    for (var i = 0; i < this.stars.length; i++) {
      var star = this.stars[i];
      ctx.globalAlpha = star.alpha;
      ctx.fillStyle = 'rgb(' + star.color + ')';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  /* ----------------------------------------------------------------------
     Fireworks
     ---------------------------------------------------------------------- */
  var FW_PALETTES = [
    ['245, 212, 143', '255, 239, 200'],
    ['255, 170, 140', '255, 221, 193'],
    ['140, 233, 214', '200, 245, 235'],
    ['180, 173, 255', '225, 212, 255'],
    ['243, 166, 202', '255, 220, 234'],
    ['255, 225, 119', '255, 245, 200'],
    ['160, 207, 255', '225, 239, 255']
  ];

  function Fireworks(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.scale = 1;
    this.quality = 1;
    this.particles = [];
    this.rockets = [];
    this.flashes = [];
    this.rings = [];
    this.active = false;
    this.running = false;
    this.raf = 0;
    this.last = 0;
    this.timers = [];
    this.reduced = !!(reduceQuery && reduceQuery.matches);
    this._tick = this._tick.bind(this);
    this._resize = this._resize.bind(this);
    if (!this.ctx) return;

    window.addEventListener('resize', this._resize, { passive: true });
    window.addEventListener('orientationchange', this._resize, { passive: true });
    if (window.ResizeObserver) {
      var self = this;
      this._observer = new ResizeObserver(function () { self._resize(); });
      this._observer.observe(canvas);
    }
    this._resize();
  }

  Fireworks.prototype._resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    if (rect.width < 2 || rect.height < 2) return;
    this.w = rect.width;
    this.h = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.scale = clamp(Math.min(rect.width, rect.height) / 700, 0.56, 1.22);
    this.quality = rect.width < 620 ? 0.68 : 1;
  };

  Fireworks.prototype.setActive = function (active) {
    this.active = !!active;
    if (this.reduced) return;
    if (this.active) this.start();
    else this.stop();
  };

  Fireworks.prototype.start = function () {
    if (this.running || this.reduced || !this.ctx) return;
    this.running = true;
    this.last = performance.now();
    this.raf = window.requestAnimationFrame(this._tick);
  };

  Fireworks.prototype.stop = function () {
    this.running = false;
    window.cancelAnimationFrame(this.raf);
  };

  Fireworks.prototype._clearTimers = function () {
    for (var i = 0; i < this.timers.length; i++) window.clearTimeout(this.timers[i]);
    this.timers = [];
  };

  Fireworks.prototype._later = function (delay, fn) {
    var self = this;
    var id = window.setTimeout(function () {
      var index = self.timers.indexOf(id);
      if (index !== -1) self.timers.splice(index, 1);
      fn();
    }, delay);
    this.timers.push(id);
  };

  Fireworks.prototype.show = function (mode) {
    this._clearTimers();
    if (!this.w || !this.h) this._resize();
    if (this.reduced) {
      this._drawStaticShow();
      return;
    }
    if (!this.active) this.setActive(true);
    this.start();
    var self = this;
    var grand = mode === 'grand';
    var sequence = grand
      ? [0, 170, 380, 640, 860, 1120, 1370, 1640, 1960, 2310, 2700, 3150]
      : [0, 880, 1750];

    sequence.forEach(function (delay, index) {
      var indexInSequence = index;
      self._later(delay, function () {
        if (grand && (indexInSequence === 4 || indexInSequence === 8)) {
          self.launch({ type: indexInSequence === 8 ? 'willow' : 'peony', count: 110 });
          self._later(130, function () { self.launch({ type: 'ring', count: 80 }); });
          return;
        }
        if (indexInSequence === 0) {
          self.launch({ type: 'peony', count: 120 });
        } else if (indexInSequence % 3 === 1) {
          self.launch({ type: 'ring', count: 95 });
        } else if (indexInSequence % 3 === 2) {
          self.launch({ type: 'willow', count: 100 });
        } else {
          self.launch({ type: 'peony', count: 125 });
        }
      });
    });

    if (grand) {
      this._later(3520, function () {
        self._launchHeart(0.5, 0.25);
        self._later(95, function () {
          self.launch({ type: 'peony', x: 0.22, target: 0.21, count: 120 });
          self.launch({ type: 'peony', x: 0.78, target: 0.79, count: 120 });
        });
      });
      this._later(4050, function () {
        self.launch({ type: 'willow', x: 0.5, target: 0.5, count: 110 });
      });
    }
  };

  Fireworks.prototype._launchHeart = function (xRatio, targetRatio) {
    this.launch({ type: 'heart', x: xRatio, target: targetRatio, count: 120, fixedPalette: ['255, 180, 194', '255, 226, 203'] });
  };

  /**
   * Launch a rocket from the bottom of the canvas.
   * opts: { type, x, target, count, fixedPalette }
   */
  Fireworks.prototype.launch = function (opts) {
    if (!this.ctx || !this.w || !this.h || this.reduced) return;
    var options = opts || {};
    var startRatio = typeof options.x === 'number' ? options.x : rand(0.22, 0.78);
    var targetRatio = typeof options.target === 'number' ? options.target : clamp(startRatio + rand(-0.14, 0.14), 0.16, 0.84);
    var tx = this.w * targetRatio;
    var ty = this.h * rand(0.16, 0.36);
    var sx = this.w * startRatio + rand(-this.w * 0.04, this.w * 0.04);
    var palette = options.fixedPalette || FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
    this.rockets.push({
      sx: sx,
      sy: this.h + 8,
      x: sx,
      y: this.h + 8,
      tx: tx,
      ty: ty,
      t: 0,
      dur: rand(0.62, 0.86),
      type: options.type || 'peony',
      count: options.count || 110,
      palette: palette,
      trail: []
    });
  };

  Fireworks.prototype.explode = function (x, y, opts) {
    var options = opts || {};
    var type = options.type || 'peony';
    var palette = options.palette || FW_PALETTES[Math.floor(Math.random() * FW_PALETTES.length)];
    var quality = (this.reduced ? 0.6 : this.quality);
    var count = Math.round((options.count || 110) * quality);
    var scale = this.scale;
    var maxSpeed = 268 * scale * (type === 'heart' ? 0.94 : 1);
    var primary = palette[0];
    var secondary = palette[1] || palette[0];

    this.flashes.push({ x: x, y: y, life: 0.32, maxLife: 0.32, radius: maxSpeed * 0.72, color: primary });
    if (type !== 'willow') {
      this.rings.push({ x: x, y: y, life: 0.55, maxLife: 0.55, r: maxSpeed * 0.14, speed: maxSpeed * 0.9, color: secondary });
    }

    for (var i = 0; i < count; i++) {
      var angle, speed, life, gravity, friction, size, color;
      if (type === 'heart') {
        var theta = rand(0, TAU);
        var hx = 16 * Math.pow(Math.sin(theta), 3);
        var hy = -(13 * Math.cos(theta) - 5 * Math.cos(2 * theta) - 2 * Math.cos(3 * theta) - Math.cos(4 * theta));
        angle = 0;
        speed = 0;
        var heartBeat = rand(0.88, 1.06);
        var vxH = (hx / 16) * maxSpeed * heartBeat + rand(-16, 16) * scale;
        var vyH = (hy / 16) * maxSpeed * heartBeat + rand(-16, 16) * scale;
        color = Math.random() < 0.72 ? primary : secondary;
        this.particles.push({
          x: x + rand(-2, 2), y: y + rand(-2, 2), px: x, py: y,
          vx: vxH, vy: vyH, life: life = rand(1.55, 2.25), maxLife: life,
          size: rand(1.15, 2.15) * Math.sqrt(scale),
          color: color, gravity: 58 * scale, friction: 1.25,
          twinkle: Math.random() < 0.25, phase: rand(0, TAU), seed: rand(0, TAU)
        });
        continue;
      }

      if (type === 'ring') {
        angle = rand(0, TAU);
        speed = maxSpeed * rand(0.87, 1.02);
        life = rand(1.2, 1.85);
        gravity = 58 * scale;
        friction = 1.65;
      } else if (type === 'willow') {
        angle = rand(0, TAU);
        speed = maxSpeed * Math.pow(Math.random(), 0.72) * 0.9;
        life = rand(1.85, 2.85);
        gravity = 122 * scale;
        friction = 0.62;
      } else {
        angle = rand(0, TAU);
        speed = maxSpeed * (0.28 + 0.72 * Math.sqrt(Math.random()));
        life = rand(1.15, 2.05);
        gravity = 72 * scale;
        friction = 1.75;
      }

      color = Math.random() < 0.68 ? primary : secondary;
      if (type === 'willow') color = Math.random() < 0.68 ? primary : '255, 228, 180';
      var dotSize = rand(1.05, 2.25) * Math.sqrt(scale) * (type === 'willow' ? 0.92 : 1);
      this.particles.push({
        x: x + Math.cos(angle) * rand(0, 4) * scale,
        y: y + Math.sin(angle) * rand(0, 4) * scale,
        px: x, py: y,
        vx: Math.cos(angle) * speed + rand(-9, 9) * scale,
        vy: Math.sin(angle) * speed + rand(-9, 9) * scale,
        life: life, maxLife: life,
        size: dotSize,
        color: color,
        gravity: gravity,
        friction: friction,
        twinkle: Math.random() < 0.3,
        phase: rand(0, TAU),
        seed: rand(0, TAU)
      });
    }

    // A handful of bright "stamen" sparks close to the core.
    var sparkCount = Math.round(12 * quality);
    for (var s = 0; s < sparkCount; s++) {
      var sa = rand(0, TAU);
      var ss = rand(45, 150) * scale;
      var sl = rand(0.6, 1.1);
      this.particles.push({
        x: x, y: y, px: x, py: y,
        vx: Math.cos(sa) * ss, vy: Math.sin(sa) * ss,
        life: sl, maxLife: sl, size: rand(1.5, 2.7) * Math.sqrt(scale),
        color: '255, 248, 230', gravity: 50 * scale, friction: 2.2,
        twinkle: true, phase: rand(0, TAU), seed: rand(0, TAU)
      });
    }
  };

  Fireworks.prototype._update = function (dt, now) {
    var i, p, r;
    for (i = this.rockets.length - 1; i >= 0; i--) {
      r = this.rockets[i];
      r.t += dt;
      var progress = clamp(r.t / r.dur, 0, 1);
      var eased = easeOutCubic(progress);
      r.trail.push({ x: r.x, y: r.y });
      if (r.trail.length > 11) r.trail.shift();
      r.x = lerp(r.sx, r.tx, eased) + Math.sin(progress * Math.PI) * (r.tx - r.sx) * 0.1;
      r.y = lerp(r.sy, r.ty, progress);
      if (progress >= 1) {
        this.explode(r.tx, r.ty, { type: r.type, count: r.count, palette: r.palette });
        this.rockets.splice(i, 1);
      }
    }

    for (i = this.particles.length - 1; i >= 0; i--) {
      p = this.particles[i];
      p.px = p.x;
      p.py = p.y;
      var drag = Math.exp(-p.friction * dt);
      p.vx *= drag;
      p.vy = p.vy * drag + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (i = this.flashes.length - 1; i >= 0; i--) {
      this.flashes[i].life -= dt;
      if (this.flashes[i].life <= 0) this.flashes.splice(i, 1);
    }
    for (i = this.rings.length - 1; i >= 0; i--) {
      var ring = this.rings[i];
      ring.life -= dt;
      ring.r += ring.speed * dt;
      if (ring.life <= 0) this.rings.splice(i, 1);
    }
  };

  Fireworks.prototype._draw = function () {
    var ctx = this.ctx;
    var w = this.w;
    var h = this.h;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    var i;
    for (i = 0; i < this.flashes.length; i++) {
      var flash = this.flashes[i];
      var fa = Math.pow(flash.life / flash.maxLife, 1.8);
      var gradient = ctx.createRadialGradient(flash.x, flash.y, 0, flash.x, flash.y, flash.radius);
      gradient.addColorStop(0, 'rgba(' + flash.color + ', ' + (0.55 * fa) + ')');
      gradient.addColorStop(0.35, 'rgba(' + flash.color + ', ' + (0.18 * fa) + ')');
      gradient.addColorStop(1, 'rgba(' + flash.color + ', 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(flash.x, flash.y, flash.radius, 0, TAU);
      ctx.fill();
    }

    for (i = 0; i < this.rings.length; i++) {
      var ring = this.rings[i];
      var ra = Math.pow(ring.life / ring.maxLife, 1.4);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(' + ring.color + ', ' + (0.32 * ra) + ')';
      ctx.lineWidth = Math.max(1, 2.1 * this.scale * (ring.life / ring.maxLife));
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.r, 0, TAU);
      ctx.stroke();
    }

    for (i = 0; i < this.rockets.length; i++) {
      var rocket = this.rockets[i];
      ctx.globalAlpha = 1;
      for (var k = 0; k < rocket.trail.length; k++) {
        var point = rocket.trail[k];
        var ta = (k + 1) / rocket.trail.length;
        ctx.fillStyle = 'rgba(255, 232, 188, ' + (ta * 0.3) + ')';
        ctx.beginPath();
        ctx.arc(point.x, point.y, 1.1 * ta + 0.3, 0, TAU);
        ctx.fill();
      }
      var rg = ctx.createRadialGradient(rocket.x, rocket.y, 0, rocket.x, rocket.y, 13);
      rg.addColorStop(0, 'rgba(255, 247, 225, 0.95)');
      rg.addColorStop(0.35, 'rgba(245, 210, 145, 0.55)');
      rg.addColorStop(1, 'rgba(245, 210, 145, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(rocket.x, rocket.y, 13, 0, TAU);
      ctx.fill();
    }

    for (i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      var remaining = p.life / p.maxLife;
      var alpha = Math.pow(remaining, 0.72);
      if (p.twinkle) alpha *= 0.68 + 0.32 * Math.sin(p.life * 28 + p.phase);
      alpha *= 0.9;
      if (alpha <= 0.01) continue;
      ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(' + p.color + ', ' + alpha + ')';
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.px, p.py);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      if (p.size > 1.55) {
        ctx.fillStyle = 'rgba(' + p.color + ', ' + (alpha * 0.85) + ')';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.62, 0, TAU);
        ctx.fill();
      }
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  };

  Fireworks.prototype._tick = function (now) {
    if (!this.running) return;
    var dt = Math.min((now - this.last) / 1000, 0.035);
    this.last = now;
    this._update(dt, now);
    this._draw();
    this.raf = window.requestAnimationFrame(this._tick);
  };

  /** For prefers-reduced-motion: one graceful, still composition instead of animation. */
  Fireworks.prototype._drawStaticShow = function () {
    var ctx = this.ctx;
    if (!ctx || !this.w || !this.h) return;
    ctx.clearRect(0, 0, this.w, this.h);
    var bursts = [
      { x: 0.24, y: 0.28, c: '245, 212, 143', r: 0.115 },
      { x: 0.75, y: 0.34, c: '180, 173, 255', r: 0.1 },
      { x: 0.52, y: 0.2, c: '243, 166, 202', r: 0.13 }
    ];
    var i, j, b;
    for (i = 0; i < bursts.length; i++) {
      b = bursts[i];
      var cx = this.w * b.x;
      var cy = this.h * b.y;
      var radius = Math.min(this.w, this.h) * b.r;
      var glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 1.7);
      glow.addColorStop(0, 'rgba(' + b.c + ', 0.22)');
      glow.addColorStop(1, 'rgba(' + b.c + ', 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 1.7, 0, TAU);
      ctx.fill();
      for (j = 0; j < 46; j++) {
        var angle = (j / 46) * TAU + i * 0.2;
        var dist = radius * (j % 3 === 0 ? 0.58 : 1);
        var px = cx + Math.cos(angle) * dist;
        var py = cy + Math.sin(angle) * dist + (j % 4) * 4;
        var alpha = j % 3 === 0 ? 0.45 : 0.9;
        ctx.fillStyle = 'rgba(' + b.c + ', ' + alpha + ')';
        ctx.beginPath();
        ctx.arc(px, py, j % 5 === 0 ? 2.2 : 1.3, 0, TAU);
        ctx.fill();
        if (j % 5 === 0) {
          ctx.strokeStyle = 'rgba(' + b.c + ', 0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(angle) * dist * 0.3, cy + Math.sin(angle) * dist * 0.3);
          ctx.lineTo(px, py);
          ctx.stroke();
        }
      }
    }
  };

  /* ----------------------------------------------------------------------
     Wish constellation
     ---------------------------------------------------------------------- */
  var ANCHORS = [
    [0.16, 0.29], [0.36, 0.18], [0.62, 0.23], [0.82, 0.35],
    [0.72, 0.56], [0.55, 0.69], [0.28, 0.63], [0.14, 0.80],
    [0.43, 0.42], [0.63, 0.44], [0.83, 0.72], [0.41, 0.84],
    [0.27, 0.43], [0.52, 0.55], [0.72, 0.82], [0.18, 0.54]
  ];

  function WishSky(canvas, tooltip) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.tooltip = tooltip;
    this.wrap = canvas.parentElement;
    this.wishes = [];
    this.nodes = [];
    this.dust = [];
    this.w = 0;
    this.h = 0;
    this.dpr = 1;
    this.visible = false;
    this.running = false;
    this.reduced = !!(reduceQuery && reduceQuery.matches);
    this.raf = 0;
    this.last = 0;
    this.pointer = { x: -1, y: -1, pointerType: 'mouse' };
    this.activeIndex = -1;
    this.selectedIndex = -1;
    this.flashId = null;
    this.flashStart = 0;
    this.hideTimer = 0;
    this._tick = this._tick.bind(this);
    this._resize = this._resize.bind(this);
    if (!this.ctx) return;

    this.canvas.tabIndex = 0;
    this.canvas.style.cursor = 'crosshair';
    this.canvas.setAttribute('aria-describedby', this.tooltip ? this.tooltip.id : '');
    this._bind();
    if (window.ResizeObserver) {
      var self = this;
      this._observer = new ResizeObserver(function () { self._resize(); });
      this._observer.observe(this.canvas);
    }
    window.addEventListener('resize', this._resize, { passive: true });
    if ('IntersectionObserver' in window) {
      var sky = this;
      this._io = new IntersectionObserver(function (entries) {
        sky.visible = entries[0].isIntersecting;
        if (sky.visible) {
          if (sky.reduced) sky._draw(performance.now());
          else sky.start();
        } else {
          sky.stop();
        }
      }, { threshold: 0.05 });
      this._io.observe(this.canvas);
    } else {
      this.visible = true;
    }
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) sky.stop();
      else if (sky.visible) sky.start();
    });
    if (reduceQuery) {
      reduceQuery.addEventListener && reduceQuery.addEventListener('change', function () {
        sky.reduced = reduceQuery.matches;
        sky.stop();
        if (sky.reduced) sky._draw(performance.now());
        else sky.start();
      });
    }
    this._resize();
  }

  WishSky.prototype._bind = function () {
    var self = this;
    this.canvas.addEventListener('pointermove', function (event) {
      if (event.pointerType === 'touch') return;
      self.pointer.x = event.clientX;
      self.pointer.y = event.clientY;
      self._hitTest();
    }, { passive: true });
    this.canvas.addEventListener('pointerleave', function () {
      if (self.pointer.pointerType !== 'touch') self._clearHover();
    });
    this.canvas.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'touch') {
        var rect = self.canvas.getBoundingClientRect();
        var x = event.clientX - rect.left;
        var y = event.clientY - rect.top;
        var index = self._nearest(x, y);
        if (index !== -1) {
          self._setActive(index, { keyboard: false });
          window.clearTimeout(self.hideTimer);
          self.hideTimer = window.setTimeout(function () { self._clearHover(); }, 4200);
        } else {
          self._clearHover();
        }
      }
    }, { passive: true });
    this.canvas.addEventListener('pointercancel', function () { self._clearHover(); });
    this.canvas.addEventListener('focus', function () {
      if (self.activeIndex === -1 && self.nodes.length) self._setActive(0, { keyboard: true });
    });
    this.canvas.addEventListener('blur', function () { if (self.pointer.x < 0) self._clearHover(); });
    this.canvas.addEventListener('keydown', function (event) {
      if (!self.nodes.length) return;
      var key = event.key;
      var count = self.nodes.length;
      var next = self.activeIndex;
      if (key === 'ArrowRight' || key === 'ArrowDown') next = (next + 1 + count) % count;
      else if (key === 'ArrowLeft' || key === 'ArrowUp') next = (next - 1 + count) % count;
      else if (key === 'Home') next = 0;
      else if (key === 'End') next = count - 1;
      else if (key === 'Escape') {
        self._clearHover();
        return;
      } else {
        return;
      }
      event.preventDefault();
      self._setActive(next, { keyboard: true });
    });
  };

  WishSky.prototype._resize = function () {
    var rect = this.canvas.getBoundingClientRect();
    if (rect.width < 8 || rect.height < 8) return;
    this.w = rect.width;
    this.h = rect.height;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(rect.width * this.dpr);
    this.canvas.height = Math.round(rect.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Dust — tiny background stars, seeded once per size.
    var seed = 982177;
    function rnd() {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    this.dust = [];
    var dustCount = Math.round(clamp((this.w * this.h) / 3000, 32, 90));
    for (var d = 0; d < dustCount; d++) {
      this.dust.push({
        x: rnd() * this.w,
        y: rnd() * this.h,
        r: rnd() * 1.05 + 0.25,
        a: rnd() * 0.55 + 0.15,
        phase: rnd() * TAU,
        speed: rnd() * 0.6 + 0.3
      });
    }
    this._layout();
    if (this.reduced || !this.running) this._draw(performance.now());
  };

  WishSky.prototype.setWishes = function (wishes, newId) {
    this.wishes = wishes.slice();
    this.flashId = newId || null;
    this.flashStart = performance.now();
    this._buildNodes();
    this._layout();
    if (this.reduced) this._draw(performance.now());
    if (this._lastHoverIndex != null) this._lastHoverIndex = -1;
    this.activeIndex = -1;
    this.selectedIndex = -1;
    this._hideTooltip();
  };

  WishSky.prototype._buildNodes = function () {
    var nodes = [];
    for (var i = 0; i < this.wishes.length; i++) {
      var wish = this.wishes[i];
      var seed = hashString(wish.id || wish.text || String(i));
      nodes.push({
        wish: wish,
        seed: seed,
        jx: ((seed % 1000) / 1000 - 0.5) * 0.055,
        jy: (((Math.floor(seed / 1000)) % 1000) / 1000 - 0.5) * 0.06,
        x: 0, y: 0, px: 0, py: 0,
        phase: ((seed % 628) / 100) + i * 0.7,
        speed: 0.75 + (seed % 40) / 100,
        size: 2.2 + (seed % 8) / 10
      });
    }
    this.nodes = nodes;
  };

  WishSky.prototype._layout = function () {
    var w = this.w;
    var h = this.h;
    if (!w || !h) return;
    for (var i = 0; i < this.nodes.length; i++) {
      var node = this.nodes[i];
      var nx, ny;
      if (i < ANCHORS.length) {
        nx = ANCHORS[i][0] + node.jx;
        ny = ANCHORS[i][1] + node.jy;
      } else {
        var extra = i - ANCHORS.length;
        var angle = extra * 2.39996 + 0.6;
        var radius = 0.13 + (extra % 5) * 0.021;
        nx = 0.5 + Math.cos(angle) * radius * 1.45;
        ny = 0.5 + Math.sin(angle) * radius;
      }
      node.x = clamp(nx, 0.07, 0.93) * w;
      node.y = clamp(ny, 0.09, 0.91) * h;
      node.px = node.x;
      node.py = node.y;
    }
  };

  WishSky.prototype._nearest = function (x, y) {
    var best = -1;
    var bestDist = 26;
    for (var i = 0; i < this.nodes.length; i++) {
      var node = this.nodes[i];
      var dx = node.x - x;
      var dy = node.y - y;
      var dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  };

  WishSky.prototype._hitTest = function () {
    if (!this.nodes.length) return;
    var rect = this.canvas.getBoundingClientRect();
    var x = this.pointer.x - rect.left;
    var y = this.pointer.y - rect.top;
    var index = this._nearest(x, y);
    if (index !== this._lastHoverIndex) {
      if (index !== -1) this._setActive(index, { keyboard: false });
      else this._clearHover();
      this._lastHoverIndex = index;
    }
  };

  WishSky.prototype._setActive = function (index, opts) {
    if (index < 0 || index >= this.nodes.length) return;
    this.activeIndex = index;
    this.selectedIndex = index;
    this._showTooltip(this.nodes[index]);
    this.canvas.style.cursor = 'pointer';
    if (this.reduced) this._draw(performance.now());
  };

  WishSky.prototype._clearHover = function () {
    this.activeIndex = -1;
    this.selectedIndex = -1;
    this._lastHoverIndex = -1;
    this._hideTooltip();
    this.canvas.style.cursor = 'crosshair';
    if (this.reduced) this._draw(performance.now());
  };

  WishSky.prototype._showTooltip = function (node) {
    if (!this.tooltip) return;
    var tip = this.tooltip;
    var title = document.createElement('strong');
    title.textContent = (node.wish.name || '匿名') + ' · ' + node.wish.tag;
    tip.replaceChildren(title, document.createTextNode(node.wish.text));
    tip.classList.add('is-visible');

    var wrapRect = this.wrap.getBoundingClientRect();
    var tw = tip.offsetWidth;
    var th = tip.offsetHeight;
    var left = node.x + 15;
    if (left + tw > wrapRect.width - 8) left = node.x - tw - 15;
    left = clamp(left, 8, Math.max(8, wrapRect.width - tw - 8));
    var top = node.y - th - 15;
    if (top < 8) top = node.y + 18;
    top = clamp(top, 8, Math.max(8, wrapRect.height - th - 8));
    tip.style.left = Math.round(left) + 'px';
    tip.style.top = Math.round(top) + 'px';
  };

  WishSky.prototype._hideTooltip = function () {
    if (this.tooltip) this.tooltip.classList.remove('is-visible');
  };

  WishSky.prototype.start = function () {
    if (this.running || !this.ctx) return;
    if (this.reduced) {
      this._draw(performance.now());
      return;
    }
    if (!this.visible) return;
    this.running = true;
    this.last = performance.now();
    this.raf = window.requestAnimationFrame(this._tick);
  };

  WishSky.prototype.stop = function () {
    this.running = false;
    window.cancelAnimationFrame(this.raf);
  };

  WishSky.prototype._tick = function (now) {
    if (!this.running) return;
    this.last = now;
    this._draw(now);
    this.raf = window.requestAnimationFrame(this._tick);
  };

  WishSky.prototype._draw = function (now) {
    var ctx = this.ctx;
    var w = this.w;
    var h = this.h;
    if (!ctx || !w || !h) return;
    var time = this.reduced ? 0 : now / 1000;
    ctx.clearRect(0, 0, w, h);

    // Dust.
    for (var d = 0; d < this.dust.length; d++) {
      var dust = this.dust[d];
      var da = dust.a * (0.62 + 0.38 * Math.sin(time * dust.speed + dust.phase));
      ctx.fillStyle = 'rgba(248, 235, 210, ' + da + ')';
      ctx.beginPath();
      ctx.arc(dust.x, dust.y, dust.r, 0, TAU);
      ctx.fill();
    }

    // Constellation lines between nearby wishes.
    var threshold = Math.min(w, h) * 0.275;
    for (var a = 0; a < this.nodes.length; a++) {
      for (var b = a + 1; b < this.nodes.length; b++) {
        var na = this.nodes[a];
        var nb = this.nodes[b];
        var dx = na.x - nb.x;
        var dy = na.y - nb.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < threshold) {
          var strength = (1 - dist / threshold) * 0.2;
          var active = a === this.activeIndex || b === this.activeIndex;
          var grad = ctx.createLinearGradient(na.x, na.y, nb.x, nb.y);
          var ca = hexToRgb(na.wish.color);
          var cb = hexToRgb(nb.wish.color);
          grad.addColorStop(0, 'rgba(' + ca + ', ' + (strength * (active ? 2.1 : 1)) + ')');
          grad.addColorStop(1, 'rgba(' + cb + ', ' + (strength * (active ? 2.1 : 1)) + ')');
          ctx.strokeStyle = grad;
          ctx.lineWidth = active ? 1.1 : 0.7;
          ctx.beginPath();
          ctx.moveTo(na.x, na.y);
          ctx.lineTo(nb.x, nb.y);
          ctx.stroke();
        }
      }
    }

    // Wishes as stars.
    for (var i = 0; i < this.nodes.length; i++) {
      var node = this.nodes[i];
      var color = hexToRgb(node.wish.color);
      var activeNow = i === this.activeIndex;
      var twinkle = 0.82 + 0.18 * Math.sin(time * node.speed + node.phase);
      var radius = (node.size + (activeNow ? 1.5 : 0)) * twinkle;

      // Halo.
      var haloRadius = activeNow ? 32 : 22;
      var halo = ctx.createRadialGradient(node.x, node.y, 0, node.x, node.y, haloRadius);
      halo.addColorStop(0, 'rgba(' + color + ', ' + (activeNow ? 0.36 : 0.23) + ')');
      halo.addColorStop(0.4, 'rgba(' + color + ', ' + (activeNow ? 0.13 : 0.08) + ')');
      halo.addColorStop(1, 'rgba(' + color + ', 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(node.x, node.y, haloRadius, 0, TAU);
      ctx.fill();

      // Four-point star.
      var longR = radius * 3.1;
      var shortR = radius * 0.72;
      ctx.fillStyle = 'rgba(' + color + ', ' + (0.94 * twinkle) + ')';
      ctx.beginPath();
      ctx.moveTo(node.x, node.y - longR);
      ctx.quadraticCurveTo(node.x + shortR * 0.3, node.y - shortR * 0.3, node.x + longR, node.y);
      ctx.quadraticCurveTo(node.x + shortR * 0.3, node.y + shortR * 0.3, node.x, node.y + longR);
      ctx.quadraticCurveTo(node.x - shortR * 0.3, node.y + shortR * 0.3, node.x - longR, node.y);
      ctx.quadraticCurveTo(node.x - shortR * 0.3, node.y - shortR * 0.3, node.x, node.y - longR);
      ctx.fill();

      // Core.
      ctx.fillStyle = 'rgba(255, 250, 238, ' + (activeNow ? 1 : 0.88) + ')';
      ctx.beginPath();
      ctx.arc(node.x, node.y, Math.max(1, radius * 0.62), 0, TAU);
      ctx.fill();

      // New-wish pulse ring.
      if (this.flashId && node.wish.id === this.flashId) {
        var elapsed = ((this.reduced ? 0 : now) - this.flashStart) / 1000;
        if (elapsed < 2.6) {
          var progress = clamp(elapsed / 2.6, 0, 1);
          var expand = easeOutCubic(progress);
          var ringRadius = radius * 2 + expand * 46;
          var ringAlpha = Math.pow(1 - progress, 1.7) * 0.8;
          ctx.strokeStyle = 'rgba(' + color + ', ' + ringAlpha + ')';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(node.x, node.y, ringRadius, 0, TAU);
          ctx.stroke();

          if (progress < 0.55) {
            ctx.fillStyle = 'rgba(' + color + ', ' + ((0.5 - progress) * 0.45) + ')';
            ctx.beginPath();
            ctx.arc(node.x, node.y, Math.max(1, radius * (1 + (0.55 - progress) * 2)), 0, TAU);
            ctx.fill();
          }
        } else if (!this.reduced) {
          this.flashId = null;
        }
      }
    }
  };

  window.LumenScene = {
    Starfield: Starfield,
    Fireworks: Fireworks,
    WishSky: WishSky
  };
})();
