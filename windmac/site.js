/* Shared D-CREATIONS static UI controller
   Handles: Light/Dark theme sync, accessible mobile menu, rock-solid clipboard
   copy with checkmark feedback, tablist keyboard navigation, back-to-top pill,
   and full bilingual EN/FR switching across all WindMac pages. */
(function () {
  const THEME_KEY = 'dc_theme';
  const LANG_KEY = 'windmac_lang';

  function currentTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function currentLang() {
    return document.documentElement.lang === 'fr' ? 'fr' : 'en';
  }

  function ensureLiveRegion() {
    let region = document.getElementById('dc-live-region');
    if (!region) {
      region = document.createElement('div');
      region.id = 'dc-live-region';
      region.className = 'sr-only';
      region.setAttribute('role', 'status');
      region.setAttribute('aria-live', 'polite');
      document.body.appendChild(region);
    }
    return region;
  }

  function announce(msg) {
    const region = ensureLiveRegion();
    region.textContent = '';
    setTimeout(function () { region.textContent = msg; }, 20);
  }
  window.dcAnnounce = announce;

  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(THEME_KEY, t); } catch (e) {}
    const isDark = t === 'dark';
    const fr = currentLang() === 'fr';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
      const label = btn.querySelector('[data-theme-label]');
      if (label) {
        label.textContent = isDark ? (fr ? 'Clair' : 'Light') : (fr ? 'Sombre' : 'Dark');
      }
      const sun = btn.querySelector('[data-icon-sun]');
      const moon = btn.querySelector('[data-icon-moon]');
      if (sun) sun.style.display = isDark ? 'inline-block' : 'none';
      if (moon) moon.style.display = isDark ? 'none' : 'inline-block';
    });
    if (typeof window.onWindMacThemeChange === 'function') {
      window.onWindMacThemeChange(t);
    }
  }
  window.dcApplyTheme = applyTheme;

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () {
        fallbackCopy(text);
      });
    }
    fallbackCopy(text);
    return Promise.resolve();
  }

  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {}
  }

  function wireCopyButtons() {
    document.querySelectorAll('[data-copy-target]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = document.getElementById(btn.getAttribute('data-copy-target'));
        if (!target) return;
        const text = target.textContent.trim();
        const labelEl = btn.querySelector('[data-btn-label]') || btn;
        if (!btn.dataset.origEn) {
          btn.dataset.origEn = labelEl.getAttribute('data-en') || labelEl.textContent.trim();
        }
        if (!btn.dataset.origFr && labelEl.getAttribute('data-fr')) {
          btn.dataset.origFr = labelEl.getAttribute('data-fr');
        }
        const fr = currentLang() === 'fr';
        const doneLabel = fr ? 'Copié' : 'Copied';
        const copyIcon = btn.querySelector('[data-icon-copy]');
        const checkIcon = btn.querySelector('[data-icon-check]');

        copyText(text).then(function () {
          clearTimeout(btn._copyTimer);
          btn.classList.add('is-copied');
          if (copyIcon) copyIcon.style.display = 'none';
          if (checkIcon) checkIcon.style.display = 'inline-block';
          labelEl.textContent = doneLabel;
          announce(fr ? 'Copié dans le presse-papiers.' : 'Copied to clipboard.');
          btn._copyTimer = setTimeout(function () {
            btn.classList.remove('is-copied');
            if (copyIcon) copyIcon.style.display = 'inline-block';
            if (checkIcon) checkIcon.style.display = 'none';
            const nowFr = currentLang() === 'fr';
            if (nowFr && (labelEl.getAttribute('data-fr') || btn.dataset.origFr)) {
              labelEl.textContent = labelEl.getAttribute('data-fr') || btn.dataset.origFr;
            } else {
              labelEl.textContent = labelEl.getAttribute('data-en') || btn.dataset.origEn;
            }
          }, 1800);
        });
      });
    });
  }

  function wireTablistKeyboard() {
    document.querySelectorAll('[role="tablist"]').forEach(function (list) {
      list.addEventListener('keydown', function (ev) {
        const tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
        if (!tabs.length) return;
        const idx = tabs.indexOf(document.activeElement);
        if (idx === -1) return;
        let next = -1;
        if (ev.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (ev.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (ev.key === 'Home') next = 0;
        else if (ev.key === 'End') next = tabs.length - 1;
        if (next !== -1) {
          ev.preventDefault();
          tabs[next].focus();
          tabs[next].click();
        }
      });
    });
  }

  function initBackToTop() {
    if (document.getElementById('dc-back-top')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'dc-back-top';
    btn.className = 'back-top';
    btn.setAttribute('aria-label', 'Back to top');
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg><span data-back-top-label>Top</span>';
    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    document.body.appendChild(btn);

    function syncVisibility() {
      btn.classList.toggle('visible', window.scrollY > 520);
    }
    window.addEventListener('scroll', syncVisibility, { passive: true });
    syncVisibility();
  }

  function updateBackToTopLang() {
    const lbl = document.querySelector('[data-back-top-label]');
    const btn = document.getElementById('dc-back-top');
    const fr = currentLang() === 'fr';
    if (lbl) lbl.textContent = fr ? 'Haut' : 'Top';
    if (btn) btn.setAttribute('aria-label', fr ? 'Retour en haut' : 'Back to top');
  }
  window.dcSyncBackTop = updateBackToTopLang;

  function applySubLang(lang) {
    const l = lang === 'fr' ? 'fr' : 'en';
    document.documentElement.lang = l;
    try { localStorage.setItem(LANG_KEY, l); } catch (e) {}
    document.querySelectorAll('[data-lang-toggle]').forEach(function (b) {
      const span = b.querySelector('[data-btn-label]') || b;
      span.textContent = l === 'fr' ? 'English' : 'Français';
    });
    document.querySelectorAll('[data-fr]').forEach(function (el) {
      if (!el.hasAttribute('data-en')) el.setAttribute('data-en', el.textContent);
      el.textContent = l === 'fr' ? el.getAttribute('data-fr') : el.getAttribute('data-en');
    });
    document.querySelectorAll('[data-fr-html]').forEach(function (el) {
      if (!el.hasAttribute('data-en-html')) el.setAttribute('data-en-html', el.innerHTML);
      el.innerHTML = l === 'fr' ? el.getAttribute('data-fr-html') : el.getAttribute('data-en-html');
    });
    applyTheme(currentTheme());
    updateBackToTopLang();
    if (typeof window.onWindMacLangChange === 'function') {
      window.onWindMacLangChange(l);
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initBackToTop();
    applyTheme(currentTheme());
    wireCopyButtons();
    wireTablistKeyboard();

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
      });
    });

    const menuBtn = document.getElementById('mobile-menu-btn');
    const mobileNav = document.getElementById('mobile-nav');
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener('click', function () {
        const open = mobileNav.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      mobileNav.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          mobileNav.classList.remove('open');
          menuBtn.setAttribute('aria-expanded', 'false');
        });
      });
      document.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && mobileNav.classList.contains('open')) {
          mobileNav.classList.remove('open');
          menuBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    if (typeof window.setLang !== 'function') {
      document.querySelectorAll('[data-lang-toggle]').forEach(function (b) {
        b.addEventListener('click', function () {
          applySubLang(currentLang() === 'fr' ? 'en' : 'fr');
        });
      });
      try {
        const saved = localStorage.getItem(LANG_KEY);
        if (saved === 'fr') applySubLang('fr');
        else updateBackToTopLang();
      } catch (e) {
        updateBackToTopLang();
      }
    } else {
      updateBackToTopLang();
    }
  });
})();
