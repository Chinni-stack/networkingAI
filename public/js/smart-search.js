// Smart search page (#/smart-search): find people by meaning. Uses pgvector when OPENAI_API_KEY is set, otherwise AI keyword expansion.
// Load after best.js and BEFORE ai-features.js. Reuses: $, $$, api, esc, toast, view, pages, TITLES, route (from app.js).
(() => {
  /* ================================================================
     HELPERS (unchanged signatures)
     ================================================================ */
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const post = (p, b) => api('/messages' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const get = p => api('/messages' + p);
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>';

  /* ================================================================
     ENHANCED STYLES
     ================================================================ */
  document.head.insertAdjacentHTML('beforeend', `<style>
    /* ===== Base (preserved) ===== */
    .ss-form{display:grid;gap:10px}
    .ss-form input{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:9px 12px;outline:0;width:100%;font:inherit;color:var(--tx)}
    .ss-form input:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .ss-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .ss-chip{border:1px solid var(--line);background:var(--surface);color:var(--tx);border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}
    .ss-list{padding-left:20px;display:grid;gap:12px;margin-top:10px}.ss-list li{min-width:0}
    .ss-bar{height:6px;margin-top:6px;max-width:220px}

    /* ===== Animations ===== */
    @keyframes ss-fade-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
    @keyframes ss-pop-in{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
    @keyframes ss-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
    @keyframes ss-spin{to{transform:rotate(360deg)}}
    @keyframes ss-ping{0%{box-shadow:0 0 0 0 currentColor}80%,100%{box-shadow:0 0 0 8px transparent}}
    @keyframes ss-slide-bar{from{width:0}}
    @keyframes ss-pulse{0%,100%{opacity:1}50%{opacity:.55}}

    /* ===== Enhanced search bar ===== */
    .ss-search-box{position:relative;display:flex;align-items:center;background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:0;transition:all .2s ease;overflow:hidden}
    .ss-search-box:focus-within{border-color:var(--pri);box-shadow:0 0 0 3px color-mix(in srgb,var(--pri) 22%,transparent)}
    .ss-search-icon{position:absolute;left:16px;color:var(--mut);pointer-events:none;transition:color .2s ease;z-index:1}
    .ss-search-box:focus-within .ss-search-icon{color:var(--pri)}
    .ss-search-box input{border:0;border-radius:0;padding:14px 120px 14px 46px;background:transparent;font-size:15px;font-weight:500;box-shadow:none !important;outline:0;width:100%}
    .ss-search-box input::placeholder{color:var(--mut);font-weight:400}
    .ss-search-clear{position:absolute;right:90px;width:28px;height:28px;border-radius:50%;border:0;background:var(--soft);color:var(--mut);cursor:pointer;display:none;place-items:center;transition:all .15s ease;z-index:1}
    .ss-search-clear:hover{background:var(--red);color:#fff}
    .ss-search-box.has-value .ss-search-clear{display:grid}
    .ss-search-btn{position:absolute;right:6px;padding:9px 16px;border-radius:8px;border:0;background:linear-gradient(135deg,var(--pri),var(--acc));color:#fff;font:inherit;font-weight:700;font-size:13px;cursor:pointer;transition:all .18s ease;display:inline-flex;align-items:center;gap:6px;z-index:1}
    .ss-search-btn:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-1px);box-shadow:0 4px 12px -4px color-mix(in srgb,var(--pri) 55%,transparent)}
    .ss-search-btn:active:not(:disabled){transform:translateY(0) scale(.97)}
    .ss-search-btn:disabled{opacity:.55;cursor:not-allowed}
    .ss-search-btn.spinning::before{content:'';width:12px;height:12px;border:2px solid currentColor;border-top-color:transparent;border-radius:50%;animation:ss-spin .8s linear infinite}

    /* ===== Suggestion chips ===== */
    .ss-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
    .ss-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface);color:var(--tx);border-radius:999px;padding:8px 14px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-align:left;transition:all .18s ease;position:relative;overflow:hidden}
    .ss-chip::before{content:'✨';font-size:12px;flex:none;opacity:.7}
    .ss-chip:hover{border-color:var(--pri);color:var(--pri);transform:translateY(-1px);box-shadow:0 4px 12px -6px color-mix(in srgb,var(--pri) 50%,transparent)}
    .ss-chip:active{transform:translateY(0) scale(.98)}
    .ss-chip::after{content:'';position:absolute;inset:0;background:linear-gradient(120deg,transparent 30%,color-mix(in srgb,var(--pri) 25%,transparent) 50%,transparent 70%);transform:translateX(-100%);transition:transform .6s ease}
    .ss-chip:hover::after{transform:translateX(100%)}

    /* ===== Status card ===== */
    .ss-status-card{display:flex;gap:14px;align-items:center;flex-wrap:wrap;padding:14px 18px;border-radius:12px;background:var(--surface);border:1px solid var(--line);margin-top:14px;transition:all .2s ease}
    .ss-status-card.vector{border-color:color-mix(in srgb,var(--green) 40%,var(--line));background:color-mix(in srgb,var(--green) 4%,var(--surface))}
    .ss-status-card.keyword{border-color:color-mix(in srgb,var(--gold) 40%,var(--line));background:color-mix(in srgb,var(--gold) 4%,var(--surface))}
    .ss-status-icon{width:40px;height:40px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:19px;background:var(--soft)}
    .ss-status-card.vector .ss-status-icon{background:color-mix(in srgb,var(--green) 15%,var(--soft))}
    .ss-status-card.keyword .ss-status-icon{background:color-mix(in srgb,var(--gold) 15%,var(--soft))}
    .ss-status-body{flex:1;min-width:200px}
    .ss-status-title{font-weight:700;font-size:14px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px}
    .ss-status-text{font-size:12.5px;color:var(--mut);line-height:1.5}
    .ss-status-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
    .ss-status-badge{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:999px;font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
    .ss-status-badge.vector{background:color-mix(in srgb,var(--green) 15%,transparent);color:var(--green)}
    .ss-status-badge.vector::before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 0 0 currentColor;animation:ss-ping 1.8s ease-out infinite}
    .ss-status-badge.keyword{background:color-mix(in srgb,var(--gold) 15%,transparent);color:var(--gold)}

    /* ===== Indexing progress ===== */
    .ss-index-progress{margin-top:12px;display:grid;gap:6px}
    .ss-index-bar{height:6px;background:var(--soft);border-radius:3px;overflow:hidden;position:relative}
    .ss-index-fill{height:100%;background:linear-gradient(90deg,var(--pri),var(--acc));border-radius:3px;transition:width .4s cubic-bezier(.2,.7,.3,1);position:relative;overflow:hidden}
    .ss-index-fill::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);background-size:200% 100%;animation:ss-shimmer 1.4s linear infinite}
    .ss-index-text{display:flex;justify-content:space-between;font-size:12px;color:var(--mut);font-weight:600}

    /* ===== Results header ===== */
    .ss-results-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:10px}
    .ss-results-title{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:17px;font-weight:700;margin:0}
    .ss-results-count{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;border-radius:999px;background:color-mix(in srgb,var(--pri) 14%,transparent);color:var(--pri);font-size:12px;font-weight:700}
    .ss-results-mode{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.03em}
    .ss-results-mode.vector{background:color-mix(in srgb,var(--green) 14%,transparent);color:var(--green)}
    .ss-results-mode.keyword{background:color-mix(in srgb,var(--gold) 14%,transparent);color:var(--gold)}
    .ss-results-time{font-size:11.5px;color:var(--mut);font-weight:600;white-space:nowrap}
    .ss-results-meta{font-size:13px;color:var(--mut);line-height:1.55;margin-bottom:10px}

    /* ===== Terms toggle ===== */
    .ss-terms-wrap{margin-bottom:12px}
    .ss-terms-head{display:flex;justify-content:space-between;align-items:center;gap:8px;cursor:pointer;user-select:none;padding:6px 10px;border-radius:8px;transition:background .15s ease;font-size:12.5px;font-weight:600;color:var(--mut)}
    .ss-terms-head:hover{background:var(--soft);color:var(--tx)}
    .ss-terms-toggle{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;font-weight:700;color:var(--pri)}
    .ss-terms-toggle svg{transition:transform .2s ease;width:12px;height:12px}
    .ss-terms-wrap.collapsed .ss-terms-toggle svg{transform:rotate(-90deg)}
    .ss-terms-body{display:flex;flex-wrap:wrap;gap:6px;padding:0 10px;max-height:200px;overflow:hidden;transition:max-height .3s ease,opacity .2s ease,padding .2s ease;opacity:1}
    .ss-terms-wrap.collapsed .ss-terms-body{max-height:0;opacity:0;padding-top:0;padding-bottom:0}
    .ss-term{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:999px;background:var(--soft);color:var(--tx);font-size:11.5px;font-weight:600;cursor:pointer;border:1px solid transparent;transition:all .15s ease}
    .ss-term:hover{border-color:var(--pri);color:var(--pri);transform:translateY(-1px)}
    .ss-term.copied{background:var(--green);color:#fff;border-color:var(--green)}

    /* ===== Enhanced person cards ===== */
    .ss-list{list-style:none;padding:0;display:grid;gap:10px;margin-top:12px}
    .ss-person{display:grid;grid-template-columns:auto 1fr auto;gap:12px;padding:14px;background:var(--soft);border-radius:12px;border-left:3px solid var(--pri);transition:all .2s cubic-bezier(.2,.7,.3,1);animation:ss-pop-in .42s cubic-bezier(.34,1.56,.64,1) both;align-items:start}
    .ss-person:nth-child(1){animation-delay:0s}
    .ss-person:nth-child(2){animation-delay:.06s}
    .ss-person:nth-child(3){animation-delay:.12s}
    .ss-person:nth-child(4){animation-delay:.18s}
    .ss-person:nth-child(5){animation-delay:.24s}
    .ss-person:nth-child(6){animation-delay:.30s}
    .ss-person:nth-child(7){animation-delay:.36s}
    .ss-person:nth-child(8){animation-delay:.42s}
    .ss-person:hover{transform:translateX(3px);box-shadow:0 6px 18px -6px color-mix(in srgb,var(--pri) 40%,transparent);border-left-color:var(--acc)}
    .ss-av{width:44px;height:44px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:700;font-size:15px;color:#fff;background:linear-gradient(135deg,hsl(var(--hue,210) 70% 55%),hsl(calc(var(--hue,210) + 40) 65% 42%));box-shadow:0 2px 8px -2px rgba(0,0,0,.3);letter-spacing:-.02em}
    .ss-person-body{min-width:0}
    .ss-person-name{font-weight:700;font-size:14.5px;color:var(--tx);display:block;margin-bottom:2px}
    .ss-person-name a{color:var(--tx);text-decoration:none}
    .ss-person-name a:hover{color:var(--pri);text-decoration:underline}
    .ss-person-role{font-size:12.5px;color:var(--mut);display:block;margin-bottom:8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .ss-relevance{display:flex;align-items:center;gap:8px;margin-bottom:8px}
    .ss-relevance-bar{flex:1;height:6px;background:color-mix(in srgb,var(--soft) 40%,var(--line));border-radius:3px;overflow:hidden;position:relative;max-width:200px}
    .ss-relevance-fill{height:100%;border-radius:3px;background:linear-gradient(90deg,var(--pri),var(--acc));animation:ss-slide-bar .8s cubic-bezier(.2,.7,.3,1) both}
    .ss-relevance-fill.high{background:linear-gradient(90deg,var(--green),#16a34a)}
    .ss-relevance-fill.medium{background:linear-gradient(90deg,var(--pri),var(--acc))}
    .ss-relevance-fill.low{background:linear-gradient(90deg,var(--gold),#d97706)}
    .ss-relevance-text{font-size:11.5px;font-weight:700;color:var(--mut);white-space:nowrap;font-variant-numeric:tabular-nums}
    .ss-person-tags{display:flex;gap:5px;flex-wrap:wrap;margin-bottom:8px}
    .ss-person-tags .tag{font-size:11px;padding:2px 8px}
    .ss-person-actions{display:flex;gap:6px;flex-wrap:wrap}
    .ss-person-actions .btn{padding:5px 11px;font-size:12px;border-radius:999px;transition:all .18s ease}
    .ss-person-actions .btn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 3px 10px -4px color-mix(in srgb,var(--pri) 40%,transparent)}
    .ss-person-actions .btn.tracked{background:color-mix(in srgb,var(--green) 15%,transparent);border-color:var(--green);color:var(--green);pointer-events:none}

    /* ===== Skeleton ===== */
    .ss-skel-person{display:grid;grid-template-columns:44px 1fr;gap:12px;padding:14px;background:var(--soft);border-radius:12px;margin-bottom:10px}
    .ss-skel-av{width:44px;height:44px;border-radius:50%;background:linear-gradient(90deg,var(--soft) 25%,color-mix(in srgb,var(--soft) 65%,var(--pri) 18%) 50%,var(--soft) 75%);background-size:200% 100%;animation:ss-shimmer 1.4s linear infinite}
    .ss-skel-line{height:11px;border-radius:5px;background:linear-gradient(90deg,var(--soft) 25%,color-mix(in srgb,var(--soft) 65%,var(--pri) 18%) 50%,var(--soft) 75%);background-size:200% 100%;animation:ss-shimmer 1.4s linear infinite;margin-bottom:6px}
    .ss-skel-line.w60{width:60%}
    .ss-skel-line.w80{width:80%}
    .ss-skel-line.w40{width:40%}
    .ss-skel-bar{height:6px;width:60%;max-width:200px;border-radius:3px;background:linear-gradient(90deg,var(--soft) 25%,color-mix(in srgb,var(--soft) 65%,var(--pri) 18%) 50%,var(--soft) 75%);background-size:200% 100%;animation:ss-shimmer 1.4s linear infinite;margin:8px 0}

    /* ===== Empty / error states ===== */
    .ss-empty{text-align:center;padding:48px 20px;background:var(--soft);border:1px dashed var(--line);border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:10px;margin-top:12px}
    .ss-empty-icon{font-size:38px;opacity:.75}
    .ss-empty h3{font-size:15px;margin:0;color:var(--tx)}
    .ss-empty p{margin:0;color:var(--mut);font-size:13px;max-width:340px}
    .ss-empty.error{border-color:var(--red);background:color-mix(in srgb,var(--red) 5%,var(--soft))}

    /* ===== Responsive ===== */
    @media(max-width: 700px) {
      .ss-search-box input{font-size:16px;padding-right:100px} /* 16px prevents iOS zoom */
      .ss-search-btn{padding:8px 12px;font-size:12px}
      .ss-search-clear{right:70px}
      .ss-person{grid-template-columns:1fr;gap:10px}
      .ss-av{width:38px;height:38px;font-size:13px}
      .ss-person-name{font-size:13.5px}
      .ss-person-role{font-size:12px;white-space:normal}
      .ss-person-actions{width:100%}
      .ss-person-actions .btn{flex:1;justify-content:center}
      .ss-results-head{flex-direction:column;align-items:stretch}
      .ss-results-title{font-size:15px}
      .ss-status-card{padding:12px 14px;flex-direction:column;align-items:flex-start;text-align:left}
      .ss-status-icon{width:34px;height:34px;font-size:16px}
      .ss-chip{font-size:12px;padding:7px 11px}
    }
    @media(max-width: 420px) {
      .ss-search-box input{padding:12px 90px 12px 40px;font-size:15px}
      .ss-search-btn{padding:7px 10px;font-size:11.5px}
      .ss-search-icon{left:12px;width:16px;height:16px}
    }

    /* ===== Reduced motion ===== */
    @media(prefers-reduced-motion: reduce) {
      .ss-person, .ss-skel-av, .ss-skel-line, .ss-skel-bar, .ss-index-fill::after, .ss-status-badge.vector::before, .ss-chip::after, .ss-search-btn.spinning::before, .ss-relevance-fill { animation: none !important; }
      .ss-person, .ss-chip, .ss-search-box, .ss-term, .ss-person-actions .btn { transition: none !important; }
    }
  </style>`);

  /* ================================================================
     NAV INJECTION (unchanged)
     ================================================================ */
  for (const sel of ['#nav', '#tabs']) {
    const h = $(sel);
    if (h) h.insertAdjacentHTML('beforeend', `<a href="#/smart-search" data-nav="smart-search">${ICON}<span>Smart search</span></a>`);
  }
  TITLES['smart-search'] = 'Smart search';

  /* ================================================================
     CONSTANTS
     ================================================================ */
  const IDEAS = [
    'people who work on LLM products',
    'hiring managers for data roles',
    'founders of early stage startups',
    'senior engineers in cloud and DevOps'
  ];

  /* ================================================================
     HELPERS
     ================================================================ */
  const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
  const hueOf = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 200 + (h % 100); };

  const relevanceClass = score => score >= 75 ? 'high' : score >= 50 ? 'medium' : 'low';
  const relevanceLabel = score => score >= 75 ? 'Great match' : score >= 50 ? 'Good match' : 'Partial match';

  /* ================================================================
     PERSON CARD
     ================================================================ */
  const person = (p, query) => `
    <li class="ss-person" style="--hue:${hueOf(p.name || '')}">
      <span class="ss-av">${esc(initials(p.name))}</span>
      <div class="ss-person-body">
        <span class="ss-person-name">
          ${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>` : esc(p.name)}
        </span>
        <span class="ss-person-role">${esc(p.position) || '-'} at ${esc(p.company) || '-'}</span>
        <div class="ss-relevance" title="Relevance ${p.score}% — ${relevanceLabel(p.score)}">
          <div class="ss-relevance-bar">
            <div class="ss-relevance-fill ${relevanceClass(p.score)}" style="width:${p.score}%"></div>
          </div>
          <span class="ss-relevance-text">${p.score}%</span>
        </div>
        <div class="ss-person-tags">
          ${p.band ? `<span class="tag">${esc(p.band)} yrs</span>` : ''}
          ${p.company ? `<span class="tag">${esc(p.company)}</span>` : ''}
        </div>
        <div class="ss-person-actions">
          <button class="btn sm" data-pdraft data-id="${p.id}" data-name="${esc(p.name)}" data-role="${esc(ls('resume_role') || query)}">✨ Draft referral message</button>
          <button class="btn sm" data-ptrack data-id="${p.id}" data-role="${esc(ls('resume_role') || '')}">➕ Track</button>
        </div>
      </div>
    </li>`;

  /* ================================================================
     SKELETON
     ================================================================ */
  const skeletonResults = () => `
    <div class="card" style="margin-top:14px">
      <div class="ss-skel-line w40" style="height:16px;margin-bottom:10px"></div>
      <div class="ss-skel-line w60"></div>
      ${Array.from({ length: 4 }, () => `
        <div class="ss-skel-person">
          <div class="ss-skel-av"></div>
          <div>
            <div class="ss-skel-line w60"></div>
            <div class="ss-skel-line w80"></div>
            <div class="ss-skel-bar"></div>
          </div>
        </div>
      `).join('')}
    </div>`;

  /* ================================================================
     RENDER: STATUS CARD
     ================================================================ */
  const renderStatus = st => {
    const el = $('#ss-status-card');
    if (!el) return;
    if (!st) {
      el.className = 'ss-status-card';
      el.innerHTML = `
        <div class="ss-status-icon">⏳</div>
        <div class="ss-status-body">
          <div class="ss-status-title">Checking search mode…</div>
        </div>`;
      return;
    }
    if (st.vector_ready) {
      const left = Math.max(0, st.total - st.indexed);
      const pct = st.total ? Math.round((st.indexed / st.total) * 100) : 100;
      el.className = 'ss-status-card vector';
      el.innerHTML = `
        <div class="ss-status-icon">🚀</div>
        <div class="ss-status-body">
          <div class="ss-status-title">
            Vector search active
            <span class="ss-status-badge vector">live</span>
          </div>
          <div class="ss-status-text">
            ${left ? `${st.indexed.toLocaleString()} of ${st.total.toLocaleString()} people indexed — meaning-based search is on for indexed rows.` : `All ${st.total.toLocaleString()} people are indexed. Meaning-based search is on.`}
          </div>
          ${left ? `
            <div class="ss-index-progress">
              <div class="ss-index-bar"><div class="ss-index-fill" style="width:${pct}%"></div></div>
              <div class="ss-index-text"><span>${st.indexed.toLocaleString()} / ${st.total.toLocaleString()}</span><span>${pct}%</span></div>
            </div>` : ''}
          <div class="ss-status-actions">
            ${left ? `<button class="btn sm pri" id="ss-index">Index remaining</button>` : ''}
            <button class="btn sm" id="ss-reindex">Re-index everything</button>
          </div>
        </div>`;
    } else if (!st.vector_configured) {
      el.className = 'ss-status-card keyword';
      el.innerHTML = `
        <div class="ss-status-icon">🔤</div>
        <div class="ss-status-body">
          <div class="ss-status-title">
            Keyword mode
            <span class="ss-status-badge keyword">AI expansion</span>
          </div>
          <div class="ss-status-text">
            AI expands your words into related job titles and fields. To turn on meaning-based vector search, set <code>OPENAI_API_KEY</code> on the server and enable <code>pgvector</code> in Postgres.
          </div>
        </div>`;
    } else {
      el.className = 'ss-status-card keyword';
      el.innerHTML = `
        <div class="ss-status-icon">⚠️</div>
        <div class="ss-status-body">
          <div class="ss-status-title">
            Vector search unavailable
            <span class="ss-status-badge keyword">keyword fallback</span>
          </div>
          <div class="ss-status-text">
            Vector search is configured but <code>pgvector</code> is not available on this database, so keyword mode is used.
            ${st.error ? `<br><span style="color:var(--red)">${esc(st.error)}</span>` : ''}
          </div>
        </div>`;
    }
  };

  /* ================================================================
     PAGE: SMART SEARCH
     ================================================================ */
  pages['smart-search'] = async () => {
    view().innerHTML = `
      <div id="ss-root">
        <div class="hero">
          <div>
            <h1>Smart search</h1>
            <p class="sub">Describe the people you want in your own words. Results are ranked by meaning, not just exact words.</p>
          </div>
        </div>

        <div class="card">
          <div class="ss-search-box" id="ss-search-box">
            <span class="ss-search-icon">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7"/>
                <path d="M21 21l-4.3-4.3"/>
              </svg>
            </span>
            <input id="ss-q" maxlength="300" placeholder="e.g. people who work on LLM products" autocomplete="off" spellcheck="false">
            <button type="button" class="ss-search-clear" id="ss-clear" aria-label="Clear search" title="Clear">✕</button>
            <button type="button" class="ss-search-btn" id="ss-go">
              <span>Search</span>
            </button>
          </div>
          <div class="ss-chips" id="ss-chips">
            ${IDEAS.map(t => `<button class="ss-chip" data-idea="${esc(t)}">${esc(t)}</button>`).join('')}
          </div>
        </div>

        <div id="ss-status-card" class="ss-status-card">
          <div class="ss-status-icon">⏳</div>
          <div class="ss-status-body">
            <div class="ss-status-title">Checking search mode…</div>
          </div>
        </div>

        <div id="ss-out"></div>
      </div>`;

    const root = $('#ss-root');
    let st = null, indexing = false;

    const qEl = $('#ss-q'), searchBox = $('#ss-search-box'), goBtn = $('#ss-go'), clearBtn = $('#ss-clear');

    /* ================================================================
       STATUS HANDLERS
       ================================================================ */
    const loadStatus = async () => {
      try {
        st = await get('/smart-search/status');
      } catch (e) {
        st = null;
        renderStatus(null);
        const card = $('#ss-status-card');
        if (card) {
          card.innerHTML = `
            <div class="ss-status-icon">⚠️</div>
            <div class="ss-status-body">
              <div class="ss-status-title">Could not check search mode</div>
              <div class="ss-status-text">${esc(e.message || 'Please refresh the page.')}</div>
            </div>`;
        }
        return;
      }
      renderStatus(st);
    };

    const runIndex = async full => {
      if (indexing) return;
      indexing = true;

      const card = $('#ss-status-card');
      const origHtml = card ? card.innerHTML : '';

      if (card) {
        card.className = 'ss-status-card vector';
        card.innerHTML = `
          <div class="ss-status-icon">⚙️</div>
          <div class="ss-status-body">
            <div class="ss-status-title">Indexing your network…</div>
            <div class="ss-status-text" id="ss-index-text">Starting…</div>
            <div class="ss-index-progress">
              <div class="ss-index-bar"><div class="ss-index-fill" id="ss-index-fill" style="width:0%"></div></div>
              <div class="ss-index-text" id="ss-index-progress-text"><span>Preparing</span><span>0%</span></div>
            </div>
          </div>`;
      }

      let first = true;
      try {
        for (let guard = 0; guard < 200; guard++) {
          const r = await post('/smart-search/index', { full: full && first });
          first = false;

          const pct = r.total ? Math.round((r.indexed / r.total) * 100) : 100;
          const fillEl = $('#ss-index-fill');
          const textEl = $('#ss-index-text');
          const progEl = $('#ss-index-progress-text');
          if (fillEl) fillEl.style.width = pct + '%';
          if (textEl) textEl.textContent = `Indexed ${r.indexed.toLocaleString()} of ${r.total.toLocaleString()} people…`;
          if (progEl) progEl.innerHTML = `<span>${r.indexed.toLocaleString()} / ${r.total.toLocaleString()}</span><span>${pct}%</span>`;

          if (r.remaining <= 0 || r.processed === 0) break;
        }
        toast('Index is up to date', 'success');
      } catch (x) {
        toast(x.message || 'Indexing failed', 'error');
        if (card) card.innerHTML = origHtml;
      }
      indexing = false;
      await loadStatus();
    };

    /* ================================================================
       SEARCH
       ================================================================ */
    const search = async text => {
      text = (text || '').trim();
      if (!text) {
        toast('Describe the people you are looking for', 'error');
        qEl.focus();
        return;
      }

      qEl.value = text;
      updateClearBtn();

      const html = goBtn.innerHTML;
      goBtn.disabled = true;
      goBtn.classList.add('spinning');
      goBtn.innerHTML = '<span>Searching…</span>';

      $('#ss-out').innerHTML = skeletonResults();

      const startTime = performance.now();

      try {
        const r = await post('/smart-search', { query: text });
        const elapsed = Math.round(performance.now() - startTime);

        const modeBadge = r.mode === 'vector'
          ? `<span class="ss-results-mode vector">⚡ Vector</span>`
          : `<span class="ss-results-mode keyword">🔤 Keyword</span>`;

        const termsCollapsed = (r.terms?.length || 0) > 8;

        const termsHtml = r.terms && r.terms.length
          ? `<div class="ss-terms-wrap${termsCollapsed ? ' collapsed' : ''}" id="ss-terms">
              <div class="ss-terms-head" id="ss-terms-toggle">
                <span>Search terms (${r.terms.length})</span>
                <span class="ss-terms-toggle">
                  Show
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
                </span>
              </div>
              <div class="ss-terms-body">
                ${r.terms.map(t => `<button type="button" class="ss-term" data-term="${esc(t)}" title="Click to copy">${esc(t)}</button>`).join('')}
              </div>
            </div>`
          : '';

        const resultsHtml = r.people && r.people.length
          ? `<ul class="ss-list">${r.people.map(p => person(p, text)).join('')}</ul>`
          : `<div class="ss-empty">
              <div class="ss-empty-icon">🔍</div>
              <h3>No matches found</h3>
              <p>Try describing the role, field or seniority differently — for example “senior ML engineers at fintechs”.</p>
            </div>`;

        $('#ss-out').innerHTML = `
          <div class="card" style="margin-top:14px">
            <div class="ss-results-head">
              <h3 class="ss-results-title">
                ${r.people.length} result${r.people.length === 1 ? '' : 's'}
                ${r.people.length ? `<span class="ss-results-count">🎯 ${r.people.length}</span>` : ''}
                ${modeBadge}
              </h3>
              <span class="ss-results-time">⏱ ${elapsed}ms</span>
            </div>
            <div class="ss-results-meta">
              ${r.mode === 'vector' ? 'Ranked by meaning (vector search).' : 'Ranked by AI keyword expansion.'}
              ${r.explanation ? ` ${esc(r.explanation)}` : ''}
            </div>
            ${termsHtml}
            ${r.note ? `<div class="ss-results-meta" style="margin-top:-4px;font-style:italic">ℹ️ ${esc(r.note)}</div>` : ''}
            ${resultsHtml}
          </div>`;

        /* Wire term toggle */
        const termsWrap = $('#ss-terms');
        const termsToggle = $('#ss-terms-toggle');
        if (termsWrap && termsToggle) {
          termsToggle.onclick = () => termsWrap.classList.toggle('collapsed');
        }
      } catch (x) {
        $('#ss-out').innerHTML = `
          <div class="card" style="margin-top:14px">
            <div class="ss-empty error">
              <div class="ss-empty-icon">⚠️</div>
              <h3>Search failed</h3>
              <p>${esc(x.message || 'Please try again.')}</p>
              <button class="btn pri" onclick="document.getElementById('ss-go').click()">Try again</button>
            </div>
          </div>`;
        toast(x.message || 'Search failed', 'error');
      } finally {
        if (goBtn.isConnected) {
          goBtn.disabled = false;
          goBtn.classList.remove('spinning');
          goBtn.innerHTML = html;
        }
      }
    };

    /* ================================================================
       CLEAR BUTTON STATE
       ================================================================ */
    const updateClearBtn = () => {
      if (!searchBox || !qEl) return;
      searchBox.classList.toggle('has-value', qEl.value.length > 0);
    };
    if (qEl) {
      qEl.addEventListener('input', updateClearBtn);
      qEl.addEventListener('keydown', e => {
        if (e.key === 'Enter' && !e.isComposing) {
          e.preventDefault();
          search(e.target.value);
        }
      });
      updateClearBtn();
    }
    if (clearBtn) clearBtn.onclick = () => {
      qEl.value = '';
      updateClearBtn();
      qEl.focus();
    };
    if (goBtn) goBtn.onclick = () => search(qEl.value);

    /* ================================================================
       EVENT DELEGATION
       ================================================================ */
    root.addEventListener('click', async e => {
      /* Suggestion chip */
      const idea = e.target.closest('[data-idea]');
      if (idea) { search(idea.dataset.idea); return; }

      /* Index button */
      if (e.target.closest('#ss-index')) { runIndex(false); return; }

      /* Re-index button */
      if (e.target.closest('#ss-reindex')) {
        if (window.confirm('Rebuild the index for all connections? This calls the embedding service again.')) {
          runIndex(true);
        }
        return;
      }

      /* Draft button */
      const d = e.target.closest('[data-pdraft]');
      if (d) {
        if (!window.AI_OPEN_DRAFT) return toast('The draft tool did not load. Refresh the page.', 'error');
        return window.AI_OPEN_DRAFT(+d.dataset.id, d.dataset.name, d.dataset.role, ls('pro_about'));
      }

      /* Track button */
      const t = e.target.closest('[data-ptrack]');
      if (t) {
        t.disabled = true;
        const orig = t.textContent;
        t.textContent = 'Adding…';
        try {
          const r = await post('/followups', { connection_id: +t.dataset.id, role: t.dataset.role, status: 'planned', today: today() });
          toast(r.already ? 'Already in your tracker' : 'Added to Follow-ups', 'success');
          t.textContent = '✓ Tracked';
          t.classList.add('tracked');
        } catch (x) {
          toast(x.message || 'Could not add to Follow-ups', 'error');
          t.disabled = false;
          t.textContent = orig;
        }
        return;
      }

      /* Copy term */
      const term = e.target.closest('[data-term]');
      if (term) {
        try {
          await navigator.clipboard.writeText(term.dataset.term || '');
          const orig = term.textContent;
          term.classList.add('copied');
          term.textContent = '✓ Copied';
          setTimeout(() => {
            if (!term.isConnected) return;
            term.classList.remove('copied');
            term.textContent = orig;
          }, 1200);
          toast('Copied', 'success');
        } catch {
          toast('Could not copy', 'error');
        }
        return;
      }
    });

    /* Keyboard shortcut: '/' to focus search */
    const keyHandler = e => {
      const active = document.activeElement;
      const inInput = active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName);
      if (e.key === '/' && !inInput && qEl && qEl.closest('#view')) {
        e.preventDefault();
        qEl.focus();
        qEl.select();
      } else if (e.key === 'Escape' && active === qEl) {
        qEl.blur();
      }
    };
    document.addEventListener('keydown', keyHandler);
    window._ssKeyHandler = keyHandler;

    /* ================================================================
       INIT
       ================================================================ */
    await loadStatus();

    /* Focus search on desktop */
    if (qEl && window.innerWidth > 700) {
      setTimeout(() => { try { qEl.focus({ preventScroll: true }); } catch {} }, 150);
    }

    /* Cleanup on nav away */
    const origHash = () => {
      if (!location.hash.startsWith('#/smart-search')) {
        if (window._ssKeyHandler) {
          document.removeEventListener('keydown', window._ssKeyHandler);
          window._ssKeyHandler = null;
        }
        window.removeEventListener('hashchange', origHash);
      }
    };
    window.addEventListener('hashchange', origHash);
  };

  if (location.hash.startsWith('#/smart-search')) route();
})();