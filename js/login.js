/* ------------------------------------------------------------------
   The sign-in page. Same four jobs as Main Marks' login.js: take
   a work email and a password, say ONE clear thing when they do not
   match, answer "forgot password?" honestly, go where the person was
   heading. Anyone already signed in never sees it.
   ------------------------------------------------------------------ */

(function () {
  'use strict';
  var N = window.APP, el = N.el;
  document.documentElement.classList.remove('x-arrive');

  /* build 13 (Main Marks build 124): the store is the app. login.html?store=demo switches this one browser to the
     demo accounts (for a pitch, and the walk scripts), and login.html?store=real switches it back. */
  (function () {
    var want = new URLSearchParams(location.search).get('store');
    try { if (want === 'demo') localStorage.setItem('mm.store', 'demo'); else if (want === 'real') localStorage.removeItem('mm.store'); } catch (e) { /* stays as it was */ }
  }());

  function nextPage() {
    var raw = new URLSearchParams(location.search).get('next') || '';
    if (/^[a-z0-9\-]+\.html(\?[^#]*)?$/i.test(raw)) return raw;
    /* BUILD 19 (his word, 12 Dec 2026), as Main Marks js/login.js: a manager with nowhere asked for lands on
       "Lead or sell" (start.html), the choice between Team Pulse and the sales app; everyone else on the projects */
    if (window.MM && MM.auth && MM.auth.leads && MM.auth.leads()) return 'start.html';
    return 'projects.html';
  }
  /* 10 Dec 2026: Profile > Change password opens this page with ?change=1 for a person already signed in; it used to
     send him straight on to the projects (his report). Now that person is shown "Choose your own password". */
  var CHANGE = new URLSearchParams(location.search).get('change') === '1' && !!(window.MM && MM.auth && MM.auth.real && MM.auth.real() && MM.auth.current());
  if (N.auth.current() && !CHANGE) { location.replace(nextPage()); return; }

  /* The entrance. One class (seq), set when the opening hands over; every
     animation holds its own start state (fill-mode both), moves only opacity
     and transform, and never disables an input. If this script fails, all is
     simply shown. */

  /* the words, from CONFIG.brand: the company's name as its logo writes
     it (a script word + small caps), its own tagline, its own name */
  var B = CONFIG.brand;
  document.title = B.name + ' — Sign in';
  document.getElementById('ghname').textContent = B.headScript;
  document.getElementById('ghcaps').textContent = B.headCaps;
  document.getElementById('gftag').textContent = B.tagline || '';
  document.getElementById('gfpriv').firstChild.textContent = 'Privileged access to ' + B.name + ' projects ';
  document.getElementById('demowho').textContent = B.short || B.name;

  /* the logo inline (the opening draws a copy of it); and the mark after the name */
  var brandLogo = N.inlineSvg(B.logo, 'brand-logo');
  document.getElementById('logo').appendChild(brandLogo);
  document.getElementById('ghstar').appendChild(N.markSvg());
  opening(brandLogo);

  /* a few points of light in the sky under the picture (B.sky: a night-sky
     brand, as Najm's), placed once, never in the way */
  var sky = document.querySelector('.sky');
  for (var i = 0; B.sky && i < 34; i++) {
    var s = el('i');
    s.style.left = (Math.random() * 100).toFixed(1) + '%';
    s.style.top = (Math.random() * 100).toFixed(1) + '%';
    s.style.setProperty('--d', (Math.random() * 4).toFixed(2) + 's');
    s.style.setProperty('--z', (0.5 + Math.random() * 1.3).toFixed(2));
    sky.appendChild(s);
  }

  document.getElementById('buildstamp').textContent = '· build ' + CONFIG.build;

  var form = document.getElementById('signin');
  var who = document.getElementById('who');
  var code = document.getElementById('code');
  var why = document.getElementById('why');
  var go = document.getElementById('go');

  document.getElementById('forgot').addEventListener('click', function () {
    var n = document.getElementById('forgotnote');
    n.textContent = 'Your sales manager resets it. Nothing is emailed from this app.';
    n.hidden = false;
  });

  /* the demo accounts, only while the team list is the stand-in one */
  var note = document.getElementById('demonote');
  /* build 13: on the store, people sign in as themselves: no demo accounts are offered (Main Marks build 124) */
  var onStore = !!(window.MM && MM.auth && MM.auth.real && MM.auth.real());
  if (CONFIG.usersDemo && !onStore) {
    note.hidden = false;
    var list = el('div', 'demo-accounts');
    CONFIG.users.forEach(function (u) {
      var row = el('button', 'demo-acct');
      row.type = 'button';
      row.appendChild(el('span', 'da-n', u.email));
      row.appendChild(el('span', 'da-r', CONFIG.roles[u.role].label));
      row.addEventListener('click', function () {
        who.value = u.email; code.value = u.code; why.hidden = true; go.focus();
      });
      list.appendChild(row);
    });
    note.appendChild(list);
  }

  function fail(msg) {
    why.textContent = msg;
    why.hidden = false;
    why.setAttribute('role', 'alert');
  }

  /* ---- choosing your own password (Main Marks login.js, build 122; Eliwah 10 Dec 2026) ----
     Offered once, straight after the first sign-in with the password the admin handed over, and whenever the person
     asks for it from Profile (login.html?change=1). "Not now" is allowed: he keeps the one he has. The rule is the
     store's own (MM.auth.passwordProblem), said before anything is sent. */
  var box = document.getElementById('newpw');
  function askNewPassword(then) {
    var pw1 = document.getElementById('pw1'), pw2 = document.getElementById('pw2');
    var pwWhy = document.getElementById('pwwhy'), pwGo = document.getElementById('pwgo');
    Array.prototype.forEach.call(form.children, function (n) { if (n !== box) n.hidden = true; });
    box.hidden = false;
    go.disabled = false;
    pw1.focus({ preventScroll: true });
    function bad(msg) { pwWhy.textContent = msg; pwWhy.hidden = false; pwWhy.setAttribute('role', 'alert'); }
    function save() {
      pwWhy.hidden = true;
      var s = MM.auth.current && MM.auth.current(), problem = MM.auth.passwordProblem(pw1.value, s && s.email);
      if (problem) return bad(problem);
      if (pw1.value !== pw2.value) return bad('The two passwords are not the same.');
      pwGo.disabled = true;
      MM.auth.changePassword(pw1.value).then(function (r) {
        pwGo.disabled = false;
        if (!r.ok) return bad(r.why);
        then(true);
      });
    }
    pwGo.addEventListener('click', save);
    pw2.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); save(); } });
    document.getElementById('pwskip').addEventListener('click', function () { then(false); });
  }
  /* from Profile: saved or not, back to where he came from (next=), the projects otherwise */
  if (CHANGE) askNewPassword(function () { location.replace(nextPage()); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!box.hidden) return;
    why.hidden = true;
    /* a refusal is instant: animating a wrong password makes it feel like a slow line */
    /* the store answers a moment later (a promise); the demo at once */
    var busy = false;
    if (busy) return;
    busy = true; go.disabled = true;
    Promise.resolve(N.auth.signIn(who.value, code.value)).then(function (r) {
      busy = false; go.disabled = false;
      if (!r.ok) { fail(r.why); code.select(); return; }
      /* the first sign-in with the admin's password: choose your own first (Main Marks build 122) */
      if (r.session && r.session.mustChange) {
        return askNewPassword(function () {
          box.hidden = true;
          Array.prototype.forEach.call(form.children, function (n) { if (n !== box && n.id !== 'why' && n.id !== 'forgotnote' && !n.classList.contains('demo-note')) n.hidden = false; });
          accepted();
        });
      }
      accepted();
    }, function () { busy = false; go.disabled = false; fail('No connection. Signing in needs the internet.'); });
  });

  /* Accepted (build 6; the logo's journey to the centre is "closing", below):
       0.00-0.70  VERIFYING: the label goes, the ring turns, one accent sweep
       0.70-      CONFIRMED: the tick draws, and the logo starts for the centre
     Every step is a timer, so a throttled animation cannot strand anyone. */
  function accepted() {
    var next = nextPage();
    if (N.reduced) { N.cross(next, go); return; }
    go.classList.add('is-loading');
    go.disabled = true;
    setTimeout(function () {
      go.classList.remove('is-loading');
      go.classList.add('is-done');
      closing(next);
    }, 700);
  }

  who.focus({ preventScroll: true });

  /* ---- the logo's BIG place, shared by the opening and the closing: about
     72% of the screen's width (380 px at most), its centre on the dead centre
     of the screen (build 5: "in the dead center of the screen") */
  function bigBox(svg) {
    var vb = svg.viewBox.baseVal;
    var W = Math.min(innerWidth * 0.72, 380), H = W * vb.height / vb.width;
    return { l: Math.round((innerWidth - W) / 2), t: Math.round((innerHeight - H) / 2), w: +W.toFixed(2), h: +H.toFixed(2) };
  }
  function place(stage, b) { stage.style.cssText = 'left:' + b.l + 'px;top:' + b.t + 'px;width:' + b.w + 'px'; }

  /* the parts of THIS logo, by where they sit: the line (a lone thick stroke),
     the monogram (left of the line, grouped in g.in-mono so it can glint as
     one), the names (right of it: Arabic above, English below). The svg must
     already be on the page (getBBox). */
  function parts(svg) {
    var info = [].map.call(svg.querySelectorAll('path'), function (q) {
      var b = q.getBBox();
      return { q: q, b: b, cx: b.x + b.width / 2, cy: b.y + b.height / 2, line: q.getAttribute('fill') === 'none' };
    });
    var rule = info.filter(function (o) { return o.line && o.b.width < 8 && o.b.height > 100; })[0];
    if (!rule) return null;
    var x = rule.cx;
    var mono = info.filter(function (o) { return o.cx < x; });
    var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    g.setAttribute('class', 'in-mono');
    mono[0].q.parentNode.insertBefore(g, mono[0].q);
    mono.forEach(function (o) { g.appendChild(o.q); });
    var names = info.filter(function (o) { return o.cx > x && o !== rule; });
    var top = Math.min.apply(null, names.map(function (o) { return o.b.y; }));
    var foot = Math.max.apply(null, names.map(function (o) { return o.b.y + o.b.height; }));
    var mid = (top + foot) / 2;
    return {
      rule: rule, mono: mono,
      ar: names.filter(function (o) { return o.cy < mid; }).sort(function (a, b) { return b.cx - a.cx; }),
      en: names.filter(function (o) { return o.cy >= mid; }).sort(function (a, b) { return a.cx - b.cx; })
    };
  }

  /* ---- THE OPENING (build 4; his ask: "the first animation should be the
     Eliwah Group logo"; build 5: on the app's dark navy, on the dead centre) ----
     On the dark navy, the Eliwah Group logo draws itself: the monogram's
     outline, then its fill; the line beside it runs down; the Arabic name
     writes in from the right, the English one from the left; the monogram
     glints once (a thin lime edge; it grows and settles, never turns). Then
     the logo settles into its place on the picture while the navy clears and
     the sign-in rises.
       0.10-0.95  the monogram's outline     0.75-1.15  its fill
       0.50-1.00  the line                    0.85-1.60  the two names
       1.30-1.75  the glint                   1.75-2.57  to its place; the navy clears
     The clock starts when the logo file is in (capped). Timers, never
     animation events, so a slow phone strands nobody; the whole opening is
     capped. Reduced motion: the sign-in, at once. */
  function opening(box) {
    var html = document.documentElement;
    if (N.reduced) { document.body.classList.add('seq'); return; }
    var io = el('div', 'intro');
    io.setAttribute('aria-hidden', 'true');
    var stage = el('div', 'in-logo');
    io.appendChild(el('div', 'in-ground'));
    io.appendChild(stage);
    document.body.appendChild(io);
    document.body.classList.add('intro-on');
    var navy = getComputedStyle(html).getPropertyValue('--cross').trim();
    N.frameBg(navy);

    var done = false, timers = [];
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }
    /* the end state, whatever happened before it */
    function finish(fade) {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      document.body.classList.add('seq');
      document.body.classList.remove('intro-on');
      if (fade) { io.classList.add('is-gone'); setTimeout(function () { io.remove(); N.frameBg(''); }, 450); }
      else { io.remove(); N.frameBg(''); }
    }
    later(function () { finish(true); }, 6000);   /* the sign-in is never held back for good */
    /* a tap skips it (build 7, Apple: "let people cancel motion") */
    io.style.pointerEvents = 'auto';
    io.addEventListener('pointerdown', function () { finish(true); });

    /* the picture and the letters, ready before the navy clears (each capped) */
    var ready = false;
    var cover = document.querySelector('.ga-cover');
    Promise.all([
      document.fonts && document.fonts.ready,
      cover && cover.decode ? cover.decode().catch(function () {}) : 0
    ]).then(function () { ready = true; });

    function start() {
      if (done) return;
      var real = box.querySelector('svg');
      if (!real) { finish(true); return; }
      var svg = real.cloneNode(true);
      place(stage, bigBox(svg));
      stage.appendChild(svg);
      tag(svg);
      void stage.offsetWidth;
      io.classList.add('is-draw');
      later(function wait(n) {
        n = n || 0;
        if (!ready && n < 14) { later(function () { wait(n + 1); }, 50); return; }
        fly(real);
      }, 1750);
    }
    if (box.querySelector('svg')) start();
    else {
      box.addEventListener('svgready', start, { once: true });
      later(function () { if (!box.querySelector('svg')) finish(true); }, 1500);   /* the logo never came: no opening */
    }

    /* each part's drawing: the monogram is drawn from its SHAPES (each is
       outlined, then filled): the file has a thin outline copy of the top bar
       only, none for the G, so that copy simply joins in with the fill */
    function tag(svg) {
      var p = parts(svg);
      if (!p) return;
      p.rule.q.setAttribute('pathLength', '1');
      p.rule.q.classList.add('in-rule');
      p.mono.forEach(function (o) {
        if (o.line) o.q.classList.add('in-mono-dup');
        else { o.q.setAttribute('pathLength', '1'); o.q.classList.add('in-mono-fill'); }
      });
      [[p.ar, 'in-ar'], [p.en, 'in-en']].forEach(function (set) {
        /* a letter's fill and its outline share one place in the order */
        var k = -1, last = null;
        set[0].forEach(function (o) {
          if (last === null || Math.abs(o.cx - last) > 1.5) k++;
          last = o.cx;
          o.q.classList.add(set[1]);
          o.q.style.setProperty('--k', k);
        });
      });
    }

    /* to its place: the copy lands exactly on the real logo, then the real one shows */
    function fly(real) {
      if (done) return;
      var svg = stage.querySelector('svg');
      var to = real.getBoundingClientRect(), from = svg.getBoundingClientRect();
      if (!to.width || !from.width) { finish(true); return; }
      stage.style.transform = 'translate(' + (to.left - from.left).toFixed(2) + 'px,' + (to.top - from.top).toFixed(2) + 'px) scale(' + (to.width / from.width).toFixed(4) + ')';
      io.classList.add('is-fly');
      document.body.classList.add('seq');          /* the sign-in's own entrance, under the clearing navy */
      later(function () {
        document.body.classList.remove('intro-on'); /* the real logo, exactly under the copy */
        requestAnimationFrame(function () { requestAnimationFrame(function () { finish(false); }); });
      }, 840);
    }
  }

  /* ---- SIGNING IN (build 6, his words: "the above logo in the sign in page
     starts coming to the centre, the page blurs gradually, until the E in the
     logo expands in the centre, then the Eliwah Group text comes, and the
     Access granted and Select a project") ---------------------------------------
       0.00-1.00  the sign-in page blurs gradually (a dark-navy glass fades up
                  over it: opacity only, so a phone keeps up)
       0.00-0.85  the logo leaves its place for the centre; its words and line
                  fade on the way, so the E (the monogram) arrives alone, growing
                  until it stands on the DEAD CENTRE
       0.85-1.30  the E glints (the thin lime edge; it grows and settles, never turns)
       1.25-2.05  the E steps left to its place in the logo while the line runs
                  down and "Eliwah Group" writes in (Arabic from the right,
                  English from the left): the whole logo, on the dead centre
       1.95       "Access granted · Select a project" under it
       2.85       the words go and the glass turns fully dark navy (words never
                  cross a page change: they blink, Najm build 5)
       3.20       the next page is asked for; the logo stays through the change
                  (the frame behind the page and the next page's first frame
                  paint it in the same place: core.js N.arrive, project.html) */
  function closing(next) {
    var real = brandLogo.querySelector('svg');
    var from = real && real.getBoundingClientRect();
    if (!from || !from.width) { N.cross(next, go); return; }
    var io = el('div', 'intro is-closing');
    io.setAttribute('aria-hidden', 'true');
    var stage = el('div', 'in-logo');
    io.appendChild(el('div', 'in-blur'));
    io.appendChild(el('div', 'in-ground'));
    io.appendChild(stage);
    var svg = real.cloneNode(true);
    var b = bigBox(svg);
    place(stage, b);
    stage.appendChild(svg);
    var words = el('div', 'in-words');
    words.style.top = (b.t + b.h + 30) + 'px';
    words.appendChild(el('p', 'xs-granted', 'Access granted'));
    words.appendChild(el('p', 'xs-select', 'Select a project'));
    io.appendChild(words);
    document.body.appendChild(io);

    /* the E alone on the dead centre: how far the whole logo sits from there */
    var solo = 'none';
    var p = parts(svg);
    if (p) {
      p.rule.q.setAttribute('pathLength', '1');
      p.rule.q.classList.add('cl-rule');
      [[p.ar, 'cl-ar'], [p.en, 'cl-en']].forEach(function (set) {
        var k = -1, last = null;
        set[0].forEach(function (o) {
          if (last === null || Math.abs(o.cx - last) > 1.5) k++;
          last = o.cx;
          o.q.classList.add(set[1]);
          o.q.style.setProperty('--k', k);
        });
      });
      var vb = svg.viewBox.baseVal, s = b.w / vb.width;
      var mb = svg.querySelector('.in-mono').getBBox();
      var dx = b.w / 2 - (mb.x + mb.width / 2 - vb.x) * s;
      var dy = b.h / 2 - (mb.y + mb.height / 2 - vb.y) * s;
      solo = 'translate(' + dx.toFixed(2) + 'px,' + dy.toFixed(2) + 'px)';
    }

    /* it starts EXACTLY on the small logo: one transform back from the big place */
    stage.style.transform = 'translate(' + (from.left - b.l).toFixed(2) + 'px,' + (from.top - b.t).toFixed(2) + 'px) scale(' + (from.width / b.w).toFixed(4) + ')';
    document.body.classList.add('closing-on');     /* the real logo hides under its copy, same frame */
    var ground = getComputedStyle(document.documentElement).getPropertyValue('--cross').trim();
    N.frameBg(ground, { src: new URL(B.logo, location.href).href, rect: b });
    void stage.offsetWidth;
    io.classList.add('is-in', 'is-solo');
    stage.style.transform = solo;
    var T = [], gone = false;
    function at(ms, fn) { T.push(setTimeout(fn, ms)); }
    at(850, function () { io.classList.add('is-glint'); });
    at(1250, function () {
      io.classList.add('is-text');
      stage.style.transform = 'none';
    });
    at(1950, function () { io.classList.add('is-words'); });
    at(2850, function () { io.classList.add('is-words-out', 'is-dark'); });
    at(3200, function () { leave(true); });
    /* the projects page reads app.cross; a project page (a ?next= link) reads app.enter.
       With the logo, it crosses the page change; after a skip, only the dark navy does. */
    function leave(withLogo) {
      if (gone) return;
      gone = true;
      T.forEach(clearTimeout);
      var key = /^project\.html/.test(next) ? 'app.enter' : 'app.cross';
      var hand = withLogo ? { ground: ground, logo: brandLogo.innerHTML, rect: b } : { ground: ground };
      try { sessionStorage.setItem(key, JSON.stringify(hand)); } catch (e) {
        try { sessionStorage.setItem(key, JSON.stringify({ ground: ground })); } catch (e2) { /* arrives plain */ }
      }
      if (!withLogo) N.frameBg(ground);
      location.replace(next);
    }
    /* a tap skips it (build 7, Apple: "let people cancel motion"): the logo and
       the words go, the dark navy closes, and the next page is asked for at once */
    io.style.pointerEvents = 'auto';
    io.addEventListener('pointerdown', function () {
      if (gone) return;
      T.forEach(clearTimeout);
      io.classList.add('is-skip', 'is-dark', 'is-words-out');
      setTimeout(function () { leave(false); }, 200);
    });
  }
}());
