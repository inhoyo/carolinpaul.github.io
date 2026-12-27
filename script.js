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

  /* Header: shadow once scrolled, dark while a dark section is behind it */
  var nav = $('.nav'), darkParts = $$('.thread, .contact');
  function onScroll() {
    var edge = nav.offsetHeight / 2;
    nav.classList.toggle('scrolled', scrollY > 10);
    nav.classList.toggle('dark', darkParts.some(function (el) {
      var r = el.getBoundingClientRect();
      return r.top <= edge && r.bottom > edge;
    }));
  }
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
  var themes = $('.themes'), topics = $$('.topics li');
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
    if (themes && !calm) {
      // the topic nearest the reading line is picked out
      var best = null, nearest = Infinity;
      topics.forEach(function (li) {
        var b = li.getBoundingClientRect(), gap = Math.abs((b.top + b.bottom) / 2 - h * 0.45);
        if (gap < nearest) { nearest = gap; best = li; }
      });
      topics.forEach(function (li) { li.classList.toggle('near', li === best); });
      themes.classList.add('reading');
    }
    if (trail) {
      var r = trail.getBoundingClientRect(), reach = h * 0.7;
      trail.style.setProperty('--grow', calm ? 1 : Math.max(0, Math.min(1, (reach - r.top) / r.height)));
      dots.forEach(function (li) {
        li.classList.toggle('passed', calm || li.getBoundingClientRect().top + 20 < reach);
      });
      trail.classList.add('live');
    }
  }
  // The greeting swaps to rendered wool (tools/greeting.py) once their frames are in.
  var lean = calm || (navigator.connection && navigator.connection.saveData);
  function wool(svg) {
    var images = [], left = 36;
    var done = function () {
      if (--left || !images.every(function (img) { return img.naturalWidth > 0; })) return;
      var canvas = document.createElement('canvas');
      canvas.className = 'doodle wool word';
      canvas.lang = svg.lang || svg.getAttribute('lang');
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
      img.src = 'assets/wool/' + svg.dataset.wool + '/' + ('00' + i).slice(-3) + '.webp';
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

  /* Harp: wool strings that can be pulled, strummed and heard. Sound only ever follows a press. */
  var harp = $('.harp');
  if (harp && harp.firstElementChild.getContext) (function () {
    var board = harp.firstElementChild, pen = board.getContext('2d'), yarn = new Image();
    var W = 0, H = 0, gap = 0, held = null, running = false, audio = null, master = null, primed = false, tones = [], owed = [];
    // D major pentatonic from D4: phone speakers give almost nothing below ~250 Hz
    var strings = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25].map(function (hz, i) {
      var key = document.createElement('button');
      key.type = 'button';
      key.setAttribute('aria-label', (i + 1) + ' / 7');
      harp.appendChild(key);
      var s = { hz: hz, x: 0, thick: 30 - i * 1.8, pull: 0, at: 0.5, size: 0, since: 0, key: key };
      key.addEventListener('click', function () { pluck(s, 22, 0.4, true); });
      return s;
    });
    function tone(i) {
      if (tones[i]) return tones[i];
      // plucked string (Karplus-Strong), started from softened noise so it sounds like wool, not wire
      var rate = audio.sampleRate, period = Math.round(rate / strings[i].hz - 0.5);
      var buffer = audio.createBuffer(1, Math.floor(rate * 2.6), rate), d = buffer.getChannelData(0), soft = 0;
      for (var n = 0; n < d.length; n++) {
        if (n < period) { soft += 0.5 * (Math.random() * 2 - 1 - soft); d[n] = soft; }
        else d[n] = 0.4994 * (d[n - period] + d[n - period + (n > period ? -1 : 0)]);
      }
      var peak = 0;
      for (n = 0; n < d.length; n++) peak = Math.max(peak, Math.abs(d[n]));
      for (n = 0; n < d.length; n++) d[n] *= Math.min(1, (d.length - n) / 8000) / peak;
      return (tones[i] = buffer);
    }
    // Phones only allow sound after a tap, and only if the context is made and resumed then. This is called
    // from every press on the harp; a sound asked for earlier is kept briefly and played once the context runs.
    function ready() {
      var Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return null;
      if (!audio) {
        // iPhones mute web audio while the silent switch is on, unless the page plays as media
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
        audio = new Context();
        master = audio.createDynamicsCompressor(); // keeps a strum of seven strings from distorting
        master.threshold.value = -16;
        master.knee.value = 12;
        master.ratio.value = 6;
        master.attack.value = 0.003;
        master.release.value = 0.25;
        master.connect(audio.destination);
        audio.onstatechange = function () { if (audio.state === 'running') flush(); };
      }
      if (audio.state !== 'running') {
        var started = audio.resume();
        if (started && started.catch) started.catch(function () {});
      }
      return audio;
    }
    function unlock() {
      if (!ready() || primed) return;
      var quiet = audio.createBufferSource();
      quiet.buffer = audio.createBuffer(1, 1, 22050);
      quiet.connect(audio.destination);
      quiet.start(0);
      primed = true;
    }
    function flush() {
      var now = performance.now();
      owed.splice(0).forEach(function (o) { if (o && now - o.at < 1500) sound(o.s, o.force); });
    }
    function sound(s, force) {
      if (!ready()) return;
      var i = strings.indexOf(s);
      if (audio.state !== 'running') { owed[i] = { s: s, force: force, at: performance.now() }; return; }
      var source = audio.createBufferSource(), volume = audio.createGain();
      source.buffer = tone(i);
      volume.gain.value = 0.4 + 0.4 * Math.min(1, force / 30);
      source.connect(volume);
      volume.connect(master);
      source.start();
    }
    function pluck(s, size, at, loud) {
      s.pull = 0;
      s.size = calm ? 0 : size;
      s.at = Math.max(0.08, Math.min(0.92, at));
      s.since = performance.now();
      if (loud) sound(s, Math.abs(size));
      wake();
    }
    // sideways offset of the string at height u (0 top, 1 bottom)
    function offset(s, u, now) {
      if (s.pull) return s.pull * (u < s.at ? u / s.at : (1 - u) / (1 - s.at));
      var t = (now - s.since) / 1000, sum = 0;
      for (var n = 1; n < 4; n++) sum += Math.sin(n * Math.PI * s.at) / (n * n) * Math.sin(n * Math.PI * u) * Math.cos(n * 44 * t) * Math.exp(-t * (1.6 + n * 0.7));
      return s.size * sum;
    }
    function paintHarp(now) {
      var busy = false;
      pen.clearRect(0, 0, W, H);
      strings.forEach(function (s) {
        var moving = s.pull || (s.size && now - s.since < 3200);
        if (!moving) { pen.drawImage(yarn, s.x - s.thick / 2, 0, s.thick, H); return; }
        busy = busy || !s.pull;
        for (var y = 0; y < H; y += 3) {
          pen.drawImage(yarn, 0, y / H * yarn.naturalHeight, yarn.naturalWidth, 3 / H * yarn.naturalHeight,
            s.x - s.thick / 2 + offset(s, (y + 1.5) / H, now), y, s.thick, 3.4);
        }
      });
      return busy;
    }
    function loop(now) { running = paintHarp(now); if (running) requestAnimationFrame(loop); }
    function wake() { if (!running && yarn.naturalWidth) { running = true; requestAnimationFrame(loop); } }
    function sizeHarp() {
      var dpr = Math.min(devicePixelRatio || 1, 2);
      W = harp.clientWidth; H = harp.clientHeight;
      board.width = W * dpr; board.height = H * dpr;
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = W / strings.length;
      strings.forEach(function (s, i) {
        s.x = gap * (i + 0.5);
        s.key.style.left = (s.x - gap / 2 + 2) + 'px';
        s.key.style.width = (gap - 4) + 'px';
      });
      if (yarn.naturalWidth) paintHarp(performance.now());
    }
    function spot(e) { var r = harp.getBoundingClientRect(); return { x: e.clientX - r.left, u: (e.clientY - r.top) / r.height }; }
    function between(a, b) { return strings.filter(function (s) { return (a < s.x) !== (b < s.x); }); }
    var lastX = null;
    harp.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      ready();
      var p = spot(e), s = strings[Math.max(0, Math.min(strings.length - 1, Math.floor(p.x / gap)))];
      held = { string: s, at: p.u, from: p.x };
      lastX = p.x;
      if (e.pointerType === 'mouse') harp.setPointerCapture(e.pointerId);
    });
    harp.addEventListener('pointermove', function (e) {
      var p = spot(e), before = lastX;
      lastX = p.x;
      if (!held) {
        // passing over without pressing only stirs the strings, silently
        if (before !== null && e.pointerType === 'mouse') between(before, p.x).forEach(function (s) { if (!s.size || performance.now() - s.since > 500) pluck(s, 5, p.u, false); });
        return;
      }
      if (held.string) {
        var s = held.string, pull = p.x - held.from;
        if (Math.abs(pull) > gap * 0.55) {
          pluck(s, (pull > 0 ? 1 : -1) * gap * 0.55, held.at, true);
          between(s.x, p.x).forEach(function (o) { if (o !== s) pluck(o, (pull > 0 ? 1 : -1) * 24, p.u, true); });
          held.string = null;
        }
        else { s.at = Math.max(0.08, Math.min(0.92, held.at)); s.size = 0; s.pull = calm ? 0 : pull; wake(); if (running) return; paintHarp(performance.now()); }
      } else between(before, p.x).forEach(function (s) { pluck(s, (p.x > before ? 1 : -1) * 24, p.u, true); });
    });
    function letGo(e) {
      if (held && held.string) {
        var s = held.string, pull = s.pull || 0;
        if (e.type === 'pointerup') pluck(s, Math.abs(pull) < 12 ? 18 : pull, held.at, true);
        else { s.pull = 0; wake(); }
      }
      held = null;
      if (e.type !== 'pointerup' || e.pointerType !== 'mouse') lastX = null;
    }
    // taps count as the gesture that lets the page make sound, on every phone browser
    ['pointerup', 'touchend', 'click'].forEach(function (type) { harp.addEventListener(type, unlock, { passive: true }); });
    harp.addEventListener('pointerup', letGo);
    harp.addEventListener('pointercancel', letGo);
    harp.addEventListener('pointerleave', function () { if (!held) lastX = null; });
    yarn.onload = sizeHarp;
    yarn.src = 'assets/wool/string.webp';
    if ('ResizeObserver' in window) new ResizeObserver(sizeHarp).observe(harp); else addEventListener('resize', sizeHarp);
  })();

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
