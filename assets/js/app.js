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
const rub = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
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

/* ---------- тексты ---------- */
function renderTexts() {
  const T = S.texts || {};
  const set = (sel, v) => { const el = $(sel); if (el && v != null) el.textContent = v; };
  set('#hKick', T.kicker); set('#hTitle', T.title); set('#hLead', T.lead); set('#hCta', T.cta); set('#hCta2', T.cta2);
  document.querySelectorAll('[data-t]').forEach(el => { const v = T[el.dataset.t]; el.textContent = v || ''; el.hidden = !v; });
  if (S.hero_img && $('#heroImg')) $('#heroImg').src = IMG(S.hero_img);
  html('#hFacts', (S.facts || []).filter(f => f.b || f.t).map(f => `<li><b>${esc(f.b)}</b> ${esc(f.t)}</li>`).join(''));
  html('#aboutText', lim('#aboutText', String(T.about_text || '').split(/\n\s*\n/).filter(Boolean)).map(p => `<p>${esc(p)}</p>`).join(''));
  html('#stepsList', (S.steps || []).map(s => `<li><b>${esc(s.title)}</b><span>${esc(s.text)}</span></li>`).join(''));
  html('#team', lim('#team', S.team || []).map(m => `<figure>${m.img ? `<img src="${esc(IMG(m.img))}" alt="${esc(m.name)}" loading="lazy">` : ''}<figcaption><b>${esc(m.name)}</b>${esc(m.role)}</figcaption></figure>`).join(''));
  const show = S.show || {};
  ['projects', 'services', 'steps', 'calc', 'gallery', 'nursery', 'about'].forEach(k => {
    const off = show[k] === false;
    const el = document.getElementById(k === 'steps' ? 'stepsSec' : k); if (el) el.hidden = off;
    document.querySelectorAll(`[data-k="${k}"]`).forEach(a => a.hidden = off);
  });
  const ab = $('#aboutTeaser'); if (ab) ab.hidden = show.about === false;
}

/* ---------- до / после ---------- */
let curP = 0, curPair = 0;
const projects = () => lim('#ptabs', (S.projects || []).filter(p => !p.hidden && (p.pairs || []).length));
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
  const pr = p.pairs[curPair] || p.pairs[0], steps = p.steps || [];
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
      ${p.pairs.length > 1 ? `<div class="pairs">${p.pairs.map((x, i) => `<button aria-pressed="${i === curPair}" data-j="${i}">${esc(x.label || 'Вид ' + (i + 1))}</button>`).join('')}</div>` : ''}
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
  html('#svc', lim('#svc', S.services || []).map(s => `
  <article class="svc">
    ${s.img ? `<img src="${esc(IMG(s.img))}" alt="${esc(s.title)}" loading="lazy">` : ''}
    <div><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>
    <button class="btn sm line" data-lead="service" data-label="Услуга: ${esc(s.title)}">Заказать</button></div>
  </article>`).join(''));
}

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
// корзина живёт между страницами
const cart = new Set((() => { try { return JSON.parse(localStorage.getItem('lp_cart')) || []; } catch (e) { return []; } })());
const saveCart = () => { try { localStorage.setItem('lp_cart', JSON.stringify([...cart])); } catch (e) {} };
function renderPlants() {
  html('#plants', lim('#plants', S.plants || []).map(p => `
  <div class="plant${cart.has(p.name) ? ' on' : ''}" data-name="${esc(p.name)}">${p.img ? `<img src="${esc(IMG(p.img))}" alt="${esc(p.name)}" loading="lazy">` : ''}
  <div><b>${esc(p.name)}</b>${p.note ? `<small>${esc(p.note)}</small>` : ''}<button type="button" aria-pressed="${cart.has(p.name)}">${cart.has(p.name) ? 'В заказе' : 'В заказ'}</button></div></div>`).join(''));
}
function toggleCart(name, on) {
  if (on === undefined) on = !cart.has(name);
  on ? cart.add(name) : cart.delete(name); saveCart();
  renderPlants(); renderCart(); emit('site:cart', { items: [...cart] });
}
on('#plants', 'click', e => { const b = e.target.closest('button'); if (b) toggleCart(b.closest('.plant').dataset.name); });
function renderCart() {
  const names = new Set((S.plants || []).map(p => p.name)); [...cart].forEach(n => { if (!names.has(n)) cart.delete(n); }); saveCart();
  $('#cartbar').hidden = !cart.size;
  const n = cart.size;
  $('#cartTxt').textContent = `В заказе: ${n} ${n === 1 ? 'позиция' : n > 1 && n < 5 ? 'позиции' : 'позиций'}`;
  document.body.classList.toggle('has-cart', !!n);
}
$('#cartGo').onclick = () => openLead('nursery', 'Питомник', { items: [...cart] });

