/* Фёдор — пиксельный садовник-консультант.
   Независимый компонент: ему нужны только window.Site (app.js) и window.API (api.js).
   Настройки (имя, характер, реплики, цвета, размер) приходят из CRM → Фёдор. */
(() => {
'use strict';
if (window.GardenPet) return;

/* ================= Настройки по умолчанию ================= */
const DEFAULT = {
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
  },
  lines: ['Полив по расписанию!', 'Сегодня отличный день для посадки.', 'Пионы любят солнце, а хосты тень.', 'Кто тут смотрит на мои беседки?']
};
const SAY = {
  hover: ['О, гости!', 'Что посадим?', 'Смотрите, какая лейка!', 'Нажмите, если есть вопрос.'],
  joy: ['Ха-ха, щекотно!', 'Вот это я понимаю!', 'Эх, хорошо!'],
  pet: ['Ох, спасибо, приятно…', 'Шляпу не помните!', 'Ещё-ещё!'],
  dangle: ['Ой-ой, высоко!', 'Аккуратнее, лейку уроню!', 'Полетели!'],
  land: ['Уф, приземлился!', 'Тут и посадим.', 'Мягкая посадка!'],
  sleep: ['Хрр… розы… хрр…'], wake: ['А? Я не сплю, я думаю!', 'Ой, задремал на солнышке.'],
  water: ['Полив по расписанию!'], shovel: ['Сейчас вскопаем.'], hat: ['Солнце сегодня яркое.'], wave: ['Привет-привет!']
};

/* ================= Палитра и пиксельная графика ================= */
const W = 48, H = 44, FPS = 8;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const shade = (hex, k) => {
  const n = parseInt(String(hex).replace('#', ''), 16); if (isNaN(n)) return hex;
  const f = c => Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k)));
  return '#' + [n >> 16 & 255, n >> 8 & 255, n & 255].map(f).map(c => c.toString(16).padStart(2, '0')).join('');
};
const C = {
  skin: '#f2c6a0', skinD: '#dca07a', blush: '#f29a8a', eye: '#1f2a22', white: '#ffffff', mouth: '#7a2f2a',
  shirt: '#f3efe3', shirtD: '#d8d1bd', boot: '#5a3b22', bootD: '#3f2816',
  can: '#7fa6b5', canD: '#577e8e', canL: '#b5d3dd', water: '#6cc3ff', wood: '#9a6a3f', woodD: '#6e4a2a', steel: '#b8c2c6', steelD: '#87939a',
  leaf: '#8fc46a', leafD: '#5c9a3a', petal: '#ff6a2b', petalL: '#ff9a63', pink: '#f08cb0', yellow: '#ffd34d', dirt: '#7a5232', heart: '#ff4f6d', z: '#cfe6c0'
};
function setColors(c) {
  Object.assign(C, {
    straw: c.hat, strawD: shade(c.hat, -.25), strawL: shade(c.hat, .35),
    ov: c.overalls, ovD: shade(c.overalls, -.3), ovL: shade(c.overalls, .25),
    beard: c.beard, beardD: shade(c.beard, -.25)
  });
}
function painter(g) {
  const p = (x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const ell = (cx, cy, rx, ry, c, test) => {
    g.fillStyle = c;
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry;
        if (dx * dx + dy * dy <= 1 && (!test || test(x, y))) g.fillRect(x, y, 1, 1);
      }
  };
  return { p, r, ell };
}
// Контур: прозрачные пиксели рядом с закрашенными становятся тёмными
function outline(g) {
  const d = g.getImageData(0, 0, W, H), a = d.data, out = new Uint8ClampedArray(a);
  const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && a[(y * W + x) * 4 + 3] > 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    if (a[i + 3] === 0 && (op(x - 1, y) || op(x + 1, y) || op(x, y - 1) || op(x, y + 1))) { out[i] = 31; out[i + 1] = 42; out[i + 2] = 34; out[i + 3] = 255; }
  }
  d.data.set(out); g.putImageData(d, 0, 0);
}
function eyes(P, x1, x2, y, s) {
  const gx = s.gx || 0, gy = s.gy < 0 ? -1 : 0;
  for (const x0 of [x1, x2]) {
    if (s.eyes === 'blink' || s.eyes === 'closed') { P.r(x0, y + 1, 2, 1, C.eye); continue; }
    if (s.eyes === 'happy') { P.p(x0, y + 1, C.eye); P.p(x0 + 1, y, C.eye); P.p(x0 + 2, y + 1, C.eye); continue; }
    if (s.eyes === 'wide') { P.r(x0, y - 1, 2, 3, C.white); P.r(x0 + (gx > 0 ? 1 : 0), y + gy, 1, 2, C.eye); continue; }
    const x = x0 + gx;
    P.r(x, y + gy, 2, 2, C.eye);
    P.p(gx > 0 ? x : x + 1, y + gy, C.white);
  }
}

/* Садовник: каждое действие — набор кадров, рисуется попиксельно */
const ACTIONS = { water: 16, shovel: 14, hat: 10, wave: 10, joy: 12, pet: 14, wake: 8, land: 6, look: 16, think: 9999, cheer: 20 };
const IDLE = ['water', 'hat', 'wave', 'shovel', 'look'];
function drawGardener(P, s) {
  const f = s.f, a = s.a, lift = s.lift;
  // ноги
  let lf = 0, rf = 0;
  if (a === 'dangle') { lf = f % 2 ? -1 : 1; rf = -lf; }
  if (a === 'walk') { lf = [0, -1, 0, 1][f % 4]; rf = -lf; }
  P.r(19, 33 - lift, 4, 5 + Math.min(0, lf), C.ov); P.r(25, 33 - lift, 4, 5 + Math.min(0, rf), C.ov);
  P.r(18, 38 - lift + lf, 5, 3, C.boot); P.r(25, 38 - lift + rf, 5, 3, C.boot);
  P.r(18, 40 - lift + lf, 5, 1, C.bootD); P.r(25, 40 - lift + rf, 5, 1, C.bootD);
  const o = s.dy - lift;
  // рубашка и комбинезон
  P.r(17, 23 + o, 14, 5, C.shirt); P.r(17, 27 + o, 14, 1, C.shirtD);
  P.r(18, 26 + o, 12, 8, C.ov); P.r(20, 23 + o, 8, 4, C.ov);
  P.r(18, 33 + o, 12, 1, C.ovD); P.r(22, 28 + o, 4, 3, C.ovD); P.r(22, 28 + o, 4, 1, C.ovL);
  P.p(20, 24 + o, C.straw); P.p(27, 24 + o, C.straw);
  P.r(19, 23 + o, 1, 3, C.ovD); P.r(28, 23 + o, 1, 3, C.ovD);
  // левая рука с лейкой
  const canUp = a === 'water' && f > 1 && f < 14;
  if (canUp) {
    P.r(14, 22 + o, 3, 4, C.shirt); P.r(12, 22 + o, 3, 2, C.skin);
    P.r(6, 21 + o, 7, 5, C.can); P.r(6, 21 + o, 7, 1, C.canL); P.r(6, 25 + o, 7, 1, C.canD);
    P.r(8, 19 + o, 3, 1, C.canD); P.p(7, 20 + o, C.canD); P.p(11, 20 + o, C.canD);
    P.p(5, 24 + o, C.can); P.p(4, 25 + o, C.can); P.p(3, 26 + o, C.canD); P.r(2, 26 + o, 2, 2, C.canL);
  } else if (a === 'cheer' || a === 'dangle') {
    P.r(14, 19 + o, 3, 5, C.shirt); P.r(14, 16 + o, 3, 3, C.skin);
    P.r(10, 28 + o, 6, 5, C.can); P.r(10, 28 + o, 6, 1, C.canL); P.r(10, 32 + o, 6, 1, C.canD);
  } else {
    P.r(15, 24 + o, 3, 4, C.shirt); P.r(15, 28 + o, 3, 2, C.skin);
    P.r(10, 28 + o, 6, 5, C.can); P.r(10, 28 + o, 6, 1, C.canL); P.r(10, 32 + o, 6, 1, C.canD);
    P.r(12, 26 + o, 3, 1, C.canD); P.p(11, 27 + o, C.canD); P.p(15, 27 + o, C.canD);
    P.p(9, 30 + o, C.can); P.p(8, 29 + o, C.can); P.p(7, 28 + o, C.canD); P.r(6, 27 + o, 2, 1, C.canL);
  }
  // правая рука
  if (a === 'wave') { const sw = f % 2; P.r(30, 19 + o, 3, 5, C.shirt); P.r(30 + sw, 16 + o, 3, 3, C.skin); }
  else if (a === 'hat' && f > 1 && f < 8) { P.r(29, 17 + o, 3, 6, C.shirt); P.r(28, 14 + o, 3, 3, C.skin); }
  else if (a === 'joy' || a === 'cheer' || a === 'dangle') { P.r(30, 19 + o, 3, 5, C.shirt); P.r(30, 16 + o, 3, 3, C.skin); }
  else if (a === 'think') { P.r(29, 22 + o, 3, 4, C.shirt); P.r(27, 20 + o, 3, 2, C.skin); }
  else if (a === 'shovel') {
    const dig = [0, 0, 2, 4, 4, 2, 0, 0, 2, 4, 4, 2, 0, 0][f] || 0;
    P.r(30, 24 + o, 3, 4, C.shirt); P.r(30, 28 + o, 3, 2, C.skin);
    P.r(34, 15 + o + dig, 1, 19, C.wood); P.r(33, 15 + o + dig, 3, 1, C.woodD);
    P.r(33, 34 + o + dig, 3, 4, C.steel); P.r(33, 37 + o + dig, 3, 1, C.steelD); P.r(32, 29 + o, 3, 1, C.skin);
  } else { P.r(30, 24 + o, 3, 4, C.shirt); P.r(30, 28 + o, 3, 2, C.skin); }
  // голова
  P.ell(24, 17 + o, 6.5, 5.5, C.skin);
  P.ell(24, 20 + o, 6.6, 4.6, C.beard, (x, y) => y >= 19 + o);
  P.r(20, 19 + o, 8, 1, C.beardD); P.p(19, 19 + o, C.beard); P.p(28, 19 + o, C.beard);
  P.r(23, 18 + o, 2, 1, C.skinD);
  const happy = s.eyes === 'happy' || s.mood === 'love';
  if (happy) { P.p(18, 18 + o, C.blush); P.p(29, 18 + o, C.blush); }
  if (s.mood === 'surprised') P.r(23, 20 + o, 2, 2, C.mouth);
  else if (s.talk) P.r(23, 20 + o, 2, (s.t % 2) + 1, C.mouth);
  else if (happy) P.r(23, 20 + o, 2, 1, '#c0504a');
  eyes(P, 20, 26, 15 + o, s);
  // шляпа
  const hu = a === 'hat' && f > 2 && f < 7 ? -2 : 0;
  P.r(14, 12 + o + hu, 20, 2, C.straw); P.r(14, 13 + o + hu, 20, 1, C.strawD);
  P.r(18, 7 + o + hu, 12, 5, C.straw); P.r(18, 7 + o + hu, 12, 1, C.strawL);
  P.r(18, 10 + o + hu, 12, 2, C.ov); P.p(21, 8 + o + hu, C.strawD); P.p(26, 9 + o + hu, C.strawD);
}
function drawFx(P, q) {
  const x = Math.round(q.x), y = Math.round(q.y);
  if (q.k === 'heart') { P.r(x, y, 2, 1, C.heart); P.r(x + 3, y, 2, 1, C.heart); P.r(x, y + 1, 5, 1, C.heart); P.r(x + 1, y + 2, 3, 1, C.heart); P.p(x + 2, y + 3, C.heart); P.p(x, y, '#ff8fa3'); }
  if (q.k === 'drop') { P.p(x, y, C.water); P.p(x, y + 1, C.water); }
  if (q.k === 'dirt') P.p(x, y, C.dirt);
  if (q.k === 'spark') { P.p(x, y, C.yellow); P.p(x - 1, y, q.life % 6 < 3 ? C.white : C.yellow); P.p(x + 1, y, C.yellow); P.p(x, y - 1, C.yellow); P.p(x, y + 1, C.yellow); }
  if (q.k === 'z') { P.r(x, y, 3, 1, C.z); P.p(x + 1, y + 1, C.z); P.r(x, y + 2, 3, 1, C.z); }
  if (q.k === 'dot') P.p(x, y, '#ecf1ea');
}

