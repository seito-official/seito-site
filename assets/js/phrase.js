// SEITO — line breaks that follow the sentence, first screens that hold together, and share cards. Phones only.
(function () {
  var cv = document.createElement('canvas').getContext('2d');
  var seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('zh-Hant', { granularity: 'word' }) : null;
  var STRONG = /[，。；：！？!?…]$/, WEAK = /[、]$/, OPEN = /^[「『《〈（(“]+$/, CLOSE = /^[，。；：！？!?…、」』》〉）)”.,%]+$/;
  var STICK = /^(的|了|嗎|呢|吧|著|過|地|得|們)$/, LEAD = /^(與|和|及|跟|把|被)$/;

  // words, with punctuation glued to the word it belongs to
  function words(t) {
    var raw = seg ? Array.from(seg.segment(t), function (x) { return x.segment; }) : t.match(/[A-Za-z0-9'’.&\-]+|\s+|[\s\S]/g) || [];
    var out = [], open = '';
    raw.forEach(function (w) {
      if (OPEN.test(w) || LEAD.test(w)) { open += w; return; }
      var n = out.length, prev = n ? out[n - 1] : '';
      if (!open && n && (CLOSE.test(w) || /^\s+$/.test(w) || STICK.test(w) && !/[，。；：！？!?、\s]$/.test(prev))) out[n - 1] += w;
      else { out.push(open + w); open = ''; }
    });
    if (open) out.push(open);
    return out;
  }

  // choose the breaks with the lowest cost: end of a clause first, never inside a word
  function wrap(t, W) {
    var w = words(t), n = w.length, best = [0], from = [0], depth = [0], d = 0, i, j;
    w.forEach(function (x, k) { d += (x.match(/[「『《〈（(“]/g) || []).length - (x.match(/[」』》〉）)”]/g) || []).length; depth[k + 1] = Math.max(0, d); });
    for (i = 1; i <= n; i++) {
      best[i] = Infinity;
      for (j = i - 1; j >= 0; j--) {
        var line = w.slice(j, i).join('').trim(), width = cv.measureText(line).width;
        if (width > W + .5 && j < i - 1) break;
        var end = w[i - 1].trim(), slack = Math.max(0, 1 - width / W), c = 34 + slack * slack * (i === n ? 22 : 34);
        if (i < n) c += STRONG.test(end) || /[，。；：！？!?…][」』》”]$/.test(end) ? 0 : WEAK.test(end) ? 14 : depth[i] ? 60 : /\s$/.test(w[i - 1]) ? 24 : 30;
        // a clause that began on the line above and ends in the middle of this one
        if (j > 0 && !STRONG.test(w[j - 1].trim())) for (var k = j; k < i - 1; k++) if (STRONG.test(w[k].trim())) { c += 60; break; }
        // or a clause that only just starts after a comma and is cut off
        if (i < n && !STRONG.test(end)) for (var m = j; m < i - 1; m++) if (STRONG.test(w[m].trim())) { c += 60; break; }
        if (line.length < 3) c += 60;
        if (best[j] + c < best[i]) { best[i] = best[j] + c; from[i] = j; }
      }
    }
    var out = []; for (i = n; i > 0; i = from[i]) out.unshift(w.slice(from[i], i).join('').trim());
    return out;
  }

  // el: text element. o.max / o.min: font size range. o.title: drop the comma at the end of a line
  function lay(el, W, o) {
    o = o || {};
    var text = el._t || (el._t = el.textContent.trim().replace(/\s+/g, ' ')), given = el.dataset.l ? el.dataset.l.split('|') : null;
    var cs = getComputedStyle(el), max = o.max || parseFloat(cs.fontSize), min = o.min || max, size = max, lines;
    var font = function (s) { cv.font = cs.fontWeight + ' ' + s + 'px ' + cs.fontFamily; };
    var make = function () { font(size); return given ? [].concat.apply([], given.map(function (g) { return wrap(g, W); })) : wrap(text, W); };
    if (given) { font(max); var wide = Math.max.apply(null, given.map(function (g) { return cv.measureText(g).width; })); size = Math.max(min, Math.min(max, Math.floor(max * W / wide * 2 - .5) / 2)); }
    lines = make();
    if (o.title) lines = lines.map(function (l) { return l.replace(/[，、]$/, ''); });
    el.style.fontSize = size === parseFloat(cs.fontSize) && !el.style.fontSize ? '' : size + 'px';
    el.textContent = '';
    lines.forEach(function (l, i) { var s = document.createElement('span'); s.className = 'ln'; s.textContent = l; if (i) el.appendChild(document.createTextNode(' ')); el.appendChild(s); });
    return lines;
  }
  window.SEITO = { lay: lay, wrap: wrap, ctx: cv };
})();
