// SEITO — mobile proposal behaviours. Loaded only with ?m=new until approved.
document.addEventListener('DOMContentLoaded', function () {
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  // stay in the preview while browsing
  $$('a[href^="/"]').forEach(function (a) {
    var u = new URL(a.getAttribute('href'), location.origin); u.searchParams.set('m', 'new');
    a.setAttribute('href', u.pathname + u.search + u.hash);
  });
  if (!matchMedia('(max-width: 680px)').matches) return;
  var root = document.documentElement, header = document.getElementById('site-header');

  // header slides away on the way down, returns on the way up
  var last = 0; root.classList.add('head-in');
  window.addEventListener('scroll', function () {
    var y = Math.max(0, window.scrollY);
    if (root.classList.contains('menu-open') || Math.abs(y - last) < 8) return;
    var away = y > last && y > 160;
    header.classList.toggle('is-away', away); root.classList.toggle('head-in', !away); last = y;
  }, { passive: true });

  // menu: lock the page, show sub-sections
  var btn = document.querySelector('.menu-toggle');
  btn.addEventListener('click', function () { root.classList.toggle('menu-open', btn.getAttribute('aria-expanded') === 'true'); });
  $$('.nav-item.has-mega').forEach(function (it) {
    var sub = document.createElement('div'); sub.className = 'm-sub';
    $$('.mega-list a', it).slice(1).forEach(function (a) {
      var c = document.createElement('a'); c.href = a.getAttribute('href'); c.textContent = a.querySelector('span').textContent; sub.appendChild(c);
    });
    it.appendChild(sub);
  });

  // article feed: big, then three rows; a quote after every second round; twelve at a time
  $$('[data-wall]').forEach(function (wall) {
    var home = document.body.classList.contains('home');
    var tiles = $$('.tile', wall).filter(function (t) { return !t.classList.contains('qtile'); });
    var tpl = wall.querySelector('template[data-quotes]'), qs = tpl ? Array.prototype.slice.call(tpl.content.children) : [];
    var frag = document.createDocumentFragment(), shown = home ? 8 : 12, all = [];
    var near = function (h, i) { return tiles.slice(Math.max(0, i - 6), i + 7).some(function (t) { return t.getAttribute('href') === h; }); };
    tiles.forEach(function (t, i) {
      var big = home ? i % 4 === 3 : i % 4 === 0;
      t.classList.add(big ? 'is-big' : 'is-row');
      if (!big) { var im = t.querySelector('img'); if (im && t.dataset.thumb) im.src = t.dataset.thumb; }
      t._n = i; frag.appendChild(t); all.push(t);
      if (!home && i % 8 === 7 || home && i === 3) {
        var k = qs.findIndex(function (q) { return !near(q.getAttribute('href'), i); });
        if (k < 0) k = home ? 0 : -1;
        if (k >= 0) { var q = qs.splice(k, 1)[0].cloneNode(true); q._n = i; frag.appendChild(q); all.push(q); }
      }
    });
    wall.innerHTML = ''; wall.appendChild(frag); wall.classList.add('is-built');
    var paint = function () { all.forEach(function (t) { t.hidden = t._n >= shown; }); };
    paint();
    if (home) {
      var a = document.createElement('a'); a.className = 'm-more'; a.href = '/articles/?m=new'; a.textContent = '看全部文章'; wall.appendChild(a);
    } else if (tiles.length > shown) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'm-more'; b.textContent = '載入更多';
      b.addEventListener('click', function () { shown += 12; paint(); if (shown >= tiles.length) b.remove(); });
      wall.appendChild(b);
    }
  });

  // rows that swipe
  if (document.body.classList.contains('home')) $$('.home-section .grid-2, .home-section .reel-grid, .archive-band .grid-4').forEach(function (g) { g.classList.add('m-swipe'); });
  $$('.read-next .grid').forEach(function (g) { g.classList.add('m-swipe'); });
  var on = document.querySelector('.filter.is-active');
  if (on) on.parentNode.scrollLeft = on.offsetLeft - 20;

  // article pictures
  $$('.article-body .split').forEach(function (s) { if (s.querySelector('.split-text > .qa-head')) s.classList.add('has-q'); });
  var media = function (el) { return el.matches('img, video') ? el : el.querySelector('img, video'); };
  var ratio = function (m) { return m.tagName === 'VIDEO' ? m.videoWidth / m.videoHeight : m.naturalWidth / m.naturalHeight; };
  var ready = function (row, fn) {
    var ms = $$('img, video', row), run = function () { var r = ms.map(ratio); if (r.every(function (x) { return x > 0; })) fn(r); };
    ms.forEach(function (m) { m.loading = 'eager'; m.addEventListener(m.tagName === 'VIDEO' ? 'loadedmetadata' : 'load', run); }); run();
  };
  $$('.article-body .m-pair').forEach(function (row) {
    ready(row, function (r) {
      var wide = r[0] + r[1] > 2.1; row.classList.toggle('is-wide', wide);
      if (!wide) Array.prototype.forEach.call(row.children, function (c, i) { if (r[i]) c.style.flex = r[i] + ' 1 0'; });
    });
  });
  $$('.article-body .m-trio').forEach(function (row) {
    var items = Array.prototype.filter.call(row.children, function (c) { return c.matches('img, video, figure.cell'); });
    var bar = document.createElement('div'); bar.className = 'm-count'; bar.setAttribute('aria-hidden', 'true');
    bar.innerHTML = '<i><b></b></i><span></span>'; row.after(bar);
    var step = function () {
      var max = row.scrollWidth - row.clientWidth, p = max > 0 ? row.scrollLeft / max : 0, w = 100 / items.length;
      bar.querySelector('b').style.cssText = 'width:' + w + '%;left:' + p * (100 - w) + '%';
      bar.querySelector('span').textContent = Math.min(items.length, Math.round(p * (items.length - 1)) + 1) + ' / ' + items.length;
    };
    row.addEventListener('scroll', step, { passive: true }); step();
    ready(row, function (r) {
      // one shared height, every picture whole: the widest fills 82% of the screen
      var W = window.innerWidth, h = Math.min(W * .82 / Math.max.apply(null, r), W * 1.12);
      items.forEach(function (c, i) { var m = media(c); m.style.height = h + 'px'; m.style.width = r[i] * h + 'px'; if (c !== m) c.style.width = r[i] * h + 'px'; });
      step();
    });
  });

  // drag with a mouse (desktop preview)
  $$('.m-swipe, .m-trio, .filter-bar').forEach(function (el) {
    var x = null, s = 0, moved = false;
    el.addEventListener('mousedown', function (e) { x = e.clientX; s = el.scrollLeft; moved = false; e.preventDefault(); });
    window.addEventListener('mousemove', function (e) { if (x === null) return; if (Math.abs(e.clientX - x) > 4) { moved = true; el.style.scrollSnapType = 'none'; } el.scrollLeft = s - (e.clientX - x); });
    window.addEventListener('mouseup', function () { if (x !== null) { x = null; el.style.scrollSnapType = ''; } });
    el.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  });
});
