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
    .hr-tabs{display:flex;gap:0;margin:14px 0 18px;border-bottom:2px solid var(--line);overflow-x:auto}
    .hr-tabs button{padding:10px 18px;background:transparent;border:none;color:var(--tx);cursor:pointer;font:inherit;font-size:14px;border-bottom:2px solid transparent;margin-bottom:-2px;white-space:nowrap;opacity:0.65}
    .hr-tabs button.active{opacity:1;font-weight:600;border-bottom-color:currentColor}
    .hr-tabs button:hover{opacity:1}
    .hr-inc-tbl{width:100%;text-align:left;overflow-wrap:anywhere;font-size:13px;border-collapse:collapse}
    .hr-inc-tbl th{padding:8px;border-bottom:2px solid var(--line);font-weight:600;font-size:12px;text-transform:uppercase;letter-spacing:0.05em;opacity:0.7}
    .hr-inc-tbl td{padding:8px;border-bottom:1px solid var(--line);vertical-align:top}
    .hr-inc-tbl tr.hr-inc-saved{opacity:0.5}
    .hr-inc-inp{width:100%;min-width:120px;padding:6px 10px;font:inherit;color:var(--tx);background:var(--surface);border:1px solid var(--line);border-radius:6px;font-size:13px;box-sizing:border-box}
    .hr-inc-actions{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
    .hr-inc-stat{font-size:11px;white-space:nowrap;overflow-wrap:anywhere}
    .hr-inc-url{display:flex;gap:6px;align-items:center}
    .hr-inc-url a{flex-shrink:0;text-decoration:none}
  </style>`);
  const send = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const ext = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>`;
  const find = words => 'https://www.linkedin.com/search/results/people/?keywords=' + encodeURIComponent(words);
  const isLinkedInUrl = u => /^https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[^/?#\s]+/i.test(String(u || ''));

  pages.hr = async () => {
    const [{ people }, incRes] = await Promise.all([
      api('/messages/hr/dashboard'),
      api('/messages/hr/incomplete').catch(() => ({ people: [] })),
    ]);
    const incomplete = incRes.people || [];

    let company = '', ids = null, notes = new Map();
    const names = [...new Set(people.map(p => p.company))].sort();
    const incompleteState = { rows: incomplete.map(r => ({ ...r, saved: false, status: 'idle', error: '' })) };

    view().innerHTML = `
      <div class="hero"><div><h1>HR and talent</h1><p class="sub">${people.length} recruiting contacts at ${names.length} product companies.</p></div></div>
      <div class="hr-tabs" role="tablist">
        <button data-hrtab="contacts" class="active">HR contacts (${people.length})</button>
        <button data-hrtab="incomplete">Incomplete <span id="hr-inc-count">(${incomplete.length})</span></button>
      </div>
      <div id="hr-tab-contacts">
        <div class="card"><h3>Import from CSV</h3>
          <p class="sub">Upload a CSV containing LinkedIn profile URLs (e.g. your Connections.csv export). Each URL is scraped for name, current role, company and experience.</p>
          <input id="hr-csv" type="file" accept=".csv,.txt" aria-label="CSV file" style="max-width:100%">
          <div id="hr-csvout" role="status"></div></div>

        <div class="card"><h3>Add profile details</h3>
          <p class="sub">Paste the LinkedIn profile URL. The server tries to fetch it automatically. If LinkedIn blocks the request, paste the profile text too as a fallback.</p>
          <div class="hr-bar"><input id="hr-purl" type="url" placeholder="https://www.linkedin.com/in/name" aria-label="LinkedIn URL"></div>
          <textarea id="hr-ptext" rows="6" style="width:100%;margin-top:8px" aria-label="Profile text" placeholder="Optional — paste profile text only if the URL fetch fails"></textarea>
          <div class="hr-bar"><button id="hr-pgo">Extract details</button></div><div id="hr-pout" role="status"></div></div>

        <div class="card"><h3>Openings from the last 2 days</h3>
          <div class="hr-bar"><button id="hr-latest">Show SDE, AI engineer and Guidewire jobs</button></div><div id="hr-latestout" role="status"></div></div>

        <div class="card"><h3>Jobs for your resume</h3>
          <p class="sub">Choose a PDF or TXT file and the search starts. The text goes to your AI provider.</p>
          <input id="hr-cv" type="file" accept=".pdf,.txt" aria-label="Resume file" style="max-width:100%"><div id="hr-cvout" role="status"></div></div>

        <div class="hr-bar"><input id="hr-q" type="search" placeholder="Search name or current role" aria-label="Search">
          <select id="hr-co" aria-label="Company"><option value="">All companies</option>${names.map(n => `<option>${esc(n)}</option>`).join('')}</select></div>
        <div class="hr-bar"><input id="hr-ask" placeholder="e.g. technical recruiters who hire AI engineers" aria-label="Ask AI">
          <button data-ai="filter">AI filter</button><button data-ai="shortlist">AI shortlist</button><button id="hr-clear">Clear AI</button></div>
        <div class="hr-bar"><input id="hr-role" placeholder="Job role, e.g. AI engineer" aria-label="Job role"><button id="hr-jobs">Find recent openings</button></div>
        <div id="hr-openings"></div><p class="sub" id="hr-count" role="status"></p><div id="hr-list"></div>
      </div>
      <div id="hr-tab-incomplete" hidden>
        <div class="card">
          <h3>Incomplete profiles (<span id="hr-inc-count2">${incomplete.length}</span>)</h3>
          <p class="sub">These connections are missing a company name or current role. Scrape from the LinkedIn URL to fill in the fields, or edit them manually and save.</p>
          <div class="hr-bar">
            <button id="hr-inc-scrapeall">Scrape all with URLs</button>
            <button id="hr-inc-saveall" disabled>Save all</button>
          </div>
          <div id="hr-inc-status" role="status"></div>
          <div style="overflow-x:auto;margin-top:10px">
            <table class="hr-inc-tbl">
              <thead><tr><th>Name</th><th>URL</th><th>Company</th><th>Current role</th><th>Actions</th></tr></thead>
              <tbody id="hr-inc-tbody"></tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    // ---- Tab switching ----
    $$('[data-hrtab]').forEach(b => b.onclick = () => {
      $$('[data-hrtab]').forEach(x => x.classList.toggle('active', x === b));
      $('#hr-tab-contacts').hidden = b.dataset.hrtab !== 'contacts';
      $('#hr-tab-incomplete').hidden = b.dataset.hrtab !== 'incomplete';
    });

    // =====================================================
    // INCOMPLETE TAB
    // =====================================================
    const updateIncCount = () => {
      const remaining = incompleteState.rows.filter(r => !r.saved).length;
      const a = $('#hr-inc-count'), b = $('#hr-inc-count2');
      if (a) a.textContent = `(${remaining})`;
      if (b) b.textContent = String(remaining);
    };

    const incRow = r => {
      return `<tr data-incid="${r.id}" class="${r.saved ? 'hr-inc-saved' : ''}">
        <td><input type="text" data-field="name" value="${esc(r.name || '')}" placeholder="Name" class="hr-inc-inp" ${r.saved ? 'disabled' : ''}></td>
        <td><div class="hr-inc-url">
          <input type="url" data-field="url" value="${esc(r.url || '')}" placeholder="https://linkedin.com/in/..." class="hr-inc-inp" ${r.saved ? 'disabled' : ''}>
          ${r.url ? ext(r.url, '↗') : ''}
        </div></td>
        <td><input type="text" data-field="company" value="${esc(r.company || '')}" placeholder="Company" class="hr-inc-inp" ${r.saved ? 'disabled' : ''}></td>
        <td><input type="text" data-field="position" value="${esc(r.position || '')}" placeholder="Current role" class="hr-inc-inp" ${r.saved ? 'disabled' : ''}></td>
        <td><div class="hr-inc-actions">
          <button class="btn sm" data-incscrape="${r.id}" ${r.saved ? 'disabled' : ''}>Scrape</button>
          <button class="btn sm" data-incsaved="${r.id}" ${r.saved ? 'disabled' : ''}>${r.saved ? 'Saved' : 'Save'}</button>
          <span data-incstat="${r.id}" class="hr-inc-stat sub">${r.saved ? '✓ Saved' : ''}</span>
        </div></td>
      </tr>`;
    };

    const refreshSaveAllBtn = () => {
      const btn = $('#hr-inc-saveall');
      if (!btn) return;
      const saveable = [...document.querySelectorAll('#hr-inc-tbody tr[data-incid]')].filter(tr => {
        const id = +tr.dataset.incid;
        const row = incompleteState.rows.find(r => r.id === id);
        if (!row || row.saved) return false;
        const g = f => tr.querySelector(`[data-field="${f}"]`)?.value.trim() || '';
        return g('name') && g('company') && g('position') && isLinkedInUrl(g('url'));
      });
      btn.disabled = saveable.length === 0;
      btn.textContent = saveable.length ? `Save all (${saveable.length})` : 'Save all';
    };

    const paintIncomplete = () => {
      $('#hr-inc-tbody').innerHTML = incompleteState.rows.length
        ? incompleteState.rows.map(incRow).join('')
        : '<tr><td colspan="5" class="sub" style="padding:16px;text-align:center">No incomplete profiles 🎉</td></tr>';
      updateIncCount();
      refreshSaveAllBtn();
    };
    paintIncomplete();

    $('#hr-inc-tbody').oninput = () => refreshSaveAllBtn();

    $('#hr-tab-incomplete').onclick = async e => {
      const scrapeBtn = e.target.closest('[data-incscrape]');
      if (scrapeBtn) {
        const id = +scrapeBtn.dataset.incscrape;
        const row = incompleteState.rows.find(r => r.id === id);
        const tr = scrapeBtn.closest('tr');
        if (!row || !tr) return;
        const urlInp = tr.querySelector('[data-field="url"]');
        const url = urlInp ? urlInp.value.trim() : '';
        if (!isLinkedInUrl(url)) { toast('Enter a valid LinkedIn profile URL first.'); return; }
        const statEl = tr.querySelector(`[data-incstat="${id}"]`);
        scrapeBtn.disabled = true;
        if (statEl) statEl.textContent = 'Scraping…';
        try {
          const { profile } = await send('/messages/hr/profile', { url, text: '' });
          const setVal = (field, val) => {
            if (!val) return;
            const inp = tr.querySelector(`[data-field="${field}"]`);
            if (inp) inp.value = val;
          };
          setVal('name', profile.name);
          setVal('company', profile.company);
          setVal('position', profile.position);
          if (profile.name || profile.company || profile.position) {
            if (statEl) statEl.textContent = '✓ Scraped — review and Save';
          } else {
            if (statEl) statEl.textContent = '✗ No data returned';
          }
          refreshSaveAllBtn();
        } catch (x) {
          if (statEl) statEl.textContent = '✗ ' + x.message;
        }
        scrapeBtn.disabled = false;
        return;
      }

      const saveBtn = e.target.closest('[data-incsaved]');
      if (saveBtn) {
        const id = +saveBtn.dataset.incsaved;
        const row = incompleteState.rows.find(r => r.id === id);
        const tr = saveBtn.closest('tr');
        if (!row || !tr) return;
        const g = f => tr.querySelector(`[data-field="${f}"]`)?.value.trim() || '';
        const name = g('name'), url = g('url'), company = g('company'), position = g('position');
        const statEl = tr.querySelector(`[data-incstat="${id}"]`);
        if (!name || !company || !position) {
          toast('Name, company and current role are all required.');
          return;
        }
        if (!isLinkedInUrl(url)) {
          toast('Enter a valid LinkedIn profile URL.');
          return;
        }
        saveBtn.disabled = true;
        if (statEl) statEl.textContent = 'Saving…';
        try {
          await send('/messages/hr/incomplete/save', { id, name, url, company, position });
          row.saved = true; row.name = name; row.url = url; row.company = company; row.position = position;
          if (statEl) statEl.textContent = '✓ Saved';
          tr.classList.add('hr-inc-saved');
          tr.querySelectorAll('input, button').forEach(el => el.disabled = true);
          updateIncCount();
          refreshSaveAllBtn();
        } catch (x) {
          if (statEl) statEl.textContent = '✗ ' + x.message;
          saveBtn.disabled = false;
        }
        return;
      }
    };

    $('#hr-inc-scrapeall').onclick = async () => {
      const btn = $('#hr-inc-scrapeall');
      const stat = $('#hr-inc-status');
      if (!btn) return;

      const targets = [];
      for (const row of incompleteState.rows) {
        if (row.saved) continue;
        const tr = $(`tr[data-incid="${row.id}"]`);
        if (!tr) continue;
        const urlInput = tr.querySelector('[data-field="url"]');
        const url = urlInput ? urlInput.value.trim() : '';
        if (!isLinkedInUrl(url)) continue;
        targets.push({ row, url, tr });
      }

      if (!targets.length) {
        stat.innerHTML = '<p class="sub">No valid LinkedIn URLs to scrape. Fill in the URL fields first.</p>';
        return;
      }
      if (targets.length > 10 && !confirm(`Scrape ${targets.length} profiles? This may take a few minutes.`)) return;

      btn.disabled = true;

      const urlToTargets = new Map();
      for (const t of targets) {
        if (!urlToTargets.has(t.url)) urlToTargets.set(t.url, []);
        urlToTargets.get(t.url).push(t);
      }
      const uniqueUrls = [...urlToTargets.keys()];

      stat.innerHTML = `<p class="sub">Scraping 0/${targets.length}…</p>`;
      const startedAt = Date.now();
      const ticker = setInterval(() => {
        const done = targets.filter(t => t.row.status !== 'idle').length;
        stat.innerHTML = `<p class="sub">Scraping ${done}/${targets.length} — ${Math.round((Date.now() - startedAt) / 1000)}s</p>`;
      }, 1000);

      const CHUNK = 3;
      for (let i = 0; i < uniqueUrls.length; i += CHUNK) {
        const chunk = uniqueUrls.slice(i, i + CHUNK);
        try {
          const { results } = await send('/messages/hr/bulk-profile', { urls: chunk });
          results.forEach(res => {
            const ts = urlToTargets.get(res.url) || [];
            ts.forEach(t => {
              const statEl = t.tr.querySelector(`[data-incstat="${t.row.id}"]`);
              if (res.ok && res.profile) {
                const p = res.profile;
                const setVal = (field, val) => {
                  if (!val) return;
                  const inp = t.tr.querySelector(`[data-field="${field}"]`);
                  if (inp) inp.value = val;
                };
                setVal('name', p.name);
                setVal('company', p.company);
                setVal('position', p.position);
                if (statEl) statEl.textContent = '✓ Scraped';
                t.row.status = 'ok';
              } else {
                if (statEl) statEl.textContent = '✗ ' + (res.error || 'Failed');
                t.row.status = 'error';
              }
            });
          });
          refreshSaveAllBtn();
        } catch (x) {
          chunk.forEach(u => {
            const ts = urlToTargets.get(u) || [];
            ts.forEach(t => {
              const statEl = t.tr.querySelector(`[data-incstat="${t.row.id}"]`);
              if (statEl) statEl.textContent = '✗ ' + x.message;
              t.row.status = 'error';
            });
          });
          refreshSaveAllBtn();
        }
        if (i + CHUNK < uniqueUrls.length) await new Promise(r => setTimeout(r, 500));
      }

      clearInterval(ticker);
      const ok = targets.filter(t => t.row.status === 'ok').length;
      const fail = targets.filter(t => t.row.status === 'error').length;
      stat.innerHTML = `<p class="sub">Done: ${ok} scraped, ${fail} failed. Review the fields and click Save on each row, or use Save all.</p>`;
      refreshSaveAllBtn();
      btn.disabled = false;
    };

    $('#hr-inc-saveall').onclick = async () => {
      const btn = $('#hr-inc-saveall');
      if (!btn) return;
      const items = [];
      for (const row of incompleteState.rows) {
        if (row.saved) continue;
        const tr = $(`tr[data-incid="${row.id}"]`);
        if (!tr) continue;
        const g = f => tr.querySelector(`[data-field="${f}"]`)?.value.trim() || '';
        const name = g('name'), url = g('url'), company = g('company'), position = g('position');
        if (!name || !company || !position || !isLinkedInUrl(url)) continue;
        items.push({ id: row.id, name, url, company, position });
      }
      if (!items.length) { toast('No complete rows to save.'); return; }
      btn.disabled = true;
      try {
        const r = await send('/messages/hr/incomplete/bulk-save', { items });
        toast(`Saved: ${r.updated} updated${r.failed ? `, ${r.failed} failed` : ''}`);
        items.forEach(it => {
          const row = incompleteState.rows.find(x => x.id === it.id);
          if (!row) return;
          row.saved = true; row.name = it.name; row.url = it.url; row.company = it.company; row.position = it.position;
          const tr = $(`tr[data-incid="${row.id}"]`);
          if (tr) {
            tr.classList.add('hr-inc-saved');
            tr.querySelectorAll('input, button').forEach(el => el.disabled = true);
            const statEl = tr.querySelector(`[data-incstat="${row.id}"]`);
            if (statEl) statEl.textContent = '✓ Saved';
          }
        });
        updateIncCount();
        refreshSaveAllBtn();
      } catch (x) {
        toast(x.message);
        btn.disabled = false;
      }
    };

    // =====================================================
    // CONTACTS TAB (existing logic)
    // =====================================================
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

    $('#hr-latest').onclick = async e => {
      const btn = e.currentTarget, out = $('#hr-latestout');
      btn.disabled = true; out.innerHTML = '<p class="sub">Searching…</p>';
      try {
        const { groups, partial } = await send('/messages/hr/latest-jobs', {});
        out.innerHTML = (partial ? '<p class="sub">Some searches failed, so this list is incomplete.</p>' : '') + groups.map(g => `<h3>${esc(g.role)} (${g.jobs.length})</h3><div class="hr-grid">${g.jobs.map(j => `<div class="card">${ext(j.url, esc(j.title))}<div class="sub">Dated ${j.date}</div></div>`).join('') || '<p class="sub">No dated openings found.</p>'}</div>`).join('');
      } catch (x) { out.innerHTML = `<p class="sub">${esc(x.message)}</p>`; }
      btn.disabled = false;
    };

    $('#hr-pgo').onclick = async e => {
      const btn = e.currentTarget, out = $('#hr-pout');
      btn.disabled = true; out.innerHTML = '<p class="sub">Reading…</p>';
      try {
        const { profile: p } = await send('/messages/hr/profile', { url: $('#hr-purl').value, text: $('#hr-ptext').value });
        const rows = [['Full name', p.name], ['Headline', p.headline], ['Location', p.location], ['About', p.about], ['Current role', p.position], ['Company', p.company], ['Since', p.started],
          ['Experience', (p.experience || []).join('; ')], ['Education', (p.education || []).join('; ')], ['Skills', (p.skills || []).join(', ')], ['Profile URL', p.url]];
        out.innerHTML = `<div style="overflow-x:auto"><table style="width:100%;text-align:left;overflow-wrap:anywhere">${rows.map(([k, v]) => `<tr><th style="vertical-align:top;width:30%">${k}</th><td>${esc(v) || '-'}</td></tr>`).join('')}</table></div>
          <div class="hr-bar"><button id="hr-psave">Save to my connections</button></div>`;
        $('#hr-psave').onclick = async () => {
          try { const r = await send('/messages/hr/profile/save', p); toast(r.updated ? 'Connection updated' : 'Connection added'); route(); }
          catch (x) { toast(x.message); }
        };
      } catch (x) { out.innerHTML = `<p class="sub">${esc(x.message)}</p>`; }
      btn.disabled = false;
    };

    const csvState = { rows: [], urls: [] };
    $('#hr-csv').onchange = async e => {
      const input = e.target, file = input.files[0], out = $('#hr-csvout');
      if (!file) return;
      input.disabled = true;
      out.innerHTML = '<p class="sub">Reading file…</p>';

      let text = '';
      try { text = await file.text(); } catch (x) {
        out.innerHTML = `<p class="sub">Could not read the file: ${esc(x.message)}</p>`;
        input.disabled = false; return;
      }

      const normUrl = u => {
        const m = /^https?:\/\/(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([^/?#\s]+)/i.exec(String(u || '').trim());
        return m ? `https://www.linkedin.com/in/${m[1]}` : '';
      };
      const urls = [...new Set(
        [...text.matchAll(/https?:\/\/[^\s,"']*linkedin\.com\/in\/[^\s,"']+/gi)]
          .map(m => normUrl(m[0]))
          .filter(Boolean)
      )];

      if (!urls.length) {
        out.innerHTML = '<p class="sub">No LinkedIn profile URLs found in the file.</p>';
        input.disabled = false; return;
      }
      if (urls.length > 200) {
        out.innerHTML = `<p class="sub">Found ${urls.length} URLs — that's too many for one upload (max 200). Split the file and try again.</p>`;
        input.disabled = false; return;
      }
      if (urls.length > 50 && !confirm(`Found ${urls.length} URLs. This will take a while and may hit LinkedIn rate limits. Continue?`)) {
        out.innerHTML = '<p class="sub">Cancelled.</p>';
        input.disabled = false; return;
      }

      csvState.urls = urls;
      csvState.rows = urls.map(u => ({ url: u, status: 'pending', profile: null, error: '' }));

      const rowHtml = r => {
        if (r.status === 'pending') return `<tr><td>${ext(r.url, r.url.replace('https://www.linkedin.com/in/', ''))}</td><td>⏳</td><td colspan="4">Waiting…</td></tr>`;
        if (r.status === 'error')   return `<tr><td>${ext(r.url, 'Profile')}</td><td>✗</td><td colspan="4">${esc(r.error)}</td></tr>`;
        return `<tr><td>${ext(r.url, r.url.replace('https://www.linkedin.com/in/', ''))}</td><td>✓</td><td>${esc(r.profile.name || '')}</td><td>${esc(r.profile.position || r.profile.headline || '')}</td><td>${esc(r.profile.company || '')}</td><td>${esc((r.profile.experience || []).join(' | '))}</td></tr>`;
      };

      out.innerHTML = `<p class="sub" id="hr-csvcount">Scraping 0/${urls.length}…</p>
        <div style="overflow-x:auto"><table style="width:100%;text-align:left;overflow-wrap:anywhere;font-size:13px">
          <thead><tr><th>URL</th><th>Status</th><th>Name</th><th>Current role</th><th>Company</th><th>Experience</th></tr></thead>
          <tbody id="hr-csvtbody">${csvState.rows.map(rowHtml).join('')}</tbody>
        </table></div>
        <div class="hr-bar">
          <button id="hr-csvsave" disabled>Save successful (0)</button>
          <button id="hr-csvdl" disabled>Download results CSV</button>
        </div>`;

      const refreshButtons = () => {
        const okCount = csvState.rows.filter(r => r.status === 'ok').length;
        const saveBtn = $('#hr-csvsave'); const dlBtn = $('#hr-csvdl');
        if (saveBtn) { saveBtn.textContent = `Save successful (${okCount})`; saveBtn.disabled = okCount === 0; }
        if (dlBtn) dlBtn.disabled = okCount === 0 && csvState.rows.every(r => r.status !== 'error');
      };

      out.onclick = async e => {
        const save = e.target.closest('#hr-csvsave');
        const dl = e.target.closest('#hr-csvdl');
        if (save) {
          const profiles = csvState.rows.filter(r => r.status === 'ok' && r.profile.name && r.profile.company && r.profile.position).map(r => r.profile);
          if (!profiles.length) { toast('No complete profiles to save — need name, company and current role.'); return; }
          save.disabled = true;
          try {
            const r = await send('/messages/hr/bulk-save', { profiles });
            toast(`Saved: ${r.updated} updated, ${r.added} added${r.failed ? `, ${r.failed} failed` : ''}`);
          } catch (x) { toast(x.message); }
          save.disabled = false;
        }
        if (dl) {
          const rows = [['URL', 'Name', 'Current role', 'Company', 'Experience', 'Status']];
          csvState.rows.forEach(r => {
            if (r.status === 'ok') rows.push([r.url, r.profile.name || '', r.profile.position || '', r.profile.company || '', (r.profile.experience || []).join(' | '), 'OK']);
            else if (r.status === 'error') rows.push([r.url, '', '', '', '', 'ERROR: ' + r.error]);
          });
          const csv = rows.map(row => row.map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')).join('\n');
          const blob = new Blob([csv], { type: 'text/csv' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = `hr-profiles-${new Date().toISOString().slice(0, 10)}.csv`;
          document.body.appendChild(a); a.click(); document.body.removeChild(a);
        }
      };

      const startedAt = Date.now();
      const ticker = setInterval(() => {
        const cnt = $('#hr-csvcount'); if (!cnt) return;
        const done = csvState.rows.filter(r => r.status !== 'pending').length;
        const ok = csvState.rows.filter(r => r.status === 'ok').length;
        const sec = Math.round((Date.now() - startedAt) / 1000);
        cnt.textContent = `Scraping ${done}/${csvState.rows.length} (${ok} ✓) — ${sec}s elapsed`;
      }, 1000);

      const CHUNK = 3;
      for (let i = 0; i < csvState.urls.length; i += CHUNK) {
        const chunk = csvState.urls.slice(i, i + CHUNK);
        try {
          const { results } = await send('/messages/hr/bulk-profile', { urls: chunk });
          results.forEach(r => {
            const idx = csvState.rows.findIndex(x => x.url === r.url);
            if (idx < 0) return;
            if (r.ok) { csvState.rows[idx].status = 'ok'; csvState.rows[idx].profile = r.profile; }
            else { csvState.rows[idx].status = 'error'; csvState.rows[idx].error = r.error || 'Scrape failed'; }
            const tr = $('#hr-csvtbody')?.children[idx];
            if (tr) tr.outerHTML = rowHtml(csvState.rows[idx]);
          });
          refreshButtons();
        } catch (x) {
          chunk.forEach(u => {
            const idx = csvState.rows.findIndex(r => r.url === u);
            if (idx >= 0 && csvState.rows[idx].status === 'pending') {
              csvState.rows[idx].status = 'error';
              csvState.rows[idx].error = x.message;
              const tr = $('#hr-csvtbody')?.children[idx];
              if (tr) tr.outerHTML = rowHtml(csvState.rows[idx]);
            }
          });
          refreshButtons();
        }
        if (i + CHUNK < csvState.urls.length) await new Promise(r => setTimeout(r, 500));
      }

      clearInterval(ticker);
      const cnt = $('#hr-csvcount');
      if (cnt) {
        const ok = csvState.rows.filter(r => r.status === 'ok').length;
        const err = csvState.rows.filter(r => r.status === 'error').length;
        cnt.textContent = `Done: ${ok} ✓ / ${err} ✗ (${csvState.rows.length} total)`;
      }
      input.disabled = false;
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