'use strict';
/* Archive motion layer: page entrances, scroll reveals,
   count-up figures and a stationary navigation header.  Purely presentational: it adds and
   removes classes, never changes content, and does nothing when the visitor has
   asked for reduced motion (re-checked every time, so a changed setting applies
   straight away). */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const main = document.getElementById('main');
  const chrome = document.querySelector('.site-chrome');
  if (!main) return;
  const still = () => reduce.matches;
  const locked = () => document.body.classList.contains('entry-locked');
  const timers = new WeakMap();

  // The navigation is viewport-fixed once visible, not a scroll-driven layer.
  // A measured, non-interactive spacer reserves the exact original layout height.
  // ResizeObserver updates only on layout changes (including the mobile menu).
  // Without ResizeObserver the original sticky header remains available.
  if (chrome && typeof ResizeObserver === 'function') {
    const spacer = document.createElement('div');
    spacer.className = 'kdc-chrome-space';
    spacer.setAttribute('aria-hidden', 'true');
    chrome.after(spacer);
    const syncChrome = () => {
      const height = chrome.offsetHeight;
      if (!height) {
        spacer.style.height = '0px';
        chrome.classList.remove('kdc-fixed-chrome');
        return;
      }
      const value = height + 'px';
      if (spacer.style.height !== value) spacer.style.height = value;
      if (!chrome.classList.contains('kdc-fixed-chrome')) chrome.classList.add('kdc-fixed-chrome');
    };
    const observer = new ResizeObserver(syncChrome);
    observer.observe(chrome);
    syncChrome();
  }

  // ---- page entrance: staggered rise, once per visit to a module ------------------
  const RISE = '.page-heading>*,.stats>div,.controls,.ops-strength,.personnel-toolbar,.hazard';
  function enter(page, boot) {
    if (!page || still() || (locked() && !boot)) return; // the boot call runs while the veil is still lifting
    clearTimeout(timers.get(page));
    const items = [...page.querySelectorAll(RISE)].filter(el => el.getClientRects().length).slice(0, 16);
    items.forEach((el, i) => { el.style.setProperty('--fx-i', i); el.classList.add('fx-rise'); });
    page.classList.toggle('fx-boot', !!boot);
    page.classList.add('fx-entering');
    timers.set(page, setTimeout(() => {
      page.classList.remove('fx-entering', 'fx-boot');
      items.forEach(el => { el.classList.remove('fx-rise'); el.style.removeProperty('--fx-i'); });
    }, 1500));
    arm(page);
    countUp(page);
  }
  // A module becoming visible (nav, hash links) triggers its entrance.
  new MutationObserver(list => {
    for (const m of list) {
      const el = m.target;
      if (m.attributeName === 'hidden' && el.classList && el.classList.contains('page') && !el.hidden && m.oldValue !== null) enter(el, false);
    }
  }).observe(main, { attributes: true, attributeFilter: ['hidden'], attributeOldValue: true, subtree: true });
  // First sign-in: the hero lights up as the veil lifts.
  document.addEventListener('kdc:archive-boot', () => enter(document.getElementById('home'), true));

  // ---- scroll reveal for sections below the fold ------------------------------------
  const ARM = '.page>section,.page>.stats,.page>.hazard,.personnel-group,.standard-family,.cards>.record,.director-message,.ops-feed';
  let io = null;
  function arm(page) {
    // Personnel uses the shared reveal observer with opacity-only styling.
    if (still() || !('IntersectionObserver' in window)) return;
    io = io || new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target; io.unobserve(el);
        el.classList.add('fx-in');
        setTimeout(() => el.classList.remove('fx-armed', 'fx-in'), 600);
      }
    }, { rootMargin: '0px 0px 10% 0px', threshold: 0 });
    const vh = window.innerHeight; let n = 0;
    const targets = page.id === 'personnel' ? '.personnel-group,.page>section,.page>.hazard' : ARM;
    for (const el of page.querySelectorAll(targets)) {
      if (page.id === 'personnel' && (el.querySelector('.personnel-group') || el.closest('.personnel-group') && !el.matches('.personnel-group'))) continue;
      if (el.classList.contains('fx-armed') || !el.getClientRects().length) continue;
      if (el.getBoundingClientRect().top < vh * .92) continue;     // already on screen: leave it alone
      el.style.setProperty('--fx-d', ((n++ % 3) * 40) + 'ms');
      el.classList.add('fx-armed'); io.observe(el);
    }
  }

  // Keyboard access must not depend on the reveal completing.
  document.addEventListener('focusin', e => {
    const el = e.target.closest?.('#personnel .fx-armed');
    if (el) { io?.unobserve(el); el.classList.remove('fx-armed','fx-in'); }
  });
  reduce.addEventListener?.('change', () => {
    if (!still()) return;
    for (const el of main.querySelectorAll('.fx-armed')) {
      io?.unobserve(el); el.classList.remove('fx-armed','fx-in');
    }
  });

  // ---- count-up for headline figures --------------------------------------------------
  function countUp(page) {
    if (still()) return;
    for (const el of page.querySelectorAll('.stats strong')) {
      const text = el.textContent.trim(), target = parseInt(text.replace(/\D/g, ''), 10);
      if (!/^\d+$/.test(text) || !target || el.dataset.fxCounted) continue;
      el.dataset.fxCounted = '1';
      const pad = text.length, start = performance.now(), dur = 900 + Math.min(600, target * 8);
      const step = now => {
        const k = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - k, 3);
        el.textContent = String(Math.round(target * e)).padStart(pad, '0');
        if (k < 1) requestAnimationFrame(step); else el.textContent = text;
      };
      el.textContent = '0'.repeat(pad); requestAnimationFrame(step);
    }
  }

})();