/* ---------- калькулятор ---------- */
let R = S.rates;
const opt = (name, type, [id, label, price], checked, hint) => `<label class="${type === 'radio' ? 'sg' : 'op'}"><input type="${type}" name="${name}" value="${esc(id)}" ${checked ? 'checked' : ''}><span><b>${esc(label)}</b>${hint ? `<small>${esc(hint)}</small>` : ''}</span></label>`;
function buildCalc() {
  R = S.rates;
  if (!$('#calcForm')) return;
  $('#cState').innerHTML = R.state.map((s, i) => opt('state', 'radio', s, i === 0)).join('');
  $('#cPer').innerHTML = R.perSot.map((s, i) => opt('per', 'checkbox', s, i === 0, rub(s[2]) + ' за сотку')).join('');
  $('#cFix').innerHTML = R.fixed.map(s => opt('fix', 'checkbox', s, false, 'от ' + rub(s[2]))).join('');
  calc();
}
// Единая формула: ей пользуются и калькулятор, и Фёдор
function estimate(area, stateId, perIds, fixIds) {
  const st = R.state.find(s => s[0] === stateId) || R.state[0];
  const rows = [];
  (perIds || []).forEach(id => { const r = R.perSot.find(x => x[0] === id); if (r) rows.push([r[1], r[2] * area * st[2]]); });
  (fixIds || []).forEach(id => { const r = R.fixed.find(x => x[0] === id); if (r) rows.push([r[1], r[2]]); });
  const total = rows.reduce((a, r) => a + r[1], 0);
  const lo = round(total * 0.9), hi = round(total * 1.15);
  return { area, state: st[1], rows, items: rows.map(r => r[0]), lo, hi, mid: round(total), sum: hi, total: total ? `${rub(lo)} – ${rub(hi)}` : '' };
}
let lastCalc = null;
function calc() {
  const f = $('#calcForm'), area = Math.max(1, +$('#cAreaN').value || 1);
  $('#cAreaV').textContent = area;
  const val = n => [...f.querySelectorAll(`[name=${n}]:checked`)].map(i => i.value);
  const e = estimate(area, val('state')[0], val('per'), val('fix'));
  $('#cSum').textContent = e.mid ? '≈ ' + rub(e.mid) : 'Отметьте работы';
  $('#cRange').textContent = e.mid ? `Обычно от ${rub(e.lo)} до ${rub(e.hi)}: зависит от рельефа, материалов и растений` : 'Выберите хотя бы одну работу в шаге 3';
  $('#cList').innerHTML = e.rows.map(r => `<li><span>${esc(r[0])}</span><span>${rub(round(r[1]))}</span></li>`).join('');
  $('#cSend').disabled = !e.mid;
  lastCalc = e;
}
// площадь: ползунок и поле с числом двигаются вместе
on('#cArea', 'input', () => { $('#cAreaN').value = $('#cArea').value; });
on('#cAreaN', 'input', () => { const v = +$('#cAreaN').value; if (v) $('#cArea').value = Math.min(100, v); });
on('#calcForm', 'input', calc);
on('#cSend', 'click', () => openLead('calc', 'Калькулятор', lastCalc));

/* ---------- заявки ---------- */
const modal = $('#modal');
let leadCtx = {};
const TITLES = { consult: 'Выезд дизайнера на участок', project: 'Хочу такой же сад', service: 'Заказать услугу', calc: 'Точная стоимость', nursery: 'Заказ из питомника' };
function openLead(type, label, payload) {
  leadCtx = { type, label, payload: payload || {} };
  const f = $('#modalForm');
  f.querySelector('.form-ok').hidden = true;
  f.querySelector('[type=submit]').disabled = false;
  $('#mTitle').textContent = TITLES[type] || 'Заявка';
  let extra = '';
  if (type === 'project' || type === 'service') extra = esc(label.replace(/^[^:]+:\s*/, ''));
  if (type === 'calc' && payload) extra = `Участок ${payload.area} сот., ${esc(String(payload.state).toLowerCase())}. Примерно ${esc(payload.total || '—')}<ul>${payload.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
  if (type === 'nursery') extra = `Растения:<ul>${payload.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
  $('#mExtra').innerHTML = extra;
  modal.showModal();
  emit('site:modal', { open: true, type });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-lead]');
  if (b) openLead(b.dataset.lead, b.dataset.label || '');
});
modal.addEventListener('click', e => { if (e.target === modal || e.target.hasAttribute('data-close')) modal.close(); });
modal.addEventListener('close', () => emit('site:modal', { open: false }));

