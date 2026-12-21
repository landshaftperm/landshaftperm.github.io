{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rub = n => (+n || 0).toLocaleString('ru-RU') + ' ₽';
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => ymd(new Date());
const fmtDate = s => { if (!s) return ''; const [d, t] = s.split(' '); const [y, m, dd] = d.split('-'); return `${dd}.${m}${t ? ' ' + t.slice(0, 5) : ''}`; };
const parse = s => new Date(String(s).replace(' ', 'T'));

const ST = [['new', 'Новая'], ['work', 'В работе'], ['visit', 'Выезд'], ['estimate', 'Смета'], ['contract', 'Договор'], ['done', 'Выполнено'], ['lost', 'Отказ']];
const stName = k => (ST.find(s => s[0] === k) || [, k])[1];
const TYPES = { consult: 'Выезд / консультация', project: 'Хочу так же', service: 'Услуга', calc: 'Калькулятор', nursery: 'Питомник', chat: 'Чат с Фёдором', manual: 'Вручную' };
const SCORE = { hot: 'Горячая', warm: 'Тёплая', cold: 'Обычная' };
const SRC = { direct: 'Прямой заход', yandex: 'Яндекс', 'yandex.ru': 'Яндекс', google: 'Google', 'google.com': 'Google', vk: 'ВКонтакте', 'vk.com': 'ВКонтакте', avito: 'Авито', telegram: 'Telegram', 't.me': 'Telegram', '2gis': '2ГИС', qr: 'QR / листовка' };
const srcName = s => SRC[s] || s || 'Не известно';
const AGENTS = [
  ['intake', '🌱', 'Приёмщик', 'Оценивает каждую новую заявку (горячая, тёплая, обычная) и назначает ответственного по очереди.', 'hot', 'Горячая от, ₽'],
  ['remind', '⏰', 'Напоминание', 'Если новой заявке никто не позвонил, пишет в Telegram и отмечает в карточке.', 'hours', 'Через, часов'],
  ['digest', '☀️', 'Утренняя сводка', 'Раз в день присылает в Telegram: сколько новых заявок и кому позвонить сегодня.', 'hour', 'Не раньше, час'],
  ['return', '🔁', 'Возврат клиентов', 'Через заданное время после выполненных работ ставит звонок: предложить уход или новую зону.', 'days', 'Через, дней'],
  ['lost', '🎯', 'Вторая попытка', 'По отказам через время ставит повторный звонок с новым предложением.', 'days', 'Через, дней'],
  ['scripts', '💬', 'Подсказчик', 'Показывает в карточке заявки готовый сценарий разговора под её источник.', null, '']
];
const SCRIPTS_DEFAULT = {
  consult: 'Здравствуйте! Это «Эксклюзивный ландшафт», вы оставили заявку на выезд дизайнера.\n1. Где участок и сколько соток?\n2. Что уже есть: дом, забор, газон?\n3. Что хочется в первую очередь?\nПредложить удобный день для выезда.',
  project: 'Здравствуйте! Вам понравился наш проект «{source}». Расскажите про свой участок: площадь, что уже сделано. Предложить выезд и показать похожие работы.',
  service: 'Здравствуйте! Вы интересовались услугой «{source}». Уточнить размеры, сроки и пожелания, предложить выезд для замера.',
  calc: 'Здравствуйте! Вы посчитали на сайте примерно {total}. Точная цена зависит от рельефа и материалов: давайте приедем, посмотрим участок и сделаем смету.',
  nursery: 'Здравствуйте! Вы отметили в питомнике: {items}. Уточнить сорта и количество, назвать цену и договориться, когда удобно приехать.',
  manual: ''
};
const PROMO_TASKS = [
  ['ya', 'Яндекс Бизнес', 'Карточка компании в Яндекс Картах и поиске, отзывы.', 'https://yandex.ru/sprav/'],
  ['gis', '2ГИС', 'Карточка с фото работ и телефоном.', 'https://account.2gis.com/'],
  ['avito', 'Авито Услуги', 'Объявления: ландшафтный дизайн, беседки, растения из питомника.', 'https://www.avito.ru/'],
  ['vk', 'Группа ВКонтакте', 'Фото «было/стало», сезонные советы, ссылка на сайт.', 'https://vk.com/groups_create'],
  ['tg', 'Telegram-канал', 'Новости питомника и готовые сады.', 'https://t.me/'],
  ['metrika', 'Яндекс Метрика', 'Создайте счётчик и впишите его номер ниже: сайт подключит его сам.', 'https://metrika.yandex.ru/'],
  ['reviews', 'Отзывы клиентов', 'Попросите 3–5 довольных заказчиков оставить отзыв в Яндексе и 2ГИС.', '']
];

let leads = [], log = [], S = {}, demo = false, view = 'overview', mode = 'board';
try { mode = localStorage.getItem('crm_mode') || 'board'; } catch (e) {}
const toast = t => { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => el.hidden = true, 2600); };

/* ---------- запуск ---------- */
async function boot() {
  demo = await API.isDemo();
  const me = await API.call('me');
  if (me.authed) return start(me);
  $('#login').hidden = false;
  if (demo) $('#loginHint').textContent = 'Демо-режим. Пароль: demo';
}
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const r = await API.call('login', { password: $('#pwd').value });
  if (!r.ok) { $('#loginErr').hidden = false; $('#loginErr').textContent = r.error || 'Ошибка'; return; }
  $('#login').hidden = true; start({ auth_required: true });
});
$('#logout').onclick = async () => { await API.call('logout', {}); location.reload(); };

async function start(me) {
  $('#app').hidden = false;
  $('#demo').hidden = !demo;
  $('#logout').hidden = !me.auth_required;
  await Promise.all([reload(), loadSettings()]);
  route();
  setInterval(() => { if (!document.hidden && !$('#drawer').open && view !== 'landing' && view !== 'settings') reload().then(render); }, 60000);
}
async function reload() { const r = await API.call('leads'); if (r.ok) { leads = r.leads; log = r.agent_log || []; } badge(); }
async function loadSettings() { const r = await API.call('admin_settings'); S = (r && r.settings) || {}; }
function badge() { const n = leads.filter(l => l.status === 'new').length; $('#navNew').hidden = !n; $('#navNew').textContent = n; }

/* ---------- меню ---------- */
const TITLES = { overview: 'Обзор', leads: 'Заявки', landing: 'Лендинг', pet: 'Фёдор', promo: 'Продвижение', agents: 'Агенты', settings: 'Настройки' };
function route() {
  const h = location.hash.slice(1);
  view = TITLES[h] ? h : 'overview';
  $$('#nav a').forEach(a => a.classList.toggle('on', a.dataset.v === view));
  $('#title').textContent = TITLES[view];
  $('#side').classList.remove('open');
  render();
}
addEventListener('hashchange', route);
$('#burger').onclick = () => $('#side').classList.toggle('open');

function render() {
  ({ overview: rOverview, leads: rLeads, landing: rLanding, pet: rPet, promo: rPromo, agents: rAgents, settings: rSettings })[view]();
}

