{
// Всё содержимое берётся из window.SITE (assets/js/content.js),
// а поверх него — из того, что сохранено в CRM → Лендинг (настройка content).
const S = window.SITE;
const $ = s => document.querySelector(s);
// На разных страницах разные блоки: всё, чего нет на странице, просто пропускаем
const on = (sel, ev, fn) => { const el = $(sel); if (el) el.addEventListener(ev, fn); };
const html = (sel, v) => { const el = $(sel); if (el) el.innerHTML = v; };
const lim = (sel, list) => { const el = $(sel), n = el && +el.dataset.limit; return n ? list.slice(0, n) : list; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rub = n => Math.round(n).toLocaleString('ru-RU') + '\u00a0₽';
const PAGE = document.body.dataset.page || 'home';
const PAGE_RU = { home: 'Главная', projects: 'Проекты', services: 'Услуги и цены', nursery: 'Питомник', about: 'О нас', contacts: 'Контакты' };
const round = n => Math.round(n / 1000) * 1000;

/* прокрутка колесом для горизонтальных рядов (вкладки, варианты) */
document.addEventListener('wheel', e => {
  const el = e.target.closest('.tabs,.gp-quick,.hscroll'); if (!el || el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
  const max = el.scrollWidth - el.clientWidth; if ((e.deltaY < 0 && el.scrollLeft <= 0) || (e.deltaY > 0 && el.scrollLeft >= max - 1)) return;
  el.scrollLeft += e.deltaY; e.preventDefault();
}, { passive: false });
// Путь к фото: 'g61/1.jpg' → assets/img/…, 'uploads/…' и data:/http — как есть
const IMG = p => !p ? '' : /^(data:|https?:|\/|uploads\/)/.test(p) ? p : 'assets/img/' + p;
const emit = (name, detail) => document.dispatchEvent(new CustomEvent(name, { detail }));

$('#year').textContent = new Date().getFullYear();

/* ---------- откуда пришёл посетитель (для раздела «Продвижение») ---------- */
const UTM = (() => {
  let u = null;
  try { u = JSON.parse(sessionStorage.getItem('lp_utm')); } catch (e) {}
  if (u) return u;
  const q = new URLSearchParams(location.search), ref = document.referrer;
  let source = q.get('utm_source') || '';
  if (!source && ref) { try { const h = new URL(ref).hostname; if (h !== location.hostname) source = h.replace(/^www\./, ''); } catch (e) {} }
  u = { source: source || 'direct', medium: q.get('utm_medium') || '', campaign: q.get('utm_campaign') || '' };
  try { sessionStorage.setItem('lp_utm', JSON.stringify(u)); } catch (e) {}
  return u;
})();

/* ---------- меню ---------- */
const menu = $('#menu'), burger = $('#burger');
burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
menu.addEventListener('click', e => { if (e.target.tagName === 'A') { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); } });

/* ---------- просмотр фото ---------- */
const lb = $('#lb'); let lbList = [], lbI = 0;
function lbShow(i) { lbI = (i + lbList.length) % lbList.length; const [src, cap] = lbList[lbI]; $('#lbImg').src = IMG(src); $('#lbImg').alt = cap || ''; $('#lbCap').textContent = cap || ''; }
function openLb(list, i) { if (!list.length) return; lbList = list; lbShow(i); lb.showModal(); }
$('#lbPrev').onclick = () => lbShow(lbI - 1);
$('#lbNext').onclick = () => lbShow(lbI + 1);
lb.addEventListener('click', e => { if (e.target === lb || e.target.hasAttribute('data-close')) lb.close(); });
lb.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') lbShow(lbI - 1); if (e.key === 'ArrowRight') lbShow(lbI + 1); });

/* ---------- что показывать ---------- */
function visible(k) {
  if ((S.show || {})[k] === false) return false;
  if (k === 'projects') return (S.projects || []).some(showable);
  if (k === 'gallery') return (S.gallery || []).some(g => (g.photos || []).length);
  if (k === 'calc') return !!S.rates && [...(S.rates.perSot || []), ...(S.rates.fixed || [])].length > 0;
  if (k === 'nursery') return (S.plants || []).length > 0;
  if (k === 'about') return !!(S.texts || {}).about_text || (S.team || []).length > 0;
  return (S[k] || []).length > 0;
}
const fullPairs = p => (p.pairs || []).filter(x => x.before && x.after);
const showable = p => !p.hidden && fullPairs(p).length > 0;

/* ---------- тексты ---------- */
function renderTexts() {
  const T = S.texts || {};
  const set = (sel, v) => { const el = $(sel); if (el && v != null) el.textContent = v; };
  set('#hKick', T.kicker); set('#hTitle', T.title); set('#hLead', T.lead); set('#hCta', T.cta); set('#hCta2', T.cta2);
  document.querySelectorAll('[data-t]').forEach(el => { const v = T[el.dataset.t]; el.textContent = v || ''; el.hidden = !v; });
  if (S.hero_img && $('#heroImg')) $('#heroImg').src = IMG(S.hero_img);
  if (!T.cta && $('#hCta')) $('#hCta').hidden = true;
  html('#hFacts', (S.facts || []).filter(f => f.b || f.t).map(f => `<li><b>${esc(f.b)}</b> ${esc(f.t)}</li>`).join(''));
  html('#aboutText', lim('#aboutText', String(T.about_text || '').split(/\n\s*\n/).filter(Boolean)).map(p => `<p>${esc(p)}</p>`).join(''));
  html('#stepsList', (S.steps || []).map(s => `<li><b>${esc(s.title)}</b><span>${esc(s.text)}</span></li>`).join(''));
  html('#team', lim('#team', S.team || []).map(m => `<figure>${m.img ? `<img src="${esc(IMG(m.img))}" alt="${esc(m.name)}" loading="lazy">` : ''}<figcaption><b>${esc(m.name)}</b>${esc(m.role)}</figcaption></figure>`).join(''));
  // Блок виден, если он включён в CRM и в нём есть что показать. Ссылки на скрытое тоже убираем.
  ['projects', 'services', 'steps', 'calc', 'gallery', 'nursery', 'about'].forEach(k => {
    const el = document.getElementById(k === 'steps' ? 'stepsSec' : k); if (el) el.hidden = !visible(k);
  });
  const LINK = { projects: ['projects', 'gallery'], services: ['services', 'steps', 'calc'], nursery: ['nursery'], about: ['about', 'steps'], calc: ['calc'] };
  document.querySelectorAll('[data-k]').forEach(a => { const ks = LINK[a.dataset.k]; if (ks) a.hidden = !ks.some(visible); });
  const ab = $('#aboutTeaser'); if (ab) ab.hidden = !visible('about');
  if ($('#hCta2')) $('#hCta2').hidden = !visible('calc') || !T.cta2;
}

/* ---------- до / после ---------- */
let curP = 0, curPair = 0;
const projects = () => lim('#ptabs', (S.projects || []).filter(showable));
on('#ptabs', 'click', e => { const b = e.target.closest('button'); if (!b) return; curP = +b.dataset.i; curPair = 0; renderProject(); b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); });
function renderProjects() {
  if (!$('#ptabs')) return;
  const L = projects();
  if (curP >= L.length) { curP = 0; curPair = 0; }
  $('#ptabs').innerHTML = L.map((p, i) => `<button role="tab" aria-selected="${i === curP}" data-i="${i}">${esc(p.title)}${p.area ? ` <small>${esc(p.area)}</small>` : ''}</button>`).join('');
  renderProject();
}
function renderProject() {
  const L = projects(), p = L[curP];
  if (!p) { $('#proj').innerHTML = ''; return; }
  const pairs = fullPairs(p), pr = pairs[curPair] || pairs[0], steps = (p.steps || []).filter(x => x.img);
  [...$('#ptabs').children].forEach((b, i) => b.setAttribute('aria-selected', i === curP));
  $('#proj').innerHTML = `
    <div>
      <div class="ba" id="ba" style="--p:50%">
        <img src="${esc(IMG(pr.before))}" alt="${esc(p.title)}: ${esc(pr.b)}">
        <img class="ba-after" src="${esc(IMG(pr.after))}" alt="${esc(p.title)}: ${esc(pr.a)}">
        ${pr.b ? `<span class="ba-tag b">${esc(pr.b)}</span>` : ''}${pr.a ? `<span class="ba-tag a">${esc(pr.a)}</span>` : ''}
        <span class="ba-line"></span>
        <button class="ba-knob" aria-label="Сдвинуть границу до и после" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50">⟷</button>
      </div>
      ${pairs.length > 1 ? `<div class="pairs">${pairs.map((x, i) => `<button aria-pressed="${i === curPair}" data-j="${i}">${esc(x.label || 'Вид ' + (i + 1))}</button>`).join('')}</div>` : ''}
    </div>
    <div class="pinfo">
      <h3>${esc(p.title)}</h3>
      <ul class="meta">${p.area ? `<li>${esc(p.area)}</li>` : ''}${p.years ? `<li>${esc(p.years)}</li>` : ''}</ul>
      <p>${esc(p.text)}</p>
      ${steps.length ? `<p class="stages-t">Этапы работ</p>
      <div class="stages">${steps.map((s, i) => `<button data-k="${i}" aria-label="${esc(s.cap || 'Фото ' + (i + 1))}"><img src="${esc(IMG(s.img))}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}
      <button class="btn" data-lead="project" data-label="Хочу так же: ${esc(p.title)}">Хочу такой же сад</button>
    </div>`;
  initBA($('#ba'));
  $('#proj .pairs')?.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { curPair = +b.dataset.j; renderProject(); } });
  $('#proj .stages')?.addEventListener('click', e => { const b = e.target.closest('button'); if (b) openLb(steps.map(s => [s.img, s.cap]), +b.dataset.k); });
}
function initBA(el) {
  const knob = el.querySelector('.ba-knob');
  const set = v => { v = Math.max(0, Math.min(100, v)); el.style.setProperty('--p', v + '%'); knob.setAttribute('aria-valuenow', Math.round(v)); };
  const fromX = x => { const r = el.getBoundingClientRect(); set((x - r.left) / r.width * 100); };
  let drag = false;
  el.addEventListener('pointerdown', e => { drag = true; el.setPointerCapture(e.pointerId); fromX(e.clientX); });
  el.addEventListener('pointermove', e => { if (drag) fromX(e.clientX); });
  el.addEventListener('pointerup', () => drag = false);
  el.addEventListener('pointercancel', () => drag = false);
  knob.addEventListener('keydown', e => {
    const v = parseFloat(el.style.getPropertyValue('--p')) || 50;
    if (e.key === 'ArrowLeft') { set(v - 5); e.preventDefault(); }
    if (e.key === 'ArrowRight') { set(v + 5); e.preventDefault(); }
  });
}

/* ---------- услуги ---------- */
function renderServices() {
  html('#svc', lim('#svc', S.services || []).map((s, i) => { const n = (s.photos || []).length; return `
  <article class="svc" data-svc="${i}" tabindex="0" role="button" aria-label="Подробнее: ${esc(s.title)}">
    ${s.img ? `<div class="svc-ph"><img src="${esc(IMG(s.img))}" alt="${esc(s.title)}" loading="lazy">${n ? `<span class="svc-n">${n} фото</span>` : ''}</div>` : ''}
    <div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>
    <span class="svc-act"><button class="btn sm line" data-lead="service" data-label="Услуга: ${esc(s.title)}">Заказать</button><span class="svc-more">Подробнее →</span></span></div>
  </article>`; }).join(''));
}
on('#svc', 'click', e => { if (e.target.closest('[data-lead]')) return; const c = e.target.closest('[data-svc]'); if (c) openService(+c.dataset.svc); });
on('#svc', 'keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-svc]')) { e.preventDefault(); openService(+e.target.dataset.svc); } });

