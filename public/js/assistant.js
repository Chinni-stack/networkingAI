// Assistant page (#/assistant): a chat box that runs the app for you (find people, shortlist, draft, track follow-ups).
// Load after best.js and BEFORE ai-features.js. Reuses: $, $$, api, esc, toast, view, pages, TITLES, route (from app.js).
(() => {
  /* ================================================================
     HELPERS (unchanged signatures)
     ================================================================ */
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const sv = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
  const ss = k => { try { return sessionStorage.getItem(k) || ''; } catch { return ''; } };
  const ssv = (k, v) => { try { sessionStorage.setItem(k, v); } catch { /* ignore */ } };
  const post = (p, b) => api('/messages' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';

  /* ================================================================
     ENHANCED STYLES
     ================================================================ */
  document.head.insertAdjacentHTML('beforeend', `<style>
    /* ===== Base (preserved from original) ===== */
    .as-log{display:grid;gap:12px;margin:14px 0;min-height:120px}
    .as-msg{padding:10px 14px;border-radius:12px;max-width:min(760px,100%);overflow-wrap:anywhere}
    .as-msg.me{background:var(--pri);color:#fff;justify-self:end;white-space:pre-wrap}
    .as-msg.bot{background:var(--surface);border:1px solid var(--line);justify-self:start;width:min(760px,100%)}
    .as-people{padding-left:20px;display:grid;gap:6px;margin:10px 0 0}
    .as-draft{margin-top:10px;display:grid;gap:6px}
    .as-draft textarea,.as-form textarea,.as-form input{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:9px 12px;outline:0;width:100%;font:inherit;color:var(--tx);resize:vertical}
    .as-form textarea:focus,.as-form input:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .as-form{display:grid;gap:10px}
    .as-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .as-chip{border:1px solid var(--line);background:var(--surface);color:var(--tx);border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer;text-align:left}
    .as-send{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end}

    /* ===== Animations ===== */
    @keyframes as-fade-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
    @keyframes as-fade-in{from{opacity:0}to{opacity:1}}
    @keyframes as-pop-in{from{opacity:0;transform:scale(.94) translateY(6px)}to{opacity:1;transform:none}}
    @keyframes as-pulse{0%,100%{opacity:1}50%{opacity:.55}}
    @keyframes as-dot{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-4px);opacity:1}}
    @keyframes as-spin{to{transform:rotate(360deg)}}
    @keyframes as-ping{0%{box-shadow:0 0 0 0 currentColor}80%,100%{box-shadow:0 0 0 8px transparent}}
    @keyframes as-shine{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
    @keyframes as-slide-in-right{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:none}}
    @keyframes as-slide-in-left{from{opacity:0;transform:translateX(-20px)}to{opacity:1;transform:none}}

    /* ===== Enhanced message bubbles ===== */
    .as-msg{position:relative;animation:as-fade-up .35s cubic-bezier(.2,.7,.3,1) both;line-height:1.55;font-size:14px}
    .as-msg.me{animation:as-slide-in-right .35s cubic-bezier(.2,.7,.3,1) both;border-bottom-right-radius:4px;box-shadow:0 2px 8px -2px color-mix(in srgb,var(--pri) 50%,transparent)}
    .as-msg.bot{animation:as-slide-in-left .35s cubic-bezier(.2,.7,.3,1) both;border-bottom-left-radius:4px}

    /* Avatar + bubble row */
    .as-row{display:flex;gap:10px;align-items:flex-start;animation:as-fade-up .35s cubic-bezier(.2,.7,.3,1) both}
    .as-row.me{flex-direction:row-reverse}
    .as-avatar{width:32px;height:32px;border-radius:50%;flex:none;display:grid;place-items:center;font-size:15px;font-weight:700;box-shadow:0 2px 6px -2px rgba(0,0,0,.3)}
    .as-avatar.bot{background:linear-gradient(135deg,#38bdf8,#8b5cf6);color:#fff}
    .as-avatar.me{background:linear-gradient(135deg,var(--pri),var(--acc));color:#fff}
    .as-bubble-wrap{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1;max-width:min(760px,100%)}
    .as-meta{font-size:10.5px;color:var(--mut);font-weight:600;padding:0 6px;letter-spacing:.02em}
    .as-row.me .as-meta{text-align:right}

    /* ===== Typing indicator ===== */
    .as-typing{display:inline-flex;gap:4px;align-items:center;padding:4px 0}
    .as-typing i{width:7px;height:7px;border-radius:50%;background:var(--pri);animation:as-dot 1.4s ease-in-out infinite}
    .as-typing i:nth-child(2){animation-delay:.2s}
    .as-typing i:nth-child(3){animation-delay:.4s}

    /* ===== Action pills ===== */
    .as-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}
    .as-action{display:inline-flex;align-items:center;gap:5px;padding:4px 11px;border-radius:999px;font-size:11.5px;font-weight:700;background:color-mix(in srgb,var(--pri) 12%,var(--soft));color:var(--pri);border:1px solid color-mix(in srgb,var(--pri) 30%,transparent);animation:as-pop-in .4s cubic-bezier(.34,1.56,.64,1) both}
    .as-action:nth-child(2){animation-delay:.06s}
    .as-action:nth-child(3){animation-delay:.12s}
    .as-action:nth-child(4){animation-delay:.18s}
    .as-action:nth-child(5){animation-delay:.24s}
    .as-action::before{content:'✓';font-size:10px}

    /* ===== People cards inside bot responses ===== */
    .as-people{list-style:none;padding:0;display:grid;gap:8px;margin:12px 0 0}
    .as-person{display:flex;gap:10px;align-items:center;padding:10px 12px;background:var(--soft);border-radius:10px;border-left:3px solid var(--pri);transition:transform .15s ease,box-shadow .2s ease;animation:as-pop-in .4s cubic-bezier(.34,1.56,.64,1) both}
    .as-person:nth-child(2){animation-delay:.05s}
    .as-person:nth-child(3){animation-delay:.1s}
    .as-person:nth-child(4){animation-delay:.15s}
    .as-person:nth-child(5){animation-delay:.2s}
    .as-person:nth-child(6){animation-delay:.25s}
    .as-person:hover{transform:translateX(3px);box-shadow:0 4px 12px -4px color-mix(in srgb,var(--pri) 40%,transparent)}
    .as-person-av{width:34px;height:34px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:700;font-size:12.5px;color:#fff;background:linear-gradient(135deg,#38bdf8,#8b5cf6)}
    .as-person-info{flex:1;min-width:0}
    .as-person-name{display:block;font-weight:700;font-size:13.5px;color:var(--tx);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .as-person-name a{color:var(--pri);text-decoration:none}
    .as-person-name a:hover{text-decoration:underline}
    .as-person-role{display:block;font-size:12px;color:var(--mut);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .as-person-band{flex:none;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--pri) 15%,transparent);color:var(--pri)}

    /* ===== Draft cards ===== */
    .as-draft{margin-top:10px;display:grid;gap:8px;padding:12px;background:var(--soft);border-radius:10px;border-left:3px solid var(--accent,var(--acc));animation:as-pop-in .4s cubic-bezier(.34,1.56,.64,1) both}
    .as-draft:nth-child(2){animation-delay:.05s}
    .as-draft:nth-child(3){animation-delay:.1s}
    .as-draft-head{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}
    .as-draft-to{font-weight:700;font-size:13px;color:var(--tx)}
    .as-draft-to span{color:var(--mut);font-weight:500}
    .as-draft textarea{width:100%;background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:10px 12px;font:inherit;font-size:13px;color:var(--tx);resize:none;line-height:1.55;min-height:96px}
    .as-draft-actions{display:flex;gap:6px;flex-wrap:wrap}
    .as-draft .btn.sm{padding:5px 11px;font-size:12px;border-radius:999px}
    .as-draft-note{font-size:11.5px;color:var(--mut);margin-top:4px;display:flex;align-items:center;gap:5px}

    /* ===== Copy button feedback ===== */
    .as-copy{transition:background .2s ease,color .2s ease,border-color .2s ease}
    .as-copy.copied{background:var(--green);color:#fff;border-color:var(--green)}

    /* ===== Suggestion chips ===== */
    .as-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .as-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--surface);color:var(--tx);border-radius:999px;padding:8px 14px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-align:left;transition:all .18s ease;position:relative;overflow:hidden}
    .as-chip:hover{border-color:var(--pri);color:var(--pri);transform:translateY(-1px);box-shadow:0 4px 12px -6px color-mix(in srgb,var(--pri) 50%,transparent)}
    .as-chip:active{transform:translateY(0) scale(.98)}
    .as-chip::before{content:'💡';font-size:13px;flex:none}
    .as-chip::after{content:'';position:absolute;inset:0;background:linear-gradient(120deg,transparent 30%,color-mix(in srgb,var(--pri) 20%,transparent) 50%,transparent 70%);transform:translateX(-100%);transition:transform .6s ease}
    .as-chip:hover::after{transform:translateX(100%)}

    /* ===== Empty state ===== */
    .as-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:60px 20px;text-align:center;background:var(--surface);border:1px dashed var(--line);border-radius:12px;margin:14px 0}
    .as-empty-icon{font-size:44px;opacity:.75}
    .as-empty h3{font-size:16px;margin:0;color:var(--tx)}
    .as-empty p{margin:0;color:var(--mut);font-size:13px;max-width:340px}

    /* ===== Send bar (sticky input) ===== */
    .as-send{display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end;position:sticky;bottom:0;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(10px);padding-top:12px;margin-top:14px;border-top:1px solid var(--line);z-index:5}
    .as-input-wrap{position:relative}
    .as-send textarea{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:11px 42px 11px 14px;outline:0;width:100%;font:inherit;color:var(--tx);resize:none;min-height:52px;max-height:180px;transition:border-color .18s ease,box-shadow .18s ease;line-height:1.5;display:block;overflow-y:auto}
    .as-send textarea:focus{border-color:var(--pri);box-shadow:0 0 0 3px color-mix(in srgb,var(--pri) 22%,transparent)}
    .as-char-count{position:absolute;right:12px;bottom:8px;font-size:10.5px;color:var(--mut);font-weight:600;pointer-events:none;font-variant-numeric:tabular-nums}
    .as-char-count.warn{color:var(--gold)}
    .as-char-count.over{color:var(--red)}
    .as-send-actions{display:flex;gap:6px;align-items:center;flex-direction:column}
    .as-send-actions .btn{padding:10px 18px;border-radius:999px;font-weight:700;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
    .as-send-actions .btn.spinning::before{content:'';display:inline-block;width:12px;height:12px;border:2px solid currentColor;border-top-color:transparent;border-radius:50%;animation:as-spin .8s linear infinite;margin-right:2px}
    .as-send-actions .btn:disabled{opacity:.55;cursor:not-allowed}

    /* ===== Sticky "scroll to bottom" button ===== */
    .as-scroll-btn{position:fixed;right:24px;bottom:120px;width:40px;height:40px;border-radius:50%;border:1px solid var(--pri);background:var(--surface);color:var(--pri);cursor:pointer;display:grid;place-items:center;opacity:0;transform:translateY(8px);transition:opacity .2s,transform .2s;pointer-events:none;z-index:6;box-shadow:0 6px 18px -6px color-mix(in srgb,var(--pri) 40%,transparent);font-weight:700;font-size:15px}
    .as-scroll-btn.show{opacity:1;transform:none;pointer-events:auto}
    .as-scroll-btn:hover{background:var(--pri);color:#fff;transform:translateY(-2px)}

    /* ===== Personal details collapsible ===== */
    details.as-details{background:var(--surface);border:1px solid var(--line);border-radius:10px;padding:0;overflow:hidden;margin-bottom:12px}
    details.as-details summary{cursor:pointer;padding:12px 16px;font-weight:600;font-size:13.5px;display:flex;align-items:center;gap:8px;list-style:none;transition:background .15s ease}
    details.as-details summary::-webkit-details-marker{display:none}
    details.as-details summary:hover{background:var(--soft)}
    details.as-details summary::before{content:'▸';display:inline-block;transition:transform .2s ease;color:var(--pri);font-size:14px}
    details.as-details[open] summary::before{transform:rotate(90deg)}
    details.as-details summary .as-badge{margin-left:auto;display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--green) 14%,transparent);color:var(--green)}
    details.as-details summary .as-badge.unsaved{background:color-mix(in srgb,var(--gold) 14%,transparent);color:var(--gold)}
    details.as-details .as-form{padding:0 16px 16px}
    details.as-details .as-form label{font-size:12.5px;font-weight:600;color:var(--mut);display:flex;flex-direction:column;gap:5px}
    details.as-details .as-form label span{font-weight:400;font-size:11.5px}

    /* ===== Save indicator for personal details ===== */
    .as-save-ind{font-size:11px;color:var(--green);font-weight:700;opacity:0;transition:opacity .25s ease;margin-left:6px}
    .as-save-ind.show{opacity:1}

    /* ===== Error message ===== */
    .as-msg.bot.error{border-color:var(--red);background:color-mix(in srgb,var(--red) 8%,var(--surface))}
    .as-retry{display:inline-flex;align-items:center;gap:6px;margin-top:8px;padding:6px 12px;border:1px solid var(--red);background:transparent;color:var(--red);border-radius:999px;font-size:12px;font-weight:600;cursor:pointer;transition:all .18s ease}
    .as-retry:hover{background:var(--red);color:#fff}

    /* ===== Responsive ===== */
    @media(max-width: 700px) {
      .as-send{grid-template-columns:1fr;gap:8px}
      .as-send-actions{flex-direction:row;justify-content:stretch}
      .as-send-actions .btn{flex:1;justify-content:center}
      .as-send textarea{font-size:16px} /* prevent iOS zoom */
      .as-avatar{width:28px;height:28px;font-size:13px}
      .as-msg{font-size:13.5px;padding:9px 12px}
      .as-bubble-wrap{max-width:100%}
      .as-people{gap:6px}
      .as-person{padding:8px 10px}
      .as-person-av{width:30px;height:30px;font-size:11.5px}
      .as-person-band{font-size:10px;padding:1px 6px}
      .as-chip{font-size:12px;padding:7px 12px}
      .as-scroll-btn{right:16px;bottom:100px;width:36px;height:36px;font-size:13px}
      .as-draft textarea{font-size:13px;min-height:80px}
      .as-draft-actions .btn{flex:1;justify-content:center}
    }
    @media(max-width: 420px) {
      .as-actions{gap:4px}
      .as-action{font-size:11px;padding:3px 9px}
      .as-person-name{font-size:13px}
      .as-person-role{font-size:11.5px}
    }

    /* ===== Reduced motion ===== */
    @media(prefers-reduced-motion: reduce) {
      .as-msg, .as-row, .as-action, .as-person, .as-draft, .as-typing i, .as-chip::after { animation: none !important; }
      .as-person, .as-chip, .as-send textarea, .as-scroll-btn, .as-copy, .as-retry, .as-msg { transition: none !important; }
    }
  </style>`);

  /* ================================================================
     NAV INJECTION (unchanged)
     ================================================================ */
  for (const sel of ['#nav', '#tabs']) {
    const h = $(sel);
    if (h) h.insertAdjacentHTML('beforeend', `<a href="#/assistant" data-nav="assistant">${ICON}<span>Assistant</span></a>`);
  }
  TITLES.assistant = 'Assistant';

  /* ================================================================
     CONSTANTS
     ================================================================ */
  const IDEAS = [
    'Shortlist 5 senior people at my top company and draft referral messages for Software Engineer',
    'Who are my most senior AI contacts?',
    'Give me an overview of my network',
    'What follow-ups are due today?'
  ];

  const LOG_KEY = 'assistant_log_v1';
  let LOG = []; // { role, text, actions, people, drafts, pending, error, ts }

  /* Restore log from session (survives page refresh, cleared on tab close) */
  try {
    const saved = ss(LOG_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) LOG = parsed;
    }
  } catch { /* ignore corrupt data */ }

  const saveLog = () => {
    try { ssv(LOG_KEY, JSON.stringify(LOG.slice(-30))); } catch { /* ignore quota */ }
  };

  /* ================================================================
     HELPERS
     ================================================================ */
  const fmtTime = ts => {
    if (!ts) return '';
    const d = new Date(ts);
    const h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0');
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${m} ${ampm}`;
  };

  const initials = name => (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
  const hueOf = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 200 + (h % 100); };

  const linkify = text => String(text || '').split(/(https?:\/\/[^\s]+)/g).map((part, i) => {
    if (i % 2 === 0) return esc(part).replace(/\n/g, '<br>');
    return `<a href="${esc(part)}" target="_blank" rel="noopener noreferrer">${esc(part)}</a>`;
  }).join('');

  /* ================================================================
     BOT MESSAGE RENDERER
     ================================================================ */
  const botHtml = m => {
    if (m.pending) {
      return `<div class="as-typing" aria-label="Assistant is typing"><i></i><i></i><i></i></div>`;
    }
    const cls = m.error ? ' as-msg bot error' : ' as-msg bot';
    const content = m.text ? linkify(m.text) : '';
    const actions = m.actions && m.actions.length
      ? `<div class="as-actions">${m.actions.map(a => `<span class="as-action">${esc(a)}</span>`).join('')}</div>`
      : '';
    const people = m.people && m.people.length
      ? `<ul class="as-people">${m.people.map(p => `
          <li class="as-person">
            <span class="as-person-av" style="background:linear-gradient(135deg,hsl(${hueOf(p.name || '')} 70% 55%),hsl(${hueOf(p.name || '') + 40} 65% 42%))">${esc(initials(p.name))}</span>
            <div class="as-person-info">
              <span class="as-person-name">${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>` : esc(p.name)}</span>
              <span class="as-person-role">${esc(p.position) || '-'} at ${esc(p.company) || '-'}</span>
            </div>
            <span class="as-person-band">${esc(p.band)} yrs</span>
          </li>`).join('')}</ul>`
      : '';
    const drafts = m.drafts && m.drafts.length
      ? m.drafts.map(d => `
          <div class="as-draft">
            <div class="as-draft-head">
              <div class="as-draft-to">${esc(d.name)} <span>— draft message</span></div>
            </div>
            <textarea rows="5" readonly aria-label="Draft message for ${esc(d.name)}">${esc(d.message)}</textarea>
            <div class="as-draft-actions">
              <button class="btn sm as-copy" data-copy>📋 Copy</button>
              <button class="btn sm" data-select-draft>Select all</button>
            </div>
          </div>`).join('') +
        `<div class="as-draft-note"><span>🔒</span><span>Drafts only. Review each one and send it yourself.</span></div>`
      : '';
    const retry = m.error
      ? `<button class="as-retry" data-retry="${esc(m._retryText || '')}">↻ Try again</button>`
      : '';

    return `<div class="${cls.trim()}">${content}${actions}${people}${drafts}${retry}</div>`;
  };

  /* ================================================================
     RENDER LOG
     ================================================================ */
  const renderLog = () => {
    const log = $('#as-log');
    if (!log) return;
    if (!LOG.length) {
      log.innerHTML = `
        <div class="as-empty">
          <div class="as-empty-icon">💬</div>
          <h3>Ask me anything about your network</h3>
          <p>I can search your connections, shortlist people, draft referral messages, and track follow-ups — all without sending anything on your behalf.</p>
        </div>`;
      return;
    }
    log.innerHTML = LOG.map((m, i) => {
      const ts = m.ts ? `<span class="as-meta">${fmtTime(m.ts)}</span>` : '';
      if (m.role === 'user') {
        return `
          <div class="as-row me">
            <div class="as-avatar me" aria-hidden="true">👤</div>
            <div class="as-bubble-wrap">
              <div class="as-msg me">${esc(m.text)}</div>
              ${ts}
            </div>
          </div>`;
      }
      return `
        <div class="as-row">
          <div class="as-avatar bot" aria-hidden="true">🤖</div>
          <div class="as-bubble-wrap">
            ${botHtml(m)}
            ${ts}
          </div>
        </div>`;
    }).join('');

    /* Auto-scroll to bottom */
    requestAnimationFrame(() => {
      const send = $('.as-send');
      if (!send) return;
      const nearBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 200;
      if (nearBottom || LOG[LOG.length - 1]?.pending) {
        log.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' });
      }
    });
  };

  /* ================================================================
     PERSONAL DETAILS STATE
     ================================================================ */
  const detailsBadge = () => {
    const name = ls('pro_name');
    const about = ls('pro_about');
    const badge = $('#as-details-badge');
    if (!badge) return;
    if (name || about) {
      badge.className = 'as-badge';
      badge.textContent = '✓ Saved';
    } else {
      badge.className = 'as-badge unsaved';
      badge.textContent = 'Needs info';
    }
  };

  /* ================================================================
     PAGE: ASSISTANT
     ================================================================ */
  pages.assistant = async () => {
    view().innerHTML = `
      <div id="as-root">
        <div class="hero">
          <div>
            <h1>Assistant</h1>
            <p class="sub">Ask in plain English. The assistant searches your network, manages your shortlist, writes referral drafts and adds people to Follow-ups. It never sends anything.</p>
          </div>
        </div>

        <details class="as-details" ${ls('pro_name') ? '' : 'open'}>
          <summary>
            Your details
            <span class="sub" style="font-weight:400;color:var(--mut);font-size:12px">(needed for drafts)</span>
            <span class="as-badge" id="as-details-badge">Needs info</span>
          </summary>
          <div class="as-form">
            <label>Your name
              <input id="as-name" placeholder="e.g. Priya Sharma" maxlength="80" value="${esc(ls('pro_name'))}" autocomplete="name">
            </label>
            <label>A few facts about you <span>(facts only, never invented)</span>
              <textarea id="as-about" rows="3" maxlength="600" placeholder="e.g. Software engineer with 2 years of ML experience in Python">${esc(ls('pro_about'))}</textarea>
            </label>
            <div style="display:flex;justify-content:flex-end;font-size:12px;color:var(--mut)">
              <span class="as-save-ind" id="as-save-ind">✓ Saved</span>
            </div>
          </div>
        </details>

        <div class="as-chips" id="as-ideas"></div>
        <div class="as-log" id="as-log"></div>

        <div class="card as-send">
          <div class="as-input-wrap">
            <textarea id="as-in" rows="2" maxlength="600" placeholder="Ask something, e.g. Shortlist 3 senior people at Acme and draft messages for ML Engineer"></textarea>
            <span class="as-char-count" id="as-char-count">0 / 600</span>
          </div>
          <div class="as-send-actions">
            <button class="btn pri" id="as-go">Send ↑</button>
            <button class="btn" id="as-clear" title="Clear conversation">🗑</button>
          </div>
        </div>
      </div>

      <button class="as-scroll-btn" id="as-scroll" aria-label="Scroll to latest message" title="Scroll to latest">↓</button>
    `;

    const root = $('#as-root'), log = $('#as-log'), inputEl = $('#as-in'), goBtn = $('#as-go'), clearBtn = $('#as-clear'), chipsEl = $('#as-ideas'), charEl = $('#as-char-count'), scrollBtn = $('#as-scroll');

    const me = () => ({ name: ($('#as-name').value || '').trim(), about: ($('#as-about').value || '').trim() });

    /* ================================================================
       SUGGESTION CHIPS
       ================================================================ */
    const renderChips = () => {
      if (!chipsEl) return;
      if (LOG.length) { chipsEl.innerHTML = ''; return; }
      chipsEl.innerHTML = IDEAS.map(t => `<button class="as-chip" data-idea="${esc(t)}">${esc(t)}</button>`).join('');
    };

    /* ================================================================
       AUTO-GROW TEXTAREA + CHAR COUNTER
       ================================================================ */
    const autoGrow = () => {
      if (!inputEl) return;
      inputEl.style.height = 'auto';
      inputEl.style.height = Math.min(180, Math.max(52, inputEl.scrollHeight)) + 'px';
    };
    const updateChar = () => {
      if (!charEl || !inputEl) return;
      const n = inputEl.value.length;
      charEl.textContent = `${n} / 600`;
      charEl.classList.remove('warn', 'over');
      if (n > 550) charEl.classList.add('over');
      else if (n > 450) charEl.classList.add('warn');
    };
    if (inputEl) {
      inputEl.addEventListener('input', () => { autoGrow(); updateChar(); });
      updateChar();
    }

    /* ================================================================
       SCROLL-TO-BOTTOM BUTTON
       ================================================================ */
    const onScroll = () => {
      if (!scrollBtn) return;
      const nearBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 260;
      scrollBtn.classList.toggle('show', !nearBottom && LOG.length > 1);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    if (scrollBtn) scrollBtn.onclick = () => {
      log.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    };

    /* ================================================================
       PAINT (combines log + chips + scroll state)
       ================================================================ */
    const paint = () => {
      renderLog();
      renderChips();
      updateScrollBtn();
    };
    const updateScrollBtn = () => {
      if (!scrollBtn) return;
      const nearBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 260;
      scrollBtn.classList.toggle('show', !nearBottom && LOG.length > 1);
    };

    /* ================================================================
       SEND MESSAGE
       ================================================================ */
    let busy = false;
    const send = async text => {
      text = (text || '').trim();
      if (!text || busy) return;
      busy = true;
      if (goBtn) { goBtn.disabled = true; goBtn.classList.add('spinning'); }
      if (inputEl) inputEl.value = '';
      autoGrow();
      updateChar();

      const history = LOG.filter(m => !m.pending && !m.error).slice(-6).map(m => ({ role: m.role, text: m.text }));
      LOG.push({ role: 'user', text, ts: Date.now() });
      LOG.push({ role: 'assistant', text: '', pending: true, ts: Date.now() });
      saveLog();
      paint();

      try {
        const r = await post('/assistant', { message: text, history, sender: me(), today: today() });
        LOG[LOG.length - 1] = {
          role: 'assistant',
          text: r.reply || '',
          actions: r.actions || [],
          people: r.people || [],
          drafts: r.drafts || [],
          ts: Date.now(),
        };
      } catch (x) {
        LOG[LOG.length - 1] = {
          role: 'assistant',
          text: 'Sorry, that did not work: ' + (x.message || 'unknown error'),
          error: true,
          _retryText: text,
          ts: Date.now(),
        };
      }

      busy = false;
      if (goBtn) { goBtn.disabled = false; goBtn.classList.remove('spinning'); }
      saveLog();
      paint();
      if (inputEl) inputEl.focus();
    };

    /* ================================================================
       EVENT WIRING
       ================================================================ */
    if (goBtn) goBtn.onclick = () => send(inputEl.value);
    if (inputEl) inputEl.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        send(e.target.value);
      }
    });

    if (clearBtn) clearBtn.onclick = () => {
      if (!LOG.length) return;
      if (!confirm('Clear the conversation? This cannot be undone.')) return;
      LOG = [];
      saveLog();
      paint();
      toast('Conversation cleared', 'success');
    };

    /* Personal details */
    const nameEl = $('#as-name'), aboutEl = $('#as-about'), saveInd = $('#as-save-ind');
    const markSaved = () => {
      if (!saveInd) return;
      saveInd.classList.add('show');
      clearTimeout(saveInd._t);
      saveInd._t = setTimeout(() => saveInd.classList.remove('show'), 1400);
    };
    if (nameEl) nameEl.addEventListener('input', e => { sv('pro_name', e.target.value); detailsBadge(); markSaved(); });
    if (aboutEl) aboutEl.addEventListener('input', e => { sv('pro_about', e.target.value); detailsBadge(); markSaved(); });

    /* Event delegation on root */
    root.addEventListener('click', async e => {
      /* Idea chip */
      const idea = e.target.closest('[data-idea]');
      if (idea) { send(idea.dataset.idea); return; }

      /* Copy button */
      const c = e.target.closest('[data-copy]');
      if (c) {
        const ta = c.closest('.as-draft')?.querySelector('textarea');
        if (!ta) return;
        try {
          await navigator.clipboard.writeText(ta.value);
          c.textContent = '✓ Copied';
          c.classList.add('copied');
          setTimeout(() => {
            if (!c.isConnected) return;
            c.textContent = '📋 Copy';
            c.classList.remove('copied');
          }, 1400);
          toast('Copied', 'success');
        } catch {
          ta.select();
          toast('Press Ctrl+C to copy', 'info');
        }
        return;
      }

      /* Select all draft text */
      const sel = e.target.closest('[data-select-draft]');
      if (sel) {
        const ta = sel.closest('.as-draft')?.querySelector('textarea');
        if (ta) { ta.focus(); ta.select(); }
        return;
      }

      /* Retry failed message */
      const retry = e.target.closest('[data-retry]');
      if (retry) {
        const text = retry.dataset.retry;
        if (!text) return;
        /* Remove the failed assistant message + the previous user message (they'll be re-added by send) */
        if (LOG.length >= 2 && LOG[LOG.length - 1].error) {
          LOG.pop();
          if (LOG[LOG.length - 1]?.role === 'user') LOG.pop();
        }
        saveLog();
        paint();
        send(text);
        return;
      }
    });

    /* Details badge */
    detailsBadge();

    /* Keyboard: Esc blurs input */
    const keyHandler = e => {
      if (e.key === 'Escape' && document.activeElement === inputEl) {
        inputEl.blur();
      }
    };
    document.addEventListener('keydown', keyHandler);
    window._asKeyHandler = keyHandler;

    /* Initial paint */
    paint();

    /* Focus input on desktop */
    if (inputEl && window.innerWidth > 700) {
      setTimeout(() => { try { inputEl.focus({ preventScroll: true }); } catch {} }, 120);
    }

    /* Clean up scroll listener when navigating away */
    const cleanup = () => {
      window.removeEventListener('scroll', onScroll);
      if (window._asKeyHandler) {
        document.removeEventListener('keydown', window._asKeyHandler);
        window._asKeyHandler = null;
      }
    };
    /* Hook into hashchange for cleanup */
    const origHashHandler = () => {
      if (!location.hash.startsWith('#/assistant')) {
        cleanup();
        window.removeEventListener('hashchange', origHashHandler);
      }
    };
    window.addEventListener('hashchange', origHashHandler);
  };

  if (location.hash.startsWith('#/assistant')) route();
})();