/* ---------- Обзор ---------- */
function rOverview() {
  const t = today(), now = Date.now();
  const act = l => !['done', 'lost'].includes(l.status);
  const due = leads.filter(l => act(l) && ((l.next_date && l.next_date <= t) || l.status === 'new'));
  const month = leads.filter(l => now - parse(l.created_at) < 30 * 864e5);
  const won = leads.filter(l => ['contract', 'done'].includes(l.status));
  const conv = leads.length ? Math.round(won.length / leads.length * 100) : 0;
  const days = [...Array(14)].map((_, i) => { const d = new Date(now - (13 - i) * 864e5); const k = ymd(d); return [k, d.getDate(), leads.filter(l => l.created_at.startsWith(k)).length]; });
  const max = Math.max(1, ...days.map(d => d[2]));
  const srcs = {}; leads.forEach(l => { const s = (l.payload && l.payload.utm && l.payload.utm.source) || (l.type === 'manual' ? 'Вручную' : 'direct'); srcs[s] = (srcs[s] || 0) + 1; });
  const srcList = Object.entries(srcs).sort((a, b) => b[1] - a[1]); const smax = Math.max(1, ...srcList.map(s => s[1]));
  $('#view').innerHTML = `
    <div class="kpis">
      <div class="kpi ${leads.some(l => l.status === 'new') ? 'hot' : ''}"><b>${leads.filter(l => l.status === 'new').length}</b><span>новых, ждут звонка</span></div>
      <div class="kpi ${due.length ? 'hot' : ''}"><b>${due.length}</b><span>позвонить сегодня</span></div>
      <div class="kpi"><b>${month.length}</b><span>заявок за 30 дней</span></div>
      <div class="kpi"><b>${rub(won.reduce((a, l) => a + (+l.amount || 0), 0))}</b><span>в договорах и выполнено</span></div>
      <div class="kpi"><b>${conv}%</b><span>заявок дошли до договора</span></div>
    </div>
    <div class="cols">
      <section class="card"><h2>Заявки за 14 дней</h2>
        <div class="days">${days.map(([k, d, n]) => `<div class="${k === t ? 'today' : ''}" title="${n} заявок"><em>${n || ''}</em><i style="height:${n / max * 100}%"></i>${d}</div>`).join('')}</div></section>
      <section class="card"><h2>Откуда приходят</h2>
        <div class="bars">${srcList.map(([s, n]) => `<div class="bar"><span>${esc(srcName(s))}</span><span class="tr"><i style="width:${n / smax * 100}%"></i></span><b>${n}</b></div>`).join('') || '<p class="muted">Пока нет данных</p>'}</div></section>
    </div>
    <div class="cols">
      <section class="card"><h2>Позвонить сегодня</h2>
        <div class="rows">${due.slice(0, 8).map(l => `<div class="row"><button class="link" data-id="${l.id}"><b>${esc(l.name || 'Без имени')}</b> · ${esc(l.phone)}<br><span class="small">${esc(l.source_label || TYPES[l.type] || '')}</span></button><span class="tag s-${esc(l.status)}">${stName(l.status)}</span></div>`).join('') || '<p class="muted">Все обзвонены</p>'}</div></section>
      <section class="card"><h2>Что сделали агенты</h2>${feed(log.slice(0, 8))}<p><a href="#agents">Все агенты →</a></p></section>
    </div>`;
}
const AG = Object.fromEntries(AGENTS.map(a => [a[0], a]));
const feed = arr => `<div class="feed">${arr.map(e => `<div><time>${fmtDate(e.at)}</time><span>${(AG[e.agent] || ['', '•'])[1]} ${esc(e.text)}</span></div>`).join('') || '<p class="muted">Пока ничего</p>'}</div>`;
$('#view').addEventListener('click', e => { const el = e.target.closest('[data-id]'); if (el) openLead(+el.dataset.id); });