/* ================= Состояние и хранение ================= */
const LS = 'gp_state', SS = 'gp_chat';
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  sget(k, d) { try { return JSON.parse(sessionStorage.getItem(k)) ?? d; } catch (e) { return d; } },
  sset(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pick = a => a[Math.floor(Math.random() * a.length)];
const lc = s => String(s || '').toLowerCase().replace(/ё/g, 'е');

/* ================= Питомец ================= */
class Pet {
  constructor(cfg) {
    this.cfg = cfg; setColors(cfg.colors);
    this.off = Object.assign(document.createElement('canvas'), { width: W, height: H });
    this.g = this.off.getContext('2d', { willReadFrequently: true });
    this.P = painter(this.g);
    this.a = 'idle'; this.f = 0; this.t = 0; this.acc = 0; this.len = 0;
    this.gx = 0; this.gy = 0; this.blink = 0; this.nextBlink = 20; this.mood = ''; this.talk = 0;
    this.fx = []; this.last = performance.now(); this.lastTouch = performance.now(); this.lastActive = performance.now();
    this.nextIdle = 60 + Math.random() * 60; this.nextWalk = 55 + Math.random() * 30; this.nextLine = 45 + Math.random() * 20;
    this.hover = false; this.petMoves = []; this.dir = 1; this.walkTo = null;
    this.build(); this.bind();
    requestAnimationFrame(t => this.frame(t));
  }
  /* ---------- разметка ---------- */
  build() {
    const s = this.cfg.size, w = Math.round(s * W / H);
    this.w = w; this.h = s;
    const root = this.root = document.createElement('div');
    root.className = 'gp'; root.style.setProperty('--gp-w', w + 'px'); root.style.setProperty('--gp-h', s + 'px');
    root.innerHTML = `<div class="gp-bubble" role="status" aria-live="polite"></div>
      <canvas class="gp-sprite" width="${W * 3}" height="${H * 3}" role="button" tabindex="0" aria-label="${esc(this.cfg.name)}, помощник по саду. Открыть чат"></canvas>
      <button class="gp-hide" type="button" aria-label="Спрятать помощника">×</button>`;
    this.cv = root.querySelector('.gp-sprite'); this.cg = this.cv.getContext('2d');
    this.bubble = root.querySelector('.gp-bubble');
    const tab = this.tab = document.createElement('button');
    tab.className = 'gp-tab'; tab.type = 'button'; tab.hidden = true;
    tab.innerHTML = `<canvas width="${W}" height="${H}" aria-hidden="true"></canvas><span>${esc(this.cfg.name)}</span>`;
    tab.setAttribute('aria-label', 'Позвать помощника ' + this.cfg.name);
    this.tabCv = tab.querySelector('canvas');
    document.body.append(root, tab);
    const st = store.get(LS, {});
    // при каждом заходе на страницу Фёдор появляется справа внизу, не у самого края
    this.pos = this.homePos();
    // заходит в кадр справа, чтобы его заметили
    if (!reduced && !st.hidden) { const home = this.pos.x; this.pos.x = innerWidth + 8; this.walkTo = home; this.a = 'walk'; this.fast = true; this.arrive = 'wave'; }
    this.place(!this.walkTo);
    if (st.hidden) this.hide(true);
  }
  homePos() { const mob = innerWidth < 640; return { x: innerWidth - this.w - (mob ? 20 : Math.max(60, innerWidth * .12)), y: innerHeight - this.h - (mob ? 90 : Math.max(64, innerHeight * .1)) }; }
  // где Фёдор прохаживается: правая часть экрана, ближе к центру
  zone() { const mob = innerWidth < 640, R = innerWidth - this.w - (mob ? 12 : 40); return [Math.min(R, mob ? innerWidth * .3 : innerWidth * .55), R]; }
  clamp() {
    const m = innerWidth < 640 ? 6 : 16;
    if (!this.fast) this.pos.x = Math.max(m, Math.min(innerWidth - this.w - m, this.pos.x));
    this.pos.y = Math.max(90, Math.min(innerHeight - this.h - m, this.pos.y)); // сверху место под облачко
  }
  place(save) {
    this.clamp();
    this.root.style.transform = `translate(${Math.round(this.pos.x)}px,${Math.round(this.pos.y)}px)`;
    this.root.classList.toggle('left', this.pos.x < innerWidth / 2);
    if (save) store.set(LS, Object.assign(store.get(LS, {}), { pos: { x: this.pos.x / innerWidth, y: this.pos.y / innerHeight } }));
    if (this.bubble && this.bubble.classList.contains('on')) this.fitBubble();
    this.onMove && this.onMove();
  }
  // Не закрывать панель корзины и кнопки внизу экрана
  avoid() {
    // не стоять на корзине и плашке cookie
    [document.getElementById('cartbar'), document.querySelector('.ck:not(.out)')].forEach(bar => {
      if (!bar || bar.hidden) return;
      const r = bar.getBoundingClientRect(), top = r.top - (0);
      const me = { l: this.pos.x, r: this.pos.x + this.w, t: this.pos.y, b: this.pos.y + this.h };
      if (me.r > r.left - 6 && me.l < r.right + 6 && me.b > top - 6) { this.pos.y = top - this.h - 10; this.place(false); }
    });
  }
  hide(quiet) {
    this.hidden = true; this.root.hidden = true; this.tab.hidden = false;
    this.onHide && this.onHide();
    store.set(LS, Object.assign(store.get(LS, {}), { hidden: true }));
    if (!quiet) this.tab.focus();
  }
  show() {
    this.hidden = false; this.root.hidden = false; this.tab.hidden = true;
    store.set(LS, Object.assign(store.get(LS, {}), { hidden: false }));
    this.play('wave', true); this.say('С возвращением! Я тут, если что.');
  }
  /* ---------- речь и действия ---------- */
  emit(k, x, y, vx, vy) { if (this.fx.length < 40) this.fx.push({ k, x, y, vx, vy, life: 0 }); }
  say(text, ms, onClick) {
    if (!text || this.hidden) return;
    const b = this.bubble;
    b.textContent = text; b.style.translate = ''; b.classList.add('on'); b.classList.toggle('click', !!onClick);
    this.fitBubble();
    b.onclick = onClick ? () => { b.classList.remove('on'); onClick(); } : null;
    this.talk = Math.min(24, 6 + text.length / 4);
    clearTimeout(this.sayT); this.sayT = setTimeout(() => b.classList.remove('on'), ms || Math.max(2600, text.length * 70));
  }
  // облачко не должно уходить за края экрана
  fitBubble() {
    const b = this.bubble; b.style.translate = '';
    const r = b.getBoundingClientRect(), m = 10;
    const dx = r.left < m ? m - r.left : r.right > innerWidth - m ? innerWidth - m - r.right : 0;
    const dy = r.top < m ? m - r.top : 0;
    if (dx || dy) b.style.translate = `${Math.round(dx)}px ${Math.round(dy)}px`;
  }
  sayKind(kind) { const l = SAY[kind]; if (l) this.say(pick(l)); }
  quiet() { this.bubble.classList.remove('on'); }
  play(a, quiet) {
    if (this.a === 'sleep' && a !== 'wake') { this.wake(); return; }
    this.a = a; this.f = 0; this.len = ACTIONS[a] || 9999;
    if (!quiet) this.sayKind(a);
    if (a === 'joy' || a === 'cheer') for (let i = 0; i < 5; i++) this.emit('spark', 24 + (Math.random() - .5) * 26, 12, (Math.random() - .5), -.8 - Math.random() * .5);
  }
  touch() { this.lastTouch = performance.now(); if (this.a === 'sleep') this.wake(); }
  wake() { this.a = 'idle'; this.play('wake', true); this.sayKind('wake'); }
  sleep() { this.a = 'sleep'; this.f = 0; this.walkTo = null; this.sayKind('sleep'); }
  celebrate() {
    this.touch(); this.play('cheer', true); this.mood = 'love';
    this.jump = 1;
    const box = document.createElement('canvas'); box.className = 'gp-confetti'; box.width = 120; box.height = 120;
    const cx = this.pos.x + this.w / 2, cy = this.pos.y + this.h / 2;
    box.style.left = (cx - 150) + 'px'; box.style.top = (cy - 220) + 'px';
    document.body.appendChild(box);
    const g = box.getContext('2d'), cols = [C.leaf, C.leafD, C.petal, C.petalL, C.pink, C.yellow];
    const parts = Array.from({ length: reduced ? 14 : 46 }, () => ({ x: 60 + (Math.random() - .5) * 16, y: 92, vx: (Math.random() - .5) * 3.2, vy: -2.4 - Math.random() * 2.4, c: pick(cols), k: Math.random() < .5 ? 'leaf' : 'flower', r: 0 }));
    let n = 0;
    const tick = () => {
      g.clearRect(0, 0, 120, 120);
      for (const q of parts) {
        q.x += q.vx; q.y += q.vy; q.vy += .09; q.vx *= .985;
        const x = Math.round(q.x), y = Math.round(q.y);
        g.fillStyle = q.c;
        if (q.k === 'leaf') { g.fillRect(x, y, 2, 1); g.fillStyle = C.leafD; g.fillRect(x + 1, y + 1, 1, 1); }
        else { g.fillRect(x, y - 1, 1, 1); g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y + 1, 1, 1); g.fillStyle = C.yellow; g.fillRect(x, y, 1, 1); }
      }
      if (++n < 90) requestAnimationFrame(tick); else box.remove();
    };
    requestAnimationFrame(tick);
  }
  /* ---------- управление мышью и пальцем ---------- */
  bind() {
    const el = this.cv;
    addEventListener('pointermove', e => {
      this.lastActive = performance.now();
      if (this.drag) return;
      const px = this.pos.x + this.w / 2, py = this.pos.y + this.h * .35;
      const dx = e.clientX - px, dy = e.clientY - py;
      this.gx = Math.abs(dx) < 30 ? 0 : Math.sign(dx) * this.dir; this.gy = dy < -60 ? -1 : dy > 60 ? 1 : 0;
    }, { passive: true });
    ['scroll', 'keydown'].forEach(ev => addEventListener(ev, () => { this.lastActive = performance.now(); }, { passive: true }));
    el.addEventListener('pointerenter', () => {
      this.hover = true; this.touch();
      if (this.a === 'idle' && !this.chatOpen && performance.now() - (this.lastHoverSay || 0) > 15000) { this.lastHoverSay = performance.now(); this.sayKind('hover'); }
    });
    el.addEventListener('pointerleave', () => { this.hover = false; this.petMoves = []; });
    el.addEventListener('pointermove', e => {
      if (this.drag || this.down) return;
      this.touch();
      // поглаживание: частая смена направления
      const now = performance.now(), m = this.petMoves, dir = Math.sign(e.movementX || 0);
      if (dir && (!m.length || m[m.length - 1].d !== dir)) m.push({ d: dir, t: now });
      while (m.length && now - m[0].t > 1000) m.shift();
      if (m.length >= 5 && this.a !== 'pet') { this.petMoves = []; this.play('pet', true); this.sayKind('pet'); this.mood = 'love'; }
    });
    el.addEventListener('pointerdown', e => {
      if (e.button) return;
      this.touch(); this.down = { x: e.clientX, y: e.clientY, ox: e.clientX - this.pos.x, oy: e.clientY - this.pos.y, t: performance.now() };
      el.setPointerCapture(e.pointerId);
      this.holdT = setTimeout(() => this.startDrag(), 380);
    });
    el.addEventListener('pointermove', e => {
      if (!this.down) return;
      if (!this.drag && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) > 7) this.startDrag();
      if (this.drag) { this.pos.x = e.clientX - this.down.ox; this.pos.y = e.clientY - this.down.oy; this.place(false); }
    });
    const up = cancel => {
      clearTimeout(this.holdT);
      if (!this.down) return;
      const wasDrag = this.drag; this.down = null; this.drag = false; this.root.classList.remove('drag');
      if (wasDrag) this.land();
      else if (!cancel) { this.play('joy', true); if (!this.chatOpen) this.sayKind('joy'); this.onTap && this.onTap(); }
    };
    el.addEventListener('pointerup', () => up(false));
    el.addEventListener('pointercancel', () => up(true));
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.touch(); this.play('joy', true); this.onTap && this.onTap(); } });
    this.root.querySelector('.gp-hide').onclick = () => this.hide();
    this.tab.onclick = () => this.show();
    addEventListener('resize', () => { this.place(false); });
    document.addEventListener('visibilitychange', () => { this.last = performance.now(); this.acc = 0; });
  }
  startDrag() {
    if (!this.down || this.drag) return;
    this.drag = true; this.walkTo = null; this.root.classList.add('drag');
    this.play('dangle', true); this.mood = 'surprised'; this.sayKind('dangle');
  }
  land() {
    this.a = 'land'; this.f = 0; this.len = ACTIONS.land; this.mood = '';
    this.place(true); this.avoid(); this.sayKind('land');
    for (let i = 0; i < 5; i++) this.emit('dirt', 24 + (i - 2) * 4, 41, (i - 2) * .5, -.8);
  }
  /* ---------- кадры ---------- */
  step() {
    this.t++;
    if (this.talk > 0) this.talk--;
    if (--this.nextBlink <= 0) { this.blink = 2; this.nextBlink = 20 + Math.random() * 30; }
    if (this.blink > 0) this.blink--;
    const now = performance.now(), busy = this.chatOpen || this.drag || this.hidden;
    // засыпает, если долго никто ничего не делает
    if (this.a === 'idle' && !busy && now - this.lastActive > 150000 && now - this.lastTouch > 150000) this.sleep();
    if (this.a === 'sleep' && this.t % 14 === 0) this.emit('z', 32, 8, .25, -.35);
    // случайные занятия
    if (this.a === 'idle' && !this.drag && --this.nextIdle <= 0) { this.play(pick(IDLE), Math.random() < .6 || this.chatOpen); this.nextIdle = 70 + Math.random() * 80; }
    if (!busy && this.a !== 'sleep' && this.nextWalk > 0) this.nextWalk--;
    if (this.a === 'idle' && !busy && !reduced && this.nextWalk <= 0) {
      // каждые 8–14 секунд проходит по своей зоне и иногда машет
      this.nextWalk = 65 + Math.random() * 50;
      const [L, R] = this.zone(), M = (L + R) / 2, tx = this.pos.x > M ? L + Math.random() * (M - L) : M + Math.random() * (R - M); // в другую половину зоны
      if (Math.abs(tx - this.pos.x) > 40) { this.walkTo = tx; this.a = 'walk'; this.f = 0; this.len = 9999; this.arrive = Math.random() < .5 ? 'wave' : ''; }
    }
    if (this.a === 'idle' && !busy && --this.nextLine <= 0) {
      this.nextLine = 420 + Math.random() * 300;
      if (!this.mute && (this.cfg.lines || []).length) this.say(pick(this.cfg.lines));
    }
    if (this.a === 'walk') {
      if (this.walkTo == null) { this.a = 'idle'; }
      else {
        const d = this.walkTo - this.pos.x; this.dir = Math.sign(d) || 1;
        this.pos.x += Math.sign(d) * Math.min(Math.abs(d), this.w / (this.fast ? 12 : 20));
        this.place(false);
        if (Math.abs(d) < 1) { this.walkTo = null; this.a = 'idle'; this.fast = false; this.place(true); if (this.arrive) { const a = this.arrive; this.arrive = ''; this.dir = -1; this.play(a, true); } }
      }
    }
    if (this.a === 'look') this.gx = [0, -1, -1, -1, 0, 1, 1, 1, 0, 0, -1, 0, 1, 0, 0, 0][this.f] || 0;
    if (this.jump) { this.jump++; if (this.jump > 10) this.jump = 0; }
    if (!['idle', 'sleep', 'walk', 'dangle', 'think'].includes(this.a)) {
      this.f++;
      if (this.f >= this.len) { this.a = 'idle'; this.f = 0; this.mood = ''; }
    } else if (this.a === 'walk' || this.a === 'dangle') this.f++;
    if (this.a === 'pet' && this.f % 3 === 0) this.emit('heart', 20 + Math.random() * 8, 10, (Math.random() - .5) * .4, -.6);
    if (this.a === 'cheer' && this.f % 4 === 0) this.emit('spark', 24 + (Math.random() - .5) * 28, 10, (Math.random() - .5), -.7);
    if (this.a === 'think' && this.t % 3 === 0) this.emit('dot', 33 + (this.t / 3 % 3) * 3, 6, 0, 0);
    if (this.a === 'water' && this.f > 2 && this.f < 13) this.emit('drop', 3 + Math.random() * 2, 28, 0, .6);
    if (this.a === 'shovel' && (this.f === 4 || this.f === 10)) for (let i = 0; i < 3; i++) this.emit('dirt', 34, 38, (Math.random() - .3) * .8, -1 - Math.random());
    for (const q of this.fx) { q.x += q.vx; q.y += q.vy; q.life++; if (q.k === 'dirt' || q.k === 'drop') q.vy += .25; }
    this.fx = this.fx.filter(q => q.life < (q.k === 'dot' ? 3 : 22) && q.y < H && q.y > -4);
  }
  state() {
    const a = this.a, sleeping = a === 'sleep';
    let e = 'open';
    if (sleeping) e = 'closed';
    else if (['joy', 'pet', 'cheer', 'land'].includes(a) || this.mood === 'love') e = 'happy';
    else if (this.blink) e = 'blink';
    else if (this.hover || a === 'dangle' || this.mood === 'surprised') e = 'wide';
    const breathe = sleeping ? (Math.floor(this.t / 8) % 2) : (Math.floor(this.t / 5) % 2);
    const lift = a === 'dangle' ? 3 : this.jump ? [0, 2, 4, 5, 5, 4, 2, 0, 0, 0, 0][this.jump] : 0;
    const dy = a === 'land' ? [3, 2, 0, 1, 0, 0][this.f] || 0 : a === 'walk' ? this.f % 2 : breathe;
    return { a, f: this.f, t: this.t, eyes: e, gx: sleeping ? 0 : this.gx, gy: sleeping ? 0 : (a === 'think' ? -1 : this.gy), dy, lift, mood: this.mood, talk: this.talk > 0 && !sleeping };
  }
  render() {
    const g = this.g, s = this.state();
    g.clearRect(0, 0, W, H);
    const flip = this.dir < 0;
    g.save(); if (flip) { g.translate(W, 0); g.scale(-1, 1); }
    drawGardener(this.P, s);
    g.restore();
    outline(g);
    for (const q of this.fx) drawFx(this.P, q);
    const draw = (cv, c, shadow) => {
      c.imageSmoothingEnabled = false; c.clearRect(0, 0, cv.width, cv.height);
      const k = cv.width / W;
      if (shadow) { c.fillStyle = 'rgba(20,34,26,.22)'; const sw = s.a === 'dangle' ? 10 : 18 - s.lift; c.fillRect((24 - sw / 2) * k, 41 * k, sw * k, 2 * k); }
      c.drawImage(this.off, 0, 0, cv.width, cv.height);
    };
    if (!this.hidden) draw(this.cv, this.cg, true);
    else if (this.t % 4 === 0) draw(this.tabCv, this.tabCv.getContext('2d'), false);
    this.mirrors && this.mirrors.forEach(cv => draw(cv, cv.getContext('2d'), false));
  }
  frame(now) {
    if (!document.hidden) {
      this.acc += Math.min(1000, now - this.last);
      let stepped = false;
      while (this.acc > 1000 / FPS) { this.acc -= 1000 / FPS; this.step(); stepped = true; }
      if (stepped) this.render();
    }
    this.last = now;
    requestAnimationFrame(t => this.frame(t));
  }
}

