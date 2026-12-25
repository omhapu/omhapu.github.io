(() => {
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  root.classList.add('js');

  // ---------- hairline scroll progress bar & ambient spotlight
  const progress = document.createElement('div');
  progress.id = 'progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);

  let spotlight = null;
  if (fine && !reduce) {
    spotlight = document.createElement('div');
    spotlight.className = 'spotlight';
    spotlight.setAttribute('aria-hidden', 'true');
    document.body.appendChild(spotlight);
  }

  // ---------- split every .scatter heading into letters
  const letters = [];
  document.querySelectorAll('.scatter').forEach(el => {
    let rows = [...el.querySelectorAll('.row')];
    if (!rows.length) {
      const text = el.textContent.trim();
      el.setAttribute('aria-label', text);
      el.textContent = '';
      const r = document.createElement('span');
      r.className = 'row';
      r.setAttribute('aria-hidden', 'true');
      r.textContent = text;
      el.appendChild(r);
      rows = [r];
    }
    let i = 0;
    rows.forEach(r => {
      const text = r.textContent;
      r.textContent = '';
      [...text].forEach(c => {
        const s = document.createElement('span');
        s.className = 'ch';
        s.textContent = c === ' ' ? '\u00a0' : c;
        s.style.setProperty('--i', i++);
        r.appendChild(s);
        letters.push({ el: s, host: el, x: 0, y: 0, vx: 0, vy: 0, cx: 0, cy: 0, rad: 120 });
      });
    });
  });

  // resting centers in page coordinates (ignores intro translate)
  const R = () => Math.min(innerWidth, 1000) * 0.2;
  const measure = () => {
    letters.forEach(l => { l.el.style.transform = ''; });
    letters.forEach(l => {
      const b = l.el.getBoundingClientRect();
      const t = (getComputedStyle(l.el).translate || 'none').split(' ');
      const tx = parseFloat(t[0]) || 0;
      const ty = parseFloat(t[1]) || 0;
      l.cx = b.left + b.width / 2 + scrollX - tx;
      l.cy = b.top + b.height / 2 + scrollY - ty;
      const fs = parseFloat(getComputedStyle(l.host).fontSize) || 40;
      l.rad = Math.min(R(), Math.max(68, fs * 1.65));
    });
  };
  measure();
  addEventListener('resize', measure);
  addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(measure);
  }

  let mx = -9999, my = -9999;
  addEventListener('pointermove', e => {
    mx = e.clientX;
    my = e.clientY;
    if (spotlight) {
      spotlight.style.setProperty('--mx', e.clientX + 'px');
      spotlight.style.setProperty('--my', e.clientY + 'px');
      spotlight.classList.add('active');
    }
  }, { passive: true });
  document.addEventListener('pointerleave', () => {
    mx = my = -9999;
    if (spotlight) spotlight.classList.remove('active');
  });
  addEventListener('pointerup', e => {
    if (e.pointerType !== 'mouse') mx = my = -9999;
  });

  // ---------- cursor preview card (#peek)
  const DATA = {
    home:    { n: '00', t: 'Home',    rows: [['Name', 'Harrshavardhanan'], ['Focus', 'CS student'], ['Craft', 'Code, 3D, games']] },
    profile: { n: '01', t: 'Profile', rows: [['Name', 'Harrshavardhanan R'], ['Study', 'B.E. CSE'], ['Status', 'Open to collabs']] },
    roles:   { n: '02', t: 'Roles',   rows: [['01', 'Designer'], ['02', 'Game developer'], ['03', 'Photographer']] },
    work:    { n: '03', t: 'Work',    rows: [['2026', 'Mocha GUI'], ['2026', 'Core Dump'], ['2026', 'Discord Bot'], ['Soon', 'Photo series']] },
    skills:  { n: '04', t: 'Skills',  tags: ['Python', 'C++', 'Java', 'React', 'Blender', 'Linux'] }
  };

  let peek = null, card = null, on = false, tx = 0, ty = 0, px = 0, py = 0;
  if (fine) {
    peek = document.createElement('div');
    peek.id = 'peek';
    peek.setAttribute('aria-hidden', 'true');
    card = document.createElement('div');
    card.className = 'card';
    peek.appendChild(card);
    document.body.appendChild(peek);
  }

  const place = (x, y) => {
    const w = peek.offsetWidth, h = peek.offsetHeight;
    tx = x + 22;
    ty = y + 22;
    if (tx + w > innerWidth - 14) tx = x - 22 - w;
    if (ty + h > innerHeight - 14) ty = y - 22 - h;
    tx = Math.max(14, tx);
    ty = Math.max(14, ty);
  };

  const show = (key, x, y, el) => {
    const d = DATA[key];
    if (!d || !peek) return;
    const isAnchor = el && el.getAttribute && (el.getAttribute('href') || '').startsWith('#');
    const action = isAnchor ? 'Scroll &darr;' : 'Open &#8599;';
    const body = d.tags
      ? '<div class="ptags">' + d.tags.map(t => '<span>' + t + '</span>').join('') + '</div>'
      : d.rows.map(r => '<div class="pr"><span>' + r[0] + '</span><span>' + r[1] + '</span></div>').join('');
    card.innerHTML =
      '<div class="ph"><span>' + d.n + ' / Index</span><span>' + action + '</span></div>' +
      '<div class="pt">' + d.t + '</div>' +
      body;
    place(x, y);
    if (!on) { px = tx; py = ty; }
    on = true;
    peek.classList.add('on');
  };

  const hide = () => {
    if (!peek) return;
    on = false;
    peek.classList.remove('on');
  };

  if (peek) {
    document.addEventListener('pointerover', e => {
      if (e.pointerType === 'touch') return;
      const a = e.target.closest && e.target.closest('[data-peek]');
      if (a) show(a.dataset.peek, e.clientX, e.clientY, a);
    });
    document.addEventListener('pointermove', e => { if (on) place(e.clientX, e.clientY); }, { passive: true });
    document.addEventListener('pointerout', e => {
      const a = e.target.closest && e.target.closest('[data-peek]');
      if (!a) return;
      const to = e.relatedTarget;
      if (to && to.closest && to.closest('[data-peek]')) return;
      hide();
    });
    document.addEventListener('focusin', e => {
      if (e.target.matches && e.target.matches('[data-peek]')) {
        const r = e.target.getBoundingClientRect();
        show(e.target.dataset.peek, r.left, r.bottom, e.target);
      }
    });
    document.addEventListener('focusout', hide);
    document.addEventListener('click', hide);
  }

  // ---------- scroll reveal (letter-by-letter headings + staggered rows)
  const STG = '.hero-top,.hero-eyebrow,.foot,.page-head .label,.page-sub,.lead,.more,.mini,.item,.role,.grp,.filters,.sec > *,.bc dl,.bc .tags';
  const stg = [...document.querySelectorAll(STG)];
  const scat = [...document.querySelectorAll('.scatter')];

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        let k = 0;
        entries.filter(e => e.isIntersecting).forEach(e => {
          const el = e.target;
          io.unobserve(el);
          if (el.classList.contains('stg')) {
            const d = Math.min(k * 75, 420);
            el.style.setProperty('--dl', d + 'ms');
            setTimeout(() => el.classList.remove('stg'), d + 1400);
          }
          el.classList.add('in');
          k++;
        });
      }, { threshold: 0, rootMargin: '0px 0px -5% 0px' })
    : null;

  stg.forEach(el => {
    el.classList.add('stg');
    if (io) io.observe(el);
    else { el.classList.add('in'); el.classList.remove('stg'); }
  });
  scat.forEach(el => {
    if (io) io.observe(el);
    else el.classList.add('in');
  });
  addEventListener('beforeprint', () => {
    stg.concat(scat).forEach(el => el.classList.add('in'));
  });

  // ---------- scroll-linked hero-to-bar nav merge + scroll-spy + scroll progress
  const spy = [...document.querySelectorAll('.bar nav a[href^="#"]')];
  const pctEl = document.querySelector('.scroll-pct');
  const isHome = document.body.classList.contains('home');
  const barEl = isHome ? document.querySelector('.bar') : null;
  const pagesEl = isHome ? document.querySelector('.pages') : null;
  const pageLinks = pagesEl ? [...pagesEl.querySelectorAll('a')] : [];

  const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
  const easeInOutCubic = u => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

  let morphLayer = null;
  let morphPairs = [];
  let barTargets = [];

  if (barEl && pageLinks.length && spy.length && !reduce) {
    morphLayer = document.createElement('div');
    morphLayer.id = 'nav-morph';
    morphLayer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(morphLayer);

    morphPairs = pageLinks.map((src, idx) => {
      const dst = spy.find(a => a.getAttribute('href') === src.getAttribute('href')) || spy[idx];
      const idxSpan = src.querySelector('.idx > span:first-child');
      const lblSpan = src.querySelector(':scope > span:last-child');
      const el = document.createElement('span');
      el.className = 'm-item';
      const mIdx = document.createElement('span');
      mIdx.className = 'm-idx';
      mIdx.textContent = idxSpan ? idxSpan.textContent.trim() : '';
      const mLbl = document.createElement('span');
      mLbl.className = 'm-lbl';
      mLbl.textContent = lblSpan ? lblSpan.textContent.trim() : src.textContent.trim();
      el.appendChild(mIdx);
      el.appendChild(mLbl);
      morphLayer.appendChild(el);
      return { src, dst, idxSpan, lblSpan, el, mIdx, mLbl };
    });
  }

  const measureBarTargets = () => {
    if (!barEl || !morphPairs.length) return;
    const prevTransform = barEl.style.transform;
    const prevTransition = barEl.style.transition;
    barEl.style.transition = 'none';
    barEl.style.transform = 'translate3d(0, 0, 0)';
    void barEl.offsetHeight;
    barTargets = morphPairs.map(p => {
      const r = p.dst.getBoundingClientRect();
      const fs = parseFloat(getComputedStyle(p.dst).fontSize) || 11.5;
      return { left: r.left, cy: r.top + r.height / 2, fs };
    });
    barEl.style.transform = prevTransform;
    void barEl.offsetHeight;
    barEl.style.transition = prevTransition;
  };
  measureBarTargets();

  const onScroll = () => {
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const ratio = clamp01(scrollY / max);
    progress.style.transform = 'scaleX(' + ratio.toFixed(4) + ')';
    if (pctEl) pctEl.textContent = String(Math.round(ratio * 100)).padStart(2, '0') + '%';

    if (spy.length) {
      let cur = '';
      spy.forEach(a => {
        const t = document.querySelector(a.getAttribute('href'));
        if (t && t.getBoundingClientRect().top < innerHeight * 0.42) cur = a.getAttribute('href');
      });
      spy.forEach(a => a.classList.toggle('active', a.getAttribute('href') === cur));
    }

    if (barEl && pagesEl) {
      const barH = barEl.offsetHeight || 64;
      const pagesTop = pagesEl.getBoundingClientRect().top;
      const endY = barH + 52;
      const startY = Math.max(endY + 150, innerHeight * 0.56);

      if (reduce || !morphLayer || !barTargets.length) {
        const done = pagesTop <= endY;
        document.body.classList.remove('merging');
        document.body.classList.toggle('merged', done);
        barEl.style.transform = done ? 'translate3d(0, 0, 0)' : 'translate3d(0, -102%, 0)';
        return;
      }

      const rawT = clamp01((startY - pagesTop) / (startY - endY));

      if (rawT <= 0.001) {
        document.body.classList.remove('merging', 'merged');
        morphLayer.classList.remove('on');
        barEl.style.transform = 'translate3d(0, -102%, 0)';
      } else if (rawT >= 0.999) {
        document.body.classList.remove('merging');
        document.body.classList.add('merged');
        morphLayer.classList.remove('on');
        barEl.style.transform = 'translate3d(0, 0, 0)';
      } else {
        document.body.classList.add('merging');
        document.body.classList.remove('merged');
        morphLayer.classList.add('on');

        const barP = easeInOutCubic(clamp01((rawT - 0.14) / 0.72));
        barEl.style.transform = 'translate3d(0,' + ((-1 + barP) * 102).toFixed(2) + '%,0)';

        const stagger = 0.05;
        const span = 1 - stagger * (morphPairs.length - 1);
        morphPairs.forEach((p, i) => {
          const t = easeInOutCubic(clamp01((rawT - i * stagger) / span));
          const lblRect = (p.lblSpan || p.src).getBoundingClientRect();
          const idxRect = p.idxSpan ? p.idxSpan.getBoundingClientRect() : lblRect;
          const dst = barTargets[i];
          const srcFs = parseFloat(getComputedStyle(p.src).fontSize) || 12;

          // Position flying clone relative to the label text so it lands pixel-for-pixel on .bar nav a
          const startX = lblRect.left;
          const startCy = lblRect.top + lblRect.height / 2;
          const x = startX + (dst.left - startX) * t;
          const cy = startCy + (dst.cy - startCy) * t;
          const scale = 1 + (dst.fs / srcFs - 1) * t;
          const idxOffset = idxRect.left - lblRect.left;

          const itemH = p.el.offsetHeight || lblRect.height;
          p.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (cy - itemH / 2).toFixed(1) + 'px,0) scale(' + scale.toFixed(4) + ')';
          p.mIdx.style.left = idxOffset.toFixed(1) + 'px';
          p.mIdx.style.opacity = Math.max(0, 1 - t * 2.4).toFixed(3);
          p.mIdx.style.transform = 'translate3d(' + (-6 * t).toFixed(1) + 'px,-50%,0)';
          p.mLbl.style.color = p.dst.classList.contains('active') ? 'var(--fg)' : (rawT < 0.72 ? 'var(--fg-2)' : 'var(--dim)');
        });
      }
    }
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { measureBarTargets(); onScroll(); });
  addEventListener('load', () => { measureBarTargets(); onScroll(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { measureBarTargets(); onScroll(); });
  }
  onScroll();

  // ---------- work filters with live counts & smooth stagger
  const fb = [...document.querySelectorAll('.filters button')];
  const workItems = [...document.querySelectorAll('[data-r]')];
  if (fb.length && workItems.length) {
    fb.forEach(b => {
      const f = b.dataset.f;
      const count = f === 'all'
        ? workItems.length
        : workItems.filter(r => r.dataset.r.split(' ').includes(f)).length;
      if (!b.querySelector('.cnt')) {
        const s = document.createElement('span');
        s.className = 'cnt';
        s.textContent = String(count).padStart(2, '0');
        b.appendChild(s);
      }
      b.addEventListener('click', () => {
        fb.forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        let idx = 0;
        workItems.forEach(r => {
          const match = f === 'all' || r.dataset.r.split(' ').includes(f);
          r.classList.remove('filt-in');
          r.hidden = !match;
          if (match && !reduce) {
            void r.offsetWidth;
            r.style.animationDelay = (idx * 45) + 'ms';
            r.classList.add('filt-in');
            idx++;
          }
        });
      });
    });
  }

  // ---------- one-click copy email chip
  document.querySelectorAll('.copy-mail').forEach(btn => {
    const email = btn.dataset.email;
    const orig = btn.textContent;
    let timer = null;
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(email);
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch (err) {}
        document.body.removeChild(ta);
      }
      btn.classList.add('copied');
      btn.textContent = 'copied ✓';
      clearTimeout(timer);
      timer = setTimeout(() => {
        btn.classList.remove('copied');
        btn.textContent = orig;
      }, 2000);
    });
  });

  // ---------- single animation loop: refined magnetic letters + gliding preview card
  (function tick() {
    if (!reduce && letters.length) {
      const pmx = mx + scrollX;
      const pmy = my + scrollY;
      letters.forEach(l => {
        const dx = l.cx - pmx;
        const dy = l.cy - pmy;
        const d = Math.hypot(dx, dy) || 1;
        let fx = 0, fy = 0;
        if (d < l.rad) {
          const t = 1 - d / l.rad;
          const strength = t * t * l.rad * 0.56;
          fx = (dx / d) * strength;
          fy = (dy / d) * strength;
        }
        l.vx += (fx - l.x) * 0.11;
        l.vy += (fy - l.y) * 0.11;
        l.vx *= 0.76;
        l.vy *= 0.76;
        l.x += l.vx;
        l.y += l.vy;
        if (Math.abs(l.x) > 0.04 || Math.abs(l.y) > 0.04) {
          l.el.style.transform =
            'translate3d(' + l.x.toFixed(2) + 'px,' + l.y.toFixed(2) + 'px,0) rotate(' + (l.x * 0.075).toFixed(2) + 'deg)';
        } else if (l.el.style.transform) {
          l.el.style.transform = '';
        }
      });
    }
    if (peek && on) {
      const k = reduce ? 1 : 0.18;
      px += (tx - px) * k;
      py += (ty - py) * k;
      peek.style.transform = 'translate3d(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px,0)';
    }
    requestAnimationFrame(tick);
  })();
})();
