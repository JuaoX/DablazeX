/* J. DablazeX — single-page interactions: theme, intro choreography, reveals, mobile nav, snow. */
(function () {
  'use strict';
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.hasAttribute('data-rm');
  var root = document.documentElement;
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* --------------------------------------------------------------------------
     Shared intro clock: drives the hero reveal, navbar stagger, scrim and
     the WebGL scene. Any early scroll, click or key press fast-forwards it.
     -------------------------------------------------------------------------- */
  var intro = { t: 0, scale: 1, done: false, cardsAt: 1, copyAt: 1.05, instrAt: 0.7, ffScale: 4 };
  window.JDIntro = intro;

  (function introChoreography() {
    var navItems = $$('#site-nav > div.flex > *');
    var heroScope = $('#inicio') || document;
    var heroCopy = $$('[data-reveal-group] [data-reveal]', heroScope);
    var scrim = $('[data-hero-scrim]');

    function showNav() {
      navItems.forEach(function (el) { el.classList.add('is-revealed'); });
    }
    function showCopy() {
      heroCopy.forEach(function (el) { el.classList.add('is-revealed'); });
    }
    function setScrim() {
      if (!scrim) return;
      var v = Math.max(0, Math.min(1, (intro.t - intro.cardsAt) / 0.9));
      scrim.style.opacity = String(v);
    }

    if (RM) {
      intro.t = 999;
      intro.done = true;
      showNav();
      showCopy();
      if (scrim) scrim.style.opacity = '1';
      return;
    }

    setScrim();
    var navShown = false;
    var copyShown = false;
    var introEnd = intro.cardsAt + 4 + 0.5; /* wave, flare and copy are all at rest by 5.5s */
    var evs = [
      ['wheel', { passive: true }],
      ['pointerdown', { passive: true }],
      ['keydown', false],
      ['touchstart', { passive: true }]
    ];
    function fastForward() {
      if (intro.done || intro.scale >= intro.ffScale) return;
      intro.scale = intro.ffScale;
      root.classList.add('intro-ff');
    }
    function stopFastForward() {
      evs.forEach(function (e) { window.removeEventListener(e[0], fastForward, e[1] || false); });
    }
    evs.forEach(function (e) { window.addEventListener(e[0], fastForward, e[1] || false); });

    var last = 0;
    function tick(now) {
      if (!last) last = now;
      var dt = Math.min(Math.max(0, now - last), 100);
      last = now;
      intro.t += (dt / 1000) * intro.scale;
      setScrim();
      if (!navShown && intro.t >= intro.instrAt) {
        navShown = true;
        showNav();
      }
      if (!copyShown && intro.t >= intro.copyAt) {
        copyShown = true;
        showCopy();
      }
      if (!intro.done && intro.t > intro.cardsAt + 3) {
        intro.done = true;
        stopFastForward();
      }
      if (intro.t < introEnd) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  /* --------------------------------------------------------------------------
     Scrollspy: the menu item matching the section in view stays highlighted
     (inverted). Clicking a menu item activates it immediately; manual
     scrolling (wheel/touch) hands control back to the scroll position.
     -------------------------------------------------------------------------- */
  var spySections = ['inicio', 'catalogo']
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);
  var spyLinks = $$('[data-spy-link]');
  var spyLockUntil = 0;
  function setActiveSpy(id) {
    spyLinks.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  function spyFromScroll() {
    if (!spySections.length || Date.now() < spyLockUntil) return;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var focus = y + window.innerHeight * 0.5;
    var current = spySections[0];
    spySections.forEach(function (s) { if (s.offsetTop <= focus) current = s; });
    if (current) setActiveSpy(current.id);
  }
  var spyRaf = 0;
  function spySchedule() {
    if (spyRaf) return;
    spyRaf = requestAnimationFrame(function () { spyRaf = 0; spyFromScroll(); });
  }
  if (spySections.length && spyLinks.length) {
    window.addEventListener('scroll', spySchedule, { passive: true });
    window.addEventListener('resize', spySchedule);
    window.addEventListener('load', spySchedule);
    spyLinks.forEach(function (a) {
      a.addEventListener('click', function () {
        var id = (a.getAttribute('href') || '').slice(1);
        if (!id) return;
        setActiveSpy(id);
        spyLockUntil = Date.now() + 900;
        setTimeout(spyFromScroll, 950);
      });
    });
    ['wheel', 'touchmove'].forEach(function (ev) {
      window.addEventListener(ev, function () { spyLockUntil = 0; }, { passive: true });
    });
    spyFromScroll();
  }

  /* Headline light follows the pointer (hero only) */
  var heroTitle = $('.jd-hero-title');
  var heroSection = $('#inicio');
  if (!RM && heroTitle && heroSection) {
    var titleRaf = 0;
    var titlePt = null;
    heroSection.addEventListener('pointermove', function (e) {
      titlePt = e;
      if (titleRaf) return;
      titleRaf = requestAnimationFrame(function () {
        titleRaf = 0;
        if (!titlePt) return;
        var r = heroTitle.getBoundingClientRect();
        if (!r.width || !r.height) return;
        var x = ((titlePt.clientX - r.left) / r.width) * 100;
        var y = ((titlePt.clientY - r.top) / r.height) * 100;
        heroTitle.style.setProperty('--mx', x.toFixed(1) + '%');
        heroTitle.style.setProperty('--my', y.toFixed(1) + '%');
      });
    }, { passive: true });
  }

  /* --------------------------------------------------------------------------
     Theme
     -------------------------------------------------------------------------- */
  var MOON = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide-moon h-4 w-4" aria-hidden="true"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>';
  var SUN = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide-sun h-4 w-4" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>';
  function isDark() {
    var t = root.getAttribute('data-theme');
    if (t === 'dark') return true;
    if (t === 'light') return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  function syncThemeUI() {
    var dark = isDark();
    $$('[data-theme-icon]').forEach(function (el) { el.innerHTML = dark ? SUN : MOON; });
  }
  syncThemeUI();
  $$('[data-theme-toggle]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var next = isDark() ? 'light' : 'dark';
      root.classList.add('theme-anim');
      root.setAttribute('data-theme', next);
      try { localStorage.setItem('jd-theme', next); } catch (e) {}
      syncThemeUI();
      setTimeout(function () { root.classList.remove('theme-anim'); }, 480);
    });
  });
  if (window.matchMedia) {
    var mq = window.matchMedia('(prefers-color-scheme: dark)');
    var onScheme = function () { if (!root.hasAttribute('data-theme')) syncThemeUI(); };
    if (mq.addEventListener) mq.addEventListener('change', onScheme);
  }

  /* --------------------------------------------------------------------------
     Scroll reveal + draw choreography (hero copy is handled by the intro clock)
     -------------------------------------------------------------------------- */
  var allReveal = $$('[data-reveal]');
  var revealEls = allReveal.filter(function (el) { return !el.closest('[data-reveal-group]'); });
  var drawEls = $$('[data-draw-rule],[data-draw-tick]');
  function revealAll() {
    allReveal.forEach(function (el) { el.classList.add('is-revealed'); });
    drawEls.forEach(function (el) { el.classList.add('is-drawn'); });
  }
  if (RM) revealAll();
  else if ('IntersectionObserver' in window && !RM) {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-revealed'); revealIO.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(function (el) { revealIO.observe(el); });
    var drawIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-drawn'); drawIO.unobserve(en.target); } });
    }, { threshold: 0.4 });
    drawEls.forEach(function (el) { drawIO.observe(el); });
    window.addEventListener('load', function () {
      setTimeout(function () {
        $$('[data-reveal]', $('#inicio') || document).forEach(function (el) {
          if (!el.closest('[data-reveal-group]')) el.classList.add('is-revealed');
        });
      }, 350);
    });
  } else revealAll();

  /* --------------------------------------------------------------------------
     Mobile navigation
     -------------------------------------------------------------------------- */
  var mBtn = $('[data-mobile-toggle]'), mNav = $('#mobile-nav');
  if (mBtn && mNav) {
    var MENU = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide-menu h-5 w-5" aria-hidden="true"><path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/></svg>';
    var X = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide-x h-5 w-5" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
    function closeMobile() {
      mNav.hidden = true;
      mBtn.setAttribute('aria-expanded', 'false');
      var ic = $('[data-menu-icon]', mBtn); if (ic) ic.innerHTML = MENU;
    }
    mBtn.addEventListener('click', function () {
      var open = mNav.hidden;
      mNav.hidden = !open;
      mBtn.setAttribute('aria-expanded', String(open));
      var ic = $('[data-menu-icon]', mBtn); if (ic) ic.innerHTML = open ? X : MENU;
    });
    $$('a', mNav).forEach(function (a) { a.addEventListener('click', closeMobile); });
    if (window.matchMedia) {
      var lg = window.matchMedia('(min-width: 1024px)');
      var onLg = function () { if (lg.matches) closeMobile(); };
      if (lg.addEventListener) lg.addEventListener('change', onLg);
    }
  }

  /* --------------------------------------------------------------------------
     Gutter snowfall
     -------------------------------------------------------------------------- */
  if (!RM) $$('[data-snow-gutter]').forEach(function (g) {
    var frag = document.createDocumentFragment();
    for (var i = 0; i < 22; i++) {
      var f = document.createElement('span');
      f.className = 'site-snow-module__MW5R5W__flake';
      f.style.left = Math.random() * 100 + '%';
      f.style.setProperty('--size', (2 + Math.random() * 3.4).toFixed(1) + 'px');
      f.style.setProperty('--duration', (10 + Math.random() * 10).toFixed(1) + 's');
      f.style.setProperty('--delay', (-Math.random() * 18).toFixed(1) + 's');
      f.style.setProperty('--drift', ((Math.random() - 0.5) * 70).toFixed(0) + 'px');
      frag.appendChild(f);
    }
    g.appendChild(frag);
  });
})();
