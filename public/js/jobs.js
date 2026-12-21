// Jobs page (#/jobs): paste job descriptions, rank them against your resume and see the best referral contacts for each.
// Load after best.js and BEFORE ai-features.js. Reuses: $, $$, api, esc, toast, view, pages, TITLES, route (from app.js).
(() => {
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const sv = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
  const post = (p, b) => api('/messages' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const today = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>';
  document.head.insertAdjacentHTML('beforeend', `<style>
    .jb-form{display:grid;gap:10px}
    .jb-form textarea{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:9px 12px;outline:0;width:100%;font:inherit;color:var(--tx);resize:vertical}
    .jb-form textarea:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .jb-job{display:grid;gap:6px}.jb-job .top{display:flex;justify-content:space-between;align-items:center;font-weight:600;font-size:13px}
    .jb-card{margin-top:14px}
    .jb-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start}
    .jb-score{font-size:34px;font-weight:700;line-height:1;white-space:nowrap}
    .jb-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:10px}
    .jb-ppl{padding-left:20px;display:grid;gap:10px;margin-top:8px}.jb-ppl li{min-width:0}
    .jb-badge{background:var(--pri);color:#fff}
  </style>`);
  for (const sel of ['#nav', '#tabs']) { const h = $(sel); if (h) h.insertAdjacentHTML('beforeend', `<a href="#/jobs" data-nav="jobs">${ICON}<span>Jobs</span></a>`); }
  TITLES.jobs = 'Jobs';

  const tone = s => s >= 80 ? 'var(--green)' : s >= 65 ? 'var(--c3)' : s >= 50 ? 'var(--gold)' : 'var(--red)';
  const tags = a => a && a.length ? `<div class="tags">${a.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : '<p class="sub">None.</p>';
  const person = (p, title) => `<li><b>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>` : esc(p.name)}</b>${p.at_company ? ' <span class="tag jb-badge">At this company</span>' : ''}
    <span class="sub">${esc(p.position) || '-'} at ${esc(p.company) || '-'} · ${esc(p.band)} yrs</span>${p.reason ? `<br>${esc(p.reason)}` : ''}
    <br><button class="btn sm" data-pdraft data-id="${p.id}" data-name="${esc(p.name)}" data-role="${esc(title)}" style="margin-top:6px">✨ Draft referral message</button>
    <button class="btn sm" data-ptrack data-id="${p.id}" data-role="${esc(title)}" style="margin-top:6px">➕ Track</button></li>`;

  pages.jobs = async () => {
    view().innerHTML = `<div id="jb-root"><div class="hero"><div><h1>Jobs</h1><p class="sub">Paste up to 5 job descriptions. AI ranks them against your resume and shows who in your network can help with each one.</p></div></div>
      <div class="card"><div class="jb-form">
        <label><b>Your resume</b><p class="sub">Saved in this browser only. Email and phone are removed before it is sent to the AI.</p></label>
        <textarea id="jb-resume" rows="7" placeholder="Paste your resume text (or analyse it on the Resume page first)">${esc(ls('resume_text'))}</textarea>
        <div id="jb-jobs" class="jb-form"></div>
        <div class="row"><button class="btn" id="jb-add">+ Add another job</button><button class="btn pri" id="jb-go">✨ Rank jobs</button></div></div></div>
      <div id="jb-out"></div></div>`;
    const root = $('#jb-root'), wrap = $('#jb-jobs');
    const jobBoxes = () => $$('#jb-jobs textarea');
    const renumber = () => $$('#jb-jobs .jb-job').forEach((el, i) => { el.querySelector('.n').textContent = 'Job ' + (i + 1); });
    const addJob = text => {
      if (jobBoxes().length >= 5) return toast('You can rank up to 5 jobs at a time');
      wrap.insertAdjacentHTML('beforeend', `<div class="jb-job"><div class="top"><span class="n"></span><button class="btn sm" data-rm type="button">Remove</button></div><textarea rows="5" maxlength="3000" placeholder="Paste the job description…"></textarea></div>`);
      if (text) wrap.lastElementChild.querySelector('textarea').value = text; renumber();
    };
    addJob(); addJob();
    $('#jb-add').onclick = () => addJob();
    root.addEventListener('click', async e => {
      const rm = e.target.closest('[data-rm]');
      if (rm) { if (jobBoxes().length <= 1) return toast('Keep at least one job'); rm.closest('.jb-job').remove(); return renumber(); }
      const d = e.target.closest('[data-pdraft]');
      if (d) { if (!window.AI_OPEN_DRAFT) return toast('The draft tool did not load. Refresh the page.'); return window.AI_OPEN_DRAFT(+d.dataset.id, d.dataset.name, d.dataset.role, ls('pro_about')); }
      const t = e.target.closest('[data-ptrack]');
      if (t) {
        t.disabled = true;
        try { const r = await post('/followups', { connection_id: +t.dataset.id, role: t.dataset.role, status: 'planned', today: today() }); toast(r.already ? 'Already in your tracker' : 'Added to Follow-ups'); t.textContent = '✓ Tracked'; }
        catch (x) { toast(x.message); t.disabled = false; }
      }
    });
    $('#jb-go').onclick = async e => {
      const resume = $('#jb-resume').value.trim(), jobs = jobBoxes().map(x => x.value.trim()).filter(x => x.length >= 30);
      if (resume.length < 200) return toast('Add your resume first (at least a few lines)');
      if (!jobs.length) return toast('Paste at least one job description');
      const btn = e.currentTarget, html = btn.innerHTML; btn.disabled = true; btn.textContent = 'Ranking…'; sv('resume_text', resume);
      $('#jb-out').innerHTML = '<div class="load"></div>';
      try {
        const r = await post('/jobs-rank', { resume, jobs });
        $('#jb-out').innerHTML = `<div class="card jb-card"><h3>Where to apply first</h3><p>${esc(r.summary)}</p></div>` + r.jobs.map((j, i) => `<div class="card jb-card">
          <div class="jb-head"><div><h3>${i + 1}. ${esc(j.title)}${j.company ? ' <span class="sub">at ' + esc(j.company) + '</span>' : ''}</h3><p class="sub">${esc(j.verdict)}</p></div>
            <div class="jb-score" style="color:${tone(j.fit)}">${j.fit}<span class="sub" style="font-size:14px"> / 100</span></div></div>
          <div class="sc" style="height:8px;margin-top:8px"><i style="width:${j.fit}%"></i></div>
          <div class="jb-two"><div><b>What matches</b>${tags(j.matched)}</div><div><b>Gaps to cover</b>${tags(j.gaps)}</div></div>
          ${j.pitch ? `<p style="margin-top:10px"><b>How to pitch it</b><br>${esc(j.pitch)}</p>` : ''}
          <h3 style="margin-top:14px">Best contacts for this job</h3>
          ${j.people.length ? `<ul class="jb-ppl">${j.people.map(p => person(p, j.title)).join('')}</ul>` : '<p class="sub">No one in your network has a matching title or works at this company yet.</p>'}</div>`).join('')
          + '<p class="sub" style="margin-top:12px">Scores are AI opinions based on your resume text. Review every message before you send it yourself.</p>';
      } catch (x) { $('#jb-out').innerHTML = ''; toast(x.message); } finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = html; } }
    };
  };
  if (location.hash.startsWith('#/jobs')) route();
})();