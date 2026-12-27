/* Motion for the public pages. No libraries.
   Scroll-linked movement uses the browser's ViewTimeline, so it runs off the main thread and stays smooth on phones.
   Browsers without it get the same keyframes, moved by one scroll loop.
   Reduced motion: nothing here moves and every section reads as a still page. */
(function () {
  if (window.__motion) return;
  var M = window.__motion = {};
  var html = document.documentElement;
  var quiet = matchMedia('(prefers-reduced-motion: reduce)');
  var still = quiet.matches || !window.IntersectionObserver || !Element.prototype.animate;
  M.still = still;
  if (!still) html.classList.add('m');
  try { if (localStorage.getItem('cp-paused') === '1') html.classList.add('paused'); } catch (_) {}
  M.toggle = function () {
    var p = html.classList.toggle('paused');
    try { localStorage.setItem('cp-paused', p ? '1' : '0'); } catch (_) {}
    return p;
  };
  quiet.addEventListener && quiet.addEventListener('change', function () { location.reload(); });

  // One scroll listener, at most one pass per frame. A job that returns false is dropped.
  var jobs = [], asked = false;
  function pass() { asked = false; jobs = jobs.filter(function (j) { return j() !== false; }); }
  function tick() { if (!asked) { asked = true; requestAnimationFrame(pass); } }
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick);
  function onScroll(job) { job(); jobs.push(job); }

  /* ---- Scroll-linked movement ----
     p runs 0 to 1 while the subject passes through the screen, or while a tall subject holds its sticky child. */
  var native = 'ViewTimeline' in window, scrubs = [];
  function run() {
    var vh = window.innerHeight, seen = new Map();
    scrubs = scrubs.filter(function (s) { return s.subject.isConnected; });
    scrubs.forEach(function (s) { if (!seen.has(s.subject)) seen.set(s.subject, s.subject.getBoundingClientRect()); });
    scrubs.forEach(function (s) {
      var r = seen.get(s.subject), p = s.hold ? -r.top / Math.max(1, r.height - vh) : (vh - r.top) / (vh + r.height);
      p = Math.max(0, Math.min(1, (p - s.from) / (s.to - s.from)));
      s.a.currentTime = p * 1000;
    });
  }
  function scrub(el, frames, o) {
    o = o || {};
    var subject = o.subject || el, from = o.from || 0, to = o.to === undefined ? 1 : o.to, hold = !!o.hold;
    if (native) {
      var phase = hold ? 'contain ' : 'cover ';
      try { return el.animate(frames, { timeline: new ViewTimeline({ subject: subject, axis: 'block' }), rangeStart: phase + from * 100 + '%', rangeEnd: phase + to * 100 + '%', fill: 'both', easing: 'linear' }); } catch (_) { native = false; }
    }
    var a = el.animate(frames, { duration: 1000, fill: 'both', easing: 'linear' });
    a.pause(); if (!scrubs.length) onScroll(run);
    scrubs.push({ a: a, subject: subject, from: from, to: to, hold: hold }); tick();
  }

  /* ---- Reveals ---- */
  var io = !still && new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      io.unobserve(e.target); show(e.target, e.boundingClientRect.bottom < 0);
    });
  }, { rootMargin: '0px 0px -9% 0px', threshold: 0.01 });
  function show(el, past) {
    if (past) el.style.transition = 'none';
    el.__seen = true; el.setAttribute('data-seen', '');
    // Hand the element back to its own hover styles once it has arrived
    if (el.hasAttribute('data-in')) setTimeout(function () { el.removeAttribute('data-in'); el.style.transition = ''; }, past ? 50 : 1700);
  }
  // Loops only run while they are on screen
  var amb = !still && new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.__on = e.isIntersecting; e.target.toggleAttribute('data-on', e.isIntersecting); }); });

  function words(el) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 1) { if (c.tagName !== 'BR') walk(c); return; }
        if (c.nodeType !== 3 || !c.data.trim()) return;
        var f = document.createDocumentFragment();
        c.data.split(/(\s+)/).forEach(function (t) {
          if (!t) return;
          if (!t.trim()) { f.appendChild(document.createTextNode(' ')); return; }
          var o = document.createElement('span'), i = document.createElement('span');
          o.className = 'w'; i.textContent = t; i.style.setProperty('--n', n++); o.appendChild(i); f.appendChild(o);
        });
        node.replaceChild(f, c);
      });
    })(el);
  }

  var KINDS = {
    '[data-in]': function (el) { io.observe(el); },
    '[data-words]': function (el) { if (!el.querySelector('.sc-interp')) words(el); io.observe(el); },
    '[data-group]': function (el) { Array.prototype.forEach.call(el.children, function (c, i) { c.style.setProperty('--wait', Math.min(i, 5) * 80 + 'ms'); }); },
    '.rings, [data-amb]': function (el) { amb.observe(el); },
    // Pictures drift inside their frame
    '.frame > img, .frame > picture > img': function (el) {
      var f = el.closest('.frame');
      if (f.hasAttribute('data-still')) return;
      scrub(el, [{ transform: 'translateY(-6.5%)' }, { transform: 'translateY(6.5%)' }], { subject: f });
    },
    // Large words slide sideways as they pass
    '[data-drift]': function (el) {
      var d = parseFloat(el.getAttribute('data-drift'));
      scrub(el, [{ transform: 'translateX(' + d + 'vw)' }, { transform: 'translateX(' + -d + 'vw)' }], { subject: el.closest('[data-pass]') || el.parentElement });
    },
    // A statement that comes up to full strength word by word as it is read
    '[data-read]': function (el) {
      words(el);
      var w = el.querySelectorAll('.w'), n = w.length;
      Array.prototype.forEach.call(w, function (s, i) {
        var a = 0.16 + 0.34 * i / n;
        scrub(s, [{ opacity: 0.2 }, { opacity: 1 }], { subject: el, from: a, to: a + 0.09 });
      });
    },
    // A photograph that opens from a doorway to the full width of the page
    '[data-door]': function (el) { scrub(el, [{ transform: 'scale(.72)' }, { transform: 'scale(1)' }], { subject: el.parentElement, from: 0.06, to: 0.5 }); },
    '.nm-photos': function (el) { scrub(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.1)' }], { subject: el.closest('[data-name]'), hold: true }); },
    '[data-name]': name
  };

  /* ---- Opening: one Name stays on screen while the words around it change ---- */
  // State lives on the section and on <html>, because the page may rebuild what is inside.
  function name(el) {
    onScroll(function () {
      if (!el.isConnected) return false;
      var r = el.getBoundingClientRect(), p = -r.top / Math.max(1, r.height - innerHeight);
      var b = p < 0.2 ? 0 : p < 0.6 ? 1 : 2;
      if (el.getAttribute('data-beat') !== String(b)) el.setAttribute('data-beat', b);
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { html.classList.add('nm-go'); }); });
  }

  /* ---- Wire up whatever the page renders, whenever it renders it ---- */
  function wire() {
    for (var sel in KINDS) Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
      var k = el.__m || (el.__m = {});
      if (!k[sel]) { k[sel] = 1; KINDS[sel](el); }
    });
  }
  if (!still) {
    var due = false;
    new MutationObserver(function () { if (!due) { due = true; Promise.resolve().then(function () { due = false; wire(); }); } }).observe(html, { childList: true, subtree: true });
    // A page update can strip what was set here. Put it back before anything is painted.
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { var a = m.attributeName, el = m.target; if ((a === 'data-seen' ? el.__seen : el.__on) && !el.hasAttribute(a)) el.setAttribute(a, ''); });
    }).observe(html, { subtree: true, attributes: true, attributeFilter: ['data-seen', 'data-on'] });
    wire();
  }

  // The menu is clear over an opening photograph, dark over dark sections and light over light ones
  var tone = null;
  function bar() {
    var t = 'light';
    Array.prototype.some.call(document.querySelectorAll('.dark'), function (d) {
      var r = d.getBoundingClientRect();
      if (r.top > 34 || r.bottom < 34) return false;
      t = d.hasAttribute('data-clear') && (d.hasAttribute('data-name') && !still ? r.bottom > innerHeight - 60 : r.top > -50) ? 'clear' : 'night'; return true;
    });
    if (t !== tone) { tone = t; html.setAttribute('data-bar', t); }
  }
  onScroll(bar);

  // When a form is sent the page gets shorter. Keep the thank-you message on screen.
  new MutationObserver(function () {
    var d = document.querySelector('.done, .sent'); if (!d || d.__shown) return; d.__shown = true;
    requestAnimationFrame(function () {
      var r = d.getBoundingClientRect();
      if (r.top < 90 || r.top > innerHeight * 0.7) scrollTo({ top: scrollY + r.top - 130, behavior: 'instant' });
    });
  }).observe(html, { childList: true, subtree: true });
  addEventListener('keydown', function (e) { var x = e.key === 'Escape' && document.querySelector('.ask .x'); if (x) x.click(); });

  // Section links that show where you are on the page
  var here = null;
  onScroll(function () {
    var nav = document.querySelector('[data-spy]'); if (!nav) return;
    var links = nav.querySelectorAll('a[href^="#"]'), hit = null;
    Array.prototype.forEach.call(links, function (a) { var s = document.getElementById(a.hash.slice(1)); if (s && s.getBoundingClientRect().top < innerHeight * 0.45) hit = a; });
    if (hit === here && (!hit || hit.hasAttribute('aria-current'))) return;
    here = hit;
    Array.prototype.forEach.call(links, function (a) { if (a === hit) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    var row = nav.firstElementChild;
    if (hit) row.scrollTo({ left: hit.offsetLeft - row.clientWidth / 2 + hit.offsetWidth / 2, behavior: still ? 'auto' : 'smooth' });
  });
  new MutationObserver(bar).observe(html, { childList: true, subtree: true });

  // The page renders after load, so the browser misses links like /#visit. Go there once the section exists.
  var id = decodeURIComponent(location.hash.slice(1));
  if (id) {
    var moved = false;
    ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (t) { addEventListener(t, function () { moved = true; }, { once: true, passive: true }); });
    var tries = 0, at = setInterval(function () {
      var el = document.getElementById(id);
      if (moved || ++tries > 30) return clearInterval(at);
      if (el && (tries % 5 === 0 || !at.hit)) { at.hit = 1; el.scrollIntoView({ behavior: 'instant' }); }
    }, 100);
  }
})();
