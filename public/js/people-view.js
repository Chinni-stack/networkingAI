// // js/people-view.js — Production People dashboard
// // Load AFTER app.js, BEFORE ai-features.js
// // Replaces the People page with a full-featured, responsive, real-time dashboard.
// (() => {
//   "use strict";

//   /* ============================================================
//      STYLES — premium, responsive, animated
//      ============================================================ */
//   document.head.insertAdjacentHTML('beforeend', `<style>
//     /* ---------- Hero ---------- */
//     .pv-hero { margin-bottom: 14px; }
//     .pv-hero-actions { display: flex; gap: 8px; align-items: center; }
//     .pv-hero h1 { letter-spacing: -.02em; }

//     /* ---------- Buttons (shared) ---------- */
//     .pv-btn {
//       display: inline-flex; align-items: center; gap: 6px;
//       padding: 7px 14px; border-radius: 999px;
//       border: 1px solid var(--line); background: var(--surface);
//       color: var(--tx); font: inherit; font-weight: 600; font-size: 13px;
//       cursor: pointer; transition: all .18s ease; white-space: nowrap;
//     }
//     .pv-btn:hover:not(:disabled) {
//       border-color: var(--pri); color: var(--pri);
//       transform: translateY(-1px);
//       box-shadow: 0 4px 12px -6px color-mix(in srgb, var(--pri) 60%, transparent);
//     }
//     .pv-btn:disabled { opacity: .45; cursor: not-allowed; }
//     .pv-btn-pri {
//       background: linear-gradient(135deg, var(--pri), var(--acc));
//       border-color: transparent; color: #fff;
//     }
//     .pv-btn-pri:hover:not(:disabled) { filter: brightness(1.1); color: #fff; }
//     .pv-btn-ghost { background: transparent; }
//     .pv-btn-sm { padding: 5px 11px; font-size: 12.5px; }
//     .pv-btn-xs { padding: 4px 8px; font-size: 12px; border-radius: 8px; }

//     /* ---------- Stats bar ---------- */
//     .pv-stats {
//       display: grid;
//       grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
//       gap: 10px; margin-bottom: 14px;
//     }
//     .pv-stat {
//       background: var(--surface); border-radius: 10px;
//       padding: 12px 14px; border: 1px solid var(--line);
//       position: relative; overflow: hidden;
//       transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;
//     }
//     .pv-stat::before {
//       content: ''; position: absolute; left: 0; top: 0; bottom: 0; width: 3px;
//       background: var(--pri);
//     }
//     .pv-stat:hover {
//       transform: translateY(-2px);
//       border-color: var(--pri);
//       box-shadow: 0 6px 18px -8px color-mix(in srgb, var(--pri) 50%, transparent);
//     }
//     .pv-stat-label {
//       display: block; font-size: 11.5px; font-weight: 600;
//       color: var(--mut); text-transform: uppercase; letter-spacing: .04em;
//       margin-bottom: 4px;
//     }
//     .pv-stat-value {
//       display: block; font-size: clamp(18px, 2.5vw, 24px);
//       font-weight: 700; letter-spacing: -.02em; color: var(--tx);
//       font-variant-numeric: tabular-nums;
//     }
//     .pv-c-cyan { color: #38bdf8; }
//     .pv-c-green { color: #22c55e; }
//     .pv-c-gold { color: #eab308; }
//     .pv-stat:nth-child(2)::before { background: #38bdf8; }
//     .pv-stat:nth-child(3)::before { background: #22c55e; }
//     .pv-stat:nth-child(4)::before { background: #eab308; }

//     /* ---------- Filters ---------- */
//     .pv-filters {
//       background: var(--surface); border: 1px solid var(--line);
//       border-radius: 12px; padding: 14px;
//       margin-bottom: 12px;
//       display: grid; gap: 10px;
//     }
//     .pv-search-wrap {
//       position: relative; display: flex; align-items: center;
//     }
//     .pv-search-icon {
//       position: absolute; left: 12px; color: var(--mut); pointer-events: none;
//     }
//     .pv-search-wrap input {
//       width: 100%; padding: 10px 40px 10px 36px;
//       border: 1px solid var(--line); border-radius: 10px;
//       background: var(--surface); color: var(--tx);
//       font: inherit; outline: 0;
//       transition: border-color .18s ease, box-shadow .18s ease;
//     }
//     .pv-search-wrap input:focus {
//       border-color: var(--pri);
//       box-shadow: 0 0 0 3px color-mix(in srgb, var(--pri) 22%, transparent);
//     }
//     .pv-search-clear {
//       position: absolute; right: 8px;
//       width: 26px; height: 26px; border-radius: 50%;
//       border: 0; background: var(--soft); color: var(--mut);
//       cursor: pointer; display: grid; place-items: center;
//       transition: all .15s ease;
//     }
//     .pv-search-clear:hover { background: var(--red); color: #fff; }

//     .pv-selects {
//       display: flex; gap: 8px; flex-wrap: wrap;
//     }
//     .pv-selects select {
//       flex: 1 1 140px; min-width: 0;
//       padding: 8px 12px; border-radius: 9px;
//       border: 1px solid var(--line); background: var(--surface);
//       color: var(--tx); font: inherit; font-size: 13px; cursor: pointer;
//       transition: border-color .18s ease, box-shadow .18s ease;
//     }
//     .pv-selects select:focus {
//       outline: 0; border-color: var(--pri);
//       box-shadow: 0 0 0 3px color-mix(in srgb, var(--pri) 22%, transparent);
//     }

