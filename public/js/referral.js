// Referral drafts page. Loaded after app.js and reuses its helpers ($, $$, api, esc, I, view, toast, pages, TITLES).
(() => {
  const L = k => localStorage['ref_' + k] || '';
  const S = (k, v) => { localStorage['ref_' + k] = v; };
  const J = (k, fallback) => { try { return JSON.parse(localStorage.getItem('ref_' + k)) || fallback; } catch { return fallback; } };
  const saveJ = (k, v) => { try { localStorage.setItem('ref_' + k, JSON.stringify(v)); } catch {} };

  const DRAFTS = 'drafts';
  const SENT = 'sent';
  const HIST = 'hist_';
  const LAST = 'last_';
  const PAGE_SIZE = 5;
  const MAX_RESUME_BYTES = 8 * 1024 * 1024; // must match RESUME_MAX_BYTES on the server

  const watchers = new Map();
  const stopAllWatchers = () => { watchers.forEach(t => clearInterval(t)); watchers.clear(); };

  // Prompt modes
  const MODES = {
    referral: {
      label: 'Job Referral',
      icon: '🤝',
      hint: 'Ask for a referral to a specific role',
      defaultTarget: 'e.g. AI Engineer at Google',
      defaultAbout: 'e.g. Software engineer with 2 years of experience building ML features in Python...'
    },
    roadmap: {
      label: 'AI Roadmap',
      icon: '🗺️',
      hint: 'Ask for advice on a career/learning roadmap',
      defaultTarget: 'e.g. Become an AI Engineer in 6 months',
      defaultAbout: 'e.g. I know Python basics and want to move into AI...'
    },
    guidance: {
      label: 'AI Guidance',
      icon: '🧭',
      hint: 'Ask for mentorship or guidance in your field',
      defaultTarget: 'e.g. Guidance on transitioning to AI from web dev',
      defaultAbout: 'e.g. I have 3 years in web development and want AI guidance...'
    },
    demo: {
      label: 'Demo of Product',
      icon: '🎬',
      hint: 'Ask for a product demo or walkthrough',
      defaultTarget: 'e.g. Demo of your AI analytics platform',
      defaultAbout: 'e.g. I am evaluating tools for my team and would love a quick demo...'
    }
  };

  document.head.insertAdjacentHTML('beforeend', `<style>
    .rf-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    .rf-grid label{display:flex;flex-direction:column;gap:5px;font-size:12.5px;font-weight:600;color:var(--mut)}
    .rf-w{grid-column:1/-1}
    .rf-grid input,.rf-grid textarea,.rf-grid select,.rf textarea{background:var(--surface);border:1px solid var(--line);border-radius:6px;padding:9px 12px;color:var(--tx);font:inherit;font-weight:400;outline:0;width:100%;resize:vertical}
    .rf-grid input:focus,.rf-grid textarea:focus,.rf textarea:focus,.rf-grid select:focus{border-color:var(--pri);box-shadow:inset 0 0 0 1px var(--pri)}
    .rf-list{display:grid;gap:12px;margin-top:14px}
    .rf{display:flex;flex-direction:column;gap:10px}
    .rf .pt{justify-content:space-between}
    .rf-flag{display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;align-items:center}
    .rf-flag label{display:flex;align-items:center;gap:6px;font-size:13px;font-weight:500;cursor:pointer}
    .rf-flag input[type=checkbox]{width:auto;min-height:0;padding:0;accent-color:var(--pri)}
    .rf-status{font-size:12px;color:var(--mut)}
    .rf-banner{margin-top:10px;padding:10px 14px;border:1px solid var(--line);border-radius:8px;background:var(--surface);font-size:13px}
    .rf-banner.warn{border-color:#d97706}
    .rf-modes{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
    .rf-mode{display:flex;align-items:center;gap:6px;padding:7px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);cursor:pointer;font-size:12.5px;font-weight:600;color:var(--mut);transition:all .15s}
    .rf-mode:hover{border-color:var(--pri)}
    .rf-mode.active{border-color:var(--pri);background:var(--pri);color:#fff}
    .rf-mode .ic{font-size:14px}
    .rf-pager{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:16px;flex-wrap:wrap}
    .rf-pager button{min-width:34px;padding:6px 10px;font-size:12.5px}
    .rf-pager button.active{background:var(--pri);color:#fff;border-color:var(--pri)}
    .rf-pager .info{font-size:12px;color:var(--mut);margin-right:8px}
    .rf-mode-hint{font-size:12px;color:var(--mut);margin:-4px 0 10px}
    .rf-bulk{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center}
    .rf-bulk .sub{margin-right:auto}
    .rf-resume-wrap{grid-column:1/-1}
    .rf-resume-title{font-size:12.5px;font-weight:600;color:var(--mut);margin-bottom:5px}
    .rf-resume-title span{font-weight:400}
    .rf-resume-box{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border:1px dashed var(--line);border-radius:8px;background:var(--surface)}
    .rf-resume-info{font-size:12px;color:var(--mut);font-weight:500}
    .rf-resume-info.ok{color:#16a34a;font-weight:600}
    .rf-preview{border:1px solid var(--line);border-radius:8px;background:var(--surface);padding:10px 12px}
    .rf-preview-label{font-size:11.5px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--mut);margin-bottom:6px}
    .rf-preview-body{font-size:13.5px;line-height:1.55;color:var(--tx);word-break:break-word;white-space:normal}
    .rf-preview-body a{color:var(--pri);text-decoration:underline;font-weight:600}
    .rf-preview-body a:hover{opacity:.8}
    .rf-dim{color:var(--mut);font-size:12.5px}
    .rf-actions{display:flex;flex-wrap:wrap;gap:6px}
    .rf-actions .btn{padding:5px 10px;font-size:12px}
    .rf-links{display:flex;gap:6px;align-items:center}
    @media(max-width:700px){.rf-grid{grid-template-columns:1fr}}
  </style>`);

  for (const sel of ['#nav', '#tabs']) { const el = $(sel); if (el) el.insertAdjacentHTML('beforeend', `<a href="#/referral" data-nav="referral">${I.mail}<span>Referrals</span></a>`); }
  TITLES.referral = 'Referrals';

  const post = (path, body) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const readAsDataURL = file => new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = () => rej(new Error('Failed to read the file'));
    fr.readAsDataURL(file);
  });
  const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '#';

  // Turn every URL in the text into a real, clickable hyperlink.
  const linkify = text => String(text || '').split(/(https?:\/\/[^\s]+)/g).map((part, i) => {
    if (i % 2 === 0) return esc(part).replace(/\n/g, '<br>');
    const m = part.match(/^(.*?)([),.;:!?]+)?$/);
    const url = m ? m[1] : part;
    const tail = m && m[2] ? m[2] : '';
    return `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>${esc(tail)}`;
  }).join('');

  pages.referral = async () => {
    stopAllWatchers();

    const d = await api('/people?starred=1&limit=10&sort=name');
    let status = { configured: false };
    try { status = await api('/messages/linkedin/status'); } catch { status = { configured: false }; }
    const configured = !!status.configured;

    const drafts = J(DRAFTS, {});
    const sent = J(SENT, {});
    const rows = d.rows || [];
    let mode = L('mode') || 'referral';
    if (!MODES[mode]) mode = 'referral';
    let page = 1;

    let resume = {
      url: L('resume_url'),
      name: L('resume_name'),
      fileId: L('resume_file_id')
    };

    view().innerHTML = `<div class="hero"><div><h1>Referral messages</h1><p class="sub">AI drafts for your shortlisted people (up to 10). Upload your resume once — it is stored in Google Drive and a clickable link is added to every draft automatically. Pick a prompt mode, review each draft, and send it on LinkedIn.</p></div></div>
      ${!rows.length ? `<div class="card empty">No one shortlisted yet.<br><br><a class="btn pri" href="#/people">Go to People and star some</a></div>` : `
      <div class="card">
        <div class="rf-modes" id="rfModes">
          ${Object.entries(MODES).map(([k, m]) => `<button type="button" class="rf-mode ${k === mode ? 'active' : ''}" data-mode="${k}"><span class="ic">${m.icon}</span>${m.label}</button>`).join('')}
        </div>
        <div class="rf-mode-hint" id="rfModeHint"></div>
        <div class="rf-grid">
          <label>Your name<input id="rn" value="${esc(L('name'))}" autocomplete="name"></label>
          <label>Target / Goal<input id="rt" value="${esc(L('target'))}"></label>
          <label>Email<input id="remail" type="email" value="${esc(L('email'))}" placeholder="you@example.com" autocomplete="email"></label>
          <label>Mobile number<input id="rmobile" value="${esc(L('mobile'))}" placeholder="+91 98765 43210" autocomplete="tel"></label>
          <label>Current company<input id="rcompany" value="${esc(L('company'))}" placeholder="e.g. Acme Corp"></label>
          <label>Experience<input id="rexp" value="${esc(L('experience'))}" placeholder="e.g. 2 years"></label>
          <label class="rf-w">About you (1-3 lines, facts only)<textarea id="ra" rows="3">${esc(L('about'))}</textarea></label>
          <label>Tone<select id="rtone">${[['friendly', 'Friendly'], ['formal', 'Formal'], ['direct', 'Short and direct']].map(([v, l]) => `<option value="${v}" ${L('tone') === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          <div style="display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap"><button class="btn pri" id="rgo">Generate drafts</button><button class="btn" id="rsendall" ${configured ? '' : 'disabled'}>Send all via LinkedIn</button></div>
          <div class="rf-resume-wrap">
            <div class="rf-resume-title">Resume <span>(uploaded to Google Drive — the link is added to every draft and every send)</span></div>
            <div class="rf-resume-box">
              <input type="file" id="rresume" accept=".pdf,.doc,.docx,.txt,.rtf" hidden>
              <button type="button" class="btn sm" id="rresumeBtn">Upload resume</button>
              <span class="rf-resume-info" id="rfResumeInfo">No resume attached</span>
              <a class="btn sm" id="rfResumeOpen" target="_blank" rel="noopener" style="display:none">Open in Drive</a>
              <button type="button" class="btn sm" id="rresumeRemove" style="display:none">Remove</button>
            </div>
          </div>
        </div>
        <div class="rf-flag">
          <label><input type="checkbox" id="rfContact"> Include contact details in drafts</label>
          <label><input type="checkbox" id="rf-autosend" ${configured ? '' : 'disabled'}> Auto-send when drafts are ready</label>
          <label><input type="checkbox" id="rf-autochat" ${configured ? '' : 'disabled'}> Auto-reply to responses</label>
        </div>
        ${configured ? '' : `<div class="rf-banner warn">LinkedIn sending is not configured on the server. Set UNIPILE_DSN, UNIPILE_ACCESS_TOKEN and UNIPILE_ACCOUNT_ID in <code>.env</code>, then restart the server. Copy + open profile still works.</div>`}
      </div>
      <div class="rf-bulk">
        <span class="sub" id="rfCount"></span>
        <button class="btn sm" id="rfPrev">← Prev</button>
        <button class="btn sm" id="rfNext">Next →</button>
      </div>
      <div class="rf-list" id="rl"></div>
      <div class="rf-pager" id="rfPager"></div>`}`;

    if (!rows.length) return;

    const byId = new Map(rows.map(r => [r.id, r]));
    const rowEl = id => $(`.rf[data-id="${id}"]`);
    const taEl = id => { const r = rowEl(id); return r ? r.querySelector('textarea') : null; };
    const statEl = id => { const r = rowEl(id); return r ? r.querySelector('[data-rstat]') : null; };

    const setStat = (id, text) => { const el = statEl(id); if (el) el.textContent = text; };
    const count = ta => {
      const c = ta.closest('.rf').querySelector('[data-cnt]');
      if (c) c.textContent = ta.value.trim() ? ta.value.trim().split(/\s+/).length + ' words' : '';
    };
    const saveDraft = (id, text) => { drafts[id] = text; saveJ(DRAFTS, drafts); const ta = taEl(id); if (ta) count(ta); };

    // ============ Profile snapshot ============
    const profile = () => ({
      name: ($('#rn') && $('#rn').value || '').trim(),
      email: ($('#remail') && $('#remail').value || '').trim(),
      mobile: ($('#rmobile') && $('#rmobile').value || '').trim(),
      company: ($('#rcompany') && $('#rcompany').value || '').trim(),
      experience: ($('#rexp') && $('#rexp').value || '').trim(),
      resumeName: resume.name || '',
      resumeUrl: resume.url || '',
      includeContact: !!($('#rfContact') && $('#rfContact').checked),
    });

    const saveProfile = () => {
      S('name', ($('#rn').value || '').trim());
      S('target', ($('#rt').value || '').trim());
      S('email', ($('#remail').value || '').trim());
      S('mobile', ($('#rmobile').value || '').trim());
      S('company', ($('#rcompany').value || '').trim());
      S('experience', ($('#rexp').value || '').trim());
      S('about', ($('#ra').value || '').trim());
      S('tone', $('#rtone').value);
    };
    ['rn', 'rt', 'remail', 'rmobile', 'rcompany', 'rexp', 'ra', 'rtone'].forEach(id => {
      const el = $('#' + id);
      if (el) el.addEventListener('change', saveProfile);
    });

    // ============ Auto-signature (contact details only — the resume link is added by the server) ============
    const sigBlocks = {};
    const buildSignature = p => {
      const lines = [];
      if (p.name) lines.push(p.name);
      const cur = [];
      if (p.company) cur.push(`Current: ${p.company}`);
      if (p.experience) cur.push(`Experience: ${p.experience}`);
      if (cur.length) lines.push(cur.join(' · '));
      if (p.email) lines.push(`Email: ${p.email}`);
      if (p.mobile) lines.push(`Mobile: ${p.mobile}`);
      return lines.length ? `\n\n—\n${lines.join('\n')}` : '';
    };
    const applySignature = (text, id) => {
      const p = profile();
      if (!p.includeContact) { sigBlocks[id] = ''; return text; }
      const prev = sigBlocks[id];
      if (prev && text.includes(prev)) text = text.replace(prev, '');
      const sig = buildSignature(p);
      if (!sig) { sigBlocks[id] = ''; return text; }
      const lc = text.toLowerCase();
      const hasAll = (!p.email || lc.includes(p.email.toLowerCase())) &&
                     (!p.mobile || lc.includes(p.mobile.toLowerCase()));
      if (hasAll) { sigBlocks[id] = ''; return text; }
      sigBlocks[id] = sig;
      return text.trimEnd() + sig;
    };

    // ============ Resume (Google Drive) ============
    const renderResume = () => {
      const info = $('#rfResumeInfo'), open = $('#rfResumeOpen'), rm = $('#rresumeRemove'), btn = $('#rresumeBtn');
      if (!info) return;
      if (resume.url) {
        info.className = 'rf-resume-info ok';
        info.textContent = '✓ ' + (resume.name || 'Resume') + ' — saved in Google Drive';
        open.href = resume.url;
        open.style.display = '';
        rm.style.display = '';
        btn.textContent = 'Replace resume';
      } else {
        info.className = 'rf-resume-info';
        info.textContent = 'No resume attached';
        open.style.display = 'none';
        rm.style.display = 'none';
        btn.textContent = 'Upload resume';
      }
    };

    $('#rresumeBtn').onclick = () => $('#rresume').click();
    $('#rresume').onchange = async e => {
      const f = e.target.files && e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (f.size > MAX_RESUME_BYTES) return toast('Resume is too large (max 8 MB).', 'err');
      const info = $('#rfResumeInfo');
      info.className = 'rf-resume-info';
      info.textContent = 'Uploading to Google Drive…';
      try {
        const dataUrl = await readAsDataURL(f);
        const r = await post('/messages/resume/upload', { filename: f.name, mime_type: f.type || '', data: dataUrl });
        resume = { url: r.url || '', name: r.name || f.name, fileId: r.fileId || '' };
        S('resume_url', resume.url);
        S('resume_name', resume.name);
        S('resume_file_id', resume.fileId);
        renderResume();
        toast('Resume saved to Google Drive — it will be linked in every message.', 'ok');
      } catch (err) {
        info.className = 'rf-resume-info';
        info.textContent = 'Upload failed';
        toast(err.message || 'Could not upload the resume', 'err');
      }
    };
    $('#rresumeRemove').onclick = () => {
      resume = { url: '', name: '', fileId: '' };
      S('resume_url', ''); S('resume_name', ''); S('resume_file_id', '');
      renderResume();
      toast('Resume link removed', 'ok');
    };

    // ============ Modes ============
    const setHint = () => {
      const m = MODES[mode];
      const h = $('#rfModeHint'), t = $('#rt'), a = $('#ra');
      if (h) h.textContent = m ? m.hint : '';
      if (t && m) t.placeholder = m.defaultTarget;
      if (a && m) a.placeholder = m.defaultAbout;
    };
    $('#rfModes').addEventListener('click', e => {
      const b = e.target.closest('[data-mode]');
      if (!b) return;
      mode = b.dataset.mode;
      S('mode', mode);
      $$('#rfModes .rf-mode').forEach(x => x.classList.toggle('active', x.dataset.mode === mode));
      setHint();
    });

    // ============ Flags ============
    const initFlag = (id, key, def) => {
      const el = $('#' + id);
      if (!el) return;
      const saved = localStorage['ref_' + key];
      el.checked = saved === undefined ? def : saved === '1';
      el.addEventListener('change', () => S(key, el.checked ? '1' : '0'));
    };
    initFlag('rfContact', 'include_contact', true);
    initFlag('rf-autosend', 'autosend', false);
    initFlag('rf-autochat', 'autochat', false);

    // ============ Draft card ============
    const card = p => {
      const band = p.band ? ` <span class="tag">${esc(p.band)} yrs</span>` : '';
      return `<div class="card rf" data-id="${p.id}">
        <div class="pt">
          <div><strong>${esc(p.name || 'Unknown')}</strong>${p.position ? ` <span class="sub">— ${esc(p.position)}</span>` : ''}${p.company ? ` <span class="sub">at ${esc(p.company)}</span>` : ''}${band}</div>
          <div class="rf-links"><a class="btn sm" href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener">Open profile</a></div>
        </div>
        <textarea data-draft rows="7" placeholder="Your message will appear here…"></textarea>
        <div class="rf-meta"><span class="rf-status" data-cnt></span><span class="rf-status" data-rstat></span></div>
        <div class="rf-preview">
          <div class="rf-preview-label">Preview — links are clickable</div>
          <div class="rf-preview-body" data-preview><span class="rf-dim">Nothing to preview yet.</span></div>
        </div>
        <div class="rf-actions">
          <button class="btn sm" data-act="gen">Regenerate</button>
          <button class="btn sm" data-act="copy">Copy</button>
          <button class="btn sm" data-act="shorter">Shorter</button>
          <button class="btn sm" data-act="formal">More formal</button>
          <button class="btn sm" data-act="friendly">Friendlier</button>
          <button class="btn pri sm" data-act="send" ${configured ? '' : 'disabled'}>Send on LinkedIn</button>
        </div>
      </div>`;
    };

    const preview = id => {
      const r = rowEl(id);
      const pv = r && r.querySelector('[data-preview]');
      const ta = taEl(id);
      if (!pv || !ta) return;
      const v = ta.value.trim();
      pv.innerHTML = v ? linkify(v) : '<span class="rf-dim">Nothing to preview yet.</span>';
    };

    const render = () => {
      const total = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
      if (page > total) page = total;
      if (page < 1) page = 1;
      const slice = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

      $('#rl').innerHTML = slice.map(card).join('');
      slice.forEach(p => {
        const ta = taEl(p.id);
        if (!ta) return;
        ta.value = drafts[p.id] || '';
        ta.addEventListener('input', () => { drafts[p.id] = ta.value; saveJ(DRAFTS, drafts); count(ta); preview(p.id); });
        count(ta);
        preview(p.id);
      });

      $('#rfPager').innerHTML = total > 1
        ? `<span class="info">Page ${page} of ${total}</span>` + Array.from({ length: total }, (_, i) => `<button class="btn sm${i + 1 === page ? ' active' : ''}" data-pg="${i + 1}">${i + 1}</button>`).join('')
        : '';
      $('#rfCount').textContent = `${rows.length} shortlisted${rows.length > PAGE_SIZE ? ` · page ${page} of ${total}` : ''}`;
      $('#rfPrev').disabled = page <= 1;
      $('#rfNext').disabled = page >= total;
    };

    const goPage = n => { page = Math.max(1, Math.min(Math.ceil(rows.length / PAGE_SIZE), n)); render(); };
    $('#rfPrev').onclick = () => goPage(page - 1);
    $('#rfNext').onclick = () => goPage(page + 1);
    $('#rfPager').addEventListener('click', e => { const b = e.target.closest('[data-pg]'); if (b) goPage(Number(b.dataset.pg)); });

    // ============ Generate ============
    async function generate(ids) {
      const name = ($('#rn').value || '').trim();
      const target = ($('#rt').value || '').trim();
      if (!name || !target) return toast('Enter your name and the target/goal.', 'err');
      saveProfile();

      const btn = $('#rgo');
      const old = btn ? btn.textContent : '';
      if (btn) { btn.disabled = true; btn.textContent = 'Generating…'; }
      try {
        const r = await post('/messages/draft', {
          ids,
          tone: $('#rtone').value,
          mode,
          resumeUrl: resume.url || '',
          resumeName: resume.name || '',
          sender: {
            name, target,
            about: ($('#ra').value || '').trim(),
            email: ($('#remail').value || '').trim(),
            mobile: ($('#rmobile').value || '').trim(),
            company: ($('#rcompany').value || '').trim(),
            experience: ($('#rexp').value || '').trim(),
          },
        });

        const got = new Map((r.drafts || []).map(x => [Number(x.id), x.message]));
        for (const p of rows) {
          const m = got.get(p.id);
          if (m) {
            let t = applySignature(m, p.id);
            // Safety net: the resume link must always be present.
            if (resume.url && !t.includes(resume.url)) t = t.trimEnd() + `\n\nResume: ${resume.url}`;
            drafts[p.id] = t;
          }
        }
        saveJ(DRAFTS, drafts);
        render();

        if (got.size) {
          toast(`${got.size} draft${got.size === 1 ? '' : 's'} ready`, 'ok');
          if (L('autosend') === '1' && configured) sendAll();
        } else {
          toast('No drafts came back. Try again.', 'err');
        }
      } catch (e) {
        toast(e.message || 'Could not generate drafts', 'err');
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = old || 'Generate drafts'; }
      }
    }

    // ============ Refine ============
    const REFINE = { shorter: 'shorter', formal: 'formal', friendly: 'friendly' };
    async function refine(id, instruction) {
      const ta = taEl(id);
      if (!ta || !ta.value.trim()) return toast('Generate a draft first.', 'err');
      setStat(id, 'Refining…');
      try {
        const r = await post('/messages/refine', { text: ta.value, instruction });
        let t = String(r.message || '').trim();
        if (!t) throw new Error('The AI returned an empty answer.');
        if (resume.url && !t.includes(resume.url)) t = t.trimEnd() + `\n\nResume: ${resume.url}`;
        ta.value = t;
        saveDraft(id, t);
        preview(id);
        setStat(id, 'Refined');
      } catch (e) {
        setStat(id, 'Refine failed');
        toast(e.message || 'Could not refine the draft', 'err');
      }
    }

    // ============ Send ============
    async function sendOne(id, quiet) {
      if (!configured) { if (!quiet) toast('LinkedIn sending is not configured on the server.', 'err'); return false; }
      const p = byId.get(id);
      const ta = taEl(id);
      if (!p || !ta) return false;
      const text = ta.value.trim();
      if (!text) { if (!quiet) toast('Generate a draft first.', 'err'); return false; }

      setStat(id, 'Sending…');
      try {
        const r = await post('/messages/linkedin/send', { url: p.url, message: text, profile: profile(), attachments: [] });
        saveDraft(id, text);
        sent[id] = { chatId: r.chatId || '', at: Date.now(), name: p.name };
        saveJ(SENT, sent);
        setStat(id, 'Sent ✓');
        if (r.chatId) watch(id);
        if (!quiet) toast(`Sent to ${p.name}`, 'ok');
        return true;
      } catch (e) {
        setStat(id, 'Failed: ' + (e.message || 'send error'));
        if (!quiet) toast(e.message || 'Could not send the message', 'err');
        return false;
      }
    }

    async function sendAll() {
      if (!configured) return toast('LinkedIn sending is not configured on the server.', 'err');
      const list = rows.filter(p => (drafts[p.id] || '').trim());
      if (!list.length) return toast('Generate drafts first.', 'err');
      const btn = $('#rsendall');
      const old = btn.textContent;
      btn.disabled = true;
      let ok = 0;
      for (let i = 0; i < list.length; i++) {
        btn.textContent = `Sending ${i + 1}/${list.length}…`;
        if (await sendOne(list[i].id, true)) ok++;
        await sleep(2200);
      }
      btn.textContent = old;
      btn.disabled = false;
      toast(`Sent ${ok} of ${list.length} messages.`, ok ? 'ok' : 'err');
    }

    // ============ Reply watcher ============
    function watch(id) {
      const s = sent[id];
      if (!s || !s.chatId || watchers.has(id)) return;
      const t = setInterval(async () => {
        try {
          const since = Number(L(LAST + id) || 0);
          const r = await post('/messages/linkedin/check', { chatId: s.chatId, since });
          if (r.latest) S(LAST + id, String(r.latest));
          const incoming = (r.messages || []).filter(m => !m.fromMe && m.text);
          if (!incoming.length) return;

          setStat(id, 'Reply received');
          if (L('autochat') !== '1') return;

          const hist = J(HIST + id, []).concat(incoming.map(m => ({ fromMe: false, text: m.text })));
          saveJ(HIST + id, hist.slice(-20));

          const rep = await post('/messages/linkedin/reply', { chatId: s.chatId, history: hist });
          if (rep && rep.sent) {
            saveJ(HIST + id, hist.concat({ fromMe: true, text: rep.message }).slice(-20));
            setStat(id, 'Auto-replied');
          }
        } catch { /* keep polling */ }
      }, 20000);
      watchers.set(id, t);
    }

    // ============ Event delegation on the list ============
    $('#rl').addEventListener('click', async e => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const row = btn.closest('.rf');
      if (!row) return;
      const id = Number(row.dataset.id);
      const act = btn.dataset.act;

      if (act === 'gen') return generate([id]);
      if (act === 'copy') {
        const ta = taEl(id);
        if (!ta || !ta.value.trim()) return toast('Nothing to copy yet.', 'err');
        try { await navigator.clipboard.writeText(ta.value); toast('Copied', 'ok'); }
        catch { toast('Could not copy. Select the text and copy manually.', 'err'); }
        return;
      }
      if (act === 'send') return sendOne(id);
      if (REFINE[act]) return refine(id, REFINE[act]);
    });

    $('#rgo').onclick = () => generate(rows.map(r => r.id));
    $('#rsendall').onclick = sendAll;

    // ============ Init ============
    setHint();
    renderResume();
    render();

    // Re-open watchers for messages sent earlier in this browser.
    Object.keys(sent).forEach(id => { if (sent[id] && sent[id].chatId) watch(Number(id)); });
  };
})();