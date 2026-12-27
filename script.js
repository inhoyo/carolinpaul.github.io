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

  /* Copy the mail address, for visitors without a mail app. In the hero it is offered once the mail button was used. */
  var MAIL = 'Carolin@voicepsychology.de', said = $('#said');
  $$('.copy').forEach(function (b) {
    var timer;
    if (!b.classList.contains('copy-line')) b.hidden = !navigator.clipboard;
    b.addEventListener('click', function () {
      (navigator.clipboard ? navigator.clipboard.writeText(MAIL) : Promise.reject()).then(function () {
        b.classList.add('copied');
        said.textContent = root.lang === 'de' ? 'Adresse kopiert' : 'Address copied';
        clearTimeout(timer);
        timer = setTimeout(function () { b.classList.remove('copied'); said.textContent = ''; }, 2500);
      }, function () { location.hash = 'contact'; });
    });
  });
  $$('.hero a[href^="mailto:"]').forEach(function (a) {
    a.addEventListener('click', function () { $('.copy-line').hidden = false; });
  });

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

  /* Small drawings that follow the scroll. Without this script they are simply shown complete. */
  var drawings = $$('.doodle path'), trail = $('.trail'), dots = $$('.trail .rows li');
  function follow() {
    var h = innerHeight;
    drawings.forEach(function (path) {
      var svg = path.ownerSVGElement, knit = svg.wool;
      var top = (knit ? knit.canvas : svg).getBoundingClientRect().top;
      // finished by 40% up the screen, or at the page's end if it cannot get that high
      var highest = top - (document.documentElement.scrollHeight - h - scrollY);
      var end = Math.max(h * 0.4, highest);
      var k = calm || top <= end ? 1 : Math.max(0, Math.min(1, (h * 0.9 - top) / Math.max(1, h * 0.9 - end)));
      path.style.strokeDasharray = '1 1';
      path.style.strokeDashoffset = 1 - k;
      path.style.visibility = k ? 'visible' : 'hidden';
      if (!knit) return;
      var frame = Math.ceil(k * 36) - 1;
      if (frame === knit.shown) return;
      knit.shown = frame;
      var pen = knit.canvas.getContext('2d');
      pen.clearRect(0, 0, knit.canvas.width, knit.canvas.height);
      if (frame >= 0) pen.drawImage(knit.images[frame], 0, 0);
    });
    if (trail) {
      var r = trail.getBoundingClientRect(), reach = h * 0.7;
      trail.style.setProperty('--grow', calm ? 1 : Math.max(0, Math.min(1, (reach - r.top) / r.height)));
      dots.forEach(function (li) {
        li.classList.toggle('passed', calm || li.getBoundingClientRect().top + 20 < reach);
      });
      trail.classList.add('live');
    }
  }
  // The notes and the envelope swap to rendered wool (tools/shapes.py) once their frames are in.
  var lean = calm || (navigator.connection && navigator.connection.saveData);
  function wool(svg) {
    var name = svg.classList.contains('note') ? 'note' : 'mail', images = [], left = 36;
    var done = function () {
      if (--left || !images.every(function (img) { return img.naturalWidth > 0; })) return;
      var canvas = document.createElement('canvas');
      canvas.className = 'doodle wool ' + name;
      canvas.setAttribute('aria-hidden', 'true');
      canvas.width = images[0].naturalWidth;
      canvas.height = images[0].naturalHeight;
      svg.parentNode.insertBefore(canvas, svg);
      svg.style.display = 'none';
      svg.wool = { canvas: canvas, images: images, shown: -1 };
      follow();
    };
    for (var i = 0; i < 36; i++) {
      var img = new Image();
      img.onload = img.onerror = done;
      img.src = 'assets/shapes/' + name + '/' + ('00' + i).slice(-3) + '.webp';
      images.push(img);
    }
  }
  if (!lean && 'IntersectionObserver' in window) {
    var soon = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        soon.unobserve(e.target);
        wool(e.target);
      });
    }, { rootMargin: '100% 0px' });
    drawings.forEach(function (path) { soon.observe(path.ownerSVGElement); });
  }
  var pending = false;
  addEventListener('scroll', function () {
    if (pending) return;
    pending = true;
    requestAnimationFrame(function () { pending = false; follow(); });
  }, { passive: true });
  addEventListener('resize', follow);
  $$('details').forEach(function (d) { d.addEventListener('toggle', follow); });
  buttons.forEach(function (b) { b.addEventListener('click', follow); });
  follow();

  /* Scroll scene: a knotted line comes undone as the page scrolls, left end first. */
  var scene = $('.thread');
  var canvas = $('.thread-line');
  if (!scene || !canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var steps = $$('.thread-steps li'), note = $('.thread-note');
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var smooth = function (t) { return t * t * (3 - 2 * t); };
  // Pin only where motion is welcome and there is room for it; otherwise the steps are a plain list.
  var pinned = !calm && matchMedia('(min-height: 34rem)').matches;
  scene.classList.toggle('pinned', pinned);

  var w = 0, h = 0, last = -1, current = -1;

  // Rendered wool frames (tools/thread.py). The drawn line stands in until they have loaded.
  var COUNT = 72, sets = {}, frames = null, wanted = '';
  var saveData = navigator.connection && navigator.connection.saveData;
  function loadFrames() {
    var cut = w / h < 1.9 ? 'tall' : 'wide';
    if (!pinned || saveData || !near) return;
    wanted = cut;
    if (sets[cut]) { frames = sets[cut].ready ? sets[cut] : null; return; }
    var set = sets[cut] = [];
    var left = COUNT;
    var done = function () {
      if (--left) return;
      set.ready = set.every(function (img) { return img.naturalWidth > 0; });
      if (set.ready && wanted === cut) { frames = set; last = -1; update(); }
    };
    frames = null;
    for (var i = 0; i < COUNT; i++) {
      var img = new Image();
      img.onload = img.onerror = done;
      img.src = 'assets/thread/' + cut + '/' + ('00' + i).slice(-3) + '.webp';
      set.push(img);
    }
  }

  function paint(q) {
    if (!frames || !pinned) { draw(q); return; }
    var img = frames[Math.round(q * (COUNT - 1))];
    var scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    var iw = img.naturalWidth * scale, ih = img.naturalHeight * scale;
    var left = (w - iw) / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, left, (h - ih) / 2, iw, ih);
    // let the strand fade out at both ends instead of stopping at the picture's edge
    var fade = ctx.createLinearGradient(left, 0, left + iw, 0);
    fade.addColorStop(0, '#000');
    fade.addColorStop(0.07, 'rgba(0,0,0,0)');
    fade.addColorStop(0.93, 'rgba(0,0,0,0)');
    fade.addColorStop(1, '#000');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = fade;
    ctx.fillRect(left, 0, iw, h);
    ctx.globalCompositeOperation = 'source-over';
  }
  function draw(q) {
    var N = 900, TAU = Math.PI * 2;
    var rx = Math.min(w * 0.42, h * 0.9), ry = h * 0.42;
    ctx.clearRect(0, 0, w, h);
    ctx.beginPath();
    for (var i = 0; i <= N; i++) {
      var s = i / N;
      var k = smooth(clamp((q - s * 0.45) / 0.55));
      var kx = w / 2 + rx * (0.68 * Math.sin(TAU * 5 * s) + 0.32 * Math.sin(TAU * 11 * s + 1));
      var ky = h / 2 + ry * (0.66 * Math.cos(TAU * 7 * s) + 0.34 * Math.sin(TAU * 13 * s));
      var cx = s * w;
      var cy = h / 2 + Math.sin(s * TAU * 2) * h * 0.09;
      var x = kx + (cx - kx) * k, y = ky + (cy - ky) * k;
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = '#e8c4d6';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  function update() {
    var r = scene.getBoundingClientRect();
    if (r.bottom < 0 || r.top > innerHeight) return;
    var p = pinned ? clamp(-r.top / Math.max(1, r.height - innerHeight)) : 1;
    var q = pinned ? clamp((p - 0.04) / 0.82) : 1;
    if (Math.abs(q - last) > 0.0005) { last = q; paint(q); }
    var step = p < 0.02 ? -1 : Math.min(2, Math.floor(p * 3));
    if (step !== current) {
      current = step;
      steps.forEach(function (li, i) {
        li.classList.toggle('on', i === step);
        li.classList.toggle('seen', i < step);
      });
    }
    if (note) note.classList.toggle('on', p > 0.84);
  }
  function size() {
    // Text comes first: if it leaves the line too little room, show the plain list instead.
    pinned = !calm && matchMedia('(min-height: 34rem)').matches;
    scene.classList.toggle('pinned', pinned);
    if (pinned && canvas.clientHeight < 110) {
      pinned = false;
      scene.classList.remove('pinned');
    }
    var dpr = Math.min(devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    last = -1;
    loadFrames();
    update();
  }
  var queued = false;
  addEventListener('scroll', function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; update(); });
  }, { passive: true });
  addEventListener('resize', size);
  // fetch the frames only once the scene is about to be reached
  var near = !('IntersectionObserver' in window);
  if (!near) {
    var watch = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      near = true;
      watch.disconnect();
      loadFrames();
      last = -1;
      update();
    }, { rootMargin: '100% 0px' });
    watch.observe(scene);
  }
  buttons.forEach(function (b) { b.addEventListener('click', size); });
  size();
})();