//     .pv-chips { display: flex; gap: 6px; flex-wrap: wrap; }
//     .pv-chip {
//       display: inline-flex; align-items: center; gap: 6px;
//       padding: 6px 12px; border-radius: 999px;
//       border: 1px solid var(--line); background: var(--surface);
//       color: var(--mut); font: inherit; font-size: 12.5px; font-weight: 600;
//       cursor: pointer; transition: all .18s ease;
//     }
//     .pv-chip:hover { color: var(--tx); border-color: var(--mut); }
//     .pv-chip.on {
//       background: color-mix(in srgb, var(--pri) 16%, transparent);
//       border-color: var(--pri); color: var(--pri);
//       box-shadow: 0 0 0 1px color-mix(in srgb, var(--pri) 25%, transparent);
//     }
//     .pv-chip-dot {
//       width: 7px; height: 7px; border-radius: 50%; flex: none;
//       box-shadow: 0 0 0 2px color-mix(in srgb, currentColor 20%, transparent);
//     }

//     .pv-view-toggle {
//       display: inline-flex; border: 1px solid var(--line);
//       border-radius: 999px; overflow: hidden;
//       background: var(--surface); padding: 3px; gap: 2px;
//       align-self: flex-start;
//     }
//     .pv-view-btn {
//       width: 32px; height: 30px; border: 0; background: transparent;
//       color: var(--mut); cursor: pointer; border-radius: 999px;
//       display: grid; place-items: center;
//       transition: all .18s ease;
//     }
//     .pv-view-btn:hover { color: var(--tx); }
//     .pv-view-btn.on {
//       background: var(--pri); color: #fff;
//       box-shadow: 0 2px 6px -2px color-mix(in srgb, var(--pri) 60%, transparent);
//     }

//     /* ---------- Active filters ---------- */
//     .pv-active-filters {
//       display: flex; gap: 6px; flex-wrap: wrap; align-items: center;
//       margin-bottom: 12px; font-size: 12.5px;
//     }
//     .pv-active-chip {
//       display: inline-flex; align-items: center; gap: 6px;
//       padding: 4px 6px 4px 12px;
//       background: var(--soft); border-radius: 999px;
//       border: 1px solid var(--line);
//     }
//     .pv-active-chip button {
//       width: 18px; height: 18px; border-radius: 50%;
//       border: 0; background: transparent; color: var(--mut);
//       cursor: pointer; display: grid; place-items: center;
//       font-size: 12px; transition: all .15s ease;
//     }
//     .pv-active-chip button:hover { background: var(--red); color: #fff; }
//     .pv-clear-all {
//       border: 0; background: transparent; color: var(--pri);
//       font: inherit; font-weight: 600; cursor: pointer;
//       padding: 4px 10px; border-radius: 999px;
//       transition: background .15s ease;
//     }
//     .pv-clear-all:hover { background: var(--hover); }

//     /* ---------- People Grid ---------- */
//     .pv-grid {
//       display: grid;
//       grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
//       gap: 12px;
//     }
//     .pv-card {
//       animation: pv-fade-in .35s cubic-bezier(.2,.7,.3,1) both;
//       display: flex; flex-direction: column; gap: 10px;
//       padding: 14px;
//       will-change: transform;
//     }
//     .pv-card:nth-child(1) { animation-delay: 0s; }
//     .pv-card:nth-child(2) { animation-delay: .04s; }
//     .pv-card:nth-child(3) { animation-delay: .08s; }
//     .pv-card:nth-child(4) { animation-delay: .12s; }
//     .pv-card:nth-child(5) { animation-delay: .16s; }
//     .pv-card:nth-child(6) { animation-delay: .20s; }
//     .pv-card:nth-child(7) { animation-delay: .24s; }
//     .pv-card:nth-child(8) { animation-delay: .28s; }
//     @keyframes pv-fade-in {
//       from { opacity: 0; transform: translateY(10px); }
//       to { opacity: 1; transform: none; }
//     }
//     .pv-card:hover {
//       box-shadow: 0 0 0 1px var(--pri),
//                   0 8px 20px -8px color-mix(in srgb, var(--pri) 40%, transparent);
//     }

//     .pv-card-top {
//       display: flex; gap: 10px; align-items: center;
//     }
//     .pv-avatar {
//       width: 42px; height: 42px; border-radius: 50%; flex: none;
//       display: grid; place-items: center;
//       font-weight: 700; font-size: 14px; color: #fff;
//       background: linear-gradient(135deg,
//         hsl(var(--hue, 210) 75% 55%),
//         hsl(calc(var(--hue, 210) + 30) 70% 42%));
//       box-shadow: 0 2px 8px -2px rgba(0,0,0,.3);
//       letter-spacing: -.02em;
//     }
//     .pv-avatar-sm { width: 34px; height: 34px; font-size: 12px; }

//     .pv-card-info { flex: 1; min-width: 0; }
//     .pv-card-name {
//       display: block; font-weight: 700; font-size: 14.5px;
//       color: var(--tx); white-space: nowrap; overflow: hidden;
//       text-overflow: ellipsis;
//     }
//     .pv-card-role {
//       display: block; color: var(--mut); font-size: 12.5px;
//       white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
//       margin-top: 1px;
//     }

//     .pv-star {
//       width: 32px; height: 32px; border-radius: 50%;
//       border: 0; background: transparent;
//       color: var(--mut); cursor: pointer; flex: none;
//       display: grid; place-items: center;
//       transition: all .18s ease;
//     }
//     .pv-star:hover { background: var(--soft); color: var(--gold); }
//     .pv-star.on { color: var(--gold); }
//     .pv-star.on svg { filter: drop-shadow(0 0 4px color-mix(in srgb, var(--gold) 60%, transparent)); }

//     .pv-card-co {
//       font-size: 13px; color: var(--pri); font-weight: 600;
//       white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
//     }

