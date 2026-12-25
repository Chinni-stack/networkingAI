// Referral drafts page. Loaded after app.js and reuses its helpers ($, $$, api, esc, I, view, toast, pages, TITLES).
(() => {
  const L = k => localStorage['ref_' + k] || '';
  const S = (k, v) => { localStorage['ref_' + k] = v; };
  const J = (k, fallback) => { try { return JSON.parse(localStorage.getItem('ref_' + k)) || fallback; } catch { return fallback; } };
  const saveJ = (k, v) => localStorage.setItem('ref_' + k, JSON.stringify(v));

  const DRAFTS = 'drafts';
  const SENT = 'sent';
  const HIST = 'hist_';
  const LAST = 'last_';
  const PAGE_SIZE = 5;

  const watchers = new Map();
  const stopAllWatchers = () => { watchers.forEach(t => clearInterval(t)); watchers.clear(); };

  // Prompt modes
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

  document.head.insertAdjacentHTML('beforeend', `<style>
    .rf-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .rf-grid label{display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:600;color:var(--mut)}
    .rf-w{grid-column:1/-1}
    .rf-grid input,.rf-grid textarea,.rf-grid select,.rf textarea{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:9px 12px;color:var(--tx);font:inherit;font-weight:400;outline:0;width:100%;resize:vertical}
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
    @media(max-width:700px){.rf-grid{grid-template-columns:1fr}}
  </style>`);

  for (const sel of ['#nav', '#tabs']) $(sel).insertAdjacentHTML('beforeend', `<a href="#/referral" data-nav="referral">${I.mail}<span>Referrals</span></a>`);
  TITLES.referral = 'Referrals';

  const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  pages.referral = async () => {
    stopAllWatchers();

    const d = await api('/people?starred=1&limit=10&sort=name');
    let status = { configured: false };
    try { status = await api('/messages/linkedin/status'); } catch { status = { configured: false }; }
    const configured = !!status.configured;

    const drafts = J(DRAFTS, {});
    const sent = J(SENT, {});
    const autoSend = L('autosend') === '1';
    const autoChat = L('autochat') === '1';
    const rows = d.rows || [];
    let mode = L('mode') || 'referral';
    if (!MODES[mode]) mode = 'referral';
    let page = 1;

    view().innerHTML = `<div class="hero"><div><h1>Referral messages</h1><p class="sub">AI drafts for your shortlisted people (up to 10). Pick a prompt mode, review each draft, and send it on LinkedIn.</p></div></div>
      ${!rows.length ? `<div class="card empty">No one shortlisted yet.<br><br><a class="btn pri" href="#/people">Go to People and star some</a></div>` : `
      <div class="card">
        <div class="rf-modes" id="rfModes">
          ${Object.entries(MODES).map(([k, m]) => `<button type="button" class="rf-mode ${k === mode ? 'active' : ''}" data-mode="${k}"><span class="ic">${m.icon}</span>${m.label}</button>`).join('')}
        </div>
        <div class="rf-mode-hint" id="rfModeHint"></div>
        <div class="rf-grid">
          <label>Your name<input id="rn" value="${esc(L('name'))}"></label>
          <label>Target / Goal<input id="rt" value="${esc(L('target'))}"></label>
          <label class="rf-w">About you (1-3 lines, facts only)<textarea id="ra" rows="3">${esc(L('about'))}</textarea></label>
          <label>Tone<select id="rtone">${[['friendly', 'Friendly'], ['formal', 'Formal'], ['direct', 'Short and direct']].map(([v, l]) => `<option value="${v}" ${L('tone') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <div style="display:flex;align-items:flex-end;gap:8px"><button class="btn pri" id="rgo">Generate drafts</button><button class="btn" id="rsendall" ${configured ? '' : 'disabled'}>Send all via LinkedIn</button></div>
        </div>
        <div class="rf-flag">
          <label><input type="checkbox" id="rf-autosend" ${autoSend ? 'checked' : ''} ${configured ? '' : 'disabled'}> Auto-send when drafts are ready</label>
          <label><input type="checkbox" id="rf-autochat" ${autoChat ? 'checked' : ''} ${configured ? '' : 'disabled'}> Auto-reply to responses</label>
        </div>
        ${configured ? '' : `<div class="rf-banner warn">LinkedIn sending is not configured on the server. Set UNIPILE_DSN, UNIPILE_ACCESS_TOKEN and UNIPILE_ACCOUNT_ID in <code>.env</code>, then restart the server. Copy + open profile still works.</div>`}
      </div>
      <div class="rf-bulk">
        <span class="sub" id="rfCount"></span>
        <button class="btn sm" id="rfPrev">← Prev</button>
        <button class="btn sm" id="rfNext">Next →</button>
      </div>
      <div class="rf-list" id="rl"></div>
      <div class="rf-pager" id="rfPager"></div>`}`;

    if (!rows.length) return;

    const byId = new Map(rows.map(r => [r.id, r]));
    const rowEl = id => $(`.rf[data-id="${id}"]`);
    const taEl = id => rowEl(id) && rowEl(id).querySelector('textarea');
    const statEl = id => rowEl(id) && rowEl(id).querySelector('[data-rstat]');

    const personCtx = x => `${x.name}${x.position ? ' — ' + x.position : ''}${x.company ? ' at ' + x.company : ''}`;

    const count = ta => {
      const c = ta.closest('.rf').querySelector('[data-cnt]');
      if (c) c.textContent = ta.value.trim() ? ta.value.trim().split(/\s+/).length + ' words' : '';
    };
    const setStat = (id, text) => { const el = statEl(id); if (el) el.textContent = text; };
    const saveDraft = (id, text) => {
      drafts[id] = text;
      saveJ(DRAFTS, drafts);
      const ta = taEl(id);
      if (ta) count(ta);
    };

    // ============ Mode handling ============
    const applyMode = (m) => {
      mode = m;
      S('mode', m);
      $$('#rfModes .rf-mode').forEach(b => b.classList.toggle('active', b.dataset.mode === m));
      const meta = MODES[m];
      $('#rfModeHint').textContent = `${meta.icon} ${meta.hint}`;
      const rt = $('#rt');
      const ra = $('#ra');
      if (rt && !rt.value.trim()) rt.placeholder = meta.defaultTarget;
      if (ra && !ra.value.trim()) ra.placeholder = meta.defaultAbout;
      // Update placeholders always to reflect mode
      if (rt) rt.placeholder = meta.defaultTarget;
      if (ra) ra.placeholder = meta.defaultAbout;
    };

    $('#rfModes').onclick = e => {
      const btn = e.target.closest('.rf-mode');
      if (!btn) return;
      applyMode(btn.dataset.mode);
    };
    applyMode(mode);

    // ============ Render rows with pagination ============
    const totalPages = () => Math.max(1, Math.ceil(rows.length / PAGE_SIZE));

    const renderRows = () => {
      const start = (page - 1) * PAGE_SIZE;
      const slice = rows.slice(start, start + PAGE_SIZE);
      const rl = $('#rl');
      rl.innerHTML = slice.map(x => `<div class="card rf" data-id="${x.id}">
        <div class="pt"><div class="pi"><b>${esc(x.name)}</b><small>${esc(x.position) || '-'} | ${esc(x.company) || '-'}</small></div><span class="tag">${esc(x.band)} yrs</span></div>
        <textarea rows="7" placeholder="Click Generate drafts to write this message...">${esc(drafts[x.id] || '')}</textarea>
        <div class="acts">
          <button class="btn sm" data-rshort>Make shorter</button>
          <button class="btn sm" data-rimprove>✨ Improve</button>
          <button class="btn sm" data-rcheck>Check draft</button>
          <button class="btn sm" data-rcopy>${I.copy || ''}Copy message</button>
          ${x.url ? `<a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${I.link || ''}Open profile</a>` : ''}
          <button class="btn sm" data-rsend ${configured ? '' : 'disabled'}>Send via LinkedIn</button>
          <span class="sub" data-cnt></span>
          <span class="rf-status" data-rstat></span>
        </div></div>`).join('');

      // Wire textarea events for newly rendered rows
      $$('#rl textarea').forEach(ta => {
        count(ta);
        ta.oninput = () => {
          count(ta);
          const id = ta.closest('.rf').dataset.id;
          drafts[id] = ta.value;
          saveJ(DRAFTS, drafts);
        };
      });

      // Restore sent status
      rows.forEach(x => { if (sent[x.id]) setStat(x.id, '✓ Sent on LinkedIn'); });

      // Update pagination UI
      const tp = totalPages();
      $('#rfPager').innerHTML = `
        <span class="info">Page ${page} of ${tp} · ${rows.length} people</span>
        <button class="btn sm" id="rfFirst" ${page === 1 ? 'disabled' : ''}>« First</button>
        <button class="btn sm" id="rfPrevPage" ${page === 1 ? 'disabled' : ''}>‹ Prev</button>
        ${Array.from({ length: tp }, (_, i) => i + 1).map(p => `<button class="btn sm ${p === page ? 'active' : ''}" data-page="${p}">${p}</button>`).join('')}
        <button class="btn sm" id="rfNextPage" ${page === tp ? 'disabled' : ''}>Next ›</button>
        <button class="btn sm" id="rfLast" ${page === tp ? 'disabled' : ''}>Last »</button>`;
      $('#rfCount').textContent = `Showing ${slice.length} of ${rows.length} people`;

      // Pagination events
      const goto = p => { page = Math.min(tp, Math.max(1, p)); renderRows(); };
      $('#rfFirst').onclick = () => goto(1);
      $('#rfPrevPage').onclick = () => goto(page - 1);
      $('#rfNextPage').onclick = () => goto(page + 1);
      $('#rfLast').onclick = () => goto(tp);
      $$('#rfPager button[data-page]').forEach(b => b.onclick = () => goto(Number(b.dataset.page)));

      // Top prev/next
      $('#rfPrev').onclick = () => goto(page - 1);
      $('#rfNext').onclick = () => goto(page + 1);
      $('#rfPrev').disabled = page === 1;
      $('#rfNext').disabled = page === tp;
    };

    renderRows();

    // ============ Send helpers ============
    const sendOne = async (x) => {
      const ta = taEl(x.id);
      const text = ta ? ta.value.trim() : '';
      if (!text) { setStat(x.id, '✗ No draft'); return false; }
      if (sent[x.id]) { setStat(x.id, '✓ Sent on LinkedIn'); return true; }

      setStat(x.id, 'Sending…');
      try {
        const r = await post('/messages/linkedin/send', { url: x.url, message: text });
        sent[x.id] = { chatId: r.chatId || '', at: Date.now() };
        saveJ(SENT, sent);
        setStat(x.id, '✓ Sent on LinkedIn');
        if (autoChat && r.chatId) startWatch(x.id, r.chatId);
        return true;
      } catch (e) {
        setStat(x.id, '✗ ' + e.message);
        return false;
      }
    };

    const sendAll = async () => {
      const btn = $('#rsendall');
      if (!btn || btn.disabled) return;
      const todo = rows.filter(x => {
        const ta = taEl(x.id);
        return ta && ta.value.trim() && !sent[x.id];
      });
      if (!todo.length) { toast('No unsent drafts. Generate drafts first.'); return; }
      if (todo.length > 1 && !confirm(`Send ${todo.length} messages on LinkedIn? Each message goes from your account.`)) return;

      btn.disabled = true;
      btn.textContent = `Sending 0/${todo.length}…`;
      let ok = 0;
      for (let i = 0; i < todo.length; i++) {
        const done = await sendOne(todo[i]);
        if (done) ok++;
        btn.textContent = `Sending ${i + 1}/${todo.length}…`;
        if (i < todo.length - 1) await sleep(2500);
      }
      btn.disabled = false;
      btn.textContent = 'Send all via LinkedIn';
      toast(`Sent ${ok}/${todo.length} on LinkedIn.`);
    };

    // ============ Auto-reply watcher ============
    function startWatch(id, chatId) {
      if (!autoChat || !chatId || watchers.has(id)) return;
      setStat(id, '✓ Sent — watching for replies…');
      const timer = setInterval(async () => {
        try {
          const since = Number(localStorage['ref_' + LAST + id] || 0);
          const r = await post('/messages/linkedin/check', { chatId, since });
          if (!r.messages || !r.messages.length) return;

          const hist = J(HIST + id, []);
          r.messages.forEach(m => hist.push(m));
          saveJ(HIST + id, hist);
          localStorage['ref_' + LAST + id] = r.latest;

          const hasInbound = r.messages.some(m => !m.fromMe);
          if (!hasInbound) return;

          setStat(id, '↩ Reply received — writing response…');
          const out = await post('/messages/linkedin/reply', { chatId, history: hist });
          if (out.stop) {
            clearInterval(timer);
            watchers.delete(id);
            setStat(id, '✓ Conversation finished');
            return;
          }
          if (out.sent) setStat(id, '✓ Sent — watching for replies…');
        } catch (e) {
          setStat(id, '⚠ ' + e.message);
        }
      }, 20000);
      watchers.set(id, timer);
    }

    const autoSendNow = async () => {
      if (!configured) return;
      const ready = rows.filter(x => {
        const ta = taEl(x.id);
        return ta && ta.value.trim() && !sent[x.id];
      });
      if (ready.length) { await sleep(1200); await sendAll(); }
    };

    // ============ Button wiring ============
    $('#rsendall').onclick = sendAll;

    $('#rf-autosend').onchange = e => {
      S('autosend', e.target.checked ? '1' : '');
      if (e.target.checked) autoSendNow();
    };
    $('#rf-autochat').onchange = e => {
      S('autochat', e.target.checked ? '1' : '');
      if (e.target.checked) {
        rows.forEach(x => { if (sent[x.id] && sent[x.id].chatId) startWatch(x.id, sent[x.id].chatId); });
      } else {
        stopAllWatchers();
      }
    };

    $('#rl').onclick = async e => {
      const row = e.target.closest('.rf');
      if (!row) return;
      const id = row.dataset.id;
      const x = byId.get(id);
      if (!x) return;
      const ta = row.querySelector('textarea');

      const copy = e.target.closest('[data-rcopy]');
      if (copy) {
        if (!ta.value.trim()) return toast('Generate a draft first');
        try { await navigator.clipboard.writeText(ta.value); toast('Message copied. Paste it into LinkedIn.'); }
        catch { toast('Copy failed'); }
        return;
      }

      const send = e.target.closest('[data-rsend]');
      if (send) {
        send.disabled = true;
        await sendOne(x);
        send.disabled = false;
        return;
      }

      const shorter = e.target.closest('[data-rshort]');
      if (shorter) {
        if (!ta.value.trim()) return toast('Generate a draft first');
        shorter.disabled = true; setStat(id, 'Shortening…');
        try {
          const r = await post('/messages/linkedin/ai-shorten', { text: ta.value.trim() });
          if (r.text) { ta.value = r.text; saveDraft(id, r.text); setStat(id, '✓ Shortened'); }
        } catch (err) { setStat(id, '✗ ' + err.message); }
        shorter.disabled = false;
        return;
      }

      const improve = e.target.closest('[data-rimprove]');
      if (improve) {
        if (!ta.value.trim()) return toast('Generate a draft first');
        improve.disabled = true; setStat(id, 'Improving…');
        try {
          const r = await post('/messages/linkedin/ai-improve', { text: ta.value.trim(), person: personCtx(x) });
          if (r.text) { ta.value = r.text; saveDraft(id, r.text); setStat(id, '✓ Improved'); }
        } catch (err) { setStat(id, '✗ ' + err.message); }
        improve.disabled = false;
        return;
      }

      const check = e.target.closest('[data-rcheck]');
      if (check) {
        if (!ta.value.trim()) return toast('Generate a draft first');
        check.disabled = true; setStat(id, 'Checking…');
        try {
          const r = await post('/messages/linkedin/ai-check', { text: ta.value.trim(), person: personCtx(x) });
          if (r.ok) setStat(id, '✓ Looks good');
          else setStat(id, '⚠ ' + (r.issues?.join(' • ') || 'Issues found'));
        } catch (err) { setStat(id, '✗ ' + err.message); }
        check.disabled = false;
        return;
      }
    };

    // ============ Generate drafts ============
    $('#rgo').onclick = async () => {
      const f = { name: $('#rn').value, target: $('#rt').value, about: $('#ra').value };
      const tone = $('#rtone').value;
      Object.entries(f).forEach(([k, v]) => S(k, v));
      S('tone', tone);
      S('mode', mode);

      const btn = $('#rgo');
      btn.disabled = true;
      btn.textContent = 'Writing...';
      try {
        const r = await api('/messages/draft', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: rows.map(x => x.id), sender: f, tone, mode }),
        });
        (r.drafts || []).forEach(m => {
          const ta = taEl(m.id);
          if (ta) {
            ta.value = m.message;
            count(ta);
            drafts[m.id] = m.message;
          }
        });
        saveJ(DRAFTS, drafts);
        toast('Drafts ready. Review before sending.');
        if (autoSend) autoSendNow();
      } catch (e) {
        toast(e.message);
      } finally {
        btn.disabled = false;
        btn.textContent = 'Generate drafts';
      }
    };

    if (autoSend) autoSendNow();
    if (autoChat) rows.forEach(x => { if (sent[x.id] && sent[x.id].chatId) startWatch(x.id, sent[x.id].chatId); });
  };

  window.addEventListener('hashchange', () => {
    if (!location.hash.startsWith('#/referral')) stopAllWatchers();
  });

  if (location.hash.startsWith('#/referral')) route();
})();