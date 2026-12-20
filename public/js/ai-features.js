// AI features for every page. Load LAST (after app.js, referral.js and best.js).
// Reuses: $, $$, api, esc, toast, view, go (from app.js). Works by watching #view, so it survives every re-render.
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .ai-panel{margin-bottom:14px;border:1px solid transparent;background:linear-gradient(var(--surface),var(--surface)) padding-box,linear-gradient(135deg,var(--pri),var(--acc)) border-box}
    .ai-h{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px}.ai-h b{font-size:15px}.ai-h .sub{margin:0}
    .ai-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    .ai-row input,.ai-form input,.ai-form textarea,.ai-form select{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:9px 12px;outline:0;width:100%;font:inherit;color:var(--tx)}
    .ai-row input{flex:1 1 240px;width:auto;min-width:0}
    .ai-row input:focus,.ai-form input:focus,.ai-form textarea:focus,.ai-form select:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .ai-form{display:grid;gap:8px;margin-top:10px}.ai-form textarea{resize:vertical}
    .ai-out{margin-top:12px;display:grid;gap:10px}.ai-out:empty{display:none}.ai-out h4{font-size:14px;font-weight:600}
    .ai-out ul,.ai-out ol{padding-left:20px;display:grid;gap:8px}.ai-out p{margin:0}
    .ai-item{background:var(--soft);border-radius:8px;padding:10px 12px}
    .ai-sel{background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:600;color:var(--tx);cursor:pointer}
  </style>`);

  /* ---------- helpers ---------- */
  const post = (u, b) => api('/messages' + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) });
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const out = h => { const o = $('#ai-out'); if (o) o.innerHTML = h; };
  const ul = a => a && a.length ? '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '';
  const copy = async t => { try { await navigator.clipboard.writeText(t); toast('Copied'); } catch { toast('Copy failed'); } };
  const busy = async (b, label, fn) => {
    const html = b.innerHTML; b.disabled = true; b.textContent = label;
    try { await fn(); } catch (e) { toast(e.message || 'Something went wrong'); }
    finally { if (b.isConnected) { b.disabled = false; b.innerHTML = html; } }
  };
  const aiModal = html => {
    let m = $('#md');
    if (!m) { document.body.insertAdjacentHTML('beforeend', '<div id="md" class="md"><div class="card"><button class="icon-btn" id="mx" aria-label="Close">✕</button><div id="mb"></div></div></div>'); m = $('#md'); m.onclick = e => { if (e.target === m || e.target.id === 'mx') m.classList.remove('show'); }; }
    $('#mb').innerHTML = html; m.classList.add('show');
  };
  let LAST = null; // last AI search, shown once on the People page

  /* ---------- panels ---------- */
  const box = (title, hint, body) => `<div class="card ai-panel" id="aip"><div class="ai-h"><b>✨ ${title}</b><span class="sub">${hint}</span></div>${body}<div class="ai-out" id="ai-out"></div></div>`;
  const bar = (ph, act, label, val = '') => `<div class="ai-row"><input id="ai-in" data-ai-enter="${act}" placeholder="${esc(ph)}" value="${esc(val)}" maxlength="300"><button class="btn pri" data-ai="${act}">${label}</button></div>`;
  const EX = ['senior AI engineers at product companies', 'people with 8+ years experience who have an email', 'recently connected data scientists'];
  const target = () => ls('ref_target') || ls('b_role');
  const P = {
    dash: () => box('AI network insights', 'Summary and next steps from your numbers', bar('Optional: ask a question, e.g. Which companies have the most senior people?', 'dash', 'Generate insights')),
    people: () => box('AI smart search', 'Describe who you want in plain English', bar('e.g. senior AI engineers at product companies', 'search', 'Search with AI') +
      `<div class="ai-row" style="margin-top:8px">${EX.map(x => `<button class="chip" data-ai="ex" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>`),
    shortlist: () => box('AI outreach priority', 'Who to message first, with an opening line', bar('Target role, e.g. AI Engineer at Google', 'prio', 'Rank my shortlist', target())),
    companies: () => box('AI company advisor', 'Which companies to approach first', bar('Your goal, e.g. AI engineer roles at product companies', 'cos', 'Recommend companies')),
    company: () => box('AI outreach plan', 'A short plan for this company', bar('Role you want here, e.g. ML Engineer', 'plan', 'Plan outreach', target())),
    import: () => box('AI data health check', 'Checks what was imported and how reliable the numbers are', '<div class="ai-row"><button class="btn pri" data-ai="health">Run health check</button></div>'),
    best: () => box('AI role expander', 'Adds related job-title keywords so ranking finds more people', '<div class="ai-row"><button class="btn pri" data-ai="expand">Expand my target role</button></div>')
  };

  /* ---------- actions ---------- */
  const A = {};
  A.dash = async () => {
    const r = await post('/insights', { question: $('#ai-in').value, ai: $('#fa')?.classList.contains('on') ? 1 : 0, product: $('#fp')?.classList.contains('on') ? 1 : 0 });
    out(`<h4>${esc(r.headline)}</h4>${r.answer ? `<div class="ai-item"><b>Answer:</b> ${esc(r.answer)}</div>` : ''}${r.insights.length ? '<b>Insights</b>' + ul(r.insights) : ''}${r.actions.length ? '<b>Next steps</b>' + ul(r.actions) : ''}`);
  };
  A.search = async () => {
    const text = $('#ai-in').value.trim(); if (!text) return toast('Describe who you are looking for');
    const r = await post('/search', { query: text }), f = r.filters, pre = {};
    for (const k of ['q', 'band', 'domain', 'sort']) if (f[k]) pre[k] = f[k];
    if (f.since) pre.since = f.since; if (f.yoe_min) pre.yoe_min = f.yoe_min;
    for (const k of ['ai', 'product', 'has_email']) if (f[k]) pre[k] = 1;
    if (!Object.keys(pre).length) return toast("Couldn't turn that into filters. Try rephrasing.");
    LAST = { text, summary: r.summary }; go(pre, '#/people');
  };
  A.ex = b => { $('#ai-in').value = b.dataset.q; return A.search(); };
  A.reset = () => { LAST = null; go({}, '#/people'); };
  A.cos = async () => {
    const goal = $('#ai-in').value.trim(); if (!goal) return toast('Describe your goal first');
    const r = await post('/company-advisor', { goal });
    out(r.companies.length ? `<div class="cos">${r.companies.map(c => `<a class="co-card" href="#/company/${encodeURIComponent(c.company)}"><b>${esc(c.company)}</b>
      <div class="sub">${c.n} people · ${c.senior} senior · ${c.ai} in AI${c.product ? ' · product company' : ''}</div><div>${esc(c.reason)}</div></a>`).join('')}</div>` : '<p class="sub">No companies found. Import your connections first.</p>');
  };
  A.plan = async () => {
    const company = $('.hero h1')?.textContent.trim(), r = await post('/company-plan', { company, role: $('#ai-in').value });
    out(`<p>${esc(r.summary)}</p>${r.steps.length ? '<b>Steps</b>' + ul(r.steps) : ''}${r.contacts.length ? '<b>Contact first</b><ul>' + r.contacts.map(c => `<li><b>${esc(c.name)}</b> <span class="sub">${esc(c.position)}</span><br>${esc(c.reason)}</li>`).join('') + '</ul>' : ''}`);
  };
  A.prio = async () => {
    const r = await post('/prioritize', { role: $('#ai-in').value });
    out(r.people.length ? '<ol>' + r.people.map(p => `<li><b>${esc(p.name)}</b> <span class="sub">${esc(p.position) || '-'} at ${esc(p.company) || '-'}</span>
      ${p.reason ? `<br>${esc(p.reason)}` : ''}${p.opener ? `<br><i>${esc(p.opener)}</i> <button class="btn sm" data-ai="copy" data-sync="1" data-text="${esc(p.opener)}">Copy opener</button>` : ''}</li>`).join('') + '</ol>'
      : '<p class="sub">Your shortlist is empty. Star some people first.</p>');
  };
  A.copy = b => copy(b.dataset.text || '');
  A.health = async () => {
    const r = await api('/messages/data-health'), s = r.stats;
    if (!s.total) return out('<p class="sub">No data imported yet. Import your Connections.csv first.</p>');
    const pc = n => Math.round(n / s.total * 100) + '%', chip = ([l, n]) => `<span class="tag">${l}: ${n} (${pc(n)})</span>`;
    out(`<div class="tags"><span class="tag">Connections: ${s.total}</span>${[['Missing company', s.no_company], ['Missing title', s.no_position], ['Missing email', s.no_email], ['Missing date', s.no_date], ['Estimated experience', s.estimated]].map(chip).join('')}</div>
      <p>${esc(r.summary)}</p>${ul(r.tips)}`);
  };
  A.expand = async () => {
    const inp = $('#br'), role = inp?.value.trim(); if (!role) return toast('Enter a target role first');
    const r = await post('/expand-role', { role });
    inp.value = r.keywords.join(' ');
    out(`<div class="ai-item">Searching with: <b>${esc(r.keywords.join(', '))}</b>${r.titles.length ? `<br><span class="sub">Related titles: ${esc(r.titles.join(', '))}</span>` : ''}<br><span class="sub">Press Find best to rank again.</span></div>`);
  };
  A.refine = async b => {
    const card = b.closest('.rf'), ta = card.querySelector('textarea'), ins = card.querySelector('[data-ai-ins]').value;
    if (!ta.value.trim()) return toast('Generate a draft first');
    const r = await post('/refine', { text: ta.value, instruction: ins });
    ta.value = r.message; ta.dispatchEvent(new Event('input')); toast('Message updated. Review before sending.');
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
    const f = { name: $('#dm-n').value.trim(), target: $('#dm-t').value.trim(), about: $('#dm-a').value.trim() }, tone = $('#dm-tone').value;
    if (!f.name || !f.target) return toast('Enter your name and the role you want');
    Object.entries(f).forEach(([k, v]) => localStorage.setItem('ref_' + k, v)); localStorage.setItem('ref_tone', tone);
    const r = await post('/draft', { ids: [+b.dataset.id], sender: f, tone }), d = r.drafts[0];
    if (!d || !d.message) throw new Error('No draft came back. Try again.');
    const o = $('#dm-o'); if (o) o.value = d.message;
  };
  A['dm-copy'] = () => { const v = $('#dm-o')?.value || ''; v.trim() ? copy(v) : toast('Write a message first'); };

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

  /* ---------- per-card hooks ---------- */
  const hookReferral = () => $$('.rf .acts').forEach(a => {
    if (a.querySelector('[data-ai-ins]')) return;
    a.insertAdjacentHTML('afterbegin', `<select class="ai-sel" data-ai-ins aria-label="How to improve this message"><option value="shorter">Make shorter</option><option value="formal">More formal</option><option value="friendly">More friendly</option><option value="followup">Write follow-up</option></select>
      <button class="btn sm" data-ai="refine">✨ Improve</button>`);
  });
  const hookBest = () => {
    const bl = $('#bl'); if (!bl || bl.dataset.ai) return; bl.dataset.ai = '1';
    const add = () => $$('#bl .match > .acts').forEach(a => { if (!a.querySelector('[data-ai="best-draft"]')) a.insertAdjacentHTML('beforeend', '<button class="btn sm" data-ai="best-draft" data-sync="1">✨ Draft message</button>'); });
    new MutationObserver(add).observe(bl, { childList: true }); add();
  };

  /* ---------- mount: runs whenever #view is re-rendered ---------- */
  const NAMES = { 'Dashboard': 'dash', 'People': 'people', 'Shortlist': 'shortlist', 'Companies': 'companies', 'Import connections': 'import', 'Referral messages': 'referral', 'Best profiles': 'best' };
  const mount = () => {
    const v = view(); if (!v) return;
    const hero = [...v.children].find(c => c.classList.contains('hero')); if (!hero) return;
    const first = v.firstElementChild, key = first && first.matches('a[href="#/companies"]') ? 'company' : NAMES[hero.querySelector('h1')?.textContent.trim()];
    if (key === 'referral') return hookReferral();
    if (!P[key]) return;
    if (!$('#aip')) {
      hero.insertAdjacentHTML('afterend', P[key]());
      if (key === 'people' && LAST) out(`<div class="ai-item">🔎 <b>${esc(LAST.text)}</b><br><span class="sub">${esc(LAST.summary || 'Filters applied.')}</span> <button class="btn sm" data-ai="reset" data-sync="1">Clear AI filters</button></div>`);
      LAST = null;
    }
    if (key === 'best') hookBest();
  };
  new MutationObserver(mount).observe(view(), { childList: true });
  mount();
})();