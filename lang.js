// Runs in <head> so the right language is shown from the first paint.
(function () {
  var root = document.documentElement;
  var lang = new URLSearchParams(location.search).get('lang');
  if (lang !== 'de' && lang !== 'en') {
    try { lang = localStorage.getItem('lang'); } catch (e) {}
  }
  if (lang !== 'de' && lang !== 'en') {
    lang = /^de/i.test(navigator.language || 'de') ? 'de' : 'en';
  }
  root.lang = lang;
  root.classList.add('js');
})();
