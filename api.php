<?php
// API сайта и CRM. Хранит данные в SQLite (data/crm.sqlite).
// Требования: PHP 7.4+ с pdo_sqlite. Папка data/ должна быть доступна на запись.
declare(strict_types=1);
date_default_timezone_set('Asia/Yekaterinburg'); // Пермь, UTC+5
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
session_start();
header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

const STATUSES = ['new', 'work', 'visit', 'estimate', 'contract', 'done', 'lost'];
const STATUS_RU = ['new' => 'Новая', 'work' => 'В работе', 'visit' => 'Выезд', 'estimate' => 'Смета', 'contract' => 'Договор', 'done' => 'Выполнено', 'lost' => 'Отказ'];
// Настройки, которые видит сайт
const PUBLIC_KEYS = ['contacts', 'rates', 'landing', 'promo', 'company', 'content', 'pet'];
// Настройки, которые можно менять из CRM (кроме пароля и токена)
const ADMIN_KEYS = ['contacts', 'rates', 'landing', 'promo', 'company', 'managers', 'agents', 'scripts', 'promo_tasks', 'tg_chat', 'notify_email', 'auth_required', 'content', 'pet', 'ai'];
const AGENTS_DEFAULT = [
    'intake' => ['on' => true, 'hot' => 300000],
    'remind' => ['on' => true, 'hours' => 2],
    'digest' => ['on' => true, 'hour' => 9],
    'return' => ['on' => true, 'days' => 330],
    'lost'   => ['on' => true, 'days' => 60],
];

function out(array $a, int $code = 200): void { http_response_code($code); echo json_encode($a, JSON_UNESCAPED_UNICODE); exit; }
function body(): array { $j = json_decode(file_get_contents('php://input') ?: '[]', true); return is_array($j) ? $j : []; }
function str($v, int $max = 2000): string { return mb_substr(trim((string)($v ?? '')), 0, $max); }
function now(): string { return date('Y-m-d H:i:s'); }

function db(): PDO {
    static $pdo;
    if ($pdo) return $pdo;
    $dir = __DIR__ . '/data';
    if (!is_dir($dir)) mkdir($dir, 0775, true);
    $pdo = new PDO('sqlite:' . $dir . '/crm.sqlite', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
    $pdo->exec('PRAGMA journal_mode=WAL');
    $pdo->exec("CREATE TABLE IF NOT EXISTS leads(
        id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT, updated_at TEXT,
        name TEXT, phone TEXT, email TEXT, type TEXT, source_label TEXT, message TEXT,
        payload TEXT, status TEXT DEFAULT 'new', amount INTEGER DEFAULT 0, next_date TEXT DEFAULT '', ip TEXT)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY AUTOINCREMENT, lead_id INTEGER, at TEXT, text TEXT, kind TEXT DEFAULT 'note')");
    $pdo->exec("CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT)");
    $pdo->exec("CREATE TABLE IF NOT EXISTS agent_log(id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT, agent TEXT, lead_id INTEGER, text TEXT)");
    $cols = array_column($pdo->query('PRAGMA table_info(leads)')->fetchAll(), 'name');
    foreach (['score' => "TEXT DEFAULT ''", 'manager' => "TEXT DEFAULT ''"] as $c => $def)
        if (!in_array($c, $cols, true)) $pdo->exec("ALTER TABLE leads ADD COLUMN $c $def");
    $pdo->exec("CREATE TABLE IF NOT EXISTS chat_hits(ip TEXT, at INTEGER)");
    return $pdo;
}
function setting(string $k, $def = null) {
    $s = db()->prepare('SELECT v FROM settings WHERE k=?'); $s->execute([$k]);
    $v = $s->fetchColumn(); return $v === false ? $def : json_decode($v, true);
}
function set_setting(string $k, $v): void {
    db()->prepare('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v')->execute([$k, json_encode($v, JSON_UNESCAPED_UNICODE)]);
}
// Пока пароль не включён в настройках, CRM открыта без входа
function authed(): bool { return !setting('auth_required', false) || !empty($_SESSION['crm']); }
function need_auth(): void { if (!authed()) out(['ok' => false, 'error' => 'Нужно войти'], 401); }
function agents(): array { return array_replace_recursive(AGENTS_DEFAULT, (array)setting('agents', [])); }

