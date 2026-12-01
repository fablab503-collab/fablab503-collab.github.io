/* Small shared script, no dependencies. Everything works without it:
   - hire/book switch: remembers the choice (?mode= and localStorage)
   - scroll reveal, GitHub counters, tools strip pause (off with reduced motion)
   - copy buttons on the contact page
   - remembers the language you read, for the root redirect */
(function () {
  var root = document.documentElement;
  function store(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  store('lang', root.lang);

  function setMode(mode, push) {
    if (mode !== 'hire' && mode !== 'book') return;
    root.setAttribute('data-mode', mode);
    store('mode', mode);
    var links = document.querySelectorAll('.mode-switch a[data-mode]');
    for (var i = 0; i < links.length; i++) {
      if (links[i].getAttribute('data-mode') === mode) links[i].setAttribute('aria-current', 'true');
      else links[i].removeAttribute('aria-current');
    }
    if (push && window.history && history.replaceState) {
      try {
        var url = new URL(location.href);
        url.searchParams.set('mode', mode);
        url.hash = '';
        history.replaceState(null, '', url.pathname + url.search);
      } catch (e) {}
    }
  }

  setMode(root.getAttribute('data-mode') || 'hire', false);

  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('.mode-switch a[data-mode]');
    if (a) {
      ev.preventDefault();
      setMode(a.getAttribute('data-mode'), true);
      return;
    }
    var b = ev.target.closest && ev.target.closest('button[data-copy]');
    if (b) copy(b);
  });

  function copy(btn) {
    var text = btn.getAttribute('data-copy');
    var status = document.getElementById(btn.getAttribute('data-status') || '');
    function done() {
      if (status) {
        status.textContent = btn.getAttribute('data-done') || 'OK';
        setTimeout(function () { status.textContent = ''; }, 2500);
      }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  // Privacy page: "don't count my visits" switch for the visit counter (hit.js reads dc-nostats).
  var ns = document.querySelector('button[data-nostats]');
  if (ns) {
    var nsStatus = document.querySelector('[data-nostats-status]');
    var nsShow = function () {
      var off = false; try { off = localStorage.getItem('dc-nostats') === '1'; } catch (e) {}
      ns.textContent = ns.getAttribute(off ? 'data-on' : 'data-off');
      ns.setAttribute('aria-pressed', off ? 'true' : 'false');
      if (nsStatus) nsStatus.textContent = off ? ' ' + nsStatus.getAttribute('data-done') : '';
    };
    ns.hidden = false;
    nsShow();
    ns.addEventListener('click', function () {
      try {
        if (localStorage.getItem('dc-nostats') === '1') localStorage.removeItem('dc-nostats');
        else localStorage.setItem('dc-nostats', '1');
      } catch (e) {}
      nsShow();
    });
  }

  var btns = document.querySelectorAll('button[data-copy]');
  for (var j = 0; j < btns.length; j++) btns[j].hidden = false;

  /* ---------- motion (all optional, off with reduced motion) ---------- */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  // Scroll reveal: CSS scroll-driven animation where supported (global.css);
  // this IntersectionObserver is only the fallback. Sections already on screen
  // are marked first, so nothing blinks.
  var reveals = document.querySelectorAll('.reveal');
  var cssScroll = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  if (!reduce && hasIO && !cssScroll && reveals.length) {
    var vh = window.innerHeight, r;
    for (r = 0; r < reveals.length; r++) if (reveals[r].getBoundingClientRect().top < vh) reveals[r].classList.add('is-in');
    root.classList.add('reveal-on');
    var rio = new IntersectionObserver(function (en) {
      for (var e = 0; e < en.length; e++) if (en[e].isIntersecting) { en[e].target.classList.add('is-in'); rio.unobserve(en[e].target); }
    }, { rootMargin: '0px 0px -8% 0px' });
    for (r = 0; r < reveals.length; r++) if (!reveals[r].classList.contains('is-in')) rio.observe(reveals[r]);
  }

  // Counters (GitHub numbers): count up once when seen. The real number is in the HTML.
  var counters = document.querySelectorAll('[data-count]');
  if (!reduce && hasIO && counters.length) {
    var cio = new IntersectionObserver(function (entries) {
      for (var c = 0; c < entries.length; c++) {
        if (!entries[c].isIntersecting) continue;
        cio.unobserve(entries[c].target);
        countUp(entries[c].target);
      }
    }, { threshold: 0.6 });
    for (var k2 = 0; k2 < counters.length; k2++) cio.observe(counters[k2]);
  }
  function countUp(el) {
    var to = parseInt(el.getAttribute('data-count'), 10);
    if (!(to > 0)) return;
    var t0 = null, dur = 1100;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(to * eased));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // Tools strip: pause button, pause when off screen (CSS handles hover/focus).
  var mq = document.querySelector('[data-marquee]');
  var toggle = document.querySelector('[data-marquee-toggle]');
  if (mq && !reduce) {
    if (toggle) {
      toggle.hidden = false;
      toggle.addEventListener('click', function () {
        var paused = toggle.getAttribute('aria-pressed') !== 'true';
        toggle.setAttribute('aria-pressed', paused ? 'true' : 'false');
        toggle.setAttribute('aria-label', toggle.getAttribute(paused ? 'data-label-play' : 'data-label-pause'));
        mq.classList.toggle('is-paused', paused);
      });
    }
    if (hasIO) {
      new IntersectionObserver(function (entries) {
        mq.classList.toggle('is-offscreen', !entries[0].isIntersecting);
      }).observe(mq);
    }
  }

  // Theme toggle in the footer: dark (default) -> light -> auto -> dark (state lives in the head script, window.dcTheme).
  var tb = document.querySelector('[data-theme-toggle]');
  if (tb && window.dcTheme) {
    var labels = {}; try { labels = JSON.parse(tb.getAttribute('data-labels')); } catch (e) {}
    var label = function () { var c = window.dcTheme.get(); if (labels[c]) tb.setAttribute('aria-label', labels[c]); tb.title = labels[c] || ''; };
    label();
    tb.addEventListener('click', function () {
      var c = window.dcTheme.get();
      window.dcTheme.set(c === 'dark' ? 'light' : c === 'light' ? 'auto' : 'dark');
      label();
    });
  }

  // Fluid sticky-header scroll progress bar + scrolled state (GPU scaleX, rAF throttled).
  var header = document.querySelector('.site-header');
  var prog = document.querySelector('[data-scroll-progress]');
  if (header || prog) {
    var raf = 0;
    var updateScroll = function () {
      raf = 0;
      var y = window.scrollY || document.documentElement.scrollTop || 0;
      if (header) header.classList.toggle('is-scrolled', y > 16);
      if (prog && !reduce) {
        var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        var pct = Math.min(1, Math.max(0, y / max));
        prog.style.transform = 'scaleX(' + pct.toFixed(4) + ')';
      }
    };
    updateScroll();
    window.addEventListener('scroll', function () {
      if (!raf) raf = requestAnimationFrame(updateScroll);
    }, { passive: true });
    window.addEventListener('resize', function () {
      if (!raf) raf = requestAnimationFrame(updateScroll);
    }, { passive: true });
  }
})();

/* Phone and tablet menu: a native <details class="nav-sheet"> in the header, so it opens without this script.
   This adds: aria-expanded in sync, Escape to close, the page behind made inert (focus stays in the menu),
   closing after a link is picked, and closing when the window becomes desktop wide. */
(function () {
  var sheet = document.querySelector('[data-nav-sheet]');
  if (!sheet) return;
  var summary = sheet.querySelector('summary');
  var root = document.documentElement;
  var behind = document.querySelectorAll('main, body > footer');
  function sync() {
    var open = sheet.open;
    if (summary) summary.setAttribute('aria-expanded', open ? 'true' : 'false');
    root.classList.toggle('nav-open', open);
    for (var i = 0; i < behind.length; i++) behind[i].inert = open;
  }
  function close(focus) {
    if (!sheet.open) return;
    sheet.open = false;
    sync();
    if (focus && summary) summary.focus();
  }
  sync();
  sheet.addEventListener('toggle', sync);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && sheet.open) { e.preventDefault(); close(true); }
  });
  sheet.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('a[href]')) close(false);
  });
  window.addEventListener('pageshow', function (e) { if (e.persisted) close(false); });
  if (window.matchMedia) {
    var wide = window.matchMedia('(min-width: 1024px)');
    var onWide = function () { if (wide.matches) close(false); };
    if (wide.addEventListener) wide.addEventListener('change', onWide); else if (wide.addListener) wide.addListener(onWide);
  }
})();
