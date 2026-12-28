// SEITO — phone behaviours (680px and narrower). Layout rules are in mobile.css.
document.addEventListener('DOMContentLoaded', function () {
  var EN = document.documentElement.lang === 'en', T = function (zh, en) { return EN ? en : zh; };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var phone = matchMedia('(max-width: 680px)'), wasPhone = phone.matches;
  // turning the phone on its side changes the layout: rebuild the page, unless a video or the share card is open
  window.addEventListener('resize', function () {
    if (phone.matches === wasPhone || document.fullscreenElement || document.querySelector('dialog[open]') || $$('video').some(function (v) { return v.webkitDisplayingFullscreen; })) return;
    if (Math.max(screen.width, screen.height) < 1000) location.reload();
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

  // Creative and Events open like an article: picture first, then the title
  $$('.project, .event').forEach(function (a) {
    var hd = a.querySelector(':scope > .article-head'), im = a.querySelector(':scope > .article-hero');
    if (hd && im) { var top = document.createElement('div'); top.className = 'article-top'; a.insertBefore(top, hd); top.appendChild(hd); top.appendChild(im); }
  });
  var bare = document.querySelector('.article-top') ? '.no-such' : '.article-head';

  // article feed: big, then three rows; a quote after every second round; twelve at a time
  $$('[data-wall]').forEach(function (wall) {
    var home = document.body.classList.contains('home');
    var tiles = $$('.tile', wall).filter(function (t) { return !t.classList.contains('qtile'); });
    var tpl = wall.querySelector('template[data-quotes]'), qs = tpl ? Array.prototype.slice.call(tpl.content.children) : [];
    var frag = document.createDocumentFragment(), shown = home ? 8 : 12, all = [];
    var near = function (h, i) { return tiles.slice(Math.max(0, i - 6), i + 7).some(function (t) { return t.getAttribute('href') === h; }); };
    tiles.forEach(function (t, i) {
      var big = wall.dataset.size ? true : home ? i % 4 === 3 : i % 4 === 0;
      t.classList.add(big ? 'is-big' : 'is-row');
      if (!big) { var im = t.querySelector('img'); if (im && t.dataset.thumb) im.src = t.dataset.thumb; }
      var pic = t.querySelector('img'); if (pic && t.dataset.r) pic.style.aspectRatio = 'auto ' + t.dataset.r;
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
      var a = document.createElement('a'); a.className = 'm-more'; a.href = T('/articles/', '/en/articles/'); a.textContent = T('看全部文章', 'All articles'); wall.appendChild(a);
    } else if (tiles.length > shown) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'm-more'; b.textContent = T('載入更多', 'Load more');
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
  $$('.article-body .m-trio, .merch-gallery').forEach(function (row) {
    var items = Array.prototype.filter.call(row.children, function (c) { return c.matches('img, video, figure'); });
    if (items.length < 2) return; row.classList.add('is-swipe');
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

  // ---- one phrase per line ----
  var svh = (function () { var d = document.createElement('div'); d.style.cssText = 'position:fixed;top:0;height:100svh;width:0;visibility:hidden'; document.body.appendChild(d); var h = d.offsetHeight || window.innerHeight; d.remove(); return h; })();
  var phrases = function () {
    var V = document.documentElement.clientWidth, col = V - 40, lay = SEITO.lay;
    $$(bare + ' h1, .merch-info h1').forEach(function (e) { lay(e, col, { max: 27, min: 22, title: 1 }); });
    $$(bare + ' .dek').forEach(function (e) { lay(e, col); });
    $$('.wall .is-big .tile-t').forEach(function (e) { lay(e, col, { max: 22, min: 19, title: 1 }); });
    $$('.wall .is-row .tile-t').forEach(function (e) { lay(e, V - 40 - 108 - 16, { max: 15.5, min: 14, title: 1 }); });
    $$('.wall .qtile blockquote').forEach(function (e) { lay(e, col, { title: 1 }); });
    $$('.m-swipe .card-title').forEach(function (e) { lay(e, e.parentNode.clientWidth || V * .74, { max: 18, min: 16, title: 1 }); });
    $$('.grid-3 .card-title, .grid-2:not(.m-swipe) .card-title').forEach(function (e) { if (!e.closest('.m-swipe')) lay(e, e.parentNode.clientWidth, { max: 18, min: 16, title: 1 }); });
    $$('.reel-title').forEach(function (e) { lay(e, e.parentNode.clientWidth, { title: 1 }); });
    $$('.article-body .lede').forEach(function (e) { SEITO.open(e, col, col, 18, 16.5); });
    $$('.article-body .qa-q').forEach(function (e) { if (!e.children.length || e._t) lay(e, col); });
    $$('.article-body .pull blockquote, .article-body .quote-img blockquote').forEach(function (e) { if (!e.children.length || e._t) lay(e, col, { title: 1 }); });
  };
  phrases();

  // ---- a picture and its title always fit on one screen; the picture is never cropped ----
  // full width when it fits, otherwise no wider than the text column
  var fit = function (im, room, min) {
    var V = document.documentElement.clientWidth, r = +im.dataset.r || ratio(im); if (!(r > 0)) return 1;
    var full = V / r <= room, w = full ? V : Math.max(min, Math.min(V - 40, (room - 16) * r));
    im.style.setProperty('width', w + 'px', 'important'); im.parentNode.classList.toggle('is-inset', !full);
    return w / V;
  };
  var span = function (els) { els = els.filter(Boolean); return els.length ? els[els.length - 1].getBoundingClientRect().bottom - els[0].getBoundingClientRect().top : 0; };
  // opening of an article and the home lead: picture + heading fill one screen, words start at the picture's left edge
  var opening = function (im, box, air) {
    var q = function (s) { return box.querySelector(s); }, k = q('.kicker'), h = q('h1'), d = q('.dek'), m = q('.article-meta');
    var V = document.documentElement.clientWidth, room = svh - 53 - air - 20, sets = [[k, h, d, m], [k, h, d], [k, h]];
    var base = box.classList.contains('lead-text') ? 20 : 0;
    var pad = function (L) { box.style.setProperty('padding-left', L - base + 'px', 'important'); SEITO.lay(h, V - L - 20, { max: 27, min: 20, title: 1, hang: 1 }); if (d) SEITO.lay(d, V - L - 20); };
    var best = function () {
      var i; for (i = 0; i < 3; i++) if (fit(im, room - span(sets[i]), V * .5) === 1) return i; // edge to edge if any version allows it
      for (i = 0; i < 3; i++) if (fit(im, room - span(sets[i]), V * .5) >= .8 || i === 2) return i;
    };
    $$('.is-next', box).forEach(function (e) { e.classList.remove('is-next'); });
    pad(20); best();
    var left = function () { return im.parentNode.classList.contains('is-inset') ? Math.max(20, (V - parseFloat(im.style.width)) / 2) : 20; };
    var L = left(); pad(L);
    var n = best(), rest = [d, m, null].slice(n === 2 ? 0 : n === 1 ? 1 : 2)[0]; if (rest && im.parentNode.classList.contains('is-inset')) rest.classList.add('is-next');
    pad(left());
  };
  var screens = function () {
    var im = document.querySelector('.article-top .article-hero img, .article-top .article-hero video');
    if (im) opening(im, document.querySelector('.article-top .article-head'), 22);
    var li = document.querySelector('.lead-story .lead-media img');
    if (li) opening(li, document.querySelector('.lead-story .lead-text'), 18);
    // feed: edge to edge, or exactly as wide as the text
    var V = document.documentElement.clientWidth, bar = document.body.classList.contains('home') ? 0 : 49;
    $$('.wall .is-big').forEach(function (t) {
      if (t.hidden) return; var i = t.querySelector('img'), r = +t.dataset.r;
      if (i) { i.dataset.r = r; fit(i, svh - bar - 14 - 16 - span([t.querySelector('.tile-cap')]), Math.min(V - 40, (svh - 100) * r)); }
    });
  };
  screens();
  $$('.article-hero img, .article-hero video, .lead-media img').forEach(function (m) { m.addEventListener(m.tagName === 'VIDEO' ? 'loadedmetadata' : 'load', screens); });
  $$('.wall button.m-more').forEach(function (b) { b.addEventListener('click', screens); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { phrases(); screens(); });
  var lastW = window.innerWidth; window.addEventListener('resize', function () { if (window.innerWidth !== lastW) { lastW = window.innerWidth; phrases(); screens(); } });

  // ---- share card: a finished 9:16 picture instead of a screenshot ----
  var art = document.querySelector('.article[data-cover]');
  if (art) {
    var share = document.createElement('button'); share.type = 'button'; share.className = 'm-share';
    share.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V20h14v-7.5"/></svg>' + T('分享這篇', 'Share');
    var again = share.cloneNode(true); art.querySelector('.article-head').appendChild(share); art.appendChild(again); again.classList.add('is-end');
    var load = function (src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); };
    var h1 = art.querySelector('h1'), kick = art.querySelector('.kicker').textContent.trim().toUpperCase(), titleText = h1._t, card;
    var draw = function () {
      var fam = getComputedStyle(h1).fontFamily, f = function (w, s) { return w + ' ' + s + 'px ' + fam; };
      var got = document.fonts ? Promise.all([document.fonts.load(f(900, 60), titleText), document.fonts.load(f(700, 30), kick)]).catch(function () {}) : Promise.resolve();
      return Promise.all([load(art.dataset.cover), load('/assets/img/logo-black.png'), got]).then(function (a) {
        var pic = a[0], logo = a[1], W = 1080, H = 1920, M = 84, c = document.createElement('canvas'); c.width = W; c.height = H;
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.textBaseline = 'alphabetic'; x.imageSmoothingQuality = 'high';
        var given = h1.dataset.l ? h1.dataset.l.split('|') : null, size = EN ? 56 : 68, lines;
        SEITO.ctx.font = f(900, size);
        if (given) { size = Math.max(52, Math.min(68, Math.floor(68 * (W - 2 * M) / Math.max.apply(null, given.map(function (g) { return SEITO.ctx.measureText(g).width; }))))); SEITO.ctx.font = f(900, size); }
        lines = [].concat.apply([], (given || [titleText]).map(function (g) { return SEITO.wrap(g, W - 2 * M); })).map(function (l) { return l.replace(/[，、]$/, ''); });
        // IG covers roughly the top and bottom 13% with its own controls; keep words clear of them
        var lh = size * 1.4, textH = 64 + 34 + 30 + lines.length * lh, lw = 210, lhgt = lw * logo.height / logo.width, topY = 210, bottom = H - 250;
        var room = bottom - topY - lhgt - 56 - textH, r = pic.width / pic.height, w = W, h = W / r;
        if (h > room) { w = Math.min(W - 2 * M, room * r); h = w / r; }
        var used = lhgt + 56 + h + textH, y = topY + Math.max(0, (bottom - topY - used) / 2), left = w === W ? M : (W - w) / 2, tl = w >= W - 2 * M ? M : left;
        var widest = (x.font = f(900, size), Math.max.apply(null, lines.map(function (l) { return x.measureText(l).width; })));
        tl = Math.max(M, Math.min(tl, W - M - widest));
        x.drawImage(logo, tl, y, lw, lhgt); y += lhgt + 56;
        x.drawImage(pic, w === W ? 0 : tl, y, w, h); y += h + 64 + 30;
        x.fillStyle = '#88271d'; x.font = f(700, 30); x.fillText(kick, tl, y); y += 34;
        x.fillStyle = '#000'; x.font = f(900, size); lines.forEach(function (l, i) { x.fillText(l, tl, y + lh * i + size); });
        x.fillStyle = '#595959'; x.font = f(500, 28); x.fillText('seito-official.com', tl, H - 176);
        return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', .94); });
      });
    };
    var open = function () {
      if (!card) {
        card = document.createElement('dialog'); card.className = 'm-card'; card.tabIndex = -1; card.autofocus = true; card.setAttribute('aria-label', T('分享這篇文章', 'Share this article'));
        card.innerHTML = '<button type="button" class="m-card-x" aria-label="' + T('關閉', 'Close') + '">&times;</button><div class="m-card-im"><p>' + T('正在製作圖片…', 'Making your image…') + '</p></div><div class="m-card-b"><button type="button" data-a="share" hidden>' + T('分享圖片', 'Share image') + '</button><a data-a="save" hidden>' + T('儲存圖片', 'Save image') + '</a><button type="button" data-a="link">' + T('複製連結', 'Copy link') + '</button></div><p class="m-card-h" hidden>' + T('也可以長按圖片儲存', 'You can also press and hold the image to save it') + '</p>';
        document.body.appendChild(card);
        var shut = function () { if (card.close) card.close(); else card.removeAttribute('open'); };
        card.querySelector('.m-card-x').onclick = shut;
        card.addEventListener('click', function (e) { if (e.target === card) shut(); });
        var url = art.dataset.url, lk = card.querySelector('[data-a=link]');
        lk.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { lk.textContent = T('已複製', 'Copied'); setTimeout(function () { lk.textContent = T('複製連結', 'Copy link'); }, 1600); }, function () { window.prompt(T('複製這個連結', 'Copy this link'), url); }); };
        draw().then(function (blob) {
          var name = 'seito-' + url.replace(/\/$/, '').split('/').pop() + '.jpg', u = URL.createObjectURL(blob), file = new File([blob], name, { type: 'image/jpeg' });
          card.querySelector('.m-card-im').innerHTML = '<img alt="' + T('分享圖片：', 'Share image: ') + titleText.replace(/"/g, '') + '" src="' + u + '">';
          var sv = card.querySelector('[data-a=save]'); sv.href = u; sv.download = name; sv.hidden = false; card.querySelector('.m-card-h').hidden = false;
          if (navigator.canShare && navigator.canShare({ files: [file] })) { var sh = card.querySelector('[data-a=share]'); sh.hidden = false; sh.onclick = function () { navigator.share({ files: [file] }).catch(function () {}); }; }
        }).catch(function () { card.querySelector('.m-card-im').innerHTML = '<p>' + T('圖片沒有做成功，請先用複製連結分享。', 'The image could not be made. Please copy the link instead.') + '</p>'; });
      }
      if (card.showModal) card.showModal(); else card.setAttribute('open', ''); card.focus();
    };
    share.onclick = again.onclick = open;
  }

  // drag with a mouse (desktop preview)
  $$('.m-swipe, .m-trio, .merch-gallery.is-swipe, .filter-bar').forEach(function (el) {
    var x = null, s = 0, moved = false;
    el.addEventListener('mousedown', function (e) { x = e.clientX; s = el.scrollLeft; moved = false; e.preventDefault(); });
    window.addEventListener('mousemove', function (e) { if (x === null) return; if (Math.abs(e.clientX - x) > 4) { moved = true; el.style.scrollSnapType = 'none'; } el.scrollLeft = s - (e.clientX - x); });
    window.addEventListener('mouseup', function () { if (x !== null) { x = null; el.style.scrollSnapType = ''; } });
    el.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  });
});
