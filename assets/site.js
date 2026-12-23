/* junaidirf.github.io
   1. The menu on the first screen: pointer, Tab and the arrow keys move the
      selection and the backdrop follows it. Enter or a click scrolls down.
   2. Clips further down load just before they scroll into view, play while
      visible and pause when clicked.
   3. Downloads are ordered so they never compete with what is on screen.
   4. Headings, clips and cards arrive once as they scroll into view.
   Without this file the page still works: the menu is a list of links. */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var touch = matchMedia('(max-width: 760px), (hover: none) and (max-width: 1100px)');
  var net = navigator.connection || {};
  // Data saver or a slow connection: stills only, clips play when clicked
  var lean = !!net.saveData || /2g|3g/.test(net.effectiveType || '');
  var auto = !reduce && !lean;
  var dpr = window.devicePixelRatio || 1;

  function pick(v, width) {
    var d = v.dataset;
    return (d.srcSm || d.videoSm) && (lean || width * dpr < 1000) ? (d.srcSm || d.videoSm) : (d.src || d.video);
  }
  function quiet(p) { if (p && p.catch) p.catch(function () {}); }
  function loadImage(src, cb) {
    var im = new Image();
    im.onload = im.onerror = function () { if (cb) cb(); };
    im.src = src;
  }
  function whenReady(el, cb) {
    var done = false, t = setTimeout(fin, 8000);
    function fin() { if (!done) { done = true; clearTimeout(t); cb(); } }
    if (el.tagName === 'IMG') {
      if (el.complete) return fin();
      el.addEventListener('load', fin, { once: true });
    } else {
      if (el.readyState >= 3) return fin();
      el.addEventListener('canplay', fin, { once: true });
    }
    el.addEventListener('error', fin, { once: true });
  }

  /* ---------- Background queue: one download at a time ---------- */
  var jobs = [], busy = false, waitOn = null, started = false;
  function pump() {
    if (!started || busy || waitOn || !jobs.length) return;
    busy = true;
    jobs.shift()(function () { busy = false; pump(); });
  }
  function hold(el) {
    waitOn = el;
    whenReady(el, function () { if (waitOn === el) { waitOn = null; pump(); } });
  }

  /* ---------- Section media ----------
     Nothing below the first screen loads until the menu's clip can play (or
     the visitor starts scrolling). After that: stills from a screen and a
     half ahead, clips from about half a screen ahead. */
  var clips = Array.prototype.slice.call(document.querySelectorAll('video.clip'));
  var pics = Array.prototype.slice.call(document.querySelectorAll('img.lz'));

  function arm(el) {
    if (el.tagName === 'IMG') {
      if (el.getAttribute('src')) return;
      el.onload = el.onerror = function () { el.classList.add('got'); };
      el.src = el.dataset.src;
    }
    else if (!el.poster && el.dataset.poster) el.poster = el.dataset.poster;
  }
  function feed(v) {
    arm(v);
    if (!v.getAttribute('src')) { v.preload = 'auto'; v.src = pick(v, v.clientWidth || 640); }
  }
  function setPaused(v, on) { v.parentNode.classList.toggle('paused', on); }
  // a browser may refuse to autoplay (iPhone low power mode): say so, a tap starts it
  function run(v) {
    feed(v);
    var p = v.play();
    if (p && p.catch) p.catch(function (err) { if (err.name === 'NotAllowedError') setPaused(v, true); });
  }

  var gateOpen = false;
  function openGate() {
    if (gateOpen) return;
    gateOpen = true;
    if (!('IntersectionObserver' in window)) { pics.forEach(arm); clips.forEach(arm); return; }
    var far = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { arm(e.target); far.unobserve(e.target); } });
    }, { rootMargin: '150% 0px 150% 0px' });
    var near = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && auto) { feed(e.target); near.unobserve(e.target); } });
    }, { rootMargin: '60% 0px 60% 0px' });
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting && auto && !v.dataset.user) run(v);
        else if (!e.isIntersecting && !v.paused) { v.pause(); if (!auto) setPaused(v, true); }
      });
    }, { threshold: 0.35 });
    pics.forEach(function (im) { far.observe(im); });
    clips.forEach(function (v) { far.observe(v); near.observe(v); seen.observe(v); });
  }
  addEventListener('scroll', openGate, { once: true, passive: true });

  clips.forEach(function (v) {
    if (!auto) setPaused(v, true);
    function toggle() {
      if (v.paused) { delete v.dataset.user; setPaused(v, false); run(v); }
      else { v.dataset.user = '1'; v.pause(); setPaused(v, true); }
    }
    v.addEventListener('playing', function () { setPaused(v, false); });
    v.addEventListener('click', toggle);
    // the same with the keyboard
    v.tabIndex = 0;
    v.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    });
  });

  /* Warm a section before a likely visit: its stills, then its first clip */
  var warmed = {};
  function warm(sec) {
    if (!sec || warmed[sec.id]) return;
    warmed[sec.id] = 1;
    Array.prototype.slice.call(sec.querySelectorAll('img.lz'), 0, 4).forEach(arm);
    var vs = sec.querySelectorAll('video.clip');
    Array.prototype.forEach.call(vs, arm);
    if (vs[0] && auto) feed(vs[0]);
  }

  /* ---------- Menu ---------- */
  var menu = document.querySelector('.menu');
  if (!menu) return go();
  var list = menu.querySelector('ol');
  var items = Array.prototype.slice.call(list.children);
  var hero = document.querySelector('.hero');
  var stage = hero.querySelector('.stage');
  var still = stage.querySelector('.first');
  var line = menu.querySelector('.line');
  var current = -1, dir = 1, heroSeen = true, heroPaused = !auto;
  var layers = [];

  var bar = document.createElement('span');
  bar.className = 'bar';
  bar.setAttribute('aria-hidden', 'true');
  list.appendChild(bar);

  function control(i) { return items[i].querySelector('.it'); }
  function target(i) {
    var h = control(i).getAttribute('href');
    return h && h.charAt(0) === '#' ? document.getElementById(h.slice(1)) : null;
  }

  function layer(i) {
    if (layers[i]) return layers[i];
    var d = items[i].dataset, el;
    if (d.video) {
      el = document.createElement('video');
      el.muted = true; el.loop = true; el.playsInline = true;
      el.setAttribute('muted', ''); el.setAttribute('playsinline', '');
      el.preload = 'none';
      el.poster = d.poster;
    } else {
      el = document.createElement('img');
      el.alt = ''; el.decoding = 'async';
      el.src = d.img || '/assets/j-mark.svg';
      if (!d.img) el.className = 'mark';
    }
    stage.appendChild(el);
    layers[i] = el;
    return el;
  }
  function heroFeed(i) {
    var el = layer(i);
    if (el.tagName === 'VIDEO' && !el.getAttribute('src')) {
      el.preload = 'auto';
      // a phone crops the clip to a tall screen, so it needs the sharp encode too
      el.src = pick(items[i], touch.matches ? 2000 : Math.min(screen.width, innerWidth));
    }
    return el;
  }
  function heroPlay() {
    var el = layers[current];
    layers.forEach(function (l) { if (l && l !== el && l.tagName === 'VIDEO') l.pause(); });
    if (!el || el.tagName !== 'VIDEO') return;
    if (heroPaused || !heroSeen) { el.pause(); return; }
    heroFeed(current);
    quiet(el.play());
  }

  function placeBar(animate) {
    if (current < 0) return;
    var r = control(current).getBoundingClientRect(), o = list.getBoundingClientRect();
    if (!animate) root.classList.add('no-bar');
    bar.style.width = r.width + 'px';
    bar.style.height = r.height + 'px';
    bar.style.transform = 'translate(' + (r.left - o.left) + 'px,' + (r.top - o.top) + 'px)';
    if (!animate) { void bar.offsetWidth; root.classList.remove('no-bar'); }
  }

  function plan() {
    // stills for every other item, nearest first in the direction of travel,
    // then the next clip, then the section the selection points at
    jobs = [];
    var n = items.length, order = [];
    for (var s = 1; s < n; s++) {
      [current + s * dir, current - s * dir].forEach(function (j) {
        if (j >= 0 && j < n && order.indexOf(j) < 0) order.push(j);
      });
    }
    order.forEach(function (j) {
      jobs.push(function (done) {
        if (layers[j]) return done();
        var d = items[j].dataset;
        if (d.poster) loadImage(d.poster, function () { layer(j); done(); });
        else whenReady(layer(j), done);
      });
    });
    if (auto && !touch.matches) {
      [current + dir, current - dir].forEach(function (j) {
        if (j < 0 || j >= n || !items[j].dataset.video) return;
        jobs.push(function (done) {
          if (layers[j] && layers[j].getAttribute('src')) return done();
          whenReady(heroFeed(j), done);
        });
      });
    }
    jobs.push(function (done) { warm(target(current)); done(); });
    pump();
  }

  var dwell = 0;
  function select(i, focus) {
    if (i === current) { if (focus) control(i).focus({ preventScroll: true }); return; }
    var first = current < 0;
    if (!first) { items[current].classList.remove('sel'); dir = i > current ? 1 : -1; }
    current = i;
    items[i].classList.add('sel');
    placeBar(!first);
    var p = items[i].querySelector('p');
    line.textContent = p ? p.textContent : '';
    if (focus) control(i).focus({ preventScroll: true });

    var el = layer(i);
    layers.forEach(function (l) { if (l) l.classList.toggle('on', l === el); });
    if (still) still.classList.toggle('on', i === 0);
    heroPlay();
    if (el.tagName === 'IMG' || (!heroPaused && heroSeen)) hold(el);
    plan();
    // lingering on an item: get its section ready for the click
    clearTimeout(dwell);
    dwell = setTimeout(function () { warm(target(i)); }, 250);
  }

  /* Hover switches after a short pause, and there is a small gap between
     items, so a resting hand on the border does not flicker between two. */
  var hoverT = 0;
  items.forEach(function (li, i) {
    var c = control(i);
    c.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(hoverT);
      hoverT = setTimeout(function () { select(i, true); }, 70);
    });
    c.addEventListener('pointerleave', function () { clearTimeout(hoverT); });
    c.addEventListener('focus', function () { select(i, false); });
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      heroSeen = es[0].isIntersecting;
      heroPlay();
    }, { threshold: 0.4 }).observe(hero);
  }

  document.addEventListener('keydown', function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || !heroSeen || touch.matches) return;
    var k = e.key, n = items.length;
    if (k === 'ArrowDown' || k === 's' || k === 'S') { e.preventDefault(); select((current + 1) % n, true); }
    else if (k === 'ArrowUp' || k === 'w' || k === 'W') { e.preventDefault(); select((current - 1 + n) % n, true); }
    else if (k === 'p' || k === 'P') { heroPaused = !heroPaused; heroPlay(); }
  });

  addEventListener('resize', function () { placeBar(false); });
  if (document.fonts) document.fonts.ready.then(function () { placeBar(false); });

  select(0, false);
  // the rest of the page waits for the first screen
  var firstEl = layers[0].tagName === 'VIDEO' && auto ? layers[0] : (still || layers[0]);
  whenReady(firstEl, openGate);
  go();

  /* ---------- Start ---------- */
  function go() {
    function start() { started = true; pump(); setTimeout(openGate, menu ? 4000 : 0); }
    if (document.readyState === 'complete') start(); else addEventListener('load', start);

    // The dock: shown once the menu has scrolled away, marks the current section
    var dock = document.querySelector('.dock'), heroEl = document.querySelector('.hero');
    if (dock && heroEl && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        root.classList.toggle('docked', es[0].intersectionRatio < 0.12);
      }, { threshold: [0, 0.12, 0.3] }).observe(heroEl);
      var rows = Array.prototype.slice.call(dock.querySelectorAll('li'));
      var secs = rows.map(function (li) { return document.getElementById(li.querySelector('a').hash.slice(1)); });
      var strip = dock.querySelector('ol'), at = -1;
      // the same white bar as the menu, sliding to the current section
      var mark = document.createElement('li');
      mark.className = 'bar';
      mark.setAttribute('aria-hidden', 'true');
      strip.appendChild(mark);
      var moveMark = function (slide) {
        if (at < 0) return;
        var a = rows[at].querySelector('a');
        if (!slide) mark.style.transition = 'none';
        mark.style.width = a.offsetWidth + 'px';
        mark.style.height = a.offsetHeight + 'px';
        mark.style.transform = 'translate(' + a.offsetLeft + 'px,' + a.offsetTop + 'px)';
        if (!slide) { void mark.offsetWidth; mark.style.transition = ''; }
        mark.classList.add('set');
      };
      addEventListener('resize', function () { moveMark(false); });
      if (document.fonts) document.fonts.ready.then(function () { moveMark(false); });
      strip.addEventListener('scroll', function () { strip.classList.toggle('slid', strip.scrollLeft > 4); }, { passive: true });
      var spy = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var k = secs.indexOf(e.target);
          rows.forEach(function (li, i) { li.classList.toggle('on', i === k); });
          var slide = at >= 0;
          at = k;
          moveMark(slide);
          if (strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: rows[k].offsetLeft - 34, behavior: reduce ? 'auto' : 'smooth' });
        });
      }, { rootMargin: '-35% 0px -60% 0px' });
      secs.forEach(function (sec) { spy.observe(sec); });
    }

    // Headings, clips and cards arrive as they scroll into view, once each
    if (!reduce && 'IntersectionObserver' in window) {
      var arrive = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
          e.target.classList.add('in');
          arrive.unobserve(e.target);
        });
      }, { rootMargin: '0px 0px -8% 0px' }), wait = 0;
      Array.prototype.forEach.call(document.querySelectorAll('.sec h2, .tile, .tools > li'), function (el) {
        var it = el.tagName === 'H2' ? (el.querySelector('span') || el.querySelector('img')) : el;
        if (it.tagName === 'IMG') it.classList.add('h-logo');
        if (el.tagName !== 'H2') {
          // neighbours in one row follow each other
          var before = el.previousElementSibling;
          wait = before && before.offsetTop === el.offsetTop ? wait + 0.06 : 0;
          el.style.setProperty('--wait', wait.toFixed(2) + 's');
        }
        it.classList.add('rv');
        arrive.observe(it);
      });
    }

    // WhatsApp: the number is assembled here so it is not in the page source
    var wa = document.querySelector('[data-wa]');
    if (wa) {
      try { wa.href = 'https://wa.me/' + atob(wa.dataset.wa); wa.target = '_blank'; wa.rel = 'noopener'; }
      catch (err) { wa.parentNode.hidden = true; }
    }
    // the email opens a mail app and is copied too, for people without one
    var mail = document.querySelector('[data-copy]');
    if (mail && navigator.clipboard) mail.addEventListener('click', function () {
      navigator.clipboard.writeText(mail.dataset.copy).then(function () {
        mail.classList.add('copied');
        setTimeout(function () { mail.classList.remove('copied'); }, 1800);
      }, function () {});
    });
  }
})();