//     .pv-card-tags {
//       display: flex; gap: 5px; flex-wrap: wrap;
//     }
//     .pv-card-tags .tag {
//       padding: 2px 9px; border-radius: 999px;
//       background: var(--soft); color: var(--tx);
//       font-size: 11px; font-weight: 600;
//     }
//     .pv-tag-ai { background: color-mix(in srgb, #38bdf8 20%, var(--soft)) !important; color: #38bdf8 !important; }
//     .pv-tag-product { background: color-mix(in srgb, #a78bfa 20%, var(--soft)) !important; color: #a78bfa !important; }
//     .pv-tag-email { background: color-mix(in srgb, #22c55e 20%, var(--soft)) !important; color: #22c55e !important; }

//     .pv-card-actions {
//       display: flex; gap: 6px; margin-top: auto; padding-top: 4px;
//     }
//     .pv-card-actions .pv-btn { flex: 1; justify-content: center; }

//     /* ---------- List view ---------- */
//     .pv-list {
//       display: flex; flex-direction: column;
//       background: var(--surface); border: 1px solid var(--line);
//       border-radius: 12px; overflow: hidden;
//     }
//     .pv-row {
//       display: grid;
//       grid-template-columns: 34px 1fr auto auto;
//       gap: 12px; align-items: center;
//       padding: 12px 14px;
//       border-bottom: 1px solid var(--line);
//       transition: background .15s ease;
//       animation: pv-fade-in .3s ease both;
//     }
//     .pv-row:last-child { border-bottom: 0; }
//     .pv-row:hover { background: var(--hover); }
//     .pv-row-main { min-width: 0; }
//     .pv-row-main b {
//       display: block; font-weight: 600;
//       white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
//     }
//     .pv-row-main small {
//       display: block; color: var(--mut); font-size: 12.5px;
//       white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
//       margin-top: 1px;
//     }
//     .pv-row-tags { display: flex; gap: 4px; }
//     .pv-row-tags .tag {
//       padding: 2px 8px; border-radius: 999px; background: var(--soft);
//       font-size: 11px; font-weight: 600;
//     }
//     .pv-row-actions { display: flex; gap: 4px; align-items: center; }

//     /* ---------- Skeleton ---------- */
//     .pv-skeleton { pointer-events: none; }
//     .pv-skel {
//       background: linear-gradient(90deg,
//         var(--soft) 25%,
//         color-mix(in srgb, var(--soft) 60%, var(--pri) 18%) 50%,
//         var(--soft) 75%);
//       background-size: 200% 100%;
//       animation: pv-shimmer 1.4s linear infinite;
//       border-radius: 8px;
//     }
//     .pv-skel-avatar { width: 42px; height: 42px; border-radius: 50%; flex: none; }
//     .pv-skel-line { height: 11px; margin-bottom: 6px; }
//     .pv-skel-80 { width: 80%; }
//     .pv-skel-70 { width: 70%; }
//     .pv-skel-60 { width: 60%; }
//     .pv-skel-40 { width: 40%; }
//     @keyframes pv-shimmer {
//       from { background-position: 200% 0; }
//       to { background-position: -200% 0; }
//     }

//     /* ---------- Empty / Error ---------- */
//     .pv-empty {
//       text-align: center; padding: 56px 20px;
//       background: var(--surface); border: 1px dashed var(--line);
//       border-radius: 12px;
//     }
//     .pv-empty-icon { font-size: 42px; margin-bottom: 8px; }
//     .pv-empty h3 { font-size: 16px; margin-bottom: 6px; }
//     .pv-empty .sub { margin-bottom: 14px; }
//     .pv-error { border-color: var(--red); }
//     .pv-error .pv-empty-icon { color: var(--red); }

//     /* ---------- Pagination ---------- */
//     .pv-pager {
//       display: flex; gap: 8px; align-items: center;
//       justify-content: center; flex-wrap: wrap;
//       margin: 20px 0 8px;
//     }
//     .pv-pager-nums { display: flex; gap: 4px; align-items: center; }
//     .pv-page-btn {
//       min-width: 34px; height: 34px; padding: 0 8px;
//       border: 1px solid var(--line); background: var(--surface);
//       color: var(--tx); border-radius: 8px;
//       font: inherit; font-weight: 600; font-size: 13px;
//       cursor: pointer; transition: all .18s ease;
//     }
//     .pv-page-btn:hover {
//       border-color: var(--pri); color: var(--pri);
//       transform: translateY(-1px);
//     }
//     .pv-page-btn.on {
//       background: var(--pri); border-color: var(--pri); color: #fff;
//       box-shadow: 0 4px 10px -4px color-mix(in srgb, var(--pri) 60%, transparent);
//     }
//     .pv-pager-dots { color: var(--mut); padding: 0 4px; }

//     /* ---------- Responsive ---------- */
//     @media (max-width: 960px) {
//       .pv-stats { grid-template-columns: repeat(2, 1fr); }
//     }
//     @media (max-width: 640px) {
//       .pv-stats { grid-template-columns: repeat(2, 1fr); gap: 8px; }
//       .pv-stat { padding: 10px 12px; }
//       .pv-stat-label { font-size: 10.5px; }
//       .pv-filters { padding: 12px; }
//       .pv-selects select { flex: 1 1 100%; }
//       .pv-chips { overflow-x: auto; flex-wrap: nowrap; padding-bottom: 2px; -webkit-overflow-scrolling: touch; }
//       .pv-chip { flex: 0 0 auto; }
//       .pv-grid { grid-template-columns: 1fr; }
//       .pv-row { grid-template-columns: 30px 1fr auto; }
//       .pv-row-tags { display: none; }
//       .pv-pager { flex-direction: row; gap: 6px; }
//       .pv-pager-nums { order: -1; width: 100%; justify-content: center; }
//     }