/* ================= Мозг консультанта =================
   Работает и без языковой модели: сценарии, подбор по каталогу и цены калькулятора.
   Если в CRM подключена модель, свободные вопросы уходят на сервер (api.php?action=chat). */
const SVC_SYN = [
  [/^проект/, ['проект', 'планиров', 'зонир', 'ландшафтн', 'дизайн участ', 'с нуля', 'с чего начать']],
  [/^цветник/, ['цветник', 'клумб', 'миксбордер', 'цветы', 'цвело']],
  [/^дендро/, ['дендро', 'деревь', 'кустарн', 'подобрать растен', 'озелен']],
  [/^авторск/, ['надзор', 'курир', 'контрол', 'проследит']],
  [/^беседк/, ['беседк', 'кухн', 'барбекю', 'навес', 'мангал']],
  [/^садов/, ['мебел', 'скамей', 'скамейк', 'лавоч', 'шпалер', 'пергол']],
  [/^камен/, ['камен', 'камн', 'горк', 'рокари', 'альпинар', 'скал', 'ручей']],
  [/^дорож/, ['дорож', 'тропин', 'мощен', 'плитк', 'дорожк']],
  [/^арт/, ['арт', 'скульпт', 'изюмин', 'декор', 'фигур']]
];
const RATE_SYN = {
  design: ['проект', 'план', 'с нуля', 'дизайн'], dendro: ['дендро', 'растен', 'подбор', 'озелен'],
  visit: ['выезд', 'консульт', 'приехать', 'посмотреть участ'], supervision: ['надзор', 'курир', 'контрол'],
  flowerbed: ['цветник', 'клумб', 'миксбордер'], gazebo: ['беседк', 'кухн', 'барбекю', 'навес'], furniture: ['скамей', 'шпалер', 'мебел', 'лавоч', 'пергол']
};
const TAG_SYN = {
  'тень': ['тень', 'тени', 'тенист', 'север', 'под деревь'], 'полутень': ['полутен'], 'солнце': ['солн', 'юг', 'светл'],
  'неприхотливые': ['неприхотл', 'без ухода', 'простые', 'легк', 'мало ухода', 'не умею', 'начинающ'],
  'аромат': ['аромат', 'запах', 'пахн', 'душист'], 'живая изгородь': ['изгород', 'забор', 'закрыть', 'спрятать', 'соседей'],
  'всё лето': ['все лето', 'долго цвет', 'непрерыв', 'весь сезон'], 'весна': ['весн', 'ранн'], 'круглый год': ['зим', 'круглый год', 'вечнозел'],
  'лианы': ['лиан', 'вьющ', 'арк', 'беседк', 'шпалер'], 'крупные цветы': ['крупн'], 'влажные места': ['влажн', 'сыро', 'вода', 'водоем'], 'яркие листья': ['листь', 'листв']
};
const STEMS = w => lc(w).split(/[^a-zа-я0-9]+/).filter(x => x.length >= 4).map(x => x.slice(0, 5));
const has = (t, arr) => arr.some(k => t.includes(k));