/* ---------- окно «подробнее»: услуга или растение ---------- */
const info = $('#info'); let infoPh = [];
const paras = t => String(t || '').split(/\n\s*\n/).map(x => x.trim()).filter(Boolean).map(x => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`).join('');
function openInfo({ title, sub, img, text, more, photos, caps, acts }) {
  const ph = (photos && photos.length ? photos : img ? [img] : []).map(f => [f, (caps && caps[f]) || title]);
  infoPh = ph;
  $('#infoIn').innerHTML = `
    ${img ? `<img class="info-hero" src="${esc(IMG(img))}" alt="">` : ''}
    <div class="info-body"><h2 id="iTitle">${esc(title)}</h2>${sub ? `<p class="info-sub">${esc(sub)}</p>` : ''}
    <div class="info-txt">${paras(more || text)}</div>
    <div class="info-acts">${acts}</div>
    ${ph.length > 1 || (ph.length && !img) ? `<h3>${caps ? 'Сорта и фото' : 'Наши работы'} <small>${ph.length}</small></h3>
    <div class="info-grid">${ph.map((p, i) => `<button type="button" data-ph="${i}" aria-label="${esc(p[1])}, фото ${i + 1}"><img src="${esc(IMG(p[0]))}" alt="" loading="lazy">${caps && caps[p[0]] ? `<span>${esc(caps[p[0]])}</span>` : ''}</button>`).join('')}</div>` : ''}</div>`;
  info.showModal(); info.scrollTop = 0; $('#infoIn').scrollTop = 0;
  emit('site:modal', { open: true, type: 'info' });
}
info.addEventListener('click', e => {
  if (e.target === info || e.target.closest('[data-close]')) return info.close();
  const b = e.target.closest('[data-ph]'); if (b) return openLb(infoPh, +b.dataset.ph);
  if (e.target.closest('a[href*="#calc"]')) info.close();
});
info.addEventListener('close', () => emit('site:modal', { open: false }));
function openService(i) {
  const s = (S.services || [])[i]; if (!s) return;
  const calc = document.getElementById('calc') ? '#calc' : 'services.html#calc';
  openInfo({ title: s.title, img: s.img, text: s.text, more: s.more, photos: s.photos,
    acts: `<button class="btn" data-lead="service" data-label="Услуга: ${esc(s.title)}">Заказать</button>${visible('calc') ? `<a class="btn line" href="${calc}">Рассчитать стоимость</a>` : ''}` });
}
function openPlant(name) {
  const p = (S.plants || []).find(x => x.name === name); if (!p) return;
  const inCart = cart.has(p.name);
  openInfo({ title: p.name, sub: [p.note, plantPrice(p)].filter(Boolean).join(' · '), img: p.img, text: p.more || (p.tags ? 'Подойдут: ' + p.tags + '.' : ''), photos: p.photos, caps: p.caps || {},
    acts: `<button class="btn" data-plant-add="${esc(p.name)}" ${p.out && !inCart ? 'disabled' : ''}>${inCart ? 'Добавлено в заказ ✓' : 'Добавить в заказ'}</button>` });
}
on('#info', 'click', e => { const b = e.target.closest('[data-plant-add]'); if (!b) return; const n = b.dataset.plantAdd; toggleCart(n, true); b.textContent = 'Добавлено в заказ ✓'; });

/* ---------- галерея ---------- */
let gCat = 0;
const gals = () => (S.gallery || []).filter(g => (g.photos || []).length);
on('#gtabs', 'click', e => { const b = e.target.closest('button'); if (b) { gCat = +b.dataset.i; renderGallery(); } });
function gList() { const g = gals()[gCat]; return g ? g.photos.map(f => [f, g.name]) : []; }
function renderGallery() {
  if (!$('#grid')) return;
  if (gCat >= gals().length) gCat = 0;
  $('#gtabs').innerHTML = gals().map((g, i) => `<button role="tab" aria-selected="${i === gCat}" data-i="${i}">${esc(g.name)}</button>`).join('');
  $('#grid').innerHTML = gList().map((g, i) => `<button data-i="${i}" aria-label="${esc(g[1])}, фото ${i + 1}"><img src="${esc(IMG(g[0]))}" alt="" loading="lazy"></button>`).join('');
}
on('#grid', 'click', e => { const b = e.target.closest('button'); if (b) openLb(gList(), +b.dataset.i); });

/* ---------- питомник и корзина ---------- */
// корзина (название → количество) живёт между страницами
const cart = new Map();
try { (JSON.parse(localStorage.getItem('lp_cart')) || []).forEach(x => typeof x === 'string' ? cart.set(x, 1) : x && x.name && cart.set(String(x.name), Math.max(1, Math.min(999, +x.qty || 1)))); } catch (e) {}
const cartLines = () => [...cart].map(([name, qty]) => ({ name, qty, price: +((S.plants || []).find(p => p.name === name) || {}).price || 0 }));
const saveCart = () => { try { localStorage.setItem('lp_cart', JSON.stringify(cartLines().map(({ name, qty }) => ({ name, qty })))); } catch (e) {} };
const plantPrice = p => p.out ? 'Нет в наличии' : +p.price ? rub(p.price) : 'Цена по запросу';
let cartGone = [];
function renderPlants() {
  html('#plants', lim('#plants', S.plants || []).map(p => { const inCart = cart.has(p.name); return `
  <div class="plant${inCart ? ' on' : ''}" data-name="${esc(p.name)}">${p.img ? `<a class="pl-ph" href="#" data-pinfo aria-label="Подробнее: ${esc(p.name)}"><img src="${esc(IMG(p.img))}" alt="${esc(p.name)}" loading="lazy">${(p.photos || []).length > 1 ? `<span class="svc-n">${p.photos.length} фото</span>` : ''}</a>` : ''}
  <div><b><a href="#" data-pinfo>${esc(p.name)}</a></b>${p.note ? `<small>${esc(p.note)}</small>` : ''}<span class="pr">${esc(plantPrice(p))}</span><button type="button" aria-pressed="${inCart}" aria-label="${inCart ? 'Убрать из заказа' : 'Добавить в заказ'}: ${esc(p.name)}" ${p.out && !inCart ? 'disabled' : ''}>${inCart ? 'Добавлено ✓' : 'В заказ'}</button></div></div>`; }).join(''));
}
function setQty(name, qty) {
  qty = Math.min(999, Math.floor(+qty || 0));
  qty > 0 ? cart.set(name, qty) : cart.delete(name); saveCart();
  renderPlants(); renderCart(); emit('site:cart', { items: [...cart.keys()] });
}
const toggleCart = (name, on) => { if (on === undefined) on = !cart.has(name); if (on !== cart.has(name)) setQty(name, on ? 1 : 0); };
on('#plants', 'click', e => { const a = e.target.closest('[data-pinfo]'); if (a) { e.preventDefault(); return openPlant(a.closest('.plant').dataset.name); } const b = e.target.closest('button'); if (b) { const n = b.closest('.plant').dataset.name; toggleCart(n); document.querySelector(`.plant[data-name="${CSS.escape(n)}"] button`)?.focus({ preventScroll: true }); } });
// растение убрали или переименовали в CRM: узнаём об этом только после загрузки настоящего каталога
function checkCart() {
  const ok = new Set((visible('nursery') ? S.plants : []).filter(p => !p.out).map(p => p.name));
  cartGone = [...cart.keys()].filter(n => !ok.has(n)); cartGone.forEach(n => cart.delete(n)); if (cartGone.length) saveCart();
}
function renderCart() {
  const n = cart.size; $('#cartbar').hidden = !n;
  $('#cartTxt').textContent = `В заказе: ${n} ${n % 10 === 1 && n % 100 !== 11 ? 'растение' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'растения' : 'растений'}`;
  document.body.classList.toggle('has-cart', !!n);
}
$('#cartGo').onclick = () => openLead('nursery', 'Питомник');
function cartHtml() {
  const L = cartLines(), sum = L.reduce((a, x) => a + x.price * x.qty, 0), all = L.every(x => x.price);
  return `${cartGone.length ? `<p class="gone">Больше нет в продаже: ${esc(cartGone.join(', '))}</p>` : ''}<ul class="cart-l">${L.map(x => `<li data-n="${esc(x.name)}"><span>${esc(x.name)}<small>${x.price ? rub(x.price) + ' за шт.' : 'цена по запросу'}</small></span>
    <span class="qty"><button type="button" data-d="-1" aria-label="Меньше: ${esc(x.name)}">−</button><input type="number" min="1" max="999" inputmode="numeric" value="${x.qty}" aria-label="Количество: ${esc(x.name)}"><button type="button" data-d="1" aria-label="Больше: ${esc(x.name)}">+</button></span></li>`).join('')}</ul>
    <p class="small">${sum ? `${all ? 'Итого' : 'Без учёта растений с ценой по запросу'}: <b>${rub(sum)}</b>. ` : ''}Цену и наличие сортов подтвердим по телефону.</p>`;
}
on('#mExtra', 'click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const n = b.closest('li').dataset.n, d = b.dataset.d; setQty(n, (cart.get(n) || 0) + +d); drawCart(); [...document.querySelectorAll('#mExtra li')].find(l => l.dataset.n === n)?.querySelector(`[data-d="${d}"]`).focus(); });
on('#mExtra', 'change', e => { const li = e.target.closest('li[data-n]'); if (li) { setQty(li.dataset.n, Math.max(1, +e.target.value || 1)); drawCart(); } });
function drawCart() { if (cart.size) $('#mExtra').innerHTML = cartHtml(); else modal.close(); }

/* ---------- калькулятор ---------- */
let R = S.rates;
const opt = (name, type, [id, label, price], checked, hint) => `<label class="${type === 'radio' ? 'sg' : 'op'}"><input type="${type}" name="${name}" value="${esc(id)}" ${checked ? 'checked' : ''}><span><b>${esc(label)}</b>${hint ? `<small>${esc(hint)}</small>` : ''}</span></label>`;
let ratesKey = '';
function buildCalc() {
  R = S.rates; if (!R) return;
  const key = JSON.stringify(R); if (key === ratesKey) return; ratesKey = key; // не сбрасываем выбор, если цены те же
  if (!$('#calcForm')) return;
  $('#cState').innerHTML = R.state.map((s, i) => opt('state', 'radio', s, i === 0)).join('');
  $('#cPer').innerHTML = R.perSot.map((s, i) => opt('per', 'checkbox', s, i === 0, rub(s[2]) + ' за сотку')).join('');
  $('#cFix').innerHTML = R.fixed.map((s, i) => opt('fix', 'checkbox', s, !R.perSot.length && i === 0, '≈ ' + rub(s[2]))).join('');
  // без работ «за сотку» площадь и состояние участка на цену не влияют: прячем эти шаги
  const noPer = !R.perSot.length, steps = [...$('#calcForm').querySelectorAll('.cstep')];
  steps[0].hidden = steps[1].hidden = noPer; $('#cPer').hidden = $('#cPer').previousElementSibling.hidden = noPer;
  $('#cFix').previousElementSibling.textContent = noPer ? 'Отметьте работы' : 'Отдельные объекты';
  steps.filter(f => !f.hidden).forEach((f, i) => { const n = f.querySelector('legend i'); if (n) n.textContent = i + 1; });
  calc();
}
// Единая формула: ей пользуются и калькулятор, и Фёдор
function estimate(area, stateId, perIds, fixIds) {
  area = Math.min(1000, Math.max(0, +area || 0));
  const st = R.state.find(s => s[0] === stateId) || R.state[0] || ['', '', 1], k = +st[2] || 1;
  const pick = (list, ids) => (ids || []).map(id => list.find(x => x[0] === id)).filter(Boolean);
  const per = pick(R.perSot, perIds), fix = pick(R.fixed, fixIds);
  const lines = [...per.map(r => { const price = Math.round(r[2] * k); return { kind: 'work', name: r[1], unit: 'сот.', qty: area, price, sum: Math.round(price * area) }; }),
    ...fix.map(r => ({ kind: 'work', name: r[1], unit: 'шт.', qty: 1, price: +r[2], sum: +r[2] }))];
  const total = lines.reduce((a, r) => a + r.sum, 0), lo = round(total * 0.9), hi = round(total * 1.15);
  return { area, state: st[1], stateId: st[0], k: per.length ? k : 1, per: per.map(r => r[0]), fixed: fix.map(r => r[0]), lines, rows: lines.map(r => [r.name, r.sum]), items: lines.map(r => r.name), works: lines.map(r => r.name), lo, hi, mid: round(total), sum: hi, total: total ? `${rub(lo)} – ${rub(hi)}` : '' };
}
let lastCalc = null;
function calc() {
  const f = $('#calcForm'), area = Math.min(1000, Math.max(1, +$('#cAreaN').value || 1));
  $('#cAreaV').textContent = area;
  const val = n => [...f.querySelectorAll(`[name=${n}]:checked`)].map(i => i.value);
  const e = estimate(area, val('state')[0], val('per'), val('fix'));
  $('#cSum').textContent = e.mid ? '≈ ' + rub(e.mid) : 'Отметьте работы';
  $('#cRange').textContent = e.mid ? `Обычно от ${rub(e.lo)} до ${rub(e.hi)}: зависит от рельефа, материалов и растений` : 'Выберите хотя бы одну работу в шаге 3';
  $('#cList').innerHTML = e.rows.map(r => `<li><span>${esc(r[0])}</span><span>${rub(r[1])}</span></li>`).join('')
    + (e.k !== 1 ? `<li class="coef"><span>${esc(e.state)}: ${e.k > 1 ? '+' : '−'}${Math.abs(Math.round((e.k - 1) * 100))}% к работам на весь участок, уже учтено</span></li>` : '');
  $('#cSend').disabled = !e.mid;
  lastCalc = e;
}
// площадь: ползунок и поле с числом двигаются вместе
on('#cArea', 'input', () => { $('#cAreaN').value = $('#cArea').value; });
on('#cAreaN', 'input', () => { const v = +$('#cAreaN').value; if (v) $('#cArea').value = Math.min(100, v); });
on('#cAreaN', 'change', () => { const n = $('#cAreaN'); n.value = Math.min(1000, Math.max(1, Math.round(+n.value) || 1)); $('#cArea').value = Math.min(100, n.value); calc(); });
on('#calcForm', 'input', calc);
on('#calcForm', 'submit', e => e.preventDefault());
on('#cSend', 'click', () => openLead('calc', 'Калькулятор', lastCalc));

/* ---------- заявки ---------- */
const modal = $('#modal');
let leadCtx = {};
const TITLES = { consult: 'Пригласить дизайнера', project: 'Хочу такой же сад', service: 'Заказать услугу', calc: 'Точная стоимость', nursery: 'Заказ из питомника' };
function openLead(type, label, payload) {
  if (type === 'calc' && payload && !(payload.per || []).length) payload = Object.assign({}, payload, { area: 0, state: '', stateId: '' }); // площадь на цену не влияла
  leadCtx = { type, label, payload: payload || {} };
  resetForm($('#modalForm'));
  $('#mTitle').textContent = TITLES[type] || 'Заявка';
  $('#mAddr').hidden = type === 'nursery';
  let extra = '';
  if (type === 'project' || type === 'service') extra = esc(label.replace(/^[^:]+:\s*/, ''));
  if (type === 'calc' && payload) extra = `${(payload.per || []).length ? `Участок ${payload.area} сот., ${esc(String(payload.state).toLowerCase())}. ` : ''}Примерно ${esc(payload.total || '—')}<ul>${payload.works.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
  if (type === 'nursery') extra = cartHtml();
  $('#mExtra').innerHTML = extra;
  modal.showModal();
  emit('site:modal', { open: true, type });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lead]');
  if (!b) return;
  if (info.open) info.close();
  if (b.closest('#menu')) { menu.classList.remove('open'); burger.setAttribute('aria-expanded', false); }
  openLead(b.dataset.lead, b.dataset.label || '');
});
modal.addEventListener('click', e => { if (e.target === modal || e.target.closest('[data-close]')) modal.close(); });
modal.addEventListener('close', () => emit('site:modal', { open: false }));

