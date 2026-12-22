/* Aarav Pachouri — CV. Small, hand-written, no libraries. */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var body = document.body;

  /* ---------- loading state ---------- */
  var loader = document.querySelector('.loader');
  var count = document.querySelector('.loader-count');
  var bar = document.querySelector('.loader-bar i');

  function ready() {
    if (loader) loader.classList.add('done');
    body.classList.remove('loading');
    body.classList.add('ready');
    setTimeout(function () { if (loader && loader.parentNode) loader.parentNode.removeChild(loader); }, 1200);
  }

  if (reduce || !loader) {
    if (loader) { loader.style.display = 'none'; }
    body.classList.remove('loading');
    body.classList.add('ready');
  } else {
    var start = performance.now(), dur = 620;
    (function tick(now) {
      var t = Math.min(1, (now - start) / dur);
      var eased = 1 - Math.pow(1 - t, 3);
      if (bar) bar.style.transform = 'scaleX(' + eased.toFixed(3) + ')';
      if (count) count.textContent = String(Math.round(eased * 100)).padStart(3, '0');
      if (t < 1) requestAnimationFrame(tick);
      else setTimeout(ready, 90);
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
        var group = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
        el.style.setProperty('--d', Math.min(group, 6) * 55 + 'ms');
        el.classList.add('in');
        io.unobserve(el);
      });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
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

  /* ---------- scroll driven bits ---------- */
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
    blocks.forEach(function (b) {
      var num = b.querySelector('.sec-num');
      if (num) num.classList.toggle('passed', b.getBoundingClientRect().top < window.innerHeight * 0.34);
    });
    if (!reduce) {
      nums.forEach(function (n) {
        var r = n.getBoundingClientRect();
        var off = (r.top + r.height / 2 - window.innerHeight / 2) * -0.06;
        n.style.transform = 'translateY(' + Math.max(-9, Math.min(9, off)).toFixed(1) + 'px)';
      });
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- section nav ---------- */
  var tocLinks = Array.prototype.slice.call(document.querySelectorAll('.toc a'));
  var sections = tocLinks.map(function (a) { return document.querySelector(a.getAttribute('href')); }).filter(Boolean);

  if ('IntersectionObserver' in window && sections.length) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        tocLinks.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id); });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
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
      if (document.startViewTransition && !reduce) {
        document.startViewTransition(function () { go(); });
      } else {
        go();
      }
      history.replaceState(null, '', id);
    });
  });

  /* ---------- cursor ---------- */
  var cursor = document.querySelector('.cursor');
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (cursor && fine && !reduce) {
    var cx = window.innerWidth / 2, cy = window.innerHeight / 2, tx = cx, ty = cy, seen = false;
    window.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      if (!seen) { seen = true; cx = tx; cy = ty; body.classList.add('cursor-ready'); }
    }, { passive: true });
    (function loop() {
      cx += (tx - cx) * 0.18; cy += (ty - cy) * 0.18;
      cursor.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
      requestAnimationFrame(loop);
    })();
    document.querySelectorAll('a, button').forEach(function (el) {
      el.addEventListener('mouseenter', function () { cursor.classList.add('hot'); });
      el.addEventListener('mouseleave', function () { cursor.classList.remove('hot'); });
    });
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
})();