function serviceMatches(t) {
  const S = Site.data().services || [];
  return S.filter(s => {
    const ti = lc(s.title), syn = (SVC_SYN.find(([re]) => re.test(ti)) || [, []])[1];
    return has(t, syn) || STEMS(s.title).some(st => t.includes(st));
  });
}
function rateMatches(t) {
  const R = Site.data().rates, ids = [];
  [...R.perSot, ...R.fixed].forEach(([id, label]) => { if (has(t, RATE_SYN[id] || []) || STEMS(label).some(st => st.length >= 5 && t.includes(st))) ids.push(id); });
  return ids;
}
function plantMatches(t) {
  const P = (Site.visible('nursery') ? Site.data().plants || [] : []).filter(p => !p.out);
  const tags = Object.entries(TAG_SYN).filter(([, syn]) => has(t, syn)).map(([tag]) => tag);
  return P.map(p => {
    const pt = lc(p.tags || '') + ' ' + lc(p.note || '');
    let sc = tags.filter(tag => pt.includes(tag)).length * 2;
    if (STEMS(p.name).some(st => t.includes(st))) sc += 3;
    return [p, sc];
  }).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).map(x => x[0]);
}
function parseArea(t) {
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*(сот|сотк|соток|ар\b|га\b|гектар|м2|м²|кв\.?\s*м|квадрат|метр)/);
  if (m) { let n = parseFloat(m[1].replace(',', '.')); const u = m[2]; if (/^га|гектар/.test(u)) n *= 100; if (/м2|м²|кв|квадрат|метр/.test(u)) n /= 100; return Math.max(1, Math.round(n)); }
  return 0;
}
function parseBudget(t) {
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*(млн|миллион|тыс|тысяч|т\.?\s?р|к\b|k\b|руб|₽)/);
  if (!m) return 0; let n = parseFloat(m[1].replace(',', '.'));
  if (/млн|миллион/.test(m[2])) n *= 1e6; else if (/тыс|тысяч|т\.?\s?р|к|k/.test(m[2])) n *= 1e3;
  return n >= 1000 ? n : 0;
}
const PERM = /(перм|краснокамск|кунгур|чайковск|березник|соликамск|усть-?качк|лобанов|нижн(ие|ей) мулл|добрянк|чусов|лысьв|оханск|осинск|верещагин|полазн|кондратов|фролы|култаев|садовое|пермск)/;
const FAR = /(москв|петербург|питер|екатеринбург|казан|уф[аеы]|челябинск|ижевск|киров|тюмен|новосибирск|сочи|краснодар)/;
function parseRegion(t, raw) {
  const m = t.match(PERM) || t.match(FAR); if (!m) return '';
  const i = m.index, src = raw || t;
  let a = i, b = i + m[0].length; while (a > 0 && /[\p{L}-]/u.test(src[a - 1])) a--; while (b < src.length && /[\p{L}-]/u.test(src[b])) b++;
  const w = src.slice(a, b); return w.charAt(0).toUpperCase() + w.slice(1);
}
const PHONE = /(\+?\d[\d\s\-()]{8,}\d)/;