// Отправка заявки в CRM. Используется формами и чатом.
async function sendLead(d) {
  const r = await API.call('lead', {
    name: d.name || '', phone: d.phone, message: d.message || '', type: d.type || 'consult', source_label: d.label || '',
    payload: Object.assign({}, d.payload || {}, { utm: UTM }), website: ''
  });
  if (r && r.ok) {
    if (d.type === 'nursery') { cart.clear(); renderPlants(); renderCart(); }
    emit('site:lead-sent', { type: d.type, id: r.id });
  }
  return r || { ok: false };
}

async function send(form, ctx) {
  const fd = new FormData(form);
  if (fd.get('website')) return true; // бот
  const phone = String(fd.get('phone') || '').trim();
  if (phone.replace(/\D/g, '').length < 10) { form.querySelector('[name=phone]').setCustomValidity('Проверьте номер телефона'); form.reportValidity(); form.querySelector('[name=phone]').setCustomValidity(''); return false; }
  const btn = form.querySelector('button.btn'); btn.disabled = true;
  const r = await sendLead({ name: fd.get('name'), phone, message: fd.get('message'), type: ctx.type, label: ctx.label, payload: ctx.payload });
  btn.disabled = false;
  const ok = form.querySelector('.form-ok');
  if (!r.ok) { ok.hidden = false; ok.textContent = r.error || 'Не получилось отправить. Позвоните нам, пожалуйста.'; return false; }
  form.reset();
  ok.textContent = 'Спасибо! Заявка принята, скоро перезвоним.'; ok.hidden = false;
  return true;
}
$('#modalForm').addEventListener('submit', async e => {
  e.preventDefault();
  if (await send(e.target, leadCtx)) setTimeout(() => modal.open && modal.close(), 2200);
});
on('#mainForm', 'submit', e => {
  e.preventDefault();
  send(e.target, { type: 'consult', label: 'Форма внизу страницы', payload: {} });
});

/* ---------- контакты ---------- */
let company = {};
function renderContacts() {
  const c = S.contacts || {};
  document.querySelectorAll('[data-c]').forEach(a => {
    const k = a.dataset.c, v = c[k]; if (!v) return;
    a.textContent = v;
    if (k.startsWith('phone')) a.href = 'tel:' + v.replace(/[^\d+]/g, '');
    if (k === 'email') a.href = 'mailto:' + v;
    if (k === 'address') a.href = 'https://yandex.ru/maps/?text=' + encodeURIComponent(v);
  });
  if (company.hours && $('#hoursRow')) { $('#hoursRow').hidden = false; $('#hours').textContent = company.hours; }
}

function renderAll() { renderTexts(); renderProjects(); renderServices(); renderGallery(); renderPlants(); renderCart(); buildCalc(); renderContacts(); }
renderAll();

/* ---------- данные из CRM ---------- */
(async () => {
  const demo = await API.isDemo();
  if (demo) $('#demoNote').hidden = false;
  const r = await API.call('settings');
  const st = r && r.settings || {};
  company = st.company || {};
  // старые настройки (до появления полного редактора)
  if (st.rates) S.rates = st.rates;
  if (st.contacts) S.contacts = Object.assign({}, S.contacts, st.contacts);
  const L = st.landing || {};
  ['kicker', 'title', 'lead', 'cta'].forEach(k => { if (L[k]) S.texts[k] = L[k]; });
  if (L.show) S.show = Object.assign({}, S.show, L.show);
  // полное содержимое из CRM → Лендинг
  const C = st.content;
  if (C && typeof C === 'object') Object.keys(C).forEach(k => { if (C[k] != null) S[k] = k === 'texts' || k === 'show' ? Object.assign({}, S[k], C[k]) : C[k]; });
  renderAll();
  applyPromo(st.promo || {});
  emit('site:ready', { settings: st, demo });
})();

/* ---------- счётчики и SEO из CRM → Продвижение ---------- */
function applyPromo(P) {
  if (P.seo_title) document.title = P.seo_title;
  if (P.seo_desc) document.querySelector('meta[name=description]').content = P.seo_desc;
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
  data: () => S, img: IMG, rub,
  estimate: (area, stateId, perIds, fixIds) => estimate(area, stateId, perIds, fixIds),
  cart: () => [...cart],
  addToCart: name => { if ((S.plants || []).some(p => p.name === name)) toggleCart(name, true); },
  removeFromCart: name => toggleCart(name, false),
  sendLead,
  goTo: id => {
    const el = document.getElementById(id);
    if (el && !el.hidden) return el.scrollIntoView({ behavior: 'smooth' });
    const PAGE = { projects: 'projects.html', gallery: 'projects.html', services: 'services.html', calc: 'services.html', stepsSec: 'services.html', nursery: 'nursery.html', about: 'about.html', contacts: 'contacts.html' };
    if (PAGE[id]) location.href = PAGE[id] + '#' + id;
  },
  modalOpen: () => modal.open || lb.open
};
}
