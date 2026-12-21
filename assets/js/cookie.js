/* Плашка cookie. Выбор хранится в localStorage (lp_cookie: all | necessary).
   Вариант оформления: data-cookie на <body> — card (по умолчанию), bar или pixel. */
(() => {
const KEY = 'lp_cookie';
let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
window.CookieConsent = { get: () => saved, onAll: fn => { if (saved === 'all') fn(); else document.addEventListener('cookie:all', fn, { once: true }); } };
if (saved) return;

const COOKIE_PX = ['....oooo....', '..oobbbboo..', '.obbcbbbbbo.', '.obbbbbdbbo.', 'obdbbbbbbcbo', 'obbbbcbbbbbo', 'obbbbbbbdbbo', 'obcbbbbbbbbo', '.obbbdbbcbo.', '.obbbbbbbbo.', '..oobbbboo..', '....oooo....'];
const pxCookie = () => {
  const col = { o: '#5a3e2b', b: '#d9a25f', c: '#5a3e2b', d: '#8f5cff' };
  let r = ''; COOKIE_PX.forEach((row, y) => [...row].forEach((ch, x) => { if (col[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${col[ch]}"/>`; }));
  return `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
};
const kind = document.body.dataset.cookie || 'card';
const el = document.createElement('section');
el.className = 'ck ck-' + kind; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Использование cookie');
const text = kind === 'pixel'
  ? '<b>Фёдор угощает печеньем!</b> Мы используем cookie, чтобы сайт работал удобнее, а мы видели, откуда приходят заявки.'
  : '<b>Мы используем cookie,</b> чтобы сайт работал удобнее, а мы видели, откуда приходят заявки. Без рекламы и передачи данных посторонним.';
el.innerHTML = `${kind === 'pixel' ? `<span class="ck-ic">${pxCookie()}</span>` : ''}<p>${text}</p>
  <div class="ck-btns"><button type="button" class="btn sm" data-v="all">Принять</button><button type="button" class="btn sm line" data-v="necessary">Только нужные</button></div>`;
el.addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  saved = b.dataset.v; try { localStorage.setItem(KEY, saved); } catch (e) {}
  if (saved === 'all') document.dispatchEvent(new Event('cookie:all'));
  el.classList.add('out'); setTimeout(() => el.remove(), 350);
});
const show = () => { document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in')); };
setTimeout(show, 900);
})();