/* ================= Чат ================= */
class Chat {
  constructor(pet, cfg, ai) {
    this.pet = pet; this.cfg = cfg; this.ai = ai;
    const saved = store.sget(SS, null);
    this.msgs = saved ? saved.msgs : [];          // {who:'bot'|'me', text, cards?}
    this.ctx = saved ? saved.ctx : {};             // area, region, budget, wishes, name, phone, rates[], flow, step
    this.build();
    if (this.msgs.length) this.redraw();
  }
  save() { store.sset(SS, { msgs: this.msgs.slice(-40), ctx: this.ctx }); }
  build() {
    const el = this.el = document.createElement('section');
    el.className = 'gp-chat'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Чат с помощником ' + this.cfg.name);
    el.innerHTML = `<header><canvas width="${W * 2}" height="${H * 2}" aria-hidden="true"></canvas><div><b>${esc(this.cfg.name)}</b><span>садовник-консультант</span></div>
        <button type="button" class="gp-new" aria-label="Начать разговор заново" title="Начать заново">↺</button><button type="button" class="gp-x" aria-label="Закрыть чат">×</button></header>
      <div class="gp-log" aria-live="polite"></div>
      <div class="gp-quick"></div>
      <form class="gp-form"><label class="gp-sr" for="gpIn">Сообщение</label><input id="gpIn" autocomplete="off" maxlength="600" placeholder="Спросите про сад, цены, растения…"><button aria-label="Отправить">➤</button></form>`;
    document.body.appendChild(el);
    this.log = el.querySelector('.gp-log'); this.quickEl = el.querySelector('.gp-quick'); this.input = el.querySelector('input');
    this.pet.mirrors = [el.querySelector('header canvas')];
    el.querySelector('.gp-x').onclick = () => this.close();
    el.querySelector('.gp-new').onclick = () => { this.msgs = []; this.ctx = {}; this.save(); this.log.innerHTML = ''; this.greet(); };
    el.querySelector('form').onsubmit = e => { e.preventDefault(); const v = this.input.value.trim(); if (!v || this.busy) return; this.input.value = ''; this.user(v); };
    el.addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); });
    this.quickEl.onclick = e => { const b = e.target.closest('button'); if (b && !this.busy) this.quick(b.dataset.q, b.textContent); };
    this.log.onclick = e => this.cardAction(e);
  }
  position() {
    if (this.el.hidden) return;
    const mob = innerWidth < 640;
    this.el.classList.toggle('mob', mob);
    if (mob) { this.el.style.left = this.el.style.top = ''; return; }
    const p = this.pet.pos, w = this.el.offsetWidth, h = this.el.offsetHeight;
    let x = p.x + this.pet.w / 2 > innerWidth / 2 ? p.x + this.pet.w - w : p.x;
    let y = p.y - h - 12; if (y < 10) y = p.y + this.pet.h + 12;
    x = Math.max(10, Math.min(innerWidth - w - 10, x)); y = Math.max(10, Math.min(innerHeight - h - 10, y));
    this.el.style.left = x + 'px'; this.el.style.top = y + 'px';
  }
  open(starter) {
    if (this.el.hidden) {
      this.el.hidden = false; this.pet.chatOpen = true; this.pet.quiet(); this.position();
      if (!this.msgs.length) this.greet();
      setTimeout(() => this.input.focus({ preventScroll: true }), 50);
    }
    if (starter) this.quick(starter);
  }
  close() { this.el.hidden = true; this.pet.chatOpen = false; this.pet.cv.focus({ preventScroll: true }); }
  toggle() { this.el.hidden ? this.open() : this.close(); }
  /* ---------- вывод ---------- */
  bot(text, cards, quick) {
    const m = { who: 'bot', text, cards: cards || [] };
    this.msgs.push(m); this.save();
    // ответ появляется не мгновенно: сначала «печатает…», потом плавно сообщение
    this.pending = (this.pending || 0) + 1;
    this.q = (this.q || Promise.resolve()).then(async () => {
      if (!this.el.hidden && !reduced) {
        this.typingOn();
        await new Promise(r => setTimeout(r, Math.min(1300, 450 + (text || '').length * 7)));
        this.typingOff();
      }
      this.draw(m, true); this.setQuick(quick); this.settle(m);
      this.pet.talk = Math.min(24, 6 + (text || '').length / 5);
      if (this.el.hidden && text) this.pet.say('Я ответил вам в чате', 5000, () => this.open());
      this.pending--;
    });
  }
  typingOn() {
    if (this.typing && this.typing.isConnected) return;
    this.typing = document.createElement('div'); this.typing.className = 'gp-m bot typing';
    this.typing.innerHTML = `<p><span>${esc(this.cfg.name)} печатает</span><i></i><i></i><i></i></p>`;
    this.log.appendChild(this.typing); this.scroll();
  }
  typingOff() { this.typing && this.typing.remove(); }
  scroll() { this.log.scrollTo({ top: this.log.scrollHeight, behavior: reduced ? 'auto' : 'smooth' }); }
  draw(m, anim) {
    const d = document.createElement('div'); d.className = 'gp-m ' + m.who + (anim ? ' new' : '');
    d.innerHTML = (m.text ? `<p>${esc(m.text).replace(/\n/g, '<br>')}</p>` : '') + (m.cards || []).map(c => this.card(c)).join('');
    this.log.appendChild(d);
    // длинный ответ показываем с начала, короткий — просто прокручиваем вниз
    if (anim && m.who === 'bot') this.log.scrollTo({ top: Math.min(d.offsetTop - 12, this.log.scrollHeight), behavior: reduced ? 'auto' : 'smooth' });
    else this.scroll();
  }
  // варианты ответа должны быть видны: докручиваем, но начало длинного сообщения не прячем
  settle(m) {
    const d = [...this.log.querySelectorAll('.gp-m')].pop(); if (!d) return;
    const need = this.log.scrollHeight - this.log.clientHeight, long = (m.cards || []).length > 0 && this.log.scrollHeight - d.offsetTop > this.log.clientHeight;
    this.log.scrollTo({ top: long ? Math.max(0, d.offsetTop - 12) : need, behavior: reduced ? 'auto' : 'smooth' });
  }
  redraw() { this.log.innerHTML = ''; this.msgs.forEach(m => this.draw(m)); this.setQuick(this.lastQuick || this.menu()); }
  setQuick(q) {
    q = this.allow(q); this.lastQuick = q;
    this.quickEl.innerHTML = (q || []).map(([id, label]) => `<button type="button" data-q="${esc(id)}">${esc(label)}</button>`).join('');
    // быстрые ответы живут в самой ленте, под последним сообщением, и ничего не закрывают
    this.log.appendChild(this.quickEl);
  }
  menu() { return this.allow([['calc', 'Рассчитать стоимость'], ['services', 'Что вы делаете?'], ['plants', 'Подобрать растения'], ['lead', 'Оставить заявку']]); }
  // не предлагаем то, что выключено в CRM
  allow(q) { const need = { calc: 'calc', plants: 'nursery', services: 'services', projects: 'projects' }; return (q || []).filter(([id]) => !need[id] || Site.visible(need[id])); }
  card(c) {
    const D = Site.data(), img = p => p ? `<img src="${esc(Site.img(p))}" alt="" loading="lazy">` : '';
    if (c.t === 'service') { const s = D.services.find(x => x.title === c.name); if (!s) return ''; return `<div class="gp-card">${img(s.img)}<div><b>${esc(s.title)}</b><small>${esc(s.text)}</small><button type="button" data-a="order" data-v="${esc(s.title)}">Заказать</button></div></div>`; }
    if (c.t === 'plant') { const p = D.plants.find(x => x.name === c.name); if (!p) return ''; const inCart = Site.cart().includes(p.name); return `<div class="gp-card">${img(p.img)}<div><b>${esc(p.name)}</b><small>${esc(p.note || p.tags || '')}. ${esc(Site.plantPrice(p))}</small><button type="button" data-a="cart" data-v="${esc(p.name)}" ${inCart ? 'class="on"' : ''} ${p.out && !inCart ? 'disabled' : ''}>${inCart ? 'Добавлено ✓' : 'В заказ'}</button></div></div>`; }
    if (c.t === 'project') { const p = D.projects.find(x => x.title === c.name); if (!p) return ''; const pr = p.pairs[0] || {}; return `<div class="gp-card">${img(pr.after)}<div><b>${esc(p.title)}</b><small>${esc(p.area || '')}</small><button type="button" data-a="goto" data-v="projects">Посмотреть до и после</button></div></div>`; }
    if (c.t === 'estimate') return `<div class="gp-est"><b>${c.mid ? '≈ ' + esc(Site.rub(c.mid)) : esc(c.total)}</b><small>${c.mid ? 'Обычно ' + esc(c.total) + '. ' : ''}${(c.per || []).length ? `Участок ${esc(c.area)} сот., ${esc(String(c.state).toLowerCase())}` : ''}</small><ul>${c.rows.map(r => `<li><span>${esc(r[0])}</span><span>${esc(Site.rub(r[1]))}</span></li>`).join('')}</ul><small>Это ориентир по ценам с сайта. Точную стоимость назовём после выезда на участок.</small><button type="button" data-a="lead-est">Получить точную стоимость</button></div>`;
    if (c.t === 'confirm') return `<div class="gp-confirm" data-id="${c.id}"><b>Проверьте заявку</b><dl><dt>Имя</dt><dd>${esc(c.name || '—')}</dd><dt>Телефон</dt><dd>${esc(c.phone)}</dd>${c.comment ? `<dt>Суть</dt><dd>${esc(c.comment)}</dd>` : ''}</dl>
      ${c.done ? `<p class="ok">${c.done === 'sent' ? 'Отправлено ✓' : 'Отменено'}</p>` : `<button type="button" data-a="send" data-v="${c.id}">Отправить заявку</button><button type="button" class="ghost" data-a="edit" data-v="${c.id}">Исправить</button>
      <small>Нажимая «Отправить», вы соглашаетесь на <a href="privacy.html" target="_blank" rel="noopener">обработку персональных данных</a>.</small>`}</div>`;
    if (c.t === 'cartlist') return `<div class="gp-est"><b>В заказе</b><ul>${c.items.map(i => `<li><span>${esc(i)}</span></li>`).join('')}</ul><small>Цену и наличие сорта менеджер сообщит при звонке.</small></div>`;
    return '';
  }
  async cardAction(e) {
    const b = e.target.closest('button[data-a]'); if (!b || this.busy) return;
    const a = b.dataset.a, v = b.dataset.v;
    if (a === 'cart') {
      const inCart = Site.cart().includes(v);
      inCart ? Site.removeFromCart(v) : Site.addToCart(v);
      b.classList.toggle('on', !inCart); b.textContent = inCart ? 'В заказ' : 'Добавлено ✓';
      if (!inCart) { this.pet.play('joy', true); this.setQuick([['checkout', 'Оформить заказ'], ['plants', 'Ещё растения']]); }
    }
    if (a === 'order') { this.ctx.service = v; this.me('Хочу заказать: ' + v); this.startLead('service'); }
    if (a === 'goto') { Site.goTo(v); if (innerWidth < 640) this.close(); }
    if (a === 'lead-est') { this.me('Хочу точную стоимость'); this.startLead('calc'); }
    if (a === 'send') this.sendLead(v, b);
    if (a === 'edit') { this.markConfirm(v, 'cancel'); this.ctx.flow = 'lead'; this.ctx.phone = ''; this.ctx.step = 'name'; this.bot('Хорошо, давайте заново. Как к вам обращаться?', null, []); }
  }
  me(text) { this.msgs.push({ who: 'me', text }); this.draw(this.msgs[this.msgs.length - 1], true); this.setQuick([]); this.save(); }
  greet() {
    const sec = this.section || 'home';
    const extra = { nursery: ' Могу подобрать растения из нашего питомника.', services: ' Могу прикинуть стоимость по нашим ценам.', calc: ' Помогу с расчётом.', projects: ' Расскажу, как мы делали эти сады.' }[sec] || '';
    this.bot(`Здравствуйте! Я ${this.cfg.name}, садовник.${extra} Чем помочь?`, null, this.menu());
  }
  think(on) {
    this.busy = on; this.el.classList.toggle('busy', on);
    if (on) { this.pet.a = 'think'; this.pet.f = 0; this.typingOn(); }
    else { if (this.pet.a === 'think') this.pet.a = 'idle'; this.typingOff(); }
  }
  /* ---------- ввод ---------- */
  quick(id, label) {
    if (label) this.me(label);
    const R = Site.data().rates;
    if (id === 'calc') return this.startCalc();
    if (id === 'services') return this.showServices();
    if (id === 'plants') return this.askPlants();
    if (id === 'lead') return this.startLead('consult');
    if (id === 'checkout') return this.checkout();
    if (id === 'menu') return this.bot('Чем ещё помочь?', null, this.menu());
    if (id === 'contacts') return this.contacts();
    if (id === 'how') return this.how();
    if (id.startsWith('area:')) { this.ctx.area = +id.slice(5); return this.calcNext(); }
    if (id.startsWith('state:')) { this.ctx.state = id.slice(6); return this.calcNext(); }
    if (id.startsWith('rate:')) { const r = id.slice(5); this.ctx.rates = this.ctx.rates || []; if (!this.ctx.rates.includes(r)) this.ctx.rates.push(r); return this.calcWorks(); }
    if (id === 'calc-done') return this.calcResult();
    if (id === 'lead-est') return this.startLead('calc');
    if (id === 'projects') return this.projects();
    if (id === 'about') return this.about();
    if (id.startsWith('tag:')) return this.recommendPlants(id.slice(4));
    if (id === 'skip') { if (this.ctx.flow === 'lead' && this.ctx.step === 'comment') return this.leadConfirm(''); }
    if (id === 'no-name') { if (this.ctx.flow === 'lead') { this.ctx.name = ''; if (this.ctx.phone) { this.ctx.step = 'comment'; return this.leadAskComment(); } this.ctx.step = 'phone'; return this.bot('Хорошо. Оставьте телефон, и мы перезвоним.', null, []); } }
    this.user(label || id, true);
  }
  async user(text, already) {
    if (!already) this.me(text);
    const t = lc(text);
    // попутно запоминаем, что рассказал посетитель
    const area = parseArea(t); if (area) this.ctx.area = area;
    const budget = parseBudget(t); if (budget) this.ctx.budget = budget;
    const reg = parseRegion(t, text); if (reg) this.ctx.region = reg;
    if (t.length > 25 && !PHONE.test(t)) this.ctx.wishes = (this.ctx.wishes ? this.ctx.wishes + '; ' : '') + text.slice(0, 200);
    this.ctx.wishes = (this.ctx.wishes || '').slice(-400);
    // идущие сценарии (заявка, расчёт) ведём сами: так надёжнее
    if (this.ctx.flow === 'lead') return this.leadStep(text);
    if (this.ctx.flow === 'calc' && (this.ctx.step === 'area' || this.ctx.step === 'state') && (area || /^\d+$/.test(t.trim()))) {
      if (!area && this.ctx.step === 'area') this.ctx.area = +t.trim();
      return this.calcNext();
    }
    if (this.ctx.flow === 'calc' && this.ctx.step === 'works') {
      const ids = rateMatches(t);
      if (ids.length) { this.ctx.rates = [...new Set([...(this.ctx.rates || []), ...ids])]; return this.calcWorks(); }
      if (/(посчит|готов|все|хватит|считай|итог)/.test(t) && (this.ctx.rates || []).length) return this.calcResult();
    }
    if (this.ai) {
      this.think(true);
      const r = await API.call('chat', { messages: this.history(), context: { section: this.section, cart: Site.cart() } });
      this.think(false);
      if (r && r.ok && r.answer) return this.fromAI(r.answer);
    }
    this.rules(t, text);
  }
  history() { return this.msgs.slice(-16).map(m => ({ role: m.who === 'me' ? 'user' : 'assistant', content: m.text || '' })).filter(m => m.content); }
  fromAI(a) {
    const D = Site.data(), cards = [];
    const ok = (list, names) => (names || []).filter(n => list.some(x => (x.title || x.name) === n));
    ok(D.services, a.show_services).slice(0, 3).forEach(n => cards.push({ t: 'service', name: n }));
    ok(D.plants, a.show_plants).slice(0, 4).forEach(n => cards.push({ t: 'plant', name: n }));
    ok(D.projects, a.show_projects).slice(0, 2).forEach(n => cards.push({ t: 'project', name: n }));
    const added = ok(D.plants, a.cart_add); added.forEach(n => Site.addToCart(n));
    const e = a.estimate || {};
    if (e.area > 0 && ((e.per || []).length || (e.fixed || []).length)) {
      const R = D.rates, per = (e.per || []).filter(id => R.perSot.some(r => r[0] === id)), fix = (e.fixed || []).filter(id => R.fixed.some(r => r[0] === id));
      if (per.length || fix.length) { const est = Site.estimate(+e.area, e.state, per, fix); this.ctx.area = +e.area; this.ctx.est = est; cards.push({ t: 'estimate', ...est }); }
    }
    let text = String(a.text || '').slice(0, 800);
    if (added.length) text += (text ? '\n' : '') + 'Добавил в заказ: ' + added.join(', ') + '.';
    const quick = (a.quick || []).slice(0, 3).map(q => ['say:' + q, String(q).slice(0, 40)]);
    const L = a.lead || {};
    if (L.phone && String(L.phone).replace(/\D/g, '').length >= 10) {
      this.ctx.name = L.name || this.ctx.name || ''; this.ctx.phone = L.phone; this.ctx.flow = 'lead'; this.ctx.kind = this.ctx.kind || (Site.cart().length ? 'nursery' : 'chat');
      this.bot(text, cards, []); return this.leadConfirm(L.comment || '');
    }
    this.bot(text || 'Расскажите чуть подробнее?', cards, quick.length ? quick : this.menu());
  }
  /* ---------- сценарии без модели ---------- */
  rules(t, raw) {
    const ctx = this.ctx;
    if (/^(привет|здравств|добр(ый|ое|ого)|хай|hello|hi)\b/.test(t) && t.length < 25) return this.bot('Здравствуйте! Рад помочь. Что хотите сделать на участке?', null, this.menu());
    if (/(спасибо|благодар)/.test(t)) return this.bot('Пожалуйста! Если что, я тут, у своей лейки.', null, this.menu());
    if (/(оформ|корзин|купить|заказать растен)/.test(t) && Site.cart().length) return this.checkout();
    if (/(адрес|где вы|контакт|телефон ваш|ваш телефон|у вас телефон|ваш номер|номер телефона|max|макс|как связат|почт|часы работ|позвонить вам)/.test(t)) return this.contacts();
    if (/(перезвон|заявк|свяжитесь|связаться со мной|позвоните мне|запис)/.test(t) || PHONE.test(raw)) {
      const ph = raw.match(PHONE); if (ph && API.normPhone(ph[1])) ctx.phone = ph[1];
      return this.startLead(Site.cart().length ? 'nursery' : 'consult');
    }
    if (FAR.test(t)) return this.bot('Мы работаем в Перми и Пермском крае. Про выезд в другой регион лучше спросить напрямую: оставьте телефон, и Юрий или Ольга перезвонят.', null, [['lead', 'Оставить телефон'], ['menu', 'Другой вопрос']]);
    if (/(сколько стоит|стоимост|цен[аыу]|расч[её]т|посчита|смет|прайс|по деньгам|бюджет)/.test(t)) { const ids = rateMatches(t); if (ids.length) ctx.rates = ids; return this.startCalc(); }
    if (/(как (вы )?работа|этап|с чего начать|процесс|как всё проходит|сроки)/.test(t)) return this.how();
    if (/(кто вы|о вас|о себе|опыт|сколько лет|давно)/.test(t)) return this.about();
    if (/(пример|портфолио|ваши работы|до и после|фото работ|проекты)/.test(t)) return this.projects();
    const plants = plantMatches(t);
    const svc = serviceMatches(t);
    if (/(растен|посад|сажат|питомник|сорт|что посадить|цвет(ы|ок|ут|ет)\b)/.test(t) || (plants.length && !svc.length)) return plants.length ? this.recommendPlants(null, plants) : this.askPlants();
    if (svc.length) {
      const s = svc.slice(0, 3);
      return this.bot(s.length === 1 ? `Да, это мы делаем: ${s[0].title.toLowerCase()}. Посмотрите и, если подходит, закажите или посчитаем стоимость.` : 'Вот что подходит под ваш запрос:', s.map(x => ({ t: 'service', name: x.title })), [['calc', 'Сколько стоит?'], ['lead', 'Оставить заявку'], ['menu', 'Другой вопрос']]);
    }
    if (/(услуг|что (вы )?делаете|чем занимает|что умеете)/.test(t)) return this.showServices();
    if (parseArea(t) && !ctx.flow) return this.startCalc();
    this.bot('Тут я не уверен и не хочу вас обмануть. Могу передать вопрос Юрию и Ольге, они перезвонят. Или выберите, с чем помочь:', null, [['lead', 'Передать вопрос'], ...this.menu().slice(0, 3)]);
  }
  showServices() {
    const S = Site.data().services || [];
    this.bot('Мы проектируем сады и цветники, подбираем растения, строим авторские беседки и ведём сад до результата. Вот основное:', S.slice(0, 4).map(s => ({ t: 'service', name: s.title })),
      [['calc', 'Сколько стоит?'], ['how', 'Как вы работаете?'], ['lead', 'Оставить заявку']]);
  }
  how() {
    const st = Site.data().steps || [];
    this.bot('Работаем так:\n' + st.map((s, i) => `${i + 1}. ${s.title}. ${s.text}`).join('\n'), null, [['lead', 'Пригласить на участок'], ['calc', 'Прикинуть стоимость']]);
  }
  about() {
    const a = String(Site.data().texts.about_text || '').split(/\n\s*\n/)[0];
    this.bot(a || 'Мы семейная мастерская ландшафтного дизайна из Перми.', null, [['projects', 'Покажите работы'], ['services', 'Что вы делаете?']]);
  }
  projects() {
    const P = (Site.data().projects || []).filter(p => !p.hidden);
    this.bot('Вот несколько наших садов. На сайте можно двигать ползунок «до/после».', P.slice(0, 3).map(p => ({ t: 'project', name: p.title })), [['calc', 'Хочу такой же: сколько стоит?'], ['lead', 'Оставить заявку']]);
  }
  contacts() {
    const c = Site.data().contacts || {};
    this.bot(`Нам удобнее живой разговор. ${[[c.phone1, c.phone1_who], [c.phone2, c.phone2_who]].filter(x => x[0]).map(([p, w]) => (w ? w + ': ' : '') + p).join('\n')}${c.max1 || c.max2 ? '\nВопрос можно задать и в Max.' : ''}${c.email ? '\nПочта: ' + c.email + '.' : ''}${c.address ? '\nАдрес: ' + c.address + '.' : ''}\nИли оставьте номер здесь, и мы перезвоним.`, null, [['lead', 'Перезвоните мне'], ['menu', 'Другой вопрос']]);
  }
  askPlants() {
    this.bot('С удовольствием подберу. Какое место под посадку?', null, [['tag:тень', 'Тень'], ['tag:солнце', 'Солнце'], ['tag:неприхотливые', 'Без хлопот'], ['tag:живая изгородь', 'Закрыть от соседей']]);
  }
  recommendPlants(tag, list) {
    const P = list || plantMatches(tag);
    if (!P.length) return this.bot('Подходящих растений в каталоге не нашёл. Лучше спросить Ольгу: она подберёт сорта под ваш участок.', null, [['lead', 'Передать вопрос'], ['plants', 'Другое место']]);
    this.bot((tag || list ? 'Из нашего питомника сюда подойдут вот эти.' : 'Вот что есть в нашем питомнике.') + ' Добавьте в заказ, а цену и наличие сорта менеджер уточнит.', P.slice(0, 4).map(p => ({ t: 'plant', name: p.name })),
      Site.cart().length ? [['checkout', 'Оформить заказ'], ['plants', 'Другое место']] : [['plants', 'Другое место'], ['menu', 'Другой вопрос']]);
  }
  /* расчёт стоимости по ценам калькулятора */
  startCalc() {
    if (!Site.visible('calc')) return this.bot('Стоимость называем после разговора: она зависит от участка. Оставьте телефон, и мы всё подскажем.', null, [['lead', 'Оставить телефон'], ['menu', 'Другой вопрос']]);
    this.ctx.flow = 'calc'; this.ctx.rates = this.ctx.rates || []; this.calcNext(); }
  calcNext() {
    const R = Site.data().rates, c = this.ctx;
    if (!R.perSot.length) { c.area = c.area || 1; c.state = c.state || (R.state[0] || [])[0]; } // цена не зависит от площади
    if (!c.area) { c.step = 'area'; return this.bot('Сколько соток участок? Можно написать числом.', null, [['area:6', '6 соток'], ['area:10', '10 соток'], ['area:15', '15 соток'], ['area:30', '30 соток']]); }
    if (!c.state) {
      c.step = 'state';
      const names = [...R.perSot, ...R.fixed].filter(r => (c.rates || []).includes(r[0])).map(r => r[1].toLowerCase());
      return this.bot(`${names.length ? 'Посчитаю: ' + names.join(', ') + '. ' : ''}Участок ${c.area} сот. Какое сейчас состояние?`, null, R.state.map(s => ['state:' + s[0], s[1]]));
    }
    this.calcWorks();
  }
  calcWorks() {
    const R = Site.data().rates, c = this.ctx; c.step = 'works';
    const chosen = c.rates || [], all = [...R.perSot, ...R.fixed];
    const left = all.filter(r => !chosen.includes(r[0]));
    const names = all.filter(r => chosen.includes(r[0])).map(r => r[1]);
    this.bot(names.length ? `Выбрано: ${names.join(', ')}. Добавить что-то ещё или считаем?` : 'Что нужно сделать? Выберите одно или несколько.', null,
      [...(names.length ? [['calc-done', 'Посчитать']] : []), ...left.slice(0, 6).map(r => ['rate:' + r[0], r[1]])]);
  }
  calcResult() {
    const R = Site.data().rates, c = this.ctx;
    const per = (c.rates || []).filter(id => R.perSot.some(r => r[0] === id)), fix = (c.rates || []).filter(id => R.fixed.some(r => r[0] === id));
    const est = Site.estimate(c.area, c.state, per, fix);
    c.est = est; c.flow = ''; c.step = '';
    let note = 'Примерно так выходит по нашим ценам.';
    if (c.budget && est.hi > c.budget) note += ` Это больше бюджета ${Site.rub(c.budget)}, но можно идти по этапам: начать с проекта, а остальное делать постепенно.`;
    this.bot(note, [{ t: 'estimate', ...est }], [['lead-est', 'Получить точную стоимость'], ['menu', 'Другой вопрос']]);
    this.pet.play('joy', true);
  }
  /* заявка: имя → телефон → суть → подтверждение */
  startLead(kind) {
    const c = this.ctx; c.flow = 'lead'; c.kind = kind || 'consult';
    if (!c.name) { c.step = 'name'; return this.bot('Отлично! Как к вам обращаться?', null, [['no-name', 'Без имени']]); }
    if (!c.phone) { c.step = 'phone'; return this.bot(`${c.name}, оставьте телефон, и мы перезвоним.`, null, []); }
    c.step = 'comment'; this.leadAskComment();
  }
  leadAskComment() { this.bot('Хотите что-то добавить? Например, адрес участка или удобное время для звонка.', null, [['skip', 'Нет, всё']]); }
  leadStep(text) {
    const c = this.ctx;
    if (c.step === 'name') { c.name = text.replace(/[^\p{L}\s-]/gu, '').trim().slice(0, 60); const m = text.match(PHONE); if (m && API.normPhone(m[1])) c.phone = m[1]; if (c.phone) { c.step = 'comment'; return this.leadAskComment(); } c.step = 'phone'; return this.bot(`Приятно познакомиться${c.name ? ', ' + c.name : ''}! Ваш телефон?`, null, []); }
    if (c.step === 'phone') {
      const m = text.match(PHONE);
      if (!m || !API.normPhone(m[1])) return this.bot('Кажется, в номере не хватает цифр. Напишите, пожалуйста, полностью, например +7 912 000-00-00.', null, []);
      c.phone = m[1]; c.step = 'comment'; return this.leadAskComment();
    }
    if (c.step === 'comment') return this.leadConfirm(text);
    c.flow = ''; this.rules(lc(text), text);
  }
  leadConfirm(extra) {
    const c = this.ctx, cart = Site.cart();
    if (cart.length && c.kind !== 'nursery' && /(оформ|корзин)/.test(lc(extra))) c.kind = 'nursery';
    const parts = [];
    if (c.kind === 'nursery' && cart.length) parts.push('Растения: ' + Site.cartLines().map(x => x.name + (x.qty > 1 ? ' × ' + x.qty : '')).join(', '));
    if (c.service) parts.push('Услуга: ' + c.service);
    if (c.est && c.est.total) parts.push(`Расчёт: ${c.est.total} (${(c.est.per || []).length ? c.est.area + ' сот.: ' : ''}${c.est.items.join(', ')})`);
    else if (c.area && Site.data().rates.perSot.length) parts.push(`Участок ${c.area} сот.`);
    if (c.region) parts.push('Место: ' + c.region);
    if (c.budget) parts.push('Бюджет: ' + Site.rub(c.budget));
    if (c.wishes) parts.push('Пожелания: ' + c.wishes);
    if (extra && !(c.wishes || '').includes(extra.slice(0, 200))) parts.push(extra.slice(0, 300));
    const id = 'L' + Date.now();
    c.pending = { id, uid: id + '-' + Math.random().toString(36).slice(2, 10), name: c.name || '', phone: c.phone, comment: parts.join('. '), kind: c.kind };
    c.step = 'confirm';
    this.bot('Всё верно? Нажмите «Отправить», и заявка уйдёт менеджеру.', [{ t: 'confirm', id, name: c.name, phone: c.phone, comment: parts.join('. ') }], []);
  }
  markConfirm(id, state) {
    this.msgs.forEach(m => (m.cards || []).forEach(cd => { if (cd.t === 'confirm' && cd.id === id) cd.done = state; }));
    const el = this.log.querySelector(`.gp-confirm[data-id="${id}"]`);
    if (el) { const cd = this.msgs.flatMap(m => m.cards || []).find(x => x.id === id); el.outerHTML = this.card(cd); }
    this.save();
  }
  async sendLead(id, btn) {
    const c = this.ctx, p = c.pending;
    if (!p || p.id !== id) return;
    btn.disabled = true; this.think(true);
    const cart = Site.cart(), nursery = p.kind === 'nursery' && cart.length;
    const r = await Site.sendLead({
      uid: p.uid, name: p.name, phone: p.phone, message: p.comment, type: nursery ? 'nursery' : 'chat',
      label: nursery ? 'Питомник (через чат с Фёдором)' : 'Чат с помощником ' + this.cfg.name,
      payload: (() => {
        const e = c.est, n = nursery ? Site.nurseryPayload() : null, pl = { via: 'chat', area: c.area || 0, region: c.region || '', budget: c.budget || 0, wishes: c.wishes || '' };
        if (e) Object.assign(pl, { area: e.area, state: e.state, stateId: e.stateId, per: e.per, fixed: e.fixed, works: e.works, total: e.total, sum: e.sum, lines: e.lines });
        if (e && !(e.per || []).length && !Site.data().rates.perSot.length) { delete pl.state; if (pl.area === 1) pl.area = 0; }
        if (n) Object.assign(pl, { plants: n.plants, lines: (pl.lines || []).concat(n.lines) });
        return pl;
      })()
    });
    this.think(false);
    if (!r.ok) { btn.disabled = false; return this.bot((r.error || 'Не получилось отправить.') + ' Можно позвонить: ' + (Site.data().contacts.phone1 || ''), null, []); }
    this.markConfirm(id, 'sent');
    c.flow = ''; c.step = ''; c.pending = null; c.est = null; c.service = ''; c.wishes = ''; c.rates = [];
    this.bot((this.cfg.hints.success || 'Заявка принята!') + (r.id ? ` Её номер ${r.id}.` : '') + ' Если вспомните что-то ещё, пишите сюда.', null, [['menu', 'Ещё вопрос']]);
  }
  checkout() {
    const cart = Site.cart();
    if (!cart.length) return this.bot('В заказе пока пусто. Подобрать растения?', null, [['plants', 'Подобрать растения'], ['menu', 'Другой вопрос']]);
    this.bot('Оформим заказ из питомника. Цену и наличие сорта менеджер уточнит по телефону.', [{ t: 'cartlist', items: cart }], []);
    this.startLead('nursery');
  }
}

