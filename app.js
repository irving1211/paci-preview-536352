/* Paci site behaviour. Progressive: every page works without this file. Nothing here sends visitor data anywhere. */
(function () {
  'use strict';
  /* no page-wide "js" class: switching a class on <html> restyles the whole page before the hero paints.
     Each script-driven part gets its own "on" class instead. */
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* analytics: GA4 loads only on the production host with a real id (tests and previews never send) */
  window.dataLayer = window.dataLayer || [];
  function ev(name, params) { window.dataLayer.push(Object.assign({ event: name }, params || {})); if (window.gtag) window.gtag('event', name, params || {}); }
  fetch(new URL('ga.json', $('script[src$="app.js"]').src)).then(function (r) { return r.json(); }).then(function (ga) {
    if (!ga.id || /X{4}/.test(ga.id) || ga.hosts.indexOf(location.hostname) < 0) return;
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ga.id, { page_location: location.origin + location.pathname });
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ga.id; document.head.appendChild(s);
  }).catch(function () {});
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-ev]');
    if (a) ev(a.getAttribute('data-ev'), { link_type: a.getAttribute('href').split(':')[0], page: location.pathname });
  });
  if (/\/services\/[^/]+\/$/.test(location.pathname)) ev('service_page_view', { page: location.pathname });

  /* phone menu */
  var menu = $('.menu'), nav = $('#nav');
  if (menu && nav) {
    var setMenu = function (open) { menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); };
    menu.addEventListener('click', function () { setMenu(menu.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { setMenu(false); menu.focus(); } });
    document.addEventListener('click', function (e) { if (!e.target.closest('.hdr')) setMenu(false); });
  }

  /* problem picker: a tile opens its card in place, after the last tile of its row */
  var grid = $('#grid');
  if (grid) {
    var tiles = $$('.tile', grid);
    var closeAll = function () {
      $$('.spec', grid).forEach(function (s) { s.hidden = true; });
      $$('.tile[data-k]', grid).forEach(function (t) { t.setAttribute('aria-expanded', 'false'); });
    };
    grid.addEventListener('click', function (e) {
      var x = e.target.closest('.x');
      if (x) { var sp = x.closest('.spec'), k = sp.id.slice(5); closeAll(); $('.tile[data-k="' + k + '"]', grid).focus(); return; }
      var t = e.target.closest('.tile[data-k]');
      if (!t) return;
      var open = t.getAttribute('aria-expanded') === 'true';
      closeAll();
      if (open) return;
      var spec = $('#spec-' + t.getAttribute('data-k'));
      var cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
      var i = tiles.indexOf(t);
      tiles[Math.min(tiles.length - 1, Math.floor(i / cols) * cols + cols - 1)].after(spec);
      spec.hidden = false;
      t.setAttribute('aria-expanded', 'true');
      var r = spec.getBoundingClientRect();
      if (r.bottom > innerHeight - 80) spec.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      ev('picker_open', { item: t.getAttribute('data-k') });
    });
  }

  /* how it goes: steps light up as you reach them, the copper line fills */
  var steps = $$('.step');
  var line = $('.steps');
  if (steps.length) {
    if (line) line.classList.add('on');
    var lit = 0;
    var mark = function (s) { if (s.classList.contains('lit')) return; s.classList.add('lit'); lit++; if (line) line.style.setProperty('--fill', Math.round((lit - 1) / (steps.length - 1) * 100) + '%'); };
    if ('IntersectionObserver' in window && !reduce) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) { mark(en.target); io.unobserve(en.target); } }); }, { rootMargin: '0px 0px -25% 0px' });
      steps.forEach(function (s) { io.observe(s); });
    } else steps.forEach(mark);
  }

  /* service-area map: the pins pulse three times (CSS keys off .on; reduced motion keeps them still) */
  var mapSvg = $('svg[aria-labelledby="map-t"]');
  if (mapSvg && !reduce) mapSvg.classList.add('on');

  /* request: town + chips (+ details) build a text and an email to Dom */
  var form = $('#req');
  if (form) {
    var town = $('#town'), chips = $('#chips'), sms = $('#sms'), mail = $('#mail'), prev = $('#prev'), det = $('#det');
    var tel = sms.getAttribute('href').split(':')[1], to = mail.getAttribute('href').split(':')[1].split('?')[0];
    var build = function () {
      var picked = $$('[aria-pressed="true"]', chips).map(function (b) { return b.textContent.toLowerCase(); });
      var tw = town.value.trim().slice(0, 60);
      var more = det ? det.value.trim() : '';
      var msg = 'Hi Dom, ' + (tw ? "I'm in " + tw + '. ' : '') + (picked.length ? 'I need help with: ' + picked.join(', ') + '.' : 'I need a plumber.') + (more ? ' ' + more : '') + ' Can you call me back?';
      sms.href = 'sms:' + tel + (/iPad|iPhone|iPod/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(msg);
      mail.href = 'mailto:' + to + '?subject=' + encodeURIComponent('Estimate request' + (tw ? ' - ' + tw : '')) + '&body=' + encodeURIComponent(msg);
      prev.textContent = 'Message preview: “' + msg + '”';
      prev.hidden = !(tw || picked.length || more);
    };
    chips.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); build(); });
    town.addEventListener('input', build);
    if (det) det.addEventListener('input', build);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    build();
    /* a picker card's "Free estimate" preselects its chip */
    document.addEventListener('click', function (e) {
      var a = e.target.closest('[data-chip]'); if (!a) return;
      var want = a.getAttribute('data-chip');
      $$('button', chips).forEach(function (b) { b.setAttribute('aria-pressed', String(b.textContent === want)); });
      build();
    });
  }

  /* work page: filter jobs by service */
  var filters = $('#filters');
  if (filters) {
    filters.hidden = false;
    var jobs = $$('#jobs .job'), count = $('#count');
    var apply = function (f) {
      var n = 0;
      jobs.forEach(function (j) { var show = f === 'all' || (' ' + j.getAttribute('data-g') + ' ').indexOf(' ' + f + ' ') > -1; j.classList.toggle('out', !show); if (show) n++; });
      count.textContent = n + (n === 1 ? ' job' : ' jobs') + ' shown';
    };
    filters.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      $$('button', filters).forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      apply(b.getAttribute('data-f'));
    });
  }

  /* phone sticky bar: shows once the first Call button scrolls away, hides over the request form and the footer */
  var bar = $('#sticky');
  var first = $('main .b-call');
  if (bar && first && 'IntersectionObserver' in window) {
    var past = false, cover = 0;
    var upd = function () { bar.classList.toggle('on', past && cover === 0); };
    /* a scroll check, not an observer: a jump from the bottom straight to the top never crosses the button,
       so an observer would leave the bar on */
    var ticking = false;
    var check = function () { ticking = false; past = first.getBoundingClientRect().bottom < 0; upd(); };
    addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(check); } }, { passive: true });
    /* no check at start: reading layout while the page loads forces an early layout pass; the bar starts hidden */
    var hiders = $$('#req, .ftr');
    var seen = new Set();
    var io2 = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) seen.add(en.target); else seen.delete(en.target); }); cover = seen.size; upd(); }, { threshold: 0.15 });
    hiders.forEach(function (h) { io2.observe(h); });
  }
})();
