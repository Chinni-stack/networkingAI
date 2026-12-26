// Browser: save as public/js/hr-dashboard.js
(() => {
  /* ================================================================
     NAV + TITLE (unchanged)
     ================================================================ */
  $('#nav').insertAdjacentHTML('beforeend', `<a href="#/hr" data-nav="hr">${I.building}<span>HR dashboard</span></a>`);
  $('#tabs').insertAdjacentHTML('beforeend', `<a href="#/hr" data-nav="hr">${I.building}<span>HR</span></a>`);
  TITLES.hr = 'HR dashboard';

  /* ================================================================
     ENHANCED STYLES
     ================================================================ */
  document.head.insertAdjacentHTML('beforeend', `<style>
    /* ===== Base (preserved) ===== */
    .hr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:12px;margin:10px 0 22px}
    .hr-grid>.card{min-width:0;overflow-wrap:anywhere;display:flex;flex-direction:column;gap:6px}
    .hr-bar{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
    .hr-bar>*{flex:1 1 140px;min-width:0;min-height:44px;padding:8px 12px;font:inherit;color:var(--tx);background:var(--surface);border:1px solid var(--line);border-radius:8px}
    .hr-bar input{flex-basis:260px}.hr-bar button{cursor:pointer}
    @media (max-width:600px){.hr-bar>*{flex-basis:100%}}
    .hr-tabs{display:flex;gap:0;margin:14px 0 18px;border-bottom:2px solid var(--line);overflow-x:auto}
    .hr-tabs button{padding:10px 18px;background:transparent;border:none;color:var(--tx);cursor:pointer;font:inherit;font-size:14px;border-bottom:2px solid transparent;margin-bottom:-2px;white-space:nowrap;opacity:0.65}
    .hr-tabs button.active{opacity:1;font-weight:600;border-bottom-color:currentColor}
    .hr-tabs button:hover{opacity:1}
    .hr-inc-tbl{width:100%;text-align:left;overflow-wrap:anywhere;font-size:13px;border-collapse:collapse}
    .hr-inc-tbl th{padding:8px;border-bottom:2px solid var(--line);font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;opacity:0.7}
    .hr-inc-tbl td{padding:8px;border-bottom:1px solid var(--line);vertical-align:top}
    .hr-inc-tbl tr.hr-inc-saved{opacity:0.5}
    .hr-inc-inp{width:100%;min-width:120px;padding:6px 10px;font:inherit;color:var(--tx);background:var(--surface);border:1px solid var(--line);border-radius:6px;font-size:13px;box-sizing:border-box}
    .hr-inc-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
    .hr-inc-stat{font-size:11px;white-space:nowrap;overflow-wrap:anywhere}
    .hr-inc-url{display:flex;gap:6px;align-items:center}
    .hr-inc-url a{flex-shrink:0;text-decoration:none}

    /* ===== Animations ===== */
    @keyframes hr-fade-up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
    @keyframes hr-pop-in{from{opacity:0;transform:scale(.94)}to{opacity:1;transform:none}}
    @keyframes hr-shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
    @keyframes hr-spin{to{transform:rotate(360deg)}}
    @keyframes hr-ping{0%{box-shadow:0 0 0 0 currentColor}80%,100%{box-shadow:0 0 0 8px transparent}}
    @keyframes hr-pulse{0%,100%{opacity:1}50%{opacity:.55}}
    @keyframes hr-glow{0%,100%{box-shadow:0 0 0 1px var(--pri),0 4px 12px -4px color-mix(in srgb,var(--pri) 40%,transparent)}50%{box-shadow:0 0 0 2px var(--pri),0 6px 16px -4px color-mix(in srgb,var(--pri) 60%,transparent)}}

    /* ===== Enhanced tabs ===== */
    .hr-tabs{display:flex;gap:4px;margin:14px 0 18px;border-bottom:2px solid var(--line);overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
    .hr-tabs::-webkit-scrollbar{display:none}
    .hr-tabs button{padding:11px 20px;background:transparent;border:none;color:var(--tx);cursor:pointer;font:inherit;font-size:14px;font-weight:600;border-bottom:3px solid transparent;margin-bottom:-2px;white-space:nowrap;opacity:.6;transition:opacity .18s ease,color .18s ease;position:relative;display:inline-flex;align-items:center;gap:8px}
    .hr-tabs button:hover{opacity:.85}
    .hr-tabs button.active{opacity:1;color:var(--pri);border-bottom-color:var(--pri)}
    .hr-tabs .hr-tab-count{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:var(--soft);color:var(--mut);font-size:11px;font-weight:700;font-variant-numeric:tabular-nums;transition:all .18s ease}
    .hr-tabs button.active .hr-tab-count{background:color-mix(in srgb,var(--pri) 16%,transparent);color:var(--pri)}

    /* ===== Enhanced form cards ===== */
    .hr-section{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:18px;margin-bottom:14px;transition:box-shadow .2s ease,border-color .2s ease}
    .hr-section:hover{border-color:color-mix(in srgb,var(--pri) 30%,var(--line))}
    .hr-section h3{font-size:15px;font-weight:700;margin-bottom:4px;display:flex;align-items:center;gap:8px}
    .hr-section h3::before{content:'';width:3px;height:16px;border-radius:2px;background:linear-gradient(180deg,var(--pri),var(--acc))}
    .hr-section .sub{font-size:12.5px;color:var(--mut);line-height:1.55;margin-bottom:10px}

    /* ===== Enhanced inputs ===== */
    .hr-bar input, .hr-bar select, .hr-bar textarea, .hr-section input[type=file], .hr-section textarea{background:var(--surface);border:1px solid var(--line);border-radius:9px;padding:10px 13px;font:inherit;color:var(--tx);outline:0;transition:border-color .18s ease,box-shadow .18s ease;width:100%}
    .hr-bar input:focus, .hr-bar select:focus, .hr-bar textarea:focus, .hr-section textarea:focus{border-color:var(--pri);box-shadow:0 0 0 3px color-mix(in srgb,var(--pri) 22%,transparent)}
    .hr-bar input::placeholder{color:var(--mut)}
    .hr-bar select{cursor:pointer;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 10px center;background-size:16px;padding-right:36px}

    /* ===== Enhanced buttons ===== */
    .hr-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:9px 16px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--tx);font:inherit;font-weight:600;font-size:13px;cursor:pointer;transition:all .18s ease;white-space:nowrap;min-height:0;width:auto;flex:0 0 auto}
    .hr-btn:hover:not(:disabled){border-color:var(--pri);color:var(--pri);transform:translateY(-1px);box-shadow:0 4px 12px -6px color-mix(in srgb,var(--pri) 50%,transparent)}
    .hr-btn:active:not(:disabled){transform:translateY(0) scale(.97)}
    .hr-btn:disabled{opacity:.5;cursor:not-allowed}
    .hr-btn.pri{background:linear-gradient(135deg,var(--pri),var(--acc));border-color:transparent;color:#fff}
    .hr-btn.pri:hover:not(:disabled){filter:brightness(1.08);color:#fff}
    .hr-btn.spinning::before{content:'';display:inline-block;width:12px;height:12px;border:2px solid currentColor;border-top-color:transparent;border-radius:50%;animation:hr-spin .8s linear infinite}

    /* Override .hr-bar button to use enhanced style */
    .hr-bar button{background:linear-gradient(135deg,var(--pri),var(--acc));border:1px solid transparent;color:#fff;font-weight:600;border-radius:9px;transition:all .18s ease}
    .hr-bar button:hover:not(:disabled){filter:brightness(1.08);transform:translateY(-1px);box-shadow:0 4px 12px -6px color-mix(in srgb,var(--pri) 50%,transparent)}
    .hr-bar button:disabled{opacity:.5;cursor:not-allowed}
    .hr-bar button[data-ai]{background:var(--surface);color:var(--tx);border:1px solid var(--line)}
    .hr-bar button[data-ai]:hover:not(:disabled){border-color:var(--pri);color:var(--pri);filter:none;background:var(--surface)}
    #hr-clear{background:var(--surface);color:var(--mut);border:1px solid var(--line)}
    #hr-clear:hover{color:var(--red);border-color:var(--red)}

    /* ===== CSV file input polish ===== */
    .hr-section input[type=file]{padding:10px 12px;font-size:13px;cursor:pointer}
    .hr-section input[type=file]::file-selector-button{background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:6px 14px;margin-right:10px;font:inherit;font-weight:600;font-size:12.5px;color:var(--tx);cursor:pointer;transition:all .15s ease}
    .hr-section input[type=file]::file-selector-button:hover{background:var(--pri);color:#fff;border-color:var(--pri)}

    /* ===== Progress bar ===== */
    .hr-progress{margin-top:10px;display:grid;gap:6px}
    .hr-progress-bar{height:6px;background:var(--soft);border-radius:3px;overflow:hidden;position:relative}
    .hr-progress-fill{height:100%;background:linear-gradient(90deg,var(--pri),var(--acc));border-radius:3px;transition:width .4s cubic-bezier(.2,.7,.3,1);position:relative;overflow:hidden}
    .hr-progress-fill::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);background-size:200% 100%;animation:hr-shimmer 1.4s linear infinite}
    .hr-progress-text{display:flex;justify-content:space-between;font-size:12px;color:var(--mut);font-weight:600;font-variant-numeric:tabular-nums}

    /* ===== Enhanced person cards ===== */
    .hr-grid>.card{padding:14px;border:1px solid var(--line);border-radius:12px;background:var(--surface);transition:all .2s cubic-bezier(.2,.7,.3,1);animation:hr-fade-up .42s cubic-bezier(.2,.7,.3,1) both;position:relative;overflow:hidden}
    .hr-grid>.card:hover{transform:translateY(-2px);border-color:var(--pri);box-shadow:0 8px 20px -8px color-mix(in srgb,var(--pri) 40%,transparent)}
    .hr-grid>.card::before{content:'';position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,var(--pri),var(--acc))}
    .hr-person-head{display:flex;gap:10px;align-items:center;margin-bottom:4px}
    .hr-avatar{width:38px;height:38px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:700;font-size:13.5px;color:#fff;background:linear-gradient(135deg,hsl(var(--hue,210) 70% 55%),hsl(calc(var(--hue,210) + 40) 65% 42%));box-shadow:0 2px 8px -2px rgba(0,0,0,.3)}
    .hr-person-name{font-weight:700;font-size:14.5px;color:var(--tx);display:block;line-height:1.3}
    .hr-person-role{font-size:12.5px;color:var(--mut);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .hr-person-meta{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
    .hr-person-meta .tag{font-size:11px;padding:2px 8px;border-radius:999px;background:var(--soft);color:var(--tx);font-weight:600}
    .hr-person-fit{margin-top:6px;padding:6px 10px;background:color-mix(in srgb,var(--green) 8%,var(--soft));border-radius:8px;font-size:12px;border-left:2px solid var(--green);line-height:1.4}
    .hr-person-fit b{color:var(--green);font-weight:700}
    .hr-person-actions{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
    .hr-person-actions a{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:999px;background:var(--soft);color:var(--tx);font-size:12px;font-weight:600;text-decoration:none;transition:all .15s ease}
    .hr-person-actions a:hover{background:color-mix(in srgb,var(--pri) 14%,var(--soft));color:var(--pri)}
    .hr-person-actions button{padding:5px 11px;border-radius:999px;background:var(--surface);border:1px solid var(--line);color:var(--tx);font:inherit;font-size:12px;font-weight:600;cursor:pointer;transition:all .15s ease}
    .hr-person-actions button:hover:not(:disabled){border-color:var(--pri);color:var(--pri)}
    .hr-person-actions button:disabled{opacity:.6;cursor:default;color:var(--green);border-color:color-mix(in srgb,var(--green) 40%,var(--line));background:color-mix(in srgb,var(--green) 8%,var(--surface))}

    /* ===== Status pills ===== */
    .hr-pill{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.02em;white-space:nowrap}
    .hr-pill.pending{background:var(--soft);color:var(--mut)}
    .hr-pill.pending::before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor;animation:hr-pulse 1.4s ease-in-out infinite}
    .hr-pill.ok{background:color-mix(in srgb,var(--green) 15%,transparent);color:var(--green)}
    .hr-pill.ok::before{content:'✓';font-size:11px}
    .hr-pill.error{background:color-mix(in srgb,var(--red) 15%,transparent);color:var(--red)}
    .hr-pill.error::before{content:'✗';font-size:11px}
    .hr-pill.live{background:color-mix(in srgb,var(--pri) 15%,transparent);color:var(--pri)}
    .hr-pill.live::before{content:'';width:6px;height:6px;border-radius:50%;background:currentColor;box-shadow:0 0 0 0 currentColor;animation:hr-ping 1.8s ease-out infinite}

    /* ===== Skeleton ===== */
    .hr-skel{background:linear-gradient(90deg,var(--soft) 25%,color-mix(in srgb,var(--soft) 65%,var(--pri) 18%) 50%,var(--soft) 75%);background-size:200% 100%;animation:hr-shimmer 1.4s linear infinite;border-radius:8px}
    .hr-skel-card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:14px}
    .hr-skel-head{height:14px;width:60%;margin-bottom:8px}
    .hr-skel-line{height:11px;width:80%;margin-bottom:6px}
    .hr-skel-line.w40{width:40%}

    /* ===== Empty / error states ===== */
    .hr-empty{text-align:center;padding:48px 20px;background:var(--surface);border:1px dashed var(--line);border-radius:12px;display:flex;flex-direction:column;align-items:center;gap:10px;margin:14px 0}
    .hr-empty-icon{font-size:38px;opacity:.75}
    .hr-empty h3{font-size:15px;margin:0;color:var(--tx)}
    .hr-empty p{margin:0;color:var(--mut);font-size:13px;max-width:380px}
    .hr-empty.error{border-color:var(--red);background:color-mix(in srgb,var(--red) 5%,var(--surface))}

    /* ===== Enhanced incomplete table ===== */
    .hr-inc-tbl{width:100%;text-align:left;overflow-wrap:anywhere;font-size:13px;border-collapse:separate;border-spacing:0;border:1px solid var(--line);border-radius:10px;overflow:hidden}
    .hr-inc-tbl thead{background:var(--soft)}
    .hr-inc-tbl th{padding:11px 10px;border-bottom:2px solid var(--line);font-weight:700;font-size:11.5px;text-transform:uppercase;letter-spacing:0.05em;color:var(--mut)}
    .hr-inc-tbl td{padding:10px;border-bottom:1px solid var(--line);vertical-align:top}
    .hr-inc-tbl tr:last-child td{border-bottom:none}
    .hr-inc-tbl tbody tr{transition:background .18s ease}
    .hr-inc-tbl tbody tr:hover{background:var(--soft)}
    .hr-inc-tbl tr.hr-inc-saved{opacity:.5}
    .hr-inc-tbl tr.hr-inc-saved:hover{opacity:.6}
    .hr-inc-tbl tr.just-saved{animation:hr-pop-in .4s cubic-bezier(.34,1.56,.64,1)}
    .hr-inc-inp{width:100%;min-width:120px;padding:7px 10px;font:inherit;color:var(--tx);background:var(--surface);border:1px solid var(--line);border-radius:7px;font-size:13px;box-sizing:border-box;transition:border-color .15s ease,box-shadow .15s ease}
    .hr-inc-inp:focus{outline:0;border-color:var(--pri);box-shadow:0 0 0 2px color-mix(in srgb,var(--pri) 22%,transparent)}
    .hr-inc-inp:disabled{background:var(--soft);color:var(--mut);cursor:not-allowed}
    .hr-inc-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
    .hr-inc-actions .btn{padding:4px 10px;font-size:12px;border-radius:999px}

    /* ===== CSV results table ===== */
    .hr-csv-tbl{width:100%;text-align:left;overflow-wrap:anywhere;font-size:13px;border-collapse:separate;border-spacing:0;border:1px solid var(--line);border-radius:10px;overflow:hidden}
    .hr-csv-tbl thead{background:var(--soft)}
    .hr-csv-tbl th{padding:10px;font-weight:700;font-size:11.5px;text-transform:uppercase;letter-spacing:0.03em;color:var(--mut);border-bottom:2px solid var(--line)}
    .hr-csv-tbl td{padding:9px 10px;border-bottom:1px solid var(--line);vertical-align:top}
    .hr-csv-tbl tr:last-child td{border-bottom:none}
    .hr-csv-tbl tbody tr{transition:background .18s ease}
    .hr-csv-tbl tbody tr:hover{background:var(--soft)}
    .hr-csv-tbl tr.just-updated{animation:hr-pop-in .35s cubic-bezier(.34,1.56,.64,1)}

    /* ===== CSV progress ===== */
    .hr-csv-progress{position:sticky;top:70px;z-index:2;background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:12px 14px;margin-bottom:12px;box-shadow:0 4px 14px -6px rgba(0,0,0,.15)}
    .hr-csv-progress-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px;flex-wrap:wrap}
    .hr-csv-progress-title{font-weight:700;font-size:13.5px;display:flex;align-items:center;gap:8px}
    .hr-csv-progress-time{font-size:11.5px;color:var(--mut);font-weight:600;font-variant-numeric:tabular-nums}

    /* ===== AI results summary ===== */
    .hr-ai-summary{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:12px 16px;border-radius:10px;background:color-mix(in srgb,var(--pri) 6%,var(--surface));border:1px solid color-mix(in srgb,var(--pri) 30%,var(--line));margin:12px 0;font-size:13px}
    .hr-ai-summary b{color:var(--pri)}

    /* ===== Company group headers ===== */
    .hr-company-header{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin:18px 0 8px;padding-bottom:8px;border-bottom:2px solid var(--line)}
    .hr-company-header h3{margin:0;font-size:15px;font-weight:700;display:flex;align-items:center;gap:8px}
    .hr-company-header .hr-co-count{display:inline-flex;align-items:center;gap:5px;padding:2px 9px;border-radius:999px;background:var(--soft);color:var(--mut);font-size:11.5px;font-weight:700;font-variant-numeric:tabular-nums}
    .hr-company-header a{font-size:12px;font-weight:600;color:var(--pri);text-decoration:none}
    .hr-company-header a:hover{text-decoration:underline}

    /* ===== Responsive ===== */
    @media(max-width: 900px) {
      .hr-grid{grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}
    }
    @media(max-width: 700px) {
      .hr-section{padding:14px}
      .hr-bar{flex-direction:column;gap:8px}
      .hr-bar>*{flex:1 1 100%}
      .hr-tabs button{padding:9px 14px;font-size:13px}
      .hr-inc-tbl th, .hr-inc-tbl td{padding:8px 6px;font-size:12px}
      .hr-inc-tbl thead{display:none}
      .hr-inc-tbl tbody tr{display:grid;grid-template-columns:1fr;gap:6px;padding:12px;border-bottom:1px solid var(--line);border-radius:10px;background:var(--surface);margin-bottom:10px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
      .hr-inc-tbl tbody tr td{padding:0;border:0;display:block}
      .hr-inc-tbl tbody tr td::before{content:attr(data-label);display:block;font-size:10.5px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px}
      .hr-inc-inp{font-size:13px;padding:8px 10px}
      .hr-inc-actions{display:grid;grid-template-columns:1fr 1fr;gap:6px}
      .hr-inc-actions .btn{width:100%;justify-content:center;padding:8px 12px;font-size:12.5px}
      .hr-inc-stat{grid-column:1/-1;text-align:center;margin-top:4px}
      .hr-csv-tbl{font-size:12px}
      .hr-csv-tbl th, .hr-csv-tbl td{padding:7px 6px}
      .hr-avatar{width:34px;height:34px;font-size:12px}
      .hr-person-name{font-size:13.5px}
      .hr-person-role{font-size:12px;white-space:normal}
      .hr-person-actions{width:100%}
      .hr-person-actions a, .hr-person-actions button{flex:1;justify-content:center;padding:7px 11px;font-size:12.5px}
    }
    @media(max-width: 480px) {
      .hr-grid{grid-template-columns:1fr}
      .hr-section h3{font-size:14px}
      .hr-company-header{flex-direction:column;align-items:flex-start;gap:6px}
      .hr-csv-progress{top:0}
    }

    /* ===== Reduced motion ===== */
    @media(prefers-reduced-motion: reduce) {
      .hr-grid>.card, .hr-skel, .hr-progress-fill::after, .hr-pill.pending::before, .hr-pill.live::before, .hr-btn.spinning::before, .hr-inc-tbl tr.just-saved, .hr-csv-tbl tr.just-updated { animation: none !important; }
      .hr-tabs button, .hr-btn, .hr-bar button, .hr-grid>.card, .hr-csv-tbl tbody tr, .hr-inc-tbl tbody tr { transition: none !important; }
    }
  </style>`);

  /* ================================================================
     HELPERS (unchanged signatures)
     ================================================================ */
  const send = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const ext = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const find = words => 'https://www.linkedin.com/search/results/people/?keywords=' + encodeURIComponent(words);
  const isLinkedInUrl = u => /^https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[^/?#\s]+/i.test(String(u || ''));

  /* New helpers for UI */
  const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
  const hueOf = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 200 + (h % 100); };
  const fmtTime = ms => { const s = Math.floor(ms / 1000); if (s < 60) return `${s}s`; const m = Math.floor(s / 60); return `${m}m ${s % 60}s`; };

  /* ================================================================
     PAGE: HR DASHBOARD
     ================================================================ */
  pages.hr = async () => {
    /* Skeleton while loading */
    view().innerHTML = `
      <div class="hero">
        <div><h1>HR and talent</h1><p class="sub">Loading recruiting contacts…</p></div>
      </div>
      <div class="hr-tabs" role="tablist">
        <button class="active">HR contacts</button>
        <button>Incomplete</button>
      </div>
      <div class="hr-grid">
        ${Array.from({ length: 6 }, () => `
          <div class="hr-skel-card">
            <div class="hr-skel hr-skel-head"></div>
            <div class="hr-skel hr-skel-line"></div>
            <div class="hr-skel hr-skel-line w40"></div>
          </div>`).join('')}
      </div>`;

    let people, incomplete;
    try {
      const res = await Promise.all([
        api('/messages/hr/dashboard'),
        api('/messages/hr/incomplete').catch(() => ({ people: [] })),
      ]);
      people = res[0].people || [];
      incomplete = res[1].people || [];
    } catch (e) {
      view().innerHTML = `
        <div class="hero"><div><h1>HR and talent</h1></div></div>
        <div class="hr-empty error">
          <div class="hr-empty-icon">⚠️</div>
          <h3>Could not load HR dashboard</h3>
          <p>${esc(e.message || 'Please try again.')}</p>
          <button class="hr-btn pri" onclick="route()">Retry</button>
        </div>`;
      return;
    }

    let company = '', ids = null, notes = new Map();
    const names = [...new Set(people.map(p => p.company))].sort();
    const incompleteState = { rows: incomplete.map(r => ({ ...r, saved: false, status: 'idle', error: '' })) };

    view().innerHTML = `
      <div class="hero">
        <div>
          <h1>HR and talent</h1>
          <p class="sub">${people.length} recruiting contacts at ${names.length} product companies.</p>
        </div>
      </div>

      <div class="hr-tabs" role="tablist">
        <button data-hrtab="contacts" class="active">
          HR contacts <span class="hr-tab-count">${people.length}</span>
        </button>
        <button data-hrtab="incomplete">
          Incomplete <span class="hr-tab-count" id="hr-inc-count">${incomplete.length}</span>
        </button>
      </div>

      <div id="hr-tab-contacts">
        <!-- Import from CSV -->
        <div class="hr-section">
          <h3>Import from CSV</h3>
          <p class="sub">Upload a CSV containing LinkedIn profile URLs (e.g. your Connections.csv export). Each URL is scraped for name, current role, company and experience.</p>
          <input id="hr-csv" type="file" accept=".csv,.txt" aria-label="CSV file">
          <div id="hr-csvout" role="status" style="margin-top:12px"></div>
        </div>

        <!-- Add profile details -->
        <div class="hr-section">
          <h3>Add profile details</h3>
          <p class="sub">Paste the LinkedIn profile URL. The server tries to fetch it automatically. If LinkedIn blocks the request, paste the profile text too as a fallback.</p>
          <div class="hr-bar">
            <input id="hr-purl" type="url" placeholder="https://www.linkedin.com/in/name" aria-label="LinkedIn URL">
          </div>
          <textarea id="hr-ptext" rows="6" style="width:100%;margin-top:8px" aria-label="Profile text" placeholder="Optional — paste profile text only if the URL fetch fails"></textarea>
          <div class="hr-bar">
            <button id="hr-pgo" class="hr-btn pri">Extract details</button>
          </div>
          <div id="hr-pout" role="status" style="margin-top:12px"></div>
        </div>

        <!-- Openings -->
        <div class="hr-section">
          <h3>Openings from the last 2 days</h3>
          <div class="hr-bar">
            <button id="hr-latest" class="hr-btn pri">Show SDE, AI engineer and Guidewire jobs</button>
          </div>
          <div id="hr-latestout" role="status" style="margin-top:12px"></div>
        </div>

        <!-- Jobs for resume -->
        <div class="hr-section">
          <h3>Jobs for your resume</h3>
          <p class="sub">Choose a PDF or TXT file and the search starts. The text goes to your AI provider.</p>
          <input id="hr-cv" type="file" accept=".pdf,.txt" aria-label="Resume file">
          <div id="hr-cvout" role="status" style="margin-top:12px"></div>
        </div>

        <!-- Filters -->
        <div class="hr-bar" style="margin-top:14px">
          <input id="hr-q" type="search" placeholder="Search name or current role" aria-label="Search">
          <select id="hr-co" aria-label="Company">
            <option value="">All companies</option>
            ${names.map(n => `<option>${esc(n)}</option>`).join('')}
          </select>
        </div>

        <!-- AI filter bar -->
        <div class="hr-bar">
          <input id="hr-ask" placeholder="e.g. technical recruiters who hire AI engineers" aria-label="Ask AI">
          <button data-ai="filter" class="hr-btn">AI filter</button>
          <button data-ai="shortlist" class="hr-btn">AI shortlist</button>
          <button id="hr-clear" class="hr-btn">Clear AI</button>
        </div>

        <!-- Jobs search -->
        <div class="hr-bar">
          <input id="hr-role" placeholder="Job role, e.g. AI engineer" aria-label="Job role">
          <button id="hr-jobs" class="hr-btn pri">Find recent openings</button>
        </div>

        <div id="hr-openings"></div>
        <div id="hr-ai-summary"></div>
        <p class="sub" id="hr-count" role="status" style="margin:14px 0 4px;font-weight:600"></p>
        <div id="hr-list"></div>
      </div>

      <div id="hr-tab-incomplete" hidden>
        <div class="hr-section">
          <h3>Incomplete profiles (<span id="hr-inc-count2">${incomplete.length}</span>)</h3>
          <p class="sub">These connections are missing a company name or current role. Scrape from the LinkedIn URL to fill in the fields, or edit them manually and save.</p>
          <div class="hr-bar">
            <button id="hr-inc-scrapeall" class="hr-btn pri">Scrape all with URLs</button>
            <button id="hr-inc-saveall" class="hr-btn" disabled>Save all</button>
          </div>
          <div id="hr-inc-status" role="status" style="margin-top:10px"></div>
          <div style="overflow-x:auto;margin-top:10px">
            <table class="hr-inc-tbl">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>URL</th>
                  <th>Company</th>
                  <th>Current role</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody id="hr-inc-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    /* ================================================================
       TAB SWITCHING
       ================================================================ */
    $$('[data-hrtab]').forEach(b => b.onclick = () => {
      $$('[data-hrtab]').forEach(x => x.classList.toggle('active', x === b));
      $('#hr-tab-contacts').hidden = b.dataset.hrtab !== 'contacts';
      $('#hr-tab-incomplete').hidden = b.dataset.hrtab !== 'incomplete';
    });

    /* ================================================================
       INCOMPLETE TAB
       ================================================================ */
    const updateIncCount = () => {
      const remaining = incompleteState.rows.filter(r => !r.saved).length;
      const a = $('#hr-inc-count'), b = $('#hr-inc-count2');
      if (a) a.textContent = String(remaining);
      if (b) b.textContent = String(remaining);
    };

    const incRow = r => {
      const statusCls = r.saved ? 'ok' : r.status === 'ok' ? 'ok' : r.status === 'error' ? 'error' : r.status === 'scraping' ? 'pending' : 'pending';
      const statusText = r.saved ? '✓ Saved' : r.status === 'ok' ? '✓ Scraped' : r.status === 'error' ? '✗ ' + (r.error || 'Failed') : r.status === 'scraping' ? 'Scraping…' : '';
      return `<tr data-incid="${r.id}" class="${r.saved ? 'hr-inc-saved' : ''}">
        <td data-label="Name">
          <input type="text" data-field="name" value="${esc(r.name || '')}" placeholder="Name" class="hr-inc-inp" ${r.saved ? 'disabled' : ''}>
        </td>
        <td data-label="URL">
          <div class="hr-inc-url">
            <input type="url" data-field="url" value="${esc(r.url || '')}" placeholder="https://linkedin.com/in/..." class="hr-inc-inp" ${r.saved ? 'disabled' : ''}>
            ${r.url ? ext(r.url, '↗') : ''}
          </div>
        </td>
        <td data-label="Company">
          <input type="text" data-field="company" value="${esc(r.company || '')}" placeholder="Company" class="hr-inc-inp" ${r.saved ? 'disabled' : ''}>
        </td>
        <td data-label="Current role">
          <input type="text" data-field="position" value="${esc(r.position || '')}" placeholder="Current role" class="hr-inc-inp" ${r.saved ? 'disabled' : ''}>
        </td>
        <td data-label="Actions">
          <div class="hr-inc-actions">
            <button class="btn sm" data-incscrape="${r.id}" ${r.saved ? 'disabled' : ''}>Scrape</button>
            <button class="btn sm" data-incsaved="${r.id}" ${r.saved ? 'disabled' : ''}>${r.saved ? 'Saved' : 'Save'}</button>
            <span data-incstat="${r.id}" class="hr-inc-stat sub">${statusText}</span>
          </div>
        </td>
      </tr>`;
    };

    const refreshSaveAllBtn = () => {
      const btn = $('#hr-inc-saveall');
      if (!btn) return;
      const saveable = [...document.querySelectorAll('#hr-inc-tbody tr[data-incid]')].filter(tr => {
        const id = +tr.dataset.incid;
        const row = incompleteState.rows.find(r => r.id === id);
        if (!row || row.saved) return false;
        const g = f => tr.querySelector(`[data-field="${f}"]`)?.value.trim() || '';
        return g('name') && g('company') && g('position') && isLinkedInUrl(g('url'));
      });
      btn.disabled = saveable.length === 0;
      btn.textContent = saveable.length ? `Save all (${saveable.length})` : 'Save all';
    };

    const paintIncomplete = () => {
      const tb = $('#hr-inc-tbody');
      if (!tb) return;
      tb.innerHTML = incompleteState.rows.length
        ? incompleteState.rows.map(incRow).join('')
        : `<tr><td colspan="5" style="padding:32px;text-align:center">
            <div class="hr-empty-icon" style="font-size:32px">🎉</div>
            <div style="font-weight:700;margin-top:6px">No incomplete profiles</div>
            <p class="sub" style="margin:4px 0 0">Every connection has a company and current role.</p>
          </td></tr>`;
      updateIncCount();
      refreshSaveAllBtn();
    };
    paintIncomplete();

    $('#hr-inc-tbody').oninput = () => refreshSaveAllBtn();

    $('#hr-tab-incomplete').onclick = async e => {
      /* ===== Single scrape ===== */
      const scrapeBtn = e.target.closest('[data-incscrape]');
      if (scrapeBtn) {
        const id = +scrapeBtn.dataset.incscrape;
        const row = incompleteState.rows.find(r => r.id === id);
        const tr = scrapeBtn.closest('tr');
        if (!row || !tr) return;
        const urlInp = tr.querySelector('[data-field="url"]');
        const url = urlInp ? urlInp.value.trim() : '';
        if (!isLinkedInUrl(url)) { toast('Enter a valid LinkedIn profile URL first.', 'error'); return; }

        const statEl = tr.querySelector(`[data-incstat="${id}"]`);
        scrapeBtn.disabled = true;
        scrapeBtn.classList.add('spinning');
        scrapeBtn.textContent = 'Scraping';
        if (statEl) statEl.innerHTML = '<span class="hr-pill pending">Scraping…</span>';
        row.status = 'scraping';

        try {
          const { profile } = await send('/messages/hr/profile', { url, text: '' });
          const setVal = (field, val) => {
            if (!val) return;
            const inp = tr.querySelector(`[data-field="${field}"]`);
            if (inp) { inp.value = val; }
          };
          setVal('name', profile.name);
          setVal('company', profile.company);
          setVal('position', profile.position);
          if (profile.name || profile.company || profile.position) {
            if (statEl) statEl.innerHTML = '<span class="hr-pill ok">Scraped</span>';
            row.status = 'ok';
            row.name = profile.name || row.name;
            row.company = profile.company || row.company;
            row.position = profile.position || row.position;
          } else {
            if (statEl) statEl.innerHTML = '<span class="hr-pill error">No data</span>';
            row.status = 'error';
            row.error = 'No data returned';
          }
          refreshSaveAllBtn();
        } catch (x) {
          if (statEl) statEl.innerHTML = `<span class="hr-pill error">${esc(x.message || 'Failed')}</span>`;
          row.status = 'error';
          row.error = x.message || 'Failed';
        }
        scrapeBtn.disabled = false;
        scrapeBtn.classList.remove('spinning');
        scrapeBtn.textContent = 'Scrape';
        return;
      }

      /* ===== Single save ===== */
      const saveBtn = e.target.closest('[data-incsaved]');
      if (saveBtn) {
        const id = +saveBtn.dataset.incsaved;
        const row = incompleteState.rows.find(r => r.id === id);
        const tr = saveBtn.closest('tr');
        if (!row || !tr) return;
        const g = f => tr.querySelector(`[data-field="${f}"]`)?.value.trim() || '';
        const name = g('name'), url = g('url'), company = g('company'), position = g('position');
        const statEl = tr.querySelector(`[data-incstat="${id}"]`);
        if (!name || !company || !position) {
          toast('Name, company and current role are all required.', 'error');
          return;
        }
        if (!isLinkedInUrl(url)) {
          toast('Enter a valid LinkedIn profile URL.', 'error');
          return;
        }
        saveBtn.disabled = true;
        saveBtn.classList.add('spinning');
        saveBtn.textContent = 'Saving';
        if (statEl) statEl.innerHTML = '<span class="hr-pill pending">Saving…</span>';

        try {
          await send('/messages/hr/incomplete/save', { id, name, url, company, position });
          row.saved = true;
          row.name = name; row.url = url; row.company = company; row.position = position;
          if (statEl) statEl.innerHTML = '<span class="hr-pill ok">Saved</span>';
          tr.classList.add('hr-inc-saved', 'just-saved');
          tr.querySelectorAll('input, button').forEach(el => el.disabled = true);
          updateIncCount();
          refreshSaveAllBtn();
          toast('Saved', 'success');
        } catch (x) {
          if (statEl) statEl.innerHTML = `<span class="hr-pill error">${esc(x.message || 'Failed')}</span>`;
          saveBtn.disabled = false;
          saveBtn.classList.remove('spinning');
          saveBtn.textContent = 'Save';
        }
        return;
      }
    };

    /* ===== Scrape all ===== */
    $('#hr-inc-scrapeall').onclick = async () => {
      const btn = $('#hr-inc-scrapeall');
      const stat = $('#hr-inc-status');
      if (!btn) return;

      const targets = [];
      for (const row of incompleteState.rows) {
        if (row.saved) continue;
        const tr = $(`tr[data-incid="${row.id}"]`);
        if (!tr) continue;
        const urlInput = tr.querySelector('[data-field="url"]');
        const url = urlInput ? urlInput.value.trim() : '';
        if (!isLinkedInUrl(url)) continue;
        targets.push({ row, url, tr });
      }

      if (!targets.length) {
        stat.innerHTML = '<p class="sub">No valid LinkedIn URLs to scrape. Fill in the URL fields first.</p>';
        return;
      }
      if (targets.length > 10 && !confirm(`Scrape ${targets.length} profiles? This may take a few minutes.`)) return;

      btn.disabled = true;
      btn.classList.add('spinning');

      const urlToTargets = new Map();
      for (const t of targets) {
        if (!urlToTargets.has(t.url)) urlToTargets.set(t.url, []);
        urlToTargets.get(t.url).push(t);
      }
      const uniqueUrls = [...urlToTargets.keys()];

      const startedAt = Date.now();
      stat.innerHTML = `<div class="hr-progress">
        <div class="hr-progress-text"><span>Scraping 0 / ${targets.length}</span><span>0%</span></div>
        <div class="hr-progress-bar"><div class="hr-progress-fill" style="width:0%"></div></div>
      </div>`;

      const ticker = setInterval(() => {
        const done = targets.filter(t => t.row.status !== 'idle').length;
        const pct = Math.round((done / targets.length) * 100);
        const elapsed = fmtTime(Date.now() - startedAt);
        stat.innerHTML = `<div class="hr-progress">
          <div class="hr-progress-text"><span>Scraping ${done} / ${targets.length} · ${elapsed}</span><span>${pct}%</span></div>
          <div class="hr-progress-bar"><div class="hr-progress-fill" style="width:${pct}%"></div></div>
        </div>`;
      }, 500);

      /* Mark targets as scraping */
      targets.forEach(t => {
        t.row.status = 'scraping';
        const statEl = t.tr.querySelector(`[data-incstat="${t.row.id}"]`);
        if (statEl) statEl.innerHTML = '<span class="hr-pill pending">Scraping…</span>';
      });

      const CHUNK = 3;
      for (let i = 0; i < uniqueUrls.length; i += CHUNK) {
        const chunk = uniqueUrls.slice(i, i + CHUNK);
        try {
          const { results } = await send('/messages/hr/bulk-profile', { urls: chunk });
          results.forEach(res => {
            const ts = urlToTargets.get(res.url) || [];
            ts.forEach(t => {
              const statEl = t.tr.querySelector(`[data-incstat="${t.row.id}"]`);
              if (res.ok && res.profile) {
                const p = res.profile;
                const setVal = (field, val) => {
                  if (!val) return;
                  const inp = t.tr.querySelector(`[data-field="${field}"]`);
                  if (inp) inp.value = val;
                };
                setVal('name', p.name);
                setVal('company', p.company);
                setVal('position', p.position);
                if (statEl) statEl.innerHTML = '<span class="hr-pill ok">Scraped</span>';
                t.row.status = 'ok';
              } else {
                if (statEl) statEl.innerHTML = `<span class="hr-pill error">${esc(res.error || 'Failed')}</span>`;
                t.row.status = 'error';
                t.row.error = res.error || 'Failed';
              }
            });
          });
          refreshSaveAllBtn();
        } catch (x) {
          chunk.forEach(u => {
            const ts = urlToTargets.get(u) || [];
            ts.forEach(t => {
              const statEl = t.tr.querySelector(`[data-incstat="${t.row.id}"]`);
              if (statEl) statEl.innerHTML = `<span class="hr-pill error">${esc(x.message || 'Failed')}</span>`;
              t.row.status = 'error';
              t.row.error = x.message || 'Failed';
            });
          });
          refreshSaveAllBtn();
        }
        if (i + CHUNK < uniqueUrls.length) await new Promise(r => setTimeout(r, 500));
      }

      clearInterval(ticker);
      const ok = targets.filter(t => t.row.status === 'ok').length;
      const fail = targets.filter(t => t.row.status === 'error').length;
      stat.innerHTML = `<div class="hr-ai-summary" style="background:color-mix(in srgb,var(--green) 8%,var(--surface));border-color:color-mix(in srgb,var(--green) 30%,var(--line))">
        <span>✅</span>
        <span><b>${ok} scraped</b> · ${fail} failed · Review the fields and save each row, or use Save all.</span>
      </div>`;
      refreshSaveAllBtn();
      btn.disabled = false;
      btn.classList.remove('spinning');
      toast(`Scrape complete: ${ok} ok, ${fail} failed`, fail ? 'error' : 'success');
    };

    /* ===== Save all ===== */
    $('#hr-inc-saveall').onclick = async () => {
      const btn = $('#hr-inc-saveall');
      if (!btn) return;
      const items = [];
      for (const row of incompleteState.rows) {
        if (row.saved) continue;
        const tr = $(`tr[data-incid="${row.id}"]`);
        if (!tr) continue;
        const g = f => tr.querySelector(`[data-field="${f}"]`)?.value.trim() || '';
        const name = g('name'), url = g('url'), company = g('company'), position = g('position');
        if (!name || !company || !position || !isLinkedInUrl(url)) continue;
        items.push({ id: row.id, name, url, company, position });
      }
      if (!items.length) { toast('No complete rows to save.', 'error'); return; }

      btn.disabled = true;
      btn.classList.add('spinning');
      const origText = btn.textContent;
      btn.textContent = 'Saving…';

      try {
        const r = await send('/messages/hr/incomplete/bulk-save', { items });
        toast(`Saved: ${r.updated} updated${r.failed ? `, ${r.failed} failed` : ''}`, r.failed ? 'error' : 'success');
        items.forEach(it => {
          const row = incompleteState.rows.find(x => x.id === it.id);
          if (!row) return;
          row.saved = true;
          row.name = it.name; row.url = it.url; row.company = it.company; row.position = it.position;
          const tr = $(`tr[data-incid="${row.id}"]`);
          if (tr) {
            tr.classList.add('hr-inc-saved', 'just-saved');
            tr.querySelectorAll('input, button').forEach(el => el.disabled = true);
            const statEl = tr.querySelector(`[data-incstat="${row.id}"]`);
            if (statEl) statEl.innerHTML = '<span class="hr-pill ok">Saved</span>';
          }
        });
        updateIncCount();
        refreshSaveAllBtn();
      } catch (x) {
        toast(x.message || 'Save failed', 'error');
      } finally {
        btn.disabled = false;
        btn.classList.remove('spinning');
        btn.textContent = origText;
      }
    };

    /* ================================================================
       CONTACTS TAB
       ================================================================ */
    const readResume = async file => {
      if (!/\.pdf$/i.test(file.name)) return file.text();
      const cdn = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
      if (!window.pdfjsLib) await new Promise((ok, fail) => document.head.append(Object.assign(document.createElement('script'), { src: cdn + 'pdf.min.js', onload: ok, onerror: () => fail(new Error('Could not load the PDF reader.')) })));
      pdfjsLib.GlobalWorkerOptions.workerSrc = cdn + 'pdf.worker.min.js';
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      let text = '';
      for (let i = 1; i <= Math.min(pdf.numPages, 6); i++) text += (await (await pdf.getPage(i)).getTextContent()).items.map(x => x.str).join(' ') + '\n';
      return text;
    };
    const applied = () => { try { return JSON.parse(localStorage.getItem('hr_applied')) || []; } catch { return []; } };

    /* ===== Resume → jobs ===== */
    $('#hr-cv').onchange = async e => {
      const input = e.target, file = input.files[0], out = $('#hr-cvout');
      if (!file) return;
      input.disabled = true;
      out.innerHTML = `<div class="hr-empty" style="padding:24px"><div class="hr-empty-icon">📄</div><p class="sub">Reading your resume and searching…</p></div>`;
      try {
        const { titles, jobs } = await send('/messages/hr/resume-jobs', { resume: await readResume(file) });
        const done = applied();
        out.innerHTML = `
          <div class="hr-ai-summary">
            <span>🎯</span>
            <span>Searched for: <b>${esc(titles.join(', '))}</b></span>
          </div>
          <div class="hr-grid">
            ${jobs.map(j => `
              <div class="card">
                <b style="font-size:14px">${esc(j.title)}</b>
                <div style="display:flex;gap:6px;align-items:center;margin-top:4px">
                  <span class="hr-pill ok">${j.score}/100 match</span>
                  <span class="sub" style="font-size:11.5px">Dated ${esc(j.date)}</span>
                </div>
                <div class="sub" style="font-size:12.5px;line-height:1.45;margin-top:6px">${esc(j.why)}</div>
                <div class="hr-person-actions">
                  <a href="${esc(j.url)}" target="_blank" rel="noopener noreferrer">↗ Open and apply</a>
                  <button data-applied="${esc(j.url)}" ${done.includes(j.url) ? 'disabled' : ''}>${done.includes(j.url) ? '✓ Applied' : 'Mark as applied'}</button>
                </div>
              </div>
            `).join('') || `<div class="hr-empty" style="grid-column:1/-1">
              <div class="hr-empty-icon">🔍</div>
              <h3>No matching openings</h3>
              <p>No roles dated in the last 4 days. Try again tomorrow.</p>
            </div>`}
          </div>`;
      } catch (x) {
        out.innerHTML = `<div class="hr-empty error"><div class="hr-empty-icon">⚠️</div><p>${esc(x.message || 'Search failed')}</p></div>`;
      }
      input.disabled = false;
      input.value = '';
    };

    $('#hr-cvout').onclick = e => {
      const b = e.target.closest('[data-applied]');
      if (!b) return;
      try { localStorage.setItem('hr_applied', JSON.stringify([...applied(), b.dataset.applied])); } catch {}
      b.disabled = true;
      b.textContent = '✓ Applied';
      toast('Marked as applied', 'success');
    };

    /* ===== Latest jobs ===== */
    $('#hr-latest').onclick = async e => {
      const btn = e.currentTarget, out = $('#hr-latestout');
      btn.disabled = true;
      btn.classList.add('spinning');
      const origText = btn.textContent;
      btn.textContent = 'Searching';
      out.innerHTML = `<div class="hr-grid">${Array.from({ length: 3 }, () => `
        <div class="hr-skel-card">
          <div class="hr-skel hr-skel-head"></div>
          <div class="hr-skel hr-skel-line"></div>
          <div class="hr-skel hr-skel-line w40"></div>
        </div>`).join('')}</div>`;
      try {
        const { groups, partial } = await send('/messages/hr/latest-jobs', {});
        out.innerHTML = (partial ? '<div class="hr-ai-summary" style="background:color-mix(in srgb,var(--gold) 8%,var(--surface));border-color:color-mix(in srgb,var(--gold) 30%,var(--line))"><span>⚠️</span><span>Some searches failed, so this list is incomplete.</span></div>' : '') +
          groups.map(g => `
            <div class="hr-company-header">
              <h3>${esc(g.role)} <span class="hr-co-count">${g.jobs.length}</span></h3>
            </div>
            <div class="hr-grid">
              ${g.jobs.map(j => `
                <div class="card">
                  <a href="${esc(j.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:600;font-size:13.5px;color:var(--pri);text-decoration:none">${esc(j.title)}</a>
                  <div class="sub" style="font-size:11.5px">Dated ${esc(j.date)}</div>
                </div>
              `).join('') || '<p class="sub" style="grid-column:1/-1">No dated openings found.</p>'}
            </div>`).join('');
      } catch (x) {
        out.innerHTML = `<div class="hr-empty error"><div class="hr-empty-icon">⚠️</div><p>${esc(x.message || 'Search failed')}</p></div>`;
      }
      btn.disabled = false;
      btn.classList.remove('spinning');
      btn.textContent = origText;
    };

    /* ===== Extract profile ===== */
    $('#hr-pgo').onclick = async e => {
      const btn = e.currentTarget, out = $('#hr-pout');
      btn.disabled = true;
      btn.classList.add('spinning');
      const origText = btn.textContent;
      btn.textContent = 'Extracting';
      out.innerHTML = `<div class="hr-empty" style="padding:24px"><div class="hr-empty-icon">⚙️</div><p class="sub">Fetching profile details…</p></div>`;

      try {
        const { profile: p } = await send('/messages/hr/profile', { url: $('#hr-purl').value, text: $('#hr-ptext').value });
        const rows = [
          ['Full name', p.name], ['Headline', p.headline], ['Location', p.location], ['About', p.about],
          ['Current role', p.position], ['Company', p.company], ['Since', p.started],
          ['Experience', (p.experience || []).join('; ')],
          ['Education', (p.education || []).join('; ')],
          ['Skills', (p.skills || []).join(', ')],
          ['Profile URL', p.url],
        ];
        out.innerHTML = `
          <div class="hr-csv-tbl" style="overflow:hidden">
            <table class="hr-csv-tbl">
              <tbody>
                ${rows.map(([k, v]) => `
                  <tr>
                    <th style="width:28%;background:var(--soft);text-align:left;padding:9px 12px;font-size:12px;font-weight:700;color:var(--mut);text-transform:uppercase;letter-spacing:.03em">${k}</th>
                    <td style="padding:9px 12px">${esc(v) || '<span class="sub">—</span>'}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
          <div class="hr-bar" style="margin-top:12px">
            <button id="hr-psave" class="hr-btn pri">Save to my connections</button>
          </div>`;
        $('#hr-psave').onclick = async () => {
          try {
            const r = await send('/messages/hr/profile/save', p);
            toast(r.updated ? 'Connection updated' : 'Connection added', 'success');
            route();
          } catch (x) { toast(x.message || 'Save failed', 'error'); }
        };
      } catch (x) {
        out.innerHTML = `<div class="hr-empty error"><div class="hr-empty-icon">⚠️</div><p>${esc(x.message || 'Extract failed')}</p></div>`;
      }
      btn.disabled = false;
      btn.classList.remove('spinning');
      btn.textContent = origText;
    };

    /* ===== CSV import ===== */
    const csvState = { rows: [], urls: [] };
    $('#hr-csv').onchange = async e => {
      const input = e.target, file = input.files[0], out = $('#hr-csvout');
      if (!file) return;
      input.disabled = true;
      out.innerHTML = `<div class="hr-empty" style="padding:24px"><div class="hr-empty-icon">📂</div><p class="sub">Reading file…</p></div>`;

      let text = '';
      try { text = await file.text(); } catch (x) {
        out.innerHTML = `<div class="hr-empty error"><p>Could not read the file: ${esc(x.message)}</p></div>`;
        input.disabled = false;
        return;
      }

      const normUrl = u => {
        const m = /^https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([^/?#\s]+)/i.exec(String(u || '').trim());
        return m ? `https://www.linkedin.com/in/${m[1]}` : '';
      };
      const urls = [...new Set(
        [...text.matchAll(/https?:\/\/[^\s,"']*linkedin\.com\/in\/[^\s,"']+/gi)]
          .map(m => normUrl(m[0]))
          .filter(Boolean)
      )];

      if (!urls.length) {
        out.innerHTML = `<div class="hr-empty error"><div class="hr-empty-icon">⚠️</div><p>No LinkedIn profile URLs found in the file.</p></div>`;
        input.disabled = false;
        return;
      }
      if (urls.length > 200) {
        out.innerHTML = `<div class="hr-empty error"><div class="hr-empty-icon">⚠️</div><p>Found ${urls.length} URLs — too many for one upload (max 200). Split the file and try again.</p></div>`;
        input.disabled = false;
        return;
      }
      if (urls.length > 50 && !confirm(`Found ${urls.length} URLs. This will take a while and may hit LinkedIn rate limits. Continue?`)) {
        out.innerHTML = `<div class="hr-empty"><p class="sub">Cancelled.</p></div>`;
        input.disabled = false;
        return;
      }

      csvState.urls = urls;
      csvState.rows = urls.map(u => ({ url: u, status: 'pending', profile: null, error: '' }));

      const rowHtml = r => {
        const cls = r.status === 'ok' ? 'just-updated' : '';
        if (r.status === 'pending') {
          return `<tr class="${cls}">
            <td>${ext(r.url, r.url.replace('https://www.linkedin.com/in/', ''))}</td>
            <td><span class="hr-pill pending">Pending</span></td>
            <td colspan="4" class="sub">Waiting…</td>
          </tr>`;
        }
        if (r.status === 'error') {
          return `<tr class="${cls}">
            <td>${ext(r.url, 'Profile')}</td>
            <td><span class="hr-pill error">Error</span></td>
            <td colspan="4" class="sub" style="color:var(--red)">${esc(r.error)}</td>
          </tr>`;
        }
        return `<tr class="${cls}">
          <td>${ext(r.url, r.url.replace('https://www.linkedin.com/in/', ''))}</td>
          <td><span class="hr-pill ok">OK</span></td>
          <td>${esc(r.profile.name || '')}</td>
          <td>${esc(r.profile.position || r.profile.headline || '')}</td>
          <td>${esc(r.profile.company || '')}</td>
          <td>${esc((r.profile.experience || []).join(' | '))}</td>
        </tr>`;
      };

      out.innerHTML = `
        <div class="hr-csv-progress" id="hr-csv-progress">
          <div class="hr-csv-progress-head">
            <div class="hr-csv-progress-title">
              <span class="hr-pill live">Scraping</span>
              <span id="hr-csvcount">0 / ${urls.length}</span>
            </div>
            <div class="hr-csv-progress-time" id="hr-csvtime">0s</div>
          </div>
          <div class="hr-progress-bar"><div class="hr-progress-fill" id="hr-csvfill" style="width:0%"></div></div>
        </div>
        <div style="overflow-x:auto;margin-bottom:12px">
          <table class="hr-csv-tbl">
            <thead><tr><th>URL</th><th>Status</th><th>Name</th><th>Current role</th><th>Company</th><th>Experience</th></tr></thead>
            <tbody id="hr-csvtbody">${csvState.rows.map(rowHtml).join('')}</tbody>
          </table>
        </div>
        <div class="hr-bar">
          <button id="hr-csvsave" disabled class="hr-btn pri">Save successful (0)</button>
          <button id="hr-csvdl" disabled class="hr-btn">Download results CSV</button>
        </div>`;

      const refreshButtons = () => {
        const okCount = csvState.rows.filter(r => r.status === 'ok').length;
        const saveBtn = $('#hr-csvsave'), dlBtn = $('#hr-csvdl');
        if (saveBtn) { saveBtn.textContent = `Save successful (${okCount})`; saveBtn.disabled = okCount === 0; }
        if (dlBtn) dlBtn.disabled = okCount === 0 && csvState.rows.every(r => r.status !== 'error');
      };

      out.onclick = async e => {
        const save = e.target.closest('#hr-csvsave');
        const dl = e.target.closest('#hr-csvdl');
        if (save) {
          const profiles = csvState.rows.filter(r => r.status === 'ok' && r.profile.name && r.profile.company && r.profile.position).map(r => r.profile);
          if (!profiles.length) { toast('No complete profiles to save — need name, company and current role.', 'error'); return; }
          save.disabled = true;
          save.classList.add('spinning');
          try {
            const r = await send('/messages/hr/bulk-save', { profiles });
            toast(`Saved: ${r.updated} updated, ${r.added} added${r.failed ? `, ${r.failed} failed` : ''}`, 'success');
          } catch (x) { toast(x.message || 'Save failed', 'error'); }
          save.disabled = false;
          save.classList.remove('spinning');
        }
        if (dl) {
          const rows = [['URL', 'Name', 'Current role', 'Company', 'Experience', 'Status']];
          csvState.rows.forEach(r => {
            if (r.status === 'ok') rows.push([r.url, r.profile.name || '', r.profile.position || '', r.profile.company || '', (r.profile.experience || []).join(' | '), 'OK']);
            else if (r.status === 'error') rows.push([r.url, '', '', '', '', 'ERROR: ' + r.error]);
          });
          const csv = rows.map(row => row.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
          const blob = new Blob([csv], { type: 'text/csv' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `hr-profiles-${new Date().toISOString().slice(0, 10)}.csv`;
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
        }
      };

      const startedAt = Date.now();
      const ticker = setInterval(() => {
        const cnt = $('#hr-csvcount');
        const time = $('#hr-csvtime');
        const fill = $('#hr-csvfill');
        if (!cnt) return;
        const done = csvState.rows.filter(r => r.status !== 'pending').length;
        const ok = csvState.rows.filter(r => r.status === 'ok').length;
        const pct = Math.round((done / csvState.rows.length) * 100);
        const sec = fmtTime(Date.now() - startedAt);
        cnt.textContent = `${done} / ${csvState.rows.length} · ${ok} ✓`;
        if (time) time.textContent = sec;
        if (fill) fill.style.width = pct + '%';
      }, 500);

      const CHUNK = 3;
      for (let i = 0; i < csvState.urls.length; i += CHUNK) {
        const chunk = csvState.urls.slice(i, i + CHUNK);
        try {
          const { results } = await send('/messages/hr/bulk-profile', { urls: chunk });
          results.forEach(r => {
            const idx = csvState.rows.findIndex(x => x.url === r.url);
            if (idx < 0) return;
            if (r.ok) { csvState.rows[idx].status = 'ok'; csvState.rows[idx].profile = r.profile; }
            else { csvState.rows[idx].status = 'error'; csvState.rows[idx].error = r.error || 'Scrape failed'; }
            const tr = $('#hr-csvtbody')?.children[idx];
            if (tr) tr.outerHTML = rowHtml(csvState.rows[idx]);
          });
          refreshButtons();
        } catch (x) {
          chunk.forEach(u => {
            const idx = csvState.rows.findIndex(r => r.url === u);
            if (idx >= 0 && csvState.rows[idx].status === 'pending') {
              csvState.rows[idx].status = 'error';
              csvState.rows[idx].error = x.message;
              const tr = $('#hr-csvtbody')?.children[idx];
              if (tr) tr.outerHTML = rowHtml(csvState.rows[idx]);
            }
          });
          refreshButtons();
        }
        if (i + CHUNK < csvState.urls.length) await new Promise(r => setTimeout(r, 500));
      }

      clearInterval(ticker);
      const progressEl = $('#hr-csv-progress');
      if (progressEl) {
        const ok = csvState.rows.filter(r => r.status === 'ok').length;
        const err = csvState.rows.filter(r => r.status === 'error').length;
        progressEl.innerHTML = `
          <div class="hr-csv-progress-head">
            <div class="hr-csv-progress-title">
              <span class="hr-pill ${err > 0 ? 'error' : 'ok'}">${err > 0 ? 'Partial' : 'Done'}</span>
              <span>${ok} ✓ / ${err} ✗ (${csvState.rows.length} total)</span>
            </div>
            <div class="hr-csv-progress-time">${fmtTime(Date.now() - startedAt)}</div>
          </div>`;
      }
      input.disabled = false;
    };

    /* ================================================================
       CONTACTS LIST
       ================================================================ */
    const visible = () => {
      const q = $('#hr-q').value.trim().toLowerCase();
      const list = people.filter(p => (!company || p.company === company) && (!ids || ids.has(p.id)) && `${p.name} ${p.position}`.toLowerCase().includes(q));
      return ids ? list.sort((a, b) => (notes.get(b.id)?.fit || 0) - (notes.get(a.id)?.fit || 0)) : list;
    };

    const card = p => {
      const n = notes.get(p.id);
      const hue = hueOf(p.name || '');
      const fitClass = n?.fit >= 75 ? 'high' : n?.fit >= 50 ? 'medium' : 'low';
      return `<div class="card">
        <div class="hr-person-head">
          <span class="hr-avatar" style="--hue:${hue}">${esc(initials(p.name))}</span>
          <div style="flex:1;min-width:0">
            <span class="hr-person-name">${esc(p.name)}</span>
            <span class="hr-person-role">${esc(p.position)}</span>
          </div>
        </div>
        <div class="hr-person-meta">
          <span class="tag">${esc(p.company)}</span>
          <span class="tag">${esc(p.band)} yrs</span>
          ${p.starred ? '<span class="tag" style="background:color-mix(in srgb,var(--gold) 15%,var(--soft));color:var(--gold)">⭐ Shortlisted</span>' : ''}
        </div>
        ${n?.why ? `<div class="hr-person-fit"><b>Fit ${n.fit}/100</b> — ${esc(n.why)}</div>` : ''}
        ${p.email ? `<a href="mailto:${esc(p.email)}" style="font-size:12px;color:var(--pri);text-decoration:none">📧 ${esc(p.email)}</a>` : ''}
        <div class="hr-person-actions">
          ${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">↗ Open LinkedIn</a>` : `<a href="${esc(find(`${p.name} ${p.company}`))}" target="_blank" rel="noopener noreferrer">🔍 Search LinkedIn</a>`}
          <button data-star="${p.id}" ${p.starred ? 'disabled' : ''}>${p.starred ? '✓ Shortlisted' : '⭐ Add to shortlist'}</button>
        </div>
      </div>`;
    };

    function paint() {
      const list = visible();
      const groups = {};
      list.forEach(p => (groups[p.company] ||= []).push(p));
      const cntEl = $('#hr-count');
      if (cntEl) cntEl.textContent = `Showing ${list.length} of ${people.length} contacts`;
      const listEl = $('#hr-list');
      if (!listEl) return;

      /* AI summary */
      const summaryEl = $('#hr-ai-summary');
      if (summaryEl) {
        if (ids) {
          const top = list.slice(0, 3);
          summaryEl.innerHTML = `<div class="hr-ai-summary">
            <span>✨</span>
            <span><b>AI ${ids.size > list.length ? 'filtered' : 'shortlisted'} ${list.length}</b> contact${list.length === 1 ? '' : 's'}. Top picks: ${top.map(p => esc(p.name)).join(', ') || '—'}</span>
          </div>`;
        } else summaryEl.innerHTML = '';
      }

      listEl.innerHTML = Object.entries(groups).sort((a, b) => ids ? 0 : b[1].length - a[1].length)
        .map(([c, g]) => `
          <div class="hr-company-header">
            <h3>${esc(c)} <span class="hr-co-count">${g.length}</span></h3>
            <a href="${esc(find(`${c} talent acquisition`))}" target="_blank" rel="noopener noreferrer">Find more recruiters on LinkedIn →</a>
          </div>
          <div class="hr-grid">${g.map(card).join('')}</div>`).join('')
        || `<div class="hr-empty">
            <div class="hr-empty-icon">🔍</div>
            <h3>No contacts match</h3>
            <p>Clear the filters, or import a newer connections CSV.</p>
          </div>`;
    }

    const qEl = $('#hr-q'); if (qEl) qEl.oninput = paint;
    $('#hr-co').onchange = e => { company = e.target.value; paint(); };
    $('#hr-clear').onclick = () => {
      ids = null;
      notes = new Map();
      paint();
      toast('AI filters cleared', 'success');
    };

    $$('[data-ai]').forEach(btn => btn.onclick = async () => {
      btn.disabled = true;
      btn.classList.add('spinning');
      const cntEl = $('#hr-count');
      if (cntEl) cntEl.textContent = 'Analysing…';
      try {
        const { picks } = await send('/messages/hr/ai', { mode: btn.dataset.ai, prompt: $('#hr-ask').value });
        ids = new Set(picks.map(x => x.id));
        notes = new Map(picks.map(x => [x.id, x]));
        toast(`${picks.length} contact${picks.length === 1 ? '' : 's'} picked`, 'success');
      } catch (x) { toast(x.message || 'AI failed', 'error'); }
      btn.disabled = false;
      btn.classList.remove('spinning');
      paint();
    });

    $('#hr-jobs').onclick = async e => {
      const btn = e.currentTarget, out = $('#hr-openings');
      const count = n => people.filter(p => p.company === n).length;
      const companies = company ? [company] : [...names].sort((a, b) => count(b) - count(a)).slice(0, 8);
      btn.disabled = true;
      btn.classList.add('spinning');
      const origText = btn.textContent;
      btn.textContent = 'Searching';
      out.innerHTML = `<div class="hr-grid">${Array.from({ length: 3 }, () => `
        <div class="hr-skel-card">
          <div class="hr-skel hr-skel-head"></div>
          <div class="hr-skel hr-skel-line"></div>
        </div>`).join('')}</div>`;
      try {
        const { results } = await send('/messages/hr/jobs', { companies, role: $('#hr-role').value });
        out.innerHTML = `<div class="hr-grid">${results.map(r => `
          <div class="card">
            <b style="font-size:14px">${esc(r.company)}</b>
            ${r.jobs.map(j => `<div style="margin-top:6px"><a href="${esc(j.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:600;color:var(--pri);text-decoration:none">${esc(j.title)}</a><div class="sub" style="font-size:11.5px">Dated ${esc(j.date)}</div></div>`).join('')
              || `<div class="sub" style="margin-top:6px">${r.error ? '⚠️ Search failed. Try again.' : 'No dated openings found.'}</div>`}
          </div>`).join('')}</div>`;
      } catch (x) {
        out.innerHTML = `<div class="hr-empty error"><div class="hr-empty-icon">⚠️</div><p>${esc(x.message || 'Search failed')}</p></div>`;
      }
      btn.disabled = false;
      btn.classList.remove('spinning');
      btn.textContent = origText;
    };

    $('#hr-list').onclick = async e => {
      const b = e.target.closest('[data-star]');
      if (!b) return;
      b.disabled = true;
      try {
        await send(`/people/${+b.dataset.star}/star`, {});
        people.find(p => p.id === +b.dataset.star).starred = true;
        b.textContent = '✓ Shortlisted';
        toast('Added to shortlist', 'success');
      } catch (x) {
        b.disabled = false;
        toast(x.message || 'Could not add', 'error');
      }
    };

    paint();
  };

  if (location.hash.startsWith('#/hr')) route();
})();