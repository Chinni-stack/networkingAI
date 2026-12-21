// Assistant page (#/assistant): a chat box that runs the app for you (find people, shortlist, draft, track follow-ups).
// Load after best.js and BEFORE ai-features.js. Reuses: $, $$, api, esc, toast, view, pages, TITLES, route (from app.js).
(() => {
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const sv = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
  const post = (p, b) => api('/messages' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  document.head.insertAdjacentHTML('beforeend', `<style>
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
  </style>`);
  for (const sel of ['#nav', '#tabs']) { const h = $(sel); if (h) h.insertAdjacentHTML('beforeend', `<a href="#/assistant" data-nav="assistant">${ICON}<span>Assistant</span></a>`); }
  TITLES.assistant = 'Assistant';

  const IDEAS = ['Shortlist 5 senior people at my top company and draft referral messages for Software Engineer', 'Who are my most senior AI contacts?', 'Give me an overview of my network', 'What follow-ups are due today?'];
  let LOG = []; // { role: 'user' | 'assistant', text, actions, people, drafts } kept while the tab is open

  const botHtml = m => `${esc(m.text).replace(/\n/g, '<br>')}
    ${m.actions && m.actions.length ? `<div class="tags" style="margin-top:8px">${m.actions.map(a => `<span class="tag">${esc(a)}</span>`).join('')}</div>` : ''}
    ${m.people && m.people.length ? `<ul class="as-people">${m.people.map(p => `<li><b>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>` : esc(p.name)}</b> <span class="sub">${esc(p.position) || '-'} at ${esc(p.company) || '-'} · ${esc(p.band)} yrs</span></li>`).join('')}</ul>` : ''}
    ${m.drafts && m.drafts.length ? m.drafts.map(d => `<div class="as-draft"><b>Draft for ${esc(d.name)}</b><textarea rows="5" readonly>${esc(d.message)}</textarea><div><button class="btn sm" data-copy>Copy</button></div></div>`).join('') + '<p class="sub" style="margin-top:8px">Drafts only. Review each one and send it yourself.</p>' : ''}`;

  pages.assistant = async () => {
    view().innerHTML = `<div id="as-root"><div class="hero"><div><h1>Assistant</h1><p class="sub">Ask in plain English. The assistant searches your network, manages your shortlist, writes referral drafts and adds people to Follow-ups. It never sends anything.</p></div></div>
      <details class="card" ${ls('pro_name') ? '' : 'open'}><summary><b>Your details</b> <span class="sub">(needed for drafts)</span></summary>
        <div class="as-form" style="margin-top:10px"><input id="as-name" placeholder="Your name" maxlength="80" value="${esc(ls('pro_name'))}">
        <textarea id="as-about" rows="3" maxlength="600" placeholder="A few facts about you (optional, never invented)">${esc(ls('pro_about'))}</textarea></div></details>
      <div class="as-chips" id="as-ideas"></div>
      <div class="as-log" id="as-log"></div>
      <div class="card as-send"><textarea id="as-in" rows="2" maxlength="600" placeholder="Ask something, e.g. Shortlist 3 senior people at Acme and draft messages for ML Engineer" style="background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:9px 12px;outline:0;width:100%;font:inherit;color:var(--tx);resize:vertical"></textarea>
        <div class="row"><button class="btn pri" id="as-go">Send</button><button class="btn" id="as-clear">Clear</button></div></div></div>`;
    const root = $('#as-root'), log = $('#as-log');
    const me = () => ({ name: ($('#as-name').value || '').trim(), about: ($('#as-about').value || '').trim() });
    const paint = () => {
      log.innerHTML = LOG.length ? LOG.map(m => m.role === 'user' ? `<div class="as-msg me">${esc(m.text)}</div>` : `<div class="as-msg bot">${m.pending ? '<div class="load"></div>' : botHtml(m)}</div>`).join('') : '<p class="sub">Try one of the ideas above, or type your own request.</p>';
      $('#as-ideas').innerHTML = LOG.length ? '' : IDEAS.map(t => `<button class="as-chip" data-idea="${esc(t)}">${esc(t)}</button>`).join('');
      log.lastElementChild && log.lastElementChild.scrollIntoView({ block: 'nearest' });
    };
    paint();
    let busy = false;
    const send = async text => {
      text = (text || '').trim(); if (!text || busy) return;
      busy = true; $('#as-go').disabled = true; $('#as-in').value = '';
      const history = LOG.filter(m => !m.pending).slice(-6).map(m => ({ role: m.role, text: m.text }));
      LOG.push({ role: 'user', text }); LOG.push({ role: 'assistant', text: '', pending: true }); paint();
      try {
        const r = await post('/assistant', { message: text, history, sender: me(), today: today() });
        LOG[LOG.length - 1] = { role: 'assistant', text: r.reply, actions: r.actions, people: r.people, drafts: r.drafts };
      } catch (x) { LOG[LOG.length - 1] = { role: 'assistant', text: 'Sorry, that did not work: ' + (x.message || 'unknown error') }; }
      busy = false; const go = $('#as-go'); if (go) go.disabled = false; if ($('#as-log')) paint();
    };
    $('#as-go').onclick = () => send($('#as-in').value);
    $('#as-in').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e.target.value); } });
    $('#as-clear').onclick = () => { LOG = []; paint(); };
    $('#as-name').addEventListener('input', e => sv('pro_name', e.target.value));
    $('#as-about').addEventListener('input', e => sv('pro_about', e.target.value));
    root.addEventListener('click', async e => {
      const idea = e.target.closest('[data-idea]'); if (idea) return send(idea.dataset.idea);
      const c = e.target.closest('[data-copy]'); if (!c) return;
      const ta = c.closest('.as-draft').querySelector('textarea');
      try { await navigator.clipboard.writeText(ta.value); toast('Copied'); } catch { ta.select(); toast('Press Ctrl+C to copy'); }
    });
  };
  if (location.hash.startsWith('#/assistant')) route();
})();