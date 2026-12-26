// AI features for every page. Load LAST (after app.js, referral.js and best.js).
// Reuses: $, $$, api, esc, toast, view, go, chart (from app.js). Works by watching #view, so it survives every re-render.
(() => {
  /* ============================================================
     STYLES — premium animated responsive UI
     ============================================================ */
  document.head.insertAdjacentHTML('beforeend', `<style>
    /* ---- Panel with animated gradient border ---- */
    .ai-panel {
      position: relative;
      margin-bottom: 14px;
      border-radius: 12px;
      padding: 16px 18px;
      background-image: linear-gradient(var(--surface), var(--surface)),
                        linear-gradient(135deg, var(--pri), var(--acc), var(--pri));
      background-origin: border-box;
      background-clip: padding-box, border-box;
      background-size: 100% 100%, 300% 300%;
      border: 1px solid transparent;
      animation: ai-border 9s linear infinite;
      box-shadow: 0 4px 24px -10px color-mix(in srgb, var(--pri) 40%, transparent);
      overflow: hidden;
    }
    @keyframes ai-border {
      0%   { background-position: 0 0, 0% 50%; }
      50%  { background-position: 0 0, 100% 50%; }
      100% { background-position: 0 0, 0% 50%; }
    }
    .ai-panel::before {
      content: '';
      position: absolute;
      top: -50px; right: -50px;
      width: 140px; height: 140px;
      background: radial-gradient(circle, color-mix(in srgb, var(--pri) 30%, transparent), transparent 70%);
      pointer-events: none;
      animation: ai-float 7s ease-in-out infinite;
    }
    @keyframes ai-float {
      0%,100% { transform: translate(0,0) scale(1);   opacity: .55; }
      50%     { transform: translate(-12px, 12px) scale(1.12); opacity: .85; }
    }

    /* ---- Progress bar ---- */
    .ai-progress {
      position: absolute;
      top: 0; left: 0; right: 0;
      height: 3px;
      background: linear-gradient(90deg, var(--pri), var(--acc), var(--pri));
      background-size: 200% 100%;
      opacity: 0;
      transition: opacity .2s ease;
      pointer-events: none;
      z-index: 2;
    }
    .ai-progress.active {
      opacity: 1;
      animation: ai-progress-slide 1.4s linear infinite;
    }
    @keyframes ai-progress-slide {
      from { background-position: 200% 0; }
      to   { background-position: -200% 0; }
    }

    /* ---- Header ---- */
    .ai-h {
      display: flex; align-items: center; justify-content: space-between;
      gap: 10px; flex-wrap: wrap; margin-bottom: 12px;
    }
    .ai-brand { display: flex; align-items: center; gap: 8px; font-size: 15px; }
    .ai-spark {
      font-size: 16px; display: inline-block;
      animation: ai-spark 2.6s ease-in-out infinite;
    }
    @keyframes ai-spark {
      0%,100% { transform: scale(1) rotate(0);     filter: brightness(1); }
      50%     { transform: scale(1.18) rotate(18deg); filter: brightness(1.5); }
    }
    .ai-live {
      display: inline-flex; align-items: center; gap: 5px;
      font-size: 10.5px; font-weight: 700; color: var(--pri);
      text-transform: uppercase; letter-spacing: .5px;
      padding: 2px 8px; border-radius: 999px;
      background: color-mix(in srgb, var(--pri) 14%, transparent);
      transition: all .3s ease;
    }
    .ai-live i {
      width: 6px; height: 6px; border-radius: 50%; background: var(--pri);
      box-shadow: 0 0 0 0 color-mix(in srgb, var(--pri) 70%, transparent);
      animation: ai-ping 1.8s ease-out infinite;
    }
    @keyframes ai-ping {
      0%   { box-shadow: 0 0 0 0   color-mix(in srgb, var(--pri) 70%, transparent); }
      80%,100% { box-shadow: 0 0 0 7px transparent; }
    }
    .ai-live.is-working {
      color: var(--gold);
      background: color-mix(in srgb, var(--gold) 16%, transparent);
    }
    .ai-live.is-working i {
      background: var(--gold);
      box-shadow: 0 0 0 0 color-mix(in srgb, var(--gold) 70%, transparent);
    }

    /* ---- Header right controls ---- */
    .ai-h-right { display: flex; align-items: center; gap: 6px; }
    .ai-global-mode {
      display: inline-flex; align-items: center; gap: 5px;
      border: 1px solid var(--line); background: var(--surface);
      padding: 4px 11px; border-radius: 999px; font-size: 12px; font-weight: 600;
      color: var(--tx); cursor: pointer; transition: all .2s ease;
    }
    .ai-global-mode:hover {
      border-color: var(--pri); color: var(--pri); transform: translateY(-1px);
      box-shadow: 0 4px 12px -4px color-mix(in srgb, var(--pri) 40%, transparent);
    }
    .ai-global-icon { font-size: 13px; animation: ai-spark 3.4s ease-in-out infinite; }

    .ai-collapse-btn {
      width: 30px; height: 30px; padding: 0;
      border: 1px solid var(--line); background: var(--surface);
      border-radius: 50%; cursor: pointer; color: var(--mut);
      display: grid; place-items: center;
      transition: all .2s ease;
    }
    .ai-collapse-btn:hover {
      border-color: var(--pri); color: var(--pri);
      transform: translateY(-1px);
    }
    .ai-collapse-btn svg { transition: transform .25s ease; }
    .ai-panel.ai-collapsed .ai-collapse-btn svg { transform: rotate(-90deg); }

    /* ---- Collapse state ---- */
    .ai-panel.ai-collapsed .ai-tabs,
    .ai-panel.ai-collapsed .ai-hint,
    .ai-panel.ai-collapsed .ai-body,
    .ai-panel.ai-collapsed .ai-out { display: none; }
    .ai-panel.ai-collapsed { padding-bottom: 12px; }

    /* ---- Tabs ---- */
    .ai-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 10px; }
    .ai-tabs .chip {
      padding: 5px 13px; font-size: 12.5px; position: relative;
      transition: transform .15s ease, background .2s ease, border-color .2s ease, color .2s ease, box-shadow .2s ease;
    }
    .ai-tabs .chip:hover { transform: translateY(-1px); }
    .ai-tabs .chip.on {
      box-shadow: 0 0 0 2px color-mix(in srgb, var(--pri) 30%, transparent),
                  0 4px 12px -4px color-mix(in srgb, var(--pri) 40%, transparent);
    }

    /* ---- Hint / body / output ---- */
    .ai-hint { margin: 0 0 12px; font-size: 13px; color: var(--mut); animation: ai-fade-up .35s ease both; }
    .ai-body { animation: ai-fade-up .28s cubic-bezier(.2,.7,.3,1) both; }
    .ai-body.entering { animation: ai-tab-enter .32s cubic-bezier(.2,.7,.3,1) both; }
    @keyframes ai-tab-enter {
      from { opacity: 0; transform: translateX(10px); }
      to   { opacity: 1; transform: none; }
    }

    .ai-out { margin-top: 14px; display: grid; gap: 10px; }
    .ai-out:empty { display: none; }
    .ai-out > * { animation: ai-fade-up .35s cubic-bezier(.2,.7,.3,1) both; }
    .ai-out > *:nth-child(1) { animation-delay: 0s; }
    .ai-out > *:nth-child(2) { animation-delay: .06s; }
    .ai-out > *:nth-child(3) { animation-delay: .12s; }
    .ai-out > *:nth-child(4) { animation-delay: .18s; }
    .ai-out > *:nth-child(5) { animation-delay: .24s; }
    .ai-out > *:nth-child(6) { animation-delay: .30s; }
    @keyframes ai-fade-up {
      from { opacity: 0; transform: translateY(8px); }
      to   { opacity: 1; transform: none; }
    }
    .ai-out.ai-glow { animation: ai-pulse-once .9s ease; }
    @keyframes ai-pulse-once {
      0%,100% { filter: brightness(1); }
      50%     { filter: brightness(1.14); }
    }
    .ai-out h4 { font-size: 14px; font-weight: 700; }
    .ai-out ul, .ai-out ol { padding-left: 20px; display: grid; gap: 8px; }
    .ai-out p { margin: 0; }

    /* ---- Items / messages / typewriter cursor ---- */
    .ai-item {
      background: var(--soft); border-radius: 10px; padding: 12px 14px;
      border-left: 3px solid var(--pri);
      animation: ai-fade-up .3s ease both;
    }
    .ai-item ul { margin-top: 6px; }
    .ai-msg { white-space: pre-wrap; margin: 6px 0; line-height: 1.6; font-size: 13.5px; }
    .ai-msg.typing::after {
      content: '▋'; margin-left: 2px; color: var(--pri);
      animation: ai-blink 1s steps(2, start) infinite;
    }
    @keyframes ai-blink { 50% { opacity: 0; } }

    /* ---- Error card ---- */
    .ai-error-card {
      border-left-color: var(--red);
      background: color-mix(in srgb, var(--red) 8%, var(--soft));
      display: flex; gap: 10px; align-items: flex-start;
    }
    .ai-error-icon { font-size: 18px; flex: none; }

    /* ---- Skeleton + spinner ---- */
    .ai-skeleton { display: grid; gap: 8px; padding: 4px 0; }
    .ai-skeleton i {
      display: block; height: 12px; border-radius: 6px;
      background: linear-gradient(90deg,
        var(--soft) 25%,
        color-mix(in srgb, var(--soft) 60%, var(--pri) 25%) 50%,
        var(--soft) 75%);
      background-size: 200% 100%;
      animation: ai-shimmer 1.4s linear infinite;
    }
    .ai-skeleton i:nth-child(1) { width: 55%; }
    .ai-skeleton i:nth-child(2) { width: 92%; }
    .ai-skeleton i:nth-child(3) { width: 74%; }
    @keyframes ai-shimmer {
      from { background-position:  200% 0; }
      to   { background-position: -200% 0; }
    }
    .ai-spinner {
      display: inline-block; width: 12px; height: 12px;
      border: 2px solid color-mix(in srgb, currentColor 30%, transparent);
      border-top-color: currentColor; border-radius: 50%;
      animation: ai-spin .8s linear infinite;
      vertical-align: -2px; margin-right: 6px;
    }
    @keyframes ai-spin { to { transform: rotate(360deg); } }

    /* ---- Shake on error ---- */
    .ai-shake { animation: ai-shake .42s cubic-bezier(.36,.07,.19,.97) both; }
    @keyframes ai-shake {
      10%, 90% { transform: translateX(-2px); }
      20%, 80% { transform: translateX(4px); }
      30%, 50%, 70% { transform: translateX(-6px); }
      40%, 60% { transform: translateX(6px); }
    }

    /* ---- AI mode pills (replaces "Explain this chart") ---- */
    .ai-modes {
      display: inline-flex; gap: 4px; padding: 3px;
      border-radius: 999px; background: var(--soft);
      border: 1px solid var(--line);
      margin: 0 0 8px; position: relative; max-width: 100%;
    }
    .ai-modes .ai-mode-btn {
      border: 0; background: transparent; padding: 5px 12px;
      font-size: 12px; font-weight: 600; color: var(--mut);
      border-radius: 999px; cursor: pointer; white-space: nowrap;
      transition: color .2s ease, background .2s ease, transform .15s ease, box-shadow .2s ease;
    }
    .ai-modes .ai-mode-btn:hover:not(.on) {
      color: var(--tx); transform: translateY(-1px);
      text-shadow: 0 0 10px color-mix(in srgb, var(--pri) 30%, transparent);
    }
    .ai-modes .ai-mode-btn.on {
      color: var(--pri); background: var(--surface);
      box-shadow: 0 1px 4px rgba(0,0,0,.08),
                  0 0 0 1px color-mix(in srgb, var(--pri) 30%, transparent);
      animation: ai-mode-pulse 2s ease-in-out infinite;
    }
    @keyframes ai-mode-pulse {
      0%,100% { box-shadow: 0 1px 4px rgba(0,0,0,.08), 0 0 0 1px color-mix(in srgb, var(--pri) 30%, transparent); }
      50%     { box-shadow: 0 1px 4px rgba(0,0,0,.08), 0 0 0 2px color-mix(in srgb, var(--pri) 48%, transparent); }
    }
    .ai-modes .ai-mode-btn:disabled { opacity: .55; cursor: progress; }
    .ai-exp { margin-bottom: 10px; animation: ai-fade-up .35s cubic-bezier(.2,.7,.3,1) both; }

    /* ---- Inputs ---- */
    .ai-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .ai-row input, .ai-form input, .ai-form textarea, .ai-form select {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: 9px; padding: 9px 12px; outline: 0;
      width: 100%; font: inherit; color: var(--tx);
      transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
    }
    .ai-row input { flex: 1 1 200px; width: auto; min-width: 0; }
    .ai-row input:focus, .ai-form input:focus, .ai-form textarea:focus, .ai-form select:focus {
      border-color: var(--pri);
      box-shadow: 0 0 0 3px color-mix(in srgb, var(--pri) 22%, transparent);
    }
    .ai-form { display: grid; gap: 8px; margin-top: 10px; }
    .ai-form textarea { resize: vertical; }
    .ai-sel {
      background: var(--surface); border: 1px solid var(--line);
      border-radius: 999px; padding: 5px 11px; font-size: 12.5px;
      font-weight: 600; color: var(--tx); cursor: pointer;
      transition: border-color .2s ease, color .2s ease;
    }
    .ai-sel:hover { border-color: var(--pri); color: var(--pri); }
    .ai-cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 10px; }

    /* ---- Button polish ---- */
    .ai-panel .btn.pri {
      position: relative; overflow: hidden;
      transition: transform .15s ease, box-shadow .2s ease, filter .2s ease;
    }
    .ai-panel .btn.pri:hover {
      transform: translateY(-1px);
      box-shadow: 0 6px 18px -6px color-mix(in srgb, var(--pri) 55%, transparent);
    }
    .ai-panel .btn.pri:active { transform: translateY(0) scale(.98); }
    .btn.copied {
      background: var(--green); color: #fff; border-color: var(--green);
      transition: background .2s ease, color .2s ease;
    }

    /* ---- Responsive ---- */
    @media (max-width: 640px) {
      .ai-panel { padding: 14px; }
      .ai-h { gap: 8px; }
      .ai-brand { font-size: 14px; }
      .ai-tabs { flex-wrap: nowrap; overflow-x: auto; padding-bottom: 4px; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
      .ai-tabs::-webkit-scrollbar { display: none; }
      .ai-tabs .chip { flex: 0 0 auto; }
      .ai-modes { display: flex; width: 100%; overflow-x: auto; flex-wrap: nowrap; }
      .ai-modes .ai-mode-btn { flex: 0 0 auto; }
      .ai-msg { font-size: 13px; }
    }

    /* ---- Reduced motion ---- */
    @media (prefers-reduced-motion: reduce) {
      .ai-panel, .ai-panel::before, .ai-spark, .ai-live i, .ai-global-icon,
      .ai-out > *, .ai-item, .ai-body, .ai-hint, .ai-exp,
      .ai-skeleton i, .ai-spinner, .ai-msg.typing::after,
      .ai-progress.active, .ai-modes .ai-mode-btn.on,
      .ai-out.ai-glow, .ai-body.entering, .ai-shake {
        animation: none !important;
      }
    }
  </style>`);

  /* ============================================================
     HELPERS
     ============================================================ */
  const post = (u, b) => api('/messages' + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) });
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const ul = a => a && a.length ? '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '';
  const plink = p => p.url && /^https?:\/\//i.test(p.url) ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(p.name)}</b></a>` : `<b>${esc(p.name)}</b>`;
  const who = p => `<span class="sub">${esc(p.position) || '-'} at ${esc(p.company) || '-'}</span>`;
  const copyBtn = t => `<button class="btn sm" data-ai="copy" data-sync="1" data-text="${esc(t)}">Copy</button>`;
  const msg = (title, text) => `<div class="ai-item"><b>${title}</b><div class="ai-msg">${esc(text)}</div>${copyBtn(text)}</div>`;
  const skeleton = () => `<div class="ai-skeleton" aria-hidden="true"><i></i><i></i><i></i></div>`;
  const errorCard = t => `<div class="ai-item ai-error-card"><div class="ai-error-icon">⚠️</div><div><b>Could not complete</b><p class="ai-msg">${esc(t || 'Please try again.')}</p></div></div>`;

  /* ---- Typewriter for narrative answers ---- */
  const typewrite = (el, text) => {
    if (!el || !text) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) { el.textContent = text; return; }
    const total = Math.min(text.length, 500);
    const frames = 85;
    const chunk = Math.max(1, Math.ceil(total / frames));
    let i = 0;
    el.textContent = '';
    el.classList.add('typing');
    const step = () => {
      if (!el.isConnected) return;
      i = Math.min(text.length, i + chunk);
      el.textContent = text.slice(0, i);
      if (i < text.length) requestAnimationFrame(step);
      else el.classList.remove('typing');
    };
    requestAnimationFrame(step);
  };
  const animateOut = root => {
    if (!root) return;
    root.querySelectorAll('.ai-msg').forEach(el => {
      if (el.dataset.typed === '1' || el.classList.contains('typing')) return;
      el.dataset.typed = '1';
      const text = el.textContent;
      if (text && text.length > 8) typewrite(el, text);
    });
  };

  /* ---- Live badge state ---- */
  const setLiveState = working => {
    const live = $('#aip .ai-live');
    if (!live) return;
    if (working) {
      live.innerHTML = '<i></i> working';
      live.classList.add('is-working');
    } else {
      live.innerHTML = '<i></i> live';
      live.classList.remove('is-working');
    }
  };

  /* ---- Output with animation + scroll + glow ---- */
  const out = h => {
    const o = $('#ai-out');
    if (!o) return;
    o.innerHTML = h;
    animateOut(o);
    if (h && h.trim()) {
      o.classList.remove('ai-glow');
      void o.offsetWidth;
      o.classList.add('ai-glow');
      setTimeout(() => o.classList.remove('ai-glow'), 1100);
      requestAnimationFrame(() => {
        const rect = o.getBoundingClientRect();
        if (rect.bottom > window.innerHeight - 100) {
          o.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }
  };

  const copy = async t => {
    try { await navigator.clipboard.writeText(t); toast('Copied'); }
    catch { toast('Copy failed'); }
  };

  /* ---- Busy wrapper with progress bar, rotating labels, error shake ---- */
  const busy = async (b, label, fn) => {
    const html = b.innerHTML;
    b.disabled = true;
    b.innerHTML = `<span class="ai-spinner" aria-hidden="true"></span><span class="ai-busy-label">${esc(label)}</span>`;

    const panel = $('#aip');
    const inPanel = b.closest('#aip');
    const o = $('#ai-out');
    const prev = o ? o.innerHTML : '';
    const hadOut = prev && prev.trim().length > 0;

    if (panel) panel.classList.add('is-thinking');
    setLiveState(true);
    const bar = document.getElementById('ai-progress');
    if (bar) bar.classList.add('active');

    if (inPanel && o && !hadOut) o.innerHTML = skeleton();

    const labels = ['Thinking…', 'Analyzing…', 'Processing…', 'Almost there…'];
    let labelIdx = 0;
    const labelTimer = setInterval(() => {
      labelIdx = (labelIdx + 1) % labels.length;
      const lbl = b.querySelector('.ai-busy-label');
      if (lbl) lbl.textContent = labels[labelIdx];
    }, 2000);

    try {
      await fn();
    } catch (e) {
      const m = e && e.message ? e.message : 'Something went wrong';
      toast(m);
      if (o && inPanel) {
        o.innerHTML = (prev && prev.trim()) ? prev : errorCard(m);
      }
      if (panel) {
        panel.classList.add('ai-shake');
        setTimeout(() => panel.classList.remove('ai-shake'), 500);
      }
    } finally {
      clearInterval(labelTimer);
      if (b.isConnected) { b.disabled = false; b.innerHTML = html; }
      if (panel) panel.classList.remove('is-thinking');
      setLiveState(false);
      if (bar) bar.classList.remove('active');
    }
  };

  const aiModal = html => {
    let m = $('#md');
    if (!m) {
      document.body.insertAdjacentHTML('beforeend', '<div id="md" class="md"><div class="card"><button class="icon-btn" id="mx" aria-label="Close">✕</button><div id="mb"></div></div></div>');
      m = $('#md');
      m.onclick = e => { if (e.target === m || e.target.id === 'mx') m.classList.remove('show'); };
    }
    $('#mb').innerHTML = html;
    m.classList.add('show');
  };

  const myName = () => {
    let n = ls('ref_name');
    if (!n) { n = (prompt('Your name, used to sign messages:') || '').trim(); if (n) localStorage.setItem('ref_name', n); }
    return n;
  };
  const me = name => ({ name, about: ls('ref_about') });
  const val = id => ($('#' + id)?.value || '').trim();

  let LAST = null;
  const TAB = {};
  const GMODES = ['Smart', 'Deep', 'Quick'];

  const focusFirstInput = () => {
    if (window.innerWidth <= 640) return;
    requestAnimationFrame(() => {
      const first = $('#aip .ai-body input:not([type=hidden]), #aip .ai-body textarea');
      if (first) { try { first.focus({ preventScroll: true }); } catch {} }
    });
  };

  /* ============================================================
     TOOL DEFINITIONS
     ============================================================ */
  const bar = (ph, act, label, v = '') => `<div class="ai-row"><input id="ai-in" data-ai-enter="${act}" placeholder="${esc(ph)}" value="${esc(v)}" maxlength="300"><button class="btn pri" data-ai="${act}">${label}</button></div>`;
  const btn = (act, label) => `<div class="ai-row"><button class="btn pri" data-ai="${act}">${label}</button></div>`;
  const inp = (id, ph, act, v = '') => `<input id="${id}" data-ai-enter="${act}" placeholder="${esc(ph)}" value="${esc(v)}" maxlength="300">`;
  const EX = ['senior AI engineers at product companies', 'people with 8+ years experience who have an email', 'recently connected data scientists'];
  const target = () => ls('ref_target') || ls('b_role');

  const TOOLS = {
    dash: [
      { id: 'insights', label: 'Insights', hint: 'Summary and next steps from your numbers', html: () => btn('dash', 'Generate insights') },
      { id: 'ask', label: 'Ask your network', hint: 'The AI plans a query and the server counts real rows, so answers are not guesses', html: () => bar('e.g. How many senior people work at Google?', 'ask', 'Ask') },
      { id: 'cv', label: 'Chart builder', hint: 'Describe a chart; the numbers come straight from your database', html: () => bar('e.g. Top companies for AI people as a bar chart', 'cv', 'Build chart') },
      { id: 'gaps', label: 'Network gaps', hint: 'Compare your network against a target', html: () => bar('Target, e.g. ML engineer at a fintech company', 'gaps', 'Find gaps', target()) },
      { id: 'conc', label: 'Concentration risk', hint: 'Is too much of your network in one company or domain?', html: () => btn('conc', 'Check concentration') },
      { id: 'news', label: 'Company news', hint: 'Recent hiring, funding and layoff news for your top 5 companies (needs TAVILY_API_KEY)', html: () => btn('news', 'Get news digest') }
    ],
    people: [
      { id: 'search', label: 'Smart search', hint: 'Describe who you want in plain English', html: () => bar('e.g. senior AI engineers at product companies', 'search', 'Search with AI') +
        `<div class="ai-row" style="margin-top:8px">${EX.map(x => `<button class="chip" data-ai="ex" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>` },
      { id: 'brief', label: 'Person brief', hint: 'Talking points and a suggested ask for one connection (based on title and company only)', html: () => bar('Type a name, e.g. Priya Sharma', 'brief', 'Create brief') },
      { id: 'intro', label: 'Intro request', hint: 'Ask a contact whether they can introduce you to someone at a company', html: () => `<div class="ai-row">${inp('ai-in', 'Contact name', 'intro')}${inp('ai-in2', 'Company you want an intro to', 'intro')}${inp('ai-in3', 'Role or team (optional)', 'intro')}<button class="btn pri" data-ai="intro">Write request</button></div>` },
      { id: 'occ', label: 'Occasion message', hint: 'Congratulations, thanks or a catch-up, using only facts you give', html: () => `<div class="ai-row">${inp('ai-in', 'Contact name', 'occ')}
        <select id="ai-occ" class="ai-sel" aria-label="Occasion"><option value="new_role">New role</option><option value="promotion">Promotion</option><option value="anniversary">Work anniversary</option><option value="thanks">Thank you</option><option value="catch_up">Catch up</option></select>
        ${inp('ai-in2', 'Short note (optional), e.g. joined Acme as Staff Engineer', 'occ')}<button class="btn pri" data-ai="occ">Write message</button></div>` },
      { id: 'call', label: 'Call prep / thanks', hint: 'Prepare for a call, or write the thank-you afterwards from your notes', html: () => `<div class="ai-row">${inp('ai-in', 'Contact name', 'call')}
        <select id="ai-mode" class="ai-sel" aria-label="Mode"><option value="prep">Prepare for a call</option><option value="thanks">Thank-you after a call</option></select>
        ${inp('ai-in2', 'Your goal for the call, or what you discussed', 'call')}<button class="btn pri" data-ai="call">Create</button></div>` }
    ],
    shortlist: [
      { id: 'prio', label: 'Priority', hint: 'Who to message first, with an opening line', html: () => bar('Target role, e.g. AI Engineer at Google', 'prio', 'Rank my shortlist', target()) },
      { id: 'sched', label: 'Outreach schedule', hint: 'A day-by-day plan for your starred people', html: () => `<div class="ai-row">${inp('ai-in', 'Target role', 'sched', target())}
        <select id="ai-pd" class="ai-sel" aria-label="People per day"><option value="1">1 per day</option><option value="2" selected>2 per day</option><option value="3">3 per day</option><option value="5">5 per day</option></select>
        <button class="btn pri" data-ai="sched">Build schedule</button></div>` },
      { id: 'camp', label: 'Campaign builder', hint: 'Picks people (your shortlist first), writes every message and schedules them in one step', html: () => `<div class="ai-row">${inp('ai-in', 'Role you want a referral for', 'camp', target())}
        <select id="ai-n" class="ai-sel" aria-label="How many people"><option value="3">3 people</option><option value="5" selected>5 people</option><option value="8">8 people</option><option value="10">10 people</option></select>
        <select id="ai-pd" class="ai-sel" aria-label="People per day"><option value="1">1 per day</option><option value="2" selected>2 per day</option><option value="3">3 per day</option><option value="5">5 per day</option></select>
        <button class="btn pri" data-ai="camp">Build campaign</button></div>` }
    ],
    companies: [
      { id: 'cos', label: 'Company advisor', hint: 'Which companies to approach first', html: () => bar('Your goal, e.g. AI engineer roles at product companies', 'cos', 'Recommend companies') },
      { id: 'cmp', label: 'Compare two', hint: 'Compare two companies from your network', html: () => `<div class="ai-row">${inp('ai-in', 'Company A', 'cmp')}${inp('ai-in2', 'Company B', 'cmp')}${inp('ai-in3', 'Your goal (optional)', 'cmp', target())}<button class="btn pri" data-ai="cmp">Compare</button></div>` },
      { id: 'types', label: 'Company types', hint: 'AI groups your top 30 companies by type (an opinion based on company names)', html: () => btn('types', 'Classify my companies') },
      { id: 'radar', label: 'Open roles radar', hint: 'Looks for current openings at your top companies (needs TAVILY_API_KEY)', html: () => `<div class="ai-row">${inp('ai-in', 'Role you want, e.g. ML Engineer', 'radar', target())}${inp('ai-in2', 'One company (optional, otherwise your top 5)', 'radar')}<button class="btn pri" data-ai="radar">Find open roles</button></div>` }
    ],
    company: [
      { id: 'plan', label: 'Outreach plan', hint: 'A short plan for this company', html: () => bar('Role you want here, e.g. ML Engineer', 'plan', 'Plan outreach', target()) },
      { id: 'prep', label: 'Interview prep', hint: 'General preparation guidance (verify company details yourself)', html: () => bar('Role you are interviewing for, e.g. ML Engineer', 'prep', 'Prepare me', target()) }
    ],
    import: [
      { id: 'health', label: 'Health check', hint: 'What was imported and how reliable the numbers are', html: () => btn('health', 'Run health check') },
      { id: 'audit', label: 'Tag audit', hint: 'AI reviews a random sample of 25 people for wrong domain, AI or product tags', html: () => btn('audit', 'Audit tags') }
    ],
    best: [
      { id: 'expand', label: 'Role expander', hint: 'Adds related job-title keywords so ranking finds more people', html: () => btn('expand', 'Expand my target role') },
      { id: 'jd', label: 'Job description match', hint: 'Paste a job post and find the best contacts for it', html: () => '<div class="ai-form"><textarea id="ai-jd" rows="6" maxlength="4000" placeholder="Paste a job description here…"></textarea><button class="btn pri" data-ai="jd">Find people for this job</button></div>' },
      { id: 'cover', label: 'Cover letter', hint: 'Uses only the facts you give about yourself, nothing invented', html: () => `<div class="ai-form"><textarea id="ai-jd" rows="5" maxlength="4000" placeholder="Paste the job description…"></textarea>
        <textarea id="ai-about" rows="3" maxlength="600" placeholder="About you: facts only (experience, skills, achievements)">${esc(ls('ref_about'))}</textarea>
        <input id="ai-ref" placeholder="Name of the person who suggested you apply (optional)" maxlength="80"><button class="btn pri" data-ai="cover">Write cover letter</button></div>` },
      { id: 'resume', label: 'Resume tailor', hint: 'Rewrites your bullets with the job\'s wording without adding any new facts', html: () => `<div class="ai-form"><textarea id="ai-jd" rows="4" maxlength="4000" placeholder="Paste the job description…"></textarea>
        <textarea id="ai-bul" rows="5" maxlength="2500" placeholder="Paste your resume bullets, one per line…"></textarea><button class="btn pri" data-ai="resume">Tailor my bullets</button></div>` },
      { id: 'career', label: 'Career paths', hint: 'Titles that senior people in your network hold, with real counts', html: () => bar('Target role, e.g. Engineering Manager', 'career', 'Explore paths', target()) }
    ]
  };

  /* ---- Panel builder ---- */
  const box = key => {
    const tools = TOOLS[key];
    const cur = tools.find(t => t.id === TAB[key]) || tools[0];
    const gmode = ls('ai_mode') || 'Smart';
    const collapsed = ls('ai_collapsed') === '1';
    return `<div class="card ai-panel${collapsed ? ' ai-collapsed' : ''}" id="aip" data-key="${key}">
      <div class="ai-progress" id="ai-progress" aria-hidden="true"></div>
      <div class="ai-h">
        <div class="ai-brand">
          <span class="ai-spark" aria-hidden="true">✨</span>
          <b>AI tools</b>
          <span class="ai-live"><i></i> live</span>
        </div>
        <div class="ai-h-right">
          <button class="ai-global-mode" data-ai="gmode" data-sync="1" title="Cycle AI mode" aria-label="Cycle AI mode">
            <span class="ai-global-icon" aria-hidden="true">⚡</span>
            <span class="ai-global-label">${esc(gmode)}</span>
          </button>
          <button class="ai-collapse-btn" data-ai="collapse" data-sync="1" aria-label="Collapse panel" aria-expanded="${!collapsed}">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="6 9 12 15 18 9"/>
            </svg>
          </button>
        </div>
      </div>
      <div class="ai-tabs" role="tablist">
        ${tools.map(t => `<button class="chip ${t === cur ? 'on' : ''}" data-ai="tab" data-sync="1" data-tab="${t.id}" role="tab" aria-selected="${t === cur}">${esc(t.label)}</button>`).join('')}
      </div>
      <p class="sub ai-hint">${esc(cur.hint)}</p>
      <div class="ai-body">${cur.html()}</div>
      <div class="ai-out" id="ai-out"></div>
    </div>`;
  };

  /* ============================================================
     ACTIONS
     ============================================================ */
  const A = {};
  A.tab = b => {
    const p = $('#aip'); if (!p) return;
    const key = p.dataset.key;
    TAB[key] = b.dataset.tab;
    try { localStorage.setItem('ai_collapsed', '0'); } catch {}
    p.outerHTML = box(key);
    const body = $('#aip .ai-body');
    if (body) {
      body.classList.add('entering');
      setTimeout(() => body.classList.remove('entering'), 400);
    }
    focusFirstInput();
  };
  A.copy = b => {
    const t = b.dataset.text || '';
    copy(t);
    if (!b.isConnected) return;
    const orig = b.textContent;
    b.textContent = '✓ Copied';
    b.classList.add('copied');
    setTimeout(() => { if (b.isConnected) { b.textContent = orig; b.classList.remove('copied'); } }, 1200);
  };
  A.gmode = b => {
    const cur = ls('ai_mode') || 'Smart';
    const idx = GMODES.indexOf(cur);
    const next = GMODES[(idx + 1) % GMODES.length];
    try { localStorage.setItem('ai_mode', next); } catch {}
    const lbl = b.querySelector('.ai-global-label');
    if (lbl) lbl.textContent = next;
    toast(`AI mode: ${next}`);
  };
  A.collapse = b => {
    const panel = $('#aip'); if (!panel) return;
    const collapsed = panel.classList.toggle('ai-collapsed');
    try { localStorage.setItem('ai_collapsed', collapsed ? '1' : '0'); } catch {}
    b.setAttribute('aria-expanded', String(!collapsed));
  };

  /* ---------- Dashboard ---------- */
  A.dash = async () => {
    const r = await post('/insights', { ai: $('#fa')?.classList.contains('on') ? 1 : 0, product: $('#fp')?.classList.contains('on') ? 1 : 0 });
    out(`<h4 class="ai-msg">${esc(r.headline)}</h4>${r.insights.length ? '<b>Insights</b>' + ul(r.insights) : ''}${r.actions.length ? '<b>Next steps</b>' + ul(r.actions) : ''}`);
  };
  A.ask = async () => {
    const question = val('ai-in'); if (!question) return toast('Type a question first');
    const r = await post('/ask', { question });
    out(`<div class="ai-item"><div class="ai-msg">${esc(r.answer)}</div></div><div class="tags"><span class="tag">${r.total} matching</span></div>${r.people.length ? '<ul>' + r.people.map(p => `<li>${plink(p)} ${who(p)}</li>`).join('') + '</ul>' : ''}`);
  };

  const PAL = ['#0a66c2', '#7c3aed', '#057642', '#c37d16', '#cc1016', '#378fe9', '#70b5f9', '#915907', '#a78bfa', '#01754f', '#004182', '#bac4ce'];
  A.cv = async () => {
    const request = val('ai-in'); if (!request) return toast('Describe the chart you want');
    const r = await post('/chart-data', { request });
    if (!r.labels.length) return out('<p class="sub">No data matched that request. Try describing it differently.</p>');
    out(`<h4>${esc(r.title)}</h4><div class="ch"><canvas id="ai-cv"></canvas></div>`);
    chart('ai-cv', r.type, r.labels, [{ label: r.title, data: r.values, color: '#0a66c2', colors: r.labels.map((_, i) => PAL[i % PAL.length]) }], { h: r.type === 'bar' && r.labels.length > 6 });
  };
  A.gaps = async () => {
    const t = val('ai-in'); if (!t) return toast('Enter a target first');
    const r = await post('/gaps', { target: t });
    out(`<p class="ai-msg">${esc(r.summary)}</p>${r.gaps.length ? '<b>Gaps</b>' + ul(r.gaps) : ''}${r.actions.length ? '<b>How to close them</b>' + ul(r.actions) : ''}`);
  };
  A.conc = async () => {
    const r = await post('/concentration');
    if (!r.stats) return out('<p class="sub">Import your connections first.</p>');
    const s = r.stats, tag = { low: 'Low risk', medium: 'Medium risk', high: 'High risk' }[r.risk];
    out(`<div class="tags"><span class="tag"><b>${tag}</b></span>${s.top_company ? `<span class="tag">Top company: ${esc(s.top_company.name)} (${s.top_company.share_pct}%)</span>` : ''}<span class="tag">Top 3 companies: ${s.top3_companies_share_pct}%</span>
      ${s.top_domain ? `<span class="tag">Top domain: ${esc(s.top_domain.name)} (${s.top_domain.share_pct}%)</span>` : ''}<span class="tag">Senior: ${s.senior_share_pct}%</span><span class="tag">Companies with 1 contact: ${s.companies_with_one_contact}</span></div>
      <p class="ai-msg">${esc(r.summary)}</p>${r.actions.length ? '<b>How to diversify</b>' + ul(r.actions) : ''}`);
  };
  A.news = async () => {
    const r = await post('/news-digest'), L = { good: 'Good time to reach out', cautious: 'Be cautious', neutral: 'Neutral', none: 'No relevant news' };
    out(r.items.length ? r.items.map(i => `<div class="ai-item"><a class="co" href="#/company/${encodeURIComponent(i.company)}">${esc(i.company)}</a> <span class="tag">${L[i.signal]}</span><p style="margin-top:6px">${esc(i.summary)}</p>
      <div class="sub">${i.sources.map(s => `<a class="co" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title) || 'Source'}</a>`).join(' · ')}</div></div>`).join('') + '<p class="sub">Summaries come from web search results. Open the sources to confirm.</p>'
      : '<p class="sub">No recent news found for your top companies.</p>');
  };

  /* ---------- Animated AI Modes (replaces "Explain this chart") ---------- */
  A.mode = async b => {
    const wrap = b.closest('.ai-modes');
    const card = b.closest('.card');
    const res = card?.querySelector('[data-ai-exp]');
    if (!wrap || !card || !res) return;
    if (wrap.dataset.loading === '1') return;

    wrap.dataset.loading = '1';
    wrap.querySelectorAll('.ai-mode-btn').forEach(x => { x.disabled = true; x.classList.remove('on'); x.setAttribute('aria-selected', 'false'); });
    b.classList.add('on'); b.setAttribute('aria-selected', 'true');

    const kind = b.dataset.chart, mode = b.dataset.aiMode;
    res.hidden = false;
    res.innerHTML = skeleton();

    setLiveState(true);
    const bar = document.getElementById('ai-progress');
    if (bar) bar.classList.add('active');

    try {
      const r = await post('/explain-chart', {
        chart: kind,
        ai: $('#fa')?.classList.contains('on') ? 1 : 0,
        product: $('#fp')?.classList.contains('on') ? 1 : 0
      });
      const parts = [];
      if (mode === 'insight') {
        parts.push(`<b>💡 Insight</b><p class="ai-msg">${esc(r.explanation || 'No insight available.')}</p>`);
      } else if (mode === 'action') {
        parts.push(`<b>🚀 Next step</b><p class="ai-msg">${esc(r.action || 'No next step suggested.')}</p>`);
        if (r.explanation) parts.push(`<p class="sub" style="margin-top:6px">${esc(r.explanation)}</p>`);
      } else {
        parts.push(`<b>🔍 Deep dive</b><p class="ai-msg">${esc(r.explanation || '')}</p>`);
        if (r.action) parts.push(`<p class="ai-msg" style="margin-top:8px"><b>Try this:</b> ${esc(r.action)}</p>`);
      }
      res.innerHTML = parts.join('');
      animateOut(res);
      res.classList.remove('ai-glow');
      void res.offsetWidth;
      res.classList.add('ai-glow');
      setTimeout(() => res.classList.remove('ai-glow'), 1100);
    } catch (e) {
      res.innerHTML = errorCard(e && e.message ? e.message : 'Could not analyze this chart.');
      card.classList.add('ai-shake');
      setTimeout(() => card.classList.remove('ai-shake'), 450);
    } finally {
      wrap.dataset.loading = '0';
      wrap.querySelectorAll('.ai-mode-btn').forEach(x => { x.disabled = false; });
      setLiveState(false);
      if (bar) bar.classList.remove('active');
    }
  };

  /* ---------- People ---------- */
  A.search = async () => {
    const text = val('ai-in'); if (!text) return toast('Describe who you are looking for');
    const r = await post('/search', { query: text }), f = r.filters, pre = {};
    for (const k of ['q', 'band', 'domain', 'sort']) if (f[k]) pre[k] = f[k];
    if (f.since) pre.since = f.since; if (f.yoe_min) pre.yoe_min = f.yoe_min;
    for (const k of ['ai', 'product', 'has_email']) if (f[k]) pre[k] = 1;
    if (!Object.keys(pre).length) return toast("Couldn't turn that into filters. Try rephrasing.");
    LAST = { text, summary: r.summary }; go(pre, '#/people');
  };
  A.ex = b => { $('#ai-in').value = b.dataset.q; return A.search(); };
  A.reset = () => { LAST = null; go({}, '#/people'); };
  A.brief = async () => {
    const name = val('ai-in'); if (!name) return toast('Type a name first');
    const r = await post('/person-brief', { name });
    if (!r.person) return out('<p class="sub">No one found with that name.</p>');
    const p = r.person, b = r.brief;
    out(`<div class="ai-item">${plink(p)} ${who(p)} <span class="sub">· ${esc(p.band)} yrs</span></div><p class="ai-msg">${esc(b.summary)}</p>${b.talking_points.length ? '<b>Talking points</b>' + ul(b.talking_points) : ''}
      <p class="ai-msg"><b>Suggested ask:</b> ${esc(b.suggested_ask)}</p>${b.caution ? `<p class="sub">${esc(b.caution)}</p>` : ''}${r.others.length ? `<p class="sub">Other matches: ${r.others.map(x => esc(x)).join(', ')}</p>` : ''}`);
  };
  A.intro = async () => {
    const name = val('ai-in'), company = val('ai-in2'); if (!name || !company) return toast('Enter the contact and the company');
    const sn = myName(); if (!sn) return toast('Your name is needed to sign the message');
    const r = await post('/intro-request', { name, target_company: company, target_role: val('ai-in3'), sender: me(sn), tone: ls('ref_tone') || 'friendly' });
    out(msg(`To ${esc(r.person.name)}`, r.message) + '<p class="sub">Review before sending. The message does not assume this person knows anyone there.</p>');
  };
  A.occ = async () => {
    const name = val('ai-in'); if (!name) return toast('Type a name first');
    const sn = myName(); if (!sn) return toast('Your name is needed to sign the message');
    const r = await post('/occasion', { name, occasion: $('#ai-occ').value, note: val('ai-in2'), sender: me(sn) });
    out(msg(`To ${esc(r.person.name)}`, r.message));
  };
  A.call = async () => {
    const name = val('ai-in'), mode = $('#ai-mode').value, text = val('ai-in2');
    if (!name) return toast('Type a name first');
    if (!text) return toast(mode === 'prep' ? 'Describe your goal for the call' : 'Add a few notes first');
    const sn = mode === 'thanks' ? myName() : ls('ref_name');
    if (mode === 'thanks' && !sn) return toast('Your name is needed to sign the message');
    const r = await post('/call-notes', { name, mode, text, sender: me(sn) });
    out(r.mode === 'thanks' ? msg(`Thank-you to ${esc(r.person.name)}`, r.message)
      : `<div class="ai-item"><b>${esc(r.person.name)}</b> ${who(r.person)}</div>${r.agenda.length ? '<b>Agenda</b>' + ul(r.agenda) : ''}${r.questions.length ? '<b>Questions to ask</b>' + ul(r.questions) : ''}${r.avoid.length ? '<b>Avoid</b>' + ul(r.avoid) : ''}`);
  };

  /* ---------- Shortlist ---------- */
  A.prio = async () => {
    const r = await post('/prioritize', { role: val('ai-in') });
    out(r.people.length ? '<ol>' + r.people.map(p => `<li><b>${esc(p.name)}</b> ${who(p)}
      ${p.reason ? `<br>${esc(p.reason)}` : ''}${p.opener ? `<br><i>${esc(p.opener)}</i> ${copyBtn(p.opener)}` : ''}</li>`).join('') + '</ol>'
      : '<p class="sub">Your shortlist is empty. Star some people first.</p>');
  };
  A.sched = async () => {
    const r = await post('/outreach-plan', { role: val('ai-in'), per_day: +$('#ai-pd').value });
    out(r.days.length ? r.days.map(d => `<div class="ai-item"><b>Day ${d.day}</b><ul>${d.tasks.map(t => `<li><b>${esc(t.name)}</b> ${who(t)}<br>${esc(t.action)}</li>`).join('')}</ul></div>`).join('')
      : '<p class="sub">Your shortlist is empty. Star some people first.</p>');
  };
  A.camp = async () => {
    const role = val('ai-in'); if (!role) return toast('Enter the role you want');
    const sn = myName(); if (!sn) return toast('Your name is needed to sign the messages');
    const r = await post('/campaign', { role, count: +$('#ai-n').value, per_day: +$('#ai-pd').value, sender: me(sn), tone: ls('ref_tone') || 'friendly' });
    if (!r.days.length) return out('<p class="sub">No contacts found. Import your connections first.</p>');
    const task = t => `<div style="margin-top:8px">${plink(t)} ${who(t)}${t.starred ? '' : ' <span class="tag">not starred</span>'}${t.message ? `<div class="ai-msg">${esc(t.message)}</div>${copyBtn(t.message)}` : '<div class="sub">No draft came back for this person.</div>'}</div>`;
    out(`<p class="sub">${r.starred ? `${r.starred} from your shortlist` : 'No starred people, so the best-ranked contacts were used'}. Review every message before sending it yourself.</p>` +
      r.days.map(d => `<div class="ai-item"><b>Day ${d.day}</b>${d.tasks.map(task).join('')}</div>`).join(''));
  };

  /* ---------- Companies ---------- */
  A.cos = async () => {
    const goal = val('ai-in'); if (!goal) return toast('Describe your goal first');
    const r = await post('/company-advisor', { goal });
    out(r.companies.length ? `<div class="cos">${r.companies.map(c => `<a class="co-card" href="#/company/${encodeURIComponent(c.company)}"><b>${esc(c.company)}</b>
      <div class="sub">${c.n} people · ${c.senior} senior · ${c.ai} in AI${c.product ? ' · product company' : ''}</div><div>${esc(c.reason)}</div></a>`).join('')}</div>` : '<p class="sub">No companies found. Import your connections first.</p>');
  };
  A.cmp = async () => {
    const a = val('ai-in'), b = val('ai-in2'); if (!a || !b) return toast('Enter two company names');
    const r = await post('/compare-companies', { a, b, goal: val('ai-in3') });
    const col = (c, pts) => `<div class="ai-item"><a class="co" href="#/company/${encodeURIComponent(c.company)}">${esc(c.company)}</a><div class="sub">${c.n} people · ${c.senior} senior · ${c.ai} in AI · avg ${c.avg_yoe} yrs</div>${ul(pts)}</div>`;
    out(`<div class="ai-cols">${col(r.a, r.a_points)}${col(r.b, r.b_points)}</div><p><b>${esc(r.verdict)}</b></p><p>${esc(r.recommendation)}</p>`);
  };
  A.types = async () => {
    const r = await post('/company-types'), L = { startup: 'Startups', big_tech: 'Big tech', consulting_services: 'Consulting and services', finance: 'Finance', other: 'Other or unknown' };
    if (!r.companies.length) return out('<p class="sub">No companies found. Import your connections first.</p>');
    out(Object.keys(L).map(t => { const cs = r.companies.filter(c => c.type === t); return cs.length ? `<div class="ai-item"><b>${L[t]}</b> <span class="sub">(${cs.length})</span><div class="tags" style="margin-top:6px">${cs.map(c => `<a class="tag" href="#/company/${encodeURIComponent(c.company)}">${esc(c.company)} · ${c.n}</a>`).join('')}</div></div>` : ''; }).join('') +
      '<p class="sub">This is an AI opinion based on company names. Companies it does not recognise are listed under Other.</p>');
  };
  A.radar = async () => {
    const role = val('ai-in'); if (!role) return toast('Enter the role you want');
    const r = await post('/roles-radar', { role, company: val('ai-in2') });
    out(r.roles.length ? '<ul>' + r.roles.map(x => `<li><a class="co" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(x.title) || 'Opening'}</b></a> <span class="sub">at ${esc(x.company)}</span><br>${esc(x.why)}</li>`).join('') + '</ul>' +
      `<p class="sub">Searched: ${esc(r.searched.join(', '))}. Open each link to confirm the role is still open, then use your contacts there for a referral.</p>`
      : `<p class="sub">No matching openings found${r.searched.length ? ' at ' + esc(r.searched.join(', ')) : ''}. Try a broader role.</p>`);
  };

  /* ---------- Company page ---------- */
  A.plan = async () => {
    const company = $('.hero h1')?.textContent.trim(), r = await post('/company-plan', { company, role: val('ai-in') });
    out(`<p class="ai-msg">${esc(r.summary)}</p>${r.steps.length ? '<b>Steps</b>' + ul(r.steps) : ''}${r.contacts.length ? '<b>Contact first</b><ul>' + r.contacts.map(c => `<li><b>${esc(c.name)}</b> <span class="sub">${esc(c.position)}</span><br>${esc(c.reason)}</li>`).join('') + '</ul>' : ''}`);
  };
  A.prep = async () => {
    const company = $('.hero h1')?.textContent.trim(), role = val('ai-in'); if (!role) return toast('Enter the role first');
    const r = await post('/interview-prep', { company, role });
    out(`<p class="sub">${r.grounded ? 'Includes recent web context.' : 'General guidance only. Verify company details yourself.'}</p>${r.questions.length ? '<b>Likely questions</b>' + ul(r.questions) : ''}${r.topics.length ? '<b>Topics to study</b>' + ul(r.topics) : ''}${r.ask_them.length ? '<b>Questions to ask them</b>' + ul(r.ask_them) : ''}`);
  };

  /* ---------- Import ---------- */
  A.health = async () => {
    const r = await api('/messages/data-health'), s = r.stats;
    if (!s.total) return out('<p class="sub">No data imported yet. Import your Connections.csv first.</p>');
    const pc = n => Math.round(n / s.total * 100) + '%', chip = ([l, n]) => `<span class="tag">${l}: ${n} (${pc(n)})</span>`;
    out(`<div class="tags"><span class="tag">Connections: ${s.total}</span>${[['Missing company', s.no_company], ['Missing title', s.no_position], ['Missing email', s.no_email], ['Missing date', s.no_date], ['Estimated experience', s.estimated]].map(chip).join('')}</div>
      <p class="ai-msg">${esc(r.summary)}</p>${ul(r.tips)}`);
  };
  A.audit = async () => {
    const r = await api('/messages/tag-audit');
    if (!r.checked) return out('<p class="sub">No data to audit yet. Import your Connections.csv first.</p>');
    out(`<p class="ai-msg">${esc(r.summary)}</p><p class="sub">Checked ${r.checked} random people. This is an AI opinion, so review before trusting it.</p>${r.issues.length ? '<ul>' + r.issues.map(i => `<li><b>${esc(i.position)}</b> <span class="sub">${esc(i.company)}</span><br>${esc(i.problem)}</li>`).join('') + '</ul>' : '<p>No clear tagging mistakes found in this sample.</p>'}`);
  };

  /* ---------- Best ---------- */
  A.expand = async () => {
    const i = $('#br'), role = i?.value.trim(); if (!role) return toast('Enter a target role first');
    const r = await post('/expand-role', { role });
    i.value = r.keywords.join(' ');
    out(`<div class="ai-item">Searching with: <b>${esc(r.keywords.join(', '))}</b>${r.titles.length ? `<br><span class="sub">Related titles: ${esc(r.titles.join(', '))}</span>` : ''}<br><span class="sub">Press Find best to rank again.</span></div>`);
  };
  A.jd = async () => {
    const jd = val('ai-jd'); if (jd.length < 30) return toast('Paste a longer job description');
    const r = await post('/jd-match', { jd });
    if ($('#br') && r.keywords.length) $('#br').value = r.keywords.join(' ');
    if ($('#bt') && r.company) $('#bt').value = r.company;
    out(`<div class="ai-item"><b>${esc(r.role) || 'Role'}</b>${r.company ? ` at <b>${esc(r.company)}</b>` : ''}${r.skills.length ? `<br><span class="sub">Skills: ${esc(r.skills.join(', '))}</span>` : ''}</div>
      ${r.pitch ? `<p><b>How to position yourself:</b> ${esc(r.pitch)}</p>` : ''}
      ${r.people.length ? '<b>Best contacts for this job</b><ol>' + r.people.map(p => `<li>${plink(p)} ${who(p)} <span class="sub">· ${esc(p.band)} yrs · ${p.score} match</span></li>`).join('') + '</ol>' : '<p class="sub">No contacts found.</p>'}
      <p class="sub">The role and company fields below were filled in for you. Press Find best to rank with them.</p>`);
  };
  A.cover = async () => {
    const jd = val('ai-jd'), about = val('ai-about');
    if (jd.length < 30) return toast('Paste a longer job description');
    if (about.length < 20) return toast('Add a few facts about yourself');
    const sn = myName(); if (!sn) return toast('Your name is needed to sign the letter');
    localStorage.setItem('ref_about', about);
    const r = await post('/cover-letter', { jd, sender: { name: sn, about }, referrer: val('ai-ref') });
    out(msg('Cover letter', r.letter) + '<p class="sub">Check every claim against your real experience before sending.</p>');
  };
  A.resume = async () => {
    const jd = val('ai-jd'), bullets = val('ai-bul');
    if (jd.length < 30) return toast('Paste a longer job description');
    if (bullets.length < 20) return toast('Paste some resume bullets');
    const r = await post('/resume-tailor', { jd, bullets });
    out((r.rewrites.length ? r.rewrites.map(w => `<div class="ai-item"><div class="sub">Before: ${esc(w.original)}</div><div class="ai-msg"><b>${esc(w.improved)}</b></div>${w.note ? `<div class="sub">${esc(w.note)}</div>` : ''}${copyBtn(w.improved)}</div>`).join('') : '<p class="sub">No rewrites came back. Try more bullets.</p>') +
      (r.missing.length ? '<b>Requirements nothing in your bullets supports</b>' + ul(r.missing) : '') + '<p class="sub">Only use rewrites that are true for you.</p>');
  };
  A.career = async () => {
    const t = val('ai-in'); if (!t) return toast('Enter a target role first');
    const r = await post('/career-paths', { target: t });
    if (!r.matched) return out('<p class="sub">No senior people in your network have titles matching that role. Try a broader title.</p>');
    out(`<p class="ai-msg">${esc(r.summary)}</p>${r.steps.length ? '<b>Typical progression</b><ol>' + r.steps.map(x => `<li>${esc(x)}</li>`).join('') + '</ol>' : ''}
      <b>Titles held by ${r.matched} senior contacts</b><div class="tags">${r.top_titles.map(x => `<span class="tag">${esc(x.title)} · ${x.n}</span>`).join('')}</div>`);
  };
  A['best-draft'] = b => {
    const card = b.closest('.match'), id = +card.querySelector('[data-star]')?.dataset.star, name = card.querySelector('.pi b')?.textContent || 'this person';
    if (!id) return toast('Could not find this person');
    const tone = ls('ref_tone') || 'friendly';
    aiModal(`<h3>Message to ${esc(name)}</h3><div class="ai-form">
      <input id="dm-n" placeholder="Your name" value="${esc(ls('ref_name'))}"><input id="dm-t" placeholder="Role you want a referral for" value="${esc(target())}">
      <textarea id="dm-a" rows="2" placeholder="About you (facts only)">${esc(ls('ref_about'))}</textarea>
      <select id="dm-tone">${[['friendly', 'Friendly'], ['formal', 'Formal'], ['direct', 'Short and direct']].map(([v, l]) => `<option value="${v}" ${tone === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <button class="btn pri" data-ai="dm-go" data-id="${id}">Write message</button>
      <textarea id="dm-o" rows="7" placeholder="Your draft appears here"></textarea><button class="btn sm" data-ai="dm-copy" data-sync="1">Copy message</button></div>`);
  };
  A['dm-go'] = async b => {
    const f = { name: val('dm-n'), target: val('dm-t'), about: val('dm-a') }, tone = $('#dm-tone').value;
    if (!f.name || !f.target) return toast('Enter your name and the role you want');
    Object.entries(f).forEach(([k, v]) => localStorage.setItem('ref_' + k, v));
    localStorage.setItem('ref_tone', tone);
    const r = await post('/draft', { ids: [+b.dataset.id], sender: f, tone }), d = r.drafts[0];
    if (!d || !d.message) throw new Error('No draft came back. Try again.');
    const o = $('#dm-o'); if (o) o.value = d.message;
  };
  A['dm-copy'] = () => { const v = $('#dm-o')?.value || ''; v.trim() ? copy(v) : toast('Write a message first'); };

  /* ---------- Referrals ---------- */
  A.refine = async b => {
    const card = b.closest('.rf'), ta = card.querySelector('textarea'), ins = card.querySelector('[data-ai-ins]').value;
    if (!ta.value.trim()) return toast('Generate a draft first');
    const r = await post('/refine', { text: ta.value, instruction: ins });
    ta.value = r.message; ta.dispatchEvent(new Event('input'));
    const res = card.querySelector('[data-ai-res]'); if (res) res.hidden = true;
    toast('Message updated. Review before sending.');
  };
  A.check = async b => {
    const card = b.closest('.rf'), ta = card.querySelector('textarea'), res = card.querySelector('[data-ai-res]');
    if (!ta.value.trim()) return toast('Generate a draft first');
    const r = await post('/check', { text: ta.value, about: $('#ra')?.value || '' });
    if (res) { res.hidden = false; res.innerHTML = `<b>Quality: ${r.score}/100</b> · ${esc(r.verdict)}${ul(r.issues)}`; }
  };

  /* ============================================================
     EVENT DELEGATION
     ============================================================ */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ai]'); if (!b || b.disabled) return;
    const f = A[b.dataset.ai]; if (!f) return;
    if (b.dataset.sync) f(b); else busy(b, 'Thinking…', () => f(b));
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.isComposing) return;
    const a = e.target.dataset && e.target.dataset.aiEnter; if (!a) return;
    e.preventDefault(); $(`[data-ai="${a}"]`)?.click();
  });

  /* ============================================================
     PER-CARD HOOKS
     ============================================================ */
  const hookReferral = () => $$('.rf .acts').forEach(a => {
    if (a.querySelector('[data-ai-ins]')) return;
    a.insertAdjacentHTML('afterbegin', `<select class="ai-sel" data-ai-ins aria-label="How to improve this message"><option value="shorter">Make shorter</option><option value="formal">More formal</option><option value="friendly">More friendly</option><option value="followup">Write follow-up</option><option value="email">Write as email</option>
      <option value="hindi">Translate: Hindi</option><option value="spanish">Translate: Spanish</option><option value="french">Translate: French</option><option value="german">Translate: German</option></select>
      <button class="btn sm" data-ai="refine">✨ Improve</button><button class="btn sm" data-ai="check">Check draft</button>`);
    a.insertAdjacentHTML('afterend', '<div class="ai-item" data-ai-res hidden></div>');
  });

  const hookBest = () => {
    const bl = $('#bl'); if (!bl || bl.dataset.ai) return; bl.dataset.ai = '1';
    const add = () => $$('#bl .match > .acts').forEach(a => { if (!a.querySelector('[data-ai="best-draft"]')) a.insertAdjacentHTML('beforeend', '<button class="btn sm" data-ai="best-draft" data-sync="1">✨ Draft message</button>'); });
    new MutationObserver(add).observe(bl, { childList: true });
    add();
  };

  const CHARTS = { cb: 'bands', ca: 'ai_bands', cc: 'companies', cd: 'domains', cy: 'years' };
  const hookDash = () => Object.entries(CHARTS).forEach(([id, kind]) => {
    const card = $('#' + id)?.closest('.card');
    if (!card || card.querySelector('.ai-modes')) return;
    const sub = card.querySelector('.sub'); if (!sub) return;
    sub.insertAdjacentHTML('afterend', `
      <div class="ai-modes" data-chart="${kind}" role="tablist" aria-label="AI analysis modes">
        <button class="ai-mode-btn on" data-ai="mode" data-sync="1" data-ai-mode="insight" data-chart="${kind}" role="tab" aria-selected="true">💡 Insight</button>
        <button class="ai-mode-btn" data-ai="mode" data-sync="1" data-ai-mode="action" data-chart="${kind}" role="tab" aria-selected="false">🚀 Next step</button>
        <button class="ai-mode-btn" data-ai="mode" data-sync="1" data-ai-mode="full" data-chart="${kind}" role="tab" aria-selected="false">🔍 Deep dive</button>
      </div>
      <div class="ai-item ai-exp" data-ai-exp hidden></div>`);
  });

  /* ============================================================
     MOUNT — runs whenever #view re-renders
     ============================================================ */
  const NAMES = { 'Dashboard': 'dash', 'People': 'people', 'Shortlist': 'shortlist', 'Companies': 'companies', 'Import connections': 'import', 'Referral messages': 'referral', 'Best profiles': 'best' };
  const mount = () => {
    const v = view(); if (!v) return;
    const hero = [...v.children].find(c => c.classList.contains('hero')); if (!hero) return;
    const first = v.firstElementChild;
    const key = first && first.matches('a[href="#/companies"]') ? 'company' : NAMES[hero.querySelector('h1')?.textContent.trim()];
    if (key === 'referral') return hookReferral();
    if (!TOOLS[key]) return;
    if (!$('#aip')) {
      hero.insertAdjacentHTML('afterend', box(key));
      if (key === 'people' && LAST) {
        out(`<div class="ai-item">🔎 <b>${esc(LAST.text)}</b><br><span class="sub">${esc(LAST.summary || 'Filters applied.')}</span> <button class="btn sm" data-ai="reset" data-sync="1">Clear AI filters</button></div>`);
      }
      LAST = null;
    }
    if (key === 'best') hookBest();
    if (key === 'dash') hookDash();
  };
  new MutationObserver(mount).observe(view(), { childList: true });
  mount();
})();