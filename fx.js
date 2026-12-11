'use strict';
/* Archive motion layer: page entrances, scroll reveals, card tilt,
   count-up figures and a scroll progress line.  Purely presentational: it adds and
   removes classes, never changes content, and does nothing when the visitor has
   asked for reduced motion (re-checked every time, so a changed setting applies
   straight away). */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const main = document.getElementById('main');
  const chrome = document.querySelector('.site-chrome');
  if (!main) return;
  const still = () => reduce.matches;
  const locked = () => document.body.classList.contains('entry-locked');
  const timers = new WeakMap();

  // ---- scroll progress + header depth ----------------------------------------
  let bar = null, ticking = false;
  if (chrome) {
    bar = document.createElement('i'); bar.className = 'fx-progress'; bar.setAttribute('aria-hidden', 'true');
    chrome.append(bar);
    const update = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, window.scrollY / max) : 0).toFixed(4) + ')';
      chrome.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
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
    if (still() || !('IntersectionObserver' in window)) return;
    io = io || new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target; io.unobserve(el);
        el.classList.add('fx-in');
        setTimeout(() => el.classList.remove('fx-armed', 'fx-in'), 900);
      }
    }, { rootMargin: '0px 0px -8% 0px', threshold: .06 });
    const vh = window.innerHeight; let n = 0;
    for (const el of page.querySelectorAll(ARM)) {
      if (el.classList.contains('fx-armed') || !el.getClientRects().length) continue;
      if (el.getBoundingClientRect().top < vh * .92) continue;     // already on screen: leave it alone
      el.style.setProperty('--fx-d', ((n++ % 3) * 70) + 'ms');
      el.classList.add('fx-armed'); io.observe(el);
    }
  }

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

  // ---- card tilt with a moving highlight (mouse only) -------------------------------------
  let card = null, frame = 0, px = 0, py = 0;
  const paint = () => {
    frame = 0; if (!card) return;
    const r = card.getBoundingClientRect(), x = (px - r.left) / r.width, y = (py - r.top) / r.height;
    card.style.setProperty('--rx', ((.5 - y) * 5).toFixed(2) + 'deg');
    card.style.setProperty('--ry', ((x - .5) * 7).toFixed(2) + 'deg');
    card.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
    card.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
  };
  const release = el => { if (!el) return; el.classList.remove('fx-tilt'); el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); };
  main.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || still() || !fine.matches) { if (card) { release(card); card = null; } return; }
    const el = e.target.closest ? e.target.closest('.record') : null;
    if (el !== card) {
      release(card); card = null;
      if (el && el.offsetWidth < 560 && el.offsetHeight < 760) { card = el; el.classList.add('fx-tilt'); }
    }
    if (!card) return;
    px = e.clientX; py = e.clientY;
    if (!frame) frame = requestAnimationFrame(paint);
  }, { passive: true });
  main.addEventListener('pointerleave', () => { release(card); card = null; });
  document.addEventListener('scroll', () => { if (card) { release(card); card = null; } }, { passive: true, capture: true });

})();
