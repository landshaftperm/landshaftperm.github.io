#!/usr/bin/env python3
"""Собирает страницы сайта из одного исходника src_index.html.

Запуск:  python3 build_pages.py <папка сайта>
Исходник хранит все секции; здесь решаем, какая секция на какой странице.
"""
import hashlib, html as H, json, re, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = Path(sys.argv[1] if len(sys.argv) > 1 else '/home/user/site')
src = (HERE / 'src_index.html').read_text(encoding='utf-8')

head_end = src.index('<header class="top">')
HEAD = src[:head_end]
HEADER = src[head_end:src.index('</header>') + len('</header>')]
TAIL = src[src.index('<footer class="foot">'):]


def section(sec_id):
    m = re.search(r'<!-- [^\n]*-->\n<section[^>]*id="%s"[^>]*>.*?\n</section>' % re.escape(sec_id), src, re.S)
    if not m:
        raise SystemExit('нет секции ' + sec_id)
    return m.group(0)


ROOT = 'https://landshaftperm.ru/'

# Исходное содержимое нужно и серверу (цены, каталог), и сборке: кладём копию в JSON
C = json.loads(subprocess.run(['node', '-e', 'global.window={};require(process.argv[1]);process.stdout.write(JSON.stringify(window.SITE_DEFAULT))', str((SITE / 'assets/js/content.js').resolve())], check=True, capture_output=True, text=True).stdout)
(SITE / 'assets/js/content.json').write_text(json.dumps(C, ensure_ascii=False, indent=1), encoding='utf-8')

DESC = {
    'home': 'Ландшафтный дизайн в Перми и крае: проекты садов, цветники, авторские беседки, свой питомник. Семейная мастерская Бобриковых, работаем с 2000 года.',
    'projects': 'Сады в Перми и крае до и после: фото участков в начале работ и спустя годы, этапы и галерея цветников, водоёмов, беседок и дорожек.',
    'services': 'Проект сада, цветники, дендроплан, авторский надзор, беседки и садовая мебель в Перми. Калькулятор примерной стоимости по площади участка.',
    'nursery': 'Питомник «Волшебник Джек» в Перми: пионы, розы, лилейники, хосты, кустарники и другие растения, проверенные уральскими зимами.',
    'about': 'Семейная мастерская ландшафтного дизайна Юрия и Ольги Бобриковых. Художники, которые придумывают сады в Перми с 2000 года.',
    'contacts': 'Контакты мастерской «Эксклюзивный ландшафт»: Пермь, м-р Водники, Омутинский пер., 227. Телефоны, почта и форма заявки.',
}


def prerender(html):
    # Тексты и карточки сразу в HTML: их видят поисковики и те, у кого скрипты ещё не загрузились
    e = lambda v: H.escape(str(v or ''))
    img = lambda p: e('assets/img/' + p)
    T = C['texts']

    def fill_t(m):
        return m.group(1) + e(T.get(m.group(2), '')) + m.group(3)
    html = re.sub(r'(<(?:h1|h2|p|span)[^>]*data-t="(\w+)"[^>]*>)(</)', fill_t, html)
    for i, k in (('hKick', 'kicker'), ('hTitle', 'title'), ('hLead', 'lead'), ('hCta', 'cta'), ('hCta2', 'cta2')):
        html = re.sub(r'(id="%s"[^>]*>)[^<]*' % i, lambda m: m.group(1) + e(T[k]), html)
    html = re.sub(r'(<ul class="facts" id="hFacts">).*?(</ul>)', lambda m: m.group(1) + ''.join(f"<li><b>{e(f['b'])}</b> {e(f['t'])}</li>" for f in C['facts']) + m.group(2), html, flags=re.S)
    paras = [x for x in re.split(r'\n\s*\n', T['about_text']) if x.strip()]
    blocks = {
        'svc': [f'''<article class="svc"><img src="{img(s['img'])}" alt="{e(s['title'])}" loading="lazy"><div><h3>{e(s['title'])}</h3><p>{e(s['text'])}</p><button class="btn sm line" data-lead="service" data-label="Услуга: {e(s['title'])}">Заказать</button></div></article>''' for s in C['services']],
        'plants': [f'''<div class="plant" data-name="{e(p['name'])}"><img src="{img(p['img'])}" alt="{e(p['name'])}" loading="lazy"><div><b>{e(p['name'])}</b>{'<small>' + e(p.get('note')) + '</small>' if p.get('note') else ''}<button type="button">В заказ</button></div></div>''' for p in C['plants']],
        'stepsList': [f"<li><b>{e(s['title'])}</b><span>{e(s['text'])}</span></li>" for s in C['steps']],
        'team': [f'''<figure><img src="{img(m['img'])}" alt="{e(m['name'])}" loading="lazy"><figcaption><b>{e(m['name'])}</b>{e(m['role'])}</figcaption></figure>''' for m in C['team']],
        'aboutText': [f'<p>{e(x)}</p>' for x in paras],
    }
    for i, items in blocks.items():
        def put(m, items=items):
            n = re.search(r'data-limit="(\d+)"', m.group(1))
            return m.group(1) + ''.join(items[:int(n.group(1))] if n else items) + m.group(2)
        html = re.sub(r'(<(?:div|ol)[^>]*id="%s"[^>]*>)(</)' % i, put, html)
    return html


