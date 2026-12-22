(function () {
  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  /* Language switch */
  var buttons = $$('[data-set-lang]');
  function setLang(lang) {
    root.lang = lang;
    try { localStorage.setItem('lang', lang); } catch (e) {}
    buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setLang === lang)); });
  }
  buttons.forEach(function (b) {
    b.addEventListener('click', function () {
      setLang(b.dataset.setLang);
      if (location.search) history.replaceState(null, '', location.pathname + location.hash);
    });
  });
  buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.setLang === root.lang)); });

  /* Mobile menu */
  var burger = $('.burger');
  if (burger) {
    var closeMenu = function () {
      burger.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('open');
    };
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', String(open));
      document.body.classList.toggle('open', open);
    });
    $$('.menu a').forEach(function (a) { a.addEventListener('click', closeMenu); });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  }

  /* Header shadow */
  var nav = $('.nav');
  function onScroll() { nav.classList.toggle('scrolled', scrollY > 10); }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* Reveal on scroll */
  var items = $$('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('in'); });
  }

  /* Hero wave: restless on the left, settling into a steady rhythm on the right */
  var canvas = $('.wave');
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext('2d'), w = 0, h = 0, raf = 0, visible = true;
    var lines = [{ color: 'rgba(109,44,76,.6)', amp: 1, speed: 1, shift: 0 }];
    var draw = function (ms) {
      var t = ms / 1000;
      ctx.clearRect(0, 0, w, h);
      lines.forEach(function (l) {
        ctx.beginPath();
        for (var x = 0; x <= w + 4; x += 4) {
          var p = x / w, noise = Math.pow(1 - Math.min(p, 1), 2);
          var y = h / 2
            + Math.sin(x * 0.011 - t * l.speed + l.shift) * h * 0.24 * l.amp
            + Math.sin(x * 0.047 + t * 1.7 * l.speed + l.shift * 3) * h * 0.2 * noise
            + Math.sin(x * 0.083 - t * 2.3 + l.shift) * h * 0.1 * noise;
          if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = l.color;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      });
    };
    var loop = function (ms) { draw(ms); raf = requestAnimationFrame(loop); };
    var run = function () {
      cancelAnimationFrame(raf);
      if (calm) draw(0); else if (visible) raf = requestAnimationFrame(loop);
    };
    var size = function () {
      var dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(0);
      run();
    };
    addEventListener('resize', size);
    size();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; run(); }).observe(canvas);
    }
  }
})();
