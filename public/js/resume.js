// Resume page. Load after best.js and BEFORE ai-features.js. Reuses: $, $$, api, esc, I, toast, view, pages, TITLES, route (from app.js).
// PDF and DOCX files are read in the browser with pdf.js and mammoth, loaded from a CDN only when needed (no npm packages).
(() => {
  const ls = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
  const sv = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };
  const ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h8M8 9h2"/></svg>';
  const UPLOAD = '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="M17 8l-5-5-5 5M12 3v12"/></svg>';
  const uploadIcon = () => (typeof I !== 'undefined' && I && I.upload) || UPLOAD;

  document.head.insertAdjacentHTML('beforeend', `<style>
    .rs-form{display:grid;gap:10px}
    .rs-form input,.rs-form textarea{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:9px 12px;outline:0;width:100%;font:inherit;color:var(--tx);resize:vertical}
    .rs-form input:focus,.rs-form textarea:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .rs-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin-top:14px}
    .rs-score{font-size:46px;font-weight:700;line-height:1}
    .rs-row{display:grid;gap:4px;margin-top:10px}.rs-row .top{display:flex;justify-content:space-between;gap:8px;font-weight:600;font-size:13px}
    .rs-list{padding-left:20px;display:grid;gap:10px;margin-top:8px}.rs-list li{min-width:0}
    .rs-card{margin-top:14px}.rs-card h3{margin-bottom:6px}
  </style>`);
  for (const sel of ['#nav', '#tabs']) {
    const host = $(sel);
    if (host) host.insertAdjacentHTML('beforeend', `<a href="#/resume" data-nav="resume">${ICON}<span>Resume</span></a>`);
  }
  TITLES.resume = 'Resume';

  /* ---------- file reading (in the browser) ---------- */
  const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', PDFW = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js', MAMMOTH = 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js';
  const loadLib = (src, ready) => new Promise((res, rej) => {
    if (ready()) return res();
    const el = document.createElement('script'); el.src = src;
    el.onload = () => ready() ? res() : rej(new Error('The file reader did not start. Paste your resume text instead.'));
    el.onerror = () => { el.remove(); rej(new Error('Could not load the file reader. Check your connection or paste your resume text instead.')); };
    document.head.appendChild(el);
  });
  const readPdf = async buf => {
    await loadLib(PDFJS, () => window.pdfjsLib); pdfjsLib.GlobalWorkerOptions.workerSrc = PDFW;
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise; let text = '';
    for (let i = 1; i <= Math.min(pdf.numPages, 6); i++) {
      const items = (await (await pdf.getPage(i)).getTextContent()).items; let y = null, line = '';
      for (const it of items) {
        const ny = it.transform ? it.transform[5] : y;
        if (y !== null && Math.abs(ny - y) > 3) { text += line.trim() + '\n'; line = ''; }
        line += it.str + (it.hasEOL ? '\n' : ' '); y = ny;
      }
      text += line.trim() + '\n';
    }
    return text;
  };
  const readDocx = async buf => { await loadLib(MAMMOTH, () => window.mammoth); return (await mammoth.extractRawText({ arrayBuffer: buf })).value; };
  const clean = t => t.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, 12000);
  const words = t => (t.match(/\S+/g) || []).length;

  /* ---------- rendering ---------- */
  const tone = s => s >= 80 ? 'var(--green)' : s >= 65 ? 'var(--c3)' : s >= 50 ? 'var(--gold)' : 'var(--red)';
  const ul = a => a && a.length ? '<ul class="rs-list">' + a.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '<p class="sub">Nothing to show.</p>';
  const tags = a => a && a.length ? `<div class="tags">${a.map(x => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : '';
  const person = (p, role) => `<li><b>${p.url && /^https?:\/\//i.test(p.url) ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${esc(p.name)}</a>` : esc(p.name)}</b>
    <span class="sub">${esc(p.position) || '-'} at ${esc(p.company) || '-'} · ${esc(p.band)} yrs</span>${p.reason ? `<br>${esc(p.reason)}` : ''}
    <br><button class="btn sm" data-rdraft data-id="${p.id}" data-name="${esc(p.name)}" data-role="${esc(role)}" style="margin-top:6px">✨ Draft referral message</button></li>`;
  let ABOUT = ''; // facts-only "about you" from the last analysis, used to prefill message drafts

  const render = r => {
    const o = $('#rs-out'); if (!o) return;
    const a = r.ats, p = r.profile;
    o.innerHTML = `<div class="rs-grid">
      <div class="card"><h3>ATS score</h3><div class="rs-score" style="color:${tone(a.score)}">${a.score}<span class="sub" style="font-size:16px"> / 100 · ${esc(a.label)}</span></div>
        <div class="sc" style="height:8px;margin-top:10px"><i style="width:${a.score}%"></i></div>
        ${a.breakdown.map(x => `<div class="rs-row"><div class="top"><span>${esc(x.name)}</span><span>${x.score} / ${x.max}</span></div><div class="sc" style="height:6px"><i style="width:${Math.round(x.score / x.max * 100)}%"></i></div><span class="sub">${esc(x.note)}</span></div>`).join('')}
        <p class="sub" style="margin-top:12px">This is an estimate from common ATS rules (headings, contact details, length, action verbs, numbers${a.has_jd ? ', keywords' : ''}). No real ATS was used.${a.has_jd ? '' : ' Add a job description to get a keyword-match score.'}</p></div>
      <div class="card"><h3>Your profile</h3>${p.headline ? `<p><b>${esc(p.headline)}</b></p>` : ''}<p class="sub">${[p.seniority && esc(p.seniority), p.years != null && `${p.years} years`].filter(Boolean).join(' · ')}</p>${tags(p.skills)}
        ${p.about ? `<p style="margin-top:10px"><b>About you (from your resume)</b><br>${esc(p.about)}</p>` : ''}
        ${a.has_jd ? `<h3 style="margin-top:14px">Job keywords</h3>${a.missing.length ? `<p class="sub">Missing from your resume</p>${tags(a.missing)}` : '<p class="sub">Every job keyword was found.</p>'}${a.found.length ? `<p class="sub" style="margin-top:8px">Found</p>${tags(a.found)}` : ''}` : ''}</div>
      <div class="card"><h3>What to fix</h3>${ul(r.fixes)}</div>
      <div class="card"><h3>Strengths</h3>${ul(r.strengths)}</div></div>
      <div class="card rs-card"><h3>Roles to target for referrals</h3><p class="sub">Roles that fit your resume, with the people in your network whose titles match them.</p></div>
      ${r.roles.map(x => `<div class="card rs-card"><h3>${esc(x.title)}</h3><p class="sub" style="margin-bottom:6px">${esc(x.why)}</p>${tags(x.keywords)}
        ${x.people.length ? `<ul class="rs-list">${x.people.map(pp => person(pp, x.title)).join('')}</ul>` : '<p class="sub" style="margin-top:8px">No one in your network has a title matching this role yet.</p>'}</div>`).join('')}
      ${r.companies.length ? `<div class="card rs-card"><h3>Companies in your network that fit you</h3><p class="sub">Senior people at these companies are good referral contacts.</p></div>
        ${r.companies.map(c => `<div class="card rs-card"><h3><a class="co" href="#/company/${encodeURIComponent(c.company)}">${esc(c.company)}</a> <span class="sub">${c.n} people</span></h3><p class="sub" style="margin-bottom:6px">${esc(c.reason)}</p>
          <ul class="rs-list">${c.people.map(pp => person(pp, (r.roles[0] && r.roles[0].title) || '')).join('')}</ul></div>`).join('')}` : ''}
      <p class="sub" style="margin-top:12px">Suggestions are AI opinions based on your resume text and your connections' titles. Review every message before you send it yourself.</p>`;
    ABOUT = p.about || '';
  };

  /* ---------- page ---------- */
  pages.resume = async () => {
    view().innerHTML = `<div class="hero"><div><h1>Resume analysis</h1><p class="sub">Upload your resume to get an ATS score, the roles to target, and the best people in your network to ask for referrals.</p></div></div>
      <div class="card"><label class="drop" id="rs-drop">${uploadIcon()}<div><b>Drop your resume here, or click to browse</b></div><p class="sub">PDF, DOCX or TXT, up to 5 MB. The file is read in your browser.</p><input id="rs-file" type="file" accept=".pdf,.docx,.txt,.md" hidden></label>
        <p class="sub" id="rs-status" style="margin:10px 0">${ls('resume_text') ? 'Loaded your saved resume text.' : ''}</p>
        <div class="rs-form"><textarea id="rs-text" rows="8" placeholder="…or paste your resume text here">${esc(ls('resume_text'))}</textarea>
          <input id="rs-role" placeholder="Role you want (optional), e.g. ML Engineer" value="${esc(ls('resume_role') || ls('ref_target'))}" maxlength="150">
          <textarea id="rs-jd" rows="4" maxlength="4000" placeholder="Job description (optional): adds a keyword-match score"></textarea>
          <div class="row"><button class="btn pri" id="rs-go">✨ Analyze resume</button><button class="btn" id="rs-clear">Clear</button></div>
          <p class="sub">Your resume is saved only in this browser. When you click Analyze, the text is sent to the AI provider with email addresses and phone numbers removed. Your name and work history are still included.</p></div></div>
      <div id="rs-out"></div>`;
    const status = m => { const el = $('#rs-status'); if (el) el.textContent = m; };
    const take = async f => {
      if (f.size > 5 * 1024 * 1024) return toast('That file is larger than 5 MB');
      const ext = (f.name.split('.').pop() || '').toLowerCase(); status('Reading ' + f.name + '…');
      try {
        let t;
        if (ext === 'pdf') t = await readPdf(await f.arrayBuffer());
        else if (ext === 'docx') t = await readDocx(await f.arrayBuffer());
        else if (ext === 'txt' || ext === 'md') t = await f.text();
        else throw new Error('Unsupported file type. Use PDF, DOCX or TXT (older .doc files are not supported).');
        t = clean(t); const box = $('#rs-text'); if (!box) return; box.value = t;
        status(words(t) < 80 ? `Only ${words(t)} words were found. If this is a scanned or image-based PDF, ATS systems cannot read it either. Paste your text instead.` : `Read ${words(t)} words from ${f.name}. Check the text below, then click Analyze.`);
      } catch (e) { status(''); toast(e.message || 'Could not read that file'); }
    };
    $('#rs-file').onchange = e => { const f = e.target.files[0]; if (f) take(f); e.target.value = ''; };
    ['dragover', 'dragleave', 'drop'].forEach(ev => $('#rs-drop').addEventListener(ev, e => { e.preventDefault(); $('#rs-drop').classList.toggle('over', ev === 'dragover'); if (ev === 'drop' && e.dataTransfer.files[0]) take(e.dataTransfer.files[0]); }));
    $('#rs-clear').onclick = () => { try { localStorage.removeItem('resume_text'); localStorage.removeItem('resume_role'); } catch { /* ignore */ } $('#rs-text').value = ''; $('#rs-jd').value = ''; $('#rs-out').innerHTML = ''; ABOUT = ''; status('Cleared.'); };
    $('#rs-go').onclick = async e => {
      const resume = $('#rs-text').value.trim(); if (resume.length < 200) return toast('Add your resume first (upload a file or paste the text)');
      const btn = e.currentTarget, html = btn.innerHTML; btn.disabled = true; btn.textContent = 'Analyzing…';
      $('#rs-out').innerHTML = '<div class="load">Reading your resume and searching your network…</div>';
      sv('resume_text', resume); sv('resume_role', $('#rs-role').value);
      try {
        const r = await api('/messages/resume-analyze', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ resume, role: $('#rs-role').value, jd: $('#rs-jd').value }) });
        render(r);
      } catch (x) { const o = $('#rs-out'); if (o) o.innerHTML = ''; toast(x.message); }
      finally { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = html; } }
    };
  };

  // "Draft referral message" buttons open the same draft window used on the Best page (defined in ai-features.js).
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rdraft]'); if (!b) return;
    if (!window.AI_OPEN_DRAFT) return toast('The draft tool did not load. Refresh the page.');
    window.AI_OPEN_DRAFT(+b.dataset.id, b.dataset.name, b.dataset.role, ABOUT);
  });
  if (location.hash.startsWith('#/resume')) route();
})();