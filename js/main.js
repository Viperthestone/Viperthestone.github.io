(() => {
  'use strict';

  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const motionOn = () => html.dataset.motion !== 'off';
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';

  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ---------------- Video player ---------------- */
  const VIDEOS = {
    'ai-websites': { src: 'assets/video/ai-websites.mp4', poster: 'assets/img/ai-websites.jpg', title: 'Build client websites with AI · Education' },
    'sweet-shop': { src: 'assets/video/sweet-shop.mp4', poster: 'assets/img/sweet-shop.jpg', title: 'Day 01: a brand kit for a sweet shop · Education' },
    'bharosa': { src: 'assets/video/bharosa.mp4', poster: 'assets/img/bharosa.jpg', title: 'Bharosa: an interactive AI 2D story' },
  };
  const dlg = $('#player');
  const pv = $('#playerVideo');
  const pt = $('#playerTitle');
  let lastFocus = null;

  function openPlayer(key) {
    const v = VIDEOS[key];
    if (!v) return;
    lastFocus = document.activeElement;
    pv.src = v.src;
    pv.poster = v.poster;
    pt.textContent = v.title;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    pv.play().catch(() => {});
  }
  function closePlayer() {
    if (dlg.open) dlg.close();
  }
  dlg.addEventListener('close', () => {
    pv.pause();
    pv.removeAttribute('src');
    pv.load();
    if (lastFocus) lastFocus.focus();
  });
  $('#playerClose').addEventListener('click', closePlayer);
  dlg.addEventListener('click', (e) => { if (e.target === dlg) closePlayer(); });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-play]');
    if (!t) return;
    e.preventDefault();
    openPlayer(t.dataset.play);
  });

  /* ---------------- Hero portrait or reel ---------------- */
  const portrait = $('.hero-portrait');
  const heroReel = $('.hero-reel');
  const keepReelIfNeeded = () => {
    if (portrait && portrait.complete && portrait.naturalWidth > 0 && heroReel) heroReel.remove();
  };
  if (portrait) {
    if (portrait.complete) keepReelIfNeeded();
    else portrait.addEventListener('load', keepReelIfNeeded, { once: true });
  }

  /* ---------------- Work cards ---------------- */
  $$('.work-card').forEach((card) => {
    const v = $('video', card);
    if (!v) return;
    const start = () => {
      if (!motionOn()) return;
      if (!v.getAttribute('src')) {
        v.src = v.dataset.src;
        v.addEventListener('playing', () => v.classList.add('ready'), { once: true });
      }
      v.play().catch(() => {});
    };
    const stop = () => v.pause();
    card.addEventListener('mouseenter', start);
    card.addEventListener('mouseleave', stop);
    card.addEventListener('focusin', start);
    card.addEventListener('focusout', stop);
  });

  const tabs = $$('.tabs [data-filter]');
  tabs.forEach((t) => t.addEventListener('click', () => {
    tabs.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
    const f = t.dataset.filter;
    $$('.work-card').forEach((c) => {
      const show = f === 'all' || c.dataset.cat === f;
      c.classList.toggle('is-hidden', !show);
      if (show && motionOn() && c.animate) {
        c.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: EASE });
      }
    });
  }));

  /* ---------------- Compare slider ---------------- */
  const cmp = $('.compare');
  const cmpRange = cmp && $('.cmp-range', cmp);
  if (cmp) cmpRange.addEventListener('input', () => cmp.style.setProperty('--pos', cmpRange.value + '%'));
  function hintCompare() {
    if (!cmp || cmp._hinted || !motionOn()) return;
    cmp._hinted = true;
    const seq = [50, 26, 74, 50];
    const dur = 2000;
    setTimeout(() => {
      const t0 = performance.now();
      const step = (now) => {
        const k = clamp((now - t0) / dur, 0, 1);
        const seg = k * (seq.length - 1);
        const i = Math.min(Math.floor(seg), seq.length - 2);
        const f = seg - i;
        const e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;
        const v = seq[i] + (seq[i + 1] - seq[i]) * e;
        cmp.style.setProperty('--pos', v.toFixed(2) + '%');
        cmpRange.value = String(Math.round(v));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, 350);
  }

  /* ---------------- Count up ---------------- */
  function countUp(el) {
    if (el._counted) return;
    el._counted = true;
    const to = Number(el.dataset.count);
    if (!motionOn()) { el.textContent = String(to); return; }
    const dur = 1400;
    const t0 = performance.now();
    const step = (now) => {
      const k = clamp((now - t0) / dur, 0, 1);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  const watchIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      if (B.running && el.closest('.b-wait')) return;
      if (el.hasAttribute('data-count')) countUp(el);
      if (el === cmp) hintCompare();
    });
  }, { threshold: 0.4 });
  $$('[data-count]').forEach((el) => watchIO.observe(el));
  if (cmp) watchIO.observe(cmp);

  const reelCard = $('.reel-card video');
  if (reelCard) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && motionOn()) reelCard.play().catch(() => {});
      else reelCard.pause();
    }, { threshold: 0.3 }).observe(reelCard);
  }

  /* ---------------- Nav, menu, scroll effects ---------------- */
  const nav = $('#nav');
  const links = $$('.nav-links a');
  const secIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      links.forEach((a) => {
        const on = a.getAttribute('href') === '#' + e.target.id;
        a.classList.toggle('active', on);
        if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['work', 'results', 'about', 'journey', 'contact'].forEach((id) => {
    const s = document.getElementById(id);
    if (s) secIO.observe(s);
  });

  const menuBtn = $('#menuBtn');
  const menu = $('#mobileMenu');
  function setMenu(open) {
    menuBtn.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    document.body.style.overflow = open ? 'hidden' : '';
    $('.sr', menuBtn).textContent = open ? 'Close menu' : 'Open menu';
    $('use', menuBtn).setAttribute('href', open ? '#i-close' : '#i-menu');
  }
  menuBtn.addEventListener('click', () => setMenu(menuBtn.getAttribute('aria-expanded') !== 'true'));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) setMenu(false); });

  const hero = $('.hero');
  const process = $('#process');
  let ticking = false;
  function update() {
    ticking = false;
    const sy = window.scrollY;
    nav.classList.toggle('scrolled', sy > 20);
    if (motionOn()) {
      if (sy < window.innerHeight * 1.3) {
        hero.style.setProperty('--py', (sy * 0.35).toFixed(1) + 'px');
        hero.style.setProperty('--py2', (sy * 0.12).toFixed(1) + 'px');
        hero.style.setProperty('--py3', (sy * -0.06).toFixed(1) + 'px');
      }
      if (process) {
        const r = process.getBoundingClientRect();
        const p = clamp((window.innerHeight * 0.75 - r.top) / r.height, 0, 1);
        process.style.setProperty('--p', p.toFixed(3));
      }
    } else {
      ['--py', '--py2', '--py3'].forEach((p) => hero.style.removeProperty(p));
      if (process) process.style.removeProperty('--p');
    }
  }
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------------- Agent build effect ---------------- */
  const COLORS = ['#4da3ff', '#ff6b9a', '#7cf29a', '#ffc44d', '#b48cff', '#5ce1e6', '#ff8a4d', '#e6f0ff', '#9cff57', '#ff5ce1', '#ffd6a5', '#6ee7ff'];
  const MAX_AGENTS = 24;
  const B = { els: [], visible: new Set(), agents: [], running: false, built: 0, t0: 0, timer: 0, wander: 0, io: null, speed: 1, hideT: 0 };

  const grid = document.createElement('div');
  grid.className = 'build-grid';
  grid.setAttribute('aria-hidden', 'true');
  document.body.prepend(grid);
  ['', ' left'].forEach((c) => {
    const r = document.createElement('div');
    r.className = 'build-ruler' + c;
    r.setAttribute('aria-hidden', 'true');
    document.body.appendChild(r);
  });
  const layer = document.createElement('div');
  layer.className = 'agents';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  const hud = document.createElement('div');
  hud.className = 'hud hide';
  hud.innerHTML =
    '<span class="hud-dots" aria-hidden="true"></span>' +
    '<span class="hud-text"></span>' +
    '<span class="hud-bar" aria-hidden="true"><i></i></span>' +
    '<span class="hud-chip"></span>' +
    '<button class="hud-btn" type="button" hidden><svg class="ic" aria-hidden="true" style="width:14px;height:14px;vertical-align:-3px;margin-right:4px"><use href="#i-replay"/></svg>Replay</button>' +
    '<button class="hud-x" type="button" aria-label="Skip the build animation"><svg class="ic" aria-hidden="true"><use href="#i-close"/></svg></button>';
  document.body.appendChild(hud);
  const hudText = $('.hud-text', hud);
  const hudChip = $('.hud-chip', hud);
  const hudBar = $('.hud-bar i', hud);
  const hudDots = $('.hud-dots', hud);
  const hudReplay = $('.hud-btn', hud);
  const hudX = $('.hud-x', hud);
  const announce = $('#announce');

  function setChip(text, kind) {
    hudChip.textContent = text;
    hudChip.className = 'hud-chip' + (kind ? ' ' + kind : '');
  }
  function updateHud() {
    if (!B.running) return;
    const total = B.els.length;
    hudText.innerHTML = '<b>' + B.agents.length + '</b> agents · <b>' + B.built + '</b> / ' + total + ' layers';
    hudBar.style.width = (total ? (B.built / total) * 100 : 0) + '%';
    hudDots.innerHTML = B.agents.slice(0, 5).map((a) => '<i style="background:' + a.color + '"></i>').join('');
  }

  function prepEls() {
    B.els = $$('[data-b]');
    B.els.forEach((el, i) => {
      el._bi = i;
      if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
      if (!el.querySelector(':scope > .bp')) {
        const bp = document.createElement('i');
        bp.className = 'bp';
        bp.setAttribute('aria-hidden', 'true');
        bp.innerHTML = '<b></b><b></b><b></b><b></b><em></em>' + (el.dataset.b === 'media' ? '<span class="bp-img"></span>' : '');
        el.appendChild(bp);
      }
    });
  }

  function place(a, x, y, instant) {
    a.x = x;
    a.y = y;
    const t = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
    if (instant) {
      a.el.style.transition = 'none';
      a.el.style.transform = t;
      void a.el.offsetWidth;
      a.el.style.transition = '';
    } else {
      a.el.style.transform = t;
    }
  }
  function makeAgent(i) {
    const color = COLORS[i % COLORS.length];
    const el = document.createElement('div');
    el.className = 'agent';
    el.innerHTML =
      '<svg class="arrow" viewBox="0 0 20 22"><path d="M2 2l15.5 7.4-6.6 1.9L8 18.5z" fill="' + color + '" stroke="#fff" stroke-width="1.4" stroke-linejoin="round"/></svg>' +
      '<svg class="ibeam" viewBox="0 0 12 22"><path d="M2.5 1.5h7M6 1.5v19M2.5 20.5h7" stroke="' + color + '" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>';
    layer.appendChild(el);
    const a = { el, color, busy: false, x: 0, y: 0 };
    const W = window.innerWidth;
    const H = window.innerHeight;
    const edge = Math.floor(Math.random() * 4);
    const sx = edge === 0 ? -30 : edge === 1 ? W + 30 : rand(0, W);
    const sy = edge === 2 ? -30 : edge === 3 ? H + 30 : rand(0, H);
    place(a, sx, sy, true);
    return a;
  }
  function spawnAgents(n, around) {
    for (let k = 0; k < n && B.agents.length < MAX_AGENTS; k++) {
      const a = makeAgent(B.agents.length);
      B.agents.push(a);
      requestAnimationFrame(() => {
        if (around) {
          const ang = rand(0, Math.PI * 2);
          const r = rand(60, 140);
          place(a, around.x + Math.cos(ang) * r, around.y + Math.sin(ang) * r);
        } else {
          place(a, rand(window.innerWidth * 0.15, window.innerWidth * 0.85), rand(window.innerHeight * 0.2, window.innerHeight * 0.8));
        }
      });
    }
    updateHud();
  }
  function wander() {
    B.agents.forEach((a) => {
      if (a.busy || Math.random() < 0.35) return;
      place(a, clamp(a.x + rand(-180, 180), 20, window.innerWidth - 40), clamp(a.y + rand(-140, 140), 70, window.innerHeight - 90));
    });
  }
  function clearAgents() {
    B.agents.forEach((a) => {
      a.el.classList.add('gone');
      setTimeout(() => a.el.remove(), 600);
    });
    B.agents = [];
  }

  function hasWaitingAncestor(el) {
    const p = el.parentElement && el.parentElement.closest('[data-b]');
    return !!(p && !p._done);
  }
  function labelFor(el, r) {
    const cls = [...el.classList].find((c) => !c.startsWith('b-'));
    return el.tagName.toLowerCase() + (cls ? '.' + cls : '') + '  ' + Math.round(r.width) + '×' + Math.round(r.height);
  }

  function restoreType(el) {
    if (!el._segs) return;
    el._segs.forEach((g) => { g.node.nodeValue = g.full; g.ghost.remove(); });
    el._segs = null;
  }
  function typeIn(el, a) {
    return new Promise((resolve) => {
      const nodes = [];
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => (n.parentElement.closest('.bp') ? NodeFilter.FILTER_REJECT : n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP),
      });
      let n;
      while ((n = walker.nextNode())) nodes.push(n);
      const segs = nodes.map((node) => {
        const full = node.nodeValue;
        const ghost = document.createElement('span');
        ghost.className = 'b-ghost';
        ghost.textContent = full;
        node.nodeValue = '';
        node.after(ghost);
        return { node, ghost, full };
      });
      el._segs = segs;
      const total = segs.reduce((s, g) => s + g.full.length, 0);
      const dur = clamp(total * 24, 260, 1400) * B.speed;
      const t0 = performance.now();
      const range = document.createRange();
      const tick = (now) => {
        if (!B.running || el._done) { restoreType(el); resolve(); return; }
        const k = clamp((now - t0) / dur, 0, 1);
        let c = Math.round(total * k);
        let caret = null;
        let off = 0;
        for (const g of segs) {
          const take = clamp(c, 0, g.full.length);
          g.node.nodeValue = g.full.slice(0, take);
          g.ghost.textContent = g.full.slice(take);
          if (take > 0) { caret = g.node; off = take; }
          c -= take;
        }
        if (caret) {
          range.setStart(caret, off - 1);
          range.setEnd(caret, off);
          const rects = range.getClientRects();
          const rr = rects[rects.length - 1];
          if (rr && rr.height) place(a, rr.right + 2, rr.top + (rr.height - 22) / 2);
        }
        if (k < 1) requestAnimationFrame(tick);
        else { restoreType(el); resolve(); }
      };
      requestAnimationFrame(tick);
    });
  }

  function finishEl(el, instant) {
    if (el._done) return;
    el._done = true;
    el._claimed = true;
    if (instant) {
      restoreType(el);
      el.classList.remove('b-wait', 'b-active');
    }
    B.built++;
    $$('[data-count]', el).forEach(countUp);
    if (el === cmp) hintCompare();
  }

  async function work(a, el) {
    a.busy = true;
    el._claimed = true;
    const r = el.getBoundingClientRect();
    const tx = clamp(r.left + Math.min(28, r.width * 0.25), 6, window.innerWidth - 26);
    const ty = clamp(r.top + Math.min(20, r.height * 0.5), 6, window.innerHeight - 30);
    place(a, tx, ty);
    await wait(420 * B.speed + rand(0, 160));
    if (!B.running || el._done) { a.busy = false; return; }

    const em = el.querySelector(':scope > .bp em');
    if (em) em.textContent = labelFor(el, el.getBoundingClientRect());
    el.classList.add('b-active');

    if ((el.dataset.b || 'box') === 'type') {
      el.classList.remove('b-wait');
      a.el.classList.add('typing', 'fast');
      await typeIn(el, a);
      a.el.classList.remove('typing', 'fast');
    } else {
      await wait((el.dataset.b === 'media' ? 650 : 320) * B.speed);
      if (!B.running) { a.busy = false; return; }
      el.classList.remove('b-wait');
      el.classList.add('b-in');
      const end = (e) => { if (e.target === el) { el.classList.remove('b-in'); el.removeEventListener('animationend', end); } };
      el.addEventListener('animationend', end);
    }
    await wait(140 * B.speed);
    el.classList.remove('b-active');
    finishEl(el);
    a.busy = false;
    place(a, clamp(a.x + rand(-60, 60), 10, window.innerWidth - 30), clamp(a.y + rand(24, 70), 10, window.innerHeight - 30));
    pump();
  }

  function pump() {
    if (!B.running) return;
    for (const el of B.els) {
      if (el._done || el._claimed) continue;
      if (!el.getClientRects().length) { finishEl(el, true); continue; }
      if (el.getBoundingClientRect().bottom < 0) finishEl(el, true);
    }
    const ready = [];
    B.visible.forEach((el) => { if (!el._done && !el._claimed && !hasWaitingAncestor(el)) ready.push(el); });
    ready.sort((x, y) => x._bi - y._bi);
    const want = clamp(4 + Math.ceil(ready.length / 2), 4, MAX_AGENTS);
    if (B.agents.length < want) spawnAgents(Math.min(3, want - B.agents.length));
    B.speed = ready.length > 14 ? 0.45 : ready.length > 7 ? 0.7 : 1;
    for (const a of B.agents) {
      if (a.busy) continue;
      const el = ready.shift();
      if (!el) break;
      work(a, el);
    }
    const active = B.agents.some((a) => a.busy) || ready.length > 0;
    if (active) setChip('Building');
    else setChip('Scroll to keep building', 'idle');
    updateHud();
    if (B.built >= B.els.length) finishBuild();
  }

  function scanIntro() {
    return new Promise((resolve) => {
      const s = document.createElement('div');
      s.className = 'scan';
      s.setAttribute('aria-hidden', 'true');
      s.innerHTML = '<span class="scan-logo">S.</span><span class="scan-line"></span>';
      document.body.appendChild(s);
      hudText.innerHTML = 'Scanning page…';
      setChip('Scanning', 'idle');
      spawnAgents(6, { x: window.innerWidth / 2, y: window.innerHeight / 2 });
      setTimeout(() => {
        s.classList.add('out');
        setTimeout(() => s.remove(), 900);
        resolve();
      }, 1400);
    });
  }

  async function startBuild() {
    if (!motionOn()) return;
    stopBuild();
    clearTimeout(B.hideT);
    B.running = true;
    B.built = 0;
    B.visible.clear();
    B.els.forEach((el) => {
      restoreType(el);
      el.classList.add('b-wait');
      el.classList.remove('b-active', 'b-in');
      el._claimed = false;
      el._done = false;
    });
    $$('[data-count]').forEach((el) => { el._counted = false; });
    if (cmp) cmp._hinted = false;
    html.classList.add('is-building', 'show-rulers');
    html.classList.remove('pre-build');
    hudReplay.hidden = true;
    hudX.setAttribute('aria-label', 'Skip the build animation');
    hud.classList.remove('hide');

    B.io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) B.visible.add(e.target); else B.visible.delete(e.target); });
    }, { rootMargin: '0px 0px -4% 0px' });
    B.els.forEach((el) => B.io.observe(el));

    await scanIntro();
    if (!B.running) return;
    B.t0 = performance.now();
    setTimeout(() => html.classList.remove('show-rulers'), 2600);
    B.timer = setInterval(pump, 110);
    B.wander = setInterval(wander, 1100);
    pump();
  }

  function stopBuild() {
    B.running = false;
    clearInterval(B.timer);
    clearInterval(B.wander);
    if (B.io) { B.io.disconnect(); B.io = null; }
    const scan = $('.scan');
    if (scan) scan.remove();
  }

  function finishBuild() {
    if (!B.running) return;
    const n = B.agents.length;
    const secs = ((performance.now() - B.t0) / 1000).toFixed(1);
    stopBuild();
    html.classList.remove('is-building', 'show-rulers');
    hudText.innerHTML = 'Built by <b>' + n + '</b> agents in <b>' + secs + 's</b>';
    hudBar.style.width = '100%';
    setChip('Live', 'done');
    hudReplay.hidden = false;
    hudX.setAttribute('aria-label', 'Close');
    announce.textContent = 'Page built by ' + n + ' agents in ' + secs + ' seconds.';
    orbitFinale();
    B.hideT = setTimeout(() => { if (!hud.matches(':hover')) hud.classList.add('hide'); }, 8000);
  }

  function orbitFinale() {
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const R = Math.min(150, window.innerWidth * 0.3);
    const list = B.agents.slice();
    const n = list.length;
    list.forEach((a, i) => {
      const ang = (i / n) * Math.PI * 2;
      place(a, cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
    });
    setTimeout(() => {
      list.forEach((a) => a.el.classList.add('orbit'));
      const t0 = performance.now();
      const step = (now) => {
        const t = (now - t0) / 1000;
        list.forEach((a, i) => {
          const ang = (i / n) * Math.PI * 2 + t * 1.7;
          const rr = R + Math.sin(t * 3 + i) * 12;
          place(a, cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr);
        });
        if (t < 2.6) requestAnimationFrame(step);
        else clearAgents();
      };
      requestAnimationFrame(step);
    }, 600);
  }

  function skipBuild() {
    const wasRunning = B.running;
    stopBuild();
    B.els.forEach((el) => {
      restoreType(el);
      el.classList.remove('b-wait', 'b-active', 'b-in');
      if (!el._done) {
        el._done = true;
        $$('[data-count]', el).forEach(countUp);
      }
    });
    html.classList.remove('is-building', 'show-rulers', 'pre-build');
    clearAgents();
    hud.classList.add('hide');
    if (wasRunning) announce.textContent = 'Build animation skipped.';
  }

  function replay() {
    if (!motionOn()) setMotion(true);
    window.scrollTo({ top: 0, behavior: 'instant' });
    clearAgents();
    startBuild();
  }

  hudX.addEventListener('click', () => { if (B.running) skipBuild(); else hud.classList.add('hide'); });
  hudReplay.addEventListener('click', replay);
  const replayLink = $('#replayBuild');
  if (replayLink) replayLink.addEventListener('click', replay);
  hud.addEventListener('mouseleave', () => {
    if (!B.running && !hudReplay.hidden) B.hideT = setTimeout(() => hud.classList.add('hide'), 2500);
  });
  hud.addEventListener('mouseenter', () => clearTimeout(B.hideT));

  /* ---------------- Motion toggle ---------------- */
  const mt = $('#motionToggle');
  function syncMotionUi() {
    const on = motionOn();
    mt.setAttribute('aria-pressed', String(on));
    $('.motion-text', mt).textContent = on ? 'Motion on' : 'Motion off';
    mt.setAttribute('aria-label', on ? 'Motion is on. Turn motion off' : 'Motion is off. Turn motion on');
  }
  function setMotion(on) {
    html.dataset.motion = on ? 'on' : 'off';
    try { localStorage.setItem('motion', on ? 'on' : 'off'); } catch (e) { /* storage blocked */ }
    syncMotionUi();
    if (!on) {
      skipBuild();
      $$('video[autoplay]').forEach((v) => v.pause());
      if (reelCard) reelCard.pause();
    } else {
      $$('video[autoplay]').forEach((v) => v.play().catch(() => {}));
    }
    update();
  }
  mt.addEventListener('click', () => setMotion(!motionOn()));
  syncMotionUi();
  if (!motionOn()) $$('video[autoplay]').forEach((v) => { v.removeAttribute('autoplay'); v.pause(); });

  /* ---------------- Start ---------------- */
  prepEls();
  update();
  if (motionOn()) startBuild();
  else html.classList.remove('pre-build');
})();