//     /* ---------- Reduced motion ---------- */
//     @media (prefers-reduced-motion: reduce) {
//       .pv-card, .pv-row, .pv-skel { animation: none !important; }
//       .pv-btn, .pv-chip, .pv-star, .pv-stat, .pv-page-btn { transition: none !important; }
//     }
//   </style>`);

//   /* ============================================================
//      GLOBALS from app.js
//      ============================================================ */
//   const $  = (s, r = document) => r.querySelector(s);
//   const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
//   const view = () => document.getElementById('view');
//   const esc = window.esc || (s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])));
//   const toast = window.toast || (() => {});
//   const api = window.api || (async () => { throw new Error('api() unavailable'); });

//   /* ============================================================
//      CONFIG — adjust endpoint here if your backend differs
//      ============================================================ */
//   const API_BASE = '/people';
//   const STATS_ENDPOINT = '/people/stats';
//   const DOMAINS_ENDPOINT = '/people/domains';
//   const STAR_ENDPOINT = '/people/:id/star';
//   const PAGE_SIZE = 24;

//   /* ============================================================
//      STATE
//      ============================================================ */
//   const S = {
//     page: 1, limit: PAGE_SIZE,
//     q: '', band: '', domain: '', sort: 'yoe',
//     ai: false, product: false, has_email: false, starred: false,
//     yoe_min: 0, since: 0,
//     view: 'grid',
//     loading: false, error: null,
//     people: [], total: 0, pages: 0,
//     stats: null, domains: [],
//   };

//   /* ============================================================
//      HELPERS
//      ============================================================ */
//   const fmtNum = n => (n ?? 0).toLocaleString();
//   const initials = name => (name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0] || '').join('').toUpperCase() || '?';
//   const bandLabel = b => ({ '10+': '10+ yrs', '8-10': '8-10 yrs', '6-8': '6-8 yrs', '5-6': '5-6 yrs', '<5': '<5 yrs' }[b] || b || '—');
//   const hashHue = s => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return 200 + (h % 80); };

//   /* ============================================================
//      API
//      ============================================================ */
//   async function fetchPeople() {
//     const p = new URLSearchParams();
//     if (S.q) p.set('q', S.q);
//     if (S.band) p.set('band', S.band);
//     if (S.domain) p.set('domain', S.domain);
//     if (S.sort) p.set('sort', S.sort);
//     if (S.yoe_min) p.set('yoe_min', S.yoe_min);
//     if (S.since) p.set('since', S.since);
//     if (S.ai) p.set('ai', 1);
//     if (S.product) p.set('product', 1);
//     if (S.has_email) p.set('has_email', 1);
//     if (S.starred) p.set('starred', 1);
//     p.set('page', S.page);
//     p.set('limit', S.limit);
//     const data = await api(API_BASE + '?' + p.toString());
//     return normalizePeople(data);
//   }

//   function normalizePeople(data) {
//     if (Array.isArray(data)) return { people: data, total: data.length, page: 1, pages: 1 };
//     if (!data || typeof data !== 'object') return { people: [], total: 0, page: 1, pages: 1 };
//     const people = data.people || data.items || data.rows || data.results || data.connections || [];
//     const total = data.total ?? data.count ?? data.totalCount ?? people.length;
//     const pages = data.pages ?? data.totalPages ?? Math.max(1, Math.ceil(total / S.limit));
//     return { people, total, page: data.page ?? S.page, pages };
//   }

//   async function fetchStats() {
//     try {
//       const d = await api(STATS_ENDPOINT);
//       if (d && typeof d === 'object') {
//         S.stats = {
//           total: d.total ?? d.count ?? 0,
//           ai: d.ai ?? d.ai_count ?? 0,
//           senior: d.senior ?? d.senior_count ?? 0,
//           companies: d.companies ?? d.companies_count ?? 0,
//         };
//       }
//     } catch { /* optional */ }
//   }

//   async function fetchDomains() {
//     try {
//       const d = await api(DOMAINS_ENDPOINT);
//       if (Array.isArray(d)) S.domains = d;
//       else if (d && Array.isArray(d.domains)) S.domains = d.domains;
//     } catch { /* optional */ }
//   }

//   async function toggleStar(id) {
//     const url = STAR_ENDPOINT.replace(':id', String(id));
//     try {
//       const r = await api(url, { method: 'POST' });
//       return r?.starred ?? true;
//     } catch {
//       // Fallback: try app's messages endpoint pattern
//       try {
//         const r = await api('/messages/star', {
//           method: 'POST',
//           headers: { 'Content-Type': 'application/json' },
//           body: JSON.stringify({ id }),
//         });
//         return r?.starred ?? true;
//       } catch { return false; }
//     }
//   }

//   /* ============================================================
//      RENDER — Hero
//      ============================================================ */
//   function renderHero() {
//     return `
//       <div class="hero pv-hero">
//         <div>
//           <h1>People</h1>
//           <p class="sub">Senior talent across your professional network</p>
//         </div>
//         <div class="pv-hero-actions">
//           <button class="pv-btn pv-btn-ghost" data-pv-action="refresh" title="Refresh">
//             <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//               <path d="M21 12a9 9 0 1 1-2.64-6.36"/>
//               <polyline points="21 3 21 9 15 9"/>
//             </svg>
//             Refresh
//           </button>
//         </div>
//       </div>
//     `;
//   }

