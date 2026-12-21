// Follow-ups page (#/followups): tracker, reminders, AI brief, follow-up drafts and the reply analyzer.
// Load after best.js and BEFORE ai-features.js. Reuses: $, $$, api, esc, toast, view, pages, TITLES, route (from app.js).
(() => {
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const sv = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
  const post = (p, b) => api('/messages' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const get = p => api('/messages' + p);
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
  document.head.insertAdjacentHTML('beforeend', `<style>
    .fu-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin-top:14px}
    .fu-form{display:grid;gap:10px}
    .fu-form input,.fu-form textarea,.fu-form select,.fu-item input,.fu-item select,.fu-ta{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:8px 10px;outline:0;width:100%;font:inherit;color:var(--tx)}
    .fu-form textarea,.fu-ta{resize:vertical}
    .fu-form input:focus,.fu-form textarea:focus,.fu-item input:focus,.fu-item select:focus,.fu-ta:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .fu-chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 4px}
    .fu-chip{border:1px solid var(--line);background:var(--surface);color:var(--tx);border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}
    .fu-chip.on{background:var(--pri);border-color:var(--pri);color:#fff}
    .fu-item{margin-top:12px}
    .fu-head{display:flex;justify-content:space-between;gap:10px;align-items:flex-start}
    .fu-badges{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
    .fu-due{background:var(--red);color:#fff}
    .fu-meta{margin:6px 0 10px}
    .fu-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end}
    .fu-row label{display:grid;gap:4px;font-size:12px;font-weight:600}
    .fu-row .grow{grid-column:span 2}
    .fu-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .fu-out{margin-top:10px}.fu-out:empty{display:none}
    .fu-res{display:grid;gap:8px}.fu-res ul,.fu-tasks{padding-left:20px;display:grid;gap:6px;margin:0}
    .fu-found{display:grid;gap:8px;margin-top:8px}
    .fu-person{display:flex;justify-content:space-between;gap:10px;align-items:center;border:1px solid var(--line);border-radius:8px;padding:8px 10px}
  </style>`);
  for (const sel of ['#nav', '#tabs']) { const h = $(sel); if (h) h.insertAdjacentHTML('beforeend', `<a href="#/followups" data-nav="followups">${ICON}<span>Follow-ups</span></a>`); }
  TITLES.followups = 'Follow-ups';

  const STATUS = { planned: 'To send', sent: 'Sent', replied: 'Replied', referred: 'Referred', declined: 'Declined', closed: 'Closed' };
  const LABEL = { referral_offered: 'Referral offered', positive: 'Positive', needs_info: 'Needs info', out_of_office: 'Out of office', neutral: 'Neutral', decline: 'Declined' };
  const FILTERS = [['all', 'All'], ['due', 'Due'], ['planned', 'To send'], ['sent', 'Sent'], ['replied', 'Replied'], ['done', 'Finished']];
  const PRED = { all: () => true, due: o => o.due, planned: o => o.status === 'planned', sent: o => o.status === 'sent', replied: o => o.status === 'replied', done: o => ['referred', 'declined', 'closed'].includes(o.status) };
  let ITEMS = [], FILTER = 'all';

  const nameLink = o => o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">${esc(o.name)}</a>` : esc(o.name);
  const itemHtml = o => `<div class="card fu-item" data-id="${o.id}">
    <div class="fu-head"><div><b>${nameLink(o)}</b><div class="sub">${esc(o.position) || '-'} at ${esc(o.company) || '-'}${o.band ? ` · ${esc(o.band)} yrs` : ''}</div></div>
      <div class="fu-badges">${o.due ? '<span class="tag fu-due">Due</span>' : ''}${o.reply_label ? `<span class="tag">${esc(LABEL[o.reply_label] || o.reply_label)}</span>` : ''}</div></div>
    <div class="fu-meta sub">${o.role ? 'For: ' + esc(o.role) + ' · ' : ''}${o.sent_on ? `Sent ${esc(o.sent_on)}${o.days_waiting != null ? ` (${o.days_waiting} days ago)` : ''}` : 'Not sent yet'}${o.follow_ups ? ` · ${o.follow_ups} follow-up${o.follow_ups > 1 ? 's' : ''} sent` : ''}</div>
    <div class="fu-row">
      <label>Status<select data-f="status">${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === o.status ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label>Next follow-up<input type="date" data-f="next_follow_up" value="${esc(o.next_follow_up || '')}"></label>
      <label class="grow">Note<input data-f="note" maxlength="300" value="${esc(o.note)}" placeholder="Add a note"></label></div>
    <div class="fu-actions">
      <button class="btn sm pri" data-act="draft">✨ Draft follow-up</button>
      <button class="btn sm" data-act="followed">✓ I followed up</button>
      <button class="btn sm" data-act="reply">💬 Analyze reply</button>
      <button class="btn sm" data-act="remove">Remove</button></div>
    <div class="fu-out"></div></div>`;

  const analysisHtml = r => `<div class="fu-res">
    <p><span class="tag">${esc(LABEL[r.label] || r.label)}</span> ${esc(r.summary)}</p>
    ${r.status ? `<p class="sub">Status updated to <b>${esc(STATUS[r.status] || r.status)}</b>.</p>` : ''}
    ${r.next_steps && r.next_steps.length ? `<div><b>Next steps</b><ul>${r.next_steps.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
    ${r.suggested_reply ? `<div><b>Suggested reply</b><textarea class="fu-ta" rows="5" readonly>${esc(r.suggested_reply)}</textarea><div class="fu-actions"><button class="btn sm" data-act="copy">Copy reply</button></div></div>` : ''}
    <p class="sub">Review before you send it yourself. Nothing is sent from this app.</p></div>`;

  pages.followups = async () => {
    view().innerHTML = `<div id="fu-root"><div class="hero"><div><h1>Follow-ups</h1><p class="sub">Track who you messaged, get reminders, and let AI draft follow-ups and read replies. Nothing is sent from this app.</p></div></div>
      <div class="fu-grid">
        <div class="card"><h3>Today</h3><p class="sub" id="fu-summary">Loading…</p><div class="fu-actions"><button class="btn pri" id="fu-brief">✨ Brief me</button></div><div id="fu-briefout"></div></div>
        <div class="card"><h3>Your details</h3><div class="fu-form">
          <input id="fu-name" placeholder="Your name (used in drafts)" maxlength="80" value="${esc(ls('pro_name'))}">
          <textarea id="fu-about" rows="3" maxlength="600" placeholder="A few facts about you (optional, never invented)">${esc(ls('pro_about'))}</textarea>
          <select id="fu-tone"><option value="friendly">Friendly tone</option><option value="formal">Formal tone</option><option value="direct">Direct tone</option></select></div></div>
        <div class="card"><h3>Add someone</h3><div class="fu-form">
          <input id="fu-find" placeholder="Search your connections by name, company or title" maxlength="60" autocomplete="off">
          <input id="fu-role" placeholder="Role you asked about (optional)" maxlength="120" value="${esc(ls('fu_role') || ls('resume_role'))}"></div>
          <div class="fu-found" id="fu-found"></div></div>
        <div class="card"><h3>Analyze a reply</h3><div class="fu-form"><textarea id="fu-qreply" rows="4" maxlength="3000" placeholder="Paste a reply you received…"></textarea>
          <button class="btn pri" id="fu-qgo">✨ Analyze reply</button></div><div id="fu-qout" style="margin-top:10px"></div></div>
      </div>
      <div class="fu-chips" id="fu-chips"></div><div id="fu-list"></div></div>`;
    const root = $('#fu-root');
    const me = () => ({ name: ($('#fu-name').value || '').trim(), about: ($('#fu-about').value || '').trim() });
    const tone = () => $('#fu-tone').value;
    $('#fu-tone').value = ls('pro_tone') || 'friendly';

    const draw = () => {
      const list = $('#fu-list'); if (!list) return;
      const rows = ITEMS.filter(PRED[FILTER] || PRED.all);
      $('#fu-chips').innerHTML = FILTERS.map(([k, l]) => `<button class="fu-chip${k === FILTER ? ' on' : ''}" data-filter="${k}">${l} (${ITEMS.filter(PRED[k]).length})</button>`).join('');
      list.innerHTML = rows.length ? rows.map(itemHtml).join('') : `<p class="sub" style="margin-top:12px">${ITEMS.length ? 'Nothing in this view.' : 'No one is tracked yet. Search above to add people you have messaged or plan to message.'}</p>`;
      const due = ITEMS.filter(o => o.due).length, planned = ITEMS.filter(o => o.status === 'planned').length;
      $('#fu-summary').textContent = due ? `${due} follow-up${due > 1 ? 's are' : ' is'} due today.` : planned ? `Nothing is due. ${planned} message${planned > 1 ? 's are' : ' is'} waiting to be sent.` : ITEMS.length ? 'Nothing is due today.' : 'Add people to get reminders.';
    };
    const load = async () => {
      const list = $('#fu-list'); if (list && !ITEMS.length) list.innerHTML = '<div class="load"></div>';
      try { const r = await get('/followups?today=' + today()); ITEMS = r.items || []; } catch (e) { toast(e.message || 'Could not load follow-ups'); if ($('#fu-list')) $('#fu-list').innerHTML = ''; return; }
      draw();
    };
    const cardOf = id => $(`.fu-item[data-id="${id}"]`);
    const outOf = id => { const c = cardOf(id); return c && c.querySelector('.fu-out'); };
    const swap = item => { const i = ITEMS.findIndex(o => o.id === item.id); if (i >= 0) ITEMS[i] = item; const c = cardOf(item.id); if (c) c.outerHTML = itemHtml(item); const n = ITEMS.filter(o => o.due).length; $('#fu-summary').textContent = n ? `${n} follow-up${n > 1 ? 's are' : ' is'} due today.` : 'Nothing is due today.'; };
    const needName = () => { if (me().name) return false; toast('Enter your name under "Your details" first'); $('#fu-name').focus(); return true; };

    const draftFor = async id => {
      if (needName()) return; const out = outOf(id); if (!out) return;
      out.innerHTML = '<div class="load"></div>';
      try {
        const r = await post('/followups/draft', { id, sender: me(), tone: tone(), today: today() });
        out.innerHTML = `<textarea class="fu-ta" rows="5" readonly>${esc(r.message)}</textarea><div class="fu-actions"><button class="btn sm" data-act="copy">Copy</button><button class="btn sm" data-act="followed">✓ I sent it</button></div><p class="sub">Review before you send it yourself.</p>`;
      } catch (e) { out.innerHTML = ''; toast(e.message); }
    };

    root.addEventListener('click', async e => {
      const chip = e.target.closest('[data-filter]');
      if (chip) { FILTER = chip.dataset.filter; return draw(); }
      const add = e.target.closest('[data-add]');
      if (add) {
        add.disabled = true;
        try {
          const role = $('#fu-role').value.trim(); sv('fu_role', role);
          const r = await post('/followups', { connection_id: +add.dataset.cid, role, status: add.dataset.add, today: today() });
          toast(r.already ? 'Already in your tracker' : 'Added to your tracker'); $('#fu-find').value = ''; $('#fu-found').innerHTML = ''; await load();
        } catch (x) { toast(x.message); add.disabled = false; }
        return;
      }
      const task = e.target.closest('[data-task]');
      if (task) { const id = +task.dataset.task; FILTER = 'all'; draw(); const c = cardOf(id); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'center' }); return draftFor(id); }
      const b = e.target.closest('[data-act]'); if (!b) return;
      const card = b.closest('.fu-item'), id = card ? +card.dataset.id : 0, act = b.dataset.act;
      if (act === 'copy') { const ta = b.closest('.fu-out, .fu-res, #fu-qout')?.querySelector('.fu-ta'); if (!ta) return; try { await navigator.clipboard.writeText(ta.value); toast('Copied'); } catch { ta.select(); toast('Press Ctrl+C to copy'); } return; }
      if (act === 'draft') return draftFor(id);
      if (act === 'followed') {
        b.disabled = true;
        try { const r = await post('/followups/followed-up', { id, today: today() }); swap(r.item); toast('Next reminder scheduled'); } catch (x) { toast(x.message); b.disabled = false; }
        return;
      }
      if (act === 'reply') { const out = outOf(id); out.innerHTML = `<div class="fu-form"><textarea class="fu-replybox" rows="4" maxlength="3000" placeholder="Paste their reply…"></textarea><div class="fu-actions"><button class="btn sm pri" data-act="analyze">✨ Analyze reply</button></div></div>`; out.querySelector('textarea').focus(); return; }
      if (act === 'analyze') {
        const out = outOf(id), text = out.querySelector('.fu-replybox').value.trim(); if (text.length < 3) return toast('Paste the reply first');
        out.innerHTML = '<div class="load"></div>';
        try { const r = await post('/reply-analyze', { reply: text, id, sender: me(), today: today() }); if (r.item) swap(r.item); const o2 = outOf(id); if (o2) o2.innerHTML = analysisHtml(r); }
        catch (x) { out.innerHTML = ''; toast(x.message); }
        return;
      }
      if (act === 'remove') {
        if (!window.confirm('Remove this person from your tracker?')) return;
        try { await post('/followups/delete', { id }); ITEMS = ITEMS.filter(o => o.id !== id); draw(); } catch (x) { toast(x.message); }
      }
    });
    root.addEventListener('change', async e => {
      const f = e.target.closest('[data-f]'); if (!f) return;
      const card = f.closest('.fu-item'), id = +card.dataset.id, body = { id, today: today() }; body[f.dataset.f] = f.value;
      try { const r = await post('/followups/update', body); swap(r.item); } catch (x) { toast(x.message); }
    });
    for (const [sel, key] of [['#fu-name', 'pro_name'], ['#fu-about', 'pro_about'], ['#fu-tone', 'pro_tone']]) $(sel).addEventListener('input', ev => sv(key, ev.target.value));

    $('#fu-brief').onclick = async e => {
      const btn = e.currentTarget, html = btn.innerHTML; btn.disabled = true; btn.textContent = 'Thinking…'; const out = $('#fu-briefout'); out.innerHTML = '<div class="load"></div>';
      try {
        const r = await post('/followups/brief', { today: today() });
        out.innerHTML = `<p style="margin-top:10px">${esc(r.summary)}</p>${r.tasks.length ? `<ol class="fu-tasks" style="margin-top:8px">${r.tasks.map(t => `<li><b>${esc(t.name)}</b>: ${esc(t.action)} <button class="btn sm" data-task="${t.id}">Draft</button></li>`).join('')}</ol>` : ''}`;
      } catch (x) { out.innerHTML = ''; toast(x.message); } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = html; } }
    };
    $('#fu-qgo').onclick = async e => {
      const text = $('#fu-qreply').value.trim(); if (text.length < 3) return toast('Paste the reply first');
      const btn = e.currentTarget, html = btn.innerHTML; btn.disabled = true; btn.textContent = 'Analyzing…'; const out = $('#fu-qout'); out.innerHTML = '<div class="load"></div>';
      try { out.innerHTML = analysisHtml(await post('/reply-analyze', { reply: text, sender: me(), today: today() })); }
      catch (x) { out.innerHTML = ''; toast(x.message); } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = html; } }
    };
    let timer = 0;
    $('#fu-find').addEventListener('input', e => {
      clearTimeout(timer); const q = e.target.value.trim(), box = $('#fu-found');
      if (q.length < 2) { box.innerHTML = ''; return; }
      timer = setTimeout(async () => {
        try {
          const r = await get('/people-lookup?q=' + encodeURIComponent(q)); if ($('#fu-find') && $('#fu-find').value.trim() !== q) return;
          box.innerHTML = r.people.length ? r.people.map(p => `<div class="fu-person"><div><b>${esc(p.name)}</b><div class="sub">${esc(p.position) || '-'} at ${esc(p.company) || '-'}</div></div>
            <div class="fu-actions" style="margin:0"><button class="btn sm" data-add="planned" data-cid="${p.id}">To send</button><button class="btn sm" data-add="sent" data-cid="${p.id}">Already sent</button></div></div>`).join('') : '<p class="sub">No one found.</p>';
        } catch (x) { toast(x.message); }
      }, 300);
    });
    await load();
  };
  if (location.hash.startsWith('#/followups')) route();
})();