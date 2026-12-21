/* ------------------------------------------------------------------
   What every page shares (the quick-prototype template).

   The same jobs as Main Marks' brand.js + auth.js, cut to a first
   version: the session, the header card, the sales agent's bar, moving
   between pages, and the MARK CROSSING ("Access granted"): the
   client's own signature shape (CONFIG.brand.mark) grows out of the
   Sign in button to cover the screen. Najm's mark was its star.
   ------------------------------------------------------------------ */

(function () {
  'use strict';

  var N = window.APP = {};

  N.el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  /* the client's signature mark, lifted exactly from its logo or brand
     book and put on a unit box, centre 0,0 (CONFIG.brand.mark) */
  N.MARK = CONFIG.brand.mark;
  /* a mark with open counters (Eliwah's EG) never covers the screen: the big
     moments (the crossing) use its solid block, CONFIG.brand.markSolid */
  N.MARK_SOLID = CONFIG.brand.markSolid || CONFIG.brand.mark;
  /* How much the mark must grow to cover the screen. Its NARROWEST
     reach from the centre (Najm's star: 0.47 of its half size, at 45
     degrees) decides it: measured here once, on the real path. */
  N.markCover = (function () {
    try {
      var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('viewBox', '-1 -1 2 2');
      s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', N.MARK_SOLID); s.appendChild(p); document.documentElement.appendChild(s);
      var pt = s.createSVGPoint(), least = 1;
      for (var a = 0; a < 360; a += 3) {
        var lo = 0, hi = 1.5, dx = Math.cos(a * Math.PI / 180), dy = Math.sin(a * Math.PI / 180);
        for (var k = 0; k < 14; k++) { var m = (lo + hi) / 2; pt.x = dx * m; pt.y = dy * m; if (p.isPointInFill(pt)) lo = m; else hi = m; }
        least = Math.min(least, lo);
      }
      s.remove();
      return least > 0.05 ? 1.05 / least : 2.2;
    } catch (e) { return 2.2; }
  }());
  N.markSvg = function (cls, solid) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '-1 -1 2 2');
    s.setAttribute('aria-hidden', 'true');
    if (cls) s.setAttribute('class', cls);
    var p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', solid ? N.MARK_SOLID : N.MARK);
    s.appendChild(p);
    return s;
  };

  /* An SVG logo put INTO the page (not as an <img>), so its parts can move. */
  N.inlineSvg = function (src, cls) {
    var box = N.el('span', 'svgbox' + (cls ? ' ' + cls : ''));
    fetch(src).then(function (r) { return r.text(); }).then(function (txt) {
      box.innerHTML = txt.replace(/<\?xml[^>]*>/, '');
      var s = box.querySelector('svg');
      if (s) { s.removeAttribute('width'); s.removeAttribute('height'); s.setAttribute('aria-hidden', 'true'); }
      box.dispatchEvent(new CustomEvent('svgready'));
    }).catch(function () { var i = new Image(); i.src = src; i.alt = ''; box.appendChild(i); });
    return box;
  };

  /* ---- one appearance: Night (build 7, his ruling "remove the day mode"; Apple:
     "avoid offering an app-specific appearance setting"). Day, Auto and their
     switches are gone; an old saved choice is forgotten. */
  try { localStorage.removeItem('eliwah.theme'); } catch (e) { /* nothing kept */ }

  /* ---- the session (DEMO: this browser only) ------------------------ */
  var KEY = 'app.session';
  /* build 13: THE STORE. Where config names one (CONFIG.store) and js/mm/auth.js is on the page, Main Marks' own
     sign-in runs: the person signs in with the email and password the admin gave him, and his name, role and team
     come from the database. The session is Main Marks' (mm.session.v1), so My activity (my.html, Main Marks' page)
     and these pages are signed in as the same person. Without a store: the demo accounts below, as before. */
  var MMA = function () { return window.MM && MM.auth && MM.auth.real && MM.auth.real() ? MM.auth : null; };
  N.auth = {
    current: function () {
      var a = MMA();
      if (a) { var s = a.current(); return s ? { email: s.email, name: s.name, role: s.role, id: s.id, team: s.team, real: true } : null; }
      try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
    },
    signIn: function (who, code) {
      var a = MMA();
      if (a) return a.signIn({ who: who, code: code });   /* a promise of { ok, session } | { ok: false, why } */
      who = String(who || '').trim().toLowerCase();
      if (!who || !code) return { ok: false, why: 'Enter your work email and password.' };
      var u = (CONFIG.users || []).filter(function (x) { return x.email === who; })[0];
      if (!u || u.code !== code) return { ok: false, why: 'That email and password do not match.' };
      var s = { email: u.email, name: u.name, role: u.role, at: Date.now() };
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* private window: this page only */ }
      return { ok: true, session: s };
    },
    signOut: function () {
      var a = MMA();
      if (a) a.signOut();
      try { localStorage.removeItem(KEY); } catch (e) { /* nothing kept */ }
    }
  };

  /* every page but the sign-in: no session, no page */
  N.guard = function () {
    /* build 13: on the store, Main Marks' own guard (js/mm/auth.js require): it sends the admin to admin.html (her
       one page), checks the account is still on, and notes that the person opened the app */
    var a = MMA();
    if (a && a.require) return !!a.require();
    if (N.auth.current()) return true;
    var here = location.pathname.split('/').pop() + location.search;
    location.replace('login.html?next=' + encodeURIComponent(here));
    return false;
  };

  N.initials = function (name) {
    return String(name || '?').split(/\s+/).filter(Boolean).slice(-2).map(function (w) { return w[0]; }).join('').toUpperCase();
  };

  /* ---- a short notice at the foot of the screen --------------------- */
  var toastT;
  N.toast = function (msg) {
    var t = document.querySelector('.toast') || document.body.appendChild(N.el('div', 'toast'));
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('on'); }, 2200);
  };

  /* ---- the header: a floating glass card, never sticky -------------- */
  /* BUILD 10 (Muhanad, 8 Dec 2026: "how the app looks to be exactly like Main Marks"): Main Marks' header.
     A floating glass card: the mark on the left, the initials on the right, the three steps inside it under
     a hairline (Project, Floor & unit, Offer); under the card, the way back in the accent (Main Marks .top,
     .steps, .crumbs). crumbs: [Projects] on the projects page, [Projects, project] on a project, [.., line]. */
  N.header = function (crumbs) {
    crumbs = crumbs || [];
    var me = N.auth.current() || {};
    var frag = document.createDocumentFragment();
    var h = N.el('header', 'hdr top');
    var card = N.el('div', 'hdr-card');
    var home = N.el('a', 'hdr-mark brandmark');
    home.href = 'projects.html';
    home.setAttribute('aria-label', CONFIG.brand.name + ', projects');
    home.appendChild(N.inlineSvg(CONFIG.brand.logo, 'brand-logo'));
    card.appendChild(home);
    var steps = N.el('ol', 'steps');
    var now = crumbs.length > 1 ? 1 : 0;
    ['Project', 'Floor & unit', 'Offer'].forEach(function (s, i) {
      steps.appendChild(N.el('li', i === now ? 'now' : i < now ? 'done' : '', s));
    });

    var who = N.el('button', 'hdr-who', N.initials(me.name));
    who.type = 'button';
    who.setAttribute('aria-label', 'Account');
    var menu = N.el('div', 'hdr-menu');
    menu.hidden = true;
    menu.appendChild(N.el('p', 'hm-name', me.name || ''));
    menu.appendChild(N.el('p', 'hm-role', ((CONFIG.roles[me.role] || {}).label) || ''));
    var out = N.el('button', 'hm-out', 'Sign out');
    out.type = 'button';
    out.addEventListener('click', function () {
      N.auth.signOut();
      /* the sign-in opens on navy (its logo draws there): fade to navy, not to the page colour */
      var navy = getComputedStyle(document.documentElement).getPropertyValue('--cross').trim();
      document.documentElement.style.background = navy;
      N.frameBg(navy);
      N.leave('login.html');
    });
    /* 10 Dec 2026: on the store, the account menu also changes the password (Main Marks' login.html?change=1), back here after */
    if (me.real) {
      var chg = N.el('a', 'hm-out hm-chg', 'Change password');
      chg.href = 'login.html?change=1&next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search);
      menu.appendChild(chg);   /* above Sign out, which follows */
    }
    menu.appendChild(out);
    who.addEventListener('click', function (e) { e.stopPropagation(); menu.hidden = !menu.hidden; });
    menu.addEventListener('click', function (e) { e.stopPropagation(); });
    document.addEventListener('click', function () { menu.hidden = true; });
    card.appendChild(who);
    card.appendChild(menu);
    card.appendChild(steps);
    h.appendChild(card);
    frag.appendChild(h);
    /* the way back: one link, to the page above this one */
    var up = crumbs.length > 1 ? crumbs[crumbs.length - 2] : null;
    if (up && up.href) {
      var nav = N.el('nav', 'crumbs');
      var back = N.el('a', 'back');
      back.href = up.href;
      back.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
      back.appendChild(N.el('span', null, up.label === 'Projects' ? 'All projects' : up.label));
      nav.appendChild(back);
      frag.appendChild(nav);
    }
    return frag;
  };

  /* ---- the signature at the foot of a page, always in the middle (Main Marks build 193) ---- */
  N.footer = function () {
    var f = N.el('footer', 'mm-foot');
    var sig = N.el('div', 'mm-sig');
    sig.appendChild(N.inlineSvg(CONFIG.brand.logo, 'foot-logo'));
    f.appendChild(sig);
    return f;
  };

  /* ---- the sales agent's bar, on every page (as Main Marks) -------- */
  N.salesBar = function () {
    var bar = N.el('nav', 'sbar');
    bar.setAttribute('aria-label', 'Sales');
    var ICON = {
      offer: 'M5 4h10l4 4v12H5zM14 4v5h5M8 13h8M8 17h5',
      pulse: 'M3 12h4l2-5 4 10 2-5h6',
      me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 20c1.5-4 4.5-6 8-6s6.5 2 8 6'
    };
    /* build 12 (9 Dec 2026, his word: "My activity, have this tab work, but we will add it soon ... we will link the
       database later"): the three go where Main Marks' go (the projects page, My activity, its Profile part). */
    var here = /my\.html$/.test(location.pathname) ? (location.hash === '#profile' ? 'me' : 'pulse') : 'offer';
    /* build 13: a manager's second tab is Team Pulse (manager.html), as in Main Marks; a sales agent's My activity */
    var me0 = N.auth.current() || {}, LEAD = /^(sales_manager|director|cco)$/.test(me0.role || '');
    /* 10 Dec 2026: a marketing account makes offers and posts only: Quick offer and Profile (its account menu), no + */
    var MKT = me0.role === 'marketing';
    var PULSE = LEAD ? 'manager.html' : 'my.html';
    (MKT ? [['offer', 'Quick offer', 'projects.html'], ['me', 'Profile', '#account']] : [['offer', 'Quick offer', 'projects.html'], ['pulse', LEAD ? 'Team Pulse' : 'My activity', PULSE], ['me', 'Profile', PULSE + '#profile']]).forEach(function (b) {
      var k = N.el('a', 'sb-btn');
      k.href = b[2];
      if (b[0] === here) k.setAttribute('aria-current', 'page');
      k.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[b[0]] + '"/></svg>';
      k.appendChild(N.el('span', null, b[1]));
      /* on my.html a tab is the same page: the hash changes, and the page shows that part */
      if (MKT && b[0] === 'me') k.addEventListener('click', function (e) { e.preventDefault(); window.scrollTo({ top: 0, behavior: N.reduced ? 'auto' : 'smooth' }); setTimeout(function () { var w = document.querySelector('.hdr-who'); if (w) w.click(); }, N.reduced ? 0 : 350); });
      if (here !== 'offer' && b[0] !== 'offer') k.addEventListener('click', function (e) { e.preventDefault(); history.replaceState(null, '', b[2]); window.dispatchEvent(new Event('hashchange')); });
      bar.appendChild(k);
    });
    var plus = N.el('button', 'sb-plus');
    plus.type = 'button';
    plus.setAttribute('aria-label', 'Record an orientation, a workshop, a meeting, a reservation or a contract');
    plus.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
    /* build 13: on the store the + is Main Marks' own: it opens Record on My activity (my.html#record), where it saves.
       Off the store (the demo), the Record sheet here, which says it is available soon. */
    plus.addEventListener('click', function () { if (window.MM && MM.auth && MM.auth.real && MM.auth.real()) location.href = LEAD ? 'manager.html#record' : 'my.html#record'; else N.record(); });   /* a manager records from Team Pulse's own + */
    var wrap = N.el('div', 'sbar-wrap');
    wrap.appendChild(bar);
    if (!MKT) wrap.appendChild(plus);
    else bar.classList.add('two');
    return wrap;
  };

  /* ---- the + : RECORD (build 12; Main Marks' plus, its my.html "Record" sheet, manager.js openMyRecord) ----
     The same five kinds and the same fields: an orientation or a workshop (the company, the date, who also went),
     a meeting (the company, the unit type, the date), a reservation (the company, the unit code, the price, the
     date, who shares the deal), a contract (the reservation it signs, the payment plan, the price, the date).
     His word (9 Dec 2026): it works as in Main Marks, but saving says it is available soon: the database is
     linked later. Nothing is kept. */
  N.record = function (kind) {
    var el = N.el, k = kind || 'orientation';
    var KIND = { orientation: 'Orientation', workshop: 'Workshop', meeting: 'Meeting', reservation: 'Reservation', contract: 'Contract' };
    var SAVE = { orientation: 'Save the orientation', workshop: 'Save the workshop', meeting: 'Save the meeting', reservation: 'Save the reservation', contract: 'Save the contract' };
    var s = N.auth.current() || {};
    var box = el('div', 'q q-who q-rec');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'qRecH');
    var dim = el('div', 'q-who-dim'), card = el('div', 'q-who-card');
    var head = el('div', 'q-post-head'), hl = el('div');
    var h = el('h3', null, 'Record'); h.id = 'qRecH';
    hl.appendChild(h);
    hl.appendChild(el('p', 'q-who-note', 'Entered under your name: ' + (s.name || 'you')));
    head.appendChild(hl);
    var x = el('button', 'q-post-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Close');
    head.appendChild(x); card.appendChild(head);
    var chips = el('div', 'rec-chips');
    Object.keys(KIND).forEach(function (key) {
      var c = el('button', 'rec-chip', KIND[key]); c.type = 'button'; c.dataset.k = key;
      c.addEventListener('click', function () { k = key; paint(); });
      chips.appendChild(c);
    });
    card.appendChild(chips);
    var form = el('div', 'rec-form'); card.appendChild(form);
    var note = el('p', 'rec-soon'); note.hidden = true; note.setAttribute('aria-live', 'polite');
    var save = el('button', 'q-cta rec-save'); save.type = 'button';
    card.appendChild(note); card.appendChild(save);
    box.appendChild(dim); box.appendChild(card);
    var today = new Date(), iso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    function field(label, input) { var l = el('label', 'rec-fld'); l.appendChild(el('span', 'q-lab', label)); l.appendChild(input); return l; }
    function text(ph, mode) { var i = el('input', 'q-select'); i.type = 'text'; i.placeholder = ph || ''; i.autocomplete = 'off'; if (mode) i.inputMode = mode; return i; }
    function date() { var i = el('input', 'q-select'); i.type = 'date'; i.value = iso; i.max = iso; return i; }
    function pick(opts) { var sl = el('select', 'q-select'); opts.forEach(function (o) { var op = el('option', null, o); sl.appendChild(op); }); return sl; }
    function row() { var r = el('div', 'rec-range'); [].slice.call(arguments).forEach(function (n) { r.appendChild(n); }); return r; }
    var company = function () { return field('Brokerage company', text('Type the brokerage company')); };
    var plans = [];
    (CONFIG.projects || []).forEach(function (p) { ((CONFIG.paymentPlans || {})[p.plans] || []).forEach(function (pl) { if (plans.indexOf(pl.name) < 0) plans.push(pl.name); }); });
    function paint() {
      [].forEach.call(chips.children, function (c) { c.setAttribute('aria-pressed', String(c.dataset.k === k)); });
      form.textContent = ''; note.hidden = true;
      if (k === 'orientation' || k === 'workshop') {
        form.appendChild(company());
        form.appendChild(row(field('Date', date()), field('Also went', pick(['No one']))));
      } else if (k === 'meeting') {
        form.appendChild(company());
        form.appendChild(row(field('Unit type', pick(['Shop', 'Clinic', 'Office', 'Service apartment'])), field('Date', date())));
      } else if (k === 'reservation') {
        form.appendChild(company());
        form.appendChild(field('Unit code', text('Type the unit code')));
        form.appendChild(row(field('Reservation price, EGP', text('', 'numeric')), field('Date', date())));
        form.appendChild(field('Split the deal with', pick(['No one'])));
      } else {
        form.appendChild(field('Which reservation was signed', pick(['A unit with no reservation recorded'])));
        form.appendChild(company());
        form.appendChild(field('Unit code', text('Type the unit code')));
        form.appendChild(field('Payment plan', pick(['Pick the payment plan'].concat(plans))));
        form.appendChild(row(field('Contract price, EGP', text('', 'numeric')), field('Date', date())));
      }
      save.textContent = SAVE[k];
    }
    save.addEventListener('click', function () {
      note.hidden = false;
      note.textContent = 'Available soon. ' + KIND[k] + 's will be saved here once the app is linked to the database.';
    });
    function close() {
      box.classList.remove('in');
      document.removeEventListener('keydown', onKey);
      setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 300);
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    x.addEventListener('click', close); dim.addEventListener('click', close);
    document.addEventListener('keydown', onKey);
    paint();
    document.body.appendChild(box);
    void box.offsetWidth;
    box.classList.add('in');
  };

  /* ---- moving between pages ------------------------------------------
     ARRIVING is CSS (body fades up, fill-mode both). LEAVING is here: a
     navy veil, 190 ms, capped by a timer so nothing can strand anyone. */
  var REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  N.reduced = REDUCED;
  N.leave = function (href) {
    if (REDUCED) { location.assign(href); return; }
    document.documentElement.classList.add('is-leaving');
    setTimeout(function () { location.assign(href); }, 190);
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target || a.origin !== location.origin || a.hasAttribute('data-own')) return;
    e.preventDefault();
    N.leave(a.href);
  });
  /* back-forward cache: a page returned to must not still be veiled */
  window.addEventListener('pageshow', function () { document.documentElement.classList.remove('is-leaving'); document.documentElement.style.background = ''; });

  /* ---- THE MARK CROSSING ---------------------------------------------
     "Access granted". Main Marks draws four lines; Najm opened its own
     star; each client opens its own mark. Leaving: the mark grows out of the point given (the Sign
     in button) until it covers the screen, the words settle, and the
     page is handed over while the screen is still. Arriving: the next
     page paints the same covered screen in its first frame (a class set
     in <head>), then the star closes into the centre and is gone. */
  /* ---- hand-overs (the "tiny snap", Najm build 5) ----------------------
     frameBg: inside the demo's iPhone one empty frame shows between two pages,
     in the iframe's own colour: set it to the colour on screen.
     steady: fonts and pictures ready and three frames on time, or the cap,
     whichever comes first. A cap always: a hand-over must end in every order. */
  /* With a logo (Eliwah build 4: a card's logo held across the hand-over), the
     frame paints that logo too, in the same place, so the empty frame keeps it. */
  N.frameBg = function (colour, logo) {
    try {
      if (!window.frameElement) return;
      var s = window.frameElement.style;
      if (logo && colour) {
        var r = logo.rect;
        s.background = 'url("' + logo.src + '") ' + r.l + 'px ' + r.t + 'px / ' + r.w + 'px ' + r.h + 'px no-repeat, ' + colour;
      } else s.background = colour;
    } catch (e) { /* not ours */ }
  };
  N.steady = function (o, cb) {
    var done = false;
    function go() { if (!done) { done = true; cb(); } }
    setTimeout(go, o.cap || 600);
    var waits = [];
    if (document.fonts && document.fonts.ready) waits.push(document.fonts.ready);
    (o.images || []).forEach(function (src) {
      var i = new Image(); i.src = src;
      if (i.decode) waits.push(i.decode().catch(function () { /* shown when it comes */ }));
    });
    Promise.all(waits).then(function () {
      /* o.ready (12 Dec 2026): go on the first frame after the pictures are decoded; a heavy drawing (99 Mall's two towers,
         lit floor by floor) kept frames slow on a phone and held the veil to its cap every time */
      if (o.ready) { requestAnimationFrame(go); return; }
      var ok = 0, last = 0;
      function f(t) {
        if (done) return;
        ok = last && t - last < 40 ? ok + 1 : 0;
        last = t;
        if (ok >= 3) go(); else requestAnimationFrame(f);
      }
      requestAnimationFrame(f);
    });
  };

  function crossNode(words) {
    var x = N.el('div', 'xstar');
    x.setAttribute('aria-hidden', 'true');
    /* the glow sits on a wrapper that does NOT grow, so it stays a thin
       accent edge instead of being blown up with the mark */
    var glow = N.el('div', 'xs-glow');
    glow.appendChild(N.markSvg('xs-big', true));
    x.appendChild(glow);
    if (!words) return x;                    /* no word crosses between two pages */
    var copy = N.el('div', 'xs-copy');
    copy.appendChild(N.markSvg('xs-mini'));
    copy.appendChild(N.el('p', 'xs-granted', 'Access granted'));
    copy.appendChild(N.el('p', 'xs-select', 'Select a project'));
    x.appendChild(copy);
    return x;
  }
  /* To cover the screen from (ox, oy) the mark's half size must be at
     least markCover times the distance to the farthest corner. Base 100 px. */
  function aim(x, ox, oy) {
    var W = innerWidth, H = innerHeight;
    var d = Math.max(Math.hypot(ox, oy), Math.hypot(W - ox, oy), Math.hypot(ox, H - oy), Math.hypot(W - ox, H - oy));
    x.style.setProperty('--ox', ox + 'px');
    x.style.setProperty('--oy', oy + 'px');
    x.style.setProperty('--S', (2 * N.markCover * d / 100).toFixed(2));
  }
  N.cross = function (href, from) {
    var x = crossNode(true);
    document.body.appendChild(x);
    var r = from ? from.getBoundingClientRect() : null;
    aim(x, r ? r.left + r.width / 2 : innerWidth / 2, r ? r.top + r.height / 2 : innerHeight / 2);
    try { sessionStorage.setItem('app.cross', '1'); } catch (e) { /* arrives plain */ }
    if (REDUCED) { x.classList.add('is-plain'); }
    void x.offsetWidth;
    x.classList.add('is-in');
    N.frameBg(getComputedStyle(document.documentElement).getPropertyValue('--cross'));
    if (!REDUCED) setTimeout(function () { x.classList.add('is-leaving'); }, 1340);
    setTimeout(function () { location.replace(href); }, REDUCED ? 260 : 1570);
  };
  N.arrive = function (images) {
    var raw = null;
    try { raw = sessionStorage.getItem('app.cross'); sessionStorage.removeItem('app.cross'); } catch (e) { /* none */ }
    if (!raw) { document.documentElement.classList.remove('x-arrive'); return; }
    /* Eliwah build 5: signing in hands over the big logo (login.js closing).
       This page painted the dark navy (x-arrive) and the logo (.vlogo, by the
       inline script after <body>) in its first frame; once steady, the logo
       goes and the navy clears. ('1' is the reduced-motion plain crossing.) */
    if (raw !== '1') {
      var held = document.querySelector('.vlogo');
      var g = N.el('div', 'xground');
      g.setAttribute('aria-hidden', 'true');
      document.body.appendChild(g);
      void g.offsetWidth;
      document.documentElement.classList.remove('x-arrive');
      N.steady({ images: images || [], cap: 450 }, function () {
        requestAnimationFrame(function () {
          if (held) held.classList.add('is-out');
          g.classList.add('is-out');
          setTimeout(function () { g.remove(); if (held) held.remove(); N.frameBg(''); }, 900);
        });
      });
      return;
    }
    var x = crossNode(false);
    x.classList.add('is-in', 'no-anim', 'is-centre');
    aim(x, innerWidth / 2, innerHeight / 2);
    document.body.appendChild(x);
    void x.offsetWidth;
    document.documentElement.classList.remove('x-arrive');
    x.classList.remove('no-anim');
    N.steady({ images: images || [], cap: 450 }, function () {
      requestAnimationFrame(function () {
        x.classList.add('is-out');
        setTimeout(function () { x.remove(); N.frameBg(''); }, 1200);
      });
    });
  };
}());
