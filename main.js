/* Aarav Pachouri — CV. Hand-written scroll engine, no libraries. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;
  var clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };

  /* ---------- statement: split into words for the load stagger ---------- */
  var statement = document.getElementById('statement');
  if (statement && !reduce) {
    var words = statement.textContent.trim().split(/\s+/);
    statement.innerHTML = words.map(function (w, i) {
      return '<span class="word" style="transition-delay:' + (520 + i * 34) + 'ms">' + w + '</span>';
    }).join(' ');
  }

  /* ---------- loading state ---------- */
  var loader = document.querySelector('.loader');
  var count = document.querySelector('.loader-count');
  var bar = document.querySelector('.loader-bar i');

  function ready() {
    if (loader) loader.classList.add('done');
    body.classList.remove('loading');
    body.classList.add('ready');
    setTimeout(function () { if (loader && loader.parentNode) loader.parentNode.removeChild(loader); }, 1400);
    layoutWork();
  }

  if (reduce || !loader) {
    if (loader) loader.style.display = 'none';
    body.classList.remove('loading');
    body.classList.add('ready');
  } else {
    var start = performance.now(), dur = 760;
    (function tick(now) {
      var t = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      if (bar) bar.style.transform = 'scaleX(' + eased.toFixed(3) + ')';
      if (count) count.textContent = String(Math.round(eased * 100)).padStart(3, '0');
      if (t < 1) requestAnimationFrame(tick);
      else setTimeout(ready, 120);
    })(start);
  }

  /* ---------- scroll reveals ---------- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target;
        var i = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.setProperty('--d', Math.min(i, 6) * 60 + 'ms');
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.1 });
    reveals.forEach(function (el) { io.observe(el); });
  }

  /* ---------- entries open and close ---------- */
  document.querySelectorAll('.entry-head').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var entry = btn.closest('.entry');
      var open = entry.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* ---------- the pinned horizontal run of projects ---------- */
  var work = document.getElementById('work');
  var track = document.getElementById('track');
  var trackbar = document.getElementById('trackbar');
  var hint = document.getElementById('hint');
  var maxShift = 0;
  var countEl = document.getElementById('count');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
  var order = cards.map(function (c) { return c.dataset.project; });
  var pad = function (n) { return String(n).padStart(2, '0'); };
  function setCount(p) {
    if (!countEl || !order.length) return;
    var i = Math.round(p * (order.length - 1)) + 1;
    countEl.textContent = pad(i) + ' / ' + pad(order.length);
  }

  function layoutWork() {
    if (!work || !track) return;
    if (window.innerWidth <= 980) {
      work.style.height = '';
      track.style.transform = '';
      maxShift = 0;
      return;
    }
    var wrap = track.parentElement;
    maxShift = Math.max(0, track.scrollWidth - wrap.clientWidth);
    work.style.height = (window.innerHeight + maxShift) + 'px';
  }
  window.addEventListener('resize', function () { layoutWork(); onScroll(); });
  window.addEventListener('load', layoutWork);

  /* ---------- drawer ---------- */
  var drawer = document.getElementById('drawer');
  var scrim = document.getElementById('scrim');
  var closeBtn = document.getElementById('drawer-close');
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  var lastFocus = null;
  var current = 0;
  var drawerCount = document.getElementById('drawer-count');

  function openDrawer(key) {
    var panel = panels.filter(function (p) { return p.dataset.panel === key; })[0];
    if (!panel) return;
    current = Math.max(0, order.indexOf(key));
    if (drawerCount) drawerCount.textContent = pad(current + 1) + ' / ' + pad(order.length);
    panels.forEach(function (p) { p.classList.toggle('active', p === panel); });
    drawer.classList.add('open');
    scrim.classList.add('on');
    drawer.setAttribute('aria-hidden', 'false');
    body.classList.add('drawer-open');
    lastFocus = document.activeElement;
    var scroller = drawer.querySelector('.drawer-scroll');
    if (scroller) scroller.scrollTop = 0;
    setTimeout(function () { if (closeBtn) closeBtn.focus(); }, 260);
  }

  function closeDrawer() {
    drawer.classList.remove('open');
    scrim.classList.remove('on');
    drawer.setAttribute('aria-hidden', 'true');
    body.classList.remove('drawer-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('click', function () { openDrawer(card.dataset.project); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDrawer(card.dataset.project); }
    });
  });
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);
  var prevBtn = document.getElementById('prev');
  var nextBtn = document.getElementById('next');
  if (prevBtn) prevBtn.addEventListener('click', function () {
    openDrawer(order[(current - 1 + order.length) % order.length]);
  });
  if (nextBtn) nextBtn.addEventListener('click', function () {
    openDrawer(order[(current + 1) % order.length]);
  });
  document.addEventListener('keydown', function (e) {
    if (!drawer.classList.contains('open')) return;
    if (e.key === 'ArrowRight' && nextBtn) { e.preventDefault(); nextBtn.click(); }
    if (e.key === 'ArrowLeft' && prevBtn) { e.preventDefault(); prevBtn.click(); }
  });
  if (track) track.addEventListener('scroll', function () {
    if (window.innerWidth <= 980) onScroll();
  }, { passive: true });
  if (scrim) scrim.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  /* ---------- scroll driven ---------- */
  var progress = document.querySelector('.progress i');
  var nums = Array.prototype.slice.call(document.querySelectorAll('.sec-num'));
  var blocks = Array.prototype.slice.call(document.querySelectorAll('.block'));
  var mini = document.querySelector('.mini');
  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleY(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
    if (mini) mini.classList.toggle('on', y > 240);

    /* horizontal run */
    if (work && track && window.innerWidth > 980 && maxShift > 0) {
      var r = work.getBoundingClientRect();
      var total = work.offsetHeight - window.innerHeight;
      var p = clamp(-r.top / (total || 1), 0, 1);
      track.style.transform = 'translate3d(' + (-p * maxShift).toFixed(1) + 'px,0,0)';
      if (track.parentElement) track.parentElement.classList.toggle('scrolled', p > 0.02);
      if (trackbar) trackbar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (hint) hint.textContent = p < 0.985 ? 'Scroll →' : 'Tap a project';
      setCount(p);
    } else if (track && window.innerWidth <= 980) {
      var sp = track.scrollWidth - track.clientWidth;
      var p2 = sp > 0 ? clamp(track.scrollLeft / sp, 0, 1) : 0;
      if (trackbar) trackbar.style.transform = 'scaleX(' + p2.toFixed(4) + ')';
      if (hint) hint.textContent = p2 < 0.985 ? 'Swipe →' : 'Tap a project';
      setCount(p2);
    }

    blocks.forEach(function (b) {
      var num = b.querySelector('.sec-num');
      if (num) num.classList.toggle('passed', b.getBoundingClientRect().top < window.innerHeight * 0.34);
    });

    if (!reduce) {
      nums.forEach(function (n) {
        var rr = n.getBoundingClientRect();
        var off = (rr.top + rr.height / 2 - window.innerHeight / 2) * -0.05;
        n.style.transform = 'translateY(' + clamp(off, -12, 12).toFixed(1) + 'px)';
      });
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });

  /* ---------- section nav ---------- */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  var sections = tocLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        tocLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-42% 0px -50% 0px' });
    sections.forEach(function (s) { spy.observe(s); });
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      var id = a.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      ev.preventDefault();
      var go = function () {
        var top = target.getBoundingClientRect().top + window.pageYOffset - 8;
        var de = document.documentElement;
        var prev = de.style.scrollBehavior;
        de.style.scrollBehavior = 'auto';
        window.scrollTo(0, top);
        de.style.scrollBehavior = prev;
      };
      if (document.startViewTransition && !reduce) document.startViewTransition(go);
      else go();
      history.replaceState(null, '', id);
    });
  });

  /* ---------- cursor ---------- */
  var cursor = document.querySelector('.cursor');
  var cursorLabel = cursor ? cursor.querySelector('.cursor-label') : null;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (cursor && fine && !reduce) {
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2, tx = cx, ty = cy, seen = false;
    window.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!seen) { seen = true; cx = tx; cy = ty; body.classList.add('cursor-ready'); }
    }, { passive: true });
    (function loop() {
      cx += (tx - cx) * 0.16; cy += (ty - cy) * 0.16;
      cursor.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
      requestAnimationFrame(loop);
    })();
    var setLabel = function (el, label) {
      el.addEventListener('mouseenter', function () {
        if (cursorLabel && label) cursorLabel.textContent = label;
        cursor.classList.add('hot');
      });
      el.addEventListener('mouseleave', function () { cursor.classList.remove('hot'); });
    };
    document.querySelectorAll('.card').forEach(function (el) { setLabel(el, 'read'); });
    document.querySelectorAll('.toc a, .mini-nav a').forEach(function (el) { setLabel(el, 'jump'); });
    document.querySelectorAll('.entry-head').forEach(function (el) { setLabel(el, 'open'); });
    document.querySelectorAll('.drawer-close').forEach(function (el) { setLabel(el, 'close'); });
    document.querySelectorAll('a[href^="http"], a[href^="mailto"]').forEach(function (el) { setLabel(el, 'go'); });
    document.addEventListener('mouseleave', function () { body.classList.remove('cursor-ready'); });
    document.addEventListener('mouseenter', function () { if (seen) body.classList.add('cursor-ready'); });
  }

  /* ---------- clock ---------- */
  var clock = document.getElementById('clock');
  if (clock) {
    var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
    var setClock = function () { clock.textContent = fmt.format(new Date()); };
    setClock();
    setInterval(setClock, 20000);
  }

  layoutWork();
  onScroll();
})();
