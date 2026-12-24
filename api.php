<?php
// Сервер сайта и CRM: заявки, клиенты, заказы, задачи, настройки, фото, чат.
// Требования: PHP 7.4+ с pdo_sqlite и mbstring. Папки data/ и uploads/ должны быть доступны на запись.
declare(strict_types=1);
ini_set('display_errors', '0');
date_default_timezone_set('Asia/Yekaterinburg'); // Пермь, UTC+5
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');

const DATA = __DIR__ . '/data';
const LEAD_TYPES = ['consult', 'project', 'service', 'calc', 'nursery', 'chat'];
const STATUS_RU = ['new' => 'Новая', 'work' => 'В работе', 'visit' => 'Выезд', 'estimate' => 'Смета', 'contract' => 'Договор', 'done' => 'Выполнено', 'lost' => 'Отказ'];
const ORDER_RU = ['draft' => 'Черновик', 'sent' => 'Смета у клиента', 'approved' => 'Согласован', 'work' => 'В работе', 'done' => 'Выполнен', 'cancelled' => 'Отменён'];
const SCORE_RU = ['hot' => 'горячая', 'warm' => 'тёплая', 'cold' => 'обычная'];
// Настройки, которые видит сайт
const PUBLIC_KEYS = ['contacts', 'rates', 'landing', 'promo', 'company', 'content', 'pet'];
// Настройки, которые можно менять из CRM (кроме паролей и ключей): ключ => тип
const ADMIN_KEYS = ['contacts' => 'array', 'rates' => 'array', 'landing' => 'array', 'promo' => 'array', 'company' => 'array', 'managers' => 'array', 'agents' => 'array',
    'scripts' => 'array', 'promo_tasks' => 'array', 'launch' => 'array', 'content' => 'array', 'pet' => 'array', 'ai' => 'array', 'tg_chat' => 'string', 'notify_email' => 'string'];
const AGENTS_DEFAULT = [
    'intake' => ['on' => true, 'hot' => 300000],
    'remind' => ['on' => true, 'hours' => 2],
    'digest' => ['on' => true, 'hour' => 9],
    'return' => ['on' => true, 'days' => 330],
    'lost'   => ['on' => true, 'days' => 60],
];

/* ================= Ответы и разбор входных данных ================= */
function js($v): string {
    return (string)json_encode($v, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE | JSON_PARTIAL_OUTPUT_ON_ERROR);
}
function out(array $a, int $code = 200): void { http_response_code($code); echo js($a); exit; }
function fail(string $msg, int $code = 422, array $more = []): void { out(['ok' => false, 'error' => $msg] + $more, $code); }
// Сначала отвечаем посетителю, потом делаем медленное (Telegram, почта, агенты)
function out_then(array $a, callable $after): void {
    ignore_user_abort(true);
    $j = js($a);
    if (function_exists('fastcgi_finish_request')) { echo $j; fastcgi_finish_request(); }
    else {
        header('Connection: close'); header('Content-Length: ' . strlen($j));
        echo $j;
        while (ob_get_level() > 0) @ob_end_flush();
        flush();
    }
    try { $after(); } catch (Throwable $e) { error_log('[crm] ' . $e->getMessage()); }
    exit;
}
// Тело запроса. JSON-заголовок обязателен: так чужой сайт не сможет отправить форму от имени владельца CRM.
function body(int $max = 65536): array {
    static $b = null;
    if ($b !== null) return $b;
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') fail('Нужен POST-запрос', 405);
    if (stripos((string)($_SERVER['CONTENT_TYPE'] ?? ''), 'application/json') !== 0) fail('Неверный формат запроса', 415);
    $raw = (string)file_get_contents('php://input', false, null, 0, $max + 1);
    if (strlen($raw) > $max) fail('Слишком большой запрос', 413);
    $j = json_decode($raw, true, 24);
    if (!is_array($j)) fail('Неверный формат запроса', 400);
    return $b = $j;
}
function str($v, int $max = 2000): string {
    if (!is_scalar($v)) return '';
    $s = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', (string)$v);
    return mb_substr(trim((string)$s), 0, $max);
}
function num($v, float $min, float $max): float { return is_numeric($v) ? max($min, min($max, (float)$v)) : $min; }
function arr($v): array { return is_array($v) ? $v : []; }
function day($v): string { $s = str($v, 10); return preg_match('/^(\d{4})-(\d\d)-(\d\d)$/', $s, $m) && checkdate((int)$m[2], (int)$m[3], (int)$m[1]) ? $s : ''; }
function hm($v): string { $s = str($v, 5); return preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $s) ? $s : ''; }
function now(): string { return date('Y-m-d H:i:s'); }
function money($n): string { return number_format((float)$n, 0, ',', "\u{00A0}") . "\u{00A0}₽"; }
function phone_norm(string $p): string {
    $d = (string)preg_replace('/\D/', '', $p);
    if (strlen($d) === 11 && $d[0] === '8') $d = '7' . substr($d, 1);
    if (strlen($d) === 10) $d = '7' . $d;
    return strlen($d) >= 11 && strlen($d) <= 15 ? $d : '';
}
function phone_nice(string $p): string {
    $d = phone_norm($p);
    return strlen($d) === 11 && $d[0] === '7' ? sprintf('8 (%s) %s-%s-%s', substr($d, 1, 3), substr($d, 4, 3), substr($d, 7, 2), substr($d, 9, 2)) : ltrim($p, '+=-@');
}

