/* ------------------------------------------------------------------
   A project page. THE CHOOSER (Muhanad's rule, from Moray): the project
   picture with its lights off, and one card per LINE (product type);
   each card switches on the PARTS of the project that hold its type.
   A part is whatever the project is made of: buildings (Moray: each
   line lit its buildings), floors (Najm's VELN, one building, one use
   per floor: Commercial lit the ground and first floors), or zones.
   The light is the same picture at full strength, cut to each part's
   outline (CONFIG stage.parts), so nothing moves but the lights.

   Phone: the cards are a swipe row; the card at the centre is lit.
   Wider: pointing at (or focusing) a card lights it; at rest the whole
   building is on.
   ------------------------------------------------------------------ */

(function () {
  'use strict';
  var N = window.APP, el = N.el;
  if (!N.guard()) return;

  var q = new URLSearchParams(location.search);
  var p = CONFIG.projects.filter(function (x) { return x.id === q.get('p') && !x.soon; })[0];
  /* fail closed: an unknown project (or one not yet opened) is not guessed at */
  if (!p) { location.replace('projects.html'); return; }
  var line = p.lines.filter(function (l) { return l.id === q.get('line'); })[0] || null;

  document.title = p.name + (line ? ' · ' + line.name : '') + ' — ' + CONFIG.brand.name;
  var SVG = 'http://www.w3.org/2000/svg';
  var st = p.stage;
  var app = document.getElementById('app');
  var crumbs = [{ label: 'Projects', href: 'projects.html' }, { label: p.name, href: line ? 'project.html?p=' + p.id : null }];
  if (line) { crumbs.push({ label: line.name }); document.body.classList.add('is-line'); }
  app.appendChild(N.header(crumbs));

  /* filled by stage(), so declared (and set) before it runs */
  var partsG = {}, marker, tag, lineReady = null;
  /* build 22: the place a reopened floor page is being put back to (null when not restoring), and whether the live list
     is still being read: its redraw then keeps that place instead of wherever the page is at that instant */
  var restoreY = null, reading = false;
  /* hold the page at y while it grows (a redrawn page is short until its plan picture is decoded), up to ms; a finger,
     wheel or key ends it at once */
  function holdScroll(y, ms) {
    var t0 = Date.now(), held = 0, off = false;
    function stop() { off = true; }
    ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, stop, { once: true, passive: true }); });
    (function put() {
      if (off) return;
      if (Math.abs(window.scrollY - y) > 1) { window.scrollTo(0, y); held = 0; } else held++;
      if (Date.now() - t0 < ms && held < 4) setTimeout(put, 120);
    }());
  }
  /* fail closed: only these words are sellable; any other status is not */
  var SELLABLE = { Available: true };
  var swipe = window.matchMedia('(max-width: 760px)');
  var main = el('main', 'pr');
  /* the project's logo sits ON its picture (Eliwah build 2): it reads on the
     render in day and night alike. Build 10 (Main Marks' layout): on the project page the picture runs
     edge to edge above the line cards (.a-stage); on a line page it is step 1's picture (.q-hero) */
  var stg = stage();
  stg.appendChild(lockup());
  if (line) { document.body.classList.add('is-qflow'); main.appendChild(linePage(line)); }
  else { main.classList.add('chooser'); document.body.classList.add('is-chooser'); main.appendChild(stg); main.appendChild(chooser()); }
  app.appendChild(main);
  app.appendChild(N.salesBar());

  /* ---- the building ---------------------------------------------------- */
  function stage() {
    var wrap = el('section', 'stage');
    /* each project's picture keeps its own shape (a tower is tall, a mall is wide) */
    wrap.style.aspectRatio = st.view[2] + ' / ' + st.view[3];
    wrap.style.setProperty('--stage-ar', st.view[2] + ' / ' + st.view[3]);
    var svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', st.view.join(' '));
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', p.name + (st.still ? '' : ', lit part by part by use'));
    /* a still stage (st.still): the picture as rendered, nothing lights or moves */
    if (st.still) {
      svg.appendChild(img('base', 'none'));
      wrap.appendChild(svg);
      marker = el('span'); tag = el('span');
      return wrap;
    }
    var defs = document.createElementNS(SVG, 'defs');
    /* lights off (Eliwah build 2): a blue evening that KEEPS its colour, never a
       grey picture (his rule: a darkened grey picture with glowing bands reads as
       low quality, Main Marks 2026-11-15) */
    defs.innerHTML =
      '<filter id="off" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values=".82"/>' +
      '<feComponentTransfer><feFuncR type="linear" slope=".40"/><feFuncG type="linear" slope=".45"/><feFuncB type="linear" slope=".60" intercept=".015"/></feComponentTransfer></filter>' +
      /* lights on: the picture as rendered, a touch brighter and warmer */
      '<filter id="on" color-interpolation-filters="sRGB"><feComponentTransfer><feFuncR type="linear" slope="1.08"/><feFuncG type="linear" slope="1.04"/><feFuncB type="linear" slope=".98"/></feComponentTransfer></filter>' +
      /* the light's edge is soft, so a measured outline never reads as a box */
      '<filter id="soft" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="' + (st.soft || 3.5) + '"/></filter>';
    Object.keys(st.parts).forEach(function (f) {
      var c = document.createElementNS(SVG, 'mask');
      c.setAttribute('id', 'fl-' + f);
      c.setAttribute('maskUnits', 'userSpaceOnUse');
      c.setAttribute('x', 0); c.setAttribute('y', 0); c.setAttribute('width', st.w); c.setAttribute('height', st.h);
      var poly = document.createElementNS(SVG, 'polygon');
      poly.setAttribute('points', st.parts[f].map(function (pt) { return pt.join(','); }).join(' '));
      poly.setAttribute('fill', '#fff');
      poly.setAttribute('filter', 'url(#soft)');
      c.appendChild(poly);
      defs.appendChild(c);
    });
    svg.appendChild(defs);
    svg.appendChild(img('base', 'url(#off)'));
    Object.keys(st.parts).forEach(function (f) {
      var g = document.createElementNS(SVG, 'g');
      g.setAttribute('class', 'floor');
      /* build 8: a part shown as a WHOLE picture (his Nano Banana render, st.whole) is not cut to its outline */
      if (!(st.whole && st.whole.indexOf(f) >= 0)) g.setAttribute('mask', 'url(#fl-' + f + ')');
      g.setAttribute('data-part', f);
      /* build 8: a part with its own lit picture (the evening picture + only the light of an AI render,
         scripts/ai-light.js) shows that, as it is; otherwise the picture, brightened */
      var li = img('lit', st.lit && st.lit[f] ? 'none' : 'url(#on)');
      if (st.lit && st.lit[f]) li.setAttribute('href', st.lit[f]);
      g.appendChild(li);
      /* the switch-on: a soft band of light runs along the floor once */
      var run = document.createElementNS(SVG, 'rect');
      run.setAttribute('class', 'run');
      run.setAttribute('x', st.view[0] - 400); run.setAttribute('y', 0);
      run.setAttribute('width', 400); run.setAttribute('height', st.h);
      g.appendChild(run);
      svg.appendChild(g);
      partsG[f] = g;
    });
    defs.insertAdjacentHTML('beforeend', '<linearGradient id="runG" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".7" stop-color="#FFE9C2" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>');
    wrap.appendChild(svg);

    /* the client's mark marks the lit parts, at their right-hand end */
    marker = el('span', 'marker');
    marker.appendChild(el('i'));               /* a small lime dot: lime's one place on the picture */
    wrap.appendChild(marker);
    /* names what is lit, so a light on a phone is never a puzzle */
    tag = el('span', 'stage-tag');
    tag.setAttribute('aria-live', 'polite');
    wrap.appendChild(tag);
    return wrap;
  }
  function img(cls, filter) {
    var i = document.createElementNS(SVG, 'image');
    i.setAttribute('href', st.img);
    i.setAttribute('x', 0); i.setAttribute('y', 0);
    i.setAttribute('width', st.w); i.setAttribute('height', st.h);
    i.setAttribute('class', cls);
    i.setAttribute('filter', filter);
    return i;
  }

  /* where a line is, in words: its own (l.where, "Ground + first floors"),
     or its parts' names joined */
  function floorsLabel(l) {
    return l.where || l.parts.map(function (f) { return st.partName[f]; }).join(' + ');
  }

  /* where the marker sits: the right-hand end of the lit floors, in % of the stage */
  function markAt(floors) {
    var xs = [], ys = [];
    floors.forEach(function (f) { st.parts[f].forEach(function (pt) { xs.push(pt[0]); ys.push(pt[1]); }); });
    var x = Math.max.apply(null, xs), y = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    /* the stage crops with "slice": map through the box the browser actually shows */
    var pic = document.querySelector('.stage svg');
    if (!pic) return null;                       /* no picture on the page: no marker, and never a stopped page */
    var box = pic.getBoundingClientRect();
    var v = st.view, s = Math.max(box.width / v[2], box.height / v[3]);
    var ox = (box.width - v[2] * s) / 2, oy = (box.height - v[3] * s) / 2;
    /* just inside the floor's end, never past the stage's edge */
    return { x: Math.min(box.width - 16, ox + (x - v[0]) * s - 14), y: oy + (y - v[1]) * s };
  }

  /* id: a line ('commercial'), every part ('*'), or ONE part of the open
     line ('f:ground'): on a line's page the chosen plan's part is the only light */
  var litNow = null;
  function light(id) {
    if (id === litNow) return;
    litNow = id;
    /* build 12 (9 Dec 2026, his word: "close 9MC and EMC lights"): a project with lights: false keeps its picture
       plain everywhere, as a still stage does; only the cards say which line is chosen */
    if (st.still || p.lights === false) {
      [].forEach.call(document.querySelectorAll('.l-card, .l-dot'), function (n) {
        n.classList.toggle('is-on', n.getAttribute('data-line') === id);
      });
      return;
    }
    var one = /^f:/.test(String(id)) ? String(id).slice(2) : null;
    var l = one ? line : p.lines.filter(function (x) { return x.id === id; })[0];
    var on = one ? one.split(',') : l ? l.parts : (id === '*' ? Object.keys(st.parts) : []);
    Object.keys(partsG).forEach(function (f) {
      var g = partsG[f], want = on.indexOf(f) >= 0;
      if (want && !g.classList.contains('on')) {
        /* in the stage's own order (from the street up, or left to right), one after the other */
        var order = (st.order || Object.keys(st.parts)).filter(function (x) { return on.indexOf(x) >= 0; });
        g.style.setProperty('--delay', (order.indexOf(f) * 0.14) + 's');
        g.classList.remove('on'); void g.getBBox(); g.classList.add('on');
      } else if (!want) g.classList.remove('on');
    });
    var m = l ? markAt(on) : null;
    if (m) {
      marker.style.transform = 'translate(' + m.x + 'px,' + m.y + 'px)';
      marker.classList.add('on');
      tag.textContent = l.name + ' · ' + (one ? st.partName[on[0]] : floorsLabel(l));
      tag.classList.add('on');
    } else {
      marker.classList.remove('on');
      tag.classList.remove('on');
    }
    [].forEach.call(document.querySelectorAll('.l-card, .l-dot'), function (n) {
      n.classList.toggle('is-on', n.getAttribute('data-line') === id);
    });
  }

  function lockup() {
    var w = el('div', 'pr-lock');
    w.appendChild(N.inlineSvg(p.logo, 'project-logo'));
    return w;
  }

  /* ---- the cards: Main Marks' line cards (build 10) -----------------------
     Each card: the line's picture, a band with the project's logo and the line's name, then what it sells,
     ONE fact (Main Marks build 193: the unit sizes, from the unit list) and "Open <line>" with the long
     arrow. On a phone a swipe row, 72% wide, the centred card lit; square dots under it. */
  /* the plans of a line, in the book's order */
  function linePlans(l) {
    var book = window.UNITS && window.UNITS[p.id];
    if (!book || !book.plans) return [];
    return (book.order || Object.keys(book.plans)).filter(function (id) {
      var pl = book.plans[id];
      return pl && String(pl.part).split(',').every(function (x) { return l.parts.indexOf(x) >= 0; }) && (!pl.lines || pl.lines.indexOf(l.id) >= 0);
    }).map(function (id) { return book.plans[id]; });
  }
  function m2(n) { return (Math.round(n * 10) / 10).toLocaleString('en-US'); }
  function sizes(l) {
    var a = [];
    linePlans(l).forEach(function (pl) { pl.units.forEach(function (u) { if (sellable(u) && u.m2) a.push(u.m2); }); });
    if (!a.length) return null;
    var lo = Math.min.apply(null, a), hi = Math.max.apply(null, a);
    return lo === hi ? m2(lo) + ' m²' : m2(lo) + ' – ' + m2(hi) + ' m²';
  }
  function chooser() {
    var wrap = el('div', 'lines-wrap');
    var s = el('section', 'panel lines-panel');
    var head = el('div', 'panel-head');
    head.appendChild(el('h2', null, 'What are you selling?'));
    head.appendChild(el('span', 'pill', 'Choose a line'));
    s.appendChild(head);
    var row = el('div', 'l-cards');
    p.lines.forEach(function (l) { row.appendChild(lineCard(l)); });
    s.appendChild(row);
    var dots = el('div', 'l-dots');
    p.lines.forEach(function (l, i) {
      var d = el('button', 'l-dot');
      d.type = 'button';
      d.setAttribute('data-line', l.id);
      d.setAttribute('aria-label', 'Show ' + l.name);
      d.addEventListener('click', function () { centre(i); });
      dots.appendChild(d);
    });
    s.appendChild(dots);
    wrap.appendChild(s);
    wrap.appendChild(N.footer());
    return wrap;
  }

  function lineCard(l) {
    var a = el('a', 'l-card');
    a.href = 'project.html?p=' + encodeURIComponent(p.id) + '&line=' + encodeURIComponent(l.id);
    a.setAttribute('data-line', l.id);
    a.setAttribute('aria-label', 'Open ' + l.name);
    var top = el('div', 'l-top');
    var pic = el('div', 'l-shot');
    var im = new Image(); im.src = l.pic; im.alt = '';
    pic.appendChild(im);
    /* build 22 (his word): the frame is 16:9, the shape of his renders; another shape gets a frame of its own shape, whole */
    im.addEventListener('load', function () { if (im.naturalWidth) pic.style.aspectRatio = im.naturalWidth + ' / ' + im.naturalHeight; });
    top.appendChild(pic);
    var band = el('div', 'l-band lc-band');
    band.appendChild(N.inlineSvg(p.logo, 'lc-logo'));
    band.appendChild(el('span', 'lc-sub', l.name));
    top.appendChild(band);
    a.appendChild(top);
    var m = el('div', 'l-meta');
    m.appendChild(el('p', 'l-kind', l.kind));
    var dl = el('dl', 'c-facts');
    var w = el('div');
    var sz = sizes(l);
    w.appendChild(el('dt', null, sz ? 'Unit sizes' : 'Floors'));
    w.appendChild(el('dd', null, sz || floorsLabel(l)));
    dl.appendChild(w);
    m.appendChild(dl);
    var go = el('div', 'l-go');
    go.appendChild(el('span', null, 'Open ' + l.name));
    go.insertAdjacentHTML('beforeend', '<svg class="l-go-arrow" viewBox="0 0 64 12" preserveAspectRatio="xMaxYMid meet" aria-hidden="true"><path d="M0 6h62M56 1l6 5-6 5" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>');
    m.appendChild(go);
    a.appendChild(m);
    a.addEventListener('mouseenter', function () { if (!swipe.matches) light(l.id); });
    a.addEventListener('mouseleave', function () { if (!swipe.matches) light('*'); });
    a.addEventListener('focus', function () { light(l.id); });
    return a;
  }

  /* ---- a phone: the card at the centre of the row is the one lit ----- */
  function centre(i) {
    var row = document.querySelector('.l-cards'), c = row && row.children[i];
    if (c) row.scrollTo({ left: c.offsetLeft - (row.clientWidth - c.offsetWidth) / 2, behavior: N.reduced ? 'auto' : 'smooth' });
  }
  function pick() {
    var row = document.querySelector('.l-cards');
    if (!row || !swipe.matches) return;
    var mid = row.scrollLeft + row.clientWidth / 2, best = null, bd = Infinity;
    [].forEach.call(row.children, function (c) {
      var d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid);
      /* how far from the centre: the cards either side dim with it */
      c.style.setProperty('--f', Math.min(1, d / c.offsetWidth).toFixed(3));
      if (d < bd) { bd = d; best = c; }
    });
    if (best) light(best.getAttribute('data-line'));
  }

  /* ---- a line's own page: 1 Plan (a floor, or a building's floor) ->
     2 Unit (glowing on the client's printed plan) -> 3 Unit details
     (Main Marks' line page, Qomor's numbered steps). One path to a unit:
     the drawing and the tiles both end in pickUnit().
     The plans are js/units.js: UNITS[project id].plans[plan id] =
     { part, name, code, img, w, h, units: [{ no, m2, status, poly }] },
     made by scripts/make-units.js from the client's plan PDFs. -------- */
  function sellable(u) { return SELLABLE[u.status] === true; }
  /* 17 Dec 2026, his word: a unit the list marks Reserved or On hold SHOWS, in its own colour, and is never offered.
     Only these words show; Sold, a blank, a typo or a removed row still hides the unit. Never sellable (fail closed). */
  function heldKind(u) { var s = String(u.status || '').trim(); return /^reserved$/i.test(s) ? 'Reserved' : /^(on[\s-]*)?hold$|^held$/i.test(s) ? 'On hold' : ''; }
  function delivered(l) { var f = l.facts.filter(function (x) { return x.k === 'Delivered'; })[0]; return f ? f.v : ''; }
  function range(list) {
    var a = list.map(function (u) { return u.m2; }).filter(Boolean);
    return a.length ? Math.min.apply(null, a) + ' to ' + Math.max.apply(null, a) + ' m²' : '';
  }
  function unitName(pl, u) { return u.code || (pl.code + '-' + u.no); }

  /* LIVE STATUS (Circle, build 9): book.live = the client's unit list, read through its own Apps
     Script web app. Each unit's status (and area) is taken from the row with its code. A unit the
     list does not name, or names with a word other than "Available", is not sellable (fail closed).
     If the list cannot be read, the statuses saved with the build (book.asOf) stay, and the page
     says so. Read once per page. */
  /* book.live may also be a LIST of links, tried in order (9MC and EMC, build 9: the published
     sheets the old offer app reads; a sheet answers in CSV, read as one tab). Each link gets its
     own 8 s, so a stalled first link does not starve the next. */
  /* BUILD 19: the reader itself is js/live-lists.js (the same code, shared with the inventory download) */
  function readLive(book) { return window.ELI_LIVE.readLive(book); }


  /* ---- a line's own page, laid out EXACTLY as Main Marks' (build 10, 8 Dec 2026; js/lineflow.js there):
       the line's mark and what it sells; the sync bar (when the list was read, how many, how many available);
       1 Floor   the project's picture with the floor's part lit, then Main Marks' floor cards
       2 Unit    the panel: floor and sort, the client's plan with the available units glowing, the key,
                 where the drawing is from, then the unit rows
       3 Unit details  Main Marks' unit card (two columns of label and value). No price until his word.
     Every floor of the line is shown (his word: "all the layouts placed"); a floor with nothing available is
     dimmed, as in Main Marks, and still opens its plan. A unit on the list that is not traced yet is in the
     rows and opens its card; it glows on the plan once Muhanad has traced it. -------------------------- */
  /* (inside the function: the page is drawn before a var further down this file is set) */
  function useOf(l) {
    var USE = { commercial: ['Shop', 'shops'], clinics: ['Clinic', 'clinics'], medical: ['Clinic', 'clinics'], admin: ['Office', 'offices'], apartments: ['Apartment', 'apartments'] };
    return USE[l.id] || ['Unit', 'units'];
  }
  function fmtDay(iso) { return iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''; }
  function natural(a, b) { return String(a.code).localeCompare(String(b.code), 'en', { numeric: true }); }

  function linePage(l) {
    var book = window.UNITS && window.UNITS[p.id];
    var who = CONFIG.brand.short || CONFIG.brand.name;
    var use = useOf(l);
    var s = el('div', 'q');
    s.setAttribute('data-line', l.id);
    /* a live book: read the list once, then draw this page again with what it says.
       10 Dec 2026, his report ("when I zoom in and wait a while, the page reloaded to its beginning"): the list can
       take up to ~30 s (99 Mall), and its answer REBUILT the page under the agent: the zoom, the plan's place and the
       page's scroll were lost. Now: if the list says what the page already shows (each unit's status, area and the
       price shown), only the "Updated" line changes and nothing moves. If something did change, the page is drawn
       again and keeps the floor, the unit or the units chosen together, the zoom, the plan's place and the scroll. */
    if (book && (book.live || Object.keys(book.plans || {}).some(function (k) { return book.plans[k].liveList; })) && book.fresh === undefined) {
      book.fresh = null;
      reading = true;
      var shown = function () {
        return Object.keys(book.plans).map(function (k) {
          var pl = book.plans[k];
          return pl.units.map(function (u) { return [u.code, u.status, u.m2, u.outM2, priceOf(pl, u).v].join(':'); }).join('|');
        }).join('#');
      };
      var before = shown();
      readLive(book).then(function () {
        reading = false;
        if (!s.parentNode) return;
        /* build 44: the building's picture is ONE node, and drawing the page again takes it. When the list says what the
           page already shows (or could not be read), the page on the screen stays, so its picture and its light go back to
           it. Without this the picture disappeared, and in Key and Circle a tapped floor showed no units. */
        var ready = lineReady, hero0 = stg.parentNode;
        var again = linePage(l);
        if (shown() === before) {
          if (hero0) hero0.insertBefore(stg, hero0.firstChild);
          lineReady = ready;
          /* the same list: only the "Updated" line (and a warning, if the read failed) */
          var oldSync = s.querySelector('.q-sync'), newSync = again.querySelector('.q-sync');
          if (oldSync && newSync) oldSync.parentNode.replaceChild(newSync, oldSync);
          var oldW = s.querySelector('.q-warn'), newW = again.querySelector('.q-warn');
          if (oldW) oldW.remove();
          if (newW && newSync) newSync.parentNode.insertBefore(newW, newSync.nextSibling);
          return;
        }
        /* what the agent already chose stays chosen, if it is still on the list, and the page stays where it was */
        var was = s._state ? s._state() : {};
        s.parentNode.replaceChild(again, s);
        if (was.f && again._restore) { again._restore(was); holdScroll(restoreY != null ? restoreY : was.y, 3000); }
        else if (lineReady) lineReady();
      });
    }

    /* the line's mark: the project's logo, the line's name after a slash (Main Marks .q-title) */
    var t = el('div', 'q-title');
    var mk = el('div', 'q-mark');
    mk.appendChild(N.inlineSvg(p.logo, 'q-logo'));
    var hd = el('span', 'l-heading');
    hd.appendChild(el('span', 'l-slash', '/'));
    hd.appendChild(el('span', null, l.name));
    mk.appendChild(hd);
    t.appendChild(mk);
    t.appendChild(el('p', 'q-sub', [l.kind, p.name, p.place].join(' · ')));
    if (l.operator) t.appendChild(el('p', 'q-op', l.operator));
    s.appendChild(t);

    var plans = linePlans(l);
    var ids = plans.map(function (pl) { return Object.keys(book.plans).filter(function (k) { return book.plans[k] === pl; })[0]; });
    function listed(u) { return u.status !== 'Not listed' && u.status !== 'No longer listed'; }
    var all = [], avail = 0, asOf = null;
    plans.forEach(function (pl) {
      pl.units.forEach(function (u) { if (listed(u)) all.push(u); if (sellable(u)) avail++; });
      if (pl.asOf && (!asOf || pl.asOf > asOf)) asOf = pl.asOf;
    });
    if (!plans.some(function (pl) { return pl.fixed; })) asOf = book && book.asOf;

    /* the sync bar (Main Marks .q-sync): a dot, when, how many */
    var sync = el('div', 'q-sync');
    var none = !all.length && !plans.some(function (pl) { return pl.units.length; });   /* no unit list for this line yet (East Hub's shops) */
    var withUnits = plans.filter(function (pl) { return pl.units.length; });
    var failed = withUnits.some(function (pl) { return pl.fresh === false; });
    var live = withUnits.length > 0 && withUnits.every(function (pl) { return pl.fresh === true; });
    var dot = el('span', 'q-dot' + (none ? '' : live ? ' is-live' : failed ? ' is-bad' : ''));
    sync.appendChild(dot);
    var st = el('span', 'q-synctext');
    if (none) st.appendChild(el('b', null, 'Not released yet'));
    else {
      st.appendChild(el('b', null, 'Updated'));
      st.appendChild(document.createTextNode(' ' + (live ? new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : fmtDay(asOf))));
    }
    sync.appendChild(st);
    sync.appendChild(el('span', 'q-spacer'));
    sync.appendChild(el('span', 'q-counts', all.length ? all.length + ' ' + use[1] + ' · ' + avail + ' available' : ''));
    s.appendChild(sync);
    if (failed) {
      s.appendChild(el('p', 'q-warn', 'Could not refresh availability. Showing it as of ' + fmtDay(asOf) + '; check before you send.'));
    }

    /* BUILD 19: FIND A UNIT (his word, 12 Dec 2026: "find a unit logic should be like main marks"): Main Marks' own
       js/finder.js, the closed bar above step 1. It owns nothing: it reads this line's units (each with the price
       this page shows) and every tap in it ends in this page's own pickFloor / pickUnit. Matches are grouped by
       floor (Eliwah's line page has no building step); the floor cards, the plan and the rows follow the search. */
    var search = { active: false }, fdRows = {};
    var finder = window.MM && MM.finder && window.ELI_FINDER && ids.length ? MM.finder({
      project: p,
      useWord: use[1],
      filters: l.filters,
      groupWords: ['1 floor', '{n} floors'],
      nameOf: function (k) { return book.plans[k] ? book.plans[k].name : k; },
      place: function (u, short) { var pl = book.plans[u.building]; return (pl ? pl.name : '') + (short ? '' : ' · ' + u.code); },
      onSearch: function (c, key, found) { if (window.MM && MM.auth && MM.auth.logSearch) MM.auth.logSearch({ key: l.id + '|' + key, project: p.id, line: l.id, criteria: c, found: found }); }
    }) : null;
    if (finder) s.appendChild(finder.node);

    var cur = { f: null, u: null };
    s._cur = cur;
    s._pick = function (f, code) {
      if (!book.plans[f]) return;
      pickFloor(f, false);
      var u = code && book.plans[f].units.filter(function (x) { return x.code === code; })[0];
      if (u && sellable(u)) pickUnit(u, false);
    };
    var s1 = step(1, 'Floor', 'Choose a floor below'), s2 = step(2, 'Unit', ''), s3 = step(3, 'Unit details', 'Price, payment plan and the offer');
    s2.node.hidden = true; s3.node.hidden = true;
    s.appendChild(s1.node); s.appendChild(s2.node); s.appendChild(s3.node);

    /* 1 · the project's picture, the line's part lit; then the floor cards */
    var hero = el('div', 'q-hero');
    hero.appendChild(stg);
    s1.body.appendChild(hero);
    if (!ids.length) {
      s1.body.appendChild(el('p', 'q-empty', 'No ' + use[1] + ' are available right now. They will appear here as soon as they are released.'));
    }
    var grid = el('div', 'q-grid');
    ids.forEach(function (id) {
      var pl = book.plans[id];
      var n = pl.units.filter(sellable).length;
      var c = el('button', 'q-card' + (n ? '' : ' is-none'));
      c.type = 'button';
      c.setAttribute('data-floor', id);
      var row = el('div', 'q-row');
      row.appendChild(el('span', 'q-id', pl.code));
      row.appendChild(el('span', 'q-pill' + (n ? '' : ' none'), n ? n + ' available' : 'none available'));
      c.appendChild(row);
      c.appendChild(el('span', 'q-val', pl.name));
      c.appendChild(el('span', 'q-lab', use[1]));
      c.addEventListener('click', function () { pickFloor(id, true); });
      grid.appendChild(c);
    });
    s1.body.appendChild(grid);

    /* 2 · the panel */
    var panel = el('div', 'q-panel');
    var phead = el('div', 'q-phead');
    var pcount = el('p', 'q-pcount');
    phead.appendChild(pcount);
    var sort = el('select', 'q-select q-sort');
    sort.setAttribute('aria-label', 'Sort the units');
    [['code', 'Sort: unit number'], ['area', 'Sort: size, small to large'], ['areaD', 'Sort: size, large to small']].forEach(function (o) {
      var op = el('option', null, o[1]); op.value = o[0]; sort.appendChild(op);
    });
    sort.addEventListener('change', function () { if (cur.f) listUnits(book.plans[cur.f]); });
    phead.appendChild(sort);
    panel.appendChild(phead);
    var wrapP = el('div', 'q-plate-wrap');
    var draw = el('div', 'q-plate plan');
    /* 9 Dec 2026, his word: "add a + and - buttons above the layout of the floor to allow the user to zoom in and zoom
       out ... for easier unit selection". Main Marks' zoom (mainmarks-app js/zoom.js): the drawing grows inside the
       plan's own window, which then scrolls both ways, so a tap on a unit and the unit's pin keep working at every
       zoom. The window keeps the height it had at 100%: the page does not jump. Zoom stops where the drawing stops
       being sharp (about 1.4x its own pixels). The readout returns to the whole floor; a new floor opens whole. */
    var ZL = [1, 1.5, 2, 3], zi = 0, zPl = null;
    var zbar = el('div', 'q-zoom');
    zbar.setAttribute('role', 'group'); zbar.setAttribute('aria-label', 'Zoom the plan');
    function zbtn(name, path) {
      var b = el('button', 'q-zbtn'); b.type = 'button'; b.title = name; b.setAttribute('aria-label', name);
      b.insertAdjacentHTML('beforeend', '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="' + path + '"/></svg>');
      return b;
    }
    var zOut = zbtn('Zoom out', 'M5 12h14'), zRead = el('button', 'q-zread', '100%'), zIn = zbtn('Zoom in', 'M12 5v14M5 12h14');
    zRead.type = 'button'; zRead.title = 'Show the whole floor'; zRead.setAttribute('aria-label', 'Zoom level, press to show the whole floor'); zRead.setAttribute('aria-live', 'polite');
    zbar.appendChild(zOut); zbar.appendChild(zRead); zbar.appendChild(zIn);
    wrapP.appendChild(zbar);
    wrapP.appendChild(draw);
    function zTop() {
      var cap = zPl && draw.clientWidth ? Math.max(2, zPl.w / draw.clientWidth * 1.4) : ZL[ZL.length - 1];
      var m = 0; ZL.forEach(function (L, i) { if (L <= cap + 1e-6) m = i; }); return m;
    }
    function zoom(i, c) {
      var host = draw.querySelector('.plan-in');
      if (!host) return;
      if (zi === 0 && i > 0) draw.style.height = draw.offsetHeight + 'px';      /* the window keeps its 100% height */
      var w = host.offsetWidth || 1, h = host.offsetHeight || 1;
      c = c || { x: (draw.scrollLeft + draw.clientWidth / 2) / w, y: (draw.scrollTop + draw.clientHeight / 2) / h };
      zi = Math.max(0, Math.min(zTop(), i));
      draw.classList.toggle('is-zoomed', zi > 0);
      host.style.width = zi > 0 ? (ZL[zi] * 100) + '%' : '';
      if (zi === 0) draw.style.height = '';
      draw.scrollLeft = c.x * host.offsetWidth - draw.clientWidth / 2;          /* the same point stays in the middle */
      draw.scrollTop = c.y * host.offsetHeight - draw.clientHeight / 2;
      zRead.textContent = Math.round(ZL[zi] * 100) + '%';
      zOut.disabled = zi === 0; zIn.disabled = zi >= zTop();
      if (s._keep) s._keep();
      if (zPl) said.textContent = (zi > 0 ? 'Swipe to move around the plan. ' : '') + 'Drawing: ' + who + ', ' + zPl.name.replace(/^([A-Z][a-z])/, function (x) { return x.toLowerCase(); }) + ' plan.';
    }
    zOut.addEventListener('click', function () { zoom(zi - 1); });
    zIn.addEventListener('click', function () { zoom(zi + 1); });
    zRead.addEventListener('click', function () { zoom(0, { x: 0.5, y: 0.5 }); });
    var key = el('p', 'q-plate-key');
    key.appendChild(el('span', 'q-key is-avail', 'Available'));
    var keyHeld = el('span', 'q-key is-held', 'Reserved / on hold');
    keyHeld.hidden = true;
    key.appendChild(keyHeld);
    wrapP.appendChild(key);
    var said = el('p', 'q-plate-src');
    wrapP.appendChild(said);
    /* build 12 (9 Dec 2026, his word: "a small button under the layout that allows the user to select multiple units
       in one offer ... stated as one unit with the total price combined and the space combined"). Several units on
       this floor, each tapped on the plan or in the list, go as ONE offer: their codes, areas and prices added up. */
    var multiRow = el('div', 'q-multi-row');
    var multiBtn = el('button', 'q-ghost q-multi', 'Select several units');
    multiBtn.type = 'button'; multiBtn.setAttribute('aria-pressed', 'false');
    var multiSaid = el('span', 'q-multi-said'); multiSaid.setAttribute('aria-live', 'polite');
    multiRow.appendChild(multiBtn); multiRow.appendChild(multiSaid);
    wrapP.appendChild(multiRow);
    var multi = false, sel = [];
    multiBtn.addEventListener('click', function () {
      multi = !multi;
      multiBtn.setAttribute('aria-pressed', String(multi));
      multiBtn.textContent = multi ? 'Done: one unit at a time' : 'Select several units';
      sel = cur.u && !cur.u.multi ? [cur.u] : cur.u && cur.u.multi ? cur.u.units.slice() : [];
      if (!multi && sel.length) { var first = sel[0]; sel = []; pickUnit(first, false); }
      else paintSel(false);
    });
    panel.appendChild(wrapP);
    var rows = el('div', 'q-units');
    panel.appendChild(rows);
    s2.body.appendChild(panel);

    function pickFloor(id, scroll) {
      cur.f = id; cur.u = null; sel = []; multiSaid.textContent = multi ? 'Tap the units to put in one offer.' : '';
      [].forEach.call(grid.children, function (c) { c.classList.toggle('is-on', c.getAttribute('data-floor') === id); });
      var pl = book.plans[id];
      light('f:' + pl.part);
      var n = pl.units.filter(sellable).length;
      s2.hint.textContent = n ? '— ' + n + ' available on this floor' : '— none available on this floor';
      pcount.textContent = p.name + ' · ' + pl.name;
      drawPlan(pl);
      zPl = pl; zi = 0; zoom(0, { x: 0.5, y: 0.5 });   /* a new floor opens whole */
      listUnits(pl);
      keyHeld.hidden = !pl.units.some(function (u) { return heldKind(u) && u.poly && u.poly.length > 2; });
      s2.node.hidden = false; s3.node.hidden = true;
      /* a strip opens on its middle (measured once it is on the page) */
      if (swipeable()) draw.scrollLeft = (draw.scrollWidth - draw.clientWidth) / 2;
      said.textContent = (swipeable() ? 'Swipe the plan sideways. ' : '') + 'Drawing: ' + who + ', ' + pl.name.replace(/^([A-Z][a-z])/, function (x) { return x.toLowerCase(); }) + ' plan.';
      paintSearch();   /* build 19: the plan and the rows follow Find a unit */
      if (scroll) go(s2.node);
      keep();
    }

    var shapes = {};
    function drawPlan(pl) {
      draw.textContent = ''; shapes = {};
      /* a long, thin plan (9MC, 99 Mall) is a strip the agent swipes on a phone; a photo plan glows in lime */
      draw.classList.toggle('is-wide', pl.w / pl.h > 1.6);
      draw.classList.toggle('is-photo', pl.look === 'photo');
      var host = el('div', 'plan-in');
      draw.appendChild(host);
      var svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 ' + pl.w + ' ' + pl.h);
      svg.setAttribute('class', 'q-ulayer');
      svg.setAttribute('role', 'group');
      svg.setAttribute('aria-label', 'Plan, ' + pl.name);
      /* the client's printed plan page, as printed (Muhanad, Najm 2026-10-29) */
      var im = document.createElementNS(SVG, 'image');
      im.setAttribute('href', pl.img); im.setAttribute('width', pl.w); im.setAttribute('height', pl.h);
      im.setAttribute('class', 'plan-img');
      svg.appendChild(im);
      pl.units.forEach(function (u, i) {
        if (!u.poly || u.poly.length < 3) return;          /* not traced yet: in the rows, not on the drawing */
        var ok = sellable(u);
        if (!ok) {                                           /* Main Marks: only what is for sale is drawn; Eliwah (17 Dec): plus Reserved / On hold, in another colour, not clickable */
          var hk = heldKind(u);
          if (!hk) return;
          var hg = document.createElementNS(SVG, 'polygon');
          hg.setAttribute('points', u.poly.map(function (pt) { return pt.join(','); }).join(' '));
          hg.setAttribute('class', 'q-u is-held');
          hg.setAttribute('data-code', u.code);
          hg.setAttribute('role', 'img');
          hg.setAttribute('aria-label', 'Unit ' + unitName(pl, u) + ', ' + hk + ', not available to offer');
          svg.appendChild(hg);
          if (u.out && u.out.length > 2) {
            var hg2 = document.createElementNS(SVG, 'polygon');
            hg2.setAttribute('points', u.out.map(function (pt) { return pt.join(','); }).join(' '));
            hg2.setAttribute('class', 'q-u q-u-out is-held');
            svg.insertBefore(hg2, hg);
          }
          return;
        }
        var g = document.createElementNS(SVG, 'polygon');
        g.setAttribute('points', u.poly.map(function (pt) { return pt.join(','); }).join(' '));
        g.setAttribute('class', 'q-u is-avail');
        g.setAttribute('data-code', u.code);
        g.style.setProperty('--i', i);
        g.setAttribute('tabindex', '0');
        g.setAttribute('role', 'button');
        g.setAttribute('aria-label', 'Unit ' + unitName(pl, u) + ', ' + u.m2 + ' m²');
        g.addEventListener('click', function () { pickUnit(u, true); });
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pickUnit(u, true); } });
        svg.appendChild(g);
        shapes[u.code] = [g];
        /* its outdoor area (terrace), when traced: the same unit, one more shape */
        if (u.out && u.out.length > 2) {
          var go2 = document.createElementNS(SVG, 'polygon');
          go2.setAttribute('points', u.out.map(function (pt) { return pt.join(','); }).join(' '));
          go2.setAttribute('class', 'q-u q-u-out is-avail');
          go2.addEventListener('click', function () { pickUnit(u, true); });
          svg.insertBefore(go2, g);
          shapes[u.code].push(go2);
        }
      });
      host.appendChild(svg);
      /* the number of the chosen unit, on the plan */
      var pin = el('span', 'plan-pin');
      pin.hidden = true;
      host.appendChild(pin);
    }
    function swipeable() { return draw.scrollWidth > draw.clientWidth + 2; }

    function listUnits(pl) {
      rows.textContent = '';
      var list = pl.units.filter(sellable).slice();
      var how = sort.value;
      list.sort(function (a, b) { return how === 'area' ? (a.m2 - b.m2 || natural(a, b)) : how === 'areaD' ? (b.m2 - a.m2 || natural(a, b)) : natural(a, b); });
      var held = pl.units.filter(function (u) { return heldKind(u); }).sort(natural);
      if (!list.length && !held.length) { rows.appendChild(el('p', 'q-empty', 'No ' + use[1] + ' are available on this floor right now.')); return; }
      list.forEach(function (u) {
        var r = el('button', 'q-unit');
        r.type = 'button';
        r.setAttribute('data-code', u.code);
        r.appendChild(el('span', 'q-ucode', unitName(pl, u)));
        r.appendChild(el('span', 'q-umeta', use[0] + ' · ' + m2(u.m2) + ' m²' + (u.outM2 ? ' + ' + m2(u.outM2) + ' m² outdoor' : '') + ''));
        var pr = priceOf(pl, u);
        r.appendChild(el('span', 'q-uprice', pr.v ? egp(pr.v) : m2(u.m2) + ' m²'));
        r.addEventListener('click', function () { pickUnit(u, true); });
        rows.appendChild(r);
      });
      /* Reserved / On hold: listed after the available ones, in their own colour, with the word instead of a price, and no tap */
      held.forEach(function (u) {
        var r = el('button', 'q-unit is-held');
        r.type = 'button'; r.disabled = true;
        r.setAttribute('data-code', u.code);
        r.appendChild(el('span', 'q-ucode', unitName(pl, u)));
        r.appendChild(el('span', 'q-umeta', use[0] + ' · ' + m2(u.m2) + ' m²' + (u.outM2 ? ' + ' + m2(u.outM2) + ' m² outdoor' : '')));
        r.appendChild(el('span', 'q-uprice', heldKind(u)));
        rows.appendChild(r);
      });
    }

    function pickUnit(u, scroll) {
      if (!sellable(u)) return;                         /* fail closed */
      if (multi) {
        var at = sel.indexOf(u);
        if (at >= 0) sel.splice(at, 1); else sel.push(u);
        /* 9 Dec, his word: picking several units must not carry the page down to the plan ("it is confusing") */
        paintSel(false);
        return;
      }
      cur.u = u;
      var pl = book.plans[cur.f];
      Object.keys(shapes).forEach(function (k) { shapes[k].forEach(function (g) { g.classList.toggle('is-on', k === u.code); }); });
      draw.classList.add('has-pick');
      [].forEach.call(rows.querySelectorAll('.q-unit'), function (r) { r.classList.toggle('is-on', r.getAttribute('data-code') === u.code); });
      var pin = draw.querySelector('.plan-pin');
      if (u.poly && u.poly.length > 2) {
        /* the pin: the chosen unit's number, at the middle of its outline */
        var cx = 0, cy = 0; u.poly.forEach(function (pt) { cx += pt[0]; cy += pt[1]; });
        pin.style.left = (cx / u.poly.length / pl.w * 100) + '%';
        pin.style.top = (cy / u.poly.length / pl.h * 100) + '%';
        pin.textContent = unitName(pl, u);
        pin.hidden = false;
        /* on a strip, or zoomed in, bring the chosen unit to the middle of the window */
        if (swipeable() || zi > 0) {
          var to = (cx / u.poly.length / pl.w) * draw.scrollWidth - draw.clientWidth / 2;
          var toY = (cy / u.poly.length / pl.h) * draw.scrollHeight - draw.clientHeight / 2;
          if (draw.scrollTo) draw.scrollTo({ left: to, top: zi > 0 ? toY : 0, behavior: N.reduced ? 'auto' : 'smooth' }); else { draw.scrollLeft = to; if (zi > 0) draw.scrollTop = toY; }
        }
      } else pin.hidden = true;
      unitCard(pl, u);
      s3.node.hidden = false;
      if (scroll) go(s3.node);
      keep();
    }

    /* several units as ONE: the codes in plan order, the areas and the prices added up; a unit with no price makes
       the whole offer priceless (fail closed) */
    function combined(pl, list) {
      list = list.slice().sort(natural);
      var outs = list.reduce(function (a, x) { return a + (x.outM2 || 0); }, 0);
      return {
        multi: list.map(function (x) { return unitName(pl, x); }), units: list,
        code: list.map(function (x) { return unitName(pl, x); }).join(' + '),
        m2: Math.round(list.reduce(function (a, x) { return a + (x.m2 || 0); }, 0) * 10) / 10, outM2: outs || 0,
        polys: list.filter(function (x) { return x.poly && x.poly.length > 2; }).map(function (x) { return x.poly; }),
        polyNames: list.filter(function (x) { return x.poly && x.poly.length > 2; }).map(function (x) { return unitName(pl, x); }),
        status: 'Available'
      };
    }
    function paintSel(scroll) {
      var pl = book.plans[cur.f];
      var codes = sel.map(function (x) { return x.code; });
      Object.keys(shapes).forEach(function (k) { shapes[k].forEach(function (g) { g.classList.toggle('is-on', codes.indexOf(k) >= 0); }); });
      draw.classList.toggle('has-pick', sel.length > 0);
      [].forEach.call(rows.querySelectorAll('.q-unit'), function (r) { r.classList.toggle('is-on', codes.indexOf(r.getAttribute('data-code')) >= 0); });
      var pin = draw.querySelector('.plan-pin'); if (pin) pin.hidden = true;
      if (!pl) return;
      if (!sel.length) { cur.u = null; s3.node.hidden = true; multiSaid.textContent = 'Tap the units to put in one offer.'; return; }
      var u = sel.length === 1 ? sel[0] : combined(pl, sel);
      cur.u = u;
      multiSaid.textContent = sel.length + ' selected · ' + m2(sel.reduce(function (a, x) { return a + (x.m2 || 0); }, 0)) + ' m² in all';
      unitCard(pl, u);
      s3.node.hidden = false;
      if (scroll) go(s3.node);
      keep();
    }

    /* 3 · the unit's details, the plan and the offer: Main Marks' own (build 12, his word "exactly like Main
       Marks"), in js/offer.js. The price is the list's "Total unit price", read live with the status; if the list
       could not be read, the saved copy (js/prices.js) and its day. */
    function unitCard(pl, u) {
      var pr = u.multi ? (function () {
        var ps = u.units.map(function (x) { return priceOf(pl, x); });
        if (ps.some(function (x) { return !x.v; })) return { v: null };
        return { v: ps.reduce(function (a, x) { return a + x.v; }, 0), live: ps.every(function (x) { return x.live; }), asOf: (ps.filter(function (x) { return x.asOf; })[0] || {}).asOf };
      }()) : priceOf(pl, u);
      ELI.offer.details(s3.body, {
        p: p, l: l, pl: pl, u: u, use: use, who: who, unitName: unitName(pl, u),
        price: pr.v, priceLive: !!pr.live, priceAsOf: pr.asOf ? fmtDay(pr.asOf) : '',
        statusAsOf: pl.fixed || !book.live ? fmtDay(pl.asOf || book.asOf) : ''
      });
      var cardEl = s3.body.querySelector('.q-unitcard');
      /* 12 Dec 2026, his word: no "not marked on the plan yet" note: everything shown is final */
    }

    /* the unit's price: the list's "Total unit price" read live with the status; if that list could not be read,
       the saved copy (js/prices.js, its day). None -> null: the plan is then shown in percent, never a guessed price. */
    function priceOf(pl, u) {
      if (pl.fresh && u.livePrice) return { v: u.livePrice, live: true };
      var s = window.PRICES && PRICES[p.id] && PRICES[p.id][String(u.code).toUpperCase()];
      return s ? { v: s, live: false, asOf: PRICES.asOf } : { v: null };
    }
    function egp(n) { return Math.round(n).toLocaleString('en-US'); }

    /* one plan only: it is already chosen */
    if (ids.length === 1) setTimeout(function () { pickFloor(ids[0], false); }, 0);
    lineReady = function () { if (cur.f) light('f:' + book.plans[cur.f].part); else light(l.id); };
    /* what the agent has on screen, and putting it back on a page drawn again (the live list, above) */
    s._state = function () {
      return { f: cur.f, u: cur.u && !cur.u.multi ? cur.u.code : null, multi: multi, sel: sel.map(function (x) { return x.code; }),
        zi: zi, sl: draw.scrollLeft, st: draw.scrollTop, y: window.scrollY };
    };
    /* 10 Dec 2026, his report ("when I zoom in and wait a while, the page reloaded to its beginning"): a phone reloads
       a page, or restarts the Home Screen app, when the agent comes back from WhatsApp after a while or when memory runs
       short; nothing in a page can stop it. So the page KEEPS ITS PLACE: the floor, the unit or units, the zoom, the
       plan's place and the scroll are saved (this phone only) on every change and when the agent leaves the app, and
       put back when the page is opened again within 15 minutes (js/projects.js reopens it after a restart). */
    var KEEP = 'eli.place', keepT = 0;
    function keep() {
      clearTimeout(keepT);
      keepT = setTimeout(function () {
        if (!s.parentNode || !cur.f || window.ELI_LEFT) return;
        try { localStorage.setItem(KEEP, JSON.stringify({ url: 'project.html?p=' + encodeURIComponent(p.id) + '&line=' + encodeURIComponent(l.id), at: Date.now(), state: s._state() })); } catch (e) { /* private mode: nothing kept */ }
      }, 250);
    }
    s._keep = keep;
    s._restore = function (w) {
      if (!w.f || !book.plans[w.f]) return;
      pickFloor(w.f, false);
      var units = book.plans[w.f].units;
      if (w.multi) {
        multi = true; multiBtn.setAttribute('aria-pressed', 'true'); multiBtn.textContent = 'Done: one unit at a time';
        sel = units.filter(function (x) { return w.sel.indexOf(x.code) >= 0 && sellable(x); });
        paintSel(false);
      } else if (w.u) {
        var u = units.filter(function (x) { return x.code === w.u; })[0];
        if (u && sellable(u)) pickUnit(u, false);
      }
      if (w.zi) { zoom(w.zi); draw.scrollLeft = w.sl; draw.scrollTop = w.st; }
      lineReady();
    };
    /* BUILD 19: Find a unit, wired (Main Marks js/lineflow.js: onChange, onPickBuilding, onShowUnit) */
    function fdMatch(code) { var r = fdRows[code]; return !search.active || !!(r && search.match && search.match(r)); }
    function paintSearch() {
      if (!finder) return;
      [].forEach.call(grid.children, function (c) {
        var id = c.getAttribute('data-floor'), n = search.active ? (search.byBuilding[id] || 0) : 0;
        c.classList.toggle('is-fd-out', search.active && !n);
        var b = c.querySelector('.q-fdn');
        if (search.active && n) { if (!b) { b = el('span', 'q-fdn'); c.appendChild(b); } b.textContent = n === 1 ? '1 match' : n + ' matches'; }
        else if (b) b.remove();
      });
      Object.keys(shapes).forEach(function (k) { shapes[k].forEach(function (g) { g.classList.toggle('is-fd-out', !fdMatch(k)); g.classList.toggle('is-best', search.active && search.best === k); }); });
      [].forEach.call(rows.querySelectorAll('.q-unit'), function (r) { var k = r.getAttribute('data-code'); r.hidden = !fdMatch(k); r.classList.toggle('is-best', search.active && search.best === k); });
    }
    if (finder) {
      var fdList = ELI_FINDER.units(book, ids, sellable, priceOf, use[0]);
      fdList.forEach(function (x) { fdRows[x.code] = x; });
      finder.onChange(function (out) { search = out; paintSearch(); });
      finder.onPickBuilding(function (id) { if (book.plans[id]) pickFloor(id, true); });
      finder.onShowUnit(function (x, planId) {
        if (!x || !x.sellable || !book.plans[x.building]) return;   /* fail closed: only a sellable unit is opened */
        /* the unit opens on the plan the finder found it fits (Main Marks: planId = plan): the card reads the plan kept
           for this project (js/offer.js), so the search and the offer show the same plan and the same figures */
        if (planId) { try { localStorage.setItem('eliwah.plan.' + p.id, planId); } catch (e) { /* the card keeps its own */ } }
        pickFloor(x.building, false);
        var u = book.plans[x.building].units.filter(function (y) { return y.code === x.code; })[0];
        if (u && sellable(u)) { pickUnit(u, false); go(s3.node); }
      });
      finder.setUnits(fdList);
    }
    s.appendChild(N.footer());
    return s;
  }

  /* a step head, Main Marks' .q-h: the number in a square, the name in capitals, a quiet hint */
  function step(n, title, hint) {
    var node = el('section', 'q-step');
    var h = el('h2', 'q-h');
    h.appendChild(el('i', null, String(n)));
    var t = el('span', null, title);
    h.appendChild(t);
    var sm = el('small', null, hint || '');
    h.appendChild(sm);
    node.appendChild(h);
    var body = el('div', 'q-b');
    node.appendChild(body);
    return { node: node, title: t, hint: sm, body: body };
  }
  /* bring a step into view, under the top edge, never with a jump */
  function go(node) {
    requestAnimationFrame(function () {
      var y = node.getBoundingClientRect().top + window.scrollY - 12;
      window.scrollTo({ top: y, behavior: N.reduced ? 'auto' : 'smooth' });
    });
  }

  /* ---- arriving: the building wakes up, floor by floor, then settles -- */
  var fromBuild = false;
  try { fromBuild = !!sessionStorage.getItem('app.enter'); sessionStorage.removeItem('app.enter'); } catch (e) { /* plain */ }
  function settle() {
    if (line) { if (lineReady) lineReady(); else light(line.id); return; }
    if (swipe.matches) { pick(); return; }
    /* a card pointed at while the building woke keeps its light */
    var held = document.querySelector('.l-card:hover');
    light(held ? held.getAttribute('data-line') : '*');
  }
  function wake() {
    if (N.reduced) { settle(); return; }
    light('*');
    setTimeout(function () { litNow = null; settle(); }, 1500);
  }
  /* iPhone Safari can leave a picture inside the drawing blank when it was decoded after the drawing was painted: set every
     copy of the render again, then go on the next frame (cb) */
  var veilDone = false, decoded = false;
  function repaintStage(cb) {
    if (!st || !st.img) { requestAnimationFrame(cb); return; }
    var imgs = [].filter.call(document.querySelectorAll('svg image'), function (i) { return i.getAttribute('href') === st.img; });
    imgs.forEach(function (i) { i.removeAttribute('href'); });
    requestAnimationFrame(function () {
      imgs.forEach(function (i) { i.setAttribute('href', st.img); });
      requestAnimationFrame(cb);
    });
  }
  if (fromBuild) {
    var veil = el('div', 'vveil');
    veil.style.setProperty('--vb-ground', p.ci.ground);
    document.body.appendChild(veil);
    /* the card's logo, painted where the projects page left it in this page's
       first frame (project.html, build 4): it goes as the veil lifts */
    var held = document.querySelector('.vlogo');
    void veil.offsetWidth;
    document.documentElement.classList.remove('v-arrive');
    /* 10 Dec 2026: on a phone's first visit the picture was not here after 600 ms and the veil lifted on an empty
       frame. The veil now waits for the picture up to 2.5 s (the project's logo is on screen meanwhile); a picture
       already kept by the phone goes at once, as before. */
    /* 12 Dec 2026, his report ("the project render does not open right away"): measured at phone speed on slow data, the veil
       held 99 Mall's logo 4.3 s (Circle 1.4 s): it waited for three smooth frames that 99 Mall's drawing never gave, then
       its 2.5 s cap. It now lifts as soon as the render is decoded (never on an empty frame, the 10 Dec rule), cap 1.6 s. */
    N.steady({ images: [st.img], cap: 1600, ready: true }, function () {
      repaintStage(function () {
        veilDone = decoded;   /* painted again with the render here: the probe below need not do it twice */
        if (held) held.classList.add('is-out');
        veil.classList.add('is-out');
        setTimeout(function () { veil.remove(); if (held) held.remove(); N.frameBg(''); }, 650);   /* the veil lifts in .55 s (12 Dec) */
        setTimeout(wake, 380);
      });
    });
  } else {
    setTimeout(wake, 250);
  }

  /* 13 Dec 2026, his report ("when I click back to all projects, it pushes me back every time to picking a unit"): the
     projects page reopens a kept floor when the app looks freshly started, and it judged that by an empty referrer, which a
     framed page (the claude.ai presentation) always has. So a floor the agent LEAVES BY A TAP is forgotten: any link out of
     the floor page, and the project page itself (reached only by "back"), clear the kept place. A restart is untouched. */
  function forgetPlace() { window.ELI_LEFT = true; try { localStorage.removeItem('eli.place'); } catch (e) { /* nothing kept */ } }
  if (!line) forgetPlace();
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (a && !/^#/.test(a.getAttribute('href')) && !/project\.html\?p=[^&]+&line=/.test(a.getAttribute('href'))) forgetPlace();
  }, true);
  /* the place kept by the floor page (linePage s._keep): saved on every scroll and when the agent leaves the app */
  window.addEventListener('scroll', function () { var q = document.querySelector('.q'); if (q && q._keep) q._keep(); }, { passive: true });
  document.addEventListener('visibilitychange', function () { var q = document.querySelector('.q'); if (document.hidden && q && q._keep) q._keep(); });
  /* opened again within 15 minutes (a reload, or the app restarted and sent back here): put the agent back */
  if (line) (function () {
    var k = null; try { k = JSON.parse(localStorage.getItem('eli.place') || 'null'); } catch (e) {}
    var here = 'project.html?p=' + encodeURIComponent(p.id) + '&line=' + encodeURIComponent(line.id);
    if (!k || k.url !== here || Date.now() - k.at > 15 * 60000 || !k.state || !k.state.f) return;
    var nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    var again = (nav && (nav.type === 'reload' || nav.type === 'back_forward')) || /[?&]resume=1/.test(location.search);
    if (!again) return;
    try { history.scrollRestoration = 'manual'; } catch (e) {}   /* the page puts the scroll back itself, below */
    setTimeout(function () { var q = document.querySelector('.q'); if (q && q._restore) q._restore(k.state); }, 120);
    /* the page grows as the unit's card and its table are drawn: the scroll is put back as it does */
    /* build 22: a taller page (Circle's whole picture) was still growing at 1.2 s and the scroll stopped short. Now it is
       put back until the page is tall enough and the place holds (up to 4 s); a finger, wheel or key ends it at once */
    var y0 = k.state.y, t0 = Date.now(), held = 0, off = false;
    restoreY = y0;
    function stop() { off = true; restoreY = null; }
    ['touchstart', 'wheel', 'keydown', 'mousedown'].forEach(function (ev) { window.addEventListener(ev, stop, { once: true, passive: true }); });
    (function put() {
      if (off) return;
      var age = Date.now() - t0;
      if (age >= 200) {
        if (Math.abs(window.scrollY - y0) > 1) { window.scrollTo(0, y0); held = 0; } else held++;
      }
      /* until the place holds AND the live list has been read (its redraw comes ~1-3 s after opening), up to 6 s */
      if (age < 6000 && !(age > 1200 && held >= 3 && !reading)) setTimeout(put, 150); else restoreY = null;
    }());
  }());

  /* 10 Dec 2026: iPhone Safari can leave a picture inside the drawing blank when it finishes loading after the drawing
     was painted. Once the picture is here, every picture of the drawing is set again, so it is painted. */
  /* 13 Dec 2026, his report ("when I select a project from the project card the project image does not load"): the card
     asks for the render during the hand-over (js/projects.js), so it was always "already kept" here and this repaint was
     skipped: the blank picture came back. Now it runs every time; behind the veil when the page opens from a card (the
     veil lifts after it, js above), and once more when the picture is decoded, wherever the page was opened from. */
  (function () {
    var probe = new Image();
    probe.src = st.img;
    var go = function () { decoded = true; if (!veilDone) repaintStage(function () {}); };
    if (probe.decode) probe.decode().then(go, go); else { probe.onload = go; if (probe.complete) go(); }
  }());

  var row = document.querySelector('.l-cards');
  if (row) {
    var raf = 0;
    row.addEventListener('scroll', function () {
      if (raf) return;
      raf = requestAnimationFrame(function () { raf = 0; if (litNow !== null || swipe.matches) pick(); });
    }, { passive: true });
  }
  window.addEventListener('resize', function () { var k = litNow; litNow = null; light(k); });
}());