def version(html, prefix=''):
    # ?v=хеш: после обновления файлов браузеры сразу берут новые
    def add(m):
        f = (SITE / prefix / m.group(2)).resolve()
        return f'{m.group(1)}{m.group(2)}?v={hashlib.md5(f.read_bytes()).hexdigest()[:8]}"' if f.is_file() else m.group(0)
    return re.sub(r'((?:src|href)=")([^"?:]+\.(?:js|css))(?:\?v=\w+)?"', add, html)


HERO = re.search(r'<!-- Первый экран -->\n<section class="hero">.*?\n</section>', src, re.S).group(0)

PAGES = [
    # file, key, menu label, title
    ('index.html', 'home', None, 'Ландшафтный дизайн в Перми — Эксклюзивный ландшафт'),
    ('projects.html', 'projects', 'Проекты', 'Проекты до и после — Эксклюзивный ландшафт'),
    ('services.html', 'services', 'Услуги и цены', 'Услуги и цены — Эксклюзивный ландшафт'),
    ('nursery.html', 'nursery', 'Питомник', 'Питомник «Волшебник Джек» — Эксклюзивный ландшафт'),
    ('about.html', 'about', 'О нас', 'О нас — Эксклюзивный ландшафт'),
    ('contacts.html', 'contacts', 'Контакты', 'Контакты — Эксклюзивный ландшафт'),
]


def more(href, label, ghost=False):
    return f'<div class="wrap more-row"><a class="btn {"ghost" if ghost else "line"}" href="{href}">{label} <span aria-hidden="true">→</span></a></div>'


def add_more(sec_html, html):
    # кнопка «Все …» внизу секции, перед её закрывающим тегом
    return sec_html[:sec_html.rindex('</section>')] + '  ' + html + '\n</section>'


def limit(sec_html, cont_id, n):
    return sec_html.replace(f'id="{cont_id}"', f'id="{cont_id}" data-limit="{n}"', 1)


def page_head(key):
    return f'''<!-- Шапка страницы -->
<section class="page-head">
  <div class="wrap">
    <nav class="crumbs" aria-label="Навигация"><a href="index.html">Главная</a><span aria-hidden="true">/</span><span data-t="page_{key}_title"></span></nav>
    <h1 data-t="page_{key}_title"></h1>
    <p class="lead" data-t="page_{key}_text"></p>
  </div>
</section>'''


CALC_TEASER = '''<!-- Сколько стоит: короткий блок на главной -->
<section class="band alt teaser" id="calcTeaser">
  <div class="wrap teaser-in">
    <div><h2 data-t="calc_title"></h2><p data-t="calc_text"></p></div>
    <div class="teaser-btns">
      <a class="btn" href="services.html#calc" data-k="calc">Открыть калькулятор</a>
      <button class="btn line" data-lead="consult" data-label="Главная: пригласить дизайнера">Пригласить дизайнера</button>
    </div>
  </div>
</section>'''

ABOUT_TEASER = '''<!-- О нас: коротко на главной -->
<section class="sec" id="aboutTeaser">
  <div class="wrap about">
    <div class="about-txt"><h2 data-t="about_title"></h2><div id="aboutText" data-limit="1"></div>
      <a class="btn line" href="about.html">Подробнее о нас <span aria-hidden="true">→</span></a></div>
    <div class="team" id="team" data-limit="2"></div>
  </div>
</section>'''

CONTACTS = section('contacts')

BODY = {
    'home': [
        HERO,
        add_more(limit(section('projects'), 'ptabs', 3), more('projects.html', 'Все проекты и галерея', ghost=True)),
        add_more(limit(section('services'), 'svc', 3), more('services.html', 'Все услуги и цены')),
        CALC_TEASER,
        add_more(limit(section('nursery'), 'plants', 4), more('nursery.html', 'Весь питомник', ghost=True)),
        ABOUT_TEASER,
        CONTACTS,
    ],
    'projects': [page_head('projects'), section('projects'), section('gallery'), CONTACTS],
    'services': [page_head('services'), section('services'), section('stepsSec'), section('calc'), CONTACTS],
    'nursery': [page_head('nursery'), section('nursery'), CONTACTS],
    'about': [page_head('about'), section('about'), section('stepsSec'), CONTACTS],
    'contacts': [page_head('contacts'), CONTACTS],
}

