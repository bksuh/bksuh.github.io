// Shared page script: dark/light theme, plus the CV placeholder note at the bottom.

// The old Chirpy theme installed a cache-first service worker (/sw.min.js) that kept serving stale
// pages. This site uses neither service workers nor the Cache API, so drop any that are left over.
// (sw.min.js itself is now a kill switch for browsers that never get this far.)
if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
if (window.caches) caches.keys().then(ks => ks.forEach(k => caches.delete(k))).catch(() => {});

// Dark/light theme. Loaded in <head> so the saved theme applies before first paint.
// No saved choice → follow the OS setting (handled in style.css via prefers-color-scheme).
(() => {
  const root = document.documentElement;
  try {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;
  } catch {}

  const current = () => root.dataset.theme
    || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.theme-toggle').forEach(btn => {
      const label = () => btn.setAttribute('aria-label', `Switch to ${current() === 'dark' ? 'light' : 'dark'} mode`);
      label();
      btn.addEventListener('click', () => {
        const next = current() === 'dark' ? 'light' : 'dark';
        root.dataset.theme = next;
        try { localStorage.setItem('theme', next); } catch {}
        label();
      });
    });
  });
})();

// Nav CV link with no PDF yet (href="#"): show a short "To be added…" note under it instead of jumping.
// Once the href is a real URL the link just opens it.
(() => {
  let tip, timer;
  document.addEventListener('click', e => {
    const a = e.target.closest('nav a.cv');
    if (!a || (a.getAttribute('href') || '#') !== '#') return;
    e.preventDefault();
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'nav-tip';
      tip.setAttribute('role', 'status');
      document.body.append(tip);
    }
    tip.textContent = 'To be added… 😊';
    const r = a.getBoundingClientRect();
    tip.style.top = `${r.bottom + 10}px`;
    tip.style.right = `${Math.max(8, innerWidth - r.right - 8)}px`;
    tip.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => tip.classList.remove('show'), 1600);
  });
})();
