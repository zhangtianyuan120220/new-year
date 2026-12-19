/* ==========================================================================
   LUMEN 2027 · 06 2027 时光星历 / THE ALMANAC
   A twelve-moon dial. Progressive enhancement on top of the static almanac.
   - WAI-ARIA tabs: roving tabindex, ← → Home End (automatic activation)
   - Prev / next buttons wrap around the year
   - Horizontal touch swipe on the whole stage (does not block vertical scroll)
   - window.LumenAlmanac: select(index 0-11) / goTo(month 1-12) / next() / prev()
     / getState() / count / root — plus a bubbling `almanac:change` CustomEvent.
   No dependencies. Silently stands down when the section is absent or incomplete.
   ========================================================================== */
(function () {
  'use strict';

  var DEFAULT_ACCENT = '#f3d6a0';

  function nowMs() {
    return window.performance && typeof window.performance.now === 'function'
      ? window.performance.now()
      : Date.now();
  }

  function initAlmanac(section) {
    if (!section || section.getAttribute('data-almanac-ready') === 'true') return null;

    var tabs = Array.prototype.slice.call(section.querySelectorAll('[role="tab"][data-month]'));
    if (!tabs.length) return null;

    var panels = tabs.map(function (tab) {
      var id = tab.getAttribute('aria-controls');
      return id ? document.getElementById(id) : null;
    });
    if (panels.some(function (panel) { return !panel; })) return null;

    var stage = section.querySelector('[data-almanac-stage]') || section;
    var tablist = tabs[0].parentElement;
    var arc = section.querySelector('#almanacArc');
    var core = section.querySelector('.almanac__core');
    var numEl = section.querySelector('#almanacCoreNum');
    var monthEl = section.querySelector('#almanacCoreMonth');
    var enEl = section.querySelector('#almanacCoreEn');
    var liveEl = section.querySelector('#almanac-live');
    var prevBtn = section.querySelector('[data-almanac-prev]');
    var nextBtn = section.querySelector('[data-almanac-next]');
    var total = tabs.length;
    var current = -1;
    var switchTimer = 0;
    var lastSwipeAt = -1e9;

    function wrap(value) {
      var n = Number(value);
      if (!isFinite(n)) return 0;
      n = Math.round(n);
      return ((n % total) + total) % total;
    }

    function pad(n) {
      return (n < 10 ? '0' : '') + n;
    }

    function announce(tab) {
      if (!liveEl) return;
      var cn = tab.getAttribute('data-month-cn') || '';
      var theme = tab.getAttribute('data-theme') || '';
      liveEl.textContent = '已翻至：' + cn + ' · ' + theme;
    }

    function setMonth(raw, options) {
      options = options || {};
      var index = wrap(raw);
      var initial = !!options.initial;

      if (index === current && !initial) {
        if (options.focus) tabs[index].focus();
        return current;
      }

      current = index;
      var activeTab = tabs[index];
      var activePanel = panels[index];

      tabs.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute('aria-selected', on ? 'true' : 'false');
        tab.tabIndex = on ? 0 : -1;
      });

      panels.forEach(function (panel, i) {
        var on = i === index;
        panel.classList.toggle('is-active', on);
        if (on) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', '');
      });

      var num = activeTab.getAttribute('data-num') || pad(index + 1);
      var cn = activeTab.getAttribute('data-month-cn') || '';
      var en = activeTab.getAttribute('data-month-en') || '';
      var theme = activeTab.getAttribute('data-theme') || '';
      var accent = activeTab.getAttribute('data-accent') || DEFAULT_ACCENT;

      if (numEl) numEl.textContent = num;
      if (monthEl) monthEl.textContent = cn + ' · ' + theme;
      if (enEl) enEl.textContent = en;

      section.style.setProperty('--al-accent', accent);
      section.style.setProperty('--al-index', String(index));

      if (arc) {
        var progress = ((index + 1) / total) * 100;
        arc.style.strokeDashoffset = String(Math.round((100 - progress) * 1000) / 1000);
      }

      if (core && !initial) {
        core.classList.remove('is-switching');
        void core.offsetWidth; /* restart the entrance animation */
        core.classList.add('is-switching');
        window.clearTimeout(switchTimer);
        switchTimer = window.setTimeout(function () {
          core.classList.remove('is-switching');
        }, 820);
      }

      if (options.focus) activeTab.focus();
      if (options.announce) announce(activeTab);

      if (!initial) {
        try {
          section.dispatchEvent(new CustomEvent('almanac:change', {
            bubbles: true,
            detail: {
              index: index,
              month: index + 1,
              num: num,
              monthCn: cn,
              monthEn: en,
              theme: theme,
              accent: accent,
              panelId: activePanel ? activePanel.id : ''
            }
          }));
        } catch (error) {
          /* very old browsers: no CustomEvent constructor — state still works */
        }
      }

      return current;
    }

    /* ---- pointer-free tab activation ---- */
    tablist.addEventListener('click', function (event) {
      var target = event.target;
      var tab = target && target.closest ? target.closest('[role="tab"]') : null;
      if (!tab || !tablist.contains(tab)) return;
      setMonth(tab.getAttribute('data-month'), { announce: false });
    });

    tablist.addEventListener('keydown', function (event) {
      var target = event.target;
      var tab = target && target.closest ? target.closest('[role="tab"]') : null;
      if (!tab || !tablist.contains(tab)) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      var next = null;
      switch (event.key) {
        case 'ArrowRight':
          next = current + 1;
          break;
        case 'ArrowLeft':
          next = current - 1;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = total - 1;
          break;
        default:
          return;
      }

      event.preventDefault();
      setMonth(next, { focus: true, announce: false });
    });

    /* ---- prev / next ---- */
    if (prevBtn) {
      prevBtn.addEventListener('click', function () {
        setMonth(current - 1, { announce: true });
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener('click', function () {
        setMonth(current + 1, { announce: true });
      });
    }

    /* ---- touch swipe (horizontal, tolerant of vertical scrolling) ---- */
    var touch = null;
    stage.addEventListener('touchstart', function (event) {
      if (event.touches && event.touches.length === 1) {
        touch = { x: event.touches[0].clientX, y: event.touches[0].clientY };
      } else {
        touch = null;
      }
    }, { passive: true });

    stage.addEventListener('touchend', function (event) {
      if (!touch || !event.changedTouches || !event.changedTouches.length) return;
      var point = event.changedTouches[0];
      var dx = point.clientX - touch.x;
      var dy = point.clientY - touch.y;
      touch = null;
      if (Math.abs(dx) >= 46 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        lastSwipeAt = nowMs();
        setMonth(current + (dx < 0 ? 1 : -1), { announce: true });
      }
    }, { passive: true });

    stage.addEventListener('touchcancel', function () {
      touch = null;
    }, { passive: true });

    /* swallow the synthetic click a swipe can leave behind */
    stage.addEventListener('click', function (event) {
      if (nowMs() - lastSwipeAt < 420) {
        event.preventDefault();
        event.stopPropagation();
      }
    }, true);

    /* ---- initial state ---- */
    var initialIndex = 0;
    for (var i = 0; i < tabs.length; i++) {
      if (tabs[i].getAttribute('aria-selected') === 'true') {
        initialIndex = i;
        break;
      }
    }
    setMonth(initialIndex, { initial: true });
    section.setAttribute('data-almanac-ready', 'true');

    var api = {
      root: section,
      count: total,
      /** zero-based index, 0 = January … 11 = December (wraps) */
      select: function (index) { return setMonth(index, { announce: false }); },
      /** one-based month number, 1 = January … 12 = December (wraps) */
      goTo: function (monthNumber) { return setMonth(Number(monthNumber) - 1, { announce: false }); },
      next: function () { return setMonth(current + 1, { announce: true }); },
      prev: function () { return setMonth(current - 1, { announce: true }); },
      getState: function () {
        var tab = tabs[current] || tabs[0];
        return {
          index: current,
          month: current + 1,
          num: tab.getAttribute('data-num'),
          monthCn: tab.getAttribute('data-month-cn'),
          monthEn: tab.getAttribute('data-month-en'),
          theme: tab.getAttribute('data-theme'),
          accent: tab.getAttribute('data-accent'),
          panelId: panels[current] ? panels[current].id : ''
        };
      }
    };

    window.LumenAlmanac = api;
    return api;
  }

  function boot() {
    var section = document.querySelector('#almanac[data-almanac], [data-almanac]');
    if (!section) return;
    try {
      initAlmanac(section);
    } catch (error) {
      if (window.console && typeof console.warn === 'function') {
        console.warn('[LumenAlmanac] 初始化失败：', error);
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, { once: true });
  } else {
    boot();
  }
})();