MENU_KEYS = {'projects': 'projects', 'services': 'services', 'nursery': 'nursery', 'about': 'about', 'contacts': ''}


def header(cur):
    links = []
    for file, key, label, _ in PAGES:
        if not label:
            continue
        on = ' class="on" aria-current="page"' if key == cur else ''
        k = f' data-k="{MENU_KEYS[key]}"' if MENU_KEYS[key] else ''
        links.append(f'      <a href="{file}"{k}{on}>{label}</a>')
    h = re.sub(r'<nav class="menu" id="menu">.*?</nav>', '<nav class="menu" id="menu">\n' + '\n'.join(links) + '\n      <div class="menu-act"><a class="btn line" href="tel:+79128884310" data-c="phone1">+7 (912) 888-43-10</a><button class="btn" data-lead="consult" data-label="Меню: пригласить дизайнера">Пригласить дизайнера</button></div>\n    </nav>', HEADER, flags=re.S)
    return h.replace('<a class="logo" href="#top"', '<a class="logo" href="index.html"')


def footer():
    links = ' '.join(f'<a href="{f}"' + (f' data-k="{MENU_KEYS[k]}"' if MENU_KEYS[k] else '') + f'>{l}</a>' for f, k, l, _ in PAGES if l) + ' <a href="privacy.html">Политика данных</a>'
    return TAIL.replace('''  <div class="wrap foot-in">
    <span>''', f'''  <div class="wrap foot-in">
    <nav class="foot-nav" aria-label="Разделы">{links}</nav>
    <span>''', 1)


def page(file, key, title, desc, body, index=True):
    head = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', HEAD)
    og = f"""<link rel="canonical" href="{ROOT}{'' if file == 'index.html' else file}">
<meta property="og:type" content="website">
<meta property="og:locale" content="ru_RU">
<meta property="og:site_name" content="Эксклюзивный ландшафт">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{ROOT}{'' if file == 'index.html' else file}">
<meta property="og:image" content="{ROOT}assets/img/{C['hero_img']}">"""
    if not index:
        og = '<meta name="robots" content="noindex">'
    head = re.sub(r'<meta name="description"[^>]*>', lambda m: f'<meta name="description" content="{desc}">\n{og}', head)
    if key == 'home':
        ld = {'@context': 'https://schema.org', '@type': 'LocalBusiness', 'name': 'Эксклюзивный ландшафт', 'url': ROOT, 'image': f"{ROOT}assets/img/{C['hero_img']}", 'telephone': [C['contacts']['phone1'], C['contacts']['phone2']], 'email': C['contacts']['email'], 'foundingDate': '2000', 'areaServed': 'Пермский край', 'address': {'@type': 'PostalAddress', 'addressLocality': 'Пермь', 'streetAddress': 'Омутинский пер., 227', 'addressCountry': 'RU'}}
        head = head.replace('</head>', '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>\n</head>')
    head = head.replace('<body>', f'<body data-page="{key}">')
    body = body.replace('href="#calc"', 'href="services.html#calc"')
    out = head + header(key) + '\n\n<main id="top">\n\n' + body + '\n\n</main>\n\n' + footer()
    (SITE / file).write_text(version(prerender(out)), encoding='utf-8')
    print('ok', file, len(out))


for file, key, label, title in PAGES:
    page(file, key, title, DESC[key], '\n\n'.join(BODY[key]))
for name, title in (('privacy', 'Политика обработки персональных данных'), ('consent', 'Согласие на обработку персональных данных')):
    page(name + '.html', name, title + ' — Эксклюзивный ландшафт', title, (HERE / (name + '.txt')).read_text(encoding='utf-8'), index=False)

urls = ''.join(f"<url><loc>{ROOT}{'' if f == 'index.html' else f}</loc></url>" for f, *_ in PAGES)
(SITE / 'sitemap.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n', encoding='utf-8')
(SITE / 'robots.txt').write_text(f'User-agent: *\nDisallow: /admin/\nDisallow: /api.php\nDisallow: /data/\nSitemap: {ROOT}sitemap.xml\n', encoding='utf-8')
adm = SITE / 'admin/index.html'
adm.write_text(version(adm.read_text(encoding='utf-8'), 'admin'), encoding='utf-8')
