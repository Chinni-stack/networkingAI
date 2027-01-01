/* ================================================================
   Networking Intelligence — app.js (Production Enhanced)
   ================================================================ */

/* ---- Style injection: animations, skeletons, polish ---- */
document.head.insertAdjacentHTML('beforeend', `<style>
  /* Top progress bar */
  .u-progress {
    position: fixed; top: 0; left: 0; height: 3px;
    background: linear-gradient(90deg, #38bdf8, #8b5cf6, #38bdf8);
    background-size: 200% 100%;
    z-index: 9999; width: 0;
    transition: width 0.35s cubic-bezier(.2,.7,.3,1), opacity 0.3s ease;
    opacity: 0; pointer-events: none;
    box-shadow: 0 0 12px rgba(56, 189, 248, 0.55);
  }
  .u-progress.active {
    opacity: 1;
    animation: u-progress-glow 1.4s linear infinite;
  }
  @keyframes u-progress-glow {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }

  /* Skeleton shimmer */
  .u-skel {
    background: linear-gradient(90deg,
      var(--soft) 25%,
      color-mix(in srgb, var(--soft) 60%, var(--pri) 20%) 50%,
      var(--soft) 75%);
    background-size: 200% 100%;
    animation: u-shimmer 1.4s linear infinite;
    border-radius: 8px;
  }
  @keyframes u-shimmer {
    from { background-position: 200% 0; }
    to   { background-position: -200% 0; }
  }
  .u-skel-kpi {
    height: 92px; border-radius: 10px;
    background: var(--surface); border: 1px solid var(--line);
    padding: 16px; display: flex; flex-direction: column; gap: 10px;
  }
  .u-skel-kpi b { display: block; height: 11px; width: 55%; border-radius: 4px; }
  .u-skel-kpi s { display: block; height: 22px; width: 70%; border-radius: 6px; text-decoration: none; }
  .u-skel-chart {
    height: 270px; border-radius: 10px;
    background: var(--surface); border: 1px solid var(--line);
    position: relative; overflow: hidden;
  }
  .u-skel-chart::after {
    content: ''; position: absolute; inset: 0;
    background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--soft) 60%, var(--pri) 15%), transparent);
    background-size: 200% 100%;
    animation: u-shimmer 1.4s linear infinite;
  }
  .u-skel-card {
    height: 130px; border-radius: 10px;
    background: var(--surface); border: 1px solid var(--line);
  }

  /* Staggered fade-up */
  @keyframes u-fade-up {
    from { opacity: 0; transform: translateY(10px); }
    to   { opacity: 1; transform: none; }
  }
  .u-stagger > * {
    animation: u-fade-up 0.42s cubic-bezier(.2,.7,.3,1) both;
  }
  .u-stagger > *:nth-child(1) { animation-delay: 0s; }
  .u-stagger > *:nth-child(2) { animation-delay: .05s; }
  .u-stagger > *:nth-child(3) { animation-delay: .10s; }
  .u-stagger > *:nth-child(4) { animation-delay: .15s; }
  .u-stagger > *:nth-child(5) { animation-delay: .20s; }
  .u-stagger > *:nth-child(6) { animation-delay: .25s; }
  .u-stagger > *:nth-child(7) { animation-delay: .30s; }
  .u-stagger > *:nth-child(8) { animation-delay: .35s; }
  .u-stagger > *:nth-child(9) { animation-delay: .40s; }
  .u-stagger > *:nth-child(10) { animation-delay: .45s; }

  /* Live badge */
  .u-live {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 3px 10px; border-radius: 999px;
    font-size: 11.5px; font-weight: 700;
    letter-spacing: .03em; text-transform: uppercase;
    color: var(--green);
    background: color-mix(in srgb, var(--green) 14%, transparent);
  }
  .u-live::before {
    content: ''; width: 6px; height: 6px; border-radius: 50%;
    background: currentColor;
    box-shadow: 0 0 0 0 currentColor;
    animation: u-ping 1.8s ease-out infinite;
  }
  @keyframes u-ping {
    0%   { box-shadow: 0 0 0 0 currentColor; }
    80%,100% { box-shadow: 0 0 0 7px transparent; }
  }

  /* Hero right controls */
  .u-hero-controls {
    display: flex; gap: 8px; align-items: center; flex-wrap: wrap;
  }
  .u-refresh {
    display: inline-flex; align-items: center; gap: 6px;
  }
  .u-refresh.spinning svg { animation: u-spin .9s linear infinite; }
  @keyframes u-spin { to { transform: rotate(360deg); } }

  /* KPI hover polish */
  .kpi {
    position: relative;
    transition: transform .2s ease, box-shadow .2s ease;
    will-change: transform;
  }
  .kpi:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 20px -8px color-mix(in srgb, var(--pri) 45%, transparent),
                0 0 0 1px color-mix(in srgb, var(--pri) 25%, transparent);
  }

  /* Card polish */
  .card { transition: box-shadow .2s ease, transform .2s ease; }
  .card.u-hover:hover {
    box-shadow: 0 8px 22px -10px color-mix(in srgb, var(--pri) 40%, transparent);
  }

  /* Chart fade-in */
  .u-chart-wrap { position: relative; }
  .u-chart-wrap canvas {
    animation: u-fade-up .4s cubic-bezier(.2,.7,.3,1) both;
  }

  /* Better filters */
  .u-filters {
    display: flex; gap: 8px; flex-wrap: wrap;
    background: var(--surface); border: 1px solid var(--line);
    border-radius: 12px; padding: 12px;
    margin-bottom: 14px;
  }
  .u-filters input, .u-filters select {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 9px;
    padding: 9px 12px;
    font: inherit; color: var(--tx);
    outline: 0; min-width: 0;
    transition: border-color .18s ease, box-shadow .18s ease;
  }
  .u-filters input { flex: 1 1 200px; }
  .u-filters select { flex: 1 1 130px; }
  .u-filters input:focus, .u-filters select:focus {
    border-color: var(--pri);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--pri) 22%, transparent);
  }

  /* Error state */
  .u-error {
    text-align: center; padding: 56px 20px;
    background: var(--surface); border: 1px dashed var(--line);
    border-radius: 12px; display: flex; flex-direction: column;
    align-items: center; gap: 10px;
  }
  .u-error-icon { font-size: 40px; }
  .u-error h3 { font-size: 16px; margin: 0; }
  .u-error p { color: var(--mut); margin: 0; font-size: 13px; }

  /* Enhanced pagination */
  .u-pager {
    display: flex; gap: 6px; align-items: center;
    justify-content: center; flex-wrap: wrap;
    margin: 22px 0 8px;
  }
  .u-pager-nums { display: flex; gap: 4px; align-items: center; }
  .u-page-btn {
    min-width: 34px; height: 34px; padding: 0 10px;
    border: 1px solid var(--line); background: var(--surface);
    color: var(--tx); border-radius: 8px;
    font: inherit; font-weight: 600; font-size: 13px;
    cursor: pointer; transition: all .18s ease;
  }
  .u-page-btn:hover:not(:disabled) {
    border-color: var(--pri); color: var(--pri);
    transform: translateY(-1px);
  }
  .u-page-btn.on {
    background: var(--pri); border-color: var(--pri); color: #fff;
    box-shadow: 0 4px 10px -4px color-mix(in srgb, var(--pri) 60%, transparent);
  }
  .u-page-btn:disabled { opacity: .45; cursor: not-allowed; }
  .u-pager-dots { color: var(--mut); padding: 0 4px; }

  /* Enhanced toast */
  #toast {
    transition: opacity .25s ease, transform .25s ease;
    transform: translateX(-50%) translateY(10px);
  }
  #toast.show { transform: translateX(-50%) translateY(0); }

  /* Freshness text */
  .u-freshness {
    font-size: 12px; color: var(--mut);
    display: inline-flex; align-items: center; gap: 4px;
  }

  /* Better empty states */
  .u-empty {
    text-align: center; padding: 60px 20px;
    background: var(--surface); border: 1px dashed var(--line);
    border-radius: 12px;
    display: flex; flex-direction: column; align-items: center; gap: 12px;
  }
  .u-empty-icon { font-size: 44px; opacity: .7; }
  .u-empty h3 { font-size: 16px; margin: 0; }
  .u-empty p { color: var(--mut); margin: 0; font-size: 13px; max-width: 320px; }

  /* Responsive */
  @media (max-width: 960px) {
    .u-filters { padding: 10px; }
    .u-filters input, .u-filters select { flex: 1 1 100%; }
    .u-page-btn { min-width: 32px; height: 32px; padding: 0 8px; font-size: 12.5px; }
  }
  @media (max-width: 640px) {
    .u-progress { height: 2px; }
    .u-hero-controls { width: 100%; }
    .u-live { font-size: 10.5px; padding: 2px 8px; }
  }

  /* Reduced motion */
  @media (prefers-reduced-motion: reduce) {
    .u-progress.active,
    .u-stagger > *, .u-skel, .u-skel-chart::after,
    .u-chart-wrap canvas, .u-live::before,
    .u-refresh.spinning svg { animation: none !important; }
    .kpi, .card, .u-page-btn { transition: none !important; }
  }
</style>`);

