(function () {
  // Header shrinks after scrolling
  var header = document.getElementById('site-header');
  // 量出 header 展開時的高度，給頁面頂部留同樣的空間
  var measure = function () {
    if (!header) return;
    var c = header.classList.contains('is-compact');
    var nav = document.getElementById('site-nav');
    var open = nav && nav.classList.contains('is-open');
    header.classList.add('no-anim');
    if (c) header.classList.remove('is-compact');
    if (open) nav.classList.remove('is-open');
    document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
    if (c) header.classList.add('is-compact');
    if (open) nav.classList.add('is-open');
    void header.offsetHeight;
    header.classList.remove('no-anim');
  };
  var onScroll = function () {
    if (!header) return;
    var y = window.scrollY, c = header.classList.contains('is-compact');
    if (!c && y > 120) header.classList.add('is-compact');
    else if (c && y < 30) header.classList.remove('is-compact');
  };
  measure();
  window.addEventListener('resize', measure);
  window.addEventListener('load', measure);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile menu
  var toggle = document.querySelector('.menu-toggle');
  var nav = document.getElementById('site-nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.textContent = open ? 'Close' : 'Menu';
    });
  }

  // Mark current section in nav
  var path = location.pathname;
  document.querySelectorAll('.site-nav > a, .site-nav .nav-item > a').forEach(function (a) {
    var href = a.getAttribute('href');
    if (href && href !== '/' && path.indexOf(href.replace(/index\.html$/, '')) !== -1) {
      a.setAttribute('aria-current', 'page');
    }
  });

  // Category filter (Stories page)
  var filters = document.querySelectorAll('.filter');
  if (filters.length) {
    filters.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var f = btn.getAttribute('data-filter');
        filters.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
        document.querySelectorAll('.filter-item').forEach(function (item) {
          item.hidden = !(f === 'all' || item.getAttribute('data-category') === f);
        });
      });
    });
  }

  // Gallery sliders
  document.querySelectorAll('.slider').forEach(function (sl) {
    var track = sl.querySelector('.slider-track');
    var step = function (dir) {
      var slide = track.querySelector('.slide');
      var w = slide ? slide.getBoundingClientRect().width + 16 : 300;
      track.scrollBy({ left: dir * w, behavior: 'smooth' });
    };
    sl.querySelector('.slider-prev').addEventListener('click', function () { step(-1); });
    sl.querySelector('.slider-next').addEventListener('click', function () { step(1); });
  });

  // Fade cards in as they scroll into view
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.card, .merch-gallery figure').forEach(function (el) {
      el.classList.add('reveal'); io.observe(el);
    });
  }

  // Lightbox for article and merch images
  var box = document.getElementById('lightbox');
  if (!box) return;
  var boxImg = box.querySelector('img');
  var count = box.querySelector('.lightbox-count');
  var list = [], idx = 0, lastFocus = null;
  function show(i) {
    idx = (i + list.length) % list.length;
    boxImg.src = list[idx].currentSrc || list[idx].src;
    boxImg.alt = list[idx].alt || '';
    count.textContent = (idx + 1) + ' / ' + list.length;
  }
  function open(imgs, i) {
    list = imgs; lastFocus = document.activeElement;
    box.hidden = false; document.body.style.overflow = 'hidden';
    show(i); box.querySelector('.lightbox-close').focus();
  }
  function close() {
    box.hidden = true; document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  document.querySelectorAll('.js-gallery').forEach(function (g) {
    var imgs = Array.prototype.slice.call(g.querySelectorAll('img'));
    imgs.forEach(function (img, i) {
      img.addEventListener('click', function () { open(imgs, i); });
    });
  });
  box.querySelector('.lightbox-close').addEventListener('click', close);
  box.querySelector('.lightbox-prev').addEventListener('click', function () { show(idx - 1); });
  box.querySelector('.lightbox-next').addEventListener('click', function () { show(idx + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  box.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(idx - 1);
    if (e.key === 'ArrowRight') show(idx + 1);
  });
  // swipe on touch screens
  var sx = null;
  box.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (sx === null) return;
    var dx = e.changedTouches[0].clientX - sx;
    if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1));
    sx = null;
  });

})();

// Reels：滑鼠移上去（桌機）或捲到畫面中（手機）時播放幾秒靜音預覽
(function () {
  var cards = document.querySelectorAll('.reel-card');
  if (!cards.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;
  function play(card) {
    var v = card.querySelector('video'); if (!v) return;
    if (!v.src) v.src = v.dataset.src;
    var p = v.play(); if (p && p.catch) p.catch(function () {});
    card.classList.add('is-playing');
  }
  function stop(card) {
    var v = card.querySelector('video'); if (!v) return;
    v.pause(); card.classList.remove('is-playing');
  }
  var hover = window.matchMedia('(hover: hover)').matches;
  cards.forEach(function (c) {
    if (hover) {
      c.addEventListener('mouseenter', function () { play(c); });
      c.addEventListener('mouseleave', function () { stop(c); });
    }
  });
  if (!hover && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting && e.intersectionRatio > .6 ? play(e.target) : stop(e.target); });
    }, { threshold: [0, .6] });
    cards.forEach(function (c) { io.observe(c); });
  }
})();

(function () {
  // Mega menu: hover intent + group switching
  document.querySelectorAll('.nav-item.has-mega').forEach(function (item) {
    var t; var mega = item.querySelector('[data-mega]');
    var open = function () { clearTimeout(t); t = setTimeout(function () {
      document.querySelectorAll('.nav-item.has-mega.is-open').forEach(function (o) { if (o !== item) o.classList.remove('is-open'); });
      item.classList.add('is-open'); }, 90); };
    var close = function () { clearTimeout(t); t = setTimeout(function () { item.classList.remove('is-open'); reset(); }, 220); };
    var links = mega.querySelectorAll('.mega-list a'), groups = mega.querySelectorAll('.mega-group');
    var show = function (key, swap) {
      links.forEach(function (l) { l.classList.toggle('is-on', l.getAttribute('data-group') === key); });
      groups.forEach(function (g) {
        var on = g.getAttribute('data-group') === key;
        if (on && !g.classList.contains('is-on') && swap) {
          g.classList.add('is-swap'); g.querySelectorAll('.mega-card').forEach(function (c) { c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; });
        }
        g.classList.toggle('is-on', on);
      });
    };
    var reset = function () { setTimeout(function () { if (!item.classList.contains('is-open')) { groups.forEach(function (g) { g.classList.remove('is-swap'); }); show('all', false); } }, 600); };
    item.addEventListener('mouseenter', open);
    item.addEventListener('mouseleave', close);
    item.addEventListener('focusin', function () { clearTimeout(t); item.classList.add('is-open'); });
    item.addEventListener('focusout', function (e) { if (!item.contains(e.relatedTarget)) close(); });
    item.addEventListener('keydown', function (e) { if (e.key === 'Escape') { item.classList.remove('is-open'); item.querySelector('a').focus(); } });
    links.forEach(function (l) {
      var k = l.getAttribute('data-group');
      l.addEventListener('mouseenter', function () { show(k, true); });
      l.addEventListener('focus', function () { show(k, true); });
    });
  });
})();