//   /* ============================================================
//      RENDER — Stats
//      ============================================================ */
//   function renderStats() {
//     const s = S.stats || { total: S.total, ai: 0, senior: 0, companies: 0 };
//     return `
//       <div class="pv-stats">
//         <div class="pv-stat">
//           <span class="pv-stat-label">Connections</span>
//           <b class="pv-stat-value">${fmtNum(s.total || S.total)}</b>
//         </div>
//         <div class="pv-stat">
//           <span class="pv-stat-label">AI professionals</span>
//           <b class="pv-stat-value pv-c-cyan">${fmtNum(s.ai)}</b>
//         </div>
//         <div class="pv-stat">
//           <span class="pv-stat-label">Senior (10+ yrs)</span>
//           <b class="pv-stat-value pv-c-green">${fmtNum(s.senior)}</b>
//         </div>
//         <div class="pv-stat">
//           <span class="pv-stat-label">Companies</span>
//           <b class="pv-stat-value pv-c-gold">${fmtNum(s.companies)}</b>
//         </div>
//       </div>
//     `;
//   }

//   /* ============================================================
//      RENDER — Filters
//      ============================================================ */
//   function renderFilters() {
//     const domains = S.domains || [];
//     return `
//       <div class="pv-filters">
//         <div class="pv-search-wrap">
//           <svg class="pv-search-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
//             <circle cx="11" cy="11" r="7"/>
//             <line x1="21" y1="21" x2="16.65" y2="16.65"/>
//           </svg>
//           <input id="pv-q" type="search" placeholder="Search name, role or company… (press /)" value="${esc(S.q)}" autocomplete="off" spellcheck="false">
//           ${S.q ? `<button class="pv-search-clear" data-pv-action="clear-search" aria-label="Clear search">✕</button>` : ''}
//         </div>
//         <div class="pv-selects">
//           <select id="pv-band" aria-label="Experience band">
//             <option value="">All experience</option>
//             <option value="10+" ${S.band === '10+' ? 'selected' : ''}>10+ years</option>
//             <option value="8-10" ${S.band === '8-10' ? 'selected' : ''}>8–10 years</option>
//             <option value="6-8" ${S.band === '6-8' ? 'selected' : ''}>6–8 years</option>
//             <option value="5-6" ${S.band === '5-6' ? 'selected' : ''}>5–6 years</option>
//             <option value="<5" ${S.band === '<5' ? 'selected' : ''}>Under 5 years</option>
//           </select>
//           <select id="pv-domain" aria-label="Domain">
//             <option value="">All domains</option>
//             ${domains.map(d => `<option value="${esc(d)}" ${S.domain === d ? 'selected' : ''}>${esc(d)}</option>`).join('')}
//           </select>
//           <select id="pv-sort" aria-label="Sort by">
//             <option value="yoe" ${S.sort === 'yoe' ? 'selected' : ''}>Most experienced</option>
//             <option value="recent" ${S.sort === 'recent' ? 'selected' : ''}>Recently connected</option>
//             <option value="name" ${S.sort === 'name' ? 'selected' : ''}>Name A–Z</option>
//             <option value="company" ${S.sort === 'company' ? 'selected' : ''}>Company A–Z</option>
//           </select>
//         </div>
//         <div class="pv-chips">
//           <button class="pv-chip ${S.ai ? 'on' : ''}" data-pv-toggle="ai" aria-pressed="${S.ai}">
//             <span class="pv-chip-dot" style="background:#38bdf8"></span>AI professionals
//           </button>
//           <button class="pv-chip ${S.product ? 'on' : ''}" data-pv-toggle="product" aria-pressed="${S.product}">
//             <span class="pv-chip-dot" style="background:#a78bfa"></span>Product companies
//           </button>
//           <button class="pv-chip ${S.has_email ? 'on' : ''}" data-pv-toggle="has_email" aria-pressed="${S.has_email}">
//             <span class="pv-chip-dot" style="background:#22c55e"></span>Has email
//           </button>
//           <button class="pv-chip ${S.starred ? 'on' : ''}" data-pv-toggle="starred" aria-pressed="${S.starred}">
//             <span class="pv-chip-dot" style="background:#eab308"></span>Shortlisted
//           </button>
//         </div>
//         <div class="pv-view-toggle" role="group" aria-label="View mode">
//           <button class="pv-view-btn ${S.view === 'grid' ? 'on' : ''}" data-pv-view="grid" aria-label="Grid view" aria-pressed="${S.view === 'grid'}">
//             <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
//               <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
//               <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
//             </svg>
//           </button>
//           <button class="pv-view-btn ${S.view === 'list' ? 'on' : ''}" data-pv-view="list" aria-label="List view" aria-pressed="${S.view === 'list'}">
//             <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2">
//               <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
//             </svg>
//           </button>
//         </div>
//       </div>
//     `;
//   }

//   /* ============================================================
//      RENDER — Active filter chips
//      ============================================================ */
//   function renderActiveFilters() {
//     const active = [];
//     if (S.q) active.push({ k: 'q', label: `Search: "${S.q}"` });
//     if (S.band) active.push({ k: 'band', label: `Experience: ${bandLabel(S.band)}` });
//     if (S.domain) active.push({ k: 'domain', label: `Domain: ${S.domain}` });
//     if (S.ai) active.push({ k: 'ai', label: 'AI professionals' });
//     if (S.product) active.push({ k: 'product', label: 'Product companies' });
//     if (S.has_email) active.push({ k: 'has_email', label: 'Has email' });
//     if (S.starred) active.push({ k: 'starred', label: 'Shortlisted' });
//     if (!active.length) return '';
//     return `
//       <div class="pv-active-filters">
//         ${active.map(a => `<span class="pv-active-chip">${esc(a.label)} <button data-pv-clear="${a.k}" aria-label="Remove filter">✕</button></span>`).join('')}
//         <button class="pv-clear-all" data-pv-action="clear-all">Clear all</button>
//       </div>
//     `;
//   }