// Отправка заявки в CRM. Используется формами и чатом.
const newUid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
async function sendLead(d) {
  const r = await API.call('lead', {
    uid: d.uid || newUid(), name: d.name || '', phone: d.phone, email: d.email || '', address: d.address || '', message: d.message || '', type: d.type || 'consult', source_label: d.label || '',
    payload: Object.assign({}, d.payload || {}, { utm: UTM, page: PAGE }), consent: true, website: ''
  }, 2);
  if (r && r.ok) {
    if (d.type === 'nursery') { cart.clear(); cartGone = []; saveCart(); renderPlants(); renderCart(); }
    emit('site:lead-sent', { type: d.type, id: r.id });
  }
  return r || { ok: false };
}
const nurseryPayload = () => { const L = cartLines(); return { plants: L, lines: L.map(x => ({ kind: 'plant', name: x.name, unit: 'шт.', qty: x.qty, price: x.price, sum: x.price * x.qty })) }; };
const telLink = () => { const p = (S.contacts || {}).phone1 || ''; return p ? `<a href="tel:${esc(p.replace(/[^\d+]/g, ''))}">${esc(p)}</a>` : ''; };

function resetForm(f) { f.classList.remove('sent'); f.querySelector('.done')?.remove(); setErr(f, ''); fldErr(f, ''); f.dataset.uid = ''; const b = f.querySelector('[type=submit]'); b.disabled = false; }
function fldErr(f, text) {
  const i = f.querySelector('[name=phone]'); let e = f.querySelector('.fld-err');
  if (!text) { e?.remove(); i.removeAttribute('aria-invalid'); i.removeAttribute('aria-describedby'); return; }
  if (!e) { e = document.createElement('span'); e.className = 'fld-err'; e.id = f.id + 'PhoneErr'; i.closest('label').appendChild(e); }
  e.textContent = text; i.setAttribute('aria-invalid', 'true'); i.setAttribute('aria-describedby', e.id); i.focus();
}
function setErr(f, htm) { const e = f.querySelector('.form-err'); e.innerHTML = htm; e.hidden = !htm; if (htm) e.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
async function send(form, ctx) {
  const fd = new FormData(form), v = k => String(fd.get(k) || '').trim();
  if (v('website')) return;
  setErr(form, ''); fldErr(form, '');
  if (!API.normPhone(v('phone'))) return fldErr(form, 'Проверьте номер: нужно 10 цифр после +7');
  const btn = form.querySelector('[type=submit]'), label = btn.textContent; btn.disabled = true; btn.textContent = 'Отправляем…';
  form.dataset.uid = form.dataset.uid || newUid();
  const r = await sendLead({ uid: form.dataset.uid, name: v('name'), phone: v('phone'), address: v('address'), message: [fd.getAll('want').length ? 'Интересует: ' + fd.getAll('want').join(', ') : '', v('area') ? 'Площадь: ' + v('area') + ' сот.' : '', v('message')].filter(Boolean).join('\n'), type: ctx.type, label: ctx.label, payload: ctx.type === 'nursery' ? nurseryPayload() : ctx.payload });
  btn.disabled = false; btn.textContent = label;
  if (!r.ok) {
    if (r.field === 'phone') return fldErr(form, r.error);
    return setErr(form, `${esc(r.net ? 'Нет связи, заявка пока не отправлена. Текст сохранился: попробуйте ещё раз' : r.error || 'Не получилось отправить')}${telLink() ? ' или позвоните: ' + telLink() : ''}`);
  }
  const name = v('name'); form.reset(); form.dataset.uid = '';
  const d = document.createElement('div'); d.className = 'done'; d.setAttribute('role', 'status'); d.tabIndex = -1;
  d.innerHTML = `<b>${name ? esc(name) + ', спасибо!' : 'Спасибо!'}</b><p>Заявка${r.id ? ' №' + esc(r.id) : ''} у нас. Перезвоним${company.hours ? ' в рабочее время: ' + esc(company.hours) : ', как только её увидим'}.</p>${telLink() ? `<p>Не хотите ждать? Звоните: ${telLink()}</p>` : ''}
    <button type="button" class="btn line" ${form.id === 'modalForm' ? 'data-close>Закрыть' : 'data-again>Отправить ещё одну'}</button>`;
  form.classList.add('sent'); form.appendChild(d); d.focus({ preventScroll: true }); d.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
$('#modalForm').addEventListener('submit', e => { e.preventDefault(); send(e.target, leadCtx); });
on('#mainForm', 'submit', e => { e.preventDefault(); send(e.target, { type: 'consult', label: (PAGE_RU[PAGE] || '') + ': форма внизу страницы', payload: {} }); });
on('#mainForm', 'click', e => { if (e.target.closest('[data-again]')) resetForm($('#mainForm')); });
document.querySelectorAll('form [name=phone]').forEach(i => i.addEventListener('input', () => { if (i.getAttribute('aria-invalid')) { i.closest('label').querySelector('.fld-err')?.remove(); i.removeAttribute('aria-invalid'); } }));

/* ---------- контакты ---------- */
let company = Object.assign({}, window.SITE_DEFAULT.company);
function renderContacts() {
  const c = S.contacts || {};
  document.querySelectorAll('[data-c]').forEach(a => {
    const k = a.dataset.c, v = String(c[k] || '').trim(); a.hidden = !v; if (!v) return;
    if (!a.hasAttribute('data-keep')) a.textContent = v;
    if (k.startsWith('phone')) a.href = 'tel:' + v.replace(/[^\d+]/g, '');
    if (k === 'email') a.href = 'mailto:' + v;
    if (/^(vk|max\d?)$/.test(k)) { if (/^https:\/\//.test(v)) a.href = v; else a.hidden = true; }
    if (k === 'address') a.href = 'https://yandex.ru/maps/?text=' + encodeURIComponent(v);
  });
  document.querySelectorAll('.cont li, .reach-more li').forEach(li => { const L = li.querySelectorAll('[data-c]'); if (L.length) li.hidden = [...L].every(a => a.hidden); });
  document.querySelectorAll('[data-legal]').forEach(e => { if (company.legal) e.textContent = company.legal; });
  document.querySelectorAll('[data-c-text]').forEach(e => { if (c[e.dataset.cText]) e.textContent = c[e.dataset.cText]; });
  if (company.hours && $('#hoursRow')) { $('#hoursRow').hidden = false; $('#hours').textContent = company.hours; }
}

function renderAll() { renderTexts(); renderProjects(); renderServices(); renderGallery(); renderPlants(); renderCart(); buildCalc(); renderContacts(); }

/* ---------- счётчики и SEO из CRM → Продвижение ---------- */
function applyPromo(P) {
  // заголовок и описание из CRM относятся к главной, у остальных страниц свои
  if (P.seo_title && PAGE === 'home') document.title = P.seo_title;
  if (P.seo_desc && PAGE === 'home') document.querySelector('meta[name=description]').content = P.seo_desc;
  const id = String(P.metrika_id || '').replace(/\D/g, '');
  // Метрика только после согласия на cookie
  if (id && window.CookieConsent && CookieConsent.get() !== 'all') { CookieConsent.onAll(() => applyPromo(P)); return; }
  if (id) {
    window.ym = window.ym || function () { (window.ym.a = window.ym.a || []).push(arguments); }; window.ym.l = Date.now();
    const sc = document.createElement('script'); sc.async = true; sc.src = 'https://mc.yandex.ru/metrika/tag.js'; document.head.appendChild(sc);
    window.ym(+id, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: true });
  }
}

/* ---------- то, чем пользуется питомец-консультант ---------- */
window.Site = {
  data: () => S, img: IMG, rub, visible, nurseryPayload, plantPrice, company: () => company,
  estimate: (area, stateId, perIds, fixIds) => estimate(area, stateId, perIds, fixIds),
  cart: () => [...cart.keys()], cartLines,
  addToCart: name => { if ((S.plants || []).some(p => p.name === name && !p.out)) toggleCart(name, true); },
  removeFromCart: name => toggleCart(name, false),
  sendLead,
  goTo: id => {
    const el = document.getElementById(id);
    if (el && !el.hidden) return el.scrollIntoView({ behavior: 'smooth' });
    const PG = { projects: 'projects.html', gallery: 'projects.html', services: 'services.html', calc: 'services.html', stepsSec: 'services.html', nursery: 'nursery.html', about: 'about.html', contacts: 'contacts.html' };
    if (PG[id]) location.href = PG[id] + '#' + id;
  },
  modalOpen: () => modal.open || lb.open
};

/* ---------- данные из CRM ---------- */
const BASE = JSON.stringify(S);
function applySettings(st) {
  const D = JSON.parse(BASE); Object.keys(S).forEach(k => delete S[k]); Object.assign(S, D);
  company = Object.assign({}, window.SITE_DEFAULT.company, st.company || {});
  // старые настройки (до появления полного редактора)
  const L = st.landing || {};
  ['kicker', 'title', 'lead', 'cta'].forEach(k => { if (L[k]) S.texts[k] = L[k]; });
  if (L.show) S.show = Object.assign({}, S.show, L.show);
  if (st.rates) S.rates = st.rates;
  if (st.contacts) S.contacts = Object.assign({}, S.contacts, st.contacts);
  // полное содержимое из CRM → Лендинг
  const C = st.content;
  if (C && typeof C === 'object') { Object.keys(C).forEach(k => { if (C[k] != null) S[k] = k === 'texts' || k === 'show' ? Object.assign({}, S[k], C[k]) : C[k]; }); window.SITE_FILL(S); }
}
// прошлое содержимое держим в браузере, чтобы при открытии не мелькали старые тексты
const CACHE = 'lp_site_cache';
if (!API.demo) { try { const c = JSON.parse(localStorage.getItem(CACHE)); if (c) applySettings(c); } catch (e) {} }
renderAll();
(async () => {
  const demo = API.demo;
  if (demo) $('#demoNote').hidden = false;
  const r = await API.call('settings', null, 1), st = (r && r.settings) || {};
  if (r && r.ok) {
    applySettings(st); checkCart(); renderAll();
    if (!demo) { try { localStorage.setItem(CACHE, JSON.stringify(st)); } catch (e) {} }
    applyPromo(st.promo || {});
  }
  window.Site.settings = st;
  if (location.hash && PAGE !== 'home') document.getElementById(location.hash.slice(1))?.scrollIntoView();
  emit('site:ready', { settings: st, demo });
})();
}