/* ---------- Заявки ---------- */
function rLeads() {
  const mgrs = (S.managers || []).filter(Boolean);
  $('#view').innerHTML = `
    <div class="tools">
      <span class="seg"><button data-m="board" class="${mode === 'board' ? 'on' : ''}">Воронка</button><button data-m="list" class="${mode === 'list' ? 'on' : ''}">Список</button></span>
      <input type="search" id="q" placeholder="Поиск: имя, телефон, комментарий" value="${esc(rLeads.q || '')}">
      <select id="fType"><option value="">Все источники</option>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${rLeads.t === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
      ${mgrs.length ? `<select id="fMgr"><option value="">Все менеджеры</option>${mgrs.map(m => `<option ${rLeads.m === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>` : ''}
      <a class="btn line" id="exportBtn" href="../api.php?action=export">Excel</a>
    </div>
    <div id="lv"></div>`;
  $('.seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; try { localStorage.setItem('crm_mode', mode); } catch (er) {} rLeads(); };
  $('#q').oninput = e => { rLeads.q = e.target.value; drawLeads(); };
  $('#fType').onchange = e => { rLeads.t = e.target.value; drawLeads(); };
  if ($('#fMgr')) $('#fMgr').onchange = e => { rLeads.m = e.target.value; drawLeads(); };
  $('#exportBtn').onclick = e => { if (demo) { e.preventDefault(); copyCsv(); } };
  drawLeads();
}
function filtered() {
  const q = (rLeads.q || '').toLowerCase();
  return leads.filter(l => (!rLeads.t || l.type === rLeads.t) && (!rLeads.m || l.manager === rLeads.m) && (!q || [l.name, l.phone, l.message, l.source_label].join(' ').toLowerCase().includes(q)));
}
function drawLeads() {
  const list = filtered(), t = today();
  if (mode === 'board') {
    $('#lv').innerHTML = `<div class="board">${ST.map(([k, n]) => { const items = list.filter(l => l.status === k); return `<div class="col" data-st="${k}"><h3>${n} <span>${items.length}</span></h3>${items.map(l => {
      const due = l.next_date && l.next_date <= t && !['done', 'lost'].includes(l.status);
      return `<button class="lc" draggable="true" data-id="${l.id}"><b>${esc(l.name || 'Без имени')} ${l.score ? `<span class="sc sc-${esc(l.score)}">${SCORE[l.score] || ''}</span>` : ''}</b><span class="src">${esc(l.source_label || TYPES[l.type] || '')}</span><span class="meta"><span>${esc(l.manager || l.phone)}</span><span class="${due ? 'due' : ''}">${due ? 'Звонок ' + fmtDate(l.next_date) : fmtDate(l.created_at)}</span></span></button>`;
    }).join('')}</div>`; }).join('')}</div>`;
  } else {
    $('#lv').innerHTML = list.length ? `<table class="stack"><thead><tr><th>№</th><th>Дата</th><th>Клиент</th><th>Источник</th><th>Оценка</th><th>Статус</th><th>Ответственный</th><th>Сумма</th></tr></thead><tbody>${list.map(l => `
      <tr data-id="${l.id}"><td>${l.id}</td><td>${fmtDate(l.created_at)}</td><td><b>${esc(l.name)}</b><br>${esc(l.phone)}</td><td>${esc(l.source_label || TYPES[l.type] || '')}</td><td>${l.score ? `<span class="sc sc-${esc(l.score)}">${SCORE[l.score]}</span>` : ''}</td><td><span class="tag s-${esc(l.status)}">${stName(l.status)}</span></td><td>${esc(l.manager || '')}</td><td>${l.amount ? rub(l.amount) : ''}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">Заявок нет</p>';
  }
}
let dragId = null;
$('#view').addEventListener('dragstart', e => { const c = e.target.closest('.lc'); if (c) { dragId = +c.dataset.id; e.dataTransfer.effectAllowed = 'move'; } });
$('#view').addEventListener('dragover', e => { const col = e.target.closest('.col'); if (col && dragId) { e.preventDefault(); $$('.col.over').forEach(c => c.classList.remove('over')); col.classList.add('over'); } });
$('#view').addEventListener('drop', async e => { const col = e.target.closest('.col'); if (!col || !dragId) return; e.preventDefault(); const id = dragId; dragId = null; await update(id, { status: col.dataset.st }); drawLeads(); });
$('#view').addEventListener('dragend', () => { dragId = null; $$('.col.over').forEach(c => c.classList.remove('over')); });

async function update(id, fields) {
  const r = await API.call('lead_update', { id, fields });
  if (r.ok) { const i = leads.findIndex(l => l.id == id); if (i > -1) leads[i] = r.lead; badge(); }
  return r;
}
function copyCsv() {
  const rows = [['№', 'Дата', 'Имя', 'Телефон', 'Источник', 'Комментарий', 'Статус', 'Сумма', 'Ответственный']].concat(leads.map(l => [l.id, l.created_at, l.name, l.phone, l.source_label, l.message, stName(l.status), l.amount, l.manager]));
  const csv = rows.map(r => r.map(v => '"' + String(v ?? '').replace(/"/g, '""') + '"').join(';')).join('\n');
  navigator.clipboard?.writeText(csv).then(() => toast('Таблица скопирована, вставьте её в Excel'), () => toast('Не удалось скопировать'));
}

/* ---------- Карточка ---------- */
const dr = $('#drawer');
dr.addEventListener('click', e => { if (e.target === dr || e.target.hasAttribute('data-close')) dr.close(); });
dr.addEventListener('close', () => render());
function script(l) {
  const ag = S.agents || {}; if (ag.scripts && ag.scripts.on === false) return '';
  const tpl = (S.scripts || {})[l.type] ?? SCRIPTS_DEFAULT[l.type] ?? '';
  const p = l.payload || {};
  return tpl.replace('{source}', (l.source_label || '').replace(/^[^:]+:\s*/, '')).replace('{total}', p.total || 'сумму').replace('{items}', (p.items || []).join(', ') || 'растения').replace('{name}', l.name || '');
}
function openLead(id) {
  const l = leads.find(x => x.id == id); if (!l) return;
  const p = l.payload || {}, mgrs = (S.managers || []).filter(Boolean);
  const tel = String(l.phone).replace(/[^\d+]/g, ''), wa = tel.replace(/^\+?8/, '7').replace(/\D/g, '');
  const sc = script(l);
  let extra = '';
  if (p.items && p.items.length) extra += `<div class="box"><b>${l.type === 'nursery' ? 'Растения' : 'Работы'}:</b><ul>${p.items.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`;
  if (p.total) extra += `<div class="box">Расчёт на сайте: <b>${esc(p.total)}</b>, ${esc(p.area)} сот., ${esc(p.state || '')}</div>`;
  $('#drIn').innerHTML = `
    <button class="x" data-close aria-label="Закрыть">×</button>
    <div class="dr-head"><h2>${esc(l.name || 'Без имени')}</h2><span class="muted">№${l.id} · ${fmtDate(l.created_at)} · ${esc(l.source_label || TYPES[l.type] || '')}${p.utm && p.utm.source ? ' · ' + esc(srcName(p.utm.source)) : ''}</span></div>
    <div class="call">
      <a class="btn" href="tel:${esc(tel)}">Позвонить ${esc(l.phone)}</a>
      <a class="btn line" href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>
      <a class="btn line" href="https://t.me/+${esc(wa)}" target="_blank" rel="noopener">Telegram</a>
    </div>
    ${l.message ? `<div class="box">${esc(l.message)}</div>` : ''}
    ${extra}
    ${sc ? `<div class="box script"><b>💬 Что сказать</b>\n${esc(sc)}</div>` : ''}
    <div class="grid2">
      <label class="fld">Статус<select id="dSt">${ST.map(([k, n]) => `<option value="${k}" ${k === l.status ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld">Оценка<select id="dSc">${Object.entries(SCORE).map(([k, n]) => `<option value="${k}" ${k === l.score ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld">Сумма, ₽<input id="dAm" type="number" min="0" step="1000" value="${+l.amount || ''}"></label>
      <label class="fld">Следующий звонок<input id="dNext" type="date" value="${esc(l.next_date || '')}"></label>
      <label class="fld">Ответственный${mgrs.length ? `<select id="dMg"><option value="">—</option>${mgrs.map(m => `<option ${m === l.manager ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>` : `<input id="dMg" value="${esc(l.manager || '')}" placeholder="Добавьте менеджеров в настройках">`}</label>
      <label class="fld">Телефон<input id="dPh" value="${esc(l.phone)}"></label>
    </div>
    <h2>История</h2>
    <div class="notes">${(l.notes || []).slice().reverse().map(n => `<div class="note ${n.kind === 'status' ? 'status' : String(n.kind || '').startsWith('agent') ? 'agent' : ''}"><time>${fmtDate(n.at)}</time>${esc(n.text)}</div>`).join('') || '<span class="muted">Пока пусто</span>'}</div>
    <form class="addnote" id="noteForm"><textarea id="noteTxt" rows="1" placeholder="О чём договорились"></textarea><button class="btn">Добавить</button></form>
    <button class="btn danger" id="dDel">Удалить заявку</button>`;
  const save = f => update(l.id, f).then(r => r.ok && openLead(l.id));
  $('#dSt').onchange = e => save({ status: e.target.value });
  $('#dSc').onchange = e => save({ score: e.target.value });
  $('#dAm').onchange = e => save({ amount: +e.target.value || 0 });
  $('#dNext').onchange = e => save({ next_date: e.target.value });
  $('#dMg').onchange = e => save({ manager: e.target.value });
  $('#dPh').onchange = e => save({ phone: e.target.value });
  $('#noteForm').onsubmit = async e => {
    e.preventDefault(); const text = $('#noteTxt').value.trim(); if (!text) return;
    const r = await API.call('note', { id: l.id, text });
    if (r.ok) { const i = leads.findIndex(x => x.id == l.id); leads[i] = r.lead; openLead(l.id); }
  };
  let armed = false;
  $('#dDel').onclick = async e => {
    if (!armed) { armed = true; e.target.textContent = 'Точно удалить? Нажмите ещё раз'; return; }
    await API.call('lead_delete', { id: l.id }); leads = leads.filter(x => x.id != l.id); badge(); dr.close();
  };
  if (!dr.open) dr.showModal();
}

/* ---------- ручное добавление ---------- */
const am = $('#addModal');
$('#addLead').onclick = () => am.showModal();
am.addEventListener('click', e => { if (e.target === am || e.target.hasAttribute('data-close')) am.close(); });
$('#addForm').onsubmit = async e => {
  e.preventDefault();
  const r = await API.call('lead_create', { name: $('#aName').value, phone: $('#aPhone').value, source_label: $('#aSrc').value || 'Добавлено вручную', message: $('#aMsg').value });
  if (r.ok) { e.target.reset(); am.close(); await reload(); render(); toast('Заявка добавлена'); }
};

/* ---------- сохранение настроек ---------- */
async function saveSettings(patch, msg) {
  const r = await API.call('settings_save', { settings: patch });
  if (r.ok) { Object.assign(S, patch); delete S.new_password; delete S.tg_token; delete S.ai_key; toast(msg || 'Сохранено'); }
  else toast(r.error || 'Ошибка');
  return r;
}
const val = id => $(id).value.trim();

/* ---------- Лендинг: полный редактор содержимого ---------- */
// Рабочая копия содержимого сайта. Сохраняется целиком в настройку content.
let C = null, cTab = 'texts', dirty = false;
const clone = o => JSON.parse(JSON.stringify(o));
const IMGSRC = p => !p ? '' : /^(data:|https?:|\/)/.test(p) ? p : p.startsWith('uploads/') ? '../' + p : '../assets/img/' + p;
function contentBase() {
  const c = clone(SITE_DEFAULT);
  // перенос старых настроек (до полного редактора)
  const L = S.landing || {};
  ['kicker', 'title', 'lead', 'cta'].forEach(k => { if (L[k]) c.texts[k] = L[k]; });
  if (L.show) Object.assign(c.show, L.show);
  if (Array.isArray(L.hidden_projects)) c.projects.forEach(p => { if (L.hidden_projects.includes(p.id)) p.hidden = true; });
  if (S.rates) c.rates = clone(S.rates);
  if (S.contacts) Object.assign(c.contacts, S.contacts);
  if (S.content) Object.keys(S.content).forEach(k => { if (S.content[k] != null) c[k] = k === 'texts' || k === 'show' ? Object.assign(c[k], clone(S.content[k])) : clone(S.content[k]); });
  return c;
}
addEventListener('beforeunload', e => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
const getP = path => path.split('.').reduce((o, k) => o == null ? o : o[k], C);
function setP(path, v) { const ks = path.split('.'), last = ks.pop(); const o = ks.reduce((o, k) => o[k], C); o[last] = v; }

const TABS = [['texts', 'Тексты'], ['projects', 'Было и стало'], ['services', 'Услуги'], ['steps', 'Этапы'], ['gallery', 'Галерея'], ['plants', 'Питомник'], ['team', 'Команда'], ['contacts', 'Контакты и цены']];
const TEXTS = [
  ['Первый экран', [['kicker', 'Надпись над заголовком'], ['title', 'Заголовок'], ['lead', 'Подзаголовок', 3], ['cta', 'Главная кнопка'], ['cta2', 'Вторая кнопка']]],
  ['Было и стало', [['projects_title', 'Заголовок'], ['projects_text', 'Описание', 2]]],
  ['Услуги', [['services_title', 'Заголовок'], ['services_text', 'Описание', 2]]],
  ['Как проходит работа', [['steps_title', 'Заголовок']]],
  ['Калькулятор', [['calc_title', 'Заголовок'], ['calc_text', 'Описание', 2], ['calc_note', 'Сноска под суммой']]],
  ['Галерея', [['gallery_title', 'Заголовок'], ['gallery_text', 'Описание']]],
  ['Питомник', [['nursery_title', 'Заголовок'], ['nursery_text', 'Описание', 3]]],
  ['О нас', [['about_title', 'Заголовок'], ['about_text', 'Текст (абзацы через пустую строку)', 8]]],
  ['Контакты', [['contacts_title', 'Заголовок'], ['contacts_text', 'Описание']]],
  ['Страница «Проекты»', [['page_projects_title', 'Заголовок'], ['page_projects_text', 'Описание', 2]]],
  ['Страница «Услуги и цены»', [['page_services_title', 'Заголовок'], ['page_services_text', 'Описание', 2]]],
  ['Страница «Питомник»', [['page_nursery_title', 'Заголовок'], ['page_nursery_text', 'Описание', 2]]],
  ['Страница «О нас»', [['page_about_title', 'Заголовок'], ['page_about_text', 'Описание', 2]]],
  ['Страница «Контакты»', [['page_contacts_title', 'Заголовок'], ['page_contacts_text', 'Описание', 2]]]
];
const BLOCKS = [['projects', 'Было и стало'], ['services', 'Услуги'], ['steps', 'Как работаем'], ['calc', 'Калькулятор'], ['gallery', 'Галерея'], ['nursery', 'Питомник'], ['about', 'О нас']];

// Поля
const fText = (path, label, rows) => { const v = getP(path) ?? ''; return `<label class="fld">${esc(label)}${rows ? `<textarea data-p="${path}" rows="${rows}">${esc(v)}</textarea>` : `<input data-p="${path}" value="${esc(v)}">`}</label>`; };
const fNum = (path, label) => `<label class="fld">${esc(label)}<input type="number" min="0" step="any" data-p="${path}" data-num value="${esc(getP(path) ?? 0)}"></label>`;
const fCheck = (path, label, invert) => `<label class="switch"><input type="checkbox" data-p="${path}" ${invert ? 'data-inv' : ''} ${(invert ? !getP(path) : getP(path) !== false) ? 'checked' : ''}> ${esc(label)}</label>`;
const fImg = (path, label) => { const v = getP(path); return `<div class="fimg"><span class="lbl">${esc(label)}</span><button type="button" class="thumb" data-up="${path}" aria-label="Заменить фото: ${esc(label)}">${v ? `<img src="${esc(IMGSRC(v))}" alt="">` : '<span>+ Фото</span>'}</button></div>`; };
const itemBar = (arrPath, i, n, name) => `<div class="ibar"><b>${esc(name)}</b><span class="grow"></span>
  <button type="button" class="ib" data-act="up" data-p="${arrPath}" data-i="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Выше">↑</button>
  <button type="button" class="ib" data-act="down" data-p="${arrPath}" data-i="${i}" ${i === n - 1 ? 'disabled' : ''} aria-label="Ниже">↓</button>
  <button type="button" class="ib del" data-act="del" data-p="${arrPath}" data-i="${i}" aria-label="Удалить">✕</button></div>`;
const addBtn = (arrPath, tpl, label) => `<button type="button" class="btn line add" data-act="add" data-p="${arrPath}" data-tpl='${esc(JSON.stringify(tpl))}'>+ ${esc(label)}</button>`;
function photos(arrPath, label) {
  const arr = getP(arrPath) || [];
  return `<div class="fimg"><span class="lbl">${esc(label)}</span><div class="photos">${arr.map((v, i) => `<div class="ph"><img src="${esc(IMGSRC(v))}" alt="">
    <div><button type="button" data-act="up" data-p="${arrPath}" data-i="${i}" aria-label="Левее" ${i === 0 ? 'disabled' : ''}>←</button><button type="button" data-act="down" data-p="${arrPath}" data-i="${i}" aria-label="Правее" ${i === arr.length - 1 ? 'disabled' : ''}>→</button><button type="button" data-act="del" data-p="${arrPath}" data-i="${i}" aria-label="Удалить фото">✕</button></div></div>`).join('')}
    <button type="button" class="ph add-ph" data-upmany="${arrPath}">+ Фото</button></div></div>`;
}

function cTabHtml() {
  if (cTab === 'texts') return `<div class="cols">
    <section class="card form"><h2>Блоки на странице</h2><div class="checks">${BLOCKS.map(([k, n]) => fCheck('show.' + k, n)).join('')}</div>
      <h2>Цифры на первом экране</h2>${(C.facts || []).map((f, i) => `<div class="item">${itemBar('facts', i, C.facts.length, 'Факт ' + (i + 1))}<div class="grid2">${fText(`facts.${i}.b`, 'Крупно')}${fText(`facts.${i}.t`, 'Подпись')}</div></div>`).join('')}
      ${addBtn('facts', { b: '', t: '' }, 'Факт')}
      ${fImg('hero_img', 'Фото первого экрана')}</section>
    ${TEXTS.map(([h, fs]) => `<section class="card form"><h2>${esc(h)}</h2>${fs.map(([k, l, r]) => fText('texts.' + k, l, r)).join('')}</section>`).join('')}</div>`;
  if (cTab === 'projects') return `<p class="small">Каждый проект: пары фото для слайдера «до/после» и этапы работ. Скрытый проект остаётся здесь, но не виден на сайте.</p>
    ${C.projects.map((p, i) => `<section class="card form item">${itemBar('projects', i, C.projects.length, p.title || 'Проект ' + (i + 1))}
      ${fCheck(`projects.${i}.hidden`, 'Показывать на сайте', true)}
      <div class="grid2">${fText(`projects.${i}.title`, 'Название')}${fText(`projects.${i}.area`, 'Площадь')}${fText(`projects.${i}.years`, 'Срок / подпись')}</div>
      ${fText(`projects.${i}.text`, 'Описание', 3)}
      <h3>Пары «до / после»</h3>
      ${(p.pairs || []).map((x, j) => `<div class="sub">${itemBar(`projects.${i}.pairs`, j, p.pairs.length, x.label || 'Пара ' + (j + 1))}
        <div class="pair">${fImg(`projects.${i}.pairs.${j}.before`, 'До')}${fImg(`projects.${i}.pairs.${j}.after`, 'После')}
        <div class="form">${fText(`projects.${i}.pairs.${j}.label`, 'Название вида')}${fText(`projects.${i}.pairs.${j}.b`, 'Подпись «до»')}${fText(`projects.${i}.pairs.${j}.a`, 'Подпись «после»')}</div></div></div>`).join('')}
      ${addBtn(`projects.${i}.pairs`, { before: '', after: '', label: '', b: 'Было', a: 'Стало' }, 'Пара фото')}
      <h3>Этапы работ</h3>
      <div class="steps-ed">${(p.steps || []).map((x, j) => `<div class="sub">${itemBar(`projects.${i}.steps`, j, p.steps.length, 'Этап ' + (j + 1))}${fImg(`projects.${i}.steps.${j}.img`, 'Фото')}${fText(`projects.${i}.steps.${j}.cap`, 'Подпись')}</div>`).join('')}</div>
      ${addBtn(`projects.${i}.steps`, { img: '', cap: '' }, 'Этап')}
    </section>`).join('')}
    ${addBtn('projects', { id: 'p' + Date.now(), title: 'Новый проект', area: '', years: '', text: '', pairs: [{ before: '', after: '', label: 'Участок', b: 'Было', a: 'Стало' }], steps: [] }, 'Проект')}`;
  if (cTab === 'services') return `<div class="cols">${C.services.map((x, i) => `<section class="card form item">${itemBar('services', i, C.services.length, x.title || 'Услуга')}
    ${fImg(`services.${i}.img`, 'Фото')}${fText(`services.${i}.title`, 'Название')}${fText(`services.${i}.text`, 'Описание', 3)}</section>`).join('')}</div>
    ${addBtn('services', { title: 'Новая услуга', img: '', text: '' }, 'Услуга')}`;
  if (cTab === 'steps') return `<div class="cols">${C.steps.map((x, i) => `<section class="card form item">${itemBar('steps', i, C.steps.length, (i + 1) + '. ' + (x.title || ''))}
    ${fText(`steps.${i}.title`, 'Название')}${fText(`steps.${i}.text`, 'Описание', 2)}</section>`).join('')}</div>${addBtn('steps', { title: '', text: '' }, 'Этап')}`;
  if (cTab === 'gallery') return `${C.gallery.map((g, i) => `<section class="card form item">${itemBar('gallery', i, C.gallery.length, g.name || 'Раздел')}
    ${fText(`gallery.${i}.name`, 'Название раздела')}${photos(`gallery.${i}.photos`, 'Фото')}</section>`).join('')}
    ${addBtn('gallery', { name: 'Новый раздел', photos: [] }, 'Раздел галереи')}`;
  if (cTab === 'plants') return `<p class="small">Метки помогают Фёдору подбирать растения: например «тень, неприхотливые, аромат».</p>
    <div class="cols">${C.plants.map((x, i) => `<section class="card form item">${itemBar('plants', i, C.plants.length, x.name || 'Растение')}
    ${fImg(`plants.${i}.img`, 'Фото')}${fText(`plants.${i}.name`, 'Название')}${fText(`plants.${i}.note`, 'Короткая подпись')}${fText(`plants.${i}.tags`, 'Метки для подбора')}</section>`).join('')}</div>
    ${addBtn('plants', { name: 'Новое растение', img: '', note: '', tags: '' }, 'Растение')}`;
  if (cTab === 'team') return `<div class="cols">${C.team.map((x, i) => `<section class="card form item">${itemBar('team', i, C.team.length, x.name || 'Человек')}
    ${fImg(`team.${i}.img`, 'Фото')}${fText(`team.${i}.name`, 'Имя')}${fText(`team.${i}.role`, 'Чем занимается')}</section>`).join('')}</div>
    ${addBtn('team', { name: '', role: '', img: '' }, 'Человек')}`;
  if (cTab === 'contacts') {
    const R = C.rates, co = S.company || {};
    const rateRows = key => R[key].map((r, i) => `<div class="rrow">${key === 'state' ? '' : `<input data-p="rates.${key}.${i}.0" value="${esc(r[0])}" aria-label="Код" class="code">`}<input data-p="rates.${key}.${i}.1" value="${esc(r[1])}" aria-label="Название"><input type="number" min="0" step="any" data-num data-p="rates.${key}.${i}.2" value="${esc(r[2])}" aria-label="${key === 'state' ? 'Коэффициент' : 'Цена'}">
      ${key === 'state' ? '' : `<button type="button" class="ib del" data-act="del" data-p="rates.${key}" data-i="${i}" aria-label="Удалить">✕</button>`}</div>`).join('');
    return `<div class="cols">
      <section class="card form"><h2>Контакты</h2><div class="grid2">${fText('contacts.phone1', 'Телефон 1')}${fText('contacts.phone2', 'Телефон 2')}${fText('contacts.email', 'Почта')}
        <label class="fld">Часы работы<input id="cHours" value="${esc(co.hours || '')}" placeholder="Пн–Сб, 9:00–19:00"></label></div>${fText('contacts.address', 'Адрес')}</section>
      <section class="card form"><h2>Цены калькулятора</h2>
        <p class="small">Эти же цены использует Фёдор, когда считает стоимость. Клиент видит вилку от −10% до +15%.</p>
        <h3>За сотку, ₽</h3>${rateRows('perSot')}${addBtn('rates.perSot', ['item' + Date.now() % 100000, 'Новая работа', 0], 'Работа за сотку')}
        <h3>Отдельные объекты, от ₽</h3>${rateRows('fixed')}${addBtn('rates.fixed', ['obj' + Date.now() % 100000, 'Новый объект', 0], 'Объект')}
        <h3>Состояние участка, коэффициент</h3>${rateRows('state')}</section></div>`;
  }
  return '';
}

function rLanding() {
  if (!C) C = contentBase();
  $('#view').innerHTML = `<div class="ctabs" role="tablist">${TABS.map(([k, n]) => `<button role="tab" aria-selected="${k === cTab}" data-tab="${k}">${n}</button>`).join('')}</div>
    <div id="ced" class="form">${cTabHtml()}</div>
    <div class="savebar"><button class="btn" id="cSave">Сохранить сайт</button><span class="small" id="cDirty">${dirty ? 'Есть несохранённые изменения' : ''}</span><span class="grow"></span>
      <a href="../index.html" target="_blank" rel="noopener">Посмотреть сайт ↗</a><button type="button" class="btn line sm" id="cReset">Вернуть исходное</button></div>
    <input type="file" id="cFile" accept="image/jpeg,image/png,image/webp" hidden>`;
  const v = $('#view');
  v.querySelector('.ctabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { cTab = b.dataset.tab; rLanding(); } };
  const mark = () => { dirty = true; $('#cDirty').textContent = 'Есть несохранённые изменения'; };
  v.oninput = e => {
    const el = e.target, p = el.dataset.p; if (!p) return;
    setP(p, el.type === 'checkbox' ? (el.hasAttribute('data-inv') ? !el.checked : el.checked) : el.hasAttribute('data-num') ? (+el.value || 0) : el.value);
    mark();
  };
  v.onclick = async e => {
    const b = e.target.closest('[data-act],[data-up],[data-upmany]'); if (!b) return;
    if (b.dataset.act) {
      const arr = getP(b.dataset.p), i = +b.dataset.i;
      if (b.dataset.act === 'add') arr.push(JSON.parse(b.dataset.tpl));
      if (b.dataset.act === 'del') { if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Удалить?'; b.classList.add('sure'); setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = '✕'; b.classList.remove('sure'); } }, 2500); return; } arr.splice(i, 1); }
      if (b.dataset.act === 'up' && i > 0) [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
      if (b.dataset.act === 'down' && i < arr.length - 1) [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
      mark(); const y = scrollY; rLanding(); scrollTo(0, y); return;
    }
    const f = $('#cFile'); f.multiple = !!b.dataset.upmany;
    f.onchange = async () => {
      const files = [...f.files]; f.value = ''; if (!files.length) return;
      toast('Загружаю фото…');
      for (const file of files) {
        const r = await uploadImage(file);
        if (!r.ok) { toast(r.error || 'Не удалось загрузить'); return; }
        if (b.dataset.upmany) getP(b.dataset.upmany).push(r.path); else setP(b.dataset.up, r.path);
      }
      mark(); const y = scrollY; rLanding(); scrollTo(0, y); toast('Фото загружено');
    };
    f.click();
  };
  $('#cSave').onclick = async () => {
    const co = Object.assign({}, S.company); const h = $('#cHours'); if (h) co.hours = h.value.trim();
    const r = await saveSettings({ content: clone(C), rates: clone(C.rates), contacts: clone(C.contacts), company: co }, 'Сайт сохранён. Обновите страницу сайта');
    if (r.ok) { dirty = false; $('#cDirty').textContent = ''; }
  };
  $('#cReset').onclick = async e => {
    const b = e.currentTarget;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Точно вернуть всё как было?'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'Вернуть исходное'; } }, 3000); return; }
    const r = await saveSettings({ content: null, landing: null, rates: null, contacts: null }, 'Вернул исходное содержимое');
    if (r.ok) { S.content = S.landing = S.rates = S.contacts = null; C = contentBase(); dirty = false; rLanding(); }
  };
}

// Фото уменьшаем в браузере, чтобы сайт грузился быстро
async function uploadImage(file) {
  if (!/^image\//.test(file.type)) return { ok: false, error: 'Это не картинка' };
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); }).catch(() => null);
  if (!img) return { ok: false, error: 'Не получилось открыть фото' };
  const max = demo ? 1000 : 1800, k = Math.min(1, max / Math.max(img.width, img.height));
  const cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
  cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  URL.revokeObjectURL(img.src);
  return API.call('upload', { data: cv.toDataURL('image/jpeg', demo ? 0.72 : 0.84), name: file.name });
}

/* ---------- Фёдор: питомец-консультант ---------- */
const PET_DEFAULT = {
  on: true, name: 'Фёдор', size: 144,
  persona: 'добродушный садовник с бородой, говорит просто и тепло, немного шутит, не торопит',
  colors: { hat: '#e8c15a', overalls: '#3f7a3a', beard: '#8a5a35' },
  hints: {
    home: 'Здравствуйте! Давайте вместе придумаем сад вашей мечты.',
    projects: 'Нравится какой-то участок? Могу рассказать, с чего начать такой же.',
    services: 'Хотите узнать примерную стоимость? Посчитаю за минуту.',
    calc: 'Если сомневаетесь, что выбрать, спросите меня.',
    nursery: 'Помочь подобрать растения для вашего участка?',
    cart: 'Помочь с оформлением заказа?',
    success: 'Ура! Заявка у нас. Скоро перезвоним!'
  }
};
function rPet() {
  const P = Object.assign(clone(PET_DEFAULT), S.pet || {}); P.colors = Object.assign({}, PET_DEFAULT.colors, (S.pet || {}).colors); P.hints = Object.assign({}, PET_DEFAULT.hints, (S.pet || {}).hints);
  const A = Object.assign({ on: false, provider: 'anthropic', model: 'claude-opus-5-5', base_url: '' }, S.ai || {});
  const H = [['home', 'Первый экран'], ['projects', 'Было и стало'], ['services', 'Услуги'], ['calc', 'Калькулятор'], ['nursery', 'Питомник'], ['cart', 'Когда есть корзина'], ['success', 'После заявки']];
  $('#view').innerHTML = `<div class="cols">
    <section class="card form"><h2>Питомец на сайте</h2>
      <label class="switch"><input type="checkbox" id="pOn" ${P.on ? 'checked' : ''}> Показывать Фёдора на сайте</label>
      <div class="grid2"><label class="fld">Имя<input id="pName" value="${esc(P.name)}"></label>
      <label class="fld">Размер на экране<select id="pSize">${[96, 112, 128, 144, 160, 176].map(n => `<option ${+P.size === n ? 'selected' : ''} value="${n}">${n} px</option>`).join('')}</select></label></div>
      <label class="fld">Характер (так он будет говорить)<textarea id="pPersona" rows="3">${esc(P.persona)}</textarea></label>
      <h3>Внешний вид</h3>
      <div class="colors"><label>Шляпа<input type="color" id="pcHat" value="${esc(P.colors.hat)}"></label><label>Комбинезон<input type="color" id="pcOv" value="${esc(P.colors.overalls)}"></label><label>Борода<input type="color" id="pcBeard" value="${esc(P.colors.beard)}"></label></div>
    </section>
    <section class="card form"><h2>Подсказки по разделам</h2>
      <p class="small">Фёдор показывает их один раз, когда посетитель долистал до раздела. Оставьте поле пустым, и в этом разделе он промолчит.</p>
      ${H.map(([k, n]) => `<label class="fld">${n}<input data-hint="${k}" value="${esc(P.hints[k] || '')}"></label>`).join('')}
      <label class="fld">Случайные реплики (по одной на строку)<textarea id="pLines" rows="4" placeholder="Полив по расписанию!&#10;Сегодня отличный день для посадки.">${esc((P.lines || []).join('\n'))}</textarea></label>
    </section>
    <section class="card form"><h2>Умный чат (языковая модель)</h2>
      <p class="small">Без модели Фёдор всё равно отвечает: подбирает услуги и растения, считает стоимость по ценам калькулятора и принимает заявки по готовым сценариям. С моделью он понимает свободные вопросы. Ключ хранится только на сервере и в браузер не попадает.</p>
      ${demo ? '<p class="small"><b>В демо-режиме модель не подключается:</b> нужен хостинг с PHP.</p>' : ''}
      <label class="switch"><input type="checkbox" id="aOn" ${A.on ? 'checked' : ''}> Использовать языковую модель</label>
      <label class="fld">Сервис<select id="aProv"><option value="anthropic" ${A.provider === 'anthropic' ? 'selected' : ''}>Claude (Anthropic)</option><option value="openai" ${A.provider === 'openai' ? 'selected' : ''}>Другой, с OpenAI-совместимым API</option></select></label>
      <label class="fld">Модель<input id="aModel" value="${esc(A.model)}" placeholder="claude-opus-5-5"></label>
      <label class="fld" id="aBaseRow" ${A.provider === 'openai' ? '' : 'hidden'}>Адрес API<input id="aBase" value="${esc(A.base_url)}" placeholder="https://…/v1"></label>
      <label class="fld">Ключ API<input id="aKey" type="password" autocomplete="off" placeholder="${S.ai_key_set ? 'Задан. Оставьте пустым, чтобы не менять' : 'Вставьте ключ'}"></label>
      <p class="small">Важно: сервис должен быть доступен с вашего хостинга. Если хостинг в России, а Claude оттуда недоступен, выберите сервис с OpenAI-совместимым API.</p>
    </section></div>
    <div class="savebar"><button class="btn" id="pSave">Сохранить</button><a href="../index.html" target="_blank" rel="noopener">Посмотреть на сайте ↗</a></div>`;
  $('#aProv').onchange = () => { $('#aBaseRow').hidden = $('#aProv').value !== 'openai'; };
  $('#pSave').onclick = async () => {
    const hints = {}; $$('[data-hint]').forEach(i => hints[i.dataset.hint] = i.value.trim());
    const patch = {
      pet: { on: $('#pOn').checked, name: val('#pName') || 'Фёдор', size: +$('#pSize').value, persona: val('#pPersona'), lines: $('#pLines').value.split('\n').map(x => x.trim()).filter(Boolean), colors: { hat: $('#pcHat').value, overalls: $('#pcOv').value, beard: $('#pcBeard').value }, hints },
      ai: { on: $('#aOn').checked, provider: $('#aProv').value, model: val('#aModel'), base_url: val('#aBase') }
    };
    if (val('#aKey')) patch.ai_key = val('#aKey');
    const r = await saveSettings(patch, 'Настройки Фёдора сохранены');
    if (r.ok && patch.ai_key) { S.ai_key_set = true; delete S.ai_key; $('#aKey').value = ''; $('#aKey').placeholder = 'Задан. Оставьте пустым, чтобы не менять'; }
  };
}

/* ---------- Продвижение ---------- */
function rPromo() {
  const P = S.promo || {}, T = S.promo_tasks || {};
  const by = {};
  leads.forEach(l => { const s = (l.payload && l.payload.utm && l.payload.utm.source) || (l.type === 'manual' ? 'Вручную' : 'direct'); const o = by[s] = by[s] || { n: 0, won: 0, sum: 0 }; o.n++; if (['contract', 'done'].includes(l.status)) { o.won++; o.sum += +l.amount || 0; } });
  const rows = Object.entries(by).sort((a, b) => b[1].n - a[1].n);
  const site = location.href.replace(/admin\/.*$/, '');
  $('#view').innerHTML = `
    <section class="card"><h2>Источники заявок</h2>
      ${rows.length ? `<table class="stack"><thead><tr><th>Источник</th><th>Заявок</th><th>Договоров</th><th>Конверсия</th><th>Сумма</th></tr></thead><tbody>${rows.map(([s, o]) => `<tr><td>${esc(srcName(s))}</td><td>${o.n}</td><td>${o.won}</td><td>${Math.round(o.won / o.n * 100)}%</td><td>${rub(o.sum)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Пока нет заявок</p>'}
      <p class="small">Сайт сам запоминает, откуда пришёл посетитель: по UTM-метке в ссылке или по сайту, с которого он перешёл.</p>
    </section>
    <div class="cols">
      <section class="card form"><h2>Ссылка с меткой</h2>
        <p class="small">Ставьте такую ссылку в объявления и посты, чтобы видеть, что приносит заявки.</p>
        <label class="fld">Куда ведёт<input id="uBase" value="${esc(site)}"></label>
        <div class="grid2">
          <label class="fld">Площадка<select id="uSrc">${['avito', 'vk', 'telegram', 'yandex', '2gis', 'qr'].map(s => `<option value="${s}">${srcName(s)}</option>`).join('')}</select></label>
          <label class="fld">Кампания<input id="uCmp" placeholder="vesna-2027"></label>
        </div>
        <div class="out"><input id="uOut" readonly><button type="button" class="btn line" id="uCopy">Копировать</button></div>
      </section>
      <section class="card form"><h2>Счётчики и SEO</h2>
        <label class="fld">Номер счётчика Яндекс Метрики<input id="pYm" inputmode="numeric" value="${esc(P.metrika_id || '')}" placeholder="например, 36526105"></label>
        <label class="fld">Заголовок страницы для поиска<input id="pTitle" value="${esc(P.seo_title || '')}" placeholder="Ландшафтный дизайн в Перми — Эксклюзивный ландшафт"></label>
        <label class="fld">Описание для поиска<textarea id="pDesc" rows="3" placeholder="Ландшафтный дизайн, благоустройство и озеленение участков в Перми с 2000 года...">${esc(P.seo_desc || '')}</textarea></label>
        <div><button class="btn" id="pSave">Сохранить</button></div>
        <p class="small">На старом сайте стоял счётчик 36526105. Если доступ к нему сохранился, впишите этот номер, и статистика продолжится.</p>
      </section>
    </div>
    <section class="card"><h2>Где разместиться</h2>
      ${PROMO_TASKS.map(([k, n, d, u]) => `<label class="task"><input type="checkbox" data-t="${k}" ${T[k] ? 'checked' : ''}><div><b>${n}</b><br><span class="small">${d}</span>${u ? `<br><a href="${u}" target="_blank" rel="noopener">Открыть ↗</a>` : ''}</div></label>`).join('')}
    </section>`;
  const mk = () => { const u = new URL(val('#uBase') || site, location.href); u.searchParams.set('utm_source', $('#uSrc').value); if (val('#uCmp')) u.searchParams.set('utm_campaign', val('#uCmp')); $('#uOut').value = u.href; };
  ['#uBase', '#uSrc', '#uCmp'].forEach(i => $(i).addEventListener('input', mk)); mk();
  $('#uCopy').onclick = () => navigator.clipboard?.writeText($('#uOut').value).then(() => toast('Ссылка скопирована'), () => { $('#uOut').select(); toast('Выделил ссылку, скопируйте её'); });
  $('#pSave').onclick = () => saveSettings({ promo: { metrika_id: val('#pYm'), seo_title: val('#pTitle'), seo_desc: val('#pDesc') } });
  $$('[data-t]').forEach(i => i.onchange = () => { const t = Object.assign({}, S.promo_tasks); t[i.dataset.t] = i.checked; saveSettings({ promo_tasks: t }, i.checked ? 'Отмечено' : 'Снята отметка'); });
}

/* ---------- Агенты ---------- */
function rAgents() {
  const A = S.agents || {};
  const cnt = {}; log.forEach(e => cnt[e.agent] = (cnt[e.agent] || 0) + 1);
  const scripts = Object.assign({}, SCRIPTS_DEFAULT, S.scripts || {});
  $('#view').innerHTML = `
    <p class="muted">Агенты работают сами по правилам, которые вы задаёте. Включайте и выключайте их переключателем. Сообщения в Telegram отправляются, если в «Настройках» указан бот.</p>
    <div class="agents">${AGENTS.map(([k, ic, n, d, par, pl]) => { const a = A[k] || {}; const on = a.on !== false; return `
      <section class="card agent ${on ? '' : 'off'}" data-a="${k}">
        <header><span class="ic">${ic}</span><h3 style="flex:1">${n}</h3><label class="tg"><input type="checkbox" data-on="${k}" ${on ? 'checked' : ''} aria-label="Включить агента ${n}"><span></span></label></header>
        <p class="small">${d}</p>
        ${par ? `<label class="par">${pl}<input type="number" min="0" data-par="${k}" data-key="${par}" value="${esc(a[par] ?? { hot: 300000, hours: 2, hour: 9, days: k === 'return' ? 330 : 60 }[par])}"></label>` : ''}
        <span class="small">${cnt[k] ? `Сработал ${cnt[k]} раз` : 'Пока не срабатывал'}</span>
      </section>`; }).join('')}</div>
    <div class="cols">
      <section class="card form"><h2>Сценарии разговора для «Подсказчика»</h2>
        <p class="small">В тексте можно использовать {source}, {total}, {items}, {name}.</p>
        ${['consult', 'project', 'service', 'calc', 'nursery'].map(t => `<label class="fld">${TYPES[t]}<textarea rows="3" data-sc="${t}">${esc(scripts[t])}</textarea></label>`).join('')}
        <div><button class="btn" id="scSave">Сохранить сценарии</button></div>
      </section>
      <section class="card"><h2>Журнал</h2>${feed(log.slice(0, 40))}</section>
    </div>`;
  const collect = () => { const A2 = JSON.parse(JSON.stringify(S.agents || {})); AGENTS.forEach(([k]) => { A2[k] = A2[k] || {}; A2[k].on = $(`[data-on="${k}"]`).checked; const p = $(`[data-par="${k}"]`); if (p) A2[k][p.dataset.key] = +p.value || 0; }); return A2; };
  $$('[data-on],[data-par]').forEach(i => i.onchange = () => { saveSettings({ agents: collect() }, 'Агенты обновлены'); i.closest('.agent').classList.toggle('off', !$(`[data-on="${i.closest('.agent').dataset.a}"]`).checked); });
  $('#scSave').onclick = () => { const sc = {}; $$('[data-sc]').forEach(t => sc[t.dataset.sc] = t.value); saveSettings({ scripts: sc }, 'Сценарии сохранены'); };
}

/* ---------- Настройки ---------- */
function rSettings() {
  const co = S.company || {};
  $('#view').innerHTML = `<div class="cols">
    <section class="card form"><h2>Компания</h2>
      <label class="fld">Название<input id="sName" value="${esc(co.name || 'Эксклюзивный ландшафт')}"></label>
      <label class="fld">Часы работы<input id="sHours" value="${esc(co.hours || '')}" placeholder="Пн–Сб, 9:00–19:00"></label>
      <label class="fld">Сезон работ<input id="sSeason" value="${esc(co.season || '')}" placeholder="Апрель — октябрь"></label>
      <div><button class="btn" id="coSave">Сохранить</button></div>
    </section>
    <section class="card form"><h2>Менеджеры</h2>
      <p class="small">По одному на строку. Агент «Приёмщик» раздаёт новые заявки по очереди.</p>
      <textarea id="sMgr" rows="4" placeholder="Юрий&#10;Ольга">${esc((S.managers || []).join('\n'))}</textarea>
      <div><button class="btn" id="mgSave">Сохранить</button></div>
    </section>
    <section class="card form"><h2>Уведомления</h2>
      <p class="small">Создайте бота у @BotFather в Telegram, вставьте токен, напишите боту любое сообщение и укажите свой chat id (его покажет бот @userinfobot).</p>
      <label class="fld">Токен бота<input id="sTok" type="password" autocomplete="off" placeholder="${S.tg_token_set ? 'Задан. Оставьте пустым, чтобы не менять' : '123456:ABC...'}"></label>
      <label class="fld">Chat id<input id="sChat" value="${esc(S.tg_chat || '')}"></label>
      <label class="fld">Почта для заявок<input id="sNE" type="email" value="${esc(S.notify_email || '')}"></label>
      <div class="tools"><button class="btn" id="ntSave">Сохранить</button><button class="btn line" id="tgTest">Проверить Telegram</button></div>
    </section>
    <section class="card form"><h2>Доступ к CRM</h2>
      <label class="switch"><input type="checkbox" id="sAuth" ${S.auth_required ? 'checked' : ''}> Входить по паролю</label>
      <p class="small">${S.auth_required ? 'CRM закрыта паролем.' : 'Сейчас CRM открывается без пароля: любой, кто знает адрес, увидит заявки. Перед запуском сайта лучше включить пароль.'}</p>
      <label class="fld">${S.password_set ? 'Новый пароль' : 'Пароль'}<input id="sPw" type="password" autocomplete="new-password" placeholder="Не короче 6 символов"></label>
      <div><button class="btn" id="acSave">Сохранить</button></div>
    </section>
    <section class="card form"><h2>Данные</h2>
      <p class="small">Все заявки с заметками и статусами можно выгрузить в Excel.</p>
      <div class="tools"><a class="btn line" id="sExp" href="../api.php?action=export">Выгрузить в Excel</a><button class="btn line" id="sCopy">Скопировать таблицу</button></div>
    </section>
  </div>`;
  $('#coSave').onclick = () => saveSettings({ company: Object.assign({}, S.company, { name: val('#sName'), hours: val('#sHours'), season: val('#sSeason') }) });
  $('#mgSave').onclick = () => saveSettings({ managers: $('#sMgr').value.split('\n').map(s => s.trim()).filter(Boolean) });
  $('#ntSave').onclick = () => { const p = { tg_chat: val('#sChat'), notify_email: val('#sNE') }; if (val('#sTok')) p.tg_token = val('#sTok'); saveSettings(p).then(r => { if (r.ok && p.tg_token) { S.tg_token_set = true; $('#sTok').value = ''; } }); };
  $('#tgTest').onclick = async () => { const r = await API.call('test_telegram', {}); toast(r.ok ? 'Отправлено, проверьте Telegram' : (r.error || 'Ошибка')); };
  $('#acSave').onclick = async () => {
    const p = { auth_required: $('#sAuth').checked };
    if (val('#sPw')) p.new_password = val('#sPw');
    if (p.auth_required && !S.password_set && !p.new_password) return toast('Сначала придумайте пароль');
    const r = await saveSettings(p, p.auth_required ? 'Пароль включён' : 'Вход без пароля');
    if (r.ok) { if (p.new_password) S.password_set = true; $('#logout').hidden = !p.auth_required; rSettings(); }
  };
  $('#sExp').onclick = e => { if (demo) { e.preventDefault(); copyCsv(); } };
  $('#sCopy').onclick = copyCsv;
}

boot();
}