function lead_full(int $id): ?array {
    $s = db()->prepare('SELECT * FROM leads WHERE id=?'); $s->execute([$id]); $l = $s->fetch();
    if (!$l) return null;
    $l['payload'] = json_decode($l['payload'] ?: '{}', true);
    $n = db()->prepare('SELECT at,text,kind FROM notes WHERE lead_id=? ORDER BY id'); $n->execute([$id]);
    $l['notes'] = $n->fetchAll();
    unset($l['ip']);
    return $l;
}
function add_note(int $id, string $text, string $kind = 'note'): void {
    db()->prepare('INSERT INTO notes(lead_id,at,text,kind) VALUES(?,?,?,?)')->execute([$id, now(), $text, $kind]);
}
function log_agent(string $agent, ?int $lead, string $text): void {
    db()->prepare('INSERT INTO agent_log(at,agent,lead_id,text) VALUES(?,?,?,?)')->execute([now(), $agent, $lead, $text]);
}
function tg(string $txt): bool {
    $token = setting('tg_token'); $chat = setting('tg_chat');
    if (!$token || !$chat) return false;
    $ctx = stream_context_create(['http' => ['method' => 'POST', 'header' => 'Content-Type: application/x-www-form-urlencoded', 'content' => http_build_query(['chat_id' => $chat, 'text' => $txt]), 'timeout' => 5]]);
    return (bool)@file_get_contents('https://api.telegram.org/bot' . $token . '/sendMessage', false, $ctx);
}
function notify_new(array $l): void {
    $p = $l['payload'] ?? [];
    $hot = ['hot' => '🔥 горячая', 'warm' => 'тёплая', 'cold' => 'обычная'][$l['score']] ?? '';
    $txt = "🌿 Новая заявка №{$l['id']} ($hot)\n{$l['source_label']}\nИмя: {$l['name']}\nТелефон: {$l['phone']}";
    if (!empty($l['message'])) $txt .= "\nКомментарий: {$l['message']}";
    if (!empty($p['items'])) $txt .= "\nСостав: " . implode(', ', (array)$p['items']);
    if (!empty($p['total'])) $txt .= "\nРасчёт: {$p['total']} ({$p['area']} сот.)";
    if (!empty($p['utm']['source'])) $txt .= "\nИсточник: {$p['utm']['source']}";
    tg($txt);
    $to = setting('notify_email');
    if ($to) @mail($to, '=?UTF-8?B?' . base64_encode('Новая заявка с сайта №' . $l['id']) . '?=', $txt, "Content-Type: text/plain; charset=utf-8");
}

// Агент «Приёмщик»: оценивает заявку и назначает менеджера
function intake(int $id): void {
    $a = agents()['intake'];
    if (!$a['on']) return;
    $l = lead_full($id); $p = $l['payload'];
    $sum = (int)($p['sum'] ?? 0);
    $score = 'warm';
    if ($l['type'] === 'nursery') $score = 'cold';
    if ($l['type'] === 'calc' || ($l['type'] === 'chat' && $sum)) $score = $sum >= (int)$a['hot'] ? 'hot' : 'warm';
    if (in_array($l['type'], ['project', 'service'], true) && mb_strlen((string)$l['message']) > 20) $score = 'hot';
    $mgr = '';
    $managers = array_values(array_filter((array)setting('managers', [])));
    if ($managers) { $mgr = $managers[$id % count($managers)]; }
    db()->prepare('UPDATE leads SET score=?, manager=CASE WHEN manager="" THEN ? ELSE manager END WHERE id=?')->execute([$score, $mgr, $id]);
    $ru = ['hot' => 'горячая', 'warm' => 'тёплая', 'cold' => 'обычная'][$score];
    log_agent('intake', $id, "Заявка №$id: $ru" . ($mgr ? ", ответственный $mgr" : ''));
}

