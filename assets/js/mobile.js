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

  // ---- share: Instagram Stories, Threads, link ----
  // the reader gets a finished 9:16 picture of the article page: save it, jump to Instagram's Story camera, pick it.
  // The article link is a separate, optional copy (a website cannot attach it to a Story by itself).
  var art = document.querySelector('.article[data-cover]');
  if (art) {
    var ico = function (d) { return '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
    var UP = '<path d="M12 15V3.5M7.5 8 12 3.5 16.5 8M5 12.5V18a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18v-5.5"/>', X = '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>';
    var share = document.createElement('button'); share.type = 'button'; share.className = 'm-share';
    share.innerHTML = ico(UP).replace(/26/g, '18') + T('分享這篇', 'Share');
    var again = share.cloneNode(true); art.querySelector('.article-head').appendChild(share); art.appendChild(again); again.classList.add('is-end');
    var load = function (src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = src; }); };
    var h1 = art.querySelector('h1'), kick = art.querySelector('.kicker').textContent.trim().toUpperCase(), titleText = h1._t, url = art.dataset.url, sheet;
    // a deep tone of the colour that fills most of the cover; grey for black and white
    var tone = function (pic) {
      var c = document.createElement('canvas'), n = 40, bins = [], all = 0; c.width = c.height = n; var x = c.getContext('2d'); x.drawImage(pic, 0, 0, n, n);
      for (var b = 0; b < 18; b++) bins.push([0, 0, 0]);
      var d = x.getImageData(0, 0, n, n).data;
      for (var i = 0; i < d.length; i += 4) {
        var R = d[i] / 255, G = d[i + 1] / 255, B = d[i + 2] / 255, M = Math.max(R, G, B), C = M - Math.min(R, G, B); all += C; if (C < .06) continue;
        var h = M === R ? ((G - B) / C + 6) % 6 : M === G ? (B - R) / C + 2 : (R - G) / C + 4, k = bins[Math.floor(h * 3) % 18]; k[0] += C; k[1] += C * h; k[2] += C * C / M;
      }
      var best = bins.slice().sort(function (a, b) { return b[0] - a[0]; })[0];
      if (all / (n * n) < .035 || !best[0]) return 'hsl(20,4%,24%)';
      return 'hsl(' + Math.round(best[1] / best[0] * 60) + ',' + Math.round(Math.max(.26, Math.min(.5, best[2] / best[0])) * 100) + '%,27%)';
    };
    var draw = function () {
      var fam = getComputedStyle(h1).fontFamily, f = function (w, s) { return w + ' ' + s + 'px ' + fam; };
      var got = document.fonts ? Promise.all([document.fonts.load(f(900, 60), titleText), document.fonts.load(f(700, 26), kick)]).catch(function () {}) : Promise.resolve();
      return Promise.all([load(art.dataset.cover), load('/assets/img/logo-black.png'), got]).then(function (a) {
        var pic = a[0], logo = a[1], W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H;
        var x = c.getContext('2d'), r = pic.width / pic.height, given = h1.dataset.l ? h1.dataset.l.split('|') : null; x.imageSmoothingQuality = 'high'; x.textBaseline = 'alphabetic';
        x.fillStyle = tone(pic); x.fillRect(0, 0, W, H);
        // the card is the article page in small: site header, picture, title, byline. It keeps clear of Instagram's own controls
        var meta = art.querySelectorAll('.article-meta span'), by = meta.length ? meta[0].textContent.replace(/\s+/g, ' ').trim() : '', day = meta.length > 1 ? meta[meta.length - 1].textContent.trim() : '', bar = 104;
        var top = 220, room = 1500 - top, w, P, size, lines, lh, textH, h, ctx = SEITO.ctx;
        for (w = 880; w >= 560; w -= 10) {
          P = Math.round(w * .062); var tw = w - 2 * P; size = EN ? 50 : 62; ctx.font = f(900, size);
          if (given) { size = Math.max(33, Math.min(62, Math.floor(62 * tw / Math.max.apply(null, given.map(function (g) { return ctx.measureText(g).width; }))))); ctx.font = f(900, size); }
          do { ctx.font = f(900, size); lines = [].concat.apply([], (given || [titleText]).map(function (g) { return SEITO.wrap(g, tw); })); } while (lines.length > 4 && !given && --size > 38);
          lh = size * 1.36; textH = P + 26 + 20 + lines.length * lh + 30 + 26 + P; h = w / r; if (bar + h + textH <= room) break;
        }
        lines = lines.map(function (l) { return l.replace(/[，、]$/, ''); });
        var box = bar + h + textH, X0 = (W - w) / 2, y = top + Math.max(0, (room - box) / 2), q = 44;
        var path = function () { x.beginPath(); x.moveTo(X0 + q, y); x.arcTo(X0 + w, y, X0 + w, y + box, q); x.arcTo(X0 + w, y + box, X0, y + box, q); x.arcTo(X0, y + box, X0, y, q); x.arcTo(X0, y, X0 + w, y, q); x.closePath(); };
        x.save(); x.shadowColor = 'rgba(0,0,0,.28)'; x.shadowBlur = 70; x.shadowOffsetY = 24; x.fillStyle = '#fff'; path(); x.fill(); x.restore();
        x.drawImage(pic, X0, y + bar, w, h);
        var lg = 50 * logo.width / logo.height; x.drawImage(logo, X0 + P, y + (bar - 50) / 2, lg, 50);
        x.fillStyle = '#000'; x.font = f(700, 23); x.textAlign = 'right'; x.fillText('ARTICLES', X0 + w - P, y + bar / 2 + 8); x.fillRect(X0, y + bar - 2, w, 2); x.textAlign = 'left';
        var t = y + bar + h + P + 24; x.fillStyle = '#88271d'; x.font = f(700, 26); x.fillText(kick, X0 + P, t); t += 20;
        x.fillStyle = '#000'; x.font = f(900, size); lines.forEach(function (l, i) { x.fillText(l, X0 + P, t + lh * i + size); }); t += lines.length * lh + 30;
        x.fillStyle = '#6b6461'; var ms = 23; do x.font = f(500, ms); while (x.measureText(by + day).width > w - 2 * P - 24 && --ms > 17); x.fillText(by, X0 + P, t + 22); x.textAlign = by ? 'right' : 'left'; x.fillText(day, by ? X0 + w - P : X0 + P, t + 22);
        // under the card: where the article lives
        x.textAlign = 'center'; x.fillStyle = 'rgba(255,255,255,.78)'; x.font = f(600, 27); x.fillText(T('在網站閱讀全文', 'Read the full article'), W / 2, y + box + 78); x.fillStyle = '#fff'; x.font = f(800, 40); x.fillText('seito-official.com', W / 2, y + box + 130);
        return new Promise(function (ok) { c.toBlob(ok, 'image/jpeg', .94); });
      });
    };
    var copy = function () { return navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject(); };
    var build = function () {
      sheet = document.createElement('dialog'); sheet.className = 'm-sheet'; sheet.tabIndex = -1; sheet.autofocus = true; sheet.setAttribute('aria-label', T('分享這篇文章', 'Share this article'));
      var x = '<button type="button" class="m-round" data-a="x" aria-label="' + T('關閉', 'Close') + '">' + ico(X).replace(/26/g, '20') + '</button>';
      sheet.innerHTML = '<div class="m-grab"></div><div data-v="1"><div class="m-sh-top"><img alt="" src="' + art.dataset.cover + '"><p></p>' + x + '</div><div class="m-sh-go">' +
        '<button type="button" data-a="ig"><i>' + ico('<rect x="4" y="4" width="16" height="16" rx="4.6"/><circle cx="12" cy="12" r="3.6"/><path d="M16.3 7.7h.01"/>') + '</i>' + T('限時動態', 'IG Story') + '</button>' +
        '<a data-a="th" target="_blank" rel="noopener"><i>@</i>Threads</a>' +
        '<button type="button" data-a="link"><i>' + ico('<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>') + '</i><span>' + T('複製連結', 'Copy link') + '</span></button>' +
        '<button type="button" data-a="more" hidden><i>' + ico(UP) + '</i>' + T('更多', 'More') + '</button></div></div>' +
        '<div data-v="2" hidden><div class="m-sh-bar"><button type="button" class="m-round" data-a="back" aria-label="' + T('返回', 'Back') + '">' + ico('<path d="M14.5 5.5 8 12l6.5 6.5"/>').replace(/26/g, '20') + '</button><b>' + T('分享到限時動態', 'Share to your Story') + '</b>' + x + '</div>' +
        '<div class="m-sh-im"><p>' + T('正在製作圖片…', 'Making your image…') + '</p></div>' +
        '<div class="m-sh-two"><button type="button" class="m-sh-cta is-on" data-a="save" disabled><i>1</i>' + T('儲存圖片', 'Save image') + '</button><a class="m-sh-cta" data-a="app" href="instagram://story-camera"><i>2</i>' + T('打開 IG 限動', 'Open IG Story') + '</a></div>' +
        '<p class="m-sh-tip" aria-live="polite"></p>' +
        '<div class="m-sh-link"><span>' + T('想順便附上文章連結？', 'Want to add the article link?') + '</span><button type="button" data-a="copy">' + T('複製連結', 'Copy link') + '</button></div></div>';
      document.body.appendChild(sheet);
      var $ = function (s) { return sheet.querySelector(s); }, view = function (n) { $('[data-v="1"]').hidden = n !== 1; $('[data-v="2"]').hidden = n !== 2; sheet.scrollTop = 0; };
      var shut = function () { if (sheet.close) sheet.close(); else sheet.removeAttribute('open'); };
      $('.m-sh-top p').textContent = titleText; sheet.view = view;
      $$('[data-a=x]', sheet).forEach(function (b) { b.onclick = shut; }); $('[data-a=back]').onclick = function () { view(1); };
      sheet.addEventListener('click', function (e) { if (e.target === sheet && e.clientY < sheet.getBoundingClientRect().top) shut(); });
      // pull the sheet down to close it
      var y0 = null, dy = 0; sheet.addEventListener('touchstart', function (e) { y0 = sheet.scrollTop <= 0 ? e.touches[0].clientY : null; dy = 0; }, { passive: true });
      sheet.addEventListener('touchmove', function (e) { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = dy > 6 ? 'translateY(' + dy + 'px)' : ''; }, { passive: true });
      sheet.addEventListener('touchend', function () { sheet.style.transform = ''; if (dy > 110) shut(); y0 = null; dy = 0; });
      $('[data-a=th]').href = 'https://www.threads.com/intent/post?text=' + encodeURIComponent(titleText) + '&url=' + encodeURIComponent(url);
      var copier = function (btn, label, done) { btn.onclick = function () { copy().then(function () { label.textContent = T('已複製', 'Copied'); if (done) done(); setTimeout(function () { label.textContent = T('複製連結', 'Copy link'); }, 1800); }, function () { window.prompt(T('複製這個連結', 'Copy this link'), url); }); }; };
      copier($('[data-a=link]'), $('[data-a=link] span'));
      copier($('[data-a=copy]'), $('[data-a=copy]'), function () { $('.m-sh-link span').textContent = T('在限動點「貼圖 → 連結」貼上', 'In your Story: Stickers → Link → paste'); });
      if (navigator.share) { var mo = $('[data-a=more]'); mo.hidden = false; mo.onclick = function () { navigator.share({ title: titleText, url: url }).catch(function () {}); }; }
      var ua = navigator.userAgent, ios = /iP(hone|ad|od)/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1), inApp = /Instagram|FBAN|FBAV|Threads|Line\//i.test(ua);
      var sv = $('[data-a=save]'), ap = $('[data-a=app]'), say = function (t) { $('.m-sh-tip').textContent = t; }, turn = function (n) { sv.classList.toggle('is-on', n === 1); ap.classList.toggle('is-on', n === 2); };
      var HOLD = T('長按上面的圖片，就能存進相簿', 'Press and hold the image to save it to your photos');
      var saved = function () { turn(2); say(T('存好了就打開 IG 限動，從相簿選這張圖發布', 'Saved? Open your IG Story and pick the image from your photos')); };
      var first = function () { turn(1); say(HOLD); };
      var first2 = first;
      $('[data-a=ig]').onclick = function () { view(2); first2(); };
      ap.addEventListener('click', function () { setTimeout(function () { if (!document.hidden) say(T('沒有跳過去的話，請直接打開 Instagram App', 'If nothing opened, please open the Instagram app yourself')); }, 2200); });
      draw().then(function (blob) {
        var name = 'seito-' + url.replace(/\/$/, '').split('/').pop() + '.jpg', u = URL.createObjectURL(blob), file = new File([blob], name, { type: 'image/jpeg' });
        $('.m-sh-im').innerHTML = '<img alt="' + T('分享圖片：', 'Share image: ') + titleText.replace(/"/g, '') + '" src="' + u + '">'; sv.disabled = false;
        if (ios && navigator.canShare && navigator.canShare({ files: [file] })) {
          // iPhone: only the share menu can put a picture in Photos. A bare file with an empty title; anything more hides options
          first2 = function () { turn(1); say(T('按下後選「儲存影像」，圖片就會進相簿', 'Tap it, then choose “Save Image” to add it to your photos')); };
          sv.onclick = function () { navigator.share({ files: [file], title: '' }).then(saved, function () {}); };
        } else if (ios || inApp) sv.onclick = function () { say(ios ? HOLD : T('這裡不能存圖，請點右上角選單，改用瀏覽器開啟', 'Images can’t be saved here. Use the menu at the top right to open this page in your browser')); turn(2); };
        else { first2 = function () { turn(1); say(T('圖片會存到你的手機裡', 'The image is saved to your phone')); }; sv.onclick = function () { var l = document.createElement('a'); l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); saved(); }; }
        first2();
      }).catch(function () { $('.m-sh-im').innerHTML = '<p>' + T('圖片沒有做成功，請先用複製連結分享。', 'The image could not be made. Please copy the link instead.') + '</p>'; say(''); });
    };
    share.onclick = again.onclick = function () { if (!sheet) build(); sheet.view(1); if (sheet.showModal) sheet.showModal(); else sheet.setAttribute('open', ''); sheet.focus(); };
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
