// Loader. Load right after app.js.
// Replaces every ".load" element with the animated loader video.
// Dark mode -> loader_black.mp4, light mode -> loader_white.mp4
(() => {
  const SRC = { dark: '/img/loader_black.mp4', light: '/img/loader_white.mp4' };

  document.head.insertAdjacentHTML('beforeend', `<style>
    .load{display:flex;justify-content:center;align-items:center;padding:24px}
    .load video{width:120px;height:120px;pointer-events:none;border-radius:50%}
    .load video.lv-dark{mix-blend-mode:screen}
    .load video.lv-light{mix-blend-mode:multiply}
  </style>`);

  // Works whether dark mode uses data-theme, a .dark class, the page background, or the system setting.
  const isDark = () => {
    const h = document.documentElement, b = document.body;
    const t = (h.dataset.theme || (b && b.dataset.theme) || '').toLowerCase();
    if (t) return t.includes('dark');
    if (h.classList.contains('dark') || (b && b.classList.contains('dark'))) return true;
    if (h.classList.contains('light') || (b && b.classList.contains('light'))) return false;
    if (b) {
      const m = getComputedStyle(b).backgroundColor.match(/[\d.]+/g);
      if (m && (m.length < 4 || +m[3] > 0)) return (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) < 128;
    }
    return matchMedia('(prefers-color-scheme: dark)').matches;
  };

  const html = () => {
    const d = isDark();
    return `<video class="${d ? 'lv-dark' : 'lv-light'}" src="${d ? SRC.dark : SRC.light}" autoplay loop muted playsinline aria-label="Loading"></video>`;
  };

  const fill = root => {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('.load:not([data-lv])').forEach(el => {
      el.dataset.lv = '1'; el.setAttribute('role', 'status'); el.innerHTML = html();
    });
  };

  const swapAll = () => document.querySelectorAll('.load[data-lv]').forEach(el => { el.innerHTML = html(); });

  // 1) loaders added to the page later
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
    if (n.nodeType !== 1) return;
    if (n.matches('.load')) fill(n.parentNode); else fill(n);
  }))).observe(document.body, { childList: true, subtree: true });

  // 2) theme switched while a loader is on screen
  const tObs = new MutationObserver(swapAll);
  tObs.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  tObs.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', swapAll);

  fill(document);
})();