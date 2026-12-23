/* Yummy – puts the signs ("70g PROTEINA", "HOT" …) over the dish pictures.
   Used by the TV pages (after fit.js) and by the Print Studio wall (PrintRender.fit). A sign sits above the picture and only
   touches its top edge; it keeps clear of the dish above, titles and its own text. It never moves anything else.
   Old TV browsers: ES5 only. */
(function (root) {
  'use strict';
  var WALLS = '.tx,.dish img,.sub,.band-h,.hline,.ptx,.pimg img,.pprow,.bhead';      // things a sign must not cover

  function up(el, cls) { while (el && el.classList && !el.classList.contains(cls)) el = el.parentNode; return el && el.classList ? el : null; }
  // the painted part of an <img> (object-fit: contain leaves empty edges)
  function painted(im) {
    var r = im.getBoundingClientRect(), w = r.width, h = r.height, x = r.left, y = r.top;
    if (im.naturalWidth && w && h && getComputedStyle(im).objectFit === 'contain') {
      var s = Math.min(w / im.naturalWidth, h / im.naturalHeight), pw = im.naturalWidth * s, ph = im.naturalHeight * s;
      if (!/^0(%|px)?( |$)/.test(getComputedStyle(im).objectPosition || '')) x += (w - pw) / 2;
      y += (h - ph) / 2; w = pw; h = ph;
    }
    return { l: x, t: y, r: x + w, b: y + h, w: w, h: h };
  }

  function place(box) {
    box = box || document;
    var list = box.querySelectorAll('.sgn'), i, k;
    if (!list.length) return;
    var html = document.documentElement, was = html.classList.contains('measuring');
    html.classList.add('measuring');                              // pictures stand still while measuring
    var walls = [], els = box.querySelectorAll(WALLS), jobs = [];
    for (i = 0; i < els.length; i++) {
      var q = els[i].tagName === 'IMG' ? painted(els[i]) : els[i].getBoundingClientRect();
      walls.push({ el: els[i], l: q.l != null ? q.l : q.left, r: q.r != null ? q.r : q.right, t: q.t != null ? q.t : q.top, b: q.b != null ? q.b : q.bottom });
    }
    for (i = 0; i < list.length; i++) {
      var sg = list[i], host = sg.parentNode, im = host.querySelector('img'), item = up(host, 'it') || up(host, 'pi') || host;
      if (!im) continue;
      if (!im.complete && !im.sgnWait) { im.sgnWait = 1; im.addEventListener('load', function () { place(box); }); }
      var H = host.getBoundingClientRect(), I = item.getBoundingClientRect(), P = painted(im), sc = H.width / (host.offsetWidth || 1) || 1;
      if (P.h < 2) P = { l: H.left, r: H.right, t: H.top, b: H.bottom, w: H.width, h: H.height };
      var tx = item.querySelector('.tx,.ptx'), T = tx && tx.getBoundingClientRect();
      var beside = T && T.left >= P.r - 4 * sc;                   // text next to the picture (else it is under it)
      sg.style.fontSize = '';
      var em = parseFloat(getComputedStyle(sg).fontSize) * sc, W = +sg.getAttribute('data-w'), Hh = +sg.getAttribute('data-h');
      var out = 0.35 * em, minL = (beside ? H.left : I.left) - out, maxR = beside ? T.left - 0.1 * em : I.right;
      em = Math.min(em, (maxR - minL) / W);
      var w = W * em, h = Hh * em, at = sg.getAttribute('data-at');
      var x = at === 'left' ? P.l - out : at === 'right' ? P.r - w + out : (P.l + P.r - w) / 2;
      x = Math.max(minL, Math.min(x, maxR - w));
      var tilt = item.querySelector('.pp-tilt'), y;
      if (tilt && host.contains(tilt)) {                          // print: the tilted price owns the top corner -> sign at the bottom edge
        y = P.b - h * 0.62;
        if (!beside && T) y = Math.min(y, T.top - h);
        if (at === 'mid') x = Math.max(minL, Math.min(P.r - w + out, maxR - w));
      } else {
        y = P.t - h * 0.72;
        var roof = -1e9;
        for (k = 0; k < walls.length; k++) {
          var o = walls[k];
          if (o.el === im || item.contains(o.el) || o.r <= x + 1 || o.l >= x + w - 1 || o.t >= P.t) continue;
          if (o.b <= P.t + P.h * 0.4) roof = Math.max(roof, o.b);
        }
        y = Math.min(Math.max(y, roof), P.t);                     // tight row: slide down onto its own picture instead
      }
      jobs.push([sg, (x - H.left) / sc, (y - H.top) / sc, em / sc]);
    }
    for (i = 0; i < jobs.length; i++) {
      var st = jobs[i][0].style;
      st.left = jobs[i][1].toFixed(1) + 'px'; st.top = jobs[i][2].toFixed(1) + 'px'; st.fontSize = jobs[i][3].toFixed(2) + 'px';
    }
    if (!was) html.classList.remove('measuring');
  }

  root.YummySigns = { place: place };
  if (document.getElementById('stage')) {                          // TV page: again after every re-fit
    window.addEventListener('yummy:layout', function () { place(document); });
    place(document);
  }
})(window);
