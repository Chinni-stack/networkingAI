// Referral drafts page. Loaded after app.js and reuses its helpers ($, $$, api, esc, I, view, toast, pages, TITLES).
(() => {
  /* ================================================================
     LOCAL STORAGE HELPERS (unchanged)
     ================================================================ */
  const L = k => localStorage['ref_' + k] || '';
  const S = (k, v) => { localStorage['ref_' + k] = v; };
  const J = (k, fallback) => { try { return JSON.parse(localStorage.getItem('ref_' + k)) || fallback; } catch { return fallback; } };
  const saveJ = (k, v) => { try { localStorage.setItem('ref_' + k, JSON.stringify(v)); } catch {} };

  /* ================================================================
     CONSTANTS (unchanged)
     ================================================================ */
  const DRAFTS = 'drafts';
  const SENT = 'sent';
  const HIST = 'hist_';
  const LAST = 'last_';
  const PAGE_SIZE = 5;
  const MAX_RESUME_BYTES = 8 * 1024 * 1024;

  const watchers = new Map();
  const stopAllWatchers = () => { watchers.forEach(t => clearInterval(t)); watchers.clear(); };

  /* ================================================================
     PROMPT MODES (unchanged)
     ================================================================ */
  const MODES = {
    referral: {
      label: 'Job Referral',
      icon: '🤝',
      hint: 'Ask for a referral to a specific role',
      defaultTarget: 'e.g. AI Engineer at Google',
      defaultAbout: 'e.g. Software engineer with 2 years of experience building ML features in Python...'
    },
    roadmap: {
      label: 'AI Roadmap',
      icon: '🗺️',
      hint: 'Ask for advice on a career/learning roadmap',
      defaultTarget: 'e.g. Become an AI Engineer in 6 months',
      defaultAbout: 'e.g. I know Python basics and want to move into AI...'
    },
    guidance: {
      label: 'AI Guidance',
      icon: '🧭',
      hint: 'Ask for mentorship or guidance in your field',
      defaultTarget: 'e.g. Guidance on transitioning to AI from web dev',
      defaultAbout: 'e.g. I have 3 years in web development and want AI guidance...'
    },
    demo: {
      label: 'Demo of Product',
      icon: '🎬',
      hint: 'Ask for a product demo or walkthrough',
      defaultTarget: 'e.g. Demo of your AI analytics platform',
      defaultAbout: 'e.g. I am evaluating tools for my team and would love a quick demo...'
    }
  };

  /* ================================================================
     ENHANCED STYLES
     ================================================================ */
  document.head.insertAdjacentHTML('beforeend', `<style>
    /* ===== Original styles (preserved) ===== */
    .rf-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .rf-grid label{display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:600;color:var(--mut)}
    .rf-w{grid-column:1/-1}
    .rf-grid input,.rf-grid textarea,.rf-grid select,.rf textarea{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:9px 12px;color:var(--tx);font:inherit;font-weight:400;outline:0;width:100%;resize:vertical;transition:border-color .18s,box-shadow .18s}
    .rf-grid input:focus,.rf-grid textarea:focus,.rf textarea:focus,.rf-grid select:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .rf-list{display:grid;gap:12px;margin-top:14px}
    .rf{display:flex;flex-direction:column;gap:10px}
    .rf .pt{justify-content:space-between}
    .rf-flag{display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;align-items:center}
    .rf-flag label{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:500;cursor:pointer}
    .rf-flag input[type=checkbox]{width:auto;min-height:0;padding:0;accent-color:var(--pri)}
    .rf-status{font-size:12px;color:var(--mut)}
    .rf-banner{margin-top:10px;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface);font-size:13px}
    .rf-banner.warn{border-color:#d97706}
    .rf-modes{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
    .rf-mode{display:flex;align-items:center;gap:6px;padding:7px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);cursor:pointer;font-size:12.5px;font-weight:600;color:var(--mut);transition:all .15s}
    .rf-mode:hover{border-color:var(--pri)}
    .rf-mode.active{border-color:var(--pri);background:var(--pri);color:#fff}
    .rf-mode .ic{font-size:14px}
    .rf-pager{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:16px;flex-wrap:wrap}
    .rf-pager button{min-width:34px;padding:6px 10px;font-size:12.5px}
    .rf-pager button.active{background:var(--pri);color:#fff;border-color:var(--pri)}
    .rf-pager .info{font-size:12px;color:var(--mut);margin-right:8px}
    .rf-mode-hint{font-size:12px;color:var(--mut);margin:-4px 0 10px}
    .rf-bulk{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center}
    .rf-bulk .sub{margin-right:auto}
    .rf-resume-wrap{grid-column:1/-1}
    .rf-resume-title{font-size:12.5px;font-weight:600;color:var(--mut);margin-bottom:5px}
    .rf-resume-title span{font-weight:400}
    .rf-resume-box{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border:1px dashed var(--line);border-radius:8px;background:var(--surface)}
    .rf-resume-info{font-size:12px;color:var(--mut);font-weight:500}
    .rf-resume-info.ok{color:#16a34a;font-weight:600}
    .rf-preview{border:1px solid var(--line);border-radius:8px;background:var(--surface);padding:10px 12px}
    .rf-preview-label{font-size:11.5px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--mut);margin-bottom:6px}
    .rf-preview-body{font-size:13.5px;line-height:1.55;color:var(--tx);word-break:break-word;white-space:normal}
    .rf-preview-body a{color:var(--pri);text-decoration:underline;font-weight:600}
    .rf-preview-body a:hover{opacity:.8}
    .rf-dim{color:var(--mut);font-size:12.5px}
    .rf-actions{display:flex;flex-wrap:wrap;gap:6px}
    .rf-actions .btn{padding:5px 10px;font-size:12px}
    .rf-links{display:flex;gap:6px;align-items:center}

    /* ===== NEW: Skeleton loading ===== */
    @keyframes rf-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
    @keyframes rf-fade-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
    @keyframes rf-pulse{0%,100%{opacity:1}50%{opacity:.55}}
    @keyframes rf-slide-in{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}

    .rf-skel{background:linear-gradient(90deg,var(--soft) 25%,color-mix(in srgb,var(--soft) 65%,var(--pri) 18%) 50%,var(--soft) 75%);background-size:200% 100%;animation:rf-shimmer 1.4s linear infinite;border-radius:8px}
    .rf-skel-line{height:12px;margin-bottom:8px}
    .rf-skel-line.w60{width:60%}
    .rf-skel-line.w80{width:80%}
    .rf-skel-line.w40{width:40%}
    .rf-skel-card{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:16px;margin-bottom:12px}
    .rf-skel-head{display:flex;justify-content:space-between;gap:12px;margin-bottom:12px}
    .rf-skel-head .left{flex:1;display:flex;flex-direction:column;gap:8px}
    .rf-skel-textarea{height:120px;border-radius:8px}
    .rf-skel-btns{display:flex;gap:6px;margin-top:12px}
    .rf-skel-btn{width:88px;height:32px;border-radius:999px}
    .rf-skel-toolbar{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:16px;margin-bottom:12px}
    .rf-skel-row{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}
    .rf-skel-input{height:38px;border-radius:6px}

    /* ===== NEW: Staggered animations ===== */
    .rf-stagger > *{animation:rf-fade-up .42s cubic-bezier(.2,.7,.3,1) both}
    .rf-stagger > *:nth-child(1){animation-delay:0s}
    .rf-stagger > *:nth-child(2){animation-delay:.06s}
    .rf-stagger > *:nth-child(3){animation-delay:.12s}
    .rf-stagger > *:nth-child(4){animation-delay:.18s}
    .rf-stagger > *:nth-child(5){animation-delay:.24s}
    .rf-stagger > *:nth-child(6){animation-delay:.30s}
    .rf-stagger > *:nth-child(7){animation-delay:.36s}
    .rf-stagger > *:nth-child(8){animation-delay:.42s}

    /* ===== NEW: Progress bar ===== */
    .rf-prog{position:relative;height:3px;background:var(--soft);border-radius:2px;overflow:hidden;margin-top:8px}
    .rf-prog::after{content:'';position:absolute;inset:0;width:40%;background:linear-gradient(90deg,var(--pri),var(--acc),var(--pri));background-size:200% 100%;animation:rf-prog-slide 1.3s linear infinite}
    @keyframes rf-prog-slide{0%{transform:translateX(-100%);background-position:200% 0}100%{transform:translateX(350%);background-position:-200% 0}}
    .rf-prog.fixed{height:4px}
    .rf-prog.fixed::after{width:0;animation:none;transition:width .3s ease}
    .rf-prog.fixed.active::after{width:var(--p,0%);animation:none}

    /* ===== NEW: Live badge ===== */
    .rf-live{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;background:color-mix(in srgb,var(--green) 14%,transparent);color:var(--green)}
    .rf-live::before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 0 0 currentColor;animation:rf-ping 1.8s ease-out infinite}
    @keyframes rf-ping{0%{box-shadow:0 0 0 0 currentColor}80%,100%{box-shadow:0 0 0 7px transparent}}
    .rf-live.working{background:color-mix(in srgb,var(--gold) 16%,transparent);color:var(--gold)}

    /* ===== NEW: Status pill per draft ===== */
    .rf-pill{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:600;background:var(--soft);color:var(--mut);transition:all .2s ease;white-space:nowrap}
    .rf-pill.ready{background:color-mix(in srgb,var(--green) 14%,transparent);color:var(--green)}
    .rf-pill.working{background:color-mix(in srgb,var(--gold) 16%,transparent);color:var(--gold)}
    .rf-pill.working::before{content:'';width:7px;height:7px;border-radius:50%;background:currentColor;animation:rf-pulse 1s ease-in-out infinite}
    .rf-pill.error{background:color-mix(in srgb,var(--red) 14%,transparent);color:var(--red)}
    .rf-pill.sent{background:color-mix(in srgb,var(--pri) 14%,transparent);color:var(--pri)}

    /* ===== NEW: Enhanced draft cards ===== */
    .rf.card{padding:16px;transition:box-shadow .18s ease,border-color .18s ease}
    .rf.card:hover{box-shadow:0 6px 18px -8px color-mix(in srgb,var(--pri) 35%,transparent)}
    .rf.card.is-sending{border-color:var(--gold);box-shadow:0 0 0 1px var(--gold)}
    .rf.card.is-sent{border-color:var(--green);box-shadow:0 0 0 1px color-mix(in srgb,var(--green) 40%,transparent)}
    .rf.card.is-error{border-color:var(--red);box-shadow:0 0 0 1px color-mix(in srgb,var(--red) 40%,transparent)}

    /* ===== NEW: Enhanced preview ===== */
    .rf-preview{position:relative;transition:background .2s ease}
    .rf-preview.linkedin-style{border-left:3px solid var(--pri);background:color-mix(in srgb,var(--pri) 4%,var(--surface))}
    .rf-preview-label{display:flex;align-items:center;gap:6px}

    /* ===== NEW: Word count bar ===== */
    .rf-wc{display:flex;align-items:center;gap:6px;margin-top:6px}
    .rf-wc-bar{flex:1;height:3px;background:var(--soft);border-radius:2px;overflow:hidden;max-width:140px}
    .rf-wc-fill{height:100%;background:var(--pri);border-radius:2px;transition:width .3s ease,background .2s ease}
    .rf-wc-fill.ok{background:var(--green)}
    .rf-wc-fill.over{background:var(--gold)}
    .rf-wc-fill.way-over{background:var(--red)}
    .rf-wc-text{font-size:11px;color:var(--mut);font-weight:600;white-space:nowrap}

    /* ===== NEW: Save indicator ===== */
    .rf-saved{position:absolute;right:12px;top:12px;font-size:11px;font-weight:700;color:var(--green);opacity:0;transform:translateY(-4px);transition:opacity .25s,transform .25s;pointer-events:none}
    .rf-saved.show{opacity:1;transform:none}

    /* ===== NEW: Enhanced resume upload ===== */
    .rf-resume-box{position:relative;transition:border-color .2s ease,background .2s ease}
    .rf-resume-box.dragging{border-color:var(--pri);background:color-mix(in srgb,var(--pri) 6%,var(--surface))}
    .rf-resume-info{flex:1;min-width:180px}
    .rf-resume-info.ok{color:var(--green)}

    /* ===== NEW: Enhanced mode buttons ===== */
    .rf-modes{position:relative}
    .rf-mode{position:relative;overflow:hidden;transition:all .2s cubic-bezier(.2,.7,.3,1)}
    .rf-mode:hover{transform:translateY(-1px);box-shadow:0 3px 10px -4px color-mix(in srgb,var(--pri) 40%,transparent)}
    .rf-mode.active{background:linear-gradient(135deg,var(--pri),var(--acc));border-color:transparent;color:#fff;box-shadow:0 4px 12px -4px color-mix(in srgb,var(--pri) 55%,transparent)}
    .rf-mode .ic{display:inline-block;transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
    .rf-mode.active .ic{transform:scale(1.15) rotate(-5deg)}
    .rf-mode.active::before{content:'';position:absolute;inset:0;background:linear-gradient(120deg,transparent 30%,rgba(255,255,255,.25) 50%,transparent 70%);animation:rf-shine 2.5s linear infinite}
    @keyframes rf-shine{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}

    /* ===== NEW: Enhanced buttons ===== */
    .rf .btn{transition:transform .15s ease,box-shadow .2s ease,background .2s ease}
    .rf .btn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 3px 10px -4px color-mix(in srgb,var(--pri) 40%,transparent)}
    .rf .btn:active:not(:disabled){transform:translateY(0) scale(.97)}
    .rf .btn.spinning{pointer-events:none;opacity:.7}
    .rf .btn.spinning::before{content:'';display:inline-block;width:11px;height:11px;border:2px solid currentColor;border-top-color:transparent;border-radius:50%;animation:rf-spin .8s linear infinite;margin-right:6px;vertical-align:-1px}
    @keyframes rf-spin{to{transform:rotate(360deg)}}

    /* ===== NEW: Better empty state ===== */
    .rf-empty{text-align:center;padding:60px 24px;background:var(--surface);border:1px dashed var(--line);border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:14px}
    .rf-empty-icon{font-size:48px;opacity:.75}
    .rf-empty h3{font-size:16px;margin:0;color:var(--tx)}
    .rf-empty p{margin:0;color:var(--mut);font-size:13px;max-width:340px}

    /* ===== NEW: Better banner ===== */
    .rf-banner{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;border-radius:8px;background:color-mix(in srgb,var(--gold) 8%,var(--surface));border:1px solid color-mix(in srgb,var(--gold) 40%,var(--line));font-size:13px}
    .rf-banner.warn{border-color:color-mix(in srgb,var(--gold) 50%,var(--line));background:color-mix(in srgb,var(--gold) 8%,var(--surface))}
    .rf-banner-icon{font-size:16px;flex:none;margin-top:1px}
    .rf-banner code{background:var(--soft);padding:1px 5px;border-radius:4px;font-size:12px;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}

    /* ===== NEW: Hero actions ===== */
    .rf-hero-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}

    /* ===== NEW: Better pagination ===== */
    .rf-pager{display:flex;justify-content:center;align-items:center;gap:6px;margin-top:18px;flex-wrap:wrap}
    .rf-pager .info{font-size:12px;color:var(--mut);margin-right:8px;font-weight:600}
    .rf-page-btn{min-width:34px;height:34px;padding:0 10px;border:1px solid var(--line);background:var(--surface);color:var(--tx);border-radius:8px;font:inherit;font-weight:600;font-size:13px;cursor:pointer;transition:all .18s ease}
    .rf-page-btn:hover:not(:disabled){border-color:var(--pri);color:var(--pri);transform:translateY(-1px)}
    .rf-page-btn.active{background:var(--pri);border-color:var(--pri);color:#fff;box-shadow:0 4px 10px -4px color-mix(in srgb,var(--pri) 60%,transparent)}
    .rf-page-btn:disabled{opacity:.45;cursor:not-allowed}
    .rf-pager-dots{color:var(--mut);padding:0 4px}

    /* ===== NEW: Bulk action bar ===== */
    .rf-bulk{display:flex;gap:8px;flex-wrap:wrap;align-items:center;padding:10px 14px;background:var(--surface);border:1px solid var(--line);border-radius:10px;margin-top:12px}
    .rf-bulk .sub{font-size:12.5px;color:var(--mut);margin-right:auto;font-weight:600}

    /* ===== NEW: Resume drag-drop glow ===== */
    .rf-resume-box.has-file{border-style:solid;border-color:color-mix(in srgb,var(--green) 45%,var(--line));background:color-mix(in srgb,var(--green) 4%,var(--surface))}

    /* ===== NEW: Keyboard shortcut hint ===== */
    .rf-kbd{display:inline-block;padding:2px 6px;font-size:11px;font-family:ui-monospace,monospace;background:var(--soft);border:1px solid var(--line);border-radius:4px;color:var(--mut);font-weight:600}

    /* ===== Responsive ===== */
    @media(max-width:900px){
      .rf-actions .btn{padding:6px 11px;font-size:12.5px}
    }
    @media(max-width:700px){
      .rf-grid{grid-template-columns:1fr}
      .rf-bulk{flex-direction:column;align-items:stretch}
      .rf-bulk .sub{text-align:center;margin-right:0}
      .rf-bulk .btn{width:100%;justify-content:center}
      .rf-pager{flex-direction:column}
      .rf-pager .info{margin-right:0;margin-bottom:4px}
      .rf-actions{width:100%}
      .rf-actions .btn{flex:1 1 calc(50% - 3px);justify-content:center}
      .rf-mode{font-size:12px;padding:6px 10px}
      .rf-hero-actions{width:100%}
      .rf-hero-actions .btn{flex:1;justify-content:center}
      .rf-skel-row{grid-template-columns:1fr}
    }
    @media(max-width:520px){
      .rf.card{padding:12px}
      .rf-list{gap:10px}
      .rf-modes{gap:6px}
      .rf-mode{padding:5px 9px;font-size:11.5px}
      .rf-mode .ic{font-size:12px}
      .rf-actions .btn{flex:1 1 100%;padding:8px 12px;font-size:13px}
    }

    /* ===== Reduced motion ===== */
    @media(prefers-reduced-motion:reduce){
      .rf-stagger > *,.rf-skel,.rf-prog::after,.rf-live::before,.rf-pill.working::before,.rf-mode.active::before,.rf .btn.spinning::before{animation:none !important}
      .rf .btn,.rf-mode,.rf-page-btn,.rf-saved{transition:none !important}
    }
  </style>`);

  /* ================================================================
     NAV INJECTION (unchanged)
     ================================================================ */
  for (const sel of ['#nav', '#tabs']) {
    const el = $(sel);
    if (el) el.insertAdjacentHTML('beforeend', `<a href="#/referral" data-nav="referral">${I.mail}<span>Referrals</span></a>`);
  }
  TITLES.referral = 'Referrals';

  /* ================================================================
     HELPERS (unchanged)
     ================================================================ */
  const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const readAsDataURL = file => new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = () => rej(new Error('Failed to read the file'));
    fr.readAsDataURL(file);
  });
  const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '#';

  const linkify = text => String(text || '').split(/(https?:\/\/[^\s]+)/g).map((part, i) => {
    if (i % 2 === 0) return esc(part).replace(/\n/g, '<br>');
    const m = part.match(/^(.*?)([),.;:!?]+)?$/);
    const url = m ? m[1] : part;
    const tail = m && m[2] ? m[2] : '';
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>${esc(tail)}`;
  }).join('');

  /* Word count formatter */
  const wordCount = t => {
    const v = (t || '').trim();
    if (!v) return 0;
    return v.split(/\s+/).length;
  };
  const wordCountClass = n => {
    if (n < 50) return '';
    if (n < 120) return 'ok';
    if (n < 220) return 'over';
    return 'way-over';
  };

  /* Skeleton builders */
  const skeletonPage = () => `
    <div class="hero" style="margin-bottom:14px">
      <div>
        <div class="rf-skel rf-skel-line w40" style="height:28px;margin-bottom:10px"></div>
        <div class="rf-skel rf-skel-line w80" style="height:14px"></div>
        <div class="rf-skel rf-skel-line w60" style="height:14px"></div>
      </div>
    </div>
    <div class="rf-skel-toolbar">
      <div class="rf-skel rf-skel-line w40" style="height:18px;margin-bottom:14px"></div>
      <div class="rf-skel-row">
        <div class="rf-skel rf-skel-input"></div>
        <div class="rf-skel rf-skel-input"></div>
      </div>
      <div class="rf-skel-row">
        <div class="rf-skel rf-skel-input"></div>
        <div class="rf-skel rf-skel-input"></div>
      </div>
      <div class="rf-skel rf-skel-line w60" style="height:14px;margin:12px 0"></div>
    </div>
    ${Array.from({length: 3}, () => `
      <div class="rf-skel-card">
        <div class="rf-skel-head">
          <div class="left">
            <div class="rf-skel rf-skel-line w60"></div>
            <div class="rf-skel rf-skel-line w40"></div>
          </div>
          <div class="rf-skel" style="width:80px;height:30px;border-radius:999px"></div>
        </div>
        <div class="rf-skel rf-skel-textarea"></div>
        <div class="rf-skel-btns">
          ${Array.from({length: 4}, () => `<div class="rf-skel rf-skel-btn"></div>`).join('')}
        </div>
      </div>`).join('')}
  `;

  /* ================================================================
     PAGE: REFERRAL MESSAGES
     ================================================================ */
  pages.referral = async () => {
    stopAllWatchers();

    /* 1. Immediate skeleton while data loads */
    view().innerHTML = skeletonPage();

    /* 2. Fetch data in parallel */
    let d, status;
    try {
      [d, status] = await Promise.all([
        api('/people?starred=1&limit=10&sort=name'),
        api('/messages/linkedin/status').catch(() => ({ configured: false }))
      ]);
    } catch (e) {
      view().innerHTML = `<div class="rf-empty">
        <div class="rf-empty-icon">⚠️</div>
        <h3>Could not load Referrals</h3>
        <p>${esc(e.message || 'Please try again.')}</p>
        <button class="btn pri" onclick="location.hash='#/referral';location.reload()">Retry</button>
      </div>`;
      return;
    }

    const configured = !!status.configured;
    const drafts = J(DRAFTS, {});
    const sent = J(SENT, {});
    const rows = d.rows || [];
    let mode = L('mode') || 'referral';
    if (!MODES[mode]) mode = 'referral';
    let page = 1;

    let resume = {
      url: L('resume_url'),
      name: L('resume_name'),
      fileId: L('resume_file_id')
    };

    /* 3. Empty state */
    if (!rows.length) {
      view().innerHTML = `
        <div class="hero">
          <div>
            <h1>Referral messages</h1>
            <p class="sub">AI drafts for your shortlisted people (up to 10). Upload your resume once — it is stored in Google Drive and a clickable link is added to every draft automatically.</p>
          </div>
        </div>
        <div class="rf-empty">
          <div class="rf-empty-icon">⭐</div>
          <h3>No one shortlisted yet</h3>
          <p>Star a few people on the People page to build your shortlist. Then come back here to draft personalized messages.</p>
          <a class="btn pri" href="#/people">Go to People</a>
        </div>`;
      return;
    }

    /* 4. Build full UI */
    view().innerHTML = `
      <div class="hero u-stagger">
        <div>
          <h1>Referral messages</h1>
          <p class="sub">AI drafts for your shortlisted people (up to 10). Upload your resume once — it is stored in Google Drive and a clickable link is added to every draft automatically. Pick a prompt mode, review each draft, and send it on LinkedIn.</p>
        </div>
        <div class="rf-hero-actions">
          <span class="rf-live" id="rfLive"><span>Live</span></span>
        </div>
      </div>

      <div class="card rf-toolbar">
        <div class="rf-modes" id="rfModes" role="tablist">
          ${Object.entries(MODES).map(([k, m]) => `
            <button type="button" class="rf-mode ${k === mode ? 'active' : ''}" data-mode="${k}" role="tab" aria-selected="${k === mode}">
              <span class="ic">${m.icon}</span>${m.label}
            </button>`).join('')}
        </div>
        <div class="rf-mode-hint" id="rfModeHint"></div>

        <div class="rf-grid">
          <label>Your name<input id="rn" value="${esc(L('name'))}" autocomplete="name"></label>
          <label>Target / Goal<input id="rt" value="${esc(L('target'))}"></label>
          <label>Email<input id="remail" type="email" value="${esc(L('email'))}" placeholder="you@example.com" autocomplete="email"></label>
          <label>Mobile number<input id="rmobile" value="${esc(L('mobile'))}" placeholder="+91 98765 43210" autocomplete="tel"></label>
          <label>Current company<input id="rcompany" value="${esc(L('company'))}" placeholder="e.g. Acme Corp"></label>
          <label>Experience<input id="rexp" value="${esc(L('experience'))}" placeholder="e.g. 2 years"></label>
          <label class="rf-w">About you (1-3 lines, facts only)<textarea id="ra" rows="3">${esc(L('about'))}</textarea></label>
          <label>Tone<select id="rtone">
            ${[['friendly', 'Friendly'], ['formal', 'Formal'], ['direct', 'Short and direct']].map(([v, l]) => `<option value="${v}" ${L('tone') === v ? 'selected' : ''}>${l}</option>`).join('')}
          </select></label>
          <div style="display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap">
            <button class="btn pri" id="rgo">
              Generate drafts
              <span class="rf-kbd" title="Shortcut">⌘↵</span>
            </button>
            <button class="btn" id="rsendall" ${configured ? '' : 'disabled'}>Send all via LinkedIn</button>
<button class="btn" id="rsaveprofile" title="Save your name + target so the voice agent can generate drafts">💾 Save profile</button>
          </div>

          <div class="rf-resume-wrap">
            <div class="rf-resume-title">Resume <span>(uploaded to Google Drive — the link is added to every draft and every send)</span></div>
            <div class="rf-resume-box" id="rfResumeBox">
              <input type="file" id="rresume" accept=".pdf,.doc,.docx,.txt,.rtf" hidden>
              <button type="button" class="btn sm" id="rresumeBtn">Upload resume</button>
              <span class="rf-resume-info" id="rfResumeInfo">No resume attached</span>
              <a class="btn sm" id="rfResumeOpen" target="_blank" rel="noopener" style="display:none">Open in Drive</a>
              <button type="button" class="btn sm" id="rresumeRemove" style="display:none">Remove</button>
            </div>
          </div>
        </div>

        <div class="rf-flag">
          <label><input type="checkbox" id="rfContact"> Include contact details in drafts</label>
          <label><input type="checkbox" id="rf-autosend" ${configured ? '' : 'disabled'}> Auto-send when drafts are ready</label>
          <label><input type="checkbox" id="rf-autochat" ${configured ? '' : 'disabled'}> Auto-reply to responses</label>
        </div>

        ${configured ? '' : `<div class="rf-banner warn">
          <span class="rf-banner-icon">⚠️</span>
          <div>LinkedIn sending is not configured on the server. Set <code>UNIPILE_DSN</code>, <code>UNIPILE_ACCESS_TOKEN</code> and <code>UNIPILE_ACCOUNT_ID</code> in <code>.env</code>, then restart the server. Copy + open profile still works.</div>
        </div>`}
      </div>

      <div class="rf-bulk">
        <span class="sub" id="rfCount"></span>
        <button class="btn sm" id="rfPrev">← Prev</button>
        <button class="btn sm" id="rfNext">Next →</button>
      </div>

      <div class="rf-list rf-stagger" id="rl"></div>
      <div class="rf-pager" id="rfPager"></div>
    `;

    /* 5. State helpers */
    const byId = new Map(rows.map(r => [r.id, r]));
    const rowEl = id => $(`.rf[data-id="${id}"]`);
    const taEl = id => { const r = rowEl(id); return r ? r.querySelector('textarea') : null; };
    const statEl = id => { const r = rowEl(id); return r ? r.querySelector('[data-rstat]') : null; };
    const pillEl = id => { const r = rowEl(id); return r ? r.querySelector('[data-rpill]') : null; };

    const setStat = (id, text) => { const el = statEl(id); if (el) el.textContent = text; };
    const setPill = (id, text, cls) => {
      const p = pillEl(id);
      if (!p) return;
      p.textContent = text;
      p.className = 'rf-pill ' + (cls || '');
    };
    const setCardState = (id, state) => {
      const card = rowEl(id);
      if (!card) return;
      card.classList.remove('is-sending', 'is-sent', 'is-error');
      if (state) card.classList.add('is-' + state);
    };

    const count = ta => {
      const c = ta.closest('.rf').querySelector('[data-cnt]');
      const wc = ta.closest('.rf').querySelector('[data-wc]');
      const wcText = ta.closest('.rf').querySelector('[data-wctext]');
      const n = wordCount(ta.value);
      if (c) c.textContent = n ? `${n} word${n === 1 ? '' : 's'}` : '';
      if (wc) {
        wc.className = 'rf-wc-fill ' + wordCountClass(n);
        const pct = Math.min(100, (n / 250) * 100);
        wc.style.width = pct + '%';
      }
      if (wcText) {
        if (n < 50) wcText.textContent = 'Add more detail';
        else if (n < 120) wcText.textContent = 'Good length';
        else if (n < 220) wcText.textContent = 'A bit long';
        else wcText.textContent = 'Too long';
      }
    };
    const saveDraft = (id, text) => {
      drafts[id] = text;
      saveJ(DRAFTS, drafts);
      const ta = taEl(id); if (ta) count(ta);
      /* Saved indicator */
      const card = rowEl(id);
      if (card) {
        const saved = card.querySelector('.rf-saved');
        if (saved) {
          saved.classList.add('show');
          clearTimeout(saved._t);
          saved._t = setTimeout(() => saved.classList.remove('show'), 900);
        }
      }
    };

    /* 6. Profile snapshot */
    const profile = () => ({
      name: ($('#rn') && $('#rn').value || '').trim(),
      email: ($('#remail') && $('#remail').value || '').trim(),
      mobile: ($('#rmobile') && $('#rmobile').value || '').trim(),
      company: ($('#rcompany') && $('#rcompany').value || '').trim(),
      experience: ($('#rexp') && $('#rexp').value || '').trim(),
      resumeName: resume.name || '',
      resumeUrl: resume.url || '',
      includeContact: !!($('#rfContact') && $('#rfContact').checked),
    });

    const saveProfile = () => {
  S('name', ($('#rn').value || '').trim());
  S('target', ($('#rt').value || '').trim());
  S('email', ($('#remail').value || '').trim());
  S('mobile', ($('#rmobile').value || '').trim());
  S('company', ($('#rcompany').value || '').trim());
  S('experience', ($('#rexp').value || '').trim());
  S('about', ($('#ra').value || '').trim());
  S('tone', $('#rtone').value);
  /* NEW: notify the voice agent so it re-sends context to the server */
  try {
    window.dispatchEvent(new CustomEvent('voice:profile-saved', {
      detail: {
        name: ($('#rn').value || '').trim(),
        target: ($('#rt').value || '').trim(),
      },
    }));
  } catch {}
};
    /* Save on blur + save on input (debounced) so voice agent picks up typed values
   even before the user leaves the field */
let __saveTimer = null;
const scheduleSave = () => { clearTimeout(__saveTimer); __saveTimer = setTimeout(saveProfile, 400); };

['rn', 'rt', 'remail', 'rmobile', 'rcompany', 'rexp', 'ra', 'rtone'].forEach(id => {
  const el = $('#' + id);
  if (!el) return;
  el.addEventListener('change', saveProfile);
  el.addEventListener('input', scheduleSave);
});

/* Explicit "Save profile" button — placed next to "Generate drafts" */
const __saveBtn = $('#rsaveprofile');
if (__saveBtn) {
  __saveBtn.onclick = () => {
    saveProfile();
    toast('Profile saved — voice agent will use these details', 'success');
  };
}

/* One-time: if user already has a profile in localStorage, ensure voice agent
   gets it as soon as this page loads (even before they click anything) */
if (L('name') && L('target')) {
  setTimeout(() => {
    try {
      window.dispatchEvent(new CustomEvent('voice:profile-saved', {
        detail: { name: L('name'), target: L('target') },
      }));
    } catch {}
  }, 100);
}

    /* 7. Auto-signature (unchanged) */
    const sigBlocks = {};
    const buildSignature = p => {
      const lines = [];
      if (p.name) lines.push(p.name);
      const cur = [];
      if (p.company) cur.push(`Current: ${p.company}`);
      if (p.experience) cur.push(`Experience: ${p.experience}`);
      if (cur.length) lines.push(cur.join(' · '));
      if (p.email) lines.push(`Email: ${p.email}`);
      if (p.mobile) lines.push(`Mobile: ${p.mobile}`);
      return lines.length ? `\n\n—\n${lines.join('\n')}` : '';
    };
    const applySignature = (text, id) => {
      const p = profile();
      if (!p.includeContact) { sigBlocks[id] = ''; return text; }
      const prev = sigBlocks[id];
      if (prev && text.includes(prev)) text = text.replace(prev, '');
      const sig = buildSignature(p);
      if (!sig) { sigBlocks[id] = ''; return text; }
      const lc = text.toLowerCase();
      const hasAll = (!p.email || lc.includes(p.email.toLowerCase())) &&
                     (!p.mobile || lc.includes(p.mobile.toLowerCase()));
      if (hasAll) { sigBlocks[id] = ''; return text; }
      sigBlocks[id] = sig;
      return text.trimEnd() + sig;
    };

    /* 8. Resume handling (enhanced with drag-drop) */
    const renderResume = () => {
      const info = $('#rfResumeInfo'), open = $('#rfResumeOpen'), rm = $('#rresumeRemove'), btn = $('#rresumeBtn'), box = $('#rfResumeBox');
      if (!info) return;
      if (resume.url) {
        info.className = 'rf-resume-info ok';
        info.textContent = '✓ ' + (resume.name || 'Resume') + ' — saved in Google Drive';
        open.href = resume.url;
        open.style.display = '';
        rm.style.display = '';
        btn.textContent = 'Replace resume';
        if (box) box.classList.add('has-file');
      } else {
        info.className = 'rf-resume-info';
        info.textContent = 'No resume attached';
        open.style.display = 'none';
        rm.style.display = 'none';
        btn.textContent = 'Upload resume';
        if (box) box.classList.remove('has-file');
      }
    };

    $('#rresumeBtn').onclick = () => $('#rresume').click();
    $('#rresume').onchange = async e => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (f.size > MAX_RESUME_BYTES) return toast('Resume is too large (max 8 MB).', 'error');
      const info = $('#rfResumeInfo');
      info.className = 'rf-resume-info';
      info.textContent = 'Uploading to Google Drive…';
      const btn = $('#rresumeBtn');
      if (btn) btn.classList.add('spinning');
      try {
        const dataUrl = await readAsDataURL(f);
        const r = await post('/messages/resume/upload', { filename: f.name, mime_type: f.type || '', data: dataUrl });
        resume = { url: r.url || '', name: r.name || f.name, fileId: r.fileId || '' };
        S('resume_url', resume.url);
        S('resume_name', resume.name);
        S('resume_file_id', resume.fileId);
        renderResume();
        toast('Resume saved to Google Drive — it will be linked in every message.', 'success');
      } catch (err) {
        info.className = 'rf-resume-info';
        info.textContent = 'Upload failed';
        toast(err.message || 'Could not upload the resume', 'error');
      } finally {
        if (btn) btn.classList.remove('spinning');
      }
    };
    $('#rresumeRemove').onclick = () => {
      resume = { url: '', name: '', fileId: '' };
      S('resume_url', ''); S('resume_name', ''); S('resume_file_id', '');
      renderResume();
      toast('Resume link removed', 'success');
    };

    /* Drag-drop on resume box */
    const rb = $('#rfResumeBox');
    if (rb) {
      ['dragover', 'dragleave', 'drop'].forEach(ev => {
        rb.addEventListener(ev, e => {
          e.preventDefault();
          rb.classList.toggle('dragging', ev === 'dragover');
          if (ev === 'drop' && e.dataTransfer.files[0]) {
            const f = e.dataTransfer.files[0];
            if (f.size > MAX_RESUME_BYTES) { toast('Resume is too large (max 8 MB).', 'error'); return; }
            $('#rresume').files = e.dataTransfer.files;
            $('#rresume').dispatchEvent(new Event('change'));
          }
        });
      });
    }

    /* 9. Modes */
    const setHint = () => {
      const m = MODES[mode];
      const h = $('#rfModeHint'), t = $('#rt'), a = $('#ra');
      if (h) h.textContent = m ? m.hint : '';
      if (t && m) t.placeholder = m.defaultTarget;
      if (a && m) a.placeholder = m.defaultAbout;
    };
    $('#rfModes').addEventListener('click', e => {
      const b = e.target.closest('[data-mode]');
      if (!b) return;
      mode = b.dataset.mode;
      S('mode', mode);
      $$('#rfModes .rf-mode').forEach(x => {
        const on = x.dataset.mode === mode;
        x.classList.toggle('active', on);
        x.setAttribute('aria-selected', String(on));
      });
      setHint();
    });

    /* 10. Flags */
    const initFlag = (id, key, def) => {
      const el = $('#' + id);
      if (!el) return;
      const saved = localStorage['ref_' + key];
      el.checked = saved === undefined ? def : saved === '1';
      el.addEventListener('change', () => S(key, el.checked ? '1' : '0'));
    };
    initFlag('rfContact', 'include_contact', true);
    initFlag('rf-autosend', 'autosend', false);
    initFlag('rf-autochat', 'autochat', false);

    /* 11. Draft card */
    const card = p => {
      const band = p.band ? ` <span class="tag">${esc(p.band)} yrs</span>` : '';
      return `<div class="card rf" data-id="${p.id}">
        <div class="pt">
          <div>
            <strong>${esc(p.name || 'Unknown')}</strong>
            ${p.position ? ` <span class="sub">— ${esc(p.position)}</span>` : ''}
            ${p.company ? ` <span class="sub">at ${esc(p.company)}</span>` : ''}
            ${band}
          </div>
          <div class="rf-links">
            <span class="rf-pill" data-rpill>idle</span>
            <a class="btn sm" href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener">Open profile</a>
          </div>
        </div>
        <div style="position:relative">
          <textarea data-draft rows="7" placeholder="Your message will appear here…"></textarea>
          <div class="rf-saved" aria-hidden="true">✓ Saved</div>
          <div class="rf-wc">
            <div class="rf-wc-bar"><div class="rf-wc-fill" data-wc></div></div>
            <span class="rf-wc-text" data-wctext></span>
          </div>
        </div>
        <div class="rf-meta" style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px">
          <span class="rf-status" data-cnt></span>
          <span class="rf-status" data-rstat></span>
        </div>
        <div class="rf-preview linkedin-style">
          <div class="rf-preview-label">💬 Preview — links are clickable</div>
          <div class="rf-preview-body" data-preview><span class="rf-dim">Nothing to preview yet. Generate a draft or type your message above.</span></div>
        </div>
        <div class="rf-actions">
          <button class="btn sm" data-act="gen">🔄 Regenerate</button>
          <button class="btn sm" data-act="copy">📋 Copy</button>
          <button class="btn sm" data-act="shorter">✂️ Shorter</button>
          <button class="btn sm" data-act="formal">👔 More formal</button>
          <button class="btn sm" data-act="friendly">😊 Friendlier</button>
          <button class="btn pri sm" data-act="send" ${configured ? '' : 'disabled'}>📤 Send on LinkedIn</button>
        </div>
      </div>`;
    };

    const preview = id => {
      const r = rowEl(id);
      const pv = r && r.querySelector('[data-preview]');
      const ta = taEl(id);
      if (!pv || !ta) return;
      const v = ta.value.trim();
      pv.innerHTML = v ? linkify(v) : '<span class="rf-dim">Nothing to preview yet. Generate a draft or type your message above.</span>';
    };

    /* 12. Render list */
    const render = () => {
      const total = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
      if (page > total) page = total;
      if (page < 1) page = 1;
      const slice = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

      $('#rl').innerHTML = slice.map(card).join('');

      slice.forEach(p => {
        const ta = taEl(p.id);
        if (!ta) return;
        ta.value = drafts[p.id] || '';
        ta.addEventListener('input', () => {
          drafts[p.id] = ta.value;
          saveJ(DRAFTS, drafts);
          count(ta);
          preview(p.id);
          /* Update pill */
          if (ta.value.trim()) setPill(p.id, 'ready', 'ready');
          else setPill(p.id, 'idle', '');
        });
        count(ta);
        preview(p.id);
        /* Restore pill state */
        if (ta.value.trim()) setPill(p.id, 'ready', 'ready');
        /* Restore sent state */
        if (sent[p.id] && sent[p.id].chatId) {
          setCardState(p.id, 'sent');
          setPill(p.id, 'sent ✓', 'sent');
        }
      });

      /* Pager */
      const pagerEl = $('#rfPager');
      if (pagerEl) {
        if (total <= 1) {
          pagerEl.innerHTML = '';
        } else {
          const cur = page;
          const show = new Set([1, total, cur]);
          if (cur > 2) show.add(cur - 1);
          if (cur < total - 1) show.add(cur + 1);
          const sorted = [...show].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
          const range = [];
          let last = 0;
          for (const n of sorted) {
            if (last && n - last > 1) range.push('...');
            range.push(n);
            last = n;
          }
          pagerEl.innerHTML = `<span class="info">Page ${cur} of ${total}</span>
            ${range.map(n => n === '...'
              ? `<span class="rf-pager-dots">…</span>`
              : `<button class="rf-page-btn ${n === cur ? 'active' : ''}" data-pg="${n}">${n}</button>`
            ).join('')}`;
        }
      }

      $('#rfCount').textContent = `${rows.length} shortlisted${rows.length > PAGE_SIZE ? ` · page ${page} of ${total}` : ''}`;
      const prev = $('#rfPrev'), next = $('#rfNext');
      if (prev) prev.disabled = page <= 1;
      if (next) next.disabled = page >= total;
    };

    const goPage = n => {
      page = Math.max(1, Math.min(Math.ceil(rows.length / PAGE_SIZE), n));
      render();
      const bulk = $('.rf-bulk');
      if (bulk) bulk.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    $('#rfPrev').onclick = () => goPage(page - 1);
    $('#rfNext').onclick = () => goPage(page + 1);
    $('#rfPager').addEventListener('click', e => {
      const b = e.target.closest('[data-pg]');
      if (b) goPage(Number(b.dataset.pg));
    });

    /* ================================================================
       GENERATE (enhanced with progress + live badge)
       ================================================================ */
    async function generate(ids) {
      const name = ($('#rn').value || '').trim();
      const target = ($('#rt').value || '').trim();
      if (!name || !target) return toast('Enter your name and the target/goal.', 'error');
      saveProfile();

      const btn = $('#rgo');
      const old = btn ? btn.innerHTML : '';
      if (btn) { btn.disabled = true; btn.classList.add('spinning'); }
      setLiveWorking(true);

      /* Skeleton on empty drafts */
      const emptyIds = ids.filter(id => !(drafts[id] || '').trim());
      emptyIds.forEach(id => {
        setPill(id, 'generating…', 'working');
        setCardState(id, '');
      });

      try {
        const r = await post('/messages/draft', {
          ids,
          tone: $('#rtone').value,
          mode,
          resumeUrl: resume.url || '',
          resumeName: resume.name || '',
          sender: {
            name, target,
            about: ($('#ra').value || '').trim(),
            email: ($('#remail').value || '').trim(),
            mobile: ($('#rmobile').value || '').trim(),
            company: ($('#rcompany').value || '').trim(),
            experience: ($('#rexp').value || '').trim(),
          },
        });

        const got = new Map((r.drafts || []).map(x => [Number(x.id), x.message]));
        for (const p of rows) {
          const m = got.get(p.id);
          if (m) {
            let t = applySignature(m, p.id);
            if (resume.url && !t.includes(resume.url)) t = t.trimEnd() + `\n\nResume: ${resume.url}`;
            drafts[p.id] = t;
          }
        }
        saveJ(DRAFTS, drafts);
        render();

        if (got.size) {
          toast(`${got.size} draft${got.size === 1 ? '' : 's'} ready`, 'success');
          if (L('autosend') === '1' && configured) sendAll();
        } else {
          toast('No drafts came back. Try again.', 'error');
          ids.forEach(id => setPill(id, 'error', 'error'));
        }
      } catch (e) {
        toast(e.message || 'Could not generate drafts', 'error');
        ids.forEach(id => {
          setPill(id, 'failed', 'error');
          setCardState(id, 'error');
        });
      } finally {
        if (btn) { btn.disabled = false; btn.classList.remove('spinning'); btn.innerHTML = old; }
        setLiveWorking(false);
      }
    }

    /* Live badge helper */
    const setLiveWorking = working => {
      const live = $('#rfLive');
      if (!live) return;
      if (working) {
        live.classList.add('working');
        live.innerHTML = '<span>Working…</span>';
      } else {
        live.classList.remove('working');
        live.innerHTML = '<span>Live</span>';
      }
    };

    /* ================================================================
       REFINE (enhanced with spinner)
       ================================================================ */
    const REFINE = { shorter: 'shorter', formal: 'formal', friendly: 'friendly' };
    async function refine(id, instruction, btn) {
      const ta = taEl(id);
      if (!ta || !ta.value.trim()) return toast('Generate a draft first.', 'error');
      setStat(id, 'Refining…');
      setPill(id, 'refining…', 'working');
      if (btn) btn.classList.add('spinning');
      try {
        const r = await post('/messages/refine', { text: ta.value, instruction });
        let t = String(r.message || '').trim();
        if (!t) throw new Error('The AI returned an empty answer.');
        if (resume.url && !t.includes(resume.url)) t = t.trimEnd() + `\n\nResume: ${resume.url}`;
        ta.value = t;
        saveDraft(id, t);
        preview(id);
        count(ta);
        setStat(id, 'Refined');
        setPill(id, 'refined ✓', 'ready');
      } catch (e) {
        setStat(id, 'Refine failed');
        setPill(id, 'failed', 'error');
        toast(e.message || 'Could not refine the draft', 'error');
      } finally {
        if (btn) btn.classList.remove('spinning');
      }
    }

    /* ================================================================
       SEND
       ================================================================ */
    async function sendOne(id, quiet) {
      if (!configured) { if (!quiet) toast('LinkedIn sending is not configured on the server.', 'error'); return false; }
      const p = byId.get(id);
      const ta = taEl(id);
      if (!p || !ta) return false;
      const text = ta.value.trim();
      if (!text) { if (!quiet) toast('Generate a draft first.', 'error'); return false; }

      setStat(id, 'Sending…');
      setPill(id, 'sending…', 'working');
      setCardState(id, 'sending');
      const btn = rowEl(id)?.querySelector('[data-act="send"]');
      if (btn) btn.classList.add('spinning');

      try {
        const r = await post('/messages/linkedin/send', { url: p.url, message: text, profile: profile(), attachments: [] });
        saveDraft(id, text);
        sent[id] = { chatId: r.chatId || '', at: Date.now(), name: p.name };
        saveJ(SENT, sent);
        setStat(id, 'Sent ✓');
        setPill(id, 'sent ✓', 'sent');
        setCardState(id, 'sent');
        if (r.chatId) watch(id);
        if (!quiet) toast(`Sent to ${p.name}`, 'success');
        return true;
      } catch (e) {
        setStat(id, 'Failed: ' + (e.message || 'send error'));
        setPill(id, 'failed', 'error');
        setCardState(id, 'error');
        if (!quiet) toast(e.message || 'Could not send the message', 'error');
        return false;
      } finally {
        if (btn) btn.classList.remove('spinning');
      }
    }

    async function sendAll() {
      if (!configured) return toast('LinkedIn sending is not configured on the server.', 'error');
      const list = rows.filter(p => (drafts[p.id] || '').trim());
      if (!list.length) return toast('Generate drafts first.', 'error');
      const btn = $('#rsendall');
      const old = btn.textContent;
      btn.disabled = true;
      setLiveWorking(true);
      let ok = 0;
      for (let i = 0; i < list.length; i++) {
        btn.textContent = `Sending ${i + 1}/${list.length} — ${list[i].name || ''}`;
        setPill(list[i].id, 'sending…', 'working');
        if (await sendOne(list[i].id, true)) ok++;
        await sleep(2200);
      }
      btn.textContent = old;
      btn.disabled = false;
      setLiveWorking(false);
      toast(`Sent ${ok} of ${list.length} messages.`, ok ? 'success' : 'error');
    }

    /* ================================================================
       REPLY WATCHER
       ================================================================ */
    function watch(id) {
  const s = sent[id];
  if (!s || !s.chatId || watchers.has(id)) return;

  let failures = 0;

  const t = setInterval(async () => {
    try {
      const since = Number(L(LAST + id) || 0);
      const r = await post('/messages/linkedin/check', { chatId: s.chatId, since });

      /* Chat deleted/not found → stop polling + clean up stale entry */
      if (r && r.notFound) {
        console.log(`[referral] chat ${s.chatId} not found — stopping watcher for ${id}`);
        clearInterval(t);
        watchers.delete(id);
        delete sent[id];
        saveJ(SENT, sent);
        return;
      }

      failures = 0; // any successful response resets the counter
      if (r.latest) S(LAST + id, String(r.latest));

      const incoming = (r.messages || []).filter(m => !m.fromMe && m.text);
      if (!incoming.length) return;

      setStat(id, 'Reply received');
      setPill(id, 'replied', 'sent');
      if (L('autochat') !== '1') return;

      const hist = J(HIST + id, []).concat(
        incoming.map(m => ({ fromMe: false, text: m.text }))
      );
      saveJ(HIST + id, hist.slice(-20));

      const rep = await post('/messages/linkedin/reply', { chatId: s.chatId, history: hist });
      if (rep && rep.sent) {
        saveJ(HIST + id, hist.concat({ fromMe: true, text: rep.message }).slice(-20));
        setStat(id, 'Auto-replied');
        setPill(id, 'auto-replied ✓', 'sent');
      }
    } catch (err) {
      failures++;
      /* After 3 consecutive failures, stop polling (network issues don't spam forever) */
      if (failures >= 3) {
        console.log(`[referral] stopping watcher for ${id} after 3 consecutive failures`);
        clearInterval(t);
        watchers.delete(id);
      }
    }
  }, 20000);

  watchers.set(id, t);
}

    /* ================================================================
       EVENT DELEGATION
       ================================================================ */
    $('#rl').addEventListener('click', async e => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const row = btn.closest('.rf');
      if (!row) return;
      const id = Number(row.dataset.id);
      const act = btn.dataset.act;

      if (act === 'gen') return generate([id]);
      if (act === 'copy') {
        const ta = taEl(id);
        if (!ta || !ta.value.trim()) return toast('Nothing to copy yet.', 'error');
        try {
          await navigator.clipboard.writeText(ta.value);
          const orig = btn.textContent;
          btn.textContent = '✓ Copied';
          btn.style.background = 'var(--green)';
          btn.style.color = '#fff';
          btn.style.borderColor = 'var(--green)';
          setTimeout(() => {
            if (!btn.isConnected) return;
            btn.textContent = orig;
            btn.style.background = '';
            btn.style.color = '';
            btn.style.borderColor = '';
          }, 1200);
          toast('Copied', 'success');
        } catch {
          toast('Could not copy. Select the text and copy manually.', 'error');
        }
        return;
      }
      if (act === 'send') return sendOne(id);
      if (REFINE[act]) return refine(id, REFINE[act], btn);
    });

    $('#rgo').onclick = () => generate(rows.map(r => r.id));
    $('#rsendall').onclick = sendAll;

    /* Keyboard shortcut: Ctrl/Cmd+Enter to generate */
    const handleKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const btn = $('#rgo');
        if (btn && !btn.disabled && $('#ra')?.closest('#view')) {
          e.preventDefault();
          btn.click();
        }
      }
    };
    document.addEventListener('keydown', handleKey);
    /* Clean up on next navigation */
    window._rfKeyHandler = handleKey;

    /* ================================================================
       INIT
       ================================================================ */
    setHint();
    renderResume();
    render();

    /* Re-open watchers for messages sent earlier */
    Object.keys(sent).forEach(id => {
      if (sent[id] && sent[id].chatId) watch(Number(id));
    });
  };

  /* Clean up keyboard handler when navigating away */
  const _origRoute = window.route;
  if (typeof _origRoute === 'function') {
    window.route = async function(...args) {
      if (window._rfKeyHandler) {
        document.removeEventListener('keydown', window._rfKeyHandler);
        window._rfKeyHandler = null;
      }
      return _origRoute.apply(this, args);
    };
  }
})();