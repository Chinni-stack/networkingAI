// Resume page. Load after best.js and BEFORE ai-features.js. Reuses: $, $$, api, esc, I, toast, view, pages, TITLES, route (from app.js).
// PDF and DOCX files are read in the browser with pdf.js and mammoth, loaded from a CDN only when needed (no npm packages).
(() => {
  /* ================================================================
     HELPERS (unchanged signatures)
     ================================================================ */
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const sv = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8M8 9h2"/></svg>';
  const UPLOAD = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/></svg>';
  const uploadIcon = () => (typeof I !== 'undefined' && I && I.upload) || UPLOAD;

  /* ================================================================
     ENHANCED STYLES
     ================================================================ */
  document.head.insertAdjacentHTML('beforeend', `<style>
    /* ===== Original styles (preserved) ===== */
    .rs-form{display:grid;gap:10px}
    .rs-form input,.rs-form textarea{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:9px 12px;outline:0;width:100%;font:inherit;color:var(--tx);resize:vertical;transition:border-color .18s ease,box-shadow .18s ease}
    .rs-form input:focus,.rs-form textarea:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .rs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin-top:14px}
    .rs-score{font-size:46px;font-weight:700;line-height:1}
    .rs-row{display:grid;gap:4px;margin-top:10px}.rs-row .top{display:flex;justify-content:space-between;gap:8px;font-weight:600;font-size:13px}
    .rs-list{padding-left:20px;display:grid;gap:10px;margin-top:8px}.rs-list li{min-width:0}
    .rs-card{margin-top:14px}.rs-card h3{margin-bottom:6px}

    /* ===== NEW: Animations ===== */
    @keyframes rs-fade-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
    @keyframes rs-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
    @keyframes rs-pulse{0%,100%{opacity:1}50%{opacity:.55}}
    @keyframes rs-spin{to{transform:rotate(360deg)}}
    @keyframes rs-pop{0%{transform:scale(.85);opacity:0}100%{transform:scale(1);opacity:1}}
    @keyframes rs-draw{from{width:0}}

    /* ===== NEW: Staggered entrance ===== */
    .rs-stagger > *{animation:rs-fade-up .42s cubic-bezier(.2,.7,.3,1) both}
    .rs-stagger > *:nth-child(1){animation-delay:0s}
    .rs-stagger > *:nth-child(2){animation-delay:.06s}
    .rs-stagger > *:nth-child(3){animation-delay:.12s}
    .rs-stagger > *:nth-child(4){animation-delay:.18s}
    .rs-stagger > *:nth-child(5){animation-delay:.24s}
    .rs-stagger > *:nth-child(6){animation-delay:.30s}
    .rs-stagger > *:nth-child(7){animation-delay:.36s}

    /* ===== NEW: Skeleton ===== */
    .rs-skel{background:linear-gradient(90deg,var(--soft) 25%,color-mix(in srgb,var(--soft) 65%,var(--pri) 18%) 50%,var(--soft) 75%);background-size:200% 100%;animation:rs-shimmer 1.4s linear infinite;border-radius:8px}
    .rs-skel-line{height:12px;margin-bottom:8px}
    .rs-skel-line.w60{width:60%}
    .rs-skel-line.w80{width:80%}
    .rs-skel-line.w40{width:40%}
    .rs-skel-big{height:56px;width:140px;border-radius:10px;margin-bottom:14px}
    .rs-skel-card{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:18px}
    .rs-skel-row{height:10px;border-radius:5px;margin-bottom:6px}
    .rs-skel-chart{height:8px;border-radius:4px;margin-bottom:10px}
    .rs-skel-person{height:56px;border-radius:8px;margin-bottom:8px}

    /* ===== NEW: Progress bar ===== */
    .rs-prog{height:3px;background:var(--soft);border-radius:2px;overflow:hidden;position:relative;margin-top:10px}
    .rs-prog::after{content:'';position:absolute;inset:0;width:40%;background:linear-gradient(90deg,var(--pri),var(--acc),var(--pri));background-size:200% 100%;animation:rs-prog-slide 1.3s linear infinite}
    @keyframes rs-prog-slide{0%{transform:translateX(-100%);background-position:200% 0}100%{transform:translateX(350%);background-position:-200% 0}}
    .rs-prog.hidden{display:none}

    /* ===== NEW: Enhanced drop zone ===== */
    .rs-drop{position:relative;overflow:hidden;transition:border-color .2s ease,background .2s ease,transform .15s ease}
    .rs-drop:hover{border-color:var(--pri);background:color-mix(in srgb,var(--pri) 5%,var(--surface))}
    .rs-drop.over{border-color:var(--pri);background:color-mix(in srgb,var(--pri) 8%,var(--surface));transform:scale(1.01);box-shadow:0 0 0 3px color-mix(in srgb,var(--pri) 25%,transparent)}
    .rs-drop svg{width:40px;height:40px;color:var(--pri);margin-bottom:8px}
    .rs-drop.busy{pointer-events:none;opacity:.7}
    .rs-drop.busy::after{content:'';position:absolute;inset:0;background:color-mix(in srgb,var(--surface) 70%,transparent)}
    .rs-drop-spinner{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:28px;height:28px;border:3px solid var(--soft);border-top-color:var(--pri);border-radius:50%;animation:rs-spin .8s linear infinite;display:none;z-index:2}
    .rs-drop.busy .rs-drop-spinner{display:block}

    /* ===== NEW: Word count bar ===== */
    .rs-count{display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--mut);margin-top:-4px;padding:0 2px}
    .rs-count strong{color:var(--tx);font-weight:600}
    .rs-count.low strong{color:var(--gold)}
    .rs-count.ok strong{color:var(--green)}
    .rs-count-bar{flex:1;height:3px;background:var(--soft);border-radius:2px;overflow:hidden;margin:0 8px;max-width:120px}
    .rs-count-fill{height:100%;background:var(--pri);border-radius:2px;transition:width .3s ease,background .2s ease}
    .rs-count.ok .rs-count-fill{background:var(--green)}
    .rs-count.low .rs-count-fill{background:var(--gold)}

    /* ===== NEW: Score display ===== */
    .rs-score-wrap{position:relative;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
    .rs-score{font-size:56px;font-weight:800;line-height:1;letter-spacing:-.02em;font-variant-numeric:tabular-nums;transition:color .4s ease}
    .rs-score-unit{font-size:15px;color:var(--mut);font-weight:600}
    .rs-score-badge{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700;letter-spacing:.02em;text-transform:uppercase}
    .rs-score-badge.excellent{background:color-mix(in srgb,var(--green) 14%,transparent);color:var(--green)}
    .rs-score-badge.good{background:color-mix(in srgb,var(--c3) 14%,transparent);color:var(--c3)}
    .rs-score-badge.okay{background:color-mix(in srgb,var(--gold) 14%,transparent);color:var(--gold)}
    .rs-score-badge.weak{background:color-mix(in srgb,var(--red) 14%,transparent);color:var(--red)}
    .rs-score-bar{height:10px;border-radius:6px;background:var(--soft);overflow:hidden;margin-top:12px;position:relative}
    .rs-score-fill{height:100%;border-radius:6px;background:linear-gradient(90deg,var(--pri),var(--acc));transition:width 1s cubic-bezier(.2,.7,.3,1);position:relative;overflow:hidden}
    .rs-score-fill::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.3),transparent);background-size:200% 100%;animation:rs-shimmer 1.6s linear infinite}

    /* ===== NEW: Breakdown rows ===== */
    .rs-row{transition:transform .15s ease}
    .rs-row:hover{transform:translateX(2px)}
    .rs-row .top{font-weight:600;font-size:13px}
    .rs-row .sc{transition:background .2s ease}
    .rs-row .sc i{transition:width .9s cubic-bezier(.2,.7,.3,1);display:block}

    /* ===== NEW: Copyable tags ===== */
    .rs-tag{display:inline-flex;align-items:center;gap:5px;background:var(--soft);color:var(--tx);border-radius:999px;padding:4px 11px;font-size:12px;font-weight:600;cursor:pointer;border:1px solid transparent;transition:all .15s ease}
    .rs-tag:hover{border-color:var(--pri);color:var(--pri);transform:translateY(-1px);box-shadow:0 2px 6px -2px color-mix(in srgb,var(--pri) 40%,transparent)}
    .rs-tag:active{transform:translateY(0) scale(.97)}
    .rs-tag.copied{background:var(--green);color:#fff;border-color:var(--green)}
    .rs-tag.missing{background:color-mix(in srgb,var(--gold) 14%,var(--soft));border-color:color-mix(in srgb,var(--gold) 40%,transparent)}

    /* ===== NEW: Role / company cards ===== */
    .rs-role-card{position:relative;transition:box-shadow .2s ease,border-color .2s ease}
    .rs-role-card:hover{box-shadow:0 6px 18px -8px color-mix(in srgb,var(--pri) 40%,transparent)}
    .rs-role-title{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;margin-bottom:4px}
    .rs-role-title .rs-role-icon{font-size:18px}

    /* ===== NEW: Person item ===== */
    .rs-person{padding:10px;border-radius:8px;background:var(--soft);transition:background .15s ease;display:flex;flex-direction:column;gap:6px}
    .rs-person:hover{background:color-mix(in srgb,var(--soft) 60%,var(--pri) 8%)}
    .rs-person-head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap}
    .rs-person-name{font-weight:700;font-size:14px}
    .rs-person-meta{font-size:12.5px;color:var(--mut)}
    .rs-person-reason{font-size:12.5px;color:var(--tx);margin-top:2px}
    .rs-person-actions{display:flex;gap:6px;margin-top:4px}

    /* ===== NEW: Better buttons ===== */
    .rs-btn{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--tx);font:inherit;font-weight:600;font-size:13px;cursor:pointer;transition:all .18s ease}
    .rs-btn:hover:not(:disabled){border-color:var(--pri);color:var(--pri);transform:translateY(-1px);box-shadow:0 4px 12px -6px color-mix(in srgb,var(--pri) 50%,transparent)}
    .rs-btn:active:not(:disabled){transform:translateY(0) scale(.97)}
    .rs-btn:disabled{opacity:.5;cursor:not-allowed}
    .rs-btn.pri{background:linear-gradient(135deg,var(--pri),var(--acc));border-color:transparent;color:#fff}
    .rs-btn.pri:hover:not(:disabled){filter:brightness(1.08);color:#fff}
    .rs-btn.spinning::before{content:'';display:inline-block;width:12px;height:12px;border:2px solid currentColor;border-top-color:transparent;border-radius:50%;animation:rs-spin .8s linear infinite;margin-right:2px}

    /* ===== NEW: Error / empty states ===== */
    .rs-empty{text-align:center;padding:56px 24px;background:var(--surface);border:1px dashed var(--line);border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:12px;margin-top:14px}
    .rs-empty-icon{font-size:44px;opacity:.75}
    .rs-empty h3{font-size:16px;margin:0}
    .rs-empty p{margin:0;color:var(--mut);font-size:13px;max-width:360px}

    /* ===== NEW: Refresh button ===== */
    .rs-refresh{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;padding:5px 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--mut);cursor:pointer;transition:all .15s ease;font-weight:600}
    .rs-refresh:hover{border-color:var(--pri);color:var(--pri)}
    .rs-refresh.spinning svg{animation:rs-spin .9s linear infinite}
    .rs-refresh svg{width:14px;height:14px}

    /* ===== NEW: Live badge ===== */
    .rs-live{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;background:color-mix(in srgb,var(--green) 14%,transparent);color:var(--green)}
    .rs-live::before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 0 0 currentColor;animation:rs-ping 1.8s ease-out infinite}
    @keyframes rs-ping{0%{box-shadow:0 0 0 0 currentColor}80%,100%{box-shadow:0 0 0 7px transparent}}
    .rs-live.working{background:color-mix(in srgb,var(--gold) 16%,transparent);color:var(--gold)}

    /* ===== NEW: Form section title ===== */
    .rs-section-title{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--mut);margin:4px 0 2px;display:flex;align-items:center;gap:8px}
    .rs-section-title::after{content:'';flex:1;height:1px;background:var(--line)}

    /* ===== NEW: Footer hint ===== */
    .rs-hint{font-size:12px;color:var(--mut);display:flex;gap:6px;align-items:flex-start;padding:8px 10px;border-radius:8px;background:color-mix(in srgb,var(--pri) 4%,var(--soft));border:1px solid color-mix(in srgb,var(--pri) 15%,var(--line))}
    .rs-hint-icon{flex:none;font-size:13px;color:var(--pri)}

    /* ===== NEW: Analysis summary strip ===== */
    .rs-strip{display:flex;gap:10px;flex-wrap:wrap;padding:10px 14px;background:var(--surface);border:1px solid var(--line);border-radius:10px;margin-top:14px;align-items:center}
    .rs-strip-item{display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:var(--mut)}
    .rs-strip-item strong{color:var(--tx);font-weight:700}
    .rs-strip-item.icon{font-size:16px}
    .rs-strip-sep{width:1px;height:16px;background:var(--line)}

    /* ===== Responsive ===== */
    @media(max-width: 960px) {
      .rs-grid{grid-template-columns: 1fr}
      .rs-score{font-size: 48px}
    }
    @media(max-width: 640px) {
      .rs-form input, .rs-form textarea { font-size: 16px; } /* prevent iOS zoom */
      .rs-drop svg { width: 32px; height: 32px; }
      .rs-strip { padding: 8px 12px; gap: 8px; }
      .rs-strip-sep { display: none; }
      .rs-role-title { font-size: 14px; }
      .rs-person-head { flex-direction: column; gap: 4px; }
      .rs-person-actions { width: 100%; }
      .rs-person-actions .rs-btn { flex: 1; justify-content: center; }
      .rs-score { font-size: 42px; }
    }

    /* ===== Reduced motion ===== */
    @media(prefers-reduced-motion: reduce) {
      .rs-stagger > *, .rs-skel, .rs-prog::after, .rs-live::before, .rs-score-fill::after,
      .rs-drop-spinner, .rs-btn.spinning::before, .rs-refresh.spinning svg { animation: none !important; }
      .rs-btn, .rs-tag, .rs-row, .rs-role-card, .rs-person, .rs-drop, .rs-score-fill, .rs-row .sc i { transition: none !important; }
    }
  </style>`);

  /* ================================================================
     NAV INJECTION (unchanged)
     ================================================================ */
  for (const sel of ['#nav', '#tabs']) {
    const host = $(sel);
    if (host) host.insertAdjacentHTML('beforeend', `<a href="#/resume" data-nav="resume">${ICON}<span>Resume</span></a>`);
  }
  TITLES.resume = 'Resume';

  /* ================================================================
     FILE READING (unchanged)
     ================================================================ */
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFW = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const MAMMOTH = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js';

  const loadLib = (src, ready) => new Promise((res, rej) => {
    if (ready()) return res();
    const el = document.createElement('script');
    el.src = src;
    el.onload = () => ready() ? res() : rej(new Error('The file reader did not start. Paste your resume text instead.'));
    el.onerror = () => { el.remove(); rej(new Error('Could not load the file reader. Check your connection or paste your resume text instead.')); };
    document.head.appendChild(el);
  });

  const readPdf = async buf => {
    await loadLib(PDFJS, () => window.pdfjsLib);
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW;
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    let text = '';
    for (let i = 1; i <= Math.min(pdf.numPages, 6); i++) {
      const items = (await (await pdf.getPage(i)).getTextContent()).items;
      let y = null, line = '';
      for (const it of items) {
        const ny = it.transform ? it.transform[5] : y;
        if (y !== null && Math.abs(ny - y) > 3) { text += line.trim() + '\n'; line = ''; }
        line += it.str + (it.hasEOL ? '\n' : ' ');
        y = ny;
      }
      text += line.trim() + '\n';
    }
    return text;
  };

  const readDocx = async buf => {
    await loadLib(MAMMOTH, () => window.mammoth);
    return (await mammoth.extractRawText({ arrayBuffer: buf })).value;
  };

  const clean = t => t.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 12000);
  const words = t => (t.match(/\S+/g) || []).length;

  /* ================================================================
     RENDERING HELPERS
     ================================================================ */
  const tone = s => s >= 80 ? 'var(--green)' : s >= 65 ? 'var(--c3)' : s >= 50 ? 'var(--gold)' : 'var(--red)';
  const scoreClass = s => s >= 80 ? 'excellent' : s >= 65 ? 'good' : s >= 50 ? 'okay' : 'weak';

  /* Animated count-up */
  const countUp = (el, target, dur = 900) => {
    if (!el) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const n = Number(target) || 0;
    if (reduce || n === 0) { el.textContent = n; return; }
    const start = performance.now();
    const frame = now => {
      const p = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(eased * n);
      if (p < 1 && el.isConnected) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  };

  const ul = a => a && a.length
    ? '<ul class="rs-list">' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>'
    : '<p class="sub">Nothing to show.</p>';

  /* Copyable tags */
  const tags = (a, opts = {}) => {
    if (!a || !a.length) return '';
    return `<div class="tags" style="gap:6px;display:flex;flex-wrap:wrap;margin-top:6px">${a.map(x => `
      <button type="button" class="rs-tag${opts.missing ? ' missing' : ''}" data-rs-copy="${esc(x)}" title="Click to copy">${esc(x)}</button>
    `).join('')}</div>`;
  };

  const person = (p, role) => `
    <li style="list-style:none">
      <div class="rs-person">
        <div class="rs-person-head">
          <div>
            <div class="rs-person-name">
              ${p.url && /^https?:\/\//i.test(p.url) ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>` : esc(p.name)}
            </div>
            <div class="rs-person-meta">${esc(p.position) || '-'} at ${esc(p.company) || '-'} · ${esc(p.band)} yrs</div>
          </div>
        </div>
        ${p.reason ? `<div class="rs-person-reason">${esc(p.reason)}</div>` : ''}
        <div class="rs-person-actions">
          <button class="rs-btn" data-rdraft data-id="${p.id}" data-name="${esc(p.name)}" data-role="${esc(role)}">✨ Draft referral message</button>
        </div>
      </div>
    </li>`;

  let ABOUT = '';

  /* ================================================================
     SKELETON
     ================================================================ */
  const skeletonResult = () => `
    <div class="rs-grid">
      <div class="rs-skel-card">
        <div class="rs-skel rs-skel-line w40" style="height:18px"></div>
        <div class="rs-skel rs-skel-big"></div>
        <div class="rs-skel rs-skel-chart"></div>
        ${Array.from({length: 4}, () => `
          <div class="rs-skel rs-skel-line w40" style="height:12px;margin-bottom:4px"></div>
          <div class="rs-skel rs-skel-chart" style="margin-bottom:12px"></div>
        `).join('')}
      </div>
      <div class="rs-skel-card">
        <div class="rs-skel rs-skel-line w40" style="height:18px;margin-bottom:12px"></div>
        <div class="rs-skel rs-skel-line w80" style="height:16px"></div>
        <div class="rs-skel rs-skel-line w60"></div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:12px">
          ${Array.from({length: 5}, () => `<div class="rs-skel" style="width:70px;height:24px;border-radius:999px"></div>`).join('')}
        </div>
      </div>
      <div class="rs-skel-card">
        <div class="rs-skel rs-skel-line w40" style="height:18px;margin-bottom:12px"></div>
        ${Array.from({length: 4}, () => `<div class="rs-skel rs-skel-line w80"></div>`).join('')}
      </div>
      <div class="rs-skel-card">
        <div class="rs-skel rs-skel-line w40" style="height:18px;margin-bottom:12px"></div>
        ${Array.from({length: 3}, () => `<div class="rs-skel rs-skel-line w80"></div>`).join('')}
      </div>
    </div>
    <div class="rs-skel-card" style="margin-top:14px">
      <div class="rs-skel rs-skel-line w40" style="height:18px;margin-bottom:12px"></div>
      ${Array.from({length: 2}, () => `<div class="rs-skel rs-skel-person"></div>`).join('')}
    </div>`;

  /* ================================================================
     RENDER RESULT
     ================================================================ */
  const render = r => {
    const o = $('#rs-out');
    if (!o) return;
    const a = r.ats, p = r.profile;
    const sc = scoreClass(a.score);

    o.innerHTML = `
      <div class="rs-strip">
        <span class="rs-live" id="rsLive"><span>Analysis complete</span></span>
        <span class="rs-strip-item icon">📊</span>
        <span class="rs-strip-item"><strong>${a.score}</strong> ATS score</span>
        <span class="rs-strip-sep"></span>
        <span class="rs-strip-item"><strong>${p.skills?.length || 0}</strong> skills detected</span>
        <span class="rs-strip-sep"></span>
        <span class="rs-strip-item"><strong>${r.roles?.length || 0}</strong> target roles</span>
        <span class="rs-strip-sep"></span>
        <span class="rs-strip-item"><strong>${r.companies?.length || 0}</strong> companies</span>
        <span style="flex:1"></span>
        <button class="rs-refresh" id="rsRefresh" title="Re-run analysis">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
          Refresh
        </button>
      </div>

      <div class="rs-grid rs-stagger">
        <!-- ATS score -->
        <div class="card">
          <h3>ATS score</h3>
          <div class="rs-score-wrap">
            <div class="rs-score" style="color:${tone(a.score)}" data-score="${a.score}">0</div>
            <span class="rs-score-unit">/ 100</span>
            <span class="rs-score-badge ${sc}">${esc(a.label)}</span>
          </div>
          <div class="rs-score-bar">
            <div class="rs-score-fill" data-score-bar style="width:0"></div>
          </div>
          ${a.breakdown.map(x => `
            <div class="rs-row">
              <div class="top"><span>${esc(x.name)}</span><span>${x.score} / ${x.max}</span></div>
              <div class="sc" style="height:6px"><i data-bar="${Math.round(x.score / x.max * 100)}" style="width:0;background:linear-gradient(90deg,var(--pri),var(--acc))"></i></div>
              <span class="sub" style="font-size:11.5px">${esc(x.note)}</span>
            </div>`).join('')}
          <p class="sub" style="margin-top:12px">This is an estimate from common ATS rules (headings, contact details, length, action verbs, numbers${a.has_jd ? ', keywords' : ''}). No real ATS was used.${a.has_jd ? '' : ' Add a job description to get a keyword-match score.'}</p>
        </div>

        <!-- Profile -->
        <div class="card">
          <h3>Your profile</h3>
          ${p.headline ? `<p><b>${esc(p.headline)}</b></p>` : ''}
          <p class="sub">${[p.seniority && esc(p.seniority), p.years != null && `${p.years} years`].filter(Boolean).join(' · ')}</p>
          ${tags(p.skills)}
          ${p.about ? `<p style="margin-top:10px"><b>About you (from your resume)</b><br>${esc(p.about)}</p>` : ''}
          ${a.has_jd ? `
            <h3 style="margin-top:14px">Job keywords</h3>
            ${a.missing.length ? `<p class="sub">Missing from your resume</p>${tags(a.missing, { missing: true })}` : '<p class="sub">Every job keyword was found.</p>'}
            ${a.found.length ? `<p class="sub" style="margin-top:8px">Found</p>${tags(a.found)}` : ''}
          ` : ''}
        </div>

        <!-- Fixes -->
        <div class="card">
          <h3>What to fix</h3>
          ${ul(r.fixes)}
        </div>

        <!-- Strengths -->
        <div class="card">
          <h3>Strengths</h3>
          ${ul(r.strengths)}
        </div>
      </div>

      <!-- Roles -->
      <div class="card rs-card">
        <h3>Roles to target for referrals</h3>
        <p class="sub">Roles that fit your resume, with the people in your network whose titles match them.</p>
      </div>
      ${r.roles.map((x, i) => `
        <div class="card rs-role-card rs-stagger" style="margin-top:14px">
          <div class="rs-role-title"><span class="rs-role-icon">🎯</span>${esc(x.title)}</div>
          <p class="sub" style="margin-bottom:6px">${esc(x.why)}</p>
          ${tags(x.keywords)}
          ${x.people.length ? `<ul class="rs-list" style="margin-top:12px">${x.people.map(pp => person(pp, x.title)).join('')}</ul>` : '<p class="sub" style="margin-top:8px">No one in your network has a title matching this role yet.</p>'}
        </div>`).join('')}

      <!-- Companies -->
      ${r.companies.length ? `
        <div class="card rs-card">
          <h3>Companies in your network that fit you</h3>
          <p class="sub">Senior people at these companies are good referral contacts.</p>
        </div>
        ${r.companies.map(c => `
          <div class="card rs-role-card rs-stagger" style="margin-top:14px">
            <div class="rs-role-title"><span class="rs-role-icon">🏢</span>
              <a class="co" href="#/company/${encodeURIComponent(c.company)}">${esc(c.company)}</a>
              <span class="sub" style="font-weight:600;font-size:12.5px">${c.n} people</span>
            </div>
            <p class="sub" style="margin-bottom:6px">${esc(c.reason)}</p>
            <ul class="rs-list" style="margin-top:12px">${c.people.map(pp => person(pp, (r.roles[0] && r.roles[0].title) || '')).join('')}</ul>
          </div>`).join('')}
      ` : ''}

      <p class="sub" style="margin-top:16px;text-align:center;font-size:12px">
        Suggestions are AI opinions based on your resume text and your connections' titles. Review every message before you send it yourself.
      </p>`;

    /* Animate score + bars */
    requestAnimationFrame(() => {
      const scoreEl = o.querySelector('.rs-score');
      if (scoreEl) countUp(scoreEl, Number(scoreEl.dataset.score || 0), 900);

      const bar = o.querySelector('[data-score-bar]');
      if (bar) setTimeout(() => { bar.style.width = Math.min(100, a.score) + '%'; }, 60);

      o.querySelectorAll('[data-bar]').forEach(el => {
        const w = Number(el.dataset.bar) || 0;
        setTimeout(() => { el.style.width = w + '%'; }, 120);
      });

      /* Refresh button */
      const ref = o.querySelector('#rsRefresh');
      if (ref) ref.onclick = () => {
        ref.classList.add('spinning');
        const goBtn = $('#rs-go');
        if (goBtn) goBtn.click();
      };
    });

    /* Store about text for draft messages */
    ABOUT = p.about || '';
  };

  /* ================================================================
     PAGE: RESUME ANALYSIS
     ================================================================ */
  pages.resume = async () => {
    const savedText = ls('resume_text');
    const savedRole = ls('resume_role') || ls('ref_target');

    view().innerHTML = `
      <div class="hero u-stagger">
        <div>
          <h1>Resume analysis</h1>
          <p class="sub">Upload your resume to get an ATS score, the roles to target, and the best people in your network to ask for referrals.</p>
        </div>
      </div>

      <div class="card">
        <label class="drop rs-drop" id="rs-drop" for="rs-file">
          <div class="rs-drop-spinner" aria-hidden="true"></div>
          ${uploadIcon()}
          <div><b>Drop your resume here, or click to browse</b></div>
          <p class="sub">PDF, DOCX or TXT, up to 5 MB. The file is read in your browser — never uploaded to a server.</p>
          <input id="rs-file" type="file" accept=".pdf,.docx,.txt,.md" hidden>
        </label>

        <p class="sub" id="rs-status" style="margin:10px 0;min-height:18px">${savedText ? '✓ Loaded your saved resume text.' : ''}</p>

        <div class="rs-form">
          <div class="rs-section-title">Resume text</div>
          <textarea id="rs-text" rows="8" placeholder="…or paste your resume text here">${esc(savedText)}</textarea>
          <div class="rs-count" id="rs-count">
            <strong data-wc>0</strong> words
            <span class="rs-count-bar"><span class="rs-count-fill" data-wc-bar></span></span>
            <span data-wc-hint></span>
          </div>

          <div class="rs-section-title">Context (optional)</div>
          <input id="rs-role" placeholder="Role you want (optional), e.g. ML Engineer" value="${esc(savedRole)}" maxlength="150">
          <textarea id="rs-jd" rows="4" maxlength="4000" placeholder="Job description (optional): adds a keyword-match score"></textarea>

          <div class="row" style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="rs-btn pri" id="rs-go">✨ Analyze resume</button>
            <button class="rs-btn" id="rs-clear">Clear</button>
          </div>

          <div class="rs-hint">
            <span class="rs-hint-icon">🔒</span>
            <span>Your resume is saved only in this browser. When you click <b>Analyze</b>, the text is sent to the AI provider with email addresses and phone numbers removed. Your name and work history are still included.</span>
          </div>
        </div>
      </div>

      <div id="rs-out"></div>`;

    /* ================================================================
       WORD COUNT INDICATOR
       ================================================================ */
    const textEl = $('#rs-text');
    const countWrap = $('#rs-count');
    const wcEl = countWrap?.querySelector('[data-wc]');
    const wcBar = countWrap?.querySelector('[data-wc-bar]');
    const wcHint = countWrap?.querySelector('[data-wc-hint]');

    const updateCount = () => {
      const t = textEl.value;
      const n = words(t);
      if (wcEl) wcEl.textContent = n.toLocaleString();
      if (wcBar) {
        const pct = Math.min(100, (n / 600) * 100);
        wcBar.style.width = pct + '%';
      }
      if (countWrap) {
        countWrap.classList.remove('ok', 'low');
        if (n < 80) countWrap.classList.add('low');
        else if (n >= 200) countWrap.classList.add('ok');
      }
      if (wcHint) {
        if (n === 0) wcHint.textContent = 'Paste or upload your resume';
        else if (n < 80) wcHint.textContent = 'Too short — add more detail';
        else if (n < 200) wcHint.textContent = 'Good start';
        else if (n < 600) wcHint.textContent = 'Great length';
        else wcHint.textContent = 'Very detailed';
      }
    };
    if (textEl) {
      textEl.addEventListener('input', updateCount);
      updateCount();
    }

    /* ================================================================
       FILE READING
       ================================================================ */
    const status = m => { const el = $('#rs-status'); if (el) el.textContent = m; };
    const dropEl = $('#rs-drop');

    const take = async f => {
      if (f.size > 5 * 1024 * 1024) return toast('That file is larger than 5 MB', 'error');
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      status('Reading ' + f.name + '…');
      if (dropEl) dropEl.classList.add('busy');
      try {
        let t;
        if (ext === 'pdf') t = await readPdf(await f.arrayBuffer());
        else if (ext === 'docx') t = await readDocx(await f.arrayBuffer());
        else if (ext === 'txt' || ext === 'md') t = await f.text();
        else throw new Error('Unsupported file type. Use PDF, DOCX or TXT (older .doc files are not supported).');
        t = clean(t);
        const box = $('#rs-text');
        if (!box) return;
        box.value = t;
        updateCount();
        const n = words(t);
        if (n < 80) {
          status(`Only ${n} words were found. If this is a scanned or image-based PDF, ATS systems cannot read it either. Paste your text instead.`);
          toast('Very few words detected — check the extracted text', 'error');
        } else {
          status(`✓ Read ${n} words from ${f.name}. Check the text below, then click Analyze.`);
          toast(`Read ${n} words from ${f.name}`, 'success');
        }
      } catch (e) {
        status('');
        toast(e.message || 'Could not read that file', 'error');
      } finally {
        if (dropEl) dropEl.classList.remove('busy');
      }
    };

    $('#rs-file').onchange = e => {
      const f = e.target.files[0];
      if (f) take(f);
      e.target.value = '';
    };

    if (dropEl) {
      ['dragover', 'dragleave', 'drop'].forEach(ev => dropEl.addEventListener(ev, e => {
        e.preventDefault();
        dropEl.classList.toggle('over', ev === 'dragover');
        if (ev === 'drop' && e.dataTransfer.files[0]) take(e.dataTransfer.files[0]);
      }));
    }

    /* ================================================================
       CLEAR
       ================================================================ */
    $('#rs-clear').onclick = () => {
      try {
        localStorage.removeItem('resume_text');
        localStorage.removeItem('resume_role');
      } catch { /* ignore */ }
      $('#rs-text').value = '';
      $('#rs-jd').value = '';
      $('#rs-out').innerHTML = '';
      ABOUT = '';
      updateCount();
      status('Cleared.');
      toast('Cleared', 'success');
    };

    /* ================================================================
       ANALYZE
       ================================================================ */
    $('#rs-go').onclick = async e => {
      const resume = $('#rs-text').value.trim();
      if (resume.length < 200) return toast('Add your resume first (upload a file or paste the text)', 'error');

      const btn = e.currentTarget;
      const html = btn.innerHTML;
      btn.disabled = true;
      btn.classList.add('spinning');
      btn.textContent = 'Analyzing…';

      const live = $('#rsLive');
      if (live) { live.classList.add('working'); live.innerHTML = '<span>Analyzing…</span>'; }

      $('#rs-out').innerHTML = skeletonResult();

      sv('resume_text', resume);
      sv('resume_role', $('#rs-role').value);

      try {
        const r = await api('/messages/resume-analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resume,
            role: $('#rs-role').value,
            jd: $('#rs-jd').value
          })
        });
        render(r);
        toast('Analysis complete', 'success');
      } catch (x) {
        const o = $('#rs-out');
        if (o) o.innerHTML = `
          <div class="rs-empty">
            <div class="rs-empty-icon">⚠️</div>
            <h3>Could not analyze</h3>
            <p>${esc(x.message || 'Please try again.')}</p>
            <button class="rs-btn pri" onclick="document.getElementById('rs-go').click()">Try again</button>
          </div>`;
        toast(x.message || 'Analysis failed', 'error');
      } finally {
        if (btn.isConnected) {
          btn.disabled = false;
          btn.classList.remove('spinning');
          btn.innerHTML = html;
        }
      }
    };

    /* Restore saved resume — re-show the analysis strip if there's already text? No — user must click Analyze */

    /* Keyboard shortcut: Ctrl/Cmd+Enter to analyze */
    const keyHandler = e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const btn = $('#rs-go');
        if (btn && !btn.disabled && $('#rs-text')?.closest('#view')) {
          e.preventDefault();
          btn.click();
        }
      }
    };
    document.addEventListener('keydown', keyHandler);
    window._rsKeyHandler = keyHandler;
  };

  /* ================================================================
     COPY TAGS (click-to-copy)
     ================================================================ */
  document.addEventListener('click', async e => {
    const t = e.target.closest('[data-rs-copy]');
    if (!t) return;
    const text = t.dataset.rsCopy || '';
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      const orig = t.textContent;
      t.classList.add('copied');
      t.textContent = '✓ Copied';
      setTimeout(() => {
        if (!t.isConnected) return;
        t.textContent = orig;
        t.classList.remove('copied');
      }, 1200);
      toast(`Copied: ${text}`, 'success');
    } catch {
      toast('Could not copy', 'error');
    }
  });

  /* ================================================================
     DRAFT MESSAGE BUTTONS (unchanged behavior)
     ================================================================ */
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rdraft]');
    if (!b) return;
    if (!window.AI_OPEN_DRAFT) return toast('The draft tool did not load. Refresh the page.', 'error');
    window.AI_OPEN_DRAFT(+b.dataset.id, b.dataset.name, b.dataset.role, ABOUT);
  });

  /* ================================================================
     INITIAL ROUTE (if landing on resume page)
     ================================================================ */
  if (location.hash.startsWith('#/resume')) route();
})();