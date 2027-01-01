// SEITO — titles set one phrase per line, as written in the manuscript.
(function () {
  var cv = document.createElement('canvas').getContext('2d');
  var seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('zh-Hant', { granularity: 'word' }) : null;
  var STRONG = /[，。；：！？!?…][」』》”]?$/, WEAK = /[、]$/, OPEN = /^[「『《〈（(“]+$/, CLOSE = /^[，。；：！？!?…、」』》〉）)”.,%]+$/;
  var STICK = /^(的|了|嗎|呢|吧|著|過|地|得|們)$/, LEAD = /^(與|和|及|跟|把|被)$/;

  // words, with punctuation glued to the word it belongs to
  function words(t) {
    // words the browser's dictionary splits wrongly
    var raw = seg ? [].concat.apply([], t.split(/(買家)/).map(function (p) { return p === '買家' ? [p] : Array.from(seg.segment(p), function (x) { return x.segment; }); })) : t.match(/[A-Za-z0-9'’.&\-]+|\s+|[\s\S]/g) || [];
    var out = [], open = '';
    raw.forEach(function (w) {
      if (OPEN.test(w) || LEAD.test(w) || open && /^\s+$/.test(w)) { open += w; return; }
      var n = out.length, prev = n ? out[n - 1] : '';
      if (!open && n && (CLOSE.test(w) || /^\s+$/.test(w) || STICK.test(w) && !/[，。；：！？!?、\s]$/.test(prev) || /\d\s*$/.test(prev) && /^[\u4e00-\u9fff]/.test(w) || /\d\s*月\s*$/.test(prev) && /^\d/.test(w) || /[A-Za-z]\s+$/.test(prev) && /^\d/.test(w) || /\d\s*日$/.test(prev) && /^[至到]$/.test(w) || /\d\s*日[至到]\s*$/.test(prev) && /^\d/.test(w))) out[n - 1] += w;
      else { out.push(open + w); open = ''; }
    });
    if (open) out.push(open);
    // a short work title in 《》 stays in one piece
    for (var i = 0; i < out.length; i++) if (/《[^》]*$/.test(out[i])) {
      var k = i, sum = out[i]; while (k < out.length - 1 && sum.indexOf('》') < 0) sum += out[++k];
      if (sum.indexOf('》') > 0 && /《([^》]{1,10})》/.test(sum)) out.splice(i, k - i + 1, sum);
    }
    return out;
  }

  // English: the fewest lines that fit, evened out, never breaking inside a word or a name like "A x B"
  var EN = document.documentElement.lang === 'en';
  function wrapEn(t, W) {
    var w = t.replace(/ ([x×&]|\|) /g, ' $1\u00a0').split(/ +/), fill = function (M) {
      var out = [], cur = ''; w.forEach(function (x) { var n = cur ? cur + ' ' + x : x; if (cur && cv.measureText(n).width > M) { out.push(cur); cur = x; } else cur = n; });
      out.push(cur); return out;
    };
    var best = fill(W), lo = W * .4, hi = W, mid, f;
    if (best.length > 1) for (var i = 0; i < 9; i++) { mid = (lo + hi) / 2; f = fill(mid); if (f.length === best.length && f.every(function (l) { return cv.measureText(l).width <= mid; })) { hi = mid; best = f; } else lo = mid; }
    return best;
  }

  // choose the breaks with the lowest cost: end of a clause first, never inside a word
  function wrap(t, W) {
    if (EN) return wrapEn(t, W);
    var w = words(t), n = w.length, best = [0], from = [0], depth = [0], d = 0, i, j;
    w.forEach(function (x, k) { d += (x.match(/[「『《〈（(“]/g) || []).length - (x.match(/[」』》〉）)”]/g) || []).length; depth[k + 1] = Math.max(0, d); });
    for (i = 1; i <= n; i++) {
      best[i] = Infinity;
      for (j = i - 1; j >= 0; j--) {
        var line = w.slice(j, i).join('').trim(), width = cv.measureText(line).width;
        if (width > W + .5 && j < i - 1) break;
        var end = w[i - 1].trim(), slack = Math.max(0, 1 - width / W), c = 34 + slack * slack * (i === n ? 22 : 34);
        if (i < n) c += STRONG.test(end) || /[，。；：！？!?…][」』》”]$/.test(end) ? 0 : WEAK.test(end) ? 28 : depth[i] ? 60 : /\s$/.test(w[i - 1]) ? 24 : 30;
        // a clause that began on the line above and ends in the middle of this one
        if (j > 0 && !STRONG.test(w[j - 1].trim())) for (var k = j; k < i - 1; k++) if (STRONG.test(w[k].trim())) { c += 60; break; }
        // or a clause that only just starts after a comma and is cut off
        if (i < n && !STRONG.test(end)) for (var m = j; m < i - 1; m++) if (STRONG.test(w[m].trim())) { c += 60; break; }
        if (j > 0 && /^的/.test(line)) c += 40;
        if (j > 0 && /^[x×X&]\s/.test(line)) c += 60;
        if (i < n && /(^|\s)[x×X&]$/.test(end)) c += 60; // keep "A x B" together
        // "…；今年，" left hanging at the end of a line
        if (i < n && STRONG.test(end)) { var tail = /[，。；：！？!?…][」』》”]?([^，。；：！？!?…]{1,3})[，：]$/.exec(line); if (tail) c += 24; }
        if (line.length < 3) c += 60;
        if (best[j] + c < best[i]) { best[i] = best[j] + c; from[i] = j; }
      }
    }
    var out = []; for (i = n; i > 0; i = from[i]) out.unshift(w.slice(from[i], i).join('').trim());
    return out;
  }

  // el: text element. o.max / o.min: font size range. o.title: drop the comma at the end of a line
  function lay(el, W, o) {
    o = o || {}; W -= 2;
    var text = el._t || (el._t = el.textContent.trim().replace(/\s+/g, ' ')), given = el.dataset.l ? el.dataset.l.split('|') : null;
    var cs = getComputedStyle(el), max = o.max || parseFloat(cs.fontSize), min = o.min || max, size = max, lines;
    var font = function (s) { cv.font = cs.fontWeight + ' ' + s + 'px ' + cs.fontFamily; };
    var hang = function (l) { return o.hang && /^[「『《〈]/.test(l) ? .46 : 0; }; // opening bracket sits outside the edge
    var make = function () { font(size); return given ? [].concat.apply([], given.map(function (g) { return wrap(g, W + hang(g) * size); })) : wrap(text, W); };
    if (given) { font(max); var wide = Math.max.apply(null, given.map(function (g) { return cv.measureText(g).width - hang(g) * max; })); size = Math.max(min, Math.min(max, Math.floor(max * W / wide * 2 - .5) / 2)); }
    lines = make();
    // English titles run longer: step the size down until they take four lines or fewer
    if (EN && !given) while (lines.length > (o.lines || 4) && size > min) { size = Math.max(min, size - 1); lines = make(); }
    if (o.title) lines = lines.map(function (l) { return l.replace(/[，、]$/, ''); });
    el.style.fontSize = size === parseFloat(cs.fontSize) && !el.style.fontSize ? '' : size + 'px';
    el.textContent = '';
    font(size);
    var ws = lines.map(function (l) { return cv.measureText(l).width - hang(l) * size; }), top = Math.max.apply(null, ws);
    lines.forEach(function (l, i) {
      var s = document.createElement('span'); s.className = 'ln'; s.textContent = l;
      if (hang(l)) s.style.marginLeft = -hang(l) + 'em';
      // a line that almost reaches the edge is opened up to meet it; clearly shorter lines stay short
      var gap = (top - ws[i]) / Math.max(1, l.length - 1) / size; if (o.flush && ws[i] < top && gap <= .06 && ws[i] / top > .93) s.style.letterSpacing = gap + 'em';
      if (i) el.appendChild(document.createTextNode(' ')); el.appendChild(s);
    });
    return lines;
  }

  // opening sentence: one line whenever it fits, otherwise broken at the end of a clause. Links inside it are kept.
  // room: how far one line may run; W: width of the text column
  function open(el, W, room, max, min) {
    if (el._h === undefined) el._h = el.innerHTML; else el.innerHTML = el._h;
    el.classList.remove('is-one'); el.style.fontSize = '';
    var raw = el.textContent, text = raw.trim().replace(/\s+/g, ' '), cs = getComputedStyle(el), size, lines = null;
    for (size = max; size >= min; size -= .5) { cv.font = cs.fontWeight + ' ' + size + 'px ' + cs.fontFamily; if (cv.measureText(text).width <= room - 4) { lines = [text]; break; } }
    if (!lines) { size = max; cv.font = cs.fontWeight + ' ' + size + 'px ' + cs.fontFamily; lines = wrap(text, W - 4); }
    el.style.fontSize = size + 'px'; el.classList.toggle('is-one', lines.length === 1);
    // put each break back at the same character of the original markup
    var stops = [], n = 0; lines.slice(0, -1).forEach(function (l) { n += l.replace(/\s/g, '').length; stops.push(n); });
    var walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], node; while ((node = walk.nextNode())) nodes.push(node);
    n = 0; nodes.forEach(function (t) {
      for (var i = 0; i < t.data.length && stops.length; i++) {
        if (/\s/.test(t.data[i])) continue;
        if (n === stops[0]) { stops.shift(); t = i ? t.splitText(i) : t; t.parentNode.insertBefore(document.createElement('br'), t); i = 0; }
        n++;
      }
    });
    return lines;
  }
  var undo = function (el) { if (el._t && el.querySelector('.ln')) { el.textContent = el._t; el.style.fontSize = ''; } };
  window.SEITO = { open: open, lay: lay, wrap: wrap, ctx: cv };

  // ---- desktop and tablet ----
  var all = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var inner = function (e) { var c = getComputedStyle(e); return e.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); };
  SEITO.wall = function (wall) {
    if (window.innerWidth <= 680) return;
    all('.wall-row', wall).forEach(function (row) {
      var big = row.classList.contains('is-lead');
      var ts = all('.tile-t', row), hi = big ? 26 : 19, lo = big ? 20 : 16;
      // one size for the whole row
      var set = function (e) { e.classList.add('is-set'); lay(e, e.parentNode.clientWidth, { max: hi, min: lo, title: 1 }); return parseFloat(e.style.fontSize) || hi; };
      hi = lo = Math.min.apply(null, ts.map(set).concat(hi)); ts.forEach(set);
      all('.qtile blockquote', row).forEach(function (e) { if ((e._t || e.textContent.trim()).length <= 34) lay(e, e.clientWidth, { title: 1 }); });
    });
  };
  function desk() {
    var small = window.innerWidth <= 680, m2 = document.documentElement.classList.contains('m2');
    document.documentElement.classList.toggle('set-titles', !small);
    if (small) { if (!m2) all('h1, .dek, .card-title, .tile-t, .pull blockquote').forEach(undo); return; }
    all('.article-head h1').forEach(function (h) {
      var box = h.parentNode, W = box.classList.contains('article-head') && getComputedStyle(box).display === 'grid' ? h.clientWidth : inner(box);
      var left = getComputedStyle(h).textAlign !== 'center' ? 1 : 0;
      lay(h, W, { max: Math.min(76, window.innerWidth * .05), min: Math.max(28, Math.min(46, window.innerWidth * .027)), title: 1, hang: left, flush: left });
    });
    all('.lead-story h1').forEach(function (h) { lay(h, h.parentNode.clientWidth, { max: Math.min(72, window.innerWidth * .05), min: Math.max(26, Math.min(44, window.innerWidth * .025)), title: 1, hang: 1, flush: 1 }); });
    all('.article-head .dek, .lead-story .dek').forEach(function (d) { lay(d, Math.min(d.parentNode.clientWidth, inner(d.parentNode), d.closest('.is-land') ? d.clientWidth : 640)); });
    all('.article-body .lede').forEach(function (e) { e.style.fontSize = ''; e.classList.remove('is-one', 'is-long'); var W = inner(e); open(e, W, Math.max(W, Math.min(920, document.documentElement.clientWidth - 80)), 22, 20); var n = Math.round((e.clientHeight) / parseFloat(getComputedStyle(e).lineHeight)); e.classList.toggle('is-long', n > 3); });
    all('.article-body .pull blockquote').forEach(function (e) { if (!e.children.length || e._t) lay(e, inner(e), { title: 1, lines: 9 }); });
    all('.read-next .card-title').forEach(function (e) { lay(e, e.parentNode.clientWidth, { max: 24, min: 18, title: 1 }); });
    all('[data-wall].is-built').forEach(SEITO.wall);
  }
  desk();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(desk);
  var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(desk, 200); });
})();