//   /* ============================================================
//      RENDER — Grid / List / Skeleton / Empty / Error
//      ============================================================ */
//   function renderContent() {
//     if (S.loading) return renderSkeleton();
//     if (S.error) return renderError();
//     if (!S.people.length) return renderEmpty();
//     return S.view === 'list' ? renderList() : renderGrid();
//   }

//   function renderGrid() {
//     return `<div class="people pv-grid">${S.people.map(renderPersonCard).join('')}</div>`;
//   }

//   function renderList() {
//     return `<div class="pv-list">${S.people.map(renderPersonRow).join('')}</div>`;
//   }

//   function renderPersonCard(p) {
//     const name = p.name || 'Unknown';
//     const pos = p.position || 'Role unknown';
//     const co = p.company || 'Company unknown';
//     const band = p.band || '';
//     const hue = hashHue(name);
//     return `
//       <article class="person pv-card" data-id="${p.id}">
//         <div class="pv-card-top">
//           <div class="pv-avatar" style="--hue:${hue}">${esc(initials(name))}</div>
//           <div class="pv-card-info">
//             <b class="pv-card-name" title="${esc(name)}">${esc(name)}</b>
//             <small class="pv-card-role" title="${esc(pos)}">${esc(pos)}</small>
//           </div>
//           <button class="pv-star ${p.starred ? 'on' : ''}" data-pv-star="${p.id}" aria-label="${p.starred ? 'Remove from shortlist' : 'Add to shortlist'}" aria-pressed="${!!p.starred}">
//             <svg viewBox="0 0 24 24" width="18" height="18" fill="${p.starred ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
//               <polygon points="12 2 15 9 22 9 16 14 19 21 12 17 5 21 8 14 2 9 9 9"/>
//             </svg>
//           </button>
//         </div>
//         <div class="pv-card-co" title="${esc(co)}">${esc(co)}</div>
//         <div class="pv-card-tags">
//           ${band ? `<span class="tag">${esc(bandLabel(band))}</span>` : ''}
//           ${p.is_ai ? `<span class="tag pv-tag-ai">AI</span>` : ''}
//           ${p.is_product ? `<span class="tag pv-tag-product">Product</span>` : ''}
//           ${p.has_email ? `<span class="tag pv-tag-email">Email</span>` : ''}
//         </div>
//         <div class="pv-card-actions">
//           ${p.url ? `<a class="pv-btn pv-btn-sm" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>` : ''}
//         </div>
//       </article>
//     `;
//   }

//   function renderPersonRow(p) {
//     const name = p.name || 'Unknown';
//     const pos = p.position || 'Role unknown';
//     const co = p.company || 'Company unknown';
//     const band = p.band || '';
//     const hue = hashHue(name);
//     return `
//       <div class="pv-row" data-id="${p.id}">
//         <div class="pv-avatar pv-avatar-sm" style="--hue:${hue}">${esc(initials(name))}</div>
//         <div class="pv-row-main">
//           <b title="${esc(name)}">${esc(name)}</b>
//           <small title="${esc(pos)} · ${esc(co)}">${esc(pos)} · ${esc(co)}</small>
//         </div>
//         <div class="pv-row-tags">
//           ${band ? `<span class="tag">${esc(bandLabel(band))}</span>` : ''}
//           ${p.is_ai ? `<span class="tag pv-tag-ai">AI</span>` : ''}
//         </div>
//         <div class="pv-row-actions">
//           <button class="pv-star ${p.starred ? 'on' : ''}" data-pv-star="${p.id}" aria-label="Toggle shortlist" aria-pressed="${!!p.starred}">
//             <svg viewBox="0 0 24 24" width="16" height="16" fill="${p.starred ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
//               <polygon points="12 2 15 9 22 9 16 14 19 21 12 17 5 21 8 14 2 9 9 9"/>
//             </svg>
//           </button>
//           ${p.url ? `<a class="pv-btn pv-btn-xs" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open LinkedIn">↗</a>` : ''}
//         </div>
//       </div>
//     `;
//   }

//   function renderSkeleton() {
//     const n = S.view === 'list' ? 6 : 8;
//     const skel = Array.from({ length: n }, () => `
//       <div class="person pv-card pv-skeleton">
//         <div class="pv-card-top">
//           <div class="pv-skel pv-skel-avatar"></div>
//           <div class="pv-card-info">
//             <div class="pv-skel pv-skel-line pv-skel-80"></div>
//             <div class="pv-skel pv-skel-line pv-skel-60"></div>
//           </div>
//         </div>
//         <div class="pv-skel pv-skel-line pv-skel-70"></div>
//         <div class="pv-skel pv-skel-line pv-skel-40"></div>
//       </div>
//     `).join('');
//     return `<div class="people pv-grid">${skel}</div>`;
//   }

//   function renderEmpty() {
//     return `
//       <div class="pv-empty">
//         <div class="pv-empty-icon">🔍</div>
//         <h3>No matching people</h3>
//         <p class="sub">Try removing some filters or rephrasing your search.</p>
//         <button class="pv-btn pv-btn-pri" data-pv-action="clear-all">Clear all filters</button>
//       </div>
//     `;
//   }

//   function renderError() {
//     return `
//       <div class="pv-empty pv-error">
//         <div class="pv-empty-icon">⚠️</div>
//         <h3>Could not load people</h3>
//         <p class="sub">${esc(S.error || 'Please try again.')}</p>
//         <button class="pv-btn pv-btn-pri" data-pv-action="refresh">Retry</button>
//       </div>
//     `;
//   }

