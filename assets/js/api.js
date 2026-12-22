// Связь с сервером (api.php). Демо-режим включается только явно, файлом mode.js:
// если рабочий сервер недоступен, посетитель увидит ошибку и телефон, а не ложное «заявка принята».
window.API = (() => {
  const BASE = document.documentElement.dataset.base || '';
  const DEMO = window.LP_DEMO === true || location.protocol === 'file:';
  const KEY = 'lp_demo_v2';

  /* ================= демо-хранилище: повторяет ответы api.php ================= */
  const RU = { new: 'Новая', work: 'В работе', visit: 'Выезд', estimate: 'Смета', contract: 'Договор', done: 'Выполнено', lost: 'Отказ' };
  const ORU = { draft: 'Черновик', sent: 'Смета у клиента', approved: 'Согласован', work: 'В работе', done: 'Выполнен', cancelled: 'Отменён' };
  const PUBLIC = ['contacts', 'rates', 'landing', 'promo', 'company', 'content', 'pet'];
  const p2 = n => String(n).padStart(2, '0');
  const stamp = t => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())} ${p2(d.getHours())}:${p2(d.getMinutes())}:${p2(d.getSeconds())}`; };
  const now = () => stamp(Date.now()), day = n => stamp(Date.now() + n * 864e5).slice(0, 10);
  const norm = p => { let d = String(p || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1); if (d.length === 10) d = '7' + d; return d.length >= 11 && d.length <= 15 ? d : ''; };
  const money = n => (+n || 0).toLocaleString('ru-RU') + '\u00a0₽';
  const bad = (error, more) => Object.assign({ ok: false, error }, more);
  const PHONE_ERR = 'Проверьте номер: нужно 10 цифр после +7';

  // Демо хранит данные в localStorage. Где он закрыт или переполнен (например, в окне просмотра Claude),
  // копия живёт в window.name: она переживает переходы между страницами сайта и CRM в этой вкладке.
  const NP = 'lpdemo:'; let mem = null, durable = true;
  const fromName = () => { try { const n = window.name || ''; return n.startsWith(NP) ? JSON.parse(n.slice(NP.length)) : null; } catch (e) { return null; } };
  const read = () => { let a = null; try { a = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} return [a, fromName(), mem].filter(Boolean).sort((x, y) => (y._t || 0) - (x._t || 0))[0] || {}; };
  const load = () => upgrade(read());
  const save = d => {
    d._t = Date.now(); mem = d; const s = JSON.stringify(d); let ok = false;
    try { localStorage.setItem(KEY, s); ok = true; durable = true; } catch (e) { durable = false; }
    try { window.name = NP + s; ok = true; } catch (e) {}
    return ok;
  };
  const FULL = bad('В браузере закончилось место для демо. На хостинге такого ограничения нет');

  function clientFor(d, name, phone, email, address) {
    const n = norm(phone); let c = n && d.clients.find(x => norm(x.phone) === n);
    if (!c) { c = { id: ++d.cseq, name: name || '', phone: phone || '', email: email || '', address: address || '', comment: '', notes: [], created_at: now(), updated_at: now() }; d.clients.unshift(c); }
    else { if (!c.name) c.name = name || ''; if (!c.email) c.email = email || ''; if (!c.address) c.address = address || ''; }
    return c.id;
  }
  // первый запуск: примеры, чтобы было на что посмотреть; старое демо переводим на новую схему
  function upgrade(d) {
    d.settings = d.settings || {};
    if (d.v === 3) return d;
    const fresh = !d.leads, t = Date.now(), at = h => stamp(t - h * 3600e3);
    d.log = d.log || []; d.clients = []; d.orders = []; d.tasks = []; d.cseq = d.oseq = d.tseq = 0; d.seq = d.seq || 0; d.leads = d.leads || []; d.trash = [];
    if (fresh) {
      const add = (h, o) => d.leads.push(Object.assign({ id: ++d.seq, created_at: at(h), updated_at: at(h), email: '', address: '', message: '', payload: {}, status: 'new', amount: 0, notes: [], score: 'warm', manager: '' }, o));
      add(300, { name: 'Ирина', phone: '+7 (902) 000-00-07', type: 'project', source_label: 'Хочу так же: Загородный дом в Усть-Качке', status: 'done', score: 'hot', payload: { utm: { source: 'yandex' } } });
      add(160, { name: 'Дмитрий', phone: '+7 (912) 000-00-06', type: 'service', source_label: 'Услуга: Беседки и летние кухни', status: 'contract', score: 'hot', address: 'Пермский край, д. Кондратово', payload: { utm: { source: 'avito' } } });
      add(96, { name: 'Наталья', phone: '+7 (950) 000-00-05', type: 'consult', source_label: 'Первый экран', status: 'estimate', payload: { utm: { source: 'vk' } } });
      add(50, { name: 'Марина', phone: '+7 (902) 000-00-01', type: 'calc', source_label: 'Калькулятор', message: 'Участок после стройки, хотим проект и цветник', address: 'Култаево', payload: { area: 10, state: 'С нуля, после стройки', total: '77 000 ₽ – 98 000 ₽', sum: 98000, works: ['Проект сада', 'Цветник непрерывного цветения'], lines: [{ kind: 'work', name: 'Проект сада', unit: 'сот.', qty: 10, price: 3450, sum: 34500 }, { kind: 'work', name: 'Цветник непрерывного цветения', unit: 'шт.', qty: 1, price: 40000, sum: 40000 }], utm: { source: 'yandex' } }, status: 'visit', notes: [{ at: at(20), text: 'Договорились о выезде, покажет план дома' }] });
      add(30, { name: 'Олег', phone: '+7 (912) 000-00-04', type: 'consult', source_label: 'Контакты: форма внизу страницы', status: 'lost', score: 'cold' });
      add(6, { name: 'Андрей', phone: '+7 (912) 000-00-02', type: 'project', source_label: 'Хочу так же: Придомовая территория в м-р Ива', payload: { utm: { source: 'vk' } } });
      add(2, { name: 'Ирина', phone: '8 902 000 00 07', type: 'nursery', source_label: 'Питомник', message: 'Можно забрать в выходные?', payload: { plants: [{ name: 'Пионы', qty: 3, price: 0 }, { name: 'Хосты', qty: 5, price: 0 }], lines: [{ kind: 'plant', name: 'Пионы', unit: 'шт.', qty: 3, price: 0, sum: 0 }, { kind: 'plant', name: 'Хосты', unit: 'шт.', qty: 5, price: 0, sum: 0 }] }, score: 'cold' });
      d.log.push({ at: at(2), agent: 'intake', lead_id: 7, text: 'Заявка №7: обычная, клиент обращается не впервые' }, { at: at(4), agent: 'remind', lead_id: 6, text: 'Заявка №6 ждёт звонка дольше 2 ч' });
    }
    d.leads.forEach(l => {
      l.client_id = clientFor(d, l.name, l.phone, l.email, l.address); l.address = l.address || '';
      const c = d.clients.find(x => x.id === l.client_id);
      if (l.next_date && !['done', 'lost'].includes(l.status)) d.tasks.push({ id: ++d.tseq, client_id: c.id, lead_id: l.id, order_id: null, title: 'Позвонить', due_date: l.next_date, due_time: '', manager: l.manager || '', origin: 'manual', done_at: '' });
      delete l.next_date;
      if (l.amount > 0) d.orders.push({ id: ++d.oseq, client_id: c.id, lead_id: l.id, title: 'По заявке №' + l.id, status: { contract: 'approved', done: 'done', lost: 'cancelled' }[l.status] || 'draft', items: [{ kind: 'work', name: l.source_label || 'Работы', unit: 'усл.', qty: 1, price: l.amount, sum: l.amount }], discount: 0, total: l.amount, paid: 0, address: '', due_date: '', manager: l.manager || '', comment: '', rev: 1, created_at: l.created_at, updated_at: l.updated_at });
    });
    if (fresh) {
      const ord = (id, st, paid, title, due, items) => { const l = d.leads.find(x => x.id === id), total = items.reduce((a, x) => a + x[2] * x[3], 0); d.orders.push({ id: ++d.oseq, client_id: l.client_id, lead_id: id, title, status: st, items: items.map(x => ({ kind: x[0], name: x[1], qty: x[2], price: x[3], unit: x[4], sum: x[2] * x[3] })), discount: 0, total, paid, address: l.address, due_date: due, manager: '', comment: '', rev: 1, created_at: l.created_at, updated_at: l.updated_at }); l.amount = total; };
      ord(1, 'done', 130000, 'Проект и цветник', '', [['work', 'Проект сада', 30, 3000, 'сот.'], ['work', 'Цветник непрерывного цветения', 1, 40000, 'шт.']]);
      ord(2, 'work', 200000, 'Беседка у дома', day(12), [['work', 'Авторская беседка или летняя кухня', 1, 450000, 'шт.']]);
      ord(3, 'sent', 0, 'Дендроплан и цветник', '', [['work', 'Дендроплан и подбор растений', 12, 1500, 'сот.'], ['work', 'Цветник непрерывного цветения', 2, 40000, 'шт.']]);
      const tk = (id, title, dd, tm) => d.tasks.push({ id: ++d.tseq, client_id: d.leads.find(x => x.id === id).client_id, lead_id: id, order_id: null, title, due_date: day(dd), due_time: tm, manager: '', origin: 'manual', done_at: '' });
      tk(4, 'Выезд на участок', 0, '15:00'); tk(3, 'Узнать, посмотрели ли смету', 0, ''); tk(2, 'Привезти доску для беседки', 2, '');
    }
    d.v = 3; save(d); return d;
  }

  function scoreOf(l, s) {
    const hot = ((s.agents || {}).intake || {}).hot || 300000, p = l.payload || {};
    if (p.sum) return p.sum >= hot ? 'hot' : 'warm';
    if (l.type === 'nursery') return 'cold';
    return (l.type === 'project' || l.type === 'service') && (l.message || '').length > 20 ? 'hot' : 'warm';
  }
  const note = (l, text, kind, more) => l && l.notes.push(Object.assign({ at: now(), text, kind: kind || 'note' }, more));
  const setStatus = (l, st, why) => { if (l.status !== st) { l.status = st; note(l, 'Статус: ' + RU[st] + (why || ''), 'status'); } };
  function sync(d, id, st) {
    const l = d.leads.find(x => x.id === id); if (!l) return;
    const os = d.orders.filter(o => o.lead_id === id && o.status !== 'cancelled'); l.amount = os.reduce((a, o) => a + o.total, 0); l.updated_at = now();
    const rank = ['new', 'work', 'visit', 'estimate', 'contract', 'done'];
    let to = { sent: 'estimate', approved: 'contract', work: 'contract', done: 'done' }[st]; if (to === 'done' && os.some(o => o.status !== 'done')) to = 'contract';
    if (to && (l.status === 'lost' || rank.indexOf(to) > rank.indexOf(l.status))) setStatus(l, to, ' (по заказу)');
  }
  function newLead(d, data, type) {
    const id = ++d.seq, l = { id, created_at: now(), updated_at: now(), name: data.name || '', phone: data.phone || '', email: data.email || '', address: data.address || '', type, source_label: data.source_label || (type === 'manual' ? 'Добавлено вручную' : ''), message: data.message || '', payload: data.payload || {}, status: 'new', amount: 0, notes: [], manager: '' };
    const again = d.clients.some(c => norm(c.phone) === norm(l.phone)); l.client_id = clientFor(d, l.name, l.phone, l.email, l.address); l.score = scoreOf(l, d.settings);
    const m = (d.settings.managers || []).filter(Boolean); if (m.length) l.manager = m[id % m.length];
    d.leads.push(l); d.log.unshift({ at: now(), agent: 'intake', lead_id: id, text: `Заявка №${id}: ${{ hot: 'горячая', warm: 'тёплая', cold: 'обычная' }[l.score]}${again ? ', клиент обращается не впервые' : ''}${l.manager ? ', ответственный ' + l.manager : ''}` });
    return id;
  }
  const done = (d, r) => save(d) ? Object.assign({ ok: true }, r) : FULL;

  const demo = {
    settings() { const s = load().settings, r = {}; PUBLIC.forEach(k => r[k] = s[k]); return { ok: true, settings: r }; },
    lead(p) { if (!norm(p.phone)) return bad(PHONE_ERR, { field: 'phone' }); const d = load(); return done(d, { id: newLead(d, p, p.type || 'consult') }); },
    chat() { return { ok: false, offline: true }; },
    me() { return { ok: true, authed: true, configured: true, demo: true }; },
    logout() { return { ok: true }; },
    state() {
      const d = load(); save(d); const by = (a, b) => b.id - a.id, S = o => (o.due_date || '9') + (o.due_time || '');
      return JSON.parse(JSON.stringify({ ok: true, now: now(), leads: d.leads.slice().sort(by), trash: d.trash, clients: d.clients.slice().sort(by), orders: d.orders.slice().sort(by), tasks: d.tasks.slice().sort((a, b) => S(a) < S(b) ? -1 : 1), agent_log: d.log.slice(0, 60), last_notice: null }));
    },
    lead_create(p) { if (!norm(p.phone)) return bad(PHONE_ERR); const d = load(); return done(d, { id: newLead(d, p, 'manual') }); },
    lead_update(p) {
      const d = load(), l = d.leads.find(x => x.id == p.id), f = p.fields || {}; if (!l) return bad('Заявка удалена или не найдена');
      if ('phone' in f && !norm(f.phone)) return bad(PHONE_ERR);
      const ru = { name: 'Имя', phone: 'Телефон', email: 'Почта', address: 'Адрес', manager: 'Ответственный' };
      Object.keys(ru).forEach(k => { if (k in f && f[k] !== l[k]) note(l, `${ru[k]}: ${l[k] || 'пусто'} → ${f[k] || 'пусто'}`, 'change'); });
      if (f.status) setStatus(l, f.status);
      if ('phone' in f && norm(f.phone) !== norm(l.phone)) {
        const only = !d.leads.some(x => x !== l && x.client_id === l.client_id), c = d.clients.find(x => x.id === l.client_id);
        if (only && c && !d.clients.some(x => norm(x.phone) === norm(f.phone))) c.phone = f.phone;
        else { const old = l.client_id; l.client_id = clientFor(d, f.name || l.name, f.phone); d.orders.concat(d.tasks).forEach(o => { if (o.lead_id === l.id) o.client_id = l.client_id; }); if (only) d.clients = d.clients.filter(x => x.id !== old); }
      }
      ['name', 'phone', 'email', 'message', 'address', 'manager', 'score'].forEach(k => { if (k in f) l[k] = f[k]; });
      const c = d.clients.find(x => x.id === l.client_id); if (c) ['name', 'email', 'address'].forEach(k => { if (f[k]) c[k] = f[k]; });
      l.updated_at = now(); return done(d, { lead: l });
    },
    note(p) {
      const d = load(), o = p.id ? d.leads.find(x => x.id == p.id) : d.clients.find(x => x.id == p.client_id); if (!o) return bad('Запись не найдена');
      note(o, p.text); o.updated_at = now(); return done(d, { lead: o });
    },
    lead_delete(p) { const d = load(), l = d.leads.find(x => x.id == p.id); if (!l) return bad('Заявка не найдена'); d.leads = d.leads.filter(x => x !== l); l.deleted_at = now(); d.trash.unshift(l); return done(d); },
    lead_restore(p) { const d = load(), l = d.trash.find(x => x.id == p.id); if (!l) return bad('Заявка не найдена'); d.trash = d.trash.filter(x => x !== l); l.deleted_at = ''; d.leads.push(l); return done(d); },
    lead_purge(p) { const d = load(); d.trash = d.trash.filter(x => x.id != p.id); d.tasks = d.tasks.filter(x => x.lead_id != p.id); return done(d); },
    client_save(p) {
      const d = load(); let c = d.clients.find(x => x.id == p.id);
      if (!c || 'phone' in p) { if (!norm(p.phone)) return bad(PHONE_ERR); const dup = d.clients.find(x => x !== c && norm(x.phone) === norm(p.phone)); if (dup) return bad(`Этот телефон уже у клиента «${dup.name || 'Без имени'}»`, { dup: dup.id }); }
      if (!c) { c = { id: ++d.cseq, name: '', phone: '', email: '', address: '', comment: '', notes: [], created_at: now() }; d.clients.push(c); }
      ['name', 'phone', 'email', 'address', 'comment'].forEach(k => { if (k in p) c[k] = p[k]; }); c.updated_at = now(); return done(d, { id: c.id });
    },
    client_merge(p) {
      const d = load(), a = d.clients.find(x => x.id == p.from), b = d.clients.find(x => x.id == p.to); if (!a || !b || a === b) return bad('Клиент не найден');
      d.leads.concat(d.orders, d.tasks, d.trash).forEach(o => { if (o.client_id === a.id) o.client_id = b.id; });
      b.comment = [b.comment, `Объединён с «${a.name}», ${a.phone}`, a.comment].filter(Boolean).join('\n'); b.notes = (b.notes || []).concat(a.notes || []); ['name', 'email', 'address'].forEach(k => { if (!b[k]) b[k] = a[k]; });
      d.clients = d.clients.filter(x => x !== a); return done(d);
    },
    client_delete(p) { const d = load(); ['leads', 'orders', 'tasks', 'trash'].forEach(k => d[k] = d[k].filter(x => x.client_id != p.id)); d.clients = d.clients.filter(x => x.id != p.id); return done(d); },
    order_save(p) {
      const d = load(); let o = d.orders.find(x => x.id == p.id), old = o && Object.assign({}, o);
      if (p.id && !o) return bad('Заказ удалён или не найден'); if (o && o.rev !== p.rev) return bad('Заказ уже изменили на другом устройстве. Откройте его заново');
      const l = d.leads.find(x => x.id == (o ? o.lead_id : p.lead_id)), cid = o ? o.client_id : l ? l.client_id : +p.client_id; if (!d.clients.some(c => c.id === cid)) return bad('Выберите клиента для заказа');
      const items = (p.items || []).filter(x => x.name).map(x => { const qty = Math.max(0, +x.qty || 0), price = Math.max(0, Math.round(+x.price || 0)); return { kind: x.kind || 'work', name: x.name, unit: x.unit || '', qty, price, sum: Math.round(qty * price) }; });
      const sum = items.reduce((a, x) => a + x.sum, 0), discount = Math.min(sum, Math.max(0, +p.discount || 0));
      if (!o) { o = { id: ++d.oseq, client_id: cid, lead_id: l ? l.id : null, rev: 0, created_at: now() }; d.orders.push(o); }
      Object.assign(o, { title: p.title || '', status: p.status || 'draft', items, discount, total: sum - discount, paid: Math.max(0, +p.paid || 0), address: p.address || '', due_date: p.due_date || '', manager: p.manager || '', comment: p.comment || '', rev: o.rev + 1, updated_at: now() });
      const log = []; if (old) { if (old.status !== o.status) log.push(ORU[o.status]); if (old.total !== o.total) log.push(`сумма ${money(old.total)} → ${money(o.total)}`); if (old.paid !== o.paid) log.push(`оплачено ${money(old.paid)} → ${money(o.paid)}`); }
      const c = d.clients.find(x => x.id === cid); c.notes = c.notes || [];
      if (!old) note(l || c, `Создан заказ №${o.id} на ${money(o.total)}`, 'order', { order_id: o.id }); else if (log.length) note(l || c, `Заказ №${o.id}: ${log.join(', ')}`, 'order', { order_id: o.id });
      if (l) sync(d, l.id, !old || old.status !== o.status ? o.status : ''); return done(d, { order: o });
    },
    order_delete(p) { const d = load(), o = d.orders.find(x => x.id == p.id); if (!o) return bad('Заказ не найден'); d.orders = d.orders.filter(x => x !== o); d.tasks = d.tasks.filter(x => x.order_id !== o.id); if (o.lead_id) { note(d.leads.find(x => x.id === o.lead_id), `Заказ №${o.id} на ${money(o.total)} удалён`, 'order'); sync(d, o.lead_id, ''); } return done(d); },
    task_save(p) {
      const d = load(); let t = d.tasks.find(x => x.id == p.id); if (!p.title) return bad('Напишите, что нужно сделать');
      if (!t) { const l = d.leads.find(x => x.id == p.lead_id), o = d.orders.find(x => x.id == p.order_id); t = { id: ++d.tseq, lead_id: l ? l.id : o ? o.lead_id : null, order_id: o ? o.id : null, client_id: l ? l.client_id : o ? o.client_id : +p.client_id || null, origin: 'manual', done_at: '' }; d.tasks.push(t); }
      Object.assign(t, { title: p.title, due_date: p.due_date || '', due_time: p.due_time || '', manager: p.manager || '' }); return done(d, { id: t.id });
    },
    task_done(p) { const d = load(), t = d.tasks.find(x => x.id == p.id); if (!t) return bad('Задача не найдена'); t.done_at = p.done ? now() : ''; if (p.done) note(d.leads.find(x => x.id === t.lead_id) || (c => c && (c.notes = c.notes || [], c))(d.clients.find(x => x.id === t.client_id)), 'Сделано: ' + t.title, 'task'); return done(d); },
    task_delete(p) { const d = load(); d.tasks = d.tasks.filter(x => x.id != p.id); return done(d); },
    admin_settings() { const s = Object.assign({}, load().settings); delete s.tg_token; return { ok: true, settings: Object.assign(s, { content_rev: s.content_rev || 0, tg_token_set: false, ai_key_set: false, password_set: true }), agents: s.agents || {} }; },
    test_notify() { return bad('В демо-режиме уведомления не отправляются'); },
    settings_save(p) {
      const d = load(), s = Object.assign({}, p.settings), rev = d.settings.content_rev || 0; ['ai_key', 'ai_key_clear', 'tg_token'].forEach(k => delete s[k]);
      if ('content' in s) { if (!p.force && (p.content_rev || 0) !== rev) return bad('Сайт уже изменили в другой вкладке или на другом устройстве', { conflict: true }); s.content_rev = rev + 1; }
      Object.assign(d.settings, s); return done(d, { content_rev: d.settings.content_rev || 0 });
    },
    upload(p) { return /^data:image\/(jpeg|png|webp);base64,/.test(p.data || '') ? { ok: true, path: p.data } : bad('Нужна картинка'); }
  };

  const NET = 'Нет связи с сервером';
  // retry: сколько раз повторить при обрыве связи (безопасно только для запросов, которые сервер узнаёт по uid)
  async function call(action, data, retry = 0) {
    if (DEMO) return demo[action] ? demo[action](data || {}) : bad('Недоступно в демо-режиме');
    const opt = data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), credentials: 'same-origin' } : { credentials: 'same-origin', cache: 'no-store' };
    for (let i = 0; ; i++) {
      try {
        const r = await fetch(BASE + 'api.php?action=' + action, opt), j = await r.json();
        if (r.status === 401 && action !== 'login') document.dispatchEvent(new Event('crm:401'));
        if (r.status < 500 || i >= retry) return Object.assign(j, { status: r.status });
      } catch (e) { if (i >= retry) return { ok: false, error: NET, net: true }; }
      await new Promise(r => setTimeout(r, 700 * (i + 1)));
    }
  }
  return { call, demo: DEMO, isDemo: async () => DEMO, base: BASE, normPhone: norm, durable: () => { if (DEMO && !mem) save(load()); return durable; } };
})();
