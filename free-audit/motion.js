/* Small motion kit for the tap-first lead pages (v2, 4 Dec 2026). Vanilla ports of four React Bits ideas
   (reactbits.dev, MIT + Commons Clause: used inside our own pages, never sold or handed on as components),
   tuned to our books and house rules (~/vault/02-PATTERNS/lead-form-build-rules.md):
   - tilt():    Tilted Card. Pointer maps to rotateX = -ny * amp, rotateY = nx * amp, spring omega 7.6, zeta 0.82
                (React Bits defaults at smoothness 0.6). Mouse only: on a phone a tilt would fight the tap.
   - spark():   Click Spark. 8 lines, radius 30, 500 ms, ease-out cubic, length shrinks (1-p)^1.6.
   - words():   Blur Text. Word by word from blur 8px / 10px up to sharp; 60 ms stagger (books: 40-80 ms, cap ~700 ms).
   - countUp(): Count Up. ease-out cubic-bezier(.33,1,.68,1) over 600 ms.
   - fan():     Bounce Cards. Pattern [1,.5,-.3,-1,.2...] x rotation, scale spring k 170 (bouncy entrance),
                move spring k 210 zeta .72, 60 ms stagger; hover straightens and lifts the card.
   Illusion of Life: anticipation (squash to .95 before the pop), follow-through (tick and caption settle after the
   card), slow in and out. Everything here is a layer: if it never runs, every word and button is still on screen. */