//   /* ============================================================
//      RENDER — Pagination
//      ============================================================ */
//   function renderPagination() {
//     if (!S.pages || S.pages <= 1) return '';
//     const cur = S.page, total = S.pages;
//     const show = new Set([1, total, cur]);
//     if (cur > 2) show.add(cur - 1);
//     if (cur < total - 1) show.add(cur + 1);
//     if (cur > 3) show.add(2);
//     if (cur < total - 2) show.add(total - 1);
//     const sorted = [...show].filter(n => n >= 1 && n <= total).sort((a, b) => a - b);
//     const range = [];
//     let last = 0;
//     for (const n of sorted) {
//       if (last && n - last > 1) range.push('...');
//       range.push(n);
//       last = n;
//     }
//     return `
//       <div class="pager pv-pager">
//         <button class="pv-btn" ${cur <= 1 ? 'disabled' : ''} data-pv-page="${cur - 1}" aria-label="Previous page">← Prev</button>
//         <div class="pv-pager-nums">
//           ${range.map(n => n === '...'
//             ? `<span class="pv-pager-dots">…</span>`
//             : `<button class="pv-page-btn ${n === cur ? 'on' : ''}" data-pv-page="${n}" aria-current="${n === cur ? 'page' : 'false'}">${n}</button>`
//           ).join('')}
//         </div>
//         <button class="pv-btn" ${cur >= total ? 'disabled' : ''} data-pv-page="${cur + 1}" aria-label="Next page">Next →</button>
//       </div>
//     `;
//   }

//   /* ============================================================
//      FULL RENDER
//      ============================================================ */
//   function render() {
//     const v = view(); if (!v) return;
//     v.innerHTML = `
//       ${renderHero()}
//       ${renderStats()}
//       ${renderFilters()}
//       ${renderActiveFilters()}
//       <div id="pv-content">${renderContent()}</div>
//       ${renderPagination()}
//     `;
//   }

//   function updateContent() {
//     const el = $('#pv-content');
//     if (!el) return;
//     el.innerHTML = renderContent();

//     // Update pagination
//     const existing = $('.pv-pager');
//     const fresh = renderPagination();
//     if (existing) existing.outerHTML = fresh || '<span></span>';
//     else if (fresh) {
//       const content = $('#pv-content');
//       if (content) content.insertAdjacentHTML('afterend', fresh);
//     }

//     // Update active filter chips
//     const activeWrap = $('.pv-active-filters');
//     const freshActive = renderActiveFilters();
//     if (activeWrap) {
//       if (freshActive) activeWrap.outerHTML = freshActive;
//       else activeWrap.remove();
//     } else if (freshActive) {
//       const filters = $('.pv-filters');
//       if (filters) filters.insertAdjacentHTML('afterend', freshActive);
//     }

//     // Update stats total (real-time feel)
//     const statsTotal = $('.pv-stats .pv-stat-value');
//     if (statsTotal && S.total != null) statsTotal.textContent = fmtNum(S.stats?.total ?? S.total);
//   }

//   /* ============================================================
//      RELOAD — fetch + update
//      ============================================================ */
//   async function reload() {
//     S.loading = true;
//     S.error = null;
//     updateContent();
//     try {
//       const res = await fetchPeople();
//       S.people = res.people;
//       S.total = res.total;
//       S.pages = res.pages || Math.ceil(res.total / S.limit);
//       S.page = res.page;
//     } catch (e) {
//       S.error = e && e.message ? e.message : 'Failed to load.';
//       S.people = [];
//       S.total = 0;
//       S.pages = 0;
//     }
//     S.loading = false;
//     updateContent();
//   }

//   /* ============================================================
//      HASH SYNC — read filters from URL on mount
//      ============================================================ */
//   function applyHash() {
//     const hash = location.hash || '';
//     const [_, route, query] = hash.match(/^#\/([^?]*)(?:\?(.*))?$/) || [];
//     const search = location.search.replace(/^\?/, '');
//     const params = new URLSearchParams(query || search);
//     if (params.get('q')) S.q = params.get('q');
//     if (params.get('band')) S.band = params.get('band');
//     if (params.get('domain')) S.domain = params.get('domain');
//     if (params.get('sort')) S.sort = params.get('sort');
//     if (params.get('yoe_min')) S.yoe_min = +params.get('yoe_min') || 0;
//     if (params.get('since')) S.since = +params.get('since') || 0;
//     if (params.get('ai') === '1') S.ai = true;
//     if (params.get('product') === '1') S.product = true;
//     if (params.get('has_email') === '1') S.has_email = true;
//     if (params.get('starred') === '1') S.starred = true;
//   }

//   /* ============================================================
//      EVENT DELEGATION
//      ============================================================ */
//   let qTimer = null;

//   document.addEventListener('input', e => {
//     if (e.target && e.target.id === 'pv-q') {
//       S.q = e.target.value.trim();
//       // Show/hide clear button
//       const wrap = e.target.parentElement;
//       const clearBtn = wrap.querySelector('.pv-search-clear');
//       if (S.q && !clearBtn) {
//         wrap.insertAdjacentHTML('beforeend', '<button class="pv-search-clear" data-pv-action="clear-search" aria-label="Clear search">✕</button>');
//       } else if (!S.q && clearBtn) {
//         clearBtn.remove();
//       }
//       clearTimeout(qTimer);
//       qTimer = setTimeout(() => { S.page = 1; reload(); }, 300);
//     }
//   });

//   document.addEventListener('change', e => {
//     if (!e.target) return;
//     if (e.target.id === 'pv-band') { S.band = e.target.value; S.page = 1; reload(); }
//     else if (e.target.id === 'pv-domain') { S.domain = e.target.value; S.page = 1; reload(); }
//     else if (e.target.id === 'pv-sort') { S.sort = e.target.value; S.page = 1; reload(); }
//   });

