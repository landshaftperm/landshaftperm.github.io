/* Плашка cookie. Выбор хранится в localStorage (lp_cookie: all | necessary).
   Вариант оформления: data-cookie на <body> — card (по умолчанию), bar или pixel. */
(() => {
const KEY = 'lp_cookie';
let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
window.CookieConsent = { get: () => saved, onAll: fn => { if (saved === 'all') fn(); else document.addEventListener('cookie:all', fn, { once: true }); } };

const COOKIE_PX = ['....oooo....', '..oobbbboo..', '.obbcbbbbbo.', '.obbbbbdbbo.', 'obdbbbbbbcbo', 'obbbbcbbbbbo', 'obbbbbbbdbbo', 'obcbbbbbbbbo', '.obbbdbbcbo.', '.obbbbbbbbo.', '..oobbbboo..', '....oooo....'];
const pxCookie = () => {
  const col = { o: '#5a3e2b', b: '#d9a25f', c: '#5a3e2b', d: '#8f5cff' };
  let r = ''; COOKIE_PX.forEach((row, y) => [...row].forEach((ch, x) => { if (col[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${col[ch]}"/>`; }));
  return `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
};
const kind = document.body.dataset.cookie || 'card';
// цветы и детальный листик; при каждом открытии сайта выпадает случайный цветок
const G = `<defs>
<linearGradient id="fLf" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#2f6a34"/><stop offset=".6" stop-color="#6fb24f"/><stop offset="1" stop-color="#b5e08c"/></linearGradient>
<linearGradient id="fBell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b2fd6"/><stop offset=".7" stop-color="#8f5cff"/><stop offset="1" stop-color="#c9b6ff"/></linearGradient>
<linearGradient id="fDz" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e9e4f7"/><stop offset="1" stop-color="#ffffff"/></linearGradient>
<linearGradient id="fLily" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e0662c"/><stop offset=".6" stop-color="#f59a3c"/><stop offset="1" stop-color="#ffd27a"/></linearGradient>
<radialGradient id="fCtr" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#ffe9a0"/><stop offset="1" stop-color="#e3a82b"/></radialGradient></defs>`;
// детальный листик: форма, центральная жилка и боковые прожилки, лёгкий изгиб
const LEAF = `<svg viewBox="0 0 24 24" aria-hidden="true">${G}<path d="M3.5 20.5C3 12 8.5 5 20.5 3.2C21 12.5 14.5 19.8 3.5 20.5Z" fill="url(#fLf)"/><path d="M20.5 3.2C21 12.5 14.5 19.8 3.5 20.5C12 18 17.5 12 20.5 3.2Z" fill="#2f6a34" opacity=".25"/><path d="M4.5 19.5C9 14.5 13.5 9.5 18.5 5.2" stroke="#e9f5dc" stroke-width="1.1" fill="none" stroke-linecap="round"/><path d="M8 15.6L7.6 11.8M10.6 12.8L10.8 8.6M13.3 10L14.2 6.6M8.6 15L12.6 15.6M11.2 12.2L15.6 12.3M13.8 9.4L17.8 8.8" stroke="#e9f5dc" stroke-width=".7" fill="none" stroke-linecap="round" opacity=".8"/><path d="M3.5 20.5L1.8 22.2" stroke="#2f6a34" stroke-width="1.3" stroke-linecap="round"/></svg>`;
const leafAt = (x, y, a, s, flip) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${flip ? -s : s} ${s})"><path d="M0 0C4-7 13-8 20-5C15 2 7 4 0 0Z" fill="url(#fLf)"/><path d="M1 -.3C7-3 12-4 18-4.6" stroke="#e9f5dc" stroke-width=".9" fill="none" opacity=".75"/></g>`;
const FLOWERS = {
  bells: `<svg viewBox="0 0 64 64" aria-hidden="true">${G}<path d="M14 62C16 44 24 26 40 14C46 10 52 10 55 14" stroke="#3f7d3a" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M25 32C28 32 30 34 31 37M36 19C39 19 41 22 42 24M55 14V18" stroke="#3f7d3a" stroke-width="1.6" fill="none" stroke-linecap="round"/>${leafAt(16, 52, -80, 1.1)}${leafAt(19, 45, -25, .9)}
    ${[[31.5, 37, -8, .95], [42, 24, -4, .8], [55, 18, 0, .62]].map(([x, y, a, s]) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0C-6 0-8 6-8 13L-10 17C-7 15.5-5 17.5-3.5 16-2 17.5 2 17.5 3.5 16 5 17.5 7 15.5 10 17L8 13C8 6 6 0 0 0Z" fill="url(#fBell)"/><path d="M-3 3C-5 7-5 11-5 14" stroke="#fff" stroke-opacity=".45" stroke-width="1.2" fill="none" stroke-linecap="round"/><path d="M0 16V20" stroke="#f4d36b" stroke-width="1.4" stroke-linecap="round"/></g>`).join('')}</svg>`,
  daisy: `<svg viewBox="0 0 64 64" aria-hidden="true">${G}<path d="M32 62C32 52 31 42 32 32" stroke="#3f7d3a" stroke-width="2.2" fill="none" stroke-linecap="round"/>${leafAt(31, 52, 205, 1)}${leafAt(33, 47, -25, .95, false)}
    ${Array.from({ length: 16 }, (_, k) => `<path transform="rotate(${k * 22.5} 32 24)" d="M32 24C30 19 30.4 12 32 8.5C33.6 12 34 19 32 24Z" fill="url(#fDz)" stroke="#d6cdee" stroke-width=".5"/>`).join('')}
    <circle cx="32" cy="24" r="5.6" fill="url(#fCtr)"/>${Array.from({ length: 10 }, (_, k) => `<circle cx="${32 + Math.cos(k * 2.4) * 3 * Math.sqrt(k / 10)}" cy="${24 + Math.sin(k * 2.4) * 3 * Math.sqrt(k / 10)}" r=".6" fill="#c4841c"/>`).join('')}</svg>`,
  lily: `<svg viewBox="0 0 64 64" aria-hidden="true">${G}<path d="M32 62C32 52 33 42 32 34" stroke="#3f7d3a" stroke-width="2.2" fill="none" stroke-linecap="round"/>${leafAt(31, 56, 215, 1.25)}${leafAt(33, 54, -35, 1.25, false)}
    ${[0, 60, 120, 180, 240, 300].map((a, k) => `<path transform="rotate(${a} 32 26)" d="M32 26C28 21 28 12 32 5C36 12 36 21 32 26Z" fill="url(#fLily)" ${k % 2 ? 'opacity=".92"' : ''}/><path transform="rotate(${a} 32 26)" d="M32 24L32 10" stroke="#c4501d" stroke-width=".8" opacity=".6"/>`).join('')}
    <circle cx="32" cy="26" r="3" fill="#ffd27a"/>${[[-6, -9], [-2, -11], [3, -11], [7, -8]].map(([dx, dy]) => `<path d="M32 26L${32 + dx} ${26 + dy}" stroke="#7a3a12" stroke-width=".7"/><ellipse cx="${32 + dx}" cy="${26 + dy}" rx="1.2" ry=".7" fill="#7a3a12"/>`).join('')}</svg>`
};
const FLOWER = Object.values(FLOWERS)[Math.floor(Math.random() * 3)];
const el = document.createElement('section');
el.className = 'ck ck-' + kind; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Использование cookie');
const text = kind === 'pixel'
  ? '<b>Фёдор угощает печеньем!</b> Мы используем cookie, чтобы сайт работал удобнее, а мы видели, откуда приходят заявки.'
  : '<b class="ck-t">' + (kind === 'card' ? LEAF : '') + 'Мы используем cookie</b>Чтобы сайт работал удобнее, а мы видели, откуда приходят заявки.';
el.innerHTML = `${kind === 'pixel' ? `<span class="ck-ic">${pxCookie()}</span>` : ''}<p>${text}</p>
  <div class="ck-btns"><button type="button" class="btn sm" data-v="all">Принять</button><button type="button" class="btn sm line" data-v="necessary">Только нужные</button>${kind === 'card' ? `<span class="ck-fl">${FLOWER}</span>` : ''}</div>`;
el.addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  saved = b.dataset.v; try { localStorage.setItem(KEY, saved); } catch (e) {}
  if (saved === 'all') document.dispatchEvent(new Event('cookie:all'));
  el.classList.add('out'); setTimeout(() => { el.remove(); if (window.GardenPet) { const p = GardenPet.pet, h = p.homePos(); p.pos.y = h.y; p.place(false); } }, 350);
});
const petAvoid = () => window.GardenPet && GardenPet.pet.avoid();
const show = () => { if (el.isConnected) return; el.classList.remove('out', 'in'); document.body.appendChild(el); requestAnimationFrame(() => el.classList.add('in')); setTimeout(petAvoid, 50); };
// ссылка в подвале, чтобы заново открыть плашку и поменять выбор
const foot = document.querySelector('.foot-in');
if (foot) { const a = document.createElement('button'); a.type = 'button'; a.className = 'ck-link'; a.textContent = 'Настройки cookie'; a.onclick = show; foot.appendChild(a); }
if (!saved || /[?&]cookie/.test(location.search)) setTimeout(show, 900);
})();
