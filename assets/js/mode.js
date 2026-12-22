// true только у демонстрации без сервера: заявки живут в браузере и никуда не уходят.
// Демо включается само на страницах GitHub Pages (там нет PHP). На рабочем сайте всегда false.
window.LP_DEMO = /(^|\.)github\.io$|(^|\.)yadro-ed\.ru$/.test(location.hostname);
