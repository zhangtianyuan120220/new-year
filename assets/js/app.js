/* ==========================================================================
   LUMEN 2027 · 光启新元 — interactions
   ========================================================================== */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var audio = window.lumenAudio || null;

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function pad(value, length) {
    return String(value).padStart(length || 2, '0');
  }

  /* ----------------------------------------------------------------------
     Content
     ---------------------------------------------------------------------- */
  var BLESSINGS = [
    {
      en: 'STILLNESS',
      title: '自在',
      poem: '愿你心有旷野，步履从容，\n不被世界定义，只向内心生长。',
      desc: '在自己的时区里，不慌不忙。允许一切发生，也允许自己成为任何想成为的模样。',
      tags: ['松弛', '自由', '从心']
    },
    {
      en: 'ABUNDANCE',
      title: '丰盈',
      poem: '愿你眼中有光，心中有海，\n把寻常的日子，过成丰盛的风景。',
      desc: '去学习，去体验，去爱。让知识、见识与热爱，都成为你生命里沉甸甸的礼物。',
      tags: ['成长', '热爱', '丰盛']
    },
    {
      en: 'BRAVERY',
      title: '勇敢',
      poem: '愿你迎风而立，无惧山高路远，\n想去的地方，都敢出发。',
      desc: '不必等到万事俱备。带着一点点紧张上路，你会发现，你比想象中更有力量。',
      tags: ['出发', '突破', '无畏']
    },
    {
      en: 'SERENDIPITY',
      title: '相逢',
      poem: '愿所有久别都能重逢，\n所有真心都不被辜负。',
      desc: '愿你在人海里遇见懂你的人，也愿你成为别人生命中的那一束光。',
      tags: ['良缘', '知己', '温暖']
    },
    {
      en: 'PEACE',
      title: '平安',
      poem: '愿你与所爱之人，岁岁常安宁，\n三餐四季，皆有温柔相伴。',
      desc: '平安不是平淡，而是无论走到哪里，都有人等你回家，有一盏灯为你亮着。',
      tags: ['安康', '团圆', '顺遂']
    }
  ];

  var FORTUNES = [
    {
      no: '01', title: '光启', en: 'THE DAWN',
      poem: '长夜尽头星初上，新程自此皆明朗。\n愿君乘风向远山，一路繁花共天光。',
      tags: ['#破晓', '#高升', '#如意'],
      text: '你抽到的是「光启」。旧页已翻，新的光正在路上。2027 年，愿你带着清醒与热望出发，把每一个平常的日子，都过成破晓时刻。',
      yi: '开启新计划', ji: '犹豫不决', color: '晨曦金'
    },
    {
      no: '02', title: '拾光', en: 'THE KEEPER',
      poem: '细碎光阴皆可拾，寸寸温柔寸寸诗。\n愿你把日子过成糖，回首皆是好时光。',
      tags: ['#惜福', '#温柔', '#小确幸'],
      text: '你抽到的是「拾光」。幸福不总在远方，它藏在一顿热饭、一次拥抱、一程晚风里。新岁愿你常回头看看，被爱意包围的瞬间其实很多。',
      yi: '记录日常', ji: '忽略身边人', color: '暖杏色'
    },
    {
      no: '03', title: '乘风', en: 'THE VOYAGE',
      poem: '好风凭借力，送我上青云。\n万里山河皆可往，此心所向自无垠。',
      tags: ['#远行', '#梦想', '#顺风'],
      text: '你抽到的是「乘风」。风已经起了，请把心里的帆扬起来。2027 年，愿你去更远的地方，见更大的世界，也遇见更勇敢的自己。',
      yi: '主动出发', ji: '停在原地', color: '海天蓝'
    },
    {
      no: '04', title: '生花', en: 'BLOOM',
      poem: '心中有花终会开，走过的路皆成苔。\n愿你眼中有山河，笔下生花岁月香。',
      tags: ['#才华', '#灵感', '#绽放'],
      text: '你抽到的是「生花」。那些默默积累的热爱，会在对的时节绽放。新岁愿你才思如泉，把喜欢的事做成闪闪发光的事。',
      yi: '创作表达', ji: '自我怀疑', color: '绯桃粉'
    },
    {
      no: '05', title: '常安', en: 'WELLBEING',
      poem: '春有百花秋有月，夏有凉风冬有雪。\n愿你岁岁常安康，所想之人长相伴。',
      tags: ['#安康', '#喜乐', '#顺遂'],
      text: '你抽到的是「常安」。健康是底气，平安是福气。愿你三餐规律，四季有景，所爱之人常在身旁，平常日子也有滋有味。',
      yi: '早睡运动', ji: '过度消耗', color: '竹叶青'
    },
    {
      no: '06', title: '得愿', en: 'WISH GRANTED',
      poem: '星光落进心愿里，来年枝头结新实。\n所念皆能乘风至，所得尽是心所期。',
      tags: ['#如愿', '#收获', '#惊喜'],
      text: '你抽到的是「得愿」。认真许下的愿望，正在悄悄向你靠近。新岁愿你所有的等待都有回音，所有的努力都有回声。',
      yi: '许愿行动', ji: '轻言放弃', color: '流星光'
    },
    {
      no: '07', title: '逢春', en: 'SPRING',
      poem: '旧雪消融新芽起，枯木逢春又一年。\n愿你走出半生路，归来依旧似少年。',
      tags: ['#焕新', '#生机', '#少年气'],
      text: '你抽到的是「逢春」。无论过去一年如何，新的一页已经展开。愿你重拾好奇，给生活添一点新意，春天会如约而至。',
      yi: '重新开始', ji: '困于往事', color: '新芽绿'
    },
    {
      no: '08', title: '澄明', en: 'CLARITY',
      poem: '心若无尘天地宽，一轮明月照清欢。\n愿你明心见本性，于喧嚣处得自在。',
      tags: ['#清醒', '#通透', '#舒心'],
      text: '你抽到的是「澄明」。世界越嘈杂，越要听见自己的声音。新岁愿你不慌不忙，眼里有光，心里有数，脚下有路。',
      yi: '独处思考', ji: '随波逐流', color: '月白银'
    },
    {
      no: '09', title: '同心', en: 'TOGETHER',
      poem: '愿得一心同白首，岁岁年年共春秋。\n山河远阔皆有伴，人间烟火共温柔。',
      tags: ['#良缘', '#陪伴', '#知己'],
      text: '你抽到的是「同心」。爱与被爱，是这一年很棒的礼物。愿你身边有人懂你的言外之意，也有人陪你走过平凡日常。',
      yi: '表达爱意', ji: '冷战沉默', color: '玫瑰绯'
    },
    {
      no: '10', title: '盈丰', en: 'HARVEST',
      poem: '春种一粒粟，秋收万颗子。\n愿君努力皆有报，仓廪充实笑颜开。',
      tags: ['#事业', '#财富', '#丰盛'],
      text: '你抽到的是「盈丰」。新的一年，愿你认真工作，也认真生活。付出有回响，努力有回报，钱包与内心同样丰盈。',
      yi: '脚踏实地', ji: '盲目跟风', color: '琥珀金'
    },
    {
      no: '11', title: '逍遥', en: 'FREEDOM',
      poem: '莫听穿林打叶声，何妨吟啸且徐行。\n愿你心似白云闲，所到之处皆清风。',
      tags: ['#松弛', '#自由', '#旷达'],
      text: '你抽到的是「逍遥」。人生不是轨道，而是一片旷野。新岁愿你放下过高的期待，允许自己慢下来，把日子过成喜欢的模样。',
      yi: '亲近自然', ji: '内耗焦虑', color: '云水青'
    },
    {
      no: '12', title: '长明', en: 'THE LIGHT',
      poem: '人间灯火千万盏，总有一盏为你留。\n愿君心灯永不灭，纵有风雨亦同舟。',
      tags: ['#希望', '#守护', '#热爱'],
      text: '你抽到的是「长明」。你本身就是一束光，不必等候火炬。2027 年，愿你保持热爱，照亮自己，也温柔他人。',
      yi: '自信绽放', ji: '轻易言弃', color: '灯火橙'
    }
  ];

  var TAG_COLORS = {
    '平安': '#8ce9d6',
    '热爱': '#ffab8c',
    '上岸': '#eed09a',
    '暴富': '#ffe177',
    '遇见': '#f3a6ca',
    '自由': '#b4adff',
    '健康': '#9fe0a9',
    '团圆': '#ffc583'
  };

  var SEEDS = [
    { id: 'seed-0', name: '晚风', text: '愿所爱之人平安喜乐，岁岁常相见。', tag: '平安', color: '#8ce9d6' },
    { id: 'seed-1', name: '山止川行', text: '2027，去更远的地方，成为更亮的光。', tag: '自由', color: '#b4adff' },
    { id: 'seed-2', name: 'Yuki', text: '一研为定，顺利上岸！', tag: '上岸', color: '#eed09a' },
    { id: 'seed-3', name: '一颗橘子', text: '钱包鼓鼓，快乐多多，天天都有好心情。', tag: '暴富', color: '#ffe177' },
    { id: 'seed-4', name: '南枝', text: '愿有岁月可回首，且以深情共白头。', tag: '遇见', color: '#f3a6ca' },
    { id: 'seed-5', name: '小满', text: '家人闲坐，灯火可亲，平安顺遂。', tag: '团圆', color: '#ffc583' },
    { id: 'seed-6', name: '北岛来信', text: '保持热爱，奔赴下一场山海。', tag: '热爱', color: '#ffab8c' },
    { id: 'seed-7', name: '青禾', text: '早睡早起，身体棒棒，勇敢做自己。', tag: '健康', color: '#9fe0a9' }
  ];

  var STORAGE_KEY = 'lumen2027.wishes.v1';

  /* ----------------------------------------------------------------------
     Toast
     ---------------------------------------------------------------------- */
  var toastTimer = 0;
  function showToast(message) {
    var el = $('#toast');
    var text = $('#toastText');
    if (!el || !text) return;
    text.textContent = message;
    el.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      el.classList.remove('is-visible');
    }, 3200);
  }

  /* ----------------------------------------------------------------------
     Loader
     ---------------------------------------------------------------------- */
  function initLoader() {
    var loader = $('#loader');
    var count = $('#loaderCount');
    var bar = $('#loaderBar');
    var text = $('#loaderText');
    var start = performance.now();
    var duration = reduceMotion ? 260 : 1350;
    var finished = false;

    function finish() {
      if (finished) return;
      finished = true;
      if (count) count.textContent = '100';
      if (bar) bar.style.width = '100%';
      if (loader) loader.classList.add('is-done');
      if (window.LumenOverture) window.LumenOverture.open();
      else document.body.classList.add('is-ready');
    }

    function step(now) {
      if (finished) return;
      var elapsed = now - start;
      var progress = Math.min(1, elapsed / duration);
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = Math.round(eased * 100);
      if (count) count.textContent = pad(value);
      if (bar) bar.style.width = value + '%';
      if (text) {
        text.textContent = value < 35 ? '正在点亮新岁' : value < 68 ? '正在调亮星河' : value < 96 ? '正在收集微光' : '新岁已启封';
      }
      if (progress < 1) {
        window.requestAnimationFrame(step);
        return;
      }
      if (document.readyState === 'complete' || elapsed > 2450) {
        finish();
      } else {
        window.requestAnimationFrame(step);
      }
    }

    window.requestAnimationFrame(step);
  }

  /* ----------------------------------------------------------------------
     Countdown
     ---------------------------------------------------------------------- */
  function initCountdown() {
    var root = $('#countdown');
    if (!root) return;
    var target = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
    var cells = root.querySelector('.countdown__cells');
    var caption = $('#countdownCaption');
    var sr = $('#countdownSr');
    var days = $('#cdDays');
    var hours = $('#cdHours');
    var minutes = $('#cdMinutes');
    var seconds = $('#cdSeconds');
    root.setAttribute('role', 'timer');
    if (cells) cells.setAttribute('aria-hidden', 'true');

    function tick() {
      var now = Date.now();
      var diff = target - now;
      var arrived = diff <= 0;
      var d = 0, h = 0, m = 0, s = 0;
      if (!arrived) {
        d = Math.floor(diff / 86400000);
        h = Math.floor((diff % 86400000) / 3600000);
        m = Math.floor((diff % 3600000) / 60000);
        s = Math.floor((diff % 60000) / 1000);
      }
      days.textContent = pad(d);
      hours.textContent = pad(h);
      minutes.textContent = pad(m);
      seconds.textContent = pad(s);
      root.classList.toggle('is-arrived', arrived);
      if (caption) caption.textContent = arrived ? '2027 已抵达 · 新岁快乐' : '距离新岁抵达 · 还有';
      if (sr) {
        sr.textContent = arrived
          ? '2027 年已经到来，新年快乐，愿你向光而行。'
          : '距离 2027 年还有 ' + d + ' 天 ' + h + ' 小时 ' + m + ' 分 ' + s + ' 秒。';
      }
    }

    tick();
    window.setInterval(tick, 1000);
  }

  /* ----------------------------------------------------------------------
     Navigation (desktop + full-screen mobile menu)
     ---------------------------------------------------------------------- */
  function initNavigation() {
    var header = $('#siteHeader');
    var menu = $('#mobileMenu');
    var toggle = $('#menuToggle');
    var label = $('#menuToggleLabel');
    var main = $('#main');
    var footer = $('.site-footer');
    var firstLink = menu ? menu.querySelector('a') : null;
    var isOpen = false;
    var focusTimer = 0;

    function setInert(el, value) {
      if (!el) return;
      if ('inert' in el) el.inert = value;
      else if (value) el.setAttribute('inert', '');
      else el.removeAttribute('inert');
    }

    function openMenu() {
      if (!menu || !toggle) return;
      isOpen = true;
      menu.classList.add('is-open');
      menu.setAttribute('aria-hidden', 'false');
      menu.removeAttribute('inert');
      header.classList.add('is-open');
      toggle.setAttribute('aria-expanded', 'true');
      toggle.setAttribute('aria-label', 'CLOSE · 关闭导航菜单');
      if (label) label.textContent = 'CLOSE';
      document.body.classList.add('menu-open');
      setInert(main, true);
      setInert(footer, true);
      window.clearTimeout(focusTimer);
      focusTimer = window.setTimeout(function () {
        if (isOpen && firstLink) firstLink.focus({ preventScroll: true });
      }, reduceMotion ? 30 : 300);
      if (audio) audio.tone('pop');
    }

    function closeMenu(returnFocus) {
      if (!menu || !toggle) return;
      isOpen = false;
      window.clearTimeout(focusTimer);
      menu.classList.remove('is-open');
      menu.setAttribute('aria-hidden', 'true');
      menu.setAttribute('inert', '');
      header.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'MENU · 打开导航菜单');
      if (label) label.textContent = 'MENU';
      document.body.classList.remove('menu-open');
      setInert(main, false);
      setInert(footer, false);
      if (returnFocus) toggle.focus({ preventScroll: true });
    }

    if (toggle) {
      toggle.addEventListener('click', function () {
        if (isOpen) closeMenu(true);
        else openMenu();
      });
    }

    if (menu) {
      menu.addEventListener('click', function (event) {
        var link = event.target.closest('a');
        if (link) closeMenu(false);
      });
    }

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen) closeMenu(true);
    });

    if (window.matchMedia) {
      var desktop = window.matchMedia('(min-width: 961px)');
      var onMedia = function (event) {
        if (event.matches && isOpen) closeMenu(false);
      };
      if (desktop.addEventListener) desktop.addEventListener('change', onMedia);
      else if (desktop.addListener) desktop.addListener(onMedia);
    }

    function onScroll() {
      if (header) header.classList.toggle('is-scrolled', window.scrollY > 24);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    var navLinks = $$('.primary-nav a[data-nav]');
    var sections = navLinks.map(function (link) {
      return (link.getAttribute('href') || '').replace('#', '');
    }).filter(Boolean);
    function setActive(id) {
      navLinks.forEach(function (link) {
        link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
      });
    }
    if ('IntersectionObserver' in window) {
      var navObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      }, { rootMargin: '-38% 0px -55% 0px', threshold: 0 });
      sections.forEach(function (id) {
        var section = document.getElementById(id);
        if (section) navObserver.observe(section);
      });
    }
  }

  /* ----------------------------------------------------------------------
     Reveal on scroll
     ---------------------------------------------------------------------- */
  function initReveal() {
    var items = $$('[data-reveal]');
    if (!items.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(function (item) { item.classList.add('is-visible'); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -7% 0px' });
    items.forEach(function (item) { observer.observe(item); });
  }

  /* ----------------------------------------------------------------------
     Hero light (desktop pointer only)
     ---------------------------------------------------------------------- */
  function initHeroLight() {
    var hero = $('#home');
    if (!hero || reduceMotion) return;
    if (!window.matchMedia || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    hero.addEventListener('pointermove', function (event) {
      var rect = hero.getBoundingClientRect();
      var x = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 100;
      var y = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 100;
      hero.style.setProperty('--mx', x.toFixed(2) + '%');
      hero.style.setProperty('--my', y.toFixed(2) + '%');
    }, { passive: true });
    hero.addEventListener('pointerleave', function () {
      hero.style.setProperty('--mx', '50%');
      hero.style.setProperty('--my', '34%');
    });
  }

  /* ----------------------------------------------------------------------
     Scroll progress
     ---------------------------------------------------------------------- */
  function initScrollProgress() {
    var bar = $('#scrollProgress');
    if (!bar) return;
    var scheduled = false;
    function update() {
      scheduled = false;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      bar.style.transform = 'scaleX(' + progress.toFixed(4) + ')';
    }
    window.addEventListener('scroll', function () {
      if (!scheduled) {
        scheduled = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
  }

  /* ----------------------------------------------------------------------
     Ambient sound toggle
     ---------------------------------------------------------------------- */
  function initSound() {
    var button = $('#soundToggle');
    var state = $('#soundState');
    if (!button || !audio) return;
    button.addEventListener('click', function () {
      if (button.disabled) return;
      button.disabled = true;
      Promise.resolve(audio.toggle()).then(function (enabled) {
        button.disabled = false;
        button.setAttribute('aria-pressed', enabled ? 'true' : 'false');
        if (state) state.textContent = enabled ? 'ON' : 'OFF';
        button.setAttribute('aria-label', enabled ? '声音 ON · 关闭环境声音' : '声音 OFF · 开启环境声音');
        if (enabled) {
          showToast('环境声音已开启 · 让新岁多一分仪式感');
          audio.tone('pop');
        } else {
          showToast('环境声音已关闭');
        }
      }).catch(function () {
        button.disabled = false;
        showToast('当前浏览器暂不支持环境声音');
      });
    });
  }

  /* ----------------------------------------------------------------------
     五愿 — star constellation tabs
     ---------------------------------------------------------------------- */
  function initBlessings() {
    var tabs = $$('.star-node[role="tab"]');
    var panel = $('#blessingsPanel');
    if (!tabs.length || !panel || !BLESSINGS.length) return;
    var core = $('.constellation__core');
    var coreIndex = $('#coreIndex');
    var coreChar = $('#coreChar');
    var coreEn = $('#coreEn');
    var panelIndex = $('#panelIndex');
    var panelEn = $('#panelEn');
    var panelTitle = $('#panelTitle');
    var panelPoem = $('#panelPoem');
    var panelDesc = $('#panelDesc');
    var panelTags = $('#panelTags');
    var current = 0;
    var switchTimer = 0;

    function apply(index) {
      var data = BLESSINGS[index];
      var number = pad(index + 1);
      if (coreIndex) coreIndex.textContent = number;
      if (coreChar) coreChar.textContent = data.title.slice(0, 1);
      if (coreEn) coreEn.textContent = data.en;
      if (panelIndex) panelIndex.textContent = number;
      if (panelEn) panelEn.textContent = data.en;
      if (panelTitle) panelTitle.textContent = data.title;
      if (panelPoem) panelPoem.textContent = data.poem;
      if (panelDesc) panelDesc.textContent = data.desc;
      if (panelTags) {
        panelTags.replaceChildren();
        data.tags.forEach(function (tag) {
          var li = document.createElement('li');
          li.textContent = tag;
          panelTags.appendChild(li);
        });
      }
    }

    function select(index, focusTab) {
      index = ((index % tabs.length) + tabs.length) % tabs.length;
      if (index === current) {
        if (focusTab) tabs[index].focus();
        return;
      }
      current = index;
      tabs.forEach(function (tab, i) {
        var active = i === index;
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
        tab.tabIndex = active ? 0 : -1;
      });
      panel.setAttribute('aria-labelledby', tabs[index].id);
      if (focusTab) tabs[index].focus();
      if (audio) audio.tone('tab');

      window.clearTimeout(switchTimer);
      if (reduceMotion) {
        apply(index);
        panel.classList.remove('is-switching');
        if (core) core.classList.remove('is-switching');
        return;
      }
      panel.classList.add('is-switching');
      if (core) core.classList.add('is-switching');
      switchTimer = window.setTimeout(function () {
        apply(index);
        panel.classList.remove('is-switching');
        if (core) core.classList.remove('is-switching');
      }, 200);
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function () { select(index, false); });
      tab.addEventListener('keydown', function (event) {
        var next = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index + 1;
        else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index - 1;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        if (next === null) return;
        event.preventDefault();
        select(next, true);
      });
    });

    panel.setAttribute('aria-live', 'polite');
    apply(0);
  }

  /* ----------------------------------------------------------------------
     Letter
     ---------------------------------------------------------------------- */
  function initLetter() {
    var toggle = $('#letterToggle');
    var toggleText = $('#letterToggleText');
    var paper = $('#letterPaper');
    var inner = $('#letterPaperInner');
    var envelope = $('#envelope');
    if (!toggle || !paper || !inner) return;
    var open = false;
    inner.setAttribute('aria-hidden', 'true');

    toggle.addEventListener('click', function () {
      open = !open;
      paper.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (toggleText) toggleText.textContent = open ? '收起这封信' : '拆开这封信';
      inner.setAttribute('aria-hidden', open ? 'false' : 'true');
      if (envelope) envelope.classList.toggle('is-open', open);
      if (audio) audio.tone(open ? 'open' : 'close');
    });
  }

  /* ----------------------------------------------------------------------
     Fortune slip
     ---------------------------------------------------------------------- */
  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawSpaced(ctx, text, cx, baseline, font, color, spacing) {
    ctx.save();
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    var chars = Array.from(text);
    var widths = chars.map(function (ch) { return ctx.measureText(ch).width; });
    var total = widths.reduce(function (sum, width) { return sum + width; }, 0) + Math.max(0, chars.length - 1) * spacing;
    var x = cx - total / 2;
    chars.forEach(function (ch, index) {
      ctx.fillText(ch, x, baseline);
      x += widths[index] + spacing;
    });
    ctx.restore();
  }

  function drawPosterSpark(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x + r * 0.16, y - r * 0.16, x + r, y);
    ctx.quadraticCurveTo(x + r * 0.16, y + r * 0.16, x, y + r);
    ctx.quadraticCurveTo(x - r * 0.16, y + r * 0.16, x - r, y);
    ctx.quadraticCurveTo(x - r * 0.16, y - r * 0.16, x, y - r);
    ctx.fill();
    ctx.restore();
  }

  function createFortunePoster(fortune) {
    return new Promise(function (resolve, reject) {
      var canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1440;
      var ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas is not supported'));
        return;
      }

      function paint() {
        // Deep sky ground
        var sky = ctx.createLinearGradient(0, 0, 1080, 1440);
        sky.addColorStop(0, '#101a33');
        sky.addColorStop(0.46, '#090f20');
        sky.addColorStop(1, '#14101c');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, 1080, 1440);

        var glow = ctx.createRadialGradient(540, 480, 20, 540, 480, 690);
        glow.addColorStop(0, 'rgba(236, 201, 141, 0.23)');
        glow.addColorStop(0.5, 'rgba(128, 110, 178, 0.09)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, 1080, 1440);

        // Watermark year
        ctx.save();
        ctx.font = '500 520px "Cormorant Garamond", "Times New Roman", serif';
        ctx.fillStyle = 'rgba(236, 201, 141, 0.035)';
        ctx.textAlign = 'center';
        ctx.fillText('2027', 540, 1080);
        ctx.restore();

        // Stars
        var seed = 20270101;
        function rnd() {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          return seed / 4294967296;
        }
        var i;
        for (i = 0; i < 160; i++) {
          var sx = rnd() * 1080;
          var sy = rnd() * 1440;
          var sr = rnd() * 1.7 + 0.3;
          ctx.fillStyle = 'rgba(248, 232, 204, ' + (rnd() * 0.5 + 0.12) + ')';
          ctx.beginPath();
          ctx.arc(sx, sy, sr, 0, TAU);
          ctx.fill();
        }
        drawPosterSpark(ctx, 152, 250, 15, 'rgba(236, 201, 141, 0.76)');
        drawPosterSpark(ctx, 912, 246, 10, 'rgba(236, 201, 141, 0.55)');
        drawPosterSpark(ctx, 890, 1182, 14, 'rgba(180, 173, 255, 0.6)');
        drawPosterSpark(ctx, 186, 1120, 8, 'rgba(140, 233, 214, 0.55)');

        // Double border
        ctx.strokeStyle = 'rgba(236, 201, 141, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(48, 48, 984, 1344);
        ctx.strokeStyle = 'rgba(236, 201, 141, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(72, 72, 936, 1296);

        // Corner ornaments
        function corner(x, y, dx, dy) {
          ctx.beginPath();
          ctx.moveTo(x + dx * 42, y);
          ctx.lineTo(x, y);
          ctx.lineTo(x, y + dy * 42);
          ctx.strokeStyle = 'rgba(236, 201, 141, 0.68)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        corner(72, 72, 1, 1);
        corner(1008, 72, -1, 1);
        corner(72, 1368, 1, -1);
        corner(1008, 1368, -1, -1);

        // Header
        drawSpaced(ctx, 'LUMEN · 2027', 540, 146, '600 26px "Manrope", Arial, sans-serif', 'rgba(236, 201, 141, 0.8)', 8);
        drawSpaced(ctx, '光启新元', 540, 190, '400 24px "Noto Serif SC", serif', 'rgba(248, 241, 228, 0.46)', 18);
        drawPosterSpark(ctx, 540, 244, 22, 'rgba(236, 201, 141, 0.93)');

        // Document title
        drawSpaced(ctx, '新岁签', 540, 330, '600 54px "Noto Serif SC", serif', '#f5e8d0', 22);
        ctx.strokeStyle = 'rgba(236, 201, 141, 0.32)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(378, 310);
        ctx.lineTo(482, 310);
        ctx.moveTo(598, 310);
        ctx.lineTo(702, 310);
        ctx.stroke();

        drawSpaced(ctx, '第 ' + fortune.no + ' 签', 540, 402, '400 28px "Noto Serif SC", serif', 'rgba(236, 201, 141, 0.82)', 6);

        // Main title
        drawSpaced(ctx, fortune.title, 540, 608, '600 166px "Noto Serif SC", serif', '#f6ead4', 22);
        drawSpaced(ctx, fortune.en, 540, 674, '500 38px "Cormorant Garamond", "Noto Serif SC", serif', 'rgba(236, 201, 141, 0.82)', 11);

        // Divider
        ctx.strokeStyle = 'rgba(236, 201, 141, 0.34)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(346, 738);
        ctx.lineTo(514, 738);
        ctx.moveTo(566, 738);
        ctx.lineTo(734, 738);
        ctx.stroke();
        drawPosterSpark(ctx, 540, 738, 10, 'rgba(236, 201, 141, 0.8)');

        // Poem
        var lines = fortune.poem.split('\n');
        ctx.save();
        ctx.font = '400 43px "Noto Serif SC", serif';
        ctx.fillStyle = '#eddfc6';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        var lineGap = 86;
        var firstY = 884 - ((lines.length - 1) * lineGap) / 2;
        lines.forEach(function (line, index) {
          ctx.fillText(line, 540, firstY + index * lineGap, 880);
        });
        ctx.restore();

        // Tags
        var tagFont = '500 27px "Noto Sans SC", "Microsoft YaHei", sans-serif';
        ctx.save();
        ctx.font = tagFont;
        var pillHeight = 54;
        var pillGap = 20;
        var widths = fortune.tags.map(function (tag) { return ctx.measureText(tag).width + 44; });
        var totalWidth = widths.reduce(function (sum, width) { return sum + width; }, 0) + pillGap * Math.max(0, fortune.tags.length - 1);
        var pillX = 540 - totalWidth / 2;
        var pillY = 1000;
        fortune.tags.forEach(function (tag, index) {
          roundRectPath(ctx, pillX, pillY, widths[index], pillHeight, 27);
          ctx.fillStyle = 'rgba(236, 201, 141, 0.07)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(236, 201, 141, 0.42)';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = 'rgba(246, 222, 181, 0.9)';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(tag, pillX + widths[index] / 2, pillY + pillHeight / 2 + 1);
          pillX += widths[index] + pillGap;
        });
        ctx.restore();

        // Small closing line
        drawSpaced(ctx, '愿新岁 · 皆得所愿', 540, 1128, '400 28px "Noto Serif SC", serif', 'rgba(236, 201, 141, 0.7)', 6);

        // Red seal
        ctx.save();
        ctx.translate(862, 1128);
        ctx.rotate(7 * Math.PI / 180);
        roundRectPath(ctx, -46, -46, 92, 92, 7);
        ctx.fillStyle = 'rgba(162, 59, 46, 0.14)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(202, 89, 72, 0.82)';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = 'rgba(224, 114, 94, 0.92)';
        ctx.font = '600 46px "Noto Serif SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('吉', 0, 3);
        ctx.restore();

        // Signature
        ctx.strokeStyle = 'rgba(236, 201, 141, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(340, 1186);
        ctx.lineTo(740, 1186);
        ctx.stroke();

        drawSpaced(ctx, 'LUMEN 2027 · 光启新元', 540, 1236, '400 25px "Noto Serif SC", serif', 'rgba(248, 241, 228, 0.72)', 6);
        drawSpaced(ctx, 'HAPPY NEW YEAR 2027', 540, 1280, '500 28px "Cormorant Garamond", serif', 'rgba(236, 201, 141, 0.7)', 8);
    drawSpaced(ctx, 'zhufu.openmc.qzz.io', 540, 1340, '400 19px "Manrope", Arial, sans-serif', 'rgba(248, 241, 228, 0.36)', 2);

        canvas.toBlob(function (blob) {
          if (blob) resolve(blob);
          else reject(new Error('Could not generate poster'));
        }, 'image/png');
      }

      var fontWaits = [];
      if (document.fonts && document.fonts.load) {
        [
          '600 166px "Noto Serif SC"',
          '600 54px "Noto Serif SC"',
          '400 43px "Noto Serif SC"',
          '500 27px "Noto Sans SC"',
          '500 38px "Cormorant Garamond"'
        ].forEach(function (font) {
          try { fontWaits.push(document.fonts.load(font)); } catch (error) { /* ignore */ }
        });
      }
      Promise.all(fontWaits).catch(function () { /* use fallback fonts */ }).then(function () {
        window.requestAnimationFrame(function () {
          try { paint(); } catch (error) { reject(error); }
        });
      });
    });
  }

  function initFortune() {
    var card = $('#fortuneCard');
    var cardInner = $('#fortuneCardInner');
    var scene = $('#fortuneStage');
    var drawBtn = $('#drawFortuneBtn');
    var saveBtn = $('#saveFortuneBtn');
    var drawLabel = $('#drawFortuneLabel');
    var hint = $('#fortuneHint');
    var reading = $('#fortuneReading');
    var readingLabel = $('#readingLabel');
    var readingTitle = $('#readingTitle');
    var readingText = $('#readingText');
    var readingFacts = $('#readingFacts');
    var readingYi = $('#readingYi');
    var readingJi = $('#readingJi');
    var readingColor = $('#readingColor');
    var fortuneNo = $('#fortuneNo');
    var fortuneTitle = $('#fortuneTitle');
    var fortuneEn = $('#fortuneEn');
    var fortunePoem = $('#fortunePoem');
    var fortuneTags = $('#fortuneCardTags');
    if (!card || !drawBtn) return;

    var current = 0;
    var drawing = false;
    var timers = [];

    function applyCard(fortune) {
      if (fortuneNo) fortuneNo.textContent = fortune.no;
      if (fortuneTitle) fortuneTitle.textContent = fortune.title;
      if (fortuneEn) fortuneEn.textContent = fortune.en;
      if (fortunePoem) fortunePoem.textContent = fortune.poem;
      if (fortuneTags) {
        fortuneTags.replaceChildren();
        fortune.tags.forEach(function (tag) {
          var span = document.createElement('span');
          span.textContent = tag;
          fortuneTags.appendChild(span);
        });
      }
      card.setAttribute('aria-label', '2027 新岁签：第 ' + fortune.no + ' 签「' + fortune.title + '」，' + fortune.en + '。' + fortune.poem.replace('\n', ' '));
    }

    function clearTimers() {
      timers.forEach(function (timer) { window.clearTimeout(timer); });
      timers = [];
    }

    applyCard(FORTUNES[0]);

    drawBtn.addEventListener('click', function () {
      if (drawing) return;
      drawing = true;
      drawBtn.disabled = true;
      if (saveBtn) saveBtn.hidden = true;
      clearTimers();

      var index;
      do {
        index = Math.floor(Math.random() * FORTUNES.length);
      } while (index === current && FORTUNES.length > 1);
      current = index;
      var fortune = FORTUNES[index];

      card.classList.add('is-reset');
      card.classList.remove('is-flipped', 'is-drawing');
      void card.offsetWidth;
      card.classList.remove('is-reset');

      applyCard(fortune);
      if (cardInner) {
        void cardInner.offsetWidth;
      }
      card.classList.add('is-drawing');
      if (scene) scene.classList.add('is-shuffling');
      if (reading) {
        reading.classList.add('is-updating');
        reading.classList.remove('is-revealed');
      }
      if (readingLabel) readingLabel.textContent = '启签中 · DRAWING YOUR FORTUNE';
      if (readingTitle) readingTitle.textContent = '星光正在为你挑选…';
      if (readingText) readingText.textContent = '闭眼三秒，让心愿先抵达。';
      if (readingFacts) readingFacts.hidden = true;
      if (hint) hint.textContent = '签已落定，静候星光翻转的一刻。';
      if (audio) audio.tone('draw');

      timers.push(window.setTimeout(function () {
        card.classList.add('is-flipped');
      }, 520));

      timers.push(window.setTimeout(function () {
        card.classList.remove('is-drawing');
        if (scene) scene.classList.remove('is-shuffling');
        if (reading) {
          reading.classList.remove('is-updating');
          reading.classList.add('is-revealed');
        }
        if (readingLabel) readingLabel.textContent = '第 ' + fortune.no + ' 签 · ' + fortune.en;
        if (readingTitle) readingTitle.textContent = '「' + fortune.title + '」';
        if (readingText) readingText.textContent = fortune.text;
        if (readingYi) readingYi.textContent = fortune.yi;
        if (readingJi) readingJi.textContent = fortune.ji;
        if (readingColor) readingColor.textContent = fortune.color;
        if (readingFacts) readingFacts.hidden = false;
        if (saveBtn) {
          saveBtn.hidden = false;
          saveBtn.disabled = false;
        }
        drawBtn.disabled = false;
        drawing = false;
        if (drawLabel) drawLabel.textContent = '再抽一支';
        if (hint) hint.textContent = '新岁签已送达 · 愿这份好运伴你一整年。';
      }, 1450));
    });

    if (saveBtn) {
      saveBtn.addEventListener('click', function () {
        if (saveBtn.disabled) return;
        saveBtn.disabled = true;
        var fortune = FORTUNES[current];
        createFortunePoster(fortune).then(function (blob) {
          var url = URL.createObjectURL(blob);
          var link = document.createElement('a');
          link.href = url;
          link.download = 'LUMEN-2027-新岁签-' + fortune.title + '.png';
          document.body.appendChild(link);
          link.click();
          link.remove();
          window.setTimeout(function () { URL.revokeObjectURL(url); }, 6000);
          showToast('新岁签海报已生成，愿你签收这份好运');
          if (audio) audio.tone('wish');
        }).catch(function () {
          showToast('海报生成失败，请稍后再试');
        }).then(function () {
          saveBtn.disabled = false;
        });
      });
    }
  }

  /* ----------------------------------------------------------------------
     Wishes
     ---------------------------------------------------------------------- */
  function initWishes() {
    var form = $('#wishForm');
    var textarea = $('#wishText');
    var nameInput = $('#wishName');
    var charCount = $('#wishCharCount');
    var errorEl = $('#wishError');
    var tagButtons = $$('#wishTags .wish-tag');
    var wall = $('#wishWall');
    var wishCount = $('#wishCount');
    var wishWallCount = $('#wishWallCount');
    var canvas = $('#wishCanvas');
    var tooltip = $('#wishTooltip');
    var selectedTag = '平安';
    var customWishes = [];
    var allWishes = [];
    var sky = null;

    try {
      var stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored) {
        var parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          customWishes = parsed.filter(function (item) {
            return item && typeof item === 'object' && typeof item.text === 'string' && item.text.trim() && item.text.length <= 60;
          }).slice(-20).map(function (item, index) {
            var tag = Object.prototype.hasOwnProperty.call(TAG_COLORS, item.tag) ? item.tag : '平安';
            return {
              id: typeof item.id === 'string' && item.id ? item.id : 'local-' + Date.now() + '-' + index,
              name: (typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 12) : '匿名'),
              text: item.text.trim(),
              tag: tag,
              color: TAG_COLORS[tag],
              createdAt: typeof item.createdAt === 'number' ? item.createdAt : Date.now(),
              mine: true
            };
          });
        }
      }
    } catch (error) {
      customWishes = [];
    }

    function persistWishes() {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(customWishes));
        return true;
      } catch (error) {
        return false;
      }
    }

    function starIcon() {
      var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');
      var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M12 0c.5 7.5 4.5 11.5 12 12-7.5.5-11.5 4.5-12 12-.5-7.5-4.5-11.5-12-12C7.5 11.5 11.5 7.5 12 0Z');
      svg.appendChild(path);
      return svg;
    }

    function buildCard(wish, isNew) {
      var card = document.createElement('article');
      card.className = 'wish-card' + (wish.mine ? ' wish-card--mine' : '') + (isNew ? ' is-new' : '');
      card.style.setProperty('--star-color', wish.color);

      var top = document.createElement('div');
      top.className = 'wish-card__top';
      var tag = document.createElement('span');
      tag.className = 'wish-card__tag';
      tag.textContent = '#' + wish.tag;
      top.appendChild(tag);
      top.appendChild(starIcon());
      card.appendChild(top);

      var text = document.createElement('p');
      text.className = 'wish-card__text';
      text.textContent = wish.text;
      card.appendChild(text);

      var foot = document.createElement('footer');
      foot.className = 'wish-card__foot';
      var author = document.createElement('span');
      author.textContent = '— ' + wish.name;
      if (wish.mine) {
        var mine = document.createElement('span');
        mine.className = 'wish-card__mine';
        mine.textContent = 'MY WISH';
        author.appendChild(mine);
      }
      var small = document.createElement('small');
      small.textContent = 'WISH · 2027';
      foot.appendChild(author);
      foot.appendChild(small);
      card.appendChild(foot);
      return card;
    }

    function renderWall(newId) {
      if (!wall) return;
      wall.replaceChildren();
      allWishes.forEach(function (wish) {
        wall.appendChild(buildCard(wish, !!newId && wish.id === newId));
      });
      if (wishCount) wishCount.textContent = String(allWishes.length);
      if (wishWallCount) wishWallCount.textContent = allWishes.length + ' 个心愿正在发光';
      if (canvas) {
        canvas.setAttribute('aria-label', '心愿星空，现有 ' + allWishes.length + ' 颗星。每一颗星代表一个心愿。使用方向键可以查看每颗星的心愿，全部心愿也列在下方心愿墙。');
      }
    }

    function syncSky(newId) {
      if (sky) {
        sky.setWishes(allWishes, newId);
      }
    }

    allWishes = SEEDS.concat(customWishes);
    renderWall(null);
    if (canvas && window.LumenScene && window.LumenScene.WishSky) {
      sky = new window.LumenScene.WishSky(canvas, tooltip);
      sky.setWishes(allWishes);
    }

    tagButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        selectedTag = button.getAttribute('data-tag') || '平安';
        tagButtons.forEach(function (item) {
          item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
        });
        if (audio) audio.tone('pop');
      });
    });

    function hideError() {
      if (!errorEl) return;
      errorEl.hidden = true;
      errorEl.textContent = '';
      if (textarea) {
        textarea.classList.remove('is-invalid');
        textarea.removeAttribute('aria-invalid');
      }
    }

    function showError(message) {
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.hidden = false;
      }
      if (textarea) {
        textarea.classList.add('is-invalid');
        textarea.setAttribute('aria-invalid', 'true');
      }
      if (audio) audio.tone('error');
    }

    if (textarea) {
      textarea.addEventListener('input', function () {
        if (charCount) charCount.textContent = textarea.value.length + ' / 60';
        hideError();
      });
    }
    if (nameInput) {
      nameInput.addEventListener('input', hideError);
    }

    if (form) {
      form.addEventListener('submit', function (event) {
        event.preventDefault();
        hideError();
        var text = textarea ? textarea.value.trim() : '';
        var name = nameInput ? nameInput.value.trim().slice(0, 12) : '';
        if (!text) {
          showError('写下一句心愿，再点亮它吧。');
          if (textarea) textarea.focus();
          return;
        }
        if (text.length > 60) {
          showError('心愿最多 60 个字，把最重要的那句留下吧。');
          if (textarea) textarea.focus();
          return;
        }

        var id = 'w-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
        var wish = {
          id: id,
          name: name || '匿名',
          text: text,
          tag: selectedTag,
          color: TAG_COLORS[selectedTag] || TAG_COLORS['平安'],
          createdAt: Date.now(),
          mine: true
        };
        customWishes.push(wish);
        if (customWishes.length > 20) customWishes.shift();
        var saved = persistWishes();
        allWishes = SEEDS.concat(customWishes);
        renderWall(id);
        syncSky(id);
        form.reset();
        if (charCount) charCount.textContent = '0 / 60';
        hideError();
        if (audio) audio.tone('wish');
        showToast(saved ? '心愿已点亮，正在星河中为你闪耀' : '心愿已点亮（本次浏览有效，未能写入本地存储）');

        // Keep the chosen tag for the next wish; reset any invalid border state.
        if (textarea) textarea.classList.remove('is-invalid');
      });
    }
  }

  /* ----------------------------------------------------------------------
     Finale
     ---------------------------------------------------------------------- */
  function initFinale() {
    var canvas = $('#fireworksCanvas');
    var section = $('#finale');
    var button = $('#fireworksBtn');
    var label = $('#fireworksBtnLabel');
    if (!canvas || !section || !window.LumenScene) return;
    var fireworks = new window.LumenScene.Fireworks(canvas);
    var introShown = false;
    var busy = false;
    var busyTimer = 0;

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(function (entries) {
        var entry = entries[0];
        if (entry.isIntersecting) {
          fireworks.setActive(true);
          if (!introShown) {
            introShown = true;
            fireworks.show('gentle');
          }
        } else {
          fireworks.setActive(false);
        }
      }, { threshold: 0.22 });
      observer.observe(section);
    }

    if (button) {
      button.addEventListener('click', function () {
        if (busy) return;
        busy = true;
        button.disabled = true;
        fireworks.show('grand');
        if (audio) audio.tone('firework');
        if (label) label.textContent = '烟花绽放中…';
        window.clearTimeout(busyTimer);
        busyTimer = window.setTimeout(function () {
          busy = false;
          button.disabled = false;
          if (label) label.textContent = '再放一场';
        }, reduceMotion ? 1600 : 4600);
      });
    }
  }

  /* ----------------------------------------------------------------------
     Copy blessing
     ---------------------------------------------------------------------- */
  function initCopy() {
    var button = $('#copyWishBtn');
    if (!button) return;
    var label = button.querySelector('span');
    var original = label ? label.textContent : '';
    var resetTimer = 0;

    var BLESSING_TEXT = [
      '【2027 新年快乐】',
      '新岁，向光而行。',
      '愿所有奔赴，都有回响；愿每一束微光，都长成星河。',
      '愿你在新的一年，所求皆如愿，所行化坦途。',
      '—— LUMEN 2027 · 光启新元',
      'https://zhufu.openmc.qzz.io/'
    ].join('\n');

    function fallbackCopy(text) {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.cssText = 'position:fixed;top:-1000px;left:-1000px;opacity:0;';
      document.body.appendChild(area);
      area.select();
      var succeeded = false;
      try { succeeded = document.execCommand('copy'); } catch (error) { succeeded = false; }
      area.remove();
      return succeeded;
    }

    button.addEventListener('click', function () {
      var copy;
      if (navigator.clipboard && window.isSecureContext) {
        copy = navigator.clipboard.writeText(BLESSING_TEXT).then(function () { return true; }).catch(function () { return fallbackCopy(BLESSING_TEXT); });
      } else {
        copy = Promise.resolve(fallbackCopy(BLESSING_TEXT));
      }
      copy.then(function (ok) {
        if (ok) {
          showToast('祝福已复制，去分享给想念的人吧');
          if (audio) audio.tone('copy');
          if (label) {
            label.textContent = '已复制 · 去分享吧';
            window.clearTimeout(resetTimer);
            resetTimer = window.setTimeout(function () {
              label.textContent = original;
            }, 2600);
          }
        } else {
          showToast('复制失败，请手动选择文字复制');
        }
      });
    });
  }

  /* ----------------------------------------------------------------------
     Stars behind everything
     ---------------------------------------------------------------------- */
  function initStarfield() {
    var canvas = $('#cosmos');
    if (!canvas || !window.LumenScene) return;
    new window.LumenScene.Starfield(canvas);
  }

  /* ----------------------------------------------------------------------
     Boot
     ---------------------------------------------------------------------- */
  function init() {
    var tasks = [initLoader, initCountdown, initNavigation, initReveal, initHeroLight, initScrollProgress, initSound, initBlessings, initLetter, initFortune, initWishes, initFinale, initCopy, initStarfield];
    tasks.forEach(function (task) {
      try {
        task();
      } catch (error) {
        // Keep the rest of the page alive; surface details in the console for debugging.
        if (window.console && console.error) console.error('[LUMEN 2027]', error);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