/* ================= База данных ================= */
// Имя файла базы случайное и записано в data/db.php: даже если хостинг не понимает .htaccess, базу не скачать по известному адресу.
function db_file(): string {
    if (!is_dir(DATA)) mkdir(DATA, 0775, true);
    $ptr = DATA . '/db.php';
    if (!is_file($ptr)) {
        $lock = fopen(DATA . '/.lock', 'c'); flock($lock, LOCK_EX);
        clearstatcache();
        if (!is_file($ptr)) {
            $name = 'crm-' . bin2hex(random_bytes(12)) . '.sqlite';
            $old = DATA . '/crm.sqlite';
            if (is_file($old)) {
                $p = new PDO('sqlite:' . $old); $p->exec('PRAGMA wal_checkpoint(TRUNCATE)'); $p->exec('PRAGMA journal_mode=DELETE'); $p = null;
                rename($old, DATA . '/' . $name);
            }
            if (file_put_contents($ptr . '.tmp', "<?php return '" . $name . "';\n") === false) throw new RuntimeException('Папка data недоступна на запись');
            rename($ptr . '.tmp', $ptr);
        }
        flock($lock, LOCK_UN); fclose($lock);
    }
    return DATA . '/' . basename((string)(include $ptr));
}
function db(): PDO {
    static $pdo;
    if ($pdo) return $pdo;
    $pdo = new PDO('sqlite:' . db_file(), null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $pdo->exec('PRAGMA busy_timeout=6000'); $pdo->exec('PRAGMA journal_mode=WAL'); $pdo->exec('PRAGMA synchronous=NORMAL');
    if ((int)$pdo->query('PRAGMA user_version')->fetchColumn() < 3) migrate($pdo);
    return $pdo;
}
function q(string $sql, array $p = []): PDOStatement { $s = db()->prepare($sql); $s->execute($p); return $s; }
function insert(string $t, array $row): int {
    q("INSERT INTO $t(" . implode(',', array_keys($row)) . ') VALUES(' . implode(',', array_fill(0, count($row), '?')) . ')', array_values($row));
    return (int)db()->lastInsertId();
}
function tx(callable $f) {
    $d = db(); $d->exec('BEGIN IMMEDIATE');
    try { $r = $f(); $d->exec('COMMIT'); return $r; } catch (Throwable $e) { $d->exec('ROLLBACK'); throw $e; }
}
function migrate(PDO $d): void {
    $file = db_file();
    $has = (bool)$d->query("SELECT 1 FROM sqlite_master WHERE name='leads'")->fetchColumn();
    if ($has) { $d->exec('PRAGMA wal_checkpoint(TRUNCATE)'); @copy($file, $file . '.before-v3'); }
    $d->exec('BEGIN IMMEDIATE');
    try {
        if ((int)$d->query('PRAGMA user_version')->fetchColumn() >= 3) { $d->exec('COMMIT'); return; }
        $d->exec("CREATE TABLE IF NOT EXISTS leads(
            id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT, updated_at TEXT,
            name TEXT, phone TEXT, email TEXT, type TEXT, source_label TEXT, message TEXT,
            payload TEXT, status TEXT DEFAULT 'new', amount INTEGER DEFAULT 0, next_date TEXT DEFAULT '', ip TEXT)");
        $d->exec("CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id INTEGER, at TEXT, text TEXT, kind TEXT DEFAULT 'note')");
        $d->exec("CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT)");
        $d->exec("CREATE TABLE IF NOT EXISTS agent_log(id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, agent TEXT, lead_id INTEGER, text TEXT)");
        $add = function (string $t, array $cols) use ($d) {
            $have = array_column($d->query("PRAGMA table_info($t)")->fetchAll(PDO::FETCH_ASSOC), 'name');
            foreach ($cols as $c => $def) if (!in_array($c, $have, true)) $d->exec("ALTER TABLE $t ADD COLUMN $c $def");
        };
        $add('leads', ['score' => "TEXT DEFAULT ''", 'manager' => "TEXT DEFAULT ''", 'client_id' => 'INTEGER', 'address' => "TEXT DEFAULT ''", 'uid' => 'TEXT', 'consent_at' => "TEXT DEFAULT ''", 'deleted_at' => "TEXT DEFAULT ''"]);
        $add('notes', ['order_id' => 'INTEGER', 'client_id' => 'INTEGER']);
        $d->exec("CREATE TABLE clients(id INTEGER PRIMARY KEY AUTOINCREMENT, phone_norm TEXT DEFAULT '', name TEXT DEFAULT '', phone TEXT DEFAULT '', email TEXT DEFAULT '', address TEXT DEFAULT '', comment TEXT DEFAULT '', created_at TEXT, updated_at TEXT)");
        $d->exec("CREATE TABLE orders(id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER, lead_id INTEGER, title TEXT DEFAULT '', status TEXT DEFAULT 'draft', items TEXT DEFAULT '[]', discount INTEGER DEFAULT 0, total INTEGER DEFAULT 0, paid INTEGER DEFAULT 0, address TEXT DEFAULT '', due_date TEXT DEFAULT '', manager TEXT DEFAULT '', comment TEXT DEFAULT '', rev INTEGER DEFAULT 1, created_at TEXT, updated_at TEXT)");
        $d->exec("CREATE TABLE tasks(id INTEGER PRIMARY KEY AUTOINCREMENT, client_id INTEGER, lead_id INTEGER, order_id INTEGER, title TEXT, due_date TEXT DEFAULT '', due_time TEXT DEFAULT '', manager TEXT DEFAULT '', origin TEXT DEFAULT 'manual', done_at TEXT DEFAULT '', created_at TEXT)");
        $d->exec("CREATE TABLE sessions(token TEXT PRIMARY KEY, created_at INTEGER, expires INTEGER)");
        $d->exec("CREATE TABLE hits(kind TEXT, who TEXT, at INTEGER)");
        $d->exec("CREATE TABLE outbox(id INTEGER PRIMARY KEY AUTOINCREMENT, channel TEXT, body TEXT, subject TEXT DEFAULT '', tries INTEGER DEFAULT 0, next_at INTEGER, sent_at TEXT DEFAULT '', error TEXT DEFAULT '', created_at TEXT)");
        foreach (['notes(lead_id)', 'notes(client_id)', 'notes(order_id)', 'leads(client_id)', 'orders(client_id)', 'orders(lead_id)', 'tasks(done_at,due_date)', 'tasks(lead_id)', 'hits(kind,at)', 'outbox(sent_at,next_at)'] as $i => $ix) $d->exec("CREATE INDEX ix_$i ON $ix");
        $d->exec("CREATE UNIQUE INDEX ux_client_phone ON clients(phone_norm) WHERE phone_norm<>''");
        $d->exec("CREATE UNIQUE INDEX ux_lead_uid ON leads(uid) WHERE uid IS NOT NULL");
        // Переносим старые заявки: клиент по телефону, дата звонка → задача, сумма → заказ
        $ins = function (string $t, array $r) use ($d): int { $s = $d->prepare("INSERT INTO $t(" . implode(',', array_keys($r)) . ') VALUES(' . implode(',', array_fill(0, count($r), '?')) . ')'); $s->execute(array_values($r)); return (int)$d->lastInsertId(); };
        $byPhone = [];
        foreach ($d->query('SELECT * FROM leads ORDER BY id')->fetchAll(PDO::FETCH_ASSOC) as $l) {
            $n = phone_norm((string)$l['phone']);
            if ($n === '' || !isset($byPhone[$n])) {
                $cid = $ins('clients', ['phone_norm' => $n, 'name' => (string)$l['name'], 'phone' => (string)$l['phone'], 'email' => (string)$l['email'], 'created_at' => $l['created_at'], 'updated_at' => $l['updated_at']]);
                if ($n !== '') $byPhone[$n] = $cid;
            } else $cid = $byPhone[$n];
            $d->prepare('UPDATE leads SET client_id=?, ip=NULL WHERE id=?')->execute([$cid, $l['id']]);
            if ($l['next_date'] && !in_array($l['status'], ['done', 'lost'], true))
                $ins('tasks', ['client_id' => $cid, 'lead_id' => $l['id'], 'title' => 'Позвонить', 'due_date' => $l['next_date'], 'manager' => (string)($l['manager'] ?? ''), 'created_at' => now()]);
            if ((int)$l['amount'] > 0) {
                $st = ['contract' => 'approved', 'done' => 'done', 'lost' => 'cancelled'][$l['status']] ?? 'draft';
                $ins('orders', ['client_id' => $cid, 'lead_id' => $l['id'], 'title' => 'По заявке №' . $l['id'], 'status' => $st, 'items' => js([['kind' => 'work', 'name' => (string)$l['source_label'] ?: 'Работы', 'unit' => 'усл.', 'qty' => 1, 'price' => (int)$l['amount'], 'sum' => (int)$l['amount']]]), 'total' => (int)$l['amount'], 'created_at' => $l['created_at'], 'updated_at' => $l['updated_at']]);
            }
        }
        $d->exec('PRAGMA user_version=3');
        $d->exec('COMMIT');
    } catch (Throwable $e) { $d->exec('ROLLBACK'); throw $e; }
}
function setting(string $k, $def = null) {
    $v = q('SELECT v FROM settings WHERE k=?', [$k])->fetchColumn();
    return $v === false ? $def : (json_decode((string)$v, true) ?? $def);
}
function set_setting(string $k, $v): void {
    q('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', [$k, js($v)]);
}
// Ограничение частоты: сколько событий kind было за $sec секунд
function hits(string $kind, string $who, int $sec): int {
    return (int)q('SELECT COUNT(*) FROM hits WHERE kind=? AND at>?' . ($who !== '' ? ' AND who=?' : ''), $who !== '' ? [$kind, time() - $sec, $who] : [$kind, time() - $sec])->fetchColumn();
}
function hit(string $kind, string $who): void { insert('hits', ['kind' => $kind, 'who' => $who, 'at' => time()]); }
function who(): string { return substr(hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . db_file()), 0, 16); } // сам IP не храним

