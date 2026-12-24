// Browser: save as public/js/hr-dashboard.js
(() => {
  $('#nav').insertAdjacentHTML('beforeend', `<a href="#/hr" data-nav="hr">${I.building}<span>HR dashboard</span></a>`);
  $('#tabs').insertAdjacentHTML('beforeend', `<a href="#/hr" data-nav="hr">${I.building}<span>HR</span></a>`);
  TITLES.hr = 'HR dashboard';
  document.head.insertAdjacentHTML('beforeend', `<style>
    .hr-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr));gap:12px;margin:10px 0 22px}
    .hr-grid>.card{min-width:0;overflow-wrap:anywhere;display:flex;flex-direction:column;gap:6px}
    .hr-bar{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
    .hr-bar>*{flex:1 1 140px;min-width:0;min-height:44px;padding:8px 12px;font:inherit;color:var(--tx);background:var(--surface);border:1px solid var(--line);border-radius:8px}
    .hr-bar input{flex-basis:260px}.hr-bar button{cursor:pointer}
    @media (max-width:600px){.hr-bar>*{flex-basis:100%}}
  </style>`);
  const send = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const ext = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const find = words => 'https://www.linkedin.com/search/results/people/?keywords=' + encodeURIComponent(words);

  pages.hr = async () => {
    const { people } = await api('/messages/hr/dashboard');
    let company = '', ids = null, notes = new Map();
    const names = [...new Set(people.map(p => p.company))].sort();
    view().innerHTML = `<div class="hero"><div><h1>HR and talent</h1><p class="sub">${people.length} recruiting contacts at ${names.length} product companies.</p></div></div>
      <div class="hr-bar"><input id="hr-q" type="search" placeholder="Search name or title" aria-label="Search">
        <select id="hr-co" aria-label="Company"><option value="">All companies</option>${names.map(n => `<option>${esc(n)}</option>`).join('')}</select></div>
      <div class="hr-bar"><input id="hr-ask" placeholder="e.g. technical recruiters who hire AI engineers" aria-label="Ask AI">
        <button data-ai="filter">AI filter</button><button data-ai="shortlist">AI shortlist</button><button id="hr-clear">Clear AI</button></div>
      <div class="hr-bar"><input id="hr-role" placeholder="Job role, e.g. AI engineer" aria-label="Job role"><button id="hr-jobs">Find recent openings</button></div>
      <div id="hr-openings"></div><p class="sub" id="hr-count" role="status"></p><div id="hr-list"></div>`;

    view().querySelector('.hero').insertAdjacentHTML('afterend', `<div class="card"><h3>Jobs for your resume</h3>
      <p class="sub">Choose a PDF or TXT file and the search starts. The text goes to your AI provider.</p>
      <input id="hr-cv" type="file" accept=".pdf,.txt" aria-label="Resume file" style="max-width:100%"><div id="hr-cvout" role="status"></div></div>`);

    const readResume = async file => {
      if (!/\.pdf$/i.test(file.name)) return file.text();
      const cdn = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
      if (!window.pdfjsLib) await new Promise((ok, fail) => document.head.append(Object.assign(document.createElement('script'), { src: cdn + 'pdf.min.js', onload: ok, onerror: () => fail(new Error('Could not load the PDF reader.')) })));
      pdfjsLib.GlobalWorkerOptions.workerSrc = cdn + 'pdf.worker.min.js';
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      let text = '';
      for (let i = 1; i <= Math.min(pdf.numPages, 6); i++) text += (await (await pdf.getPage(i)).getTextContent()).items.map(x => x.str).join(' ') + '\n';
      return text;
    };
    const applied = () => { try { return JSON.parse(localStorage.getItem('hr_applied')) || []; } catch { return []; } };

    $('#hr-cv').onchange = async e => {
      const input = e.target, file = input.files[0], out = $('#hr-cvout');
      if (!file) return;
      input.disabled = true; out.innerHTML = '<p class="sub">Reading your resume and searching…</p>';
      try {
        const { titles, jobs } = await send('/messages/hr/resume-jobs', { resume: await readResume(file) });
        const done = applied();
        out.innerHTML = `<p class="sub">Searched for: ${esc(titles.join(', '))}</p><div class="hr-grid">${jobs.map(j => `<div class="card"><b>${esc(j.title)}</b><div>Match ${j.score}/100</div><div>${esc(j.why)}</div><div class="sub">Dated ${j.date}</div>
          ${ext(j.url, 'Open and apply')}<button class="btn sm" data-applied="${esc(j.url)}" ${done.includes(j.url) ? 'disabled' : ''}>${done.includes(j.url) ? 'Applied' : 'Mark as applied'}</button></div>`).join('') || '<p class="sub">No matching openings dated in the last 4 days. Try again tomorrow.</p>'}</div>`;
      } catch (x) { out.innerHTML = `<p class="sub">${esc(x.message)}</p>`; }
      input.disabled = false; input.value = '';
    };
    $('#hr-cvout').onclick = e => {
      const b = e.target.closest('[data-applied]'); if (!b) return;
      try { localStorage.setItem('hr_applied', JSON.stringify([...applied(), b.dataset.applied])); } catch {}
      b.disabled = true; b.textContent = 'Applied';
    };

    view().querySelector('.hero').insertAdjacentHTML('afterend', `<div class="card"><h3>Openings from the last 2 days</h3>
      <div class="hr-bar"><button id="hr-latest">Show SDE, AI engineer and Guidewire jobs</button></div><div id="hr-latestout" role="status"></div></div>`);
    $('#hr-latest').onclick = async e => {
      const btn = e.currentTarget, out = $('#hr-latestout');
      btn.disabled = true; out.innerHTML = '<p class="sub">Searching…</p>';
      try {
        const { groups, partial } = await send('/messages/hr/latest-jobs', {});
        out.innerHTML = (partial ? '<p class="sub">Some searches failed, so this list is incomplete.</p>' : '') + groups.map(g => `<h3>${esc(g.role)} (${g.jobs.length})</h3><div class="hr-grid">${g.jobs.map(j => `<div class="card">${ext(j.url, esc(j.title))}<div class="sub">Dated ${j.date}</div></div>`).join('') || '<p class="sub">No dated openings found.</p>'}</div>`).join('');
      } catch (x) { out.innerHTML = `<p class="sub">${esc(x.message)}</p>`; }
      btn.disabled = false;
    };

    const visible = () => {
      const q = $('#hr-q').value.trim().toLowerCase();
      const list = people.filter(p => (!company || p.company === company) && (!ids || ids.has(p.id)) && `${p.name} ${p.position}`.toLowerCase().includes(q));
      return ids ? list.sort((a, b) => (notes.get(b.id)?.fit || 0) - (notes.get(a.id)?.fit || 0)) : list;
    };
    const card = p => { const n = notes.get(p.id); return `<div class="card"><b>${esc(p.name)}</b><div>${esc(p.position)}</div>
      <div class="sub">${esc(p.company)}, ${esc(p.band)} years</div>
      ${n?.why ? `<div>Fit ${n.fit}/100. ${esc(n.why)}</div>` : ''}
      ${p.email ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : ''}
      ${p.url ? ext(p.url, 'Open LinkedIn profile') : ext(find(`${p.name} ${p.company}`), 'Search on LinkedIn')}
      <button class="btn sm" data-star="${p.id}" ${p.starred ? 'disabled' : ''}>${p.starred ? 'Shortlisted' : 'Add to shortlist'}</button></div>`; };

    function paint() {
      const list = visible(), groups = {};
      list.forEach(p => (groups[p.company] ||= []).push(p));
      $('#hr-count').textContent = `Showing ${list.length} contacts`;
      $('#hr-list').innerHTML = Object.entries(groups).sort((a, b) => ids ? 0 : b[1].length - a[1].length)
        .map(([c, g]) => `<h3>${esc(c)} (${g.length})</h3>${ext(find(`${c} talent acquisition`), 'Find more recruiters on LinkedIn')}<div class="hr-grid">${g.map(card).join('')}</div>`).join('')
        || '<p class="sub">No contacts match. Clear the filters, or import a newer connections CSV.</p>';
    }
    $('#hr-q').oninput = paint;
    $('#hr-co').onchange = e => { company = e.target.value; paint(); };
    $('#hr-clear').onclick = () => { ids = null; notes = new Map(); paint(); };

    $$('[data-ai]').forEach(btn => btn.onclick = async () => {
      btn.disabled = true; $('#hr-count').textContent = 'Analysing…';
      try {
        const { picks } = await send('/messages/hr/ai', { mode: btn.dataset.ai, prompt: $('#hr-ask').value });
        ids = new Set(picks.map(x => x.id)); notes = new Map(picks.map(x => [x.id, x]));
      } catch (x) { toast(x.message); }
      btn.disabled = false; paint();
    });

    $('#hr-jobs').onclick = async e => {
      const btn = e.currentTarget, out = $('#hr-openings');
      // The chosen company, otherwise the 8 companies where you have the most recruiters.
      const count = n => people.filter(p => p.company === n).length;
      const companies = company ? [company] : [...names].sort((a, b) => count(b) - count(a)).slice(0, 8);
      btn.disabled = true; out.innerHTML = '<p class="sub">Searching…</p>';
      try {
        const { results } = await send('/messages/hr/jobs', { companies, role: $('#hr-role').value });
        out.innerHTML = `<div class="hr-grid">${results.map(r => `<div class="card"><b>${esc(r.company)}</b>${r.jobs.map(j => `<div>${ext(j.url, esc(j.title))}<div class="sub">Dated ${j.date}</div></div>`).join('')
          || `<div class="sub">${r.error ? 'Search failed. Try again.' : 'No dated openings found.'}</div>`}</div>`).join('')}</div>`;
      } catch (x) { out.innerHTML = `<p class="sub">${esc(x.message)}</p>`; }
      btn.disabled = false;
    };

    $('#hr-list').onclick = async e => {
      const b = e.target.closest('[data-star]'); if (!b) return;
      b.disabled = true;
      try { await send(`/people/${+b.dataset.star}/star`, {}); people.find(p => p.id === +b.dataset.star).starred = true; b.textContent = 'Shortlisted'; }
      catch (x) { b.disabled = false; toast(x.message); }
    };
    paint();
  };
  if (location.hash.startsWith('#/hr')) route();
})();