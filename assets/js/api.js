// Связь с сервером (api.php). Если сервера нет (например, сайт открыт
// как статичная страница), всё работает в демо-режиме: данные хранятся
// в браузере (localStorage) и видны только на этом устройстве.
window.API = (() => {
  const BASE = document.documentElement.dataset.base || '';
  const KEY = 'lp_demo_v2';
  let mode = null;

  async function detect() {
    if (mode) return mode;
    try {
      const r = await fetch(BASE + 'api.php?action=ping', { cache: 'no-store' });
      const j = await r.json();
      mode = j && j.ok ? 'server' : 'demo';
    } catch (e) { mode = 'demo'; }
    return mode;
  }

  // ---------- демо-хранилище ----------
  const RU = { new: 'Новая', work: 'В работе', visit: 'Выезд', estimate: 'Смета', contract: 'Договор', done: 'Выполнено', lost: 'Отказ' };
  const PUBLIC = ['contacts', 'rates', 'landing', 'promo', 'company', 'content', 'pet'];
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = d => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
  const stamp = t => { const d = new Date(t), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`; };
  const now = () => stamp(Date.now());

  function demoSeed(d) {
    if (d.leads) { d.log = d.log || []; return d; }
    d.seq = 0; d.settings = d.settings || {}; d.leads = []; d.log = [];
    const t = Date.now(), at = h => stamp(t - h * 3600e3);
    const add = (h, o) => { const l = Object.assign({ id: ++d.seq, created_at: at(h), updated_at: at(h), email: '', message: '', payload: {}, status: 'new', amount: 0, next_date: '', notes: [], score: 'warm', manager: '' }, o); d.leads.push(l); };
    add(300, { name: 'Ирина', phone: '+7 (902) 000-00-07', type: 'project', source_label: 'Хочу так же: Загородный дом в Усть-Качке', status: 'done', amount: 640000, score: 'hot', payload: { utm: { source: 'yandex' } } });
    add(160, { name: 'Дмитрий', phone: '+7 (912) 000-00-06', type: 'service', source_label: 'Услуга: Авторские беседки', status: 'contract', amount: 450000, score: 'hot', payload: { utm: { source: 'avito' } } });
    add(96, { name: 'Наталья', phone: '+7 (950) 000-00-05', type: 'consult', source_label: 'Первый экран: выезд дизайнера', status: 'estimate', amount: 320000, payload: { utm: { source: 'vk' } } });
    add(50, { name: 'Марина', phone: '+7 (902) 000-00-01', type: 'calc', source_label: 'Калькулятор', message: 'Хотим газон и цветники, участок после стройки', payload: { area: 10, total: '370 000 ₽ – 520 000 ₽', sum: 520000, items: ['Ландшафтный проект', 'Газон', 'Озеленение и цветники'], utm: { source: 'yandex' } }, status: 'visit', score: 'hot', next_date: stamp(t).slice(0, 10), notes: [{ at: at(20), text: 'Договорились о выезде в субботу' }] });
    add(30, { name: 'Олег', phone: '+7 (912) 000-00-04', type: 'consult', source_label: 'Форма внизу страницы', status: 'lost', score: 'cold' });
    add(6, { name: 'Андрей', phone: '+7 (912) 000-00-02', type: 'project', source_label: 'Хочу так же: Придомовая территория в м-р Ива', payload: { utm: { source: 'vk' } } });
    add(2, { name: 'Ольга', phone: '+7 (950) 000-00-03', type: 'nursery', source_label: 'Питомник', message: 'Можно забрать в выходные?', payload: { items: ['Пионы', 'Хосты'] }, score: 'cold' });
    d.log.push({ at: at(2), agent: 'intake', lead_id: 7, text: 'Заявка №7: обычная' }, { at: at(4), agent: 'remind', lead_id: 6, text: 'Заявка №6 ждёт звонка дольше 2 ч' }, { at: at(6), agent: 'intake', lead_id: 6, text: 'Заявка №6: тёплая' });
    return d;
  }

  function score(l, s) {
    const hot = ((s.agents || {}).intake || {}).hot || 300000;
    if (l.type === 'nursery') return 'cold';
    if (l.type === 'calc' || (l.type === 'chat' && l.payload.sum)) return (l.payload.sum || 0) >= hot ? 'hot' : 'warm';
    if ((l.type === 'project' || l.type === 'service') && (l.message || '').length > 20) return 'hot';
    return 'warm';
  }

  const demo = {
    settings() { const s = load().settings || {}; const r = {}; PUBLIC.forEach(k => r[k] = s[k]); return { ok: true, settings: r }; },
    lead(data) {
      const d = demoSeed(load());
      const id = ++d.seq;
      const l = { id, created_at: now(), updated_at: now(), name: data.name || '', phone: data.phone || '', email: '', type: data.type || 'consult', source_label: data.source_label || '', message: data.message || '', payload: data.payload || {}, status: 'new', amount: 0, next_date: '', notes: [], manager: '' };
      l.score = score(l, d.settings);
      const m = (d.settings.managers || []).filter(Boolean); if (m.length) l.manager = m[id % m.length];
      d.leads.push(l);
      d.log.unshift({ at: now(), agent: 'intake', lead_id: id, text: `Заявка №${id}: ${{ hot: 'горячая', warm: 'тёплая', cold: 'обычная' }[l.score]}${l.manager ? ', ответственный ' + l.manager : ''}` });
      save(d); return { ok: true, id };
    },
    me() { const d = load(), s = d.settings || {}; return { ok: true, authed: !s.auth_required || !!d.authed, configured: true, demo: true, auth_required: !!s.auth_required }; },
    login(p) { const d = demoSeed(load()); if (p.password !== 'demo') return { ok: false, error: 'В демо-режиме пароль: demo' }; d.authed = true; save(d); return { ok: true }; },
    logout() { const d = load(); d.authed = false; save(d); return { ok: true }; },
    leads() { const d = demoSeed(load()); save(d); return { ok: true, leads: d.leads.slice().reverse(), agent_log: d.log.slice(0, 60) }; },
    lead_update(p) {
      const d = load(); const l = d.leads.find(x => x.id == p.id); if (!l) return { ok: false };
      if (p.fields.status && p.fields.status !== l.status) l.notes.push({ at: now(), text: 'Статус: ' + (RU[p.fields.status] || p.fields.status), kind: 'status' });
      Object.assign(l, p.fields, { updated_at: now() }); save(d); return { ok: true, lead: l };
    },
    note(p) { const d = load(); const l = d.leads.find(x => x.id == p.id); l.notes.push({ at: now(), text: p.text }); l.updated_at = now(); save(d); return { ok: true, lead: l }; },
    lead_delete(p) { const d = load(); d.leads = d.leads.filter(x => x.id != p.id); save(d); return { ok: true }; },
    lead_create(p) { return demo.lead(Object.assign({}, p, { type: 'manual' })); },
    admin_settings() { const s = load().settings || {}; const r = Object.assign({}, s); delete r.tg_token; r.tg_token_set = !!s.tg_token; r.ai_key_set = false; r.password_set = true; return { ok: true, settings: r }; },
    test_telegram() { return { ok: false, error: 'В демо-режиме уведомления не отправляются' }; },
    settings_save(p) { const d = demoSeed(load()); const s = Object.assign({}, p.settings); delete s.new_password; delete s.ai_key; delete s.ai_key_clear; d.settings = Object.assign(d.settings || {}, s); save(d); return { ok: true }; },
    upload(p) { return /^data:image\/(jpeg|png|webp);base64,/.test(p.data || '') ? { ok: true, path: p.data } : { ok: false, error: 'Нужна картинка' }; },
    chat() { return { ok: false, offline: true }; }
  };

  async function call(action, data) {
    if ((await detect()) === 'demo') return demo[action] ? demo[action](data || {}) : { ok: false, error: 'demo' };
    const opt = data ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data), credentials: 'same-origin' } : { credentials: 'same-origin', cache: 'no-store' };
    try {
      const r = await fetch(BASE + 'api.php?action=' + action, opt);
      return await r.json();
    } catch (e) { return { ok: false, error: 'Нет связи с сервером' }; }
  }

  return { call, detect, isDemo: async () => (await detect()) === 'demo', base: BASE };
})();
