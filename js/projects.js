/* ------------------------------------------------------------------
   The projects page.

   Build 4 (his asks, 2026-11-21):
   - The projects sit under their area: a tab for each (CONFIG.projects[].place:
     New Capital, New Cairo), and a swipe sideways changes the area too.
     Lime marks the chosen tab.
   - A card opens through simply its own logo: the logo on the card lifts off
     and grows to the middle of the screen while the page goes to the night
     colour. It stays there while the project page loads (no empty screen
     between the two pages: build 3 showed about a second of it), and the
     project page lets it go (project.js).
   ------------------------------------------------------------------ */

(function () {
  'use strict';
  var N = window.APP, el = N.el;
  if (!N.guard()) return;
  /* 10 Dec 2026: the app restarted by the phone (opened fresh, not from inside the app) within 15 minutes of working on
     a floor: back to that floor page, which puts the agent back where he was (js/project.js) */
  (function () {
    var k = null; try { k = JSON.parse(localStorage.getItem('eli.place') || 'null'); } catch (e) {}
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var fresh = !document.referrer && (!nav || nav.type === 'navigate' || nav.type === 'reload');
    if (k && k.url && fresh && Date.now() - k.at < 15 * 60000 && /^project\.html\?p=[\w%-]+&line=[\w%-]+$/.test(k.url)) location.replace(k.url + '&resume=1');
  }());

  document.title = CONFIG.brand.name + ' — Projects';
  var app = document.getElementById('app');
  app.appendChild(N.header([{ label: 'Projects' }]));

  /* build 10: Main Marks' projects page (.pick-intro): the label, the group's name as the title, its one line */
  var main = el('main', 'pj picker');
  var intro = el('section', 'pj-intro pick-intro');
  intro.appendChild(el('p', 'eyebrow', 'Choose a project'));
  var h1 = el('h1', 'pick-title');
  h1.appendChild(document.createTextNode('Eliwah '));
  h1.appendChild(el('span', 'slash', '/'));
  h1.appendChild(document.createTextNode(' Group'));
  intro.appendChild(h1);
  intro.appendChild(el('p', 'pick-lede', CONFIG.brand.tagline + '.'));
  main.appendChild(intro);

  /* the areas, in the order the projects are listed */
  var places = [];
  CONFIG.projects.forEach(function (p) { if (places.indexOf(p.place) < 0) places.push(p.place); });
  /* the area last looked at, so Back from a project lands on its tab (this tab of the browser only) */
  var PLACE_KEY = 'eliwah.place';
  var cur = 0;
  try { cur = Math.max(0, places.indexOf(sessionStorage.getItem(PLACE_KEY))); } catch (e) { /* the first */ }

  var tabs = el('div', 'pj-tabs'), thumb = el('span', 'pj-thumb'), track = el('div', 'pj-track');
  var tabBtns = [], panels = [];
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Area');
  tabs.style.setProperty('--n', places.length);
  tabs.appendChild(thumb);
  places.forEach(function (pl, i) {
    var list = CONFIG.projects.filter(function (p) { return p.place === pl; }).sort(function (x, y) { function k(p) { return p.first ? -1 : p.soon ? 1 : 0; } return k(x) - k(y); })   /* 9 Dec, his word: a Coming soon card last; build 41: unless config says first */;
    var b = el('button', 'pj-tab');
    b.type = 'button';
    b.id = 'pj-tab-' + i;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-controls', 'pj-panel-' + i);
    b.appendChild(el('span', 'pt-name', pl));
    b.appendChild(el('span', 'pt-n', String(list.length)));
    b.addEventListener('click', function () { show(i, true); });
    tabs.appendChild(b);
    tabBtns.push(b);

    var panel = el('section', 'pj-panel');
    panel.id = 'pj-panel-' + i;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', b.id);
    var grid = el('div', 'pj-grid');
    list.forEach(function (p) { grid.appendChild(card(p)); });
    panel.appendChild(grid);
    track.appendChild(panel);
    panels.push(panel);
  });
  if (places.length > 1) main.appendChild(tabs);     /* one area only: no tabs */
  main.appendChild(track);
  main.appendChild(N.footer());
  app.appendChild(main);
  app.appendChild(N.salesBar());

  N.arrive(CONFIG.projects.map(function (x) { return x.card; }));

  /* 12 Dec 2026, his report ("when I select a project the project render does not open right away"): the project
     page waits for its render behind the project's logo (up to 2.5 s, so a phone never shows an empty frame), and on
     a first visit the render was only fetched after the tap (filmed: ~1.1 s on the logo at 4G speed). Now the
     render starts the moment a finger touches the card (fetching every render ahead was measured to slow a page on a
     slow connection, so it is not done); project.html also asks for its render first, at top priority. */
  var warmed = {};
  function warm(p) {
    if (!p || p.soon || warmed[p.id]) return;
    warmed[p.id] = true;
    /* the render only: measured, fetching more ahead competed with the page on a slow connection */
    [p.stage && p.stage.img].filter(Boolean).forEach(function (src) {
      var im = new Image(); im.decoding = 'async'; im.src = src;
    });
  }

  /* ---- tabs and swipe -------------------------------------------------
     The areas sit side by side in one row that scrolls sideways and snaps:
     the phone's own swipe, following the finger. The tab's thumb follows the
     row as it moves. The row is as tall as the area on screen, so New Cairo's
     one card has no empty page under it. */
  var moving = false, touching = false, settleT = 0, raf = 0, target = -1;
  function wide() { return track.clientWidth || 1; }
  function at() { return track.scrollLeft / wide(); }
  function paintThumb(t) { thumb.style.transform = 'translateX(' + (t * 100).toFixed(2) + '%)'; }
  function mark(i) {
    cur = i;
    tabBtns.forEach(function (b, k) {
      b.setAttribute('aria-selected', String(k === i));
      b.tabIndex = k === i ? 0 : -1;
    });
    try { sessionStorage.setItem(PLACE_KEY, places[i]); } catch (e) { /* this visit only */ }
  }
  function fit() { track.style.height = panels[cur].offsetHeight + 'px'; }
  /* while moving: as tall as the tallest area, so neither is cut mid-swipe */
  function open() { track.style.height = Math.max.apply(null, panels.map(function (p) { return p.offsetHeight; })) + 'px'; }
  function rest() {
    panels.forEach(function (pn, k) { pn.inert = k !== cur; });   /* the area off screen takes no tap and no Tab key */
  }
  function show(i, smooth) {
    if (i === cur && Math.abs(track.scrollLeft - i * wide()) < 2) return;
    open();
    panels.forEach(function (pn) { pn.inert = false; });
    mark(i);
    target = i;                                   /* the tab tapped stays lime while the row slides to it */
    track.scrollTo({ left: i * wide(), behavior: smooth && !N.reduced ? 'smooth' : 'auto' });
    if (!smooth || N.reduced) { paintThumb(i); settle(); }
  }
  /* at rest: fit the row to the area now on screen. If the page was scrolled
     down into the last area, glide back up to the tabs FIRST, then fit
     (fitting first would cut the page under the reader and make it jump). */
  var from = -1;   /* the area a swipe started on */
  function settle() {
    if (touching) return;
    var t = at(), i = Math.round(t);
    if (Math.abs(t - i) > 0.02) return;                       /* still snapping: the next scroll settles it */
    var changed = i !== (from < 0 ? cur : from);              /* 9 Dec 2026 fix: only a NEW area may glide the page up */
    from = -1;
    moving = false;
    target = -1;
    mark(Math.max(0, Math.min(panels.length - 1, i)));
    paintThumb(cur);
    rest();
    var cut = track.offsetHeight - panels[cur].offsetHeight;
    var room = document.documentElement.scrollHeight - cut - innerHeight;
    var tabsTop = tabs.getBoundingClientRect().top + scrollY - 12;
    /* 9 Dec 2026, his report ("when I scroll down, it pushes me to scroll up"): an up-down swipe over the cards ended
       here too (touchend) and the page was glided back to the tabs every time. Now: back to the tabs only when the
       reader moved to ANOTHER area; otherwise only as far as the page must, so it is never cut under the reader. */
    var to = Math.max(0, changed ? Math.min(scrollY, room, tabsTop) : Math.min(scrollY, room));
    if (to < scrollY - 1) {
      window.scrollTo({ top: to, behavior: N.reduced ? 'auto' : 'smooth' });
      var t0 = Date.now();
      (function wait() { if (Math.abs(scrollY - to) < 2 || Date.now() - t0 > 900) fit(); else requestAnimationFrame(wait); }());
    } else fit();
  }
  track.addEventListener('scroll', function () {
    if (!moving) { moving = true; from = cur; open(); panels.forEach(function (pn) { pn.inert = false; }); }
    if (!raf) raf = requestAnimationFrame(function () {
      raf = 0;
      var t = at();
      paintThumb(t);
      var i = Math.round(t);
      if (target < 0 && i !== cur && i >= 0 && i < panels.length) mark(i);
    });
    clearTimeout(settleT);
    settleT = setTimeout(settle, 140);
  }, { passive: true });
  if ('onscrollend' in window) track.addEventListener('scrollend', function () { clearTimeout(settleT); settle(); });
  track.addEventListener('touchstart', function () { touching = true; }, { passive: true });
  function lift() { touching = false; clearTimeout(settleT); if (moving) settleT = setTimeout(settle, 140); }   /* a plain up-down swipe moved no area: nothing to settle */
  track.addEventListener('touchend', lift, { passive: true });
  track.addEventListener('touchcancel', lift, { passive: true });
  tabs.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    var i = Math.max(0, Math.min(places.length - 1, cur + d));
    show(i, true);
    tabBtns[i].focus();
  });
  window.addEventListener('resize', function () {
    track.scrollLeft = cur * wide();
    paintThumb(cur);
    fit();
  });
  /* fonts arriving change a card's height: keep the row fitted */
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(function () { if (!moving && !touching) fit(); });
    panels.forEach(function (pn) { ro.observe(pn); });
  }
  /* the first frame: on the area last looked at, already in place */
  mark(cur);
  track.scrollLeft = cur * wide();
  paintThumb(cur);
  rest();
  fit();

  /* build 22 (his word, 12 Dec 2026: the whole render, and the render IS the picture space: no blur, no bars, no crop):
     the frame is 6:5, the shape of his project renders; a render of another shape gets a frame of its own shape, so it
     always fills its frame whole */
  function shotFit(box, im) {
    function fit() { if (im.naturalWidth && im.naturalHeight) box.style.aspectRatio = im.naturalWidth + ' / ' + im.naturalHeight; }
    im.addEventListener('load', fit);
    fit();
  }

  /* ---- a card ------------------------------------------------------- */
  var busy = false;
  function card(p) {
    /* a project not yet read (p.soon) is shown, never opened */
    if (p.soon) return soonCard(p);
    /* build 10: Main Marks' project card (.mm-card.feature), every project at the same size: the picture
       with its kind on a tag, the band with the project's logo, then where, what, four facts and the way in */
    var a = el('a', 'pj-card mm-card feature');
    a.href = 'project.html?p=' + encodeURIComponent(p.id);
    a.setAttribute('data-own', '');               /* opens through its own logo, not the plain veil */
    a.setAttribute('aria-label', 'Open ' + p.name);

    var pic = el('div', 'c-shot');
    var im = new Image();
    /* 10 Dec 2026: on a phone's first visit a picture arrives in strips; it now shows only once whole, faded in */
    im.onload = function () { im.classList.add('is-in'); };
    im.src = p.card; im.alt = p.name + ', ' + p.place;
    if (im.complete && im.naturalWidth) im.classList.add('is-in');
    pic.appendChild(im);
    shotFit(pic, im);
    pic.appendChild(el('span', 'c-kind', p.cardKind || p.kind));
    a.appendChild(pic);

    var side = el('div', 'c-side');
    var band = el('div', 'c-band');
    var lock = el('div', 'pj-lock');
    lock.appendChild(N.inlineSvg(p.logo, 'project-logo'));
    band.appendChild(lock);
    band.appendChild(el('span', 'c-tagline', p.name));
    side.appendChild(band);
    var meta = el('div', 'c-meta');
    var place = el('div', 'c-place');
    place.appendChild(el('span', 'c-dot'));
    place.appendChild(el('span', null, [p.place, p.where].join(' · ')));
    meta.appendChild(place);
    /* build 22 (his brief): Main Marks' card, a short description first, then the few details chosen for the card */
    if (p.blurb) meta.appendChild(el('p', 'c-blurb', p.blurb));
    var dl = el('dl', 'c-facts');
    (p.cardFacts || p.facts).slice(0, 4).forEach(function (f) {
      var w = el('div');
      w.appendChild(el('dt', null, f.k));
      w.appendChild(el('dd', null, f.v));
      dl.appendChild(w);
    });
    meta.appendChild(dl);
    var go = el('div', 'c-go');
    go.appendChild(el('span', null, 'Open ' + p.name));
    go.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>');
    meta.appendChild(go);
    side.appendChild(meta);
    a.appendChild(side);

    /* a finger on the card: its project's pictures first (see warm above) */
    a.addEventListener('pointerdown', function () { warm(p); }, { passive: true });
    a.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if (moving) return;                         /* a swipe that ends on a card is not a tap */
      build(p, a, a.href);
    });
    return a;
  }

  /* the same card, its picture dimmed, with one line where "Open" would be */
  function soonCard(p) {
    /* build 10: Main Marks' Coming-soon card (the h:rs rule, build 182): the same card, dimmed, one line where "Open" would be */
    var d = el('div', 'pj-card mm-card feature soon');
    var pic = el('div', 'c-shot');
    var im = new Image();
    /* 10 Dec 2026: on a phone's first visit a picture arrives in strips; it now shows only once whole, faded in */
    im.onload = function () { im.classList.add('is-in'); };
    im.src = p.card; im.alt = p.name + ', ' + p.place;
    if (im.complete && im.naturalWidth) im.classList.add('is-in');
    pic.appendChild(im);
    shotFit(pic, im);
    pic.appendChild(el('span', 'c-kind', p.cardKind || 'Coming soon'));   /* build 22: his type word; Coming soon stays at the foot */
    d.appendChild(pic);
    var side = el('div', 'c-side');
    var band = el('div', 'c-band');
    var lock = el('div', 'pj-lock');
    lock.appendChild(N.inlineSvg(p.logo, 'project-logo'));
    band.appendChild(lock);
    band.appendChild(el('span', 'c-tagline', p.name));
    side.appendChild(band);
    var meta = el('div', 'c-meta');
    var place = el('div', 'c-place');
    place.appendChild(el('span', 'c-dot'));
    place.appendChild(el('span', null, [p.place, p.where].join(' · ')));
    meta.appendChild(place);
    if (p.blurb) meta.appendChild(el('p', 'c-blurb', p.blurb));
    meta.appendChild(el('div', 'c-go c-go-soon', 'Coming soon'));
    side.appendChild(meta);
    d.appendChild(side);
    return d;
  }


  /* ---- the card's logo grows to the middle ------------------------------
       0.00-0.50  the page goes to the night colour (p.ci.ground)
       0.00-0.72  the card's own logo lifts off the card and grows to the middle
       0.82       the project page is asked for (after the logo has landed:
                  asked sooner, a fast line could freeze it mid-flight). It STAYS: the frame
                  around the page (N.frameBg, the demo's iPhone) and the project
                  page's first frame (project.html) paint the same logo in the
                  same place, so the hand-over has no empty screen and no blink.
                  The project page lets it go as its veil lifts (project.js).
     Only transform and opacity move. A timer hands over, never an animation
     event. Reduced motion: the night colour and the logo, no travel. */
  function build(p, a, href) {
    if (busy) return;
    busy = true;
    var box = a.querySelector('.pj-lock .project-logo');   /* build 10: the logo now stands in the card's band */
    var from = box && box.querySelector('svg');
    var r0 = from ? from.getBoundingClientRect() : null;
    var o = el('div', 'vbuild');
    o.setAttribute('aria-hidden', 'true');
    o.style.setProperty('--vb-ground', p.ci.ground);
    o.appendChild(el('div', 'vb-ground'));
    var enter = { id: p.id, ground: p.ci.ground };
    if (r0 && r0.width && r0.height) {
      var aspect = r0.width / r0.height;
      var H = Math.min(120, Math.min(innerWidth * 0.72, 380) / aspect), W = H * aspect;
      var L = Math.round((innerWidth - W) / 2), T = Math.round(innerHeight * 0.47 - H / 2);
      var logo = from.cloneNode(true);
      logo.setAttribute('class', 'vb-logo');
      logo.style.cssText = 'left:' + L + 'px;top:' + T + 'px;width:' + W.toFixed(2) + 'px;height:' + H.toFixed(2) + 'px;' +
        'transform:translate(' + (r0.left - L).toFixed(2) + 'px,' + (r0.top - T).toFixed(2) + 'px) scale(' + (r0.height / H).toFixed(4) + ')';
      o.appendChild(logo);
      enter.logo = box.innerHTML;
      enter.rect = { l: L, t: T, w: +W.toFixed(2), h: +H.toFixed(2) };
      enter.src = new URL(p.logo, location.href).href;
    }
    document.body.appendChild(o);
    if (logo) box.style.visibility = 'hidden';     /* one logo on screen, never two */
    N.frameBg(p.ci.ground, enter.rect ? { src: enter.src, rect: enter.rect } : null);
    void o.offsetWidth;
    o.classList.add('is-in');
    if (logo) logo.style.transform = 'none';
    try { sessionStorage.setItem('app.enter', JSON.stringify(enter)); } catch (e) {
      try { sessionStorage.setItem('app.enter', JSON.stringify({ id: p.id, ground: p.ci.ground })); } catch (e2) { /* arrives plain */ }
    }
    /* 10 Dec 2026, his report ("when I try to enter 9MC the first time, the 9MC image does not show"): the project's
       picture (99 Mall's is 300 KB) is asked for NOW, during the hand-over, so it is on its way, or already here, when
       the project page opens */
    if (p.stage && p.stage.img) { var pre = new Image(); pre.src = p.stage.img; }
    setTimeout(function () { location.assign(href); }, N.reduced ? 320 : 460);   /* 12 Dec 2026: was 820 (the logo now lands in .42 s) */
  }

  /* back to this page from the project (the browser kept it as it was): no logo left standing */
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    [].forEach.call(document.querySelectorAll('.vbuild'), function (o) { o.remove(); });
    [].forEach.call(document.querySelectorAll('.pj-lock .project-logo'), function (s) { s.style.visibility = ''; });
    N.frameBg('');
    busy = false;
  });
}());
