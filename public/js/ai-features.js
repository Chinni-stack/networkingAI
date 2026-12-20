// AI features for every page. Load LAST (after app.js, referral.js and best.js).
// Reuses: $, $$, api, esc, toast, view, go (from app.js). Works by watching #view, so it survives every re-render.
(() => {
  document.head.insertAdjacentHTML('beforeend', `<style>
    .ai-panel{margin-bottom:14px;border:1px solid transparent;background:linear-gradient(var(--surface),var(--surface)) padding-box,linear-gradient(135deg,var(--pri),var(--acc)) border-box}
    .ai-h{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}.ai-h b{font-size:15px}
    .ai-tabs{display:flex;gap:6px;flex-wrap:wrap}.ai-tabs .chip{padding:4px 12px;font-size:12.5px}
    .ai-hint{margin:0 0 10px}
    .ai-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
    .ai-row input,.ai-form input,.ai-form textarea,.ai-form select{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:9px 12px;outline:0;width:100%;font:inherit;color:var(--tx)}
    .ai-row input{flex:1 1 200px;width:auto;min-width:0}
    .ai-row input:focus,.ai-form input:focus,.ai-form textarea:focus,.ai-form select:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .ai-form{display:grid;gap:8px;margin-top:10px}.ai-form textarea{resize:vertical}
    .ai-out{margin-top:12px;display:grid;gap:10px}.ai-out:empty{display:none}.ai-out h4{font-size:14px;font-weight:600}
    .ai-out ul,.ai-out ol{padding-left:20px;display:grid;gap:8px}.ai-out p{margin:0}
    .ai-item{background:var(--soft);border-radius:8px;padding:10px 12px}.ai-item ul{margin-top:6px}
    .ai-sel{background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:4px 10px;font-size:12.5px;font-weight:600;color:var(--tx);cursor:pointer}
    .ai-cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px}
  </style>`);

  /* ---------- helpers ---------- */
  const post = (u, b) => api('/messages' + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) });
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const out = h => { const o = $('#ai-out'); if (o) o.innerHTML = h; };
  const ul = a => a && a.length ? '<ul>' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '';
  const plink = p => p.url && /^https?:\/\//i.test(p.url) ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(p.name)}</b></a>` : `<b>${esc(p.name)}</b>`;
  const who = p => `<span class="sub">${esc(p.position) || '-'} at ${esc(p.company) || '-'}</span>`;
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
  const TAB = {};  // remembers the selected tab per page

  /* ---------- tool definitions (one tab per tool) ---------- */
  const bar = (ph, act, label, val = '') => `<div class="ai-row"><input id="ai-in" data-ai-enter="${act}" placeholder="${esc(ph)}" value="${esc(val)}" maxlength="300"><button class="btn pri" data-ai="${act}">${label}</button></div>`;
  const EX = ['senior AI engineers at product companies', 'people with 8+ years experience who have an email', 'recently connected data scientists'];
  const target = () => ls('ref_target') || ls('b_role');
  const TOOLS = {
    dash: [
      { id: 'insights', label: 'Insights', hint: 'Summary and next steps from your numbers', html: () => '<div class="ai-row"><button class="btn pri" data-ai="dash">Generate insights</button></div>' },
      { id: 'ask', label: 'Ask your network', hint: 'The AI plans a query and the server counts real rows, so answers are not guesses', html: () => bar('e.g. How many senior people work at Google?', 'ask', 'Ask') },
      { id: 'gaps', label: 'Network gaps', hint: 'Compare your network against a target', html: () => bar('Target, e.g. ML engineer at a fintech company', 'gaps', 'Find gaps', target()) }
    ],
    people: [
      { id: 'search', label: 'Smart search', hint: 'Describe who you want in plain English', html: () => bar('e.g. senior AI engineers at product companies', 'search', 'Search with AI') +
        `<div class="ai-row" style="margin-top:8px">${EX.map(x => `<button class="chip" data-ai="ex" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>` },
      { id: 'brief', label: 'Person brief', hint: 'Talking points and a suggested ask for one connection (based on title and company only)', html: () => bar('Type a name, e.g. Priya Sharma', 'brief', 'Create brief') }
    ],
    shortlist: [
      { id: 'prio', label: 'Priority', hint: 'Who to message first, with an opening line', html: () => bar('Target role, e.g. AI Engineer at Google', 'prio', 'Rank my shortlist', target()) },
      { id: 'sched', label: 'Outreach schedule', hint: 'A day-by-day plan for your starred people', html: () => `<div class="ai-row"><input id="ai-in" data-ai-enter="sched" placeholder="Target role" value="${esc(target())}" maxlength="200">
        <select id="ai-pd" class="ai-sel" aria-label="People per day"><option value="1">1 per day</option><option value="2" selected>2 per day</option><option value="3">3 per day</option><option value="5">5 per day</option></select>
        <button class="btn pri" data-ai="sched">Build schedule</button></div>` }
    ],
    companies: [
      { id: 'cos', label: 'Company advisor', hint: 'Which companies to approach first', html: () => bar('Your goal, e.g. AI engineer roles at product companies', 'cos', 'Recommend companies') },
      { id: 'cmp', label: 'Compare two', hint: 'Compare two companies from your network', html: () => `<div class="ai-row"><input id="ai-in" data-ai-enter="cmp" placeholder="Company A" maxlength="100"><input id="ai-in2" data-ai-enter="cmp" placeholder="Company B" maxlength="100">
        <input id="ai-in3" data-ai-enter="cmp" placeholder="Your goal (optional)" value="${esc(target())}" maxlength="200"><button class="btn pri" data-ai="cmp">Compare</button></div>` }
    ],
    company: [
      { id: 'plan', label: 'Outreach plan', hint: 'A short plan for this company', html: () => bar('Role you want here, e.g. ML Engineer', 'plan', 'Plan outreach', target()) },
      { id: 'prep', label: 'Interview prep', hint: 'General preparation guidance (verify company details yourself)', html: () => bar('Role you are interviewing for, e.g. ML Engineer', 'prep', 'Prepare me', target()) }
    ],
    import: [
      { id: 'health', label: 'Health check', hint: 'What was imported and how reliable the numbers are', html: () => '<div class="ai-row"><button class="btn pri" data-ai="health">Run health check</button></div>' },
      { id: 'audit', label: 'Tag audit', hint: 'AI reviews a random sample of 25 people for wrong domain, AI or product tags', html: () => '<div class="ai-row"><button class="btn pri" data-ai="audit">Audit tags</button></div>' }
    ],
    best: [
      { id: 'expand', label: 'Role expander', hint: 'Adds related job-title keywords so ranking finds more people', html: () => '<div class="ai-row"><button class="btn pri" data-ai="expand">Expand my target role</button></div>' },
      { id: 'jd', label: 'Job description match', hint: 'Paste a job post and find the best contacts for it', html: () => '<div class="ai-form"><textarea id="ai-jd" rows="6" maxlength="4000" placeholder="Paste a job description here…"></textarea><button class="btn pri" data-ai="jd">Find people for this job</button></div>' }
    ]
  };
  const box = key => {
    const tools = TOOLS[key], cur = tools.find(t => t.id === TAB[key]) || tools[0];
    return `<div class="card ai-panel" id="aip" data-key="${key}"><div class="ai-h"><b>✨ AI tools</b><div class="ai-tabs">${tools.map(t => `<button class="chip ${t === cur ? 'on' : ''}" data-ai="tab" data-sync="1" data-tab="${t.id}">${esc(t.label)}</button>`).join('')}</div></div>
      <p class="sub ai-hint">${esc(cur.hint)}</p>${cur.html()}<div class="ai-out" id="ai-out"></div></div>`;
  };

  /* ---------- actions ---------- */
  const A = {};
  A.tab = b => { const p = $('#aip'); if (!p) return; const key = p.dataset.key; TAB[key] = b.dataset.tab; p.outerHTML = box(key); };

  // Dashboard
  A.dash = async () => {
    const r = await post('/insights', { ai: $('#fa')?.classList.contains('on') ? 1 : 0, product: $('#fp')?.classList.contains('on') ? 1 : 0 });
    out(`<h4>${esc(r.headline)}</h4>${r.insights.length ? '<b>Insights</b>' + ul(r.insights) : ''}${r.actions.length ? '<b>Next steps</b>' + ul(r.actions) : ''}`);
  };
  A.ask = async () => {
    const question = $('#ai-in').value.trim(); if (!question) return toast('Type a question first');
    const r = await post('/ask', { question });
    out(`<div class="ai-item">${esc(r.answer)}</div><div class="tags"><span class="tag">${r.total} matching</span></div>${r.people.length ? '<ul>' + r.people.map(p => `<li>${plink(p)} ${who(p)}</li>`).join('') + '</ul>' : ''}`);
  };
  A.gaps = async () => {
    const t = $('#ai-in').value.trim(); if (!t) return toast('Enter a target first');
    const r = await post('/gaps', { target: t });
    out(`<p>${esc(r.summary)}</p>${r.gaps.length ? '<b>Gaps</b>' + ul(r.gaps) : ''}${r.actions.length ? '<b>How to close them</b>' + ul(r.actions) : ''}`);
  };

  // People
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
  A.brief = async () => {
    const name = $('#ai-in').value.trim(); if (!name) return toast('Type a name first');
    const r = await post('/person-brief', { name });
    if (!r.person) return out('<p class="sub">No one found with that name.</p>');
    const p = r.person, b = r.brief;
    out(`<div class="ai-item">${plink(p)} ${who(p)} <span class="sub">· ${esc(p.band)} yrs</span></div><p>${esc(b.summary)}</p>${b.talking_points.length ? '<b>Talking points</b>' + ul(b.talking_points) : ''}
      <p><b>Suggested ask:</b> ${esc(b.suggested_ask)}</p>${b.caution ? `<p class="sub">${esc(b.caution)}</p>` : ''}${r.others.length ? `<p class="sub">Other matches: ${r.others.map(x => esc(x)).join(', ')}</p>` : ''}`);
  };

  // Shortlist
  A.prio = async () => {
    const r = await post('/prioritize', { role: $('#ai-in').value });
    out(r.people.length ? '<ol>' + r.people.map(p => `<li><b>${esc(p.name)}</b> ${who(p)}
      ${p.reason ? `<br>${esc(p.reason)}` : ''}${p.opener ? `<br><i>${esc(p.opener)}</i> <button class="btn sm" data-ai="copy" data-sync="1" data-text="${esc(p.opener)}">Copy opener</button>` : ''}</li>`).join('') + '</ol>'
      : '<p class="sub">Your shortlist is empty. Star some people first.</p>');
  };
  A.copy = b => copy(b.dataset.text || '');
  A.sched = async () => {
    const r = await post('/outreach-plan', { role: $('#ai-in').value, per_day: +$('#ai-pd').value });
    out(r.days.length ? r.days.map(d => `<div class="ai-item"><b>Day ${d.day}</b><ul>${d.tasks.map(t => `<li><b>${esc(t.name)}</b> ${who(t)}<br>${esc(t.action)}</li>`).join('')}</ul></div>`).join('')
      : '<p class="sub">Your shortlist is empty. Star some people first.</p>');
  };

  // Companies
  A.cos = async () => {
    const goal = $('#ai-in').value.trim(); if (!goal) return toast('Describe your goal first');
    const r = await post('/company-advisor', { goal });
    out(r.companies.length ? `<div class="cos">${r.companies.map(c => `<a class="co-card" href="#/company/${encodeURIComponent(c.company)}"><b>${esc(c.company)}</b>
      <div class="sub">${c.n} people · ${c.senior} senior · ${c.ai} in AI${c.product ? ' · product company' : ''}</div><div>${esc(c.reason)}</div></a>`).join('')}</div>` : '<p class="sub">No companies found. Import your connections first.</p>');
  };
  A.cmp = async () => {
    const a = $('#ai-in').value.trim(), b = $('#ai-in2').value.trim(); if (!a || !b) return toast('Enter two company names');
    const r = await post('/compare-companies', { a, b, goal: $('#ai-in3').value });
    const col = (c, pts) => `<div class="ai-item"><a class="co" href="#/company/${encodeURIComponent(c.company)}">${esc(c.company)}</a><div class="sub">${c.n} people · ${c.senior} senior · ${c.ai} in AI · avg ${c.avg_yoe} yrs</div>${ul(pts)}</div>`;
    out(`<div class="ai-cols">${col(r.a, r.a_points)}${col(r.b, r.b_points)}</div><p><b>${esc(r.verdict)}</b></p><p>${esc(r.recommendation)}</p>`);
  };

  // Company page
  A.plan = async () => {
    const company = $('.hero h1')?.textContent.trim(), r = await post('/company-plan', { company, role: $('#ai-in').value });
    out(`<p>${esc(r.summary)}</p>${r.steps.length ? '<b>Steps</b>' + ul(r.steps) : ''}${r.contacts.length ? '<b>Contact first</b><ul>' + r.contacts.map(c => `<li><b>${esc(c.name)}</b> <span class="sub">${esc(c.position)}</span><br>${esc(c.reason)}</li>`).join('') + '</ul>' : ''}`);
  };
  A.prep = async () => {
    const company = $('.hero h1')?.textContent.trim(), role = $('#ai-in').value.trim(); if (!role) return toast('Enter the role first');
    const r = await post('/interview-prep', { company, role });
    out(`<p class="sub">${r.grounded ? 'Includes recent web context.' : 'General guidance only. Verify company details yourself.'}</p>${r.questions.length ? '<b>Likely questions</b>' + ul(r.questions) : ''}${r.topics.length ? '<b>Topics to study</b>' + ul(r.topics) : ''}${r.ask_them.length ? '<b>Questions to ask them</b>' + ul(r.ask_them) : ''}`);
  };

  // Import
  A.health = async () => {
    const r = await api('/messages/data-health'), s = r.stats;
    if (!s.total) return out('<p class="sub">No data imported yet. Import your Connections.csv first.</p>');
    const pc = n => Math.round(n / s.total * 100) + '%', chip = ([l, n]) => `<span class="tag">${l}: ${n} (${pc(n)})</span>`;
    out(`<div class="tags"><span class="tag">Connections: ${s.total}</span>${[['Missing company', s.no_company], ['Missing title', s.no_position], ['Missing email', s.no_email], ['Missing date', s.no_date], ['Estimated experience', s.estimated]].map(chip).join('')}</div>
      <p>${esc(r.summary)}</p>${ul(r.tips)}`);
  };
  A.audit = async () => {
    const r = await api('/messages/tag-audit');
    if (!r.checked) return out('<p class="sub">No data to audit yet. Import your Connections.csv first.</p>');
    out(`<p>${esc(r.summary)}</p><p class="sub">Checked ${r.checked} random people. This is an AI opinion, so review before trusting it.</p>${r.issues.length ? '<ul>' + r.issues.map(i => `<li><b>${esc(i.position)}</b> <span class="sub">${esc(i.company)}</span><br>${esc(i.problem)}</li>`).join('') + '</ul>' : '<p>No clear tagging mistakes found in this sample.</p>'}`);
  };

  // Best
  A.expand = async () => {
    const inp = $('#br'), role = inp?.value.trim(); if (!role) return toast('Enter a target role first');
    const r = await post('/expand-role', { role });
    inp.value = r.keywords.join(' ');
    out(`<div class="ai-item">Searching with: <b>${esc(r.keywords.join(', '))}</b>${r.titles.length ? `<br><span class="sub">Related titles: ${esc(r.titles.join(', '))}</span>` : ''}<br><span class="sub">Press Find best to rank again.</span></div>`);
  };
  A.jd = async () => {
    const jd = $('#ai-jd').value.trim(); if (jd.length < 30) return toast('Paste a longer job description');
    const r = await post('/jd-match', { jd });
    if ($('#br') && r.keywords.length) $('#br').value = r.keywords.join(' ');
    if ($('#bt') && r.company) $('#bt').value = r.company;
    out(`<div class="ai-item"><b>${esc(r.role) || 'Role'}</b>${r.company ? ` at <b>${esc(r.company)}</b>` : ''}${r.skills.length ? `<br><span class="sub">Skills: ${esc(r.skills.join(', '))}</span>` : ''}</div>
      ${r.pitch ? `<p><b>How to position yourself:</b> ${esc(r.pitch)}</p>` : ''}
      ${r.people.length ? '<b>Best contacts for this job</b><ol>' + r.people.map(p => `<li>${plink(p)} ${who(p)} <span class="sub">· ${esc(p.band)} yrs · ${p.score} match</span></li>`).join('') + '</ol>' : '<p class="sub">No contacts found.</p>'}
      <p class="sub">The role and company fields below were filled in for you. Press Find best to rank with them.</p>`);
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

  // Referrals
  A.refine = async b => {
    const card = b.closest('.rf'), ta = card.querySelector('textarea'), ins = card.querySelector('[data-ai-ins]').value;
    if (!ta.value.trim()) return toast('Generate a draft first');
    const r = await post('/refine', { text: ta.value, instruction: ins });
    ta.value = r.message; ta.dispatchEvent(new Event('input'));
    const res = card.querySelector('[data-ai-res]'); if (res) res.hidden = true;
    toast('Message updated. Review before sending.');
  };
  A.check = async b => {
    const card = b.closest('.rf'), ta = card.querySelector('textarea'), res = card.querySelector('[data-ai-res]');
    if (!ta.value.trim()) return toast('Generate a draft first');
    const r = await post('/check', { text: ta.value, about: $('#ra')?.value || '' });
    if (res) { res.hidden = false; res.innerHTML = `<b>Quality: ${r.score}/100</b> · ${esc(r.verdict)}${ul(r.issues)}`; }
  };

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
    a.insertAdjacentHTML('afterbegin', `<select class="ai-sel" data-ai-ins aria-label="How to improve this message"><option value="shorter">Make shorter</option><option value="formal">More formal</option><option value="friendly">More friendly</option><option value="followup">Write follow-up</option><option value="email">Write as email</option>
      <option value="hindi">Translate: Hindi</option><option value="spanish">Translate: Spanish</option><option value="french">Translate: French</option><option value="german">Translate: German</option></select>
      <button class="btn sm" data-ai="refine">✨ Improve</button><button class="btn sm" data-ai="check">Check draft</button>`);
    a.insertAdjacentHTML('afterend', '<div class="ai-item" data-ai-res hidden></div>');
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
    if (!TOOLS[key]) return;
    if (!$('#aip')) {
      hero.insertAdjacentHTML('afterend', box(key));
      if (key === 'people' && LAST) out(`<div class="ai-item">🔎 <b>${esc(LAST.text)}</b><br><span class="sub">${esc(LAST.summary || 'Filters applied.')}</span> <button class="btn sm" data-ai="reset" data-sync="1">Clear AI filters</button></div>`);
      LAST = null;
    }
    if (key === 'best') hookBest();
  };
  new MutationObserver(mount).observe(view(), { childList: true });
  mount();
})();