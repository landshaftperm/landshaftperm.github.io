// Содержимое сайта по умолчанию. Всё это можно менять в CRM → Лендинг:
// там сохраняется копия этих данных, и сайт берёт её вместо этого файла.
// Фото: путь вида 'g61/1.jpg' ищется в assets/img/, 'uploads/…' — загруженные из CRM.
window.SITE_DEFAULT = {
  texts: {
    kicker: 'Пермь и Пермский край · 30 лет опыта',
    title: 'Каждый сад придумываем заново',
    lead: 'Никаких шаблонов и типовых решений. Мы художники и 30 лет ищем для каждого участка свою идею: проектируем сады и цветники, строим авторские беседки и ведём сад до результата.',
    cta: 'Пригласить дизайнера на участок',
    cta2: 'Рассчитать стоимость',
    projects_title: 'Было и стало',
    projects_text: 'Потяните ползунок на фото. Это реальные участки наших заказчиков, снятые в начале работ и спустя годы.',
    services_title: 'Что мы делаем',
    services_text: 'Можно заказать проект всего участка или одну зону: цветник, беседку, дорожки.',
    steps_title: 'Как проходит работа',
    calc_title: 'Сколько стоит',
    calc_text: 'Отметьте, что нужно, и получите примерную стоимость. Чертежи, посадку, беседки и мебель считаем отдельно, после выезда на участок.',
    calc_note: 'Цены ориентировочные. Посадочные работы — от 1 000 ₽ за м² без учёта растений.',
    gallery_title: 'Галерея работ',
    gallery_text: 'Нажмите на фото, чтобы рассмотреть.',
    nursery_title: 'Питомник и садовый центр',
    nursery_text: 'В питомнике сами выращиваем растения, из которых создаём сады, а в садовом центре собрана коллекция растений в продаже. Среди них редкие и чуть забытые сорта, которых нет в больших оптовых питомниках. Всё проверено уральскими зимами. Отметьте, что интересно, и мы подберём сорта, сообщим цену и наличие.',
    about_title: 'Семейная мастерская',
    about_text: '«Эксклюзивный ландшафт» основали Юрий Бобриков и Ольга Бриг. Мы пришли в ландшафт не из сельхозакадемии, а из мира дизайна, как художники. Поэтому и сады у нас получаются авторскими.\n\nЗа 30 лет мы создали в Перми и крае более 50 частных садов. Сами разрабатываем проекты, ищем стиль и воплощаем его: в озеленении, благоустройстве, беседках и садовой мебели.\n\nВ каждом саду ищем изюминку. Сад должен быть не только аккуратным и удобным, но и отражать характер, привычки и интересы хозяев.\n\nВ 2019 году мы построили сад «Июль из колокольчиков» на входе первого пермского фестиваля «Сады над Камой».',
    contacts_title: 'Расскажите о своём участке',
    contacts_text: 'Мы за живой разговор: звоните или задайте вопрос в Max. По растениям — Ольга, по беседкам и изделиям из дерева — Юрий.',
    // заголовки отдельных страниц
    page_projects_title: 'Проекты',
    page_projects_text: 'Сады, которые мы придумали и построили в Перми и крае. Двигайте ползунок, чтобы сравнить участок до и после.',
    page_services_title: 'Услуги и цены',
    page_services_text: 'Проектируем сады и цветники, строим беседки и садовую мебель, ведём сад до результата. Примерную стоимость можно посчитать прямо здесь.',
    page_nursery_title: 'Питомник и садовый центр',
    page_nursery_text: 'Растения, проверенные уральскими зимами. Отметьте, что понравилось, и мы сообщим цену и наличие.',
    page_about_title: 'О нас',
    page_about_text: 'Семейная мастерская Юрия Бобрикова и Ольги Бриг. Создаём сады в Перми и крае уже 30 лет.',
    page_contacts_title: 'Контакты',
    page_contacts_text: 'Звоните или пишите в Max. Можно оставить заявку, и мы перезвоним сами.'
  },
  facts: [
    { b: '30 лет', t: 'создаём сады' },
    { b: 'Без шаблонов', t: 'каждая идея только для вас' },
    { b: 'Свой питомник', t: 'растения для Урала' }
  ],

  // Проекты «ОТ и ДО»: pairs — пары для слайдера, steps — этапы работ
  projects: [
    {
      id: 'ust-kachka', title: 'Загородный дом в Усть-Качке', area: '30 соток', years: '4 года наблюдений',
      text: 'Пустой участок после стройки превратили в усадьбу с палисадником, холмом из уральского камня, водоёмом с мостиком и собственным парком за домом.',
      pairs: [
        { before: 'g61/1.jpg', after: 'g61/5.jpg', label: 'Участок целиком', b: 'Начало', a: '2 года спустя' },
        { before: 'g61/14.jpg', after: 'g61/15.jpg', label: 'Каменная горка', b: 'Работа с камнем', a: 'Год спустя' },
        { before: 'g61/17.jpg', after: 'g61/18.jpg', label: 'Холм', b: 'Геопластика, начало', a: '2 года спустя' }
      ],
      steps: [
        { img: 'g61/4.jpg', cap: 'Коммуникации и разбивка участка' }, { img: 'g61/3.jpg', cap: 'Мощение дорожек' },
        { img: 'g61/8.jpg', cap: 'Симметричные цветники у дома' }, { img: 'g61/11.jpg', cap: 'Геопластика: формируем холм' },
        { img: 'g61/12.jpg', cap: 'Бордюр из гортензии «Ванила Фрейзи»' }, { img: 'g61/22.jpg', cap: 'Сухой ручей: травы и камни' },
        { img: 'g61/23.jpg', cap: 'Водоём и садовая ширма' }, { img: 'g61/25.jpg', cap: '4 года спустя' }
      ]
    },
    {
      id: 'iva', title: 'Придомовая территория в м-р Ива', area: '7 соток', years: '2 года наблюдений',
      text: 'Красная глина, красный забор и красные башни соседей. Авторская беседка с барбекю, водоём с водопадом и розово-хвойный миксбордер спрятали всё лишнее.',
      pairs: [
        { before: 'g60/1.jpg', after: 'g60/9.jpg', label: 'Вид на участок', b: 'Начало: красная глина', a: 'Соседские дома «потерялись»' },
        { before: 'g60/11-2.jpg', after: 'g60/11-8.jpg', label: 'Водоём', b: 'Работа с камнем', a: '2 года спустя' },
        { before: 'g60/15-1.jpg', after: 'g60/152.jpg', label: 'Миксбордер', b: 'Подготовка площадки', a: 'Розы и хвойники' }
      ],
      steps: [
        { img: 'g60/2.jpg', cap: 'План благоустройства' }, { img: 'g60/4.jpg', cap: 'Проект беседки' },
        { img: 'g60/5.jpg', cap: 'Строительство беседки' }, { img: 'g60/7-2.jpg', cap: 'Барбекю в беседке' },
        { img: 'g60/11-6.jpg', cap: 'Каменная насыпь для водопада' }, { img: 'g60/141.jpg', cap: 'Дорожки на бетонном основании' },
        { img: 'g60/13.jpg', cap: 'Цветник для творчества хозяев' }, { img: 'g60/17.jpg', cap: 'Вид из беседки' }
      ]
    },
    {
      id: 'kot', title: 'Старый гараж и «Рыжий кот»', area: 'Арт-объект', years: '3 года наблюдений',
      text: 'Участок купили с фундаментом под бассейн. Засыпали его, расширили хозяйственную часть, а на крыше гаража сделали смотровую площадку с каменной мозаикой и рыжим котом.',
      pairs: [
        { before: 'g62/0.jpg', after: 'g62/9.jpg', label: 'Гараж', b: 'Как было', a: 'Итог' },
        { before: 'g62/7.jpg', after: 'g62/8.jpg', label: 'Стена', b: 'Каменная мозаика', a: 'С росписью и цветником' }
      ],
      steps: [
        { img: 'g62/2.jpg', cap: 'Проект одобрен, работаем' }, { img: 'g62/3.jpg', cap: 'Главное — крыша' },
        { img: 'g62/4.jpg', cap: 'Смотровая площадка' }, { img: 'g62/16.jpg', cap: '3 года спустя' },
        { img: 'g62/10.jpg', cap: 'Внутренний дворик' }, { img: 'g62/11svet.jpg', cap: 'Подсветка' },
        { img: 'g62/13.jpg', cap: 'В такую погоду Кот главный' }, { img: 'g62/15.jpg', cap: 'Зимой особенно хорош' }
      ]
    },
    {
      id: 'ga', title: 'Загородный дом на гектаре', area: 'около 1 га', years: 'большая территория',
      text: 'Территория вокруг рубленого дома: беседка, газон, дорожки из плитняка, цветники и миксбордеры у стен дома.',
      pairs: [{ before: 'g88/1.jpg', after: 'g88/2.jpg', label: 'Беседка', b: 'Только посадили', a: 'Сад вырос' }],
      steps: [
        { img: 'g88/9.jpg', cap: 'Разбивка газона и дорожек' }, { img: 'g88/3.jpg', cap: 'Хосты у дорожки' },
        { img: 'g88/6.jpg', cap: 'Место для отдыха' }, { img: 'g88/8.jpg', cap: 'Цветник с арт-объектом' },
        { img: 'g88/10.jpg', cap: 'Рокарий у дома' }, { img: 'g88/12.jpg', cap: 'Цветник у крыльца' },
        { img: 'g88/14.jpg', cap: 'Дом в саду' }, { img: 'g88/16.jpg', cap: 'Осень' }
      ]
    }
  ],

  services: [
    { title: "Проект сада", img: "g60/2.jpg", text: "Концептуальный проект: выезд на участок, две встречи и план-концепция с экспликацией. Около 25 000 ₽.",
      more: "Начинаем с концептуального проекта. В оплату входят один выезд на участок, две встречи с вами и работа над концепцией. Итог — лист «План-концепция с экспликацией». Стоимость около 25 000 ₽. Бесплатных выездов у нас нет: первичный выезд тоже входит в эту работу.\n\nНа участке смотрим рельеф, площадки и высоты, почву. Потом зонирование, поиск стиля и дорожно-тропиночная сеть. Не ограничиваемся цветниками: обязательно продумываем деревья, они создают вертикаль сада и уют.\n\nЕсли нужно, добавляем листы-чертежи: геодезию, хозяйственный план, дорожно-тропиночную сеть, зонирование, дендроплан, дренажную и поливную систему, садовое освещение. Состав и цену обсуждаем отдельно, по факту.\n\nМы художники по первому образованию и ищем для каждого сада своё художественное решение, чтобы он отражал характер, привычки и интересы хозяев.",
      photos: ["g61/1.jpg", "g60/1.jpg", "g88/1.jpg", "g62/0-kak-bylo.-uchastok-preobreten-s-fundamentom-pod-bassejn.-zasypali.jpg", "g61/3.jpg", "g60/2.jpg", "g88/2.jpg", "g62/2-proekt-odobren-rabotaem.-uvelichenie-hozyajstvennoj-chasti.jpg", "g61/4.jpg", "g60/4.jpg", "g88/3.jpg", "g62/3-glavnoe-krysha.jpg", "g61/5.jpg", "g60/5.jpg", "g88/6.jpg", "g62/4-smotrovaya-ploshhadka.jpg", "g61/6.jpg", "g60/6.jpg", "g88/7.jpg", "g62/5-etapy.jpg", "g61/7.jpg", "g60/7-2.jpg", "g88/8.jpg", "g62/6-zlatolit.jpg"] },
    { title: "Цветники", img: "g58/4.jpg", text: "Многолетники, цветники новой волны, классические розарии. Подбираем так, чтобы цвело с мая до осени.",
      more: "Делаем палисадники, хвойные садики, розарии, миксбордеры, партеры и арабески, рокарии, цветники новой волны (природные цветники) и вертикальное озеленение.\n\nРастения подбираем по цветовой гамме и сочетаниям, а ещё так, чтобы цветение шло всё лето: в мае, в июне, в конце лета и осенью.\n\nМногие растения для наших цветников растут в собственном питомнике, в том числе редкие, которые трудно найти в обычной продаже. Посадка без учёта стоимости растений — от 1 000 ₽ за м².",
      photos: ["g58/1.jpg", "g58/2.jpg", "g58/3.jpg", "g58/4.jpg", "g58/5.jpg", "g58/6.jpg", "g58/7.jpg", "g58/8.jpg", "g58/9.jpg", "g58/10.jpg", "g58/11.jpg", "g58/12.jpg", "g58/13.jpg", "g58/14.jpg", "g58/15.jpg", "g58/16.jpg", "g58/17.jpg", "g58/18.jpg", "g58/19.jpg", "g58/21.jpg", "g58/22.jpg", "g58/23.jpg", "g58/24.jpg", "g58/25.jpg", "g58/26.jpg", "g58/27.jpg", "g58/28.jpg", "g58/29.jpg", "g58/30.jpg", "g58/31.jpg", "g58/32.jpg", "g58/33.jpg", "g58/34.jpg", "g58/35.jpg", "g58/36.jpg"] },
    { title: "Дендроплан и растения", img: "g61/12.jpg", text: "Плодовый сад, огород, парк, перелесок, цветник. Дендроплан, план посадки, подбор растений для Урала.",
      more: "Проектируем озеленение: плодовый сад, огород, парк, перелесок, цветник. Составляем дендроплан, то есть список предлагаемых растений, и схему посадки: 1 500 ₽ за м².\n\nИщем и подбираем деревья, кустарники и цветы под стиль сада и цветовую гамму. Берём только растения, которые хорошо адаптированы к уральскому климату и хорошо зимуют. Поиск и подбор — около 10 000 ₽, зависит от объёма.\n\nСажаем сами: посадочные работы без учёта стоимости растений — от 1 000 ₽ за м². Работа с грунтом без материала — около 3 000 ₽ за куб, но цены на землю сейчас сильно меняются, поэтому уточняем при расчёте. Поливочную систему считаем по факту: вариантов много.",
      photos: ["g61/1.jpg", "g58/11.jpg", "g61/3.jpg", "g58/12.jpg", "g61/4.jpg", "g58/13.jpg", "g61/5.jpg", "g58/14.jpg", "g61/6.jpg", "g58/15.jpg", "g61/7.jpg", "g58/16.jpg", "g61/8.jpg", "g58/17.jpg", "g61/9.jpg", "g58/18.jpg", "g61/10.jpg", "g58/19.jpg", "g61/11.jpg", "g58/21.jpg", "g61/12.jpg", "g58/22.jpg", "g61/13.jpg", "g58/23.jpg"] },
    { title: "Авторский надзор", img: "g61/14.jpg", text: "Выезд на объект, час работы — 5 000 ₽ плюс трансфер. Курируем работы, советуем по планировке и посадкам.",
      more: "Сегодня за плечами большой опыт по благоустройству и озеленению, и мы готовы им делиться. Выезжаем на объект и даём рекомендации: как спланировать территорию, найти стиль, разбить участок на зоны с учётом площадок и высот.\n\nКурируем работу с цветниками и посадками.\n\nСтоимость: выезд на объект и час работы — 5 000 ₽, плюс трансфер.",
      photos: ["g62/0-kak-bylo.-uchastok-preobreten-s-fundamentom-pod-bassejn.-zasypali.jpg", "g88/1.jpg", "g60/1.jpg", "g61/1.jpg", "g62/2-proekt-odobren-rabotaem.-uvelichenie-hozyajstvennoj-chasti.jpg", "g88/2.jpg", "g60/2.jpg", "g61/3.jpg", "g62/3-glavnoe-krysha.jpg", "g88/3.jpg", "g60/4.jpg", "g61/4.jpg", "g62/4-smotrovaya-ploshhadka.jpg", "g88/6.jpg", "g60/5.jpg", "g61/5.jpg", "g62/5-etapy.jpg", "g88/7.jpg", "g60/6.jpg", "g61/6.jpg", "g62/6-zlatolit.jpg", "g88/8.jpg", "g60/7-2.jpg", "g61/7.jpg"] },
    { title: "Беседки и летние кухни", img: "g55/1.jpg", text: "Беседки, перголы, аркады, мостики, патио. Каждую придумываем заново под ваш участок, типовых проектов нет.",
      more: "Проектируем малые архитектурные формы: беседки и летние кухни, перголы, аркады, мостики, деревянные патио и настилы, костровища, детские площадки (штабик, домик, качели, спортивный комплекс, песочница). Их проектирует и строит Юрий Бобриков.\n\nКаждая беседка придумана заново: под ваши размеры, интересы и стиль. Типовых проектов нет, таких беседок больше ни у кого.\n\nСначала эскиз, потом чертёж. Основа — натуральное дерево, иногда металл и, если нужно, немного кирпичной кладки. Исполнение обсуждаем по договорённости.",
      photos: ["g55/1.jpg", "g55/2.jpg", "g55/3.jpg", "g55/4.jpg", "g55/5.jpg", "g55/6.jpg", "g55/7.jpg", "g55/9.jpg", "g55/10.jpg", "g55/11.jpg", "g55/12.jpg", "g55/13.jpg"] },
    { title: "Садовая мебель", img: "g56/13.jpg", text: "Деревянные скамейки, вертикальные шпалеры, перголы. Делаем сами, по своим эскизам.",
      more: "Садовые лавочки, декоративные шпалеры и другие эксклюзивные «мелочи».\n\nВсё из натурального дерева, по нашим эскизам и под конкретный сад. Исполнение обсуждаем по договорённости.",
      photos: ["g56/1-komplekt-sadovoj-mebeli-so-skamejkami.jpg", "g56/2-komplekt-sadovoj-mebeli-so-stulyami.jpg", "g56/3-pergola-besedka.jpg", "g56/4-stremyanka.jpg", "g56/5-sadovaya-skamejka.jpg", "g56/6-sadovaya-skamejka.jpg", "g56/7-sadovyj-nabor-2-kresla-i-kofejnyj-stolik.jpg", "g56/8-sadovaya-skamejka.jpg", "g56/9-dvuhstoronnyaya-skamejka.jpg", "g56/10-dekorativnaya-shpalera.jpg", "g56/11-dekorativnaya-shpalera.jpg", "g56/12-dekorativnaya-shpalera.jpg", "g56/13-krugovaya-skamejka-3-sekcii.jpg", "g56/mebel.jpg", "g56/papku-mebel.jpg"] },
    { title: "Камень в ландшафте", img: "g66/1.jpg", text: "Горки, скалы, сухие ручьи и мозаика из уральского камня.",
      more: "Работаем с камнем: горки, скалы, сухие ручьи, водоёмы, ручейки и рокарии.\n\nКамнем и деревом в команде занимается Павел Дремин.",
      photos: ["g66/1.jpg", "g63/1.jpg", "g66/2.jpg", "g63/2.jpg", "g66/3.jpg", "g63/3.jpg", "g66/4.jpg", "g63/4.jpg", "g66/5.jpg", "g63/5.jpg", "g66/6.jpg", "g63/6.jpg", "g66/7.jpg", "g63/7.jpg", "g66/8.jpg", "g63/9.jpg", "g66/9.jpg", "g63/12.jpg", "g66/10.jpg", "g63/14.jpg", "g66/11.jpg", "g63/15.jpg", "g66/12.jpg", "g63/16.jpg", "g66/13.jpg", "g63/17.jpg", "g66/14.jpg", "g66/15.jpg", "g66/16.jpg", "g66/17.jpg", "g66/18.jpg", "g66/19.jpg", "g66/20.jpg", "g66/21.jpg", "g66/22.jpg", "g66/23.jpg", "g66/24.jpg"] },
    { title: "Дорожки", img: "g67/2.jpg", text: "Решаем, нужны ли дорожки и куда они ведут. Материал подбираем по почве: песок, суглинок, глина или торф.",
      more: "Сначала решаем, нужны ли в саду дорожки и тропинки вообще. Если нужны, то откуда и куда они действительно пойдут.\n\nПотом смотрим почву: песок, суглинок, тяжёлая глина или болотный торф. От этого зависит, из чего делать дорожку.",
      photos: ["g67/1.jpg", "g67/2.jpg", "g67/3.jpg", "g67/4.jpg", "g67/5.jpg", "g67/6.jpg", "g67/7.jpg", "g67/8.jpg", "g67/9.jpg", "g67/10.jpg", "g67/11.jpg", "g67/12.jpg", "g67/13.jpg", "g67/14.jpg", "g67/15.jpg", "g67/16.jpg", "g67/17.jpg", "g67/18.jpg", "g67/20.jpg", "g67/21.jpg", "g67/22.jpg", "g67/23.jpg", "g67/24.jpg", "g67/25.jpg", "g67/26.jpg", "g67/27.jpg", "g67/papku-dorozhki-2.jpg", "g67/papku-dorozhki-3.jpg", "g67/papku-dorozhki-4.jpg", "g67/papku-dorozhki.jpg"] },
    { title: "Арт-объекты", img: "g83/4.jpg", text: "Скульптуры и композиции, сопровождение по стилю и цвету, та самая изюминка сада.",
      more: "Дизайн-сопровождение и авторский надзор любых арт-объектов, художественное сопровождение по стилю и цвету.\n\nЭто та самая изюминка, которая отличает ваш сад от всех других.",
      photos: ["g83/1.jpg", "g83/2.jpg", "g83/3.jpg", "g83/4.jpg", "g83/5.jpg", "g83/6.jpg", "g83/7.jpg", "g83/8.jpg", "g83/9.jpg", "g83/10.jpg", "g83/11.jpg", "g83/12.jpg", "g83/13.jpg", "g83/14.jpg"] }
  ],

  steps: [
    { title: 'Выезд на участок', text: 'Смотрим рельеф, почву, соседей и виды. Слушаем, как вы хотите жить в саду. Выезд платный, он входит в концептуальный проект.' },
    { title: 'Проект', text: 'Зонирование, стиль, дорожки, дендроплан и цветники. Согласуем каждую деталь.' },
    { title: 'Эскизы и чертежи', text: 'Для беседок и малых форм рисуем эскизы и чертежи под ваши размеры.' },
    { title: 'Реализация', text: 'Строим беседки и мебель, сажаем растения из питомника, курируем подрядчиков.' },
    { title: 'Авторский надзор', text: 'Приезжаем, проверяем и подсказываем, пока сад не станет таким, как задумано.' }
  ],

  plants: [
    { name: 'Пионы', img: 'plants/peony.jpg', note: 'большая коллекция', tags: 'солнце, долго живут, крупные цветы', photos: ["p76/pion-bartzella.jpg", "p76/pion-hillari.jpg", "p76/preriya-sharm.jpg", "p76/gardeniya.jpg", "p76/du-tell.jpg", "p76/kollekcionnyj-luis-kelsi.jpg", "p76/krasnyj.jpg", "p76/miss-amerika.jpg", "p76/robajn.jpg", "p76/hani-gold.jpg"], caps: {"p76/pion-bartzella.jpg": "ИТО пион  Бартзелла", "p76/pion-hillari.jpg": "ИТО пион Хиллари", "p76/preriya-sharm.jpg": "ИТОпион  Прерия Шарм", "p76/gardeniya.jpg": "пион Гардения", "p76/du-tell.jpg": "пион Ду Телл", "p76/kollekcionnyj-luis-kelsi.jpg": "пион коллекционный Луис Келси", "p76/krasnyj.jpg": "пион Красный", "p76/miss-amerika.jpg": "пион Мисс Америка", "p76/robajn.jpg": "пион Робайн", "p76/hani-gold.jpg": "пион Хани Голд"} },
    { name: 'Розы', img: 'plants/roses.jpg', note: 'большая коллекция', tags: 'солнце, аромат, всё лето', photos: ["p75/dushistye-rozy.jpg", "p75/rozy.jpg", "p75/rozy-2.jpg", "p75/rozy-3.jpg", "p75/v-assortimente-sortovye-i-dlya-nachinayushhih-rossijkoj-selekcii-i-zarubezhnye-modnye-i-klassicheskie-sorta.jpg", "p75/na-shtambe.jpg", "p75/ot-ostina.jpg", "p75/gibridnye-rozy.jpg"], caps: {"p75/dushistye-rozy.jpg": "английские душистые розы", "p75/rozy.jpg": "парковые розы", "p75/rozy-2.jpg": "плетистые розы", "p75/rozy-3.jpg": "почвопокровные розы", "p75/v-assortimente-sortovye-i-dlya-nachinayushhih-rossijkoj-selekcii-i-zarubezhnye-modnye-i-klassicheskie-sorta.jpg": "розы в ассортименте- сортовые и для начинающих, российкой селекции и зарубежные, модные и классические сорта.", "p75/na-shtambe.jpg": "розы на штамбе", "p75/ot-ostina.jpg": "розы от Остина", "p75/gibridnye-rozy.jpg": "чайно-гибридные розы"} },
    { name: 'Лилейники', img: 'plants/daylily.jpg', note: 'самое ландшафтное растение', tags: 'солнце, полутень, неприхотливые', photos: ["p80/frisky-cissy.jpg", "p80/magic-obsession.jpg", "p80/mauna-loa.jpg", "p80/orange-nassau.jpg", "p80/silent-sentry.jpg", "p80/startle.jpg", "p80/berrilishis.jpg", "p80/cape-breton.jpg", "p80/cape-breton.jpg", "p80/colonel-mustard.jpg", "p80/seal-of-approval.jpg", "p80/spacecoast-scrambled.jpg", "p80/spacecoast-starbust.jpg", "p80/tequila-and-lime.jpg", "p80/tuscawilla-tigris.jpg", "p80/blizzard-bej.jpg", "p80/blyu-shin.jpg", "p80/desert-ajsikl.jpg", "p80/dzhanis-braun.jpg", "p80/medzhik-obseshn.jpg", "p80/open-hert.jpg", "p80/purpul-flajt.jpg", "p80/tigra.jpg", "p80/tuf.jpg", "p80/chikago-sanrajz.jpg", "p80/chikago-fajr.jpg"], caps: {"p80/frisky-cissy.jpg": "лилейник  Frisky Cissy", "p80/magic-obsession.jpg": "лилейник  Magic Obsession", "p80/mauna-loa.jpg": "лилейник  Mauna Loa", "p80/orange-nassau.jpg": "лилейник  Orange Nassau", "p80/silent-sentry.jpg": "лилейник  Silent Sentry", "p80/startle.jpg": "лилейник  Startle", "p80/berrilishis.jpg": "лилейник  Беррилишис", "p80/cape-breton.jpg": "лилейник Cape_Breton", "p80/colonel-mustard.jpg": "лилейник Colonel Mustard", "p80/seal-of-approval.jpg": "лилейник Seal of Approval", "p80/spacecoast-scrambled.jpg": "лилейник Spacecoast Scrambled", "p80/spacecoast-starbust.jpg": "лилейник Spacecoast Starbust", "p80/tequila-and-lime.jpg": "лилейник Tequila &amp; Lime", "p80/tuscawilla-tigris.jpg": "лилейник Tuscawilla Tigris", "p80/blizzard-bej.jpg": "лилейник Близзард Бэй", "p80/blyu-shin.jpg": "лилейник Блю Шин", "p80/desert-ajsikl.jpg": "лилейник Десерт Айсикл", "p80/dzhanis-braun.jpg": "лилейник Джанис Браун", "p80/medzhik-obseshn.jpg": "лилейник Мэджик Обсешн", "p80/open-hert.jpg": "лилейник Опен Херт", "p80/purpul-flajt.jpg": "лилейник Пурпул Флайт", "p80/tigra.jpg": "лилейник Тигра", "p80/tuf.jpg": "лилейник Туф", "p80/chikago-sanrajz.jpg": "лилейник Чикаго Санрайз", "p80/chikago-fajr.jpg": "лилейник Чикаго Файр"} },
    { name: 'Кустарники и шиповники', img: 'plants/shrubs.jpg', note: 'редкие, зимуют без укрытия', tags: 'живая изгородь, неприхотливые, зимуют без укрытия', photos: ["p73/v-assort.jpg", "p73/mariya-i-ajva.jpg", "p73/yungi.jpg", "p73/v-assort-2.jpg", "p73/v-assort-3.jpg", "p73/skladchataya.jpg", "p73/jpg.jpg", "p73/v-assort-4.jpg", "p73/sem.jpg", "p73/amurskaya.jpg", "p73/yaponskaya-v-assort.jpg", "p73/v-assort-5.jpg", "p73/v-assort-6.jpg", "p73/v-assort-7.jpg", "p73/dekorativnaya-dolden-hornet.jpg", "p73/dekorativnaya-dolgo.jpg", "p73/dekorativnaya-liset.jpg", "p73/dekorativnaya-ola.jpg"], caps: {"p73/v-assort.jpg": "барбарис в ассорт.", "p73/mariya-i-ajva.jpg": "барбарис Мария и Айва", "p73/yungi.jpg": "береза Юнги", "p73/v-assort-2.jpg": "Гортензия в ассорт.", "p73/v-assort-3.jpg": "дерен в ассорт.", "p73/skladchataya.jpg": "калина складчатая", "p73/jpg.jpg": "миндаль", "p73/v-assort-4.jpg": "пузыреплодник  в ассорт.", "p73/sem.jpg": "рябинник  Сем", "p73/amurskaya.jpg": "сирень  Амурская", "p73/yaponskaya-v-assort.jpg": "спирея японская в ассорт.", "p73/v-assort-5.jpg": "фруктовоягодные в ассорт.", "p73/v-assort-6.jpg": "чебушник в ассорт.", "p73/v-assort-7.jpg": "шиповники в ассорт.", "p73/dekorativnaya-dolden-hornet.jpg": "яблоня декоративная Dolden Hornet", "p73/dekorativnaya-dolgo.jpg": "яблоня декоративная Dolgo", "p73/dekorativnaya-liset.jpg": "Яблоня декоративная Liset", "p73/dekorativnaya-ola.jpg": "яблоня декоративная Ola"} },
    { name: 'Гейхеры и гейхереллы', img: 'plants/heuchera.jpg', tags: 'полутень, тень, яркие листья', photos: ["p85/byutti-kolor.jpg", "p85/i-gejherella-v-assort.jpg", "p85/karamel.jpg", "p85/neptun.jpg", "p85/cherrikola.jpg", "p85/svitti.jpg", "p85/dejglou-pink.jpg", "p85/tvajlajt.jpg"], caps: {"p85/byutti-kolor.jpg": "гейхера Бьютти Колор", "p85/i-gejherella-v-assort.jpg": "гейхера и гейхерелла в ассорт.", "p85/karamel.jpg": "гейхера Карамель", "p85/neptun.jpg": "гейхера Нептун", "p85/cherrikola.jpg": "гейхера ЧерриКола", "p85/svitti.jpg": "гейхерелла  СвитТи", "p85/dejglou-pink.jpg": "гейхерелла Дэйглоу Пинк", "p85/tvajlajt.jpg": "гейхерелла Твайлайт"} },
    { name: 'Хосты', img: 'plants/hosta.jpg', tags: 'тень, полутень, крупные листья', photos: ["p71/enchiladas.jpg", "p71/bressingham-blue.jpg", "p71/elegans.jpg", "p71/enterprise.jpg", "p71/first-frost.jpg", "p71/orange-marmalade.jpg", "p71/aleks-sammers.jpg", "p71/foto-finish.jpg", "p71/sharmon.jpg"], caps: {"p71/enchiladas.jpg": "хоста  Enchiladas", "p71/bressingham-blue.jpg": "хоста Bressingham Blue", "p71/elegans.jpg": "хоста Elegans", "p71/enterprise.jpg": "хоста Enterprise&#039;", "p71/first-frost.jpg": "хоста First Frost", "p71/orange-marmalade.jpg": "хоста Orange Marmalade", "p71/aleks-sammers.jpg": "хоста Алекс Саммерс", "p71/foto-finish.jpg": "хоста Фото Финиш", "p71/sharmon.jpg": "хоста Шармон"} },
    { name: 'Астильбы', img: 'plants/astilbe.jpg', tags: 'тень, полутень, влажные места', photos: ["p82/anita-pfajfer.jpg", "p82/v-assort.jpg", "p82/vajs.jpg", "p82/giacint.jpg", "p82/gloriya-purpureya.jpg", "p82/grom-i-molniya.jpg", "p82/kantri-end-vestern.jpg", "p82/luk-ed-mi.jpg", "p82/meggi-dejli.jpg", "p82/hert-end-soul.jpg", "p82/etna.jpg"], caps: {"p82/anita-pfajfer.jpg": "астильба Анита Пфайфер", "p82/v-assort.jpg": "астильба в ассорт.", "p82/vajs.jpg": "астильба Вайс", "p82/giacint.jpg": "астильба Гиацинт", "p82/gloriya-purpureya.jpg": "астильба Глория Пурпурея", "p82/grom-i-molniya.jpg": "астильба Гром и Молния", "p82/kantri-end-vestern.jpg": "астильба Кантри энд Вестерн", "p82/luk-ed-mi.jpg": "астильба Лук эд Ми", "p82/meggi-dejli.jpg": "астильба Мэгги Дэйли", "p82/hert-end-soul.jpg": "астильба Херт энд Соул", "p82/etna.jpg": "астильба Этна"} },
    { name: 'Флоксы', img: 'plants/phlox.jpg', tags: 'солнце, полутень, аромат', photos: ["p70/freckle-blyushejds.jpg", "p70/larissa.jpg", "p70/littl-laura.jpg", "p70/oranzh-perfekshion.jpg", "p70/peperminttvist.jpg", "p70/tiara-50sm.jpg"], caps: {"p70/freckle-blyushejds.jpg": "флокс Freckle БлюШейдс", "p70/larissa.jpg": "флокс Ларисса", "p70/littl-laura.jpg": "флокс Литтл Лаура", "p70/oranzh-perfekshion.jpg": "флокс Оранж Перфекшион", "p70/peperminttvist.jpg": "флокс ПеперминтТвист", "p70/tiara-50sm.jpg": "флокс Тиара (50см)"} },
    { name: 'Клематисы', img: 'plants/clematis.jpg', tags: 'лианы, беседки и шпалеры, солнце', photos: ["p81/dr.-ruppel-2-gr.-obr.-ne-lyubit-aktivnoe-solnce.jpg", "p81/dzhernsej-krem.jpg", "p81/etoile-de-malicor-3-ya-gruppa-obr.jpg", "p81/omoshiro-lomonos-2-gruppa-obr.jpg", "p81/ville-de-lyon-viticella.jpg", "p81/dzhasta-3-ya-gruppa-obrezki.jpg", "p81/dzhenni.jpg", "p81/dzhon-houvells-3-gr.-obr.jpg", "p81/diamond-boll.jpg", "p81/klauberst.jpg", "p81/miss-bejtman.jpg", "p81/nelli-mozer-2-gr.obr.jpg", "p81/piilu.jpg", "p81/purpurea-plena-elegans.jpg", "p81/romantika-3-gr.obr.jpg", "p81/chelmandeli.jpg", "p81/ernest-markhem-3-gr.obr.jpg", "p81/ernest-markhem.jpg", "p81/yulka.jpg"], caps: {"p81/dr.-ruppel-2-gr.-obr.-ne-lyubit-aktivnoe-solnce.jpg": "клематис  DR. RUPPEL 2,гр. обр.  не любит активное солнце", "p81/dzhernsej-krem.jpg": "клематис  Джернсей Крем", "p81/etoile-de-malicor-3-ya-gruppa-obr.jpg": "клематис ETOILE DE MALICOR,  3-я группа обр.", "p81/omoshiro-lomonos-2-gruppa-obr.jpg": "клематис OMOSHIRO Ломонос  2- группа обр.", "p81/ville-de-lyon-viticella.jpg": "клематис VILLE DE LYON Витицелла", "p81/dzhasta-3-ya-gruppa-obrezki.jpg": "клематис Джаста, 3-я группа обрезки", "p81/dzhenni.jpg": "клематис Дженни", "p81/dzhon-houvells-3-gr.-obr.jpg": "клематис Джон Хоувеллс  3-гр. обр.", "p81/diamond-boll.jpg": "клематис Диамонд Болл", "p81/klauberst.jpg": "клематис Клауберст", "p81/miss-bejtman.jpg": "клематис Мисс Бейтман", "p81/nelli-mozer-2-gr.obr.jpg": "клематис Нелли Мозер,  2 гр.обр)", "p81/piilu.jpg": "клематис Пиилу", "p81/purpurea-plena-elegans.jpg": "клематис Пурпуреа Плена Элеганс", "p81/romantika-3-gr.obr.jpg": "клематис Романтика, 3 гр.обр.", "p81/chelmandeli.jpg": "клематис Челмандели", "p81/ernest-markhem-3-gr.obr.jpg": "клематис Эрнест Маркхем, 3 гр.обр.", "p81/ernest-markhem.jpg": "клематис Эрнест Маркхем", "p81/yulka.jpg": "клематис Юлька"} },
    { name: 'Лилии', img: 'plants/lily.jpg', tags: 'солнце, аромат', photos: ["p79/az.-krejzi-tvin.jpg", "p79/az.-perl-dzhastin.jpg", "p79/az.-perl-karolin-do25cv.jpg", "p79/az.-t.houp-nizkoroslaya.jpg", "p79/az.-tiny-toons.jpg", "p79/az.-datch-tvin.jpg", "p79/az.-jellou-elektrik.jpg", "p79/az.-landini.jpg", "p79/az.-ledi-lajk-nizkoroslaya.jpg", "p79/az.-lolipop.jpg", "p79/az.-mapira-130sm.jpg", "p79/az.-mona.jpg", "p79/az.-oranzh-elektrik.jpg", "p79/az.-perl-dzhenif.do25-cv.jpg", "p79/az.-perl-dzhessikado25cv.jpg", "p79/az.-perl-lorejn.jpg", "p79/az.-salmon-flej.jpg", "p79/az.-t.gost-nizkoroslaya.jpg", "p79/az.-t.spajder-nizkoroslaya.jpg", "p79/az.-tajni-atletnizkoroslaya.jpg", "p79/az.-tajni-binizkoroslaya.jpg", "p79/az.-tajni-dabl-yunizkoroslaya.jpg", "p79/az.-tajni-naninizkoroslaya.jpg", "p79/az.-tajni-oranzh-sensejshennizkoroslaya.jpg", "p79/az.-centrfold.jpg", "p79/aoa-jellou-pauer.jpg", "p79/blek-dzhek.jpg", "p79/jellou-kokot-la-gibrid-bez-pylcy.jpg", "p79/la-pirandello.jpg", "p79/la-brikaut.jpg", "p79/la-kupers-krossing-bez-pylcy.jpg", "p79/la-oranzh-kokot-bez-pylcy.jpg", "p79/oa-kaveri.jpg", "p79/tajni-pedhaj-nizkoroslaya.jpg", "p79/fata-morgana.jpg", "p79/ebro-la-130.jpg"], caps: {"p79/az.-krejzi-tvin.jpg": "лилия аз.  Крейзи Твин", "p79/az.-perl-dzhastin.jpg": "лилия аз.  Перл Джастин", "p79/az.-perl-karolin-do25cv.jpg": "лилия аз.  Перл Каролин (до25цв.)", "p79/az.-t.houp-nizkoroslaya.jpg": "лилия аз.  Т.Хоуп низкорослая", "p79/az.-tiny-toons.jpg": "лилия аз. Tiny-Toons", "p79/az.-datch-tvin.jpg": "лилия аз. Датч Твин.", "p79/az.-jellou-elektrik.jpg": "лилия аз. Йеллоу Электрик", "p79/az.-landini.jpg": "лилия аз. Ландини", "p79/az.-ledi-lajk-nizkoroslaya.jpg": "лилия аз. Леди Лайк низкорослая", "p79/az.-lolipop.jpg": "лилия аз. Лолипоп", "p79/az.-mapira-130sm.jpg": "лилия аз. Мапира  (130см)", "p79/az.-mona.jpg": "лилия аз. Мона", "p79/az.-oranzh-elektrik.jpg": "лилия аз. Оранж Электрик", "p79/az.-perl-dzhenif.do25-cv.jpg": "лилия аз. Перл Джениф.(до25 цв.)", "p79/az.-perl-dzhessikado25cv.jpg": "лилия аз. Перл Джессика(до25цв.)", "p79/az.-perl-lorejn.jpg": "лилия аз. Перл Лорейн", "p79/az.-salmon-flej.jpg": "лилия аз. Салмон Флей", "p79/az.-t.gost-nizkoroslaya.jpg": "лилия аз. Т.Гост низкорослая", "p79/az.-t.spajder-nizkoroslaya.jpg": "лилия аз. Т.Спайдер низкорослая", "p79/az.-tajni-atletnizkoroslaya.jpg": "лилия аз. Тайни Атлет(низкорослая", "p79/az.-tajni-binizkoroslaya.jpg": "лилия аз. Тайни Би(низкорослая", "p79/az.-tajni-dabl-yunizkoroslaya.jpg": "лилия аз. Тайни Дабл Ю(низкорослая", "p79/az.-tajni-naninizkoroslaya.jpg": "лилия аз. Тайни Нани(низкорослая", "p79/az.-tajni-oranzh-sensejshennizkoroslaya.jpg": "лилия аз. Тайни Оранж Сенсейшен(низкорослая", "p79/az.-centrfold.jpg": "лилия аз. Центрфольд", "p79/aoa-jellou-pauer.jpg": "лилия АОА Йеллоу Пауэр", "p79/blek-dzhek.jpg": "лилия Блек Джек", "p79/jellou-kokot-la-gibrid-bez-pylcy.jpg": "лилия Йеллоу Кокот, ЛА гибрид без пыльцы", "p79/la-pirandello.jpg": "лилия ЛА  Пиранделло", "p79/la-brikaut.jpg": "лилия ЛА Брикаут", "p79/la-kupers-krossing-bez-pylcy.jpg": "лилия ЛА Куперс Кроссинг (без пыльцы)", "p79/la-oranzh-kokot-bez-pylcy.jpg": "лилия ЛА Оранж Кокот,  без пыльцы", "p79/oa-kaveri.jpg": "лилия ОА Кавери", "p79/tajni-pedhaj-nizkoroslaya.jpg": "лилия Тайни Пэдхай (низкорослая", "p79/fata-morgana.jpg": "лилия Фата Моргана", "p79/ebro-la-130.jpg": "лилия Эбро ЛА (130)"} },
    { name: 'Традесканция', img: 'plants/tradescantia.jpg', tags: 'полутень, неприхотливые, всё лето', photos: ["p84/innosens.jpg", "p84/maks-dabl.jpg", "p84/osprej.jpg", "p84/red-grejp.jpg", "p84/temptejshion.jpg"], caps: {"p84/innosens.jpg": "традисканция Инносенс", "p84/maks-dabl.jpg": "традисканция Макс Дабл", "p84/osprej.jpg": "традисканция Оспрей", "p84/red-grejp.jpg": "традисканция Ред Грейп", "p84/temptejshion.jpg": "традисканция Темптейшион"} },
    { name: 'Весенние луковичные', img: 'plants/bulbs.jpg', tags: 'весна, первые цветы' },
    { name: 'Хвойные', img: 'plants/conifers.jpg', tags: 'круглый год, живая изгородь, тень', photos: ["p74/jpg.jpg", "p74/belobok.jpg", "p74/glauka-globoza.jpg", "p74/nidiformis.jpg", "p74/gimalajskij.jpg", "p74/stlannik.jpg", "p74/gorohoplodnyj-filifera-nana.jpg", "p74/evropejskaya.jpg", "p74/kitajskij-ekspansa-variegata.jpg", "p74/srednij.jpg", "p74/goldkissen.jpg", "p74/mint-julep.jpg", "p74/gorizontalnyj-goldencarpet.jpg", "p74/gorizontalnyj-ajs-blue.jpg", "p74/gorizontalnyjgolden-karpit.jpg", "p74/old-gold.jpg", "p74/v-assort.jpg", "p74/gornaya-zyundert.jpg", "p74/gornaya-mugus.jpg", "p74/gornaya-gnom.jpg", "p74/vudvardi.jpg", "p74/smaragd.jpg"], caps: {"p74/jpg.jpg": "Бонсай", "p74/belobok.jpg": "ель Белобок", "p74/glauka-globoza.jpg": "ель Глаука Глобоза", "p74/nidiformis.jpg": "ель Нидиформис", "p74/gimalajskij.jpg": "кедр Гималайский", "p74/stlannik.jpg": "кедровый стланник", "p74/gorohoplodnyj-filifera-nana.jpg": "кипорисовик горохоплодный Filifera Nana", "p74/evropejskaya.jpg": "лиственница европейская", "p74/kitajskij-ekspansa-variegata.jpg": "можжевельник  китайский Экспанса Вариегата", "p74/srednij.jpg": "можжевельник  средний", "p74/goldkissen.jpg": "можжевельник Goldkissen", "p74/mint-julep.jpg": "можжевельник Mint_Julep", "p74/gorizontalnyj-goldencarpet.jpg": "можжевельник горизонтальный GoldenCarpet", "p74/gorizontalnyj-ajs-blue.jpg": "можжевельник горизонтальный Айс Blue", "p74/gorizontalnyjgolden-karpit.jpg": "можжевельник горизонтальныйGolden-Karpit", "p74/old-gold.jpg": "можжевельник Оld-gold", "p74/v-assort.jpg": "Можжевнльники в ассорт.", "p74/gornaya-zyundert.jpg": "сосна горная  Зюндерт", "p74/gornaya-mugus.jpg": "сосна горная  Мугус", "p74/gornaya-gnom.jpg": "сосна горная -Gnom", "p74/vudvardi.jpg": "туя Вудварди", "p74/smaragd.jpg": "туя Смарагд"} },
    { name: 'Многолетники и травы', img: 'plants/perennials.jpg', tags: 'солнце, природный сад, неприхотливые', photos: ["p72/v-assort.jpg", "p72/png.jpg", "p72/angel-kiss.jpg", "p72/pink-dragonflaj.jpg", "p72/ligularia-britt-mari-krouford.jpg", "p72/3.jpg", "p72/dzheki.jpg", "p72/4.jpg", "p72/travyanka.jpg", "p72/patrisiya.jpg", "p72/superba.jpg", "p72/v-assort-4.jpg", "p72/springgold.jpg", "p72/6.jpg", "p72/7.jpg", "p72/atropurpureya.jpg", "p72/8.jpg", "p72/kobold.jpg", "p72/v-assort-5.jpg", "p72/9.jpg", "p72/v-assort-6.jpg", "p72/10.jpg", "p72/11.jpg", "p72/strausnik.jpg", "p72/dentikulyata-sirenevyj.jpg", "p72/cherri-blash.jpg", "p72/12.jpg", "p72/13.jpg", "p72/rainbow-ending-blyu.jpg", "p72/sammervajn.jpg", "p72/shilovidnyj.jpg", "p72/oranzh-papishon.jpg", "p72/uajtsvon.jpg", "p72/soup.jpg", "p72/15.jpg", "p72/sibirskie.jpg"], caps: {"p72/v-assort.jpg": "аквилегия в ассорт.", "p72/png.jpg": "анемона", "p72/angel-kiss.jpg": "бадан Ангел Кисс", "p72/pink-dragonflaj.jpg": "бадан Пинк Драгонфлай", "p72/ligularia-britt-mari-krouford.jpg": "бузульник Ligularia Бритт Мари Кроуфорд", "p72/3.jpg": "василистник", "p72/dzheki.jpg": "вербаскум Джеки", "p72/4.jpg": "волжанка", "p72/travyanka.jpg": "гвоздика- травянка", "p72/patrisiya.jpg": "гераниум Патрисия", "p72/superba.jpg": "горец Суперба", "p72/v-assort-4.jpg": "дельфиниум в ассорт.", "p72/springgold.jpg": "дицентра СпрингГолд", "p72/6.jpg": "дицентра", "p72/7.jpg": "дороникум", "p72/atropurpureya.jpg": "клопогон Атропурпурея", "p72/8.jpg": "котовник", "p72/kobold.jpg": "лиатрис Кобольд", "p72/v-assort-5.jpg": "люпин в ассорт.", "p72/9.jpg": "мак", "p72/v-assort-6.jpg": "манарда в ассорт.", "p72/10.jpg": "молочай", "p72/11.jpg": "нивяник", "p72/strausnik.jpg": "папоротник Страусник", "p72/dentikulyata-sirenevyj.jpg": "примула Дентикулята Сиреневый", "p72/cherri-blash.jpg": "роджерсия Черри Блаш", "p72/12.jpg": "рудбекия", "p72/13.jpg": "темьян", "p72/rainbow-ending-blyu.jpg": "тысячелистник Rainbow Эндинг Блю", "p72/sammervajn.jpg": "тысячелистник Саммервайн", "p72/shilovidnyj.jpg": "флокс шиловидный", "p72/oranzh-papishon.jpg": "эхинацея Оранж Папишон", "p72/uajtsvon.jpg": "эхинацея УайтСвон", "p72/soup.jpg": "эхинацеяТомато Соуп", "p72/15.jpg": "ясколка", "p72/sibirskie.jpg": "ирисы сибирские"} },
    { name: 'Декоративная мульча', img: 'plants/mulch.jpg', tags: 'уход, меньше сорняков', photos: ["p77/a-63053807.jpg", "p77/4.jpg", "p77/5.jpg", "p77/6.jpg"], caps: {"p77/a-63053807.jpg": "a_63053807", "p77/4.jpg": "мульча 4", "p77/5.jpg": "мульча 5", "p77/6.jpg": "мульча 6"} }
  ],

  gallery: [
    { name: "Цветники", photos: ["g58/1.jpg", "g58/2.jpg", "g58/3.jpg", "g58/4.jpg", "g58/5.jpg", "g58/6.jpg", "g58/7.jpg", "g58/8.jpg", "g58/9.jpg", "g58/10.jpg", "g58/11.jpg", "g58/12.jpg", "g58/13.jpg", "g58/14.jpg", "g58/15.jpg", "g58/16.jpg", "g58/17.jpg", "g58/18.jpg", "g58/19.jpg", "g58/21.jpg", "g58/22.jpg", "g58/23.jpg", "g58/24.jpg", "g58/25.jpg", "g58/26.jpg", "g58/27.jpg", "g58/28.jpg", "g58/29.jpg", "g58/30.jpg", "g58/31.jpg", "g58/32.jpg", "g58/33.jpg", "g58/34.jpg", "g58/35.jpg", "g58/36.jpg"] },
    { name: "Водоёмы", photos: ["g63/1.jpg", "g63/2.jpg", "g63/3.jpg", "g63/4.jpg", "g63/5.jpg", "g63/6.jpg", "g63/7.jpg", "g63/9.jpg", "g63/12.jpg", "g63/14.jpg", "g63/15.jpg", "g63/16.jpg", "g63/17.jpg"] },
    { name: "Камень", photos: ["g66/1.jpg", "g66/2.jpg", "g66/3.jpg", "g66/4.jpg", "g66/5.jpg", "g66/6.jpg", "g66/7.jpg", "g66/8.jpg", "g66/9.jpg", "g66/10.jpg", "g66/11.jpg", "g66/12.jpg", "g66/13.jpg", "g66/14.jpg", "g66/15.jpg", "g66/16.jpg", "g66/17.jpg", "g66/18.jpg", "g66/19.jpg", "g66/20.jpg", "g66/21.jpg", "g66/22.jpg", "g66/23.jpg", "g66/24.jpg"] },
    { name: "Дорожки", photos: ["g67/1.jpg", "g67/2.jpg", "g67/3.jpg", "g67/4.jpg", "g67/5.jpg", "g67/6.jpg", "g67/7.jpg", "g67/8.jpg", "g67/9.jpg", "g67/10.jpg", "g67/11.jpg", "g67/12.jpg", "g67/13.jpg", "g67/14.jpg", "g67/15.jpg", "g67/16.jpg", "g67/17.jpg", "g67/18.jpg", "g67/20.jpg", "g67/21.jpg", "g67/22.jpg", "g67/23.jpg", "g67/24.jpg", "g67/25.jpg", "g67/26.jpg", "g67/27.jpg", "g67/papku-dorozhki-2.jpg", "g67/papku-dorozhki-3.jpg", "g67/papku-dorozhki-4.jpg", "g67/papku-dorozhki.jpg"] },
    { name: "Беседки", photos: ["g55/1.jpg", "g55/2.jpg", "g55/3.jpg", "g55/4.jpg", "g55/5.jpg", "g55/6.jpg", "g55/7.jpg", "g55/9.jpg", "g55/10.jpg", "g55/11.jpg", "g55/12.jpg", "g55/13.jpg"] },
    { name: "Мебель", photos: ["g56/1-komplekt-sadovoj-mebeli-so-skamejkami.jpg", "g56/2-komplekt-sadovoj-mebeli-so-stulyami.jpg", "g56/3-pergola-besedka.jpg", "g56/4-stremyanka.jpg", "g56/5-sadovaya-skamejka.jpg", "g56/6-sadovaya-skamejka.jpg", "g56/7-sadovyj-nabor-2-kresla-i-kofejnyj-stolik.jpg", "g56/8-sadovaya-skamejka.jpg", "g56/9-dvuhstoronnyaya-skamejka.jpg", "g56/10-dekorativnaya-shpalera.jpg", "g56/11-dekorativnaya-shpalera.jpg", "g56/12-dekorativnaya-shpalera.jpg", "g56/13-krugovaya-skamejka-3-sekcii.jpg", "g56/mebel.jpg", "g56/papku-mebel.jpg"] },
    { name: "Дом", photos: ["g69/1.jpg", "g69/2.jpg", "g69/3.jpg", "g69/4.jpg", "g69/5.jpg", "g69/6.jpg", "g69/7.jpg", "g69/8.jpg", "g69/9.jpg", "g69/10.jpg", "g69/11.jpg", "g69/12.jpg"] },
    { name: "Арт-объекты", photos: ["g83/1.jpg", "g83/2.jpg", "g83/3.jpg", "g83/4.jpg", "g83/5.jpg", "g83/6.jpg", "g83/7.jpg", "g83/8.jpg", "g83/9.jpg", "g83/10.jpg", "g83/11.jpg", "g83/12.jpg", "g83/13.jpg", "g83/14.jpg"] },
    { name: "Сады над Камой", photos: ["g86/00.jpg", "g86/01molodye-i-krasivye-organizatory-festivalya.jpg", "g86/01nerealizovannaya-vhodnaya-bukva-p.jpg", "g86/02-process.jpg", "g86/03-itogo.jpg", "g86/04avtory.jpg", "g86/04volontery.jpg", "g86/05-gosti.jpg", "g86/06.jpg", "g86/07landshaftnyj-kamen-predstavlyae-org.-zelenyj-kamen.jpg", "g86/08-eksklyuzivnye-rasteniya.jpg", "g86/09-i-uralskie-travy.jpg", "g86/11.jpg", "g86/12.jpg", "g86/13.jpg", "g86/14.jpg", "g86/15.jpg", "g86/15a.jpg", "g86/16a-posle-urogana-vse-zanovo.jpg", "g86/17-ekspront.jpg", "g86/18.jpg", "g86/19-otkrytie.jpg", "g86/20-vlastnye-gosti.jpg", "g86/21-vse-poluchilos.jpg"] }
  ],

  team: [
    { name: 'Юрий Бобриков', role: 'Благоустройство, дизайн, малые архитектурные формы', img: 'team/yuri.jpg' },
    { name: 'Ольга Бриг', role: 'Ландшафтный дизайн, садовый центр', img: 'team/olga.jpg' },
    { name: 'Павел Дремин', role: 'Камень и дерево', img: 'team/pavel.jpg' }
  ],

  hero_img: 'g61/13.jpg',

  // Видимость блоков (false — скрыт)
  show: { projects: true, services: true, steps: true, calc: true, gallery: true, nursery: true, about: true },

  // Калькулятор: примерные цены, уточните и поменяйте в CRM
  rates: {
    perSot: [],
    fixed: [
      ['design', 'Концептуальный проект: выезд, 2 встречи, план-концепция с экспликацией', 25000],
      ['dendro', 'Поиск и подбор растений', 10000],
      ['supervision', 'Авторский надзор: выезд и час работы (без трансфера)', 5000]
    ],
    state: [['zero', 'С нуля, после стройки', 1.15], ['part', 'Частично обустроен', 1], ['redo', 'Переделать отдельную зону', 0.85]]
  },

  // часы работы по умолчанию; меняются в CRM → Лендинг → Контакты
  company: { hours: 'с 10:00 до 20:00' },

  contacts: {
    phone1: '+7 (912) 888-43-10',
    phone1_who: 'Ольга Бриг · растения и цветники',
    max1: 'https://web.max.ru/15908489',
    phone2: '+7 (912) 784-53-55',
    phone2_who: 'Юрий Бобриков · беседки и изделия из дерева',
    max2: 'https://web.max.ru/118960390',
    vk: 'https://vk.ru/id627459865',
    email: 'kvartira47art@ya.ru',
    address: 'Пермь, м-р Водники, Омутинский пер., 227'
  }
};
// Рабочая копия (может быть заменена данными из CRM)
window.SITE = JSON.parse(JSON.stringify(window.SITE_DEFAULT));
// Содержимое, сохранённое в CRM до появления окна «Подробнее», дополняем новыми полями (подробный текст и фото)
window.SITE_FILL = function (c) {
  const D = window.SITE_DEFAULT;
  const add = (arr, def, key, fields) => (arr || []).forEach(x => {
    const d = (def || []).find(y => y[key] === x[key]); if (!d) return;
    fields.forEach(f => { if (x[f] === undefined && d[f] !== undefined) x[f] = JSON.parse(JSON.stringify(d[f])); });
  });
  if (!c || typeof c !== 'object') return c;
  add(c.services, D.services, 'title', ['more', 'photos']);
  add(c.plants, D.plants, 'name', ['photos', 'caps']);
  if (c.contacts) Object.keys(D.contacts).forEach(k => { if (c.contacts[k] === undefined) c.contacts[k] = D.contacts[k]; });
  // раздел галереи со старыми 6 фото заменяем полным списком
  (c.gallery || []).forEach(g => { const d = D.gallery.find(y => y.name === g.name);
    if (d && Array.isArray(g.photos) && g.photos.length <= 6 && g.photos.every(p => d.photos.includes(p) || /^g\d+\/\d+\.jpg$/.test(p))) g.photos = d.photos.slice(); });
  return c;
};
