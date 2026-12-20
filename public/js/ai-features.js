// AI features for every page. Load LAST (after app.js, referral.js and best.js).
// Reuses: $, $$, api, esc, toast, view, go, chart (from app.js). Works by watching #view, so it survives every re-render.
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
    .ai-msg{white-space:pre-wrap;margin:6px 0}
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
  const copyBtn = t => `<button class="btn sm" data-ai="copy" data-sync="1" data-text="${esc(t)}">Copy</button>`;
  const msg = (title, text) => `<div class="ai-item"><b>${title}</b><div class="ai-msg">${esc(text)}</div>${copyBtn(text)}</div>`;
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
  // Your name signs messages. It is remembered in the same place the Referrals page uses.
  const myName = () => {
    let n = ls('ref_name');
    if (!n) { n = (prompt('Your name, used to sign messages:') || '').trim(); if (n) localStorage.setItem('ref_name', n); }
    return n;
  };
  const me = name => ({ name, about: ls('ref_about') });
  const val = id => ($('#' + id)?.value || '').trim();
  let LAST = null; // last AI search, shown once on the People page
  const TAB = {};  // remembers the selected tab per page

  /* ---------- tool definitions (one tab per tool) ---------- */
  const bar = (ph, act, label, v = '') => `<div class="ai-row"><input id="ai-in" data-ai-enter="${act}" placeholder="${esc(ph)}" value="${esc(v)}" maxlength="300"><button class="btn pri" data-ai="${act}">${label}</button></div>`;
  const btn = (act, label) => `<div class="ai-row"><button class="btn pri" data-ai="${act}">${label}</button></div>`;
  const inp = (id, ph, act, v = '') => `<input id="${id}" data-ai-enter="${act}" placeholder="${esc(ph)}" value="${esc(v)}" maxlength="300">`;
  const EX = ['senior AI engineers at product companies', 'people with 8+ years experience who have an email', 'recently connected data scientists'];
  const target = () => ls('ref_target') || ls('b_role');
  const TOOLS = {
    dash: [
      { id: 'insights', label: 'Insights', hint: 'Summary and next steps from your numbers', html: () => btn('dash', 'Generate insights') },
      { id: 'ask', label: 'Ask your network', hint: 'The AI plans a query and the server counts real rows, so answers are not guesses', html: () => bar('e.g. How many senior people work at Google?', 'ask', 'Ask') },
      { id: 'cv', label: 'Chart builder', hint: 'Describe a chart; the numbers come straight from your database', html: () => bar('e.g. Top companies for AI people as a bar chart', 'cv', 'Build chart') },
      { id: 'gaps', label: 'Network gaps', hint: 'Compare your network against a target', html: () => bar('Target, e.g. ML engineer at a fintech company', 'gaps', 'Find gaps', target()) },
      { id: 'conc', label: 'Concentration risk', hint: 'Is too much of your network in one company or domain?', html: () => btn('conc', 'Check concentration') },
      { id: 'news', label: 'Company news', hint: 'Recent hiring, funding and layoff news for your top 5 companies (needs TAVILY_API_KEY)', html: () => btn('news', 'Get news digest') }
    ],
    people: [
      { id: 'search', label: 'Smart search', hint: 'Describe who you want in plain English', html: () => bar('e.g. senior AI engineers at product companies', 'search', 'Search with AI') +
        `<div class="ai-row" style="margin-top:8px">${EX.map(x => `<button class="chip" data-ai="ex" data-q="${esc(x)}">${esc(x)}</button>`).join('')}</div>` },
      { id: 'brief', label: 'Person brief', hint: 'Talking points and a suggested ask for one connection (based on title and company only)', html: () => bar('Type a name, e.g. Priya Sharma', 'brief', 'Create brief') },
      { id: 'intro', label: 'Intro request', hint: 'Ask a contact whether they can introduce you to someone at a company', html: () => `<div class="ai-row">${inp('ai-in', 'Contact name', 'intro')}${inp('ai-in2', 'Company you want an intro to', 'intro')}${inp('ai-in3', 'Role or team (optional)', 'intro')}<button class="btn pri" data-ai="intro">Write request</button></div>` },
      { id: 'occ', label: 'Occasion message', hint: 'Congratulations, thanks or a catch-up, using only facts you give', html: () => `<div class="ai-row">${inp('ai-in', 'Contact name', 'occ')}
        <select id="ai-occ" class="ai-sel" aria-label="Occasion"><option value="new_role">New role</option><option value="promotion">Promotion</option><option value="anniversary">Work anniversary</option><option value="thanks">Thank you</option><option value="catch_up">Catch up</option></select>
        ${inp('ai-in2', 'Short note (optional), e.g. joined Acme as Staff Engineer', 'occ')}<button class="btn pri" data-ai="occ">Write message</button></div>` },
      { id: 'call', label: 'Call prep / thanks', hint: 'Prepare for a call, or write the thank-you afterwards from your notes', html: () => `<div class="ai-row">${inp('ai-in', 'Contact name', 'call')}
        <select id="ai-mode" class="ai-sel" aria-label="Mode"><option value="prep">Prepare for a call</option><option value="thanks">Thank-you after a call</option></select>
        ${inp('ai-in2', 'Your goal for the call, or what you discussed', 'call')}<button class="btn pri" data-ai="call">Create</button></div>` },
      { id: 'cm', label: 'Post comments', hint: 'Paste a contact\'s post and get 3 thoughtful comment options', html: () => '<div class="ai-form"><textarea id="ai-post" rows="4" maxlength="2000" placeholder="Paste the text of the LinkedIn post…"></textarea><button class="btn pri" data-ai="cm">Suggest comments</button></div>' }
    ],
    shortlist: [
      { id: 'prio', label: 'Priority', hint: 'Who to message first, with an opening line', html: () => bar('Target role, e.g. AI Engineer at Google', 'prio', 'Rank my shortlist', target()) },
      { id: 'sched', label: 'Outreach schedule', hint: 'A day-by-day plan for your starred people', html: () => `<div class="ai-row">${inp('ai-in', 'Target role', 'sched', target())}
        <select id="ai-pd" class="ai-sel" aria-label="People per day"><option value="1">1 per day</option><option value="2" selected>2 per day</option><option value="3">3 per day</option><option value="5">5 per day</option></select>
        <button class="btn pri" data-ai="sched">Build schedule</button></div>` },
      { id: 'camp', label: 'Campaign builder', hint: 'Picks people (your shortlist first), writes every message and schedules them in one step', html: () => `<div class="ai-row">${inp('ai-in', 'Role you want a referral for', 'camp', target())}
        <select id="ai-n" class="ai-sel" aria-label="How many people"><option value="3">3 people</option><option value="5" selected>5 people</option><option value="8">8 people</option><option value="10">10 people</option></select>
        <select id="ai-pd" class="ai-sel" aria-label="People per day"><option value="1">1 per day</option><option value="2" selected>2 per day</option><option value="3">3 per day</option><option value="5">5 per day</option></select>
        <button class="btn pri" data-ai="camp">Build campaign</button></div>` }
    ],
    companies: [
      { id: 'cos', label: 'Company advisor', hint: 'Which companies to approach first', html: () => bar('Your goal, e.g. AI engineer roles at product companies', 'cos', 'Recommend companies') },
      { id: 'cmp', label: 'Compare two', hint: 'Compare two companies from your network', html: () => `<div class="ai-row">${inp('ai-in', 'Company A', 'cmp')}${inp('ai-in2', 'Company B', 'cmp')}${inp('ai-in3', 'Your goal (optional)', 'cmp', target())}<button class="btn pri" data-ai="cmp">Compare</button></div>` },
      { id: 'types', label: 'Company types', hint: 'AI groups your top 30 companies by type (an opinion based on company names)', html: () => btn('types', 'Classify my companies') },
      { id: 'radar', label: 'Open roles radar', hint: 'Looks for current openings at your top companies (needs TAVILY_API_KEY)', html: () => `<div class="ai-row">${inp('ai-in', 'Role you want, e.g. ML Engineer', 'radar', target())}${inp('ai-in2', 'One company (optional, otherwise your top 5)', 'radar')}<button class="btn pri" data-ai="radar">Find open roles</button></div>` }
    ],
    company: [
      { id: 'plan', label: 'Outreach plan', hint: 'A short plan for this company', html: () => bar('Role you want here, e.g. ML Engineer', 'plan', 'Plan outreach', target()) },
      { id: 'prep', label: 'Interview prep', hint: 'General preparation guidance (verify company details yourself)', html: () => bar('Role you are interviewing for, e.g. ML Engineer', 'prep', 'Prepare me', target()) }
    ],
    import: [
      { id: 'health', label: 'Health check', hint: 'What was imported and how reliable the numbers are', html: () => btn('health', 'Run health check') },
      { id: 'audit', label: 'Tag audit', hint: 'AI reviews a random sample of 25 people for wrong domain, AI or product tags', html: () => btn('audit', 'Audit tags') }
    ],
    best: [
      { id: 'expand', label: 'Role expander', hint: 'Adds related job-title keywords so ranking finds more people', html: () => btn('expand', 'Expand my target role') },
      { id: 'jd', label: 'Job description match', hint: 'Paste a job post and find the best contacts for it', html: () => '<div class="ai-form"><textarea id="ai-jd" rows="6" maxlength="4000" placeholder="Paste a job description here…"></textarea><button class="btn pri" data-ai="jd">Find people for this job</button></div>' },
      { id: 'cover', label: 'Cover letter', hint: 'Uses only the facts you give about yourself, nothing invented', html: () => `<div class="ai-form"><textarea id="ai-jd" rows="5" maxlength="4000" placeholder="Paste the job description…"></textarea>
        <textarea id="ai-about" rows="3" maxlength="600" placeholder="About you: facts only (experience, skills, achievements)">${esc(ls('ref_about'))}</textarea>
        <input id="ai-ref" placeholder="Name of the person who suggested you apply (optional)" maxlength="80"><button class="btn pri" data-ai="cover">Write cover letter</button></div>` },
      { id: 'resume', label: 'Resume tailor', hint: 'Rewrites your bullets with the job\'s wording without adding any new facts', html: () => `<div class="ai-form"><textarea id="ai-jd" rows="4" maxlength="4000" placeholder="Paste the job description…"></textarea>
        <textarea id="ai-bul" rows="5" maxlength="2500" placeholder="Paste your resume bullets, one per line…"></textarea><button class="btn pri" data-ai="resume">Tailor my bullets</button></div>` },
      { id: 'career', label: 'Career paths', hint: 'Titles that senior people in your network hold, with real counts', html: () => bar('Target role, e.g. Engineering Manager', 'career', 'Explore paths', target()) }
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
  A.copy = b => copy(b.dataset.text || '');

  // ----- Dashboard
  A.dash = async () => {
    const r = await post('/insights', { ai: $('#fa')?.classList.contains('on') ? 1 : 0, product: $('#fp')?.classList.contains('on') ? 1 : 0 });
    out(`<h4>${esc(r.headline)}</h4>${r.insights.length ? '<b>Insights</b>' + ul(r.insights) : ''}${r.actions.length ? '<b>Next steps</b>' + ul(r.actions) : ''}`);
  };
  A.ask = async () => {
    const question = val('ai-in'); if (!question) return toast('Type a question first');
    const r = await post('/ask', { question });
    out(`<div class="ai-item">${esc(r.answer)}</div><div class="tags"><span class="tag">${r.total} matching</span></div>${r.people.length ? '<ul>' + r.people.map(p => `<li>${plink(p)} ${who(p)}</li>`).join('') + '</ul>' : ''}`);
  };
  const PAL = ['#0a66c2', '#7c3aed', '#057642', '#c37d16', '#cc1016', '#378fe9', '#70b5f9', '#915907', '#a78bfa', '#01754f', '#004182', '#bac4ce'];
  A.cv = async () => {
    const request = val('ai-in'); if (!request) return toast('Describe the chart you want');
    const r = await post('/chart-data', { request });
    if (!r.labels.length) return out('<p class="sub">No data matched that request. Try describing it differently.</p>');
    out(`<h4>${esc(r.title)}</h4><div class="ch"><canvas id="ai-cv"></canvas></div>`);
    chart('ai-cv', r.type, r.labels, [{ label: r.title, data: r.values, color: '#0a66c2', colors: r.labels.map((_, i) => PAL[i % PAL.length]) }], { h: r.type === 'bar' && r.labels.length > 6 });
  };
  A.gaps = async () => {
    const t = val('ai-in'); if (!t) return toast('Enter a target first');
    const r = await post('/gaps', { target: t });
    out(`<p>${esc(r.summary)}</p>${r.gaps.length ? '<b>Gaps</b>' + ul(r.gaps) : ''}${r.actions.length ? '<b>How to close them</b>' + ul(r.actions) : ''}`);
  };
  A.conc = async () => {
    const r = await post('/concentration');
    if (!r.stats) return out('<p class="sub">Import your connections first.</p>');
    const s = r.stats, tag = { low: 'Low risk', medium: 'Medium risk', high: 'High risk' }[r.risk];
    out(`<div class="tags"><span class="tag"><b>${tag}</b></span>${s.top_company ? `<span class="tag">Top company: ${esc(s.top_company.name)} (${s.top_company.share_pct}%)</span>` : ''}<span class="tag">Top 3 companies: ${s.top3_companies_share_pct}%</span>
      ${s.top_domain ? `<span class="tag">Top domain: ${esc(s.top_domain.name)} (${s.top_domain.share_pct}%)</span>` : ''}<span class="tag">Senior: ${s.senior_share_pct}%</span><span class="tag">Companies with 1 contact: ${s.companies_with_one_contact}</span></div>
      <p>${esc(r.summary)}</p>${r.actions.length ? '<b>How to diversify</b>' + ul(r.actions) : ''}`);
  };
  A.news = async () => {
    const r = await post('/news-digest'), L = { good: 'Good time to reach out', cautious: 'Be cautious', neutral: 'Neutral', none: 'No relevant news' };
    out(r.items.length ? r.items.map(i => `<div class="ai-item"><a class="co" href="#/company/${encodeURIComponent(i.company)}">${esc(i.company)}</a> <span class="tag">${L[i.signal]}</span><p style="margin-top:6px">${esc(i.summary)}</p>
      <div class="sub">${i.sources.map(s => `<a class="co" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title) || 'Source'}</a>`).join(' · ')}</div></div>`).join('') + '<p class="sub">Summaries come from web search results. Open the sources to confirm.</p>'
      : '<p class="sub">No recent news found for your top companies.</p>');
  };
  A.explain = async b => {
    const card = b.closest('.card'), res = card.querySelector('[data-ai-exp]');
    const r = await post('/explain-chart', { chart: b.dataset.chart, ai: $('#fa')?.classList.contains('on') ? 1 : 0, product: $('#fp')?.classList.contains('on') ? 1 : 0 });
    if (res) { res.hidden = false; res.innerHTML = `${esc(r.explanation)}${r.action ? `<br><b>Try this:</b> ${esc(r.action)}` : ''}`; }
  };

  // ----- People
  A.search = async () => {
    const text = val('ai-in'); if (!text) return toast('Describe who you are looking for');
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
    const name = val('ai-in'); if (!name) return toast('Type a name first');
    const r = await post('/person-brief', { name });
    if (!r.person) return out('<p class="sub">No one found with that name.</p>');
    const p = r.person, b = r.brief;
    out(`<div class="ai-item">${plink(p)} ${who(p)} <span class="sub">· ${esc(p.band)} yrs</span></div><p>${esc(b.summary)}</p>${b.talking_points.length ? '<b>Talking points</b>' + ul(b.talking_points) : ''}
      <p><b>Suggested ask:</b> ${esc(b.suggested_ask)}</p>${b.caution ? `<p class="sub">${esc(b.caution)}</p>` : ''}${r.others.length ? `<p class="sub">Other matches: ${r.others.map(x => esc(x)).join(', ')}</p>` : ''}`);
  };
  A.intro = async () => {
    const name = val('ai-in'), company = val('ai-in2'); if (!name || !company) return toast('Enter the contact and the company');
    const sn = myName(); if (!sn) return toast('Your name is needed to sign the message');
    const r = await post('/intro-request', { name, target_company: company, target_role: val('ai-in3'), sender: me(sn), tone: ls('ref_tone') || 'friendly' });
    out(msg(`To ${esc(r.person.name)}`, r.message) + '<p class="sub">Review before sending. The message does not assume this person knows anyone there.</p>');
  };
  A.occ = async () => {
    const name = val('ai-in'); if (!name) return toast('Type a name first');
    const sn = myName(); if (!sn) return toast('Your name is needed to sign the message');
    const r = await post('/occasion', { name, occasion: $('#ai-occ').value, note: val('ai-in2'), sender: me(sn) });
    out(msg(`To ${esc(r.person.name)}`, r.message));
  };
  A.call = async () => {
    const name = val('ai-in'), mode = $('#ai-mode').value, text = val('ai-in2'); if (!name) return toast('Type a name first'); if (!text) return toast(mode === 'prep' ? 'Describe your goal for the call' : 'Add a few notes first');
    const sn = mode === 'thanks' ? myName() : ls('ref_name'); if (mode === 'thanks' && !sn) return toast('Your name is needed to sign the message');
    const r = await post('/call-notes', { name, mode, text, sender: me(sn) });
    out(r.mode === 'thanks' ? msg(`Thank-you to ${esc(r.person.name)}`, r.message)
      : `<div class="ai-item"><b>${esc(r.person.name)}</b> ${who(r.person)}</div>${r.agenda.length ? '<b>Agenda</b>' + ul(r.agenda) : ''}${r.questions.length ? '<b>Questions to ask</b>' + ul(r.questions) : ''}${r.avoid.length ? '<b>Avoid</b>' + ul(r.avoid) : ''}`);
  };
  A.cm = async () => {
    const post_ = val('ai-post'); if (post_.length < 20) return toast("Paste the post's text first");
    const r = await post('/comments', { post: post_ });
    out(r.comments.map((c, i) => msg(`Option ${i + 1}`, c)).join(''));
  };

  // ----- Shortlist
  A.prio = async () => {
    const r = await post('/prioritize', { role: val('ai-in') });
    out(r.people.length ? '<ol>' + r.people.map(p => `<li><b>${esc(p.name)}</b> ${who(p)}
      ${p.reason ? `<br>${esc(p.reason)}` : ''}${p.opener ? `<br><i>${esc(p.opener)}</i> ${copyBtn(p.opener)}` : ''}</li>`).join('') + '</ol>'
      : '<p class="sub">Your shortlist is empty. Star some people first.</p>');
  };
  A.sched = async () => {
    const r = await post('/outreach-plan', { role: val('ai-in'), per_day: +$('#ai-pd').value });
    out(r.days.length ? r.days.map(d => `<div class="ai-item"><b>Day ${d.day}</b><ul>${d.tasks.map(t => `<li><b>${esc(t.name)}</b> ${who(t)}<br>${esc(t.action)}</li>`).join('')}</ul></div>`).join('')
      : '<p class="sub">Your shortlist is empty. Star some people first.</p>');
  };
  A.camp = async () => {
    const role = val('ai-in'); if (!role) return toast('Enter the role you want');
    const sn = myName(); if (!sn) return toast('Your name is needed to sign the messages');
    const r = await post('/campaign', { role, count: +$('#ai-n').value, per_day: +$('#ai-pd').value, sender: me(sn), tone: ls('ref_tone') || 'friendly' });
    if (!r.days.length) return out('<p class="sub">No contacts found. Import your connections first.</p>');
    const task = t => `<div style="margin-top:8px">${plink(t)} ${who(t)}${t.starred ? '' : ' <span class="tag">not starred</span>'}${t.message ? `<div class="ai-msg">${esc(t.message)}</div>${copyBtn(t.message)}` : '<div class="sub">No draft came back for this person.</div>'}</div>`;
    out(`<p class="sub">${r.starred ? `${r.starred} from your shortlist` : 'No starred people, so the best-ranked contacts were used'}. Review every message before sending it yourself.</p>` +
      r.days.map(d => `<div class="ai-item"><b>Day ${d.day}</b>${d.tasks.map(task).join('')}</div>`).join(''));
  };

  // ----- Companies
  A.cos = async () => {
    const goal = val('ai-in'); if (!goal) return toast('Describe your goal first');
    const r = await post('/company-advisor', { goal });
    out(r.companies.length ? `<div class="cos">${r.companies.map(c => `<a class="co-card" href="#/company/${encodeURIComponent(c.company)}"><b>${esc(c.company)}</b>
      <div class="sub">${c.n} people · ${c.senior} senior · ${c.ai} in AI${c.product ? ' · product company' : ''}</div><div>${esc(c.reason)}</div></a>`).join('')}</div>` : '<p class="sub">No companies found. Import your connections first.</p>');
  };
  A.cmp = async () => {
    const a = val('ai-in'), b = val('ai-in2'); if (!a || !b) return toast('Enter two company names');
    const r = await post('/compare-companies', { a, b, goal: val('ai-in3') });
    const col = (c, pts) => `<div class="ai-item"><a class="co" href="#/company/${encodeURIComponent(c.company)}">${esc(c.company)}</a><div class="sub">${c.n} people · ${c.senior} senior · ${c.ai} in AI · avg ${c.avg_yoe} yrs</div>${ul(pts)}</div>`;
    out(`<div class="ai-cols">${col(r.a, r.a_points)}${col(r.b, r.b_points)}</div><p><b>${esc(r.verdict)}</b></p><p>${esc(r.recommendation)}</p>`);
  };
  A.types = async () => {
    const r = await post('/company-types'), L = { startup: 'Startups', big_tech: 'Big tech', consulting_services: 'Consulting and services', finance: 'Finance', other: 'Other or unknown' };
    if (!r.companies.length) return out('<p class="sub">No companies found. Import your connections first.</p>');
    out(Object.keys(L).map(t => { const cs = r.companies.filter(c => c.type === t); return cs.length ? `<div class="ai-item"><b>${L[t]}</b> <span class="sub">(${cs.length})</span><div class="tags" style="margin-top:6px">${cs.map(c => `<a class="tag" href="#/company/${encodeURIComponent(c.company)}">${esc(c.company)} · ${c.n}</a>`).join('')}</div></div>` : ''; }).join('') +
      '<p class="sub">This is an AI opinion based on company names. Companies it does not recognise are listed under Other.</p>');
  };
  A.radar = async () => {
    const role = val('ai-in'); if (!role) return toast('Enter the role you want');
    const r = await post('/roles-radar', { role, company: val('ai-in2') });
    out(r.roles.length ? '<ul>' + r.roles.map(x => `<li><a class="co" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer"><b>${esc(x.title) || 'Opening'}</b></a> <span class="sub">at ${esc(x.company)}</span><br>${esc(x.why)}</li>`).join('') + '</ul>' +
      `<p class="sub">Searched: ${esc(r.searched.join(', '))}. Open each link to confirm the role is still open, then use your contacts there for a referral.</p>`
      : `<p class="sub">No matching openings found${r.searched.length ? ' at ' + esc(r.searched.join(', ')) : ''}. Try a broader role.</p>`);
  };

  // ----- Company page
  A.plan = async () => {
    const company = $('.hero h1')?.textContent.trim(), r = await post('/company-plan', { company, role: val('ai-in') });
    out(`<p>${esc(r.summary)}</p>${r.steps.length ? '<b>Steps</b>' + ul(r.steps) : ''}${r.contacts.length ? '<b>Contact first</b><ul>' + r.contacts.map(c => `<li><b>${esc(c.name)}</b> <span class="sub">${esc(c.position)}</span><br>${esc(c.reason)}</li>`).join('') + '</ul>' : ''}`);
  };
  A.prep = async () => {
    const company = $('.hero h1')?.textContent.trim(), role = val('ai-in'); if (!role) return toast('Enter the role first');
    const r = await post('/interview-prep', { company, role });
    out(`<p class="sub">${r.grounded ? 'Includes recent web context.' : 'General guidance only. Verify company details yourself.'}</p>${r.questions.length ? '<b>Likely questions</b>' + ul(r.questions) : ''}${r.topics.length ? '<b>Topics to study</b>' + ul(r.topics) : ''}${r.ask_them.length ? '<b>Questions to ask them</b>' + ul(r.ask_them) : ''}`);
  };

  // ----- Import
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

  // ----- Best
  A.expand = async () => {
    const i = $('#br'), role = i?.value.trim(); if (!role) return toast('Enter a target role first');
    const r = await post('/expand-role', { role });
    i.value = r.keywords.join(' ');
    out(`<div class="ai-item">Searching with: <b>${esc(r.keywords.join(', '))}</b>${r.titles.length ? `<br><span class="sub">Related titles: ${esc(r.titles.join(', '))}</span>` : ''}<br><span class="sub">Press Find best to rank again.</span></div>`);
  };
  A.jd = async () => {
    const jd = val('ai-jd'); if (jd.length < 30) return toast('Paste a longer job description');
    const r = await post('/jd-match', { jd });
    if ($('#br') && r.keywords.length) $('#br').value = r.keywords.join(' ');
    if ($('#bt') && r.company) $('#bt').value = r.company;
    out(`<div class="ai-item"><b>${esc(r.role) || 'Role'}</b>${r.company ? ` at <b>${esc(r.company)}</b>` : ''}${r.skills.length ? `<br><span class="sub">Skills: ${esc(r.skills.join(', '))}</span>` : ''}</div>
      ${r.pitch ? `<p><b>How to position yourself:</b> ${esc(r.pitch)}</p>` : ''}
      ${r.people.length ? '<b>Best contacts for this job</b><ol>' + r.people.map(p => `<li>${plink(p)} ${who(p)} <span class="sub">· ${esc(p.band)} yrs · ${p.score} match</span></li>`).join('') + '</ol>' : '<p class="sub">No contacts found.</p>'}
      <p class="sub">The role and company fields below were filled in for you. Press Find best to rank with them.</p>`);
  };
  A.cover = async () => {
    const jd = val('ai-jd'), about = val('ai-about'); if (jd.length < 30) return toast('Paste a longer job description'); if (about.length < 20) return toast('Add a few facts about yourself');
    const sn = myName(); if (!sn) return toast('Your name is needed to sign the letter');
    localStorage.setItem('ref_about', about);
    const r = await post('/cover-letter', { jd, sender: { name: sn, about }, referrer: val('ai-ref') });
    out(msg('Cover letter', r.letter) + '<p class="sub">Check every claim against your real experience before sending.</p>');
  };
  A.resume = async () => {
    const jd = val('ai-jd'), bullets = val('ai-bul'); if (jd.length < 30) return toast('Paste a longer job description'); if (bullets.length < 20) return toast('Paste some resume bullets');
    const r = await post('/resume-tailor', { jd, bullets });
    out((r.rewrites.length ? r.rewrites.map(w => `<div class="ai-item"><div class="sub">Before: ${esc(w.original)}</div><div class="ai-msg"><b>${esc(w.improved)}</b></div>${w.note ? `<div class="sub">${esc(w.note)}</div>` : ''}${copyBtn(w.improved)}</div>`).join('') : '<p class="sub">No rewrites came back. Try more bullets.</p>') +
      (r.missing.length ? '<b>Requirements nothing in your bullets supports</b>' + ul(r.missing) : '') + '<p class="sub">Only use rewrites that are true for you.</p>');
  };
  A.career = async () => {
    const t = val('ai-in'); if (!t) return toast('Enter a target role first');
    const r = await post('/career-paths', { target: t });
    if (!r.matched) return out('<p class="sub">No senior people in your network have titles matching that role. Try a broader title.</p>');
    out(`<p>${esc(r.summary)}</p>${r.steps.length ? '<b>Typical progression</b><ol>' + r.steps.map(x => `<li>${esc(x)}</li>`).join('') + '</ol>' : ''}
      <b>Titles held by ${r.matched} senior contacts</b><div class="tags">${r.top_titles.map(x => `<span class="tag">${esc(x.title)} · ${x.n}</span>`).join('')}</div>`);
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
    const f = { name: val('dm-n'), target: val('dm-t'), about: val('dm-a') }, tone = $('#dm-tone').value;
    if (!f.name || !f.target) return toast('Enter your name and the role you want');
    Object.entries(f).forEach(([k, v]) => localStorage.setItem('ref_' + k, v)); localStorage.setItem('ref_tone', tone);
    const r = await post('/draft', { ids: [+b.dataset.id], sender: f, tone }), d = r.drafts[0];
    if (!d || !d.message) throw new Error('No draft came back. Try again.');
    const o = $('#dm-o'); if (o) o.value = d.message;
  };
  A['dm-copy'] = () => { const v = $('#dm-o')?.value || ''; v.trim() ? copy(v) : toast('Write a message first'); };

  // ----- Referrals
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
  // "Explain" button under each dashboard chart (the dashboard re-renders when its chips are toggled, so this runs every time).
  const CHARTS = { cb: 'bands', ca: 'ai_bands', cc: 'companies', cd: 'domains', cy: 'years' };
  const hookDash = () => Object.entries(CHARTS).forEach(([id, kind]) => {
    const card = $('#' + id)?.closest('.card'); if (!card || card.querySelector('[data-ai="explain"]')) return;
    const sub = card.querySelector('.sub'); if (!sub) return;
    sub.insertAdjacentHTML('afterend', `<button class="btn sm" data-ai="explain" data-chart="${kind}" style="margin-bottom:8px">✨ Explain this chart</button><div class="ai-item" data-ai-exp hidden style="margin-bottom:10px"></div>`);
  });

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
    if (key === 'dash') hookDash();
  };
  new MutationObserver(mount).observe(view(), { childList: true });
  mount();
})();