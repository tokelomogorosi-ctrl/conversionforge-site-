/* Conversion Forge free-audit page v1 (4 Dec 2026). Stencilled from the HK trial page (cf-onboard/hk/trial.js).
   Director 4 Dec: "an audit page like the one we built for dionne, just a few questions, dopamine-lined, stencilled for our
   business"; the progress bar is a chain, one link forged per answer, naming what they have given us; a small agent walks on by
   mistake once, apologises and leaves. Rules: ~/vault/02-PATTERNS/lead-form-build-rules.md.
   Question order from our library: Situation then Problem then Need-payoff (SPIN Selling), current state then future state
   (Gap Selling), past behaviour not opinions (The Mom Test). Taps first, typing last, email at the end with one line on why.
   Link: /cf/audit   (&test=1 marks the lead as a test; &ad=<name> travels with the lead). */
(function () {
  'use strict';
  const qs = new URLSearchParams(location.search);
  const TEST = qs.get('test') === '1';
  const SRC = TEST ? 'test' : (qs.get('utm_source') || qs.get('src') || '').slice(0, 60);
  const AD = (qs.get('ad') || qs.get('utm_content') || '').slice(0, 80);
  const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // On conversionforge.co.uk the page posts to the onboarding project's back end; on pages.dev it is the same site.
  const API = /pages\.dev$|localhost$/.test(location.hostname) ? '' : 'https://cf-onboard.pages.dev';
  const KEY = 'cf-audit-v2';
  // Where the pictures live: /cf on the onboarding site, /free-audit on conversionforge.co.uk (set on <html data-assets>).
  const ASSETS = document.documentElement.dataset.assets || '/cf';
  const stage = document.getElementById('stage');
  const chainEl = document.getElementById('chain');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const MOBILE_RE = /^(?:\+44|0044|0)7\d{9}$/;

  // ---------- the questions ----------
  const STEPS = [
    { id: 'type', kind: 'one', pic: 'type', head: 'Your business', q: 'What kind of business are <em>you</em>?', chip: 'Your trade',
      reward: ['Good. Now we know which customers to look for.', 'Lovely trade. We know who to look for now.', 'Got it. That tells us where your customers hang out.'],
      opts: [['trades', 'Trades and home services', 'Builders, plumbers, cleaners, gardeners'], ['food', 'Food and drink', 'Restaurants, cafes, takeaways, bakers'],
             ['beauty', 'Health, beauty and wellbeing', 'Salons, barbers, clinics, therapists'], ['classes', 'Fitness, dance and classes', 'Gyms, trainers, studios, tutors'],
             ['shop', 'A shop or online store', 'You sell products'], ['pro', 'Professional services', 'Accountants, agents, consultants, solicitors'],
             ['other', 'Something else', '']] },
    { id: 'sources', kind: 'many', pic: 'src', head: 'Today', q: 'Where do new customers find you <em>now</em>?', sub: 'Tick all that apply.', chip: 'Where they find you',
      reward: ["That's the map of where you are today.", 'Brilliant. We can see where they come from now.', 'Nice. Second link forged.'],
      opts: [['word', 'Word of mouth and referrals'], ['google', 'Google search or Google Maps'], ['social', 'Social media'], ['ads', 'Paid adverts'],
             ['dirs', 'Directories', 'Checkatrade, Yell, Treatwell and the like'], ['repeat', 'Mostly repeat customers'], ['unsure', 'Honestly, not sure']] },
    { id: 'volume', kind: 'one', pic: 'vol', head: 'Today', q: 'In a normal month, how many new enquiries come in?', chip: 'Enquiries a month',
      reward: ['Thanks. That gives us your starting line.', 'Perfect. Now we can measure the change.', 'Noted. Every audit starts with a real number.'],
      opts: [['0-5', 'Fewer than 5'], ['5-20', '5 to 20'], ['20-50', '20 to 50'], ['50+', 'More than 50'], ['untracked', "We don't keep count"]] },
    { id: 'block', kind: 'one', pic: 'block', head: 'The sticking point', q: "What's the biggest thing <em>in the way</em> right now?", chip: 'The sticking point',
      reward: ["Noted. That's where we'll look hardest.", "Honest answer. That's where we start digging.", 'Good. Now we know what to fix first.'],
      opts: [['found', "Not enough people find us"], ['convert', "People enquire but don't book"], ['site', 'Our website is old, slow or missing'],
             ['ads', "We paid for ads and they didn't work"], ['time', 'No time to do any marketing'], ['other', 'Something else']] },
    { id: 'goal', kind: 'one', pic: 'goal', head: 'What good looks like', q: 'If that was fixed, what would you <em>do</em> with it?', chip: 'What good looks like',
      reward: ["Lovely. We'll aim the audit at that.", "Great goal. The audit points straight at it.", 'Good. Now the audit has a target.'],
      opts: [['full', 'Fill the diary, every week'], ['price', 'Charge what we are worth'], ['hire', 'Take on staff'], ['time', 'Get some evenings back'],
             ['grow', 'Open somewhere new'], ['steady', 'Just grow steadily']] },
    { id: 'site', kind: 'site', head: 'Your website', q: "What's your <em>website</em>?", sub: 'We look at it the way a customer would, on a phone.', chip: 'Your site',
      reward: ["Got it. We'll go through it like a customer would.", "Thanks. We'll open it on a phone, like your customers do."] },
    { id: 'you', kind: 'you', head: 'About you', q: 'Who are we <em>talking</em> to?', chip: 'You',
      reward: ['Nice to meet you. One more.', 'Lovely to meet you. Last link next.'] },
    { id: 'send', kind: 'send', head: 'Last one', q: 'Where should we <em>send</em> your audit?', chip: 'Where to send it', reward: '' },
  ];
  const N = STEPS.length;

  let S = { i: 0, a: {}, sent: false, agentSeen: false };
  try { const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (saved && !saved.sent) S = Object.assign(S, saved); } catch (e) {}
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const done = id => { const v = S.a[id]; return Array.isArray(v) ? v.length > 0 : !!v; };
  const first = () => String(S.a.name || '').trim().split(' ')[0];
  const label = (step, key) => { const o = (step.opts || []).find(x => x[0] === key); return o ? o[1] : key; };

  // Short summary of each answer, shown under its link.
  function chipText(st) {
    const v = S.a[st.id];
    if (st.kind === 'one') return label(st, v);
    if (st.kind === 'many') { const ls = v.map(k => label(st, k).replace(/ and referrals| search or Google Maps|, not sure/g, '')); return ls.length > 2 ? `${ls.slice(0, 2).join(', ')} +${ls.length - 2}` : ls.join(', '); }
    if (st.kind === 'site') return S.a.site === 'none' ? 'No website yet' : String(S.a.site).replace(/^https?:\/\//, '').replace(/\/$/, '');
    if (st.kind === 'you') return S.a.biz || first();
    if (st.kind === 'send') return S.a.email;
    return '';
  }

  // ---------- the chain ----------
  const LINK = '<svg viewBox="0 0 58 30" aria-hidden="true"><rect class="ring" x="3" y="4" width="52" height="22" rx="11"/></svg>';
  let shown = 0;
  function drawChain(forged) {
    const count = STEPS.filter(s => done(s.id)).length; const from = shown; shown = count;
    const msg = S.sent ? 'Chain complete' : count === 0 ? 'About a minute, mostly taps' : count === N - 1 ? 'One link to go' : `${N - count} links to go`;
    chainEl.innerHTML = `<div class="ctop"><span><b><span id="cnt">${count}</span> of ${N}</b> links forged</span><span>${msg}</span></div>
      <div class="links">${STEPS.map((s, k) => `<div class="lk${done(s.id) ? ' on' : ''}${k === S.i && !S.sent ? ' now' : ''}${k === forged && !REDUCED ? ' forge' : ''}${forged != null && k === forged - 1 && !REDUCED ? ' prev' : ''}" data-k="${k}">${LINK}${k === forged && !REDUCED ? HAMMER : ''}</div>`).join('')}</div>
      <div class="given">${STEPS.filter(s => done(s.id)).map(s => `<span class="chip" title="${esc(s.chip)}">${esc(chipText(s))}</span>`).join('')}</div>
      <div id="reward"></div>`;
    // Only the link just forged animates; the rest sit still.
    chainEl.querySelectorAll('.lk.on svg').forEach(svg => { const k = +svg.parentNode.dataset.k; if (k !== forged && !(forged != null && k === forged - 1)) svg.style.animation = 'none'; });
    chainEl.querySelectorAll('.chip').forEach((c, k, all) => { if (k !== all.length - 1 || forged == null) c.style.animation = 'none'; });
    // Forging (v2): hammer winds up (anticipation) and strikes at ~380 ms; sparks fly on the strike; the link before
    // jolts as the new one interlocks (follow-through); the new link cools from ember to teal.
    if (forged != null && !REDUCED) setTimeout(() => sparks(chainEl.querySelector(`.lk[data-k="${forged}"]`)), 380);
    if (window.FX && count > from) FX.countUp(document.getElementById('cnt'), from, count);
  }
  const HAMMER = '<i class="hammer" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22"><rect x="7" y="2" width="14" height="7" rx="1.6" fill="#dfe5e7"/><rect x="7" y="2" width="14" height="2.4" rx="1.2" fill="#ffffff" opacity=".6"/><rect x="12.2" y="8" width="3.6" height="15" rx="1.6" fill="#9a7351"/></svg></i>';
  function sparks(el) {
    if (!el) return;
    for (let k = 0; k < 12; k++) {
      const s = document.createElement('i'); s.className = 'spark' + (k % 3 === 0 ? ' hot' : '');
      const ang = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.6, dist = 16 + Math.random() * 22;
      s.style.setProperty('--x', `${Math.cos(ang) * dist}px`); s.style.setProperty('--y', `${Math.sin(ang) * dist - 6}px`);
      el.appendChild(s); setTimeout(() => s.remove(), 700);
    }
  }
  let lastLine = '';
  const pickLine = (x) => { if (!Array.isArray(x)) return x; const pool = x.filter(l => l !== lastLine); lastLine = pool[Math.floor(Math.random() * pool.length)] || x[0]; return lastLine; };
  function reward(text) {
    const r = document.getElementById('reward'); if (!r || !text) return;
    r.innerHTML = `<span>${esc(text)}</span>`;
  }

  // ---------- screens ----------
  const pic = (st, k) => `${ASSETS}/img/q/${st.pic}-${String(k).replace('+', '')}.webp`;
  const SPARK = '#ffb36b';
  const TICK = '<span class="tick"><svg viewBox="0 0 16 16"><path d="M3 8.5l3.2 3L13 4.5"/></svg></span>';
  function go(next, forged, rewardText) {
    const paint = () => { S.i = next; save(); drawChain(forged); if (rewardText) reward(rewardText); render(); window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' }); };
    if (REDUCED) return paint();
    stage.classList.add('leaving');
    setTimeout(() => { stage.classList.remove('leaving'); paint(); }, 180);
  }
  function advance() {
    const k = S.i; const st = STEPS[k];
    if (k + 1 >= N) return;
    go(k + 1, k, pickLine(st.reward));
    if (k === 2) setTimeout(agentWalksOn, 900); // once per visit, after the third link
  }

  function render() {
    const st = STEPS[S.i];
    const intro = S.i === 0 && !done('type')
      ? `<h1 class="r" style="--i:0">Your free audit, in about <em>a minute</em>.</h1>
         <p class="lede r" style="--i:1">Eight quick questions, mostly taps. We look at where your customers find you, where they slip away, and send you a plain audit with what we would fix first.</p>
         <div class="meta r" style="--i:2"><span>Free</span><span>No call needed</span><span>No jargon</span></div>`
      : '';
    let body = '';
    if (st.kind === 'one' || st.kind === 'many') {
      const multi = st.kind === 'many'; const cur = S.a[st.id] || (multi ? [] : '');
      body = `<div class="tiles">${st.opts.map(([k, n, a], j) => {
        const on = multi ? cur.includes(k) : cur === k;
        return `<button type="button" class="tile r${multi ? ' multi' : ''}${on ? ' picked' : ''}" style="--i:${Math.min(j, 7) + 2}" data-k="${k}" aria-pressed="${on}">
          <span class="ph"><img src="${pic(st, k)}" alt="" width="440" height="440" loading="eager" decoding="async"><span class="glare"></span>${TICK}</span>
          <span class="t"><span class="n">${esc(n)}</span>${a ? `<span class="a">${esc(a)}</span>` : ''}</span></button>`; }).join('')}</div>
        ${multi ? `<button class="go sticky r" style="--i:9" id="next" ${cur.length ? '' : 'disabled'}>Next</button>` : ''}`;
    } else if (st.kind === 'site') {
      const none = S.a.site === 'none';
      body = `<input class="field r" style="--i:2" id="f1" type="url" inputmode="url" autocomplete="url" placeholder="yourbusiness.co.uk" value="${none ? '' : esc(S.a.site || '')}" ${none ? 'disabled' : ''}>
        <label class="opt-in r" style="--i:3"><input type="checkbox" id="nosite" ${none ? 'checked' : ''}> We don't have one yet</label>
        <p class="err" id="err"></p><button class="go r" style="--i:4" id="next">Next</button>`;
    } else if (st.kind === 'you') {
      body = `<label class="l r" style="--i:2" for="f1">Your name</label><input class="field r" style="--i:2" id="f1" autocomplete="name" placeholder="First and last name" value="${esc(S.a.name || '')}">
        <label class="l r" style="--i:3" for="f2">Business name</label><input class="field r" style="--i:3" id="f2" autocomplete="organization" placeholder="As customers know it" value="${esc(S.a.biz || '')}">
        <p class="err" id="err"></p><button class="go r" style="--i:4" id="next">Next</button>`;
    } else if (st.kind === 'send') {
      body = `<label class="l r" style="--i:2" for="f1">Email</label><input class="field r" style="--i:2" id="f1" type="email" inputmode="email" autocomplete="email" placeholder="you@yourbusiness.co.uk" value="${esc(S.a.email || '')}">
        <label class="l r" style="--i:3" for="f2">Mobile (optional, if you'd rather we text when it's ready)</label><input class="field r" style="--i:3" id="f2" type="tel" inputmode="tel" autocomplete="tel" placeholder="07..." value="${esc(S.a.phone || '')}">
        <div class="hp" aria-hidden="true"><input id="hp" tabindex="-1" autocomplete="off"></div>
        <p class="err" id="err"></p><button class="go r" style="--i:4" id="next">Send me my audit</button>
        <p class="privacy r" style="--i:5">Your answers go to Conversion Forge only, to write your audit. We keep them for 6 months and never pass them on. No newsletter unless you ask.</p>`;
    }
    stage.innerHTML = `${intro}<p class="head r" style="--i:${intro ? 3 : 0}">${esc(st.head)} · ${S.i + 1} of ${N}</p>
      <h2 class="r" style="--i:${intro ? 3 : 0}">${st.q}</h2>${st.sub ? `<p class="sub r" style="--i:1">${esc(st.sub)}</p>` : ''}${body}
      ${S.i > 0 ? '<button class="back" id="back">Back</button>' : ''}`;
    if (window.FX) { FX.words(stage.querySelector('h2')); if (!done('type') && S.i === 0) FX.words(stage.querySelector('h1')); stage.querySelectorAll('.tile').forEach(t => { FX.settle(t); FX.tilt(t); }); }
    wire(st);
  }

  function wire(st) {
    const back = document.getElementById('back');
    if (back) back.onclick = () => go(S.i - 1, null, '');
    if (st.kind === 'one') {
      stage.querySelectorAll('.tile').forEach(b => b.onclick = (e) => {
        stage.querySelectorAll('.tile').forEach(x => { x.classList.remove('picked'); x.setAttribute('aria-pressed', 'false'); });
        b.classList.add('picked'); b.setAttribute('aria-pressed', 'true'); S.a[st.id] = b.dataset.k; save();
        if (window.FX) FX.press(b, e, SPARK);
        setTimeout(advance, REDUCED ? 60 : 420);
      });
    } else if (st.kind === 'many') {
      const next = document.getElementById('next');
      stage.querySelectorAll('.tile').forEach(b => b.onclick = (e) => {
        let cur = S.a[st.id] || []; const k = b.dataset.k;
        if (window.FX && !cur.includes(k)) FX.press(b, e, SPARK);
        if (k === 'unsure') cur = cur.includes('unsure') ? [] : ['unsure'];
        else cur = cur.includes(k) ? cur.filter(x => x !== k) : cur.filter(x => x !== 'unsure').concat(k);
        S.a[st.id] = cur; save();
        stage.querySelectorAll('.tile').forEach(x => { const on = cur.includes(x.dataset.k); x.classList.toggle('picked', on); x.setAttribute('aria-pressed', String(on)); });
        next.disabled = !cur.length;
      });
      next.onclick = () => { if ((S.a[st.id] || []).length) advance(); };
    } else {
      const f1 = document.getElementById('f1'), f2 = document.getElementById('f2'), err = document.getElementById('err'), next = document.getElementById('next');
      const nosite = document.getElementById('nosite');
      if (nosite) nosite.onchange = () => { f1.disabled = nosite.checked; if (nosite.checked) { f1.value = ''; err.textContent = ''; } else f1.focus(); };
      [f1, f2].forEach(f => f && f.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); next.click(); } }));
      if (f1 && !f1.disabled && window.innerWidth > 700) f1.focus();
      next.onclick = () => {
        err.textContent = '';
        if (st.kind === 'site') {
          if (nosite.checked) { S.a.site = 'none'; save(); return advance(); }
          const v = f1.value.trim();
          if (!/^(https?:\/\/)?[^\s.]+\.[^\s]{2,}$/i.test(v)) { err.textContent = 'That doesn\'t look like a web address. Try something like yourbusiness.co.uk, or tick "We don\'t have one yet".'; return; }
          S.a.site = v; save(); return advance();
        }
        if (st.kind === 'you') {
          const n = f1.value.trim().replace(/\s+/g, ' '), b = f2.value.trim().replace(/\s+/g, ' ');
          if (n.length < 2) { err.textContent = 'Please add your name.'; f1.focus(); return; }
          if (b.length < 2) { err.textContent = 'Please add the business name.'; f2.focus(); return; }
          S.a.name = n; S.a.biz = b; S.a.you = n; save(); return advance();
        }
        if (st.kind === 'send') {
          const e = f1.value.trim(), p = f2.value.replace(/[\s()-]/g, '');
          if (!EMAIL_RE.test(e)) { err.textContent = 'Please check your email address.'; f1.focus(); return; }
          if (p && !MOBILE_RE.test(p)) { err.textContent = 'That mobile number looks short. Check it, or leave it blank.'; f2.focus(); return; }
          S.a.email = e; S.a.phone = p; save(); submit(next, err);
        }
      };
    }
  }

  async function submit(btn, err) {
    btn.disabled = true; btn.textContent = 'Forging the last link...';
    const a = S.a;
    const payload = { type: a.type, sources: a.sources, volume: a.volume, block: a.block, goal: a.goal, site: a.site, name: a.name, biz: a.biz,
      email: a.email, phone: a.phone, src: SRC, ad: AD, hp: (document.getElementById('hp') || {}).value || '', page: 'v2' };
    try {
      const r = await fetch(`${API}/api/cf-audit/lead`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.ok) throw new Error(d.error || `HTTP ${r.status}`);
      S.a.send = S.a.email; S.sent = true; try { sessionStorage.removeItem(KEY); } catch (e) {}
      finish();
    } catch (e) {
      btn.disabled = false; btn.textContent = 'Send me my audit';
      err.innerHTML = `Sorry, that didn't go through (${esc(e.message)}). Try again, or email <a style="color:#4DD9D5" href="mailto:hello@weareconversionforge.uk">hello@weareconversionforge.uk</a> and we'll do it from there.`;
    }
  }

  function finish() {
    drawChain(N - 1); chainEl.classList.add('closed');
    const a = S.a, T = STEPS;
    const row = (st) => `<div><b>${esc(st.chip)}</b><span>${esc(chipText(st))}</span></div>`;
    stage.innerHTML = `<div class="done"><p class="head r">Chain complete</p>
      <h1 class="r" style="--i:1">Perfect${first() ? `, ${esc(first())}` : ''}. <em>We've got it.</em></h1>
      <div class="fan fx-armed" id="fan" aria-hidden="true">${fanCards()}</div>
      <p class="lede r" style="--i:2">Here's what you've given us:</p>
      <div class="sum r" style="--i:3">${T.slice(0, 7).map(row).join('')}</div>
      <p class="r" style="--i:4"><b>What happens next</b></p>
      <ol class="r" style="--i:5">
        <li>We look at ${a.site === 'none' ? 'how customers find you on Google and Maps' : 'your website on a phone, your Google listing and Maps'}, the way a customer would.</li>
        <li>We check it against what you told us: ${esc(label(T[3], a.block).toLowerCase())}.</li>
        <li>Your audit lands in ${esc(a.email)} within 2 working days, from Tk at Conversion Forge.</li>
      </ol>
      <p class="privacy r" style="--i:6">Nothing to pay and nothing to sign. If something in it is useful, you can reply to talk it through.</p></div>`;
    reward('');
    if (window.FX) FX.fan(document.getElementById('fan'), { size: 104, spread: 64, rotation: 9 });
    else document.getElementById('fan').classList.remove('fx-armed');
  }
  function fanCards() {
    const picks = [['type', S.a.type], ['sources', (S.a.sources || [])[0]], ['volume', S.a.volume], ['block', S.a.block], ['goal', S.a.goal]]
      .filter(([, v]) => v).map(([id, v]) => { const st = STEPS.find(x => x.id === id); return `<span class="fx-card"><img src="${pic(st, v)}" alt="" width="104" height="104"></span>`; });
    return picks.join('');
  }

  // ---------- the agent who walks on by mistake ----------
  const AGENT = `<svg viewBox="0 0 64 92" width="64" height="92">
    <g class="bob">
      <circle cx="32" cy="18" r="13" fill="#e9eef0"/>
      <rect x="21" y="13" width="22" height="9" rx="4.5" fill="#0e0f10"/>
      <g class="eye"><circle cx="27" cy="17.5" r="2" fill="#4DD9D5"/><circle cx="37" cy="17.5" r="2" fill="#4DD9D5"/></g>
      <rect x="18" y="33" width="28" height="31" rx="9" fill="#2a2f33"/>
      <path d="M32 33 L32 50" stroke="#4DD9D5" stroke-width="3" stroke-linecap="round"/>
      <rect x="27.5" y="49" width="9" height="6" rx="1.5" fill="#4DD9D5"/>
      <rect x="44" y="40" width="12" height="16" rx="2" fill="#f3f6f6" transform="rotate(8 50 48)"/>
      <path d="M46.5 45 h7 M46.5 48.5 h7 M46.5 52 h5" stroke="#9aa5a8" stroke-width="1.3" transform="rotate(8 50 48)"/>
    </g>
    <line class="leg a" x1="26" y1="63" x2="26" y2="87" stroke="#2a2f33" stroke-width="7" stroke-linecap="round"/>
    <line class="leg b" x1="38" y1="63" x2="38" y2="87" stroke="#2a2f33" stroke-width="7" stroke-linecap="round"/>
  </svg>`;
  function agentWalksOn() {
    if (REDUCED || S.agentSeen || S.sent) return;
    S.agentSeen = true; save();
    const host = document.getElementById('walkon');
    const ag = document.createElement('div'); ag.className = 'agent walk-in moving'; ag.innerHTML = AGENT; host.appendChild(ag);
    const say = (t, ms) => new Promise(res => { const b = document.createElement('div'); b.className = 'bubble'; b.textContent = t; host.appendChild(b); setTimeout(() => { b.remove(); res(); }, ms); });
    setTimeout(async () => {
      ag.classList.remove('moving'); ag.classList.add('look');
      await say("Oh! Sorry. I'm not supposed to be here.", 2300);
      await say('Carry on, you\'re doing brilliantly.', 1900);
      ag.classList.remove('look', 'walk-in'); ag.style.left = 'calc(100% - 150px)';
      void ag.offsetWidth; ag.classList.add('walk-out', 'moving');
      setTimeout(() => ag.remove(), 2700);
    }, 2200);
  }

  // ---------- start ----------
  if (S.i >= N) S.i = N - 1;
  drawChain(null);
  render();
  // Preview helper: ?done=1 shows the finish screen with sample answers (nothing sent). ?agent=1 sends the agent on at once, so the Director can see it without answering.
  if (qs.get('done') === '1') { S.a = { type: 'beauty', sources: ['social', 'word'], volume: '5-20', block: 'convert', goal: 'full', site: 'example.co.uk', name: 'Sam Sample', biz: 'Sample Salon', you: 'Sam Sample', email: 'sam@example.co.uk', send: 'sam@example.co.uk' }; S.sent = true; finish(); }
  if (qs.get('agent') === '1') { S.agentSeen = false; setTimeout(agentWalksOn, 800); }
})();
