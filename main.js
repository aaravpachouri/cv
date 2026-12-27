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
      return '<span class="word" style="transition-delay:' + (660 + i * 46) + 'ms">' + w + '</span>';
    }).join(' ');
  }

  /* ---------- the opening: a title card, a beat of stillness, then the cut ----------
     The card types up, holds, then lifts in one movement. Nothing scrolls
     while it is up. Under reduced motion there is no card at all. */
  var card = document.getElementById('titlecard');

  function startPage() {
    body.classList.remove('loading');
    body.classList.add('ready');
    layoutWork();
    onScroll();
  }

  function dropCard() {
    if (card && card.parentNode) card.parentNode.removeChild(card);
  }

  if (reduce || !card) {
    dropCard();
    /* let the rest of this file initialise before the first paint is driven */
    setTimeout(startPage, 0);
  } else {
    var beat = window.innerWidth <= 980 ? 1700 : 1950;
    requestAnimationFrame(function () { card.classList.add('play'); });
    setTimeout(function () {
      card.classList.add('lift');
      startPage();
      setTimeout(dropCard, 1200);
    }, beat);
  }

  /* ---------- headings enter word by word, like a title sequence ---------- */
  var headWords = Array.prototype.slice.call(document.querySelectorAll('.sec-head h2, .work-head h2'));
  if (!reduce) {
    headWords.forEach(function (h) {
      var words = h.textContent.trim().split(/\s+/);
      h.innerHTML = words.map(function (w, i) {
        return '<span class="tw" style="--i:' + i + '"><i>' + w + '</i></span>';
      }).join(' ');
    });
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
        if (!el.style.getPropertyValue('--d')) {
          var i = el.parentElement ? Array.prototype.indexOf.call(el.parentElement.children, el) : 0;
          el.style.setProperty('--d', Math.min(i, 6) * 60 + 'ms');
        }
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

  var relX = [], cardW = [], lastQ = [], lead = 0, tail = 0;

  function layoutCards() {
    if (!cards.length) return;
    var base = cards[0].offsetLeft;
    relX = cards.map(function (c) { return c.offsetLeft - base; });
    cardW = cards.map(function (c) { return c.offsetWidth; });
  }

  /* cards slide up and fade in as they reach the run, one CSS var each */
  function assemble(shift, wrapW) {
    if (reduce || !cards.length || !wrapW || window.innerWidth <= 980) return;
    for (var i = 0; i < cards.length; i++) {
      var x = relX[i] - shift;
      var q = clamp((wrapW - x) / (wrapW * 0.34), 0, 1);
      q = q * q * (3 - 2 * q);
      if (lastQ[i] === undefined || Math.abs(q - lastQ[i]) > 0.02) {
        cards[i].style.setProperty('--q', q.toFixed(2));
        lastQ[i] = q;
      }
    }
  }

  /* on a phone the cards are stacked and read, not tapped */
  function cardMode() {
    var phone = window.innerWidth <= 980;
    cards.forEach(function (c) {
      if (phone) {
        c.removeAttribute('tabindex'); c.removeAttribute('role'); c.removeAttribute('aria-label');
      } else {
        var n = c.querySelector('.card-name');
        c.setAttribute('tabindex', '0'); c.setAttribute('role', 'button');
        c.setAttribute('aria-label', 'Open ' + (n ? n.textContent : ''));
      }
    });
  }

  function layoutWork() {
    if (!work || !track) return;
    layoutCards();
    cardMode();
    if (window.innerWidth <= 980) {
      work.style.height = '';
      track.style.transform = '';
      maxShift = 0;
      return;
    }
    var wrap = track.parentElement;
    maxShift = Math.max(0, track.scrollWidth - wrap.clientWidth);
    /* a rest before the camera tracks, and a rest after it stops */
    lead = Math.round(window.innerHeight * 0.42);
    tail = Math.round(window.innerHeight * 0.26);
    work.style.height = (window.innerHeight + maxShift + lead + tail) + 'px';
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

  var swapToken = 0;

  function setPanel(panel) {
    panels.forEach(function (p) {
      p.classList.remove('leaving');
      p.classList.toggle('active', p === panel);
    });
  }

  function countTo(from, to) {
    if (!drawerCount) return;
    var total = ' / ' + pad(order.length);
    if (reduce || from === to) { drawerCount.textContent = pad(to) + total; return; }
    var t0 = performance.now(), dur = 280;
    (function step(now) {
      var t = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - t, 3);
      drawerCount.textContent = pad(Math.round(from + (to - from) * e)) + total;
      if (t < 1) requestAnimationFrame(step);
    })(t0);
  }

  function openDrawer(key) {
    var panel = panels.filter(function (p) { return p.dataset.panel === key; })[0];
    if (!panel) return;
    /* the detail lives in the card; the drawer renders a copy of it */
    var card = document.querySelector('.card[data-project="' + key + '"]');
    var slot = panel.querySelector('.panel-detail');
    var detail = card ? card.querySelector('.card-detail') : null;
    if (slot && detail) slot.innerHTML = detail.innerHTML;
    var wasOpen = drawer.classList.contains('open');
    var from = current + 1;
    current = Math.max(0, order.indexOf(key));

    var token = ++swapToken;
    var active = panels.filter(function (p) { return p.classList.contains('active'); })[0];
    if (wasOpen && !reduce && active && active !== panel) {
      active.classList.add('leaving');
      setTimeout(function () {
        if (token !== swapToken) return;
        countTo(from, current + 1);
        setPanel(panel);
      }, 170);
    } else {
      countTo(from, current + 1);
      setPanel(panel);
    }
    body.setAttribute('data-project', key);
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
    body.removeAttribute('data-project');
    body.classList.remove('drawer-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  document.querySelectorAll('.card').forEach(function (card) {
    card.addEventListener('click', function () {
      if (window.innerWidth <= 980) return;
      openDrawer(card.dataset.project);
    });
    card.addEventListener('keydown', function (e) {
      if (window.innerWidth <= 980) return;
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
  var frameEl = document.querySelector('.frame');
  var railTop = document.querySelector('.rail-top');
  var nums = Array.prototype.slice.call(document.querySelectorAll('.sec-num'));
  var blocks = Array.prototype.slice.call(document.querySelectorAll('.block'));
  var ticking = false;

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) {
      var pr = h > 0 ? Math.min(1, y / h) : 0;
      progress.style.transform = window.innerWidth <= 980 ? 'scaleX(' + pr.toFixed(4) + ')' : 'scaleY(' + pr + ')';
    }

    /* horizontal run */
    if (work && track && window.innerWidth > 980 && maxShift > 0) {
      var r = work.getBoundingClientRect();
      var p = clamp((-r.top - lead) / (maxShift || 1), 0, 1);
      track.style.transform = 'translate3d(' + (-p * maxShift).toFixed(1) + 'px,0,0)';
      if (track.parentElement) track.parentElement.classList.toggle('scrolled', p > 0.02);
      if (trackbar) trackbar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      if (hint) hint.textContent = p < 0.985 ? 'Scroll →' : 'Tap a project';
      assemble(p * maxShift, track.parentElement.clientWidth);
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

    /* the letterbox frames the opening only; past the hero the frame opens */
    if (frameEl) frameEl.classList.toggle('away', y > window.innerHeight * 0.52);

    /* the identity column drifts up as the shot moves, then settles */
    if (!reduce && railTop && window.innerWidth > 980) {
      var drift = Math.min(y * 0.014, 40);
      railTop.style.transform = 'translate3d(0,' + (-drift).toFixed(1) + 'px,0)';
    }

    if (!reduce && window.innerWidth > 980) {
      nums.forEach(function (n) {
        var rr = n.getBoundingClientRect();
        var off = (rr.top + rr.height / 2 - window.innerHeight / 2) * -0.06;
        n.style.transform = 'translateY(' + clamp(off, -10, 10).toFixed(1) + 'px)';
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
    document.querySelectorAll('.toc a').forEach(function (el) { setLabel(el, 'jump'); });
    document.querySelectorAll('.entry-head').forEach(function (el) { setLabel(el, 'open'); });
    document.querySelectorAll('.drawer-close').forEach(function (el) { setLabel(el, 'close'); });
    document.querySelectorAll('a[href^="http"], a[href^="mailto"]').forEach(function (el) { setLabel(el, 'go'); });
    document.addEventListener('mouseleave', function () { body.classList.remove('cursor-ready'); });
    document.addEventListener('mouseenter', function () { if (seen) body.classList.add('cursor-ready'); });
  }

  /* ---------- hero tracks the pointer, only while the mouse moves ---------- */
  var heroName = document.querySelector('.name');
  var heroTag = document.querySelector('.tag');
  var heroStatement = document.querySelector('.statement');
  var heroRule = document.querySelector('.name-rule');
  if (heroName && !reduce) {
    var hx = 0, hy = 0, sx = 0, sy = 0, hRunning = false;
    var paintHero = function () {
      sx += (hx - sx) * 0.08; sy += (hy - sy) * 0.08;
      heroName.style.transform = 'translate3d(' + (sx * 7).toFixed(2) + 'px,' + (sy * 5).toFixed(2) + 'px,0)';
      if (heroTag) heroTag.style.transform = 'translate3d(' + (sx * 3).toFixed(2) + 'px,' + (sy * 2).toFixed(2) + 'px,0)';
      if (heroStatement) heroStatement.style.transform = 'translate3d(' + (sx * -5).toFixed(2) + 'px,' + (sy * -3).toFixed(2) + 'px,0)';
      if (heroRule) heroRule.style.transform = 'translate3d(' + (sx * -3).toFixed(2) + 'px,' + (sy * -2).toFixed(2) + 'px,0)';
      if (Math.abs(hx - sx) > 0.002 || Math.abs(hy - sy) > 0.002) requestAnimationFrame(paintHero);
      else hRunning = false;
    };
    window.addEventListener('pointermove', function (e) {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      if (body.classList.contains('drawer-open')) return;
      hx = (e.clientX / window.innerWidth - 0.5) * 2;
      hy = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!hRunning) { hRunning = true; requestAnimationFrame(paintHero); }
    }, { passive: true });
  }

  /* ---------- clock ---------- */
  var clock = document.getElementById('clock');
  if (clock) {
    var fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
    var setClock = function () { clock.textContent = fmt.format(new Date()); };
    setClock();
    setInterval(setClock, 20000);
  }

  /* on a phone the one entry in "Outside the repos" reads open, like the projects */
  if (window.innerWidth <= 980) {
    document.querySelectorAll('.entry').forEach(function (e) {
      e.classList.add('open');
      var b = e.querySelector('.entry-head');
      if (b) b.setAttribute('aria-expanded', 'true');
    });
  }

  layoutWork();
  onScroll();
})();