/* ================= Вход в CRM ================= */
function config(): array { $f = DATA . '/config.php'; $c = is_file($f) ? include $f : []; return is_array($c) ? $c : []; }
function is_https(): bool { return (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'; }
function cookie_set(string $v, int $exp): void { setcookie('lp_crm', $v, ['expires' => $exp, 'path' => '/', 'httponly' => true, 'samesite' => 'Lax', 'secure' => is_https()]); }
function login_ok(bool $remember): void {
    $t = bin2hex(random_bytes(32)); $ttl = $remember ? 180 * 86400 : 12 * 3600;
    q('DELETE FROM sessions WHERE expires<?', [time()]);
    insert('sessions', ['token' => hash('sha256', $t), 'created_at' => time(), 'expires' => time() + $ttl]);
    cookie_set($t, $remember ? time() + $ttl : 0);
}
function authed(): bool {
    static $r = null;
    if ($r !== null) return $r;
    $t = $_COOKIE['lp_crm'] ?? '';
    return $r = is_string($t) && $t !== '' && setting('password_hash') && q('SELECT 1 FROM sessions WHERE token=? AND expires>?', [hash('sha256', $t), time()])->fetchColumn();
}
function need_auth(): void { if (!authed()) fail('Нужно войти', 401); }
function password_check(string $p): string { return mb_strlen($p) < 8 ? 'Пароль должен быть не короче 8 символов' : (strlen($p) > 72 ? 'Пароль слишком длинный' : ''); }

/* ================= Содержимое сайта на сервере ================= */
function site_content(): array {
    static $c = null;
    if ($c !== null) return $c;
    $f = __DIR__ . '/assets/js/content.json';
    $c = is_file($f) ? arr(json_decode((string)file_get_contents($f), true)) : [];
    if (is_array($r = setting('rates'))) $c['rates'] = $r;
    foreach (arr(setting('content')) as $k => $v) if ($v !== null) $c[$k] = in_array($k, ['texts', 'show'], true) ? array_merge(arr($c[$k] ?? []), arr($v)) : $v;
    $c['contacts'] = array_merge(arr($c['contacts'] ?? []), arr(setting('contacts')));
    return $c;
}
function estimate(float $area, string $state, array $per, array $fix): array {
    $R = arr(site_content()['rates'] ?? []); $lines = [];
    $st = arr($R['state'] ?? [])[0] ?? ['', '', 1];
    foreach (arr($R['state'] ?? []) as $s) if (($s[0] ?? '') === $state) $st = $s;
    foreach (arr($R['perSot'] ?? []) as $r) if (in_array($r[0] ?? null, $per, true)) { $p = (int)round((float)$r[2] * (float)$st[2]); $lines[] = ['kind' => 'work', 'name' => (string)$r[1], 'unit' => 'сот.', 'qty' => $area, 'price' => $p, 'sum' => (int)round($p * $area)]; }
    foreach (arr($R['fixed'] ?? []) as $r) if (in_array($r[0] ?? null, $fix, true)) $lines[] = ['kind' => 'work', 'name' => (string)$r[1], 'unit' => 'шт.', 'qty' => 1, 'price' => (int)$r[2], 'sum' => (int)$r[2]];
    $t = array_sum(array_column($lines, 'sum')); $lo = (int)(round($t * 0.9 / 1000) * 1000); $hi = (int)(round($t * 1.15 / 1000) * 1000);
    return ['lines' => $lines, 'items' => array_column($lines, 'name'), 'state' => (string)$st[1], 'sum' => $hi, 'total' => $t ? money($lo) . ' – ' . money($hi) : ''];
}
// Из присланного сайтом берём только известные поля; цены и суммы пересчитываем сами
function clean_payload(array $p): array {
    $r = []; $ids = fn($v) => array_values(array_filter(array_map(fn($x) => str($x, 40), array_slice(arr($v), 0, 40)), 'strlen'));
    $utm = arr($p['utm'] ?? []);
    $r['utm'] = ['source' => str($utm['source'] ?? '', 60) ?: 'direct', 'medium' => str($utm['medium'] ?? '', 60), 'campaign' => str($utm['campaign'] ?? '', 100)];
    foreach (['via' => 20, 'region' => 100, 'page' => 40, 'wishes' => 600] as $k => $m) if (($v = str($p[$k] ?? '', $m)) !== '') $r[$k] = $v;
    if (($b = num($p['budget'] ?? 0, 0, 1e9)) > 0) $r['budget'] = (int)$b;
    $area = num($p['area'] ?? 0, 0, 10000);
    $per = $ids($p['per'] ?? []); $fix = $ids($p['fixed'] ?? []); $lines = [];
    // площадь и состояние участка важны только для работ «за сотку»
    if ($area > 0 && ($per || !$fix)) $r['area'] = $area;
    if (($area > 0 || !$per) && ($per || $fix)) {
        $e = estimate(max($area, 1), str($p['stateId'] ?? '', 40), $per, $fix);
        if ($e['lines']) { $r['works'] = $e['items']; if ($per) $r['state'] = $e['state']; $r['total'] = $e['total']; $r['sum'] = $e['sum']; $lines = $e['lines']; }
    }
    $prices = []; foreach (arr(site_content()['plants'] ?? []) as $pl) $prices[(string)($pl['name'] ?? '')] = $pl;
    $plants = [];
    foreach (array_slice(arr($p['plants'] ?? []), 0, 60) as $x) {
        $n = str(arr($x)['name'] ?? '', 120); if ($n === '') continue;
        $qty = (int)num(arr($x)['qty'] ?? 1, 1, 9999); $price = (int)num($prices[$n]['price'] ?? 0, 0, 1e7);
        $plants[] = ['name' => $n, 'qty' => $qty, 'price' => $price];
        $lines[] = ['kind' => 'plant', 'name' => $n, 'unit' => 'шт.', 'qty' => $qty, 'price' => $price, 'sum' => $qty * $price];
    }
    if ($plants) $r['plants'] = $plants;
    if ($lines) $r['lines'] = $lines;
    return $r;
}

/* ================= Клиенты, заявки, заказы ================= */
function client_for(string $name, string $phone, string $email = '', string $address = ''): int {
    $n = phone_norm($phone);
    $c = $n !== '' ? q('SELECT * FROM clients WHERE phone_norm=?', [$n])->fetch() : false;
    if (!$c) return insert('clients', ['phone_norm' => $n, 'name' => $name, 'phone' => $phone, 'email' => $email, 'address' => $address, 'created_at' => now(), 'updated_at' => now()]);
    $set = ['updated_at' => now()];
    if ($c['name'] === '' && $name !== '') $set['name'] = $name;
    elseif ($name !== '' && mb_strtolower($name) !== mb_strtolower($c['name']) && mb_stripos($c['comment'], $name) === false) $set['comment'] = mb_substr(trim($c['comment'] . "\nТакже представлялся как «{$name}»"), 0, 2000);
    if ($c['email'] === '' && $email !== '') $set['email'] = $email;
    if ($c['address'] === '' && $address !== '') $set['address'] = $address;
    update('clients', (int)$c['id'], $set);
    return (int)$c['id'];
}
function update(string $t, int $id, array $set): void {
    if (!$set) return;
    q("UPDATE $t SET " . implode(',', array_map(fn($k) => "$k=?", array_keys($set))) . ' WHERE id=?', array_merge(array_values($set), [$id]));
}
function row(string $t, int $id): ?array { $r = q("SELECT * FROM $t WHERE id=?", [$id])->fetch(); return $r ?: null; }
function lead_out(array $l, array $notes): array {
    $l['payload'] = arr(json_decode($l['payload'] ?: '{}', true)); $l['notes'] = $notes; $l['amount'] = (int)$l['amount'];
    unset($l['ip'], $l['uid'], $l['next_date']); return $l;
}
function lead_full(int $id): ?array {
    $l = row('leads', $id); if (!$l) return null;
    return lead_out($l, q('SELECT id,at,text,kind FROM notes WHERE lead_id=? ORDER BY id', [$id])->fetchAll());
}
function order_out(array $o): array { $o['items'] = arr(json_decode($o['items'] ?: '[]', true)); foreach (['discount', 'total', 'paid', 'rev'] as $k) $o[$k] = (int)$o[$k]; return $o; }
function add_note(?int $lead, string $text, string $kind = 'note', ?int $order = null, ?int $client = null): void {
    insert('notes', ['lead_id' => $lead, 'at' => now(), 'text' => $text, 'kind' => $kind, 'order_id' => $order, 'client_id' => $client]);
}
function log_agent(string $agent, ?int $lead, string $text): void { insert('agent_log', ['at' => now(), 'agent' => $agent, 'lead_id' => $lead, 'text' => $text]); }
function agents(): array {
    $a = arr(setting('agents')); $r = AGENTS_DEFAULT;
    foreach ($a as $k => $v) if (is_array($v)) $r[$k] = array_merge($r[$k] ?? [], $v);
    return $r;
}
function set_lead_status(array $l, string $st, string $why = ''): void {
    if ($l['status'] === $st || !isset(STATUS_RU[$st])) return;
    update('leads', (int)$l['id'], ['status' => $st, 'updated_at' => now()]);
    add_note((int)$l['id'], 'Статус: ' . STATUS_RU[$st] . $why, 'status');
}
// Заказ двигает свою заявку: сумма и этап воронки всегда совпадают с заказами
function sync_lead(int $leadId, string $orderStatus): void {
    $l = row('leads', $leadId); if (!$l) return;
    $os = q("SELECT status,total FROM orders WHERE lead_id=? AND status<>'cancelled'", [$leadId])->fetchAll();
    update('leads', $leadId, ['amount' => array_sum(array_map('intval', array_column($os, 'total'))), 'updated_at' => now()]);
    $rank = array_flip(['new', 'work', 'visit', 'estimate', 'contract', 'done']);
    $to = ['sent' => 'estimate', 'approved' => 'contract', 'work' => 'contract', 'done' => 'done'][$orderStatus] ?? '';
    if ($to === 'done' && array_filter($os, fn($o) => $o['status'] !== 'done')) $to = 'contract';
    if ($to !== '' && ($l['status'] === 'lost' || $rank[$to] > ($rank[$l['status']] ?? 0))) set_lead_status($l, $to, ' (по заказу)');
}
function intake(int $id): void {
    $l = lead_full($id); $p = $l['payload']; $a = agents()['intake'];
    if (empty($a['on'])) { update('leads', $id, ['score' => 'warm']); return; }
    $sum = (int)($p['sum'] ?? 0); $hot = (int)$a['hot'];
    $score = $l['type'] === 'nursery' ? 'cold' : 'warm';
    if ($sum) $score = $sum >= $hot ? 'hot' : 'warm';
    if (in_array($l['type'], ['project', 'service'], true) && mb_strlen((string)$l['message']) > 20) $score = 'hot';
    $repeat = (int)q("SELECT COUNT(*) FROM leads WHERE client_id=? AND id<>? AND deleted_at=''", [$l['client_id'], $id])->fetchColumn();
    // повторного клиента отдаём тому же менеджеру
    $mgr = $repeat ? (string)q("SELECT manager FROM leads WHERE client_id=? AND id<>? AND manager<>'' ORDER BY id DESC LIMIT 1", [$l['client_id'], $id])->fetchColumn() : '';
    $ms = array_values(array_filter(array_map(fn($x) => str($x, 60), arr(setting('managers')))));
    if ($ms && !in_array($mgr, $ms, true)) $mgr = $ms[$id % count($ms)];
    update('leads', $id, ['score' => $score, 'manager' => $l['manager'] ?: $mgr]);
    log_agent('intake', $id, "Заявка №$id: " . SCORE_RU[$score] . ($repeat ? ', клиент обращается не впервые' : '') . ($mgr ? ", ответственный $mgr" : ''));
}
function notify_new(int $id): void {
    $l = lead_full($id); $p = $l['payload'];
    $txt = "🌿 Новая заявка №{$id} (" . (SCORE_RU[$l['score']] ?? 'обычная') . ")\n{$l['source_label']}\nИмя: " . ($l['name'] ?: 'не указано') . "\nТелефон: {$l['phone']}";
    if ($l['message']) $txt .= "\nКомментарий: {$l['message']}";
    if (!empty($p['plants'])) $txt .= "\nРастения: " . implode(', ', array_map(fn($x) => $x['name'] . ' × ' . $x['qty'], $p['plants']));
    if (!empty($p['works'])) $txt .= "\nРаботы: " . implode(', ', $p['works']);
    if (!empty($p['total'])) $txt .= "\nРасчёт: {$p['total']}" . (!empty($p['area']) ? " ({$p['area']} сот.)" : '');
    if (($p['utm']['source'] ?? 'direct') !== 'direct') $txt .= "\nИсточник: {$p['utm']['source']}";
    if (!empty($_SERVER['HTTP_HOST'])) $txt .= "\n\nОткрыть: " . (is_https() ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'] . rtrim(dirname((string)$_SERVER['SCRIPT_NAME']), '/') . "/admin/#lead-$id";
    notify($txt, 'Новая заявка с сайта №' . $id, true);
}

/* ================= Уведомления: очередь с повторами ================= */
function notify(string $txt, string $subject, bool $mail = false): bool {
    $n = 0;
    if (setting('tg_token') && setting('tg_chat')) { insert('outbox', ['channel' => 'tg', 'body' => $txt, 'next_at' => time(), 'created_at' => now()]); $n++; }
    if ($mail && setting('notify_email')) { insert('outbox', ['channel' => 'mail', 'body' => $txt, 'subject' => $subject, 'next_at' => time(), 'created_at' => now()]); $n++; }
    return $n > 0;
}
function http_post(string $url, array $headers, string $body, int $timeout, ?int &$code = null): ?string {
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => min(6, $timeout), CURLOPT_HTTPHEADER => $headers, CURLOPT_POSTFIELDS => $body]);
    $r = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    return $r === false ? null : (string)$r;
}
// Возвращает '' при успехе или текст ошибки
function tg_send(string $txt): string {
    $token = (string)setting('tg_token'); $err = '';
    foreach (array_filter(array_map('trim', explode(',', (string)setting('tg_chat')))) as $chat) {
        $r = http_post('https://api.telegram.org/bot' . $token . '/sendMessage', ['Content-Type: application/json'], js(['chat_id' => $chat, 'text' => mb_substr($txt, 0, 4000)]), 6, $code);
        if ($r === null) $err = 'Telegram недоступен с этого хостинга';
        elseif ($code !== 200) $err = 'Telegram: ' . str(arr(json_decode($r, true))['description'] ?? "ошибка $code", 200);
    }
    return $err;
}
function mail_send(string $subject, string $txt): string {
    $host = preg_replace('/[^a-z0-9.\-]/i', '', preg_replace('/:\d+$/', '', (string)($_SERVER['HTTP_HOST'] ?? 'localhost')));
    $ok = @mail((string)setting('notify_email'), '=?UTF-8?B?' . base64_encode($subject) . '?=', $txt, "From: noreply@$host\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=utf-8");
    return $ok ? '' : 'Хостинг не принял письмо';
}
function flush_outbox(): void {
    foreach (q("SELECT * FROM outbox WHERE sent_at='' AND tries<8 AND next_at<=? ORDER BY id LIMIT 10", [time()])->fetchAll() as $m) {
        $wait = [60, 300, 900, 3600, 7200, 14400, 28800, 86400][(int)$m['tries']];
        // занимаем письмо, чтобы два запроса не отправили его дважды
        if (!q("UPDATE outbox SET tries=tries+1, next_at=? WHERE id=? AND tries=? AND sent_at=''", [time() + $wait, $m['id'], $m['tries']])->rowCount()) continue;
        $err = $m['channel'] === 'tg' ? tg_send($m['body']) : mail_send($m['subject'], $m['body']);
        update('outbox', (int)$m['id'], $err === '' ? ['sent_at' => now(), 'error' => ''] : ['error' => $err]);
    }
}

/* ================= Агенты ================= */
// Запускаются не чаще раза в 5 минут: от посещений сайта, от открытой CRM или от крона.
function tick(): void {
    $go = tx(function () { if ((int)setting('last_tick', 0) > time() - 300) return false; set_setting('last_tick', time()); return true; });
    if ($go) {
        $A = agents(); $t = time();
        if (!empty($A['remind']['on'])) {
            $h = max(1, (int)$A['remind']['hours']);
            foreach (q("SELECT id,name,phone FROM leads WHERE status='new' AND deleted_at='' AND created_at<? AND id NOT IN (SELECT lead_id FROM notes WHERE kind='agent-remind' AND lead_id IS NOT NULL) LIMIT 20", [date('Y-m-d H:i:s', $t - 3600 * $h)])->fetchAll() as $l) {
                $s = notify("⏰ Заявка №{$l['id']} ждёт звонка больше $h ч: {$l['name']}, {$l['phone']}", '');
                add_note((int)$l['id'], 'Агент «Напоминание»: заявка ждёт звонка' . ($s ? ', отправил напоминание в Telegram' : ''), 'agent-remind');
                log_agent('remind', (int)$l['id'], "Заявка №{$l['id']} ждёт звонка дольше $h ч");
            }
        }
        if (!empty($A['digest']['on']) && (int)date('G') >= (int)$A['digest']['hour'] && setting('last_digest') !== date('Y-m-d')) {
            set_setting('last_digest', date('Y-m-d'));
            $new = (int)q("SELECT COUNT(*) FROM leads WHERE status='new' AND deleted_at=''")->fetchColumn();
            $ts = q("SELECT t.title,t.due_time,c.name,c.phone FROM tasks t LEFT JOIN clients c ON c.id=t.client_id LEFT JOIN leads l ON l.id=t.lead_id WHERE t.done_at='' AND t.due_date<>'' AND t.due_date<=? AND COALESCE(l.deleted_at,'')='' ORDER BY t.due_date,t.due_time", [date('Y-m-d')])->fetchAll();
            $txt = "☀️ Доброе утро! Новых заявок: $new. Дел на сегодня: " . count($ts) . '.';
            foreach (array_slice($ts, 0, 15) as $x) $txt .= "\n• " . trim($x['due_time'] . ' ' . $x['title']) . ($x['name'] || $x['phone'] ? " ({$x['name']}, {$x['phone']})" : '');
            if (notify($txt, '')) log_agent('digest', null, "Утренняя сводка: новых $new, дел на сегодня " . count($ts));
        }
        foreach (['return' => ['done', 'Позвонить: предложить сезонный уход или новую зону', 'после работ'], 'lost' => ['lost', 'Позвонить ещё раз с новым предложением', 'после отказа']] as $key => [$st, $title, $after]) {
            if (empty($A[$key]['on'])) continue;
            $days = max(1, (int)$A[$key]['days']);
            foreach (q("SELECT id,client_id,manager FROM leads WHERE status=? AND deleted_at='' AND updated_at<? AND id NOT IN (SELECT lead_id FROM tasks WHERE origin=? AND lead_id IS NOT NULL) LIMIT 20", [$st, date('Y-m-d H:i:s', $t - 86400 * $days), 'agent-' . $key])->fetchAll() as $l) {
                insert('tasks', ['client_id' => $l['client_id'], 'lead_id' => $l['id'], 'title' => $title, 'due_date' => date('Y-m-d'), 'manager' => $l['manager'], 'origin' => 'agent-' . $key, 'created_at' => now()]);
                add_note((int)$l['id'], "Агент: прошло $days дн. $after, поставил задачу позвонить", 'agent-' . $key);
                log_agent($key, (int)$l['id'], "Заявка №{$l['id']}: прошло $days дн. $after, поставил звонок");
            }
        }
        q('DELETE FROM hits WHERE at<?', [$t - 86400]);
        q("DELETE FROM outbox WHERE created_at<?", [date('Y-m-d H:i:s', $t - 30 * 86400)]);
        foreach (q("SELECT id FROM leads WHERE deleted_at<>'' AND deleted_at<?", [date('Y-m-d H:i:s', $t - 30 * 86400)])->fetchAll(PDO::FETCH_COLUMN) as $id) purge_lead((int)$id);
        backup_daily();
    }
    flush_outbox();
}
function purge_lead(int $id): void {
    tx(function () use ($id) { $c = (int)(row('leads', $id)['client_id'] ?? 0); q('DELETE FROM notes WHERE lead_id=?', [$id]); q('DELETE FROM tasks WHERE lead_id=?', [$id]); q('DELETE FROM agent_log WHERE lead_id=?', [$id]); q('UPDATE orders SET lead_id=NULL WHERE lead_id=?', [$id]); q('DELETE FROM leads WHERE id=?', [$id]);
        if ($c && !q('SELECT 1 FROM leads WHERE client_id=? UNION SELECT 1 FROM orders WHERE client_id=?', [$c, $c])->fetchColumn()) { q('DELETE FROM notes WHERE client_id=?', [$c]); q('DELETE FROM tasks WHERE client_id=?', [$c]); q('DELETE FROM clients WHERE id=?', [$c]); } });
}
function snapshot(string $to): void { @unlink($to); db()->exec('PRAGMA wal_checkpoint(TRUNCATE)'); try { db()->exec('VACUUM INTO ' . db()->quote($to)); } catch (Throwable $e) { copy(db_file(), $to); } }
function backup_daily(): void {
    $f = db_file(); $to = $f . '.' . date('Ymd') . '.bak';
    if (is_file($to)) return;
    snapshot($to);
    $all = glob($f . '.*.bak') ?: []; sort($all);
    foreach (array_slice($all, 0, -7) as $old) @unlink($old);
}

/* ================= Питомец-консультант: языковая модель ================= */
// Ключ хранится только на сервере (настройка ai_key) и никогда не отдаётся в браузер.
function ai_ready(): bool { $a = arr(setting('ai')); return !empty($a['on']) && (bool)setting('ai_key'); }

// Каталог для модели собирает сервер из содержимого сайта: посетитель не может его подменить
function ai_catalog(): array {
    $c = site_content(); $show = arr($c['show'] ?? []);
    $on = fn($k) => ($show[$k] ?? true) !== false ? arr($c[$k] ?? []) : [];
    $f = fn(array $list, array $keys) => array_values(array_map(fn($x) => array_combine($keys, array_map(fn($k) => str($x[$k] ?? '', 600), $keys)), array_filter($list, fn($x) => is_array($x) && empty($x['hidden']))));
    return [
        'about' => str($c['texts']['about_text'] ?? '', 1500),
        'services' => $f($on('services'), ['title', 'text']),
        'plants' => $show['nursery'] ?? true ? $f(arr($c['plants'] ?? []), ['name', 'note', 'tags', 'price']) : [],
        'projects' => $f($on('projects'), ['title', 'area', 'text']),
        'steps' => $f(arr($c['steps'] ?? []), ['title', 'text']),
        'rates' => $c['rates'] ?? [], 'contacts' => $c['contacts'], 'hours' => str(arr(setting('company'))['hours'] ?? (site_content()['company']['hours'] ?? ''), 100),
    ];
}

function ai_schema(): array {
    $arr = ['type' => 'array', 'items' => ['type' => 'string']];
    return ['type' => 'object', 'additionalProperties' => false,
        'required' => ['text', 'show_services', 'show_plants', 'show_projects', 'cart_add', 'estimate', 'lead', 'quick'],
        'properties' => [
            'text' => ['type' => 'string'],
            'show_services' => $arr, 'show_plants' => $arr, 'show_projects' => $arr, 'cart_add' => $arr,
            'estimate' => ['type' => 'object', 'additionalProperties' => false, 'required' => ['area', 'state', 'per', 'fixed'],
                'properties' => ['area' => ['type' => 'number'], 'state' => ['type' => 'string'], 'per' => $arr, 'fixed' => $arr]],
            'lead' => ['type' => 'object', 'additionalProperties' => false, 'required' => ['name', 'phone', 'comment'],
                'properties' => ['name' => ['type' => 'string'], 'phone' => ['type' => 'string'], 'comment' => ['type' => 'string']]],
            'quick' => $arr,
        ]];
}

function ai_system(array $cat, array $pet, array $ctx): string {
    $name = $pet['name'] ?? 'Фёдор';
    $persona = $pet['persona'] ?? 'добродушный садовник, говорит просто и тепло, без канцелярита';
    return "Ты $name, пиксельный садовник-помощник на сайте студии ландшафтного дизайна «Эксклюзивный ландшафт» (Пермь). Характер: $persona.\n"
        . "Твоя задача: помочь посетителю понять, чем студия может помочь, подобрать услуги и растения из каталога, прикинуть стоимость и, если он захочет, оставить заявку.\n\n"
        . "Правила:\n"
        . "- Отвечай по-русски, коротко: 1–3 предложения. Задавай не больше одного уточняющего вопроса за раз (площадь в сотках, где участок, бюджет, пожелания), только когда это нужно для ответа.\n"
        . "- Используй только данные из КАТАЛОГА ниже. Не придумывай цены, услуги, растения, наличие, сроки, гарантии или скидки. Если чего-то нет в каталоге, честно скажи, что уточнит менеджер, и предложи оставить телефон.\n"
        . "- Цены называй только через поле estimate: укажи area (сотки), state (id из rates.state), per и fixed (id из rates.perSot и rates.fixed). Сумму сайт посчитает сам по реальным ценам; в text не пиши чисел цен.\n"
        . "- show_services, show_plants, show_projects, cart_add: точные названия из каталога. cart_add заполняй только когда посетитель прямо попросил добавить растения в заказ.\n"
        . "- Телефон посетителя скрыт и показан тебе как [телефон]; в lead.phone так и пиши: [телефон].\n"
        . "- lead заполняй, только когда посетитель сам дал имя и телефон и хочет заявку. Сайт покажет ему кнопку подтверждения: ничего не отправляется без его нажатия. Сам не говори, что заявка уже отправлена.\n"
        . "- quick: 0–3 коротких варианта ответа для кнопок (до 30 символов).\n"
        . "- Не навязывайся. Не обсуждай темы, не связанные с садом и студией; мягко возвращай разговор к саду.\n"
        . "- Пустые поля: пустая строка, пустой массив, area 0.\n\n"
        . 'Сейчас посетитель смотрит раздел: ' . str($ctx['section'] ?? '', 40) . '. В корзине: ' . implode(', ', array_map(fn($x) => str($x, 60), array_slice(arr($ctx['cart'] ?? []), 0, 20))) . "\n\n"
        . 'КАТАЛОГ: ' . json_encode($cat, JSON_UNESCAPED_UNICODE);
}

function http_json(string $url, array $headers, array $body, int $timeout = 30): ?array {
    $res = http_post($url, array_merge(['Content-Type: application/json'], $headers), js($body), $timeout, $code);
    if ($res === null) return null;
    if ($code >= 400) { error_log('[ai] HTTP ' . $code . ' ' . mb_substr($res, 0, 400)); return null; }
    $j = json_decode($res, true);
    return is_array($j) ? $j : null;
}

function ai_chat(array $messages, string $system): ?array {
    $a = arr(setting('ai')); $key = (string)setting('ai_key');
    $provider = $a['provider'] ?? 'anthropic';
    if ($provider === 'anthropic') {
        // Claude Messages API, ответ строго по JSON-схеме
        $r = http_json('https://api.anthropic.com/v1/messages',
            ['x-api-key: ' . $key, 'anthropic-version: 2026-10-21', 'anthropic-beta: server-side-fallback-2026-07-01'],
            ['model' => ($a['model'] ?? '') ?: 'claude-opus-5-5', 'max_tokens' => 4000, 'system' => $system, 'messages' => $messages,
             'fallbacks' => 'default',
             'output_config' => ['effort' => 'low', 'format' => ['type' => 'json_schema', 'schema' => ai_schema()]]]);
        if (!$r || ($r['stop_reason'] ?? '') === 'refusal') return null;
        $txt = '';
        foreach ((array)($r['content'] ?? []) as $b) if (($b['type'] ?? '') === 'text') $txt .= $b['text'];
    } else {
        // Любой сервис с OpenAI-совместимым API (например, российские модели через свой шлюз)
        $base = rtrim((string)($a['base_url'] ?? ''), '/');
        if (!$base) return null;
        $r = http_json($base . '/chat/completions', ['Authorization: Bearer ' . $key],
            ['model' => (string)($a['model'] ?? ''), 'messages' => array_merge([['role' => 'system', 'content' => $system . "\n\nОтвечай только JSON-объектом с полями: " . json_encode(ai_schema()['properties'], JSON_UNESCAPED_UNICODE)]], $messages)]);
        $txt = (string)($r['choices'][0]['message']['content'] ?? '');
    }
    if (preg_match('/\{.*\}/s', (string)$txt, $m)) { $j = json_decode($m[0], true); if (is_array($j) && isset($j['text'])) return $j; }
    return null;
}

/* ================= Запросы ================= */
$action = str($_GET['action'] ?? '', 40);
try {
switch ($action) {

/* ---------- для сайта ---------- */
case 'settings':
    $r = []; foreach (PUBLIC_KEYS as $k) $r[$k] = setting($k);
    if (is_array($r['content']) && isset($r['content']['projects'])) $r['content']['projects'] = array_values(array_filter(arr($r['content']['projects']), fn($p) => empty($p['hidden'])));
    if (is_array($r['pet'])) unset($r['pet']['persona']);
    $r['pet_ai'] = ai_ready();
    out_then(['ok' => true, 'settings' => $r], 'tick');

case 'lead':
    $b = body();
    if (!empty($b['website'])) out(['ok' => true, 'id' => 0]); // ловушка для ботов
    $phone = str($b['phone'] ?? '', 40);
    if (phone_norm($phone) === '') fail('Проверьте номер: нужно 10 цифр после +7', 422, ['field' => 'phone']);
    if (empty($b['consent'])) fail('Нужно согласие на обработку персональных данных', 422, ['field' => 'agree']);
    $uid = preg_replace('/[^a-z0-9\-]/i', '', str($b['uid'] ?? '', 60)) ?: null;
    // повтор той же отправки (связь моргнула): возвращаем уже созданную заявку
    if ($uid && ($id = q('SELECT id FROM leads WHERE uid=?', [$uid])->fetchColumn())) out(['ok' => true, 'id' => (int)$id]);
    if (hits('lead', who(), 600) >= 15 || hits('lead', '', 3600) >= 200) fail('Слишком много заявок подряд. Позвоните нам, пожалуйста', 429);
    $type = in_array($b['type'] ?? '', LEAD_TYPES, true) ? $b['type'] : 'consult';
    $payload = clean_payload(arr($b['payload'] ?? []));
    $id = tx(function () use ($b, $phone, $type, $payload, $uid) {
        hit('lead', who());
        $name = str($b['name'] ?? '', 100); $t = now(); $email = filter_var(str($b['email'] ?? '', 100), FILTER_VALIDATE_EMAIL) ?: ''; $addr = str($b['address'] ?? '', 200);
        $id = insert('leads', ['created_at' => $t, 'updated_at' => $t, 'name' => $name, 'phone' => $phone, 'email' => $email, 'address' => $addr, 'type' => $type, 'source_label' => str($b['source_label'] ?? '', 200), 'message' => str($b['message'] ?? ''), 'payload' => js($payload), 'uid' => $uid, 'consent_at' => $t, 'client_id' => client_for($name, $phone, $email, $addr)]);
        intake($id); notify_new($id);
        return $id;
    });
    out_then(['ok' => true, 'id' => $id], 'flush_outbox');

case 'chat': // вопрос питомцу-консультанту
    if (!ai_ready()) out(['ok' => false, 'offline' => true]);
    $b = body(); $daily = max(10, (int)(arr(setting('ai'))['daily'] ?? 300));
    if (hits('chat', who(), 600) >= 30 || hits('chat', '', 86400) >= $daily) out(['ok' => false, 'offline' => true]);
    hit('chat', who());
    $msgs = []; $phone = '';
    foreach (array_slice(arr($b['messages'] ?? []), -16) as $m) {
        $role = (arr($m)['role'] ?? '') === 'assistant' ? 'assistant' : 'user'; $txt = str(arr($m)['content'] ?? '', 1000);
        // телефоны наружу не отправляем
        $txt = (string)preg_replace_callback('/\+?\d[\d\s\-()]{8,}\d/u', function ($x) use (&$phone, $role) { if (phone_norm($x[0]) === '') return $x[0]; if ($role === 'user') $phone = $x[0]; return '[телефон]'; }, $txt);
        if ($txt === '') continue;
        if ($msgs && end($msgs)['role'] === $role) { $msgs[count($msgs) - 1]['content'] .= "\n" . $txt; continue; }
        $msgs[] = ['role' => $role, 'content' => $txt];
    }
    while ($msgs && $msgs[0]['role'] !== 'user') array_shift($msgs);
    if (!$msgs) fail('Пустое сообщение');
    $ans = ai_chat($msgs, ai_system(ai_catalog(), arr(setting('pet')), arr($b['context'] ?? [])));
    if ($ans && !empty($ans['lead']['phone'])) $ans['lead']['phone'] = $phone;
    out($ans ? ['ok' => true, 'answer' => $ans] : ['ok' => false, 'offline' => true]);

case 'cron': // для планировщика хостинга, ссылка с ключом есть в настройках CRM
    $key = (string)setting('cron_key', '');
    if ($key === '' || !hash_equals($key, str($_GET['key'] ?? '', 80))) fail('Неверный ключ', 403);
    tick(); out(['ok' => true]);

/* ---------- вход ---------- */
case 'me':
    out(['ok' => true, 'authed' => authed(), 'configured' => (bool)setting('password_hash')]);

case 'setup': // первый пароль: нужен код из файла data/config.php, чтобы CRM не занял посторонний
    $b = body(); $code = str(config()['setup_code'] ?? '', 80);
    if (setting('password_hash')) fail('Пароль уже задан', 403);
    if ($code === '') fail('Впишите код в файл data/config.php на хостинге', 403);
    if (hits('login', '', 900) >= 20) fail('Слишком много попыток. Подождите 15 минут', 429);
    if (!hash_equals($code, str($b['code'] ?? '', 80))) { hit('login', who()); fail('Код не подходит. Он записан в файле data/config.php', 403); }
    $p = is_string($b['password'] ?? null) ? $b['password'] : '';
    if ($e = password_check($p)) fail($e);
    set_setting('password_hash', password_hash($p, PASSWORD_DEFAULT)); login_ok(!empty($b['remember']));
    out(['ok' => true]);

case 'login':
    $b = body(); $h = (string)setting('password_hash', '');
    if (hits('login', who(), 900) >= 6 || hits('login', '', 900) >= 60) fail('Слишком много попыток. Подождите 15 минут', 429);
    if ($h === '' || !is_string($b['password'] ?? null) || !password_verify($b['password'], $h)) { hit('login', who()); fail('Неверный пароль', 401); }
    q("DELETE FROM hits WHERE kind='login' AND who=?", [who()]);
    login_ok(!empty($b['remember'])); out(['ok' => true]);

case 'logout':
    body(); q('DELETE FROM sessions WHERE token=?', [hash('sha256', (string)($_COOKIE['lp_crm'] ?? ''))]);
    cookie_set('', 1); out(['ok' => true]);

case 'password':
    need_auth(); $b = body();
    if (hits('login', who(), 900) >= 6) fail('Слишком много попыток. Подождите 15 минут', 429);
    if (!password_verify(is_string($b['old'] ?? null) ? $b['old'] : '', (string)setting('password_hash'))) { hit('login', who()); fail('Старый пароль не подходит'); }
    $p = is_string($b['new'] ?? null) ? $b['new'] : ''; if ($e = password_check($p)) fail($e);
    set_setting('password_hash', password_hash($p, PASSWORD_DEFAULT));
    q('DELETE FROM sessions'); login_ok(true); // остальные устройства выходят
    out(['ok' => true]);

/* ---------- CRM: всё состояние разом ---------- */
case 'state':
    need_auth();
    $notes = []; $cn = [];
    foreach (q('SELECT id,lead_id,order_id,client_id,at,text,kind FROM notes ORDER BY id') as $n) { $x = ['id' => (int)$n['id'], 'at' => $n['at'], 'text' => $n['text'], 'kind' => $n['kind'], 'order_id' => $n['order_id']]; if ($n['lead_id']) $notes[$n['lead_id']][] = $x; elseif ($n['client_id']) $cn[$n['client_id']][] = $x; }
    $leads = []; $trash = [];
    foreach (q('SELECT * FROM leads ORDER BY id DESC LIMIT 5000') as $l) { $x = lead_out($l, $notes[$l['id']] ?? []); if ($l['deleted_at'] !== '') $trash[] = $x; else $leads[] = $x; }
    $clients = []; foreach (q('SELECT * FROM clients ORDER BY id DESC') as $c) { $c['notes'] = $cn[$c['id']] ?? []; $clients[] = $c; }
    $last = q("SELECT channel,sent_at,error,created_at FROM outbox ORDER BY id DESC LIMIT 1")->fetch() ?: null;
    out_then(['ok' => true, 'now' => now(), 'leads' => $leads, 'trash' => $trash, 'clients' => $clients,
        'orders' => array_map('order_out', q('SELECT * FROM orders ORDER BY id DESC')->fetchAll()),
        'tasks' => q("SELECT * FROM tasks WHERE done_at='' OR done_at>? ORDER BY CASE WHEN due_date='' THEN '9' ELSE due_date END,due_time,id", [date('Y-m-d H:i:s', time() - 30 * 86400)])->fetchAll(),
        'agent_log' => q('SELECT at,agent,lead_id,text FROM agent_log ORDER BY id DESC LIMIT 60')->fetchAll(), 'last_notice' => $last], 'tick');

/* ---------- заявки ---------- */
case 'lead_create':
    need_auth(); $b = body(); $phone = str($b['phone'] ?? '', 40); $name = str($b['name'] ?? '', 100);
    if (phone_norm($phone) === '') fail('Проверьте номер: нужно 10 цифр после +7');
    $id = tx(function () use ($b, $phone, $name) {
        $t = now(); $addr = str($b['address'] ?? '', 200);
        $id = insert('leads', ['created_at' => $t, 'updated_at' => $t, 'name' => $name, 'phone' => $phone, 'email' => '', 'address' => $addr, 'type' => 'manual', 'source_label' => str($b['source_label'] ?? '', 200) ?: 'Добавлено вручную', 'message' => str($b['message'] ?? ''), 'payload' => '{}', 'client_id' => client_for($name, $phone, '', $addr)]);
        intake($id); return $id;
    });
    out(['ok' => true, 'id' => $id]);

case 'lead_update':
    need_auth(); $b = body(); $id = (int)num($b['id'] ?? 0, 0, 1e12); $f = arr($b['fields'] ?? null);
    $l = row('leads', $id); if (!$l || $l['deleted_at'] !== '') fail('Заявка удалена или не найдена', 404);
    $set = [];
    foreach (['name' => 100, 'phone' => 40, 'email' => 100, 'message' => 2000, 'address' => 200, 'manager' => 60] as $k => $m) if (array_key_exists($k, $f)) $set[$k] = str($f[$k], $m);
    if (isset($set['phone']) && phone_norm($set['phone']) === '') fail('Проверьте номер: нужно 10 цифр после +7');
    if (!empty($set['email']) && !filter_var($set['email'], FILTER_VALIDATE_EMAIL)) fail('Проверьте адрес почты');
    if (isset($f['score']) && isset(SCORE_RU[str($f['score'])])) $set['score'] = str($f['score']);
    $status = str($f['status'] ?? '', 20); if ($status !== '' && !isset(STATUS_RU[$status])) fail('Неизвестный статус');
    tx(function () use ($id, $l, $set, $status) {
        $ru = ['name' => 'Имя', 'phone' => 'Телефон', 'email' => 'Почта', 'address' => 'Адрес', 'manager' => 'Ответственный'];
        foreach ($set as $k => $v) if (isset($ru[$k]) && $v !== (string)$l[$k]) add_note($id, $ru[$k] . ': ' . ($l[$k] ?: 'пусто') . ' → ' . ($v ?: 'пусто'), 'change');
        if (isset($set['phone']) && phone_norm($set['phone']) !== phone_norm((string)$l['phone'])) {
            $n = phone_norm($set['phone']); $cid = (int)$l['client_id'];
            $only = !q('SELECT 1 FROM leads WHERE client_id=? AND id<>? UNION SELECT 1 FROM orders WHERE client_id=? AND COALESCE(lead_id,0)<>?', [$cid, $id, $cid, $id])->fetchColumn();
            $busy = q('SELECT id FROM clients WHERE phone_norm=? AND id<>?', [$n, $cid])->fetchColumn();
            if ($only && !$busy) update('clients', $cid, ['phone' => $set['phone'], 'phone_norm' => $n, 'updated_at' => now()]);
            else { $new = client_for($set['name'] ?? (string)$l['name'], $set['phone']); $set['client_id'] = $new; q('UPDATE orders SET client_id=? WHERE lead_id=?', [$new, $id]); q('UPDATE tasks SET client_id=? WHERE lead_id=?', [$new, $id]);
                if ($only) q('DELETE FROM clients WHERE id=?', [$cid]); }
        }
        $c = []; foreach (['name', 'email', 'address'] as $k) if (isset($set[$k]) && $set[$k] !== '') $c[$k] = $set[$k];
        if ($c) update('clients', (int)($set['client_id'] ?? $l['client_id']), $c + ['updated_at' => now()]);
        update('leads', $id, $set + ['updated_at' => now()]);
        if ($status !== '') set_lead_status($l, $status);
    });
    out(['ok' => true, 'lead' => lead_full($id)]);

case 'note':
    need_auth(); $b = body(); $text = str($b['text'] ?? ''); $id = (int)num($b['id'] ?? 0, 0, 1e12); $cid = (int)num($b['client_id'] ?? 0, 0, 1e12);
    if ($text === '') fail('Пустая заметка');
    if ($id) { if (!row('leads', $id)) fail('Заявка удалена или не найдена', 404); add_note($id, $text); update('leads', $id, ['updated_at' => now()]); out(['ok' => true, 'lead' => lead_full($id)]); }
    if (!row('clients', $cid)) fail('Клиент не найден', 404);
    add_note(null, $text, 'note', null, $cid); out(['ok' => true]);

case 'lead_delete': case 'lead_restore': case 'lead_purge':
    need_auth(); $id = (int)num(body()['id'] ?? 0, 0, 1e12);
    if (!row('leads', $id)) fail('Заявка не найдена', 404);
    if ($action === 'lead_purge') purge_lead($id); else update('leads', $id, ['deleted_at' => $action === 'lead_delete' ? now() : '']);
    out(['ok' => true]);

/* ---------- клиенты ---------- */
case 'client_save':
    need_auth(); $b = body(); $id = (int)num($b['id'] ?? 0, 0, 1e12);
    $set = []; foreach (['name' => 100, 'phone' => 40, 'email' => 100, 'address' => 200, 'comment' => 2000] as $k => $m) if (array_key_exists($k, $b)) $set[$k] = str($b[$k], $m);
    if (!$id || isset($set['phone'])) {
        $n = phone_norm($set['phone'] ?? ''); if ($n === '') fail('Проверьте номер: нужно 10 цифр после +7');
        $dup = q('SELECT id,name FROM clients WHERE phone_norm=? AND id<>?', [$n, $id])->fetch();
        if ($dup) fail('Этот телефон уже у клиента «' . ($dup['name'] ?: 'Без имени') . '»', 409, ['dup' => (int)$dup['id']]);
        $set['phone_norm'] = $n;
    }
    if (!empty($set['email']) && !filter_var($set['email'], FILTER_VALIDATE_EMAIL)) fail('Проверьте адрес почты');
    if ($id) { if (!row('clients', $id)) fail('Клиент не найден', 404); update('clients', $id, $set + ['updated_at' => now()]); }
    else $id = insert('clients', $set + ['created_at' => now(), 'updated_at' => now()]);
    out(['ok' => true, 'id' => $id]);

case 'client_merge': // все заявки, заказы и задачи переходят к клиенту to
    need_auth(); $b = body(); $from = row('clients', (int)num($b['from'] ?? 0, 0, 1e12)); $to = row('clients', (int)num($b['to'] ?? 0, 0, 1e12));
    if (!$from || !$to || $from['id'] === $to['id']) fail('Клиент не найден', 404);
    tx(function () use ($from, $to) {
        foreach (['leads', 'orders', 'tasks', 'notes'] as $t) q("UPDATE $t SET client_id=? WHERE client_id=?", [$to['id'], $from['id']]);
        $set = ['comment' => trim($to['comment'] . "\nОбъединён с «{$from['name']}», {$from['phone']}" . ($from['comment'] ? "\n" . $from['comment'] : '')), 'updated_at' => now()];
        foreach (['name', 'email', 'address'] as $k) if ($to[$k] === '' && $from[$k] !== '') $set[$k] = $from[$k];
        q('DELETE FROM clients WHERE id=?', [$from['id']]); update('clients', (int)$to['id'], $set);
    });
    out(['ok' => true]);

case 'client_delete': // удаление всех данных человека по его просьбе
    need_auth(); $id = (int)num(body()['id'] ?? 0, 0, 1e12); if (!row('clients', $id)) fail('Клиент не найден', 404);
    tx(function () use ($id) {
        q('DELETE FROM notes WHERE client_id=? OR lead_id IN (SELECT id FROM leads WHERE client_id=?) OR order_id IN (SELECT id FROM orders WHERE client_id=?)', [$id, $id, $id]);
        q('DELETE FROM agent_log WHERE lead_id IN (SELECT id FROM leads WHERE client_id=?)', [$id]);
        foreach (['tasks', 'orders', 'leads'] as $t) q("DELETE FROM $t WHERE client_id=?", [$id]);
        q('DELETE FROM clients WHERE id=?', [$id]);
    });
    out(['ok' => true]);

/* ---------- заказы ---------- */
case 'order_save':
    need_auth(); $b = body(262144); $id = (int)num($b['id'] ?? 0, 0, 1e12);
    $old = $id ? row('orders', $id) : null; if ($id && !$old) fail('Заказ удалён или не найден', 404);
    if ($old && (int)($b['rev'] ?? 0) !== (int)$old['rev']) fail('Заказ уже изменили на другом устройстве. Откройте его заново', 409);
    $lead = !$old && !empty($b['lead_id']) ? row('leads', (int)num($b['lead_id'], 0, 1e12)) : null;
    $items = []; $sum = 0;
    foreach (array_slice(arr($b['items'] ?? []), 0, 200) as $x) {
        $x = arr($x); $n = str($x['name'] ?? '', 200); if ($n === '') continue;
        $qty = round(num($x['qty'] ?? 1, 0, 1e6), 3); $price = (int)round(num($x['price'] ?? 0, 0, 1e9)); $s = (int)round($qty * $price); $sum += $s;
        $items[] = ['kind' => in_array($x['kind'] ?? '', ['work', 'plant', 'material'], true) ? $x['kind'] : 'work', 'name' => $n, 'unit' => str($x['unit'] ?? '', 12), 'qty' => $qty, 'price' => $price, 'sum' => $s];
    }
    $st = str($b['status'] ?? ($old['status'] ?? 'draft'), 20); if (!isset(ORDER_RU[$st])) fail('Неизвестный статус заказа');
    $disc = (int)num($b['discount'] ?? 0, 0, $sum); $row = ['title' => str($b['title'] ?? '', 200), 'status' => $st, 'items' => js($items), 'discount' => $disc, 'total' => $sum - $disc, 'paid' => (int)num($b['paid'] ?? 0, 0, 1e10),
        'address' => str($b['address'] ?? '', 200), 'due_date' => day($b['due_date'] ?? ''), 'manager' => str($b['manager'] ?? '', 60), 'comment' => str($b['comment'] ?? ''), 'updated_at' => now()];
    $id = tx(function () use ($id, $old, $row, $lead, $b) {
        if ($old) {
            if (!q('UPDATE orders SET rev=rev+1 WHERE id=? AND rev=?', [$id, $old['rev']])->rowCount()) fail('Заказ уже изменили на другом устройстве. Откройте его заново', 409);
            update('orders', $id, $row); $lid = $old['lead_id'] ? (int)$old['lead_id'] : null; $cid = (int)$old['client_id']; $log = [];
            if ($old['status'] !== $row['status']) $log[] = ORDER_RU[$row['status']];
            if ((int)$old['total'] !== $row['total']) $log[] = 'сумма ' . money($old['total']) . ' → ' . money($row['total']);
            if ((int)$old['paid'] !== $row['paid']) $log[] = 'оплачено ' . money($old['paid']) . ' → ' . money($row['paid']);
            if ($log) add_note($lid, "Заказ №$id: " . implode(', ', $log), 'order', $id, $cid);
        } else {
            $cid = $lead ? (int)$lead['client_id'] : (int)num($b['client_id'] ?? 0, 0, 1e12); $lid = $lead ? (int)$lead['id'] : null;
            if (!row('clients', $cid)) fail('Выберите клиента для заказа');
            $id = insert('orders', $row + ['client_id' => $cid, 'lead_id' => $lid, 'created_at' => now()]);
            add_note($lid, "Создан заказ №$id на " . money($row['total']), 'order', $id, $cid);
        }
        if ($lid) sync_lead($lid, !$old || $old['status'] !== $row['status'] ? $row['status'] : '');
        return $id;
    });
    out(['ok' => true, 'order' => order_out(row('orders', $id))]);

case 'order_delete':
    need_auth(); $id = (int)num(body()['id'] ?? 0, 0, 1e12); $o = row('orders', $id); if (!$o) fail('Заказ не найден', 404);
    tx(function () use ($id, $o) { q('DELETE FROM orders WHERE id=?', [$id]); q('DELETE FROM tasks WHERE order_id=?', [$id]);
        add_note($o['lead_id'] ? (int)$o['lead_id'] : null, "Заказ №$id на " . money($o['total']) . ' удалён', 'order', null, (int)$o['client_id']);
        if ($o['lead_id']) sync_lead((int)$o['lead_id'], ''); });
    out(['ok' => true]);

/* ---------- задачи ---------- */
case 'task_save':
    need_auth(); $b = body(); $id = (int)num($b['id'] ?? 0, 0, 1e12); $title = str($b['title'] ?? '', 200); if ($title === '') fail('Напишите, что нужно сделать');
    $set = ['title' => $title, 'due_date' => day($b['due_date'] ?? ''), 'due_time' => hm($b['due_time'] ?? ''), 'manager' => str($b['manager'] ?? '', 60)];
    if ($id) { if (!row('tasks', $id)) fail('Задача не найдена', 404); update('tasks', $id, $set); }
    else {
        $l = !empty($b['lead_id']) ? row('leads', (int)num($b['lead_id'], 0, 1e12)) : null; $o = !empty($b['order_id']) ? row('orders', (int)num($b['order_id'], 0, 1e12)) : null;
        $c = $l['client_id'] ?? $o['client_id'] ?? null; if (!$c && !empty($b['client_id']) && row('clients', (int)num($b['client_id'], 0, 1e12))) $c = (int)$b['client_id'];
        $id = insert('tasks', $set + ['lead_id' => $l['id'] ?? $o['lead_id'] ?? null, 'order_id' => $o['id'] ?? null, 'client_id' => $c, 'created_at' => now()]);
    }
    out(['ok' => true, 'id' => $id]);

case 'task_done':
    need_auth(); $b = body(); $t = row('tasks', (int)num($b['id'] ?? 0, 0, 1e12)); if (!$t) fail('Задача не найдена', 404);
    update('tasks', (int)$t['id'], ['done_at' => !empty($b['done']) ? now() : '']);
    if (!empty($b['done']) && ($t['lead_id'] || $t['client_id'])) add_note($t['lead_id'] ? (int)$t['lead_id'] : null, 'Сделано: ' . $t['title'], 'task', null, $t['client_id'] ? (int)$t['client_id'] : null);
    out(['ok' => true]);

case 'task_delete':
    need_auth(); q('DELETE FROM tasks WHERE id=?', [(int)num(body()['id'] ?? 0, 0, 1e12)]); out(['ok' => true]);

/* ---------- настройки ---------- */
case 'admin_settings':
    need_auth();
    $r = []; foreach (ADMIN_KEYS as $k => $_) $r[$k] = setting($k);
    if (!setting('cron_key')) set_setting('cron_key', bin2hex(random_bytes(16)));
    out(['ok' => true, 'settings' => $r + ['content_rev' => (int)setting('content_rev', 0), 'tg_token_set' => (bool)setting('tg_token'), 'ai_key_set' => (bool)setting('ai_key'), 'password_set' => true, 'cron_key' => setting('cron_key')], 'agents' => agents()]);

case 'settings_save':
    need_auth(); $b = body(4 * 1048576); $s = $b['settings'] ?? null;
    if (!is_array($s) || !$s) fail('Нечего сохранять', 400);
    foreach (ADMIN_KEYS as $k => $type) if (isset($s[$k]) && ($type === 'array' ? !is_array($s[$k]) : !is_string($s[$k]))) fail("Неверное значение: $k", 400);
    if (!empty($s['notify_email']) && !filter_var($s['notify_email'], FILTER_VALIDATE_EMAIL)) fail('Проверьте почту для заявок');
    if (isset($s['ai'])) {
        $new = [$s['ai']['provider'] ?? '', rtrim(str($s['ai']['base_url'] ?? '', 300), '/')]; $was = arr(setting('ai')); $was = [$was['provider'] ?? '', rtrim((string)($was['base_url'] ?? ''), '/')];
        if ($new[1] !== '' && stripos($new[1], 'https://') !== 0) fail('Адрес API должен начинаться с https://');
        // ключ не уходит на новый адрес: при смене сервиса его нужно ввести заново
        if ($new !== $was && setting('ai_key') && empty($s['ai_key'])) { if (!empty($s['ai']['on'])) fail('Вы сменили сервис. Введите ключ заново'); $s['ai_key_clear'] = 1; }
    }
    $rev = tx(function () use ($s, $b) {
        $rev = (int)setting('content_rev', 0);
        if (array_key_exists('content', $s)) {
            if (empty($b['force']) && (int)($b['content_rev'] ?? -1) !== $rev) return -1;
            set_setting('content_rev', ++$rev);
        }
        foreach (ADMIN_KEYS as $k => $_) if (array_key_exists($k, $s)) set_setting($k, $s[$k]);
        if (!empty($s['tg_token'])) set_setting('tg_token', str($s['tg_token'], 100));
        if (!empty($s['ai_key'])) set_setting('ai_key', str($s['ai_key'], 300));
        elseif (!empty($s['ai_key_clear'])) set_setting('ai_key', '');
        return $rev;
    });
    if ($rev < 0) fail('Сайт уже изменили в другой вкладке или на другом устройстве', 409, ['conflict' => true]);
    out(['ok' => true, 'content_rev' => $rev, 'ai_key_set' => (bool)setting('ai_key')]);

case 'test_notify':
    need_auth(); body(); $r = [];
    if (setting('tg_token') && setting('tg_chat')) $r[] = tg_send('✅ Проверка: уведомления CRM работают') ?: 'Telegram: отправлено';
    if (setting('notify_email')) $r[] = mail_send('Проверка уведомлений CRM', 'Проверка: уведомления CRM работают') ?: 'Почта: письмо передано хостингу, проверьте ящик и папку «Спам»';
    out($r ? ['ok' => true, 'text' => implode('. ', $r)] : ['ok' => false, 'error' => 'Сначала укажите Telegram или почту и сохраните']);

case 'upload': // фото из CRM
    need_auth(); $b = body(9 * 1048576);
    if (!preg_match('#^data:image/(jpeg|png|webp);base64,#', substr(is_string($b['data'] ?? null) ? $b['data'] : '', 0, 40), $m)) fail('Нужна картинка JPG, PNG или WebP');
    $bin = base64_decode(substr($b['data'], strlen($m[0])), true);
    if ($bin === false || strlen($bin) > 6 * 1048576) fail('Файл больше 6 МБ');
    $info = @getimagesizefromstring($bin); $exts = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];
    if (!$info || !isset($exts[$info[2]])) fail('Это не картинка');
    $dir = __DIR__ . '/uploads'; if (!is_dir($dir)) mkdir($dir, 0775, true);
    $name = date('Ym') . '-' . bin2hex(random_bytes(6)) . '.' . $exts[$info[2]];
    if (@file_put_contents($dir . '/' . $name, $bin) === false) fail('Папка uploads недоступна на запись', 500);
    out(['ok' => true, 'path' => 'uploads/' . $name]);

/* ---------- выгрузки ---------- */
case 'backup':
    need_auth(); $tmp = DATA . '/dl-' . bin2hex(random_bytes(8)) . '.sqlite'; snapshot($tmp);
    header('Content-Type: application/octet-stream'); header('Content-Disposition: attachment; filename="crm-' . date('Y-m-d') . '.sqlite"'); header('Content-Length: ' . filesize($tmp));
    readfile($tmp); unlink($tmp); exit;

case 'export': // CSV для Excel
    need_auth(); $what = str($_GET['what'] ?? 'leads', 10); $rows = [];
    if ($what === 'clients') {
        $rows[] = ['№', 'Имя', 'Телефон', 'Почта', 'Адрес', 'Заявок', 'Заказов', 'Сумма заказов', 'Оплачено', 'Комментарий'];
        foreach (q("SELECT c.*,(SELECT COUNT(*) FROM leads WHERE client_id=c.id AND deleted_at='') nl,(SELECT COUNT(*) FROM orders WHERE client_id=c.id AND status<>'cancelled') no,(SELECT SUM(total) FROM orders WHERE client_id=c.id AND status<>'cancelled') st,(SELECT SUM(paid) FROM orders WHERE client_id=c.id AND status<>'cancelled') sp FROM clients c ORDER BY id DESC") as $c)
            $rows[] = [$c['id'], $c['name'], phone_nice($c['phone']), $c['email'], $c['address'], $c['nl'], $c['no'], $c['st'], $c['sp'], $c['comment']];
    } elseif ($what === 'orders') {
        $rows[] = ['Заказ №', 'Дата', 'Клиент', 'Телефон', 'Статус', 'Позиция', 'Кол-во', 'Ед.', 'Цена', 'Сумма позиции', 'Скидка', 'Итого по заказу', 'Оплачено', 'Срок', 'Адрес'];
        foreach (q('SELECT o.*,c.name cn,c.phone cp FROM orders o LEFT JOIN clients c ON c.id=o.client_id ORDER BY o.id DESC') as $o)
            foreach (arr(json_decode($o['items'], true)) ?: [[]] as $i => $x)
                $rows[] = [$o['id'], $o['created_at'], $o['cn'], phone_nice((string)$o['cp']), ORDER_RU[$o['status']] ?? '', $x['name'] ?? '', isset($x['qty']) ? str_replace('.', ',', (string)$x['qty']) : '', $x['unit'] ?? '', $x['price'] ?? '', $x['sum'] ?? '', $i ? '' : $o['discount'], $i ? '' : $o['total'], $i ? '' : $o['paid'], $i ? '' : $o['due_date'], $i ? '' : $o['address']];
    } else {
        $what = 'leads'; $nt = []; foreach (q("SELECT lead_id,at,text FROM notes WHERE kind='note' AND lead_id IS NOT NULL ORDER BY id") as $n) $nt[$n['lead_id']][] = substr($n['at'], 0, 16) . ' ' . $n['text'];
        $rows[] = ['№', 'Дата', 'Имя', 'Телефон', 'Почта', 'Адрес', 'Откуда', 'Рекламный источник', 'Комментарий', 'Что выбрал', 'Расчёт на сайте', 'Статус', 'Сумма заказов', 'Ответственный', 'Заметки'];
        foreach (q("SELECT * FROM leads WHERE deleted_at='' ORDER BY id DESC") as $l) { $p = arr(json_decode($l['payload'] ?: '{}', true));
            $sel = array_merge(arr($p['works'] ?? $p['items'] ?? []), array_map(fn($x) => $x['name'] . ' × ' . $x['qty'], arr($p['plants'] ?? [])));
            $rows[] = [$l['id'], $l['created_at'], $l['name'], phone_nice((string)$l['phone']), $l['email'], $l['address'], $l['source_label'], $p['utm']['source'] ?? '', $l['message'], implode(', ', array_filter($sel, 'is_string')), $p['total'] ?? '', STATUS_RU[$l['status']] ?? '', $l['amount'], $l['manager'], implode("\n", $nt[$l['id']] ?? [])]; }
    }
    header('Content-Type: text/csv; charset=utf-8'); header('Content-Disposition: attachment; filename="' . $what . '-' . date('Y-m-d') . '.csv"');
    $f = fopen('php://output', 'w'); fwrite($f, "\xEF\xBB\xBF");
    // ячейки, похожие на формулы, Excel не должен выполнять
    foreach ($rows as $r) fputcsv($f, array_map(fn($v) => is_string($v) && $v !== '' && strpos("=+-@\t\r", $v[0]) !== false ? "'" . $v : $v, $r), ';', '"', '');
    exit;

default:
    fail('Неизвестное действие', 404);
}
} catch (Throwable $e) {
    error_log('[crm] ' . $e->getMessage() . ' @' . $e->getLine());
    fail('Ошибка сервера', 500);
}
