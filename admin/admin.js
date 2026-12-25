{
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NB = '\u00a0';
const rub = n => (Math.round(+n) || 0).toLocaleString('ru-RU') + NB + '₽';
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// «сегодня» по часам сервера (Пермь), чтобы даты совпадали с заявками
let shift = 0;
const nowD = () => new Date(Date.now() + shift);
const today = () => ymd(nowD());
const plus = n => { const d = nowD(); d.setDate(d.getDate() + n); return ymd(d); };
const fmtDate = s => { if (!s) return ''; const [d, t] = String(s).split(' '); const [y, m, dd] = d.split('-'); return `${dd}.${m}${y !== today().slice(0, 4) ? '.' + y : ''}${t ? ' ' + t.slice(0, 5) : ''}`; };
const dayName = s => !s ? 'Без даты' : s === today() ? 'Сегодня' : s === plus(1) ? 'Завтра' : s === plus(-1) ? 'Вчера' : fmtDate(s);
const parse = s => new Date(String(s).replace(' ', 'T'));
const plural = (n, a, b, c) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? a : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? b : c}`;
const list = v => Array.isArray(v) ? v : [];

const ST = [['new', 'Новая'], ['work', 'В работе'], ['visit', 'Выезд'], ['estimate', 'Смета'], ['contract', 'Договор'], ['done', 'Выполнено'], ['lost', 'Отказ']];
const stName = k => (ST.find(s => s[0] === k) || [, k])[1];
const OST = [['draft', 'Черновик'], ['sent', 'Смета у клиента'], ['approved', 'Согласован'], ['work', 'В работе'], ['done', 'Выполнен'], ['cancelled', 'Отменён']];
const ostName = k => (OST.find(s => s[0] === k) || [, k])[1];
const TYPES = { consult: 'Консультация и выезд', project: 'Хочу так же', service: 'Услуга', calc: 'Калькулятор', nursery: 'Питомник', chat: 'Чат с Фёдором', manual: 'Вручную' };
const typeName = t => Object.hasOwn(TYPES, t) ? TYPES[t] : '';
const SCORE = { hot: 'Горячая', warm: 'Тёплая', cold: 'Обычная' };
const SRC = { direct: 'Прямой заход', yandex: 'Яндекс', 'yandex.ru': 'Яндекс', 'ya.ru': 'Яндекс', google: 'Google', 'google.com': 'Google', vk: 'ВКонтакте', 'vk.com': 'ВКонтакте', avito: 'Авито', 'avito.ru': 'Авито', telegram: 'Telegram', 't.me': 'Telegram', '2gis': '2ГИС', '2gis.ru': '2ГИС', qr: 'QR / листовка' };
const srcName = s => Object.hasOwn(SRC, s) ? SRC[s] : s || 'Не известно';
const srcOf = l => ((l.payload || {}).utm || {}).source || (l.type === 'manual' ? 'Вручную' : 'direct');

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


/* ================= Данные и запуск ================= */
let db = { leads: [], trash: [], clients: [], orders: [], tasks: [], notice: null }, log = [], S = {}, view = 'overview', mode = 'board', online = true;
let leads = db.leads; // короткое имя для отчётов
const demo = API.demo;
try { mode = localStorage.getItem('crm_mode') || (innerWidth < 700 ? 'list' : 'board'); } catch (e) {}
const toast = (t, ms) => { const el = $('#toast'); el.textContent = t; const top = $('dialog[open]:last-of-type') || document.body; top.appendChild(el); el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { el.hidden = true; document.body.appendChild(el); }, ms || 3200); };
const copy = (t, msg) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast(msg), () => toast('Браузер не дал скопировать'));
const val = id => $(id).value.trim();
const mgrs = () => list(S.managers).filter(Boolean);
const clientOf = id => db.clients.find(c => c.id == id);
const leadOf = id => db.leads.find(l => l.id == id);
const orderOf = id => db.orders.find(o => o.id == id);
const openTasks = f => db.tasks.filter(t => !t.done_at && (!t.lead_id || leadOf(t.lead_id)) && (!f || f(t)));
const nextTask = l => openTasks(t => t.lead_id == l.id)[0];

async function boot() {
  $('#demo').hidden = !demo; if (demo) $$('a[target=_blank][href="../index.html"]').forEach(x => x.removeAttribute('target')); if (demo && !API.durable()) $('#demo').textContent = 'Демо: этот браузер не даёт сохранять данные надолго. Изменения видны, пока открыта эта вкладка: и в CRM, и на страницах сайта. После перезагрузки вкладки всё вернётся к примеру.';
  const me = await API.call('me');
  if (!me.ok) { $('#app').hidden = false; $('#view').innerHTML = `<p class="empty">${esc(me.error || 'Сервер не отвечает')}. <button class="btn sm" onclick="location.reload()">Обновить</button></p>`; return; }
  if (me.authed) return start();
  askLogin(!me.configured);
}
/* вход: окно поверх CRM, чтобы не потерять набранное, если время входа вышло */
const lg = $('#login');
lg.addEventListener('cancel', e => e.preventDefault());
function askLogin(setup) {
  if (lg.open) return;
  lg.dataset.setup = setup ? '1' : '';
  $('#lgTitle').textContent = setup ? 'Первый вход' : 'CRM';
  $('#loginHint').textContent = setup ? 'Придумайте пароль. Код нужен один раз: он записан на хостинге в файле data/config.php.' : 'Введите пароль.';
  $('#codeRow').hidden = !setup; $('#code').required = setup; $('#pwd').autocomplete = setup ? 'new-password' : 'current-password'; $('#pwd').minLength = setup ? 8 : 0;
  $('#lgBtn').textContent = setup ? 'Создать пароль и войти' : 'Войти';
  lg.showModal();
}
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); const err = $('#loginErr'), b = $('#lgBtn'); err.hidden = true; b.disabled = true;
  const r = await API.call(lg.dataset.setup ? 'setup' : 'login', { password: $('#pwd').value, code: val('#code'), remember: $('#remember').checked });
  b.disabled = false;
  if (!r.ok) { err.hidden = false; err.textContent = r.error || 'Ошибка'; return; }
  $('#pwd').value = ''; lg.close(); if ($('#app').hidden) start(); else { await reload(); toast('Вы снова вошли, продолжайте'); }
});
document.addEventListener('crm:401', () => askLogin(false));
$('#logout').onclick = async () => { await API.call('logout', {}); location.reload(); };

async function start() {
  $('#app').hidden = false; $('#logout').hidden = demo;
  await Promise.all([reload(), loadSettings()]);
  route();
  setInterval(refresh, 45000);
  document.addEventListener('visibilitychange', refresh);
}
const DATA_VIEWS = ['overview', 'leads', 'orders', 'clients', 'tasks'];
async function refresh() {
  if (document.hidden) return;
  const was = db.leads[0] ? db.leads[0].id : 0;
  if (!await reload()) return;
  const fresh = db.leads.filter(l => l.id > was && l.type !== 'manual');
  if (fresh.length) toast(fresh.length > 1 ? `Новых заявок: ${fresh.length}` : `Новая заявка: ${fresh[0].name || fresh[0].phone}`, 6000);
  // не трогаем экран, пока человек печатает или открыл карточку
  if (DATA_VIEWS.includes(view) && !$('dialog[open]') && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName) && !dragId) render();
}
async function reload() {
  const r = await API.call('state');
  if (r.ok) { db = { leads: r.leads, trash: r.trash, clients: r.clients, orders: r.orders, tasks: r.tasks, notice: r.last_notice }; leads = db.leads; log = r.agent_log || []; if (!demo && r.now) { shift = Math.round((parse(r.now) - Date.now()) / 60000) * 60000; } }
  online = r.ok || r.status === 401; $('#offline').hidden = online; badge(); return r.ok;
}
async function loadSettings() { const r = await API.call('admin_settings'); if (r.ok) { S = r.settings || {}; S.agents = r.agents || {}; } }
function badge() {
  const n = db.leads.filter(l => l.status === 'new').length, t = openTasks(x => x.due_date && x.due_date <= today()).length;
  $('#navNew').hidden = !n; $('#navNew').textContent = n; $('#navTasks').hidden = !t; $('#navTasks').textContent = t;
  document.title = (n ? `(${n}) ` : '') + 'CRM — Эксклюзивный ландшафт';
}
// Любое изменение: сохранить, при ошибке сказать, при успехе перечитать данные
async function act(action, data, msg) {
  const r = await API.call(action, data);
  if (!r.ok) { if (r.status !== 401) toast(r.error || 'Не сохранилось', 5000); return r; }
  await reload(); if (msg) toast(msg); return r;
}
const update = (id, fields, msg) => act('lead_update', { id, fields }, msg);
async function saveSettings(patch, msg, more) {
  const r = await API.call('settings_save', Object.assign({ settings: patch }, more));
  if (r.ok) { Object.assign(S, patch); ['tg_token', 'ai_key'].forEach(k => delete S[k]); if (r.content_rev !== undefined) S.content_rev = r.content_rev; if (r.ai_key_set !== undefined) S.ai_key_set = r.ai_key_set; toast(msg || 'Сохранено'); }
  else if (r.status !== 401) toast(r.error || 'Не сохранилось', 5000);
  return r;
}

/* ---------- меню ---------- */
const TITLES = { overview: 'Обзор', leads: 'Заявки', orders: 'Заказы', clients: 'Клиенты', tasks: 'Задачи', landing: 'Лендинг', pet: 'Фёдор', promo: 'Продвижение', agents: 'Агенты', settings: 'Настройки' };
const VIEWS = { overview: () => rOverview(), leads: () => rLeads(), orders: () => rOrders(), clients: () => rClients(), tasks: () => rTasks(), landing: () => rLanding(), pet: () => rPet(), promo: () => rPromo(), agents: () => rAgents(), settings: () => rSettings() };
const side = o => { $('#side').classList.toggle('open', o); $('#shade').hidden = !o; };
function route() {
  const h = location.hash.slice(1), m = h.match(/^(lead|order|client)-(\d+)$/); // ссылка из уведомления сразу открывает карточку
  if (m) { history.replaceState(null, '', '#' + m[1] + 's'); route(); ({ lead: openLead, order: openOrder, client: openClient })[m[1]](+m[2]); return; }
  view = Object.hasOwn(TITLES, h) ? h : 'overview';
  $$('#nav a').forEach(a => { const on = a.dataset.v === view; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  $('#title').textContent = TITLES[view]; side(false); render(); scrollTo(0, 0);
}
addEventListener('hashchange', route);
$('#burger').onclick = () => side(!$('#side').classList.contains('open'));
$('#shade').onclick = () => side(false);
function render() { const v = $('#view'); v.oninput = v.onclick = null; VIEWS[view](); }

// Открытие карточек из любого места
document.addEventListener('click', e => {
  if (e.target.closest('a,[data-stop]') && !e.target.closest('[data-open]')) return;
  const el = e.target.closest('[data-open]'); if (!el) return;
  const [k, id] = el.dataset.open.split(':'); ({ lead: openLead, order: openOrder, client: openClient })[k](+id);
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-open]')) e.target.click(); });
document.addEventListener('change', async e => {
  const c = e.target.closest('input[data-task]'); if (!c) return;
  const r = await act('task_done', { id: +c.dataset.task, done: c.checked }, c.checked ? 'Сделано' : 'Вернул в список');
  if (!r.ok) c.checked = !c.checked; else if (drawerFn) drawerFn(); else render();
});
const tel = p => String(p || '').replace(/[^\d+]/g, '');
const callBtn = (p, label) => p ? `<a class="btn sm line call-b" href="tel:${esc(tel(p))}" aria-label="Позвонить ${esc(p)}">${label || 'Позвонить'}</a>` : '';
const taskRow = (t, ctx) => {
  const c = clientOf(t.client_id), late = !t.done_at && t.due_date && t.due_date < today();
  const to = t.lead_id && leadOf(t.lead_id) ? 'lead:' + t.lead_id : t.order_id && orderOf(t.order_id) ? 'order:' + t.order_id : t.client_id ? 'client:' + t.client_id : '';
  return `<div class="trow ${t.done_at ? 'done' : ''}"><input type="checkbox" data-task="${t.id}" ${t.done_at ? 'checked' : ''} aria-label="Сделано: ${esc(t.title)}">
    <${to && !ctx ? `button type="button" class="link" data-open="${to}"` : 'span'}><b>${esc(t.title)}</b><small class="${late ? 'bad' : ''}">${[t.due_date ? (late ? 'Просрочено: ' : '') + dayName(t.due_date) + (t.due_time ? ', ' + t.due_time : '') : '', !ctx && c ? c.name || c.phone : '', t.manager].filter(Boolean).map(esc).join(' · ')}</small></${to && !ctx ? 'button' : 'span'}>
    ${!ctx && c ? callBtn(c.phone) : ''}${ctx ? `<button type="button" class="ib" data-tdel="${t.id}" aria-label="Удалить задачу">✕</button>` : ''}</div>`;
};

/* ================= Обзор ================= */
function readiness() {
  const co = Object.assign({}, SITE_DEFAULT.company, S.company), L = S.launch || {}, C = Object.assign({}, SITE_DEFAULT, S.content || {}), old = list(C.plants).filter(p => ['plants/astilbe.jpg', 'plants/tradescantia.jpg'].includes(p.img)).map(p => p.name);
  return [
    [S.notify_email || (S.tg_token_set && S.tg_chat), 'Уведомления о новых заявках', 'Укажите почту или Telegram, иначе заявку можно пропустить.', '#settings'],
    [co.legal, 'Кто оператор персональных данных', 'ИП или ООО с ИНН для политики и согласия на сайте.', '#settings'],
    [co.hours, 'Часы работы', 'Клиент увидит их после заявки: будет знать, когда ждать звонка.', '#settings'],
    [L.rates, 'Цены калькулятора', 'Сейчас примерные. Проверьте каждую и отметьте галочкой.', '#landing', 'rates'],
    ...(old.length ? [[false, 'Свои фото: ' + old.join(', '), 'Сейчас стоят снимки с упаковки с чужими надписями.', '#landing']] : []),
    [(S.promo || {}).metrika_id, 'Яндекс Метрика', 'Номер счётчика, чтобы видеть посещения.', '#promo']
  ];
}
function rOverview() {
  const t = today(), now = nowD();
  const fresh = db.leads.filter(l => l.status === 'new'), due = openTasks(x => x.due_date && x.due_date <= t);
  const month = db.leads.filter(l => now - parse(l.created_at) < 30 * 864e5), live = db.orders.filter(o => ['approved', 'work', 'done'].includes(o.status));
  const debt = live.reduce((a, o) => a + Math.max(0, o.total - o.paid), 0), won = db.leads.filter(l => ['contract', 'done'].includes(l.status));
  const days = [...Array(14)].map((_, i) => { const k = plus(i - 13); return [k, +k.slice(8), db.leads.filter(l => l.created_at.startsWith(k)).length]; });
  const max = Math.max(1, ...days.map(d => d[2]));
  const srcs = new Map(); db.leads.forEach(l => { const s = srcName(srcOf(l)); srcs.set(s, (srcs.get(s) || 0) + 1); });
  const srcList = [...srcs].sort((a, b) => b[1] - a[1]).slice(0, 8), smax = Math.max(1, ...srcList.map(s => s[1]));
  const rd = readiness(), left = rd.filter(x => !x[0]).length;
  const kpi = (n, txt, href, hot) => `<a class="kpi ${hot ? 'hot' : ''}" href="${href}"><b>${n}</b><span>${txt}</span></a>`;
  $('#view').innerHTML = `
    <div class="kpis">${kpi(fresh.length, 'новых заявок ждут звонка', '#leads', fresh.length)}${kpi(due.length, 'дел на сегодня', '#tasks', due.length)}${kpi(month.length, 'заявок за 30 дней', '#leads')}${kpi(rub(live.reduce((a, o) => a + o.total, 0)), 'в согласованных заказах', '#orders')}${kpi(rub(debt), 'осталось получить', '#orders')}</div>
    <div class="cols">
      <section class="card"><h2>Позвонить новым</h2>
        <div class="rows">${fresh.slice(0, 8).map(l => `<div class="row"><button type="button" class="link" data-open="lead:${l.id}"><b>${esc(l.name || 'Без имени')}</b><small>${esc(l.source_label || typeName(l.type))} · ${fmtDate(l.created_at)}</small></button>${callBtn(l.phone)}</div>`).join('') || '<p class="muted">Все новые заявки обработаны 🌿</p>'}</div>${fresh.length > 8 ? `<p><a href="#leads">Ещё ${fresh.length - 8} →</a></p>` : ''}</section>
      <section class="card"><h2>Дела на сегодня</h2>${due.slice(0, 8).map(x => taskRow(x)).join('') || '<p class="muted">На сегодня дел нет</p>'}<p><a href="#tasks">${due.length > 8 ? `Ещё ${due.length - 8}, все` : 'Все'} задачи →</a></p></section>
    </div>
    ${left ? `<section class="card"><h2>До запуска сайта: ${plural(left, 'дело', 'дела', 'дел')}</h2><div class="ready">${rd.map(([ok, n, d, href, chk]) => `<div class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : ''}</i><span><b>${esc(n)}</b>${ok ? '' : `<small>${esc(d)}</small>`}</span>${ok ? '' : `<a href="${href}">Открыть</a>${chk ? `<button type="button" class="btn sm line" data-ready="${chk}">Проверено</button>` : ''}`}</div>`).join('')}</div></section>` : ''}
    <div class="cols">
      <section class="card"><h2>Заявки за 14 дней</h2>
        <div class="days">${days.map(([k, d, n]) => `<div class="${k === t ? 'today' : ''}" title="${fmtDate(k)}: ${plural(n, 'заявка', 'заявки', 'заявок')}"><em>${n || ''}</em><i style="height:${n / max * 100}%"></i>${d}</div>`).join('')}</div></section>
      <section class="card"><h2>Откуда приходят</h2>
        <div class="bars">${srcList.map(([s, n]) => `<div class="bar"><span>${esc(s)}</span><span class="tr"><i style="width:${n / smax * 100}%"></i></span><b>${n}</b></div>`).join('') || '<p class="muted">Пока нет данных</p>'}</div>
        <p class="small">До договора дошли ${won.length} из ${plural(db.leads.length, 'заявки', 'заявок', 'заявок')}.</p></section>
      <section class="card"><h2>Что сделали агенты</h2>${feed(log.slice(0, 6))}<p><a href="#agents">Все агенты →</a></p></section>
    </div>`;
  $$('[data-ready]').forEach(b => b.onclick = async () => { const r = await saveSettings({ launch: Object.assign({}, S.launch, { [b.dataset.ready]: true }) }, 'Отметил'); if (r.ok) render(); });
}
const AG = Object.fromEntries(AGENTS.map(a => [a[0], a]));
const feed = arr => `<div class="feed">${arr.map(e => `<div><time>${fmtDate(e.at)}</time>${e.lead_id && leadOf(e.lead_id) ? `<button type="button" class="link" data-open="lead:${e.lead_id}">` : '<span>'}${(AG[e.agent] || ['', '•'])[1]} ${esc(e.text)}${e.lead_id && leadOf(e.lead_id) ? '</button>' : '</span>'}</div>`).join('') || '<p class="muted">Пока ничего</p>'}</div>`;

/* ================= Заявки ================= */
const digits = s => String(s || '').replace(/\D/g, '');
// поиск по словам и по телефону в любом написании
function match(q, texts, phone) {
  q = q.trim().toLowerCase().replace(/ё/g, 'е'); if (!q) return true;
  const d = digits(q); if (d.length >= 4 && d.length >= q.replace(/[\s()+\-]/g, '').length && digits(phone).includes(d.length === 11 ? d.slice(1) : d)) return true;
  const hay = texts.join(' ').toLowerCase().replace(/ё/g, 'е'); return q.split(/\s+/).every(w => hay.includes(w));
}
const chosen = p => [...list(p.works).length ? list(p.works) : list(p.items), ...list(p.plants).map(x => `${x.name} × ${x.qty}`)].map(String);
function filtered() {
  const F = rLeads, src = F.t === 'trash' ? db.trash : db.leads;
  return src.filter(l => (!F.t || F.t === 'trash' || l.type === F.t) && (!F.m || l.manager === F.m) && match(F.q || '', [l.id, l.name, l.phone, l.message, l.address, l.source_label, ...chosen(l.payload || {}), ...list(l.notes).filter(n => n.kind === 'note').map(n => n.text)], l.phone));
}
function rLeads() {
  $('#view').innerHTML = `
    <div class="tools">
      <span class="seg" role="group" aria-label="Вид"><button data-m="board" aria-pressed="${mode === 'board'}" class="${mode === 'board' ? 'on' : ''}">Воронка</button><button data-m="list" aria-pressed="${mode === 'list'}" class="${mode === 'list' ? 'on' : ''}">Список</button></span>
      <input type="search" id="q" placeholder="Имя, телефон, растение, заметка" aria-label="Поиск" value="${esc(rLeads.q || '')}">
      <select id="fType" aria-label="Тип заявки"><option value="">Все заявки</option>${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${rLeads.t === k ? 'selected' : ''}>${v}</option>`).join('')}<option value="trash" ${rLeads.t === 'trash' ? 'selected' : ''}>Корзина (${db.trash.length})</option></select>
      ${mgrs().length ? `<select id="fMgr" aria-label="Ответственный"><option value="">Все менеджеры</option>${mgrs().map(m => `<option ${rLeads.m === m ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>` : ''}
    </div>
    <div id="lv"></div>`;
  $('.seg').onclick = e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; try { localStorage.setItem('crm_mode', mode); } catch (er) {} rLeads(); };
  $('#q').oninput = e => { rLeads.q = e.target.value; drawLeads(); };
  $('#fType').onchange = e => { rLeads.t = e.target.value; drawLeads(); };
  if ($('#fMgr')) $('#fMgr').onchange = e => { rLeads.m = e.target.value; drawLeads(); };
  drawLeads();
}
const nothing = (q, txt) => q ? `<p class="empty">Ничего не найдено. <button type="button" class="btn sm line" id="qReset">Сбросить поиск</button></p>` : `<p class="empty">${txt}</p>`;
function bindReset(F, r) { const b = $('#qReset'); if (b) b.onclick = () => { F.q = F.t = F.m = ''; r(); }; }
const when = l => { const n = nextTask(l); return n && n.due_date ? [`${dayName(n.due_date)}${n.due_time ? ', ' + n.due_time : ''}: ${n.title}`, n.due_date <= today()] : ['', false]; };
function drawLeads() {
  const L = filtered();
  if (rLeads.t === 'trash') {
    $('#lv').innerHTML = `<section class="card"><p class="small">Удалённые заявки хранятся 30 дней, потом стираются совсем.</p><div class="rows">${L.map(l => `<div class="row"><span><b>${esc(l.name || 'Без имени')}</b><small>№${l.id} · ${esc(l.phone)} · удалена ${fmtDate(l.deleted_at)}</small></span><span class="tools"><button type="button" class="btn sm line" data-back="${l.id}">Вернуть</button><button type="button" class="btn sm danger" data-purge="${l.id}">Стереть</button></span></div>`).join('') || '<p class="muted">Корзина пуста</p>'}</div></section>`;
    $$('[data-back]').forEach(b => b.onclick = async () => { if ((await act('lead_restore', { id: +b.dataset.back }, 'Заявка возвращена')).ok) rLeads(); });
    $$('[data-purge]').forEach(b => sure(b, 'Стереть навсегда?', async () => { if ((await act('lead_purge', { id: +b.dataset.purge }, 'Стёрто')).ok) rLeads(); })); return;
  }
  if (!L.length) { $('#lv').innerHTML = nothing(rLeads.q || rLeads.t || rLeads.m, 'Заявок пока нет. Они появятся здесь, как только кто-то заполнит форму на сайте.'); bindReset(rLeads, rLeads); return; }
  if (mode === 'board') {
    $('#lv').innerHTML = `<div class="board">${ST.map(([k, n]) => { const items = L.filter(l => l.status === k), sum = items.reduce((a, l) => a + (+l.amount || 0), 0); return `<div class="col" data-st="${k}"><h3>${n} <span>${items.length}${sum ? ' · ' + rub(sum) : ''}</span></h3>${items.map(l => {
      const [w, hot] = when(l);
      return `<button type="button" class="lc" draggable="true" data-open="lead:${l.id}"><b><span>${esc(l.name || 'Без имени')}</span>${SCORE[l.score] && l.score !== 'cold' ? `<span class="sc sc-${esc(l.score)}">${SCORE[l.score]}</span>` : ''}</b><span class="src">${esc(l.source_label || typeName(l.type))}</span>${w ? `<span class="nx ${hot ? 'due' : ''}">${esc(w)}</span>` : ''}<span class="meta"><span>${esc(l.manager || l.phone)}</span><span>${l.amount ? rub(l.amount) : fmtDate(l.created_at)}</span></span></button>`;
    }).join('')}</div>`; }).join('')}</div>`;
  } else {
    $('#lv').innerHTML = `<table class="stack"><thead><tr><th>№</th><th>Клиент</th><th>Откуда</th><th>Статус</th><th>Дальше</th><th>Ответственный</th><th>Сумма</th></tr></thead><tbody>${L.map(l => { const [w, hot] = when(l); return `
      <tr data-open="lead:${l.id}" tabindex="0"><td>${l.id}<br><small>${fmtDate(l.created_at)}</small></td><td><b>${esc(l.name || 'Без имени')}</b><br>${esc(l.phone)}</td><td>${esc(l.source_label || typeName(l.type))}</td><td><span class="tag s-${esc(l.status)}">${stName(l.status)}</span></td><td class="${hot ? 'due' : ''}">${esc(w)}</td><td>${esc(l.manager || '')}</td><td>${l.amount ? rub(l.amount) : ''}</td></tr>`; }).join('')}</tbody></table>`;
  }
}
let dragId = null;
$('#view').addEventListener('dragstart', e => { const c = e.target.closest('.lc'); if (c) { dragId = +c.dataset.open.split(':')[1]; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(dragId)); } });
$('#view').addEventListener('dragover', e => { const col = e.target.closest('.col'); if (col && dragId) { e.preventDefault(); $$('.col.over').forEach(c => c.classList.remove('over')); col.classList.add('over'); } });
$('#view').addEventListener('drop', async e => { const col = e.target.closest('.col'); if (!col || !dragId) return; e.preventDefault(); const id = dragId, st = col.dataset.st; dragId = null; if (leadOf(id) && leadOf(id).status !== st) await update(id, { status: st }, stName(st)); drawLeads(); });
$('#view').addEventListener('dragend', () => { dragId = null; $$('.col.over').forEach(c => c.classList.remove('over')); });
// опасная кнопка срабатывает со второго нажатия
function sure(b, q, fn) { const t = b.textContent; b.onclick = () => { if (b.dataset.sure) return fn(); b.dataset.sure = '1'; b.textContent = q; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = t; } }, 3500); }; }

/* ================= Карточки (общая панель справа) ================= */
const dr = $('#drawer'); let drawerFn = null, orderDirty = false;
function closeDrawer(force) {
  if (orderDirty && !force) { toast('В заказе есть несохранённые изменения. Нажмите ещё раз, чтобы закрыть без сохранения', 4500); orderDirty = false; setTimeout(() => { if (dr.open && drawerFn === openOrder.cur) orderDirty = true; }, 4500); return; }
  orderDirty = false; dr.close();
}
dr.addEventListener('click', e => { if (e.target === dr || e.target.closest('[data-close]')) closeDrawer(); });
dr.addEventListener('cancel', e => { e.preventDefault(); closeDrawer(); });
dr.addEventListener('close', () => { drawerFn = null; if (!lg.open && DATA_VIEWS.includes(view)) render(); });
// Перерисовка карточки не теряет набранный текст, прокрутку и курсор
function drawer(htm, fn, key) {
  const same = dr.open && dr.dataset.key === key, keep = {}, top = dr.scrollTop, foc = document.activeElement && document.activeElement.id;
  if (same) $$('#drIn [data-draft]').forEach(i => { if (i.value !== i.defaultValue || i.tagName === 'SELECT') keep[i.id] = i.value; });
  $('#drIn').innerHTML = htm; dr.dataset.key = key; drawerFn = fn;
  if (same) { Object.entries(keep).forEach(([id, v]) => { const i = document.getElementById(id); if (i) i.value = v; }); }
  if (!dr.open) dr.showModal();
  dr.scrollTop = same ? top : 0; if (same && foc) { const f = document.getElementById(foc); if (f) f.focus({ preventScroll: true }); }
}
const histHtml = notes => list(notes).slice().sort((a, b) => a.at < b.at ? 1 : -1).map(n => `<div class="note ${n.kind === 'note' ? '' : 'status'}"><time>${fmtDate(n.at)}${n.from ? ' · ' + esc(n.from) : ''}</time>${esc(n.text)}</div>`).join('') || '<span class="muted">Пока пусто</span>';
const mgrField = (id, v) => `<label class="fld">Ответственный${mgrs().length ? `<select id="${id}"><option value="">—</option>${[...new Set([...mgrs(), v].filter(Boolean))].map(m => `<option ${m === v ? 'selected' : ''}>${esc(m)}</option>`).join('')}</select>` : `<input id="${id}" value="${esc(v || '')}" placeholder="Имя">`}</label>`;
const contactBtns = phone => { const wa = API.normPhone(phone); return `<div class="call"><a class="btn" href="tel:${esc(tel(phone))}">Позвонить ${esc(phone)}</a>${wa ? `<a class="btn line" href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a><a class="btn line" href="https://t.me/+${wa}" target="_blank" rel="noopener">Telegram</a>` : ''}</div>`; };
const mapLink = a => a ? `<a href="https://yandex.ru/maps/?text=${encodeURIComponent(/перм/i.test(a) ? a : 'Пермский край, ' + a)}" target="_blank" rel="noopener">Показать на карте</a>` : '';
const taskForm = title => `<form class="addtask" id="tForm"><input id="tTitle" data-draft placeholder="Что сделать" aria-label="Что сделать" value="${esc(title || '')}" required maxlength="200"><input id="tDate" data-draft type="date" aria-label="Дата" value="${today()}"><input id="tTime" data-draft type="time" aria-label="Время"><button class="btn sm">Добавить</button></form>`;
function bindTasks(link, fn) {
  $$('#drIn [data-tdel]').forEach(b => b.onclick = async () => { if ((await act('task_delete', { id: +b.dataset.tdel }, 'Задача удалена')).ok) fn(); });
  $('#tForm').onsubmit = async e => { e.preventDefault(); const r = await act('task_save', Object.assign({ title: val('#tTitle'), due_date: $('#tDate').value, due_time: $('#tTime').value }, link), 'Задача добавлена'); if (r.ok) { ['#tTitle', '#tTime'].forEach(i => $(i).value = $(i).defaultValue); fn(); } };
}
const orderRow = o => `<button type="button" class="orow" data-open="order:${o.id}"><span><b>${esc(o.title || 'Заказ')} №${o.id}</b><small>${fmtDate(o.created_at)}${o.total > o.paid && !['draft', 'sent', 'cancelled'].includes(o.status) ? ' · осталось ' + rub(o.total - o.paid) : ''}</small></span><span><span class="tag o-${esc(o.status)}">${ostName(o.status)}</span><b>${rub(o.total)}</b></span></button>`;

/* ---------- заявка ---------- */
function script(l) {
  const ag = S.agents || {}; if (ag.scripts && ag.scripts.on === false) return '';
  const own = S.scripts || {}, tpl = (Object.hasOwn(own, l.type) ? own[l.type] : Object.hasOwn(SCRIPTS_DEFAULT, l.type) ? SCRIPTS_DEFAULT[l.type] : '') || '';
  const p = l.payload || {}, put = { source: (l.source_label || '').replace(/^[^:]+:\s*/, ''), total: p.total || 'сумму', items: chosen(p).join(', ') || 'растения', name: l.name || '' };
  return tpl.replace(/\{(source|total|items|name)\}/g, (_, k) => put[k]);
}
function openLead(id) {
  const l = leadOf(id); if (!l) { toast('Заявка удалена или не найдена'); return; }
  const p = l.payload || {}, again = () => leadOf(id) ? openLead(id) : closeDrawer(true);
  const prev = db.leads.filter(x => x.client_id === l.client_id && x.id !== l.id), ords = db.orders.filter(o => o.lead_id == l.id), tasks = openTasks(t => t.lead_id == l.id), sc = script(l), ch = chosen(p);
  const know = [p.area ? p.area + ' сот.' : '', p.state, p.region, p.budget ? 'бюджет ' + rub(p.budget) : ''].filter(Boolean).join(', ');
  drawer(`
    <button class="x" type="button" data-close aria-label="Закрыть">×</button>
    <div class="dr-head"><h2>${esc(l.name || 'Без имени')}</h2><span class="muted">Заявка №${l.id} · ${fmtDate(l.created_at)} · ${esc(l.source_label || typeName(l.type))}${srcOf(l) !== 'direct' && l.type !== 'manual' ? ' · ' + esc(srcName(srcOf(l))) : ''}</span>
      <div class="tools"><span class="tag s-${esc(l.status)}">${stName(l.status)}</span>${prev.length ? `<button type="button" class="linkb" data-open="client:${l.client_id}">Обращается ${prev.length + 1}-й раз, история клиента</button>` : `<button type="button" class="linkb" data-open="client:${l.client_id}">Карточка клиента</button>`}</div></div>
    ${contactBtns(l.phone)}
    ${l.message ? `<div class="box quote">${esc(l.message)}</div>` : ''}
    ${ch.length || p.total || know ? `<div class="box">${ch.length ? `<b>${list(p.plants).length && !list(p.works).length ? 'Растения' : 'Что выбрал'}</b><ul>${ch.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${p.total ? `<p>Расчёт на сайте: <b>${esc(p.total)}</b></p>` : ''}${know ? `<p class="muted">${esc(know)}</p>` : ''}</div>` : ''}
    ${sc ? `<details class="box script" ${l.status === 'new' ? 'open' : ''}><summary>💬 Что сказать</summary>${esc(sc)}</details>` : ''}
    <div class="box out-b"><b>Чем закончился разговор?</b><div class="outs"><button type="button" data-o="miss">Не взяли трубку</button><button type="button" data-o="visit">Договорились о выезде</button><button type="button" data-o="think">Думает</button><button type="button" data-o="lost">Отказ</button></div><form id="oForm" hidden></form></div>
    <section><h3>Что дальше</h3>${tasks.map(t => taskRow(t, 1)).join('') || '<p class="muted small">Задач нет. Поставьте следующую, чтобы не забыть про клиента.</p>'}${taskForm()}</section>
    <section><h3>Заказы и сметы</h3>${ords.map(orderRow).join('')}<button type="button" class="btn ${ords.length ? 'line' : ''} sm" id="oNew">${ords.length ? '+ Ещё заказ' : list(p.lines).length ? 'Составить смету из заявки' : '+ Составить смету'}</button></section>
    <section><h3>Данные</h3><div class="grid2">
      <label class="fld">Статус<select id="dSt">${ST.map(([k, n]) => `<option value="${k}" ${k === l.status ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld">Оценка<select id="dSc">${Object.entries(SCORE).map(([k, n]) => `<option value="${k}" ${k === l.score ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="fld">Имя<input id="dNm" value="${esc(l.name)}" maxlength="100"></label>
      <label class="fld">Телефон<input id="dPh" type="tel" value="${esc(l.phone)}"></label>
      <label class="fld">Адрес участка<input id="dAd" value="${esc(l.address || '')}" maxlength="200"></label>
      <label class="fld">Почта<input id="dEm" type="email" value="${esc(l.email || '')}"></label>
      ${mgrField('dMg', l.manager)}</div>${mapLink(l.address)}</section>
    <section><h3>История</h3><form class="addnote" id="noteForm"><textarea id="noteTxt" data-draft rows="2" placeholder="О чём договорились" aria-label="Заметка"></textarea><button class="btn">Записать</button></form>
      <div class="notes">${histHtml(l.notes)}</div></section>
    <button type="button" class="btn danger" id="dDel">Удалить заявку</button>`, again, 'lead' + id);
  const fields = { '#dSt': 'status', '#dSc': 'score', '#dNm': 'name', '#dPh': 'phone', '#dAd': 'address', '#dEm': 'email', '#dMg': 'manager' };
  Object.entries(fields).forEach(([s, k]) => $(s).onchange = async e => { const r = await update(l.id, { [k]: e.target.value.trim() }, 'Сохранено'); if (r.ok) again(); else if (r.status !== 401) e.target.value = l[k] || ''; });
  $('#noteForm').onsubmit = async e => { e.preventDefault(); const text = val('#noteTxt'); if (!text) return; const r = await act('note', { id: l.id, text }, 'Записал'); if (r.ok) { $('#noteTxt').value = ''; again(); } };
  bindTasks({ lead_id: l.id }, again);
  $('#oNew').onclick = () => openOrder(0, { lead_id: l.id, client_id: l.client_id, title: list(p.plants).length && !list(p.works).length ? 'Растения из питомника' : (l.source_label || '').startsWith('Услуга: ') ? l.source_label.slice(8) : '', address: l.address, manager: l.manager, items: ords.length ? [] : list(p.lines).map(x => Object.assign({}, x)) });
  $$('.outs button').forEach(b => b.onclick = () => outcome(l, b.dataset.o, again));
  $('#dDel').onclick = async () => { if ((await act('lead_delete', { id: l.id })).ok) { closeDrawer(true); toast('Заявка в корзине: Заявки → Корзина', 5000); } };
}
// Итог звонка: одним нажатием ставит статус, следующую задачу и запись в истории
function outcome(l, k, again) {
  const f = $('#oForm'), first = l.status === 'new' ? 'work' : l.status === 'lost' ? 'work' : null;
  $$('.outs button').forEach(b => b.classList.toggle('on', b.dataset.o === k)); f.hidden = false;
  const dt = (d, t) => `<div class="grid2"><label class="fld">Когда<input id="oD" type="date" value="${d}" required></label><label class="fld">Время<input id="oT" type="time" value="${t}"></label></div>`;
  f.innerHTML = { miss: `<p class="small">Поставлю задачу перезвонить.</p>${dt(plus(1), '')}`, visit: `${dt(plus(1), '12:00')}<label class="fld">Адрес участка<input id="oA" value="${esc(l.address || '')}" maxlength="200"></label>`, think: `<p class="small">Поставлю задачу узнать решение.</p>${dt(plus(3), '')}`, lost: '' }[k]
    + `<label class="fld">${k === 'lost' ? 'Почему отказ' : 'Заметка'}<input id="oN" maxlength="500" placeholder="${k === 'lost' ? 'Дорого, нашли других, передумали…' : 'Не обязательно'}"></label><button class="btn">Готово</button>`;
  f.querySelector('input').focus({ preventScroll: true });
  f.onsubmit = async e => {
    e.preventDefault(); const b = f.querySelector('.btn'); b.disabled = true;
    const n = val('#oN'), d = $('#oD') ? $('#oD').value : '', t = $('#oT') ? $('#oT').value : '', up = {};
    const st = { miss: first, visit: ['new', 'work', 'lost'].includes(l.status) ? 'visit' : null, think: first, lost: 'lost' }[k]; if (st) up.status = st;
    if ($('#oA') && val('#oA') !== (l.address || '')) up.address = val('#oA');
    const calls = [['note', { id: l.id, text: { miss: 'Не взяли трубку', visit: `Договорились о выезде: ${fmtDate(d)}${t ? ' в ' + t : ''}`, think: 'Думает', lost: 'Отказ' }[k] + (n ? '. ' + n : '') }]];
    if (Object.keys(up).length) calls.push(['lead_update', { id: l.id, fields: up }]);
    // прежние задачи «позвонить» с наступившим сроком этим звонком закрыты; при отказе закрываем все
    openTasks(x => x.lead_id == l.id && (k === 'lost' || (/^(позвонить|перезвонить|узнать)/i.test(x.title) && (!x.due_date || x.due_date <= today())))).forEach(x => calls.push(['task_done', { id: x.id, done: true }]));
    if (k !== 'lost') calls.push(['task_save', { lead_id: l.id, title: { miss: 'Перезвонить', visit: 'Выезд на участок', think: 'Узнать решение' }[k], due_date: d, due_time: t, manager: l.manager || '' }]);
    for (const [a, data] of calls) { const r = await API.call(a, data); if (!r.ok) { b.disabled = false; if (r.status !== 401) toast(r.error || 'Не сохранилось', 5000); await reload(); return; } }
    await reload(); toast(k === 'lost' ? 'Отказ записан' : `Записал, задача на ${dayName(d).toLowerCase()}`); again();
  };
}

/* ---------- заказ ---------- */
const KIND = { work: 'Работа', plant: 'Растение', material: 'Материал' };
function openOrder(id, draft) {
  const src = id ? orderOf(id) : draft; if (!src) { toast('Заказ не найден'); return; }
  const o = Object.assign({ status: 'draft', items: [], discount: 0, paid: 0, title: '', address: '', due_date: '', manager: '', comment: '' }, JSON.parse(JSON.stringify(src)));
  const c = clientOf(o.client_id) || {}, l = o.lead_id && leadOf(o.lead_id); orderDirty = !id && o.items.length > 0;
  const C = Object.assign({}, SITE_DEFAULT, S.content || {}), R = S.rates || C.rates || {};
  // подсказки названий с ценами сайта
  const book = new Map(); [...list(R.perSot).map(r => [r[1], +r[2], 'сот.', 'work']), ...list(R.fixed).map(r => [r[1], +r[2], 'шт.', 'work']), ...list(C.plants).map(p => [p.name, +p.price || 0, 'шт.', 'plant'])].forEach(x => book.set(x[0], x));
  drawer(`
    <button class="x" type="button" data-close aria-label="Закрыть">×</button>
    <div class="dr-head"><h2>${id ? 'Заказ №' + id : 'Новый заказ'}</h2><div class="tools"><button type="button" class="linkb" data-open="client:${c.id}">${esc(c.name || c.phone || 'Клиент')}</button>${l ? `<button type="button" class="linkb" data-open="lead:${l.id}">Заявка №${l.id}</button>` : ''}${callBtn(c.phone)}</div></div>
    <form id="ordForm" class="form">
      <div class="grid2"><label class="fld">Название<input id="oTitle" value="${esc(o.title)}" maxlength="200" placeholder="Например: цветник у входа"></label>
      <label class="fld">Статус<select id="oSt">${OST.map(([k, n]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      <datalist id="book">${[...book.keys()].map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="items" id="oItems"></div>
      <div class="tools">${Object.entries(KIND).map(([k, n]) => `<button type="button" class="btn line sm" data-addk="${k}">+ ${n}</button>`).join('')}</div>
      <div class="sumbox"><label>Скидка, ₽<input id="oDisc" type="number" min="0" step="1" inputmode="numeric" value="${o.discount || ''}" placeholder="0"></label><label>Оплачено, ₽<input id="oPaid" type="number" min="0" step="1" inputmode="numeric" value="${o.paid || ''}" placeholder="0"></label><p id="oTotal"></p></div>
      <div class="grid2"><label class="fld">Срок<input id="oDue" type="date" value="${esc(o.due_date)}"></label>${mgrField('oMg', o.manager)}</div>
      <label class="fld">Адрес<input id="oAddr" value="${esc(o.address)}" maxlength="200"></label>
      <label class="fld">Комментарий (клиент увидит его в смете)<textarea id="oCom" rows="2" maxlength="2000">${esc(o.comment)}</textarea></label>
      <div class="savebar"><button class="btn" id="oSave">${id ? 'Сохранить заказ' : 'Создать заказ'}</button><button type="button" class="btn line" id="oPrint">Печать сметы</button><button type="button" class="btn line" id="oCopy">Текст для мессенджера</button></div>
    </form>
    ${id ? `<section><h3>Задачи по заказу</h3>${openTasks(t => t.order_id == id).map(t => taskRow(t, 1)).join('')}${taskForm()}</section>
    <section><h3>История</h3><div class="notes">${histHtml([...db.leads, ...db.clients].flatMap(x => list(x.notes)).filter(n => n.order_id == id))}</div></section>
    <button type="button" class="btn danger" id="oDel">Удалить заказ</button>` : ''}`, null, 'order' + id);
  const again = () => { orderDirty = false; openOrder(id); }; drawerFn = openOrder.cur = id ? () => { if (!orderDirty) again(); } : null;
  const total = () => { const s = o.items.reduce((a, x) => a + Math.round((+x.qty || 0) * (+x.price || 0)), 0), d = Math.min(s, +$('#oDisc').value || 0), t = s - d, paid = +$('#oPaid').value || 0; $('#oTotal').innerHTML = `${d ? `<span>Сумма ${rub(s)}</span>` : ''}<b>Итого ${rub(t)}</b><span>${paid >= t && t ? 'Оплачен полностью' + (paid > t ? ', переплата ' + rub(paid - t) : '') : 'Осталось ' + rub(t - paid)}</span>`; return { s, d, t, paid }; };
  const rows = () => {
    $('#oItems').innerHTML = o.items.map((x, i) => `<div class="it" data-i="${i}"><input class="n" list="book" data-f="name" value="${esc(x.name)}" placeholder="${KIND[x.kind] || 'Позиция'}" aria-label="Название позиции ${i + 1}" maxlength="200"><label>Кол-во<input type="number" min="0" step="any" inputmode="decimal" data-f="qty" value="${esc(x.qty)}"></label><label>Ед.<input data-f="unit" value="${esc(x.unit || '')}" maxlength="12"></label><label>Цена, ₽<input type="number" min="0" step="1" inputmode="numeric" data-f="price" value="${x.price || ''}" placeholder="0"></label><output>${rub(x.qty * x.price)}</output><button type="button" class="ib del" data-rm aria-label="Убрать позицию">✕</button></div>`).join('') || '<p class="muted small">Добавьте работы, растения или материалы. Цены с сайта подставятся сами.</p>'; total();
  };
  rows();
  const F = $('#ordForm');
  F.addEventListener('input', e => {
    orderDirty = true; const it = e.target.closest('.it');
    if (it) { const x = o.items[+it.dataset.i], f = e.target.dataset.f; x[f] = f === 'qty' || f === 'price' ? Math.max(0, +e.target.value || 0) : e.target.value;
      if (f === 'name' && book.has(x.name)) { const b = book.get(x.name); x.kind = b[3]; if (!x.price && b[1]) { x.price = b[1]; it.querySelector('[data-f=price]').value = b[1]; } x.unit = b[2]; it.querySelector('[data-f=unit]').value = b[2]; }
      it.querySelector('output').textContent = rub(x.qty * x.price); }
    total();
  });
  F.addEventListener('click', e => {
    const a = e.target.closest('[data-addk]'), r = e.target.closest('[data-rm]');
    if (a) { o.items.push({ kind: a.dataset.addk, name: '', unit: 'шт.', qty: 1, price: 0 }); orderDirty = true; rows(); $$('#oItems .n').pop().focus(); }
    if (r) { o.items.splice(+r.closest('.it').dataset.i, 1); orderDirty = true; rows(); }
  });
  const grab = () => Object.assign({}, o, { title: val('#oTitle'), status: $('#oSt').value, discount: +$('#oDisc').value || 0, paid: +$('#oPaid').value || 0, due_date: $('#oDue').value, manager: val('#oMg'), address: val('#oAddr'), comment: val('#oCom'), items: o.items.filter(x => String(x.name).trim()) });
  F.onsubmit = async e => {
    e.preventDefault(); if (o.items.some(x => !String(x.name).trim() && x.price)) return toast('У одной из позиций нет названия');
    $('#oSave').disabled = true; const r = await act('order_save', grab(), id ? 'Заказ сохранён' : 'Заказ создан'); if ($('#oSave')) $('#oSave').disabled = false;
    if (r.ok) { orderDirty = false; openOrder(r.order.id); }
  };
  $('#oPrint').onclick = () => printOrder(grab(), c, total()); $('#oCopy').onclick = () => copy(orderText(grab(), total()), 'Скопировал. Вставьте клиенту в чат');
  if (id) { bindTasks({ order_id: id }, again); sure($('#oDel'), 'Точно удалить заказ?', async () => { if ((await act('order_delete', { id }, 'Заказ удалён')).ok) closeDrawer(true); }); }
}
const contactsNow = () => Object.assign({}, SITE_DEFAULT.contacts, S.contacts || {});
const qtyTxt = x => `${String(x.qty).replace('.', ',')} ${x.unit || ''}`.trim();
function orderText(o, t) {
  return [`${(Object.assign({}, SITE_DEFAULT.company, S.company)).name || 'Эксклюзивный ландшафт'}. ${o.title || 'Смета'}`, '', ...o.items.map((x, i) => `${i + 1}. ${x.name}: ${qtyTxt(x)}${x.price ? ` × ${rub(x.price)} = ${rub(x.qty * x.price)}` : ', цену уточним'}`), '', ...(t.d ? [`Скидка: ${rub(t.d)}`] : []), `Итого: ${t.t ? rub(t.t) : 'назовём после уточнения цен'}`, ...(t.paid ? [`Оплачено: ${rub(t.paid)}, осталось ${rub(Math.max(0, t.t - t.paid))}`] : []), ...(o.due_date ? [`Срок: ${fmtDate(o.due_date)}`] : []), ...(o.comment ? ['', o.comment] : []), '', `Вопросы: ${contactsNow().phone1 || ''}`].join('\n');
}
function printOrder(o, c, t) {
  const co = Object.assign({}, SITE_DEFAULT.company, S.company), k = contactsNow(), f = document.createElement('iframe'); f.className = 'printer'; f.title = 'Печать сметы';
  f.srcdoc = `<!DOCTYPE html><html lang="ru"><meta charset="utf-8"><title>Смета${o.id ? ' №' + o.id : ''}</title><style>body{font:14px/1.45 Arial,sans-serif;color:#14221a;margin:28px}h1{font-size:22px;margin:18px 0 4px}table{width:100%;border-collapse:collapse;margin:16px 0}th,td{border-bottom:1px solid #ccd5cc;padding:7px 6px;text-align:left;vertical-align:top}th{font-size:12px;color:#566a5d}td.r,th.r{text-align:right;white-space:nowrap}.t{text-align:right;font-size:16px}.m{color:#566a5d}</style>
    <b>${esc(co.name || 'Эксклюзивный ландшафт')}</b><div class="m">${[co.legal, k.phone1, k.email, k.address].filter(Boolean).map(esc).join('<br>')}</div>
    <h1>Смета${o.id ? ' №' + o.id : ''}${o.title ? ': ' + esc(o.title) : ''}</h1><div class="m">от ${today().split('-').reverse().join('.')}${o.due_date ? ', срок ' + o.due_date.split('-').reverse().join('.') : ''}</div>
    <p>Заказчик: ${[c.name, c.phone, o.address || c.address].filter(Boolean).map(esc).join(', ')}</p>
    <table><tr><th>№</th><th>Наименование</th><th class="r">Кол-во</th><th class="r">Цена</th><th class="r">Сумма</th></tr>${o.items.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.name)}</td><td class="r">${esc(qtyTxt(x))}</td><td class="r">${x.price ? rub(x.price) : 'уточним'}</td><td class="r">${x.price ? rub(x.qty * x.price) : ''}</td></tr>`).join('')}</table>
    ${t.d ? `<p class="t">Скидка: ${rub(t.d)}</p>` : ''}<p class="t"><b>Итого: ${t.t ? rub(t.t) : 'после уточнения цен'}</b></p>${t.paid ? `<p class="t">Оплачено: ${rub(t.paid)}, осталось ${rub(Math.max(0, t.t - t.paid))}</p>` : ''}${o.comment ? `<p>${esc(o.comment).replace(/\n/g, '<br>')}</p>` : ''}</html>`;
  $$('.printer').forEach(x => x.remove()); f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('Браузер не дал напечатать'); } }; document.body.appendChild(f);
}

/* ---------- клиент ---------- */
function openClient(id) {
  const c = clientOf(id); if (!c) { toast('Клиент не найден'); return; }
  const L = db.leads.filter(l => l.client_id === c.id), O = db.orders.filter(o => o.client_id === c.id), live = O.filter(o => ['approved', 'work', 'done'].includes(o.status)), again = () => clientOf(id) ? openClient(id) : closeDrawer(true);
  const notes = [...list(c.notes), ...L.flatMap(l => list(l.notes).map(n => Object.assign({ from: 'заявка №' + l.id }, n)))];
  drawer(`
    <button class="x" type="button" data-close aria-label="Закрыть">×</button>
    <div class="dr-head"><h2>${esc(c.name || 'Без имени')}</h2><span class="muted">${plural(L.length, 'заявка', 'заявки', 'заявок')}, ${plural(O.length, 'заказ', 'заказа', 'заказов')}${live.length ? ` на ${rub(live.reduce((a, o) => a + o.total, 0))}, оплачено ${rub(live.reduce((a, o) => a + o.paid, 0))}` : ''}</span></div>
    ${contactBtns(c.phone)}
    <section><h3>Заказы</h3>${O.map(orderRow).join('')}<button type="button" class="btn line sm" id="cOrd">+ Новый заказ</button></section>
    <section><h3>Заявки</h3>${L.map(l => `<button type="button" class="orow" data-open="lead:${l.id}"><span><b>№${l.id} ${esc(l.source_label || typeName(l.type))}</b><small>${fmtDate(l.created_at)}</small></span><span class="tag s-${esc(l.status)}">${stName(l.status)}</span></button>`).join('') || '<p class="muted small">Заявок нет</p>'}</section>
    <section><h3>Задачи</h3>${openTasks(t => t.client_id === c.id).map(t => taskRow(t, 1)).join('')}${taskForm()}</section>
    <section><h3>Данные</h3><div class="grid2"><label class="fld">Имя<input data-c-f="name" id="kN" value="${esc(c.name)}" maxlength="100"></label><label class="fld">Телефон<input data-c-f="phone" id="kP" type="tel" value="${esc(c.phone)}"></label><label class="fld">Почта<input data-c-f="email" id="kE" type="email" value="${esc(c.email)}"></label><label class="fld">Адрес<input data-c-f="address" id="kA" value="${esc(c.address)}" maxlength="200"></label></div>${mapLink(c.address)}
      <label class="fld">Важное о клиенте<textarea data-c-f="comment" id="kC" rows="3" maxlength="2000" placeholder="Собака во дворе, любит белые пионы, звонить после 18:00">${esc(c.comment)}</textarea></label><div id="dup"></div></section>
    <section><h3>История</h3><form class="addnote" id="noteForm"><textarea id="noteTxt" data-draft rows="2" placeholder="О чём договорились" aria-label="Заметка"></textarea><button class="btn">Записать</button></form><div class="notes">${histHtml(notes)}</div></section>
    <button type="button" class="btn danger" id="cDel">Удалить клиента и все его данные</button>`, again, 'client' + id);
  $$('[data-c-f]').forEach(i => i.onchange = async () => {
    const r = await act('client_save', { id: c.id, [i.dataset.cF]: i.value.trim() }, 'Сохранено'); if (r.ok) return again();
    if (r.dup) { $('#dup').innerHTML = `<div class="box">Такой телефон уже есть в базе. Это один человек? <button type="button" class="btn sm" id="mrg">Объединить карточки</button></div>`; $('#mrg').onclick = async () => { if ((await act('client_merge', { from: c.id, to: r.dup }, 'Карточки объединены')).ok) openClient(r.dup); }; }
    else if (r.status !== 401) i.value = c[i.dataset.cF] || '';
  });
  $('#noteForm').onsubmit = async e => { e.preventDefault(); const text = val('#noteTxt'); if (text && (await act('note', { client_id: c.id, text }, 'Записал')).ok) { $('#noteTxt').value = ''; again(); } };
  bindTasks({ client_id: c.id }, again);
  $('#cOrd').onclick = () => openOrder(0, { client_id: c.id, address: c.address });
  sure($('#cDel'), 'Стереть навсегда вместе с заказами?', async () => { if ((await act('client_delete', { id: c.id }, 'Данные клиента удалены')).ok) closeDrawer(true); });
}

/* ================= Заказы, клиенты, задачи: списки ================= */
function rOrders() {
  const F = rOrders, q = F.q || '';
  const L = db.orders.filter(o => { const c = clientOf(o.client_id) || {}; return (!F.t || (F.t === 'debt' ? ['approved', 'work', 'done'].includes(o.status) && o.total > o.paid : o.status === F.t)) && match(q, [o.id, o.title, o.address, c.name, c.phone, ...o.items.map(x => x.name)], c.phone); });
  $('#view').innerHTML = `<div class="tools"><input type="search" id="q" placeholder="Клиент, растение, адрес, номер" aria-label="Поиск" value="${esc(q)}"><select id="fT" aria-label="Статус"><option value="">Все заказы</option><option value="debt" ${F.t === 'debt' ? 'selected' : ''}>Ждём оплату</option>${OST.map(([k, n]) => `<option value="${k}" ${F.t === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    ${L.length ? `<table class="stack"><thead><tr><th>№</th><th>Заказ</th><th>Клиент</th><th>Статус</th><th>Срок</th><th>Сумма</th><th>Осталось</th></tr></thead><tbody>${L.map(o => { const c = clientOf(o.client_id) || {}, late = o.due_date && o.due_date < today() && !['done', 'cancelled'].includes(o.status); return `<tr data-open="order:${o.id}" tabindex="0"><td>${o.id}<br><small>${fmtDate(o.created_at).slice(0, 5)}</small></td><td><b>${esc(o.title || 'Заказ')}</b><br><small>${esc(o.items.map(x => x.name).slice(0, 3).join(', '))}${o.items.length > 3 ? '…' : ''}</small></td><td>${esc(c.name || 'Без имени')}<br><small>${esc(c.phone || '')}</small></td><td><span class="tag o-${esc(o.status)}">${ostName(o.status)}</span></td><td class="${late ? 'due' : ''}">${fmtDate(o.due_date)}</td><td data-label="Сумма">${rub(o.total)}</td><td data-label="Осталось">${['draft', 'sent', 'cancelled'].includes(o.status) ? '' : rub(Math.max(0, o.total - o.paid))}</td></tr>`; }).join('')}</tbody></table>` : nothing(q || F.t, 'Заказов пока нет. Откройте заявку или клиента и нажмите «Составить смету»: работы и растения подставятся сами.')}`;
  $('#q').oninput = e => { F.q = e.target.value; const p = e.target.selectionStart; rOrders(); const i = $('#q'); i.focus(); i.setSelectionRange(p, p); }; $('#fT').onchange = e => { F.t = e.target.value; rOrders(); }; bindReset(F, rOrders);
}
function rClients() {
  const F = rClients, q = F.q || '', L = db.clients.filter(c => match(q, [c.name, c.phone, c.email, c.address, c.comment], c.phone));
  $('#view').innerHTML = `<div class="tools"><input type="search" id="q" placeholder="Имя, телефон, адрес" aria-label="Поиск" value="${esc(q)}"></div>
    ${L.length ? `<table class="stack"><thead><tr><th>Клиент</th><th>Адрес</th><th>Заявок</th><th>Заказов</th><th>Сумма</th><th></th></tr></thead><tbody>${L.map(c => { const n = db.leads.filter(l => l.client_id === c.id).length, O = db.orders.filter(o => o.client_id === c.id && ['approved', 'work', 'done'].includes(o.status)); return `<tr data-open="client:${c.id}" tabindex="0"><td><b>${esc(c.name || 'Без имени')}</b><br>${esc(c.phone)}</td><td>${esc(c.address)}</td><td data-label="Заявок">${n}</td><td data-label="Заказов">${O.length}</td><td data-label="Сумма">${rub(O.reduce((a, o) => a + o.total, 0))}</td><td>${callBtn(c.phone)}</td></tr>`; }).join('')}</tbody></table>` : nothing(q, 'Клиенты появятся здесь сами, вместе с первыми заявками.')}`;
  $('#q').oninput = e => { F.q = e.target.value; const p = e.target.selectionStart; rClients(); const i = $('#q'); i.focus(); i.setSelectionRange(p, p); }; bindReset(F, rClients);
}
function rTasks() {
  const t = today(), T = openTasks(), g = [['Просрочено', T.filter(x => x.due_date && x.due_date < t)], ['Сегодня', T.filter(x => x.due_date === t)], ['Завтра', T.filter(x => x.due_date === plus(1))], ['Позже', T.filter(x => x.due_date > plus(1))], ['Без даты', T.filter(x => !x.due_date)]];
  const done = db.tasks.filter(x => x.done_at).sort((a, b) => a.done_at < b.done_at ? 1 : -1).slice(0, 15);
  $('#view').innerHTML = `<section class="card"><h2>Новая задача</h2><form class="addtask" id="tForm"><input id="tTitle" placeholder="Например: заказать торф" aria-label="Что сделать" required maxlength="200"><input id="tDate" type="date" aria-label="Дата" value="${t}"><input id="tTime" type="time" aria-label="Время"><button class="btn sm">Добавить</button></form><p class="small">Задачу по клиенту удобнее ставить в карточке его заявки: тогда она останется в истории.</p></section>
    ${g.filter(x => x[1].length).map(([n, a]) => `<section class="card"><h2>${n} <span class="muted">${a.length}</span></h2>${a.map(x => taskRow(x)).join('')}</section>`).join('') || '<p class="empty">Все дела сделаны 🌿</p>'}
    ${done.length ? `<details class="card"><summary>Недавно сделано: ${done.length}</summary>${done.map(x => taskRow(x)).join('')}</details>` : ''}`;
  $('#tForm').onsubmit = async e => { e.preventDefault(); if ((await act('task_save', { title: val('#tTitle'), due_date: $('#tDate').value, due_time: $('#tTime').value }, 'Задача добавлена')).ok) rTasks(); };
}

/* ---------- ручное добавление заявки ---------- */
const am = $('#addModal');
$('#addLead').onclick = () => { $('#aErr').hidden = true; am.showModal(); };
am.addEventListener('click', e => { if (e.target.closest('[data-close]')) am.close(); });
$('#aPhone').oninput = () => { const n = API.normPhone(val('#aPhone')), c = n && db.clients.find(x => API.normPhone(x.phone) === n); $('#aKnown').hidden = !c; if (c) { $('#aKnown').textContent = `Уже есть в базе: ${c.name || 'без имени'}. Заявка добавится к этому клиенту.`; if (!val('#aName')) $('#aName').value = c.name; } };
$('#addForm').onsubmit = async e => {
  e.preventDefault(); const f = e.target;
  const r = await API.call('lead_create', { name: val('#aName'), phone: val('#aPhone'), address: val('#aAddr'), source_label: val('#aSrc'), message: val('#aMsg') });
  if (!r.ok) { $('#aErr').hidden = false; $('#aErr').textContent = r.error || 'Не сохранилось'; return; }
  f.reset(); $('#aKnown').hidden = true; am.close(); await reload(); if (DATA_VIEWS.includes(view)) render(); openLead(r.id);
};

/* ---------- Лендинг: полный редактор содержимого ---------- */
// Рабочая копия содержимого сайта. Сохраняется целиком в настройку content.
let C = null, cTab = 'texts', dirty = false, hours = null;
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
  return window.SITE_FILL ? window.SITE_FILL(c) : c;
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
  if (cTab === 'projects') return `<p class="small">Каждый проект: пары фото для слайдера «до/после» и этапы работ. Скрытый проект остаётся здесь, но не виден на сайте. Проект появится на сайте, когда у него есть хотя бы одна пара с обоими фото.</p>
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
    ${fImg(`services.${i}.img`, 'Фото')}${fText(`services.${i}.title`, 'Название')}${fText(`services.${i}.text`, 'Коротко, на карточке', 3)}${fText(`services.${i}.more`, 'Подробно, в окне «Подробнее» (абзацы через пустую строку)', 6)}${photos(`services.${i}.photos`, 'Фото работ в окне «Подробнее»')}</section>`).join('')}</div>
    ${addBtn('services', { title: 'Новая услуга', img: '', text: '', more: '', photos: [] }, 'Услуга')}`;
  if (cTab === 'steps') return `<div class="cols">${C.steps.map((x, i) => `<section class="card form item">${itemBar('steps', i, C.steps.length, (i + 1) + '. ' + (x.title || ''))}
    ${fText(`steps.${i}.title`, 'Название')}${fText(`steps.${i}.text`, 'Описание', 2)}</section>`).join('')}</div>${addBtn('steps', { title: '', text: '' }, 'Этап')}`;
  if (cTab === 'gallery') return `${C.gallery.map((g, i) => `<section class="card form item">${itemBar('gallery', i, C.gallery.length, g.name || 'Раздел')}
    ${fText(`gallery.${i}.name`, 'Название раздела')}${photos(`gallery.${i}.photos`, 'Фото')}</section>`).join('')}
    ${addBtn('gallery', { name: 'Новый раздел', photos: [] }, 'Раздел галереи')}`;
  if (cTab === 'plants') return `<p class="small">Цена видна на сайте и попадает в заказ. Если поставить 0, на сайте будет «Цена по запросу». Метки помогают Фёдору подбирать растения: например «тень, неприхотливые, аромат».</p>
    <div class="cols">${C.plants.map((x, i) => `<section class="card form item">${itemBar('plants', i, C.plants.length, x.name || 'Растение')}
    ${fImg(`plants.${i}.img`, 'Фото')}${fText(`plants.${i}.name`, 'Название')}<div class="grid2">${fNum(`plants.${i}.price`, 'Цена за штуку, ₽ (0 — по запросу)')}<div class="fld">Наличие${fCheck(`plants.${i}.out`, 'Есть в продаже', true)}</div></div>${fText(`plants.${i}.note`, 'Короткая подпись')}${fText(`plants.${i}.tags`, 'Метки для подбора')}${fText(`plants.${i}.more`, 'Подробно, в окне растения', 3)}${photos(`plants.${i}.photos`, 'Фото сортов')}</section>`).join('')}</div>
    ${addBtn('plants', { name: 'Новое растение', img: '', note: '', tags: '', photos: [] }, 'Растение')}`;
  if (cTab === 'team') return `<div class="cols">${C.team.map((x, i) => `<section class="card form item">${itemBar('team', i, C.team.length, x.name || 'Человек')}
    ${fImg(`team.${i}.img`, 'Фото')}${fText(`team.${i}.name`, 'Имя')}${fText(`team.${i}.role`, 'Чем занимается')}</section>`).join('')}</div>
    ${addBtn('team', { name: '', role: '', img: '' }, 'Человек')}`;
  if (cTab === 'contacts') {
    const R = C.rates, co = Object.assign({}, SITE_DEFAULT.company, S.company);
    const rateRows = key => R[key].map((r, i) => `<div class="rrow">${key === 'state' ? '' : `<input data-p="rates.${key}.${i}.0" value="${esc(r[0])}" aria-label="Код" class="code">`}<input data-p="rates.${key}.${i}.1" value="${esc(r[1])}" aria-label="Название"><input type="number" min="0" step="any" data-num data-p="rates.${key}.${i}.2" value="${esc(r[2])}" aria-label="${key === 'state' ? 'Коэффициент' : 'Цена'}">
      ${key === 'state' ? '' : `<button type="button" class="ib del" data-act="del" data-p="rates.${key}" data-i="${i}" aria-label="Удалить">✕</button>`}</div>`).join('');
    return `<div class="cols">
      <section class="card form"><h2>Контакты</h2><div class="grid2">${fText('contacts.phone1', 'Телефон 1')}${fText('contacts.phone2', 'Телефон 2')}${fText('contacts.email', 'Почта')}${fText('contacts.phone1_who', 'Чей телефон 1 (подпись)')}${fText('contacts.max1', 'Max для телефона 1 (ссылка)')}${fText('contacts.phone2_who', 'Чей телефон 2 (подпись)')}${fText('contacts.max2', 'Max для телефона 2 (ссылка)')}${fText('contacts.vk', 'Страница ВКонтакте (ссылка)')}
        <label class="fld">Часы работы<input id="cHours" data-hours value="${esc(hours ?? co.hours ?? '')}" placeholder="Пн–Сб, 9:00–19:00"></label></div>${fText('contacts.address', 'Адрес')}</section>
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
      <a href="../index.html" ${demo ? "" : `target="_blank" rel="noopener"`}>Посмотреть сайт ↗</a><button type="button" class="btn line sm" id="cReset">Вернуть исходное</button></div>
    <input type="file" id="cFile" accept="image/jpeg,image/png,image/webp" hidden>`;
  const v = $('#view');
  v.querySelector('.ctabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { cTab = b.dataset.tab; rLanding(); } };
  const mark = () => { dirty = true; $('#cDirty').textContent = 'Есть несохранённые изменения'; };
  v.oninput = e => {
    const el = e.target, p = el.dataset.p; if (el.hasAttribute('data-hours')) { hours = el.value; return mark(); } if (!p) return;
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
        if (b.dataset.upmany) { if (!Array.isArray(getP(b.dataset.upmany))) setP(b.dataset.upmany, []); getP(b.dataset.upmany).push(r.path); } else setP(b.dataset.up, r.path);
      }
      mark(); const y = scrollY; rLanding(); scrollTo(0, y); toast('Фото загружено');
    };
    f.click();
  };
  $('#cSave').onclick = async e => {
    const btn = e.currentTarget, force = btn.dataset.force === '1'; btn.disabled = true;
    const patch = { content: clone(C), rates: clone(C.rates), contacts: clone(C.contacts) };
    if (hours !== null) patch.company = Object.assign({}, S.company, { hours: hours.trim() });
    const r = await saveSettings(patch, 'Сохранено. Изменения уже на сайте', { content_rev: S.content_rev || 0, force });
    btn.disabled = false; btn.dataset.force = ''; btn.textContent = 'Сохранить сайт';
    if (r.ok) { dirty = false; hours = null; $('#cDirty').textContent = ''; }
    else if (r.conflict) { btn.dataset.force = '1'; btn.textContent = 'Сохранить мой вариант'; $('#cDirty').textContent = 'Сайт изменили в другой вкладке. Обновите страницу, чтобы увидеть те правки, или сохраните свой вариант поверх.'; }
  };
  $('#cReset').onclick = async e => {
    const b = e.currentTarget;
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = 'Точно вернуть всё как было?'; setTimeout(() => { if (b.isConnected) { b.dataset.sure = ''; b.textContent = 'Вернуть исходное'; } }, 3000); return; }
    const r = await saveSettings({ content: null, landing: null, rates: null, contacts: null }, 'Вернул исходное содержимое', { content_rev: S.content_rev || 0, force: true });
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
      <label class="fld">Не больше ответов в сутки<input id="aDaily" type="number" min="10" value="${esc(A.daily || 300)}"></label>
      <p class="small">Дальше Фёдор отвечает по готовым сценариям: так счёт за модель не вырастет неожиданно. Телефоны посетителей модель не видит.</p>
      <p class="small">Важно: сервис должен быть доступен с вашего хостинга. Если хостинг в России, а Claude оттуда недоступен, выберите сервис с OpenAI-совместимым API.</p>
    </section></div>
    <div class="savebar"><button class="btn" id="pSave">Сохранить</button><a href="../index.html" ${demo ? "" : `target="_blank" rel="noopener"`}>Посмотреть на сайте ↗</a></div>`;
  $('#aProv').onchange = () => { $('#aBaseRow').hidden = $('#aProv').value !== 'openai'; };
  $('#pSave').onclick = async () => {
    const hints = {}; $$('[data-hint]').forEach(i => hints[i.dataset.hint] = i.value.trim());
    const patch = {
      pet: { on: $('#pOn').checked, name: val('#pName') || 'Фёдор', size: +$('#pSize').value, persona: val('#pPersona'), lines: $('#pLines').value.split('\n').map(x => x.trim()).filter(Boolean), colors: { hat: $('#pcHat').value, overalls: $('#pcOv').value, beard: $('#pcBeard').value }, hints },
      ai: { on: $('#aOn').checked, provider: $('#aProv').value, model: val('#aModel'), base_url: val('#aBase'), daily: Math.max(10, +$('#aDaily').value || 300) }
    };
    if (val('#aKey')) patch.ai_key = val('#aKey');
    const r = await saveSettings(patch, 'Настройки Фёдора сохранены');
    if (r.ok && patch.ai_key) { S.ai_key_set = true; delete S.ai_key; $('#aKey').value = ''; $('#aKey').placeholder = 'Задан. Оставьте пустым, чтобы не менять'; }
  };
}

/* ---------- Продвижение ---------- */
function rPromo() {
  const P = S.promo || {}, T = S.promo_tasks || {};
  const by = Object.create(null);
  leads.forEach(l => { const s = srcOf(l); const o = by[s] = by[s] || { n: 0, won: 0, sum: 0 }; o.n++; if (['contract', 'done'].includes(l.status)) { o.won++; o.sum += +l.amount || 0; } });
  const rows = Object.entries(by).sort((a, b) => b[1].n - a[1].n);
  const site = location.href.replace(/admin\/.*$/, '');
  $('#view').innerHTML = `
    <section class="card"><h2>Источники заявок</h2>
      ${rows.length ? `<table class="stack"><thead><tr><th>Источник</th><th>Заявок</th><th>Договоров</th><th>Конверсия</th><th>Сумма</th></tr></thead><tbody>${rows.map(([s, o]) => `<tr><td><b>${esc(srcName(s))}</b></td><td data-label="Заявок">${o.n}</td><td data-label="Договоров">${o.won}</td><td data-label="Конверсия">${Math.round(o.won / o.n * 100)}%</td><td data-label="Сумма">${rub(o.sum)}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Пока нет заявок</p>'}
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
        <label class="fld">Заголовок главной для поиска<input id="pTitle" value="${esc(P.seo_title || '')}" placeholder="Ландшафтный дизайн в Перми — Эксклюзивный ландшафт"></label>
        <label class="fld">Описание главной для поиска<textarea id="pDesc" rows="3" placeholder="Ландшафтный дизайн, благоустройство и озеленение участков в Перми с 2000 года...">${esc(P.seo_desc || '')}</textarea></label>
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
    <p class="muted">Агенты работают сами по правилам, которые вы задаёте. Включайте и выключайте их переключателем. Сообщения в Telegram отправляются, если в «Настройках» указан бот. Агенты просыпаются, когда кто-то открывает сайт или CRM.</p>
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
  const co = Object.assign({}, SITE_DEFAULT.company, S.company), ln = db.notice;
  $('#view').innerHTML = `<div class="cols">
    <section class="card form"><h2>Уведомления о заявках</h2>
      <p class="small">Без них о новой заявке можно узнать, только открыв CRM.</p>
      <label class="fld">Почта для заявок<input id="sNE" type="email" value="${esc(S.notify_email || '')}"></label>
      <details ${S.tg_token_set || S.tg_chat ? 'open' : ''}><summary>Telegram</summary><div class="form">
        <p class="small">Создайте бота у @BotFather, вставьте сюда его токен, напишите боту любое сообщение и укажите свой chat id (его покажет бот @userinfobot). Несколько номеров можно через запятую.</p>
        <label class="fld">Токен бота<input id="sTok" type="password" autocomplete="off" placeholder="${S.tg_token_set ? 'Задан. Оставьте пустым, чтобы не менять' : '123456:ABC...'}"></label>
        <label class="fld">Chat id<input id="sChat" value="${esc(S.tg_chat || '')}"></label></div></details>
      ${ln ? `<p class="small">Последнее уведомление ${fmtDate(ln.created_at)}: ${ln.sent_at ? 'отправлено ✓' : ln.error ? '<b class="bad">' + esc(ln.error) + '</b>, попробую ещё раз' : 'в очереди'}</p>` : ''}
      <div class="tools"><button class="btn" id="ntSave">Сохранить</button><button class="btn line" id="tgTest">Сохранить и проверить</button></div>
    </section>
    <section class="card form"><h2>Компания</h2>
      <label class="fld">Название<input id="sName" value="${esc(co.name || 'Эксклюзивный ландшафт')}"></label>
      <label class="fld">Кто оператор персональных данных<input id="sLegal" value="${esc(co.legal || '')}" placeholder="ИП Фамилия Имя Отчество, ИНН, ОГРНИП"></label>
      <p class="small">Появится в <a href="../privacy.html" target="_blank" rel="noopener">политике</a> и <a href="../consent.html" target="_blank" rel="noopener">согласии</a> на сайте, а также в смете.</p>
      <div class="grid2"><label class="fld">Часы работы<input id="sHours" value="${esc(co.hours || '')}" placeholder="Пн–Сб, 9:00–19:00"></label>
      <label class="fld">Сезон работ<input id="sSeason" value="${esc(co.season || '')}" placeholder="Апрель — октябрь"></label></div>
      <div><button class="btn" id="coSave">Сохранить</button></div>
    </section>
    <section class="card form"><h2>Менеджеры</h2>
      <p class="small">По одному на строку. Агент «Приёмщик» раздаёт новые заявки по очереди, а повторного клиента отдаёт тому же человеку.</p>
      <textarea id="sMgr" rows="4" placeholder="Юрий&#10;Ольга">${esc(list(S.managers).join('\n'))}</textarea>
      <div><button class="btn" id="mgSave">Сохранить</button></div>
    </section>
    ${demo ? '' : `<form class="card form" id="pwForm"><h2>Пароль</h2>
      <p class="small">После смены пароля все остальные устройства выйдут из CRM.</p>
      <label class="fld">Старый пароль<input id="sPwOld" type="password" autocomplete="current-password" required></label>
      <label class="fld">Новый пароль<input id="sPw" type="password" autocomplete="new-password" minlength="8" required placeholder="Не короче 8 символов"></label>
      <div><button class="btn">Сменить пароль</button></div>
    </form>`}
    <section class="card form"><h2>Данные</h2>
      <p class="small">Таблицы открываются в Excel.${demo ? '' : ' Копия базы содержит всё: заявки, клиентов, заказы и содержимое сайта. Сервер сам хранит копии за 7 дней в папке data.'}</p>
      <div class="tools">${[['leads', 'Заявки'], ['orders', 'Заказы'], ['clients', 'Клиенты']].map(([k, n]) => `<a class="btn line" data-exp="${k}" href="../api.php?action=export&what=${k}">${n}</a>`).join('')}${demo ? '' : '<a class="btn line" href="../api.php?action=backup">Копия базы</a>'}</div>
    </section>
    ${demo ? '' : `<section class="card form"><h2>Планировщик хостинга</h2>
      <p class="small">Необязательно. Если хотите, чтобы утренняя сводка приходила точно по времени, добавьте в планировщик хостинга (cron) вызов этой ссылки раз в 10 минут.</p>
      <div class="out"><input readonly id="cronUrl" value="${esc(new URL('../api.php?action=cron&key=' + (S.cron_key || ''), location.href).href)}"><button class="btn line" id="cronCopy">Копировать</button></div></section>`}
  </div>`;
  const saveNt = async () => { const p = { tg_chat: val('#sChat'), notify_email: val('#sNE') }; if (val('#sTok')) p.tg_token = val('#sTok'); const r = await saveSettings(p); if (r.ok && p.tg_token) { S.tg_token_set = true; $('#sTok').value = ''; } return r; };
  $('#coSave').onclick = () => saveSettings({ company: Object.assign({}, S.company, { name: val('#sName'), legal: val('#sLegal'), hours: val('#sHours'), season: val('#sSeason') }) });
  $('#mgSave').onclick = () => saveSettings({ managers: $('#sMgr').value.split('\n').map(s => s.trim()).filter(Boolean) });
  $('#ntSave').onclick = saveNt;
  $('#tgTest').onclick = async () => { if (!(await saveNt()).ok) return; toast('Отправляю…'); const r = await API.call('test_notify', {}); toast(r.ok ? r.text : r.error, 7000); };
  if ($('#pwForm')) $('#pwForm').onsubmit = async e => { e.preventDefault(); const r = await API.call('password', { old: $('#sPwOld').value, new: $('#sPw').value }); toast(r.ok ? 'Пароль изменён' : r.error); if (r.ok) e.target.reset(); };
  if ($('#cronCopy')) $('#cronCopy').onclick = () => copy($('#cronUrl').value, 'Ссылка скопирована');
  $$('[data-exp]').forEach(a => a.onclick = e => { if (demo) { e.preventDefault(); toast('В демо выгрузка не работает: она появится на хостинге'); } });
}

boot();
}
