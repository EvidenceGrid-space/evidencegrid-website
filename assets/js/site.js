/* Evidencegrid site script: header, language menu, hero animation, forest plot trace, contact forms. No dependencies, no network. */
(() => {
  'use strict';
  const doc = document, root = doc.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const MAIL = 'contact@evidencegrid.space';
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } } };

  /* header height for hero sizing */
  const hdr = doc.querySelector('.hdr');
  const setHdr = () => { if (hdr) root.style.setProperty('--hdr', hdr.offsetHeight + 'px'); };
  setHdr();
  addEventListener('resize', setHdr);

  /* remembered language: only on the main home page, only for visitors arriving from elsewhere */
  const lang = doc.body.dataset.lang;
  const saved = store.get('evg-lang');
  if (doc.body.dataset.page === 'home' && lang === 'en' && saved === 'uk' && !(doc.referrer && doc.referrer.indexOf(location.origin) === 0)) { location.replace('uk/'); return; }

  /* generic popup closing: outside click, Esc, resize */
  const popups = new Set();
  const closeAll = (except) => popups.forEach((p) => { if (p !== except) p.close(); });
  doc.addEventListener('click', (e) => popups.forEach((p) => { if (!p.el.contains(e.target)) p.close(); }));
  doc.addEventListener('keydown', (e) => { if (e.key === 'Escape') popups.forEach((p) => { if (p.isOpen()) p.close(true); }); });
  addEventListener('resize', () => closeAll());

  /* language menu */
  doc.querySelectorAll('[data-lang-menu]').forEach((el) => {
    const btn = el.querySelector('button'), list = el.querySelector('ul');
    const links = [...list.querySelectorAll('a')];
    const p = {
      el,
      isOpen: () => btn.getAttribute('aria-expanded') === 'true',
      open() { closeAll(p); list.hidden = false; btn.setAttribute('aria-expanded', 'true'); },
      close(focus) { if (!p.isOpen()) return; list.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); },
    };
    popups.add(p);
    btn.addEventListener('click', () => (p.isOpen() ? p.close() : (p.open(), (links.find((a) => a.getAttribute('aria-current')) || links[0]).focus())));
    btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); p.open(); links[0].focus(); } });
    list.addEventListener('keydown', (e) => {
      const i = links.indexOf(doc.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); links[(i + 1) % links.length].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); links[(i - 1 + links.length) % links.length].focus(); }
      if (e.key === 'Tab') p.close();
    });
    links.forEach((a) => a.addEventListener('click', () => { store.set('evg-lang', a.dataset.lang); p.close(); }));
  });

  /* scroll arrow */
  const down = doc.querySelector('[data-down]');
  if (down) down.addEventListener('click', () => {
    const next = down.closest('section').nextElementSibling;
    if (next) next.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------- hero: a grid of studies screened into a forest plot ---------- */
  const canvas = doc.querySelector('[data-hero]');
  if (canvas && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const css = getComputedStyle(root);
    const C = { acc: css.getPropertyValue('--color-accent').trim() || '#5A82FF', ink: css.getPropertyValue('--color-ink').trim() || '#ECEEF0', dim: css.getPropertyValue('--color-rule-2').trim() || '#3D434C', muted: css.getPropertyValue('--color-muted').trim() || '#9AA1AB' };
    const STUDIES = [[0.82, 0.64, 1.05], [0.71, 0.55, 0.92], [0.93, 0.70, 1.24], [0.66, 0.47, 0.93], [0.88, 0.73, 1.06], [0.79, 0.58, 1.08]];
    let sw = 0, swy = 0; const W8 = STUDIES.map(([r, lo, hi]) => { const se = (Math.log(hi) - Math.log(lo)) / 3.92; const w = 1 / (se * se); sw += w; swy += w * Math.log(r); return w; });
    const py = swy / sw, pse = 1 / Math.sqrt(sw); const POOL = [Math.exp(py), Math.exp(py - 1.96 * pse), Math.exp(py + 1.96 * pse)];
    const wmax = Math.max(...W8);
    const PITCH = 14, SZ = 9, T = 16000; const TAG = canvas.dataset.tag || '';
    let w = 0, h = 0, dpr = 1, cells = [], inc = [], plot = null, cols = 0;
    const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : 1 - Math.pow(1 - t, 3));
    const clamp = (t) => (t < 0 ? 0 : t > 1 ? 1 : t);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    function layout() {
      w = canvas.clientWidth; h = canvas.clientHeight; if (!w || !h) return;
      dpr = Math.min(2, devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed = 7; cells = [];
      cols = Math.ceil(w / PITCH); const rows = Math.ceil(h / PITCH);
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) cells.push({ x: c * PITCH + 2, y: r * PITCH + 2, k: rnd(), f: rnd() });
      const cr = canvas.getBoundingClientRect(), copy = doc.querySelector('[data-hero-copy]');
      const b = copy ? copy.getBoundingClientRect() : { right: 0, bottom: 0 };
      let x0, x1, y0, y1;
      if (w >= 768) { x0 = Math.max(b.right - cr.left + 72, w * 0.5); x1 = Math.min(w - 56, x0 + Math.max(360, w * 0.42)); y0 = h * 0.2; y1 = h * 0.74; }
      else { x0 = w * 0.1; x1 = w * 0.9; y1 = h - 96; y0 = Math.max(b.bottom - cr.top + 56, h * 0.56); }
      const room = y1 - y0 >= 170;
      if (x1 - x0 < 200) x0 = x1 - 200;
      plot = { x0, x1, y0, y1, room, step: (y1 - y0) / (STUDIES.length + 1) };
      const LO = Math.log(0.42), HI = Math.log(1.32);
      const xs = (v) => x0 + ((Math.log(v) - LO) / (HI - LO)) * (x1 - x0);
      plot.xs = xs;
      // pick included cells spread across the grid, away from the plot itself
      inc = [];
      const pool = cells.filter((c) => c.x < x0 - 40 || c.y < y0 - 40);
      for (let i = 0; i < STUDIES.length; i++) {
        const cell = pool[Math.floor(((i + 0.5) / STUDIES.length) * pool.length * 0.97 + rnd() * pool.length * 0.02)] || pool[0];
        cell.inc = i;
        const [r, lo, hi] = STUDIES[i];
        inc.push({ cell, tx: xs(r), ty: y0 + plot.step * (i + 0.5), lo: xs(lo), hi: xs(hi), s: 8 + 7 * Math.sqrt(W8[i] / wmax) });
      }
    }
    function frame(t) {
      if (!w) return;
      ctx.clearRect(0, 0, w, h);
      const fadeAll = t > 15000 ? 1 - clamp((t - 15000) / 1000) : clamp(t / 600);
      const sweep = ease((t - 3000) / 4200) * (w + 80) - 40;
      // grid
      for (const c of cells) {
        if (c.inc !== undefined && t > 3000) continue;
        const appear = clamp((t - (c.x / w) * 1400 - c.k * 900) / 500);
        let a = 0.26 * appear;
        if (t > 3000 && c.x < sweep) { const since = (sweep - c.x) / 220; a = Math.max(0.13, 0.26 - 0.13 * clamp(since)); if (since < 0.35 && c.f < 0.3) a = 0.6; }
        if (a <= 0.01) continue;
        ctx.globalAlpha = a * fadeAll; ctx.fillStyle = c.f < 0.08 && t < 3000 ? C.muted : C.dim;
        ctx.fillRect(c.x, c.y, SZ, SZ);
      }
      // sweep line
      if (t > 3000 && t < 7400) { ctx.globalAlpha = 0.35 * fadeAll; ctx.fillStyle = C.acc; ctx.fillRect(sweep, 0, 1, h); }
      // zero line of the plot
      const zt = plot.room ? clamp((t - 9800) / 700) : 0;
      if (zt > 0) { ctx.globalAlpha = 0.9 * fadeAll; ctx.strokeStyle = C.muted; ctx.lineWidth = 1; ctx.setLineDash([3, 4]); ctx.beginPath(); const zx = Math.round(plot.xs(1)) + 0.5; ctx.moveTo(zx, plot.y0); ctx.lineTo(zx, plot.y0 + (plot.y1 - plot.y0) * zt); ctx.stroke(); ctx.setLineDash([]); }
      // included studies travel to the plot
      for (const s of inc) {
        if (t < 3000) { const appear = clamp((t - (s.cell.x / w) * 1400 - s.cell.k * 900) / 500); ctx.globalAlpha = 0.22 * appear * fadeAll; ctx.fillStyle = C.dim; ctx.fillRect(s.cell.x, s.cell.y, SZ, SZ); continue; }
        const lit = s.cell.x < sweep;
        const m = plot.room ? ease((t - 7600 - s.cell.k * 500) / 1900) : 0;
        const x = s.cell.x + (s.tx - s.s / 2 - s.cell.x) * m, y = s.cell.y + (s.ty - s.s / 2 - s.cell.y) * m, sz = SZ + (s.s - SZ) * m;
        const ct = plot.room ? clamp((t - 10000) / 900) : 0;
        if (ct > 0) { ctx.globalAlpha = 0.85 * fadeAll; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(s.tx + (s.lo - s.tx) * ct, s.ty); ctx.lineTo(s.tx + (s.hi - s.tx) * ct, s.ty); ctx.stroke(); }
        ctx.globalAlpha = (lit ? 1 : 0.22) * fadeAll; ctx.fillStyle = lit ? (m >= 1 ? C.ink : C.acc) : C.dim;
        ctx.fillRect(x, y, sz, sz);
      }
      // pooled diamond
      const dt = plot.room ? ease((t - 11000) / 900) : 0;
      if (dt > 0) {
        const yy = plot.y0 + plot.step * (STUDIES.length + 0.6), cx = plot.xs(POOL[0]), l = plot.xs(POOL[1]), r = plot.xs(POOL[2]), hh = 9 * dt;
        ctx.globalAlpha = fadeAll; ctx.fillStyle = C.acc; ctx.beginPath();
        ctx.moveTo(cx + (l - cx) * dt, yy); ctx.lineTo(cx, yy - hh); ctx.lineTo(cx + (r - cx) * dt, yy); ctx.lineTo(cx, yy + hh); ctx.closePath(); ctx.fill();
        if (TAG) { ctx.globalAlpha = dt * fadeAll; ctx.fillStyle = C.muted; ctx.font = '500 13px "Roboto Flex", system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(TAG, plot.x0, plot.y0 - 16); }
      }
      ctx.globalAlpha = 1;
    }
    let start = performance.now(), raf = 0, paused = false, visible = true, pausedAt = 0;
    const loop = (now) => { frame((now - start) % T); raf = requestAnimationFrame(loop); };
    const run = () => { cancelAnimationFrame(raf); if (paused || reduce.matches || !visible || doc.hidden) { frame(13500); return; } raf = requestAnimationFrame(loop); };
    layout(); run();
    let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { layout(); if (paused || reduce.matches) frame(13500); }, 120); });
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; run(); }).observe(canvas);
    doc.addEventListener('visibilitychange', run);
    reduce.addEventListener && reduce.addEventListener('change', run);
    const pb = doc.querySelector('[data-pause]');
    if (pb) {
      if (reduce.matches) pb.hidden = true;
      pb.addEventListener('click', () => {
        paused = !paused;
        if (paused) pausedAt = (performance.now() - start) % T; else start = performance.now() - pausedAt;
        pb.setAttribute('aria-pressed', String(paused));
        pb.querySelector('span').textContent = paused ? pb.dataset.labelPlay : pb.dataset.labelPause;
        pb.querySelector('svg path').setAttribute('d', paused ? 'M3 1.5 10.5 6 3 10.5z' : 'M3 2h2v8H3zM7 2h2v8H7z');
        cancelAnimationFrame(raf);
        if (paused) frame(pausedAt); else run();
      });
    }
  }

  /* ---------- forest plot trace ---------- */
  doc.querySelectorAll('.fp').forEach((fp) => {
    const out = fp.querySelector('.fp__trace');
    const rows = [...fp.querySelectorAll('.fp__row')];
    rows.forEach((b) => b.addEventListener('click', () => {
      rows.forEach((r) => r.setAttribute('aria-pressed', String(r === b)));
      const t = JSON.parse(b.dataset.trace);
      out.textContent = '';
      const h = doc.createElement('h3'); h.textContent = t.title; out.append(h);
      const dl = doc.createElement('dl');
      t.f.forEach((f, i) => { const d = doc.createElement('div'), dt = doc.createElement('dt'), dd = doc.createElement('dd'); dt.textContent = f; dd.textContent = t.v[i]; if (i === t.flag) dd.className = 'is-flag'; d.append(dt, dd); dl.append(d); });
      out.append(dl);
    }));
  });

  /* ---------- tabs ---------- */
  doc.querySelectorAll('[data-tabs]').forEach((wrap) => {
    const tabs = [...wrap.querySelectorAll('[role="tab"]')];
    const select = (tab, focus) => {
      tabs.forEach((t) => { const on = t === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; doc.getElementById(t.getAttribute('aria-controls')).hidden = !on; });
      if (focus) tab.focus();
      closeAll();
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => select(t));
      t.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); select(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true); }
        if (e.key === 'Home') { e.preventDefault(); select(tabs[0], true); }
        if (e.key === 'End') { e.preventDefault(); select(tabs[tabs.length - 1], true); }
      });
    });
  });

  /* ---------- custom select ---------- */
  doc.querySelectorAll('[data-select]').forEach((el) => {
    const btn = el.querySelector('.select__btn'), list = el.querySelector('[role="listbox"]'), input = el.querySelector('input[type="hidden"]');
    const label = btn.querySelector('span'), opts = [...list.querySelectorAll('[role="option"]')];
    let active = -1;
    const setActive = (i) => { active = i; opts.forEach((o, k) => o.classList.toggle('is-active', k === i)); if (i >= 0) { list.setAttribute('aria-activedescendant', opts[i].id); opts[i].scrollIntoView({ block: 'nearest' }); } };
    const p = {
      el,
      isOpen: () => btn.getAttribute('aria-expanded') === 'true',
      open() { closeAll(p); list.hidden = false; btn.setAttribute('aria-expanded', 'true'); const cur = opts.findIndex((o) => o.getAttribute('aria-selected') === 'true'); setActive(cur < 0 ? 0 : cur); list.focus(); },
      close(focus) { if (!p.isOpen()) return; list.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); },
    };
    popups.add(p);
    const choose = (i) => {
      opts.forEach((o, k) => o.setAttribute('aria-selected', String(k === i)));
      input.value = opts[i].dataset.value; label.textContent = opts[i].textContent; label.classList.remove('is-ph');
      btn.removeAttribute('aria-invalid'); const err = doc.getElementById(btn.getAttribute('aria-describedby')); if (err) err.textContent = '';
      p.close(true);
    };
    btn.addEventListener('click', () => (p.isOpen() ? p.close() : p.open()));
    btn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); p.open(); } });
    list.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.min(opts.length - 1, active + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(0, active - 1)); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
      else if (e.key === 'End') { e.preventDefault(); setActive(opts.length - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (active >= 0) choose(active); }
      else if (e.key === 'Tab') { p.close(); }
    });
    opts.forEach((o, i) => { o.addEventListener('click', () => choose(i)); o.addEventListener('mousemove', () => setActive(i)); });
    el.reset = () => { opts.forEach((o) => o.setAttribute('aria-selected', 'false')); input.value = ''; label.textContent = label.dataset.ph; label.classList.add('is-ph'); };
  });

  /* ---------- forms: validate, build the letter, open the mail app ---------- */
  doc.querySelectorAll('[data-form]').forEach((form) => {
    const panel = form.parentElement.querySelector('[data-sent]');
    const labels = JSON.parse(form.closest('[data-tabs]').dataset.labels);
    const showErr = (field, msg) => {
      const target = field.type === 'hidden' ? field.parentElement.querySelector('.select__btn') : field;
      const err = doc.getElementById(target.getAttribute('aria-describedby'));
      if (msg) target.setAttribute('aria-invalid', 'true'); else target.removeAttribute('aria-invalid');
      if (err) err.textContent = msg || '';
      return target;
    };
    const check = (f) => {
      const v = (f.type === 'checkbox' ? f.checked : f.value.trim());
      let ok = !!v;
      if (ok && f.type === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.value.trim());
      if (ok && f.name === 'message') ok = f.value.trim().length >= 5;
      if (ok && f.name === 'name') ok = f.value.trim().length >= 2;
      showErr(f, ok ? '' : f.dataset.err);
      return ok;
    };
    const fields = () => [...form.querySelectorAll('input[name], textarea[name]')];
    fields().forEach((f) => { if (f.type !== 'hidden') { f.addEventListener('blur', () => { if (f.value || f.getAttribute('aria-invalid')) check(f); }); f.addEventListener('change', () => { if (f.getAttribute('aria-invalid')) check(f); }); f.addEventListener('input', () => { if (f.getAttribute('aria-invalid')) check(f); }); } });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let first = null;
      fields().forEach((f) => { if (!check(f) && !first) first = f.type === 'hidden' ? f.parentElement.querySelector('.select__btn') : f; });
      if (first) { first.focus(); return; }
      const d = Object.fromEntries(new FormData(form));
      const subject = `${form.dataset.subject}: ${d.name.trim()}`;
      const text = `${labels.form}: ${form.dataset.formName}\n${labels.name}: ${d.name.trim()}\n${labels.email}: ${d.email.trim()}\n${labels.role}: ${d.role}\n\n${d.message.trim()}\n`;
      const href = `mailto:${MAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
      panel.querySelector('[data-sent-text]').textContent = `${subject}\n\n${text}`;
      panel.querySelector('[data-open]').href = href;
      panel.dataset.letter = `To: ${MAIL}\nSubject: ${subject}\n\n${text}`;
      form.hidden = true; panel.hidden = false; panel.focus();
      try { location.href = href; } catch (err) { /* mail app missing: the panel stays */ }
    });
    panel.querySelector('[data-copy]').addEventListener('click', async (e) => {
      const btn = e.currentTarget;
      const msg = panel.querySelector('[data-copied-msg]');
      const t = panel.dataset.letter || '';
      let ok = false;
      try { await navigator.clipboard.writeText(t); ok = true; } catch (err) {
        const ta = doc.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.className = 'visually-hidden'; doc.body.append(ta); ta.select();
        try { ok = doc.execCommand('copy'); } catch (er) { ok = false; } ta.remove();
      }
      msg.textContent = ok ? btn.dataset.copied : '';
      setTimeout(() => { msg.textContent = ''; }, 2600);
    });
    panel.querySelector('[data-again]').addEventListener('click', () => {
      form.reset(); const s = form.querySelector('[data-select]'); if (s && s.reset) s.reset();
      fields().forEach((f) => showErr(f, ''));
      panel.hidden = true; form.hidden = false; form.querySelector('input').focus();
    });
  });
})();
