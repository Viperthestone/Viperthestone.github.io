(() => {
  'use strict';

  const html = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const motionOn = () => html.dataset.motion !== 'off';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const nf = (v, dec = 0) => new Intl.NumberFormat('en-IN', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(v);

  const year = $('#year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ================= Video player ================= */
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
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    pv.play().catch(() => {});
  }
  dlg.addEventListener('close', () => {
    pv.pause();
    pv.removeAttribute('src');
    pv.load();
    if (lastFocus) lastFocus.focus();
  });
  $('#playerClose').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-play]');
    if (!t) return;
    e.preventDefault();
    openPlayer(t.dataset.play);
  });

  /* ================= Edits grid ================= */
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
  const workTabs = $$('.tabs [data-filter]');
  workTabs.forEach((t) => t.addEventListener('click', () => {
    workTabs.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
    const f = t.dataset.filter;
    $$('.work-card').forEach((c) => {
      const show = f === 'all' || c.dataset.cat === f;
      c.classList.toggle('is-hidden', !show);
      if (show) { c.classList.add('in', 'done'); }
      if (show && motionOn() && c.animate) c.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: EASE });
    });
  }));

  /* ================= Compare slider ================= */
  const cmp = $('.compare');
  const cmpRange = cmp && $('.cmp-range', cmp);
  if (cmp) cmpRange.addEventListener('input', () => { cmp._hinted = true; cmp.style.setProperty('--pos', cmpRange.value + '%'); });
  function hintCompare(delay) {
    if (!cmp || cmp._hinted || !motionOn()) return;
    cmp._hinted = true;
    const seq = [50, 26, 74, 50];
    setTimeout(() => {
      const t0 = performance.now();
      const step = (now) => {
        const k = clamp((now - t0) / 2200, 0, 1);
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
    }, (delay || 0) + 900);
  }

  /* ================= Number tween ================= */
  function tween(el, to, { dec = 0, prefix = '', suffix = '', dur = 1300, delay = 0 } = {}) {
    const set = (v) => { el.textContent = prefix + nf(v, dec) + suffix; };
    if (!motionOn()) { set(to); return; }
    set(0);
    setTimeout(() => {
      const t0 = performance.now();
      const step = (now) => {
        const k = clamp((now - t0) / dur, 0, 1);
        set(to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, delay);
  }
  function countUp(el, delay) {
    if (el._counted) return;
    el._counted = true;
    tween(el, Number(el.dataset.count), { delay });
  }

  /* ================= Nav, menu, scroll ================= */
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
  ['campaigns', 'work', 'results', 'about', 'journey', 'contact'].forEach((id) => {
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
    const max = document.documentElement.scrollHeight - window.innerHeight;
    nav.classList.toggle('scrolled', sy > 20);
    nav.style.setProperty('--sp', max > 0 ? (sy / max).toFixed(4) : '0');
    if (motionOn()) {
      if (sy < window.innerHeight * 1.3) {
        hero.style.setProperty('--py', (sy * 0.35).toFixed(1) + 'px');
        hero.style.setProperty('--py2', (sy * 0.12).toFixed(1) + 'px');
        hero.style.setProperty('--py3', (sy * -0.06).toFixed(1) + 'px');
      }
      if (process) {
        const r = process.getBoundingClientRect();
        process.style.setProperty('--p', clamp((window.innerHeight * 0.75 - r.top) / r.height, 0, 1).toFixed(3));
      }
    } else {
      ['--py', '--py2', '--py3'].forEach((p) => hero.style.removeProperty(p));
      if (process) process.style.removeProperty('--p');
    }
  }
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', () => requestAnimationFrame(update));

  const reelCard = $('.reel-card video');
  if (reelCard) {
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && motionOn()) reelCard.play().catch(() => {});
      else reelCard.pause();
    }, { threshold: 0.3 }).observe(reelCard);
  }

  /* ================= Sample campaigns ================= */
  const CAMPAIGNS = {
    dental: {
      title: 'BrightSmile Dental · Smile check leads',
      status: 'Leads objective · 14 days',
      format: 'Instagram feed · 4:5',
      ad: {
        type: 'feed', handle: 'brightsmile.dental', initial: 'B', color: '#14857e', creative: 'dental', cta: 'Book now', likes: '1,284',
        caption: 'Bleeding gums or a chipped tooth? Get a full smile check with a digital scan this week for ₹299. Slots fill fast.',
      },
      kpis: [
        { label: 'Amount spent', value: 18640, prefix: '₹', sub: 'CPM ₹180.13' },
        { label: 'Leads', value: 212, sub: 'Instant form' },
        { label: 'Cost per lead', value: 87.92, prefix: '₹', dec: 2, sub: 'Target was ₹110' },
        { label: 'Link CTR', value: 2.31, suffix: '%', dec: 2, sub: 'CPC ₹7.80' },
      ],
      chart: { title: 'Leads per day', unit: 'leads', data: [6, 8, 7, 11, 10, 13, 12, 15, 17, 15, 20, 22, 26, 30], note: { i: 7, text: 'Winning creative live' } },
      ab: { title: 'Hook test', sub: 'Link CTR by creative', unit: '%', a: { name: 'Smile photo, static', v: 1.42 }, b: { name: 'Dentist on camera, 9s edit', v: 2.87 } },
      funnel: { title: 'Funnel', sub: 'Impression to booked visit', steps: [['Impressions', 103480], ['Link clicks', 2391], ['Leads', 212], ['Booked visits', 64]] },
      targeting: ['Gurugram + 8 km', 'Age 25–54', 'Dental care interests', 'Lookalike 1% of patients'],
    },
    sweets: {
      title: 'Mithai Ghar · Festive gift boxes',
      status: 'Sales objective · 14 days',
      format: 'Instagram feed · 1:1',
      ad: {
        type: 'feed', handle: 'mithaighar.kolkata', initial: 'M', color: '#c2410c', creative: 'sweets', cta: 'Shop now', likes: '3,917',
        caption: 'Diwali gift boxes, packed fresh every morning. Kaju katli, rasgulla and more from ₹499 with free delivery across Kolkata.',
      },
      kpis: [
        { label: 'Amount spent', value: 24310, prefix: '₹', sub: 'CPM ₹114.86' },
        { label: 'Purchases', value: 386, sub: 'Revenue ₹1,14,986' },
        { label: 'Cost per purchase', value: 62.98, prefix: '₹', dec: 2, sub: 'Add to cart 1,102' },
        { label: 'ROAS', value: 4.73, suffix: 'x', dec: 2, sub: 'Link CTR 1.86%' },
      ],
      chart: { title: 'Purchases per day', unit: 'purchases', data: [9, 11, 10, 14, 13, 17, 19, 22, 24, 28, 33, 41, 57, 88], note: { i: 10, text: 'Budget raised for Diwali week' } },
      ab: { title: 'Creative test', sub: 'Link CTR by creative', unit: '%', a: { name: 'Product flat lay, static', v: 1.31 }, b: { name: 'Unboxing Reel, 7s edit', v: 2.24 } },
      funnel: { title: 'Funnel', sub: 'Impression to purchase', steps: [['Impressions', 211640], ['Link clicks', 3937], ['Add to cart', 1102], ['Purchases', 386]] },
      targeting: ['Kolkata + Howrah', 'Age 24–55', 'Advantage+ audience', 'Retarget 30 day visitors'],
    },
    workshop: {
      title: 'Brand Builder Workshop · Webinar sign ups',
      status: 'Leads objective · 14 days',
      format: 'Instagram Reels · 9:16',
      ad: {
        type: 'reel', handle: 'brandbuilder.live', initial: 'B', color: '#7c3aed', video: 'assets/video/sweet-shop-preview.mp4', poster: 'assets/img/sweet-shop.jpg', cta: 'Sign up free', likes: '8,402',
        caption: 'Day 01 of 15: one sweet shop, one brand kit, zero rupees to start. Join the free live workshop.',
      },
      kpis: [
        { label: 'Amount spent', value: 12980, prefix: '₹', sub: 'CPM ₹133.53' },
        { label: 'Sign ups', value: 431, sub: 'Webinar form' },
        { label: 'Cost per sign up', value: 30.12, prefix: '₹', dec: 2, sub: 'Target was ₹45' },
        { label: 'Hook rate', value: 38.4, suffix: '%', dec: 1, sub: 'Link CTR 1.97%' },
      ],
      chart: { title: 'Sign ups per day', unit: 'sign ups', data: [18, 22, 25, 23, 29, 31, 27, 34, 33, 36, 35, 38, 39, 41], note: { i: 4, text: 'Question hook replaced logo intro' } },
      ab: { title: 'First 3 seconds', sub: 'Hook rate by opening', unit: '%', a: { name: 'Logo intro', v: 21.6 }, b: { name: 'Question hook with captions', v: 41.2 } },
      funnel: { title: 'Funnel', sub: 'Impression to sign up', steps: [['Impressions', 97210], ['3s video plays', 37329], ['Link clicks', 1915], ['Sign ups', 431]] },
      targeting: ['India, Hindi speakers', 'Age 20–35', 'Freelancing and small business', 'Reels engagers 365 days'],
    },
  };

  const icon = (id, cls = 'ic', style = '') => '<svg class="' + cls + '" aria-hidden="true"' + (style ? ' style="' + style + '"' : '') + '><use href="#' + id + '"/></svg>';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function creativeHTML(kind) {
    if (kind === 'dental') {
      return '<div class="cr cr-dental"><p class="cr-kick">BrightSmile Dental</p><p class="cr-head">Smile check<br><span>for ₹299</span></p>' +
        '<p class="cr-sub">Digital scan and dentist consult. This week only.</p>' + icon('i-tooth', 'cr-tooth') +
        '<span class="cr-badge">' + icon('i-pin', 'ic', 'width:12px;height:12px') + 'Sector 54, Gurugram</span></div>';
    }
    return '<div class="cr cr-sweets"><p class="cr-kick">Mithai Ghar · Kolkata</p><p class="cr-head">Diwali gift boxes</p><span class="cr-price">from ₹499</span>' +
      '<span class="cr-box b1"></span><span class="cr-box b2"></span><span class="cr-spark s1">✦</span><span class="cr-spark s2">✦</span><span class="cr-spark s3">✦</span>' +
      '<p class="cr-sub">Free delivery across Kolkata</p></div>';
  }
  function phoneHTML(c) {
    const a = c.ad;
    const av = '<span class="ig-av" style="background:' + a.color + '">' + a.initial + '</span>';
    if (a.type === 'reel') {
      return '<div class="ph-swap"><div class="reel"><video src="' + a.video + '" poster="' + a.poster + '" muted loop playsinline autoplay preload="metadata"></video>' +
        '<div class="reel-ui"><span class="reel-top">Reels</span>' +
        '<div class="reel-side"><span>' + icon('i-heart') + a.likes + '</span><span>' + icon('i-comment') + '211</span><span>' + icon('i-send') + 'Share</span>' + icon('i-more') + '</div>' +
        '<div class="reel-bottom"><div class="reel-who">' + av + '<b>' + esc(a.handle) + '</b><small>· Sponsored</small></div>' +
        '<p class="reel-cap">' + esc(a.caption) + '</p>' +
        '<div class="reel-cta"><span>' + esc(a.cta) + '</span>' + icon('i-chev', 'ic', 'width:16px;height:16px') + '</div>' +
        '<p class="reel-audio">' + icon('i-music') + 'Original audio · ' + esc(a.handle) + '</p></div></div></div></div>';
    }
    return '<div class="ph-swap"><div class="ph-status"><span>9:41</span><i></i></div><div class="ig">' +
      '<div class="ig-top">' + av + '<div><strong>' + esc(a.handle) + '</strong><small>Sponsored</small></div>' + icon('i-more') + '</div>' +
      '<div class="ig-media">' + creativeHTML(a.creative) + '</div>' +
      '<div class="ig-cta"><span>' + esc(a.cta) + '</span>' + icon('i-chev') + '</div>' +
      '<div class="ig-actions">' + icon('i-heart') + icon('i-comment') + icon('i-send') + '<span class="sp"></span>' + icon('i-bookmark') + '</div>' +
      '<p class="ig-likes">' + esc(a.likes) + ' likes</p>' +
      '<p class="ig-cap"><strong>' + esc(a.handle) + '</strong>' + esc(a.caption) + '</p>' +
      '<p class="ig-more">View all 86 comments</p></div></div>';
  }

  /* ----- line chart (single series, crosshair + tooltip, table twin) ----- */
  const chartBox = $('#chart');
  let chartState = null;
  function niceStep(raw) {
    const p = Math.pow(10, Math.floor(Math.log10(raw)));
    const f = raw / p;
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
  }
  function drawChart(c, animate) {
    const ch = c.chart;
    const data = ch.data;
    const n = data.length;
    const W = Math.max(chartBox.clientWidth, 260);
    const H = chartBox.clientHeight || 216;
    const m = { t: 26, r: 36, b: 26, l: 32 };
    const iw = W - m.l - m.r;
    const ih = H - m.t - m.b;
    const step = niceStep(Math.max(...data) / 4);
    const max = Math.ceil(Math.max(...data) / step) * step;
    const x = (i) => m.l + (iw * i) / (n - 1);
    const y = (v) => m.t + ih * (1 - v / max);
    let g = '';
    for (let v = 0; v <= max + 1e-9; v += step) {
      g += '<line class="grid" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>' +
        '<text x="' + (m.l - 8) + '" y="' + y(v) + '" dy=".32em" text-anchor="end">' + nf(v) + '</text>';
    }
    [[0, 'start'], [6, 'middle'], [n - 1, 'end']].forEach(([i, anchor]) => {
      g += '<text x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="' + anchor + '">Day ' + (i + 1) + '</text>';
    });
    if (ch.note) {
      const nx = x(ch.note.i);
      const left = ch.note.i < n / 2;
      g += '<line class="note-line" x1="' + nx + '" x2="' + nx + '" y1="' + (m.t - 6) + '" y2="' + (m.t + ih) + '"/>' +
        '<text class="note-text" x="' + (nx + (left ? 6 : -6)) + '" y="' + (m.t - 10) + '" text-anchor="' + (left ? 'start' : 'end') + '">' + esc(ch.note.text) + '</text>';
    }
    const pts = data.map((v, i) => [x(i), y(v)]);
    const line = 'M' + pts.map((p) => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');
    const area = line + ' L' + x(n - 1).toFixed(1) + ' ' + (m.t + ih) + ' L' + x(0).toFixed(1) + ' ' + (m.t + ih) + ' Z';
    const last = pts[n - 1];
    g += '<path class="area" d="' + area + '"/>' +
      '<path class="line" d="' + line + '"/>' +
      '<g class="end"><circle class="end-dot" cx="' + last[0] + '" cy="' + last[1] + '" r="4.5"/>' +
      '<text class="end-label" x="' + (last[0] + 9) + '" y="' + last[1] + '" dy=".32em">' + nf(data[n - 1]) + '</text></g>' +
      '<g class="hover-g"><line class="xh" y1="' + m.t + '" y2="' + (m.t + ih) + '"/><circle class="xh-dot" r="5"/></g>' +
      '<rect class="hit" x="' + m.l + '" y="0" width="' + iw + '" height="' + H + '" fill="transparent"/>';
    chartBox.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">' + g + '</svg>' +
      '<div class="tt"><span class="tt-v"></span><span class="tt-k"><i></i><span class="tt-l"></span></span></div>';
    chartBox.setAttribute('role', 'img');
    chartBox.setAttribute('tabindex', '0');
    chartBox.setAttribute('aria-label', ch.title + ' over 14 days, from ' + data[0] + ' on day 1 to ' + data[n - 1] + ' on day 14. Use the arrow keys to read each day.');
    chartState = { c, x, y, n, W, H, m, iw, data, idx: n - 1 };

    if (animate && motionOn()) {
      const lp = $('.line', chartBox);
      const len = lp.getTotalLength();
      const ar = $('.area', chartBox);
      const end = $('.end', chartBox);
      lp.style.strokeDasharray = len;
      lp.style.strokeDashoffset = len;
      ar.style.opacity = '0';
      end.style.opacity = '0';
      requestAnimationFrame(() => requestAnimationFrame(() => {
        lp.style.transition = 'stroke-dashoffset 1.6s ' + EASE;
        lp.style.strokeDashoffset = '0';
        ar.style.transition = 'opacity 1s ' + EASE + ' .5s';
        ar.style.opacity = '1';
        end.style.transition = 'opacity .5s ' + EASE + ' 1.3s';
        end.style.opacity = '1';
      }));
    }
  }
  function showPoint(i) {
    const s = chartState;
    if (!s) return;
    s.idx = clamp(i, 0, s.n - 1);
    const px = s.x(s.idx);
    const py = s.y(s.data[s.idx]);
    const xh = $('.xh', chartBox);
    const dot = $('.xh-dot', chartBox);
    xh.setAttribute('x1', px); xh.setAttribute('x2', px);
    dot.setAttribute('cx', px); dot.setAttribute('cy', py);
    const tt = $('.tt', chartBox);
    $('.tt-v', tt).textContent = nf(s.data[s.idx]) + ' ' + s.c.chart.unit;
    $('.tt-l', tt).textContent = 'Day ' + (s.idx + 1);
    const tw = tt.offsetWidth || 120;
    const left = px + 14 + tw > s.W ? px - 14 - tw : px + 14;
    tt.style.transform = 'translate(' + left + 'px,' + clamp(py - 48, 0, s.H - 52) + 'px)';
    chartBox.classList.add('hovering');
  }
  chartBox.addEventListener('pointermove', (e) => {
    const s = chartState;
    if (!s) return;
    const r = chartBox.getBoundingClientRect();
    const px = (e.clientX - r.left) * (s.W / r.width);
    showPoint(Math.round(((px - s.m.l) / s.iw) * (s.n - 1)));
  });
  chartBox.addEventListener('pointerleave', () => chartBox.classList.remove('hovering'));
  chartBox.addEventListener('focus', () => chartState && showPoint(chartState.idx));
  chartBox.addEventListener('blur', () => chartBox.classList.remove('hovering'));
  chartBox.addEventListener('keydown', (e) => {
    if (!chartState) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      showPoint(chartState.idx + (e.key === 'ArrowRight' ? 1 : -1));
    } else if (e.key === 'Escape') {
      chartBox.classList.remove('hovering');
    }
  });

  function tableHTML(c) {
    const d = c.chart.data;
    return '<table><thead><tr><th scope="col">Day</th>' + d.map((_, i) => '<th scope="col">' + (i + 1) + '</th>').join('') + '</tr></thead>' +
      '<tbody><tr><th scope="row">' + esc(c.chart.unit.charAt(0).toUpperCase() + c.chart.unit.slice(1)) + '</th>' + d.map((v) => '<td>' + nf(v) + '</td>').join('') + '</tr></tbody></table>';
  }
  function abHTML(c) {
    const ab = c.ab;
    const mx = Math.max(ab.a.v, ab.b.v);
    const lift = Math.round((ab.b.v / ab.a.v - 1) * 100);
    const row = (key, d, win) => '<div class="ab-row' + (win ? ' win' : '') + '"><p><span><b>' + key + '</b> ' + esc(d.name) + '</span>' +
      (win ? '<span class="win-badge">' + icon('i-check') + 'Winner +' + lift + '%</span>' : '') + '</p>' +
      '<div class="ab-bar"><span class="ab-fill" data-w="' + ((d.v / mx) * 82).toFixed(1) + '"></span><span class="ab-val">' + nf(d.v, ab.unit === '%' ? (d.v % 1 ? (String(d.v).split('.')[1].length) : 0) : 0) + ab.unit + '</span></div></div>';
    return '<h4>' + esc(ab.title) + '</h4><p class="dk">' + esc(ab.sub) + '</p><div class="ab">' + row('A', ab.a, false) + row('B', ab.b, true) + '</div>';
  }
  function funnelHTML(c) {
    const st = c.funnel.steps;
    let li = '';
    st.forEach(([name, v], i) => {
      if (i > 0) {
        const pct = (v / st[i - 1][1]) * 100;
        li += '<li class="fx">' + icon('i-arrow-down') + nf(pct, 2) + '% of ' + esc(st[i - 1][0].toLowerCase()) + '</li>';
      }
      li += '<li><span>' + esc(name) + '</span><strong>' + nf(v) + '</strong></li>';
    });
    return '<h4>' + esc(c.funnel.title) + '</h4><p class="dk">' + esc(c.funnel.sub) + '</p><ol class="funnel">' + li + '</ol>';
  }

  const adPhone = $('#adPhone');
  const adFormat = $('#adFormat');
  const dashSwap = $('#dashSwap');
  let currentCamp = 'dental';
  let campRevealed = false;

  function renderDash(c, animate) {
    $('#dashStatus').textContent = c.status;
    $('#dashTitle').textContent = c.title;
    $('#kpis').innerHTML = c.kpis.map((k) => '<div class="kpi"><p>' + esc(k.label) + '</p><strong></strong><span>' + esc(k.sub) + '</span></div>').join('');
    $$('#kpis .kpi strong').forEach((el, i) => {
      const k = c.kpis[i];
      const o = { dec: k.dec || 0, prefix: k.prefix || '', suffix: k.suffix || '', dur: 1100, delay: i * 90 };
      if (animate) tween(el, k.value, o); else el.textContent = o.prefix + nf(k.value, o.dec) + o.suffix;
    });
    $('#chartTitle').textContent = c.chart.title;
    $('#chartSub').textContent = 'Line marks day ' + (c.chart.note.i + 1) + ': ' + c.chart.note.text.toLowerCase();
    $('#chartTable').innerHTML = tableHTML(c);
    $('#abCard').innerHTML = abHTML(c);
    $('#funnelCard').innerHTML = funnelHTML(c);
    $('#targeting').innerHTML = c.targeting.map((t) => '<li>' + esc(t) + '</li>').join('');
    drawChart(c, animate);
    const fills = $$('#abCard .ab-fill');
    if (animate && motionOn()) {
      requestAnimationFrame(() => requestAnimationFrame(() => fills.forEach((f, i) => { f.style.transitionDelay = (300 + i * 150) + 'ms'; f.style.width = f.dataset.w + '%'; })));
    } else {
      fills.forEach((f) => { f.style.transition = 'none'; f.style.width = f.dataset.w + '%'; });
    }
  }
  function renderPhone(c, animate) {
    adFormat.textContent = c.format;
    const old = $('.ph-swap', adPhone);
    const put = () => {
      adPhone.innerHTML = phoneHTML(c);
      const fresh = $('.ph-swap', adPhone);
      const v = $('video', adPhone);
      if (v && !motionOn()) { v.removeAttribute('autoplay'); v.pause(); }
      if (animate && motionOn()) {
        fresh.classList.add('out');
        requestAnimationFrame(() => requestAnimationFrame(() => fresh.classList.remove('out')));
      }
    };
    if (old && animate && motionOn()) { old.classList.add('out'); setTimeout(put, 260); } else put();
  }
  function selectCampaign(key, animate) {
    const c = CAMPAIGNS[key];
    if (!c) return;
    currentCamp = key;
    $$('.camp-tabs [role="tab"]').forEach((t) => {
      const on = t.dataset.camp === key;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    $('#camp-panel').setAttribute('aria-labelledby', 'ctab-' + key);
    renderPhone(c, animate);
    if (animate && motionOn()) {
      dashSwap.classList.add('out');
      setTimeout(() => { renderDash(c, true); dashSwap.classList.remove('out'); }, 230);
    } else {
      renderDash(c, false);
    }
  }
  const campTabs = $$('.camp-tabs [role="tab"]');
  campTabs.forEach((t, i) => {
    t.addEventListener('click', () => { if (t.dataset.camp !== currentCamp) selectCampaign(t.dataset.camp, true); });
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const next = campTabs[(i + (e.key === 'ArrowRight' ? 1 : campTabs.length - 1)) % campTabs.length];
      next.focus();
      selectCampaign(next.dataset.camp, true);
    });
  });
  let rsT = 0;
  new ResizeObserver(() => {
    clearTimeout(rsT);
    rsT = setTimeout(() => { if (chartState) drawChart(CAMPAIGNS[currentCamp], false); }, 120);
  }).observe(chartBox);
  selectCampaign('dental', false);

  /* ================= Build-as-you-scroll reveals ================= */
  const layer = document.createElement('div');
  layer.className = 'bp-layer';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  function splitWords(el) {
    if (el._split) return;
    el._split = true;
    const nodes = [];
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) { if (!walker.currentNode.parentElement.closest('.dot')) nodes.push(walker.currentNode); }
    let i = 0;
    nodes.forEach((n) => {
      const frag = document.createDocumentFragment();
      n.nodeValue.split(/(\s+)/).forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        const w = document.createElement('span');
        w.className = 'w';
        const wi = document.createElement('span');
        wi.className = 'wi';
        wi.textContent = part;
        wi.style.setProperty('--wi', String(i++));
        w.appendChild(wi);
        frag.appendChild(w);
      });
      n.parentNode.replaceChild(frag, n);
    });
    // keep a trailing period glued to its word so it never wraps onto its own line
    $$('.dot', el).forEach((d) => {
      let prev = d.previousSibling;
      while (prev && prev.nodeType === 1 && !prev.classList.contains('w') && prev.lastElementChild) prev = prev.lastElementChild;
      if (prev && prev.nodeType === 1 && prev.classList.contains('w')) $('.wi', prev).appendChild(d);
    });
  }
  $$('[data-b="words"]').forEach(splitWords);

  function drawFrame(el, delay) {
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 30) return;
    const f = document.createElement('div');
    f.className = 'bpf';
    f.style.cssText = 'left:' + (r.left + window.scrollX) + 'px;top:' + (r.top + window.scrollY) + 'px;width:' + r.width + 'px;height:' + r.height + 'px;--d:' + delay + 'ms';
    f.innerHTML = '<i class="t"></i><i class="r"></i><i class="b"></i><i class="l"></i><u></u><u></u><u></u><u></u><em></em>';
    $('em', f).textContent = (el.dataset.label || el.tagName.toLowerCase()) + '  ' + Math.round(r.width) + ' × ' + Math.round(r.height);
    layer.appendChild(f);
    setTimeout(() => f.remove(), delay + 2400);
  }
  function markSection(el) {
    const s = el.closest('[data-section]');
    if (!s) return;
    s.classList.add('building');
    clearTimeout(s._bt);
    s._bt = setTimeout(() => s.classList.remove('building'), 1700);
  }
  function reveal(el, delay) {
    const kind = el.dataset.b;
    el.style.setProperty('--d', delay + 'ms');
    if (kind === 'card' || kind === 'media') drawFrame(el, delay);
    el.classList.add('in');
    markSection(el);
    if (el.hasAttribute('data-count')) countUp(el, delay);
    $$('[data-count]', el).forEach((c) => { if (!c.closest('[data-b]:not(.in)')) countUp(c, delay + 250); });
    if (el.classList.contains('camp-dash')) {
      campRevealed = true;
      setTimeout(() => renderDash(CAMPAIGNS[currentCamp], true), delay + 350);
    }
    if (el === cmp) hintCompare(delay);
    const words = kind === 'words' ? $$('.wi', el).length : 0;
    const total = delay + (kind === 'words' ? 1100 + words * 60 : kind === 'mask' ? 1600 : kind === 'card' || kind === 'media' ? 1700 : 1200);
    setTimeout(() => el.classList.add('done'), total);
  }

  const items = $$('[data-b]');
  let io = null;
  function startReveals() {
    let queue = [];
    let queued = false;
    const flush = () => {
      queued = false;
      const list = queue.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      queue = [];
      let navI = 0;
      let i = 0;
      list.forEach((el) => {
        if (el.closest('.nav')) reveal(el, 300 + navI++ * 50);
        else reveal(el, Math.min(i++, 14) * 75);
      });
    };
    io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        queue.push(e.target);
      });
      if (queue.length && !queued) { queued = true; flush(); }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    // whatever is already on screen at load builds straight away, in reading order
    const vh = window.innerHeight;
    items.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh && r.width > 0) queue.push(el);
      else io.observe(el);
    });
    if (queue.length) flush();
  }
  function revealAllNow() {
    if (io) io.disconnect();
    items.forEach((el) => { el.classList.add('in', 'done'); });
    $$('[data-count]').forEach((c) => { if (!c._counted) { c._counted = true; c.textContent = c.dataset.count; } });
    layer.innerHTML = '';
    if (!campRevealed) { campRevealed = true; renderDash(CAMPAIGNS[currentCamp], false); }
  }

  /* ================= Motion toggle ================= */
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
      revealAllNow();
      html.classList.remove('js-motion');
      $$('video[autoplay]').forEach((v) => v.pause());
      if (reelCard) reelCard.pause();
    } else {
      $$('video[autoplay]').forEach((v) => v.play().catch(() => {}));
    }
    update();
  }
  mt.addEventListener('click', () => setMotion(!motionOn()));
  syncMotionUi();

  /* ================= Start ================= */
  update();
  if (motionOn() && html.classList.contains('js-motion')) startReveals();
  else revealAllNow();
  html.classList.add('motion-ready');
})();