//   document.addEventListener('click', async e => {
//     // Chips
//     const toggle = e.target.closest('[data-pv-toggle]');
//     if (toggle) {
//       const k = toggle.dataset.pvToggle;
//       S[k] = !S[k];
//       toggle.classList.toggle('on', S[k]);
//       toggle.setAttribute('aria-pressed', String(S[k]));
//       S.page = 1;
//       reload();
//       return;
//     }

//     // View toggle
//     const viewBtn = e.target.closest('[data-pv-view]');
//     if (viewBtn) {
//       S.view = viewBtn.dataset.pvView;
//       $$('.pv-view-btn').forEach(b => {
//         const on = b.dataset.pvView === S.view;
//         b.classList.toggle('on', on);
//         b.setAttribute('aria-pressed', String(on));
//       });
//       updateContent();
//       return;
//     }

//     // Pagination
//     const pageBtn = e.target.closest('[data-pv-page]');
//     if (pageBtn && !pageBtn.disabled) {
//       const p = +pageBtn.dataset.pvPage;
//       if (p >= 1 && p <= S.pages) {
//         S.page = p;
//         await reload();
//         const hero = $('.pv-hero');
//         if (hero) hero.scrollIntoView({ behavior: 'smooth', block: 'start' });
//       }
//       return;
//     }

//     // Active filter clear (single)
//     const clearBtn = e.target.closest('[data-pv-clear]');
//     if (clearBtn) {
//       const k = clearBtn.dataset.pvClear;
//       if (k === 'q') S.q = '';
//       else if (k === 'band') S.band = '';
//       else if (k === 'domain') S.domain = '';
//       else if (k === 'ai') S.ai = false;
//       else if (k === 'product') S.product = false;
//       else if (k === 'has_email') S.has_email = false;
//       else if (k === 'starred') S.starred = false;
//       S.page = 1;
//       render();
//       reload();
//       return;
//     }

//     // Star toggle
//     const star = e.target.closest('[data-pv-star]');
//     if (star) {
//       const id = +star.dataset.pvStar;
//       const person = S.people.find(p => p.id === id);
//       if (!person) return;
//       star.style.pointerEvents = 'none';
//       const ok = await toggleStar(id);
//       star.style.pointerEvents = '';
//       if (ok) {
//         person.starred = !person.starred;
//         star.classList.toggle('on', person.starred);
//         star.setAttribute('aria-pressed', String(person.starred));
//         const svg = star.querySelector('svg');
//         if (svg) svg.setAttribute('fill', person.starred ? 'currentColor' : 'none');
//         toast(person.starred ? 'Added to shortlist' : 'Removed from shortlist');
//       } else {
//         toast('Could not update shortlist');
//       }
//       return;
//     }

//     // Actions
//     const act = e.target.closest('[data-pv-action]');
//     if (act) {
//       const a = act.dataset.pvAction;
//       if (a === 'refresh') {
//         const input = $('#pv-q');
//         if (input) S.q = input.value.trim();
//         fetchStats().then(() => {
//           const statsEl = $('.pv-stats');
//           if (statsEl) statsEl.outerHTML = renderStats();
//         });
//         reload();
//         return;
//       }
//       if (a === 'clear-all') {
//         S.q = ''; S.band = ''; S.domain = ''; S.sort = 'yoe';
//         S.ai = false; S.product = false; S.has_email = false; S.starred = false;
//         S.yoe_min = 0; S.since = 0; S.page = 1;
//         render();
//         reload();
//         return;
//       }
//       if (a === 'clear-search') {
//         S.q = '';
//         const input = $('#pv-q');
//         if (input) input.value = '';
//         S.page = 1;
//         reload();
//         return;
//       }
//     }
//   });

//   // Keyboard: '/' to focus search, Escape to clear
//   document.addEventListener('keydown', e => {
//     const active = document.activeElement;
//     const inInput = active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName);
//     if (e.key === '/' && !inInput) {
//       const input = $('#pv-q');
//       if (input) { e.preventDefault(); input.focus(); input.select(); }
//     } else if (e.key === 'Escape' && active && active.id === 'pv-q') {
//       S.q = ''; active.value = ''; S.page = 1; reload();
//     }
//   });

//   /* ============================================================
//      MOUNT — triggered whenever #view is re-rendered
//      ============================================================ */
//   let mounting = false;

//   function mount() {
//     if (mounting) return;
//     const v = view(); if (!v) return;

//     // Already mounted?
//     if (v.querySelector('.pv-stats')) return;

//     // Is this the People page? (h1 text = "People")
//     const h1 = v.querySelector('h1');
//     if (!h1 || h1.textContent.trim() !== 'People') return;

//     mounting = true;
//     try {
//       // Reset transient state
//       S.loading = false;
//       S.error = null;

//       // Hydrate from URL hash
//       applyHash();

//       // Render immediately (shows skeleton until data arrives)
//       render();

//       // Kick off parallel data loads
//       reload();
//       fetchStats().then(() => {
//         const statsEl = $('.pv-stats');
//         if (statsEl) statsEl.outerHTML = renderStats();
//       });
//       fetchDomains().then(() => {
//         const sel = $('#pv-domain');
//         if (sel && S.domains.length > 1) {
//           const cur = sel.value || S.domain;
//           sel.innerHTML = '<option value="">All domains</option>' +
//             S.domains.map(d => `<option value="${esc(d)}" ${cur === d ? 'selected' : ''}>${esc(d)}</option>`).join('');
//         }
//       });
//     } finally {
//       mounting = false;
//     }
//   }

//   /* ============================================================
//      INIT
//      ============================================================ */
//   const v = view();
//   if (v) {
//     new MutationObserver(mount).observe(v, { childList: true });
//   }
//   mount();

//   // Expose a small API for ai-features.js integration
//   window.PeopleView = {
//     reload,
//     state: S,
//     get hasData() { return S.people.length > 0; },
//   };
// })();