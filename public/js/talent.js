// AI Talent Finder page (#/talent). Load after smart-search.js and before ai-features.js.
(() => {
  const post = (p, b) => api('/messages' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  for (const sel of ['#nav', '#tabs']) $(sel)?.insertAdjacentHTML('beforeend', `<a href="#/talent" data-nav="talent">${I.people}<span>Talent finder</span></a>`);
  TITLES.talent = 'Talent finder';
  const GROUPS = { candidate: 'Could do the job', hiring_manager: 'Likely hiring managers', referrer: 'Can refer', recruiter: 'Recruiters' };
  const ul = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const person = (p, role) => `<li><b>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>` : esc(p.name)}</b>, fit ${p.fit}/100
    <div class="sub">${esc(p.position) || '-'} at ${esc(p.company) || '-'}</div><div>${esc(p.why)}</div><div class="sub">Check: ${esc(p.verify)}</div>
    <button class="btn sm" data-pdraft data-id="${p.id}" data-name="${esc(p.name)}" data-role="${esc(role)}">Draft message</button>
    <button class="btn sm" data-ptrack data-id="${p.id}" data-role="${esc(role)}">Track</button></li>`;

  async function run(btn, out, work) {
    btn.disabled = true; out.innerHTML = '<div class="load">Analysing…</div>';
    try { out.innerHTML = await work(); } catch (e) { out.innerHTML = `<p class="sub">${esc(e.message)}</p>`; }
    btn.disabled = false;
  }

  pages.talent = async () => {
    view().innerHTML = `<div class="hero"><div><h1>Talent finder</h1><p class="sub">Paste an AI job description to find the right people.</p></div></div>
      <div class="card"><textarea id="tf-jd" rows="8" maxlength="4000" style="width:100%" aria-label="Job description" placeholder="Job description"></textarea>
        <button class="btn pri" id="tf-go">Find people in my network</button></div><div id="tf-out"></div>
      <div class="card" style="margin-top:14px"><h3>Compare resumes for this job</h3><p class="sub">Up to 5. Put a line containing only === between resumes. Remove phone numbers and addresses first.</p>
        <textarea id="tf-cv" rows="8" style="width:100%" aria-label="Resumes"></textarea><button class="btn" id="tf-eval">Compare resumes</button></div><div id="tf-cvout"></div>`;
    $('#tf-out').addEventListener('click', async e => {
      const d = e.target.closest('[data-pdraft]');
      if (d) return window.AI_OPEN_DRAFT ? window.AI_OPEN_DRAFT(+d.dataset.id, d.dataset.name, d.dataset.role, localStorage.getItem('pro_about') || '') : toast('The draft tool did not load. Refresh the page.');
      const t = e.target.closest('[data-ptrack]');
      if (!t) return;
      t.disabled = true;
      try { const r = await post('/followups', { connection_id: +t.dataset.id, role: t.dataset.role, status: 'planned', today: new Date().toLocaleDateString('en-CA') }); toast(r.already ? 'Already in your tracker' : 'Added to Follow-ups'); }
      catch (x) { toast(x.message); t.disabled = false; }
    });
    $('#tf-go').onclick = e => run(e.currentTarget, $('#tf-out'), async () => {
      const r = await post('/talent/match', { jd: $('#tf-jd').value });
      const groups = Object.entries(GROUPS).map(([k, label]) => {
        const g = r.people.filter(p => p.type === k);
        return g.length ? `<div class="card" style="margin-top:14px"><h3>${label}</h3><ol>${g.map(p => person(p, r.title)).join('')}</ol></div>` : '';
      }).join('');
      return `<div class="card" style="margin-top:14px"><h3>${esc(r.title)}</h3><p class="sub">Must have: ${esc(r.must_have.join(', '))}</p><p>Screening questions</p>${ul(r.questions)}</div>${groups || '<p class="sub">No suitable connections found. Import more connections or widen the description.</p>'}`;
    });
    $('#tf-eval').onclick = e => run(e.currentTarget, $('#tf-cvout'), async () => {
      const resumes = $('#tf-cv').value.split(/^\s*===\s*$/m).map(x => x.trim()).filter(Boolean);
      const r = await post('/talent/evaluate', { jd: $('#tf-jd').value, resumes });
      return r.results.map(x => `<div class="card" style="margin-top:14px"><h3>Resume ${x.n}: ${x.score}/100</h3><p>Evidence</p>${ul(x.evidence)}<p>Gaps</p>${ul(x.gaps)}<p class="sub">Ask: ${esc(x.ask)}</p></div>`).join('') || '<p class="sub">No result. Try again.</p>';
    });
  };
  if (location.hash.startsWith('#/talent')) route();
})();