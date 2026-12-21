// Smart search page (#/smart-search): find people by meaning. Uses pgvector when OPENAI_API_KEY is set, otherwise AI keyword expansion.
// Load after best.js and BEFORE ai-features.js. Reuses: $, $$, api, esc, toast, view, pages, TITLES, route (from app.js).
(() => {
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const post = (p, b) => api('/messages' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const get = p => api('/messages' + p);
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/></svg>';
  document.head.insertAdjacentHTML('beforeend', `<style>
    .ss-form{display:grid;gap:10px}
    .ss-form input{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:9px 12px;outline:0;width:100%;font:inherit;color:var(--tx)}
    .ss-form input:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .ss-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
    .ss-chip{border:1px solid var(--line);background:var(--surface);color:var(--tx);border-radius:999px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}
    .ss-list{padding-left:20px;display:grid;gap:12px;margin-top:10px}.ss-list li{min-width:0}
    .ss-bar{height:6px;margin-top:6px;max-width:220px}
  </style>`);
  for (const sel of ['#nav', '#tabs']) { const h = $(sel); if (h) h.insertAdjacentHTML('beforeend', `<a href="#/smart-search" data-nav="smart-search">${ICON}<span>Smart search</span></a>`); }
  TITLES['smart-search'] = 'Smart search';

  const IDEAS = ['people who work on LLM products', 'hiring managers for data roles', 'founders of early stage startups', 'senior engineers in cloud and DevOps'];
  const person = (p, query) => `<li><b>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>` : esc(p.name)}</b>
    <span class="sub">${esc(p.position) || '-'} at ${esc(p.company) || '-'} · ${esc(p.band)} yrs</span>
    <div class="sc ss-bar" title="Relevance ${p.score}%"><i style="width:${p.score}%"></i></div>
    <button class="btn sm" data-pdraft data-id="${p.id}" data-name="${esc(p.name)}" data-role="${esc(ls('resume_role') || query)}" style="margin-top:6px">✨ Draft referral message</button>
    <button class="btn sm" data-ptrack data-id="${p.id}" data-role="${esc(ls('resume_role') || '')}" style="margin-top:6px">➕ Track</button></li>`;

  pages['smart-search'] = async () => {
    view().innerHTML = `<div id="ss-root"><div class="hero"><div><h1>Smart search</h1><p class="sub">Describe the people you want in your own words. Results are ranked by meaning, not just exact words.</p></div></div>
      <div class="card"><div class="ss-form"><input id="ss-q" maxlength="300" placeholder="e.g. people who work on LLM products" autocomplete="off">
        <div class="row"><button class="btn pri" id="ss-go">✨ Search</button></div></div>
        <div class="ss-chips">${IDEAS.map(t => `<button class="ss-chip" data-idea="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>
      <div class="card" style="margin-top:14px"><p class="sub" id="ss-status">Checking search mode…</p><div class="row" id="ss-actions"></div></div>
      <div id="ss-out"></div></div>`;
    const root = $('#ss-root'); let st = null, indexing = false;
    const showStatus = () => {
      if (!st || !$('#ss-status')) return;
      const el = $('#ss-status'), act = $('#ss-actions'); act.innerHTML = '';
      if (st.vector_ready) {
        const left = Math.max(0, st.total - st.indexed);
        el.textContent = left ? `Meaning-based search is on. ${st.indexed} of ${st.total} people are indexed.` : `Meaning-based search is on. All ${st.total} people are indexed.`;
        act.innerHTML = (left ? '<button class="btn" id="ss-index">Index my network</button>' : '') + '<button class="btn" id="ss-reindex">Re-index everything</button>';
      } else if (!st.vector_configured) el.textContent = 'Keyword mode: AI expands your words into related job titles and fields. To turn on meaning-based vector search, set OPENAI_API_KEY on the server and enable pgvector in Postgres.';
      else el.textContent = 'Vector search is configured but pgvector is not available on this database, so keyword mode is used.' + (st.error ? ' (' + st.error + ')' : '');
    };
    const loadStatus = async () => { try { st = await get('/smart-search/status'); } catch (e) { st = null; if ($('#ss-status')) $('#ss-status').textContent = 'Could not check the search mode.'; return; } showStatus(); };
    const runIndex = async full => {
      if (indexing) return; indexing = true; const el = $('#ss-status'); let first = true;
      try {
        for (let guard = 0; guard < 200; guard++) {
          const r = await post('/smart-search/index', { full: full && first }); first = false;
          if ($('#ss-status')) $('#ss-status').textContent = `Indexing… ${r.indexed} of ${r.total} people.`;
          if (r.remaining <= 0 || r.processed === 0) break;
        }
        toast('Index is up to date');
      } catch (x) { toast(x.message); }
      indexing = false; if (el && el.isConnected) await loadStatus();
    };
    const search = async text => {
      text = (text || '').trim(); if (!text) return toast('Describe the people you are looking for');
      $('#ss-q').value = text; const btn = $('#ss-go'), html = btn.innerHTML; btn.disabled = true; btn.textContent = 'Searching…'; $('#ss-out').innerHTML = '<div class="load"></div>';
      try {
        const r = await post('/smart-search', { query: text });
        $('#ss-out').innerHTML = `<div class="card" style="margin-top:14px"><h3>${r.people.length} result${r.people.length === 1 ? '' : 's'}</h3>
          <p class="sub">${r.mode === 'vector' ? 'Ranked by meaning (vector search).' : 'Ranked by AI keyword expansion.'} ${esc(r.explanation)}</p>
          ${r.terms && r.terms.length ? `<div class="tags">${r.terms.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
          ${r.note ? `<p class="sub" style="margin-top:8px">${esc(r.note)}</p>` : ''}
          ${r.people.length ? `<ul class="ss-list">${r.people.map(p => person(p, text)).join('')}</ul>` : '<p class="sub" style="margin-top:8px">No one matched. Try describing the role or field differently.</p>'}</div>`;
      } catch (x) { $('#ss-out').innerHTML = ''; toast(x.message); } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = html; } }
    };
    $('#ss-go').onclick = () => search($('#ss-q').value);
    $('#ss-q').addEventListener('keydown', e => { if (e.key === 'Enter') search(e.target.value); });
    root.addEventListener('click', async e => {
      const idea = e.target.closest('[data-idea]'); if (idea) return search(idea.dataset.idea);
      if (e.target.closest('#ss-index')) return runIndex(false);
      if (e.target.closest('#ss-reindex')) { if (window.confirm('Rebuild the index for all connections? This calls the embedding service again.')) runIndex(true); return; }
      const d = e.target.closest('[data-pdraft]');
      if (d) { if (!window.AI_OPEN_DRAFT) return toast('The draft tool did not load. Refresh the page.'); return window.AI_OPEN_DRAFT(+d.dataset.id, d.dataset.name, d.dataset.role, ls('pro_about')); }
      const t = e.target.closest('[data-ptrack]');
      if (t) {
        t.disabled = true;
        try { const r = await post('/followups', { connection_id: +t.dataset.id, role: t.dataset.role, status: 'planned', today: today() }); toast(r.already ? 'Already in your tracker' : 'Added to Follow-ups'); t.textContent = '✓ Tracked'; }
        catch (x) { toast(x.message); t.disabled = false; }
      }
    });
    await loadStatus();
  };
  if (location.hash.startsWith('#/smart-search')) route();
})();