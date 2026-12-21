#!/usr/bin/env python3
"""Собирает страницы сайта из одного исходника src_index.html.

Запуск:  python3 build_pages.py <папка сайта>
Исходник хранит все секции; здесь решаем, какая секция на какой странице.
"""
import re, sys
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
      <a class="btn" href="services.html#calc">Открыть калькулятор</a>
      <button class="btn line" data-lead="consult" data-label="Главная: выезд дизайнера">Вызвать дизайнера</button>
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
    h = re.sub(r'<nav class="menu" id="menu">.*?</nav>', '<nav class="menu" id="menu">\n' + '\n'.join(links) + '\n    </nav>', HEADER, flags=re.S)
    return h.replace('<a class="logo" href="#top"', '<a class="logo" href="index.html"')


def footer():
    links = ' '.join(f'<a href="{f}">{l}</a>' for f, k, l, _ in PAGES if l)
    return TAIL.replace('''  <div class="wrap foot-in">
    <span>''', f'''  <div class="wrap foot-in">
    <nav class="foot-nav" aria-label="Разделы">{links}</nav>
    <span>''', 1)


for file, key, label, title in PAGES:
    head = re.sub(r'<title>.*?</title>', f'<title>{title}</title>', HEAD)
    head = head.replace('<body>', f'<body data-page="{key}">')
    body = '\n\n'.join(BODY[key])
    body = body.replace('href="#calc"', 'href="services.html#calc"')
    html = head + header(key) + '\n\n<main id="top">\n\n' + body + '\n\n</main>\n\n' + footer()
    (SITE / file).write_text(html, encoding='utf-8')
    print('ok', file, len(html))