/* ---- Insert progress bar element ---- */
document.body.insertAdjacentHTML('beforeend', '<div class="u-progress" id="u-progress" aria-hidden="true"></div>');

/* ================================================================
   CORE UTILS (unchanged signatures)
   ================================================================ */
const $ = (s, r = document) => r.querySelector(s), $$ = s => document.querySelectorAll(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const api = async (u, o) => { const r = await fetch('/api' + u, o), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Request failed'); return j; };

/* Enhanced toast with type support */
let toastTimer = null;
const toast = (m, type = 'info') => {
  const t = $('#toast');
  if (!t) return;
  t.textContent = m;
  t.classList.add('show');
  if (type === 'error') t.style.background = '#cc1016';
  else if (type === 'success') t.style.background = '#01754f';
  else t.style.background = '';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
};

/* Progress bar helpers */
let progressTimer = null;
function progressStart() {
  const p = $('#u-progress');
  if (!p) return;
  p.classList.add('active');
  p.style.width = '20%';
  clearTimeout(progressTimer);
  progressTimer = setTimeout(() => { p.style.width = '70%'; }, 200);
}
function progressDone() {
  const p = $('#u-progress');
  if (!p) return;
  p.style.width = '100%';
  clearTimeout(progressTimer);
  progressTimer = setTimeout(() => {
    p.classList.remove('active');
    p.style.width = '0';
  }, 350);
}

/* Count-up animation */
function countUp(el, target, duration = 800) {
  if (!el) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFloat = !Number.isInteger(target);
  const decimals = isFloat ? 1 : 0;
  const numTarget = Number(target);
  if (reduce || !isFinite(numTarget) || numTarget === 0) {
    el.textContent = isFloat ? numTarget.toFixed(decimals) : numTarget.toLocaleString();
    return;
  }
  const start = performance.now();
  const startVal = 0;
  function frame(now) {
    const elapsed = now - start;
    const progress = Math.min(1, elapsed / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = startVal + (numTarget - startVal) * eased;
    el.textContent = isFloat
      ? current.toFixed(decimals)
      : Math.round(current).toLocaleString();
    if (progress < 1 && el.isConnected) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

/* Freshness formatter */
function freshnessText(ts) {
  const age = Math.floor((Date.now() - ts) / 1000);
  if (age < 5) return 'Updated just now';
  if (age < 60) return `Updated ${age}s ago`;
  if (age < 3600) return `Updated ${Math.floor(age / 60)}m ago`;
  return `Updated ${Math.floor(age / 3600)}h ago`;
}

/* Skeleton generators */
const skelDash = () => `
  <div class="u-stagger" style="display:grid;gap:14px">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;flex-wrap:wrap;gap:12px">
      <div>
        <div class="u-skel" style="height:28px;width:160px;margin-bottom:8px"></div>
        <div class="u-skel" style="height:14px;width:280px"></div>
      </div>
      <div style="display:flex;gap:8px">
        <div class="u-skel" style="height:32px;width:88px;border-radius:999px"></div>
        <div class="u-skel" style="height:32px;width:120px;border-radius:999px"></div>
      </div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px">
      ${Array.from({length:6}, () => `<div class="u-skel-kpi"><b class="u-skel"></b><s class="u-skel"></s></div>`).join('')}
    </div>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px">
      <div class="u-skel-chart"></div>
      <div class="u-skel-chart"></div>
      <div class="u-skel-chart" style="grid-column:1/-1;height:350px"></div>
      <div class="u-skel-chart"></div>
      <div class="u-skel-chart"></div>
    </div>
  </div>`;

const skelList = (n = 8) => `
  <div class="u-stagger" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px">
    ${Array.from({length:n}, () => `<div class="u-skel-card"></div>`).join('')}
  </div>`;

const skelCos = (n = 8) => `
  <div class="u-stagger" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px">
    ${Array.from({length:n}, () => `<div class="u-skel-card" style="height:180px"></div>`).join('')}
  </div>`;

/* Error / empty state builders */
const errorState = (title, msg, retryFn) => {
  const btns = retryFn
    ? `<button class="btn pri" id="u-retry">Retry</button>`
    : `<button class="btn pri" onclick="location.reload()">Reload</button>`;
  return `<div class="u-error">
    <div class="u-error-icon">⚠️</div>
    <h3>${esc(title)}</h3>
    <p>${esc(msg)}</p>
    ${btns}
  </div>`;
};

/* ================================================================
   ICONS (unchanged)
   ================================================================ */
const P = {
  dash: '<rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/>',
  people: '<path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M21 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  link: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/>',
  logo: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.2 10.8 7.6-3.6M8.2 13.2l7.6 3.6"/>'
};
const I = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${v}</svg>`]));

/* Inject logo & icons */
if ($('#mark')) $('#mark').innerHTML = I.logo;
if ($('#mark2')) $('#mark2').innerHTML = I.logo;
if ($('#sicon')) $('#sicon').innerHTML = I.search;

/* Nav */
const NAV = [['', 'dash', 'Dashboard'], ['people', 'people', 'People'], ['companies', 'building', 'Companies'], ['shortlist', 'star', 'Shortlist'], ['import', 'upload', 'Import']];
if ($('#nav')) $('#nav').innerHTML = NAV.map(([p, i, l]) => `<a href="#/${p}" data-nav="${p}">${I[i]}<span>${l}</span></a>`).join('');
if ($('#tabs')) $('#tabs').innerHTML = NAV.map(([p, i, l]) => `<a href="#/${p}" data-nav="${p}">${I[i]}<span>${l}</span></a>`).join('');

/* ================================================================
   THEME
   ================================================================ */
const setTheme = t => {
  document.documentElement.dataset.theme = localStorage.theme = t;
  const btn = $('#theme');
  if (btn) btn.innerHTML = t === 'dark' ? I.sun : I.moon;
};
setTheme(localStorage.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
if ($('#theme')) $('#theme').onclick = () => {
  setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  route();
};

/* ================================================================
   CHART (unchanged signature, adds loading overlay)
   ================================================================ */
const BC = { '10+': '#004182', '8-10': '#0a66c2', '6-8': '#378fe9', '5-6': '#70b5f9', '<5': '#bac4ce' };
const BANDS = Object.keys(BC);
const charts = {};

function chart(id, type, labels, sets, o = {}) {
  const el = $('#' + id);
  if (!el) return;
  charts[id]?.destroy();
  const css = getComputedStyle(document.documentElement);
  const mut = css.getPropertyValue('--mut').trim();
  const line = css.getPropertyValue('--line').trim();
  const surf = css.getPropertyValue('--surface').trim();
  charts[id] = new Chart(el, {
    type,
    data: {
      labels,
      datasets: sets.map(s => ({
        label: s.label,
        data: s.data,
        backgroundColor: s.colors || s.color || '#2563eb',
        borderColor: type === 'line' ? '#2563eb' : surf,
        borderWidth: type === 'line' ? 2.5 : type === 'doughnut' ? 2 : 0,
        borderRadius: type === 'bar' ? 5 : 0,
        tension: .35, fill: type === 'line',
        pointRadius: type === 'line' ? 3 : 0,
        maxBarThickness: 34
      }))
    },
    options: {
      maintainAspectRatio: false,
      indexAxis: o.h ? 'y' : 'x',
      cutout: '66%',
      animation: { duration: 700, easing: 'easeOutCubic' },
      plugins: {
        legend: {
          display: type === 'doughnut' || o.stacked,
          position: 'bottom',
          labels: { color: mut, usePointStyle: true, boxWidth: 8, padding: 14 }
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleColor: '#f1f5f9',
          bodyColor: '#cbd5e1',
          borderColor: 'rgba(56, 189, 248, 0.4)',
          borderWidth: 1,
          padding: 10,
          cornerRadius: 8,
          displayColors: true
        }
      },
      scales: type === 'doughnut' ? {} : {
        x: { stacked: o.stacked, ticks: { color: mut }, grid: { display: o.h, color: line } },
        y: { stacked: o.stacked, ticks: { color: mut }, grid: { display: !o.h, color: line } }
      }
    }
  });
}

/* ================================================================
   SHARED RENDERERS (unchanged signatures, slight polish)
   ================================================================ */
const initials = n => n.split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
const hue = s => [...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 40;
const nameLink = x => x.url ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.name)}</a>` : esc(x.name);
const bandTag = x => `<span class="tag"><i class="dot" style="background:${BC[x.band]}"></i>${esc(x.band)} yrs${x.yoe_source === 'estimated' ? '*' : ''}</span>`;
const starBtn = x => `<button class="star ${x.starred ? 'on' : ''}" data-star="${x.id}" title="Shortlist" aria-label="Shortlist">${I.star}</button>`;
const actions = x => `${x.url ? `<a class="btn sm" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${I.link}Profile</a><button class="icon-btn sm" data-copy="${esc(x.url)}" title="Copy link" aria-label="Copy link">${I.copy}</button>` : ''}${x.email ? `<a class="icon-btn sm" href="mailto:${esc(x.email)}" title="Email" aria-label="Email">${I.mail}</a>` : ''}`;
const coLink = x => `<a class="co" href="#/company/${encodeURIComponent(x.company)}">${esc(x.company) || '—'}</a>`;

const personCard = x => `<article class="person"><div class="pt"><span class="av" style="--h:${hue(x.name)}">${esc(initials(x.name))}</span><div class="pi"><b>${nameLink(x)}</b><small>${esc(x.position) || '—'}</small></div>${starBtn(x)}</div>
  ${coLink(x)}<div class="tags">${bandTag(x)}<span class="tag">${esc(x.domain)}</span>${x.is_ai ? '<span class="tag ai">AI</span>' : ''}${x.is_product ? '<span class="tag p">Product</span>' : ''}</div><div class="acts">${actions(x)}</div></article>`;

const personRow = x => `<tr><td><div class="pt"><span class="av sm" style="--h:${hue(x.name)}">${esc(initials(x.name))}</span><div class="pi"><b>${nameLink(x)}</b><small>${esc(x.domain)}${x.is_ai ? ' · AI' : ''}</small></div></div></td>
  <td>${esc(x.position) || '—'}</td><td>${coLink(x)}${x.is_product ? ' <span class="tag p">Product</span>' : ''}</td><td>${bandTag(x)}</td><td class="r"><div class="acts">${actions(x)}${starBtn(x)}</div></td></tr>`;

let PRE = {};
const go = (p, hash) => {
  PRE = p;
  location.hash === hash ? route() : (location.hash = hash);
};
const view = () => $('#view');
const emptyState = () => `<div class="u-empty">
  <div class="u-empty-icon">${I.upload}</div>
  <h3>No data yet</h3>
  <p>Import your LinkedIn connections to unlock the full dashboard.</p>
  <a class="btn pri" href="#/import">Import connections</a>
</div>`;

/* ================================================================
   DASHBOARD (enhanced with skeletons, count-up, live badge)
   ================================================================ */
async function dashboard() {
  let prod = PRE.product || 0, ai = PRE.ai || 0;
  PRE = {};
  let lastUpdated = 0;

  const draw = async (silent = false) => {
    const f = `product=${prod}&ai=${ai}`;
    if (!silent) {
      progressStart();
      view().innerHTML = skelDash();
    }
    try {
      const [s, sa, cos, lead] = await Promise.all([
        api(`/stats?${f}`),
        api(`/stats?product=${prod}&ai=1`),
        api(`/companies?limit=10&${f}`),
        api(`/people?limit=6&band=10%2B&product=${prod}&ai=1`)
      ]);
      if (!s.kpi.total && !prod && !ai) { view().innerHTML = emptyState(); progressDone(); return; }
      const k = s.kpi;
      const bm = Object.fromEntries(s.bands.map(b => [b.band, b.n]));
      const am = Object.fromEntries(sa.bands.map(b => [b.band, b.n]));
      lastUpdated = Date.now();

      const kpis = [
        ['Connections', k.total, {}, null, true],
        ['AI professionals', k.ai, { ai: 1 }, null, true],
        ['Senior (10+ yrs)', k.senior, { band: '10+' }, null, true],
        ['Product companies', k.product, { product: 1 }, null, true],
        ['Companies', k.companies, null, null, true],
        ['Avg. experience*', k.avg_yoe, null, ' yrs', true]
      ];

      view().innerHTML = `
        <div class="hero u-stagger">
          <div>
            <h1>Dashboard</h1>
            <p class="sub">Senior talent and company mix across your professional network</p>
          </div>
          <div class="u-hero-controls">
            <span class="u-live" id="u-live-badge" title="Data is fresh">
              <span id="u-freshness" class="u-freshness">${freshnessText(lastUpdated)}</span>
            </span>
            <button class="btn u-refresh" id="u-refresh-btn" title="Refresh data">
              ${I.refresh}<span>Refresh</span>
            </button>
            <button class="chip ${ai ? 'on' : ''}" id="fa">AI only</button>
            <button class="chip ${prod ? 'on' : ''}" id="fp">Product companies</button>
          </div>
        </div>

        <section class="kpis u-stagger">
          ${kpis.map(([l, v, p, suffix, numeric]) => `
            <div class="kpi" ${p ? `data-go='${JSON.stringify(p)}'` : ''}>
              <span>${l}</span>
              <b ${numeric ? `data-count="${v}" data-suffix="${suffix || ''}"` : ''}>${numeric ? '0' + (suffix || '') : v}</b>
            </div>
          `).join('')}
        </section>

        <section class="grid u-stagger">
          <div class="card u-hover">
            <h3>Experience distribution</h3>
            <p class="sub">All matching connections</p>
            <div class="ch u-chart-wrap"><canvas id="cb"></canvas></div>
          </div>
          <div class="card u-hover">
            <h3>AI professionals by experience</h3>
            <p class="sub">Roles in AI / ML / data science</p>
            <div class="ch u-chart-wrap"><canvas id="ca"></canvas></div>
          </div>
          <div class="card wide u-hover">
            <h3>Top companies by headcount</h3>
            <p class="sub">Stacked by experience band</p>
            <div class="ch tall u-chart-wrap"><canvas id="cc"></canvas></div>
          </div>
          <div class="card u-hover">
            <h3>Domains</h3>
            <p class="sub">Inferred from job titles</p>
            <div class="ch u-chart-wrap"><canvas id="cd"></canvas></div>
          </div>
          <div class="card u-hover">
            <h3>Network growth</h3>
            <p class="sub">New connections per year</p>
            <div class="ch u-chart-wrap"><canvas id="cy"></canvas></div>
          </div>
          <div class="card wide u-hover">
            <div class="row" style="justify-content:space-between;margin-bottom:12px">
              <div>
                <h3>Senior AI leaders</h3>
                <p class="sub" style="margin:0">10+ years in AI-related roles</p>
              </div>
              <a class="btn sm" data-go='{"ai":1,"band":"10+"}' href="javascript:void 0">View all</a>
            </div>
            <div class="people u-stagger">
              ${lead.rows.map(personCard).join('') || '<p class="empty">No senior AI profiles match</p>'}
            </div>
          </div>
        </section>`;

      /* Count-up KPIs */
      $$('.kpi [data-count]').forEach(el => {
        const t = Number(el.dataset.count);
        const suffix = el.dataset.suffix || '';
        if (!isFinite(t)) return;
        const isFloat = !Number.isInteger(t);
        countUp(el, t, 800);
        if (suffix) setTimeout(() => { el.textContent = t.toLocaleString() + suffix; }, 850);
      });

      /* Charts */
      chart('cb', 'doughnut', BANDS.map(b => b + ' yrs'), [{ data: BANDS.map(b => bm[b] || 0), colors: BANDS.map(b => BC[b]) }]);
      chart('ca', 'bar', BANDS.map(b => b + ' yrs'), [{ data: BANDS.map(b => am[b] || 0), colors: BANDS.map(b => BC[b]) }]);
      chart('cc', 'bar', cos.map(c => c.company), [['10+', 'b10'], ['8-10', 'b8'], ['6-8', 'b6'], ['5-6', 'b5'], ['<5', 'b0']].map(([l, key]) => ({ label: l + ' yrs', data: cos.map(c => c[key]), color: BC[l] })), { h: true, stacked: true });
      chart('cd', 'bar', s.domains.map(d => d.domain), [{ data: s.domains.map(d => d.n), color: '#2563eb' }], { h: true });
      chart('cy', 'line', s.years.map(y => y.y), [{ label: 'Connections', data: s.years.map(y => y.n) }]);

      /* Event handlers */
      const faBtn = $('#fa'), fpBtn = $('#fp'), refBtn = $('#u-refresh-btn');
      if (faBtn) faBtn.onclick = () => { ai = ai ? 0 : 1; draw(); };
      if (fpBtn) fpBtn.onclick = () => { prod = prod ? 0 : 1; draw(); };
      if (refBtn) refBtn.onclick = () => {
        refBtn.classList.add('spinning');
        draw(true).finally(() => setTimeout(() => refBtn.classList.remove('spinning'), 400));
      };

      /* Freshness ticker */
      clearInterval(window._freshTimer);
      window._freshTimer = setInterval(() => {
        const el = $('#u-freshness');
        if (el && lastUpdated) el.textContent = freshnessText(lastUpdated);
        else clearInterval(window._freshTimer);
      }, 15000);

    } catch (e) {
      view().innerHTML = errorState('Could not load dashboard', e.message || 'Please try again.', () => draw());
    } finally {
      if (!silent) progressDone();
    }
  };

  await draw();
}

/* ================================================================
   DIRECTORY (People / Shortlist / Company team members)
   ================================================================ */
async function directory({ starred = 0, company = '', head = '', title = 'People' } = {}) {
  const S = { page: 1, q: '', band: '', domain: '', ai: 0, product: 0, has_email: 0, since: '', sort: 'yoe', ...PRE };
  PRE = {};
  let V = localStorage.pv || 'cards';

  /* Initial skeleton */
  view().innerHTML = `${head}
    <div class="hero u-stagger">
      <div>
        <h1>${company ? 'Team members' : title}</h1>
        <p class="sub" id="cnt">Loading…</p>
      </div>
      <div class="u-hero-controls">
        <div class="seg">
          <button data-v="cards" aria-label="Card view">${I.grid}</button>
          <button data-v="table" aria-label="Table view">${I.list}</button>
        </div>
        <button class="btn" id="exp">${I.download}Export CSV</button>
      </div>
    </div>
    <div class="u-filters">
      <input id="q" type="search" placeholder="Filter by name, company, role…" value="${esc(S.q)}">
    </div>
    <div id="list">${skelList()}</div>
    <div id="pager"></div>`;

  const meta = await api('/meta');
  const B = ['', ...BANDS];

  /* Re-render filters with full options */
  const filtersEl = $('.u-filters');
  if (filtersEl) {
    filtersEl.innerHTML = `
      <input id="q" type="search" placeholder="Filter by name, company, role…" value="${esc(S.q)}">
      <select id="b" aria-label="Experience">
        ${B.map(b => `<option value="${esc(b)}" ${S.band === b ? 'selected' : ''}>${b ? b + ' yrs' : 'All experience'}</option>`).join('')}
      </select>
      <select id="d" aria-label="Domain">
        <option value="">All domains</option>
        ${meta.domains.map(d => `<option ${S.domain === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
      </select>
      <select id="s" aria-label="Sort">
        ${[['yoe', 'Most experienced'], ['recent', 'Recently connected'], ['name', 'Name A–Z'], ['company', 'Company A–Z']].map(([v, l]) => `<option value="${v}" ${S.sort === v ? 'selected' : ''}>${l}</option>`).join('')}
      </select>
      <button class="chip ${S.ai ? 'on' : ''}" id="ai">AI only</button>
      <button class="chip ${S.product ? 'on' : ''}" id="pr">Product</button>
      <button class="chip ${S.has_email ? 'on' : ''}" id="em">Has email</button>
      <select id="sn" aria-label="Connected since">
        <option value="">Any time</option>
        ${[2025, 2024, 2022, 2020].map(y => `<option value="${y}" ${S.since == y ? 'selected' : ''}>Since ${y}</option>`).join('')}
      </select>`;
  }

  const qs = () => new URLSearchParams({ ...S, starred: starred ? 1 : '', company }).toString();
  const segs = () => $$('.seg button').forEach(b => b.classList.toggle('on', b.dataset.v === V));

  const load = async () => {
    const listEl = $('#list');
    if (!listEl) return;
    listEl.innerHTML = V === 'table'
      ? `<div class="card tbl"><div class="scroll"><table><tbody>${Array.from({length:5}, () => `<tr><td colspan="5"><div class="u-skel" style="height:44px"></div></td></tr>`).join('')}</tbody></table></div></div>`
      : skelList();

    try {
      const d = await api('/people?' + qs());
      segs();
      const cntEl = $('#cnt');
      if (cntEl) cntEl.textContent = `${d.total.toLocaleString()} ${d.total === 1 ? 'person' : 'people'}`;

      if (!d.rows.length) {
        listEl.innerHTML = `<div class="u-empty">
          <div class="u-empty-icon">${starred ? '⭐' : '🔍'}</div>
          <h3>${starred ? 'No shortlisted people yet' : 'No matches found'}</h3>
          <p>${starred ? 'Star profiles on the People page to add them to your shortlist.' : 'Try adjusting or clearing your filters.'}</p>
        </div>`;
      } else if (V === 'table') {
        listEl.innerHTML = `<div class="card tbl"><div class="scroll"><table>
          <thead><tr><th>Name</th><th>Role</th><th>Company</th><th>Experience</th><th></th></tr></thead>
          <tbody class="u-stagger">${d.rows.map(personRow).join('')}</tbody>
        </table></div></div>`;
      } else {
        listEl.innerHTML = `<div class="people u-stagger">${d.rows.map(personCard).join('')}</div>`;
      }

      /* Enhanced pagination */
      const pagerEl = $('#pager');
      if (pagerEl) {
        if (d.pages <= 1) {
          pagerEl.innerHTML = '';
        } else {
          const cur = S.page, total = d.pages;
          const show = new Set([1, total, cur]);
          if (cur > 2) show.add(cur - 1);
          if (cur < total - 1) show.add(cur + 1);
          if (cur > 3) show.add(2);
          if (cur < total - 2) show.add(total - 1);
          const sorted = [...show].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
          const range = [];
          let last = 0;
          for (const n of sorted) {
            if (last && n - last > 1) range.push('...');
            range.push(n);
            last = n;
          }
          pagerEl.innerHTML = `<div class="u-pager">
            <button class="btn" id="pv" ${cur <= 1 ? 'disabled' : ''}>← Previous</button>
            <div class="u-pager-nums">
              ${range.map(n => n === '...'
                ? `<span class="u-pager-dots">…</span>`
                : `<button class="u-page-btn ${n === cur ? 'on' : ''}" data-page="${n}">${n}</button>`
              ).join('')}
            </div>
            <button class="btn" id="nx" ${cur >= total ? 'disabled' : ''}>Next →</button>
          </div>`;
          $('#pv')?.addEventListener('click', () => { if (S.page > 1) { S.page--; load(); scrollTo({ top: 0, behavior: 'smooth' }); } });
          $('#nx')?.addEventListener('click', () => { if (S.page < total) { S.page++; load(); scrollTo({ top: 0, behavior: 'smooth' }); } });
          pagerEl.querySelectorAll('.u-page-btn').forEach(b => {
            b.onclick = () => { const p = +b.dataset.page; if (p !== S.page) { S.page = p; load(); scrollTo({ top: 0, behavior: 'smooth' }); } };
          });
        }
      }
    } catch (e) {
      listEl.innerHTML = errorState('Could not load people', e.message || 'Please try again.', load);
    }
  };

  /* Wire events */
  let t;
  const qEl = $('#q');
  if (qEl) qEl.oninput = e => { clearTimeout(t); t = setTimeout(() => { S.q = e.target.value; S.page = 1; load(); }, 300); };

  [['b', 'band'], ['d', 'domain'], ['s', 'sort'], ['sn', 'since']].forEach(([id, k]) => {
    const el = $('#' + id);
    if (el) el.onchange = e => { S[k] = e.target.value; S.page = 1; load(); };
  });
  [['ai', 'ai'], ['pr', 'product'], ['em', 'has_email']].forEach(([id, k]) => {
    const el = $('#' + id);
    if (el) el.onclick = e => {
      S[k] = S[k] ? 0 : 1;
      e.currentTarget.classList.toggle('on');
      S.page = 1;
      load();
    };
  });
  $$('.seg button').forEach(b => b.onclick = () => { V = localStorage.pv = b.dataset.v; load(); });
  const expBtn = $('#exp');
  if (expBtn) expBtn.onclick = () => location.href = '/api/export.csv?' + qs();

  view().reload = load;
  await load();
}

/* ================================================================
   COMPANIES (enhanced)
   ================================================================ */
async function companies() {
  let q = '', prod = 0;
  PRE = {};
  view().innerHTML = `
    <div class="hero u-stagger">
      <div>
        <h1>Companies</h1>
        <p class="sub">Headcount and seniority mix per company</p>
      </div>
    </div>
    <div class="u-filters">
      <input id="q" type="search" placeholder="Search companies…">
      <button class="chip" id="pr">Product companies</button>
    </div>
    <div id="list">${skelCos()}</div>`;

  const load = async () => {
    const listEl = $('#list');
    if (!listEl) return;
    listEl.innerHTML = skelCos();
    try {
      const rows = await api(`/companies?limit=120&product=${prod}&q=${encodeURIComponent(q)}`);
      listEl.innerHTML = rows.length ? `<div class="cos u-stagger">${rows.map(c => `
        <a class="co-card" href="#/company/${encodeURIComponent(c.company)}">
          <div class="row" style="justify-content:space-between;flex-wrap:nowrap">
            <b>${esc(c.company)}</b>
            ${c.product ? '<span class="tag p">Product</span>' : ''}
          </div>
          <div class="sub">${c.n} people · ${c.ai} in AI · avg ${c.avg_yoe} yrs*</div>
          <div class="bar">
            ${[['b10', '10+'], ['b8', '8-10'], ['b6', '6-8'], ['b5', '5-6'], ['b0', '<5']].map(([k, b]) => `<i style="width:${c[k] / c.n * 100}%;background:${BC[b]}"></i>`).join('')}
          </div>
          <div class="tags">
            ${[['b10', '10+'], ['b8', '8-10'], ['b6', '6-8'], ['b5', '5-6']].map(([k, b]) => `<span class="tag"><i class="dot" style="background:${BC[b]}"></i>${b}: ${c[k]}</span>`).join('')}
          </div>
          <div class="sub">${esc(c.domain)}</div>
        </a>
      `).join('')}</div>` : `<div class="u-empty">
        <div class="u-empty-icon">🏢</div>
        <h3>No companies found</h3>
        <p>Try a different search term or clear the filters.</p>
      </div>`;
    } catch (e) {
      listEl.innerHTML = errorState('Could not load companies', e.message || 'Please try again.', load);
    }
  };

  let t;
  const qEl = $('#q');
  if (qEl) qEl.oninput = e => { clearTimeout(t); t = setTimeout(() => { q = e.target.value; load(); }, 300); };
  const prBtn = $('#pr');
  if (prBtn) prBtn.onclick = e => { prod = prod ? 0 : 1; e.currentTarget.classList.toggle('on'); load(); };
  await load();
}

/* ================================================================
   COMPANY PAGE
   ================================================================ */
async function companyPage(name) {
  try {
    const s = (await api('/stats?company=' + encodeURIComponent(name))).kpi;
    const li = 'https://www.linkedin.com/search/results/people/?keywords=' + encodeURIComponent(name);
    const head = `
      <a class="sub" href="#/companies">← All companies</a>
      <div class="hero u-stagger" style="margin-top:8px">
        <div>
          <h1>${esc(name)}</h1>
          <p class="sub">${s.total} connections · ${s.senior} senior (10+ yrs) · ${s.ai} in AI · avg ${s.avg_yoe} yrs*</p>
        </div>
        <a class="btn pri" href="${li}" target="_blank" rel="noopener noreferrer">${I.link}Find more on LinkedIn</a>
      </div>`;
    await directory({ company: name, head });
  } catch (e) {
    view().innerHTML = errorState('Could not load company', e.message || 'Please try again.', () => companyPage(name));
  }
}

/* ================================================================
   IMPORT PAGE
   ================================================================ */
/* ================================================================
   IMPORT PAGE
   ================================================================ */
/* ================================================================
   IMPORT PAGE (with built-in delete-data modal — 100% self-contained)
   ================================================================ */
function importPage() {
  view().innerHTML = `
    <div class="hero u-stagger">
      <div>
        <h1>Import connections</h1>
        <p class="sub">Replaces current data. Your shortlist is preserved.</p>
      </div>
    </div>
    <label class="drop" id="drop">
      ${I.upload}
      <div><b>Drop Connections.csv here, or click to browse</b></div>
      <p class="sub">Optional: add a <b>YOE</b> column for exact experience instead of title-based estimates.</p>
      <input id="f" type="file" accept=".csv" hidden>
    </label>
    <div class="card" style="margin-top:16px">
      <h3>How to get your file</h3>
      <p class="sub" style="margin:6px 0 0">LinkedIn → Settings &amp; Privacy → Data privacy → Get a copy of your data → Connections. Download, unzip, and upload <b>Connections.csv</b>.</p>
    </div>

    <div class="card" style="margin-top:20px;border-color:rgba(239,68,68,.45);background:rgba(239,68,68,.04)">
      <h3 style="color:#ef4444;display:flex;align-items:center;gap:8px;margin-bottom:6px">⚠️ Danger zone</h3>
      <p class="sub" style="margin:0 0 12px">Permanently remove all imported connections from the database AND clear your profile, drafts, resume link, and sent history from this browser. This cannot be undone.</p>
      <button class="btn" id="deleteAllDataBtn" type="button" style="border-color:rgba(239,68,68,.55);color:#ef4444;background:transparent;font-weight:700">
        🗑️ Delete all my data
      </button>
    </div>`;

  /* ---------- Existing CSV import handler ---------- */
  const run = file => {
    const r = new FileReader();
    r.onload = async () => {
      let t = r.result;
      const i = t.indexOf('First Name');
      if (i > 0) t = t.slice(i);
      const rows = Papa.parse(t, { header: true, skipEmptyLines: true }).data.map(o => ({
        name: `${o['First Name'] || ''} ${o['Last Name'] || ''}`.trim(),
        url: o['URL'],
        email: o['Email Address'],
        company: o['Company'],
        position: o['Position'],
        connected: o['Connected On'],
        yoe: o['YOE'] || o['Experience']
      }));
      try {
        toast('Importing…');
        const j = await api('/import', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rows }) });
        toast(`Imported ${j.imported.toLocaleString()} connections`, 'success');
        location.hash = '#/';
      } catch (e) { toast(e.message, 'error'); }
    };
    r.readAsText(file);
  };

  const f = $('#f'), drop = $('#drop');
  if (f) f.onchange = e => e.target.files[0] && run(e.target.files[0]);
  if (drop) ['dragover', 'dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => {
    e.preventDefault();
    drop.classList.toggle('over', ev === 'dragover');
    if (ev === 'drop' && e.dataTransfer.files[0]) run(e.dataTransfer.files[0]);
  }));

  /* ================================================================
     DELETE ALL DATA — fully inline, no external function
     ================================================================ */
  const delBtn = document.getElementById('deleteAllDataBtn');
  if (delBtn) {
    delBtn.addEventListener('click', function () {
      /* Remove any leftover modal from a previous click */
      const old = document.getElementById('deleteModal');
      if (old) old.remove();

      /* Build the modal */
      const modal = document.createElement('div');
      modal.id = 'deleteModal';
      modal.style.cssText =
        'position:fixed;inset:0;z-index:99999;' +
        'background:rgba(2,6,23,0.75);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);' +
        'display:grid;place-items:center;padding:16px;';

      modal.innerHTML =
        '<div style="width:min(460px,100%);background:#0f172a;border:1px solid #1e293b;border-radius:16px;padding:24px;' +
        'box-shadow:0 30px 80px rgba(0,0,0,0.55);color:#e2e8f0;font-family:Inter,system-ui,sans-serif;">' +

          '<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px;">' +
            '<span style="font-size:24px;">⚠️</span>' +
            '<h2 style="margin:0;font-size:18px;font-weight:800;color:#f1f5f9;">Delete all data?</h2>' +
          '</div>' +

          '<p style="margin:0 0 12px;color:#94a3b8;font-size:13.5px;line-height:1.55;">This will permanently remove:</p>' +
          '<ul style="margin:0 0 16px;padding-left:20px;color:#94a3b8;font-size:13px;line-height:1.8;">' +
            '<li>All imported connections from the database</li>' +
            '<li>Your shortlist (starred people)</li>' +
            '<li>Profile data (name, target, email, phone, company, experience)</li>' +
            '<li>Voice-agent drafts, sent history, resume link, saved settings</li>' +
          '</ul>' +

          '<p style="margin:0 0 8px;font-size:13px;color:#cbd5e1;">Type <b style="color:#ef4444;letter-spacing:.05em;">DELETE</b> to confirm:</p>' +
          '<input id="deleteConfirmInput" type="text" autocomplete="off" placeholder="Type DELETE to confirm" ' +
          'style="width:100%;box-sizing:border-box;background:#1e293b;border:1px solid #334155;border-radius:8px;' +
          'padding:10px 12px;font:inherit;font-size:14px;color:#e2e8f0;outline:0;margin-bottom:16px;">' +

          '<div style="display:flex;gap:8px;justify-content:flex-end;">' +
            '<button id="deleteCancelBtn" type="button" style="padding:9px 16px;border-radius:8px;border:1px solid #334155;' +
            'background:#1e293b;color:#cbd5e1;font:inherit;font-weight:600;cursor:pointer;">Cancel</button>' +
            '<button id="deleteConfirmBtn" type="button" disabled style="padding:9px 18px;border-radius:8px;border:0;' +
            'background:#ef4444;color:#fff;font:inherit;font-weight:700;cursor:pointer;opacity:.5;">Delete everything</button>' +
          '</div>' +

        '</div>';

      document.body.appendChild(modal);

      const input      = modal.querySelector('#deleteConfirmInput');
      const confirmBtn = modal.querySelector('#deleteConfirmBtn');
      const cancelBtn  = modal.querySelector('#deleteCancelBtn');

      /* Enable confirm button only when exact "DELETE" is typed */
      input.addEventListener('input', function () {
        const ok = input.value === 'DELETE';
        confirmBtn.disabled = !ok;
        confirmBtn.style.opacity = ok ? '1' : '.5';
        confirmBtn.style.cursor = ok ? 'pointer' : 'not-allowed';
      });

      input.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' && !confirmBtn.disabled) confirmBtn.click();
        if (ev.key === 'Escape') modal.remove();
      });

      cancelBtn.addEventListener('click', function () { modal.remove(); });

      confirmBtn.addEventListener('click', async function () {
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Deleting…';
        try {
          /* 1) Delete from DB */
          const r = await api('/data', { method: 'DELETE' });

          /* 2) Wipe localStorage: ref_* + pv */
          Object.keys(localStorage)
            .filter(function (k) { return k.startsWith('ref_') || k === 'pv'; })
            .forEach(function (k) { localStorage.removeItem(k); });

          /* 3) Close modal + toast */
          modal.remove();
          const n = Number(r.deleted || 0);
          if (typeof toast === 'function') {
            toast('Deleted ' + n.toLocaleString() + ' connection' + (n === 1 ? '' : 's') + ' and cleared all local data', 'success');
          }

          /* 4) Go home + reload so everything starts clean */
          setTimeout(function () {
            location.hash = '#/';
            location.reload();
          }, 1200);
        } catch (e) {
          if (typeof toast === 'function') toast(e.message || 'Could not delete data', 'error');
          confirmBtn.disabled = false;
          confirmBtn.textContent = 'Delete everything';
        }
      });

      setTimeout(function () { input.focus(); }, 60);

      /* Backdrop click + ESC close */
      modal.addEventListener('click', function (ev) { if (ev.target === modal) modal.remove(); });
      modal.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') modal.remove(); });
    });
  }
}

/* ================================================================
   EVENTS & ROUTER
   ================================================================ */
document.addEventListener('click', async e => {
  const st = e.target.closest('[data-star]');
  const cp = e.target.closest('[data-copy]');
  const g = e.target.closest('[data-go]');

  if (st) {
    try {
      const r = await api(`/people/${st.dataset.star}/star`, { method: 'POST' });
      st.classList.toggle('on', r.starred);
      toast(r.starred ? 'Added to shortlist' : 'Removed from shortlist', 'success');
      if (!r.starred && location.hash === '#/shortlist') view().reload?.();
    } catch (x) { toast(x.message, 'error'); }
  }
  if (cp) {
    try { await navigator.clipboard.writeText(cp.dataset.copy); toast('Profile link copied', 'success'); }
    catch { toast('Copy failed', 'error'); }
  }
  if (g) { e.preventDefault(); go(JSON.parse(g.dataset.go), '#/people'); }
});

/* Global search */
const gsInput = $('#gs');
if (gsInput) gsInput.onkeydown = e => {
  if (e.key === 'Enter') {
    go({ q: e.target.value }, '#/people');
    e.target.blur();
  }
};

/* Keyboard shortcuts */
document.addEventListener('keydown', e => {
  const active = document.activeElement;
  const inInput = active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName);
  if (e.key === '/' && !inInput) {
    const el = $('#gs');
    if (el) { e.preventDefault(); el.focus(); el.select(); }
  } else if (e.key === 'Escape' && active === gsInput) {
    gsInput.blur();
  }
});

/* ================================================================
   ROUTER
   ================================================================ */
const pages = {
  '': dashboard,
  people: () => directory(),
  shortlist: () => directory({ starred: 1, title: 'Shortlist' }),
  companies,
  import: importPage,
  company: companyPage
};
const TITLES = { '': 'Dashboard', people: 'People', companies: 'Companies', shortlist: 'Shortlist', import: 'Import', company: 'Company' };

async function route() {
  const [, pg = '', arg = ''] = location.hash.slice(1).split('/');
  const key = pages[pg] ? pg : '';
  const f = pages[key];

  /* Clear any freshness timer from previous page */
  clearInterval(window._freshTimer);

  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === (key === 'company' ? 'companies' : key)));
  document.title = `${TITLES[key]} · Networking Intelligence`;
  scrollTo({ top: 0, behavior: 'instant' });
  progressStart();

  try {
    await f(decodeURIComponent(arg));
  } catch (e) {
    view().innerHTML = errorState(
      'Something went wrong',
      `${e.message}\nIs Postgres running and schema.sql applied?`,
      route
    );
  } finally {
    progressDone();
  }
}

addEventListener('hashchange', route);
route();

/* ================================================================
   DELETE-ALL-DATA MODAL — attached to window so scope can never break
   ================================================================ */
window.openDeleteModal = function openDeleteModal() {
  document.getElementById('deleteModal')?.remove();

  const modal = document.createElement('div');
  modal.id = 'deleteModal';
  modal.style.cssText = `
    position: fixed; inset: 0; z-index: 99999;
    background: rgba(2, 6, 23, 0.75);
    backdrop-filter: blur(6px);
    -webkit-backdrop-filter: blur(6px);
    display: grid; place-items: center;
    padding: 16px;
  `;
  modal.innerHTML = `
    <div style="
      width: min(460px, 100%);
      background: var(--surface, #0f172a);
      border: 1px solid var(--line, #1e293b);
      border-radius: 16px;
      padding: 24px;
      box-shadow: 0 30px 80px rgba(0,0,0,0.55);
      color: var(--tx, #e2e8f0);
      font-family: inherit;
    ">
      <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 12px;">
        <span style="font-size: 24px;">⚠️</span>
        <h2 style="margin: 0; font-size: 18px; font-weight: 800;">Delete all data?</h2>
      </div>
      <p style="margin: 0 0 12px; color: var(--mut, #94a3b8); font-size: 13.5px; line-height: 1.55;">
        This will permanently remove:
      </p>
      <ul style="margin: 0 0 16px; padding-left: 20px; color: var(--mut, #94a3b8); font-size: 13px; line-height: 1.8;">
        <li>All imported connections from the database</li>
        <li>Your shortlist (starred people)</li>
        <li>Profile data (name, target, email, phone, company, experience)</li>
        <li>Voice-agent drafts, sent history, resume link, saved settings</li>
      </ul>
      <p style="margin: 0 0 8px; font-size: 13px;">
        Type <b style="color: #ef4444; letter-spacing: .05em;">DELETE</b> to confirm:
      </p>
      <input id="deleteConfirmInput" type="text" autocomplete="off" autocapitalize="characters"
        style="
          width: 100%;
          box-sizing: border-box;
          background: var(--soft, #1e293b);
          border: 1px solid var(--line, #1e293b);
          border-radius: 8px;
          padding: 10px 12px;
          font: inherit;
          color: var(--tx, #e2e8f0);
          outline: 0;
          margin-bottom: 16px;
        "
        placeholder="Type DELETE to confirm">
      <div style="display: flex; gap: 8px; justify-content: flex-end;">
        <button class="btn" id="deleteCancelBtn" type="button">Cancel</button>
        <button class="btn" id="deleteConfirmBtn" type="button" disabled
          style="background: #ef4444; border-color: #ef4444; color: #fff; font-weight: 700;">
          Delete everything
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const input      = modal.querySelector('#deleteConfirmInput');
  const confirmBtn = modal.querySelector('#deleteConfirmBtn');
  const cancelBtn  = modal.querySelector('#deleteCancelBtn');

  input.oninput = () => { confirmBtn.disabled = input.value !== 'DELETE'; };

  input.onkeydown = (e) => {
    if (e.key === 'Enter' && !confirmBtn.disabled) confirmBtn.click();
    if (e.key === 'Escape') modal.remove();
  };

  cancelBtn.onclick = () => modal.remove();

  confirmBtn.onclick = async () => {
    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Deleting…';
    try {
      const r = await api('/data', { method: 'DELETE' });

      Object.keys(localStorage)
        .filter(k => k.startsWith('ref_') || k === 'pv')
        .forEach(k => localStorage.removeItem(k));

      modal.remove();
      const n = Number(r.deleted || 0);
      if (typeof toast === 'function') {
        toast(`Deleted ${n.toLocaleString()} connection${n === 1 ? '' : 's'} and cleared all local data`, 'success');
      }

      setTimeout(() => {
        location.hash = '#/';
        location.reload();
      }, 1200);
    } catch (e) {
      if (typeof toast === 'function') toast(e.message || 'Could not delete data', 'error');
      confirmBtn.disabled = false;
      confirmBtn.textContent = 'Delete everything';
    }
  };

  setTimeout(() => input.focus(), 60);
  modal.addEventListener('click', (ev) => { if (ev.target === modal) modal.remove(); });
  modal.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') modal.remove(); });
};

/* expose as a named function too, for safety */
window.openDeleteModal = window.openDeleteModal;
console.log('[app] openDeleteModal registered:', typeof window.openDeleteModal);