// Остальные агенты срабатывают, когда кто-то открывает CRM (крон не нужен)
function agents_tick(): void {
    $A = agents(); $t = time();
    if ($A['remind']['on']) {
        $lim = date('Y-m-d H:i:s', $t - 3600 * max(1, (int)$A['remind']['hours']));
        $q = db()->prepare("SELECT id,name,phone FROM leads WHERE status='new' AND created_at < ? AND id NOT IN (SELECT lead_id FROM notes WHERE kind='agent-remind')");
        $q->execute([$lim]);
        foreach ($q->fetchAll() as $l) {
            $sent = tg("⏰ Заявка №{$l['id']} ждёт звонка больше {$A['remind']['hours']} ч: {$l['name']}, {$l['phone']}");
            add_note((int)$l['id'], 'Агент «Напоминание»: заявка ждёт звонка' . ($sent ? ', отправил напоминание в Telegram' : ''), 'agent-remind');
            log_agent('remind', (int)$l['id'], "Заявка №{$l['id']} ждёт звонка дольше {$A['remind']['hours']} ч");
        }
    }
    if ($A['digest']['on'] && (int)date('G') >= (int)$A['digest']['hour'] && setting('last_digest') !== date('Y-m-d')) {
        set_setting('last_digest', date('Y-m-d'));
        $new = db()->query("SELECT COUNT(*) FROM leads WHERE status='new'")->fetchColumn();
        $s = db()->prepare("SELECT COUNT(*) FROM leads WHERE next_date<>'' AND next_date<=? AND status NOT IN ('done','lost')"); $s->execute([date('Y-m-d')]);
        $due = $s->fetchColumn();
        if (tg("☀️ Доброе утро! Новых заявок: $new. Позвонить сегодня: $due.")) log_agent('digest', null, "Утренняя сводка: новых $new, звонков на сегодня $due");
    }
    foreach (['return' => ['done', 'Прошло %d дн. после работ: предложите сезонный уход или новую зону'], 'lost' => ['lost', 'Прошло %d дн. после отказа: можно предложить ещё раз']] as $key => [$st, $msg]) {
        if (!$A[$key]['on']) continue;
        $days = max(1, (int)$A[$key]['days']);
        $q = db()->prepare("SELECT id FROM leads WHERE status=? AND updated_at < ? AND id NOT IN (SELECT lead_id FROM notes WHERE kind=?)");
        $q->execute([$st, date('Y-m-d H:i:s', $t - 86400 * $days), 'agent-' . $key]);
        foreach ($q->fetchAll(PDO::FETCH_COLUMN) as $id) {
            db()->prepare('UPDATE leads SET next_date=? WHERE id=?')->execute([date('Y-m-d'), $id]);
            add_note((int)$id, 'Агент: ' . sprintf($msg, $days), 'agent-' . $key);
            log_agent($key, (int)$id, "Заявка №$id: " . sprintf($msg, $days));
        }
    }
}

/* ================= Питомец-консультант: языковая модель ================= */
// Ключ хранится только на сервере (настройка ai_key) и никогда не отдаётся в браузер.
function ai_ready(): bool { $a = (array)setting('ai', []); return !empty($a['on']) && (bool)setting('ai_key'); }

// Каталог для модели: сохранённое в CRM содержимое, иначе то, что прислал сайт (там те же данные из content.js)
function ai_catalog(array $client): array {
    $c = setting('content'); $c = is_array($c) ? $c : [];
    $pick = fn($k) => $c[$k] ?? ($client[$k] ?? []);
    $rates = $c['rates'] ?? (setting('rates') ?: ($client['rates'] ?? []));
    $contacts = array_merge((array)($client['contacts'] ?? []), (array)($c['contacts'] ?? []), (array)(setting('contacts') ?: []));
    return [
        'about' => mb_substr((string)(($pick('texts')['about_text'] ?? '')), 0, 1500),
        'services' => array_map(fn($s) => ['title' => (string)($s['title'] ?? ''), 'text' => (string)($s['text'] ?? '')], (array)$pick('services')),
        'plants' => array_map(fn($p) => ['name' => (string)($p['name'] ?? ''), 'note' => (string)($p['note'] ?? ''), 'tags' => (string)($p['tags'] ?? '')], (array)$pick('plants')),
        'projects' => array_map(fn($p) => ['title' => (string)($p['title'] ?? ''), 'area' => (string)($p['area'] ?? ''), 'text' => (string)($p['text'] ?? '')], array_values(array_filter((array)$pick('projects'), fn($p) => empty($p['hidden'])))),
        'steps' => array_map(fn($s) => (string)($s['title'] ?? '') . ': ' . (string)($s['text'] ?? ''), (array)$pick('steps')),
        'rates' => $rates, 'contacts' => $contacts, 'hours' => (string)((setting('company') ?: [])['hours'] ?? ''),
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
        . "- lead заполняй, только когда посетитель сам дал имя и телефон и хочет заявку. Сайт покажет ему кнопку подтверждения: ничего не отправляется без его нажатия. Сам не говори, что заявка уже отправлена.\n"
        . "- quick: 0–3 коротких варианта ответа для кнопок (до 30 символов).\n"
        . "- Не навязывайся. Не обсуждай темы, не связанные с садом и студией; мягко возвращай разговор к саду.\n"
        . "- Пустые поля: пустая строка, пустой массив, area 0.\n\n"
        . 'Сейчас посетитель смотрит раздел: ' . str($ctx['section'] ?? '', 40) . '. В корзине: ' . implode(', ', array_map(fn($x) => str($x, 60), array_slice((array)($ctx['cart'] ?? []), 0, 20))) . "\n\n"
        . 'КАТАЛОГ: ' . json_encode($cat, JSON_UNESCAPED_UNICODE);
}

function http_json(string $url, array $headers, array $body, int $timeout = 30): ?array {
    $ch = curl_init($url);
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_HTTPHEADER => array_merge(['Content-Type: application/json'], $headers), CURLOPT_POSTFIELDS => json_encode($body, JSON_UNESCAPED_UNICODE)]);
    $res = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
    if ($res === false) return null;
    $j = json_decode((string)$res, true);
    if ($code >= 400) { error_log('[ai] HTTP ' . $code . ' ' . mb_substr((string)$res, 0, 400)); return null; }
    return is_array($j) ? $j : null;
}

