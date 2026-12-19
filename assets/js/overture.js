/* ==========================================================================
   LUMEN 2027 · OVERTURE
   The ceremonial threshold between the loading veil and the New Year.
   Loaded after the visual engines and before the main experience.
   ========================================================================== */
(function () {
  'use strict';

  var STORE_KEY = 'lumen2027.entered';
  var gate = null;
  var enterButton = null;
  var quietButton = null;
  var isOpen = false;
  var isLeaving = false;
  var closeTimer = null;
  var reduceMotion = false;
  var focusTimer = null;

  try {
    reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  } catch (error) {
    reduceMotion = false;
  }

  function rememberEntrance() {
    try {
      window.sessionStorage.setItem(STORE_KEY, '1');
    } catch (error) {
      /* Private browsing — the gate simply stays available next refresh. */
    }
  }

  function wasEntered() {
    try {
      return window.sessionStorage.getItem(STORE_KEY) === '1';
    } catch (error) {
      return false;
    }
  }

  function hashTarget() {
    var raw = (window.location.hash || '').replace(/^#/, '');
    if (!raw || raw === 'home' || raw === 'main') return null;
    try {
      return document.getElementById(decodeURIComponent(raw));
    } catch (error) {
      return null;
    }
  }

  function backgroundNodes() {
    return [
      document.getElementById('siteHeader'),
      document.getElementById('main'),
      document.getElementById('siteFooter'),
      document.querySelector('.site-footer'),
      document.querySelector('.skip-link'),
      document.querySelector('.scroll-progress'),
      document.querySelector('.chapter-rail')
    ].filter(function (node, index, list) {
      return !!node && list.indexOf(node) === index;
    });
  }

  function setBackgroundInert(on) {
    backgroundNodes().forEach(function (node) {
      if (on) {
        node.setAttribute('inert', '');
      } else {
        node.removeAttribute('inert');
      }
    });
  }

  function queueFocus(element, delay) {
    window.clearTimeout(focusTimer);
    if (!element) return;
    focusTimer = window.setTimeout(function () {
      if (!isOpen && isLeaving) return;
      try {
        element.focus({ preventScroll: true });
      } catch (error) {
        element.focus();
      }
    }, delay || 0);
  }

  function finishLeaving() {
    if (!gate) return;
    gate.classList.remove('is-active', 'is-leaving');
    gate.setAttribute('aria-hidden', 'true');
    gate.setAttribute('inert', '');
    document.body.classList.remove('gate-leaving');
    isLeaving = false;
    setBackgroundInert(false);
    var main = document.getElementById('main');
    if (main) {
      if (!main.hasAttribute('tabindex')) main.setAttribute('tabindex', '-1');
      try {
        main.focus({ preventScroll: true });
      } catch (error) {
        main.focus();
      }
    }
  }

  function closeGateFade() {
    window.clearTimeout(closeTimer);
    isOpen = false;
    isLeaving = true;
    document.body.classList.remove('gate-open');
    document.body.classList.add('is-ready', 'gate-leaving');
    if (!gate || reduceMotion) {
      finishLeaving();
      return;
    }
    gate.classList.add('is-leaving');
    gate.classList.remove('is-active');
    closeTimer = window.setTimeout(finishLeaving, 1050);
  }

  function commitEntrance(playSound) {
    if (!isOpen && !wasEntered()) return;
    rememberEntrance();

    if (playSound) {
      var soundToggle = document.getElementById('soundToggle');
      if (soundToggle && soundToggle.getAttribute('aria-pressed') !== 'true') {
        try {
          soundToggle.click();
        } catch (error) {
          /* An audio permission refusal must never block entry. */
        }
      }
    }

    closeGateFade();
  }

  function skipEntrance(target) {
    rememberEntrance();
    window.clearTimeout(focusTimer);
    isOpen = false;
    isLeaving = false;
    window.clearTimeout(closeTimer);
    document.body.classList.add('is-ready');
    document.body.classList.remove('gate-open', 'gate-leaving');
    setBackgroundInert(false);
    if (gate) {
      gate.classList.remove('is-active', 'is-leaving');
      gate.setAttribute('aria-hidden', 'true');
      gate.setAttribute('inert', '');
    }
    if (target) {
      window.setTimeout(function () {
        try {
          target.scrollIntoView({ block: 'start' });
        } catch (error) {
          target.scrollIntoView();
        }
      }, 80);
    }
  }

  function open() {
    if (isOpen || isLeaving) return;
    var target = hashTarget();
    if (!gate) {
      document.body.classList.add('is-ready');
      return;
    }
    if (reduceMotion || wasEntered() || target) {
      skipEntrance(target);
      return;
    }

    isOpen = true;
    isLeaving = false;
    document.body.classList.add('gate-open');
    setBackgroundInert(true);
    gate.removeAttribute('inert');
    gate.setAttribute('aria-hidden', 'false');
    if (window.scrollY) window.scrollTo(0, 0);

    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        if (!isOpen) return;
        gate.classList.add('is-active');
        queueFocus(enterButton, 620);
      });
    });
  }

  function onGateKeydown(event) {
    if (!isOpen) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      commitEntrance(false);
      return;
    }
    if (event.key !== 'Tab') return;
    var items = Array.prototype.slice.call(gate.querySelectorAll('button:not([disabled]), [href]')).filter(function (el) {
      return el.getClientRects().length > 0;
    });
    if (!items.length) return;
    var first = items[0];
    var last = items[items.length - 1];
    if (event.shiftKey && (document.activeElement === first || !gate.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function init() {
    gate = document.getElementById('overture');
    enterButton = document.getElementById('overtureEnter');
    quietButton = document.getElementById('overtureQuiet');
    if (!gate) return;

    gate.addEventListener('click', function (event) {
      if (event.target.closest('#overtureEnter')) {
        event.preventDefault();
        commitEntrance(true);
      } else if (event.target.closest('#overtureQuiet')) {
        event.preventDefault();
        commitEntrance(false);
      }
    });
    gate.addEventListener('keydown', onGateKeydown);

    if (enterButton) enterButton.disabled = false;
    if (quietButton) quietButton.disabled = false;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.LumenOverture = {
    open: open,
    skip: function () { skipEntrance(hashTarget()); },
    enter: function () { commitEntrance(true); },
    isOpen: function () { return isOpen; },
    hasEntered: wasEntered
  };
})();
