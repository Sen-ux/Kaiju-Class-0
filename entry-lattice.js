'use strict';
/* KDC standby lattice for the entry terminal.
   A fictional control-room backdrop: a hex lattice of ribbed steel lit by the
   terminal panel itself.  Three canvases:
     deep   – a larger, dimmer grid that drifts less than the main one (parallax depth)
     base   – the main lattice, drawn once per resize with a lamp-facing highlight
              and a cast shadow on every rib, plus rivets at the nodes
     light  – transparent, redrawn every frame: pulse wavefronts that travel cell
              by cell, node sparks, pointer light and the panel halo
   Nothing here reads or stores anything; it stops itself when the terminal closes. */
(() => {
  const terminal = document.getElementById('entry-terminal');
  if (!terminal || terminal.hidden || !document.body.classList.contains('entry-locked')) return;
  const panel = terminal.querySelector('.entry-panel');
  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineQuery = window.matchMedia('(pointer: fine)');
  const TAU = Math.PI * 2, S3 = Math.sqrt(3);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mk = cls => { const c = document.createElement('canvas'); c.className = cls; return c; };

  const host = document.createElement('div');
  host.className = 'entry-lattice';
  host.setAttribute('aria-hidden', 'true');
  const cDeep = mk('lat-deep'), cBase = mk('lat-base'), cLight = mk('lat-light');
  const plane = document.createElement('div');
  plane.style.cssText = 'position:absolute;inset:0;will-change:transform';
  host.append(cDeep, plane);
  plane.append(cBase, cLight);
  const gDeep = cDeep.getContext('2d'), gBase = cBase.getContext('2d'), gLight = cLight.getContext('2d');
  if (!gDeep || !gBase || !gLight) return;
  terminal.prepend(host);
  terminal.classList.add('has-lattice');

  let sheen = null;
  if (panel) { sheen = document.createElement('i'); sheen.className = 'entry-sheen'; sheen.setAttribute('aria-hidden', 'true'); panel.append(sheen); }

  // ---- geometry -------------------------------------------------------------
  const NL = 12;                       // brightness levels used to batch strokes
  const MARGIN = 30;                   // canvases overscan the viewport so parallax never shows an edge
  const vxs = [], vys = [];
  for (let k = 0; k < 6; k++) { vxs.push(Math.cos(k * Math.PI / 3)); vys.push(Math.sin(k * Math.PI / 3)); }
  let W = 0, H = 0, cw = 0, ch = 0, q = 1, R = 28, D = 700, ox = 0, oy = 0;
  let n = 0, cx = new Float32Array(0), cy = new Float32Array(0), cd = new Float32Array(0);
  let buckets = [], counts = new Int32Array(NL), maxDist = 1;
  let halo = null, spark = null, vertices = [];
  let quality = 2;

  function sizeCanvas(c, g, w, h, scale) {
    c.style.width = w + 'px'; c.style.height = h + 'px';
    c.style.left = -MARGIN + 'px'; c.style.top = -MARGIN + 'px';
    c.width = Math.max(2, Math.round(w * scale)); c.height = Math.max(2, Math.round(h * scale));
    g.setTransform(scale, 0, 0, scale, 0, 0);
  }
  // Lamp falloff: inverse-square feel with a soft shoulder, so ribs near the panel read as lit metal.
  const falloff = d => 1 / (1 + (d / (D * .5)) ** 2);

  function build() {
    const rect = host.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width)); H = Math.max(1, Math.round(rect.height));
    cw = W + MARGIN * 2; ch = H + MARGIN * 2;
    // Cap the backing store so large or high-density screens stay cheap.
    const dpr = window.devicePixelRatio || 1;
    q = Math.min(dpr, 1.5, Math.sqrt(2.1e6 / (cw * ch)));
    if (quality < 2) q = Math.min(q, 1);
    R = clamp(Math.min(W, H) / 24, 20, 32);
    D = Math.hypot(W, H) / 2;
    const pr = panel ? panel.getBoundingClientRect() : null;
    ox = (pr && pr.width ? pr.left + pr.width / 2 : W / 2) + MARGIN;
    oy = (pr && pr.height ? pr.top + pr.height / 2 : H / 2) + MARGIN;
    for (const [c, g, s] of [[cDeep, gDeep, q * .6], [cBase, gBase, q], [cLight, gLight, q]]) sizeCanvas(c, g, cw, ch, s);
    plane.style.inset = '0';

    // cell centres
    const cols = Math.ceil(cw / (1.5 * R)) + 3, rows = Math.ceil(ch / (S3 * R)) + 3;
    n = cols * rows;
    cx = new Float32Array(n); cy = new Float32Array(n); cd = new Float32Array(n);
    let i = 0; maxDist = 1;
    for (let c = -1; c < cols - 1; c++) for (let r = -1; r < rows - 1; r++) {
      const x = c * 1.5 * R, y = r * S3 * R + (c & 1 ? S3 * R / 2 : 0);
      cx[i] = x; cy[i] = y; cd[i] = Math.hypot(x - ox, y - oy); if (cd[i] > maxDist) maxDist = cd[i]; i++;
    }
    buckets = Array.from({ length: NL }, () => new Int32Array(n));
    drawBase(); drawDeep(); makeSprites();
  }

  // ---- static layers ----------------------------------------------------------
  function rib(level) { // body colour of a steel rib at a given light level (0..1): cold steel -> warm lit brass
    const f = clamp(level, 0, 1), a = [34, 33, 29], b = [158, 126, 62];
    return `rgb(${a[0] + (b[0] - a[0]) * f | 0},${a[1] + (b[1] - a[1]) * f | 0},${a[2] + (b[2] - a[2]) * f | 0})`;
  }
  function drawBase() {
    const g = gBase; g.clearRect(0, 0, cw, ch);
    // 3 edges per cell are unique; the other three belong to neighbours.
    const E = Array.from({ length: NL }, () => []);
    const V = Array.from({ length: NL }, () => []);
    const seen = new Set();
    for (let i = 0; i < n; i++) {
      const x = cx[i], y = cy[i];
      for (let k = 0; k < 3; k++) {
        const x1 = x + R * vxs[k], y1 = y + R * vys[k], x2 = x + R * vxs[k + 1], y2 = y + R * vys[k + 1];
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = ox - mx, dy = oy - my, d = Math.hypot(dx, dy) || 1;
        const f = falloff(d) * (1 - .3 * clamp(d / (D * 1.2), 0, 1));
        E[Math.min(NL - 1, Math.floor(f * NL))].push(x1, y1, x2, y2, dx / d, dy / d);
        const key = Math.round(x1) * 10007 + Math.round(y1);
        if (!seen.has(key)) { seen.add(key); V[Math.min(NL - 1, Math.floor(f * NL))].push(x1, y1, dx / d, dy / d); }
      }
    }
    vertices = V;
    g.lineCap = 'round';
    for (let l = 0; l < NL; l++) {
      const e = E[l]; if (!e.length) continue;
      const f = (l + .5) / NL;
      // cast shadow falls away from the lamp
      g.beginPath(); for (let j = 0; j < e.length; j += 6) { g.moveTo(e[j] - e[j + 4] * 1.9, e[j + 1] - e[j + 5] * 1.9); g.lineTo(e[j + 2] - e[j + 4] * 1.9, e[j + 3] - e[j + 5] * 1.9); }
      g.strokeStyle = `rgba(0,0,0,${.28 + .42 * f})`; g.lineWidth = 3.4; g.stroke();
      // rib body
      g.beginPath(); for (let j = 0; j < e.length; j += 6) { g.moveTo(e[j], e[j + 1]); g.lineTo(e[j + 2], e[j + 3]); }
      g.strokeStyle = rib(f); g.lineWidth = 2.1; g.stroke();
      // edge that faces the lamp catches the light
      g.beginPath(); for (let j = 0; j < e.length; j += 6) { g.moveTo(e[j] + e[j + 4] * .95, e[j + 1] + e[j + 5] * .95); g.lineTo(e[j + 2] + e[j + 4] * .95, e[j + 3] + e[j + 5] * .95); }
      g.strokeStyle = `rgba(255,226,150,${.05 + .36 * f * f})`; g.lineWidth = .9; g.stroke();
    }
    // rivets at the nodes
    for (let l = 0; l < NL; l++) {
      const v = V[l]; if (!v.length) continue;
      const f = (l + .5) / NL;
      g.beginPath(); for (let j = 0; j < v.length; j += 4) { g.moveTo(v[j] + 2.3, v[j + 1]); g.arc(v[j], v[j + 1], 2.3, 0, TAU); }
      g.fillStyle = rib(Math.min(1, f * 1.15 + .08)); g.fill();
      g.beginPath(); for (let j = 0; j < v.length; j += 4) { const hx = v[j] + v[j + 2] * .9, hy = v[j + 1] + v[j + 3] * .9; g.moveTo(hx + .85, hy); g.arc(hx, hy, .85, 0, TAU); }
      g.fillStyle = `rgba(255,236,190,${.12 + .5 * f})`; g.fill();
    }
  }
  function drawDeep() { // an oversized grid sitting further back; it drifts less, which sells the depth
    const g = gDeep; g.setTransform(q * .6, 0, 0, q * .6, 0, 0); g.clearRect(0, 0, cw, ch);
    const r = R * 2.6, cols = Math.ceil(cw / (1.5 * r)) + 3, rows = Math.ceil(ch / (S3 * r)) + 3;
    const grad = g.createRadialGradient(ox, oy, 0, ox, oy, D * 1.25);
    grad.addColorStop(0, 'rgba(176,140,62,.20)'); grad.addColorStop(.55, 'rgba(110,92,52,.11)'); grad.addColorStop(1, 'rgba(60,60,52,.05)');
    g.strokeStyle = grad; g.lineWidth = 2.6; g.lineJoin = 'round'; g.beginPath();
    for (let c = -1; c < cols - 1; c++) for (let rr = -1; rr < rows - 1; rr++) {
      const x = c * 1.5 * r + r * .5, y = rr * S3 * r + (c & 1 ? S3 * r / 2 : 0) + r * .3;
      for (let k = 0; k < 3; k++) { g.moveTo(x + r * vxs[k], y + r * vys[k]); g.lineTo(x + r * vxs[k + 1], y + r * vys[k + 1]); }
    }
    g.stroke();
  }
  function makeSprites() {
    halo = document.createElement('canvas'); halo.width = halo.height = 256;
    let g = halo.getContext('2d'), gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    gr.addColorStop(0, 'rgba(255,208,96,1)'); gr.addColorStop(.3, 'rgba(235,160,40,.5)'); gr.addColorStop(.65, 'rgba(180,110,20,.14)'); gr.addColorStop(1, 'rgba(120,70,10,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    spark = document.createElement('canvas'); spark.width = spark.height = 64;
    g = spark.getContext('2d'); gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,250,225,1)'); gr.addColorStop(.18, 'rgba(255,214,110,.85)'); gr.addColorStop(.5, 'rgba(255,170,30,.22)'); gr.addColorStop(1, 'rgba(255,150,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  }

  // ---- moving light -----------------------------------------------------------
  const pulses = [], sparks = [];
  let t0 = performance.now(), last = t0, nextPulse = .5, nextSpark = .9, flare = 0, haloLevel = .5;
  const period = 4.8;
  const speedBase = () => clamp(W / 1280, .62, 1.4) * 430;
  function emit(t, amp = 1, speed = speedBase(), trail = D * .2, lead = 20) { pulses.push({ t0: t, amp, speed, trail, lead }); }
  function emitBeat(t) { emit(t, 1); emit(t + .34, .46, speedBase() * 1.12, D * .12, 16); } // lub-dub
  const pointer = { x: 0, y: 0, tx: 0, ty: 0, on: false, nx: 0, ny: 0, px: 0, py: 0 };

  function intensityAt(d, t) {
    let v = 0;
    for (let i = 0; i < pulses.length; i++) {
      const p = pulses[i], r = p.speed * (t - p.t0), x = d - r;
      if (x > p.lead * 3.6 || -x > p.trail * 4) continue;
      v += p.amp * (x > 0 ? Math.exp(-(x * x) / (2 * p.lead * p.lead)) : Math.exp(x / p.trail)) * Math.exp(-r / (D * 1.35));
    }
    return v;
  }
  function hexPath(g, i) {
    const x = cx[i], y = cy[i];
    g.moveTo(x + R, y);
    for (let k = 1; k < 6; k++) g.lineTo(x + R * vxs[k], y + R * vys[k]);
    g.closePath();
  }
  function drawLight(t, dt) {
    const g = gLight; g.setTransform(q, 0, 0, q, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cw, ch);
    g.globalCompositeOperation = 'lighter';
    // keep only live pulses
    for (let i = pulses.length - 1; i >= 0; i--) if (pulses[i].speed * (t - pulses[i].t0) > maxDist + pulses[i].trail * 1.5 + 200) pulses.splice(i, 1);
    // pointer light (desktop only)
    if (pointer.on && quality >= 2) {
      const k = 1 - Math.exp(-dt * 9); pointer.x += (pointer.tx - pointer.x) * k; pointer.y += (pointer.ty - pointer.y) * k;
    }
    counts.fill(0);
    const pr = 210, pr2 = pr * pr, flr = flare * .22;
    for (let i = 0; i < n; i++) {
      let v = intensityAt(cd[i], t) + flr * falloff(cd[i]);
      if (pointer.on && quality >= 2) { const dx = cx[i] - pointer.x, dy = cy[i] - pointer.y, d2 = dx * dx + dy * dy; if (d2 < pr2) { const a = 1 - d2 / pr2; v += .52 * a * a; } }
      if (v < .035) continue;
      const l = Math.min(NL - 1, Math.floor(Math.min(v, 1) * NL));
      buckets[l][counts[l]++] = i;
    }
    // panel halo: breathes with the heartbeat and flares on authorisation
    if (halo) {
      const r = Math.max(W, H) * (.62 + .12 * haloLevel + .25 * flare);
      g.globalAlpha = clamp(.07 + .11 * haloLevel + .26 * flare, 0, .6);
      g.drawImage(halo, ox - r, oy - r, r * 2, r * 2);
      g.globalAlpha = 1;
    }
    g.lineJoin = 'round'; g.lineCap = 'round';
    for (let l = 0; l < NL; l++) {
      const c = counts[l]; if (!c) continue;
      const f = (l + .5) / NL, b = buckets[l];
      if (quality >= 1) { // soft bloom
        g.beginPath(); for (let j = 0; j < c; j++) hexPath(g, b[j]);
        g.strokeStyle = `rgba(255,168,28,${.05 + .15 * f})`; g.lineWidth = R * .26; g.stroke();
      }
      g.beginPath(); for (let j = 0; j < c; j++) hexPath(g, b[j]);
      g.strokeStyle = `rgba(255,${196 + 56 * f | 0},${84 + 150 * f * f | 0},${.2 + .74 * f})`; g.lineWidth = 1.7; g.stroke();
      if (l >= NL - 4 && quality >= 2) { // the wavefront flashes the rivets it passes
        g.beginPath();
        for (let j = 0; j < c; j++) { const i = b[j]; for (let k = 0; k < 6; k++) { const x = cx[i] + R * vxs[k], y = cy[i] + R * vys[k]; g.moveTo(x + 2.7, y); g.arc(x, y, 2.7, 0, TAU); } }
        g.fillStyle = `rgba(255,244,205,${.35 + .5 * f})`; g.fill();
      }
    }
    // node sparks
    if (spark && quality >= 2) for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i], age = (t - s.t) / s.life;
      if (age >= 1) { sparks.splice(i, 1); continue; }
      const a = Math.sin(Math.PI * Math.min(1, age * 1.15)) * s.amp, r = 9 + 10 * a;
      g.globalAlpha = clamp(a, 0, 1); g.drawImage(spark, s.x - r, s.y - r, r * 2, r * 2);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }
  function spawnSpark(t) {
    if (!n) return;
    for (let tries = 0; tries < 6; tries++) { // keep sparks away from the panel, where nobody can see them
      const i = (Math.random() * n) | 0, k = (Math.random() * 6) | 0, x = cx[i] + R * vxs[k], y = cy[i] + R * vys[k];
      if (x < MARGIN || y < MARGIN || x > cw - MARGIN || y > ch - MARGIN) continue;
      if (panel && Math.abs(x - ox) < panelHalf.w && Math.abs(y - oy) < panelHalf.h) continue;
      sparks.push({ x, y, t, life: .7 + Math.random() * .9, amp: .55 + Math.random() * .45 });
      if (sparks.length > 7) sparks.shift();
      return;
    }
  }
  const panelHalf = { w: 0, h: 0 };
  function measurePanel() { if (!panel) return; const r = panel.getBoundingClientRect(); panelHalf.w = r.width / 2; panelHalf.h = r.height / 2; }

  // ---- parallax / tilt ----------------------------------------------------------
  let tiltOn = false, idleAt = 0, tilt = { x: 0, y: 0 }, drift = { x: 0, y: 0 };
  function applyDepth(t, dt) {
    const k = 1 - Math.exp(-dt * 5);
    pointer.px += (pointer.nx - pointer.px) * k; pointer.py += (pointer.ny - pointer.py) * k;
    // gentle breathing drift keeps depth visible on touch screens, where there is no pointer
    const dx = Math.sin(t * .23) * 4, dy = Math.cos(t * .19) * 3;
    plane.style.transform = `translate3d(${(-pointer.px * 8 + dx).toFixed(2)}px,${(-pointer.py * 6 + dy).toFixed(2)}px,0)`;
    cDeep.style.transform = `translate3d(${(-pointer.px * 3.4 + dx * .45).toFixed(2)}px,${(-pointer.py * 2.4 + dy * .45).toFixed(2)}px,0)`;
    if (tiltOn && panel) {
      const quiet = performance.now() - idleAt > 1100 || typing;
      const tx = quiet ? 0 : -pointer.ny * .7, ty = quiet ? 0 : pointer.nx * .9;
      tilt.x += (tx - tilt.x) * k; tilt.y += (ty - tilt.y) * k;
      const flat = Math.abs(tilt.x) < .015 && Math.abs(tilt.y) < .015;
      panel.style.transform = flat ? '' : `perspective(1200px) rotateX(${tilt.x.toFixed(3)}deg) rotateY(${tilt.y.toFixed(3)}deg)`;
    }
  }
  let typing = false;
  terminal.addEventListener('keydown', () => { typing = true; });
  terminal.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') return;
    typing = false; idleAt = performance.now();
    pointer.nx = clamp((e.clientX / Math.max(1, W) - .5) * 2, -1, 1);
    pointer.ny = clamp((e.clientY / Math.max(1, H) - .5) * 2, -1, 1);
    pointer.tx = e.clientX + MARGIN; pointer.ty = e.clientY + MARGIN;
    if (!pointer.on) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
    pointer.on = fineQuery.matches;
    if (sheen && panel) {
      const r = panel.getBoundingClientRect();
      sheen.style.setProperty('--sheen-x', (e.clientX - r.left).toFixed(0) + 'px');
      sheen.style.setProperty('--sheen-y', (e.clientY - r.top).toFixed(0) + 'px');
      const inside = e.clientX > r.left - 60 && e.clientX < r.right + 60 && e.clientY > r.top - 60 && e.clientY < r.bottom + 60;
      sheen.style.opacity = inside ? 1 : 0;
    }
  }, { passive: true });
  terminal.addEventListener('pointerleave', () => { pointer.on = false; pointer.nx = pointer.ny = 0; if (sheen) sheen.style.opacity = 0; });

  // ---- loop ----------------------------------------------------------------------
  let raf = 0, stopped = false, ema = 0, slow = 0, skip = false;
  function release() { // free the canvases once the terminal is closed
    if (host.isConnected === false) return;
    const mo = new MutationObserver(() => { if (terminal.hidden) { host.remove(); mo.disconnect(); } });
    mo.observe(terminal, { attributes: true, attributeFilter: ['hidden'] });
  }
  function stop(remove) {
    stopped = true; cancelAnimationFrame(raf);
    if (!remove) release();
    window.removeEventListener('resize', onResize);
    document.removeEventListener('kdc:entry-granted', onGranted);
    if (remove) { host.remove(); if (panel) { panel.style.transform = ''; panel.style.willChange = ''; } terminal.classList.remove('has-lattice'); if (sheen) sheen.remove(); }
  }
  function frame(now) {
    if (stopped) return;
    raf = requestAnimationFrame(frame);
    if (terminal.hidden) { stop(true); return; }
    if (terminal.classList.contains('entry-handover')) { stop(false); return; } // freeze the lit frame for the CRT collapse
    if (quality === 0) { skip = !skip; if (skip) return; }
    const t = (now - t0) / 1000, dt = Math.min(.1, (now - last) / 1000); last = now;
    if (document.hidden) { last=now; nextPulse=t+period; return; }
    if (t >= nextPulse) { emitBeat(t); nextPulse = t + period; }
    if (t >= nextSpark) { spawnSpark(t); nextSpark = t + .12 + Math.random() * .22; }
    flare = Math.max(0, flare - dt / 1.5);
    // halo envelope follows the most recent heartbeat
    let h = 0; for (const p of pulses) { const a = t - p.t0; if (a >= 0) h += p.amp * Math.exp(-a / .6); }
    haloLevel += (clamp(h, 0, 1.4) - haloLevel) * (1 - Math.exp(-dt * 12));
    const c0 = performance.now();
    drawLight(t, dt); applyDepth(t, dt);
    const cost = performance.now() - c0; ema = ema ? ema * .92 + cost * .08 : cost;
    if (ema > 9 && quality > 0 && ++slow > 45) { quality--; slow = 0; ema = 0; if (quality < 2) build(); }
  }
  function onGranted() { // authorisation: three quick, hard pulses and a flare while the progress bar runs
    const t = (performance.now() - t0) / 1000;
    for (let i = 0; i < 3; i++) emit(t + i * .15, 1.35 - i * .12, speedBase() * 1.9, D * .26, 26);
    flare = 1; nextPulse = t + 2.2;
  }
  let rs = 0;
  function onResize() { clearTimeout(rs); rs = setTimeout(() => { if (stopped) return; measurePanel(); build(); if (reducedQuery.matches) drawStatic(); }, 140); }

  function drawStatic() { // reduced motion: one still frame of the lit lattice, no loop
    pulses.length = 0; emit(0, .5, 1, D * .2, 30); const t = clamp(maxDist * .42, 0, maxDist);
    pulses[0].speed = 1; pulses[0].t0 = -t; // wavefront parked mid-screen
    haloLevel = .6; flare = 0; drawLight(0, .016);
  }

  window.addEventListener('resize', onResize);
  document.addEventListener('kdc:entry-granted', onGranted);
  measurePanel(); build();
  if (reducedQuery.matches) { drawStatic(); release(); return; }
  tiltOn = false; // keep the terminal panel stationary; only the lattice lights move
  if (tiltOn) panel.style.willChange = 'transform';
  raf = requestAnimationFrame(frame);
})();