function ai_chat(array $messages, string $system): ?array {
    $a = (array)setting('ai', []); $key = (string)setting('ai_key');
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

$action = $_GET['action'] ?? '';
try {
switch ($action) {
case 'ping':
    db(); out(['ok' => true]);

case 'settings': // публичные настройки для сайта
    $r = []; foreach (PUBLIC_KEYS as $k) $r[$k] = setting($k);
    $r['pet_ai'] = ai_ready();
    out(['ok' => true, 'settings' => $r]);

case 'chat': // вопрос питомцу-консультанту
    if (!ai_ready()) out(['ok' => false, 'offline' => true]);
    $ip = $_SERVER['REMOTE_ADDR'] ?? ''; $t = time();
    db()->prepare('DELETE FROM chat_hits WHERE at < ?')->execute([$t - 3600]);
    $c = db()->prepare('SELECT COUNT(*) FROM chat_hits WHERE ip=? AND at > ?'); $c->execute([$ip, $t - 600]);
    if ($c->fetchColumn() >= 40) out(['ok' => false, 'offline' => true, 'error' => 'Слишком много сообщений']);
    db()->prepare('INSERT INTO chat_hits(ip,at) VALUES(?,?)')->execute([$ip, $t]);
    $b = body(); $msgs = [];
    foreach (array_slice((array)($b['messages'] ?? []), -16) as $m) {
        $role = ($m['role'] ?? '') === 'assistant' ? 'assistant' : 'user'; $txt = str($m['content'] ?? '', 1000);
        if ($txt === '') continue;
        if ($msgs && end($msgs)['role'] === $role) { $msgs[count($msgs) - 1]['content'] .= "\n" . $txt; continue; }
        $msgs[] = ['role' => $role, 'content' => $txt];
    }
    while ($msgs && $msgs[0]['role'] !== 'user') array_shift($msgs);
    if (!$msgs) out(['ok' => false, 'error' => 'Пустое сообщение'], 422);
    $sys = ai_system(ai_catalog((array)($b['catalog'] ?? [])), (array)(setting('pet') ?: []), (array)($b['context'] ?? []));
    $ans = ai_chat($msgs, $sys);
    out($ans ? ['ok' => true, 'answer' => $ans] : ['ok' => false, 'offline' => true]);

case 'upload': // фото из CRM
    need_auth();
    $b = body();
    if (!preg_match('#^data:image/(jpeg|png|webp);base64,(.+)$#s', (string)($b['data'] ?? ''), $m)) out(['ok' => false, 'error' => 'Нужна картинка JPG, PNG или WebP'], 422);
    $bin = base64_decode($m[2], true);
    if ($bin === false || strlen($bin) > 6 * 1024 * 1024) out(['ok' => false, 'error' => 'Файл больше 6 МБ'], 422);
    $info = @getimagesizefromstring($bin);
    if (!$info || !in_array($info[2], [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP], true)) out(['ok' => false, 'error' => 'Это не картинка'], 422);
    $ext = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'][$info[2]];
    $dir = __DIR__ . '/uploads';
    if (!is_dir($dir)) mkdir($dir, 0775, true);
    if (!is_file($dir . '/.htaccess')) file_put_contents($dir . '/.htaccess', "RemoveHandler .php .phtml .php5 .php7 .phar\n<FilesMatch \"\\.(php|phtml|phar)\">\nRequire all denied\n</FilesMatch>\n");
    $name = date('Ym') . '-' . bin2hex(random_bytes(6)) . '.' . $ext;
    file_put_contents($dir . '/' . $name, $bin);
    out(['ok' => true, 'path' => 'uploads/' . $name]);

case 'lead':
    $b = body();
    if (!empty($b['website'])) out(['ok' => true]); // ловушка для ботов
    $phone = str($b['phone'] ?? '', 40);
    if (strlen(preg_replace('/\D/', '', $phone)) < 10) out(['ok' => false, 'error' => 'Проверьте номер телефона'], 422);
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    $c = db()->prepare("SELECT COUNT(*) FROM leads WHERE ip=? AND created_at > ?");
    $c->execute([$ip, date('Y-m-d H:i:s', time() - 600)]);
    if ($c->fetchColumn() >= 5) out(['ok' => false, 'error' => 'Слишком много заявок, попробуйте позже или позвоните нам'], 429);
    $type = preg_replace('/[^a-z]/', '', str($b['type'] ?? 'consult', 20)) ?: 'consult';
    if ($type === 'manual') $type = 'consult';
    $payload = is_array($b['payload'] ?? null) ? $b['payload'] : [];
    $t = now();
    db()->prepare('INSERT INTO leads(created_at,updated_at,name,phone,email,type,source_label,message,payload,ip) VALUES(?,?,?,?,?,?,?,?,?,?)')
        ->execute([$t, $t, str($b['name'] ?? '', 100), $phone, str($b['email'] ?? '', 100), $type, str($b['source_label'] ?? '', 200), str($b['message'] ?? ''), json_encode($payload, JSON_UNESCAPED_UNICODE), $ip]);
    $id = (int)db()->lastInsertId();
    intake($id);
    notify_new(lead_full($id));
    out(['ok' => true, 'id' => $id]);

case 'me':
    out(['ok' => true, 'authed' => authed(), 'configured' => (bool)setting('password_hash'), 'auth_required' => (bool)setting('auth_required', false)]);

case 'setup': // задать первый пароль
    if (setting('password_hash')) out(['ok' => false, 'error' => 'Пароль уже задан'], 403);
    $p = (string)(body()['password'] ?? '');
    if (mb_strlen($p) < 6) out(['ok' => false, 'error' => 'Пароль должен быть не короче 6 символов'], 422);
    set_setting('password_hash', password_hash($p, PASSWORD_DEFAULT));
    session_regenerate_id(true); $_SESSION['crm'] = 1;
    out(['ok' => true]);

case 'login':
    $hash = setting('password_hash');
    usleep(300000);
    if (!$hash || !password_verify((string)(body()['password'] ?? ''), $hash)) out(['ok' => false, 'error' => 'Неверный пароль'], 401);
    session_regenerate_id(true); $_SESSION['crm'] = 1;
    out(['ok' => true]);

case 'logout':
    $_SESSION = []; session_destroy(); out(['ok' => true]);

case 'leads':
    need_auth();
    agents_tick();
    $ids = db()->query('SELECT id FROM leads ORDER BY id DESC LIMIT 3000')->fetchAll(PDO::FETCH_COLUMN);
    $log = db()->query('SELECT at,agent,lead_id,text FROM agent_log ORDER BY id DESC LIMIT 60')->fetchAll();
    out(['ok' => true, 'leads' => array_map(fn($i) => lead_full((int)$i), $ids), 'agent_log' => $log]);

case 'lead_create':
    need_auth();
    $b = body(); $t = now();
    db()->prepare('INSERT INTO leads(created_at,updated_at,name,phone,email,type,source_label,message,payload) VALUES(?,?,?,?,?,?,?,?,?)')
        ->execute([$t, $t, str($b['name'] ?? '', 100), str($b['phone'] ?? '', 40), '', 'manual', str($b['source_label'] ?? 'Добавлено вручную', 200), str($b['message'] ?? ''), '{}']);
    $id = (int)db()->lastInsertId(); intake($id);
    out(['ok' => true, 'id' => $id]);

case 'lead_update':
    need_auth();
    $b = body(); $id = (int)($b['id'] ?? 0); $f = $b['fields'] ?? [];
    $old = lead_full($id); if (!$old) out(['ok' => false, 'error' => 'Не найдено'], 404);
    $allowed = ['name' => 100, 'phone' => 40, 'email' => 100, 'message' => 2000, 'next_date' => 10, 'status' => 20, 'amount' => 0, 'score' => 10, 'manager' => 60];
    $set = []; $vals = [];
    foreach ($allowed as $k => $max) {
        if (!array_key_exists($k, $f)) continue;
        $v = $k === 'amount' ? (int)$f[$k] : str($f[$k], $max);
        if ($k === 'status' && !in_array($v, STATUSES, true)) continue;
        $set[] = "$k=?"; $vals[] = $v;
    }
    if ($set) {
        $vals[] = now(); $vals[] = $id;
        db()->prepare('UPDATE leads SET ' . implode(',', $set) . ',updated_at=? WHERE id=?')->execute($vals);
        if (isset($f['status']) && $f['status'] !== $old['status'] && in_array($f['status'], STATUSES, true))
            add_note($id, 'Статус: ' . STATUS_RU[$f['status']], 'status');
    }
    out(['ok' => true, 'lead' => lead_full($id)]);

case 'note':
    need_auth();
    $b = body(); $id = (int)($b['id'] ?? 0); $text = str($b['text'] ?? '');
    if ($text === '') out(['ok' => false, 'error' => 'Пустая заметка'], 422);
    add_note($id, $text);
    db()->prepare('UPDATE leads SET updated_at=? WHERE id=?')->execute([now(), $id]);
    out(['ok' => true, 'lead' => lead_full($id)]);

case 'lead_delete':
    need_auth();
    $id = (int)(body()['id'] ?? 0);
    db()->prepare('DELETE FROM notes WHERE lead_id=?')->execute([$id]);
    db()->prepare('DELETE FROM leads WHERE id=?')->execute([$id]);
    out(['ok' => true]);

case 'admin_settings':
    need_auth();
    $r = []; foreach (ADMIN_KEYS as $k) $r[$k] = setting($k);
    $r['agents'] = agents();
    $r['tg_token_set'] = (bool)setting('tg_token');
    $r['ai_key_set'] = (bool)setting('ai_key');
    $r['password_set'] = (bool)setting('password_hash');
    out(['ok' => true, 'settings' => $r]);

case 'settings_save':
    need_auth();
    $s = body()['settings'] ?? [];
    foreach (ADMIN_KEYS as $k) if (array_key_exists($k, $s)) set_setting($k, $s[$k]);
    if (!empty($s['tg_token'])) set_setting('tg_token', str($s['tg_token'], 100));
    if (!empty($s['ai_key'])) set_setting('ai_key', str($s['ai_key'], 300));
    if (!empty($s['ai_key_clear'])) set_setting('ai_key', '');
    if (!empty($s['new_password'])) {
        if (mb_strlen($s['new_password']) < 6) out(['ok' => false, 'error' => 'Пароль должен быть не короче 6 символов'], 422);
        set_setting('password_hash', password_hash((string)$s['new_password'], PASSWORD_DEFAULT));
        $_SESSION['crm'] = 1;
    }
    if (!empty($s['auth_required']) && !setting('password_hash')) { set_setting('auth_required', false); out(['ok' => false, 'error' => 'Сначала задайте пароль']); }
    out(['ok' => true]);

case 'test_telegram':
    need_auth();
    out(tg('✅ Проверка: уведомления CRM работают') ? ['ok' => true] : ['ok' => false, 'error' => 'Telegram не ответил. Проверьте токен и chat id']);

case 'export': // CSV для Excel
    need_auth();
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="zayavki-' . date('Y-m-d') . '.csv"');
    $f = fopen('php://output', 'w');
    fwrite($f, "\xEF\xBB\xBF");
    fputcsv($f, ['№', 'Дата', 'Имя', 'Телефон', 'Источник', 'Комментарий', 'Статус', 'Сумма', 'Следующий контакт', 'Ответственный'], ';');
    foreach (db()->query('SELECT * FROM leads ORDER BY id DESC') as $l)
        fputcsv($f, [$l['id'], $l['created_at'], $l['name'], $l['phone'], $l['source_label'], $l['message'], STATUS_RU[$l['status']] ?? $l['status'], $l['amount'], $l['next_date'], $l['manager']], ';');
    exit;

default:
    out(['ok' => false, 'error' => 'Неизвестное действие'], 404);
}
} catch (Throwable $e) {
    error_log('[crm] ' . $e->getMessage());
    out(['ok' => false, 'error' => 'Ошибка сервера'], 500);
}