/* ================= Сборка: подсказки по разделам и связь с сайтом ================= */
async function init() {
  if (!window.Site || !window.API) return;
  // настройки уже загрузил сайт
  if (!Site.settings) await new Promise(res => document.addEventListener('site:ready', res, { once: true }));
  const st = Site.settings || {};
  const cfg = Object.assign({}, DEFAULT, st.pet || {});
  cfg.colors = Object.assign({}, DEFAULT.colors, (st.pet || {}).colors);
  cfg.hints = Object.assign({}, DEFAULT.hints, (st.pet || {}).hints);
  if (!(st.pet || {}).lines || !(st.pet || {}).lines.length) cfg.lines = DEFAULT.lines;
  cfg.size = Math.max(64, Math.min(180, +cfg.size || 144));
  if (innerWidth < 640) cfg.size = Math.round(cfg.size * .72);
  if (cfg.on === false) return;
  const pet = new Pet(cfg);
  const chat = new Chat(pet, cfg, !!st.pet_ai);
  pet.onTap = () => chat.toggle();
  pet.onMove = () => chat.position();
  pet.onHide = () => chat.close();
  addEventListener('resize', () => chat.position());
  // пока страницу листают, Фёдор не перехватывает нажатия
  let st0; addEventListener('scroll', () => { pet.root.classList.add('pass'); clearTimeout(st0); st0 = setTimeout(() => pet.root.classList.remove('pass'), 260); }, { passive: true });
  window.GardenPet = { pet, chat, open: s => { if (pet.hidden) pet.show(); chat.open(s); }, celebrate: () => pet.celebrate() };

  // Какой раздел сейчас на экране
  const MAP = [['home', '.hero'], ['projects', '#projects'], ['services', '#services'], ['calc', '#calc'], ['calc', '#calcTeaser'], ['nursery', '#nursery']];
  const pg = document.body.dataset.page; if (pg && pg !== 'home') chat.section = pg;
  const STARTER = { home: null, projects: 'calc', services: 'calc', calc: 'calc', nursery: 'plants', cart: 'checkout' };
  const shown = new Set(store.sget('gp_hints', []));
  let lastHint = 0, timer = null;
  const canTalk = () => !pet.hidden && !chat.busy && chat.el.hidden && !pet.drag && !Site.modalOpen()
    && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) && performance.now() - lastHint > 25000;
  const hint = (key, tries = 0) => {
    const text = cfg.hints[key]; if (!text || shown.has(key)) return;
    // если сейчас неудобно (идёт другая подсказка, открыто окно), пробуем позже, пока раздел на экране
    if (!canTalk()) { if (tries < 12 && (chat.section === key || key === 'cart')) setTimeout(() => hint(key, tries + 1), 3000); return; }
    shown.add(key); store.sset('gp_hints', [...shown]); lastHint = performance.now();
    pet.touch(); pet.play(key === 'home' ? 'wave' : 'hat', true);
    pet.say(text, 6500, () => chat.open(STARTER[key]));
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    const key = e.target.dataset.gpSec;
    if (e.isIntersecting) { chat.section = key; clearTimeout(timer); timer = setTimeout(() => hint(key), 1400); }
  }), { threshold: .45 });
  MAP.forEach(([k, sel]) => { const el = document.querySelector(sel); if (el) { el.dataset.gpSec = k; io.observe(el); } });

  document.addEventListener('site:cart', e => { pet.avoid(); if (e.detail.items.length) { pet.play('joy', true); setTimeout(() => hint('cart'), 900); } });
  document.addEventListener('site:lead-sent', () => { pet.celebrate(); if (chat.el.hidden) setTimeout(() => pet.say(cfg.hints.success, 5000), 400); });
  document.addEventListener('site:modal', e => { pet.mute = e.detail.open; if (e.detail.open) pet.quiet(); });
  setTimeout(() => pet.avoid(), 500);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
