/* ==========================================================================
   LUMEN 2027 · EXPERIENCE LAYER
   The chapter rail, ambient progress state and small connective gestures.
   Kept separate from app.js so every chapter remains an independent module.
   ========================================================================== */
(function () {
  'use strict';

  function initChapterRail() {
    var main = document.getElementById('main');
    if (!main) return;
    var links = Array.prototype.slice.call(document.querySelectorAll('.primary-nav a[data-nav]'));
    if (!links.length) return;

    var chapters = links.map(function (link, index) {
      var id = (link.getAttribute('href') || '').replace('#', '');
      return {
        id: id,
        label: link.textContent.trim() || id,
        number: ('0' + (index + 1)).slice(-2),
        section: id ? document.getElementById(id) : null,
        link: link
      };
    }).filter(function (chapter) { return !!chapter.section; });
    if (!chapters.length) return;

    var rail = document.createElement('nav');
    rail.className = 'chapter-rail';
    rail.setAttribute('aria-label', '章节轨道');
    rail.setAttribute('data-chapter-rail', '');
    chapters.forEach(function (chapter) {
      var item = document.createElement('a');
      item.className = 'chapter-rail__item';
      item.href = '#' + chapter.id;
      item.setAttribute('data-rail-target', chapter.id);
      item.setAttribute('aria-label', chapter.number + ' ' + chapter.label);
      item.innerHTML = '<span class="chapter-rail__num" aria-hidden="true">' + chapter.number + '</span>' +
        '<span class="chapter-rail__label" aria-hidden="true">' + chapter.label + '</span>' +
        '<i class="chapter-rail__mark" aria-hidden="true"></i>';
      item.addEventListener('click', function () {
        setActive(chapter.id);
      });
      rail.appendChild(item);
    });
    var footer = document.querySelector('.site-footer');
    if (footer && footer.parentNode) footer.parentNode.insertBefore(rail, footer);
    else document.body.appendChild(rail);

    var items = Array.prototype.slice.call(rail.querySelectorAll('.chapter-rail__item'));
    var currentId = '';
    function setActive(id) {
      if (!id || id === currentId) return;
      currentId = id;
      items.forEach(function (item) {
        var active = item.getAttribute('data-rail-target') === id;
        item.classList.toggle('is-active', active);
        if (active) item.setAttribute('aria-current', 'location');
        else item.removeAttribute('aria-current');
      });
      links.forEach(function (link) {
        link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
      });
    }

    var ticking = false;
    function measure() {
      ticking = false;
      var mid = window.innerHeight * 0.44;
      var chosen = chapters[0];
      for (var i = 0; i < chapters.length; i++) {
        var rect = chapters[i].section.getBoundingClientRect();
        if (rect.top <= mid) chosen = chapters[i];
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 3) {
        chosen = chapters[chapters.length - 1];
      }
      setActive(chosen.id);
    }
    function requestMeasure() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(measure);
    }
    window.addEventListener('scroll', requestMeasure, { passive: true });
    window.addEventListener('resize', requestMeasure, { passive: true });
    window.addEventListener('hashchange', requestMeasure);
    measure();
  }

  /* A tiny, optional keyboard overture: press "Enter" on the logo lockup
     to send a shooting star across the hero. Purely decorative, never required. */
  function initShootingStar() {
    var hero = document.getElementById('home');
    if (!hero) return;
    var reduce = false;
    try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { reduce = false; }
    if (reduce) return;

    var star = null;
    var busy = false;
    function shoot() {
      if (busy) return;
      busy = true;
      star = document.createElement('span');
      star.className = 'hero__wish-star';
      star.setAttribute('aria-hidden', 'true');
      var startX = 14 + Math.random() * 38;
      star.style.left = startX + '%';
      star.style.top = (10 + Math.random() * 22) + '%';
      hero.appendChild(star);
      window.setTimeout(function () {
        if (star && star.parentNode) star.parentNode.removeChild(star);
        star = null;
        busy = false;
      }, 1900);
    }
    var logo = document.querySelector('.brand');
    if (!logo) return;
    logo.addEventListener('dblclick', shoot);
    hero.addEventListener('pointermove', function (event) {
      if (event.pointerType !== 'mouse' || busy) return;
      if (Math.random() < 0.004) shoot();
    }, { passive: true });
  }

  function init() {
    try { initChapterRail(); } catch (error) { /* rail is an enhancement */ }
    try { initShootingStar(); } catch (error) { /* decorative only */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