(function () {
  'use strict';
  const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---- Tilted Card ----
  function tilt(el, amp = 8, lift = 1.03) {
    if (REDUCED || !FINE || !el) return;
    let rx = 0, ry = 0, vx = 0, vy = 0, tx = 0, ty = 0, s = 1, vs = 0, ts = 1, raf = 0, last = 0;
    const W = 7.6, Z = 0.82;
    const step = (t) => {
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
      for (let k = 0, n = Math.max(1, Math.round(dt * 240)); k < n; k++) {
        const h = dt / n;
        vx += (-2 * Z * W * vx - W * W * (rx - tx)) * h; rx += vx * h;
        vy += (-2 * Z * W * vy - W * W * (ry - ty)) * h; ry += vy * h;
        vs += (-2 * 0.9 * 14 * vs - 196 * (s - ts)) * h; s += vs * h;
      }
      el.style.transform = `perspective(800px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${s.toFixed(4)})`;
      el.style.setProperty('--gx', `${50 + ry / amp * 46}%`); el.style.setProperty('--gy', `${50 - rx / amp * 46}%`);
      const still = Math.abs(rx - tx) < 0.01 && Math.abs(ry - ty) < 0.01 && Math.abs(vx) + Math.abs(vy) < 0.01 && Math.abs(s - ts) < 0.0005;
      if (still && tx === 0 && ty === 0 && ts === 1) { el.style.transform = ''; raf = 0; last = 0; return; }
      raf = requestAnimationFrame(step);
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / (r.width / 2)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / (r.height / 2)));
      tx = -ny * amp; ty = nx * amp; ts = lift; el.classList.add('tilting'); kick();
    });
    el.addEventListener('pointerleave', () => { tx = 0; ty = 0; ts = 1; el.classList.remove('tilting'); kick(); });
  }

  // ---- Click Spark ----
  function spark(x, y, color, opts = {}) {
    if (REDUCED) return;
    const count = opts.count || 8, radius = opts.radius || 30, size = opts.size || 12, dur = opts.duration || 500;
    const c = document.createElement('canvas'), pad = radius + size + 6, dpr = Math.min(2, window.devicePixelRatio || 1);
    c.width = c.height = pad * 2 * dpr; c.className = 'fx-spark';
    Object.assign(c.style, { position: 'fixed', left: `${x - pad}px`, top: `${y - pad}px`, width: `${pad * 2}px`, height: `${pad * 2}px`, pointerEvents: 'none', zIndex: 9 });
    document.body.appendChild(c);
    const g = c.getContext('2d'); g.scale(dpr, dpr);
    const parts = Array.from({ length: count }, (_, i) => {
      const r = Math.random;
      return { a: (Math.PI * 2 / count) * i + (r() - 0.5) * 0.2 * (Math.PI * 2 / count) * 0.9, reach: 1 + (r() - 0.5) * 0.14, life: 1 + (r() - 0.5) * 0.1 };
    });
    const t0 = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const draw = (t) => {
      g.clearRect(0, 0, pad * 2, pad * 2); let alive = false;
      for (const p of parts) {
        const q = Math.min(1, (t - t0) / (dur * p.life)); if (q < 1) alive = true;
        const d = radius * p.reach * ease(q), len = size * Math.pow(1 - q, 1.6);
        const fade = 1 - Math.max(0, Math.min(1, (q - 0.55) / 0.45));
        g.strokeStyle = color; g.globalAlpha = fade; g.lineWidth = 2; g.lineCap = 'round';
        g.beginPath(); g.moveTo(pad + Math.cos(p.a) * d, pad + Math.sin(p.a) * d);
        g.lineTo(pad + Math.cos(p.a) * (d + len), pad + Math.sin(p.a) * (d + len)); g.stroke();
      }
      if (alive) requestAnimationFrame(draw); else c.remove();
    };
    requestAnimationFrame(draw);
  }

  // Anticipation then pop: squash to .95 for 90 ms, then overshoot and settle (class does the curve).
  function press(el, e, color) {
    if (!el) return;
    if (!REDUCED) {
      el.classList.remove('pop'); el.classList.add('squash');
      setTimeout(() => { el.classList.remove('squash'); void el.offsetWidth; el.classList.add('pop'); }, 90);
      setTimeout(() => el.classList.remove('pop'), 560);
    }
    const r = el.getBoundingClientRect();
    const x = e && e.clientX && e.detail !== 0 ? e.clientX : r.left + r.width / 2;
    const y = e && e.clientY && e.detail !== 0 ? e.clientY : r.top + r.height / 2;
    spark(x, y, color);
  }

  // ---- Blur Text: wrap each word of an element's text in a span with its rank ----
  function words(el, stagger = 60) {
    if (!el || REDUCED) return;
    let n = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach((w) => {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(w)); return; }
            const s = document.createElement('span'); s.className = 'fx-w'; s.textContent = w;
            s.style.animationDelay = `${Math.min(n++ * stagger, 640)}ms`; frag.appendChild(s);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1) walk(ch);
      });
    };
    walk(el); el.classList.add('fx-words');
  }

  // ---- Count Up ----
  function countUp(el, from, to, dur = 600) {
    if (!el) return;
    if (REDUCED || from === to) { el.textContent = to; return; }
    const t0 = performance.now();
    const ease = (t) => { // cubic-bezier(.33,1,.68,1) approximated by ease-out cubic, close enough at this size
      return 1 - Math.pow(1 - t, 3);
    };
    const tick = (t) => {
      const q = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(from + (to - from) * ease(q));
      if (q < 1) requestAnimationFrame(tick);
    };
    el.textContent = from; requestAnimationFrame(tick);
  }

  // ---- Bounce Cards: a fan of small picture cards ----
  const PATTERN = [1, 0.5, -0.3, -1, 0.2, 0.75, -0.6, 0.35, -0.85, 0.1];
  function fan(host, opts = {}) {
    const cards = [...host.querySelectorAll('.fx-card')]; if (!cards.length) return;
    const rot = opts.rotation ?? 10, delay = opts.delay ?? 250, stagger = opts.stagger ?? 60, bounciness = 0.6;
    const spreadFor = () => Math.min(opts.spread ?? 70, (host.clientWidth - (opts.size || 110)) / Math.max(1, cards.length - 1));
    const mid = (cards.length - 1) / 2;
    const st = cards.map((c, i) => ({ c, i, x: 0, vx: 0, y: 30, vy: 0, r: 0, vr: 0, s: 0, vs: 0, born: false }));
    let hover = -1;
    const slot = (i) => ({ x: (i - mid) * spreadFor(), y: 0, r: rot * PATTERN[i % 10] });
    if (REDUCED) {
      st.forEach((p) => { const z = slot(p.i); p.c.style.transform = `translate(-50%,-50%) translate3d(${z.x}px,0,0) rotate(${z.r}deg)`; p.c.style.opacity = 1; });
      return;
    }
    const kS = 170, dS = 2 * (1 - 0.85 * bounciness) * Math.sqrt(kS), kM = 210, dM = 2 * 0.72 * Math.sqrt(kM);
    let t0 = 0, last = 0, raf = 0;
    const loop = (t) => {
      if (!t0) t0 = t;
      const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t; let moving = false;
      st.forEach((p) => {
        if (!p.born && t - t0 >= delay + p.i * stagger) { p.born = true; p.c.style.opacity = 1; }
        if (!p.born) { moving = true; return; }
        const z = slot(p.i);
        let tx = z.x, ty = z.y, tr = z.r, ts = 1;
        if (hover >= 0) { if (p.i === hover) { ty = -8; tr = 0; ts = 1.08; } else tx += Math.sign(p.i - hover) * 28; }
        for (let k = 0, n = Math.max(1, Math.round(dt * 240)); k < n; k++) {
          const h = dt / n;
          p.vx += (-dM * p.vx - kM * (p.x - tx)) * h; p.x += p.vx * h;
          p.vy += (-dM * p.vy - kM * (p.y - ty)) * h; p.y += p.vy * h;
          p.vr += (-dM * p.vr - kM * (p.r - tr)) * h; p.r += p.vr * h;
          p.vs += (-dS * p.vs - kS * (p.s - ts)) * h; p.s += p.vs * h;
        }
        if (Math.abs(p.x - tx) + Math.abs(p.y - ty) + Math.abs(p.r - tr) + Math.abs(p.s - ts) > 0.002 || Math.abs(p.vs) > 0.002) moving = true;
        p.c.style.transform = `translate(-50%,-50%) translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0) rotate(${p.r.toFixed(2)}deg) scale(${Math.max(0, p.s).toFixed(4)})`;
      });
      raf = moving ? requestAnimationFrame(loop) : 0; if (!moving) last = 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    st.forEach((p) => {
      p.c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = p.i; kick(); } });
      p.c.addEventListener('pointerleave', () => { hover = -1; kick(); });
      p.c.addEventListener('click', () => { p.vs -= 2.2; kick(); });
    });
    window.addEventListener('resize', kick);
    kick();
  }

  // After its entrance animation ends, an element hands its transform back (so tilt and pop can use it).
  function settle(el) {
    if (!el) return;
    const done = (e) => { if (e.target === el && /^(rise|fadein)$/.test(e.animationName)) { el.classList.add('in'); el.removeEventListener('animationend', done); } };
    el.addEventListener('animationend', done);
  }

  window.FX = { REDUCED, FINE, tilt, spark, press, words, countUp, fan, settle };
})();
